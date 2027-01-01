/* ========================================================
     1. CONSTANTS, DEFINITIONS & SETTINGS
     ======================================================== */
  const urlParams = new URLSearchParams(window.location.search);
  const ROOM = urlParams.get('room') || '';
  const IS_ANDROID_LOCAL = window.location.protocol === 'file:';
  const ASSET_BASE = IS_ANDROID_LOCAL ? 'https://appassets.androidplatform.net/assets/' : './';
  function assetUrl(relPath) {
    const clean = String(relPath || '').replace(/^\/?assets\//, '').replace(/^\/+/, '');
    return ASSET_BASE + clean;
  }
  const SERVER_HOST = urlParams.get('server') || atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=');

  // Establish connection with Backend socket room
  const socket = (typeof io === 'function')
    ? io(SERVER_HOST, {
        query: { room: ROOM },
        transports: ['websocket','polling'],
        reconnection: true
      })
    : { connected: false, on: () => {}, emit: () => {} };

  function readPersistentRaw(key) {
    try {
      if (window.AndroidGameSettings && typeof window.AndroidGameSettings.loadSettings === 'function') {
        const nv = window.AndroidGameSettings.loadSettings(key);
        if (typeof nv === 'string' && nv.trim().length > 0) return nv;
      }
    } catch (e) {}
    try {
      const lv = localStorage.getItem(key);
      if (typeof lv === 'string' && lv.trim().length > 0) return lv;
    } catch (e) {}
    return null;
  }

  function writePersistentRaw(key, value) {
    let ok = false;
    try {
      if (window.AndroidGameSettings && typeof window.AndroidGameSettings.saveSettings === 'function') {
        if (window.AndroidGameSettings.saveSettings(key, String(value))) ok = true;
      }
    } catch (e) {}
    try {
      localStorage.setItem(key, String(value));
      ok = true;
    } catch (e) {}
    return ok;
  }

  // =====================================================
  // TTS VIA SERVER.JS & AUDIO SETTINGS
  // =====================================================
  let isMuteAttack = readPersistentRaw('royale_mute_attack') === 'true';
  let isMuteTTS = readPersistentRaw('royale_mute_tts') === 'true';

  function updateMuteButtonsUI() {
    const btnAttack = document.getElementById('btnMuteAttack');
    const btnTTS = document.getElementById('btnMuteTTS');
    if (btnAttack) {
      btnAttack.innerText = isMuteAttack ? '🔇 Mute Suara Attack: ON' : '🔊 Mute Suara Attack: OFF';
      btnAttack.style.background = isMuteAttack ? '#e74c3c' : '#333';
    }
    if (btnTTS) {
      btnTTS.innerText = isMuteTTS ? '🔇 Mute Suara TTS: ON' : '🔊 Mute Suara TTS: OFF';
      btnTTS.style.background = isMuteTTS ? '#e74c3c' : '#333';
    }
  }

  window.toggleMuteAttack = function() {
    isMuteAttack = !isMuteAttack;
    writePersistentRaw('royale_mute_attack', isMuteAttack);
    updateMuteButtonsUI();
  };

  window.toggleMuteTTS = function() {
    isMuteTTS = !isMuteTTS;
    writePersistentRaw('royale_mute_tts', isMuteTTS);
    if (isMuteTTS) {
      ttsQueue = [];
      isSpeaking = false;
      try {
        if (window.AndroidTts && typeof window.AndroidTts.stop === 'function') {
          window.AndroidTts.stop();
        }
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch(e) {}
    }
    updateMuteButtonsUI();
  };

  let isSpeaking = false;
  let ttsQueue = [];
  const recentJoins = new Map();
  const recentChats = new Map();

  async function speakText(text) {
      if (isMuteTTS) return;
      if (!text) return;
      text = String(text).trim();
      if (text === '') return;
      ttsQueue.push(text);
      processTtsQueue();
  }

  async function processTtsQueue() {
      if (isMuteTTS) {
          ttsQueue = [];
          isSpeaking = false;
          return;
      }
      if (isSpeaking) return;
      if (ttsQueue.length === 0) return;

      isSpeaking = true;
      const text = ttsQueue.shift();

      try {
          if (window.AndroidTts && typeof window.AndroidTts.speak === 'function') {
              window.AndroidTts.speak(text, false);
              setTimeout(() => {
                  isSpeaking = false;
                  processTtsQueue();
              }, 350);
              return;
          }

          if (!IS_ANDROID_LOCAL) {
              const response = await fetch(`${SERVER_HOST}/tts`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ text: text })
              });
              const raw = await response.text();
              let data = null;
              try { data = JSON.parse(raw); } catch (jsonErr) {}
              if (data && data.success && data.audioUrl) {
                  const audio = new Audio(data.audioUrl);
                  audio.volume = 1;
                  audio.onended = () => { isSpeaking = false; processTtsQueue(); };
                  audio.onerror = () => { isSpeaking = false; processTtsQueue(); };
                  await audio.play();
                  return;
              }
          }

          if ('speechSynthesis' in window) {
              const utter = new SpeechSynthesisUtterance(text);
              utter.lang = 'id-ID';
              utter.rate = 1.05;
              utter.onend = () => { isSpeaking = false; processTtsQueue(); };
              utter.onerror = () => { isSpeaking = false; processTtsQueue(); };
              window.speechSynthesis.speak(utter);
              return;
          }

          isSpeaking = false;
          processTtsQueue();
      } catch (err) {
          console.error('TTS ERROR:', err);
          isSpeaking = false;
          processTtsQueue();
      }
  }

  const FIELD_WIDTH = 480;
  const FIELD_HEIGHT = 720;

  // Sound Engine Loader
  let audioCtx = null;

  function playArrowSound() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx && AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      const now = audioCtx.currentTime;

      // 1. Bowstring release snap (thwip)
      const stringOsc = audioCtx.createOscillator();
      const stringGain = audioCtx.createGain();
      stringOsc.type = 'triangle';
      stringOsc.frequency.setValueAtTime(700, now);
      stringOsc.frequency.exponentialRampToValueAtTime(140, now + 0.07);

      stringGain.gain.setValueAtTime(0.35, now);
      stringGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

      stringOsc.connect(stringGain);
      stringGain.connect(audioCtx.destination);
      stringOsc.start(now);
      stringOsc.stop(now + 0.07);

      // 2. Arrow Air Whiz / Swoosh (fwhoosh)
      const bufferSize = Math.floor(audioCtx.sampleRate * 0.18);
      const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const noiseSource = audioCtx.createBufferSource();
      noiseSource.buffer = noiseBuffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 3.5;
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(3000, now + 0.05);
      filter.frequency.exponentialRampToValueAtTime(500, now + 0.18);

      const noiseGain = audioCtx.createGain();
      noiseGain.gain.setValueAtTime(0.01, now);
      noiseGain.gain.linearRampToValueAtTime(0.45, now + 0.04);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      noiseSource.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(audioCtx.destination);

      noiseSource.start(now);
      noiseSource.stop(now + 0.18);
    } catch(e) {}
  }

  function playCannonSound() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx && AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      const now = audioCtx.currentTime;

      // 1. Heavy Cannon Thud & Bass Boom (Low frequency thump)
      const osc = audioCtx.createOscillator();
      const oscGain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.35);

      oscGain.gain.setValueAtTime(0.7, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc.connect(oscGain);
      oscGain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.35);

      // 2. Gunpowder Blast Burst Noise
      const bufferSize = Math.floor(audioCtx.sampleRate * 0.28);
      const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const noiseSource = audioCtx.createBufferSource();
      noiseSource.buffer = noiseBuffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.28);

      const noiseGain = audioCtx.createGain();
      noiseGain.gain.setValueAtTime(0.65, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      noiseSource.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(audioCtx.destination);

      noiseSource.start(now);
      noiseSource.stop(now + 0.28);
    } catch(e) {}
  }

  function playCannonHitSound() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx && AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      const now = audioCtx.currentTime;

      // Fiery explosion impact boom
      const osc = audioCtx.createOscillator();
      const oscGain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(130, now);
      osc.frequency.exponentialRampToValueAtTime(25, now + 0.4);

      oscGain.gain.setValueAtTime(0.6, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

      osc.connect(oscGain);
      oscGain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.4);

      // Fiery crackle & explosion noise
      const bufferSize = Math.floor(audioCtx.sampleRate * 0.35);
      const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const noiseSource = audioCtx.createBufferSource();
      noiseSource.buffer = noiseBuffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 2.0;
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.exponentialRampToValueAtTime(160, now + 0.35);

      const noiseGain = audioCtx.createGain();
      noiseGain.gain.setValueAtTime(0.55, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      noiseSource.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(audioCtx.destination);

      noiseSource.start(now);
      noiseSource.stop(now + 0.35);
    } catch(e) {}
  }

  const sounds = {
    drop: new Audio(assetUrl('/assets/sounds/ayunanpedang.mp3')),
    shoot: new Audio(assetUrl('/assets/sounds/ledakanpartikel.mp3')),
    explode: new Audio(assetUrl('/assets/sounds/ledakanpartikel.mp3')),
    victory: new Audio(assetUrl('/assets/sounds/yey.mp3')),
    join: new Audio(assetUrl('/assets/sounds/ayunanpedang.mp3')),
    
    // Custom requested sound effects:
    pedang: new Audio(assetUrl('/assets/sounds/ayunanpedang.mp3')),
    pukulan: new Audio(assetUrl('/assets/sounds/pukulan.mp3')),
    lightning: new Audio(assetUrl('/assets/sounds/lightning.mp3')),
    bom: new Audio(assetUrl('/assets/sounds/ledakanpartikel.mp3')),
    meriam: new Audio(assetUrl('/assets/sounds/ledakanpartikel.mp3'))
  };

  function playSound(soundKey) {
    if (isMuteAttack) return;
    try {
      if (soundKey === 'panah') {
        playArrowSound();
        return;
      }
      if (soundKey === 'meriam') {
        playCannonSound();
        return;
      }
      if (soundKey === 'meriam_hit') {
        playCannonHitSound();
        return;
      }
      const sound = sounds[soundKey];
      if (sound) {
        // Clone audio element so rapid consecutive attack hits can overlap without cutting each other off
        const clone = sound.cloneNode();
        clone.volume = soundKey === 'pukulan' ? 0.7 : 0.5;
        clone.play().catch(() => {
          // Fallback if browser limits clone playback
          sound.currentTime = 0;
          sound.play().catch(() => {});
        });
      }
    } catch(e) {}
  }

  // Cards Master Database
  const ALL_CARDS = [
    { id: 'goblins', name: 'Goblins', avatarChar: '👺', speed: 210, hp: 167, damage: 100, range: 0, hitSpeed: 1.1, targets: 'ground', color: '#22c55e', rarity: 'common' },
    { id: 'knight', name: 'Knight', avatarChar: '⚔️', speed: 120, hp: 1350, damage: 160, range: 0, hitSpeed: 1.2, targets: 'ground', color: '#38bdf8', rarity: 'common' },
    { id: 'archers', name: 'Archers', avatarChar: '🏹', speed: 120, hp: 250, damage: 86, range: 5.0, hitSpeed: 1.2, targets: 'all', color: '#ec4899', rarity: 'common' },
    { id: 'musketeer', name: 'Musketeer', avatarChar: '🔫', speed: 120, hp: 598, damage: 181, range: 6.0, hitSpeed: 1.1, targets: 'all', color: '#fbbf24', rarity: 'rare' },
    { id: 'wizard', name: 'Wizard', avatarChar: '🧙‍♂️', speed: 120, hp: 598, damage: 230, range: 5.5, hitSpeed: 1.4, targets: 'all', color: '#6366f1', rarity: 'rare' },
    { id: 'baby_dragon', name: 'Baby Dragon', avatarChar: '🐲', speed: 120, hp: 950, damage: 133, range: 3.5, hitSpeed: 1.5, targets: 'all', color: '#10b981', rarity: 'epic', isFlying: true },
    { id: 'valkyrie', name: 'Valkyrie', avatarChar: '🪓', speed: 120, hp: 1650, damage: 220, range: 0, hitSpeed: 1.5, targets: 'ground', color: '#d97706', rarity: 'rare' },
    { id: 'giant', name: 'Giant', avatarChar: '🗿', speed: 90, hp: 3200, damage: 210, range: 0, hitSpeed: 1.5, targets: 'buildings', color: '#f59e0b', rarity: 'rare' },
    { id: 'hog_rider', name: 'Hog Rider', avatarChar: '🐗', speed: 120, hp: 1400, damage: 264, range: 0, hitSpeed: 1.6, targets: 'buildings', color: '#ea580c', rarity: 'rare', canJumpRiver: true },
    { id: 'pekka', name: 'PEKKA', avatarChar: '👹', speed: 90, hp: 3400, damage: 678, range: 0, hitSpeed: 1.8, targets: 'ground', color: '#a855f7', rarity: 'epic' },
    { id: 'balloon', name: 'Balloon', avatarChar: '🎈', speed: 90, hp: 1390, damage: 798, range: 0, hitSpeed: 3.0, targets: 'buildings', color: '#ef4444', rarity: 'epic', isFlying: true }
  ];

  // List of standard TikTok live gifts available in selector
  const PREDEFINED_GIFTS = [
    { name: 'Tap-Tap Like 👍', emoji: '👍', aliases: ['like', 'tap-tap', 'tap', 'likes', 'tap tap'] },
    { name: 'Follow Host 👤', emoji: '👤', aliases: ['follow', 'ikuti', 'follower'] },
    { name: 'Share Live 📢', emoji: '📢', aliases: ['share', 'bagikan', 'sebar'] },
    { name: 'Salin Tautan 🔗', emoji: '🔗', aliases: ['salin tautan', 'copylink', 'copy link', 'tautan', 'link'] },
    { name: 'Rose 🌹', emoji: '🌹', aliases: ['rose', 'mawar'] },
    { name: 'Donut 🍩', emoji: '🍩', aliases: ['donut', 'doughnut'] },
    { name: 'Buket Bunga 💐', emoji: '💐', aliases: ['buket', 'bunga', 'bouquet'] },
    { name: 'Kerucut Es Krim 🍦', emoji: '🍦', aliases: ['kerucut', 'es krim', 'ice cream', 'icecream'] },
    { name: 'Kecup Jauh 💋', emoji: '💋', aliases: ['kecup', 'kiss'] },
    { name: 'Kopi ☕', emoji: '☕', aliases: ['kopi', 'coffee'] },
    { name: 'Finger Heart 🫰', emoji: '🫰', aliases: ['finger', 'heart'] },
    { name: 'Gamepad 🎮', emoji: '🎮', aliases: ['gamepad', 'game'] },
    { name: 'Weights 🏋️', emoji: '🏋️', aliases: ['weights', 'barbell'] },
    { name: 'Lion 🦁', emoji: '🦁', aliases: ['lion', 'singa'] },
    { name: 'Balloon 🎈', emoji: '🎈', aliases: ['balloon', 'balon'] },
    { name: 'Star ⭐', emoji: '⭐', aliases: ['star', 'bintang'] },
    { name: 'Sun ☀️', emoji: '☀️', aliases: ['sun', 'matahari'] },
    { name: 'Perfume / Cap 🧢', emoji: '🧢', aliases: ['cap', 'perfume'] },
    { name: 'Lightning ⚡', emoji: '⚡', aliases: ['lightning', 'petir'] },
    
    // Newly added TikTok Live Gifts:
    { name: 'Tepuk Tangan 👏', emoji: '👏', aliases: ['tepuk tangan', 'tepuk', 'applause', 'clap'] },
    { name: 'Headphone 🎧', emoji: '🎧', aliases: ['headphone', 'headphones', 'headset'] },
    { name: 'Aku Cinta Kamu 🫶', emoji: '🫶', aliases: ['aku cinta kamu', 'love you', 'i love you', 'cinta kamu'] },
    { name: 'Peluk Erat 🫂', emoji: '🫂', aliases: ['peluk erat', 'peluk', 'hug'] },
    { name: 'Topi dan Kumis 🎩', emoji: '🎩', aliases: ['topi dan kumis', 'topi', 'kumis', 'hat and mustache'] },
    { name: 'Aroma Cinta 💖', emoji: '💖', aliases: ['aroma cinta', 'aroma', 'scent of love'] },
    { name: 'Tiket Perjalanan 🎫', emoji: '🎫', aliases: ['tiket perjalanan', 'tiket', 'travel ticket', 'ticket'] },
    { name: 'Pop 🍿', emoji: '🍿', aliases: ['pop', 'popcorn'] },
    { name: 'Irisan Kue 🍰', emoji: '🍰', aliases: ['irisan kue', 'kue', 'cake slice', 'cake'] },
    { name: 'TikTok 🎵', emoji: '🎵', aliases: ['tiktok'] },
    { name: 'Bola Berputar ⚽', emoji: '⚽', aliases: ['bola berputar', 'bola', 'football', 'soccer'] },
    { name: 'Rosa 🥀', emoji: '🥀', aliases: ['rosa'] }
  ];

  // Gift Spawning Deck Configuration Mappings
  const DEFAULT_MAPPINGS = [
    { id: 'm1', triggerName: 'Tap-Tap Like 👍', aliases: ['like', 'tap-tap', 'tap', 'likes'], cardId: 'goblins', minAmount: 1, targetTeam: 'user_team', iconEmoji: '👍', spawnPos: 'king' },
    { id: 'm2', triggerName: 'Rose 🌹', aliases: ['rose', 'mawar'], cardId: 'knight', minAmount: 5, targetTeam: 'user_team', iconEmoji: '🌹', spawnPos: 'king' },
    { id: 'm3', triggerName: 'Kecup Jauh 💋', aliases: ['kecup', 'kiss', 'cap', 'perfume'], cardId: 'musketeer', minAmount: 5, targetTeam: 'user_team', iconEmoji: '💋', spawnPos: 'king' },
    { id: 'm4', triggerName: 'Donut 🍩', aliases: ['donut', 'doughnut', 'star'], cardId: 'wizard', minAmount: 5, targetTeam: 'user_team', iconEmoji: '🍩', spawnPos: 'king' },
    { id: 'm5', triggerName: 'Buket Bunga 💐', aliases: ['buket', 'bunga', 'bouquet', 'sun', 'flower'], cardId: 'baby_dragon', minAmount: 5, targetTeam: 'user_team', iconEmoji: '💐', spawnPos: 'king' },
    { id: 'm6', triggerName: 'Kerucut Es Krim 🍦', aliases: ['kerucut', 'es krim', 'ice cream', 'icecream', 'krim'], cardId: 'archers', minAmount: 5, targetTeam: 'user_team', iconEmoji: '🍦', spawnPos: 'king' },
    { id: 'm7', triggerName: 'Kopi ☕', aliases: ['kopi', 'coffee', 'lightning'], cardId: 'hog_rider', minAmount: 5, targetTeam: 'user_team', iconEmoji: '☕', spawnPos: 'king' },
    { id: 'm8', triggerName: 'Finger Heart 🫰', aliases: ['finger', 'heart'], cardId: 'valkyrie', minAmount: 5, targetTeam: 'user_team', iconEmoji: '🫰', spawnPos: 'king' },
    { id: 'm9', triggerName: 'Gamepad 🎮', aliases: ['gamepad', 'game'], cardId: 'giant', minAmount: 5, targetTeam: 'user_team', iconEmoji: '🎮', spawnPos: 'king' },
    { id: 'm10', triggerName: 'Weights 🏋️', aliases: ['weights', 'barbell'], cardId: 'pekka', minAmount: 5, targetTeam: 'user_team', iconEmoji: '🏋️', spawnPos: 'king' },
    { id: 'm11', triggerName: 'Balloon 🎈', aliases: ['balloon', 'balon'], cardId: 'balloon', minAmount: 5, targetTeam: 'user_team', iconEmoji: '🎈', spawnPos: 'king' }
  ];

  let MAPPINGS = DEFAULT_MAPPINGS;
  try {
    const saved = readPersistentRaw('customMappings');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        MAPPINGS = parsed;
      }
    }
  } catch(e) {}

  // Match Configuration and state parameters
  let matchDuration = parseInt(readPersistentRaw('cr_match_duration')) || 600; // 10 mins default
  let timeLeft = matchDuration;
  let unitSpeedMultiplier = parseFloat(readPersistentRaw('cr_speed_mult')) || 0.012; // Walker speed standard
  let gameStatus = 'playing'; // 'playing' | 'round_ended' | 'ended'
  let winnerTeam = null;
  let restartTimerInterval = null;
  let redSessionWins = 0;
  let blueSessionWins = 0;

  let teamMode = readPersistentRaw('cr_team_mode') || 'chat_text'; // 'chat_text' | 'auto_balance'
  let redKeywords = ['merah', 'red', '🔴', '1'];
  let blueKeywords = ['biru', 'blue', '🔵', '2'];

  let redTeamLikes = 0;
  let blueTeamLikes = 0;

  const viewersList = new Map(); // stores assigned team details
  let activeAlerts = [];

  // Member Join Trigger Configuration
  let joinMapping = {
    enabled: true,
    cardId: 'giant',
    amount: 1
  };
  try {
    const savedJoin = readPersistentRaw('joinMapping');
    if (savedJoin) {
      Object.assign(joinMapping, JSON.parse(savedJoin));
    }
  } catch(e) {}

  // ========================================================
  // 2. EMBEDDED DECKS RENDER
  // ========================================================
  let enabledCardsMap = {
    goblins: true,
    knight: true,
    archers: true,
    musketeer: true,
    wizard: true,
    baby_dragon: true,
    valkyrie: true,
    giant: true,
    hog_rider: true,
    pekka: true,
    balloon: true
  };

  try {
    const saved = readPersistentRaw('enabledCardsMap');
    if (saved) {
      Object.assign(enabledCardsMap, JSON.parse(saved));
    }
  } catch (e) {
    console.error('Failed to parse enabledCardsMap', e);
  }

  function renderDecks() {
    const blueList = document.getElementById('blueDeckScroll');
    const redList = document.getElementById('redDeckScroll');
    blueList.innerHTML = '';
    redList.innerHTML = '';

    let visibleCount = 0;

    MAPPINGS.forEach(m => {
      if (enabledCardsMap[m.cardId] === false) return;

      const card = ALL_CARDS.find(c => c.id === m.cardId);
      if (!card) return;

      // Exclude action triggers (Follow, Share, Salin Tautan, Tap-Tap Like) from side deck panel display
      const tn = (m.triggerName || '').toLowerCase();
      const isActionTrigger = tn.includes('follow') || tn.includes('share') || tn.includes('salin') || tn.includes('tautan') || tn.includes('copylink') || tn.includes('link') || tn.includes('like') || tn.includes('tap');
      if (isActionTrigger) return;

      visibleCount++;

      const spawnCount = m.minAmount || 5;
      const cardImgSrc = unitImageFiles[m.cardId] || assetUrl(`/assets/img/${m.cardId}.png`);

      // Blue Deck Item
      const blueItem = document.createElement('div');
      blueItem.className = 'deck-item';
      blueItem.title = `${card.name}: Gift ${m.triggerName} (Spawn x${spawnCount})`;
      blueItem.onclick = () => spawnDeckCard(m.cardId, 'blue', m.triggerName, m.iconEmoji, spawnCount);
      blueItem.innerHTML = `
        <img src="${cardImgSrc}" class="deck-img" alt="${card.name}" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';">
        <span class="deck-emoji" style="display:none;">${card.avatarChar}</span>
        <span class="deck-cost">${m.iconEmoji}</span>
      `;
      blueList.appendChild(blueItem);

      // Red Deck Item
      const redItem = document.createElement('div');
      redItem.className = 'deck-item';
      redItem.title = `${card.name}: Gift ${m.triggerName} (Spawn x${spawnCount})`;
      redItem.onclick = () => spawnDeckCard(m.cardId, 'red', m.triggerName, m.iconEmoji, spawnCount);
      redItem.innerHTML = `
        <img src="${cardImgSrc}" class="deck-img" alt="${card.name}" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';">
        <span class="deck-emoji" style="display:none;">${card.avatarChar}</span>
        <span class="deck-cost">${m.iconEmoji}</span>
      `;
      redList.appendChild(redItem);
    });

    document.getElementById('blueCardCount').textContent = `${visibleCount}k`;
    document.getElementById('redCardCount').textContent = `${visibleCount}k`;
  }

  function spawnDeckCard(cardId, team, name, emoji, count = 5) {
    if (gameStatus !== 'playing') return;
    spawnCardForTeam(cardId, team, count);
    const card = ALL_CARDS.find(c => c.id === cardId);
    triggerAlertBanner('Streamer', team, name, `Spawn ${card ? card.name : cardId} x${count}`, emoji);
  }

  // ========================================================
  // 3. GAME PLAY STATE ENGINE & PATHFINDING
  // ========================================================
  let towers = [];
  let units = [];
  let projectiles = [];
  let spellEffects = [];
  let floatingDmgs = [];
  let deathEffects = [];

  // Configurable Tower HP
  let configKingHp = parseInt(readPersistentRaw('cr_king_hp')) || 4000;
  let configPrincessHp = parseInt(readPersistentRaw('cr_princess_hp')) || 2500;

  function initArenaTowers() {
    towers = [
      // Blue Team Towers (Bottom)
      // King Tower at y: 590
      { id: 'blue_king', type: 'king', side: 'blue', x: 240, y: 590, hp: configKingHp, maxHp: configKingHp, damage: 110, range: 210, lastAttackTime: 0 },
      // Left & Right Princess Towers moved back slightly at y: 535
      { id: 'blue_p1', type: 'princess', side: 'blue', x: 105, y: 535, hp: configPrincessHp, maxHp: configPrincessHp, damage: 90, range: 220, lastAttackTime: 0 },
      { id: 'blue_p2', type: 'princess', side: 'blue', x: 375, y: 535, hp: configPrincessHp, maxHp: configPrincessHp, damage: 90, range: 220, lastAttackTime: 0 },

      // Red Team Towers (Top)
      // King Tower at top y: 115
      { id: 'red_king', type: 'king', side: 'red', x: 240, y: 115, hp: configKingHp, maxHp: configKingHp, damage: 110, range: 210, lastAttackTime: 0 },
      // Left & Right Princess Towers moved back slightly at y: 170
      { id: 'red_p1', type: 'princess', side: 'red', x: 105, y: 170, hp: configPrincessHp, maxHp: configPrincessHp, damage: 90, range: 220, lastAttackTime: 0 },
      { id: 'red_p2', type: 'princess', side: 'red', x: 375, y: 170, hp: configPrincessHp, maxHp: configPrincessHp, damage: 90, range: 220, lastAttackTime: 0 }
    ];
  }

  function spawnCardForTeam(cardId, team, count = 1, posMode = 'king') {
    if (gameStatus !== 'playing') return;

    const card = ALL_CARDS.find(c => c.id === cardId) || ALL_CARDS[0];
    const jitterX = (Math.random() - 0.5) * 44;
    const jitterY = (Math.random() - 0.5) * 20;

    let startX = 240 + jitterX;
    let startY = team === 'blue' ? 550 + jitterY : 170 + jitterY;

    if (posMode === 'bridge') {
      startX = (Math.random() > 0.5 ? 120 : 360) + jitterX;
      startY = team === 'blue' ? 400 : 320;
    } else if (posMode === 'frontline') {
      startX = 100 + Math.random() * 280;
      startY = team === 'blue' ? 420 : 300;
    }

    const isFlying = !!card.isFlying;
    const canJumpRiver = !!card.canJumpRiver;

    const isGoblin = card.id === 'goblins';
    const baseSpeed = isGoblin ? 210 : card.speed;

    for (let i = 0; i < count; i++) {
      const offsetX = (i - (count - 1) / 2) * 22;
      units.push({
        id: 'unit_' + Math.random().toString(36).substring(2, 8),
        cardId: card.id,
        name: card.name,
        side: team,
        x: startX + offsetX,
        y: startY,
        hp: card.hp,
        maxHp: card.hp,
        damage: card.damage,
        speed: baseSpeed * unitSpeedMultiplier,
        range: card.range * 30,
        hitSpeed: card.hitSpeed,
        targets: card.targets,
        lastAttackTime: 0,
        radius: 13,
        isFlying,
        canJumpRiver,
        avatarChar: card.avatarChar,
        color: card.color,
        animFrame: 0,
        isAttacking: false,
        targetX: startX,
        targetY: team === 'blue' ? 115 : 590
      });
    }

    playSound('drop');
  }

  function getNextStepPos(cx, cy, tx, ty, canPass, speed) {
    let wayX = tx;
    let wayY = ty;
    const RIVER_TOP = 342;
    const RIVER_BOTTOM = 358;

    if (!canPass) {
      const isUnitTop = cy < RIVER_TOP;
      const isUnitBottom = cy > RIVER_BOTTOM;
      const isDestTop = ty < RIVER_TOP;
      const isDestBottom = ty > RIVER_BOTTOM;

      if (isUnitBottom && isDestTop) {
        const bridgeX = cx <= 240 ? 120 : 360;
        if (cy > RIVER_BOTTOM + 4) {
          wayX = bridgeX;
          wayY = RIVER_BOTTOM + 4;
        } else {
          wayX = bridgeX;
          wayY = RIVER_TOP - 10;
        }
      } else if (isUnitTop && isDestBottom) {
        const bridgeX = cx <= 240 ? 120 : 360;
        if (cy < RIVER_TOP - 4) {
          wayX = bridgeX;
          wayY = RIVER_TOP - 4;
        } else {
          wayX = bridgeX;
          wayY = RIVER_BOTTOM + 10;
        }
      }
    }

    const dx = wayX - cx;
    const dy = wayY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist <= speed || dist === 0) {
      return { x: wayX, y: wayY };
    }

    return {
      x: cx + (dx / dist) * speed,
      y: cy + (dy / dist) * speed
    };
  }

  // ========================================================
  // 4. MAIN GAME TICK REFRESH LOOP
  // ========================================================
  let lastTick = Date.now();

  function tickGame() {
    if (gameStatus !== 'playing') return;

    const now = Date.now();
    const damageToUnits = {};
    const damageToTowers = {};

    // A) Process projectile travel & impacts
    const nextProjectiles = [];
    projectiles.forEach(p => {
      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= p.speed || dist < 14) {
        // Projectile hit!
        if (p.targetType === 'unit') {
          damageToUnits[p.targetId] = (damageToUnits[p.targetId] || 0) + p.damage;
        } else {
          damageToTowers[p.targetId] = (damageToTowers[p.targetId] || 0) + p.damage;
        }

        floatingDmgs.push({
          id: 'dmg_' + Math.random(),
          x: p.targetX,
          y: p.targetY - 10,
          amount: p.damage,
          createdAt: now
        });
        
        if (p.projectileType === 'cannon_fireball' || p.sourceName === 'King Tower') {
          // King Tower Cannon Fireball Impact explosion
          playSound('meriam_hit');
          const blastParticles = [];
          for (let i = 0; i < 18; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = 1.2 + Math.random() * 4.2;
            blastParticles.push({
              x: p.targetX,
              y: p.targetY,
              vx: Math.cos(angle) * spd,
              vy: Math.sin(angle) * spd,
              radius: 3 + Math.random() * 4.5,
              color: Math.random() > 0.4 ? '#f97316' : (Math.random() > 0.5 ? '#fef08a' : '#ef4444')
            });
          }
          spellEffects.push({
            id: 'fx_' + Math.random(),
            type: 'cannon_fireball_explosion',
            x: p.targetX,
            y: p.targetY,
            createdAt: now,
            duration: 550,
            particles: blastParticles,
            maxRadius: 30
          });
        } else if (p.sourceName === 'Archers' || p.sourceName === 'Princess Tower' || p.sourceName === 'Tower') {
          playSound('panah');
        } else if (p.sourceName === 'Balloon') {
          playSound('bom');
        } else if (p.sourceName === 'Baby Dragon' || p.sourceName === 'Wizard') {
          playSound('explode');
        } else {
          playSound('explode');
        }
      } else {
        p.x += (dx / dist) * p.speed;
        p.y += (dy / dist) * p.speed;

        // Record flame trail for Cannon Fireball
        if (p.projectileType === 'cannon_fireball' || p.sourceName === 'King Tower') {
          if (!p.trail) p.trail = [];
          p.trail.unshift({ x: p.x, y: p.y, age: 0 });
          if (p.trail.length > 8) p.trail.pop();
          p.trail.forEach(pt => pt.age++);
        }

        nextProjectiles.push(p);
      }
    });
    projectiles = nextProjectiles;

    // B) Process Unit Actions
    units.forEach(u => {
      let x = u.x;
      let y = u.y;
      u.isAttacking = false;

      let activeEnemyTowers = towers.filter(t => t.side !== u.side && t.hp > 0);
      const activePrincesses = activeEnemyTowers.filter(t => t.type === 'princess');
      if (activePrincesses.length > 0) {
        activeEnemyTowers = activePrincesses;
      }
      let enemyTarget = null;
      let minDist = Infinity;

      const isBuildingOnly = u.targets === 'buildings' || u.name === 'Giant' || u.name === 'Hog Rider' || u.name === 'Balloon';
      const isMelee = u.range <= 60;

      // Scan for enemy troops if not targeting only buildings
      if (!isBuildingOnly) {
        const potentialEnemies = units.filter(enemy => {
          if (enemy.side === u.side || enemy.hp <= 0) return false;
          if (enemy.isFlying && isMelee) return false; // Melee characters cannot hit flyers!
          return true;
        });

        potentialEnemies.forEach(enemy => {
          const d = Math.hypot(enemy.x - x, enemy.y - y);
          if (d < 220 && d < minDist) {
            minDist = d;
            enemyTarget = enemy;
          }
        });
      }

      if (enemyTarget) {
        // Engage enemy troop
        const targetRange = isMelee ? u.radius + enemyTarget.radius + 6 : u.range;
        if (minDist <= targetRange) {
          u.isAttacking = true;
          if (now - u.lastAttackTime >= u.hitSpeed * 1000) {
            u.lastAttackTime = now;
            if (!isMelee) {
              // Ranged projectile fire
              projectiles.push({
                id: 'p_' + Math.random(),
                x, y,
                targetX: enemyTarget.x,
                targetY: enemyTarget.y,
                speed: 16,
                damage: u.damage,
                targetId: enemyTarget.id,
                targetType: 'unit',
                color: u.color,
                char: u.name === 'Archers' ? '🏹' : u.name === 'Musketeer' ? '💥' : '🔥',
                sourceName: u.name
              });
              if (u.name === 'Archers') {
                playSound('panah');
              }
            } else {
              if (u.name === 'Valkyrie' || u.name === 'Valkrie' || u.cardId === 'valkyrie' || u.cardId === 'valkrie') {
                // Valkyrie 360-degree whirlwind spin hits all nearby ground troops!
                const hitEnemies = units.filter(e => e.side !== u.side && e.hp > 0 && !e.isFlying && Math.hypot(e.x - x, e.y - y) <= u.radius + e.radius + 18);
                if (hitEnemies.length > 0) {
                  hitEnemies.forEach(e => {
                    damageToUnits[e.id] = (damageToUnits[e.id] || 0) + u.damage;
                    floatingDmgs.push({
                      id: 'dmg_' + Math.random(),
                      x: e.x,
                      y: e.y - 12,
                      amount: u.damage,
                      createdAt: now
                    });
                  });
                } else {
                  damageToUnits[enemyTarget.id] = (damageToUnits[enemyTarget.id] || 0) + u.damage;
                  floatingDmgs.push({
                    id: 'dmg_' + Math.random(),
                    x: enemyTarget.x,
                    y: enemyTarget.y - 12,
                    amount: u.damage,
                    createdAt: now
                  });
                }
              } else {
                damageToUnits[enemyTarget.id] = (damageToUnits[enemyTarget.id] || 0) + u.damage;
                floatingDmgs.push({
                  id: 'dmg_' + Math.random(),
                  x: enemyTarget.x,
                  y: enemyTarget.y - 12,
                  amount: u.damage,
                  createdAt: now
                });
              }
              
              if (u.name === 'Knight' || u.name === 'Valkyrie' || u.name === 'Valkrie' || u.name === 'PEKKA') {
                playSound('pedang');
              } else if (u.name === 'Giant' || u.name === 'Hog Rider' || u.name === 'Goblins') {
                playSound('pukulan');
              } else if (u.name === 'Balloon') {
                playSound('bom');
              } else {
                playSound('pukulan');
              }
            }
          }
        } else {
          const step = getNextStepPos(x, y, enemyTarget.x, enemyTarget.y, u.isFlying || u.canJumpRiver, u.speed);
          u.x = step.x;
          u.y = step.y;
        }
      } else if (activeEnemyTowers.length > 0) {
        // Attack enemy towers
        let closestTower = activeEnemyTowers[0];
        let tDist = Math.hypot(closestTower.x - x, closestTower.y - y);

        activeEnemyTowers.forEach(t => {
          const d = Math.hypot(t.x - x, t.y - y);
          if (d < tDist) {
            tDist = d;
            closestTower = t;
          }
        });

        const towerRadius = closestTower.type === 'king' ? 26 : 20;
        const targetRange = isMelee ? u.radius + towerRadius + 6 : u.range;

        if (tDist <= targetRange) {
          u.isAttacking = true;
          if (now - u.lastAttackTime >= u.hitSpeed * 1000) {
            u.lastAttackTime = now;
            if (!isMelee) {
              projectiles.push({
                id: 'p_' + Math.random(),
                x, y,
                targetX: closestTower.x,
                targetY: closestTower.y,
                speed: 16,
                damage: u.damage,
                targetId: closestTower.id,
                targetType: 'tower',
                color: u.color,
                char: u.name === 'Archers' ? '🏹' : u.name === 'Musketeer' ? '💥' : '🔥',
                sourceName: u.name
              });
              if (u.name === 'Archers') {
                playSound('panah');
              }
            } else {
              damageToTowers[closestTower.id] = (damageToTowers[closestTower.id] || 0) + u.damage;
              floatingDmgs.push({
                id: 'dmg_' + Math.random(),
                x: closestTower.x,
                y: closestTower.y - 15,
                amount: u.damage,
                createdAt: now
              });
              
              if (u.name === 'Knight' || u.name === 'Valkyrie' || u.name === 'PEKKA') {
                playSound('pedang');
              } else if (u.name === 'Giant' || u.name === 'Hog Rider' || u.name === 'Goblins') {
                playSound('pukulan');
              } else if (u.name === 'Balloon') {
                playSound('bom');
              } else {
                playSound('pukulan');
              }
            }
          }
        } else {
          const step = getNextStepPos(x, y, closestTower.x, closestTower.y, u.isFlying || u.canJumpRiver, u.speed);
          u.x = step.x;
          u.y = step.y;
        }
      }

      u.animFrame++;
    });

    // C) Process Towers defense shooting
    towers.forEach(t => {
      if (t.hp <= 0) return;
      const enemies = units.filter(e => e.side !== t.side && e.hp > 0);
      let closestEnemy = null;
      let minD = Infinity;

      enemies.forEach(e => {
        const d = Math.hypot(e.x - t.x, e.y - t.y);
        if (d <= t.range && d < minD) {
          minD = d;
          closestEnemy = e;
        }
      });

      const isKing = t.type === 'king';
      const attackCooldown = isKing ? 1200 : 1000;

      if (closestEnemy && now - t.lastAttackTime >= attackCooldown) {
        t.lastAttackTime = now;
        const startYOffset = isKing ? (t.side === 'blue' ? -20 : 20) : (t.side === 'blue' ? -12 : 12);
        const startX = t.x;
        const startY = t.y + startYOffset;
        const initialDist = Math.hypot(closestEnemy.x - startX, closestEnemy.y - startY);

        if (isKing) {
          // KING TOWER WITH CANNON: Shoots Flaming Cannonball / Bola Api
          projectiles.push({
            id: 'p_t_' + Math.random(),
            x: startX,
            y: startY,
            startX: startX,
            startY: startY,
            targetX: closestEnemy.x,
            targetY: closestEnemy.y,
            speed: 14,
            damage: t.damage || 110,
            targetId: closestEnemy.id,
            targetType: 'unit',
            color: '#f97316',
            char: '🔥',
            projectileType: 'cannon_fireball',
            sourceName: 'King Tower',
            side: t.side,
            initialDist: initialDist || 100,
            trail: []
          });
          playSound('meriam');
        } else {
          // PRINCESS TOWER: Shoots Arrow
          projectiles.push({
            id: 'p_t_' + Math.random(),
            x: startX,
            y: startY,
            startX: startX,
            startY: startY,
            targetX: closestEnemy.x,
            targetY: closestEnemy.y,
            speed: 18,
            damage: t.damage || 90,
            targetId: closestEnemy.id,
            targetType: 'unit',
            color: t.side === 'blue' ? '#38bdf8' : '#ef4444',
            char: '🏹',
            projectileType: 'arrow',
            sourceName: 'Princess Tower',
            side: t.side,
            initialDist: initialDist || 100
          });
          playSound('panah');
        }
      }
    });

    // D) Apply damages & Filter deceased entities
    const remainingUnits = [];
    units.forEach(u => {
      const dmg = damageToUnits[u.id] || 0;
      u.hp -= dmg;
      if (u.hp <= 0) {
        deathEffects.push({
          id: 'd_' + Math.random(),
          x: u.x, y: u.y,
          createdAt: now,
          cardId: u.cardId || u.id || u.name,
          side: u.side
        });
      } else {
        remainingUnits.push(u);
      }
    });
    units = remainingUnits;

    // Apply damages on towers
    towers.forEach(t => {
      const dmg = damageToTowers[t.id] || 0;
      if (t.hp > 0 && t.hp - dmg <= 0) {
        playSound('lightning');
      }
      t.hp = Math.max(0, t.hp - dmg);
    });

    // Papan Skor Atas mencatat jumlah kemenangan masing-masing tim dalam 1 babak pertandingan
    updateSessionScoreboard();

    // Kemenangan bernilai 1 jika SEMUA Tower musuh berhasil dihancurkan
    const blueKing = towers.find(t => t.id === 'blue_king');
    const redKing = towers.find(t => t.id === 'red_king');
    const blueP1 = towers.find(t => t.id === 'blue_p1');
    const blueP2 = towers.find(t => t.id === 'blue_p2');
    const redP1 = towers.find(t => t.id === 'red_p1');
    const redP2 = towers.find(t => t.id === 'red_p2');

    const blueAllDestroyed = blueKing && blueP1 && blueP2 && blueKing.hp <= 0 && blueP1.hp <= 0 && blueP2.hp <= 0;
    const redAllDestroyed = redKing && redP1 && redP2 && redKing.hp <= 0 && redP1.hp <= 0 && redP2.hp <= 0;

    if ((blueAllDestroyed || redAllDestroyed) && gameStatus === 'playing') {
      const roundWinner = (blueAllDestroyed && redAllDestroyed)
        ? 'draw'
        : (redAllDestroyed ? 'blue' : 'red');
      finishRound(roundWinner);
    }

    // Filter out expired visuals
    floatingDmgs = floatingDmgs.filter(fd => now - fd.createdAt < 750);
    deathEffects = deathEffects.filter(de => now - de.createdAt < 900);
    spellEffects = spellEffects.filter(se => now - se.createdAt < (se.duration || 600));
  }

  // ========================================================
  // 5. CANVAS RENDER GRAPHICS STAGE & TOWER SPRITES
  // ========================================================
  const towerImages = {
    blue_king: new Image(),
    blue_princess: new Image(),
    red_king: new Image(),
    red_princess: new Image()
  };
  const processedTowerCanvases = {
    blue_king: null,
    blue_princess: null,
    red_king: null,
    red_princess: null
  };

  towerImages.blue_king.crossOrigin = 'anonymous';
  towerImages.blue_king.src = assetUrl('/assets/img/blue_king_tower.jpg');
  towerImages.blue_princess.crossOrigin = 'anonymous';
  towerImages.blue_princess.src = assetUrl('/assets/img/blue_princess_tower.jpg');
  towerImages.red_king.crossOrigin = 'anonymous';
  towerImages.red_king.src = assetUrl('/assets/img/red_king_tower.jpg');
  towerImages.red_princess.crossOrigin = 'anonymous';
  towerImages.red_princess.src = assetUrl('/assets/img/red_princess_tower.jpg');

  // Character Troop PNG Images Setup (Red Team facing downwards towards Blue, Blue Team facing upwards towards Red)
  const unitImageFiles = {
    // Blue Team Troops (facing UPWARDS towards Red Team at the top)
    blue_goblins: assetUrl('/assets/img/blue_goblin.png'),
    blue_knight: assetUrl('/assets/img/blue_knight.png'),
    blue_archers: assetUrl('/assets/img/blue_archer.png'),
    blue_musketeer: assetUrl('/assets/img/blue_musketeer.png'),
    blue_wizard: assetUrl('/assets/img/blue_wizard.png'),
    blue_baby_dragon: assetUrl('/assets/img/blue_babydragon.png'),
    blue_valkyrie: assetUrl('/assets/img/blue_valkyrie.png'),
    blue_valkrie: assetUrl('/assets/img/blue_valkrie.png'),
    blue_giant: assetUrl('/assets/img/blue_giant.png'),
    blue_hog_rider: assetUrl('/assets/img/blue_hogrider.png'),
    blue_pekka: assetUrl('/assets/img/blue_pekka.png'),
    blue_balloon: assetUrl('/assets/img/blue_balloon.png'),

    // Red Team Troops (facing DOWNWARDS towards Blue Team at the bottom)
    red_goblins: assetUrl('/assets/img/goblin.png'),
    red_knight: assetUrl('/assets/img/knight.png'),
    red_archers: assetUrl('/assets/img/archer.png'),
    red_musketeer: assetUrl('/assets/img/musketeer.png'),
    red_wizard: assetUrl('/assets/img/wizard.png'),
    red_baby_dragon: assetUrl('/assets/img/babydragon.png'),
    red_valkyrie: assetUrl('/assets/img/valkrie.png'),
    red_valkrie: assetUrl('/assets/img/valkrie.png'),
    red_giant: assetUrl('/assets/img/giant.png'),
    red_hog_rider: assetUrl('/assets/img/hogrider.png'),
    red_pekka: assetUrl('/assets/img/pekka.png'),
    red_balloon: assetUrl('/assets/img/balloon.png'),

    // Standard Fallbacks
    goblins: assetUrl('/assets/img/goblin.png'),
    knight: assetUrl('/assets/img/knight.png'),
    archers: assetUrl('/assets/img/archer.png'),
    musketeer: assetUrl('/assets/img/musketeer.png'),
    wizard: assetUrl('/assets/img/wizard.png'),
    baby_dragon: assetUrl('/assets/img/babydragon.png'),
    valkyrie: assetUrl('/assets/img/valkrie.png'),
    valkrie: assetUrl('/assets/img/valkrie.png'),
    giant: assetUrl('/assets/img/giant.png'),
    hog_rider: assetUrl('/assets/img/hogrider.png'),
    pekka: assetUrl('/assets/img/pekka.png'),
    balloon: assetUrl('/assets/img/balloon.png')
  };

  const blueGiantWalkImg = new Image();
  blueGiantWalkImg.crossOrigin = 'anonymous';
  blueGiantWalkImg.src = assetUrl('/assets/img/blue_giant_walk.gif');

  const blueGiantAttackImg = new Image();
  blueGiantAttackImg.crossOrigin = 'anonymous';
  blueGiantAttackImg.src = assetUrl('/assets/img/blue_giant_attack.gif');

  const bluePekkaWalkImg = new Image();
  bluePekkaWalkImg.crossOrigin = 'anonymous';
  bluePekkaWalkImg.src = assetUrl('/assets/img/blue_pekka_walk.gif');

  const bluePekkaAttackImg = new Image();
  bluePekkaAttackImg.crossOrigin = 'anonymous';
  bluePekkaAttackImg.src = assetUrl('/assets/img/blue_pekka_attack.gif');

  let blueGiantWalkFrames = [];
  let blueGiantAttackFrames = [];
  let bluePekkaWalkFrames = [];
  let bluePekkaAttackFrames = [];

  function loadGifFrames(url, callback, retryCount = 0) {
    const bustUrl = url + (url.includes('?') ? '&' : '?') + 'v=' + Date.now();

    // Strategy 1: Direct fetch + GifReader decode (fast, zero intermediate copies, bypasses stale browser XHR cache)
    if (typeof gifler !== 'undefined' && gifler.GifReader) {
      fetch(bustUrl)
        .then(res => {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.arrayBuffer();
        })
        .then(buf => {
          if (!buf || buf.byteLength < 14) throw new Error('Buffer too small');
          const reader = new gifler.GifReader(new Uint8Array(buf));
          const numFrames = reader.numFrames();
          if (numFrames <= 0) throw new Error('No frames found in GIF');
          const decoded = [];
          const width = reader.width;
          const height = reader.height;
          for (let i = 0; i < numFrames; i++) {
            const c = document.createElement('canvas');
            c.width = width;
            c.height = height;
            const ctx = c.getContext('2d');
            const imgData = ctx.createImageData(width, height);
            reader.decodeAndBlitFrameRGBA(i, imgData.data);
            ctx.putImageData(imgData, 0, 0);
            decoded.push(c);
          }
          if (decoded.length > 0) {
            console.log(`[RoyaleBattle] Successfully loaded ${decoded.length} frames for ${url}`);
            callback(decoded);
          }
        })
        .catch(err => {
          console.warn(`[RoyaleBattle] Direct GifReader error for ${url}:`, err);
          tryGiflerFallback(bustUrl, callback);
        });
      return;
    }

    if (typeof gifler === 'undefined') {
      if (retryCount < 30) {
        setTimeout(() => loadGifFrames(url, callback, retryCount + 1), 150);
      } else {
        console.warn('[RoyaleBattle] Gifler library unavailable for:', url);
      }
      return;
    }

    tryGiflerFallback(bustUrl, callback);
  }

  function tryGiflerFallback(url, callback) {
    try {
      const g = gifler(url);
      g.get(function(anim) {
        try {
          if (!anim || !anim._frames || anim._frames.length === 0) return;
          const decoded = [];
          const width = anim.width;
          const height = anim.height;
          anim._frames.forEach(frameInfo => {
            const c = document.createElement('canvas');
            c.width = width;
            c.height = height;
            const ctx = c.getContext('2d');
            const imgData = ctx.createImageData(width, height);
            imgData.data.set(frameInfo.pixels);
            ctx.putImageData(imgData, 0, 0);
            decoded.push(c);
          });
          if (decoded.length > 0) {
            console.log(`[RoyaleBattle] Fallback loaded ${decoded.length} frames for ${url}`);
            callback(decoded);
          }
        } catch (innerErr) {
          console.warn('Error processing GIF frames:', innerErr);
        }
      });
    } catch (err) {
      console.warn('Gifler fallback error:', err);
    }
  }

  loadGifFrames(assetUrl('/assets/img/blue_giant_walk.gif'), (frames) => {
    blueGiantWalkFrames = frames;
  });
  loadGifFrames(assetUrl('/assets/img/blue_giant_attack.gif'), (frames) => {
    blueGiantAttackFrames = frames;
  });
  loadGifFrames(assetUrl('/assets/img/blue_pekka_walk.gif'), (frames) => {
    bluePekkaWalkFrames = frames;
  });
  loadGifFrames(assetUrl('/assets/img/blue_pekka_attack.gif'), (frames) => {
    bluePekkaAttackFrames = frames;
  });

  const unitImages = {};
  const processedUnitCanvases = {};

  Object.keys(unitImageFiles).forEach(key => {
    unitImages[key] = new Image();
    unitImages[key].crossOrigin = 'anonymous';
    unitImages[key].src = unitImageFiles[key];
    processedUnitCanvases[key] = null;
  });

  function processImageToTransparentCanvas(img) {
    if (!img || !img.complete || img.naturalWidth === 0) return null;
    try {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, c.width, c.height);
      const data = imgData.data;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        // Make solid black or white background transparent like PNG
        if (r < 38 && g < 38 && b < 38) {
          data[i + 3] = 0;
        } else if (r > 240 && g > 240 && b > 240) {
          data[i + 3] = 0;
        }
      }
      ctx.putImageData(imgData, 0, 0);
      return c;
    } catch (e) {
      return img;
    }
  }

  function getTowerDrawable(key) {
    if (processedTowerCanvases[key]) return processedTowerCanvases[key];
    const img = towerImages[key];
    if (img && img.complete && img.naturalWidth !== 0) {
      processedTowerCanvases[key] = processImageToTransparentCanvas(img);
      return processedTowerCanvases[key];
    }
    return null;
  }

  function getUnitDrawable(cardId, side = 'red') {
    if (!cardId) return null;
    const cleanKey = cardId.toLowerCase().replace(/[^a-z0-9_]/g, '');
    const prefix = side === 'blue' ? 'blue_' : 'red_';
    const sideKey = prefix + cleanKey;

    let matchedKey = null;

    if (unitImages[sideKey]) {
      matchedKey = sideKey;
    } else {
      matchedKey = Object.keys(unitImages).find(k => k.startsWith(prefix) && (cleanKey.includes(k.replace(prefix, '')) || k.replace(prefix, '').includes(cleanKey)));
    }

    if (!matchedKey) {
      if (unitImages[cleanKey]) {
        matchedKey = cleanKey;
      } else {
        matchedKey = Object.keys(unitImages).find(k => cleanKey.includes(k) || k.includes(cleanKey));
      }
    }

    if (!matchedKey) return null;

    if (processedUnitCanvases[matchedKey]) return processedUnitCanvases[matchedKey];
    const img = unitImages[matchedKey];
    if (img && img.complete && img.naturalWidth !== 0) {
      processedUnitCanvases[matchedKey] = processImageToTransparentCanvas(img);
      return processedUnitCanvases[matchedKey];
    }
    return null;
  }

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const bgCanvas = document.getElementById('bgCanvas');
  const bgCtx = bgCanvas ? bgCanvas.getContext('2d') : null;

  function renderBackground() {
    if (!bgCtx) return;
    bgCtx.clearRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

    // Arena lines grid patterns
    bgCtx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
    bgCtx.lineWidth = 1;
    for (let x = 0; x < FIELD_WIDTH; x += 30) {
      bgCtx.beginPath();
      bgCtx.moveTo(x, 0);
      bgCtx.lineTo(x, FIELD_HEIGHT);
      bgCtx.stroke();
    }
  }

  function renderArena() {
    ctx.clearRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

    // Render Towers
    towers.forEach(t => {
      const isDead = t.hp <= 0;
      const isKing = t.type === 'king';
      const towerWidth = isKing ? 92 : 76;
      const towerHeight = isKing ? 92 : 76;

      ctx.save();

      if (!isDead) {
        // Soft drop-shadow under the tower (transparent base)
        ctx.beginPath();
        ctx.ellipse(t.x, t.y + (isKing ? 26 : 20), towerWidth * 0.42, towerHeight * 0.18, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fill();

        // Tower Sprite Image (Transparent PNG Canvas)
        const imgKey = `${t.side}_${isKing ? 'king' : 'princess'}`;
        const drawable = getTowerDrawable(imgKey);
        if (drawable) {
          ctx.drawImage(drawable, t.x - towerWidth / 2, t.y - towerHeight / 2 - 2, towerWidth, towerHeight);
        } else {
          // Fallback if image loading
          ctx.beginPath();
          ctx.arc(t.x, t.y, isKing ? 36 : 28, 0, Math.PI * 2);
          ctx.fillStyle = t.side === 'blue' ? '#1d4ed8' : '#b91c1c';
          ctx.fill();
        }

        // Crown / Badge Icon above Tower
        ctx.font = isKing ? '18px sans-serif' : '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isKing ? '👑' : '🏰', t.x, t.y - (isKing ? 38 : 30));
      } else {
        // Destroyed Tower -> Biarkan kosong (empty, no 💥 or circle background)
      }

      // HP Bar UI
      if (!isDead) {
        const barW = isKing ? 58 : 46;
        const hpPercent = Math.max(0, t.hp / t.maxHp);
        const barY = t.y - (isKing ? 54 : 44);
        
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(t.x - barW / 2, barY, barW, 6);
        
        ctx.fillStyle = t.side === 'blue' ? '#38bdf8' : '#ef4444';
        ctx.fillRect(t.x - barW / 2 + 1, barY + 1, (barW - 2) * hpPercent, 4);
        
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(t.x - barW / 2, barY, barW, 6);

        // Display current HP number above HP bar
        ctx.font = 'bold 9px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(`${Math.ceil(t.hp)}`, t.x, barY - 6);
      }
      ctx.restore();
    });

    // Troops and characters (NO CIRCLE BORDER, ENLARGED SPRITES)
    units.forEach(u => {
      try {
      // Bouncing animation strictly limited to Hog Rider & Baby Dragon
      const isBouncingUnit = u.name === 'Hog Rider' || u.name === 'Baby Dragon' || u.cardId === 'hog_rider' || u.cardId === 'baby_dragon';
      const bounce = isBouncingUnit ? Math.sin(u.animFrame * 0.3) * 2.5 : 0;

      const unitRadius = u.radius || 13;
      const isBoss = u.name === 'Giant' || u.name === 'PEKKA' || u.name === 'Hog Rider' || u.name === 'Balloon';
      const isGoblin = u.cardId === 'goblins' || u.name === 'Goblins' || (u.name && u.name.toLowerCase().includes('goblin'));

      // Render dimensions (Goblin height is shortened)
      let renderW = isBoss ? unitRadius * 5.2 : (isGoblin ? unitRadius * 2.8 : unitRadius * 4.2);
      let renderH = isBoss ? unitRadius * 5.2 : (isGoblin ? unitRadius * 1.8 : unitRadius * 4.2);

      // Soft Ground Shadow
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(u.x, u.y + (u.isFlying ? 18 : 10), (renderW / 2) * 0.75, (renderH / 2) * 0.35, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fill();
      ctx.restore();

      // Check if Valkyrie is performing 360 degree horizontal pirouette spin attack
      const isValkyrie = u.name === 'Valkyrie' || u.name === 'Valkrie' || u.cardId === 'valkyrie' || u.cardId === 'valkrie';
      const now = Date.now();
      const spinDuration = 520; // ms for a complete 360 horizontal pirouette spin
      let isSpinning = false;
      let spinProgress = 0;
      let horizontalScaleX = 1;
      let spinAngle = 0;

      if (isValkyrie && u.lastAttackTime && (now - u.lastAttackTime < spinDuration)) {
        isSpinning = true;
        spinProgress = (now - u.lastAttackTime) / spinDuration;
        // 360 degrees horizontal spin
        spinAngle = spinProgress * Math.PI * 2;
        // Cosine wave for smooth horizontal 3D yaw spin (facing front -> side -> back -> other side -> front)
        horizontalScaleX = Math.cos(spinAngle);
      }

      // Render 2.5D Horizontal Whirlwind Axe Slash Trail around spinning Valkyrie
      if (isSpinning) {
        ctx.save();
        ctx.translate(u.x, u.y + bounce + 4);

        const slashRadiusX = (renderW / 2) * 1.35;
        const slashRadiusY = slashRadiusX * 0.42; // Perspective oval ellipse matching ground
        const slashOpacity = Math.sin(spinProgress * Math.PI);

        // Ground/Waist Whirlwind Slash Ellipse Arc
        ctx.beginPath();
        ctx.ellipse(0, 0, slashRadiusX, slashRadiusY, 0, spinAngle - Math.PI * 1.3, spinAngle, false);
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.92 * slashOpacity})`;
        ctx.lineWidth = 4.5 * slashOpacity;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Inner glowing white-hot edge
        ctx.beginPath();
        ctx.ellipse(0, 0, slashRadiusX * 0.78, slashRadiusY * 0.78, 0, spinAngle - Math.PI * 0.8, spinAngle, false);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.95 * slashOpacity})`;
        ctx.lineWidth = 2.5 * slashOpacity;
        ctx.stroke();

        // Flying axe sparks orbiting the horizontal whirlwind
        for (let i = 0; i < 4; i++) {
          const spAngle = spinAngle - (i * 0.5);
          const spX = Math.cos(spAngle) * slashRadiusX;
          const spY = Math.sin(spAngle) * slashRadiusY;
          ctx.beginPath();
          ctx.arc(spX, spY, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(254, 240, 138, ${slashOpacity})`;
          ctx.fill();
        }

        ctx.restore();
      }

      // Render Character Image (Valkyrie standing upright and spinning 360° horizontally kesamping!)
      ctx.save();
      ctx.translate(u.x, u.y + bounce);
      if (isSpinning) {
        // Keeps character upright, spinning horizontally (yaw 360° kesamping)
        ctx.scale(horizontalScaleX, 1);
      }

      const cleanId = (u.cardId || u.name || u.id || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
      const state = u.isAttacking ? 'attack' : 'walk';
      const customKey = `${u.side}_${cleanId}_${state}`;
      const customFrames = customSpriteFrames[customKey];

      let drawnCustom = false;
      if (customFrames && customFrames.length > 0) {
        const frameIndex = Math.floor(u.animFrame * 0.15) % customFrames.length;
        const frameImg = customFrames[frameIndex];
        if (frameImg) {
          ctx.drawImage(frameImg, -renderW / 2, -renderH / 2, renderW, renderH);
          drawnCustom = true;
        }
      }

      if (!drawnCustom) {
        let drawable = null;
        const isBlueGiant = u.side === 'blue' && (cleanId === 'giant' || cleanId.includes('giant') || (u.name && u.name.toLowerCase().includes('giant')));
        const isBluePekka = u.side === 'blue' && (cleanId === 'pekka' || cleanId.includes('pekka') || (u.name && u.name.toLowerCase().includes('pekka')));

        if (isBlueGiant) {
          const framesArray = u.isAttacking ? blueGiantAttackFrames : blueGiantWalkFrames;
          if (framesArray && framesArray.length > 0) {
            const speedMultiplier = u.isAttacking ? 0.35 : 0.32;
            const frameIndex = Math.floor(u.animFrame * speedMultiplier) % framesArray.length;
            const candidate = framesArray[frameIndex];
            if (candidate && candidate.width > 0) {
              drawable = candidate;
            }
          }
          if (!drawable) {
            const fallbackGif = u.isAttacking ? blueGiantAttackImg : blueGiantWalkImg;
            if (fallbackGif && fallbackGif.complete && fallbackGif.naturalWidth > 0) {
              drawable = fallbackGif;
            } else {
              drawable = getUnitDrawable(u.cardId || u.name || u.id, u.side);
            }
          }
        } else if (isBluePekka) {
          const framesArray = u.isAttacking ? bluePekkaAttackFrames : bluePekkaWalkFrames;
          if (framesArray && framesArray.length > 0) {
            const speedMultiplier = u.isAttacking ? 0.35 : 0.30;
            const frameIndex = Math.floor(u.animFrame * speedMultiplier) % framesArray.length;
            const candidate = framesArray[frameIndex];
            if (candidate && candidate.width > 0) {
              drawable = candidate;
            }
          }
          if (!drawable) {
            const fallbackGif = u.isAttacking ? bluePekkaAttackImg : bluePekkaWalkImg;
            if (fallbackGif && fallbackGif.complete && fallbackGif.naturalWidth > 0) {
              drawable = fallbackGif;
            } else {
              drawable = getUnitDrawable(u.cardId || u.name || u.id, u.side);
            }
          }
        } else {
          drawable = getUnitDrawable(u.cardId || u.name || u.id, u.side);
        }

        if (drawable) {
          try {
            ctx.drawImage(drawable, -renderW / 2, -renderH / 2, renderW, renderH);
          } catch (drawErr) {
            ctx.font = `${Math.round(renderH * 0.55)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(u.avatarChar || '⚔️', 0, 1);
          }
        } else {
          // Fallback emoji character if image loading
          ctx.font = `${Math.round(renderH * 0.55)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(u.avatarChar || '⚔️', 0, 1);
        }
      }

      // Small team indicator dot under unit
      if (!isSpinning) {
        ctx.beginPath();
        ctx.arc(0, (renderH / 2) + 2, 3, 0, Math.PI * 2);
        ctx.fillStyle = u.side === 'blue' ? '#38bdf8' : '#ef4444';
        ctx.fill();
      }

      ctx.restore();

      // HP Bar Indicator
      const barW = isBoss ? 58 : (isGoblin ? 26 : 34);
      const barH = isBoss ? 8 : 5;
      const barX = u.x - barW / 2;
      const barY = u.y + bounce - (renderH / 2) - 8;
      const hpPercent = Math.max(0, Math.min(1, u.hp / u.maxHp));

      ctx.save();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
      ctx.fillStyle = '#334155';
      ctx.fillRect(barX, barY, barW, barH);
      
      let barColor = u.side === 'blue' ? '#38bdf8' : '#f87171';
      if (hpPercent <= 0.25) barColor = '#ef4444';
      else if (hpPercent <= 0.5) barColor = '#fbbf24';
      else barColor = '#10b981';

      ctx.fillStyle = barColor;
      ctx.fillRect(barX, barY, barW * hpPercent, barH);

      // Show HP text if boss
      if (isBoss) {
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff';
        ctx.fillText(`${Math.round(u.hp)}`, barX + barW / 2, barY + barH / 2);
      }
      ctx.restore();

      // Custom Character Name Pill Tag beneath feet
      ctx.save();
      ctx.font = 'bold 8.5px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const nameText = u.name;
      const nameMetrics = ctx.measureText(nameText);
      const namePillW = Math.max(nameMetrics.width + 8, 32);
      const namePillH = 12;
      const namePillX = u.x - namePillW / 2;
      const namePillY = u.y + unitRadius + 4;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(namePillX, namePillY, namePillW, namePillH, 4);
        ctx.fill();
      } else {
        ctx.fillRect(namePillX, namePillY, namePillW, namePillH);
      }

      ctx.strokeStyle = u.side === 'blue' ? '#38bdf8' : '#f87171';
      ctx.lineWidth = 1;
      if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(namePillX, namePillY, namePillW, namePillH, 4);
        ctx.stroke();
      } else {
        ctx.strokeRect(namePillX, namePillY, namePillW, namePillH);
      }

      ctx.fillStyle = '#fff';
      ctx.fillText(nameText, u.x, namePillY + namePillH / 2);
      ctx.restore();
      } catch (uErr) {
        ctx.restore();
        console.warn('Unit render error:', u.name, uErr);
      }
    });

    // Projectiles
    projectiles.forEach(p => {
      ctx.save();
      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const angle = Math.atan2(dy, dx);

      if (p.char === '🏹') {
        // Render a beautiful vector arrow instead of a circle with emoji
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        
        // Wood shaft
        ctx.beginPath();
        ctx.moveTo(-15, 0);
        ctx.lineTo(10, 0);
        ctx.strokeStyle = '#b45309'; // Brown
        ctx.lineWidth = 2.2;
        ctx.stroke();
        
        // Steel head tip
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(4, -4);
        ctx.lineTo(4, 4);
        ctx.closePath();
        ctx.fillStyle = '#94a3b8'; // Metal silver
        ctx.fill();
        
        // Feathers at the tail
        ctx.beginPath();
        ctx.moveTo(-15, 0);
        ctx.lineTo(-20, -3);
        ctx.lineTo(-17, 0);
        ctx.lineTo(-20, 3);
        ctx.closePath();
        ctx.fillStyle = '#f8fafc'; // White feathers
        ctx.fill();
      } else if (p.sourceName === 'Baby Dragon') {
        // Draw an epic, long fire breath stream (8 overlapping tapering particles)
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        
        const flameCount = 10;
        for (let i = 0; i < flameCount; i++) {
          const offset = -i * 8; // Trails backwards
          const radius = 13 - i * 1.2; // Tapers down smoothly
          if (radius <= 0) continue;
          
          ctx.beginPath();
          // Wave flicker animation
          const flicker = Math.sin(Date.now() / 30 + i) * 2.5;
          ctx.arc(offset, flicker, radius, 0, Math.PI * 2);
          
          if (i < 3) {
            ctx.fillStyle = 'rgba(254, 240, 138, 0.95)'; // Yellow core
          } else if (i < 6) {
            ctx.fillStyle = 'rgba(249, 115, 22, 0.85)'; // Orange body
          } else {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.55)'; // Red wispy tail
          }
          ctx.fill();
        }
      } else if (p.projectileType === 'cannon_fireball' || p.sourceName === 'King Tower') {
        // CANNON FIREBALL (BOLA API MERIAM)
        // 1. Draw ballistic ground shadow under the projectile
        const remainingDist = Math.hypot(p.targetX - p.x, p.targetY - p.y);
        const totalDist = p.initialDist || (remainingDist + 50);
        const progress = Math.min(1, Math.max(0, 1 - (remainingDist / totalDist)));
        const arcY = Math.sin(progress * Math.PI) * 16; // parabolic rise

        // Ground shadow
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 6, 7, 3.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fill();

        // 2. Trailing Flame Stream (Bola Api Trail)
        if (p.trail && p.trail.length > 0) {
          p.trail.forEach((tPos, idx) => {
            const trailRatio = 1 - (idx / p.trail.length);
            const radius = (7 * trailRatio) + Math.sin(Date.now() / 40 + idx) * 1.5;
            if (radius <= 0.5) return;
            
            ctx.beginPath();
            ctx.arc(tPos.x, tPos.y - arcY * trailRatio, radius, 0, Math.PI * 2);
            if (idx < 2) {
              ctx.fillStyle = 'rgba(254, 240, 138, 0.85)'; // Yellow core
            } else if (idx < 5) {
              ctx.fillStyle = 'rgba(249, 115, 22, 0.7)'; // Orange flame
            } else {
              ctx.fillStyle = 'rgba(239, 68, 68, 0.4)'; // Red smoke
            }
            ctx.fill();
          });
        }

        // 3. Fiery Outer Glow Aura (Bola Api Bersinar)
        const fireGlow = ctx.createRadialGradient(p.x, p.y - arcY, 2, p.x, p.y - arcY, 15);
        fireGlow.addColorStop(0, 'rgba(255, 255, 220, 0.95)');
        fireGlow.addColorStop(0.3, 'rgba(251, 146, 60, 0.85)');
        fireGlow.addColorStop(0.7, 'rgba(234, 88, 12, 0.5)');
        fireGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.beginPath();
        ctx.arc(p.x, p.y - arcY, 15, 0, Math.PI * 2);
        ctx.fillStyle = fireGlow;
        ctx.fill();

        // 4. Molten Iron Cannonball Sphere with Fiery Core
        const cannonGrad = ctx.createRadialGradient(p.x - 2, p.y - arcY - 2, 1, p.x, p.y - arcY, 7.5);
        cannonGrad.addColorStop(0, '#ffffff'); // White-hot incandescent
        cannonGrad.addColorStop(0.25, '#fde047'); // Bright yellow
        cannonGrad.addColorStop(0.6, '#ea580c'); // Molten fiery orange
        cannonGrad.addColorStop(0.85, '#991b1b'); // Dark red crust
        cannonGrad.addColorStop(1, '#1e293b'); // Cannon iron rim
        ctx.beginPath();
        ctx.arc(p.x, p.y - arcY, 7, 0, Math.PI * 2);
        ctx.fillStyle = cannonGrad;
        ctx.fill();

        // 5. Dynamic Orbiting Fiery Sparks
        for (let i = 0; i < 3; i++) {
          const sparkAngle = (Date.now() / 70) + (i * (Math.PI * 2 / 3));
          const sx = p.x + Math.cos(sparkAngle) * 7.5;
          const sy = (p.y - arcY) + Math.sin(sparkAngle) * 7.5;
          ctx.beginPath();
          ctx.arc(sx, sy, 2, 0, Math.PI * 2);
          ctx.fillStyle = i === 0 ? '#fef08a' : '#f97316';
          ctx.fill();
        }
      } else if (p.sourceName === 'Wizard') {
        // Wizard Fireball
        ctx.beginPath();
        const fireGrad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 9);
        fireGrad.addColorStop(0, '#ffffff');
        fireGrad.addColorStop(0.3, '#fde047');
        fireGrad.addColorStop(0.7, '#f97316');
        fireGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = fireGrad;
        ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Fallback generic projectile for Wizards, Musketeers, etc.
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = p.color || '#fbbf24';
        ctx.fill();

        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.char || '💥', p.x, p.y);
      }
      ctx.restore();
    });

    // Spell and Explosion Effects (Cannon fireball explosions, etc.)
    spellEffects.forEach(se => {
      const elapsed = Date.now() - se.createdAt;
      const duration = se.duration || 550;
      const progress = Math.min(1, elapsed / duration);
      const opacity = Math.max(0, 1 - progress);

      if (se.type === 'cannon_fireball_explosion') {
        ctx.save();
        // 1. Expanding Shockwave Ring
        const ringRadius = 8 + (se.maxRadius || 30) * Math.sqrt(progress);
        ctx.beginPath();
        ctx.arc(se.x, se.y, ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(249, 115, 22, ${opacity * 0.8})`;
        ctx.lineWidth = 3 * (1 - progress);
        ctx.stroke();

        // 2. Central Fiery Burst Flash
        if (progress < 0.4) {
          const flashRatio = 1 - (progress / 0.4);
          const flashGrad = ctx.createRadialGradient(se.x, se.y, 1, se.x, se.y, 18 * flashRatio);
          flashGrad.addColorStop(0, `rgba(255, 255, 255, ${flashRatio})`);
          flashGrad.addColorStop(0.4, `rgba(254, 240, 138, ${flashRatio * 0.9})`);
          flashGrad.addColorStop(0.8, `rgba(234, 88, 12, ${flashRatio * 0.7})`);
          flashGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.beginPath();
          ctx.arc(se.x, se.y, 18 * flashRatio, 0, Math.PI * 2);
          ctx.fillStyle = flashGrad;
          ctx.fill();
        }

        // 3. Flying Fiery Spark Particles
        if (se.particles) {
          se.particles.forEach(pt => {
            const px = pt.x + pt.vx * (elapsed / 16);
            const py = pt.y + pt.vy * (elapsed / 16) + (0.04 * (elapsed / 16) ** 2); // slight gravity
            const pRadius = Math.max(0.5, pt.radius * (1 - progress));
            ctx.beginPath();
            ctx.arc(px, py, pRadius, 0, Math.PI * 2);
            ctx.fillStyle = pt.color;
            ctx.globalAlpha = opacity;
            ctx.fill();
          });
        }
        ctx.restore();
      }
    });

    // Death Skulls
    deathEffects.forEach(d => {
      const elapsed = Date.now() - d.createdAt;
      const opacity = Math.max(0, 1 - elapsed / 900);
      
      const cleanId = (d.cardId || d.name || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
      const key = `${d.side}_${cleanId}_die`;
      const customFrames = customSpriteFrames[key];
      
      ctx.save();
      ctx.globalAlpha = opacity;
      
      if (customFrames && customFrames.length > 0) {
        const frameIndex = Math.min(customFrames.length - 1, Math.floor((elapsed / 900) * customFrames.length));
        const frameImg = customFrames[frameIndex];
        if (frameImg) {
          const isBoss = cleanId === 'giant' || cleanId === 'pekka' || cleanId === 'hog_rider' || cleanId === 'balloon';
          const isGoblin = cleanId === 'goblins';
          const unitRadius = 13;
          let renderW = isBoss ? unitRadius * 5.2 : (isGoblin ? unitRadius * 2.8 : unitRadius * 4.2);
          let renderH = isBoss ? unitRadius * 5.2 : (isGoblin ? unitRadius * 1.8 : unitRadius * 4.2);
          
          ctx.drawImage(frameImg, d.x - renderW / 2, d.y - renderH / 2, renderW, renderH);
        }
      } else {
        const isBlueSpecial = d.side === 'blue' && (cleanId.includes('giant') || cleanId.includes('pekka') || (d.name && (d.name.toLowerCase().includes('giant') || d.name.toLowerCase().includes('pekka'))));
        if (!isBlueSpecial) {
          ctx.font = '16px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('💀', d.x, d.y - (elapsed / 900) * 15);
        }
      }
      ctx.restore();
    });

    // Floating damages text
    floatingDmgs.forEach(f => {
      const elapsed = Date.now() - f.createdAt;
      const opacity = Math.max(0, 1 - elapsed / 750);
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2.5;
      ctx.strokeText(`-${f.amount}`, f.x, f.y - (elapsed / 750) * 20);
      ctx.fillText(`-${f.amount}`, f.x, f.y - (elapsed / 750) * 20);
      ctx.restore();
    });
  }

  // ========================================================
  // 6. COUNTDOWN TIMER BATTLE LOOP
  // ========================================================
  let lastTimeUpdate = Date.now();

  function updateSessionScoreboard() {
    const blueEl = document.getElementById('blueCrownsTxt');
    const redEl = document.getElementById('redCrownsTxt');
    if (blueEl) blueEl.textContent = blueSessionWins;
    if (redEl) redEl.textContent = redSessionWins;
  }

  function formatTimerText(totalSecs) {
    const safeSecs = Math.max(0, totalSecs);
    const mins = Math.floor(safeSecs / 60);
    const secs = safeSecs % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  function startTimer() {
    setInterval(() => {
      if (gameStatus !== 'playing') return;
      if (timeLeft <= 0) {
        // Waktu babak benar-benar habis: tentukan pemenang babak dari jumlah kemenangan
        finishMatch(blueSessionWins, redSessionWins);
        return;
      }
      timeLeft--;
      updateTimerDisplay();
    }, 1000);
  }

  function updateTimerDisplay() {
    document.getElementById('timerTxt').textContent = formatTimerText(timeLeft);
  }

  function handleVictoryAction() {
    if (gameStatus === 'round_ended' && timeLeft > 0) {
      startNextRound();
    } else {
      resetMatch();
    }
    closeModal();
  }

  function finishRound(roundWinner) {
    if (gameStatus !== 'playing') return;

    // Tambahkan +1 poin kemenangan ke tim yang berhasil menghancurkan semua tower musuh
    if (roundWinner === 'blue') {
      blueSessionWins += 1;
    } else if (roundWinner === 'red') {
      redSessionWins += 1;
    }
    updateSessionScoreboard();

    // Jika waktu babak ternyata sudah habis bersamaan, akhiri babak
    if (timeLeft <= 0) {
      finishMatch(blueSessionWins, redSessionWins);
      return;
    }

    gameStatus = 'round_ended';
    winnerTeam = roundWinner;

    if (restartTimerInterval) {
      clearInterval(restartTimerInterval);
      restartTimerInterval = null;
    }

    const remainingFormatted = formatTimerText(timeLeft);
    document.getElementById('winnerTitle').textContent =
      roundWinner === 'blue'
        ? '🔵 TIM BIRU +1 POIN!'
        : roundWinner === 'red'
          ? '🔴 TIM MERAH +1 POIN!'
          : '🤝 RONDE SERI!';
    document.getElementById('winnerSub').textContent =
      roundWinner === 'draw'
        ? `Semua tower hancur bersamaan! Sisa waktu babak: ${remainingFormatted}`
        : `Semua tower lawan hancur! Sisa waktu babak ${remainingFormatted} dilanjutkan.`;

    document.getElementById('endRedScore').textContent = redSessionWins;
    document.getElementById('endBlueScore').textContent = blueSessionWins;

    const actionBtn = document.getElementById('victoryActionBtn');
    if (actionBtn) actionBtn.textContent = 'Lanjut Ronde Berikutnya';

    const victoryModal = document.getElementById('victoryModal');
    if (victoryModal) {
      victoryModal.style.display = 'flex';
      void victoryModal.offsetHeight;
    }
    playSound('victory');

    if (roundWinner !== 'draw') {
      try {
        confetti({ particleCount: 120, spread: 75, origin: { y: 0.5 } });
      } catch (err) {
        console.warn('Canvas confetti library not available:', err);
      }
      speakText(`${roundWinner === 'blue' ? 'Tim Biru' : 'Tim Merah'} menang 1 poin! Skor sementara Merah ${redSessionWins}, Biru ${blueSessionWins}`);
    }

    // Jeda singkat 4 detik lalu lanjutkan ronde berikutnya dengan sisa waktu yang ada
    let countdownSecs = 4;
    const countdownEl = document.getElementById('autoRestartCountdown');
    if (countdownEl) {
      countdownEl.textContent = `Ronde berikutnya dimulai dalam ${countdownSecs} detik (sisa waktu ${remainingFormatted})...`;
    }

    restartTimerInterval = setInterval(() => {
      countdownSecs--;
      if (countdownEl) {
        countdownEl.textContent = `Ronde berikutnya dimulai dalam ${countdownSecs} detik (sisa waktu ${remainingFormatted})...`;
      }
      if (countdownSecs <= 0) {
        clearInterval(restartTimerInterval);
        restartTimerInterval = null;
        startNextRound();
        closeModal();
      }
    }, 1000);
  }

  function startNextRound() {
    if (restartTimerInterval) {
      clearInterval(restartTimerInterval);
      restartTimerInterval = null;
    }
    initArenaTowers();
    units = [];
    projectiles = [];
    spellEffects = [];
    floatingDmgs = [];
    deathEffects = [];
    // PENTING: Jangan reset timeLeft maupun redSessionWins/blueSessionWins
    gameStatus = 'playing';
    winnerTeam = null;

    updateSessionScoreboard();
    updateTimerDisplay();
    playSound('drop');
  }

  function finishMatch(blueScore, redScore) {
    if (gameStatus === 'ended') return;
    gameStatus = 'ended';

    // Clear any existing restart interval
    if (restartTimerInterval) {
      clearInterval(restartTimerInterval);
      restartTimerInterval = null;
    }

    let winner = 'draw';
    if (blueScore > redScore) winner = 'blue';
    else if (redScore > blueScore) winner = 'red';

    winnerTeam = winner;

    document.getElementById('winnerTitle').textContent =
      winner === 'blue' ? '🔵 TIM BIRU MENANG BABAK!' : winner === 'red' ? '🔴 TIM MERAH MENANG BABAK!' : '🤝 BABAK BERAKHIR SERI!';
    document.getElementById('winnerSub').textContent =
      winner === 'draw'
        ? `Waktu habis! Kedua tim imbang ${redScore} - ${blueScore} kemenangan.`
        : `Waktu habis! ${winner === 'blue' ? 'Tim Biru' : 'Tim Merah'} unggul ${Math.max(blueScore, redScore)} vs ${Math.min(blueScore, redScore)} kemenangan!`;

    document.getElementById('endRedScore').textContent = redScore;
    document.getElementById('endBlueScore').textContent = blueScore;

    const actionBtn = document.getElementById('victoryActionBtn');
    if (actionBtn) actionBtn.textContent = 'Mainkan Babak Baru';

    // Show victory modal safely and force layout repaint to guarantee instant rendering
    const victoryModal = document.getElementById('victoryModal');
    if (victoryModal) {
      victoryModal.style.display = 'flex';
      // Force instant browser layout reflow/repaint
      void victoryModal.offsetHeight;
    }
    playSound('victory');

    if (winner !== 'draw') {
      try {
        confetti({ particleCount: 150, spread: 80, origin: { y: 0.5 } });
      } catch (err) {
        console.warn('Canvas confetti library not available:', err);
      }
      speakText(`Waktu habis! ${winner === 'blue' ? 'Tim Biru' : 'Tim Merah'} memenangkan babak ini dengan skor ${redScore} lawan ${blueScore}`);
    }

    // Set up 10-second auto-restart countdown untuk babak baru
    let countdownSecs = 10;
    const countdownEl = document.getElementById('autoRestartCountdown');
    if (countdownEl) {
      countdownEl.textContent = `Babak baru akan dimulai dalam ${countdownSecs} detik...`;
    }

    restartTimerInterval = setInterval(() => {
      countdownSecs--;
      if (countdownEl) {
        countdownEl.textContent = `Babak baru akan dimulai dalam ${countdownSecs} detik...`;
      }
      if (countdownSecs <= 0) {
        clearInterval(restartTimerInterval);
        restartTimerInterval = null;
        resetMatch();
        closeModal();
      }
    }, 1000);
  }

  function resetMatch() {
    if (restartTimerInterval) {
      clearInterval(restartTimerInterval);
      restartTimerInterval = null;
    }
    initArenaTowers();
    units = [];
    projectiles = [];
    spellEffects = [];
    floatingDmgs = [];
    deathEffects = [];
    timeLeft = matchDuration;
    redSessionWins = 0;
    blueSessionWins = 0;
    gameStatus = 'playing';
    winnerTeam = null;

    updateSessionScoreboard();
    updateTimerDisplay();
    playSound('drop');
  }

  // ========================================================
  // 7. REAL-TIME TIKTOK LIVE REACTION EVENT HANDLER
  // ========================================================
  function handleLiveEvent(type, username, actionDetail, avatarUrl = '') {
    if (gameStatus !== 'playing') return;

    let targetTeam = 'blue';

    // 1. Assign or load user's team
    if (viewersList.has(username)) {
      targetTeam = viewersList.get(username);
    } else {
      // Determine team based on joinMode or comments
      const redCount = Array.from(viewersList.values()).filter(t => t === 'red').length;
      const blueCount = Array.from(viewersList.values()).filter(t => t === 'blue').length;

      if (teamMode === 'auto_balance') {
        targetTeam = redCount <= blueCount ? 'red' : 'blue';
      } else {
        // Chat Keyword-driven
        const lowerDetail = actionDetail.toLowerCase().trim();
        const isRed = redKeywords.some(k => lowerDetail.includes(k));
        const isBlue = blueKeywords.some(k => lowerDetail.includes(k));

        if (isRed) targetTeam = 'red';
        else if (isBlue) targetTeam = 'blue';
        else {
          targetTeam = redCount <= blueCount ? 'red' : 'blue'; // fallback
        }
      }
      viewersList.set(username, targetTeam);
    }

    // 2. Map and process events
    if (type === 'like') {
      if (targetTeam === 'red') {
        redTeamLikes += 1;
        document.getElementById('redLikesTxt').textContent = `${redTeamLikes.toLocaleString()} likes`;
      } else {
        blueTeamLikes += 1;
        document.getElementById('blueLikesTxt').textContent = `${blueTeamLikes.toLocaleString()} likes`;
      }

      // Check if any card mapping has trigger configured for Like / Tap-Tap
      const enabledMappings = MAPPINGS.filter(m => enabledCardsMap[m.cardId] !== false);
      const likeMapping = enabledMappings.find(m => {
        const tn = (m.triggerName || '').toLowerCase();
        return tn.includes('like') || tn.includes('tap') || (m.aliases && m.aliases.some(a => a.includes('like')));
      });

      if (likeMapping) {
        let actualTeam = targetTeam;
        if (likeMapping.targetTeam === 'red') actualTeam = 'red';
        if (likeMapping.targetTeam === 'blue') actualTeam = 'blue';

        const spawnCount = likeMapping.minAmount || 1;
        spawnCardForTeam(likeMapping.cardId, actualTeam, spawnCount, likeMapping.spawnPos || 'king');

        const card = ALL_CARDS.find(c => c.id === likeMapping.cardId);
        triggerAlertBanner(username, actualTeam, 'Tap-Tap Like 👍', `Spawn ${card ? card.name : likeMapping.cardId} x${spawnCount}`, card ? card.avatarChar : '👍', avatarUrl);
      } else {
        // Default fallback: Tap-tap Like spawns Goblin x1
        spawnCardForTeam('goblins', targetTeam, 1, 'king');
        triggerAlertBanner(username, targetTeam, 'Tap-Tap Like 👍', 'Spawn Goblins x1', '👺', avatarUrl);
      }
    } else if (type === 'join') {
      triggerAlertBanner(username, targetTeam, 'Bergabung 👋', `Masuk Tim ${targetTeam === 'red' ? 'Merah' : 'Biru'}`, '👋', avatarUrl);
      playSound('join');

      // Member Join Trigger Spawn
      if (joinMapping && joinMapping.enabled) {
        const spawnAmount = joinMapping.amount || 1;
        spawnCardForTeam(joinMapping.cardId, targetTeam, spawnAmount, 'king');
        
        const card = ALL_CARDS.find(c => c.id === joinMapping.cardId);
        // We already show a "Bergabung" banner, we could append info or just let it spawn.
        // Let's add a small notification text in the banner if possible, or just keep it clean.
      }
    } else if (type === 'gift') {
      const enabledMappings = MAPPINGS.filter(m => enabledCardsMap[m.cardId] !== false);
      if (enabledMappings.length > 0) {
        const detailLower = actionDetail.toLowerCase();
        const mapping = enabledMappings.find(m => {
          const mainKey = m.triggerName.toLowerCase().split(' ')[0];
          const hasMain = detailLower.includes(mainKey);
          const hasAlias = m.aliases && m.aliases.some(a => detailLower.includes(a));
          return hasMain || hasAlias;
        }) || enabledMappings[0];
        if (mapping) {
          let actualTeam = targetTeam;
          if (mapping.targetTeam === 'red') actualTeam = 'red';
          if (mapping.targetTeam === 'blue') actualTeam = 'blue';

          // Gift spawns copies of the troop based on mapping configuration
          const spawnCount = mapping.minAmount || 5;
          spawnCardForTeam(mapping.cardId, actualTeam, spawnCount, mapping.spawnPos);

          const card = ALL_CARDS.find(c => c.id === mapping.cardId);
          triggerAlertBanner(username, actualTeam, `Gift ${mapping.triggerName} 🎁`, `Spawn ${card ? card.name : mapping.cardId} x${spawnCount}`, mapping.iconEmoji, avatarUrl);
          confetti({ particleCount: 25, spread: 60, origin: { x: actualTeam === 'red' ? 0.8 : 0.2, y: 0.3 } });
        }
      }
    } else if (type === 'follow') {
      const enabledMappings = MAPPINGS.filter(m => enabledCardsMap[m.cardId] !== false);
      const followMapping = enabledMappings.find(m => {
        const tn = (m.triggerName || '').toLowerCase();
        return tn.includes('follow') || tn.includes('ikuti') || (m.aliases && m.aliases.some(a => a.includes('follow') || a.includes('ikuti')));
      });

      if (followMapping) {
        let actualTeam = targetTeam;
        if (followMapping.targetTeam === 'red') actualTeam = 'red';
        if (followMapping.targetTeam === 'blue') actualTeam = 'blue';

        const spawnCount = followMapping.minAmount || 1;
        spawnCardForTeam(followMapping.cardId, actualTeam, spawnCount, followMapping.spawnPos || 'king');

        const card = ALL_CARDS.find(c => c.id === followMapping.cardId);
        triggerAlertBanner(username, actualTeam, 'Follow Host 👤', `Spawn ${card ? card.name : followMapping.cardId} x${spawnCount}`, card ? card.avatarChar : '👤', avatarUrl);
      } else {
        // Default fallback
        spawnCardForTeam('baby_dragon', targetTeam, 1, 'king');
        triggerAlertBanner(username, targetTeam, 'Follow Host 👤', 'Spawn Baby Dragon x1', '🐲', avatarUrl);
      }
    } else if (type === 'share') {
      const enabledMappings = MAPPINGS.filter(m => enabledCardsMap[m.cardId] !== false);
      const shareMapping = enabledMappings.find(m => {
        const tn = (m.triggerName || '').toLowerCase();
        return tn.includes('share') || tn.includes('bagikan') || (m.aliases && m.aliases.some(a => a.includes('share') || a.includes('bagikan')));
      });

      if (shareMapping) {
        let actualTeam = targetTeam;
        if (shareMapping.targetTeam === 'red') actualTeam = 'red';
        if (shareMapping.targetTeam === 'blue') actualTeam = 'blue';

        const spawnCount = shareMapping.minAmount || 1;
        spawnCardForTeam(shareMapping.cardId, actualTeam, spawnCount, shareMapping.spawnPos || 'king');

        const card = ALL_CARDS.find(c => c.id === shareMapping.cardId);
        triggerAlertBanner(username, actualTeam, 'Share Live 📢', `Spawn ${card ? card.name : shareMapping.cardId} x${spawnCount}`, card ? card.avatarChar : '📢', avatarUrl);
      } else {
        // Default fallback
        spawnCardForTeam('knight', targetTeam, 2, 'king');
        triggerAlertBanner(username, targetTeam, 'Share Live 📢', 'Spawn Knight x2', '⚔️', avatarUrl);
      }
    } else if (type === 'share_link' || type === 'copy_link' || type === 'salin_tautan') {
      const enabledMappings = MAPPINGS.filter(m => enabledCardsMap[m.cardId] !== false);
      const linkMapping = enabledMappings.find(m => {
        const tn = (m.triggerName || '').toLowerCase();
        return tn.includes('salin') || tn.includes('tautan') || tn.includes('copylink') || tn.includes('link') || (m.aliases && m.aliases.some(a => a.includes('salin') || a.includes('tautan') || a.includes('link')));
      });

      if (linkMapping) {
        let actualTeam = targetTeam;
        if (linkMapping.targetTeam === 'red') actualTeam = 'red';
        if (linkMapping.targetTeam === 'blue') actualTeam = 'blue';

        const spawnCount = linkMapping.minAmount || 1;
        spawnCardForTeam(linkMapping.cardId, actualTeam, spawnCount, linkMapping.spawnPos || 'king');

        const card = ALL_CARDS.find(c => c.id === linkMapping.cardId);
        triggerAlertBanner(username, actualTeam, 'Salin Tautan 🔗', `Spawn ${card ? card.name : linkMapping.cardId} x${spawnCount}`, card ? card.avatarChar : '🔗', avatarUrl);
      } else {
        // Default fallback
        spawnCardForTeam('archers', targetTeam, 2, 'king');
        triggerAlertBanner(username, targetTeam, 'Salin Tautan 🔗', 'Spawn Archers x2', '🏹', avatarUrl);
      }
    }
  }

  function proxyImg(url) {
    if (!url) return '';
    if (url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('file:')) return url;
    if (url.startsWith('/')) return IS_ANDROID_LOCAL ? assetUrl(url) : url;
    return IS_ANDROID_LOCAL ? url : `${SERVER_HOST}/api/proxy-image?url=${encodeURIComponent(url)}`;
  }

  // Elegant On-screen Alert Banners with Profile Picture
  function triggerAlertBanner(username, team, title, detail, emoji, avatarUrl = '') {
    const alertBox = document.getElementById('alertBox');
    if (!alertBox) return;
    
    const alert = document.createElement('div');
    alert.className = `live-alert ${team}`;

    const cleanUser = (username || 'User').replace(/^@/, '');
    const firstChar = cleanUser.charAt(0).toUpperCase() || '👤';
    const teamLabel = team === 'red' ? 'TIM MERAH' : 'TIM BIRU';

    const avatarHtml = avatarUrl ? `
      <div class="alert-avatar-wrap">
        <img class="alert-avatar-img" src="${proxyImg(avatarUrl)}" alt="${cleanUser}" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='flex';" />
        <div class="alert-avatar-fallback" style="display:none;">${firstChar}</div>
        <div class="alert-avatar-badge">${emoji}</div>
      </div>
    ` : `
      <div class="alert-avatar-wrap">
        <div class="alert-avatar-fallback">${firstChar}</div>
        <div class="alert-avatar-badge">${emoji}</div>
      </div>
    `;

    alert.innerHTML = `
      <div class="alert-main">
        ${avatarHtml}
        <div class="alert-info">
          <div class="alert-user-row">
            <span class="alert-user">@${cleanUser}</span>
            <span class="team-tag ${team}">${teamLabel}</span>
          </div>
          <span class="alert-sub">${title}</span>
        </div>
      </div>
      <span class="alert-badge">${detail}</span>
    `;

    // Maintain max 1 visible alert at a time to prevent covering the arena
    while (activeAlerts.length >= 1) {
      const oldest = activeAlerts.shift();
      if (oldest && oldest.parentNode) {
        oldest.remove();
      }
    }

    alertBox.appendChild(alert);
    activeAlerts.push(alert);

    setTimeout(() => {
      alert.style.opacity = '0';
      alert.style.transform = 'translateY(-20px) scale(0.95)';
      alert.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
      setTimeout(() => {
        if (alert.parentNode) {
          alert.remove();
          activeAlerts = activeAlerts.filter(a => a !== alert);
        }
      }, 300);
    }, 2200);
  }

  // ========================================================
  // 8. TIKTOK WEBSOCKET LIVE EVENT LISTENERS
  // ========================================================
  function setRoyaleConnStatus(online, label) {
    const dot = document.getElementById('conDot');
    const txt = document.getElementById('conTxt');
    if (dot) dot.className = online ? 'status-dot connected' : 'status-dot';
    if (txt) txt.innerText = label || (online ? 'Connected' : 'Standby');
  }

  socket.on('connect', () => {
    if (ROOM && typeof socket.emit === 'function') {
      socket.emit('join-room', { room: ROOM });
    }
    setRoyaleConnStatus(true, 'Connected');
  });

  socket.on('disconnect', () => {
    setRoyaleConnStatus(false, 'Standby');
  });

  function extractRoyaleUid(data) {
    return String((data && (data.uniqueId || data.username || data.nickname)) || '').trim();
  }

  function extractRoyaleAvatar(data) {
    if (!data) return '';
    return data.profilePic || data.profilePictureUrl || data.userAvatar || data.profilePicUrl || data.avatarUrl || (data.user && (data.user.profilePictureUrl || data.user.profilePic)) || '';
  }

  const _royaleDedupe = new Map();
  function isRoyaleDuplicate(key, windowMs) {
    const now = Date.now();
    const prev = _royaleDedupe.get(key);
    if (prev && (now - prev) < windowMs) return true;
    _royaleDedupe.set(key, now);
    if (_royaleDedupe.size > 200) {
      const oldest = _royaleDedupe.keys().next().value;
      _royaleDedupe.delete(oldest);
    }
    return false;
  }

  function handleRoyaleJoin(data) {
    const uid = extractRoyaleUid(data);
    if (!uid) return;
    if (isRoyaleDuplicate(`join:${uid}`, 4000)) return;
    const avatar = extractRoyaleAvatar(data);
    handleLiveEvent('join', uid, 'joined live', avatar);

    // TTS Join
    const now = Date.now();
    if (!recentJoins.has(uid) || (now - recentJoins.get(uid) > 10000)) {
      recentJoins.set(uid, now);
      setTimeout(() => { recentJoins.delete(uid); }, 12000);
      const nickname = data.nickname || uid;
      const teamVal = viewersList.get(uid) || 'blue';
      const teamSpeak = teamVal === 'red' ? 'Merah' : 'Biru';
      speakText(`Halo ${nickname}, selamat datang di arena battle royale, yuk dukung Tim ${teamSpeak}`);
    }
  }

  function handleRoyaleLike(data) {
    const uid = extractRoyaleUid(data);
    if (!uid) return;
    const cnt = data.likeCount || data.count || 1;
    if (isRoyaleDuplicate(`like:${uid}:${cnt}`, 700)) return;
    const avatar = extractRoyaleAvatar(data);
    handleLiveEvent('like', uid, 'like stream', avatar);
  }

  function handleRoyaleChat(data) {
    const uid = extractRoyaleUid(data);
    if (!uid) return;
    const comment = String(data.comment || data.text || '').trim();
    if (isRoyaleDuplicate(`chat:${uid}:${comment}`, 1200)) return;
    const avatar = extractRoyaleAvatar(data);
    handleLiveEvent('chat', uid, comment, avatar);

    // TTS Chat
    let namaPanggilan = data.nickname || uid || "User";
    if (comment && comment.length <= 120 && !namaPanggilan.toLowerCase().includes("unknown")) {
      const userKey = `${namaPanggilan}_${comment}`;
      const now = Date.now();
      if (!recentChats.has(userKey) || (now - recentChats.get(userKey) > 5000)) {
        recentChats.set(userKey, now);
        setTimeout(() => { recentChats.delete(userKey); }, 6000);
        speakText(`${namaPanggilan}, ${comment}`);
      }
    }
  }

  function handleRoyaleGift(data) {
    const uid = extractRoyaleUid(data);
    if (!uid) return;
    if (data.giftType === 1 && data.repeatEnd === false) return;
    const namaGift = data.giftName || "Gift";
    const repeatCount = data.repeatCount || 1;
    if (isRoyaleDuplicate(`gift:${uid}:${namaGift}:${repeatCount}`, 1200)) return;
    const avatar = extractRoyaleAvatar(data);
    handleLiveEvent('gift', uid, namaGift, avatar);

    // TTS Gift
    const namaSultan = data.nickname || uid || "Sultan";
    speakText(`Makasih banyak ya ${namaSultan} atas gift ${namaGift}`);
  }

  function handleRoyaleFollow(data) {
    const uid = extractRoyaleUid(data);
    if (!uid) return;
    if (isRoyaleDuplicate(`follow:${uid}`, 5000)) return;
    handleLiveEvent('follow', uid, 'followed', extractRoyaleAvatar(data));
  }

  function handleRoyaleShare(data) {
    const uid = extractRoyaleUid(data);
    if (!uid) return;
    if (isRoyaleDuplicate(`share:${uid}`, 3000)) return;
    handleLiveEvent('share', uid, 'shared', extractRoyaleAvatar(data));
  }

  function handleRoyaleShareLink(data) {
    const uid = extractRoyaleUid(data);
    if (!uid) return;
    if (isRoyaleDuplicate(`share_link:${uid}`, 3000)) return;
    handleLiveEvent('share_link', uid, 'copied_link', extractRoyaleAvatar(data));
  }

  socket.on('viewer-join', handleRoyaleJoin);
  socket.on('member', handleRoyaleJoin);
  socket.on('join', handleRoyaleJoin);
  socket.on('like', handleRoyaleLike);
  socket.on('chat', handleRoyaleChat);
  socket.on('comment', handleRoyaleChat);
  socket.on('gift', handleRoyaleGift);
  socket.on('follow', handleRoyaleFollow);
  socket.on('share', handleRoyaleShare);
  socket.on('share_link', handleRoyaleShareLink);

  // Native Android WebView Event Bridge (FloatingChatService)
  window.triggerSocketEvent = function(type, rawData) {
    try {
      const data = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
      setRoyaleConnStatus(true, 'Live Bridge');
      if (type === 'viewer-join' || type === 'member' || type === 'join') handleRoyaleJoin(data);
      else if (type === 'like') handleRoyaleLike(data);
      else if (type === 'chat' || type === 'comment') handleRoyaleChat(data);
      else if (type === 'gift') handleRoyaleGift(data);
      else if (type === 'follow') handleRoyaleFollow(data);
      else if (type === 'share') handleRoyaleShare(data);
      else if (type === 'share_link') handleRoyaleShareLink(data);
    } catch (err) {
      console.warn('[RoyaleBattle] triggerSocketEvent error:', err);
    }
  };

  // ========================================================
  // 9. COLLAPSIBLE SIMULATOR DRAWER & CONFIG MODALS
  // ========================================================
  function toggleDebug(e) {
    if (e) {
      e.stopPropagation();
    }
    const drawer = document.getElementById('debugDrawer');
    if (drawer) {
      drawer.classList.toggle('active');
    }
  }

  function closeDebug(e) {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const drawer = document.getElementById('debugDrawer');
    if (drawer) {
      drawer.classList.remove('active');
    }
  }

  // Close debug drawer when clicking or tapping anywhere outside
  document.addEventListener('pointerdown', (e) => {
    const drawer = document.getElementById('debugDrawer');
    if (!drawer || !drawer.classList.contains('active')) return;

    const panelBtn = document.getElementById('btnTogglePanel');
    if (drawer.contains(e.target) || (panelBtn && panelBtn.contains(e.target))) {
      return;
    }

    closeDebug();
  });

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.warn(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  }

  const SAMPLE_AVATARS = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&auto=format&fit=crop&q=80'
  ];

  function getRandomAvatar(user) {
    let hash = 0;
    for (let i = 0; i < user.length; i++) hash = (hash * 31 + user.charCodeAt(i)) % SAMPLE_AVATARS.length;
    return SAMPLE_AVATARS[Math.abs(hash)];
  }

  let autoLikeInterval = null;
  function toggleAutoLike() {
    if (autoLikeInterval) {
      clearInterval(autoLikeInterval);
      autoLikeInterval = null;
      document.querySelector('.debug-btn').innerText = '👍 Tap-Tap Like';
    } else {
      autoLikeInterval = setInterval(() => {
        simulateTapTap();
      }, 250);
      document.querySelector('.debug-btn').innerText = '⚡ Auto Like ON';
    }
  }

  function simulateTapTap() {
    const teams = ['red', 'blue'];
    const users = ['Budi', 'Andi', 'Sultan_CR', 'Ani_Gaming', 'Slayer_CR', 'Rian_Pro'];
    const user = users[Math.floor(Math.random() * users.length)];
    const team = teams[Math.floor(Math.random() * teams.length)];
    handleLiveEvent('like', user, 'like stream', getRandomAvatar(user));
  }

  function simulateFollow() {
    const users = ['Sultan_CR', 'Ani_Gaming', 'Slayer_CR', 'Budi_Gamer'];
    const user = users[Math.floor(Math.random() * users.length)];
    handleLiveEvent('follow', user, 'followed host', getRandomAvatar(user));
  }

  function simulateShare() {
    const users = ['Andi_Pro', 'Rian_CR', 'Gamer_Pro'];
    const user = users[Math.floor(Math.random() * users.length)];
    handleLiveEvent('share', user, 'shared live', getRandomAvatar(user));
  }

  function simulateCopyLink() {
    const users = ['Dewi_Live', 'Rudi_CR', 'Top_Fan'];
    const user = users[Math.floor(Math.random() * users.length)];
    handleLiveEvent('share_link', user, 'copied link', getRandomAvatar(user));
  }

  function simulateJoin(team) {
    const randomId = 'User_' + Math.floor(100 + Math.random() * 900);
    viewersList.set(randomId, team);
    handleLiveEvent('join', randomId, `joined team ${team}`, getRandomAvatar(randomId));
  }

  function simulateGift() {
    const users = ['Sultan_Satu', 'King_Royale', 'Gamer_Gifts', 'Ani_Cute'];
    const user = users[Math.floor(Math.random() * users.length)];
    const giftOption = MAPPINGS[Math.floor(Math.random() * MAPPINGS.length)];
    handleLiveEvent('gift', user, giftOption.triggerName, getRandomAvatar(user));
  }

  // Modal actions
  function updateTowerHpConfig(kingHp, princessHp) {
    if (kingHp && kingHp > 0) {
      configKingHp = parseInt(kingHp);
      writePersistentRaw('cr_king_hp', configKingHp);
    }
    if (princessHp && princessHp > 0) {
      configPrincessHp = parseInt(princessHp);
      writePersistentRaw('cr_princess_hp', configPrincessHp);
    }

    // Directly update maxHp and scale current hp for existing active towers
    towers.forEach(t => {
      if (t.type === 'king') {
        const ratio = t.hp / t.maxHp;
        t.maxHp = configKingHp;
        t.hp = Math.round(t.maxHp * ratio);
      } else if (t.type === 'princess') {
        const ratio = t.hp / t.maxHp;
        t.maxHp = configPrincessHp;
        t.hp = Math.round(t.maxHp * ratio);
      }
    });
  }

  function handleKingHpSelect(val) {
    const customInp = document.getElementById('kingTowerHpCustom');
    if (val === 'custom') {
      if (customInp) customInp.style.display = 'block';
      if (customInp && customInp.value) applyCustomKingHp(customInp.value);
    } else {
      if (customInp) customInp.style.display = 'none';
      updateTowerHpConfig(parseInt(val), null);
    }
  }

  function applyCustomKingHp(val) {
    const num = parseInt(val);
    if (num && num > 0) {
      updateTowerHpConfig(num, null);
    }
  }

  function handlePrincessHpSelect(val) {
    const customInp = document.getElementById('princessTowerHpCustom');
    if (val === 'custom') {
      if (customInp) customInp.style.display = 'block';
      if (customInp && customInp.value) applyCustomPrincessHp(customInp.value);
    } else {
      if (customInp) customInp.style.display = 'none';
      updateTowerHpConfig(null, parseInt(val));
    }
  }

  function applyCustomPrincessHp(val) {
    const num = parseInt(val);
    if (num && num > 0) {
      updateTowerHpConfig(null, num);
    }
  }

  function syncTowerHpConfigUI() {
    const kingSelect = document.getElementById('kingTowerHpSelect');
    const kingCustom = document.getElementById('kingTowerHpCustom');
    const princessSelect = document.getElementById('princessTowerHpSelect');
    const princessCustom = document.getElementById('princessTowerHpCustom');

    if (kingSelect && kingCustom) {
      if ([4000, 5000, 7500, 10000].includes(configKingHp)) {
        kingSelect.value = configKingHp.toString();
        kingCustom.style.display = 'none';
      } else {
        kingSelect.value = 'custom';
        kingCustom.value = configKingHp;
        kingCustom.style.display = 'block';
      }
    }

    if (princessSelect && princessCustom) {
      if ([2500, 3500, 5000, 10000].includes(configPrincessHp)) {
        princessSelect.value = configPrincessHp.toString();
        princessCustom.style.display = 'none';
      } else {
        princessSelect.value = 'custom';
        princessCustom.value = configPrincessHp;
        princessCustom.style.display = 'block';
      }
    }
  }

  function openConfigModal(tab = '') {
    const modal = document.getElementById('configModal');
    if (!modal) return;
    modal.style.display = 'flex';
    syncTowerHpConfigUI();
    populateJoinTriggerConfig();
    populateDeckCardsConfig();

    if (tab === 'deck') {
      setTimeout(() => {
        const deckSection = document.getElementById('deckCardsConfigList');
        if (deckSection) {
          deckSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    } else {
      const modalBody = document.getElementById('modalBody');
      if (modalBody) modalBody.scrollTop = 0;
    }
  }

  function toggleAllCards(enable) {
    ALL_CARDS.forEach(c => {
      enabledCardsMap[c.id] = enable;
    });
    localStorage.setItem('enabledCardsMap', JSON.stringify(enabledCardsMap));
    populateDeckCardsConfig();
    renderDecks();
  }

  function populateJoinTriggerConfig() {
    const joinEnabledCheck = document.getElementById('joinSpawnEnabled');
    const joinCardSelect = document.getElementById('joinCardSelect');
    const joinAmountInput = document.getElementById('joinAmountInput');

    if (joinEnabledCheck && joinCardSelect && joinAmountInput) {
      joinEnabledCheck.checked = !!joinMapping.enabled;
      joinAmountInput.value = joinMapping.amount || 1;

      // Populate card select
      joinCardSelect.innerHTML = ALL_CARDS.map(c => 
        `<option value="${c.id}" ${joinMapping.cardId === c.id ? 'selected' : ''}>${c.avatarChar} ${c.name}</option>`
      ).join('');

      const saveJoin = () => {
        joinMapping.enabled = joinEnabledCheck.checked;
        joinMapping.cardId = joinCardSelect.value;
        joinMapping.amount = parseInt(joinAmountInput.value, 10) || 1;
        localStorage.setItem('joinMapping', JSON.stringify(joinMapping));
      };

      joinEnabledCheck.onchange = saveJoin;
      joinCardSelect.onchange = saveJoin;
      joinAmountInput.oninput = saveJoin;
    }
  }

  function populateDeckCardsConfig() {
    const container = document.getElementById('deckCardsConfigList');
    if (!container) return;
    container.innerHTML = '';

    MAPPINGS.forEach(m => {
      const card = ALL_CARDS.find(c => c.id === m.cardId);
      if (!card) return;

      const isEnabled = enabledCardsMap[m.cardId] !== false;

      const itemDiv = document.createElement('div');
      itemDiv.style.cssText = `
        display: flex; flex-direction: column; gap: 8px;
        background: ${isEnabled ? 'rgba(30, 41, 59, 0.5)' : 'rgba(15, 23, 42, 0.4)'};
        border: 1px solid ${isEnabled ? 'rgba(56, 189, 248, 0.4)' : 'rgba(255, 255, 255, 0.08)'};
        border-radius: 12px; padding: 12px 14px;
        font-size: 12px; color: #e2e8f0;
        box-shadow: ${isEnabled ? '0 2px 10px rgba(0,0,0,0.3)' : 'none'};
        transition: all 0.2s ease;
      `;

      // Header row: Checkbox + Card Icon + Card Name + Status Pill
      const headerRow = document.createElement('div');
      headerRow.style.cssText = 'display: flex; align-items: center; justify-content: space-between; gap: 8px;';

      headerRow.innerHTML = `
        <label style="display: flex; align-items: center; gap: 10px; cursor: pointer; font-weight: 800; color: #fff; font-size: 13px; user-select: none;">
          <input type="checkbox" data-card-id="${m.cardId}" ${isEnabled ? 'checked' : ''} style="accent-color: #38bdf8; width: 18px; height: 18px; cursor: pointer;">
          <span style="font-size: 20px; line-height: 1;">${card.avatarChar}</span>
          <span>${card.name}</span>
        </label>
        <span class="status-badge" style="font-size: 11px; color: ${isEnabled ? '#34d399' : '#94a3b8'}; font-weight: 700; background: ${isEnabled ? 'rgba(52, 211, 153, 0.15)' : 'rgba(255, 255, 255, 0.05)'}; padding: 3px 8px; border-radius: 6px;">
          ${isEnabled ? '✓ Aktif' : 'Nonaktif'}
        </span>
      `;

      const checkbox = headerRow.querySelector('input');
      const statusBadge = headerRow.querySelector('.status-badge');
      checkbox.addEventListener('change', (e) => {
        const cardId = e.target.getAttribute('data-card-id');
        const active = e.target.checked;
        enabledCardsMap[cardId] = active;
        localStorage.setItem('enabledCardsMap', JSON.stringify(enabledCardsMap));
        statusBadge.textContent = active ? '✓ Aktif' : 'Nonaktif';
        statusBadge.style.color = active ? '#34d399' : '#94a3b8';
        statusBadge.style.background = active ? 'rgba(52, 211, 153, 0.15)' : 'rgba(255, 255, 255, 0.05)';
        itemDiv.style.background = active ? 'rgba(30, 41, 59, 0.5)' : 'rgba(15, 23, 42, 0.4)';
        itemDiv.style.borderColor = active ? 'rgba(56, 189, 248, 0.4)' : 'rgba(255, 255, 255, 0.08)';
        renderDecks();
      });

      // Controls row: Select Gift Trigger + Spawn Count Input
      const controlsRow = document.createElement('div');
      controlsRow.style.cssText = 'display: flex; align-items: flex-end; gap: 10px; margin-top: 2px;';

      let optionsHtml = '';
      let matchedPredefined = false;
      PREDEFINED_GIFTS.forEach(g => {
        const isMatch = m.triggerName.toLowerCase().startsWith(g.name.toLowerCase().split(' ')[0]);
        if (isMatch) matchedPredefined = true;
        optionsHtml += `<option value="${g.name}" ${isMatch ? 'selected' : ''}>${g.name}</option>`;
      });
      optionsHtml += `<option value="custom" ${!matchedPredefined ? 'selected' : ''}>⚙️ Custom Gift...</option>`;

      controlsRow.innerHTML = `
        <div style="flex: 1; display: flex; flex-direction: column; gap: 4px;">
          <span style="font-size: 10px; font-weight: 700; color: #94a3b8; text-transform: uppercase;">Trigger TikTok:</span>
          <select class="form-select gift-select" style="width: 100%; min-height: 38px; font-size: 12px; background: #060913; border-color: rgba(255,255,255,0.18);">
            ${optionsHtml}
          </select>
        </div>
        <div style="width: 90px; display: flex; flex-direction: column; gap: 4px;">
          <span style="font-size: 10px; font-weight: 700; color: #94a3b8; text-transform: uppercase;">Spawn (x):</span>
          <input type="number" class="form-input spawn-input" min="1" max="50" value="${m.minAmount || 5}" style="width: 100%; min-height: 38px; font-size: 13px; font-weight: 800; background: #060913; text-align: center; border-color: rgba(255,255,255,0.18);">
        </div>
      `;

      // Row for Custom Gift Name & Emoji
      const customRow = document.createElement('div');
      customRow.style.cssText = `display: ${!matchedPredefined ? 'flex' : 'none'}; gap: 8px; margin-top: 2px; align-items: center;`;
      customRow.innerHTML = `
        <input type="text" class="form-input custom-gift-name" placeholder="Nama Gift (mis: Jari Hati)" value="${m.triggerName}" style="flex: 1; min-height: 36px; font-size: 12px;">
        <input type="text" class="form-input custom-gift-emoji" placeholder="Emoji" value="${m.iconEmoji}" style="width: 60px; min-height: 36px; font-size: 14px; text-align: center;">
      `;

      const giftSelect = controlsRow.querySelector('.gift-select');
      const spawnInput = controlsRow.querySelector('.spawn-input');
      const customNameInput = customRow.querySelector('.custom-gift-name');
      const customEmojiInput = customRow.querySelector('.custom-gift-emoji');

      function updateMappingData() {
        const val = giftSelect.value;
        if (val === 'custom') {
          customRow.style.display = 'flex';
          m.triggerName = customNameInput.value.trim() || 'Custom Gift 🎁';
          m.iconEmoji = customEmojiInput.value.trim() || '🎁';
          m.aliases = [m.triggerName.toLowerCase().split(' ')[0]];
        } else {
          customRow.style.display = 'none';
          const found = PREDEFINED_GIFTS.find(g => g.name === val);
          if (found) {
            m.triggerName = found.name;
            m.iconEmoji = found.emoji;
            m.aliases = found.aliases;
          }
        }
        m.minAmount = Math.max(1, parseInt(spawnInput.value, 10) || 1);

        localStorage.setItem('customMappings', JSON.stringify(MAPPINGS));
        renderDecks();
      }

      giftSelect.addEventListener('change', updateMappingData);
      spawnInput.addEventListener('input', updateMappingData);
      customNameInput.addEventListener('input', updateMappingData);
      customEmojiInput.addEventListener('input', updateMappingData);

      itemDiv.appendChild(headerRow);
      itemDiv.appendChild(controlsRow);
      itemDiv.appendChild(customRow);

      container.appendChild(itemDiv);
    });
  }

  function closeModal() {
    document.querySelectorAll('.modal-backdrop').forEach(m => m.style.display = 'none');
  }

  function openDiagnostic() {
    document.getElementById('webhookUrlBox').innerText = `${SERVER_HOST}/api/tiktok/webhook`;
    document.getElementById('infoModal').style.display = 'flex';
  }

  function updateJoinMode(value) {
    teamMode = value;
    const keywordDiv = document.getElementById('keywordFields');
    if (value === 'auto_balance') {
      keywordDiv.style.display = 'none';
      document.getElementById('joinBannerTxt').textContent = '⚖️ Auto-balance active! Team distributed evenly (50:50)';
    } else {
      keywordDiv.style.display = 'flex';
      document.getElementById('joinBannerTxt').textContent = 'Ketik "Merah" / "Biru" di Chat untuk Join!';
    }
  }

  function handleMatchDurationSelect(val) {
    const customInput = document.getElementById('customDurationInput');
    if (val === 'custom') {
      if (customInput) customInput.style.display = 'block';
      const customMins = parseInt(customInput?.value, 10) || 10;
      updateMatchDuration(customMins * 60);
    } else {
      if (customInput) customInput.style.display = 'none';
      updateMatchDuration(parseInt(val, 10) || 180);
    }
  }

  function applyCustomDuration(mins) {
    const customMins = Math.max(1, parseInt(mins, 10) || 1);
    updateMatchDuration(customMins * 60);
  }

  function updateMatchDuration(value) {
    const dur = parseInt(value, 10) || 180;
    matchDuration = dur;
    timeLeft = dur;
    updateTimerDisplay();
  }

  function updateSpeedMultiplier(value) {
    const speed = parseFloat(value) || 0.012;
    unitSpeedMultiplier = speed;
    units.forEach(u => {
      const card = ALL_CARDS.find(c => c.id === u.cardId);
      if (card) {
        u.speed = card.speed * speed;
      }
    });
  }

  // --- INDEXED DB & CUSTOM SPRITES ENGINE ---
  const DB_NAME = 'RoyaleCustomSpritesDB';
  const DB_VERSION = 1;
  const STORE_NAME = 'sprites';
  let dbInstance = null;
  const customSpriteFrames = {}; // Format: { "blue_knight_walk": [Image, Image, ...] }

  function initDB() {
    return new Promise((resolve) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      request.onsuccess = (e) => {
        dbInstance = e.target.result;
        resolve(dbInstance);
      };
      request.onerror = (e) => {
        console.error('IndexedDB error:', e.target.error);
        resolve(null);
      };
    });
  }

  function saveSpriteToDB(key, frames) {
    if (!dbInstance) return Promise.resolve();
    return new Promise((resolve) => {
      const transaction = dbInstance.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put({ key, frames });
      request.onsuccess = () => resolve();
      request.onerror = () => resolve();
    });
  }

  function loadSpriteFromDB(key) {
    if (!dbInstance) return Promise.resolve(null);
    return new Promise((resolve) => {
      const transaction = dbInstance.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(key);
      request.onsuccess = (e) => {
        if (e.target.result) {
          resolve(e.target.result.frames);
        } else {
          resolve(null);
        }
      };
      request.onerror = () => resolve(null);
    });
  }

  function deleteSpriteFromDB(key) {
    if (!dbInstance) return Promise.resolve();
    return new Promise((resolve) => {
      const transaction = dbInstance.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(key);
      request.onsuccess = () => resolve();
      request.onerror = () => resolve();
    });
  }

  async function loadAllCustomSprites() {
    await initDB();
    if (!dbInstance) return;
    
    const sides = ['red', 'blue'];
    const states = ['walk', 'attack', 'die'];
    
    for (const side of sides) {
      for (const card of ALL_CARDS) {
        for (const state of states) {
          const key = `${side}_${card.id}_${state}`;
          try {
            const framesData = await loadSpriteFromDB(key);
            if (framesData && framesData.length > 0) {
              const loadedImages = [];
              for (const base64 of framesData) {
                const img = new Image();
                img.src = base64;
                await new Promise((res) => {
                  img.onload = () => res();
                  img.onerror = () => res();
                });
                loadedImages.push(img);
              }
              customSpriteFrames[key] = loadedImages;
              console.log(`Loaded custom sprite: ${key} (${loadedImages.length} frames)`);
            }
          } catch (err) {
            console.error(`Failed to load custom sprite: ${key}`, err);
          }
        }
      }
    }
  }

  function populateSpriteCharSelect() {
    const select = document.getElementById('spriteCharSelect');
    if (!select) return;
    select.innerHTML = '';
    ALL_CARDS.forEach(card => {
      const opt = document.createElement('option');
      opt.value = card.id;
      opt.textContent = `${card.avatarChar} ${card.name}`;
      select.appendChild(opt);
    });
  }

  let spritePreviewInterval = null;
  let spritePreviewFrame = 0;

  function onSpriteFormSelectionChange() {
    const charId = document.getElementById('spriteCharSelect')?.value;
    const side = document.getElementById('spriteTeamSelect')?.value;
    if (!charId || !side) return;

    const states = ['walk', 'attack', 'die'];
    states.forEach(state => {
      const key = `${side}_${charId}_${state}`;
      const frames = customSpriteFrames[key];
      const countLabel = document.getElementById(`lbl${state.charAt(0).toUpperCase() + state.slice(1)}Count`);
      if (countLabel) {
        if (frames && frames.length > 0) {
          countLabel.textContent = `(${frames.length} frame terunggah)`;
          countLabel.style.color = '#34d399';
        } else {
          countLabel.textContent = `(Kosong)`;
          countLabel.style.color = '#94a3b8';
        }
      }
    });

    clearInterval(spritePreviewInterval);
    spritePreviewFrame = 0;

    const previewBox = document.getElementById('spritePreviewBox');
    const previewChar = document.getElementById('spritePreviewChar');
    const previewStateText = document.getElementById('txtPreviewState');
    
    const card = ALL_CARDS.find(c => c.id === charId);
    if (previewChar && card) {
      previewChar.textContent = card.avatarChar || '⚔️';
    }

    let activePreviewKey = '';
    let previewStateLabel = '';
    if (customSpriteFrames[`${side}_${charId}_walk`]?.length > 0) {
      activePreviewKey = `${side}_${charId}_walk`;
      previewStateLabel = '🚶 Animasi Jalan';
    } else if (customSpriteFrames[`${side}_${charId}_attack`]?.length > 0) {
      activePreviewKey = `${side}_${charId}_attack`;
      previewStateLabel = '⚔️ Animasi Serang';
    } else if (customSpriteFrames[`${side}_${charId}_die`]?.length > 0) {
      activePreviewKey = `${side}_${charId}_die`;
      previewStateLabel = '💀 Animasi Mati';
    }

    if (activePreviewKey && previewBox && previewChar && previewStateText) {
      previewChar.style.display = 'none';
      previewStateText.textContent = `${previewStateLabel} aktif`;
      previewStateText.style.color = '#c084fc';

      const frames = customSpriteFrames[activePreviewKey];
      spritePreviewInterval = setInterval(() => {
        if (frames && frames.length > 0) {
          const frameImg = frames[spritePreviewFrame % frames.length];
          previewBox.style.backgroundImage = `url('${frameImg.src}')`;
          spritePreviewFrame++;
        }
      }, 150);
    } else {
      if (previewBox) previewBox.style.backgroundImage = 'none';
      if (previewChar) previewChar.style.display = 'block';
      if (previewStateText) {
        previewStateText.textContent = 'Tidak ada kustomisasi aktif';
        previewStateText.style.color = '#94a3b8';
      }
    }
  }

  async function handleSpriteUpload(state, files) {
    if (!files || files.length === 0) return;
    
    const charId = document.getElementById('spriteCharSelect')?.value;
    const side = document.getElementById('spriteTeamSelect')?.value;
    if (!charId || !side) return;

    const key = `${side}_${charId}_${state}`;
    const countLabel = document.getElementById(`lbl${state.charAt(0).toUpperCase() + state.slice(1)}Count`);
    if (countLabel) {
      countLabel.textContent = `⏳ Mengunggah...`;
      countLabel.style.color = '#f59e0b';
    }

    try {
      const base64Frames = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const base64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target.result);
          reader.onerror = (err) => reject(err);
          reader.readAsDataURL(file);
        });
        base64Frames.push(base64);
      }

      await saveSpriteToDB(key, base64Frames);

      const loadedImages = [];
      for (const base64 of base64Frames) {
        const img = new Image();
        img.src = base64;
        await new Promise((resolve) => {
          img.onload = () => resolve();
          img.onerror = () => resolve();
        });
        loadedImages.push(img);
      }
      customSpriteFrames[key] = loadedImages;
      
      console.log(`Saved custom sprite: ${key} (${loadedImages.length} frames)`);
      
      const cleanKey = charId.toLowerCase().replace(/[^a-z0-9_]/g, '');
      const prefix = side === 'blue' ? 'blue_' : 'red_';
      const sideKey = prefix + cleanKey;
      processedUnitCanvases[sideKey] = null;
      processedUnitCanvases[cleanKey] = null;

      onSpriteFormSelectionChange();
    } catch (err) {
      console.error('Failed to upload custom sprites:', err);
      alert('Gagal mengunggah sprite kustom: ' + err.message);
      onSpriteFormSelectionChange();
    }
  }

  async function clearUploadedSprite(state) {
    const charId = document.getElementById('spriteCharSelect')?.value;
    const side = document.getElementById('spriteTeamSelect')?.value;
    if (!charId || !side) return;

    const key = `${side}_${charId}_${state}`;
    
    try {
      await deleteSpriteFromDB(key);
      delete customSpriteFrames[key];
      
      const cleanKey = charId.toLowerCase().replace(/[^a-z0-9_]/g, '');
      const prefix = side === 'blue' ? 'blue_' : 'red_';
      const sideKey = prefix + cleanKey;
      processedUnitCanvases[sideKey] = null;
      processedUnitCanvases[cleanKey] = null;

      onSpriteFormSelectionChange();
    } catch (err) {
      console.error('Failed to clear custom sprite:', err);
    }
  }

  async function resetAllCustomSprites() {
    if (!confirm('Apakah Anda yakin ingin menghapus seluruh sprite kustom untuk semua karakter dan tim?')) return;
    if (!dbInstance) return;
    
    try {
      const transaction = dbInstance.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.clear();
      
      request.onsuccess = () => {
        for (const k in customSpriteFrames) {
          delete customSpriteFrames[k];
        }
        for (const k in processedUnitCanvases) {
          processedUnitCanvases[k] = null;
        }
        onSpriteFormSelectionChange();
        alert('Seluruh sprite kustom berhasil dihapus.');
      };
    } catch (err) {
      console.error('Failed to clear database:', err);
    }
  }

  // ========================================================
  // 10. SHOW/HIDE SETTINGS & DRAG-TO-SCROLL UTILITIES
  // ========================================================
  let isRunningTextHidden = false;
  let isAlertsHidden = false;
  let isJoinBannerHidden = false;

  function toggleMarqueeVisibility(isHidden) {
    isRunningTextHidden = isHidden;
    writePersistentRaw('hideMarquee', isHidden);
    const container = document.querySelector('.marquee-container');
    if (container) {
      container.style.display = isHidden ? 'none' : 'block';
    }
    // Update checkbox
    const cb = document.getElementById('hideMarqueeCheckbox');
    if (cb) cb.checked = isHidden;
    // Update panel button
    const btn = document.getElementById('btnToggleRunningText');
    if (btn) {
      btn.innerText = isHidden ? 'Show Running Text' : 'Hide Running Text';
      btn.style.background = isHidden ? '#0284c7' : '';
    }
  }

  function toggleAlertsVisibility(isHidden) {
    isAlertsHidden = isHidden;
    writePersistentRaw('hideAlerts', isHidden);
    const container = document.getElementById('alertBox');
    if (container) {
      container.style.display = isHidden ? 'none' : 'flex';
    }
    // Update checkbox
    const cb = document.getElementById('hideAlertsCheckbox');
    if (cb) cb.checked = isHidden;
    // Update panel button
    const btn = document.getElementById('btnToggleAlerts');
    if (btn) {
      btn.innerText = isHidden ? 'Show Alerts' : 'Hide Alerts';
      btn.style.background = isHidden ? '#0284c7' : '';
    }
  }

  function toggleJoinBannerVisibility(isHidden) {
    isJoinBannerHidden = isHidden;
    writePersistentRaw('hideJoinBanner', isHidden);
    const container = document.getElementById('joinOverlay');
    if (container) {
      container.style.display = isHidden ? 'none' : 'block';
    }
    // Update checkbox
    const cb = document.getElementById('hideJoinBannerCheckbox');
    if (cb) cb.checked = isHidden;
    // Update panel button
    const btn = document.getElementById('btnToggleJoinBanner');
    if (btn) {
      btn.innerText = isHidden ? 'Show Join Banner' : 'Hide Join Banner';
      btn.style.background = isHidden ? '#0284c7' : '';
    }
  }

  function toggleRunningTextBtn() {
    toggleMarqueeVisibility(!isRunningTextHidden);
  }

  function toggleAlertsBtn() {
    toggleAlertsVisibility(!isAlertsHidden);
  }

  function toggleJoinBannerBtn() {
    toggleJoinBannerVisibility(!isJoinBannerHidden);
  }

  function toggleSideDeck(side) {
    const deck = document.getElementById(side === 'left' ? 'leftSideDeck' : 'rightSideDeck');
    if (!deck) return;
    deck.classList.toggle('deck-minimized');
    const btn = deck.querySelector('.deck-min-btn');
    if (btn) {
      const isMin = deck.classList.contains('deck-minimized');
      btn.textContent = isMin ? '+' : '−';
      btn.title = isMin ? 'Expand Deck' : 'Minimize / Hide Deck';
    }
  }

  let areSideDecksHidden = false;
  function toggleSideDecksBtn() {
    areSideDecksHidden = !areSideDecksHidden;
    const leftDeck = document.getElementById('leftSideDeck');
    const rightDeck = document.getElementById('rightSideDeck');
    const btn = document.getElementById('btnToggleSideDecks');

    if (leftDeck && rightDeck) {
      if (areSideDecksHidden) {
        leftDeck.classList.add('deck-minimized');
        rightDeck.classList.add('deck-minimized');
        const btnL = leftDeck.querySelector('.deck-min-btn');
        const btnR = rightDeck.querySelector('.deck-min-btn');
        if (btnL) btnL.textContent = '+';
        if (btnR) btnR.textContent = '+';
      } else {
        leftDeck.classList.remove('deck-minimized');
        rightDeck.classList.remove('deck-minimized');
        const btnL = leftDeck.querySelector('.deck-min-btn');
        const btnR = rightDeck.querySelector('.deck-min-btn');
        if (btnL) btnL.textContent = '−';
        if (btnR) btnR.textContent = '−';
      }
    }

    if (btn) {
      btn.innerText = areSideDecksHidden ? 'Show Side Decks' : 'Hide Side Decks';
      btn.style.background = areSideDecksHidden ? '#0284c7' : '';
    }
  }

  // Drag-to-scroll utility for the team decks
  function makeDragScrollable(elemId) {
    const slider = document.getElementById(elemId);
    if (!slider) return;
    
    let isDown = false;
    let startY;
    let scrollTop;

    slider.addEventListener('mousedown', (e) => {
      isDown = true;
      slider.style.cursor = 'grabbing';
      startY = e.pageY - slider.offsetTop;
      scrollTop = slider.scrollTop;
    });
    
    slider.addEventListener('mouseleave', () => {
      isDown = false;
      slider.style.cursor = 'grab';
    });
    
    slider.addEventListener('mouseup', () => {
      isDown = false;
      slider.style.cursor = 'grab';
    });
    
    slider.addEventListener('mousemove', (e) => {
      if(!isDown) return;
      e.preventDefault();
      const y = e.pageY - slider.offsetTop;
      const walk = (y - startY) * 1.8; // Speed of scroll
      slider.scrollTop = scrollTop - walk;
    });

    // Touch events for drag-to-scroll on mobile devices
    slider.addEventListener('touchstart', (e) => {
      isDown = true;
      startY = e.touches[0].pageY - slider.offsetTop;
      scrollTop = slider.scrollTop;
    });

    slider.addEventListener('touchend', () => {
      isDown = false;
    });

    slider.addEventListener('touchmove', (e) => {
      if(!isDown) return;
      const y = e.touches[0].pageY - slider.offsetTop;
      const walk = (y - startY) * 1.8;
      slider.scrollTop = scrollTop - walk;
    });

    // Set initial grab styling
    slider.style.cursor = 'grab';
    slider.style.userSelect = 'none';
  }

  // ========================================================
  // CAMERA & BACKGROUND CONTROLLER (INTEGRATED FROM BUBBLE2)
  // ========================================================
  let cameraStream = null;
  let fullCameraMode = false;
  let cameraFacing = "user";

  async function toggleCamera() {
    const wrapper = document.getElementById('cameraWrapper');
    const video = document.getElementById('cameraVideo');

    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      cameraStream = null;
      video.srcObject = null;
      fullCameraMode = false;
      if (wrapper) {
        wrapper.classList.remove('fullscreen-camera');
        wrapper.classList.add('hidden');
      }
      const arenaContainer = document.getElementById('arenaContainer');
      if (arenaContainer) {
        arenaContainer.classList.remove('cam-bg');
      }
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert('Kamera tidak tersedia di perangkat/WebView ini.');
      return;
    }
    try {
      try {
        cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cameraFacing }, audio: false });
      } catch (facingErr) {
        cameraStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      if (video) {
        video.srcObject = cameraStream;
        video.style.transform = cameraFacing === "user" ? "scaleX(-1)" : "scaleX(1)";
      }
      if (wrapper) {
        wrapper.classList.remove('hidden');
      }
    } catch (err) {
      alert('Kamera tidak ditemukan atau akses ditolak');
    }
  }

  async function switchCamera(){
    cameraFacing = cameraFacing === "user" ? "environment" : "user";
    if(!cameraStream) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    try {
      cameraStream.getTracks().forEach(track => track.stop());
      try {
        cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cameraFacing }, audio: false });
      } catch (facingErr) {
        cameraStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      const video = document.getElementById("cameraVideo");
      if (video) {
        video.srcObject = cameraStream;
        video.style.transform = cameraFacing === "user" ? "scaleX(-1)" : "scaleX(1)";
      }
    } catch(err) {
      alert("Gagal ganti kamera");
    }
  }

  function toggleFullCamera() {
    if (!cameraStream) return alert('Aktifkan kamera terlebih dahulu');
    const wrapper = document.getElementById('cameraWrapper');
    const slider = document.getElementById('camSizeSlider');
    const arenaContainer = document.getElementById('arenaContainer');
    
    fullCameraMode = !fullCameraMode;
    
    if (fullCameraMode) {
      if (wrapper) {
        wrapper.classList.add('fullscreen-camera');
        wrapper.style.left = '0px'; 
        wrapper.style.top = '0px';
        wrapper.style.width = '100%';
        wrapper.style.height = '100%';
        wrapper.style.transform = 'none';
      }
      if (arenaContainer) {
        arenaContainer.classList.add('cam-bg');
      }
    } else {
      if (wrapper) {
        wrapper.classList.remove('fullscreen-camera');
        wrapper.style.top = '155px'; 
        wrapper.style.left = '50%';
        wrapper.style.transform = 'translateX(-50%)';
        const currentSliderSize = slider ? slider.value : 110;
        wrapper.style.width = `${currentSliderSize}px`;
        wrapper.style.height = `${currentSliderSize}px`;
      }
      if (arenaContainer) {
        arenaContainer.classList.remove('cam-bg');
      }
    }
  }

  // Drag camera implementation
  const cameraWrapper = document.getElementById('cameraWrapper');
  let isCamDragging = false;
  let camStartX = 0, camStartY = 0, camInitialLeft = 0, camInitialTop = 0;

  if (cameraWrapper) {
    cameraWrapper.addEventListener('mousedown', startCamDrag);
    cameraWrapper.addEventListener('touchstart', startCamDrag, { passive: false });
  }

  function startCamDrag(e) {
    if (fullCameraMode) return;

    // Check if streamer panel is open
    const panel = document.getElementById('debugDrawer');
    if (panel && panel.style.display === 'none') return; // Only allow drag when panel is open

    isCamDragging = true;
    cameraWrapper.style.transition = 'none';
    
    camInitialLeft = parseFloat(cameraWrapper.style.left) || cameraWrapper.offsetLeft;
    camInitialTop = parseFloat(cameraWrapper.style.top) || cameraWrapper.offsetTop;
    
    if (e.touches && e.touches.length > 0) {
      camStartX = e.touches[0].clientX; 
      camStartY = e.touches[0].clientY;
    } else {
      camStartX = e.clientX; 
      camStartY = e.clientY;
    }
  }

  document.addEventListener('mousemove', camDragMove);
  document.addEventListener('touchmove', camDragMove, { passive: false });

  function camDragMove(e) {
    if (!isCamDragging || fullCameraMode) return;
    if (e.cancelable) e.preventDefault();
    
    let clientX = e.touches ? e.touches[0].clientX : e.clientX;
    let clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    const stageScale = window.__responsive916Scale || 1;
    const dx = (clientX - camStartX) / stageScale;
    const dy = (clientY - camStartY) / stageScale;
    
    if (cameraWrapper) {
      cameraWrapper.style.left = `${camInitialLeft + dx}px`;
      cameraWrapper.style.top = `${camInitialTop + dy}px`;
      cameraWrapper.style.transform = 'none';
    }
  }

  document.addEventListener('mouseup', stopCamDrag);
  document.addEventListener('touchend', stopCamDrag);

  function stopCamDrag() { 
    if (!isCamDragging) return; 
    isCamDragging = false; 
    if (cameraWrapper) {
      cameraWrapper.style.transition = 'all 0.3s ease';
    }
  }

  // Background media triggers
  const bgVideo = document.getElementById("bgVideo");
  const videoPicker = document.getElementById("videoPicker");
  const bgImage = document.getElementById("bgImage");
  const imgPicker = document.getElementById("imgPicker");

  function selectBackgroundVideo() {
    if(videoPicker) videoPicker.click();
  }

  if(videoPicker) {
    videoPicker.addEventListener("change", function(e){
      const file = e.target.files[0];
      if(!file) return;
      
      removeBackgroundImg();
      
      const url = URL.createObjectURL(file);
      if (bgVideo) {
        bgVideo.src = url;
        bgVideo.style.display = "block";
        bgVideo.play();
      }
    });
  }

  function removeBackgroundVideo(){
    if(bgVideo) {
      bgVideo.pause();
      bgVideo.removeAttribute("src");
      bgVideo.load();
      bgVideo.style.display = "none";
    }
  }

  function selectBackgroundImg() {
    if(imgPicker) imgPicker.click();
  }

  if(imgPicker) {
    imgPicker.addEventListener("change", function(e){
      const file = e.target.files[0];
      if(!file) return;

      removeBackgroundVideo();

      const url = URL.createObjectURL(file);
      if (bgImage) {
        bgImage.src = url;
        bgImage.style.display = "block";
      }
    });
  }

  function removeBackgroundImg(){
    if(bgImage) {
      bgImage.src = assetUrl("/assets/img/battlearena.jpg");
      bgImage.style.display = "block";
    }
  }

  let royaleSaveBtnTimer = null;

  function applyRoyaleCamSize(sizeVal) {
    const newSize = Math.max(70, Math.min(250, parseInt(sizeVal, 10) || 110));
    const slider = document.getElementById('camSizeSlider');
    if (slider) slider.value = String(newSize);
    if (fullCameraMode) return;
    const wrapper = document.getElementById('cameraWrapper');
    if (wrapper) {
      wrapper.style.width = `${newSize}px`;
      wrapper.style.height = `${newSize}px`;
      wrapper.style.borderRadius = "50%";
    }
  }

  function saveRoyalePanelSettings(showFeedback = false) {
    writePersistentRaw('customMappings', JSON.stringify(MAPPINGS));
    writePersistentRaw('joinMapping', JSON.stringify(joinMapping));
    writePersistentRaw('enabledCardsMap', JSON.stringify(enabledCardsMap));
    writePersistentRaw('cr_king_hp', configKingHp);
    writePersistentRaw('cr_princess_hp', configPrincessHp);
    writePersistentRaw('cr_match_duration', matchDuration);
    writePersistentRaw('cr_speed_mult', unitSpeedMultiplier);
    writePersistentRaw('cr_team_mode', teamMode);
    writePersistentRaw('hideMarquee', isRunningTextHidden);
    writePersistentRaw('hideAlerts', isAlertsHidden);
    writePersistentRaw('hideJoinBanner', isJoinBannerHidden);
    writePersistentRaw('royale_mute_attack', isMuteAttack);
    writePersistentRaw('royale_mute_tts', isMuteTTS);
    writePersistentRaw('royale_hide_side_decks', areSideDecksHidden);
    const slider = document.getElementById('camSizeSlider');
    if (slider) {
      writePersistentRaw('royale_cam_size', parseInt(slider.value, 10) || 110);
    }
    if (showFeedback) {
      const btn = document.getElementById('btnSaveRoyalePanelSettings');
      if (btn) {
        btn.innerText = '✅ Tersimpan di HP!';
        clearTimeout(royaleSaveBtnTimer);
        royaleSaveBtnTimer = setTimeout(() => {
          btn.innerText = '💾 Simpan Pengaturan';
        }, 2000);
      }
      if (typeof triggerAlertBanner === 'function') {
        triggerAlertBanner('Sistem', 'blue', 'Pengaturan', '💾 Pengaturan Royale tersimpan di HP!', '💾');
      }
    }
  }

  // Camera sizing slider listener
  setTimeout(() => {
    const camSizeSlider = document.getElementById('camSizeSlider');
    if (camSizeSlider) {
      camSizeSlider.addEventListener('input', function(e) {
        applyRoyaleCamSize(e.target.value);
        writePersistentRaw('royale_cam_size', parseInt(e.target.value, 10) || 110);
      });
    }
  }, 300);

  // ========================================================
  // 11. CANVAS RESIZER & STARTUP LOOPS
  // ========================================================
  function resizeCanvas() {
    if (bgCanvas) {
      bgCanvas.width = FIELD_WIDTH;
      bgCanvas.height = FIELD_HEIGHT;
      renderBackground();
    }
    canvas.width = FIELD_WIDTH;
    canvas.height = FIELD_HEIGHT;
  }

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // Initial State sets
  loadAllCustomSprites().then(() => {
    populateSpriteCharSelect();
    onSpriteFormSelectionChange();
  });
  initArenaTowers();
  renderDecks();
  updateTimerDisplay();
  startTimer();

  // Initialize drag scrolling for the side decks
  makeDragScrollable('blueDeckScroll');
  makeDragScrollable('redDeckScroll');

  // Load show/hide states & camera/deck preferences on startup
  const loadedHideMarquee = readPersistentRaw('hideMarquee') === 'true';
  const loadedHideAlerts = readPersistentRaw('hideAlerts') === 'true';
  const loadedHideJoinBanner = readPersistentRaw('hideJoinBanner') === 'true';
  const loadedHideDecks = readPersistentRaw('royale_hide_side_decks') === 'true';
  const loadedCamSize = readPersistentRaw('royale_cam_size');
  toggleMarqueeVisibility(loadedHideMarquee);
  toggleAlertsVisibility(loadedHideAlerts);
  toggleJoinBannerVisibility(loadedHideJoinBanner);
  if (loadedHideDecks && typeof toggleSideDecksBtn === 'function' && !areSideDecksHidden) {
    toggleSideDecksBtn();
  }
  if (loadedCamSize) applyRoyaleCamSize(loadedCamSize);
  updateMuteButtonsUI();

  // Animation draw ticks: fixed 60Hz battle physics + drift-free 30 FPS Live rendering
  let rbLastPerfMs = 0;
  let rbPhysAccumMs = 0;
  let rbLastRenderMs = 0;
  const RB_PHYS_STEP_MS = 1000 / 60;
  const RB_RENDER_INTERVAL_MS = 1000 / 30;

  function drawLoop(nowPerfMs) {
    requestAnimationFrame(drawLoop);
    const now = typeof nowPerfMs === 'number' ? nowPerfMs : performance.now();
    if (document.hidden) {
      rbLastPerfMs = now;
      rbLastRenderMs = now;
      rbPhysAccumMs = 0;
      return;
    }
    if (!rbLastPerfMs) rbLastPerfMs = now;
    const elapsed = Math.min(80, Math.max(0, now - rbLastPerfMs));
    rbLastPerfMs = now;
    rbPhysAccumMs += elapsed;

    let steps = 0;
    while (rbPhysAccumMs >= RB_PHYS_STEP_MS && steps < 3) {
      try {
        tickGame();
      } catch (err) {
        console.warn('Game tick error:', err);
      }
      rbPhysAccumMs -= RB_PHYS_STEP_MS;
      steps++;
    }
    if (rbPhysAccumMs > RB_PHYS_STEP_MS * 3) rbPhysAccumMs = 0;

    if (rbLastRenderMs > 0 && (now - rbLastRenderMs) < (RB_RENDER_INTERVAL_MS - 1.5)) {
      return;
    }
    rbLastRenderMs = (rbLastRenderMs > 0 && (now - rbLastRenderMs) <= RB_RENDER_INTERVAL_MS * 2.5)
      ? (rbLastRenderMs + RB_RENDER_INTERVAL_MS)
      : now;

    try {
      renderArena();
    } catch (err) {
      console.warn('Render arena error:', err);
    }
  }
  requestAnimationFrame(drawLoop);

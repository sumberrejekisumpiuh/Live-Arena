(function () {
    // =========================
    // COLOR PALETTE (FREE BATTLE - DISTINCT PER PLAYER)
    // =========================
    const PLAYER_PALETTE = [
      { main: '#00e5ff', dark: '#043c4d', glow: 'rgba(0, 229, 255, 0.65)' },
      { main: '#ff2e63', dark: '#4f091d', glow: 'rgba(255, 46, 99, 0.65)' },
      { main: '#00ff88', dark: '#054427', glow: 'rgba(0, 255, 136, 0.65)' },
      { main: '#ffae00', dark: '#4d3300', glow: 'rgba(255, 174, 0, 0.65)' },
      { main: '#b967ff', dark: '#361354', glow: 'rgba(185, 103, 255, 0.65)' },
      { main: '#ff6b35', dark: '#4f1e0d', glow: 'rgba(255, 107, 53, 0.65)' },
      { main: '#38bdf8', dark: '#0c364d', glow: 'rgba(56, 189, 248, 0.65)' },
      { main: '#f43f5e', dark: '#4d0d1a', glow: 'rgba(244, 63, 94, 0.65)' },
      { main: '#a3e635', dark: '#2c4209', glow: 'rgba(163, 230, 53, 0.65)' },
      { main: '#e879f9', dark: '#46154f', glow: 'rgba(232, 121, 249, 0.65)' },
      { main: '#2dd4bf', dark: '#0a403a', glow: 'rgba(45, 212, 191, 0.65)' },
      { main: '#fbbf24', dark: '#4a3506', glow: 'rgba(251, 191, 36, 0.65)' }
    ];

    function hashString(str) {
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash) + str.charCodeAt(i);
        hash |= 0;
      }
      return Math.abs(hash);
    }

    function getPlayerPalette(cleanId) {
      const idx = hashString(cleanId) % PLAYER_PALETTE.length;
      return PLAYER_PALETTE[idx];
    }

    // =========================
    // AUDIO ENGINE (WEB AUDIO API)
    // =========================
    let audioCtx = null;

    function initAudio() {
      try {
        if (!audioCtx) {
          audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
          audioCtx.resume();
        }
      } catch (e) {}
    }

    document.addEventListener("touchstart", initAudio, { once: true });
    document.addEventListener("click", initAudio, { once: true });

    window.stopAllTts = function() {};

    function playChaosSound() {
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      try {
        const master = audioCtx.createGain();
        master.gain.value = 1.6;
        master.connect(audioCtx.destination);

        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(master);
        osc.type = 'square';
        osc.frequency.setValueAtTime(200, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.15);
        osc.frequency.exponentialRampToValueAtTime(150, audioCtx.currentTime + 0.35);
        gain.gain.setValueAtTime(0.35, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.4);

        const noise = audioCtx.createBufferSource();
        const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.2, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.7;
        noise.buffer = buffer;
        const noiseGain = audioCtx.createGain();
        noiseGain.gain.setValueAtTime(0.16, audioCtx.currentTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);
        noise.connect(noiseGain);
        noiseGain.connect(master);
        noise.start();
        noise.stop(audioCtx.currentTime + 0.2);
      } catch (e) {}
    }

    function playLaserSound(isHeavy = false) {
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      try {
        const masterGain = audioCtx.createGain();
        masterGain.gain.value = 1.8;

        const compressor = audioCtx.createDynamicsCompressor();
        compressor.threshold.value = -24;
        compressor.knee.value = 30;
        compressor.ratio.value = 12;
        masterGain.connect(compressor);
        compressor.connect(audioCtx.destination);

        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(masterGain);

        if (isHeavy) {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(1800, audioCtx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(70, audioCtx.currentTime + 0.35);
          gain.gain.setValueAtTime(0.65, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
        } else {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(2200, audioCtx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(250, audioCtx.currentTime + 0.18);
          gain.gain.setValueAtTime(0.45, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);
        }
        osc.start();
        osc.stop(audioCtx.currentTime + (isHeavy ? 0.35 : 0.18));
      } catch (e) {}
    }

    function playThunderSound() {
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      try {
        const masterGain = audioCtx.createGain();
        masterGain.gain.value = 2.4;

        const compressor = audioCtx.createDynamicsCompressor();
        compressor.threshold.value = -20;
        compressor.ratio.value = 14;
        masterGain.connect(compressor);
        compressor.connect(audioCtx.destination);

        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.connect(gainNode);
        gainNode.connect(masterGain);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(140, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(25, audioCtx.currentTime + 0.75);
        gainNode.gain.setValueAtTime(0.85, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.75);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.75);

        const noise = audioCtx.createBufferSource();
        const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.25, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1);
        noise.buffer = buffer;
        const noiseGain = audioCtx.createGain();
        noiseGain.gain.setValueAtTime(0.28, audioCtx.currentTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
        noise.connect(noiseGain);
        noiseGain.connect(masterGain);
        noise.start();
        noise.stop(audioCtx.currentTime + 0.25);
      } catch (e) {}
    }

    function playLaserShootSound(isHeavy = false) {
      initAudio();
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      try {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        if (isHeavy) {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(300, audioCtx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.35);
          gainNode.gain.setValueAtTime(0.25, audioCtx.currentTime);
          gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.35);
        } else {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(880, audioCtx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(150, audioCtx.currentTime + 0.18);
          gainNode.gain.setValueAtTime(0.18, audioCtx.currentTime);
          gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.18);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.18);
        }
      } catch (e) {}
    }

    let lastRocketLaunchSfxAt = 0;
    let lastRocketExplodeSfxAt = 0;

    function playRocketLaunchSound() {
      initAudio();
      if (!audioCtx) return;
      const nowMs = Date.now();
      if (nowMs - lastRocketLaunchSfxAt < 60) return;
      lastRocketLaunchSfxAt = nowMs;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      try {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.16);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.30);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.31);

        // Suara semburan api roket (filtered noise)
        const noiseLen = Math.floor(audioCtx.sampleRate * 0.22);
        const buf = audioCtx.createBuffer(1, noiseLen, audioCtx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < noiseLen; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / noiseLen);
        const noise = audioCtx.createBufferSource();
        noise.buffer = buf;
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(900, now);
        filter.frequency.exponentialRampToValueAtTime(2200, now + 0.22);
        const nGain = audioCtx.createGain();
        nGain.gain.setValueAtTime(0.18, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(audioCtx.destination);
        noise.start(now);
        noise.stop(now + 0.23);
      } catch (e) {}
    }

    function playRocketExplosionSound() {
      initAudio();
      if (!audioCtx) return;
      const nowMs = Date.now();
      if (nowMs - lastRocketExplodeSfxAt < 70) return;
      lastRocketExplodeSfxAt = nowMs;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      try {
        const now = audioCtx.currentTime;
        const master = audioCtx.createGain();
        master.gain.value = 1.9;
        master.connect(audioCtx.destination);

        // Dentuman bass ledakan
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(28, now + 0.42);
        gain.gain.setValueAtTime(0.65, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
        osc.connect(gain);
        gain.connect(master);
        osc.start(now);
        osc.stop(now + 0.45);

        // Ledakan noise berat
        const noiseLen = Math.floor(audioCtx.sampleRate * 0.34);
        const buf = audioCtx.createBuffer(1, noiseLen, audioCtx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < noiseLen; i++) {
          ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / noiseLen, 1.35);
        }
        const noise = audioCtx.createBufferSource();
        noise.buffer = buf;
        const lowpass = audioCtx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.setValueAtTime(1400, now);
        lowpass.frequency.exponentialRampToValueAtTime(180, now + 0.34);
        const nGain = audioCtx.createGain();
        nGain.gain.setValueAtTime(0.55, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        noise.connect(lowpass);
        lowpass.connect(nGain);
        nGain.connect(master);
        noise.start(now);
        noise.stop(now + 0.35);
      } catch (e) {}
    }

    let lastSurgeSfxAt = 0;
    let lastMeteorSfxAt = 0;
    let lastLordStormSfxAt = 0;

    function playSurgeSound() {
      initAudio();
      if (!audioCtx) return;
      const nowMs = Date.now();
      if (nowMs - lastSurgeSfxAt < 90) return;
      lastSurgeSfxAt = nowMs;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      try {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.exponentialRampToValueAtTime(920, now + 0.14);
        osc.frequency.exponentialRampToValueAtTime(65, now + 0.42);
        gain.gain.setValueAtTime(0.42, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.45);
      } catch (e) {}
    }

    function playMeteorImpactSound() {
      initAudio();
      if (!audioCtx) return;
      const nowMs = Date.now();
      if (nowMs - lastMeteorSfxAt < 80) return;
      lastMeteorSfxAt = nowMs;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      try {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(28, now + 0.48);
        gain.gain.setValueAtTime(0.62, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.50);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.52);

        const len = Math.floor(audioCtx.sampleRate * 0.28);
        const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        const lp = audioCtx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1100, now);
        lp.frequency.exponentialRampToValueAtTime(140, now + 0.28);
        const nGain = audioCtx.createGain();
        nGain.gain.setValueAtTime(0.45, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        src.connect(lp);
        lp.connect(nGain);
        nGain.connect(audioCtx.destination);
        src.start(now);
        src.stop(now + 0.29);
      } catch (e) {}
    }

    function playLordStormSound() {
      initAudio();
      if (!audioCtx) return;
      const nowMs = Date.now();
      if (nowMs - lastLordStormSfxAt < 180) return;
      lastLordStormSfxAt = nowMs;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      try {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(95, now);
        osc.frequency.linearRampToValueAtTime(160, now + 0.25);
        osc.frequency.exponentialRampToValueAtTime(34, now + 0.85);
        gain.gain.setValueAtTime(0.36, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.86);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.88);
      } catch (e) {}
    }

    function testAudio() {
      initAudio();
      playLaserShootSound(true);
    }

    // =========================
    // PHYSICS & 3D TILTED CIRCULAR ARENA SETUP
    // =========================
    const { Engine, Runner, Bodies, Composite, Body, Events, Vector } = Matter;

    const frame = document.getElementById('gameFrame');
    const canvas = document.getElementById('canvasZone');
    const ctx = canvas.getContext('2d');
    const ARENA_THEMES = {
      gold: {
        id: 'gold',
        label: '☀️ Colosseum Emas',
        arenaSrc: 'img/gearwars_arena_gold.jpg',
        tribuneSrc: 'img/gearwars_tribune_gold.jpg',
        pitAnchorX: 0.50,
        pitAnchorY: 0.598,
        pitRadiusRatio: 0.275,
        rimColor: 'rgba(250, 204, 21, 0.88)',
        rimBorder: '#b45309',
        rimWallTop: '#92400e',
        rimWallMid: '#d97706',
        rimWallBot: '#451a03',
        hudShadeAlpha: 0.30,
        crowdColors: ['#facc15', '#38bdf8', '#ffffff', '#fb923c', '#22d3ee'],
        beamColorA: 'rgba(250, 204, 21, 0.085)',
        beamColorB: 'rgba(56, 189, 248, 0.075)',
        brightnessBoost: 1.08
      },
      prism: {
        id: 'prism',
        label: '💎 Sky Prism',
        arenaSrc: 'img/gearwars_arena_prism.jpg',
        tribuneSrc: 'img/gearwars_tribune_prism.jpg',
        pitAnchorX: 0.50,
        pitAnchorY: 0.516,
        pitRadiusRatio: 0.240,
        rimColor: 'rgba(56, 189, 248, 0.90)',
        rimBorder: '#0284c7',
        rimWallTop: '#1e3a8a',
        rimWallMid: '#0ea5e9',
        rimWallBot: '#082f49',
        hudShadeAlpha: 0.26,
        crowdColors: ['#38bdf8', '#34d399', '#f472b6', '#ffffff', '#22d3ee'],
        beamColorA: 'rgba(56, 189, 248, 0.085)',
        beamColorB: 'rgba(244, 114, 182, 0.07)',
        brightnessBoost: 1.06
      },
      cyber: {
        id: 'cyber',
        label: '⚡ Cyber Neon',
        arenaSrc: 'img/gearwars_arena_bg.jpg',
        tribuneSrc: 'img/gearwars_stadium_tribune.jpg',
        pitAnchorX: 0.50,
        pitAnchorY: 0.562,
        pitRadiusRatio: 0.285,
        rimColor: 'rgba(56, 189, 248, 0.78)',
        rimBorder: '#0284c7',
        rimWallTop: '#1e293b',
        rimWallMid: '#334155',
        rimWallBot: '#090d16',
        hudShadeAlpha: 0.34,
        crowdColors: ['#38bdf8', '#facc15', '#f472b6', '#ffffff', '#22d3ee'],
        beamColorA: 'rgba(56, 189, 248, 0.075)',
        beamColorB: 'rgba(250, 204, 21, 0.06)',
        brightnessBoost: 1.24
      }
    };
    const DEFAULT_ARENA_THEME = 'prism';
    let currentArenaThemeId = DEFAULT_ARENA_THEME;

    const DEFAULT_GEAR_BG = ARENA_THEMES[DEFAULT_ARENA_THEME].arenaSrc;
    const STADIUM_TRIBUNE_SRC = ARENA_THEMES[DEFAULT_ARENA_THEME].tribuneSrc;
    const bgImage = document.getElementById('bgImage');
    const bgVideo = document.getElementById('bgVideo');
    const videoPicker = document.getElementById('videoPicker');
    const stadiumImg = new Image();

    function getActiveArenaTheme() {
      return ARENA_THEMES[currentArenaThemeId] || ARENA_THEMES[DEFAULT_ARENA_THEME];
    }

    function applyArenaThemeUi() {
      const picker = document.getElementById('arenaThemePicker');
      if (picker) {
        picker.querySelectorAll('.arena-theme-btn').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset && btn.dataset.theme === currentArenaThemeId);
        });
      }
    }

    function setArenaTheme(themeId, markDirty = true) {
      const nextId = ARENA_THEMES[themeId] ? themeId : DEFAULT_ARENA_THEME;
      currentArenaThemeId = nextId;
      const theme = getActiveArenaTheme();
      if (bgImage) {
        bgImage.src = theme.arenaSrc;
      }
      stadiumImg.src = theme.tribuneSrc;
      applyArenaThemeUi();
      if (typeof invalidateArenaBackdropCache === 'function') invalidateArenaBackdropCache();
      if (markDirty && typeof markHostSettingsDirty === 'function') {
        markHostSettingsDirty();
      }
    }

    if (bgImage) bgImage.src = ARENA_THEMES[DEFAULT_ARENA_THEME].arenaSrc;
    stadiumImg.src = STADIUM_TRIBUNE_SRC;
    stadiumImg.addEventListener('load', () => {
      if (typeof invalidateArenaBackdropCache === 'function') invalidateArenaBackdropCache();
    });

    const BLADE_SPEED_PRESETS = {
      slow: {
        id: 'slow',
        label: '🐢 Lambat',
        baseRadPerFrame: 0.075,
        likeInc: 0.006,
        likeCap: 0.145,
        skillMult: 1.15,
        maxStep: 0.16,
        ledSpeedMult: 0.85,
        vortexRadPerMs: 0.005,
        afterimageCount: 0,
        blurRingAlpha: 0
      },
      fast: {
        id: 'fast',
        label: '⚡ Cepat',
        baseRadPerFrame: 0.215,
        likeInc: 0.012,
        likeCap: 0.275,
        skillMult: 1.24,
        maxStep: 0.29,
        ledSpeedMult: 2.2,
        vortexRadPerMs: 0.024,
        afterimageCount: 1,
        blurRingAlpha: 0.16
      },
      turbo: {
        id: 'turbo',
        label: '🔥 Sangat Cepat',
        baseRadPerFrame: 0.285,
        likeInc: 0.015,
        likeCap: 0.305,
        skillMult: 1.28,
        maxStep: 0.32,
        ledSpeedMult: 3.6,
        vortexRadPerMs: 0.038,
        afterimageCount: 2,
        blurRingAlpha: 0.26
      }
    };
    const DEFAULT_BLADE_SPEED_MODE = 'turbo';
    let currentBladeSpeedMode = DEFAULT_BLADE_SPEED_MODE;

    function getBladeSpeedPreset() {
      return BLADE_SPEED_PRESETS[currentBladeSpeedMode] || BLADE_SPEED_PRESETS[DEFAULT_BLADE_SPEED_MODE];
    }

    function applyBladeSpeedUi() {
      const picker = document.getElementById('bladeSpeedPicker');
      if (picker) {
        picker.querySelectorAll('.blade-speed-btn').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset && btn.dataset.speed === currentBladeSpeedMode);
        });
      }
    }

    // =========================
    // GAME STATE (FREE BATTLE)
    // =========================
    const BASE_RADIUS = 19;
    const MAX_TIER_RADIUS = 54;
    const GEAR_TEETH_COUNT = 8;
    const ZERO_POINT_ELIMINATION_MS = 10000;
    const TARGET_ARENA_OCCUPANCY = 0.44;
    const MIN_CROWD_SCALE = 0.44;

    let currentCrowdScale = 1.0;
    let targetCrowdScale = 1.0;

    let totalArenaLikes = 0;
    const gearsArray = [];
    const particlesArray = [];
    let bullets = [];
    let laserShots = [];
    let shotImpacts = [];
    let lightningEffects = [];
    let rocketsArray = [];
    let rocketExplosions = [];
    let surgeWaves = [];
    let meteorStrikes = [];
    let lordStorms = [];
    let spawnShockwaves = [];
    let floatingTexts = [];
    let pendingRocketTimeouts = [];
    let pendingSkillTimeouts = [];
    let screenShake = 0;
    let lightningSkyFlash = 0;
    let skyFlashColor = 'rgba(186, 230, 253, 1)';

    let battleTimeRemaining = 600;
    let battleInterval = null;
    let restartCountdownInterval = null;
    let isBattleEnded = false;

    const avatarCache = {};
    const randomMoveIntervals = {};
    const invincibleGears = new Set();
    const eliminatedPlayers = new Set();

    function setBladeSpeedMode(modeId, markDirty = true) {
      const nextMode = BLADE_SPEED_PRESETS[modeId] ? modeId : DEFAULT_BLADE_SPEED_MODE;
      currentBladeSpeedMode = nextMode;
      const preset = getBladeSpeedPreset();
      if (typeof gearsArray !== 'undefined' && Array.isArray(gearsArray)) {
        gearsArray.forEach((gear) => {
          if (!gear || !gear.gameData) return;
          const dir = gear.gameData.spinDir || 1;
          gear.gameData.spinSpeed = dir * preset.baseRadPerFrame;
        });
      }
      applyBladeSpeedUi();
      if (markDirty && typeof markHostSettingsDirty === 'function') {
        markHostSettingsDirty();
      }
    }

    const ARENA_TILT_Y = 0.72;
    const ARENA_CAM_DIST = 3.15;
    const ARENA_PERSP_DEPTH = 0.44;

    let currentUiScale = 1;
    let width = Math.max(120, Math.round(frame.clientWidth || window.innerWidth));
    let height = Math.max(180, Math.round(frame.clientHeight || window.innerHeight));
    canvas.width = width;
    canvas.height = height;

    let cachedArenaCanvas = null;
    let cachedArenaKey = '';

    function invalidateArenaBackdropCache() {
      cachedArenaKey = '';
    }

    function getGearVisualScale() {
      return Math.max(0.52, Math.min(1.0, currentUiScale));
    }

    function updateResponsiveUiScale(rawW, rawH) {
      const safeW = Math.max(100, rawW);
      const safeH = Math.max(140, rawH);
      const uiScale = Math.max(0.24, Math.min(1.15, Math.min(safeW / 390, safeH / 693)));
      currentUiScale = uiScale;

      const edgePx = 10 * uiScale;
      const scoreboardLogicalW = Math.max(270, (safeW - edgePx * 2) / uiScale);
      const panelLogicalW = Math.min(298, Math.max(236, (safeW - edgePx * 2) / uiScale));
      const panelLogicalMaxH = Math.max(200, (safeH - 94 * uiScale) / uiScale);

      frame.style.setProperty('--ui-scale', uiScale.toFixed(4));
      frame.style.setProperty('--scoreboard-w', `${scoreboardLogicalW.toFixed(1)}px`);
      frame.style.setProperty('--panel-w', `${panelLogicalW.toFixed(1)}px`);
      frame.style.setProperty('--panel-max-h', `${panelLogicalMaxH.toFixed(1)}px`);
      frame.style.setProperty('--hud-top-status', `${(8 * uiScale).toFixed(1)}px`);
      frame.style.setProperty('--hud-top-score', `${(34 * uiScale).toFixed(1)}px`);
      frame.style.setProperty('--hud-top-side', `${(112 * uiScale).toFixed(1)}px`);
      frame.style.setProperty('--hud-top-notif', `${(286 * uiScale).toFixed(1)}px`);
      frame.style.setProperty('--hud-edge', `${edgePx.toFixed(1)}px`);
      frame.style.setProperty('--hud-bottom', `${(12 * uiScale).toFixed(1)}px`);
      frame.style.setProperty('--hud-panel-bottom', `${(50 * uiScale).toFixed(1)}px`);
    }

    const engine = Engine.create({
      gravity: { x: 0, y: 0 }
    });
    const world = engine.world;
    engine.world.gravity.x = 0;
    engine.world.gravity.y = 0;

    // Arena lingkaran 3D perspektif horisontal-miring yang lebih luas & lega di layar 9:16
    function getCircularArena() {
      const topHudClearance = Math.round(Math.max(30, Math.min(height * 0.20, 102 * currentUiScale)));
      const bottomClearance = Math.round(Math.max(18, 42 * currentUiScale));
      const availH = Math.max(150, height - topHudClearance - bottomClearance);
      const cx = width * 0.5;
      const r = Math.max(70, Math.min(width * 0.468, availH * 0.54));
      const minSafeCy = topHudClearance + r * ARENA_TILT_Y * 0.90 + 8;
      const maxSafeCy = height - bottomClearance - r * ARENA_TILT_Y * 1.18;
      const cy = Math.max(minSafeCy, Math.min(maxSafeCy, height * 0.435));
      return { cx, cy, r, topHudClearance, bottomClearance };
    }

    function getArenaBounds() {
      const a = getCircularArena();
      return {
        left: a.cx - a.r,
        right: a.cx + a.r,
        top: a.cy - a.r,
        bottom: a.cy + a.r,
        cx: a.cx,
        cy: a.cy,
        r: a.r
      };
    }

    function projectWorldToScreen(wx, wy, wz = 0) {
      const arena = getCircularArena();
      const dx = wx - arena.cx;
      const dy = wy - arena.cy;
      const ny = Math.max(-1.6, Math.min(1.6, dy / Math.max(1, arena.r)));
      const scale = ARENA_CAM_DIST / Math.max(0.95, ARENA_CAM_DIST - ny * ARENA_PERSP_DEPTH);
      return {
        x: arena.cx + dx * scale,
        y: arena.cy + dy * ARENA_TILT_Y * scale - wz * scale,
        scale
      };
    }

    function createRandomCruiseVelocity(speed) {
      const quadrant = Math.floor(Math.random() * 4);
      const angle = quadrant * (Math.PI / 2) + (0.35 + Math.random() * 0.85);
      return {
        x: Math.cos(angle) * speed,
        y: Math.sin(angle) * speed
      };
    }

    function clampGearInsideCircle(gear, arena) {
      if (!gear || !gear.gameData) return;
      const r = Math.max(gear.gameData.currentRadius || 20, (gear.gameData.outerRadius || 24) - 2);
      const maxD = Math.max(4, arena.r - r);
      const dx = gear.position.x - arena.cx;
      const dy = gear.position.y - arena.cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxD && dist > 0.001) {
        const s = maxD / dist;
        Body.setPosition(gear, { x: arena.cx + dx * s, y: arena.cy + dy * s });
      }
    }

    function resizeArena() {
      const nextW = Math.max(120, Math.round(frame.clientWidth || window.innerWidth));
      const nextH = Math.max(180, Math.round(frame.clientHeight || window.innerHeight));
      updateResponsiveUiScale(nextW, nextH);

      const changed =
        Math.abs(nextW - width) >= 2 ||
        Math.abs(nextH - height) >= 2 ||
        canvas.width !== nextW ||
        canvas.height !== nextH;
      if (!changed) return;
      width = nextW;
      height = nextH;
      canvas.width = width;
      canvas.height = height;
      invalidateArenaBackdropCache();

      const arena = getCircularArena();
      gearsArray.forEach(gear => {
        if (!gear || !gear.gameData) return;
        gear.gameData.targetRadius = computeTargetRadius(gear.gameData.likePoints);
        clampGearInsideCircle(gear, arena);
      });
    }
    window.updateCanvasSize = resizeArena;
    window.addEventListener('resize', resizeArena);
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => resizeArena()).observe(frame);
    }
    updateResponsiveUiScale(width, height);

    const runner = Runner.create();
    Runner.run(runner, engine);

    // =========================
    // GEAR SIZE & DYNAMIC CROWD AUTO-SCALE (PROPORSIONAL BERDASARKAN KEPADATAN ARENA)
    // =========================
    function computeRawGearRadius(likePoints) {
      const pts = Math.max(0, Number(likePoints) || 0);
      let baseR = 19;
      if (pts >= 1000000) baseR = 54;
      else if (pts >= 100000) baseR = 44;
      else if (pts >= 1000) baseR = 34;
      else if (pts >= 100) baseR = 26;
      return baseR * getGearVisualScale();
    }

    function computeGearTeethGeometry(currentRadius, crowdScale = currentCrowdScale) {
      const gScale = getGearVisualScale();
      const effScale = gScale * Math.max(MIN_CROWD_SCALE, Math.min(1.0, crowdScale));
      const minR = BASE_RADIUS * effScale;
      const maxR = MAX_TIER_RADIUS * effScale;
      const growthRatio = Math.max(0, Math.min(1, (currentRadius - minR) / Math.max(1, maxR - minR)));
      const toothLength = (7.2 + (growthRatio * 15.5)) * effScale;
      const innerR = Math.max(5.5, currentRadius - 1.8 * effScale);
      const outerR = currentRadius + toothLength;
      return {
        teeth: GEAR_TEETH_COUNT,
        innerR,
        outerR,
        toothLength,
        growthRatio
      };
    }

    function updateDynamicCrowdScale(arena, immediate = false) {
      const activeArena = arena || getCircularArena();
      if (!activeArena || gearsArray.length === 0) {
        targetCrowdScale = 1.0;
        currentCrowdScale = immediate ? 1.0 : (currentCrowdScale + (1.0 - currentCrowdScale) * 0.08);
        return currentCrowdScale;
      }

      let sumRawOuterSq = 0;
      for (let i = 0; i < gearsArray.length; i++) {
        const g = gearsArray[i];
        if (!g || !g.gameData) continue;
        const rawCore = computeRawGearRadius(g.gameData.likePoints);
        const rawGeom = computeGearTeethGeometry(rawCore, 1.0);
        sumRawOuterSq += rawGeom.outerR * rawGeom.outerR;
      }

      const maxAllowedSq = activeArena.r * activeArena.r * TARGET_ARENA_OCCUPANCY;
      if (sumRawOuterSq > maxAllowedSq && sumRawOuterSq > 1) {
        targetCrowdScale = Math.max(MIN_CROWD_SCALE, Math.min(1.0, Math.sqrt(maxAllowedSq / sumRawOuterSq)));
      } else {
        targetCrowdScale = 1.0;
      }

      if (immediate) {
        currentCrowdScale = targetCrowdScale;
      } else {
        currentCrowdScale += (targetCrowdScale - currentCrowdScale) * 0.08;
      }
      return currentCrowdScale;
    }

    function computeTargetRadius(likePoints, crowdScale = currentCrowdScale) {
      const gScale = getGearVisualScale();
      const rawR = computeRawGearRadius(likePoints);
      const clampedCrowd = Math.max(MIN_CROWD_SCALE, Math.min(1.0, crowdScale));
      return Math.max(9.0 * gScale, rawR * clampedCrowd);
    }

    // =========================
    // UI TOGGLES & OUTSIDE CLICK TO CLOSE PANEL
    // =========================
    function toggleDebugPanel() {
      document.getElementById('simPanel').classList.toggle('hidden');
    }
    function closeDebugPanel() {
      const simPanel = document.getElementById('simPanel');
      if (simPanel) simPanel.classList.add('hidden');
    }
    document.addEventListener('pointerdown', (e) => {
      const simPanel = document.getElementById('simPanel');
      if (!simPanel || simPanel.classList.contains('hidden')) return;
      const toggleBtn = document.getElementById('togglePanelBtn');
      const target = e.target;
      if (simPanel.contains(target)) return;
      if (toggleBtn && toggleBtn.contains(target)) return;
      simPanel.classList.add('hidden');
    });

    function toggleGiftPanel() {
      document.getElementById('giftPanel').classList.toggle('hidden');
      if (typeof markHostSettingsDirty === 'function') markHostSettingsDirty();
    }
    function toggleRankBoard() {
      document.getElementById('rankingBoard').classList.toggle('hidden');
      if (typeof markHostSettingsDirty === 'function') markHostSettingsDirty();
    }
    function toggleScoreboardMinimized() {
      const card = document.getElementById('scoreboardCard');
      const btn = document.getElementById('toggleScoreboardBtn');
      if (!card || !btn) return;
      const isMin = card.classList.toggle('minimized');
      btn.textContent = isMin ? '+' : '−';
      btn.title = isMin ? 'Tampilkan Papan Skor' : 'Sembunyikan / Minimize Papan Skor';
      if (typeof markHostSettingsDirty === 'function') markHostSettingsDirty();
    }
    function toggleBottomControls() {
      const bar = document.getElementById('bottomControls');
      const btn = document.getElementById('toggleBottomControlsBtn');
      const simPanel = document.getElementById('simPanel');
      if (!bar || !btn) return;
      const isCollapsed = bar.classList.toggle('collapsed');
      btn.textContent = isCollapsed ? '▴' : '▾';
      if (isCollapsed && simPanel) {
        simPanel.classList.add('hidden');
      }
      if (typeof markHostSettingsDirty === 'function') markHostSettingsDirty();
    }

    // =========================
    // HUD & RANKING UPDATES (FREE BATTLE)
    // =========================
    function formatCompactPoints(value) {
      const n = Math.max(0, Math.floor(Number(value) || 0));
      if (n >= 1000000) {
        const m = Math.floor(n / 100000) / 10;
        return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)}M`;
      }
      if (n >= 1000) {
        const k = Math.floor(n / 100) / 10;
        return `${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}K`;
      }
      return String(n);
    }

    function updateFreeBattleHud() {
      document.getElementById('playerCountTxt').innerText = gearsArray.length;
      document.getElementById('totalLikesTxt').innerText = formatCompactPoints(totalArenaLikes);

      const sorted = [...gearsArray].sort((a, b) => b.gameData.likePoints - a.gameData.likePoints);
      const leaderNameEl = document.getElementById('leaderNameTxt');
      const leaderScoreEl = document.getElementById('leaderScoreTxt');
      const leaderBarEl = document.getElementById('leaderPowerBar');

      if (sorted.length === 0) {
        leaderNameEl.innerText = 'Belum ada';
        leaderNameEl.style.color = '#ffffff';
        leaderScoreEl.innerText = '★ 0';
        leaderBarEl.style.width = '0%';
      } else {
        const leader = sorted[0].gameData;
        const totalPoints = sorted.reduce((acc, g) => acc + Math.max(1, g.gameData.likePoints), 0);
        const sharePct = Math.min(100, Math.max(12, (leader.likePoints / Math.max(1, totalPoints)) * 100));

        leaderNameEl.innerText = leader.nickname;
        leaderNameEl.style.color = leader.color;
        leaderScoreEl.innerText = `★ ${formatCompactPoints(leader.likePoints)}`;
        leaderBarEl.style.width = `${sharePct}%`;
      }
    }

    function updateRankingBoard() {
      const sortedGears = gearsArray
        .map(g => ({
          name: g.gameData.nickname,
          score: g.gameData.likePoints,
          color: g.gameData.color
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 8);

      const rankListDiv = document.getElementById('rankList');
      rankListDiv.innerHTML = '';

      if (sortedGears.length === 0) {
        rankListDiv.innerHTML = '<div class="rank-item"><span>-</span><span>0</span></div>';
      } else {
        sortedGears.forEach((player, index) => {
          const item = document.createElement('div');
          item.className = 'rank-item';
          const medal = index === 0 ? '👑' : `${index + 1}.`;
          item.innerHTML =
            `<span class="rank-name"><span class="rank-dot" style="background:${player.color};box-shadow:0 0 6px ${player.color}"></span>${medal} ${escapeHtml(player.name)}</span>` +
            `<span class="rank-score">${formatCompactPoints(player.score)}</span>`;
          rankListDiv.appendChild(item);
        });
      }

      updateFreeBattleHud();
    }

    function escapeHtml(str) {
      return String(str || '').replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[m]));
    }

    // =========================
    // BATTLE TIMER & WINNER (FREE BATTLE)
    // =========================
    function formatTimerText() {
      const minutes = Math.floor(battleTimeRemaining / 60);
      const seconds = battleTimeRemaining % 60;
      document.getElementById('timeDisplay').innerText =
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }

    function clearChaosIntervals() {
      Object.keys(randomMoveIntervals).forEach(k => {
        clearInterval(randomMoveIntervals[k]);
        delete randomMoveIntervals[k];
      });
      pendingRocketTimeouts.forEach(t => clearTimeout(t));
      pendingRocketTimeouts = [];
      pendingSkillTimeouts.forEach(t => clearTimeout(t));
      pendingSkillTimeouts = [];
      invincibleGears.clear();
    }

    function startBattleTimer(isResetting = false) {
      clearInterval(battleInterval);
      clearInterval(restartCountdownInterval);
      clearChaosIntervals();

      const inputSec = parseInt(document.getElementById('inputDuration').value, 10) || 600;
      battleTimeRemaining = Math.max(10, inputSec);
      isBattleEnded = false;
      totalArenaLikes = 0;

      document.getElementById('winnerScreen').classList.remove('active');

      while (gearsArray.length > 0) {
        Composite.remove(world, gearsArray.pop());
      }
      currentCrowdScale = 1.0;
      targetCrowdScale = 1.0;
      bullets = [];
      laserShots = [];
      shotImpacts = [];
      lightningEffects = [];
      rocketsArray = [];
      rocketExplosions = [];
      surgeWaves = [];
      meteorStrikes = [];
      lordStorms = [];
      spawnShockwaves = [];
      floatingTexts = [];
      lightningSkyFlash = 0;
      invincibleGears.clear();
      eliminatedPlayers.clear();

      updateRankingBoard();
      formatTimerText();

      battleInterval = setInterval(() => {
        if (battleTimeRemaining <= 0) {
          clearInterval(battleInterval);
          triggerEndBattleAnnouncement();
          return;
        }
        battleTimeRemaining--;
        formatTimerText();
      }, 1000);
    }

    function triggerEndBattleAnnouncement() {
      isBattleEnded = true;
      clearChaosIntervals();

      const winnerNameEl = document.getElementById('winnerNameTxt');
      const winnerScoreEl = document.getElementById('winnerScoreTxt');
      const screen = document.getElementById('winnerScreen');
      const countdownTxt = document.getElementById('restartCountdown');

      const sorted = [...gearsArray].sort((a, b) => b.gameData.likePoints - a.gameData.likePoints);

      if (sorted.length === 0) {
        winnerNameEl.innerText = 'ARENA KOSONG';
        winnerNameEl.style.color = '#cbd5e1';
        winnerNameEl.style.textShadow = '0 0 18px rgba(255,255,255,0.4)';
        winnerScoreEl.innerText = 'Tap-Tap untuk ikut ronde berikutnya!';
      } else if (sorted.length >= 2 && sorted[0].gameData.likePoints === sorted[1].gameData.likePoints) {
        const arena = getCircularArena();
        winnerNameEl.innerText = 'HASIL SEIMBANG!';
        winnerNameEl.style.color = '#facc15';
        winnerNameEl.style.textShadow = '0 0 24px rgba(250,204,21,0.75)';
        winnerScoreEl.innerText = `${sorted[0].gameData.nickname} & ${sorted[1].gameData.nickname} (★ ${formatCompactPoints(sorted[0].gameData.likePoints)})`;
        createMegaCelebrationExplosion(arena.cx - arena.r * 0.35, arena.cy, sorted[0].gameData.color);
        createMegaCelebrationExplosion(arena.cx + arena.r * 0.35, arena.cy, sorted[1].gameData.color);
      } else {
        const arena = getCircularArena();
        const champ = sorted[0].gameData;
        winnerNameEl.innerText = `${champ.nickname} MENANG!`;
        winnerNameEl.style.color = champ.color;
        winnerNameEl.style.textShadow = `0 0 28px ${champ.color}`;
        winnerScoreEl.innerText = `★ ${formatCompactPoints(champ.likePoints)} Poin`;
        createMegaCelebrationExplosion(arena.cx, arena.cy, champ.color);
        createMegaCelebrationExplosion(arena.cx, arena.cy - arena.r * 0.2, '#facc15');
      }

      screen.classList.add('active');

      let countdown = getWinnerDurationSec();
      countdownTxt.innerText = `Game Akan Dimulai dalam ${countdown} Detik lagi ...`;
      clearInterval(restartCountdownInterval);
      restartCountdownInterval = setInterval(() => {
        countdown--;
        if (countdown > 0) {
          countdownTxt.innerText = `Game Akan Dimulai dalam ${countdown} Detik lagi ...`;
        } else {
          countdownTxt.innerText = 'Memulai Ronde Baru...';
          clearInterval(restartCountdownInterval);
          if (isBattleEnded) {
            startBattleTimer(true);
          }
        }
      }, 1000);
    }

    // =========================
    // PARTICLES & NOTIFICATIONS
    // =========================
    function createMegaCelebrationExplosion(targetX, targetY, color) {
      const count = 48;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 6.5 + 2.5;
        particlesArray.push({
          x: targetX,
          y: targetY,
          wz: 12 + Math.random() * 20,
          vz: 4.5 + Math.random() * 6.5,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: Math.random() * 4.5 + 2,
          color: color,
          alpha: 1,
          decay: Math.random() * 0.014 + 0.01
        });
      }
      if (particlesArray.length > 120) {
        particlesArray.splice(0, particlesArray.length - 120);
      }
    }

    function createGiftExplosion(x, y, color, startZ = 8) {
      const count = 12;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 4.5 + 1.5;
        particlesArray.push({
          x: x,
          y: y,
          wz: startZ + Math.random() * 10,
          vz: 2.2 + Math.random() * 3.8,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: Math.random() * 3.5 + 1.8,
          color: color,
          alpha: 1,
          decay: Math.random() * 0.026 + 0.02
        });
      }
      if (particlesArray.length > 110) {
        particlesArray.splice(0, particlesArray.length - 110);
      }
    }

    function resolveNotificationAvatarUrl(avatarUrl, uniqueId, nickname) {
      if (avatarUrl && String(avatarUrl).trim()) {
        return String(avatarUrl).trim();
      }
      const cleanKey = String(uniqueId || nickname || '').trim().toLowerCase();
      if (cleanKey && avatarCache[cleanKey] && !avatarCache[cleanKey]._failed && avatarCache[cleanKey]._rawUrl) {
        return avatarCache[cleanKey]._rawUrl;
      }
      const existing = findGearByIdentity(uniqueId, nickname);
      if (existing && existing.gameData) {
        const cached = avatarCache[existing.gameData.uniqueId];
        if (cached && !cached._failed && cached._rawUrl) {
          return cached._rawUrl;
        }
      }
      return '';
    }

    const DEFAULT_NOTIFICATIONS_ENABLED = true;
    let notificationsEnabled = DEFAULT_NOTIFICATIONS_ENABLED;

    function applyNotificationsUiState() {
      const btn = document.getElementById('btnToggleNotifications');
      if (btn) {
        btn.classList.toggle('off', !notificationsEnabled);
        btn.textContent = notificationsEnabled
          ? '🔔 Notifikasi (Join, Like, Gift): ON'
          : '🔕 Notifikasi (Join, Like, Gift): OFF';
      }
      const notifBox = document.getElementById('notifBox');
      if (notifBox) {
        if (!notificationsEnabled) {
          notifBox.innerHTML = '';
          notifBox.style.display = 'none';
        } else {
          notifBox.style.display = '';
        }
      }
    }

    function toggleNotificationsEnabled() {
      notificationsEnabled = !notificationsEnabled;
      applyNotificationsUiState();
      if (typeof markHostSettingsDirty === 'function') {
        markHostSettingsDirty();
      }
      if (notificationsEnabled) {
        showNotification('action', 'Notifikasi', 'Tampilan notifikasi diaktifkan 🔔');
      }
    }

    function showNotification(type, nickname, detailText = "", avatarUrl = "", uniqueId = "") {
      if (!notificationsEnabled) return;
      const notifBox = document.getElementById('notifBox');
      if (!notifBox) return;
      while (notifBox.children.length >= 3) {
        notifBox.firstElementChild.remove();
      }

      const notif = document.createElement('div');
      const safeName = escapeHtml(nickname);
      const safeDetail = escapeHtml(detailText);
      const resolvedAvatar = resolveNotificationAvatarUrl(avatarUrl, uniqueId, nickname);
      const cleanKey = String(uniqueId || nickname || 'user').trim().toLowerCase();
      const palette = getPlayerPalette(cleanKey);
      const initialChar = escapeHtml((String(nickname || '?').trim().charAt(0) || '?').toUpperCase());

      let toastClass = 'join';
      let badgeIcon = '⚔️';
      let titleLabel = 'BERGABUNG';
      let bodyHtml = `<span class="toast-name">${safeName}</span> <span class="toast-detail">${safeDetail || 'masuk arena!'}</span>`;

      if (type === 'gift') {
        toastClass = 'gift';
        badgeIcon = '🎁';
        titleLabel = 'SEND GIFT';
        bodyHtml = `<span class="toast-name">${safeName}</span> <span class="toast-detail">kirim ${safeDetail}!</span>`;
      } else if (type === 'respawn') {
        toastClass = 'join';
        badgeIcon = '🔄';
        titleLabel = 'RESPAWN ARENA';
        bodyHtml = `<span class="toast-name">${safeName}</span> <span class="toast-detail">${safeDetail || 'kembali ke arena via tap-tap!'}</span>`;
      } else if (type === 'eliminate') {
        toastClass = 'eliminate';
        badgeIcon = '💀';
        titleLabel = 'TERELIMINASI';
        bodyHtml = `<span class="toast-name">${safeName}</span> <span class="toast-detail">${safeDetail}</span>`;
      } else if (type !== 'join') {
        toastClass = 'action';
        badgeIcon = '⚡';
        titleLabel = 'AKSI';
        bodyHtml = `<span class="toast-name">${safeName}</span> <span class="toast-detail">${safeDetail}</span>`;
      }

      notif.className = `toast-notif ${toastClass}`;

      const avatarWrap = document.createElement('div');
      avatarWrap.className = 'toast-avatar-wrap';

      const fallbackEl = document.createElement('div');
      fallbackEl.className = 'toast-avatar-fallback';
      fallbackEl.style.background = `linear-gradient(135deg, ${palette.main}, ${palette.dark})`;
      fallbackEl.textContent = (type === 'action' && !uniqueId) ? '⚡' : initialChar;

      if (resolvedAvatar) {
        const imgEl = document.createElement('img');
        imgEl.className = 'toast-avatar-img';
        imgEl.alt = nickname || 'User';
        imgEl.src = resolvedAvatar;
        imgEl.onerror = () => {
          if (imgEl.parentNode) {
            imgEl.replaceWith(fallbackEl);
          }
        };
        avatarWrap.appendChild(imgEl);
      } else {
        avatarWrap.appendChild(fallbackEl);
      }

      const badgeEl = document.createElement('span');
      badgeEl.className = 'toast-avatar-badge';
      badgeEl.textContent = badgeIcon;
      avatarWrap.appendChild(badgeEl);

      const contentEl = document.createElement('div');
      contentEl.className = 'toast-content';
      contentEl.innerHTML =
        `<div class="toast-header-row"><span class="toast-title">${titleLabel}</span></div>` +
        `<div class="toast-body">${bodyHtml}</div>`;

      notif.appendChild(avatarWrap);
      notif.appendChild(contentEl);
      notifBox.appendChild(notif);

      setTimeout(() => {
        notif.classList.add('fade-out');
        setTimeout(() => notif.remove(), 350);
      }, 2800);
    }

    // =========================
    // GEAR LOOKUP & SPAWN (FREE BATTLE)
    // =========================
    function findGearByIdentity(uniqueId, nickname) {
      const cleanId = String(uniqueId || nickname || '').trim().toLowerCase();
      const cleanNick = String(nickname || uniqueId || '').trim().toLowerCase();
      if (!cleanId && !cleanNick) return null;
      return gearsArray.find(g =>
        g.gameData.uniqueId === cleanId ||
        g.gameData.nickname.trim().toLowerCase() === cleanNick
      ) || null;
    }

    function createAvatarImageSafe(profilePic) {
      const img = new Image();
      img._rawUrl = profilePic;
      let triedProxy = false;
      // Do NOT set crossOrigin='anonymous' on direct 2D canvas drawImage: TikTok CDN omits CORS headers!
      img.onerror = () => {
        if (!triedProxy && /^https?:\/\//i.test(profilePic) && !profilePic.includes('/api/proxy-image')) {
          triedProxy = true;
          const host = (typeof SERVER_HOST === 'string' && SERVER_HOST) ? SERVER_HOST : atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=');
          img.src = `${host}/api/proxy-image?url=${encodeURIComponent(profilePic)}`;
          return;
        }
        img._failed = true;
      };
      img.src = profilePic;
      return img;
    }

    function loadAvatarIfNeeded(cleanKey, displayName, profilePic) {
      if (avatarCache[cleanKey]) {
        if (profilePic && (avatarCache[cleanKey]._rawUrl !== profilePic || avatarCache[cleanKey]._failed)) {
          avatarCache[cleanKey] = createAvatarImageSafe(profilePic);
        }
        return;
      }
      if (!profilePic) return;
      avatarCache[cleanKey] = createAvatarImageSafe(profilePic);
    }

    function spawnGear(uniqueId, displayName = '', isSilent = false, profilePic = '') {
      const rawId = String(uniqueId || displayName || '').trim();
      if (!rawId || isBattleEnded) return null;

      const cleanKey = rawId.toLowerCase();
      const shownName = String(displayName || rawId).trim();

      const existingGear = findGearByIdentity(rawId, shownName);
      if (existingGear) {
        if (profilePic) loadAvatarIfNeeded(existingGear.gameData.uniqueId, existingGear.gameData.nickname, profilePic);
        return existingGear;
      }

      const wasEliminated = eliminatedPlayers.delete(cleanKey);
      loadAvatarIfNeeded(cleanKey, shownName, profilePic);

      if (!isSilent) {
        if (wasEliminated) {
          showNotification('respawn', shownName, 'kembali ke arena!', profilePic, cleanKey);
        } else {
          showNotification('join', shownName, '', profilePic, cleanKey);
        }
      }

      const palette = getPlayerPalette(cleanKey);
      const arena = getCircularArena();
      const initialPts = getStartPoints();
      const startR = computeTargetRadius(initialPts);
      const startGeom = computeGearTeethGeometry(startR, currentCrowdScale);

      // Pilih titik spawn paling lega di arena agar gear baru tidak langsung menumpuk di tengah
      const maxSpawnDist = Math.max(12, arena.r - startGeom.outerR - 10);
      let bestX = arena.cx;
      let bestY = arena.cy;
      let bestClearance = -Infinity;
      const candidateCount = gearsArray.length > 0 ? 16 : 1;
      for (let c = 0; c < candidateCount; c++) {
        const ang = Math.random() * Math.PI * 2;
        const distRatio = gearsArray.length > 0 ? (0.12 + Math.sqrt(Math.random()) * 0.78) : (Math.random() * 0.25);
        const cxCand = arena.cx + Math.cos(ang) * maxSpawnDist * distRatio;
        const cyCand = arena.cy + Math.sin(ang) * maxSpawnDist * distRatio;
        let minEdgeGap = Infinity;
        for (let j = 0; j < gearsArray.length; j++) {
          const other = gearsArray[j];
          if (!other || !other.gameData) continue;
          const otherR = other.gameData.outerRadius || other.gameData.currentRadius || 20;
          const gap = Math.hypot(cxCand - other.position.x, cyCand - other.position.y) - (startGeom.outerR + otherR);
          if (gap < minEdgeGap) minEdgeGap = gap;
        }
        if (minEdgeGap > bestClearance) {
          bestClearance = minEdgeGap;
          bestX = cxCand;
          bestY = cyCand;
        }
      }
      const targetX = bestX;
      const targetY = bestY;
      const startX = targetX + (Math.random() - 0.5) * 16;
      const startY = targetY;
      const initPhysicsR = Math.max(8, startGeom.outerR * 0.92);

      const gearBody = Bodies.circle(startX, startY, initPhysicsR, {
        restitution: 1.0,
        friction: 0,
        frictionStatic: 0,
        frictionAir: 0,
        density: 0.0015,
        slop: 0.02,
        inertia: Infinity,
        isSensor: true
      });

      const spinDir = (hashString(cleanKey) % 2 === 0) ? 1 : -1;
      const cruiseSpeed = 2.6 + Math.random() * 1.1;

      gearBody.gameData = {
        uniqueId: cleanKey,
        nickname: shownName,
        initialLetter: shownName.charAt(0).toUpperCase() || '?',
        color: palette.main,
        darkColor: palette.dark,
        glowColor: palette.glow,
        baseRadius: startR,
        currentRadius: startR,
        targetRadius: startR,
        outerRadius: startGeom.outerR,
        physicsRadius: initPhysicsR,
        likePoints: initialPts,
        spinDir: spinDir,
        spinSpeed: spinDir * getBladeSpeedPreset().baseRadPerFrame,
        cruiseSpeed: cruiseSpeed,
        statusEffect: 'normal',
        effectTimer: 0,
        effectDamage: 0,
        zeroPointSince: null,
        dropAnim: {
          startTime: Date.now(),
          duration: 680,
          startX: startX,
          startY: startY,
          startZ: 250,
          targetX: targetX,
          targetY: targetY,
          landed: false
        }
      };

      Composite.add(world, gearBody);
      Body.setInertia(gearBody, Infinity);
      Body.setVelocity(gearBody, { x: 0, y: 0 });

      gearsArray.push(gearBody);

      if (gearsArray.length > 36) {
        const removed = gearsArray.shift();
        Composite.remove(world, removed);
      }

      updateRankingBoard();
      return gearBody;
    }

    function addFloatingText(x, y, text, color = '#ff5252', size = 15, startZ = 30) {
      floatingTexts.push({
        x,
        y,
        wz: startZ,
        vz: 1.55 * Math.max(0.65, currentUiScale),
        text: String(text || ''),
        color,
        size: Math.max(10, Math.round(size * Math.max(0.65, currentUiScale))),
        life: 44,
        maxLife: 44
      });
      if (floatingTexts.length > 32) {
        floatingTexts.splice(0, floatingTexts.length - 32);
      }
    }

    function eliminateGear(gear) {
      if (!gear || !gear.gameData) return;
      const idx = gearsArray.indexOf(gear);
      if (idx === -1) return;

      const data = gear.gameData;
      const posX = gear.position.x;
      const posY = gear.position.y;

      gearsArray.splice(idx, 1);
      Composite.remove(world, gear);
      invincibleGears.delete(gear);
      eliminatedPlayers.add(data.uniqueId);

      if (randomMoveIntervals[data.uniqueId]) {
        clearInterval(randomMoveIntervals[data.uniqueId]);
        delete randomMoveIntervals[data.uniqueId];
      }

      createGiftExplosion(posX, posY, '#ef4444');
      createGiftExplosion(posX, posY, '#94a3b8');
      addFloatingText(posX, posY - 8, 'KO! KELUAR', '#f87171', 14);
      showNotification('eliminate', data.nickname, 'keluar arena (0 poin) — tap layar untuk respawn!', '', data.uniqueId);
      updateRankingBoard();
    }

    // =========================
    // COMBAT & INTERACTIONS (FREE-FOR-ALL)
    // =========================
    function shootGearBullets(gear, color) {
      const data = gear.gameData;
      const geom = computeGearTeethGeometry(data.currentRadius);
      const launchR = geom.outerR;

      for (let i = 0; i < geom.teeth; i++) {
        const angle = ((Math.PI * 2) / geom.teeth) * i + gear.angle;
        bullets.push({
          x: gear.position.x + Math.cos(angle) * launchR,
          y: gear.position.y + Math.sin(angle) * launchR,
          vx: Math.cos(angle) * 11,
          vy: Math.sin(angle) * 11,
          life: 24,
          color: color || data.color,
          owner: gear
        });
      }
    }

    function reduceOpponentLikes(targetGear, amount) {
      if (!targetGear || !targetGear.gameData) return;
      if (invincibleGears.has(targetGear)) return;
      const oData = targetGear.gameData;
      const dmg = Math.max(0, Number(amount) || 0);
      if (oData.likePoints <= 0) {
        if (oData.zeroPointSince == null) oData.zeroPointSince = Date.now();
        return;
      }

      oData.likePoints = Math.max(0, oData.likePoints - dmg);
      oData.targetRadius = computeTargetRadius(oData.likePoints);
      if (oData.likePoints <= 0 && oData.zeroPointSince == null) {
        oData.zeroPointSince = Date.now();
      }
    }

    function handleLikeInteraction(uniqueId, powerBonus = 5, displayName = '', profilePic = '') {
      if (!uniqueId || isBattleEnded) return;
      const cleanKey = String(uniqueId || displayName || '').trim().toLowerCase();
      let userGear = findGearByIdentity(uniqueId, displayName);
      if (!userGear) {
        const wasEliminated = eliminatedPlayers.has(cleanKey);
        userGear = spawnGear(uniqueId, displayName || uniqueId, true, profilePic);
        if (userGear) {
          const spawnedData = userGear.gameData;
          if (wasEliminated) {
            showNotification('respawn', spawnedData.nickname, 'respawn via tap-tap layar! ❤️', profilePic, spawnedData.uniqueId);
          } else {
            showNotification('join', spawnedData.nickname, 'masuk arena via tap-tap! ❤️', profilePic, spawnedData.uniqueId);
          }
        }
      }
      if (!userGear) return;

      const data = userGear.gameData;
      data.likePoints += powerBonus;
      if (data.likePoints > 0) {
        data.zeroPointSince = null;
      }
      totalArenaLikes += Math.max(1, Math.round(powerBonus));

      // Percepat putaran mengikuti preset kecepatan blade aktif (tetap bebas efek strobo)
      const speedPreset = getBladeSpeedPreset();
      const nextSpinAbs = Math.min(speedPreset.likeCap, Math.abs(data.spinSpeed) + speedPreset.likeInc);
      data.spinSpeed = data.spinDir * nextSpinAbs;

      data.targetRadius = computeTargetRadius(data.likePoints);

      // Hanya picu aksi tap-tap & beri dorongan setelah gear mendarat di arena
      if (!data.dropAnim || data.dropAnim.landed) {
        const tapRule = typeof resolveTapRule === 'function' ? resolveTapRule() : null;
        if (tapRule && tapRule.trigger !== 'none') {
          const trig = tapRule.trigger || 'tembak';
          const dmg = getRuleDamage(tapRule, trig);
          const cnt = getRuleCount(tapRule, trig);
          const durMs = getRuleDurationSec(tapRule, trig) * 1000;
          if (trig === 'tembak') {
            firePlasmaVolley(userGear, cnt, dmg);
          } else if (trig === 'surge') {
            castEnergySurge(userGear, cnt, dmg);
          } else if (trig === 'petir') {
            castLightningStorm(userGear, cnt, dmg);
          } else if (trig === 'meteor') {
            launchMeteorShower(userGear, cnt, dmg, durMs);
          } else if (trig === 'lord_storm') {
            summonLordStorm(userGear, cnt, dmg, durMs);
          } else if (trig === 'roket') {
            launchRocketBarrage(userGear, cnt, dmg, durMs);
          } else if (trig === 'seruduk') {
            triggerBrutalRamStep(userGear, dmg);
          } else if (trig === 'acak') {
            triggerChaosStep(userGear, true, dmg);
          }
        } else if (!tapRule) {
          shootGearBullets(userGear, data.color);
        }

        Body.setVelocity(userGear, {
          x: userGear.velocity.x + (Math.random() - 0.5) * 0.9,
          y: userGear.velocity.y + (Math.random() - 0.5) * 0.9
        });
      }

      updateRankingBoard();
    }

    function getRandomEnemy(gear) {
      const enemies = gearsArray.filter(other => other && other.gameData && other !== gear);
      if (enemies.length === 0) return null;
      return enemies[Math.floor(Math.random() * enemies.length)];
    }

    // =========================
    // POIN AWAL USER MASUK (DEFAULT 100, TERSIMPAN DI LOCALSTORAGE)
    // =========================
    // PERSISTENT HOST SETTINGS (ANDROID NATIVE SHAREDPREFERENCES + LOCALSTORAGE)
    // =========================
    const GEAR_HOST_SETTINGS_KEY = 'gearwars_host_settings_v1';
    const GEAR_START_POINTS_KEY = 'gearwars_start_points_v1';
    const GEAR_GIFT_RULES_KEY = 'gearwars_gift_rules_v1';
    const GEAR_ROKET_MIGRATED_KEY = 'gearwars_roket_rule_migrated_v1';
    const GEAR_NEW_SKILLS_MIGRATED_KEY = 'gearwars_new_skills_migrated_v1';
    const GEAR_GIFT_RULES_V2_MIGRATED_KEY = 'gearwars_gift_rules_v2_migrated';
    const DEFAULT_START_POINTS = 100;
    const DEFAULT_BATTLE_DURATION_SEC = 600;
    const DEFAULT_WINNER_DURATION_SEC = 3;

    function readPersistentRaw(key) {
      try {
        if (window.AndroidGameSettings && typeof window.AndroidGameSettings.loadSettings === 'function') {
          const nativeVal = window.AndroidGameSettings.loadSettings(key);
          if (typeof nativeVal === 'string' && nativeVal.trim().length > 0) {
            return nativeVal;
          }
        }
      } catch (e) {}
      try {
        const localVal = localStorage.getItem(key);
        if (typeof localVal === 'string' && localVal.trim().length > 0) {
          return localVal;
        }
      } catch (e) {}
      return null;
    }

    function writePersistentRaw(key, value) {
      let ok = false;
      try {
        if (window.AndroidGameSettings && typeof window.AndroidGameSettings.saveSettings === 'function') {
          if (window.AndroidGameSettings.saveSettings(key, value)) {
            ok = true;
          }
        }
      } catch (e) {}
      try {
        localStorage.setItem(key, value);
        ok = true;
      } catch (e) {}
      return ok;
    }

    function clearPersistentRaw(key) {
      try {
        if (window.AndroidGameSettings && typeof window.AndroidGameSettings.clearSettings === 'function') {
          window.AndroidGameSettings.clearSettings(key);
        }
      } catch (e) {}
      try {
        localStorage.removeItem(key);
      } catch (e) {}
    }

    let userStartPoints = DEFAULT_START_POINTS;
    let userBattleDurationSec = DEFAULT_BATTLE_DURATION_SEC;
    let userWinnerDurationSec = DEFAULT_WINNER_DURATION_SEC;
    let savedSettingsTimestamp = 0;
    let hostSettingsDirty = false;
    let saveBtnFeedbackTimer = null;
    let resetAllConfirmTimer = null;

    function formatSavedTime(ts) {
      if (!ts) return '';
      try {
        const d = new Date(ts);
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const hh = String(d.getHours()).padStart(2, '0');
        const mi = String(d.getMinutes()).padStart(2, '0');
        return `${dd}/${mm} ${hh}:${mi}`;
      } catch (e) {
        return '';
      }
    }

    function updateSaveSettingsStatusUi() {
      const statusEl = document.getElementById('saveSettingsStatus');
      const saveBtn = document.getElementById('btnSaveHostSettings');
      if (!statusEl) return;

      statusEl.classList.remove('saved', 'dirty');
      if (saveBtn) saveBtn.classList.remove('dirty');

      if (hostSettingsDirty) {
        statusEl.classList.add('dirty');
        statusEl.textContent = '⚠️ Ada perubahan belum disimpan';
        if (saveBtn) saveBtn.classList.add('dirty');
      } else if (savedSettingsTimestamp > 0) {
        statusEl.classList.add('saved');
        const timeStr = formatSavedTime(savedSettingsTimestamp);
        statusEl.textContent = timeStr ? `✅ Tersimpan • ${timeStr}` : '✅ Pengaturan Tersimpan';
      } else {
        statusEl.textContent = 'ℹ️ Pengaturan Default';
      }
    }

    function markHostSettingsDirty() {
      hostSettingsDirty = true;
      updateSaveSettingsStatusUi();
    }

    function getStartPoints() {
      const inp = document.getElementById('inputStartPoints');
      if (inp) {
        const val = parseInt(inp.value, 10);
        if (!isNaN(val) && val >= 1) {
          userStartPoints = Math.min(1000000, val);
        }
      }
      return userStartPoints;
    }

    function onStartPointsInputChange(sanitizeInput = false) {
      const inp = document.getElementById('inputStartPoints');
      const parsed = inp ? parseInt(inp.value, 10) : DEFAULT_START_POINTS;
      if (!isNaN(parsed) && parsed >= 1) {
        userStartPoints = Math.min(1000000, parsed);
        if (sanitizeInput && inp) inp.value = String(userStartPoints);
      } else if (sanitizeInput) {
        userStartPoints = DEFAULT_START_POINTS;
        if (inp) inp.value = String(DEFAULT_START_POINTS);
      }
      markHostSettingsDirty();
    }

    function getBattleDurationSec() {
      const inp = document.getElementById('inputDuration');
      if (inp) {
        const val = parseInt(inp.value, 10);
        if (!isNaN(val) && val >= 10) {
          userBattleDurationSec = Math.min(86400, val);
        }
      }
      return userBattleDurationSec;
    }

    function onDurationInputChange(sanitizeInput = false) {
      const inp = document.getElementById('inputDuration');
      const parsed = inp ? parseInt(inp.value, 10) : DEFAULT_BATTLE_DURATION_SEC;
      if (!isNaN(parsed) && parsed >= 10) {
        userBattleDurationSec = Math.min(86400, parsed);
        if (sanitizeInput && inp) inp.value = String(userBattleDurationSec);
      } else if (sanitizeInput) {
        userBattleDurationSec = DEFAULT_BATTLE_DURATION_SEC;
        if (inp) inp.value = String(DEFAULT_BATTLE_DURATION_SEC);
      }
      markHostSettingsDirty();
    }

    function getWinnerDurationSec() {
      const inp = document.getElementById('inputWinnerDuration');
      if (inp) {
        const val = parseInt(inp.value, 10);
        if (!isNaN(val) && val >= 1) {
          userWinnerDurationSec = Math.max(1, Math.min(10, Math.round(val)));
        }
      }
      return userWinnerDurationSec;
    }

    function onWinnerDurationInputChange(sanitizeInput = false) {
      const inp = document.getElementById('inputWinnerDuration');
      const parsed = inp ? parseInt(inp.value, 10) : DEFAULT_WINNER_DURATION_SEC;
      if (!isNaN(parsed) && parsed >= 1) {
        userWinnerDurationSec = Math.max(1, Math.min(10, Math.round(parsed)));
        if (sanitizeInput && inp) inp.value = String(userWinnerDurationSec);
      } else if (sanitizeInput) {
        userWinnerDurationSec = DEFAULT_WINNER_DURATION_SEC;
        if (inp) inp.value = String(DEFAULT_WINNER_DURATION_SEC);
      }
      markHostSettingsDirty();
    }

    // =========================
    // HOST-CONFIGURABLE GIFT RULES (DAMAGE + DURASI + JUMLAH)
    // =========================
    const GEAR_TRIGGER_META = {
      tembak:     { label: '🔫 Tembak',     short: 'Tembak',     defaultDurationSec: 5,  color: '#ff2e63', defaultDamage: 3,   hasCount: true,  defaultCount: 3,  countLabel: '🔫 Peluru' },
      seruduk:    { label: '⚡ Seruduk',    short: 'Seruduk',    defaultDurationSec: 10, color: '#ff9f1c', defaultDamage: 8,   hasCount: false, defaultCount: 1  },
      acak:       { label: '🌪️ Acak',       short: 'Acak Acak',  defaultDurationSec: 20, color: '#e879f9', defaultDamage: 12,  hasCount: false, defaultCount: 1  },
      petir:      { label: '🌩️ Petir',      short: 'Petir',      defaultDurationSec: 5,  color: '#38bdf8', defaultDamage: 100, hasCount: true,  defaultCount: 5,  countLabel: '🌩️ Petir' },
      roket:      { label: '🚀 Roket',      short: 'Roket',      defaultDurationSec: 5,  color: '#ff5722', defaultDamage: 100, hasCount: true,  defaultCount: 10, countLabel: '🚀 Roket' },
      surge:      { label: '⚡ Surge',      short: 'Surge',      defaultDurationSec: 5,  color: '#00ffea', defaultDamage: 50,  hasCount: true,  defaultCount: 5,  countLabel: '⚡ Wave' },
      meteor:     { label: '☄️ Meteor',     short: 'Meteor',     defaultDurationSec: 10, color: '#ff6d00', defaultDamage: 200, hasCount: true,  defaultCount: 8,  countLabel: '☄️ Meteor' },
      lord_storm: { label: '⛈️ Lord Storm', short: 'Lord Storm', defaultDurationSec: 15, color: '#a855f7', defaultDamage: 300, hasCount: true,  defaultCount: 5,  countLabel: '⛈️ Badai' },
      none:       { label: '🚫 Abaikan',    short: 'Nonaktif',   defaultDurationSec: 0,  color: '#64748b', defaultDamage: 0,   hasCount: false, defaultCount: 0  }
    };
    const DEFAULT_GEAR_GIFT_RULES = [
      { isTapRule: true, label: '👆 Tap Tap', keyword: 'tap tap, tap, like', minDiamonds: 0, trigger: 'tembak', damage: 3, durationSec: 5, count: 3 },
      { label: '🌹 Mawar',       keyword: 'mawar, rose, kopi, tiktok, kerucut es krim, kecup jauh, headphone, peluk erat', minDiamonds: 1,  trigger: 'surge',      damage: 50,  durationSec: 5,  count: 5  },
      { label: '🫰 Finger Heart', keyword: 'finger heart, finger_heart, bola berputar',                                  minDiamonds: 5,  trigger: 'petir',      damage: 100, durationSec: 5,  count: 5  },
      { label: '🥀 Rosa',        keyword: 'rosa',                                                                        minDiamonds: 10, trigger: 'roket',      damage: 100, durationSec: 5,  count: 10 },
      { label: '🍩 Donut',       keyword: 'donat, donut, doughnut',                                                      minDiamonds: 30, trigger: 'meteor',     damage: 200, durationSec: 10, count: 8  },
      { label: '🍩🍩 Donut 2x',  keyword: 'donut 2x, donat 2x, 2x donut, 2x donat, 2x doughnut, donut, donat, doughnut', minDiamonds: 60, trigger: 'lord_storm', damage: 300, durationSec: 15, count: 5  }
    ];

    function getRuleDamage(rule, fallbackTrigger = 'tembak') {
      const trig = (rule && rule.trigger) || fallbackTrigger;
      const meta = GEAR_TRIGGER_META[trig] || GEAR_TRIGGER_META.tembak;
      if (rule && rule.damage !== undefined && rule.damage !== null && !isNaN(Number(rule.damage))) {
        return Math.max(0, Math.round(Number(rule.damage)));
      }
      return meta.defaultDamage;
    }

    function getRuleDurationSec(rule, fallbackTrigger = 'tembak') {
      const trig = (rule && rule.trigger) || fallbackTrigger;
      const meta = GEAR_TRIGGER_META[trig] || GEAR_TRIGGER_META.tembak;
      if (trig === 'none') return 0;
      if (rule && rule.durationSec !== undefined && rule.durationSec !== null && !isNaN(Number(rule.durationSec))) {
        return Math.max(1, Math.min(300, Math.round(Number(rule.durationSec))));
      }
      return meta.defaultDurationSec || 5;
    }

    function getRuleCount(rule, fallbackTrigger = 'petir') {
      const trig = (rule && rule.trigger) || fallbackTrigger;
      const meta = GEAR_TRIGGER_META[trig] || GEAR_TRIGGER_META.petir;
      if (rule && rule.count !== undefined && rule.count !== null && !isNaN(Number(rule.count))) {
        return Math.max(1, Math.min(50, Math.round(Number(rule.count))));
      }
      return meta.defaultCount || 1;
    }

    function isTapRuleEntry(rule) {
      if (!rule || typeof rule !== 'object') return false;
      if (rule.isTapRule) return true;
      const kw = String(rule.keyword || rule.label || '').toLowerCase();
      return /\btap(\s*-\s*|\s+)tap\b/.test(kw) || kw.trim() === 'tap';
    }

    function normalizeGearGiftRules(rawList) {
      if (!Array.isArray(rawList) || rawList.length === 0) {
        return DEFAULT_GEAR_GIFT_RULES.map(r => ({ ...r }));
      }
      return rawList.map(r => {
        const trig = GEAR_TRIGGER_META[r && r.trigger] ? r.trigger : 'tembak';
        const meta = GEAR_TRIGGER_META[trig];
        const isTap = isTapRuleEntry(r);
        let minDia = isTap ? 0 : Math.max(1, parseInt(r && r.minDiamonds, 10) || 1);
        let kw = String((r && r.keyword) || (r && r.label) || '').trim();
        let lbl = String((r && r.label) || '').trim() || kw.split(',')[0].trim() || (isTap ? '👆 Tap Tap' : `Gift ${minDia}💎`);
        // Migrasi nilai coin lama yang tidak sesuai standar TikTok
        const kwLower = kw.toLowerCase();
        if (!isTap) {
          if (kwLower === 'rose' && minDia === 35) {
            minDia = 10;
            kw = 'rosa';
            lbl = '🥀 Rosa';
          } else if (kwLower.includes('donat') && minDia === 50) {
            minDia = 30;
          } else if (kwLower === 'hati, heart, finger heart' && minDia === 100) {
            kw = 'hand heart, hati';
            lbl = '🫶 Hand Heart';
          }
        }
        const nextRule = {
          label: lbl,
          keyword: kw,
          minDiamonds: minDia,
          trigger: trig,
          damage: (r && r.damage !== undefined && r.damage !== null && !isNaN(Number(r.damage)))
            ? Math.max(0, Math.round(Number(r.damage)))
            : meta.defaultDamage,
          durationSec: trig === 'none'
            ? 0
            : ((r && r.durationSec !== undefined && r.durationSec !== null && !isNaN(Number(r.durationSec)))
              ? Math.max(1, Math.min(300, Math.round(Number(r.durationSec))))
              : meta.defaultDurationSec)
        };
        if (isTap) {
          nextRule.isTapRule = true;
        }
        if (meta.hasCount) {
          nextRule.count = (r && r.count !== undefined && r.count !== null && !isNaN(Number(r.count)))
            ? Math.max(1, Math.min(50, Math.round(Number(r.count))))
            : meta.defaultCount;
        }
        return nextRule;
      });
    }

    function applySavedHudPreferences(hud) {
      if (!hud || typeof hud !== 'object') return;
      const rankEl = document.getElementById('rankingBoard');
      if (rankEl && typeof hud.showRankBoard === 'boolean') {
        rankEl.classList.toggle('hidden', !hud.showRankBoard);
      }
      const giftEl = document.getElementById('giftPanel');
      if (giftEl && typeof hud.showGiftPanel === 'boolean') {
        giftEl.classList.toggle('hidden', !hud.showGiftPanel);
      }
      const bgImgEl = document.getElementById('bgImage');
      if (bgImgEl && typeof hud.hideDefaultBg === 'boolean') {
        bgImgEl.style.display = hud.hideDefaultBg ? 'none' : 'block';
        if (typeof invalidateArenaBackdropCache === 'function') invalidateArenaBackdropCache();
      }
      const barEl = document.getElementById('bottomControls');
      const toggleBtnEl = document.getElementById('toggleBottomControlsBtn');
      if (barEl && toggleBtnEl && typeof hud.bottomControlsCollapsed === 'boolean') {
        barEl.classList.toggle('collapsed', hud.bottomControlsCollapsed);
        toggleBtnEl.textContent = hud.bottomControlsCollapsed ? '▴' : '▾';
      }
      const scoreEl = document.getElementById('scoreboardCard');
      const scoreBtnEl = document.getElementById('toggleScoreboardBtn');
      if (scoreEl && scoreBtnEl) {
        const isMin = Boolean(hud.scoreboardMinimized);
        scoreEl.classList.toggle('minimized', isMin);
        scoreBtnEl.textContent = isMin ? '+' : '−';
        scoreBtnEl.title = isMin ? 'Tampilkan Papan Skor' : 'Sembunyikan / Minimize Papan Skor';
      }
      if (typeof hud.showNotifications === 'boolean') {
        notificationsEnabled = hud.showNotifications;
      } else {
        notificationsEnabled = DEFAULT_NOTIFICATIONS_ENABLED;
      }
      applyNotificationsUiState();
      if (typeof hud.arenaTheme === 'string' && ARENA_THEMES[hud.arenaTheme]) {
        setArenaTheme(hud.arenaTheme, false);
      } else {
        setArenaTheme(DEFAULT_ARENA_THEME, false);
      }
      if (typeof hud.bladeSpeedMode === 'string' && BLADE_SPEED_PRESETS[hud.bladeSpeedMode]) {
        setBladeSpeedMode(hud.bladeSpeedMode, false);
      } else {
        setBladeSpeedMode(DEFAULT_BLADE_SPEED_MODE, false);
      }
    }

    function collectCurrentHudPreferences() {
      const rankEl = document.getElementById('rankingBoard');
      const giftEl = document.getElementById('giftPanel');
      const bgImgEl = document.getElementById('bgImage');
      const barEl = document.getElementById('bottomControls');
      const scoreEl = document.getElementById('scoreboardCard');
      return {
        showRankBoard: rankEl ? !rankEl.classList.contains('hidden') : false,
        showGiftPanel: giftEl ? !giftEl.classList.contains('hidden') : false,
        hideDefaultBg: bgImgEl ? bgImgEl.style.display === 'none' : false,
        bottomControlsCollapsed: barEl ? barEl.classList.contains('collapsed') : false,
        scoreboardMinimized: scoreEl ? scoreEl.classList.contains('minimized') : false,
        showNotifications: notificationsEnabled,
        arenaTheme: currentArenaThemeId,
        bladeSpeedMode: currentBladeSpeedMode
      };
    }

    function isPreviousDefaultGiftRuleSet(rules) {
      if (!Array.isArray(rules) || rules.length === 0) return true;
      const knownDefaultTokens = [
        'tap tap', 'tap', 'mawar', 'rose', 'finger heart', 'rosa',
        'donat', 'donut', 'hand heart', 'hati'
      ];
      return rules.every(r => {
        if (!r || typeof r !== 'object') return true;
        if (isTapRuleEntry(r)) return true;
        const lbl = String(r.label || '').toLowerCase();
        const kw = String(r.keyword || '').toLowerCase();
        return knownDefaultTokens.some(tok => lbl.includes(tok) || kw.includes(tok));
      });
    }

    function applyGiftRulesV2MigrationIfNeeded(rules) {
      if (readPersistentRaw(GEAR_GIFT_RULES_V2_MIGRATED_KEY) === '1') {
        return rules;
      }
      writePersistentRaw(GEAR_GIFT_RULES_V2_MIGRATED_KEY, '1');
      if (isPreviousDefaultGiftRuleSet(rules)) {
        const nextRules = DEFAULT_GEAR_GIFT_RULES.map(r => ({ ...r }));
        writePersistentRaw(GEAR_GIFT_RULES_KEY, JSON.stringify(nextRules));
        return nextRules;
      }
      return rules;
    }

    function loadAllHostSettings() {
      // 1. Prioritaskan paket pengaturan Host permanen (Native SharedPreferences -> localStorage)
      try {
        const rawPack = readPersistentRaw(GEAR_HOST_SETTINGS_KEY);
        if (rawPack) {
          const parsed = JSON.parse(rawPack);
          if (parsed && typeof parsed === 'object') {
            if (!isNaN(Number(parsed.startPoints)) && Number(parsed.startPoints) >= 1) {
              userStartPoints = Math.min(1000000, Math.round(Number(parsed.startPoints)));
            }
            if (!isNaN(Number(parsed.battleDurationSec)) && Number(parsed.battleDurationSec) >= 10) {
              userBattleDurationSec = Math.min(86400, Math.round(Number(parsed.battleDurationSec)));
            }
            if (!isNaN(Number(parsed.winnerDurationSec)) && Number(parsed.winnerDurationSec) >= 1) {
              userWinnerDurationSec = Math.max(1, Math.min(10, Math.round(Number(parsed.winnerDurationSec))));
            }
            let loadedRules = normalizeGearGiftRules(parsed.giftRules);
            const wasV2Migrated = readPersistentRaw(GEAR_GIFT_RULES_V2_MIGRATED_KEY) === '1';
            loadedRules = applyGiftRulesV2MigrationIfNeeded(loadedRules);
            if (!wasV2Migrated) {
              parsed.giftRules = loadedRules;
              writePersistentRaw(GEAR_HOST_SETTINGS_KEY, JSON.stringify(parsed));
            }
            savedSettingsTimestamp = Number(parsed.savedAt) || Date.now();
            hostSettingsDirty = false;
            if (parsed.hud) {
              applySavedHudPreferences(parsed.hud);
            }
            return loadedRules;
          }
        }
      } catch (e) {}

      // 2. Fallback migrasi dari key lama (localStorage sebelumnya)
      try {
        const rawPts = readPersistentRaw(GEAR_START_POINTS_KEY);
        if (rawPts) {
          const parsedPts = parseInt(rawPts, 10);
          if (!isNaN(parsedPts) && parsedPts >= 1) {
            userStartPoints = Math.min(1000000, parsedPts);
          }
        }
      } catch (e) {}

      try {
        const rawRules = readPersistentRaw(GEAR_GIFT_RULES_KEY);
        if (rawRules) {
          const parsedRules = JSON.parse(rawRules);
          if (Array.isArray(parsedRules) && parsedRules.length > 0) {
            return applyGiftRulesV2MigrationIfNeeded(normalizeGearGiftRules(parsedRules));
          }
        }
      } catch (e) {}

      writePersistentRaw(GEAR_GIFT_RULES_V2_MIGRATED_KEY, '1');
      return DEFAULT_GEAR_GIFT_RULES.map(r => ({ ...r }));
    }

    let gearGiftRules = loadAllHostSettings();

    // Sinkronkan input angka dengan hasil pemuatan pengaturan
    (function syncLoadedHostInputs() {
      const inpPts = document.getElementById('inputStartPoints');
      if (inpPts) inpPts.value = String(userStartPoints);
      const inpDur = document.getElementById('inputDuration');
      if (inpDur) inpDur.value = String(userBattleDurationSec);
      const inpWinDur = document.getElementById('inputWinnerDuration');
      if (inpWinDur) inpWinDur.value = String(userWinnerDurationSec);
      applyNotificationsUiState();
      applyArenaThemeUi();
      applyBladeSpeedUi();
      updateSaveSettingsStatusUi();
    })();

    function saveAllHostSettings(showFeedback = true) {
      // Pastikan nilai terbaru dari input DOM langsung tersinkron sebelum disimpan
      const inpPts = document.getElementById('inputStartPoints');
      if (inpPts) {
        const p = parseInt(inpPts.value, 10);
        userStartPoints = (!isNaN(p) && p >= 1) ? Math.min(1000000, p) : DEFAULT_START_POINTS;
        inpPts.value = String(userStartPoints);
      }
      const inpDur = document.getElementById('inputDuration');
      if (inpDur) {
        const d = parseInt(inpDur.value, 10);
        userBattleDurationSec = (!isNaN(d) && d >= 10) ? Math.min(86400, d) : DEFAULT_BATTLE_DURATION_SEC;
        inpDur.value = String(userBattleDurationSec);
      }
      const inpWinDur = document.getElementById('inputWinnerDuration');
      if (inpWinDur) {
        const w = parseInt(inpWinDur.value, 10);
        userWinnerDurationSec = (!isNaN(w) && w >= 1) ? Math.max(1, Math.min(10, w)) : DEFAULT_WINNER_DURATION_SEC;
        inpWinDur.value = String(userWinnerDurationSec);
      }

      gearGiftRules = normalizeGearGiftRules(gearGiftRules);
      const nowTs = Date.now();
      const payload = {
        version: 1,
        savedAt: nowTs,
        startPoints: userStartPoints,
        battleDurationSec: userBattleDurationSec,
        winnerDurationSec: userWinnerDurationSec,
        giftRules: gearGiftRules,
        hud: collectCurrentHudPreferences()
      };

      const ok = writePersistentRaw(GEAR_HOST_SETTINGS_KEY, JSON.stringify(payload));
      writePersistentRaw(GEAR_GIFT_RULES_KEY, JSON.stringify(gearGiftRules));
      writePersistentRaw(GEAR_START_POINTS_KEY, String(userStartPoints));
      writePersistentRaw(GEAR_GIFT_RULES_V2_MIGRATED_KEY, '1');
      try { localStorage.setItem(GEAR_ROKET_MIGRATED_KEY, '1'); } catch (e) {}

      savedSettingsTimestamp = nowTs;
      hostSettingsDirty = false;
      syncGearGiftInfoHud();
      updateSaveSettingsStatusUi();

      // Jika arena belum ada pemain aktif, langsung perbarui tampilan timer ke durasi yang disimpan
      if (typeof gearsArray !== 'undefined' && gearsArray.length === 0 && !isBattleEnded) {
        battleTimeRemaining = userBattleDurationSec;
        if (typeof formatTimerText === 'function') formatTimerText();
      }

      if (showFeedback) {
        const saveBtn = document.getElementById('btnSaveHostSettings');
        if (saveBtn) {
          clearTimeout(saveBtnFeedbackTimer);
          saveBtn.textContent = ok ? '✅ PENGATURAN TERSIMPAN!' : '⚠️ GAGAL MENYIMPAN';
          saveBtnFeedbackTimer = setTimeout(() => {
            saveBtn.textContent = '💾 SIMPAN PENGATURAN';
          }, 1800);
        }
        if (typeof showNotification === 'function') {
          showNotification(
            'action',
            'Pengaturan Host',
            ok
              ? 'Disimpan permanen! Tidak perlu setting ulang saat buka aplikasi lagi ✅'
              : 'Gagal menyimpan pengaturan ke perangkat'
          );
        }
      }
      return ok;
    }

    function handleResetAllSettingsClick() {
      const btn = document.getElementById('btnResetAllSettings');
      if (!btn) return;
      if (!btn.classList.contains('confirm')) {
        btn.classList.add('confirm');
        btn.textContent = '⚠️ Ketuk Lagi untuk Reset Default';
        clearTimeout(resetAllConfirmTimer);
        resetAllConfirmTimer = setTimeout(() => {
          btn.classList.remove('confirm');
          btn.textContent = '↺ Reset Semua ke Default';
        }, 4000);
        return;
      }

      clearTimeout(resetAllConfirmTimer);
      btn.classList.remove('confirm');
      btn.textContent = '↺ Reset Semua ke Default';

      clearPersistentRaw(GEAR_HOST_SETTINGS_KEY);
      clearPersistentRaw(GEAR_GIFT_RULES_KEY);
      clearPersistentRaw(GEAR_START_POINTS_KEY);

      userStartPoints = DEFAULT_START_POINTS;
      userBattleDurationSec = DEFAULT_BATTLE_DURATION_SEC;
      userWinnerDurationSec = DEFAULT_WINNER_DURATION_SEC;
      gearGiftRules = DEFAULT_GEAR_GIFT_RULES.map(r => ({ ...r }));
      savedSettingsTimestamp = 0;
      hostSettingsDirty = false;

      const inpPts = document.getElementById('inputStartPoints');
      if (inpPts) inpPts.value = String(DEFAULT_START_POINTS);
      const inpDur = document.getElementById('inputDuration');
      if (inpDur) inpDur.value = String(DEFAULT_BATTLE_DURATION_SEC);
      const inpWinDur = document.getElementById('inputWinnerDuration');
      if (inpWinDur) inpWinDur.value = String(DEFAULT_WINNER_DURATION_SEC);

      applySavedHudPreferences({
        showRankBoard: false,
        showGiftPanel: false,
        hideDefaultBg: false,
        bottomControlsCollapsed: false,
        scoreboardMinimized: false,
        showNotifications: DEFAULT_NOTIFICATIONS_ENABLED,
        arenaTheme: DEFAULT_ARENA_THEME,
        bladeSpeedMode: DEFAULT_BLADE_SPEED_MODE
      });

      renderGearGiftRulesUi();
      updateSaveSettingsStatusUi();

      if (typeof gearsArray !== 'undefined' && gearsArray.length === 0 && !isBattleEnded) {
        battleTimeRemaining = DEFAULT_BATTLE_DURATION_SEC;
        if (typeof formatTimerText === 'function') formatTimerText();
      }

      if (typeof showNotification === 'function') {
        showNotification('action', 'Pengaturan Host', 'Semua pengaturan dikembalikan ke Default ↺');
      }
    }

    function onGiftRulesEdited() {
      syncGearGiftInfoHud();
      markHostSettingsDirty();
    }

    function syncGearGiftInfoHud() {
      const box = document.getElementById('giftInfoRows');
      if (!box) return;
      box.innerHTML = '';

      const rateRow = document.createElement('div');
      rateRow.className = 'gift-row';
      const rateLeft = document.createElement('div');
      rateLeft.className = 'left';
      rateLeft.textContent = '💎 1 Diamond';
      const rateRight = document.createElement('div');
      rateRight.className = 'right';
      rateRight.textContent = '+100 Poin';
      rateRow.appendChild(rateLeft);
      rateRow.appendChild(rateRight);
      box.appendChild(rateRow);

      gearGiftRules.forEach((rule) => {
        if (rule.trigger === 'none') return;
        const meta = GEAR_TRIGGER_META[rule.trigger] || GEAR_TRIGGER_META.tembak;
        const isTap = isTapRuleEntry(rule);
        const dmg = getRuleDamage(rule);
        const durSec = (isTap && rule.trigger === 'tembak') ? 0 : getRuleDurationSec(rule);
        const countLabel = meta.hasCount ? ` ${getRuleCount(rule)}x` : '';
        const durLabel = durSec > 0 ? ` ${durSec}dtk` : '';
        const row = document.createElement('div');
        row.className = 'gift-row';
        const left = document.createElement('div');
        left.className = 'left';
        left.textContent = isTap
          ? '👆 Tap Tap'
          : `${rule.label || rule.keyword || 'Gift'} (${rule.minDiamonds}💎)`;
        const right = document.createElement('div');
        right.className = 'right';
        right.textContent = dmg > 0 ? `${meta.short}${countLabel}${durLabel} (-${dmg})` : `${meta.short}${countLabel}${durLabel}`;
        row.appendChild(left);
        row.appendChild(right);
        box.appendChild(row);
      });
    }

    function renderGearGiftRulesUi() {
      const listEl = document.getElementById('gearGiftRulesList');
      if (!listEl) return;
      listEl.innerHTML = '';
      gearGiftRules.forEach((rule, idx) => {
        const isTap = isTapRuleEntry(rule);
        const card = document.createElement('div');
        card.className = 'gift-rule-card';

        const topRow = document.createElement('div');
        topRow.className = 'gift-rule-row';

        const inpLabel = document.createElement('input');
        inpLabel.className = 'gift-rule-input';
        inpLabel.type = 'text';
        inpLabel.placeholder = isTap ? 'Tap Tap (contoh: tap tap, like)' : 'Nama/Keyword Gift (mis. Mawar)';
        inpLabel.value = rule.keyword || rule.label || '';
        inpLabel.title = isTap ? 'Kata kunci aturan Tap Tap' : 'Nama atau kata kunci gift (pisahkan koma)';
        const syncLabelVal = () => {
          const val = inpLabel.value.trim();
          gearGiftRules[idx].keyword = val;
          gearGiftRules[idx].label = val.split(',')[0].trim() || (isTap ? '👆 Tap Tap' : `Gift ${gearGiftRules[idx].minDiamonds}💎`);
          onGiftRulesEdited();
        };
        inpLabel.oninput = syncLabelVal;
        inpLabel.onchange = syncLabelVal;

        topRow.appendChild(inpLabel);

        if (isTap) {
          const tapBadge = document.createElement('span');
          tapBadge.className = 'gift-rule-tag';
          tapBadge.style.color = '#38bdf8';
          tapBadge.textContent = '👆 TAP';
          topRow.appendChild(tapBadge);
        } else {
          const inpDia = document.createElement('input');
          inpDia.className = 'gift-rule-num';
          inpDia.type = 'number';
          inpDia.min = '1';
          inpDia.value = String(rule.minDiamonds || 1);
          inpDia.title = 'Minimal Diamond / Coin';
          inpDia.oninput = () => {
            const parsed = parseInt(inpDia.value, 10);
            if (!isNaN(parsed) && parsed >= 1) {
              gearGiftRules[idx].minDiamonds = parsed;
              onGiftRulesEdited();
            }
          };
          inpDia.onchange = () => {
            gearGiftRules[idx].minDiamonds = Math.max(1, parseInt(inpDia.value, 10) || 1);
            inpDia.value = String(gearGiftRules[idx].minDiamonds);
            onGiftRulesEdited();
          };

          const diaTag = document.createElement('span');
          diaTag.className = 'gift-rule-tag';
          diaTag.textContent = '💎';

          topRow.appendChild(inpDia);
          topRow.appendChild(diaTag);
        }

        const botRow = document.createElement('div');
        botRow.className = 'gift-rule-row';

        const sel = document.createElement('select');
        sel.className = 'gift-rule-select';
        Object.keys(GEAR_TRIGGER_META).forEach((key) => {
          const opt = document.createElement('option');
          opt.value = key;
          opt.textContent = GEAR_TRIGGER_META[key].label;
          if (rule.trigger === key) opt.selected = true;
          sel.appendChild(opt);
        });

        const dmgTag = document.createElement('span');
        dmgTag.className = 'gift-rule-tag';
        dmgTag.textContent = '💥';
        dmgTag.title = 'Damage pengurangan poin';

        const inpDmg = document.createElement('input');
        inpDmg.className = 'gift-rule-dmg';
        inpDmg.type = 'number';
        inpDmg.min = '0';
        inpDmg.max = '999999';
        inpDmg.value = String(getRuleDamage(rule));
        inpDmg.title = 'Damage (Poin musuh berkurang saat kena efek)';
        inpDmg.oninput = () => {
          const parsed = parseInt(inpDmg.value, 10);
          if (!isNaN(parsed) && parsed >= 0) {
            gearGiftRules[idx].damage = parsed;
            onGiftRulesEdited();
          }
        };
        inpDmg.onchange = () => {
          const val = Math.max(0, parseInt(inpDmg.value, 10) || 0);
          gearGiftRules[idx].damage = val;
          inpDmg.value = String(val);
          onGiftRulesEdited();
        };

        sel.onchange = () => {
          const prevMeta = GEAR_TRIGGER_META[gearGiftRules[idx].trigger] || GEAR_TRIGGER_META.tembak;
          const nextKey = sel.value;
          const nextMeta = GEAR_TRIGGER_META[nextKey] || GEAR_TRIGGER_META.tembak;
          const curDmg = getRuleDamage(gearGiftRules[idx]);
          const curDur = getRuleDurationSec(gearGiftRules[idx]);
          gearGiftRules[idx].trigger = nextKey;
          if (curDmg === prevMeta.defaultDamage) {
            gearGiftRules[idx].damage = nextMeta.defaultDamage;
            inpDmg.value = String(nextMeta.defaultDamage);
          }
          if (nextKey === 'none') {
            gearGiftRules[idx].durationSec = 0;
          } else if (!curDur || curDur === prevMeta.defaultDurationSec) {
            gearGiftRules[idx].durationSec = nextMeta.defaultDurationSec;
          }
          if (nextMeta.hasCount) {
            const curCnt = gearGiftRules[idx].count;
            if (!curCnt || (prevMeta.hasCount && curCnt === prevMeta.defaultCount)) {
              gearGiftRules[idx].count = nextMeta.defaultCount;
            }
          }
          onGiftRulesEdited();
          renderGearGiftRulesUi();
        };

        const btnTest = document.createElement('button');
        btnTest.className = 'gift-rule-mini-btn';
        btnTest.style.background = '#16a34a';
        btnTest.textContent = '▶';
        btnTest.title = 'Uji aturan gift ini';
        btnTest.onclick = () => {
          if (isTap) {
            simulateLike();
            return;
          }
          const firstKw = (gearGiftRules[idx].keyword || '').split(',')[0].trim() || 'gift';
          testGiftSimulation(firstKw, gearGiftRules[idx].minDiamonds || 1);
        };

        const btnDel = document.createElement('button');
        btnDel.className = 'gift-rule-mini-btn';
        btnDel.style.background = '#dc2626';
        btnDel.textContent = '✕';
        btnDel.title = 'Hapus aturan';
        btnDel.onclick = () => {
          if (gearGiftRules.length <= 1) return;
          gearGiftRules.splice(idx, 1);
          onGiftRulesEdited();
          renderGearGiftRulesUi();
        };

        botRow.appendChild(sel);
        botRow.appendChild(dmgTag);
        botRow.appendChild(inpDmg);
        botRow.appendChild(btnTest);
        botRow.appendChild(btnDel);

        card.appendChild(topRow);
        card.appendChild(botRow);

        // Baris pengaturan Durasi (semua efek berdurasi) + Jumlah (Peluru/Wave/Meteor/Petir/Badai/Roket)
        const curMeta = GEAR_TRIGGER_META[rule.trigger];
        const showDuration = !(isTap && rule.trigger === 'tembak');
        if (curMeta && rule.trigger !== 'none' && (showDuration || curMeta.hasCount)) {
          const extraRow = document.createElement('div');
          extraRow.className = 'gift-rule-row';

          if (showDuration) {
            const durGroup = document.createElement('div');
            durGroup.className = 'gift-rule-meta-group';

            const lblDur = document.createElement('span');
            lblDur.className = 'gift-rule-count-label';
            lblDur.textContent = '⏱️ Durasi';

            const inpDur = document.createElement('input');
            inpDur.className = 'gift-rule-dur';
            inpDur.type = 'number';
            inpDur.min = '1';
            inpDur.max = '300';
            inpDur.value = String(getRuleDurationSec(rule));
            inpDur.title = 'Durasi efek gift dalam detik (1–300)';
            inpDur.oninput = () => {
              const parsed = parseInt(inpDur.value, 10);
              if (!isNaN(parsed) && parsed >= 1) {
                gearGiftRules[idx].durationSec = Math.min(300, parsed);
                onGiftRulesEdited();
              }
            };
            inpDur.onchange = () => {
              const val = Math.max(1, Math.min(300, parseInt(inpDur.value, 10) || curMeta.defaultDurationSec));
              gearGiftRules[idx].durationSec = val;
              inpDur.value = String(val);
              onGiftRulesEdited();
            };

            const secTag = document.createElement('span');
            secTag.className = 'gift-rule-tag';
            secTag.textContent = 'dtk';

            durGroup.appendChild(lblDur);
            durGroup.appendChild(inpDur);
            durGroup.appendChild(secTag);
            extraRow.appendChild(durGroup);
          }

          if (curMeta.hasCount) {
            const cntGroup = document.createElement('div');
            cntGroup.className = 'gift-rule-meta-group';
            cntGroup.style.justifyContent = 'flex-end';

            const lblCount = document.createElement('span');
            lblCount.className = 'gift-rule-count-label';
            lblCount.textContent = curMeta.countLabel || 'Jumlah';

            const inpCount = document.createElement('input');
            const countAccent = ['roket', 'tembak', 'surge', 'meteor', 'lord_storm'].includes(rule.trigger)
              ? ` ${rule.trigger}`
              : '';
            inpCount.className = `gift-rule-count${countAccent}`;
            inpCount.type = 'number';
            inpCount.min = '1';
            inpCount.max = '50';
            inpCount.value = String(getRuleCount(rule));
            inpCount.title = rule.trigger === 'roket'
              ? 'Jumlah roket yang diluncurkan (1–50)'
              : (rule.trigger === 'tembak'
                ? 'Jumlah peluru per tembakan (1–50)'
                : (rule.trigger === 'surge'
                  ? 'Jumlah gelombang Energy Surge (1–50)'
                  : (rule.trigger === 'meteor'
                    ? 'Jumlah meteor yang dijatuhkan (1–50)'
                    : (rule.trigger === 'lord_storm'
                      ? 'Jumlah pusaran badai Lord Storm (1–50)'
                      : 'Jumlah sambaran petir per gelombang (1–50)'))));
            inpCount.oninput = () => {
              const parsed = parseInt(inpCount.value, 10);
              if (!isNaN(parsed) && parsed >= 1) {
                gearGiftRules[idx].count = Math.min(50, parsed);
                onGiftRulesEdited();
              }
            };
            inpCount.onchange = () => {
              const val = Math.max(1, Math.min(50, parseInt(inpCount.value, 10) || curMeta.defaultCount));
              gearGiftRules[idx].count = val;
              inpCount.value = String(val);
              onGiftRulesEdited();
            };

            const xTag = document.createElement('span');
            xTag.className = 'gift-rule-tag';
            xTag.textContent = 'x';

            cntGroup.appendChild(lblCount);
            cntGroup.appendChild(inpCount);
            cntGroup.appendChild(xTag);
            extraRow.appendChild(cntGroup);
          }

          card.appendChild(extraRow);
        }

        listEl.appendChild(card);
      });
      syncGearGiftInfoHud();
    }

    function addGearGiftRule() {
      gearGiftRules.push({
        label: '🎁 Gift Baru',
        keyword: 'tiktok',
        minDiamonds: 1,
        trigger: 'tembak',
        damage: GEAR_TRIGGER_META.tembak.defaultDamage,
        durationSec: GEAR_TRIGGER_META.tembak.defaultDurationSec,
        count: GEAR_TRIGGER_META.tembak.defaultCount
      });
      onGiftRulesEdited();
      renderGearGiftRulesUi();
    }

    function resetGearGiftRules() {
      gearGiftRules = DEFAULT_GEAR_GIFT_RULES.map(r => ({ ...r }));
      onGiftRulesEdited();
      renderGearGiftRulesUi();
    }

    function resolveTapRule() {
      for (let i = 0; i < gearGiftRules.length; i++) {
        if (isTapRuleEntry(gearGiftRules[i])) {
          return gearGiftRules[i];
        }
      }
      return null;
    }

    function resolveGearGiftRule(giftName, coinCount) {
      const cleanName = String(giftName || '').toLowerCase().trim();
      const normName = cleanName.replace(/[_\s]+/g, ' ');
      const coins = Math.max(0, Number(coinCount) || 0);
      const giftOnlyRules = gearGiftRules.filter(r => !isTapRuleEntry(r));
      const pool = giftOnlyRules.length > 0 ? giftOnlyRules : gearGiftRules;

      // 1. Collect all keyword matches so combo tiers (e.g. Donut 30 vs Donut 2x 60) resolve accurately
      if (normName) {
        const kwMatches = [];
        for (let i = 0; i < pool.length; i++) {
          const rule = pool[i];
          const kws = String(rule.keyword || '')
            .toLowerCase()
            .split(',')
            .map(s => s.trim().replace(/[_\s]+/g, ' '))
            .filter(Boolean);
          let maxMatchedLen = 0;
          kws.forEach(kw => {
            if (normName.includes(kw) || cleanName.includes(kw.replace(/\s+/g, '_'))) {
              if (kw.length > maxMatchedLen) maxMatchedLen = kw.length;
            }
          });
          if (maxMatchedLen > 0) {
            kwMatches.push({ rule, maxMatchedLen });
          }
        }
        if (kwMatches.length === 1) {
          return kwMatches[0].rule;
        }
        if (kwMatches.length > 1) {
          if (coins > 0) {
            const byDiaDesc = [...kwMatches].sort((a, b) => (b.rule.minDiamonds || 0) - (a.rule.minDiamonds || 0));
            const matchedTier = byDiaDesc.find(item => coins >= (item.rule.minDiamonds || 0));
            if (matchedTier) return matchedTier.rule;
            return byDiaDesc[byDiaDesc.length - 1].rule;
          }
          const bySpecificity = [...kwMatches].sort((a, b) => b.maxMatchedLen - a.maxMatchedLen);
          return bySpecificity[0].rule;
        }
      }

      // 2. Fallback match by highest minDiamonds threshold <= coinCount
      const byDiamonds = [...pool].sort((a, b) => (b.minDiamonds || 0) - (a.minDiamonds || 0));
      for (let i = 0; i < byDiamonds.length; i++) {
        if (coins >= (byDiamonds[i].minDiamonds || 0)) {
          return byDiamonds[i];
        }
      }
      return byDiamonds[byDiamonds.length - 1] || DEFAULT_GEAR_GIFT_RULES[1] || DEFAULT_GEAR_GIFT_RULES[0];
    }

    // Inisialisasi UI Pengaturan Gift saat halaman siap
    renderGearGiftRulesUi();

    const POINTS_PER_DIAMOND = 100;

    function applyGiftEffect(uniqueId, giftName, coinCount, displayName = '', profilePic = '') {
      if (!uniqueId || isBattleEnded) return;

      const diamondCount = Math.max(0, Number(coinCount) || 0);
      const matchedRule = resolveGearGiftRule(giftName, diamondCount);
      const effectKey = matchedRule ? matchedRule.trigger : 'tembak';

      let gear = findGearByIdentity(uniqueId, displayName);
      if (!gear) {
        gear = spawnGear(uniqueId, displayName || uniqueId, true, profilePic);
      }
      if (!gear) return;

      const data = gear.gameData;
      // 1 Diamond = 100 Point (selalu ditambahkan ke gear pengirim gift)
      const diamondPointBonus = Math.round(diamondCount * POINTS_PER_DIAMOND);
      if (diamondPointBonus > 0) {
        data.likePoints += diamondPointBonus;
        totalArenaLikes += diamondPointBonus;
        if (data.likePoints > 0) {
          data.zeroPointSince = null;
        }
        data.targetRadius = computeTargetRadius(data.likePoints);
      }

      if (effectKey === 'none') {
        createGiftExplosion(gear.position.x, gear.position.y, data.color);
        updateRankingBoard();
        return;
      }

      const now = Date.now();
      const meta = GEAR_TRIGGER_META[effectKey] || GEAR_TRIGGER_META.tembak;
      const ruleDamage = getRuleDamage(matchedRule, effectKey);
      const ruleDurationSec = getRuleDurationSec(matchedRule, effectKey);
      const ruleDurationMs = ruleDurationSec * 1000;
      const ruleCount = meta.hasCount ? getRuleCount(matchedRule, effectKey) : 1;
      const durationMs = effectKey === 'roket'
        ? Math.max(ruleDurationMs, 1500)
        : ruleDurationMs;
      const selfColor = meta.color;

      // Reset invincibility lama sebelum set efek baru
      invincibleGears.delete(gear);

      data.statusEffect = effectKey;
      data.effectEndTime = now + durationMs;
      data.nextEffectActionAt = now;
      data.effectDamage = ruleDamage;
      data.effectCount = ruleCount;

      if (effectKey === 'seruduk' || effectKey === 'acak') {
        invincibleGears.add(gear);
      }

      createGiftExplosion(gear.position.x, gear.position.y, selfColor);

      // Langsung picu aksi perdana agar efek langsung terasa instan
      if (effectKey === 'roket') {
        launchRocketBarrage(gear, ruleCount, ruleDamage, durationMs);
        data.nextEffectActionAt = now + durationMs + 500;
      } else if (effectKey === 'surge') {
        castEnergySurge(gear, ruleCount, ruleDamage);
        data.nextEffectActionAt = now + 1850;
      } else if (effectKey === 'meteor') {
        launchMeteorShower(gear, ruleCount, ruleDamage, durationMs);
        data.nextEffectActionAt = now + 2600;
      } else if (effectKey === 'lord_storm') {
        summonLordStorm(gear, ruleCount, ruleDamage, durationMs);
        data.nextEffectActionAt = now + 3400;
      } else if (effectKey === 'petir') {
        castLightningStorm(gear, ruleCount, ruleDamage);
        data.nextEffectActionAt = now + 1250;
      } else if (effectKey === 'acak') {
        playChaosSound();
        triggerChaosStep(gear, true, ruleDamage);
        data.nextEffectActionAt = now + 180;
      } else if (effectKey === 'seruduk') {
        playLaserShootSound(true);
        triggerBrutalRamStep(gear, ruleDamage);
        data.nextEffectActionAt = now + 210;
      } else {
        firePlasmaVolley(gear, ruleCount, ruleDamage);
        data.nextEffectActionAt = now + 360;
      }

      updateRankingBoard();
    }

    // =========================
    // HOMING ROCKET BARRAGE (ROKET BERURUTAN MELENGKUNG DI ATAS -> TARGET ACAK -> LEDAKAN)
    // =========================
    function launchRocketBarrage(attacker, totalRockets = 10, damagePerRocket = 200, durationMs = 4000) {
      if (!attacker || !attacker.gameData || isBattleEnded) return;
      const fallbackPos = { x: attacker.position.x, y: attacker.position.y };
      const count = Math.max(1, totalRockets);
      const dmg = Math.max(0, Number(damagePerRocket) || 0);
      const stepMs = (count > 1 && durationMs > 4200)
        ? Math.max(115, Math.round((durationMs - 1400) / (count - 1)))
        : 115;

      for (let i = 0; i < count; i++) {
        const tid = setTimeout(() => {
          pendingRocketTimeouts = pendingRocketTimeouts.filter(id => id !== tid);
          if (isBattleEnded) return;
          const originX = gearsArray.includes(attacker) ? attacker.position.x : fallbackPos.x;
          const originY = gearsArray.includes(attacker) ? attacker.position.y : fallbackPos.y;
          spawnCurvedHomingRocket(attacker, originX, originY, i, count, dmg);
        }, i * stepMs);
        pendingRocketTimeouts.push(tid);
      }
    }

    function pickRocketTarget(attacker) {
      const enemies = gearsArray.filter(other => other && other.gameData && other !== attacker);
      if (enemies.length === 0) return null;
      const aliveWithPts = enemies.filter(e => e.gameData.likePoints > 0);
      const pool = aliveWithPts.length > 0 ? aliveWithPts : enemies;
      return pool[Math.floor(Math.random() * pool.length)];
    }

    function spawnCurvedHomingRocket(attacker, startX, startY, index, totalCount, damage) {
      const arena = getCircularArena();
      const scale = Math.max(0.48, Math.min(1.05, currentUiScale));

      // Bergantian melengkung ke kiri dan kanan sambil menanjak tinggi ke langit 3D
      const side = (index % 2 === 0) ? -1 : 1;
      const fanFactor = 0.45 + ((index % 5) / 4) * 0.55;
      const lateralSwing = Math.min(arena.r * 0.65, (48 + fanFactor * 74) * scale);

      const clampToArena = (wx, wy, pad = 16) => {
        const dx = wx - arena.cx;
        const dy = wy - arena.cy;
        const d = Math.hypot(dx, dy);
        const maxD = Math.max(20, arena.r - pad);
        if (d <= maxD || d < 0.001) return { x: wx, y: wy };
        const s = maxD / d;
        return { x: arena.cx + dx * s, y: arena.cy + dy * s };
      };

      const p0 = { x: startX, y: startY, z: 14 };
      const p1xy = clampToArena(startX + side * lateralSwing * 1.15, startY - arena.r * 0.25, 14);
      const p2xy = clampToArena(startX + side * lateralSwing * 0.55, startY - arena.r * 0.52, 18);
      const p3xy = clampToArena(startX + side * lateralSwing * 0.12, startY - arena.r * 0.28, 22);

      const p1 = { x: p1xy.x, y: p1xy.y, z: (165 + (index % 3) * 24) * scale };
      const p2 = { x: p2xy.x, y: p2xy.y, z: (215 + (index % 4) * 20) * scale };
      const p3 = { x: p3xy.x, y: p3xy.y, z: (135 + Math.random() * 26) * scale };

      const targetGear = pickRocketTarget(attacker);
      const randAng = Math.random() * Math.PI * 2;
      const randDist = Math.random() * arena.r * 0.72;
      const fallbackTarget = {
        x: arena.cx + Math.cos(randAng) * randDist,
        y: arena.cy + Math.sin(randAng) * randDist
      };

      rocketsArray.push({
        attacker,
        damage,
        phase: 'arc',
        t: 0,
        tSpeed: 0.024 + Math.random() * 0.005,
        p0, p1, p2, p3,
        x: p0.x,
        y: p0.y,
        z: p0.z,
        vx: 0,
        vy: -4 * scale,
        vz: 4 * scale,
        angle: -Math.PI / 2 + side * 0.35,
        speed: (6.4 + Math.random() * 1.2) * Math.max(0.65, scale),
        maxSpeed: 12.8 * Math.max(0.65, scale),
        targetGear,
        fallbackTarget,
        homingFrames: 0,
        scale,
        trailTick: 0
      });

      playRocketLaunchSound();
      createGiftExplosion(p0.x, p0.y, '#ff9800', 14);
    }

    function detonateRocket(rocket, hitGear) {
      const ex = hitGear ? hitGear.position.x : rocket.x;
      const ey = hitGear ? hitGear.position.y : rocket.y;
      const s = rocket.scale || 1;

      playRocketExplosionSound();
      screenShake = Math.max(screenShake, 11 * Math.max(0.6, s));

      rocketExplosions.push({
        x: ex,
        y: ey,
        wz: 12,
        life: 24,
        maxLife: 24,
        maxRadius: 56 * s
      });

      const sparkCount = 16;
      const colors = ['#ffffff', '#fef08a', '#fb923c', '#ff3d00', '#dc2626'];
      for (let i = 0; i < sparkCount; i++) {
        const ang = (Math.PI * 2 / sparkCount) * i + (Math.random() - 0.5) * 0.35;
        const spd = (2.2 + Math.random() * 5.0) * Math.max(0.65, s);
        particlesArray.push({
          x: ex,
          y: ey,
          wz: 10 + Math.random() * 12,
          vz: 2.5 + Math.random() * 4.5,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: (2.2 + Math.random() * 3.4) * Math.max(0.6, s),
          color: colors[i % colors.length],
          alpha: 1,
          decay: 0.028 + Math.random() * 0.022
        });
      }
      if (particlesArray.length > 130) {
        particlesArray.splice(0, particlesArray.length - 130);
      }

      if (hitGear && hitGear.gameData && gearsArray.includes(hitGear)) {
        const dmg = Math.max(0, Number(rocket.damage) || 0);
        if (!invincibleGears.has(hitGear)) {
          reduceOpponentLikes(hitGear, dmg);
          if (dmg > 0) {
            addFloatingText(ex, ey, `-${dmg}`, '#ff5252', 16, 36);
          }
        } else {
          addFloatingText(ex, ey, 'KEBAL!', '#facc15', 13, 36);
        }

        const knockAng = Math.atan2(hitGear.position.y - rocket.y, hitGear.position.x - rocket.x);
        const kSpeed = 7.4 * Math.max(0.65, s);
        Body.setVelocity(hitGear, {
          x: Math.cos(knockAng) * kSpeed,
          y: Math.sin(knockAng) * kSpeed
        });
        updateRankingBoard();
      }
    }

    function drawRocket(ctx, rocket) {
      const s = rocket.scale || 1;
      ctx.save();
      ctx.translate(rocket.x, rocket.y);
      ctx.rotate(rocket.angle);

      // 1. Efek Api Pendorong Roket (dinamis berkedip di belakang nosel)
      const flicker = 0.78 + Math.random() * 0.52;
      const flameLen = (18 + Math.random() * 10) * s * flicker;
      const flameW = 5.6 * s;

      // Aura api merah-oranye luar
      ctx.beginPath();
      ctx.moveTo(-10 * s, -flameW * 0.95);
      ctx.quadraticCurveTo(-10 * s - flameLen * 0.55, 0, -10 * s - flameLen, 0);
      ctx.quadraticCurveTo(-10 * s - flameLen * 0.55, 0, -10 * s, flameW * 0.95);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 61, 0, 0.85)';
      ctx.fill();

      // Api tengah kuning terang
      ctx.beginPath();
      ctx.moveTo(-9.5 * s, -flameW * 0.62);
      ctx.lineTo(-9.5 * s - flameLen * 0.68, 0);
      ctx.lineTo(-9.5 * s, flameW * 0.62);
      ctx.closePath();
      ctx.fillStyle = '#ffea00';
      ctx.fill();

      // Inti api putih panas
      ctx.beginPath();
      ctx.moveTo(-9.5 * s, -flameW * 0.3);
      ctx.lineTo(-9.5 * s - flameLen * 0.36, 0);
      ctx.lineTo(-9.5 * s, flameW * 0.3);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      // 2. Sirip ekor roket (merah menyala)
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(-4 * s, -4.5 * s);
      ctx.lineTo(-11.5 * s, -9.5 * s);
      ctx.lineTo(-9.5 * s, -3.8 * s);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-4 * s, 4.5 * s);
      ctx.lineTo(-11.5 * s, 9.5 * s);
      ctx.lineTo(-9.5 * s, 3.8 * s);
      ctx.closePath();
      ctx.fill();

      // 3. Nosel pendorong
      ctx.fillStyle = '#334155';
      ctx.fillRect(-10.5 * s, -3.2 * s, 3.2 * s, 6.4 * s);

      // 4. Badan roket (putih metalik + moncong merah)
      ctx.beginPath();
      ctx.moveTo(14 * s, 0);
      ctx.quadraticCurveTo(8 * s, -5.2 * s, -8 * s, -4.5 * s);
      ctx.lineTo(-8 * s, 4.5 * s);
      ctx.quadraticCurveTo(8 * s, 5.2 * s, 14 * s, 0);
      ctx.closePath();
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.lineWidth = Math.max(1, 1.1 * s);
      ctx.strokeStyle = '#94a3b8';
      ctx.stroke();

      // Hulu ledak (ujung lancip merah-oranye)
      ctx.beginPath();
      ctx.moveTo(14.2 * s, 0);
      ctx.quadraticCurveTo(10.5 * s, -3.6 * s, 5.5 * s, -4.1 * s);
      ctx.lineTo(5.5 * s, 4.1 * s);
      ctx.quadraticCurveTo(10.5 * s, 3.6 * s, 14.2 * s, 0);
      ctx.closePath();
      ctx.fillStyle = '#ff3d00';
      ctx.fill();

      // Jendela / strip taktis cyan
      ctx.beginPath();
      ctx.arc(0.5 * s, 0, 2.2 * s, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(0.8, 0.9 * s);
      ctx.stroke();

      ctx.restore();
    }

    function triggerBrutalRamStep(gear, damage = 8) {
      if (!gear || !gear.gameData) return;
      const enemies = gearsArray.filter(other => other && other.gameData && other !== gear);
      if (enemies.length === 0) return;

      // Pilih musuh terdekat atau ganti target jika sudah sangat dekat/baru menabrak
      let target = findNearestEnemy(gear);
      if (enemies.length > 1 && Math.random() < 0.35) {
        target = enemies[Math.floor(Math.random() * enemies.length)];
      }
      if (!target) return;

      const dx = target.position.x - gear.position.x;
      const dy = target.position.y - gear.position.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ramSpeed = 9.2;

      Body.setVelocity(gear, {
        x: (dx / len) * ramSpeed,
        y: (dy / len) * ramSpeed
      });

      createGiftExplosion(gear.position.x, gear.position.y, '#ff9f1c');

      const dmg = Math.max(0, Number(damage) || 0);
      const hitReach = (gear.gameData.outerRadius || gear.gameData.currentRadius) + 28 * getGearVisualScale();
      enemies.forEach(other => {
        const dist = Math.hypot(other.position.x - gear.position.x, other.position.y - gear.position.y);
        if (dist < hitReach + (other.gameData.currentRadius || 20)) {
          reduceOpponentLikes(other, dmg);
          const nx = (other.position.x - gear.position.x) / Math.max(1, dist);
          const ny = (other.position.y - gear.position.y) / Math.max(1, dist);
          Body.setVelocity(other, { x: nx * 7.2, y: ny * 7.2 });
          createGiftExplosion(other.position.x, other.position.y, '#ff4500');
          screenShake = Math.max(screenShake, 4);
        }
      });
      updateRankingBoard();
    }

    function triggerChaosStep(gear, playSoundNow = false, damage = 12) {
      if (!gear || !gear.gameData) return;
      if (playSoundNow) playChaosSound();

      const angle = Math.random() * Math.PI * 2;
      const chaosSpeed = 7.8;
      Body.setVelocity(gear, {
        x: Math.cos(angle) * chaosSpeed,
        y: Math.sin(angle) * chaosSpeed
      });
      createGiftExplosion(gear.position.x, gear.position.y, '#e879f9');

      const dmg = Math.max(0, Number(damage) || 0);
      const chaosReach = 100 * getGearVisualScale();
      gearsArray.forEach(other => {
        if (!other || !other.gameData || other === gear) return;
        const dist = Math.hypot(other.position.x - gear.position.x, other.position.y - gear.position.y);
        if (dist < chaosReach) {
          reduceOpponentLikes(other, dmg);
          createGiftExplosion(other.position.x, other.position.y, '#ff2e63');
          screenShake = Math.max(screenShake, 5);
        }
      });

      // Serangan acak jarak jauh sesekali (laser acak sesuai damage aturan)
      if (Math.random() < 0.48) {
        const randomTarget = getRandomEnemy(gear);
        if (randomTarget) {
          shootLaser(gear, randomTarget, dmg, '#e879f9');
        }
      }

      updateRankingBoard();
    }

    function findNearestEnemy(gear) {
      let nearest = null;
      let nearestDistance = Infinity;
      gearsArray.forEach(other => {
        if (!other || !other.gameData || other === gear) return;
        const dist = Vector.magnitude(Vector.sub(other.position, gear.position));
        if (dist < nearestDistance) {
          nearestDistance = dist;
          nearest = other;
        }
      });
      return nearest;
    }

    function spawnShotImpact(x, y, color, isHeavy = false, isMuzzle = false) {
      const vScale = Math.max(0.55, getGearVisualScale());
      const sparkCount = isMuzzle ? 5 : (isHeavy ? 11 : 7);
      const sparks = [];
      for (let s = 0; s < sparkCount; s++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (isMuzzle ? (1.8 + Math.random() * 2.8) : (2.6 + Math.random() * (isHeavy ? 5.6 : 4.2))) * vScale;
        sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: (isMuzzle ? (1.4 + Math.random() * 1.4) : (1.8 + Math.random() * (isHeavy ? 2.6 : 1.8))) * vScale,
          color: s % 3 === 0 ? '#ffffff' : (s % 2 === 0 ? '#fde047' : color)
        });
      }
      shotImpacts.push({
        x,
        y,
        color,
        isMuzzle,
        isHeavy,
        life: isMuzzle ? 9 : (isHeavy ? 18 : 14),
        maxLife: isMuzzle ? 9 : (isHeavy ? 18 : 14),
        maxRingR: (isMuzzle ? 16 : (isHeavy ? 34 : 24)) * vScale,
        sparks
      });
      if (shotImpacts.length > 44) {
        shotImpacts.splice(0, shotImpacts.length - 44);
      }
    }

    function shootLaser(attacker, target, damage = 2, customColor = null, options = null) {
      if (!attacker || !target || !attacker.gameData || !target.gameData) return;
      const isHeavy = damage >= 8;
      if (!options || !options.silentAudio) {
        playLaserSound(isHeavy);
      }

      const vScale = Math.max(0.55, getGearVisualScale());
      const dx = target.position.x - attacker.position.x;
      const dy = target.position.y - attacker.position.y;
      const baseAngle = Math.atan2(dy, dx);
      const curveOffset = (options && typeof options.curveOverride === 'number')
        ? options.curveOverride
        : ((Math.random() < 0.5 ? -1 : 1) * (0.18 + Math.random() * 0.22));
      const launchAngle = baseAngle + curveOffset;
      const launchDist = (attacker.gameData.outerRadius || attacker.gameData.currentRadius || 26) * 0.92;
      const startX = attacker.position.x + Math.cos(launchAngle) * launchDist;
      const startY = attacker.position.y + Math.sin(launchAngle) * launchDist;

      const speedJitter = (options && options.speedMul) ? options.speedMul : 1.0;
      const speed = (isHeavy ? 15.8 : 13.8) * speedJitter * Math.max(0.72, Math.min(1.25, vScale));
      const color = customColor || attacker.gameData.color || '#00e5ff';

      // Kilatan moncong tembakan (muzzle flash) di sisi gear penembak
      if (!options || !options.skipMuzzle) {
        spawnShotImpact(startX, startY, color, isHeavy, true);
      }

      laserShots.push({
        x: startX,
        y: startY,
        vx: Math.cos(launchAngle) * speed,
        vy: Math.sin(launchAngle) * speed,
        angle: launchAngle,
        speed: speed,
        attacker: attacker,
        target: target,
        targetX: target.position.x,
        targetY: target.position.y,
        damage: damage,
        isHeavy: isHeavy,
        color: color,
        age: 0,
        maxLife: 76,
        trail: [{ x: startX, y: startY }],
        sparks: []
      });

      if (laserShots.length > 140) {
        laserShots.shift();
      }
    }

    function firePlasmaVolley(attacker, bulletCount = 1, damage = 3, customColor = null) {
      if (!attacker || !attacker.gameData || isBattleEnded) return;
      const enemies = gearsArray.filter(other => other && other.gameData && other !== attacker);
      if (enemies.length === 0) return;

      const total = Math.max(1, Math.min(50, Math.round(Number(bulletCount) || 1)));
      if (total === 1) {
        const target = enemies[Math.floor(Math.random() * enemies.length)];
        shootLaser(attacker, target, damage, customColor);
        return;
      }

      playLaserSound(damage >= 8);
      // Acak urutan musuh agar tembakan tersebar merata ke banyak target saat ada banyak lawan
      const shuffled = [...enemies].sort(() => Math.random() - 0.5);
      const maxSpread = Math.min(0.85, 0.24 + total * 0.06);

      for (let b = 0; b < total; b++) {
        const target = shuffled[b % shuffled.length];
        const norm = total === 1 ? 0 : ((b / (total - 1)) * 2 - 1); // -1 .. +1
        const fanCurve = norm * maxSpread + (Math.random() - 0.5) * 0.08;
        const speedMul = 0.92 + (b % 3) * 0.07;
        shootLaser(attacker, target, damage, customColor, {
          silentAudio: true,
          curveOverride: fanCurve,
          speedMul: speedMul,
          skipMuzzle: b > 2 && b % 2 === 1
        });
      }
    }

    // =========================
    // REALISTIC 3D BRANCHING LIGHTNING + SURGE + METEOR + LORD STORM
    // =========================
    function buildFractalLightningPath3D(x1, y1, z1, x2, y2, z2, displacement, depth) {
      if (depth <= 0) {
        return [{ x: x1, y: y1, z: z1 }, { x: x2, y: y2, z: z2 }];
      }
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      const offset = (Math.random() - 0.5) * 2 * displacement;
      const zOff = (Math.random() - 0.5) * displacement * 0.55;
      const midX = (x1 + x2) * 0.5 + nx * offset;
      const midY = (y1 + y2) * 0.5 + ny * offset;
      const midZ = Math.max(4, (z1 + z2) * 0.5 + zOff);

      const left = buildFractalLightningPath3D(x1, y1, z1, midX, midY, midZ, displacement * 0.54, depth - 1);
      const right = buildFractalLightningPath3D(midX, midY, midZ, x2, y2, z2, displacement * 0.54, depth - 1);
      return left.slice(0, -1).concat(right);
    }

    function createRealisticLightningBolt(endX, endY, customStartZ = 340, customEndZ = 8, palette = null) {
      const startX = endX + (Math.random() - 0.5) * 95;
      const startY = endY - 55 + (Math.random() - 0.5) * 45;
      const mainPoints = buildFractalLightningPath3D(startX, startY, customStartZ, endX, endY, customEndZ, 32, 4);
      const branches = [];

      const branchCount = 3 + Math.floor(Math.random() * 3);
      const totalPts = mainPoints.length;

      for (let b = 0; b < branchCount; b++) {
        const idx = Math.floor(totalPts * (0.18 + Math.random() * 0.58));
        const origin = mainPoints[Math.max(1, Math.min(totalPts - 2, idx))];
        const nextPt = mainPoints[Math.min(totalPts - 1, idx + 1)];
        const baseAngle = Math.atan2(nextPt.y - origin.y, nextPt.x - origin.x);
        const side = (b % 2 === 0 ? 1 : -1) * (Math.random() < 0.8 ? 1 : -1);
        const spread = side * (0.42 + Math.random() * 0.55);
        const branchLen = 38 + Math.random() * 64;

        const bEndX = origin.x + Math.cos(baseAngle + spread) * branchLen;
        const bEndY = origin.y + Math.sin(baseAngle + spread) * branchLen;
        const bEndZ = Math.max(8, origin.z - (35 + Math.random() * 55));
        const branchPts = buildFractalLightningPath3D(origin.x, origin.y, origin.z, bEndX, bEndY, bEndZ, 14, 3);

        branches.push({ points: branchPts, level: 1 });

        if (Math.random() < 0.55 && branchPts.length > 3) {
          const subOrigin = branchPts[Math.floor(branchPts.length * 0.45)];
          const subSpread = spread + (Math.random() > 0.5 ? 0.45 : -0.45);
          const subLen = 20 + Math.random() * 32;
          const sEndX = subOrigin.x + Math.cos(baseAngle + subSpread) * subLen;
          const sEndY = subOrigin.y + Math.sin(baseAngle + subSpread) * subLen;
          const sEndZ = Math.max(6, subOrigin.z - (18 + Math.random() * 28));
          branches.push({
            points: buildFractalLightningPath3D(subOrigin.x, subOrigin.y, subOrigin.z, sEndX, sEndY, sEndZ, 8, 2),
            level: 2
          });
        }
      }

      return {
        points: mainPoints,
        branches,
        endX,
        endY,
        endZ: customEndZ,
        outerColor: (palette && palette.outer) || '#60a5fa',
        midColor: (palette && palette.mid) || '#38bdf8',
        coreColor: (palette && palette.core) || '#ffffff',
        life: 16,
        maxLife: 16,
        alpha: 1
      };
    }

    function castLightning(attacker, target, damage = 5, silentSound = false) {
      if (!target) return;
      if (!silentSound) playThunderSound();

      const endX = target.position.x;
      const endY = target.position.y;
      lightningEffects.push(createRealisticLightningBolt(endX, endY));

      reduceOpponentLikes(target, damage);
      createGiftExplosion(endX, endY, '#7dd3fc');
      screenShake = Math.max(screenShake, 8);
      skyFlashColor = 'rgba(186, 230, 253, 1)';
      lightningSkyFlash = Math.max(lightningSkyFlash, 0.22);
      updateRankingBoard();
    }

    function castLightningStorm(attacker, boltCount = 5, damagePerBolt = 14) {
      const enemies = gearsArray.filter(other => other && other.gameData && other !== attacker);
      playThunderSound();
      const arena = getCircularArena();

      for (let i = 0; i < boltCount; i++) {
        if (enemies.length > 0) {
          const target = enemies[Math.floor(Math.random() * enemies.length)];
          castLightning(attacker, target, damagePerBolt, true);
        } else {
          const ang = Math.random() * Math.PI * 2;
          const dist = Math.random() * arena.r * 0.78;
          const rx = arena.cx + Math.cos(ang) * dist;
          const ry = arena.cy + Math.sin(ang) * dist;
          lightningEffects.push(createRealisticLightningBolt(rx, ry));
          createGiftExplosion(rx, ry, '#7dd3fc');
        }
      }
      screenShake = Math.max(screenShake, 10);
      skyFlashColor = 'rgba(186, 230, 253, 1)';
      lightningSkyFlash = 0.28;
      updateRankingBoard();
    }

    // SKILL BARU 1: ENERGY SURGE (GELOMBANG KEJUT PLASMA CYAN-EMERALD 3D MENYAPU ARENA LINGKARAN)
    function castEnergySurge(attacker, waveCount = 3, damage = 18) {
      if (!attacker || !attacker.gameData || isBattleEnded) return;
      const arena = getCircularArena();
      const waves = Math.max(1, Math.min(12, Math.round(Number(waveCount) || 3)));
      const dmg = Math.max(0, Number(damage) || 0);
      const fallbackPos = { x: attacker.position.x, y: attacker.position.y };
      const vScale = Math.max(0.55, getGearVisualScale());

      for (let w = 0; w < waves; w++) {
        const tid = setTimeout(() => {
          pendingSkillTimeouts = pendingSkillTimeouts.filter(id => id !== tid);
          if (isBattleEnded) return;
          const ox = gearsArray.includes(attacker) ? attacker.position.x : fallbackPos.x;
          const oy = gearsArray.includes(attacker) ? attacker.position.y : fallbackPos.y;
          playSurgeSound();
          screenShake = Math.max(screenShake, 7 * vScale);

          surgeWaves.push({
            attacker,
            x: ox,
            y: oy,
            r: 18 * vScale,
            maxR: Math.max(110, arena.r * 1.18),
            speed: Math.max(5.5, arena.r * 0.048),
            damage: dmg,
            color: w % 2 === 0 ? '#00ffea' : '#34d399',
            accent: '#a7f3d0',
            hitSet: new Set(),
            alpha: 1,
            arcs: 10
          });
          createGiftExplosion(ox, oy, '#00ffea', 12);
          if (surgeWaves.length > 24) surgeWaves.shift();
        }, w * 260);
        pendingSkillTimeouts.push(tid);
      }
    }

    // SKILL BARU 2: METEOR SHOWER (HUJAN METEOR BERAPI 3D DARI LANGIT + RETIKEL + KRATER LEDAKAN)
    function launchMeteorShower(attacker, meteorCount = 5, damage = 35, durationMs = 8000) {
      if (!attacker || !attacker.gameData || isBattleEnded) return;
      const arena = getCircularArena();
      const count = Math.max(1, Math.min(24, Math.round(Number(meteorCount) || 5)));
      const dmg = Math.max(0, Number(damage) || 0);
      const spanMs = Math.max(900, Math.min(3400, durationMs * 0.55));
      const stepMs = count > 1 ? Math.round(spanMs / (count - 1)) : 0;
      const vScale = Math.max(0.55, getGearVisualScale());

      for (let m = 0; m < count; m++) {
        const tid = setTimeout(() => {
          pendingSkillTimeouts = pendingSkillTimeouts.filter(id => id !== tid);
          if (isBattleEnded) return;
          const enemies = gearsArray.filter(g => g && g.gameData && g !== attacker);
          let tx, ty;
          if (enemies.length > 0 && Math.random() < 0.8) {
            const pick = enemies[Math.floor(Math.random() * enemies.length)];
            tx = pick.position.x + (Math.random() - 0.5) * 28 * vScale;
            ty = pick.position.y + (Math.random() - 0.5) * 28 * vScale;
          } else {
            const ang = Math.random() * Math.PI * 2;
            const dist = Math.random() * arena.r * 0.78;
            tx = arena.cx + Math.cos(ang) * dist;
            ty = arena.cy + Math.sin(ang) * dist;
          }
          // Pastikan titik jatuh di dalam arena lingkaran
          const dx = tx - arena.cx;
          const dy = ty - arena.cy;
          const d = Math.hypot(dx, dy);
          if (d > arena.r * 0.85) {
            const s = (arena.r * 0.85) / Math.max(1, d);
            tx = arena.cx + dx * s;
            ty = arena.cy + dy * s;
          }

          const startOffsetX = (Math.random() < 0.5 ? -1 : 1) * (55 + Math.random() * 65) * vScale;
          const startOffsetY = -(40 + Math.random() * 55) * vScale;
          meteorStrikes.push({
            attacker,
            sx: tx + startOffsetX,
            sy: ty + startOffsetY,
            sz: 410 * vScale,
            tx,
            ty,
            tz: 0,
            progress: 0,
            speed: 0.030 + Math.random() * 0.008,
            radius: (15 + Math.random() * 5) * vScale,
            splashRadius: 72 * vScale,
            damage: dmg,
            trail: [],
            scale: vScale
          });
          if (meteorStrikes.length > 28) meteorStrikes.shift();
        }, m * stepMs);
        pendingSkillTimeouts.push(tid);
      }
    }

    // SKILL BARU 3: LORD STORM (BADAI SIKLON PETIR UNGU-CYAN 3D BERPUTAR MENGEJAR LAWAN)
    function summonLordStorm(attacker, stormCount = 3, damage = 25, durationMs = 12000) {
      if (!attacker || !attacker.gameData || isBattleEnded) return;
      const arena = getCircularArena();
      const count = Math.max(1, Math.min(10, Math.round(Number(stormCount) || 3)));
      const dmg = Math.max(0, Number(damage) || 0);
      const lifeMs = Math.max(3800, Math.min(7200, durationMs));
      const vScale = Math.max(0.55, getGearVisualScale());

      playLordStormSound();
      screenShake = Math.max(screenShake, 9 * vScale);
      skyFlashColor = 'rgba(192, 132, 252, 1)';
      lightningSkyFlash = Math.max(lightningSkyFlash, 0.24);

      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 / count) * i + Math.random() * 0.5;
        const dist = arena.r * (0.28 + Math.random() * 0.4);
        const sx = arena.cx + Math.cos(ang) * dist;
        const sy = arena.cy + Math.sin(ang) * dist;
        lordStorms.push({
          attacker,
          x: sx,
          y: sy,
          vx: Math.cos(ang + Math.PI / 2) * 2.2,
          vy: Math.sin(ang + Math.PI / 2) * 2.2,
          orbitAngle: ang,
          reach: 66 * vScale,
          funnelHeight: 132 * vScale,
          damage: dmg,
          createdAt: Date.now(),
          endTime: Date.now() + lifeMs,
          nextTickAt: Date.now() + 260,
          spin: Math.random() * Math.PI * 2,
          scale: vScale
        });
      }
      if (lordStorms.length > 14) {
        lordStorms.splice(0, lordStorms.length - 14);
      }
    }

    function executeGearCommand(gear, msg) {
      if (!gear || !gear.gameData || isBattleEnded) return;
      const speed = 5.5;
      const key = gear.gameData.uniqueId;

      if (msg === 'kiri') {
        Body.setVelocity(gear, { x: -speed, y: gear.velocity.y });
      } else if (msg === 'kanan') {
        Body.setVelocity(gear, { x: speed, y: gear.velocity.y });
      } else if (msg === 'atas') {
        Body.setVelocity(gear, { x: gear.velocity.x, y: -speed });
      } else if (msg === 'bawah') {
        Body.setVelocity(gear, { x: gear.velocity.x, y: speed });
      } else if (msg === 'serang') {
        const enemy = findNearestEnemy(gear);
        if (enemy) {
          const dx = enemy.position.x - gear.position.x;
          const dy = enemy.position.y - gear.position.y;
          const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
          Body.setVelocity(gear, { x: (dx / len) * 6.5, y: (dy / len) * 6.5 });
          createGiftExplosion(gear.position.x, gear.position.y, '#ffcc00');
        }
      } else if (msg === 'tembak') {
        const enemy = findNearestEnemy(gear);
        if (enemy) shootLaser(gear, enemy);
      } else if (msg === 'petir') {
        const enemy = findNearestEnemy(gear);
        if (enemy) castLightning(gear, enemy);
      } else if (msg === 'roket') {
        launchRocketBarrage(gear, 4, 40, 2000);
      } else if (msg === 'surge') {
        castEnergySurge(gear, 2, 12);
      } else if (msg === 'meteor') {
        launchMeteorShower(gear, 3, 25, 3200);
      } else if (msg === 'storm' || msg === 'badai' || msg === 'lord storm') {
        summonLordStorm(gear, 2, 18, 4500);
      } else if (msg === 'acak') {
        const enemy = findNearestEnemy(gear);
        if (!enemy) return;
        playChaosSound();
        invincibleGears.add(gear);

        const dx = enemy.position.x - gear.position.x;
        const dy = enemy.position.y - gear.position.y;
        const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        Body.setVelocity(gear, { x: (dx / len) * 9.5, y: (dy / len) * 9.5 });
        createGiftExplosion(gear.position.x, gear.position.y, '#ff00ff');

        setTimeout(() => {
          if (isBattleEnded || !gearsArray.includes(gear)) {
            invincibleGears.delete(gear);
            return;
          }
          if (randomMoveIntervals[key]) clearInterval(randomMoveIntervals[key]);
          const startTime = Date.now();
          randomMoveIntervals[key] = setInterval(() => {
            if (isBattleEnded || !gearsArray.includes(gear) || Date.now() - startTime > 5000) {
              clearInterval(randomMoveIntervals[key]);
              delete randomMoveIntervals[key];
              invincibleGears.delete(gear);
              return;
            }
            const angle = Math.random() * Math.PI * 2;
            Body.setVelocity(gear, { x: Math.cos(angle) * 5.2, y: Math.sin(angle) * 5.2 });
            createGiftExplosion(gear.position.x, gear.position.y, '#e879f9');

            gearsArray.forEach(other => {
              if (other === gear || !other.gameData) return;
              const pdx = other.position.x - gear.position.x;
              const pdy = other.position.y - gear.position.y;
              const dist = Math.sqrt(pdx * pdx + pdy * pdy);
              if (dist < 75 && !invincibleGears.has(other)) {
                reduceOpponentLikes(other, 2);
                createGiftExplosion(other.position.x, other.position.y, '#ff3333');
              }
            });
            updateRankingBoard();
          }, 140);
        }, 320);
      }
    }

    // =========================
    // COLLISION & PHYSICS ENGINE
    // =========================
    Events.on(engine, 'collisionStart', (event) => {
      event.pairs.forEach((pair) => {
        const bodyA = pair.bodyA;
        const bodyB = pair.bodyB;

        if (bodyA.gameData && bodyB.gameData) {
          const dataA = bodyA.gameData;
          const dataB = bodyB.gameData;
          if ((dataA.dropAnim && !dataA.dropAnim.landed) || (dataB.dropAnim && !dataB.dropAnim.landed)) {
            return;
          }

          if (dataA.statusEffect === 'seruduk' && dataB.statusEffect !== 'seruduk') {
            reduceOpponentLikes(bodyB, dataA.effectDamage || 8);
            createGiftExplosion(bodyB.position.x, bodyB.position.y, '#ff6b00');
            playLaserShootSound(false);
          } else if (dataB.statusEffect === 'seruduk' && dataA.statusEffect !== 'seruduk') {
            reduceOpponentLikes(bodyA, dataB.effectDamage || 8);
            createGiftExplosion(bodyA.position.x, bodyA.position.y, '#ff6b00');
            playLaserShootSound(false);
          } else if (dataA.statusEffect === 'acak' && dataB.statusEffect !== 'acak') {
            reduceOpponentLikes(bodyB, dataA.effectDamage || 10);
            createGiftExplosion(bodyB.position.x, bodyB.position.y, '#e879f9');
          } else if (dataB.statusEffect === 'acak' && dataA.statusEffect !== 'acak') {
            reduceOpponentLikes(bodyA, dataB.effectDamage || 10);
            createGiftExplosion(bodyA.position.x, bodyA.position.y, '#e879f9');
          } else {
            if (dataA.likePoints > dataB.likePoints) {
              reduceOpponentLikes(bodyB, 1);
              createGiftExplosion(bodyB.position.x, bodyB.position.y, dataA.color);
            } else if (dataB.likePoints > dataA.likePoints) {
              reduceOpponentLikes(bodyA, 1);
              createGiftExplosion(bodyA.position.x, bodyA.position.y, dataB.color);
            }
          }

          const diffVec = Vector.sub(bodyB.position, bodyA.position);
          const mag = Vector.magnitude(diffVec);
          const normal = mag > 0.001 ? Vector.normalise(diffVec) : { x: 1, y: 0 };
          Body.setVelocity(bodyA, { x: -normal.x * 5.2, y: -normal.y * 5.2 });
          Body.setVelocity(bodyB, { x: normal.x * 5.2, y: normal.y * 5.2 });
          updateRankingBoard();
        }
      });
    });

    // Jaga gear selalu bergerak halus tanpa idle, mempertahankan arah lintasan agar pantulan presisi
    Events.on(engine, 'beforeUpdate', () => {
      if (isBattleEnded) return;
      gearsArray.forEach((gear) => {
        if (!gear || !gear.gameData) return;
        const data = gear.gameData;
        if (data.dropAnim && !data.dropAnim.landed) return;
        const isHighSpeedSkill = data.statusEffect === 'seruduk' || data.statusEffect === 'acak' || invincibleGears.has(gear);
        const targetSpeed = data.statusEffect === 'seruduk' ? 9.0 : (data.statusEffect === 'acak' ? 7.6 : (data.cruiseSpeed || 3.0));
        const maxSpeed = isHighSpeedSkill ? 10.5 : 6.5;

        const vx = gear.velocity.x;
        const vy = gear.velocity.y;
        const speed = Math.hypot(vx, vy);

        if (speed < 0.08) {
          Body.setVelocity(gear, createRandomCruiseVelocity(targetSpeed));
        } else if (speed < targetSpeed * 0.96) {
          const nextSpeed = speed + (targetSpeed - speed) * 0.16;
          const scale = nextSpeed / speed;
          Body.setVelocity(gear, { x: vx * scale, y: vy * scale });
        } else if (speed > targetSpeed * 1.12 && !isHighSpeedSkill) {
          const clamped = Math.min(speed, maxSpeed);
          const nextSpeed = clamped + (targetSpeed - clamped) * 0.035;
          const scale = nextSpeed / speed;
          Body.setVelocity(gear, { x: vx * scale, y: vy * scale });
        }
      });
    });

    // Anti-tumpuk lembut antar-gear + pantulan dinding LINGKARAN presisi
    Events.on(engine, 'afterUpdate', () => {
      const arena = getCircularArena();

      // 1) Soft separation antar-gear yang sudah mendarat agar tidak saling menumpuk
      const nGears = gearsArray.length;
      for (let i = 0; i < nGears; i++) {
        const gearA = gearsArray[i];
        if (!gearA || !gearA.gameData) continue;
        const dataA = gearA.gameData;
        if (dataA.dropAnim && !dataA.dropAnim.landed) continue;
        const rA = Math.max(dataA.currentRadius || 12, (dataA.outerRadius || dataA.currentRadius || 14) * 0.95);

        for (let j = i + 1; j < nGears; j++) {
          const gearB = gearsArray[j];
          if (!gearB || !gearB.gameData) continue;
          const dataB = gearB.gameData;
          if (dataB.dropAnim && !dataB.dropAnim.landed) continue;
          const rB = Math.max(dataB.currentRadius || 12, (dataB.outerRadius || dataB.currentRadius || 14) * 0.95);

          const dx = gearB.position.x - gearA.position.x;
          const dy = gearB.position.y - gearA.position.y;
          const minDist = rA + rB;
          const distSq = dx * dx + dy * dy;

          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq);
            let nx, ny;
            if (dist > 0.001) {
              nx = dx / dist;
              ny = dy / dist;
            } else {
              const fallbackAng = ((i * 1.618 + j) % 6.283);
              nx = Math.cos(fallbackAng);
              ny = Math.sin(fallbackAng);
            }
            const overlap = minDist - dist;
            const totalR = Math.max(1, rA + rB);
            // Gear berskor besar terasa lebih kokoh, gear kecil memantul lebih lincah
            const shareA = rB / totalR;
            const shareB = rA / totalR;
            const pushStep = overlap * 0.54;

            Body.setPosition(gearA, {
              x: gearA.position.x - nx * pushStep * shareA,
              y: gearA.position.y - ny * pushStep * shareA
            });
            Body.setPosition(gearB, {
              x: gearB.position.x + nx * pushStep * shareB,
              y: gearB.position.y + ny * pushStep * shareB
            });

            // Jika kedua gear masih saling mendekat, beri pantulan pemisah bersih
            const rvx = gearB.velocity.x - gearA.velocity.x;
            const rvy = gearB.velocity.y - gearA.velocity.y;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const impulse = Math.min(6.0, -velAlongNormal * 0.92 + 0.35);
              Body.setVelocity(gearA, {
                x: gearA.velocity.x - nx * impulse * shareA,
                y: gearA.velocity.y - ny * impulse * shareA
              });
              Body.setVelocity(gearB, {
                x: gearB.velocity.x + nx * impulse * shareB,
                y: gearB.velocity.y + ny * impulse * shareB
              });
            }
          }
        }
      }

      // 2) Pantulan dinding LINGKARAN presisi: Sudut Datang = Sudut Pantul
      gearsArray.forEach((gear) => {
        if (!gear || !gear.gameData) return;
        const data = gear.gameData;
        if (data.dropAnim && !data.dropAnim.landed) return;
        const bounceR = Math.max(data.currentRadius, (data.outerRadius || data.currentRadius) - 2);
        const maxDist = Math.max(6, arena.r - bounceR);

        const dx = gear.position.x - arena.cx;
        const dy = gear.position.y - arena.cy;
        const dist = Math.hypot(dx, dy);

        if (dist >= maxDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          const clampedX = arena.cx + nx * maxDist;
          const clampedY = arena.cy + ny * maxDist;
          Body.setPosition(gear, { x: clampedX, y: clampedY });

          let vx = gear.velocity.x;
          let vy = gear.velocity.y;
          const dot = vx * nx + vy * ny;
          if (dot > 0) {
            vx = vx - 2 * dot * nx;
            vy = vy - 2 * dot * ny;
            Body.setVelocity(gear, { x: vx, y: vy });
          }
        }
      });
    });

    // =========================
    // 3D CIRCULAR ARENA BACKDROP (gearwars_arena_bg.jpg PERSPEKTIF HORISONTAL) & RAINBOW LED GEAR FRAME
    // =========================
    function buildArenaBackdropCache(arena, showBackdropArt) {
      if (!cachedArenaCanvas) {
        cachedArenaCanvas = document.createElement('canvas');
      }
      cachedArenaCanvas.width = Math.max(120, canvas.width);
      cachedArenaCanvas.height = Math.max(180, canvas.height);
      const octx = cachedArenaCanvas.getContext('2d');
      if (!octx) return;

      octx.clearRect(0, 0, cachedArenaCanvas.width, cachedArenaCanvas.height);

      const theme = getActiveArenaTheme();
      const frontProj = projectWorldToScreen(arena.cx, arena.cy + arena.r, 0);
      const backProj = projectWorldToScreen(arena.cx, arena.cy - arena.r, 0);
      const midProj = projectWorldToScreen(arena.cx, arena.cy, 0);
      const rimThickness = Math.max(14, 24 * Math.max(0.55, currentUiScale));
      const canFilter = 'filter' in octx;

      if (showBackdropArt) {
        const cw = cachedArenaCanvas.width;
        const ch = cachedArenaCanvas.height;

        // Atmosfer stadium 3D cerah sebagai fallback dasar
        const bgGrad = octx.createLinearGradient(0, 0, 0, ch);
        bgGrad.addColorStop(0, '#0c1e3c');
        bgGrad.addColorStop(0.35, '#162f59');
        bgGrad.addColorStop(0.68, '#1a3668');
        bgGrad.addColorStop(1, '#09152b');
        octx.fillStyle = bgGrad;
        octx.fillRect(0, 0, cw, ch);

        const stadiumReady = Boolean(stadiumImg && stadiumImg.complete && stadiumImg.naturalWidth > 0);
        if (stadiumReady) {
          // Selaraskan pusat pit tribun penonton tepat ke titik tengah visual elips 3D arena
          const natW = stadiumImg.naturalWidth;
          const natH = stadiumImg.naturalHeight;
          const pitAnchorX = theme.pitAnchorX;
          const pitAnchorY = theme.pitAnchorY;
          const pitRadiusRatio = theme.pitRadiusRatio;
          const pitScreenCenterY = (backProj.y + frontProj.y) * 0.5;
          const scaleCoverTop = pitScreenCenterY / Math.max(0.01, pitAnchorY * natH);
          const scaleCoverBottom = (ch - pitScreenCenterY) / Math.max(0.01, (1 - pitAnchorY) * natH);
          const scaleCoverLeft = midProj.x / Math.max(0.01, pitAnchorX * natW);
          const scaleCoverRight = (cw - midProj.x) / Math.max(0.01, (1 - pitAnchorX) * natW);
          const scalePit = (arena.r * 1.085) / Math.max(1, pitRadiusRatio * natW);
          const drawScale = Math.max(scaleCoverTop, scaleCoverBottom, scaleCoverLeft, scaleCoverRight, scalePit);
          const drawW = natW * drawScale;
          const drawH = natH * drawScale;
          const drawX = midProj.x - pitAnchorX * drawW;
          const drawY = pitScreenCenterY - pitAnchorY * drawH;
          if (canFilter) octx.filter = `brightness(${theme.brightnessBoost}) contrast(1.06)`;
          octx.drawImage(stadiumImg, drawX, drawY, drawW, drawH);
          if (canFilter) octx.filter = 'none';

          // Vignette lembut hanya di ujung atas/bawah agar scoreboard tetap terbaca namun tribun tetap cerah
          const hudTopShade = octx.createLinearGradient(0, 0, 0, ch * 0.19);
          hudTopShade.addColorStop(0, `rgba(6, 12, 26, ${theme.hudShadeAlpha})`);
          hudTopShade.addColorStop(1, 'rgba(6, 12, 26, 0)');
          octx.fillStyle = hudTopShade;
          octx.fillRect(0, 0, cw, ch * 0.19);

          const hudBottomShade = octx.createLinearGradient(0, ch * 0.83, 0, ch);
          hudBottomShade.addColorStop(0, 'rgba(6, 12, 26, 0)');
          hudBottomShade.addColorStop(1, `rgba(6, 12, 26, ${(theme.hudShadeAlpha + 0.08).toFixed(2)})`);
          octx.fillStyle = hudBottomShade;
          octx.fillRect(0, ch * 0.83, cw, ch * 0.17);
        }

        const horizonGlow = octx.createRadialGradient(
          midProj.x, midProj.y, arena.r * 0.15,
          midProj.x, midProj.y, arena.r * 1.48
        );
        horizonGlow.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
        horizonGlow.addColorStop(0.55, 'rgba(56, 189, 248, 0.08)');
        horizonGlow.addColorStop(1, 'rgba(4, 8, 20, 0)');
        octx.fillStyle = horizonGlow;
        octx.fillRect(0, 0, cw, ch);
      }

      // Bentuk siluet poligon lingkaran arena yang terproyeksi 3D untuk ekstrusi & clipping
      const segments = 96;
      const topRimPts = [];
      for (let i = 0; i <= segments; i++) {
        const ang = (i / segments) * Math.PI * 2;
        const wx = arena.cx + Math.cos(ang) * arena.r;
        const wy = arena.cy + Math.sin(ang) * arena.r;
        topRimPts.push(projectWorldToScreen(wx, wy, 0));
      }

      // 0. Bayangan dasar pit agar panggung arena 3D tampak bervolume di atas tribun
      octx.save();
      octx.beginPath();
      for (let i = 0; i < topRimPts.length; i++) {
        const p = topRimPts[i];
        const sy = p.y + rimThickness * 1.15;
        if (i === 0) octx.moveTo(p.x, sy);
        else octx.lineTo(p.x, sy);
      }
      octx.closePath();
      octx.fillStyle = 'rgba(2, 6, 18, 0.56)';
      octx.fill();
      octx.restore();

      // 1. Dinding samping 3D (extruded front depth rim di sisi depan lingkaran)
      octx.save();
      octx.beginPath();
      let startedFront = false;
      const frontArcIndices = [];
      for (let i = 0; i <= segments; i++) {
        const ang = (i / segments) * Math.PI * 2;
        if (Math.sin(ang) >= -0.02) {
          frontArcIndices.push(i);
          const p = topRimPts[i];
          if (!startedFront) {
            octx.moveTo(p.x, p.y);
            startedFront = true;
          } else {
            octx.lineTo(p.x, p.y);
          }
        }
      }
      for (let k = frontArcIndices.length - 1; k >= 0; k--) {
        const idx = frontArcIndices[k];
        const p = topRimPts[idx];
        const depth = rimThickness * (0.72 + 0.28 * p.scale);
        octx.lineTo(p.x, p.y + depth);
      }
      octx.closePath();
      const rimGrad = octx.createLinearGradient(0, midProj.y, 0, frontProj.y + rimThickness);
      rimGrad.addColorStop(0, theme.rimWallTop);
      rimGrad.addColorStop(0.45, theme.rimWallMid);
      rimGrad.addColorStop(1, theme.rimWallBot);
      octx.fillStyle = rimGrad;
      octx.fill();
      octx.strokeStyle = theme.rimColor;
      octx.lineWidth = 1.8;
      octx.stroke();
      octx.restore();

      // 2. Permukaan cakram arena lingkaran (clip ke proyeksi 3D lingkaran)
      octx.save();
      octx.beginPath();
      for (let i = 0; i < topRimPts.length; i++) {
        const p = topRimPts[i];
        if (i === 0) octx.moveTo(p.x, p.y);
        else octx.lineTo(p.x, p.y);
      }
      octx.closePath();
      octx.clip();

      // Base terang-bersih cakram arena
      const discGrad = octx.createRadialGradient(
        midProj.x, midProj.y, 12,
        midProj.x, midProj.y, arena.r * 1.25
      );
      discGrad.addColorStop(0, '#27406b');
      discGrad.addColorStop(0.75, '#152544');
      discGrad.addColorStop(1, '#0b1428');
      octx.fillStyle = discGrad;
      octx.fillRect(0, Math.floor(backProj.y) - 2, cachedArenaCanvas.width, Math.ceil(frontProj.y - backProj.y) + 6);

      // Proyeksi scanline horisontal gambar arena agar cakram terlihat dalam perspektif 3D cerah
      const imgReady = bgImage && bgImage.complete && bgImage.naturalWidth > 0 && bgImage.style.display !== 'none';
      if (imgReady) {
        const natW = bgImage.naturalWidth;
        const natH = bgImage.naturalHeight;
        const srcCx = natW * 0.5;
        const srcCy = natH * 0.5;
        const srcR = Math.min(natW, natH) * 0.465;

        const yStart = Math.max(0, Math.floor(backProj.y));
        const yEnd = Math.min(cachedArenaCanvas.height - 1, Math.ceil(frontProj.y));
        const stepPx = 1;

        if (canFilter) octx.filter = `brightness(${Math.max(1.06, theme.brightnessBoost)}) contrast(1.06)`;
        for (let py = yStart; py <= yEnd; py += stepPx) {
          const u = (py - arena.cy) / Math.max(1, arena.r * ARENA_TILT_Y);
          const denom = ARENA_CAM_DIST + u * ARENA_PERSP_DEPTH;
          if (denom <= 0.15) continue;
          const ny = (u * ARENA_CAM_DIST) / denom;
          if (ny < -1 || ny > 1) continue;

          const pScale = ARENA_CAM_DIST / Math.max(0.85, ARENA_CAM_DIST - ny * ARENA_PERSP_DEPTH);
          const halfChordRatio = Math.sqrt(Math.max(0, 1 - ny * ny));
          if (halfChordRatio <= 0.005) continue;

          const destHalfW = arena.r * halfChordRatio * pScale;
          const srcHalfW = srcR * halfChordRatio;
          const srcY = Math.max(0, Math.min(natH - 2, srcCy + ny * srcR));

          octx.drawImage(
            bgImage,
            srcCx - srcHalfW,
            srcY,
            Math.max(1, srcHalfW * 2),
            1.6,
            arena.cx - destHalfW,
            py,
            destHalfW * 2,
            stepPx + 0.6
          );
        }
        if (canFilter) octx.filter = 'none';

        // Pencahayaan tipis agar cakram arena terlihat cerah, bersih, & tetap berdimensi 3D
        const depthTint = octx.createLinearGradient(0, backProj.y, 0, frontProj.y);
        depthTint.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
        depthTint.addColorStop(0.5, 'rgba(255, 255, 255, 0.02)');
        depthTint.addColorStop(1, 'rgba(56, 189, 248, 0.09)');
        octx.fillStyle = depthTint;
        octx.fillRect(0, yStart, cachedArenaCanvas.width, yEnd - yStart + 2);
      } else {
        // Fallback grid cyber 3D jika gambar belum siap atau mode non-BG
        octx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        octx.lineWidth = 1.2;
        for (let ring = 0.25; ring <= 0.9; ring += 0.25) {
          octx.beginPath();
          for (let i = 0; i <= 64; i++) {
            const ang = (i / 64) * Math.PI * 2;
            const p = projectWorldToScreen(
              arena.cx + Math.cos(ang) * arena.r * ring,
              arena.cy + Math.sin(ang) * arena.r * ring,
              0
            );
            if (i === 0) octx.moveTo(p.x, p.y);
            else octx.lineTo(p.x, p.y);
          }
          octx.stroke();
        }
      }
      octx.restore();

      // 3. Bingkai ring tepi metalik 3D cerah di sekeliling lingkaran arena
      octx.save();
      octx.beginPath();
      for (let i = 0; i < topRimPts.length; i++) {
        const p = topRimPts[i];
        if (i === 0) octx.moveTo(p.x, p.y);
        else octx.lineTo(p.x, p.y);
      }
      octx.closePath();
      octx.strokeStyle = theme.rimBorder;
      octx.lineWidth = 6.5;
      octx.stroke();
      octx.strokeStyle = theme.rimColor;
      octx.lineWidth = 2.8;
      octx.stroke();
      octx.restore();
    }

    const STADIUM_CROWD_LIGHTS = Array.from({ length: 22 }, (_, idx) => {
      const ang = ((idx + 0.5) / 22) * Math.PI * 2 + (idx % 3) * 0.14;
      const dist = 1.14 + ((idx * 37) % 100) / 100 * 0.56;
      return {
        ang,
        dist,
        colorIdx: idx,
        speed: 0.0024 + (idx % 5) * 0.0009,
        phase: idx * 1.37,
        radius: 1.7 + (idx % 3) * 0.7
      };
    });

    function drawCircular3DArenaBackdrop(ctx, arena, nowTs) {
      const theme = getActiveArenaTheme();
      const hasCustomVideo = Boolean(bgVideo && bgVideo.style.display === 'block' && bgVideo.getAttribute('src'));
      const bgHidden = Boolean(bgImage && bgImage.style.display === 'none');
      const imgReady = Boolean(bgImage && bgImage.complete && bgImage.naturalWidth > 0);
      const stadiumReady = Boolean(stadiumImg && stadiumImg.complete && stadiumImg.naturalWidth > 0);
      const showBackdropArt = !hasCustomVideo && !bgHidden;
      const cacheKey = `${currentArenaThemeId}_${canvas.width}x${canvas.height}_${arena.cx.toFixed(1)}_${arena.cy.toFixed(1)}_${arena.r.toFixed(1)}_${showBackdropArt ? 1 : 0}_${imgReady ? 1 : 0}_${stadiumReady ? 1 : 0}`;

      if (cachedArenaKey !== cacheKey) {
        buildArenaBackdropCache(arena, showBackdropArt);
        cachedArenaKey = cacheKey;
      }

      if (cachedArenaCanvas && (!bgHidden || hasCustomVideo)) {
        ctx.save();
        if (hasCustomVideo) {
          // Biarkan video latar belakang terlihat di belakang arena 3D
          ctx.globalAlpha = 0.72;
        }
        ctx.drawImage(cachedArenaCanvas, 0, 0);
        ctx.restore();
      }

      // Sorotan lampu stadion & kelap-kelip lightstick penonton di luar arena
      if (showBackdropArt) {
        ctx.save();
        const beamSweep = Math.sin(nowTs * 0.0009) * arena.r * 0.28;
        const beamTargets = [
          { sx: canvas.width * 0.08, sy: 0, tx: arena.cx + beamSweep, ty: arena.cy, color: theme.beamColorA },
          { sx: canvas.width * 0.92, sy: 0, tx: arena.cx - beamSweep, ty: arena.cy, color: theme.beamColorB }
        ];
        for (const beam of beamTargets) {
          ctx.beginPath();
          ctx.moveTo(beam.sx, beam.sy);
          ctx.lineTo(beam.tx - arena.r * 0.24, beam.ty);
          ctx.lineTo(beam.tx + arena.r * 0.24, beam.ty);
          ctx.closePath();
          ctx.fillStyle = beam.color;
          ctx.fill();
        }

        const palette = theme.crowdColors || ['#38bdf8', '#facc15', '#f472b6', '#ffffff', '#22d3ee'];
        for (const light of STADIUM_CROWD_LIGHTS) {
          const lx = arena.cx + Math.cos(light.ang) * arena.r * light.dist;
          const ly = arena.cy + Math.sin(light.ang) * arena.r * ARENA_TILT_Y * light.dist;
          if (lx < 6 || lx > canvas.width - 6 || ly < canvas.height * 0.12 || ly > canvas.height * 0.90) continue;
          const wave = 0.5 + 0.5 * Math.sin(nowTs * light.speed + light.phase);
          if (wave < 0.26) continue;
          ctx.globalAlpha = (wave - 0.26) * 0.9;
          ctx.fillStyle = palette[light.colorIdx % palette.length];
          ctx.beginPath();
          ctx.arc(lx, ly, light.radius * (0.85 + wave * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Cincin energi cyber hidup berputar tipis di tepi lingkaran arena
      const pulsePhase = nowTs * 0.0018;
      ctx.save();
      ctx.beginPath();
      const segs = 64;
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        const p = projectWorldToScreen(arena.cx + Math.cos(ang) * arena.r, arena.cy + Math.sin(ang) * arena.r, 1);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.strokeStyle = `hsla(${Math.round((nowTs * 0.04) % 360)}, 95%, 65%, 0.42)`;
      ctx.lineWidth = 2;
      ctx.stroke();

      // 2 kilatan cahaya orbit mengelilingi rim arena
      for (let s = 0; s < 2; s++) {
        const a0 = pulsePhase + s * Math.PI;
        ctx.beginPath();
        for (let k = 0; k <= 10; k++) {
          const a = a0 + (k / 10) * 0.42;
          const p = projectWorldToScreen(arena.cx + Math.cos(a) * arena.r, arena.cy + Math.sin(a) * arena.r, 2);
          if (k === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = s === 0 ? 'rgba(0, 229, 255, 0.85)' : 'rgba(250, 204, 21, 0.85)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawRainbowLedAvatarRing(ctx, avatarR, nowFrameTs, data) {
      const ledRingR = avatarR + Math.max(2.6, avatarR * 0.15);
      const housingW = Math.max(3.6, avatarR * 0.23);
      const segCount = 12;
      const segArc = (Math.PI * 2) / segCount;
      const hueBase = ((nowFrameTs * 0.14) + hashString(data.uniqueId) * 29) % 360;
      const ledMult = getBladeSpeedPreset().ledSpeedMult;
      const rotOffset = nowFrameTs * 0.0028 * ledMult * (data.spinDir || 1);
      const globalPulse = 0.80 + 0.20 * Math.sin(nowFrameTs * 0.0085 + hashString(data.uniqueId));
      const boostFactor = data.statusEffect && data.statusEffect !== 'normal' ? 1.18 : 1.0;

      ctx.save();

      // 1. Pendar halo neon melingkar di sekeliling foto profil (tanpa shadowBlur demi 60 FPS)
      const outerHaloR = ledRingR + housingW * 3.4;
      const neonBloom = ctx.createRadialGradient(0, 0, Math.max(1, avatarR * 0.88), 0, 0, outerHaloR);
      neonBloom.addColorStop(0, `hsla(${hueBase}, 100%, 64%, 0)`);
      neonBloom.addColorStop(0.32, `hsla(${hueBase}, 100%, 62%, ${(0.52 * globalPulse).toFixed(2)})`);
      neonBloom.addColorStop(0.62, `hsla(${(hueBase + 60) % 360}, 100%, 58%, ${(0.24 * globalPulse).toFixed(2)})`);
      neonBloom.addColorStop(1, `hsla(${(hueBase + 120) % 360}, 100%, 55%, 0)`);
      ctx.beginPath();
      ctx.arc(0, 0, outerHaloR, 0, Math.PI * 2);
      ctx.fillStyle = neonBloom;
      ctx.fill();

      // 2. Dudukan bezel gelap tipis agar tabung neon terlihat kontras dan menyala tajam
      ctx.beginPath();
      ctx.arc(0, 0, ledRingR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(6, 10, 20, 0.92)';
      ctx.lineWidth = housingW + 2.4;
      ctx.stroke();

      // 3. Tabung lampu neon kontinu sebagai dasar pendar menyala penuh 360 derajat
      ctx.beginPath();
      ctx.arc(0, 0, ledRingR, 0, Math.PI * 2);
      ctx.strokeStyle = `hsla(${hueBase}, 100%, 64%, ${(0.46 * globalPulse).toFixed(2)})`;
      ctx.lineWidth = housingW * 1.95 * boostFactor;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, ledRingR, 0, Math.PI * 2);
      ctx.strokeStyle = `hsl(${hueBase}, 100%, 68%)`;
      ctx.lineWidth = housingW * 0.72;
      ctx.stroke();

      // 4. Segmen-segmen lampu neon warna-warni menyala + filamen putih panas di inti tabung
      ctx.lineCap = 'round';
      for (let i = 0; i < segCount; i++) {
        const a1 = rotOffset + i * segArc + 0.03;
        const a2 = rotOffset + (i + 1) * segArc - 0.03;
        const hue = (hueBase + i * (360 / segCount)) % 360;
        const pulse = 0.76 + 0.24 * Math.sin(nowFrameTs * 0.011 + i * 0.85);

        // Pendar neon luar per segmen
        ctx.beginPath();
        ctx.arc(0, 0, ledRingR, a1, a2);
        ctx.strokeStyle = `hsla(${hue}, 100%, 60%, ${(0.44 * pulse * boostFactor).toFixed(2)})`;
        ctx.lineWidth = housingW * 2.35;
        ctx.stroke();

        // Tabung neon warna-warni menyala terang
        ctx.beginPath();
        ctx.arc(0, 0, ledRingR, a1, a2);
        ctx.strokeStyle = `hsl(${hue}, 100%, 66%)`;
        ctx.lineWidth = housingW * 0.96;
        ctx.stroke();

        // Inti filamen putih terang khas lampu neon kaca
        ctx.beginPath();
        ctx.arc(0, 0, ledRingR, a1 + 0.03, a2 - 0.03);
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.88 * pulse).toFixed(2)})`;
        ctx.lineWidth = Math.max(1.2, housingW * 0.38);
        ctx.stroke();
      }

      // 5. 2 titik cahaya neon orbit mengililingi bingkai foto profil
      for (let s = 0; s < 2; s++) {
        const orbAng = -rotOffset * 1.45 + s * Math.PI;
        const ox = Math.cos(orbAng) * ledRingR;
        const oy = Math.sin(orbAng) * ledRingR;
        const orbHue = (hueBase + s * 180) % 360;
        ctx.beginPath();
        ctx.arc(ox, oy, Math.max(2.2, housingW * 0.88), 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${orbHue}, 100%, 72%, 0.65)`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ox, oy, Math.max(1.2, housingW * 0.42), 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }

      // 6. Lis dalam menyala neon tepat di tepi foto profil bulat
      ctx.beginPath();
      ctx.arc(0, 0, avatarR, 0, Math.PI * 2);
      ctx.strokeStyle = `hsla(${(hueBase + 180) % 360}, 100%, 70%, ${(0.55 * globalPulse).toFixed(2)})`;
      ctx.lineWidth = Math.max(2.2, avatarR * 0.11);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, avatarR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.lineWidth = Math.max(1.1, avatarR * 0.048);
      ctx.stroke();

      ctx.restore();
    }

    // =========================
    // RENDER LOOP (3D HORIZONTAL TILTED CIRCULAR ARENA + RAINBOW LED GEAR + SURGE/METEOR/LORD STORM)
    // =========================
    let loopFrameCount = 0;

    function drawMechanicalGear(ctx, geom, fillColor, glowColor, spinDir = 1, isEdgeLayer = false) {
      const { teeth, innerR, outerR, growthRatio } = geom;
      const step = (Math.PI * 2) / teeth;
      const toothSpan = outerR - innerR;

      const backStartOffset = -step * 0.28;
      const frontEndOffset = step * 0.20;
      const tipSweepOffset = step * (0.20 + growthRatio * 0.14);

      ctx.save();
      if (spinDir < 0) {
        ctx.scale(1, -1);
      }

      ctx.beginPath();
      for (let i = 0; i < teeth; i++) {
        const centerAngle = i * step;
        const aStart = centerAngle + backStartOffset;
        const aEnd = centerAngle + frontEndOffset;
        const aTip = centerAngle + tipSweepOffset;
        const nextStart = (i + 1) * step + backStartOffset;

        const startX = Math.cos(aStart) * innerR;
        const startY = Math.sin(aStart) * innerR;
        const tipX = Math.cos(aTip) * outerR;
        const tipY = Math.sin(aTip) * outerR;
        const endX = Math.cos(aEnd) * innerR;
        const endY = Math.sin(aEnd) * innerR;

        const backCtrlR = innerR + toothSpan * 0.68;
        const backCtrlA = centerAngle - step * 0.03;
        const backCtrlX = Math.cos(backCtrlA) * backCtrlR;
        const backCtrlY = Math.sin(backCtrlA) * backCtrlR;

        const frontCtrlR = innerR + toothSpan * 0.42;
        const frontCtrlA = centerAngle + step * 0.08;
        const frontCtrlX = Math.cos(frontCtrlA) * frontCtrlR;
        const frontCtrlY = Math.sin(frontCtrlA) * frontCtrlR;

        if (i === 0) {
          ctx.moveTo(startX, startY);
        } else {
          ctx.lineTo(startX, startY);
        }

        ctx.quadraticCurveTo(backCtrlX, backCtrlY, tipX, tipY);
        ctx.quadraticCurveTo(frontCtrlX, frontCtrlY, endX, endY);
        ctx.arc(0, 0, innerR, aEnd, nextStart, false);
      }
      ctx.closePath();

      if (isEdgeLayer) {
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.lineWidth = 2.0;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
        ctx.stroke();
        ctx.restore();
        return;
      }

      const bladeGrad = ctx.createRadialGradient(0, 0, innerR * 0.7, 0, 0, outerR);
      bladeGrad.addColorStop(0, fillColor);
      bladeGrad.addColorStop(0.75, fillColor);
      bladeGrad.addColorStop(1, '#ffffff');

      ctx.lineWidth = 4.2;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = glowColor;
      ctx.stroke();

      ctx.fillStyle = bladeGrad;
      ctx.fill();

      ctx.lineWidth = 1.4;
      ctx.lineJoin = 'miter';
      ctx.miterLimit = 6;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.stroke();

      ctx.restore();
    }

    let drawFrameErrorCount = 0;
    let gwLastFrameMs = 0;
    const GW_FRAME_INTERVAL_MS = 1000 / 60;

    function drawFrame(nowPerfMs) {
      requestAnimationFrame(drawFrame);
      const now = typeof nowPerfMs === 'number' ? nowPerfMs : performance.now();
      if (document.hidden) {
        gwLastFrameMs = now;
        return;
      }
      if (gwLastFrameMs > 0 && (now - gwLastFrameMs) < (GW_FRAME_INTERVAL_MS - 1.5)) {
        return;
      }
      gwLastFrameMs = (gwLastFrameMs > 0 && (now - gwLastFrameMs) <= GW_FRAME_INTERVAL_MS * 2.5)
        ? (gwLastFrameMs + GW_FRAME_INTERVAL_MS)
        : now;
      try {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (
          loopFrameCount === 0 ||
          (loopFrameCount % 30 === 0 && frame && frame.clientWidth > 0 && Math.abs(frame.clientWidth - width) >= 2)
        ) {
          resizeArena();
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        loopFrameCount++;
        const nowFrameTs = Date.now();
        const arena = getCircularArena();

        ctx.save();
        try {
      if (screenShake > 0.2) {
        const sx = (Math.random() - 0.5) * screenShake;
        const sy = (Math.random() - 0.5) * screenShake;
        ctx.translate(sx, sy);
        screenShake *= 0.84;
      } else {
        screenShake = 0;
      }

      // 0. ARENA LINGKARAN 3D PERSPEKTIF HORISONTAL (gearwars_arena_bg.jpg)
      drawCircular3DArenaBackdrop(ctx, arena, nowFrameTs);

      // 1. SPAWN LANDING SHOCKWAVES (di lantai arena 3D)
      for (let i = spawnShockwaves.length - 1; i >= 0; i--) {
        const sw = spawnShockwaves[i];
        sw.r += (sw.maxR - sw.r) * 0.22;
        sw.alpha -= 0.055;
        if (sw.alpha <= 0.02) {
          spawnShockwaves.splice(i, 1);
          continue;
        }
        const p = projectWorldToScreen(sw.x, sw.y, 1);
        const rx = sw.r * p.scale;
        const ry = rx * ARENA_TILT_Y;
        ctx.save();
        ctx.globalAlpha = sw.alpha;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = Math.max(1.8, 3.8 * sw.alpha * p.scale);
        ctx.stroke();

        ctx.globalAlpha = sw.alpha * 0.45;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, 2 * sw.alpha * p.scale);
        ctx.stroke();
        ctx.restore();
      }

      // 2. SURGE WAVES (GELOMBANG KEJUT 3D MENYAPU ARENA LINGKARAN)
      for (let i = surgeWaves.length - 1; i >= 0; i--) {
        const sw = surgeWaves[i];
        sw.r += sw.speed;
        const progress = Math.min(1, sw.r / sw.maxR);
        sw.alpha = Math.max(0, 1 - progress * 0.92);

        if (sw.r >= sw.maxR || sw.alpha <= 0.03) {
          surgeWaves.splice(i, 1);
          continue;
        }

        // Cek tumbukan gelombang dengan gear musuh di lantai arena
        gearsArray.forEach(other => {
          if (!other || !other.gameData || other === sw.attacker || sw.hitSet.has(other)) return;
          const dx = other.position.x - sw.x;
          const dy = other.position.y - sw.y;
          const dist = Math.hypot(dx, dy);
          const gearR = other.gameData.currentRadius || 20;
          if (Math.abs(dist - sw.r) <= gearR + 22) {
            sw.hitSet.add(other);
            if (!invincibleGears.has(other)) {
              reduceOpponentLikes(other, sw.damage);
              if (sw.damage > 0) {
                addFloatingText(other.position.x, other.position.y, `-${sw.damage}`, '#00ffea', 15, 34);
              }
            }
            const nx = dx / Math.max(1, dist);
            const ny = dy / Math.max(1, dist);
            Body.setVelocity(other, { x: nx * 7.8, y: ny * 7.8 });
            createGiftExplosion(other.position.x, other.position.y, sw.color, 12);
            updateRankingBoard();
          }
        });

        // Gambar gelombang plasma 3D multi-lapisan pada lantai arena miring
        const segs = 56;
        ctx.save();
        ctx.beginPath();
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          const wx = sw.x + Math.cos(a) * sw.r;
          const wy = sw.y + Math.sin(a) * sw.r;
          const dCenter = Math.hypot(wx - arena.cx, wy - arena.cy);
          const clampedScale = dCenter > arena.r ? (arena.r / dCenter) : 1;
          const cxp = arena.cx + (wx - arena.cx) * clampedScale;
          const cyp = arena.cy + (wy - arena.cy) * clampedScale;
          const pt = projectWorldToScreen(cxp, cyp, 3);
          if (s === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();
        ctx.globalAlpha = sw.alpha * 0.30;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 14 * Math.max(0.5, currentUiScale);
        ctx.stroke();

        ctx.globalAlpha = sw.alpha * 0.85;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 4.2 * Math.max(0.5, currentUiScale);
        ctx.stroke();

        ctx.globalAlpha = sw.alpha;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Busur listrik kecil berkelip sepanjang gelombang Surge
        for (let a = 0; a < sw.arcs; a++) {
          const ang = (a / sw.arcs) * Math.PI * 2 + nowFrameTs * 0.008;
          const wx = sw.x + Math.cos(ang) * sw.r;
          const wy = sw.y + Math.sin(ang) * sw.r;
          if (Math.hypot(wx - arena.cx, wy - arena.cy) > arena.r) continue;
          const sp = projectWorldToScreen(wx, wy, 4 + Math.random() * 14);
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, (2.2 + Math.random() * 2) * sp.scale, 0, Math.PI * 2);
          ctx.fillStyle = sw.accent;
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. GEARS (+ DYNAMIC CROWD AUTO-SCALE + DEPTH SORT 3D + DROP-IN DARI LANGIT + RAINBOW LED BORDER)
      updateDynamicCrowdScale(arena);
      const gearsToEliminate = [];
      const sortedGearsForRender = [...gearsArray].sort((a, b) => a.position.y - b.position.y);

      sortedGearsForRender.forEach((gear) => {
        if (!gear || !gear.gameData) return;
        const data = gear.gameData;

        let dropScale = 1;
        let spinBoost = 1;
        let wz = 0;
        if (data.dropAnim) {
          const da = data.dropAnim;
          const elapsedDrop = nowFrameTs - da.startTime;
          const t = Math.max(0, Math.min(1, elapsedDrop / da.duration));

          if (t < 0.82) {
            const u = t / 0.82;
            const fallEase = u * u;
            const curX = da.startX + (da.targetX - da.startX) * u;
            const curY = da.startY + (da.targetY - da.startY) * fallEase;
            wz = (da.startZ || 240) * (1 - fallEase);
            Body.setPosition(gear, { x: curX, y: curY });
            Body.setVelocity(gear, { x: 0, y: 0 });
            dropScale = 1.15 - 0.15 * fallEase;
            spinBoost = 2.4;

            const floorShadow = projectWorldToScreen(da.targetX, da.targetY, 0);
            const shadowRx = Math.max(8, data.currentRadius * (1.35 - 0.35 * fallEase) * floorShadow.scale);
            const shadowRy = shadowRx * ARENA_TILT_Y;
            ctx.save();
            ctx.globalAlpha = 0.14 + 0.38 * fallEase;
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.ellipse(floorShadow.x, floorShadow.y, shadowRx, shadowRy, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            if (!da.landed) {
              da.landed = true;
              Body.setPosition(gear, { x: da.targetX, y: da.targetY });
              gear.isSensor = false;
              Body.setVelocity(gear, createRandomCruiseVelocity((data.cruiseSpeed || 3.0) * 1.25));
              createGiftExplosion(da.targetX, da.targetY, data.color);
              spawnShockwaves.push({
                x: da.targetX,
                y: da.targetY,
                r: data.currentRadius * 0.65,
                maxR: data.currentRadius * 2.9,
                color: data.color,
                alpha: 0.92
              });
              screenShake = Math.max(screenShake, 2.5);
            }
            const bounceU = Math.min(1, (t - 0.82) / 0.18);
            wz = Math.sin(bounceU * Math.PI) * 16;
            dropScale = 1 + Math.sin(bounceU * Math.PI) * 0.10;
            spinBoost = 1.4;
            if (t >= 1) {
              data.dropAnim = null;
            }
          }
        }

        const { x, y } = gear.position;

        // Pantau eliminasi 0 poin selama 10 detik
        let zeroRemainRatio = null;
        let zeroRemainSec = 0;
        if (!isBattleEnded) {
          if (data.likePoints <= 0) {
            if (data.zeroPointSince == null) {
              data.zeroPointSince = nowFrameTs;
            }
            const elapsedZero = nowFrameTs - data.zeroPointSince;
            if (elapsedZero >= ZERO_POINT_ELIMINATION_MS) {
              gearsToEliminate.push(gear);
              return;
            }
            zeroRemainRatio = Math.max(0, 1 - (elapsedZero / ZERO_POINT_ELIMINATION_MS));
            zeroRemainSec = Math.max(1, Math.ceil((ZERO_POINT_ELIMINATION_MS - elapsedZero) / 1000));
          } else if (data.zeroPointSince != null) {
            data.zeroPointSince = null;
          }
        }

        // Skala radius dinamis mengikuti poin & kepadatan arena (crowdScale)
        data.targetRadius = computeTargetRadius(data.likePoints, currentCrowdScale);
        data.currentRadius += (data.targetRadius - data.currentRadius) * 0.14;

        // Jalankan efek Gift berdurasi real-time
        const nowTs = nowFrameTs;
        if (data.statusEffect !== 'normal' && data.effectEndTime) {
          if (nowTs >= data.effectEndTime) {
            data.statusEffect = 'normal';
            data.effectEndTime = 0;
            invincibleGears.delete(gear);
          } else if (!isBattleEnded && nowTs >= (data.nextEffectActionAt || 0)) {
            const effDmg = (data.effectDamage !== undefined && data.effectDamage !== null)
              ? data.effectDamage
              : (GEAR_TRIGGER_META[data.statusEffect]?.defaultDamage || 5);
            const effCnt = Math.max(1, Number(data.effectCount) || GEAR_TRIGGER_META[data.statusEffect]?.defaultCount || 1);
            if (data.statusEffect === 'tembak') {
              firePlasmaVolley(gear, effCnt, effDmg);
              data.nextEffectActionAt = nowTs + 360;
            } else if (data.statusEffect === 'seruduk') {
              triggerBrutalRamStep(gear, effDmg);
              data.nextEffectActionAt = nowTs + 210;
            } else if (data.statusEffect === 'acak') {
              triggerChaosStep(gear, loopFrameCount % 45 === 0, effDmg);
              data.nextEffectActionAt = nowTs + 190;
            } else if (data.statusEffect === 'petir') {
              castLightningStorm(gear, effCnt, effDmg);
              data.nextEffectActionAt = nowTs + 1250;
            } else if (data.statusEffect === 'surge') {
              castEnergySurge(gear, effCnt, effDmg);
              data.nextEffectActionAt = nowTs + 1850;
            } else if (data.statusEffect === 'meteor') {
              launchMeteorShower(gear, effCnt, effDmg, 2400);
              data.nextEffectActionAt = nowTs + 2600;
            } else if (data.statusEffect === 'lord_storm') {
              summonLordStorm(gear, effCnt, effDmg, 3200);
              data.nextEffectActionAt = nowTs + 3400;
            }
          }
        }

        const speedPreset = getBladeSpeedPreset();
        if (!isBattleEnded) {
          const activeSkillBoost = (data.statusEffect && data.statusEffect !== 'normal') ? speedPreset.skillMult : 1.0;
          const rawStep = data.spinSpeed * Math.max(spinBoost, activeSkillBoost);
          const clampedStep = Math.sign(rawStep) * Math.min(speedPreset.maxStep, Math.abs(rawStep));
          Body.setAngle(gear, gear.angle + clampedStep);
        }

        const geom = computeGearTeethGeometry(data.currentRadius, currentCrowdScale);
        data.outerRadius = geom.outerR;

        // Sinkronkan hitbox Matter.js secara real-time dengan ukuran gear + bilah saat ini
        const desiredPhysR = Math.max(8, geom.outerR * 0.92);
        const prevPhysR = data.physicsRadius || data.baseRadius || desiredPhysR;
        if (Math.abs(desiredPhysR - prevPhysR) / Math.max(1, prevPhysR) > 0.035) {
          const scaleRatio = desiredPhysR / Math.max(1, prevPhysR);
          if (isFinite(scaleRatio) && scaleRatio > 0.5 && scaleRatio < 2.0) {
            Body.scale(gear, scaleRatio, scaleRatio);
            Body.setInertia(gear, Infinity);
            data.physicsRadius = desiredPhysR;
          }
        }

        const floorPos = projectWorldToScreen(x, y, 0);
        const gearProj = projectWorldToScreen(x, y, wz);
        const totalScale = gearProj.scale * dropScale;

        // Bayangan kontak lantai 3D di bawah gear
        ctx.save();
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = '#020617';
        ctx.beginPath();
        ctx.ellipse(
          floorPos.x,
          floorPos.y + 4 * floorPos.scale,
          geom.outerR * 0.92 * floorPos.scale,
          geom.outerR * 0.92 * ARENA_TILT_Y * floorPos.scale,
          0, 0, Math.PI * 2
        );
        ctx.fill();
        ctx.restore();

        // Status aura rings diproyeksikan miring pada lantai 3D arena
        ctx.save();
        ctx.translate(floorPos.x, floorPos.y);
        ctx.scale(floorPos.scale, floorPos.scale * ARENA_TILT_Y);
        if (data.statusEffect === 'tembak') {
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR + 8, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255, 46, 99, 0.38)';
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.strokeStyle = '#ff2e63';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (data.statusEffect === 'seruduk') {
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR + 10, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 159, 28, 0.18)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR + 5, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255, 159, 28, 0.48)';
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.strokeStyle = '#ffae00';
          ctx.lineWidth = 2.4;
          ctx.stroke();
        } else if (data.statusEffect === 'acak') {
          ctx.beginPath();
          ctx.arc(0, 0, 100 * getGearVisualScale(), 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(232, 121, 249, 0.24)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR + 8, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(232, 121, 249, 0.42)';
          ctx.lineWidth = 7;
          ctx.stroke();
          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = 2.4;
          ctx.stroke();
        } else if (data.statusEffect === 'petir') {
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR + 10, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR + 6, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2.2;
          ctx.stroke();
        } else if (data.statusEffect === 'roket') {
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR + 11, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 87, 34, 0.2)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR + 6, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255, 111, 0, 0.5)';
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.strokeStyle = '#ffab40';
          ctx.lineWidth = 2.4;
          ctx.stroke();
        } else if (data.statusEffect === 'surge') {
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR + 12, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0, 255, 234, 0.18)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR + 7, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.52)';
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.strokeStyle = '#00ffea';
          ctx.lineWidth = 2.4;
          ctx.stroke();
        } else if (data.statusEffect === 'meteor') {
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR + 12, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 109, 0, 0.2)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR + 7, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255, 145, 0, 0.55)';
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.4;
          ctx.stroke();
        } else if (data.statusEffect === 'lord_storm') {
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR + 13, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(168, 85, 247, 0.22)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR + 7, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(168, 85, 247, 0.58)';
          ctx.lineWidth = 6.5;
          ctx.stroke();
          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = 2.4;
          ctx.stroke();
        } else if (invincibleGears.has(gear)) {
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR + 6, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(232, 121, 249, 0.35)';
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }

        if (zeroRemainRatio !== null) {
          const pulse = 0.65 + 0.35 * Math.sin(nowFrameTs * 0.015);
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * zeroRemainRatio);
          ctx.strokeStyle = `rgba(239, 68, 68, ${pulse.toFixed(2)})`;
          ctx.lineWidth = Math.max(2.2, 3.2 * getGearVisualScale());
          ctx.stroke();
        }
        ctx.restore();

        // Gambar Badan Gear 3D (pisau berputar miring 3D + ketebalan ekstrusi + foto & frame LED RGB menyala)
        ctx.save();
        ctx.translate(gearProj.x, gearProj.y);
        ctx.scale(totalScale, totalScale);

        // 1) Ketebalan ekstrusi 3D di bawah bilah gear
        const gearThickness = Math.max(3.5, 5.5 * getGearVisualScale());
        ctx.save();
        ctx.translate(0, gearThickness);
        ctx.scale(1, ARENA_TILT_Y);
        ctx.rotate(gear.angle);
        drawMechanicalGear(ctx, geom, data.color, data.glowColor, data.spinDir, true);
        ctx.restore();

        // 2) Efek putaran high-RPM (motion blur ring + ghost afterimages + bilah gergaji + wind-slash vortex)
        ctx.save();
        ctx.scale(1, ARENA_TILT_Y);

        if (speedPreset.blurRingAlpha > 0) {
          const midBladeR = (geom.innerR + geom.outerR) * 0.5;
          const ringWidth = Math.max(3, geom.outerR - geom.innerR);
          ctx.save();
          ctx.globalAlpha = speedPreset.blurRingAlpha;
          ctx.beginPath();
          ctx.arc(0, 0, midBladeR, 0, Math.PI * 2);
          ctx.strokeStyle = data.color;
          ctx.lineWidth = ringWidth;
          ctx.stroke();

          ctx.globalAlpha = speedPreset.blurRingAlpha * 0.85;
          ctx.beginPath();
          ctx.arc(0, 0, geom.outerR - 0.8, 0, Math.PI * 2);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.0;
          ctx.stroke();
          ctx.restore();
        }

        if (speedPreset.afterimageCount > 0) {
          for (let gIdx = speedPreset.afterimageCount; gIdx >= 1; gIdx--) {
            const ghostOffset = -gIdx * 0.19 * (data.spinDir || 1);
            ctx.save();
            ctx.globalAlpha = gIdx === 1 ? 0.34 : 0.18;
            ctx.rotate(gear.angle + ghostOffset);
            drawMechanicalGear(ctx, geom, data.color, data.glowColor, data.spinDir, false);
            ctx.restore();
          }
        }

        ctx.save();
        ctx.rotate(gear.angle);
        drawMechanicalGear(ctx, geom, data.color, data.glowColor, data.spinDir, false);
        ctx.restore();

        if (speedPreset.vortexRadPerMs > 0) {
          const spinSign = data.spinDir || 1;
          const vortexPhase = nowFrameTs * speedPreset.vortexRadPerMs * spinSign + hashString(data.uniqueId);
          const slashR = geom.outerR + 2.4;
          const arcSpan = speedPreset.id === 'turbo' ? 1.15 : 0.78;
          ctx.save();
          ctx.lineCap = 'round';
          for (let sIdx = 0; sIdx < 2; sIdx++) {
            const baseA = vortexPhase + sIdx * Math.PI;
            const tailA = baseA - spinSign * arcSpan;
            const startA = spinSign > 0 ? tailA : baseA;
            const endA = spinSign > 0 ? baseA : tailA;

            ctx.beginPath();
            ctx.arc(0, 0, slashR, startA, endA);
            ctx.strokeStyle = data.glowColor;
            ctx.globalAlpha = speedPreset.id === 'turbo' ? 0.62 : 0.40;
            ctx.lineWidth = speedPreset.id === 'turbo' ? 3.8 : 2.6;
            ctx.stroke();

            const tipTailA = baseA - spinSign * (arcSpan * 0.42);
            const tipStart = spinSign > 0 ? tipTailA : baseA;
            const tipEnd = spinSign > 0 ? baseA : tipTailA;
            ctx.beginPath();
            ctx.arc(0, 0, slashR, tipStart, tipEnd);
            ctx.strokeStyle = '#ffffff';
            ctx.globalAlpha = speedPreset.id === 'turbo' ? 0.88 : 0.62;
            ctx.lineWidth = speedPreset.id === 'turbo' ? 2.0 : 1.5;
            ctx.stroke();
          }
          ctx.restore();
        }

        ctx.restore();

        // 3) Foto user + Frame Border Lampu LED Warna-Warni (tanpa gear.png) dengan kemiringan 3D elegan
        const avatarR = Math.max(8, data.currentRadius * 0.80);
        ctx.save();
        ctx.translate(0, -gearThickness * 0.55);
        ctx.scale(1, 0.84);

        // Foto profil bulat
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, avatarR, 0, Math.PI * 2);
        ctx.clip();

        const cachedImg = avatarCache[data.uniqueId];
        const hasAvatar = Boolean(
          cachedImg && !cachedImg._failed && cachedImg.complete && cachedImg.naturalWidth > 0
        );

        if (hasAvatar) {
          ctx.drawImage(cachedImg, -avatarR, -avatarR, avatarR * 2, avatarR * 2);
        } else {
          ctx.fillStyle = data.darkColor;
          ctx.fill();
        }
        ctx.restore();

        // Frame border LED RGB warna-warni berputar menyala mengelilingi foto
        drawRainbowLedAvatarRing(ctx, avatarR, nowFrameTs, data);

        // 4) Nilai point di tengah foto/gear
        ctx.save();
        const pointText = formatCompactPoints(data.likePoints);
        const digitScale = pointText.length >= 4 ? 0.82 : (pointText.length === 3 ? 0.92 : 1);
        const baseRatio = hasAvatar ? 0.38 : 0.56;
        const pointFontSize = Math.max(
          hasAvatar ? 8 : 9,
          Math.min(hasAvatar ? 18 : 24, Math.round(avatarR * baseRatio * digitScale))
        );
        const maxPointWidth = avatarR * (hasAvatar ? 1.15 : 1.45);

        ctx.font = `900 ${pointFontSize}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(2, pointFontSize * 0.22);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.92)';
        ctx.strokeText(pointText, 0, 1, maxPointWidth);
        ctx.fillStyle = data.likePoints <= 0 ? '#f87171' : (data.statusEffect !== 'normal' ? '#facc15' : '#ffffff');
        ctx.fillText(pointText, 0, 1, maxPointWidth);
        ctx.restore();

        ctx.restore(); // end LED avatar tilt

        // Badge hitung mundur eliminasi 0 poin
        if (zeroRemainRatio !== null) {
          const bFont = Math.max(8, Math.round(10 * getGearVisualScale()));
          const badgeY = -(avatarR * 0.95 + 10 * getGearVisualScale());
          ctx.font = `900 ${bFont}px Arial`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 2.6;
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.92)';
          const warnTxt = `⏳ ${zeroRemainSec}s`;
          ctx.strokeText(warnTxt, 0, badgeY);
          ctx.fillStyle = '#ff5252';
          ctx.fillText(warnTxt, 0, badgeY);
        }

        ctx.restore();
      });

      if (gearsToEliminate.length > 0) {
        gearsToEliminate.forEach(g => eliminateGear(g));
      }

      // 4. PARTICLES (PROYEKSI 3D DENGAN KETINGGIAN WZ & GRAVITASI)
      for (let i = particlesArray.length - 1; i >= 0; i--) {
        const p = particlesArray[i];
        p.x += p.vx;
        p.y += p.vy;
        p.wz = (p.wz || 0) + (p.vz || 0);
        p.vz = (p.vz || 0) - (isBattleEnded ? 0.10 : 0.22);
        if (p.wz < 0) {
          p.wz = 0;
          p.vz = Math.abs(p.vz) * 0.32;
        }
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particlesArray.splice(i, 1);
          continue;
        }

        const sp = projectWorldToScreen(p.x, p.y, p.wz);
        ctx.globalAlpha = p.alpha * 0.35;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, p.radius * 1.9 * sp.scale, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, p.radius * sp.scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 5. BULLETS (PROYEKSI 3D)
      if (bullets.length > 80) {
        bullets.splice(0, bullets.length - 80);
      }
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.vx;
        b.y += b.vy;
        b.life--;

        const bp = projectWorldToScreen(b.x, b.y, 12);
        ctx.globalAlpha = 0.32;
        ctx.beginPath();
        ctx.arc(bp.x, bp.y, 6 * bp.scale, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();

        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(bp.x, bp.y, 3 * bp.scale, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        let hit = false;
        for (let g of gearsArray) {
          if (!g || !g.gameData || g === b.owner || (g.gameData.dropAnim && !g.gameData.dropAnim.landed)) continue;
          const dx = g.position.x - b.x;
          const dy = g.position.y - b.y;
          const hitR = g.gameData.currentRadius + 4;
          if (dx * dx + dy * dy < hitR * hitR) {
            if (
              b.owner &&
              b.owner.gameData &&
              b.owner.gameData.likePoints >= g.gameData.likePoints &&
              !invincibleGears.has(g)
            ) {
              reduceOpponentLikes(g, 1);
              updateRankingBoard();
              createGiftExplosion(b.x, b.y, b.color);
            }
            hit = true;
            break;
          }
        }

        if (hit || b.life <= 0) {
          bullets.splice(i, 1);
        }
      }
      ctx.globalAlpha = 1;

      // 6. PLASMA BULLET PROJECTILES (3D PROJECTED)
      const shotVScale = Math.max(0.55, getGearVisualScale());
      for (let i = laserShots.length - 1; i >= 0; i--) {
        const shot = laserShots[i];
        shot.age++;

        const targetAlive = shot.target && gearsArray.includes(shot.target);
        if (targetAlive) {
          shot.targetX = shot.target.position.x;
          shot.targetY = shot.target.position.y;
        }

        const dx = shot.targetX - shot.x;
        const dy = shot.targetY - shot.y;
        const dist = Math.hypot(dx, dy);
        const hitRadius = targetAlive
          ? ((shot.target.gameData.currentRadius || 24) * 0.85 + 6 * shotVScale)
          : (12 * shotVScale);

        const desiredAngle = Math.atan2(dy, dx);
        let angleDiff = desiredAngle - shot.angle;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        const turnRate = Math.min(0.55, 0.2 + shot.age * 0.025);
        shot.angle += angleDiff * turnRate;

        shot.speed = Math.min(shot.speed * 1.035, (shot.isHeavy ? 23 : 20) * Math.max(0.75, Math.min(1.25, shotVScale)));
        shot.vx = Math.cos(shot.angle) * shot.speed;
        shot.vy = Math.sin(shot.angle) * shot.speed;

        if (dist <= hitRadius + shot.speed * 0.75 || shot.age >= shot.maxLife) {
          const hitX = targetAlive ? (shot.targetX - (dx / Math.max(1, dist)) * (shot.target.gameData.currentRadius || 20) * 0.55) : shot.x;
          const hitY = targetAlive ? (shot.targetY - (dy / Math.max(1, dist)) * (shot.target.gameData.currentRadius || 20) * 0.55) : shot.y;

          if (targetAlive && shot.age < shot.maxLife) {
            reduceOpponentLikes(shot.target, shot.damage);
            const pushMag = shot.isHeavy ? 0.011 : 0.0065;
            Body.applyForce(shot.target, shot.target.position, {
              x: Math.cos(shot.angle) * pushMag,
              y: Math.sin(shot.angle) * pushMag
            });
            updateRankingBoard();
          }

          spawnShotImpact(hitX, hitY, shot.color, shot.isHeavy, false);
          laserShots.splice(i, 1);
          continue;
        }

        shot.x += shot.vx;
        shot.y += shot.vy;
        shot.trail.push({ x: shot.x, y: shot.y });
        if (shot.trail.length > (shot.isHeavy ? 11 : 9)) {
          shot.trail.shift();
        }

        if (shot.age % 2 === 0 || shot.isHeavy) {
          const perpX = -Math.sin(shot.angle);
          const perpY = Math.cos(shot.angle);
          const jitter = (Math.random() - 0.5) * 4.5 * shotVScale;
          shot.sparks.push({
            x: shot.x - Math.cos(shot.angle) * 5 * shotVScale + perpX * jitter,
            y: shot.y - Math.sin(shot.angle) * 5 * shotVScale + perpY * jitter,
            vx: -shot.vx * 0.14 + (Math.random() - 0.5) * 1.4,
            vy: -shot.vy * 0.14 + (Math.random() - 0.5) * 1.4,
            life: 8,
            maxLife: 8,
            size: (1.2 + Math.random() * 1.5) * shotVScale
          });
        }

        ctx.save();
        const tLen = shot.trail.length;
        const projHead = projectWorldToScreen(shot.x, shot.y, 14);
        let screenAngle = shot.angle;
        if (tLen >= 2) {
          ctx.lineCap = 'round';
          for (let t = 1; t < tLen; t++) {
            const frac = t / (tLen - 1);
            const p0 = projectWorldToScreen(shot.trail[t - 1].x, shot.trail[t - 1].y, 14);
            const p1 = projectWorldToScreen(shot.trail[t].x, shot.trail[t].y, 14);
            if (t === tLen - 1) {
              screenAngle = Math.atan2(p1.y - p0.y, p1.x - p0.x);
            }

            ctx.beginPath();
            ctx.strokeStyle = shot.color;
            ctx.globalAlpha = frac * frac * 0.34;
            ctx.lineWidth = (shot.isHeavy ? 15 : 11) * frac * shotVScale * p1.scale;
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();

            ctx.beginPath();
            ctx.strokeStyle = shot.color;
            ctx.globalAlpha = frac * 0.82;
            ctx.lineWidth = (shot.isHeavy ? 6.5 : 4.8) * frac * shotVScale * p1.scale;
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();

            ctx.beginPath();
            ctx.strokeStyle = '#ffffff';
            ctx.globalAlpha = frac * 0.9;
            ctx.lineWidth = (shot.isHeavy ? 2.6 : 1.9) * frac * shotVScale * p1.scale;
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
        }

        for (let s = shot.sparks.length - 1; s >= 0; s--) {
          const sp = shot.sparks[s];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.life--;
          if (sp.life <= 0) {
            shot.sparks.splice(s, 1);
            continue;
          }
          const spAlpha = sp.life / sp.maxLife;
          const spProj = projectWorldToScreen(sp.x, sp.y, 14);
          ctx.beginPath();
          ctx.globalAlpha = spAlpha * 0.9;
          ctx.fillStyle = s % 2 === 0 ? '#fde047' : '#ffffff';
          ctx.arc(spProj.x, spProj.y, sp.size * spAlpha * spProj.scale, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.translate(projHead.x, projHead.y);
        ctx.rotate(screenAngle);

        const headLen = (shot.isHeavy ? 15 : 11.5) * shotVScale * projHead.scale;
        const headW = (shot.isHeavy ? 5.2 : 3.9) * shotVScale * projHead.scale;

        ctx.beginPath();
        ctx.fillStyle = shot.color;
        ctx.globalAlpha = 0.28;
        ctx.ellipse(-headLen * 0.1, 0, headLen * 1.15, headW * 2.1, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.globalAlpha = 0.96;
        ctx.fillStyle = shot.color;
        ctx.moveTo(headLen, 0);
        ctx.quadraticCurveTo(headLen * 0.2, -headW * 1.25, -headLen * 0.75, -headW * 0.65);
        ctx.lineTo(-headLen * 1.05, 0);
        ctx.lineTo(-headLen * 0.75, headW * 0.65);
        ctx.quadraticCurveTo(headLen * 0.2, headW * 1.25, headLen, 0);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.globalAlpha = 1.0;
        ctx.fillStyle = '#ffffff';
        ctx.moveTo(headLen * 0.82, 0);
        ctx.quadraticCurveTo(headLen * 0.18, -headW * 0.62, -headLen * 0.45, -headW * 0.28);
        ctx.lineTo(-headLen * 0.65, 0);
        ctx.lineTo(-headLen * 0.45, headW * 0.28);
        ctx.quadraticCurveTo(headLen * 0.18, headW * 0.62, headLen * 0.82, 0);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      }

      // 7. MUZZLE FLASH & IMPACT EXPLOSION BURSTS (3D PROJECTED)
      for (let i = shotImpacts.length - 1; i >= 0; i--) {
        const imp = shotImpacts[i];
        const progress = 1 - (imp.life / imp.maxLife);
        const alpha = Math.max(0, imp.life / imp.maxLife);
        const impProj = projectWorldToScreen(imp.x, imp.y, 14);

        ctx.save();
        const ringR = Math.max(2, imp.maxRingR * (0.25 + 0.75 * Math.pow(progress, 0.7)) * impProj.scale);
        ctx.beginPath();
        ctx.strokeStyle = imp.color;
        ctx.globalAlpha = alpha * (imp.isMuzzle ? 0.55 : 0.85);
        ctx.lineWidth = (imp.isMuzzle ? 2 : (imp.isHeavy ? 4.2 : 3)) * alpha * shotVScale * impProj.scale;
        ctx.arc(impProj.x, impProj.y, ringR, 0, Math.PI * 2);
        ctx.stroke();

        if (progress < 0.55) {
          const flareAlpha = (1 - progress / 0.55) * 0.95;
          const flareLen = (imp.isMuzzle ? 10 : (imp.isHeavy ? 20 : 14)) * (1 - progress * 0.4) * shotVScale * impProj.scale;
          ctx.save();
          ctx.translate(impProj.x, impProj.y);
          ctx.globalAlpha = flareAlpha;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          for (let p = 0; p < 8; p++) {
            const rad = (p % 2 === 0) ? flareLen : flareLen * 0.24;
            const ang = (Math.PI / 4) * p;
            const px = Math.cos(ang) * rad;
            const py = Math.sin(ang) * rad;
            if (p === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        for (let s = 0; s < imp.sparks.length; s++) {
          const sp = imp.sparks[s];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vx *= 0.88;
          sp.vy *= 0.88;
          const spP = projectWorldToScreen(sp.x, sp.y, 14);
          const spTail = projectWorldToScreen(sp.x - sp.vx * 2.1, sp.y - sp.vy * 2.1, 14);
          ctx.beginPath();
          ctx.strokeStyle = sp.color;
          ctx.globalAlpha = alpha * 0.95;
          ctx.lineWidth = Math.max(1, sp.size * alpha * spP.scale);
          ctx.lineCap = 'round';
          ctx.moveTo(spP.x, spP.y);
          ctx.lineTo(spTail.x, spTail.y);
          ctx.stroke();
        }

        ctx.restore();
        imp.life--;
        if (imp.life <= 0) {
          shotImpacts.splice(i, 1);
        }
      }

      // 8. METEOR SHOWER 3D (TARGET RETICLE DI LANTAI + BOLA API JATUH DARI LANGIT + LEDAKAN KRATER)
      for (let i = meteorStrikes.length - 1; i >= 0; i--) {
        const m = meteorStrikes[i];
        m.progress = Math.min(1, m.progress + m.speed);
        const curX = m.sx + (m.tx - m.sx) * m.progress;
        const curY = m.sy + (m.ty - m.sy) * m.progress;
        const curZ = m.sz * (1 - m.progress * m.progress);

        m.trail.push({ x: curX, y: curY, z: curZ });
        if (m.trail.length > 10) m.trail.shift();

        // Gambar target reticle berdenyut di lantai arena 3D
        const targetFloor = projectWorldToScreen(m.tx, m.ty, 1);
        const pulse = 0.65 + 0.35 * Math.sin(nowFrameTs * 0.02);
        const retR = m.splashRadius * (0.45 + 0.55 * m.progress) * targetFloor.scale;
        ctx.save();
        ctx.globalAlpha = (0.35 + 0.55 * m.progress) * pulse;
        ctx.beginPath();
        ctx.ellipse(targetFloor.x, targetFloor.y, retR, retR * ARENA_TILT_Y, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 61, 0, 0.22)';
        ctx.fill();
        ctx.strokeStyle = '#ff6d00';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Bayangan meteor di lantai makin gelap saat mendekat
        const shR = m.radius * (0.65 + 0.6 * m.progress) * targetFloor.scale;
        ctx.globalAlpha = 0.16 + 0.45 * m.progress;
        ctx.beginPath();
        ctx.ellipse(targetFloor.x, targetFloor.y, shR, shR * ARENA_TILT_Y, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#000000';
        ctx.fill();
        ctx.restore();

        // Ekor komet api meteor di udara 3D
        ctx.save();
        ctx.lineCap = 'round';
        for (let t = 1; t < m.trail.length; t++) {
          const frac = t / (m.trail.length - 1);
          const tp0 = projectWorldToScreen(m.trail[t - 1].x, m.trail[t - 1].y, m.trail[t - 1].z);
          const tp1 = projectWorldToScreen(m.trail[t].x, m.trail[t].y, m.trail[t].z);
          ctx.beginPath();
          ctx.globalAlpha = frac * 0.45;
          ctx.strokeStyle = '#ff3d00';
          ctx.lineWidth = m.radius * 2.1 * frac * tp1.scale;
          ctx.moveTo(tp0.x, tp0.y);
          ctx.lineTo(tp1.x, tp1.y);
          ctx.stroke();

          ctx.beginPath();
          ctx.globalAlpha = frac * 0.92;
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = m.radius * 0.9 * frac * tp1.scale;
          ctx.moveTo(tp0.x, tp0.y);
          ctx.lineTo(tp1.x, tp1.y);
          ctx.stroke();
        }

        // Kepala batu magma meteor bercahaya
        const mp = projectWorldToScreen(curX, curY, curZ);
        const rHead = m.radius * mp.scale;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(mp.x, mp.y, rHead * 1.65, 0, Math.PI * 2);
        ctx.fillStyle = '#ff6d00';
        ctx.fill();

        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(mp.x, mp.y, rHead, 0, Math.PI * 2);
        ctx.fillStyle = '#451a03';
        ctx.fill();
        ctx.strokeStyle = '#ffab00';
        ctx.lineWidth = Math.max(2, rHead * 0.28);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(mp.x - rHead * 0.2, mp.y + rHead * 0.15, rHead * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = '#fef08a';
        ctx.fill();
        ctx.restore();

        if (m.progress >= 1) {
          // Hantaman Meteor!
          playMeteorImpactSound();
          screenShake = Math.max(screenShake, 12 * m.scale);
          skyFlashColor = 'rgba(255, 138, 0, 1)';
          lightningSkyFlash = Math.max(lightningSkyFlash, 0.18);

          rocketExplosions.push({
            x: m.tx,
            y: m.ty,
            wz: 10,
            life: 28,
            maxLife: 28,
            maxRadius: m.splashRadius * 1.15
          });

          const mColors = ['#ffffff', '#fde047', '#ff9100', '#ff3d00'];
          for (let sp = 0; sp < 18; sp++) {
            const ang = (Math.PI * 2 / 18) * sp + Math.random() * 0.3;
            const spd = (2.4 + Math.random() * 5.2) * m.scale;
            particlesArray.push({
              x: m.tx,
              y: m.ty,
              wz: 12,
              vz: 3.5 + Math.random() * 5.2,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              radius: (2.4 + Math.random() * 3.2) * m.scale,
              color: mColors[sp % mColors.length],
              alpha: 1,
              decay: 0.025 + Math.random() * 0.02
            });
          }

          gearsArray.forEach(other => {
            if (!other || !other.gameData || other === m.attacker) return;
            const d = Math.hypot(other.position.x - m.tx, other.position.y - m.ty);
            if (d <= m.splashRadius + (other.gameData.currentRadius || 20)) {
              if (!invincibleGears.has(other)) {
                reduceOpponentLikes(other, m.damage);
                if (m.damage > 0) {
                  addFloatingText(other.position.x, other.position.y, `-${m.damage}`, '#ff9100', 17, 38);
                }
              }
              const kAng = Math.atan2(other.position.y - m.ty, other.position.x - m.tx);
              Body.setVelocity(other, { x: Math.cos(kAng) * 8.4, y: Math.sin(kAng) * 8.4 });
            }
          });
          updateRankingBoard();
          meteorStrikes.splice(i, 1);
        }
      }

      // 9. LORD STORM (BADAI SIKLON UNGU-CYAN 3D + SAMBARAN PETIR KE LAWAN)
      for (let i = lordStorms.length - 1; i >= 0; i--) {
        const st = lordStorms[i];
        if (nowFrameTs >= st.endTime || isBattleEnded) {
          lordStorms.splice(i, 1);
          continue;
        }

        // Gerak menyapu halus di dalam arena lingkaran (mendekati musuh terdekat + orbit)
        const nearest = findNearestEnemy(st.attacker);
        st.orbitAngle += 0.045;
        st.spin += 0.24;
        if (nearest) {
          const toX = nearest.position.x - st.x;
          const toY = nearest.position.y - st.y;
          const d = Math.max(1, Math.hypot(toX, toY));
          st.vx = st.vx * 0.94 + ((toX / d) * 2.6 + Math.cos(st.orbitAngle) * 1.4) * 0.06;
          st.vy = st.vy * 0.94 + ((toY / d) * 2.6 + Math.sin(st.orbitAngle) * 1.4) * 0.06;
        } else {
          st.vx = Math.cos(st.orbitAngle) * 2.4;
          st.vy = Math.sin(st.orbitAngle) * 2.4;
        }
        st.x += st.vx;
        st.y += st.vy;

        const dArena = Math.hypot(st.x - arena.cx, st.y - arena.cy);
        if (dArena > arena.r * 0.78) {
          const s = (arena.r * 0.78) / Math.max(1, dArena);
          st.x = arena.cx + (st.x - arena.cx) * s;
          st.y = arena.cy + (st.y - arena.cy) * s;
        }

        // Damage periodik & tarikan pusaran angin + kilatan petir ke lawan di sekitar
        if (nowFrameTs >= st.nextTickAt) {
          st.nextTickAt = nowFrameTs + 420;
          let hitAny = false;
          gearsArray.forEach(other => {
            if (!other || !other.gameData || other === st.attacker) return;
            const dx = other.position.x - st.x;
            const dy = other.position.y - st.y;
            const dist = Math.hypot(dx, dy);
            if (dist <= st.reach + (other.gameData.currentRadius || 20) * 1.15) {
              hitAny = true;
              if (!invincibleGears.has(other)) {
                reduceOpponentLikes(other, st.damage);
                if (st.damage > 0) {
                  addFloatingText(other.position.x, other.position.y, `-${st.damage}`, '#c084fc', 16, 36);
                }
              }
              // Gaya pusaran tangensial + sedikit tarikan ke pusat badai
              const ang = Math.atan2(dy, dx) + 1.1;
              Body.setVelocity(other, { x: Math.cos(ang) * 7.2, y: Math.sin(ang) * 7.2 });
              if (Math.random() < 0.75) {
                lightningEffects.push(
                  createRealisticLightningBolt(other.position.x, other.position.y, st.funnelHeight, 10, {
                    outer: '#a855f7',
                    mid: '#c084fc',
                    core: '#f5d0fe'
                  })
                );
              }
            }
          });
          if (hitAny) {
            screenShake = Math.max(screenShake, 5 * st.scale);
            updateRankingBoard();
          }
        }

        // Render corong tornado 3D bertumpuk dari lantai hingga langit
        const remainAlpha = Math.min(1, (st.endTime - nowFrameTs) / 600);
        const layers = 9;
        ctx.save();
        for (let l = 0; l < layers; l++) {
          const frac = l / (layers - 1);
          const wz = frac * st.funnelHeight;
          const swayX = Math.sin(st.spin * 0.55 + frac * 3.4) * (8 + frac * 14) * st.scale;
          const swayY = Math.cos(st.spin * 0.45 + frac * 2.8) * (4 + frac * 7) * st.scale;
          const lp = projectWorldToScreen(st.x + swayX, st.y + swayY, wz);
          const ringR = (14 + frac * 42) * st.scale * lp.scale;

          ctx.globalAlpha = remainAlpha * (0.28 + (1 - frac) * 0.25);
          ctx.beginPath();
          ctx.ellipse(lp.x, lp.y, ringR, ringR * ARENA_TILT_Y, 0, 0, Math.PI * 2);
          ctx.strokeStyle = l % 2 === 0 ? '#a855f7' : '#38bdf8';
          ctx.lineWidth = Math.max(2, (6 - frac * 2) * st.scale * lp.scale);
          ctx.stroke();

          // Garis pusaran cepat di sekeliling cincin badai
          const arcStart = st.spin + l * 0.9;
          ctx.globalAlpha = remainAlpha * 0.78;
          ctx.beginPath();
          ctx.ellipse(lp.x, lp.y, ringR * 0.94, ringR * 0.94 * ARENA_TILT_Y, 0, arcStart, arcStart + 1.9);
          ctx.strokeStyle = l % 2 === 0 ? '#f0abfc' : '#bae6fd';
          ctx.lineWidth = Math.max(1.4, 2.5 * lp.scale);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 10. KILATAN LANGIT TIPIS SAAT PETIR / METEOR / LORD STORM
      if (lightningSkyFlash > 0.01) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.32, lightningSkyFlash);
        ctx.fillStyle = skyFlashColor;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
        lightningSkyFlash *= 0.72;
      } else {
        lightningSkyFlash = 0;
      }

      // 11. REALISTIC 3D BRANCHING LIGHTNING
      for (let i = lightningEffects.length - 1; i >= 0; i--) {
        const bolt = lightningEffects[i];
        const flicker = (bolt.life % 3 === 0) ? 0.62 : 1.0;
        const alpha = Math.max(0, bolt.alpha * flicker);

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (bolt.branches && bolt.branches.length > 0) {
          bolt.branches.forEach(br => {
            if (!br.points || br.points.length < 2) return;
            const isPrimary = br.level === 1;
            ctx.beginPath();
            for (let p = 0; p < br.points.length; p++) {
              const sp = projectWorldToScreen(br.points[p].x, br.points[p].y, br.points[p].z || 0);
              if (p === 0) ctx.moveTo(sp.x, sp.y);
              else ctx.lineTo(sp.x, sp.y);
            }
            ctx.globalAlpha = alpha * (isPrimary ? 0.32 : 0.22);
            ctx.strokeStyle = bolt.midColor || '#38bdf8';
            ctx.lineWidth = isPrimary ? 6.5 : 3.5;
            ctx.stroke();

            ctx.globalAlpha = alpha * (isPrimary ? 0.85 : 0.65);
            ctx.strokeStyle = bolt.coreColor || '#e0f2fe';
            ctx.lineWidth = isPrimary ? 1.8 : 1.0;
            ctx.stroke();
          });
        }

        ctx.beginPath();
        for (let p = 0; p < bolt.points.length; p++) {
          const sp = projectWorldToScreen(bolt.points[p].x, bolt.points[p].y, bolt.points[p].z || 0);
          if (p === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        }

        ctx.globalAlpha = alpha * 0.24;
        ctx.strokeStyle = bolt.outerColor || '#60a5fa';
        ctx.lineWidth = 17;
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.7;
        ctx.strokeStyle = bolt.midColor || '#38bdf8';
        ctx.lineWidth = 6.2;
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        const lastPt = bolt.points[bolt.points.length - 1];
        const lastProj = projectWorldToScreen(lastPt.x, lastPt.y, lastPt.z || 8);
        const impactR = (14 + (bolt.maxLife - bolt.life) * 1.4) * lastProj.scale;
        ctx.globalAlpha = alpha * 0.35;
        ctx.beginPath();
        ctx.ellipse(lastProj.x, lastProj.y, impactR + 8, (impactR + 8) * ARENA_TILT_Y, 0, 0, Math.PI * 2);
        ctx.fillStyle = bolt.midColor || '#38bdf8';
        ctx.fill();

        ctx.globalAlpha = alpha * 0.85;
        ctx.beginPath();
        ctx.arc(lastProj.x, lastProj.y, (10 + Math.random() * 5) * lastProj.scale, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        ctx.restore();

        bolt.life--;
        bolt.alpha = Math.max(0, bolt.life / bolt.maxLife);
        if (bolt.life <= 0) {
          lightningEffects.splice(i, 1);
        }
      }

      // 12. ROKET HOMING MELENGKUNG 3D
      for (let i = rocketsArray.length - 1; i >= 0; i--) {
        const r = rocketsArray[i];
        let exploded = false;
        let prevX = r.x, prevY = r.y, prevZ = r.z || 14;

        if (r.phase === 'arc') {
          r.t = Math.min(1, r.t + r.tSpeed);
          const u = 1 - r.t;
          const u2 = u * u;
          const u3 = u2 * u;
          const t2 = r.t * r.t;
          const t3 = t2 * r.t;

          r.x = u3 * r.p0.x + 3 * u2 * r.t * r.p1.x + 3 * u * t2 * r.p2.x + t3 * r.p3.x;
          r.y = u3 * r.p0.y + 3 * u2 * r.t * r.p1.y + 3 * u * t2 * r.p2.y + t3 * r.p3.y;
          r.z = u3 * r.p0.z + 3 * u2 * r.t * r.p1.z + 3 * u * t2 * r.p2.z + t3 * r.p3.z;

          if (r.t >= 1) {
            r.phase = 'homing';
            const freshTarget = pickRocketTarget(r.attacker);
            if (freshTarget) r.targetGear = freshTarget;
          }
        } else {
          r.homingFrames++;
          if (!r.targetGear || !gearsArray.includes(r.targetGear)) {
            r.targetGear = pickRocketTarget(r.attacker);
          }

          const destX = r.targetGear ? r.targetGear.position.x : r.fallbackTarget.x;
          const destY = r.targetGear ? r.targetGear.position.y : r.fallbackTarget.y;
          const destZ = 14;
          const toX = destX - r.x;
          const toY = destY - r.y;
          const toZ = destZ - (r.z || 14);
          const dist2d = Math.hypot(toX, toY);
          const dist3d = Math.hypot(toX, toY, toZ);

          const desiredAngle = Math.atan2(toY, toX);
          let diff = desiredAngle - r.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;

          const turnRate = dist2d < 90 * r.scale ? 0.3 : 0.18;
          r.angle += Math.max(-turnRate, Math.min(turnRate, diff));
          r.speed = Math.min(r.maxSpeed, r.speed + 0.26 * Math.max(0.65, r.scale));

          r.vx = Math.cos(r.angle) * r.speed;
          r.vy = Math.sin(r.angle) * r.speed;
          r.x += r.vx;
          r.y += r.vy;
          r.z = (r.z || 14) + toZ * 0.16;

          const hitRadius = r.targetGear && r.targetGear.gameData
            ? Math.max(18 * r.scale, r.targetGear.gameData.currentRadius + 10 * r.scale)
            : 16 * r.scale;

          if ((dist2d <= hitRadius && Math.abs(r.z - destZ) < 42) || dist3d <= hitRadius || r.homingFrames > 140) {
            detonateRocket(r, r.targetGear);
            rocketsArray.splice(i, 1);
            exploded = true;
          }
        }

        if (!exploded) {
          r.trailTick++;
          if (r.trailTick % 2 === 0) {
            particlesArray.push({
              x: r.x + (Math.random() - 0.5) * 3 * r.scale,
              y: r.y + (Math.random() - 0.5) * 3 * r.scale,
              wz: r.z || 14,
              vz: 0.4 + Math.random() * 0.6,
              vx: (Math.random() - 0.5) * 0.7,
              vy: (Math.random() - 0.5) * 0.7,
              radius: (2.0 + Math.random() * 2.2) * Math.max(0.6, r.scale),
              color: Math.random() < 0.55 ? '#ff9100' : (Math.random() < 0.5 ? '#fde047' : '#cbd5e1'),
              alpha: 0.82,
              decay: 0.048
            });
            if (particlesArray.length > 130) {
              particlesArray.splice(0, particlesArray.length - 130);
            }
          }

          // Bayangan roket di lantai
          const rFloor = projectWorldToScreen(r.x, r.y, 0);
          ctx.save();
          ctx.globalAlpha = 0.25;
          ctx.fillStyle = '#000000';
          ctx.beginPath();
          ctx.ellipse(rFloor.x, rFloor.y, 7 * r.scale * rFloor.scale, 4 * r.scale * rFloor.scale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          const pPrev = projectWorldToScreen(prevX, prevY, prevZ);
          const pNow = projectWorldToScreen(r.x, r.y, r.z || 14);
          const screenAng = Math.hypot(pNow.x - pPrev.x, pNow.y - pPrev.y) > 0.2
            ? Math.atan2(pNow.y - pPrev.y, pNow.x - pPrev.x)
            : r.angle;
          drawRocket(ctx, {
            x: pNow.x,
            y: pNow.y,
            angle: screenAng,
            scale: r.scale * pNow.scale
          });
        }
      }

      // 13. EFEK LEDAKAN ROKET & METEOR (FIREBALL + SHOCKWAVE RING 3D)
      for (let i = rocketExplosions.length - 1; i >= 0; i--) {
        const exp = rocketExplosions[i];
        const progress = 1 - (exp.life / exp.maxLife);
        const alpha = Math.max(0, exp.life / exp.maxLife);
        const ep = projectWorldToScreen(exp.x, exp.y, exp.wz || 10);
        const ringR = exp.maxRadius * (0.28 + progress * 0.92) * ep.scale;

        ctx.save();
        ctx.globalAlpha = alpha * 0.45;
        ctx.beginPath();
        ctx.arc(ep.x, ep.y, ringR, 0, Math.PI * 2);
        ctx.fillStyle = '#ff3d00';
        ctx.fill();

        ctx.globalAlpha = alpha * 0.72;
        ctx.beginPath();
        ctx.arc(ep.x, ep.y, ringR * 0.62, 0, Math.PI * 2);
        ctx.fillStyle = '#ffca28';
        ctx.fill();

        if (progress < 0.45) {
          ctx.globalAlpha = (1 - progress / 0.45) * 0.95;
          ctx.beginPath();
          ctx.arc(ep.x, ep.y, ringR * 0.36, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
        }

        ctx.globalAlpha = alpha * 0.85;
        ctx.beginPath();
        ctx.ellipse(ep.x, ep.y, ringR * 1.15, ringR * 1.15 * ARENA_TILT_Y, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = Math.max(1.5, 4.5 * alpha * ep.scale);
        ctx.stroke();
        ctx.restore();

        exp.life--;
        if (exp.life <= 0) {
          rocketExplosions.splice(i, 1);
        }
      }

      // 14. TEKS DAMAGE MELAYANG (-200 / KO!) PROYEKSI 3D
      for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.wz = (ft.wz || 28) + (ft.vz || 1.4);
        ft.life--;
        const alpha = Math.max(0, Math.min(1, ft.life / (ft.maxLife * 0.65)));
        const fp = projectWorldToScreen(ft.x, ft.y, ft.wz);

        ctx.save();
        ctx.globalAlpha = alpha;
        const fontPx = Math.max(9, Math.round(ft.size * fp.scale));
        ctx.font = `900 ${fontPx}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(2.4, fontPx * 0.22);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.92)';
        ctx.strokeText(ft.text, fp.x, fp.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, fp.x, fp.y);
        ctx.restore();

        if (ft.life <= 0) {
          floatingTexts.splice(i, 1);
        }
      }

        } finally {
          ctx.restore();
        }
      } catch (err) {
        drawFrameErrorCount++;
        if (drawFrameErrorCount <= 5) {
          console.error('[GearWars] drawFrame error:', err);
        }
      }
    }

    // =========================
    // UNIFIED EVENT HANDLERS (SOCKET.IO + ANDROID BRIDGE)
    // =========================
    const _gwRecentEvents = new Map();
    function isGearWarsDuplicate(key, windowMs) {
      const now = Date.now();
      const prev = _gwRecentEvents.get(key);
      if (prev && (now - prev) < windowMs) return true;
      _gwRecentEvents.set(key, now);
      if (_gwRecentEvents.size > 200) {
        const oldest = _gwRecentEvents.keys().next().value;
        _gwRecentEvents.delete(oldest);
      }
      return false;
    }

    function extractGearAvatar(data) {
      if (!data) return '';
      return data.profilePic || data.profilePictureUrl || data.userAvatar || data.avatarUrl || (data.user && (data.user.profilePictureUrl || data.user.profilePic)) || '';
    }

    function handleMemberEvent(data) {
      if (!data || isBattleEnded) return;
      const uid = data.uniqueId || data.username || data.nickname;
      const nick = data.nickname || data.uniqueId || data.username;
      if (!uid) return;
      const picUrl = extractGearAvatar(data);
      const existing = findGearByIdentity(uid, nick);
      if (!existing) {
        spawnGear(uid, nick, false, picUrl);
      } else if (picUrl) {
        loadAvatarIfNeeded(existing.gameData.uniqueId, existing.gameData.nickname, picUrl);
      }
    }

    function handleChatEvent(data) {
      if (!data || isBattleEnded) return;
      const uid = data.uniqueId || data.username || data.nickname;
      const nick = data.nickname || data.uniqueId || data.username;
      if (!uid) return;
      const msg = String(data.comment || data.message || data.text || '').toLowerCase().trim();
      if (isGearWarsDuplicate(`chat:${uid}:${msg}`, 1200)) return;

      const gear = spawnGear(uid, nick, false, extractGearAvatar(data));
      if (!gear) return;

      executeGearCommand(gear, msg);
    }

    function handleLikeEvent(data) {
      if (!data || isBattleEnded) return;
      const uid = data.uniqueId || data.username || data.nickname;
      const nick = data.nickname || data.uniqueId || data.username;
      if (!uid) return;

      const clickCount = Number(data.likeCount || data.count || 1) || 1;
      if (isGearWarsDuplicate(`like:${uid}:${clickCount}`, 700)) return;
      handleLikeInteraction(uid, clickCount * 2, nick, extractGearAvatar(data));
    }

    function handleGiftEvent(data) {
      if (!data || isBattleEnded) return;
      if (data.giftType === 1 && data.repeatEnd === false) return;
      const uid = data.uniqueId || data.username || data.nickname;
      const nick = data.nickname || data.uniqueId || data.username;
      if (!uid) return;

      const repeatCount = Math.max(1, Number(data.repeatCount ?? data.giftCount ?? data.count ?? 1) || 1);
      const rawUnitCoins = Math.max(0, Number(data.coinCount ?? data.diamondCount ?? data.diamonds ?? data.coins ?? 0) || 0);
      const explicitTotal = Number(data.totalDiamonds ?? data.totalCoins ?? 0) || 0;
      const koin = explicitTotal > 0 ? explicitTotal : (rawUnitCoins > 0 ? rawUnitCoins * repeatCount : 0);
      const namaGift = data.giftName || data.gift || '';
      if (isGearWarsDuplicate(`gift:${uid}:${namaGift}:${repeatCount}:${koin}`, 1200)) return;
      const effectiveGiftName = (repeatCount > 1 && namaGift && !/\b\d+\s*x\b|\bx\s*\d+\b/i.test(namaGift))
        ? `${namaGift} ${repeatCount}x`
        : namaGift;
      const bonusPts = Math.round(koin * POINTS_PER_DIAMOND);
      const teksNotif = koin > 0
        ? `${repeatCount > 1 ? `${repeatCount}x ` : ''}${namaGift || 'Gift'} • ${koin} 💎 (+${formatCompactPoints(bonusPts)} Poin)`
        : (effectiveGiftName || 'Gift');

      const picUrl = extractGearAvatar(data);
      showNotification('gift', nick, teksNotif, picUrl, uid);
      applyGiftEffect(uid, effectiveGiftName, koin, nick, picUrl);
    }

    // Bridge dipanggil oleh Android FloatingChatService jika tersedia
    window.triggerSocketEvent = function(type, rawData) {
      try {
        const parsed = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
        if (type === 'member' || type === 'viewer-join' || type === 'join') {
          handleMemberEvent(parsed);
        } else if (type === 'chat' || type === 'comment') {
          handleChatEvent(parsed);
        } else if (type === 'like') {
          handleLikeEvent(parsed);
        } else if (type === 'gift') {
          handleGiftEvent(parsed);
        }
      } catch (err) {
        console.warn('triggerSocketEvent parse error:', err);
      }
    };

    // =========================
    // SOCKET.IO CONNECTION
    // =========================
    const urlParams = new URLSearchParams(window.location.search);
    const ROOM = (urlParams.get('room') || localStorage.getItem('room') || '').replace(/^@+/, '').trim();
    const IS_ANDROID_LOCAL = window.location.protocol === 'file:' || window.location.hostname === 'appassets.androidplatform.net';
    const SERVER_HOST =
      urlParams.get('server') ||
      atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=');

    const statusDot = document.getElementById('statusDot');
    const statusTxt = document.getElementById('statusTxt');

    if (typeof io === 'function') {
      try {
        const socket = io(SERVER_HOST, {
          query: { room: ROOM },
          transports: ['websocket', 'polling'],
          reconnection: true
        });

        socket.on('connect', () => {
          if (ROOM) {
            socket.emit('join-room', { room: ROOM });
          }
          statusDot.className = 'status-dot connected';
          statusTxt.innerText = ROOM ? `Live: @${ROOM}` : 'Connected';
          statusTxt.style.color = '#00ff88';
        });

        socket.on('disconnect', () => {
          statusDot.className = 'status-dot';
          statusTxt.innerText = 'Simulasi Mode';
          statusTxt.style.color = '#cbd5e1';
        });

        socket.on('member', handleMemberEvent);
        socket.on('viewer-join', handleMemberEvent);
        socket.on('join', handleMemberEvent);
        socket.on('chat', handleChatEvent);
        socket.on('comment', handleChatEvent);
        socket.on('like', handleLikeEvent);
        socket.on('gift', handleGiftEvent);
      } catch (e) {
        console.warn('Socket init skipped:', e);
      }
    }

    // =========================
    // SIMULATION CONTROLS (FREE BATTLE)
    // =========================
    let simIndex = 1;
    let simulationUser = null;
    let autoLikeInterval = null;
    let currentAutoLikeUser = null;
    let autoLikeSwitchTime = 0;

    function testAutoJoinSimulation() {
      if (isBattleEnded) return;
      const mockName = `Player_${simIndex++}`;
      spawnGear(mockName, mockName, false, '');
      simulationUser = mockName;
    }

    function simulateLike() {
      if (isBattleEnded) return;
      if (gearsArray.length === 0) {
        testAutoJoinSimulation();
      }
      const randomGear = gearsArray[Math.floor(Math.random() * gearsArray.length)];
      if (!randomGear) return;
      handleLikeInteraction(randomGear.gameData.uniqueId, 15, randomGear.gameData.nickname);
    }

    function toggleAutoLike() {
      if (autoLikeInterval) return;
      autoLikeInterval = setInterval(() => {
        if (isBattleEnded) return;
        if (gearsArray.length < 3) {
          testAutoJoinSimulation();
          return;
        }
        const now = Date.now();
        if (!currentAutoLikeUser || !gearsArray.includes(currentAutoLikeUser) || now > autoLikeSwitchTime) {
          currentAutoLikeUser = gearsArray[Math.floor(Math.random() * gearsArray.length)];
          autoLikeSwitchTime = now + 4500;
        }
        if (currentAutoLikeUser) {
          handleLikeInteraction(
            currentAutoLikeUser.gameData.uniqueId,
            10,
            currentAutoLikeUser.gameData.nickname
          );
        }
      }, 650);
    }

    function stopAutoLike() {
      clearInterval(autoLikeInterval);
      autoLikeInterval = null;
      currentAutoLikeUser = null;
    }

    function testGiftSimulation(giftType, coins) {
      // Langsung tutup panel pengaturan agar efek gift terlihat penuh di arena
      const simPanel = document.getElementById('simPanel');
      if (simPanel) simPanel.classList.add('hidden');

      if (isBattleEnded) return;
      if (gearsArray.length === 0) {
        testAutoJoinSimulation();
        testAutoJoinSimulation();
      } else if (gearsArray.length === 1) {
        testAutoJoinSimulation();
      }
      const randomGear = gearsArray[Math.floor(Math.random() * gearsArray.length)];
      if (!randomGear) return;
      const simBonusPts = Math.round((Number(coins) || 0) * POINTS_PER_DIAMOND);
      showNotification('gift', randomGear.gameData.nickname, `${coins} 💎 (+${formatCompactPoints(simBonusPts)} Poin)`, '', randomGear.gameData.uniqueId);
      applyGiftEffect(randomGear.gameData.uniqueId, giftType, coins, randomGear.gameData.nickname);
    }

    // =========================
    // CAMERA SYSTEM & DRAG
    // =========================
    let cameraStream = null;
    let fullCameraMode = false;

    async function toggleCamera() {
      const wrapper = document.getElementById('cameraWrapper');
      const video = document.getElementById('cameraVideo');

      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
        video.srcObject = null;
        fullCameraMode = false;
        wrapper.classList.remove('fullscreen-camera');
        wrapper.classList.add('hidden');
        return;
      }

      try {
        cameraStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
          audio: false
        });
        video.srcObject = cameraStream;
        wrapper.classList.remove('hidden');
      } catch (err) {
        console.error('Camera Error:', err);
        showNotification('action', 'Kamera', 'tidak diizinkan');
      }
    }

    function toggleFullCamera() {
      if (!cameraStream) {
        showNotification('action', 'Kamera', 'aktifkan kamera dulu');
        return;
      }
      const wrapper = document.getElementById('cameraWrapper');
      fullCameraMode = !fullCameraMode;
      wrapper.classList.toggle('fullscreen-camera', fullCameraMode);
    }

    const cameraWrapper = document.getElementById('cameraWrapper');
    let isDragging = false;
    let startX = 0, startY = 0, initialLeft = 0, initialTop = 0;

    cameraWrapper.addEventListener('mousedown', startDrag);
    cameraWrapper.addEventListener('touchstart', startDrag, { passive: false });

    function startDrag(e) {
      if (fullCameraMode) return;
      e.preventDefault();
      isDragging = true;
      cameraWrapper.style.transition = 'none';
      initialLeft = parseFloat(cameraWrapper.style.left) || cameraWrapper.offsetLeft;
      initialTop = parseFloat(cameraWrapper.style.top) || cameraWrapper.offsetTop;
      startX = e.touches ? e.touches[0].clientX : e.clientX;
      startY = e.touches ? e.touches[0].clientY : e.clientY;
    }

    document.addEventListener('mousemove', dragMove);
    document.addEventListener('touchmove', dragMove, { passive: false });

    function dragMove(e) {
      if (!isDragging) return;
      e.preventDefault();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      cameraWrapper.style.left = `${initialLeft + (clientX - startX)}px`;
      cameraWrapper.style.top = `${initialTop + (clientY - startY)}px`;
    }

    document.addEventListener('mouseup', stopDrag);
    document.addEventListener('touchend', stopDrag);

    function stopDrag() {
      if (!isDragging) return;
      isDragging = false;
      cameraWrapper.style.transition = 'all 0.3s ease';
    }

    // =========================
    // DEFAULT ARENA & VIDEO BACKGROUND PICKER
    // =========================
    function selectBackgroundVideo() {
      if (videoPicker) videoPicker.click();
    }

    if (bgImage) {
      bgImage.addEventListener('load', () => {
        if (typeof invalidateArenaBackdropCache === 'function') invalidateArenaBackdropCache();
      });
    }

    videoPicker.addEventListener('change', function(e) {
      const file = e.target.files[0];
      if (!file) return;
      if (bgImage) bgImage.style.display = 'none';
      const url = URL.createObjectURL(file);
      bgVideo.src = url;
      bgVideo.style.display = 'block';
      bgVideo.play().catch(() => {});
      if (typeof invalidateArenaBackdropCache === 'function') invalidateArenaBackdropCache();
    });

    function removeBackgroundVideo() {
      const hadVideo = !!bgVideo.getAttribute('src');
      bgVideo.pause();
      bgVideo.removeAttribute('src');
      bgVideo.load();
      bgVideo.style.display = 'none';
      if (bgImage) {
        if (hadVideo || bgImage.style.display === 'none') {
          bgImage.src = getActiveArenaTheme().arenaSrc;
          bgImage.style.display = 'block';
        } else {
          bgImage.style.display = 'none';
        }
      }
      if (typeof invalidateArenaBackdropCache === 'function') invalidateArenaBackdropCache();
      if (typeof markHostSettingsDirty === 'function') markHostSettingsDirty();
    }

    // =========================
    // GLOBAL EXPORTS FOR INLINE HTML HANDLERS (SAFE FOR OBFUSCATOR.IO)
    // =========================
    Object.assign(window, {
      toggleScoreboardMinimized,
      testAutoJoinSimulation,
      simulateLike,
      toggleAutoLike,
      stopAutoLike,
      addGearGiftRule,
      resetGearGiftRules,
      setBladeSpeedMode,
      testGiftSimulation,
      toggleCamera,
      toggleFullCamera,
      testAudio,
      setArenaTheme,
      toggleNotificationsEnabled,
      onStartPointsInputChange,
      onDurationInputChange,
      startBattleTimer,
      onWinnerDurationInputChange,
      saveAllHostSettings,
      handleResetAllSettingsClick,
      toggleRankBoard,
      toggleDebugPanel,
      toggleBottomControls,
      selectBackgroundVideo,
      removeBackgroundVideo
    });

    // =========================
    // START GAME ON LOAD
    // =========================
    let hasBootedGearWars = false;
    function bootGearWars() {
      if (hasBootedGearWars) return;
      hasBootedGearWars = true;
      resizeArena();
      startBattleTimer(false);
    }

    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', bootGearWars);
    } else {
      bootGearWars();
    }

    requestAnimationFrame(drawFrame);
    })();

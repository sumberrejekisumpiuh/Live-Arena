(function () {
      'use strict';

      // ================================================================
      // 1. PERSISTENT CONFIG & STATE
      // ================================================================
      const STORAGE_KEY = 'adu_layang_settings_v4';

      // 28 TikTok Gift Icon Catalog (bundled in app/src/main/assets/img/tiktokgift/)
      const GIFT_ICON_CATALOG = [
        { id: 'mawar',       asset: 'img/tiktokgift/mawar.png',           label: 'Mawar',        coin: 1,    keywords: ['mawar', 'rose', 'bunga'] },
        { id: 'tiktok',      asset: 'img/tiktokgift/tiktok.png',          label: 'TikTok',       coin: 1,    keywords: ['tiktok', 'tik tok'] },
        { id: 'kopi',        asset: 'img/tiktokgift/kopi.png',            label: 'Kopi',         coin: 1,    keywords: ['kopi', 'coffee'] },
        { id: 'eskrim',      asset: 'img/tiktokgift/kerucuteskrim.png',   label: 'Es Krim',      coin: 1,    keywords: ['es krim', 'ice cream', 'kerucut'] },
        { id: 'kecup',       asset: 'img/tiktokgift/kecupjauh.png',       label: 'Kecup Jauh',   coin: 1,    keywords: ['kecup', 'kiss', 'blow kiss'] },
        { id: 'ketupat',     asset: 'img/tiktokgift/ketupat.png',         label: 'Ketupat',      coin: 1,    keywords: ['ketupat'] },
        { id: 'sayapperi',   asset: 'img/tiktokgift/Sayapperi.png',       label: 'Sayap Peri',   coin: 1,    keywords: ['sayap peri', 'fairy', 'sayap'] },
        { id: 'headphone',   asset: 'img/tiktokgift/headphone.png',       label: 'Headphone',    coin: 1,    keywords: ['headphone', 'musik'] },
        { id: 'powerhug',    asset: 'img/tiktokgift/powerhug.png',        label: 'Power Hug',    coin: 1,    keywords: ['power hug', 'peluk', 'hug'] },
        { id: 'fingerheart', asset: 'img/tiktokgift/fingerheart.png',     label: 'Finger Heart', coin: 5,    keywords: ['finger heart', 'fingerheart', 'hati jari', 'hati'] },
        { id: 'ronatipis',   asset: 'img/tiktokgift/Ronatipis.png',       label: 'Rona Tipis',   coin: 5,    keywords: ['rona tipis', 'peach', 'blush'] },
        { id: 'rose',        asset: 'img/tiktokgift/rose.png',            label: 'Rosa',         coin: 10,   keywords: ['rosa', 'rose gold', 'mawar emas'] },
        { id: 'tiket',       asset: 'img/tiktokgift/TiketPerjalanan.png', label: 'Tiket',        coin: 10,   keywords: ['tiket', 'ticket', 'perjalanan'] },
        { id: 'slowmo',      asset: 'img/tiktokgift/Slowmotion.png',      label: 'Slow Mo',      coin: 10,   keywords: ['slowmo', 'slow motion', 'siput'] },
        { id: 'bravo',       asset: 'img/tiktokgift/Barvo.png',           label: 'Bravo',        coin: 15,   keywords: ['bravo', 'barvo'] },
        { id: 'apresiasi',   asset: 'img/tiktokgift/Apresiasi.png',       label: 'Apresiasi',    coin: 20,   keywords: ['apresiasi', 'gitar', 'guitar'] },
        { id: 'murka',       asset: 'img/tiktokgift/ModeMurka.png',       label: 'Mode Murka',   coin: 20,   keywords: ['mode murka', 'murka', 'cabai', 'chili'] },
        { id: 'lol',         asset: 'img/tiktokgift/LOL.png',             label: 'LOL',          coin: 20,   keywords: ['lol', 'ketawa'] },
        { id: 'donat',       asset: 'img/tiktokgift/donat.png',           label: 'Donat',        coin: 30,   keywords: ['donat', 'donut', 'doughnut'] },
        { id: 'crane',       asset: 'img/tiktokgift/PaperCrane.png',      label: 'Paper Crane',  coin: 99,   keywords: ['paper crane', 'crane', 'bangau'] },
        { id: 'jamur',       asset: 'img/tiktokgift/JamurBernyanyi.png',  label: 'Jamur',        coin: 99,   keywords: ['jamur', 'mushroom'] },
        { id: 'confetti',    asset: 'img/tiktokgift/Confetti.png',        label: 'Confetti',     coin: 100,  keywords: ['confetti', 'konfeti'] },
        { id: 'bouquet',     asset: 'img/tiktokgift/Bouquet.png',         label: 'Bouquet',      coin: 100,  keywords: ['bouquet', 'buket'] },
        { id: 'chicken',     asset: 'img/tiktokgift/Chickenandcola.png',  label: 'Chicken Cola', coin: 100,  keywords: ['chicken', 'ayam', 'cola'] },
        { id: 'kacamata',    asset: 'img/tiktokgift/KacamataCinta.png',   label: 'Kacamata',     coin: 149,  keywords: ['kacamata', 'sunglasses', 'glasses'] },
        { id: 'hearts',      asset: 'img/tiktokgift/Hearts.png',          label: 'Hearts',       coin: 199,  keywords: ['hearts', 'love hearts', 'cinta'] },
        { id: 'naughty',     asset: 'img/tiktokgift/NaughtyCicken.png',   label: 'Naughty Chick',coin: 299,  keywords: ['naughty', 'anak ayam', 'chick'] },
        { id: 'whale',       asset: 'img/tiktokgift/WhaleDiving.png',     label: 'Whale Diving', coin: 2150, keywords: ['whale', 'paus', 'diving'] }
      ];

      // Ordered from lowest coin to highest coin
      const GIFT_TRIGGER_ORDER = ['rose', 'sukhoi', 'boss', 'garuda', 'dragon', 'rocket'];
      const GIFT_TRIGGER_META = {
        rose:   { title: '🌹 Jepret Kilat (Sambar Target)', sub: 'Layangan menyambar cepat dengan gelasan kilat', shortLabel: 'Jepret', testLabel: '▶ Tes Jepret Kilat', hasTargetDmg: true, isLightning: false, isGaruda: false, isDragon: false, isRocket: false, priority: 1 },
        sukhoi: { title: '🪁 Animasi Sukhoi Pro', sub: 'Upgrade layangan Sukhoi Pro + sambar tajam', shortLabel: 'Sukhoi', testLabel: '▶ Tes Animasi Sukhoi', hasTargetDmg: true, isLightning: false, isGaruda: false, isDragon: false, isRocket: false, priority: 2 },
        boss:   { title: '⚡ Petir (Sambaran Langit)', sub: 'Upgrade Rajawali Petir + sambaran petir ke layangan lawan', shortLabel: 'Petir', testLabel: '▶ Tes Petir', hasTargetDmg: false, isLightning: true, isGaruda: false, isDragon: false, isRocket: false, priority: 3 },
        garuda: { title: '🦅 Burung Garuda Menyambar', sub: 'Burung Garuda Emas menyambar layangan lawan & ubah layangan jadi Garuda', shortLabel: 'Garuda', testLabel: '▶ Tes Burung Garuda', hasTargetDmg: false, isLightning: false, isGaruda: true, isDragon: false, isRocket: false, priority: 4 },
        dragon: { title: '🐉 Ular Naga Terbang', sub: 'Ular Naga Emas terbang melingkar & menebas layangan lawan', shortLabel: 'Naga', testLabel: '▶ Tes Ular Naga', hasTargetDmg: false, isLightning: false, isGaruda: false, isDragon: true, isRocket: false, priority: 5 },
        rocket: { title: '🚀 Salvo Roket (Dari Karakter)', sub: 'Karakter menembakkan roket pelacak acak ke layangan lawan', shortLabel: 'Roket', testLabel: '▶ Tes Salvo Roket', hasTargetDmg: false, isLightning: false, isGaruda: false, isDragon: false, isRocket: true, priority: 6 }
      };

      function createDefaultGiftTriggers() {
        return {
          rose:   { enabled: true, giftId: 'mawar',       minCoins: 1,   matchMode: 'both', targetCount: 1, damage: 68 },
          sukhoi: { enabled: true, giftId: 'fingerheart', minCoins: 5,   matchMode: 'both', targetCount: 1, damage: 95 },
          boss:   { enabled: true, giftId: 'rose',        minCoins: 10,  matchMode: 'both', lightningCount: 3, lightningDamage: 100 },
          garuda: { enabled: true, giftId: 'murka',       minCoins: 20,  matchMode: 'both', garudaDuration: 6, garudaDamage: 130 },
          dragon: { enabled: true, giftId: 'donat',       minCoins: 30,  matchMode: 'both', dragonDuration: 8, dragonDamage: 150 },
          rocket: { enabled: true, giftId: 'confetti',    minCoins: 100, matchMode: 'both', rocketCount: 5, rocketDamage: 115 }
        };
      }

      const DEFAULT_CONFIG = {
        skyMode: 'morning',    // morning | sunset | night | auto
        maxKites: 10,
        windMode: 'normal',    // calm | normal | strong
        roundTarget: 10,       // 0 = endless
        autoBots: true,
        showEventBanner: true,
        showGuide: true,
        tickerSpeed: 3,        // 1 (paling lambat) .. 10 (cepat)
        sfxEnabled: true,
        ttsEnabled: false,
        giftTriggers: createDefaultGiftTriggers()
      };

      function getGiftPresetById(id) {
        for (let i = 0; i < GIFT_ICON_CATALOG.length; i++) {
          if (GIFT_ICON_CATALOG[i].id === id) return GIFT_ICON_CATALOG[i];
        }
        return GIFT_ICON_CATALOG[0];
      }

      function matchesGiftCatalog(giftName, giftId) {
        const preset = getGiftPresetById(giftId);
        if (!preset) return false;
        const low = String(giftName || '').toLowerCase().trim();
        if (!low) return false;
        if (low.indexOf(preset.label.toLowerCase()) !== -1) return true;
        for (let i = 0; i < preset.keywords.length; i++) {
          const kw = preset.keywords[i].toLowerCase();
          if (kw && low.indexOf(kw) !== -1) return true;
        }
        return false;
      }

      function mergeGiftTriggers(saved) {
        const base = createDefaultGiftTriggers();
        if (!saved || typeof saved !== 'object') return base;
        GIFT_TRIGGER_ORDER.forEach(function (key) {
          if (saved[key] && typeof saved[key] === 'object') {
            const s = saved[key];
            base[key] = Object.assign({}, base[key], {
              enabled: s.enabled !== false,
              giftId: typeof s.giftId === 'string' && s.giftId ? s.giftId : base[key].giftId,
              minCoins: Math.max(1, parseInt(s.minCoins, 10) || base[key].minCoins),
              matchMode: (s.matchMode === 'icon' || s.matchMode === 'coin' || s.matchMode === 'both') ? s.matchMode : 'both'
            });
            if (key === 'rose' || key === 'sukhoi') {
              base[key].targetCount = Math.max(1, Math.min(5, parseInt(s.targetCount, 10) || base[key].targetCount));
              base[key].damage = Math.max(10, Math.min(500, parseInt(s.damage, 10) || base[key].damage));
            }
            if (key === 'boss') {
              base[key].lightningCount = Math.max(1, Math.min(10, parseInt(s.lightningCount, 10) || 3));
              base[key].lightningDamage = Math.max(10, Math.min(500, parseInt(s.lightningDamage, 10) || 100));
            }
            if (key === 'garuda') {
              base[key].garudaDuration = Math.max(3, Math.min(30, parseInt(s.garudaDuration, 10) || 6));
              base[key].garudaDamage = Math.max(10, Math.min(500, parseInt(s.garudaDamage, 10) || 130));
            }
            if (key === 'dragon') {
              base[key].dragonDuration = Math.max(3, Math.min(30, parseInt(s.dragonDuration, 10) || 8));
              base[key].dragonDamage = Math.max(10, Math.min(500, parseInt(s.dragonDamage, 10) || 150));
            }
            if (key === 'rocket') {
              base[key].rocketCount = Math.max(1, Math.min(15, parseInt(s.rocketCount, 10) || 5));
              base[key].rocketDamage = Math.max(10, Math.min(500, parseInt(s.rocketDamage, 10) || 115));
            }
          }
        });
        return base;
      }

      function readStoredRaw(key) {
        try {
          if (window.AndroidGameSettings && typeof window.AndroidGameSettings.loadSettings === 'function') {
            const nativeRaw = window.AndroidGameSettings.loadSettings(key);
            if (nativeRaw && typeof nativeRaw === 'string' && nativeRaw.trim().length > 0) {
              return nativeRaw;
            }
          }
        } catch (_) {}
        try {
          return localStorage.getItem(key) || '';
        } catch (_) {
          return '';
        }
      }

      function writeStoredRaw(key, payload) {
        let savedNative = false;
        try {
          if (window.AndroidGameSettings && typeof window.AndroidGameSettings.saveSettings === 'function') {
            savedNative = Boolean(window.AndroidGameSettings.saveSettings(key, payload));
          }
        } catch (_) {}
        try {
          localStorage.setItem(key, payload);
        } catch (_) {}
        return savedNative;
      }

      function loadConfig() {
        try {
          const rawV4 = readStoredRaw(STORAGE_KEY);
          if (rawV4) {
            const parsed = JSON.parse(rawV4) || {};
            const merged = Object.assign({}, DEFAULT_CONFIG, parsed);
            merged.giftTriggers = mergeGiftTriggers(parsed.giftTriggers);
            return merged;
          }
          const rawV3 = readStoredRaw('adu_layang_settings_v3');
          if (rawV3) {
            const parsedV3 = JSON.parse(rawV3) || {};
            const mergedV3 = Object.assign({}, DEFAULT_CONFIG, parsedV3);
            mergedV3.giftTriggers = mergeGiftTriggers(parsedV3.giftTriggers);
            if (mergedV3.giftTriggers.boss && mergedV3.giftTriggers.boss.lightningDamage === 120) {
              mergedV3.giftTriggers.boss.lightningDamage = 100;
            }
            return mergedV3;
          }
          // Preserve general sky/wind/audio prefs from older versions while applying new ascending gift order defaults
          const rawOld = readStoredRaw('adu_layang_settings_v2') || readStoredRaw('adu_layang_settings_v1');
          if (rawOld) {
            const parsedOld = JSON.parse(rawOld) || {};
            return Object.assign({}, DEFAULT_CONFIG, {
              skyMode: parsedOld.skyMode || DEFAULT_CONFIG.skyMode,
              maxKites: parsedOld.maxKites || DEFAULT_CONFIG.maxKites,
              windMode: parsedOld.windMode || DEFAULT_CONFIG.windMode,
              roundTarget: parsedOld.roundTarget != null ? parsedOld.roundTarget : DEFAULT_CONFIG.roundTarget,
              autoBots: parsedOld.autoBots !== undefined ? parsedOld.autoBots : DEFAULT_CONFIG.autoBots,
              showGuide: parsedOld.showGuide !== undefined ? parsedOld.showGuide : DEFAULT_CONFIG.showGuide,
              sfxEnabled: parsedOld.sfxEnabled !== undefined ? parsedOld.sfxEnabled : DEFAULT_CONFIG.sfxEnabled,
              ttsEnabled: parsedOld.ttsEnabled !== undefined ? parsedOld.ttsEnabled : DEFAULT_CONFIG.ttsEnabled,
              giftTriggers: createDefaultGiftTriggers()
            });
          }
          return Object.assign({}, DEFAULT_CONFIG, { giftTriggers: createDefaultGiftTriggers() });
        } catch (_) {
          return Object.assign({}, DEFAULT_CONFIG, { giftTriggers: createDefaultGiftTriggers() });
        }
      }

      function saveConfig() {
        try {
          const payload = JSON.stringify(config);
          writeStoredRaw(STORAGE_KEY, payload);
          return true;
        } catch (_) {
          return false;
        }
      }

      const config = loadConfig();

      // DOM refs
      const canvas = document.getElementById('skyCanvas');
      const ctx = canvas.getContext('2d', { alpha: false });
      const connDot = document.getElementById('connDot');
      const connStatusText = document.getElementById('connStatusText');
      const windPill = document.getElementById('windPill');
      const eventBanner = document.getElementById('eventBanner');
      const bottomGuide = document.getElementById('bottomGuide');
      const winnerOverlay = document.getElementById('winnerOverlay');
      const winnerNameEl = document.getElementById('winnerName');
      const winnerSubEl = document.getElementById('winnerSub');
      const settingsModal = document.getElementById('settingsModal');
      const btnSound = document.getElementById('btnSound');

      // Offscreen static backdrop cache (GPU-light!)
      const bgCanvas = document.createElement('canvas');
      const bgCtx = bgCanvas.getContext('2d', { alpha: false });
      let bgDirty = true;
      let lastBgThemeKey = '';

      // Logical stage size (CSS pixels)
      let W = 360;
      let H = 640;
      let dpr = 1;

      // Simulation state
      const kites = [];
      const driftingKites = [];
      const sparks = [];
      const shockwaves = [];
      const slashArcs = [];
      const lightningBolts = [];
      const rockets = [];
      const smokePuffs = [];
      const flyingDragons = [];
      const flyingGarudas = [];
      const pendingLightningStrikes = [];
      const floatTexts = [];
      const clouds = [];
      const windRibbons = [];
      const birds = [];
      const chasers = [];
      const leaderboardMap = new Map(); // key -> { name, cuts, avatarUrl }
      const eliminatedUsers = new Set(); // userKeys whose kite was cut; comment "join" to respawn!
      const avatarCache = new Map();    // url -> { img, loaded, failed }

      let simTime = 0;
      let skyCyclePhase = 0.08;
      let windBaseX = 1;
      let windSpeedKmh = 14;
      let windGustTimer = 0;
      let manualWindBoostX = 0;
      let manualWindBoostY = 0;
      let shakeTime = 0;
      let shakeMag = 0;
      let bannerTimer = null;
      let roundLockedUntil = 0;
      let botSpawnCooldown = 0;
      let clashCheckCounter = 0;
      let hudUpdateTimer = 0;

      // Color palettes for kites & flyers
      const KITE_PALETTES = [
        { primary: '#ef4444', secondary: '#fef08a', accent: '#ffffff', shirt: '#dc2626', tail: '#f97316' },
        { primary: '#0ea5e9', secondary: '#e0f2fe', accent: '#fde047', shirt: '#0284c7', tail: '#38bdf8' },
        { primary: '#22c55e', secondary: '#dcfce7', accent: '#facc15', shirt: '#16a34a', tail: '#4ade80' },
        { primary: '#a855f7', secondary: '#f3e8ff', accent: '#25f4ee', shirt: '#9333ea', tail: '#c084fc' },
        { primary: '#f97316', secondary: '#ffedd5', accent: '#fef08a', shirt: '#ea580c', tail: '#fb923c' },
        { primary: '#ec4899', secondary: '#fce7f3', accent: '#ffffff', shirt: '#db2777', tail: '#f472b6' },
        { primary: '#14b8a6', secondary: '#ccfbf1', accent: '#fde047', shirt: '#0d9488', tail: '#2dd4bf' },
        { primary: '#eab308', secondary: '#fef9c3', accent: '#ef4444', shirt: '#ca8a04', tail: '#facc15' }
      ];

      const BOT_NAMES = [
        'Budi_Layang', 'Raka_Gelasan', 'Dinda_Sky', 'Asep_Sukhoi', 'Nadia_Angin',
        'Fajar_Betot', 'Siti_Ulur', 'Gilang_Naga', 'Rizky_Kenur', 'Tia_Senja',
        'Dani_Jepret', 'Wulan_Cerah'
      ];

      // ================================================================
      // 2. LIGHTWEIGHT WEBAUDIO SYNTH (ZERO EXTERNAL AUDIO FILES)
      // ================================================================
      let audioCtx = null;
      let lastZipSoundMs = 0;

      function ensureAudio() {
        if (!config.sfxEnabled) return null;
        try {
          if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) audioCtx = new Ctx();
          }
          if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(function () {});
          }
          return audioCtx;
        } catch (_) {
          return null;
        }
      }

      function playClashZip() {
        const nowMs = Date.now();
        if (nowMs - lastZipSoundMs < 240) return;
        lastZipSoundMs = nowMs;
        const ac = ensureAudio();
        if (!ac) return;
        try {
          const t = ac.currentTime;
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(520 + Math.random() * 240, t);
          osc.frequency.exponentialRampToValueAtTime(1150, t + 0.08);
          gain.gain.setValueAtTime(0.035, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.095);
        } catch (_) {}
      }

      function playSnapSound() {
        const ac = ensureAudio();
        if (!ac) return;
        try {
          const t = ac.currentTime;
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(980, t);
          osc.frequency.exponentialRampToValueAtTime(140, t + 0.16);
          gain.gain.setValueAtTime(0.11, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.19);
        } catch (_) {}
      }

      function playPowerUpSound() {
        const ac = ensureAudio();
        if (!ac) return;
        try {
          const t = ac.currentTime;
          [440, 554, 659, 880].forEach(function (freq, idx) {
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, t + idx * 0.055);
            gain.gain.setValueAtTime(0.055, t + idx * 0.055);
            gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.055 + 0.14);
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.start(t + idx * 0.055);
            osc.stop(t + idx * 0.055 + 0.15);
          });
        } catch (_) {}
      }

      function playSwoopWhoosh(highPitch) {
        const ac = ensureAudio();
        if (!ac) return;
        try {
          const t = ac.currentTime;
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sine';
          const startF = highPitch ? 780 : 520;
          const endF = highPitch ? 220 : 170;
          osc.frequency.setValueAtTime(startF, t);
          osc.frequency.exponentialRampToValueAtTime(endF, t + 0.22);
          gain.gain.setValueAtTime(0.06, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.25);
        } catch (_) {}
      }

      function playRocketLaunchSound() {
        const ac = ensureAudio();
        if (!ac) return;
        try {
          const t = ac.currentTime;
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(210 + Math.random() * 60, t);
          osc.frequency.exponentialRampToValueAtTime(760, t + 0.22);
          gain.gain.setValueAtTime(0.055, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.26);
        } catch (_) {}
      }

      function playRocketBoomSound() {
        const ac = ensureAudio();
        if (!ac) return;
        try {
          const t = ac.currentTime;
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(190, t);
          osc.frequency.exponentialRampToValueAtTime(42, t + 0.24);
          gain.gain.setValueAtTime(0.095, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.27);
        } catch (_) {}
      }

      function playDragonRoarSound() {
        const ac = ensureAudio();
        if (!ac) return;
        try {
          const t = ac.currentTime;
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(145, t);
          osc.frequency.exponentialRampToValueAtTime(295, t + 0.14);
          osc.frequency.exponentialRampToValueAtTime(88, t + 0.45);
          gain.gain.setValueAtTime(0.08, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.50);
        } catch (_) {}
      }

      function playGarudaScreechSound() {
        const ac = ensureAudio();
        if (!ac) return;
        try {
          const t = ac.currentTime;
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(1480, t);
          osc.frequency.exponentialRampToValueAtTime(2220, t + 0.08);
          osc.frequency.exponentialRampToValueAtTime(1060, t + 0.34);
          gain.gain.setValueAtTime(0.065, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.38);
        } catch (_) {}
      }

      function playThunderCrackSound() {
        const ac = ensureAudio();
        if (!ac) return;
        try {
          const t = ac.currentTime;
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(620 + Math.random() * 180, t);
          osc.frequency.exponentialRampToValueAtTime(75, t + 0.22);
          gain.gain.setValueAtTime(0.085, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.26);
        } catch (_) {}
      }

      function speakAnnouncement(text) {
        if (!config.ttsEnabled || !text) return;
        try {
          if (window.NativeTtsBridge && typeof window.NativeTtsBridge.speakVillageNotif === 'function') {
            window.NativeTtsBridge.speakVillageNotif(String(text));
          }
        } catch (_) {}
      }

      // ================================================================
      // 3. ATMOSPHERE & SKY PALETTES (AI STUDIO KITE-FLYING VIBE)
      // ================================================================
      function getAtmosphere() {
        let mode = config.skyMode;
        if (mode === 'auto') {
          if (skyCyclePhase < 0.45) mode = 'morning';
          else if (skyCyclePhase < 0.75) mode = 'sunset';
          else mode = 'night';
        }
        if (mode === 'sunset') {
          return {
            key: 'sunset',
            skyTop: '#2e1065',
            skyMid: '#db2777',
            skyBot: '#fdba74',
            sunColor: '#fef08a',
            sunGlow: 'rgba(251, 146, 60, 0.42)',
            cloudColor: 'rgba(255, 237, 213, 0.78)',
            mtnFar: '#6d28d9',
            mtnNear: '#4c1d95',
            hillFar: '#3f6212',
            hillMid: '#4d7c0f',
            hillNear: '#365314',
            grassAccent: '#84cc16',
            isNight: false
          };
        }
        if (mode === 'night') {
          return {
            key: 'night',
            skyTop: '#060d1f',
            skyMid: '#0f2547',
            skyBot: '#1e3a5f',
            sunColor: '#f8fafc',
            sunGlow: 'rgba(186, 230, 253, 0.28)',
            cloudColor: 'rgba(148, 163, 184, 0.22)',
            mtnFar: '#172554',
            mtnNear: '#1e293b',
            hillFar: '#14532d',
            hillMid: '#166534',
            hillNear: '#052e16',
            grassAccent: '#22c55e',
            isNight: true
          };
        }
        // Default: Pagi Cerah — playful warm daylight sky like AI Studio kite animation
        return {
          key: 'morning',
          skyTop: '#0284c7',
          skyMid: '#38bdf8',
          skyBot: '#e0f2fe',
          sunColor: '#fef9c3',
          sunGlow: 'rgba(253, 224, 71, 0.44)',
          cloudColor: 'rgba(255, 255, 255, 0.88)',
          mtnFar: '#7dd3fc',
          mtnNear: '#60a5fa',
          hillFar: '#86efac',
          hillMid: '#4ade80',
          hillNear: '#22c55e',
          grassAccent: '#bbf7d0',
          isNight: false
        };
      }

      // ================================================================
      // 4. STATIC BACKDROP CACHE (OFFSCREEN FOR ULTRA-LOW GPU USAGE)
      // ================================================================
      function getHillSurfaceY(normX) {
        // Gentle rolling meadow silhouette near bottom of 9:16 screen
        const base = H * 0.855;
        return base + Math.sin(normX * Math.PI * 1.45 + 0.4) * (H * 0.022) + Math.cos(normX * Math.PI * 2.8) * (H * 0.008);
      }

      function rebuildStaticBackdrop(atmo) {
        bgCanvas.width = Math.max(1, Math.round(W * dpr));
        bgCanvas.height = Math.max(1, Math.round(H * dpr));
        bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // 1. Sky gradient
        const skyGrad = bgCtx.createLinearGradient(0, 0, 0, H * 0.86);
        skyGrad.addColorStop(0, atmo.skyTop);
        skyGrad.addColorStop(0.55, atmo.skyMid);
        skyGrad.addColorStop(1, atmo.skyBot);
        bgCtx.fillStyle = skyGrad;
        bgCtx.fillRect(0, 0, W, H);

        // 2. Stars at night
        if (atmo.isNight) {
          bgCtx.fillStyle = 'rgba(255, 255, 255, 0.72)';
          for (let i = 0; i < 36; i++) {
            const sx = ((i * 97 + 19) % 100) / 100 * W;
            const sy = ((i * 53 + 11) % 58) / 100 * H;
            const sr = (i % 3 === 0) ? 1.5 : 0.9;
            bgCtx.beginPath();
            bgCtx.arc(sx, sy, sr, 0, Math.PI * 2);
            bgCtx.fill();
          }
        }

        // 3. Sun / Moon with soft radial glow
        const sunX = atmo.key === 'sunset' ? W * 0.76 : W * 0.78;
        const sunY = atmo.key === 'sunset' ? H * 0.62 : H * 0.19;
        const glowGrad = bgCtx.createRadialGradient(sunX, sunY, 6, sunX, sunY, W * 0.25);
        glowGrad.addColorStop(0, atmo.sunGlow);
        glowGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        bgCtx.fillStyle = glowGrad;
        bgCtx.beginPath();
        bgCtx.arc(sunX, sunY, W * 0.25, 0, Math.PI * 2);
        bgCtx.fill();

        bgCtx.fillStyle = atmo.sunColor;
        bgCtx.beginPath();
        bgCtx.arc(sunX, sunY, atmo.isNight ? 18 : 22, 0, Math.PI * 2);
        bgCtx.fill();
        if (atmo.isNight) {
          bgCtx.fillStyle = atmo.skyTop;
          bgCtx.beginPath();
          bgCtx.arc(sunX + 7, sunY - 4, 15, 0, Math.PI * 2);
          bgCtx.fill();
        }

        // 4. Distant soft mountains
        bgCtx.fillStyle = atmo.mtnFar;
        bgCtx.beginPath();
        bgCtx.moveTo(0, H * 0.80);
        bgCtx.quadraticCurveTo(W * 0.22, H * 0.68, W * 0.45, H * 0.77);
        bgCtx.quadraticCurveTo(W * 0.72, H * 0.66, W, H * 0.78);
        bgCtx.lineTo(W, H);
        bgCtx.lineTo(0, H);
        bgCtx.closePath();
        bgCtx.fill();

        // 5. Rolling mid hill
        bgCtx.fillStyle = atmo.hillFar;
        bgCtx.beginPath();
        bgCtx.moveTo(0, H * 0.83);
        bgCtx.quadraticCurveTo(W * 0.28, H * 0.75, W * 0.58, H * 0.82);
        bgCtx.quadraticCurveTo(W * 0.82, H * 0.77, W, H * 0.83);
        bgCtx.lineTo(W, H);
        bgCtx.lineTo(0, H);
        bgCtx.closePath();
        bgCtx.fill();

        // 6. Foreground grassy kite meadow
        const hillGrad = bgCtx.createLinearGradient(0, H * 0.82, 0, H);
        hillGrad.addColorStop(0, atmo.hillMid);
        hillGrad.addColorStop(1, atmo.hillNear);
        bgCtx.fillStyle = hillGrad;
        bgCtx.beginPath();
        bgCtx.moveTo(0, getHillSurfaceY(0));
        for (let i = 1; i <= 24; i++) {
          const nx = i / 24;
          bgCtx.lineTo(nx * W, getHillSurfaceY(nx));
        }
        bgCtx.lineTo(W, H);
        bgCtx.lineTo(0, H);
        bgCtx.closePath();
        bgCtx.fill();

        // 7. Subtle ridge highlight & wildflower accents
        bgCtx.strokeStyle = atmo.grassAccent;
        bgCtx.globalAlpha = 0.35;
        bgCtx.lineWidth = 2;
        bgCtx.beginPath();
        bgCtx.moveTo(0, getHillSurfaceY(0));
        for (let i = 1; i <= 24; i++) {
          const nx = i / 24;
          bgCtx.lineTo(nx * W, getHillSurfaceY(nx));
        }
        bgCtx.stroke();
        bgCtx.globalAlpha = 1;

        // Small trees on the far left & right horizon
        drawMiniTree(bgCtx, W * 0.08, getHillSurfaceY(0.08) - 4, 15, atmo.hillNear);
        drawMiniTree(bgCtx, W * 0.92, getHillSurfaceY(0.92) - 3, 17, atmo.hillNear);

        bgDirty = false;
        lastBgThemeKey = atmo.key;
      }

      function drawMiniTree(c, x, y, r, color) {
        c.fillStyle = '#5c3a21';
        c.fillRect(x - 2.5, y - 6, 5, 11);
        c.fillStyle = color;
        c.beginPath();
        c.arc(x, y - 12, r * 0.65, 0, Math.PI * 2);
        c.arc(x - r * 0.42, y - 8, r * 0.48, 0, Math.PI * 2);
        c.arc(x + r * 0.42, y - 8, r * 0.48, 0, Math.PI * 2);
        c.fill();
      }

      function initSceneryEntities() {
        clouds.length = 0;
        for (let i = 0; i < 6; i++) {
          clouds.push({
            x: (i / 6) * W + Math.random() * 40,
            y: H * (0.14 + (i % 3) * 0.13) + Math.random() * 24,
            scale: 0.65 + (i % 3) * 0.25,
            speed: 6 + (i % 3) * 4.5
          });
        }
        windRibbons.length = 0;
        for (let i = 0; i < 5; i++) {
          windRibbons.push({
            x: Math.random() * W,
            y: H * (0.18 + Math.random() * 0.52),
            len: 42 + Math.random() * 48,
            speed: 45 + Math.random() * 35,
            amp: 4 + Math.random() * 5,
            phase: Math.random() * Math.PI * 2
          });
        }
        birds.length = 0;
        for (let i = 0; i < 3; i++) {
          birds.push({
            x: Math.random() * W,
            y: H * (0.20 + i * 0.08),
            speed: 18 + i * 5,
            flap: Math.random() * Math.PI * 2
          });
        }
      }

      // ================================================================
      // 5. AVATAR IMAGE CACHE
      // ================================================================
      function sanitizeAvatarUrl(raw) {
        if (!raw || typeof raw !== 'string') return '';
        const cleaned = raw.trim();
        if (!cleaned || cleaned === 'null' || cleaned === 'undefined') return '';
        return cleaned;
      }

      function getAvatarImage(url) {
        const cleanUrl = sanitizeAvatarUrl(url);
        if (!cleanUrl) return null;
        let entry = avatarCache.get(cleanUrl);
        if (!entry) {
          entry = { img: new Image(), loaded: false, failed: false };
          // Do NOT force crossOrigin='anonymous' because TikTok CDN often omits CORS headers
          // and we never read pixels back from canvas. Set no-referrer so CDN serves cleanly in WebView.
          try { entry.img.referrerPolicy = 'no-referrer'; } catch (_) {}
          entry.img.onload = function () {
            entry.loaded = entry.img.naturalWidth > 0 && entry.img.naturalHeight > 0;
            if (!entry.loaded) entry.failed = true;
          };
          entry.img.onerror = function () { entry.failed = true; };
          entry.img.src = cleanUrl;
          avatarCache.set(cleanUrl, entry);
          // Limit cache size to keep RAM light
          if (avatarCache.size > 64) {
            const firstKey = avatarCache.keys().next().value;
            avatarCache.delete(firstKey);
          }
        }
        return (entry.loaded && !entry.failed && entry.img.complete && entry.img.naturalWidth > 0)
          ? entry.img
          : null;
      }

      function drawAvatarCover(ctx, img, cx, cy, radius) {
        const iw = img.naturalWidth || img.width || 0;
        const ih = img.naturalHeight || img.height || 0;
        if (iw <= 0 || ih <= 0) return;
        const size = radius * 2;
        const side = Math.min(iw, ih);
        const sx = (iw - side) * 0.5;
        const sy = (ih - side) * 0.5;
        ctx.drawImage(img, sx, sy, side, side, cx - radius, cy - radius, size, size);
      }

      // ================================================================
      // 6. KITE FACTORY & MANAGEMENT
      // ================================================================
      let kiteIdSeq = 1;

      function normalizeUserKey(rawName) {
        return String(rawName || '').trim().replace(/^@+/, '').toLowerCase();
      }

      function findKiteByUser(key) {
        return kites.find(function (k) { return k.userKey === key; }) || null;
      }

      function pickFlyerAnchorX() {
        // Distribute flyers gracefully along the hill ridge (0.12 .. 0.88)
        let bestX = 0.15 + Math.random() * 0.70;
        let bestDist = -1;
        for (let attempt = 0; attempt < 10; attempt++) {
          const cand = 0.10 + Math.random() * 0.80;
          let minD = 999;
          for (let i = 0; i < kites.length; i++) {
            const d = Math.abs(kites[i].anchorNormX - cand);
            if (d < minD) minD = d;
          }
          if (minD > bestDist) {
            bestDist = minD;
            bestX = cand;
          }
        }
        return bestX;
      }

      function spawnKite(opts) {
        const cleanName = String(opts.name || 'Pemain').trim().replace(/^@+/, '').slice(0, 18) || 'Pemain';
        const userKey = normalizeUserKey(cleanName) || ('guest_' + kiteIdSeq);
        const incomingAvatar = sanitizeAvatarUrl(opts.avatarUrl);
        if (incomingAvatar) getAvatarImage(incomingAvatar);
        const existing = findKiteByUser(userKey);
        if (existing) {
          if (incomingAvatar && existing.avatarUrl !== incomingAvatar) {
            existing.avatarUrl = incomingAvatar;
          }
          existing.lastActiveAt = simTime;
          return existing;
        }

        // If sky is full, replace a bot first (or oldest idle kite)
        if (kites.length >= config.maxKites) {
          let replaceIdx = kites.findIndex(function (k) { return k.isBot && !opts.isBot; });
          if (replaceIdx < 0) {
            let oldestT = Infinity;
            for (let i = 0; i < kites.length; i++) {
              if (kites[i].tier === 0 && kites[i].lastActiveAt < oldestT) {
                oldestT = kites[i].lastActiveAt;
                replaceIdx = i;
              }
            }
          }
          if (replaceIdx < 0 && opts.forceRejoin) {
            let oldestAnyT = Infinity;
            for (let i = 0; i < kites.length; i++) {
              if (kites[i].lastActiveAt < oldestAnyT) {
                oldestAnyT = kites[i].lastActiveAt;
                replaceIdx = i;
              }
            }
          }
          if (replaceIdx >= 0) {
            kites.splice(replaceIdx, 1);
          } else {
            return null;
          }
        }
        eliminatedUsers.delete(userKey);

        const anchorNormX = pickFlyerAnchorX();
        const palette = KITE_PALETTES[(kiteIdSeq + Math.floor(Math.random() * 3)) % KITE_PALETTES.length];
        const shapes = ['SUKHOI', 'SUKHOI', 'BEBEAN'];
        const shape = opts.shape || shapes[kiteIdSeq % shapes.length];
        const tier = opts.tier || 0; // 0=Normal, 1=Sukhoi Pro, 2=Rajawali Petir, 3=Layangan Naga Emas

        const startX = Math.max(W * 0.14, Math.min(W * 0.86, anchorNormX * W + (Math.random() - 0.5) * 70));
        const startY = H * (0.23 + Math.random() * 0.34);

        // Initialize 6-segment tail chain
        const tailNodes = [];
        for (let t = 0; t < 6; t++) {
          tailNodes.push({ x: startX, y: startY + (t + 1) * 9 });
        }

        const maxHp = opts.maxHp || 100;
        const kite = {
          id: kiteIdSeq++,
          userKey: userKey,
          name: cleanName,
          avatarUrl: incomingAvatar,
          isBot: Boolean(opts.isBot),
          palette: palette,
          shape: shape,
          tier: tier,
          anchorNormX: anchorNormX,
          x: startX,
          y: startY,
          vx: (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 20,
          cruiseX: startX,
          cruiseY: startY,
          targetX: startX,
          targetY: startY,
          angle: 0,
          hp: maxHp,
          maxHp: maxHp,
          sharpness: 1.0 + tier * 0.45,
          action: 'idle',        // idle | tarik | ulur | jepret
          actionTimer: 0,
          shieldTimer: opts.shieldTimer || 2.5,
          clashFlash: 0,
          pulseScale: 1.0,
          cuts: 0,
          streak: 0,
          bubbleText: opts.bubbleText || '',
          bubbleTimer: opts.bubbleText ? 3.2 : 0,
          aiDecisionTimer: 1.4 + Math.random() * 2.2,
          // Default graceful sway + periodic sharp dive & climb choreography
          swayPhase: Math.random() * Math.PI * 2,
          swaySpeed: 1.55 + Math.random() * 0.85,
          swayAmpX: 46 + Math.random() * 34,
          swayAmpY: 14 + Math.random() * 12,
          diveState: 'none',     // none | diving | pulling_up
          diveTimer: 0,
          diveDur: 0.75,
          diveDirX: Math.random() > 0.5 ? 1 : -1,
          diveStartX: startX,
          diveStartY: startY,
          diveBottomX: startX,
          diveBottomY: startY,
          nextDiveTimer: 2.2 + Math.random() * 4.8,
          // Multi-phase cinematic Gift Swoop Attack & Rocket Launcher
          giftAttack: null,
          rocketLauncherTimer: 0,
          trail: [],
          trailColor: '',
          lastActiveAt: simTime,
          tail: tailNodes,
          phase: Math.random() * Math.PI * 2
        };

        kites.push(kite);
        spawnFloatText(kite.x, kite.y - 24, '🪁 ' + cleanName, '#e0f2fe');
        return kite;
      }

      function recordScore(kite, deltaCuts) {
        kite.cuts += deltaCuts;
        kite.streak += deltaCuts;
        const entry = leaderboardMap.get(kite.userKey) || {
          name: kite.name,
          cuts: 0,
          avatarUrl: kite.avatarUrl
        };
        entry.cuts += deltaCuts;
        if (kite.avatarUrl) entry.avatarUrl = kite.avatarUrl;
        leaderboardMap.set(kite.userKey, entry);
        updateLeaderboardUi();

        if (config.roundTarget > 0 && entry.cuts >= config.roundTarget && simTime > roundLockedUntil) {
          triggerRoundWinner(entry);
        }
      }

      function triggerRoundWinner(entry) {
        roundLockedUntil = simTime + 6.5;
        winnerNameEl.textContent = '@' + entry.name;
        winnerSubEl.textContent = entry.cuts + ' Layangan Diputus • Raja Langit!';
        winnerOverlay.classList.add('show');
        playPowerUpSound();
        speakAnnouncement('Selamat! ' + entry.name + ' menjadi Raja Langit dengan ' + entry.cuts + ' layangan diputus!');

        // Celebratory spark burst
        for (let i = 0; i < 28; i++) {
          spawnSpark(W * (0.2 + Math.random() * 0.6), H * (0.25 + Math.random() * 0.35), '#fde047', 2);
        }

        setTimeout(function () {
          winnerOverlay.classList.remove('show');
          resetRound();
        }, 5600);
      }

      function resetRound() {
        leaderboardMap.clear();
        eliminatedUsers.clear();
        driftingKites.length = 0;
        sparks.length = 0;
        shockwaves.length = 0;
        slashArcs.length = 0;
        lightningBolts.length = 0;
        rockets.length = 0;
        smokePuffs.length = 0;
        flyingDragons.length = 0;
        flyingGarudas.length = 0;
        pendingLightningStrikes.length = 0;
        floatTexts.length = 0;
        chasers.length = 0;
        for (let i = 0; i < kites.length; i++) {
          kites[i].cuts = 0;
          kites[i].streak = 0;
          kites[i].hp = kites[i].maxHp;
          kites[i].giftAttack = null;
          kites[i].rocketLauncherTimer = 0;
          kites[i].diveState = 'none';
          kites[i].trail.length = 0;
        }
        updateLeaderboardUi();
        showBanner('🪁 Ronde Baru Adu Layang-Layang Dimulai!');
      }

      function showBanner(msg, isBoss) {
        if (!eventBanner) return;
        if (config.showEventBanner === false) {
          clearTimeout(bannerTimer);
          eventBanner.classList.remove('show');
          eventBanner.style.display = 'none';
          return;
        }
        eventBanner.style.display = '';
        eventBanner.textContent = msg;
        eventBanner.classList.toggle('gift-boss', Boolean(isBoss));
        eventBanner.classList.add('show');
        clearTimeout(bannerTimer);
        bannerTimer = setTimeout(function () {
          eventBanner.classList.remove('show');
        }, isBoss ? 4200 : 2800);
      }

      function setKiteBubble(kite, text, sec) {
        if (!kite) return;
        kite.bubbleText = String(text || '').slice(0, 34);
        kite.bubbleTimer = sec || 3.2;
      }

      function commandKiteAction(kite, action, customBubble) {
        if (!kite) return;
        kite.action = action;
        kite.diveState = 'none';
        kite.lastActiveAt = simTime;
        if (action === 'tarik') {
          kite.actionTimer = 2.4;
          // Dive toward closest enemy kite
          const target = findNearestEnemy(kite);
          if (target) {
            kite.targetX = Math.max(W * 0.1, Math.min(W * 0.9, target.x + (Math.random() - 0.5) * 32));
            kite.targetY = Math.max(H * 0.16, Math.min(H * 0.66, target.y + 18));
          }
          setKiteBubble(kite, customBubble || '⚡ TARIK BETOT!', 2.5);
        } else if (action === 'jepret') {
          kite.actionTimer = 2.6;
          kite.sharpness = Math.min(3.5, kite.sharpness + 0.18);
          const target = findNearestEnemy(kite);
          if (target) {
            kite.targetX = target.x;
            kite.targetY = Math.max(H * 0.16, target.y - 8);
          }
          setKiteBubble(kite, customBubble || '⚡ JEPRET GELASAN!', 2.6);
        } else if (action === 'ulur') {
          kite.actionTimer = 2.4;
          kite.hp = Math.min(kite.maxHp, kite.hp + 14);
          kite.targetX = Math.max(W * 0.12, Math.min(W * 0.88, kite.anchorNormX * W + windBaseX * 45));
          kite.targetY = H * (0.16 + Math.random() * 0.12);
          setKiteBubble(kite, customBubble || '🌬️ ULUR NAIK!', 2.4);
        }
      }

      function findNearestEnemy(kite) {
        let best = null;
        let bestDist = Infinity;
        for (let i = 0; i < kites.length; i++) {
          const o = kites[i];
          if (o.id === kite.id) continue;
          const dx = o.x - kite.x;
          const dy = o.y - kite.y;
          const d = dx * dx + dy * dy;
          if (d < bestDist) {
            bestDist = d;
            best = o;
          }
        }
        return best;
      }

      function upgradeKite(kite, tier, titleText, forcedShape) {
        if (!kite) return;
        const prevTier = kite.tier;
        kite.tier = Math.max(kite.tier, tier);
        if (forcedShape === 'GARUDA') {
          kite.shape = 'GARUDA';
          kite.hp = kite.maxHp;
          kite.sharpness = Math.max(kite.sharpness, 2.65);
          kite.shieldTimer = Math.max(kite.shieldTimer, 9.5);
          if (kite.tail && kite.tail.length > 7) {
            kite.tail.length = 7;
          }
        } else if (forcedShape === 'ROKET') {
          kite.shape = 'ROKET';
          kite.hp = kite.maxHp;
          kite.sharpness = Math.max(kite.sharpness, 2.45);
          kite.shieldTimer = Math.max(kite.shieldTimer, 7.5);
          if (kite.tail && kite.tail.length > 7) {
            kite.tail.length = 7;
          }
        } else if (forcedShape === 'SUKHOI_JET') {
          kite.shape = 'SUKHOI_JET';
          kite.hp = kite.maxHp;
          kite.sharpness = Math.max(kite.sharpness, 1.85);
          kite.shieldTimer = Math.max(kite.shieldTimer, 6.5);
          if (kite.tail && kite.tail.length > 7) {
            kite.tail.length = 7;
          }
        } else if (tier === 1) {
          if (prevTier < 1) kite.shape = 'SUKHOI';
          kite.hp = kite.maxHp;
          kite.sharpness = Math.max(kite.sharpness, 1.65);
          kite.shieldTimer = Math.max(kite.shieldTimer, 6.0);
        } else if (forcedShape === 'PETIR' || tier === 2) {
          if (forcedShape === 'PETIR' || prevTier < 2) kite.shape = 'PETIR';
          kite.hp = kite.maxHp;
          kite.sharpness = Math.max(kite.sharpness, 2.25);
          kite.shieldTimer = Math.max(kite.shieldTimer, 8.5);
          if (kite.shape === 'PETIR' && kite.tail && kite.tail.length > 7) {
            kite.tail.length = 7;
          }
        } else if (tier >= 3) {
          kite.shape = 'NAGA';
          kite.hp = kite.maxHp;
          kite.sharpness = Math.max(kite.sharpness, 3.0);
          kite.shieldTimer = Math.max(kite.shieldTimer, 11.0);
          // Expand tail into 17 articulated serpent body segments (18 total incl. head, matching gift dragon!)
          if (!kite.tail) kite.tail = [];
          while (kite.tail.length < 17) {
            const last = kite.tail.length > 0 ? kite.tail[kite.tail.length - 1] : { x: kite.x, y: kite.y };
            kite.tail.push({ x: last.x, y: last.y + 11.5 });
          }
        }
        commandKiteAction(kite, 'jepret', titleText);
        playPowerUpSound();
        for (let i = 0; i < 12; i++) {
          spawnSpark(kite.x, kite.y, (tier >= 2 || forcedShape === 'GARUDA' || forcedShape === 'ROKET') ? '#fde047' : '#38bdf8', 1.4);
        }
      }

      function cutKite(victim, winner) {
        const idx = kites.indexOf(victim);
        if (idx < 0) return;
        kites.splice(idx, 1);
        if (!victim.isBot && victim.userKey) {
          eliminatedUsers.add(victim.userKey);
        }

        playSnapSound();
        shakeTime = 0.22;
        shakeMag = 4.2;

        // Spawn snap sparks
        for (let i = 0; i < 14; i++) {
          spawnSpark(victim.x, victim.y, '#facc15', 1.5);
        }
        spawnFloatText(victim.x, victim.y - 16, '💥 PUTUS!', '#fef08a');

        // Turn victim into a drifting tumbling kite carried by wind
        driftingKites.push({
          name: victim.name,
          avatarUrl: victim.avatarUrl,
          palette: victim.palette,
          shape: victim.shape,
          tier: victim.tier,
          x: victim.x,
          y: victim.y,
          vx: (windBaseX >= 0 ? 1 : -1) * (32 + Math.random() * 24),
          vy: -14 + Math.random() * 12,
          angle: victim.angle,
          spin: (Math.random() > 0.5 ? 1 : -1) * (1.8 + Math.random() * 1.4),
          life: 6.0,
          tail: victim.tail
        });

        // Cute chaser silhouette running on the meadow hill!
        chasers.push({
          x: victim.anchorNormX * W,
          dir: windBaseX >= 0 ? 1 : -1,
          speed: 44 + Math.random() * 18,
          shirt: victim.palette.shirt,
          life: 4.5,
          phase: Math.random() * 6
        });

        if (winner) {
          recordScore(winner, 1);
          winner.hp = Math.min(winner.maxHp, winner.hp + 20);
          spawnFloatText(winner.x, winner.y - 26, '+1 🔥 TEBAS!', '#4ade80');
          setKiteBubble(winner, '🔥 TEBAS ' + victim.name + '!', 3.0);
          showBanner('🔥 @' + winner.name + ' memutus layangan @' + victim.name + '!');
        }
      }

      // ================================================================
      // 7. PARTICLES, SHOCKWAVES, SLASH ARCS & FLOATING TEXTS (GPU-LIGHT)
      // ================================================================
      function spawnSpark(x, y, color, speedScale) {
        if (sparks.length > 96) return;
        const ang = Math.random() * Math.PI * 2;
        const spd = (35 + Math.random() * 88) * (speedScale || 1);
        sparks.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 12,
          color: color || '#fde047',
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
          size: 1.8 + Math.random() * 2.3
        });
      }

      function spawnShockwave(x, y, maxRadius, color, lineWidth) {
        if (shockwaves.length > 14) shockwaves.shift();
        shockwaves.push({
          x: x,
          y: y,
          radius: 10,
          maxRadius: maxRadius || 56,
          color: color || '#fde047',
          lineWidth: lineWidth || 3.0,
          life: 0.48,
          maxLife: 0.48
        });
      }

      function spawnSlashArc(x, y, angle, len, color, doubleCross) {
        if (slashArcs.length > 16) slashArcs.shift();
        slashArcs.push({
          x: x,
          y: y,
          angle: angle,
          len: len || 46,
          color: color || '#fde047',
          doubleCross: Boolean(doubleCross),
          life: 0.38,
          maxLife: 0.38
        });
      }

      function spawnLightningBolt(x1, y1, x2, y2, color) {
        if (lightningBolts.length > 10) lightningBolts.shift();
        const pts = [{ x: x1, y: y1 }];
        const segs = 5;
        for (let i = 1; i < segs; i++) {
          const t = i / segs;
          pts.push({
            x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 26,
            y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 26
          });
        }
        pts.push({ x: x2, y: y2 });
        lightningBolts.push({
          pts: pts,
          color: color || '#fde047',
          life: 0.32,
          maxLife: 0.32
        });
      }

      function spawnFloatText() {
        // Floating sky battle pop-up texts disabled for a clean battle view
      }

      function spawnSmokePuff(x, y, startR, maxR, color) {
        if (smokePuffs.length > 44) smokePuffs.shift();
        smokePuffs.push({
          x: x + (Math.random() - 0.5) * 4,
          y: y + (Math.random() - 0.5) * 4,
          vx: windBaseX * 14 + (Math.random() - 0.5) * 14,
          vy: -10 - Math.random() * 14,
          r: startR || 3.5,
          maxR: maxR || 13,
          color: color || 'rgba(241, 245, 249, 0.72)',
          life: 0.55 + Math.random() * 0.25,
          maxLife: 0.8
        });
      }

      function launchRocketSalvo(senderKite, rocketCount, rocketDamage, giftName) {
        if (!senderKite) return;
        const count = Math.max(1, Math.min(15, parseInt(rocketCount, 10) || 5));
        const dmg = Math.max(10, Math.min(500, parseInt(rocketDamage, 10) || 115));
        const fx = senderKite.anchorNormX * W;
        const fy = getHillSurfaceY(senderKite.anchorNormX) - 22;

        senderKite.rocketLauncherTimer = Math.max(senderKite.rocketLauncherTimer || 0, 0.65 + count * 0.14);
        senderKite.lastActiveAt = simTime;
        setKiteBubble(senderKite, '🚀 SALVO ' + count + ' ROKET!', 3.2);
        spawnFloatText(fx, fy - 18, '🚀 ' + count + ' ROKET!', '#fb923c');

        // Shuffle enemy kites so rockets spread across random targets in the sky
        const enemies = kites.filter(function (o) { return o.id !== senderKite.id; });
        for (let s = enemies.length - 1; s > 0; s--) {
          const j = Math.floor(Math.random() * (s + 1));
          const tmp = enemies[s];
          enemies[s] = enemies[j];
          enemies[j] = tmp;
        }

        const rocketColors = ['#ef4444', '#f97316', '#facc15', '#ec4899', '#38bdf8'];
        for (let i = 0; i < count; i++) {
          let target = null;
          if (enemies.length > 0) {
            target = i < enemies.length
              ? enemies[i]
              : enemies[Math.floor(Math.random() * enemies.length)];
          }
          const fanSpread = count === 1 ? 0 : ((i / (count - 1)) - 0.5) * 0.95;
          const launchAng = -Math.PI * 0.5 + fanSpread + (Math.random() - 0.5) * 0.12;
          rockets.push({
            originKiteId: senderKite.id,
            ownerUserKey: senderKite.userKey,
            ownerName: senderKite.name,
            ownerAvatarUrl: senderKite.avatarUrl,
            anchorNormX: senderKite.anchorNormX,
            x: fx,
            y: fy,
            angle: launchAng,
            speed: 190 + Math.random() * 42,
            maxSpeed: 315,
            delay: i * 0.13,
            launched: false,
            age: 0,
            maxLife: 3.6,
            smokeTimer: 0,
            damage: dmg,
            targetId: target ? target.id : null,
            fallbackX: W * (0.15 + Math.random() * 0.70),
            fallbackY: H * (0.18 + Math.random() * 0.25),
            color: rocketColors[i % rocketColors.length],
            trail: []
          });
        }

        showBanner('🚀 @' + senderKite.name + ' meluncurkan ' + count + ' Roket Pelacak (' + dmg + ' DMG • ' + (giftName || 'Gift') + ')!', true);
      }

      function spawnFlyingDragon(senderKite, durationSec, dragonDamage, giftName) {
        if (!senderKite) return;
        const dur = Math.max(3, Math.min(30, parseInt(durationSec, 10) || 8));
        const dmg = Math.max(10, Math.min(500, parseInt(dragonDamage, 10) || 150));
        // Keep max 3 simultaneous dragons for smooth GPU performance
        if (flyingDragons.length >= 3) {
          flyingDragons.shift();
        }
        const fromLeft = Math.random() > 0.5;
        const startX = fromLeft ? -26 : W + 26;
        const startY = H * (0.28 + Math.random() * 0.26);
        const startAng = fromLeft ? -0.15 : Math.PI + 0.15;

        const segCount = 18;
        const segDist = 11.5;
        const segs = [];
        for (let i = 0; i < segCount; i++) {
          segs.push({
            x: startX - Math.cos(startAng) * i * segDist,
            y: startY - Math.sin(startAng) * i * segDist
          });
        }

        flyingDragons.push({
          originKiteId: senderKite.id,
          ownerUserKey: senderKite.userKey,
          ownerName: senderKite.name,
          ownerAvatarUrl: senderKite.avatarUrl,
          x: startX,
          y: startY,
          angle: startAng,
          speed: 225,
          segs: segs,
          segDist: segDist,
          life: dur,
          maxLife: dur,
          age: 0,
          damage: dmg,
          targetId: null,
          retargetTimer: 0,
          slashCooldowns: {},
          mouthFireTimer: 0.35,
          sparkTimer: 0,
          cutsMade: 0
        });

        playDragonRoarSound();
        spawnShockwave(senderKite.x, senderKite.y, 78, '#facc15', 3.5);
        for (let i = 0; i < 16; i++) {
          spawnSpark(senderKite.x, senderKite.y, i % 2 === 0 ? '#fde047' : '#ef4444', 1.5);
        }
        showBanner('🐉 ULAR NAGA EMAS @' + senderKite.name + ' mengamuk ' + dur + ' detik (' + dmg + ' DMG • ' + (giftName || 'Gift') + ')!', true);
      }

      function spawnFlyingGaruda(senderKite, durationSec, garudaDamage, giftName) {
        if (!senderKite) return;
        const dur = Math.max(3, Math.min(30, parseInt(durationSec, 10) || 6));
        const dmg = Math.max(10, Math.min(500, parseInt(garudaDamage, 10) || 130));
        // Keep max 3 simultaneous Garudas for smooth GPU performance
        if (flyingGarudas.length >= 3) {
          flyingGarudas.shift();
        }
        const fromLeft = Math.random() > 0.5;
        const startX = fromLeft ? -34 : W + 34;
        const startY = H * (0.14 + Math.random() * 0.14);
        const startAng = fromLeft ? 0.28 : Math.PI - 0.28;

        flyingGarudas.push({
          originKiteId: senderKite.id,
          ownerUserKey: senderKite.userKey,
          ownerName: senderKite.name,
          ownerAvatarUrl: senderKite.avatarUrl,
          x: startX,
          y: startY,
          angle: startAng,
          speed: 255,
          life: dur,
          maxLife: dur,
          age: 0,
          damage: dmg,
          targetId: null,
          retargetTimer: 0,
          pullupTimer: 0,
          talonFlashTimer: 0.4,
          diving: false,
          slashCooldowns: {},
          sparkTimer: 0,
          trail: [],
          cutsMade: 0
        });

        playGarudaScreechSound();
        spawnShockwave(senderKite.x, senderKite.y, 74, '#facc15', 3.4);
        for (let i = 0; i < 14; i++) {
          spawnSpark(senderKite.x, senderKite.y, i % 2 === 0 ? '#fde047' : '#f59e0b', 1.45);
        }
        showBanner('🦅 BURUNG GARUDA EMAS @' + senderKite.name + ' menyambar ' + dur + ' detik (' + dmg + ' DMG • ' + (giftName || 'Gift') + ')!', true);
      }

      function launchLightningStorm(senderKite, boltCount, boltDamage, giftName) {
        if (!senderKite) return;
        const count = Math.max(1, Math.min(10, parseInt(boltCount, 10) || 3));
        const dmg = Math.max(10, Math.min(500, parseInt(boltDamage, 10) || 100));
        for (let i = 0; i < count; i++) {
          pendingLightningStrikes.push({
            originKiteId: senderKite.id,
            ownerUserKey: senderKite.userKey,
            ownerName: senderKite.name,
            ownerAvatarUrl: senderKite.avatarUrl,
            delay: 0.14 + i * 0.24,
            damage: dmg
          });
        }
        showBanner('⚡ PETIR ' + count + 'x (' + dmg + ' DMG)! @' + senderKite.name + ' kirim ' + (giftName || 'Gift') + '!', true);
      }

      function awardScoreDirect(userKey, name, avatarUrl, deltaCuts) {
        const entry = leaderboardMap.get(userKey) || {
          name: name || 'Pemain',
          cuts: 0,
          avatarUrl: avatarUrl || ''
        };
        entry.cuts += deltaCuts;
        if (avatarUrl) entry.avatarUrl = avatarUrl;
        leaderboardMap.set(userKey, entry);
        updateLeaderboardUi();
        if (config.roundTarget > 0 && entry.cuts >= config.roundTarget && simTime > roundLockedUntil) {
          triggerRoundWinner(entry);
        }
      }

      function startGiftSwoopAttack(kite, opts) {
        if (!kite) return;
        const maxTargets = opts.maxTargets || 1;
        const candidates = kites
          .filter(function (o) { return o.id !== kite.id; })
          .sort(function (a, b) {
            const da = (a.x - kite.x) * (a.x - kite.x) + (a.y - kite.y) * (a.y - kite.y);
            const db = (b.x - kite.x) * (b.x - kite.x) + (b.y - kite.y) * (b.y - kite.y);
            return da - db;
          });
        const targets = candidates.slice(0, maxTargets).map(function (t) { return t.id; });

        kite.diveState = 'none';
        kite.action = 'jepret';
        kite.actionTimer = 2.6;
        kite.pulseScale = 1.32;
        kite.trailColor = opts.trailColor || '#fde047';
        kite.trail.length = 0;

        spawnShockwave(kite.x, kite.y, opts.ringRadius || 64, opts.trailColor || '#fde047', 3.4);
        for (let i = 0; i < (opts.sparkCount || 14); i++) {
          spawnSpark(kite.x, kite.y, opts.trailColor || '#fde047', 1.5);
        }

        kite.giftAttack = {
          phase: 'charge',      // charge -> swoop -> climb
          timer: 0,
          chargeDur: 0.38,
          swoopDur: opts.swoopDur || 0.46,
          climbDur: 0.95,
          originX: kite.x,
          originY: kite.y,
          startX: kite.x,
          startY: kite.y,
          ctrlX: kite.x,
          ctrlY: kite.y,
          endX: kite.x,
          endY: kite.y,
          targetIds: targets,
          currentTargetId: null,
          hitTriggered: false,
          instantCut: Boolean(opts.instantCut),
          slashDamage: opts.slashDamage || 65,
          trailColor: opts.trailColor || '#fde047',
          sparkColor: opts.sparkColor || '#ffffff',
          lightning: Boolean(opts.lightning),
          doubleCross: Boolean(opts.doubleCross)
        };
      }

      function setupNextGiftSwoopSegment(k, ga) {
        while (ga.targetIds.length > 0) {
          const nextId = ga.targetIds.shift();
          const target = kites.find(function (o) { return o.id === nextId; });
          if (target) {
            ga.phase = 'swoop';
            ga.timer = 0;
            ga.currentTargetId = target.id;
            ga.hitTriggered = false;
            ga.startX = k.x;
            ga.startY = k.y;

            // Overshoot gracefully past target's string to look like a real razor-swoop!
            const dx = target.x - k.x;
            const dy = target.y - k.y;
            const dist = Math.hypot(dx, dy) || 1;
            const nx = dx / dist;
            const ny = dy / dist;
            const overshoot = 36;
            ga.endX = Math.max(W * 0.08, Math.min(W * 0.92, target.x + nx * overshoot));
            ga.endY = Math.max(H * 0.145, Math.min(H * 0.70, target.y + ny * overshoot + 14));

            // Dramatic curved dive arc control point (sweeps wide & low before snapping through)
            const curveSide = (dx >= 0 ? 1 : -1) * (Math.random() > 0.35 ? 1 : -1);
            ga.ctrlX = Math.max(W * 0.05, Math.min(W * 0.95, (ga.startX + ga.endX) * 0.5 - ny * 72 * curveSide));
            ga.ctrlY = Math.max(H * 0.14, Math.min(H * 0.72, Math.max(ga.startY, ga.endY) + 46));
            playSwoopWhoosh(ga.lightning);
            return true;
          }
        }
        // All targets swooped -> triumphant high climb!
        ga.phase = 'climb';
        ga.timer = 0;
        ga.startX = k.x;
        ga.startY = k.y;
        ga.endX = Math.max(W * 0.14, Math.min(W * 0.86, k.anchorNormX * W + windBaseX * 26));
        ga.endY = H * (0.19 + Math.random() * 0.12);
        ga.ctrlX = (ga.startX + ga.endX) * 0.5 + (ga.startX > W * 0.5 ? -44 : 44);
        ga.ctrlY = Math.min(ga.startY, ga.endY) - 34;
        return false;
      }

      // ================================================================
      // 8. 2D STRING INTERSECTION MATH (ADU GESEK GELASAN)
      // ================================================================
      function getKiteStringControlPoint(k) {
        const ax = k.anchorNormX * W;
        const ay = getHillSurfaceY(k.anchorNormX) - 18;
        const midX = (ax + k.x) * 0.5;
        const midY = (ay + k.y) * 0.5;
        // Tight string when attacking, pulling up from dive, or gift-swooping; looser bow when plunging down
        const tautFactor = (k.action === 'tarik' || k.action === 'jepret' || k.diveState === 'pulling_up' || Boolean(k.giftAttack))
          ? 0.22
          : (k.diveState === 'diving' ? 1.25 : 0.95);
        const bowY = 26 * tautFactor;
        const bowX = windBaseX * 16 * tautFactor;
        return {
          ax: ax,
          ay: ay,
          cx: midX + bowX,
          cy: midY + bowY
        };
      }

      function segmentIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
        const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
        if (Math.abs(denom) < 0.0001) return null;
        const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
        const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom;
        // Ignore collisions right at the flyer's hand (t < 0.16)
        if (t > 0.16 && t < 0.98 && u > 0.16 && u < 0.98) {
          return {
            x: x1 + t * (x2 - x1),
            y: y1 + t * (y2 - y1)
          };
        }
        return null;
      }

      function resolveStringClashes(dt) {
        const n = kites.length;
        if (n < 2) return;
        const cutsPending = [];

        for (let i = 0; i < n; i++) {
          const a = kites[i];
          const pa = getKiteStringControlPoint(a);
          // Midpoint of quadratic bezier for accurate curved-string intersection
          const amx = 0.25 * pa.ax + 0.5 * pa.cx + 0.25 * a.x;
          const amy = 0.25 * pa.ay + 0.5 * pa.cy + 0.25 * a.y;

          for (let j = i + 1; j < n; j++) {
            const b = kites[j];
            const pb = getKiteStringControlPoint(b);
            const bmx = 0.25 * pb.ax + 0.5 * pb.cx + 0.25 * b.x;
            const bmy = 0.25 * pb.ay + 0.5 * pb.cy + 0.25 * b.y;

            // Check upper & lower half of both strings
            let hit = segmentIntersect(amx, amy, a.x, a.y, bmx, bmy, b.x, b.y);
            if (!hit) hit = segmentIntersect(pa.ax, pa.ay, amx, amy, bmx, bmy, b.x, b.y);
            if (!hit) hit = segmentIntersect(amx, amy, a.x, a.y, pb.ax, pb.ay, bmx, bmy);
            if (!hit) continue;

            // Strings are crossing — ADU GESEK!
            a.clashFlash = 0.22;
            b.clashFlash = 0.22;

            // Visual sparks at exact crossing point
            if (Math.random() < 0.65) {
              spawnSpark(hit.x, hit.y, '#fde047', 0.95);
              spawnSpark(hit.x, hit.y, '#fb923c', 0.75);
            }
            playClashZip();

            // Compute duel power
            const powerA = a.sharpness * (a.action === 'jepret' ? 1.85 : a.action === 'tarik' ? 1.45 : 0.9) * (0.85 + Math.random() * 0.35);
            const powerB = b.sharpness * (b.action === 'jepret' ? 1.85 : b.action === 'tarik' ? 1.45 : 0.9) * (0.85 + Math.random() * 0.35);

            const dmgToB = (18 + powerA * 19) * dt * (b.shieldTimer > 0 ? 0.22 : 1.0);
            const dmgToA = (18 + powerB * 19) * dt * (a.shieldTimer > 0 ? 0.22 : 1.0);

            b.hp -= dmgToB;
            a.hp -= dmgToA;

            // Subtle recoil separation so kites bob realistically during clash
            const sepDir = a.x <= b.x ? -1 : 1;
            a.vx += sepDir * 14 * dt;
            b.vx -= sepDir * 14 * dt;

            if (b.hp <= 0 && a.hp > 0) {
              cutsPending.push({ victim: b, winner: a });
            } else if (a.hp <= 0 && b.hp > 0) {
              cutsPending.push({ victim: a, winner: b });
            } else if (a.hp <= 0 && b.hp <= 0) {
              if (powerA >= powerB) {
                a.hp = 12;
                cutsPending.push({ victim: b, winner: a });
              } else {
                b.hp = 12;
                cutsPending.push({ victim: a, winner: b });
              }
            }
          }
        }

        for (let c = 0; c < cutsPending.length; c++) {
          cutKite(cutsPending[c].victim, cutsPending[c].winner);
        }
      }

      // ================================================================
      // 9. PHYSICS UPDATE LOOP (FIXED 30 FPS FRIENDLY)
      // ================================================================
      function updateSimulation(dt) {
        simTime += dt;

        // Auto sky cycle
        if (config.skyMode === 'auto') {
          skyCyclePhase = (skyCyclePhase + dt * 0.0045) % 1;
        }

        // Dynamic Wind
        windGustTimer -= dt;
        const windMult = config.windMode === 'strong' ? 1.65 : config.windMode === 'calm' ? 0.55 : 1.0;
        if (windGustTimer <= 0) {
          windGustTimer = 5 + Math.random() * 6;
          windBaseX = (Math.random() > 0.25 ? 1 : -1) * (0.7 + Math.random() * 0.7) * windMult;
          windSpeedKmh = Math.round(9 + Math.abs(windBaseX) * 12);
        }
        manualWindBoostX *= Math.pow(0.18, dt);
        manualWindBoostY *= Math.pow(0.18, dt);

        // Keep sky lively with bots if enabled
        if (config.autoBots) {
          botSpawnCooldown -= dt;
          const desiredMin = Math.min(config.maxKites, 6);
          if (kites.length < desiredMin && botSpawnCooldown <= 0) {
            botSpawnCooldown = 1.6;
            const botName = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
            if (!findKiteByUser(normalizeUserKey(botName))) {
              spawnKite({ name: botName, isBot: true });
            }
          }
        }

        // Clouds
        const cloudSpeedScale = (windBaseX >= 0 ? 1 : -1) * Math.max(0.5, Math.abs(windBaseX));
        for (let i = 0; i < clouds.length; i++) {
          const cl = clouds[i];
          cl.x += cl.speed * cloudSpeedScale * dt;
          if (cl.x > W + 90) cl.x = -90;
          if (cl.x < -90) cl.x = W + 90;
        }

        // Wind ribbons
        for (let i = 0; i < windRibbons.length; i++) {
          const wr = windRibbons[i];
          wr.x += (wr.speed * cloudSpeedScale + manualWindBoostX * 0.4) * dt;
          wr.phase += dt * 3.5;
          if (wr.x > W + 80) {
            wr.x = -80;
            wr.y = H * (0.16 + Math.random() * 0.55);
          } else if (wr.x < -80) {
            wr.x = W + 80;
            wr.y = H * (0.16 + Math.random() * 0.55);
          }
        }

        // Distant birds
        for (let i = 0; i < birds.length; i++) {
          const bd = birds[i];
          bd.x += bd.speed * dt;
          bd.flap += dt * 7.5;
          if (bd.x > W + 30) {
            bd.x = -30;
            bd.y = H * (0.18 + Math.random() * 0.25);
          }
        }

        // Active Kites
        const skyTopBound = H * 0.145;
        const skyBotBound = H * 0.72;
        const leftBound = W * 0.08;
        const rightBound = W * 0.92;

        for (let i = 0; i < kites.length; i++) {
          const k = kites[i];
          k.phase += dt * 2.6;
          k.swayPhase += dt * k.swaySpeed;
          if (k.shieldTimer > 0) k.shieldTimer = Math.max(0, k.shieldTimer - dt);
          if (k.clashFlash > 0) k.clashFlash = Math.max(0, k.clashFlash - dt);
          if (k.bubbleTimer > 0) k.bubbleTimer = Math.max(0, k.bubbleTimer - dt);
          if (k.rocketLauncherTimer > 0) k.rocketLauncherTimer = Math.max(0, k.rocketLauncherTimer - dt);
          if (k.pulseScale > 1.001) {
            k.pulseScale += (1.0 - k.pulseScale) * Math.min(1, dt * 7.5);
          } else {
            k.pulseScale = 1.0;
          }
          if (k.actionTimer > 0) {
            k.actionTimer -= dt;
            if (k.actionTimer <= 0) k.action = 'idle';
          }

          let handledMotion = false;

          // A. CINEMATIC GIFT SWOOP-STRIKE CHOREOGRAPHY
          if (k.giftAttack) {
            const ga = k.giftAttack;
            ga.timer += dt;
            handledMotion = true;

            if (ga.phase === 'charge') {
              const p = Math.min(1, ga.timer / ga.chargeDur);
              // Hover upward & tilt eagerly while charging energy
              const nextX = ga.originX + Math.sin(p * Math.PI * 4) * 6;
              const nextY = Math.max(skyTopBound, ga.originY - p * 34);
              k.vx = (nextX - k.x) / Math.max(0.01, dt);
              k.vy = (nextY - k.y) / Math.max(0.01, dt);
              k.x = nextX;
              k.y = nextY;
              k.angle = Math.sin(p * Math.PI * 5) * 0.35;
              if (Math.random() < 0.7) {
                spawnSpark(k.x, k.y, ga.trailColor, 1.15);
              }
              if (p >= 1) {
                setupNextGiftSwoopSegment(k, ga);
              }
            } else if (ga.phase === 'swoop') {
              const rawT = Math.min(1, ga.timer / ga.swoopDur);
              // Ease-in-out cubic for snappy whip-like dive acceleration
              const t = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
              const inv = 1 - t;
              const nextX = inv * inv * ga.startX + 2 * inv * t * ga.ctrlX + t * t * ga.endX;
              const nextY = inv * inv * ga.startY + 2 * inv * t * ga.ctrlY + t * t * ga.endY;
              const prevX = k.x;
              const prevY = k.y;
              k.x = Math.max(leftBound, Math.min(rightBound, nextX));
              k.y = Math.max(skyTopBound, Math.min(skyBotBound, nextY));
              k.vx = (k.x - prevX) / Math.max(0.01, dt);
              k.vy = (k.y - prevY) / Math.max(0.01, dt);

              // Point kite nose crisply along the swoop flight tangent!
              const swoopAng = Math.atan2(k.vx, -k.vy);
              k.angle = swoopAng;

              // Emit vivid comet trail sparks
              if (Math.random() < 0.85) {
                spawnSpark(k.x, k.y, ga.trailColor, 0.85);
              }

              // Strike impact right as swoop sweeps across target!
              if (!ga.hitTriggered && rawT >= 0.68) {
                ga.hitTriggered = true;
                const victim = kites.find(function (o) { return o.id === ga.currentTargetId; });
                if (victim) {
                  const slashAng = Math.atan2(k.vy, k.vx);
                  spawnSlashArc(victim.x, victim.y, slashAng, ga.doubleCross ? 58 : 44, ga.trailColor, ga.doubleCross);
                  spawnShockwave(victim.x, victim.y, ga.doubleCross ? 58 : 44, ga.trailColor, 2.8);
                  if (ga.lightning) {
                    spawnLightningBolt(k.x, k.y, victim.x, victim.y, '#fde047');
                    spawnLightningBolt(victim.x, skyTopBound, victim.x, victim.y, '#38bdf8');
                  }
                  for (let s = 0; s < 12; s++) {
                    spawnSpark(victim.x, victim.y, s % 2 === 0 ? ga.trailColor : ga.sparkColor, 1.45);
                  }
                  shakeTime = 0.20;
                  shakeMag = ga.doubleCross ? 5.2 : 3.2;

                  if (victim.shieldTimer > 0) {
                    victim.shieldTimer = 0;
                    victim.hp = Math.max(15, victim.hp - ga.slashDamage * 0.45);
                    spawnFloatText(victim.x, victim.y - 20, '🛡️ PERISAI RETAK!', '#38bdf8');
                    playClashZip();
                  } else if (ga.instantCut || victim.hp <= ga.slashDamage) {
                    cutKite(victim, k);
                  } else {
                    victim.hp -= ga.slashDamage;
                    victim.clashFlash = 0.35;
                    victim.vx += (k.vx >= 0 ? 1 : -1) * 95;
                    victim.vy += 45;
                    spawnFloatText(victim.x, victim.y - 18, '💥 -' + Math.round(ga.slashDamage) + '!', ga.trailColor);
                    playClashZip();
                  }
                }
              }

              if (rawT >= 1) {
                setupNextGiftSwoopSegment(k, ga);
              }
            } else if (ga.phase === 'climb') {
              const rawT = Math.min(1, ga.timer / ga.climbDur);
              const t = 0.5 - 0.5 * Math.cos(rawT * Math.PI);
              const inv = 1 - t;
              const nextX = inv * inv * ga.startX + 2 * inv * t * ga.ctrlX + t * t * ga.endX;
              const nextY = inv * inv * ga.startY + 2 * inv * t * ga.ctrlY + t * t * ga.endY;
              const prevX = k.x;
              const prevY = k.y;
              k.x = Math.max(leftBound, Math.min(rightBound, nextX));
              k.y = Math.max(skyTopBound, Math.min(skyBotBound, nextY));
              k.vx = (k.x - prevX) / Math.max(0.01, dt);
              k.vy = (k.y - prevY) / Math.max(0.01, dt);
              const climbAng = Math.max(-0.85, Math.min(0.85, Math.atan2(k.vx, -k.vy) * 0.65));
              k.angle += (climbAng - k.angle) * Math.min(1, dt * 10);
              if (rawT >= 1) {
                k.cruiseX = k.x;
                k.cruiseY = k.y;
                k.targetX = k.x;
                k.targetY = k.y;
                k.giftAttack = null;
                k.trailColor = '';
              }
            }
          }

          // B. PERIODIC SHARP DIVE & PULL-UP MANEUVER (DEFAULT SKY CHOREOGRAPHY)
          if (!handledMotion && k.action === 'idle') {
            if (k.diveState === 'none') {
              k.nextDiveTimer -= dt;
              if (k.nextDiveTimer <= 0) {
                // Start a graceful sharp downward dive!
                k.diveState = 'diving';
                k.diveTimer = 0;
                k.diveDur = 0.65 + Math.random() * 0.25;
                k.diveStartX = k.x;
                k.diveStartY = k.y;
                // Choose dive direction toward center of screen so kite stays visible
                const preferDir = k.x < W * 0.35 ? 1 : k.x > W * 0.65 ? -1 : (Math.random() > 0.5 ? 1 : -1);
                k.diveDirX = preferDir;
                const dropDist = H * (0.17 + Math.random() * 0.11);
                k.diveBottomX = Math.max(leftBound + 12, Math.min(rightBound - 12, k.x + preferDir * (58 + Math.random() * 44)));
                k.diveBottomY = Math.min(skyBotBound - 14, Math.max(k.y + 65, k.y + dropDist));
              }
            }

            if (k.diveState === 'diving') {
              handledMotion = true;
              k.diveTimer += dt;
              const rawT = Math.min(1, k.diveTimer / k.diveDur);
              // Accelerating sharp plunge curve
              const t = rawT * rawT;
              const inv = 1 - t;
              const ctrlX = (k.diveStartX + k.diveBottomX) * 0.5 + k.diveDirX * 26;
              const ctrlY = k.diveStartY + (k.diveBottomY - k.diveStartY) * 0.22;
              const nextX = inv * inv * k.diveStartX + 2 * inv * t * ctrlX + t * t * k.diveBottomX;
              const nextY = inv * inv * k.diveStartY + 2 * inv * t * ctrlY + t * t * k.diveBottomY;
              const prevX = k.x;
              const prevY = k.y;
              k.x = Math.max(leftBound, Math.min(rightBound, nextX));
              k.y = Math.max(skyTopBound, Math.min(skyBotBound, nextY));
              k.vx = (k.x - prevX) / Math.max(0.01, dt);
              k.vy = (k.y - prevY) / Math.max(0.01, dt);

              // Nose pitches sharply downward along dive trajectory!
              const diveAngle = Math.atan2(k.vx, -k.vy);
              k.angle += (diveAngle - k.angle) * Math.min(1, dt * 11);

              if (rawT >= 1) {
                k.diveState = 'pulling_up';
                k.diveTimer = 0;
                // Gentle, unhurried climb back up to cruise sky altitude
                k.diveDur = 1.65 + Math.random() * 0.45;
                k.diveStartX = k.x;
                k.diveStartY = k.y;
                k.cruiseX = Math.max(W * 0.15, Math.min(W * 0.85, k.anchorNormX * W + windBaseX * 28 + (Math.random() - 0.5) * 84));
                k.cruiseY = H * (0.20 + Math.random() * 0.18);
              }
            } else if (k.diveState === 'pulling_up') {
              handledMotion = true;
              k.diveTimer += dt;
              const rawT = Math.min(1, k.diveTimer / k.diveDur);
              // Smooth, graceful cosine ease-in-out climb (not too fast!)
              const t = 0.5 - 0.5 * Math.cos(rawT * Math.PI);
              const inv = 1 - t;
              const ctrlX = (k.diveStartX + k.cruiseX) * 0.5 - k.diveDirX * 36;
              const ctrlY = (k.diveStartY + k.cruiseY) * 0.5 + 14;
              const nextX = inv * inv * k.diveStartX + 2 * inv * t * ctrlX + t * t * k.cruiseX;
              const nextY = inv * inv * k.diveStartY + 2 * inv * t * ctrlY + t * t * k.cruiseY;
              const prevX = k.x;
              const prevY = k.y;
              k.x = Math.max(leftBound, Math.min(rightBound, nextX));
              k.y = Math.max(skyTopBound, Math.min(skyBotBound, nextY));
              k.vx = (k.x - prevX) / Math.max(0.01, dt);
              k.vy = (k.y - prevY) / Math.max(0.01, dt);

              // Smooth nose-up tilt as the flyer gently pulls the kite back skyward
              const pullAngle = Math.max(-0.62, Math.min(0.62, Math.atan2(k.vx, -k.vy) * 0.58));
              k.angle += (pullAngle - k.angle) * Math.min(1, dt * 6.5);

              if (rawT >= 1) {
                k.diveState = 'none';
                k.nextDiveTimer = 3.4 + Math.random() * 4.6;
                k.targetX = k.cruiseX;
                k.targetY = k.cruiseY;
              }
            }
          }

          // C. DEFAULT GRACEFUL LEFT-RIGHT SWAYING & DUEL STEERING
          if (!handledMotion) {
            k.aiDecisionTimer -= dt;
            if (k.aiDecisionTimer <= 0 && k.action === 'idle') {
              k.aiDecisionTimer = 2.0 + Math.random() * 2.5;
              const roll = Math.random();
              const enemy = findNearestEnemy(k);
              if (enemy && roll < (k.isBot ? 0.44 : 0.34)) {
                // Playful swoop near enemy to cross strings!
                k.cruiseX = Math.max(leftBound + 16, Math.min(rightBound - 16, enemy.x + (Math.random() - 0.5) * 44));
                k.cruiseY = Math.max(skyTopBound + 12, Math.min(H * 0.56, enemy.y + (Math.random() - 0.5) * 38));
                if (roll < 0.18) {
                  k.action = 'tarik';
                  k.actionTimer = 1.5;
                }
              } else {
                // Drift cruise center gracefully above their flyer
                const homeX = k.anchorNormX * W + windBaseX * 26;
                k.cruiseX = Math.max(leftBound + 24, Math.min(rightBound - 24, homeX + (Math.random() - 0.5) * 96));
                k.cruiseY = H * (0.21 + Math.random() * 0.28);
              }
            }

            // Rhythmic left-right pendulum figure-8 dance!
            const danceOffsetX = k.action === 'idle' ? Math.sin(k.swayPhase) * k.swayAmpX : Math.sin(k.phase * 1.4) * 18;
            const danceOffsetY = k.action === 'idle' ? Math.sin(k.swayPhase * 2.0) * k.swayAmpY : Math.cos(k.phase * 1.5) * 10;
            const goalX = k.action === 'idle'
              ? Math.max(leftBound, Math.min(rightBound, k.cruiseX + danceOffsetX + windBaseX * 14))
              : k.targetX;
            const goalY = k.action === 'idle'
              ? Math.max(skyTopBound, Math.min(skyBotBound, k.cruiseY + danceOffsetY))
              : k.targetY;

            const agility = (k.action === 'jepret' ? 4.8 : k.action === 'tarik' ? 3.8 : 2.35) + k.tier * 0.25;
            const desiredVx = (goalX - k.x) * agility + manualWindBoostX;
            const desiredVy = (goalY - k.y) * agility + manualWindBoostY;

            const lerpAlpha = Math.min(1, dt * 4.8);
            k.vx += (desiredVx - k.vx) * lerpAlpha;
            k.vy += (desiredVy - k.vy) * lerpAlpha;

            const maxSpd = k.action === 'jepret' ? 235 : k.action === 'tarik' ? 190 : 145;
            const spd = Math.hypot(k.vx, k.vy);
            if (spd > maxSpd) {
              k.vx = (k.vx / spd) * maxSpd;
              k.vy = (k.vy / spd) * maxSpd;
            }

            k.x = Math.max(leftBound, Math.min(rightBound, k.x + k.vx * dt));
            k.y = Math.max(skyTopBound, Math.min(skyBotBound, k.y + k.vy * dt));

            // Expressive left-right banking tilt synced with horizontal sway
            const swayBank = Math.cos(k.swayPhase) * 0.26;
            const velBank = (k.vx / 115) * 0.52;
            const targetAngle = Math.max(-0.88, Math.min(0.88, velBank + swayBank * 0.55));
            k.angle += (targetAngle - k.angle) * Math.min(1, dt * 8.5);
          }

          // Record lightweight motion trail during swoops, dives, or tarik/jepret
          const showTrail = Boolean(k.giftAttack) || k.diveState !== 'none' || k.action === 'tarik' || k.action === 'jepret';
          if (showTrail) {
            k.trail.push({ x: k.x, y: k.y });
            const maxTrailLen = k.giftAttack ? 11 : 7;
            if (k.trail.length > maxTrailLen) k.trail.shift();
          } else if (k.trail.length > 0) {
            k.trail.shift();
          }

          // Update multi-segment ribbon tail OR full-size articulated dragon serpent body physics
          const isDragonKite = k.shape === 'NAGA';
          const segLen = isDragonKite ? 11.5 : (k.tier >= 2 ? 10.5 : 8.5);
          let px = k.x - Math.sin(k.angle) * (isDragonKite ? 11.5 : 14);
          let py = k.y + Math.cos(k.angle) * (isDragonKite ? 11.5 : 14);
          for (let t = 0; t < k.tail.length; t++) {
            const node = k.tail[t];
            if (isDragonKite) {
              // Slithering serpent wave behind the full-size dragon kite head
              node.x += (windBaseX * 26 + Math.sin(simTime * 10 - t * 0.55 + k.phase) * 34) * dt;
              node.y += (20 + Math.cos(simTime * 8 - t * 0.5 + k.phase) * 11) * dt;
            } else {
              node.x += (windBaseX * 28 + Math.sin(simTime * 7.5 + t * 0.9 + k.phase) * 26) * dt;
              node.y += 28 * dt;
            }
            const dx = node.x - px;
            const dy = node.y - py;
            const d = Math.hypot(dx, dy) || 1;
            node.x = px + (dx / d) * segLen;
            node.y = py + (dy / d) * segLen;
            px = node.x;
            py = node.y;
          }
        }

        // String-cutting clash resolution
        clashCheckCounter++;
        if (clashCheckCounter % 1 === 0) {
          resolveStringClashes(dt);
        }

        // Drifting cut kites
        for (let i = driftingKites.length - 1; i >= 0; i--) {
          const dk = driftingKites[i];
          dk.life -= dt;
          dk.x += (dk.vx + windBaseX * 24) * dt;
          dk.y += (dk.vy + Math.sin(simTime * 4 + i) * 14) * dt;
          dk.angle += dk.spin * dt;
          // Tail follows tumble
          const dSegLen = dk.shape === 'NAGA' ? 11.5 : 8;
          let px = dk.x;
          let py = dk.y;
          for (let t = 0; t < dk.tail.length; t++) {
            const node = dk.tail[t];
            const dx = node.x - px;
            const dy = node.y - py;
            const d = Math.hypot(dx, dy) || 1;
            node.x = px + (dx / d) * dSegLen;
            node.y = py + (dy / d) * dSegLen;
            px = node.x;
            py = node.y;
          }
          if (dk.life <= 0 || dk.x < -80 || dk.x > W + 80 || dk.y < -80) {
            driftingKites.splice(i, 1);
          }
        }

        // Hill chasers
        for (let i = chasers.length - 1; i >= 0; i--) {
          const ch = chasers[i];
          ch.life -= dt;
          ch.x += ch.dir * ch.speed * dt;
          ch.phase += dt * 14;
          if (ch.life <= 0 || ch.x < -20 || ch.x > W + 20) {
            chasers.splice(i, 1);
          }
        }

        // Sparks
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.life -= dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vy += 120 * dt;
          if (sp.life <= 0) sparks.splice(i, 1);
        }

        // Shockwave Rings
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.life -= dt;
          const p = 1 - Math.max(0, sw.life / sw.maxLife);
          sw.radius = 10 + (sw.maxRadius - 10) * (1 - Math.pow(1 - p, 2));
          if (sw.life <= 0) shockwaves.splice(i, 1);
        }

        // Slash Cut Arcs
        for (let i = slashArcs.length - 1; i >= 0; i--) {
          slashArcs[i].life -= dt;
          if (slashArcs[i].life <= 0) slashArcs.splice(i, 1);
        }

        // Lightning Bolts
        for (let i = lightningBolts.length - 1; i >= 0; i--) {
          lightningBolts[i].life -= dt;
          if (lightningBolts[i].life <= 0) lightningBolts.splice(i, 1);
        }

        // Homing Rockets launched from character on the hill
        for (let i = rockets.length - 1; i >= 0; i--) {
          const r = rockets[i];
          if (r.delay > 0) {
            r.delay -= dt;
            r.x = r.anchorNormX * W;
            r.y = getHillSurfaceY(r.anchorNormX) - 22;
            continue;
          }
          if (!r.launched) {
            r.launched = true;
            playRocketLaunchSound();
            spawnShockwave(r.x, r.y, 26, '#fb923c', 2.4);
            for (let s = 0; s < 5; s++) {
              spawnSpark(r.x, r.y, s % 2 === 0 ? '#fde047' : '#f97316', 1.1);
            }
            for (let m = 0; m < 3; m++) {
              spawnSmokePuff(r.x, r.y, 4, 15, 'rgba(254, 215, 170, 0.72)');
            }
          }

          r.age += dt;
          let tgt = r.targetId !== null ? kites.find(function (o) { return o.id === r.targetId; }) : null;
          if (!tgt) {
            const avail = kites.filter(function (o) { return o.id !== r.originKiteId; });
            if (avail.length > 0) {
              tgt = avail[Math.floor(Math.random() * avail.length)];
              r.targetId = tgt.id;
            }
          }

          const aimX = tgt ? tgt.x : r.fallbackX;
          const aimY = tgt ? tgt.y : r.fallbackY;
          const desiredAng = Math.atan2(aimY - r.y, aimX - r.x);
          let diff = desiredAng - r.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const turnRate = r.age < 0.22 ? 3.2 : 8.2;
          r.angle += Math.max(-turnRate * dt, Math.min(turnRate * dt, diff));

          r.speed = Math.min(r.maxSpeed, r.speed + 190 * dt);
          r.x += Math.cos(r.angle) * r.speed * dt;
          r.y += Math.sin(r.angle) * r.speed * dt;

          r.trail.push({ x: r.x, y: r.y });
          if (r.trail.length > 8) r.trail.shift();

          r.smokeTimer -= dt;
          if (r.smokeTimer <= 0) {
            r.smokeTimer = 0.055;
            spawnSmokePuff(
              r.x - Math.cos(r.angle) * 10,
              r.y - Math.sin(r.angle) * 10,
              2.8,
              11,
              'rgba(241, 245, 249, 0.68)'
            );
          }

          const distToAim = Math.hypot(aimX - r.x, aimY - r.y);
          const hitTarget = Boolean(tgt && distToAim < 24);
          const expired = r.age >= r.maxLife || (!tgt && distToAim < 18) || r.y < -30 || r.x < -30 || r.x > W + 30;
          if (hitTarget || expired) {
            playRocketBoomSound();
            shakeTime = 0.20;
            shakeMag = 4.4;
            spawnShockwave(r.x, r.y, 52, '#f97316', 3.4);
            spawnShockwave(r.x, r.y, 32, '#fef08a', 2.2);
            for (let s = 0; s < 13; s++) {
              spawnSpark(r.x, r.y, s % 3 === 0 ? '#fef08a' : s % 3 === 1 ? '#f97316' : '#ef4444', 1.45);
            }
            for (let m = 0; m < 4; m++) {
              spawnSmokePuff(r.x, r.y, 5, 18, 'rgba(226, 232, 240, 0.65)');
            }

            if (hitTarget && tgt) {
              const ownerKite = kites.find(function (o) { return o.id === r.originKiteId; }) || null;
              const rocketDmg = Math.max(10, parseInt(r.damage, 10) || 115);
              if (tgt.shieldTimer > 0) {
                tgt.shieldTimer = Math.max(0, tgt.shieldTimer - 3.5);
                const shieldDmg = Math.max(10, Math.round(rocketDmg * 0.42));
                tgt.hp = Math.max(12, tgt.hp - shieldDmg);
                tgt.clashFlash = 0.35;
                spawnFloatText(tgt.x, tgt.y - 20, '🛡️ ROKET DITAHAN (-' + shieldDmg + ')', '#38bdf8');
              } else {
                tgt.hp -= rocketDmg;
                tgt.clashFlash = 0.4;
                if (tgt.hp <= 0) {
                  cutKite(tgt, ownerKite);
                  if (!ownerKite) {
                    awardScoreDirect(r.ownerUserKey, r.ownerName, r.ownerAvatarUrl, 1);
                    showBanner('🚀 Roket @' + r.ownerName + ' meledakkan layangan @' + tgt.name + '!');
                  }
                } else {
                  tgt.vx += Math.cos(r.angle) * 85;
                  tgt.vy -= 45;
                  spawnFloatText(tgt.x, tgt.y - 20, '🚀 BOOM -' + rocketDmg + '!', '#fb923c');
                }
              }
            }
            rockets.splice(i, 1);
          }
        }

        // Smoke Puffs
        for (let i = smokePuffs.length - 1; i >= 0; i--) {
          const sm = smokePuffs[i];
          sm.life -= dt;
          sm.x += sm.vx * dt;
          sm.y += sm.vy * dt;
          const prog = 1 - Math.max(0, sm.life / sm.maxLife);
          sm.r = sm.r + (sm.maxR - sm.r) * Math.min(1, dt * 4.5 + prog * 0.08);
          if (sm.life <= 0) smokePuffs.splice(i, 1);
        }

        // Flying Golden Serpent Dragons (GPU-light articulated spine hunter)
        for (let i = flyingDragons.length - 1; i >= 0; i--) {
          const dg = flyingDragons[i];
          dg.life -= dt;
          dg.age += dt;
          if (dg.mouthFireTimer > 0) dg.mouthFireTimer = Math.max(0, dg.mouthFireTimer - dt);

          // Decrement per-kite slash cooldowns
          const cdKeys = Object.keys(dg.slashCooldowns);
          for (let c = 0; c < cdKeys.length; c++) {
            dg.slashCooldowns[cdKeys[c]] -= dt;
            if (dg.slashCooldowns[cdKeys[c]] <= 0) delete dg.slashCooldowns[cdKeys[c]];
          }

          const exiting = dg.life <= 1.05;
          let aimX = W * 0.5 + Math.cos(dg.age * 1.9) * (W * 0.34);
          let aimY = H * 0.36 + Math.sin(dg.age * 2.5) * (H * 0.18);

          if (exiting) {
            // Soar gracefully upward into the clouds as duration finishes
            aimX = dg.x + (dg.x < W * 0.5 ? -80 : 80);
            aimY = -90;
          } else {
            dg.retargetTimer -= dt;
            let tgt = dg.targetId !== null ? kites.find(function (o) { return o.id === dg.targetId; }) : null;
            if (!tgt || dg.retargetTimer <= 0 || dg.slashCooldowns[tgt.id]) {
              const enemies = kites.filter(function (o) {
                return o.id !== dg.originKiteId && o.userKey !== dg.ownerUserKey && !dg.slashCooldowns[o.id];
              });
              if (enemies.length > 0) {
                tgt = enemies[Math.floor(Math.random() * enemies.length)];
                dg.targetId = tgt.id;
                dg.retargetTimer = 1.6;
              } else {
                dg.targetId = null;
                dg.retargetTimer = 0.5;
              }
            }
            if (tgt) {
              aimX = tgt.x;
              aimY = tgt.y;
            }
          }

          // Smooth organic serpent steering + slithering sinusoidal weave
          const desiredAng = Math.atan2(aimY - dg.y, aimX - dg.x) + Math.sin(dg.age * 7.2) * (exiting ? 0.12 : 0.42);
          let diff = desiredAng - dg.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const turnRate = exiting ? 4.2 : 5.4;
          dg.angle += Math.max(-turnRate * dt, Math.min(turnRate * dt, diff));

          const curSpeed = exiting ? 265 : dg.speed;
          dg.x += Math.cos(dg.angle) * curSpeed * dt;
          dg.y += Math.sin(dg.angle) * curSpeed * dt;

          // Keep inside soft play sky while actively hunting
          if (!exiting) {
            if (dg.x < W * 0.04) dg.angle += 1.6 * dt;
            if (dg.x > W * 0.96) dg.angle -= 1.6 * dt;
            if (dg.y < H * 0.13) dg.y = H * 0.13;
            if (dg.y > H * 0.72) dg.y = H * 0.72;
          }

          // Update 18-segment follow-the-leader serpent spine
          dg.segs[0].x = dg.x;
          dg.segs[0].y = dg.y;
          for (let s = 1; s < dg.segs.length; s++) {
            const prev = dg.segs[s - 1];
            const cur = dg.segs[s];
            const dx = cur.x - prev.x;
            const dy = cur.y - prev.y;
            const d = Math.hypot(dx, dy) || 1;
            // Subtle tail-end flutter wave
            const wave = Math.sin(simTime * 11 - s * 0.55) * (s > 10 ? 1.15 : 0.45);
            const nx = dx / d;
            const ny = dy / d;
            cur.x = prev.x + nx * dg.segDist - ny * wave;
            cur.y = prev.y + ny * dg.segDist + nx * wave;
          }

          // Lightweight golden ember trail
          dg.sparkTimer -= dt;
          if (dg.sparkTimer <= 0) {
            dg.sparkTimer = 0.075;
            spawnSpark(dg.x, dg.y, Math.random() > 0.4 ? '#fde047' : '#f97316', 0.85);
          }

          // Slash any enemy kite that touches the dragon's head!
          if (!exiting) {
            for (let kIdx = kites.length - 1; kIdx >= 0; kIdx--) {
              const victim = kites[kIdx];
              if (!victim || victim.id === dg.originKiteId || victim.userKey === dg.ownerUserKey) continue;
              if (dg.slashCooldowns[victim.id]) continue;
              const distH = Math.hypot(victim.x - dg.x, victim.y - dg.y);
              if (distH < 32) {
                dg.slashCooldowns[victim.id] = 0.55;
                dg.mouthFireTimer = 0.28;
                dg.targetId = null;

                spawnSlashArc(victim.x, victim.y, dg.angle, 56, '#f97316', true);
                spawnShockwave(victim.x, victim.y, 48, '#fde047', 3.0);
                for (let sp = 0; sp < 10; sp++) {
                  spawnSpark(victim.x, victim.y, sp % 2 === 0 ? '#fde047' : '#ef4444', 1.4);
                }
                shakeTime = 0.16;
                shakeMag = 3.8;

                const ownerKite = kites.find(function (o) { return o.id === dg.originKiteId; }) || null;
                const dragonDmg = Math.max(10, parseInt(dg.damage, 10) || 150);
                if (victim.shieldTimer > 0) {
                  victim.shieldTimer = Math.max(0, victim.shieldTimer - 4.0);
                  const shieldDmg = Math.max(10, Math.round(dragonDmg * 0.4));
                  victim.hp = Math.max(12, victim.hp - shieldDmg);
                  victim.clashFlash = 0.35;
                  spawnFloatText(victim.x, victim.y - 20, '🛡️ DITEBAS NAGA (-' + shieldDmg + ')', '#facc15');
                  playClashZip();
                } else {
                  victim.hp -= dragonDmg;
                  victim.clashFlash = 0.4;
                  if (victim.hp <= 0) {
                    dg.cutsMade++;
                    cutKite(victim, ownerKite);
                    if (!ownerKite) {
                      awardScoreDirect(dg.ownerUserKey, dg.ownerName, dg.ownerAvatarUrl, 1);
                      showBanner('🐉 Ular Naga @' + dg.ownerName + ' menebas layangan @' + victim.name + '!');
                    }
                  } else {
                    victim.vx += Math.cos(dg.angle) * 105;
                    victim.vy += Math.sin(dg.angle) * 70;
                    spawnFloatText(victim.x, victim.y - 20, '🐉 TEBAS -' + dragonDmg + '!', '#f97316');
                    playClashZip();
                  }
                }
              }
            }
          }

          if (dg.life <= 0) {
            flyingDragons.splice(i, 1);
          }
        }

        // Flying Golden Garuda Swoop Hunters (GPU-light diving raptor)
        for (let i = flyingGarudas.length - 1; i >= 0; i--) {
          const gd = flyingGarudas[i];
          gd.life -= dt;
          gd.age += dt;
          if (gd.talonFlashTimer > 0) gd.talonFlashTimer = Math.max(0, gd.talonFlashTimer - dt);
          if (gd.pullupTimer > 0) gd.pullupTimer = Math.max(0, gd.pullupTimer - dt);

          const cdKeys = Object.keys(gd.slashCooldowns);
          for (let c = 0; c < cdKeys.length; c++) {
            gd.slashCooldowns[cdKeys[c]] -= dt;
            if (gd.slashCooldowns[cdKeys[c]] <= 0) delete gd.slashCooldowns[cdKeys[c]];
          }

          const exiting = gd.life <= 0.95;
          let aimX = W * 0.5 + Math.cos(gd.age * 2.1) * (W * 0.36);
          let aimY = H * 0.24 + Math.sin(gd.age * 2.4) * (H * 0.11);
          gd.diving = false;

          if (exiting) {
            aimX = gd.x + (gd.x < W * 0.5 ? -90 : 90);
            aimY = -95;
          } else if (gd.pullupTimer > 0) {
            // Majestic upward bank climb right after a swoop strike
            aimX = W * 0.5 + Math.cos(gd.age * 2.6) * (W * 0.32);
            aimY = H * 0.17;
          } else {
            gd.retargetTimer -= dt;
            let tgt = gd.targetId !== null ? kites.find(function (o) { return o.id === gd.targetId; }) : null;
            if (!tgt || gd.retargetTimer <= 0 || gd.slashCooldowns[tgt.id]) {
              const enemies = kites.filter(function (o) {
                return o.id !== gd.originKiteId && o.userKey !== gd.ownerUserKey && !gd.slashCooldowns[o.id];
              });
              if (enemies.length > 0) {
                tgt = enemies[Math.floor(Math.random() * enemies.length)];
                gd.targetId = tgt.id;
                gd.retargetTimer = 1.5;
              } else {
                gd.targetId = null;
                gd.retargetTimer = 0.45;
              }
            }
            if (tgt) {
              aimX = tgt.x;
              aimY = tgt.y;
              gd.diving = true;
            }
          }

          const desiredAng = Math.atan2(aimY - gd.y, aimX - gd.x);
          let diff = desiredAng - gd.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const turnRate = exiting ? 4.4 : (gd.diving ? 6.8 : 4.8);
          gd.angle += Math.max(-turnRate * dt, Math.min(turnRate * dt, diff));

          const curSpeed = exiting ? 290 : (gd.diving ? 315 : 235);
          gd.x += Math.cos(gd.angle) * curSpeed * dt;
          gd.y += Math.sin(gd.angle) * curSpeed * dt;

          if (!exiting) {
            if (gd.x < W * 0.04) gd.angle += 1.8 * dt;
            if (gd.x > W * 0.96) gd.angle -= 1.8 * dt;
            if (gd.y < H * 0.11) gd.y = H * 0.11;
            if (gd.y > H * 0.72) gd.y = H * 0.72;
          }

          // Compact golden air-stream trail
          gd.trail.push({ x: gd.x, y: gd.y });
          if (gd.trail.length > 12) gd.trail.shift();

          // Lightweight golden feather/spark trail
          gd.sparkTimer -= dt;
          if (gd.sparkTimer <= 0) {
            gd.sparkTimer = gd.diving ? 0.055 : 0.095;
            spawnSpark(gd.x, gd.y, Math.random() > 0.35 ? '#fde047' : '#f59e0b', gd.diving ? 1.1 : 0.75);
          }

          // Talon swoop strike on enemy kites
          if (!exiting) {
            for (let kIdx = kites.length - 1; kIdx >= 0; kIdx--) {
              const victim = kites[kIdx];
              if (!victim || victim.id === gd.originKiteId || victim.userKey === gd.ownerUserKey) continue;
              if (gd.slashCooldowns[victim.id]) continue;
              const distH = Math.hypot(victim.x - gd.x, victim.y - gd.y);
              if (distH < 36) {
                gd.slashCooldowns[victim.id] = 0.65;
                gd.talonFlashTimer = 0.34;
                gd.pullupTimer = 0.42;
                gd.targetId = null;

                spawnSlashArc(victim.x, victim.y, gd.angle, 58, '#fde047', true);
                spawnShockwave(victim.x, victim.y, 52, '#f59e0b', 3.2);
                for (let sp = 0; sp < 12; sp++) {
                  spawnSpark(victim.x, victim.y, sp % 2 === 0 ? '#fde047' : '#dc2626', 1.45);
                }
                shakeTime = 0.16;
                shakeMag = 3.9;

                const ownerKite = kites.find(function (o) { return o.id === gd.originKiteId; }) || null;
                const garudaDmg = Math.max(10, parseInt(gd.damage, 10) || 130);
                if (victim.shieldTimer > 0) {
                  victim.shieldTimer = Math.max(0, victim.shieldTimer - 3.6);
                  const shieldDmg = Math.max(10, Math.round(garudaDmg * 0.4));
                  victim.hp = Math.max(12, victim.hp - shieldDmg);
                  victim.clashFlash = 0.35;
                  spawnFloatText(victim.x, victim.y - 20, '🛡️ DISAMBAR GARUDA (-' + shieldDmg + ')', '#fde047');
                  playClashZip();
                } else {
                  victim.hp -= garudaDmg;
                  victim.clashFlash = 0.4;
                  if (victim.hp <= 0) {
                    gd.cutsMade++;
                    cutKite(victim, ownerKite);
                    if (!ownerKite) {
                      awardScoreDirect(gd.ownerUserKey, gd.ownerName, gd.ownerAvatarUrl, 1);
                      showBanner('🦅 Burung Garuda @' + gd.ownerName + ' menyambar layangan @' + victim.name + '!');
                    }
                  } else {
                    victim.vx += Math.cos(gd.angle) * 115;
                    victim.vy += Math.sin(gd.angle) * 80;
                    spawnFloatText(victim.x, victim.y - 20, '🦅 SAMBAR -' + garudaDmg + '!', '#fde047');
                    playClashZip();
                  }
                }
              }
            }
          }

          if (gd.life <= 0) {
            flyingGarudas.splice(i, 1);
          }
        }

        // Staggered Sky Lightning Strikes (configurable count & damage!)
        for (let i = pendingLightningStrikes.length - 1; i >= 0; i--) {
          const ls = pendingLightningStrikes[i];
          ls.delay -= dt;
          if (ls.delay > 0) continue;

          const enemies = kites.filter(function (o) {
            return o.id !== ls.originKiteId && o.userKey !== ls.ownerUserKey;
          });
          const target = enemies.length > 0 ? enemies[Math.floor(Math.random() * enemies.length)] : null;
          const hitX = target ? target.x : W * (0.16 + Math.random() * 0.68);
          const hitY = target ? target.y : H * (0.24 + Math.random() * 0.34);

          playThunderCrackSound();
          spawnLightningBolt(hitX + (Math.random() - 0.5) * 40, 0, hitX, hitY, '#fde047');
          spawnLightningBolt(hitX + (Math.random() - 0.5) * 28, 0, hitX, hitY, '#38bdf8');
          spawnShockwave(hitX, hitY, 56, '#fde047', 3.4);
          spawnShockwave(hitX, hitY, 36, '#38bdf8', 2.2);
          for (let sp = 0; sp < 12; sp++) {
            spawnSpark(hitX, hitY, sp % 2 === 0 ? '#fde047' : '#38bdf8', 1.5);
          }
          shakeTime = 0.18;
          shakeMag = 4.6;

          if (target) {
            const ownerKite = kites.find(function (o) { return o.id === ls.originKiteId; }) || null;
            if (target.shieldTimer > 0) {
              target.shieldTimer = Math.max(0, target.shieldTimer - 4.0);
              const reduced = Math.round(ls.damage * 0.45);
              target.hp = Math.max(12, target.hp - reduced);
              target.clashFlash = 0.4;
              spawnFloatText(target.x, target.y - 20, '🛡️ PETIR -' + reduced + '!', '#38bdf8');
            } else {
              target.hp -= ls.damage;
              target.clashFlash = 0.45;
              if (target.hp <= 0) {
                cutKite(target, ownerKite);
                if (!ownerKite) {
                  awardScoreDirect(ls.ownerUserKey, ls.ownerName, ls.ownerAvatarUrl, 1);
                  showBanner('⚡ Petir @' + ls.ownerName + ' menyambar putus @' + target.name + '!');
                }
              } else {
                target.vx += (Math.random() > 0.5 ? 1 : -1) * 90;
                target.vy += 50;
                spawnFloatText(target.x, target.y - 20, '⚡ -' + ls.damage + ' DMG!', '#fde047');
              }
            }
          }
          pendingLightningStrikes.splice(i, 1);
        }

        // Camera micro-shake
        if (shakeTime > 0) {
          shakeTime = Math.max(0, shakeTime - dt);
        }

        // Periodic HUD text update (4x/sec instead of every frame)
        hudUpdateTimer -= dt;
        if (hudUpdateTimer <= 0) {
          hudUpdateTimer = 0.25;
          const arrow = windBaseX >= 0 ? '➡️' : '⬅️';
          windPill.textContent = '🌬️ ' + arrow + ' ' + windSpeedKmh + ' km/j • ' + kites.length + ' Layangan';
        }
      }

      // ================================================================
      // 10. CANVAS RENDERING (CLEAN VECTOR ART + SMOOTH 30 FPS)
      // ================================================================
      function drawCloud(x, y, s, color) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, 16 * s, 0, Math.PI * 2);
        ctx.arc(x + 14 * s, y - 5 * s, 19 * s, 0, Math.PI * 2);
        ctx.arc(x + 30 * s, y, 15 * s, 0, Math.PI * 2);
        ctx.arc(x + 15 * s, y + 4 * s, 15 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      function drawKiteFlyer(k) {
        const fx = k.anchorNormX * W;
        const fy = getHillSurfaceY(k.anchorNormX);
        const pulling = k.action === 'tarik' || k.action === 'jepret' || k.diveState === 'pulling_up' || Boolean(k.giftAttack);
        const lean = pulling ? (k.x >= fx ? -0.22 : 0.22) : Math.sin(k.swayPhase * 0.9) * 0.08;

        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(lean);

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.beginPath();
        ctx.ellipse(0, 1, 9, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Legs
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2.5, -9);
        ctx.lineTo(-4.5, 0);
        ctx.moveTo(2.5, -9);
        ctx.lineTo(4.5, 0);
        ctx.stroke();

        // Shirt torso
        ctx.fillStyle = k.palette.shirt;
        ctx.beginPath();
        ctx.roundRect(-5, -19, 10, 11, 3);
        ctx.fill();

        // Head
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath();
        ctx.arc(0, -23.5, 4.3, 0, Math.PI * 2);
        ctx.fill();

        // Hair cap
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0, -24.5, 4.3, Math.PI, Math.PI * 2);
        ctx.fill();

        // Arms raised holding kite reel (bladu)
        const handX = k.x >= fx ? 5 : -5;
        const handY = pulling ? -17 : -21;
        ctx.strokeStyle = '#fed7aa';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(handX, handY);
        ctx.stroke();

        // Spinning reel / kenur spool
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(handX, handY, 2.4, 0, Math.PI * 2);
        ctx.fill();

        // Shoulder Rocket Launcher Tube while firing Rocket Salvo!
        if (k.rocketLauncherTimer > 0) {
          ctx.save();
          ctx.translate(0, -19);
          ctx.rotate(-Math.PI * 0.46);
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.roundRect(-6, -3.5, 19, 7, 2.5);
          ctx.fill();
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          // Glowing muzzle flare
          const flareR = 4.2 + Math.sin(simTime * 35) * 1.6;
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(14, 0, flareR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.restore();
      }

      function drawRocket(r) {
        if (!r.launched) return;
        // 1. Short fiery trail behind rocket
        if (r.trail && r.trail.length >= 2) {
          ctx.save();
          ctx.lineCap = 'round';
          for (let i = 1; i < r.trail.length; i++) {
            const frac = i / r.trail.length;
            ctx.globalAlpha = frac * 0.72;
            ctx.strokeStyle = i > r.trail.length - 3 ? '#fef08a' : '#f97316';
            ctx.lineWidth = 5.5 * frac;
            ctx.beginPath();
            ctx.moveTo(r.trail[i - 1].x, r.trail[i - 1].y);
            ctx.lineTo(r.trail[i].x, r.trail[i].y);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 2. Sleek GPU-light vector rocket body
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(r.angle);

        // Flickering thruster flame cone
        const flameLen = 10 + Math.sin(simTime * 48 + r.age * 20) * 3.5;
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(-7, -3.6);
        ctx.lineTo(-7 - flameLen, 0);
        ctx.lineTo(-7, 3.6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(-7, -2);
        ctx.lineTo(-7 - flameLen * 0.58, 0);
        ctx.lineTo(-7, 2);
        ctx.closePath();
        ctx.fill();

        // Tail fins
        ctx.fillStyle = r.color || '#ef4444';
        ctx.beginPath();
        ctx.moveTo(-8, -3);
        ctx.lineTo(-11, -7.5);
        ctx.lineTo(-3, -3);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-8, 3);
        ctx.lineTo(-11, 7.5);
        ctx.lineTo(-3, 3);
        ctx.closePath();
        ctx.fill();

        // Rocket fuselage
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.roundRect(-8, -3.5, 14, 7, 2.5);
        ctx.fill();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Colored stripe + pointed nose cone
        ctx.fillStyle = r.color || '#ef4444';
        ctx.fillRect(-3.5, -3.2, 4, 6.4);
        ctx.beginPath();
        ctx.moveTo(5.5, -3.6);
        ctx.lineTo(13, 0);
        ctx.lineTo(5.5, 3.6);
        ctx.closePath();
        ctx.fill();

        // Tiny glowing window dot
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(2.5, 0, 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      function drawFlyingGaruda(gd) {
        const fadeAlpha = gd.life < 0.8 ? Math.max(0, gd.life / 0.8) : Math.min(1, gd.age * 4.5);
        ctx.save();
        ctx.globalAlpha = fadeAlpha;

        // 1. Subtle golden wind slipstream behind Garuda
        if (gd.trail && gd.trail.length >= 2) {
          ctx.beginPath();
          ctx.moveTo(gd.trail[0].x, gd.trail[0].y);
          for (let t = 1; t < gd.trail.length; t++) {
            ctx.lineTo(gd.trail[t].x, gd.trail[t].y);
          }
          ctx.strokeStyle = gd.diving ? 'rgba(253, 224, 71, 0.48)' : 'rgba(245, 158, 11, 0.28)';
          ctx.lineWidth = gd.diving ? 5.5 : 3.2;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // 2. Majestic Golden-Crimson Garuda Bird (+X = forward flight direction)
        ctx.save();
        ctx.translate(gd.x, gd.y);
        ctx.rotate(gd.angle);

        const flap = Math.sin(gd.age * (gd.diving ? 16 : 10.5));
        const span = gd.diving ? (43 + flap * 4) : (52 - flap * 7);
        const sweep = gd.diving ? (18 + flap * 3) : (6 + flap * 7);

        // 2a. Ceremonial Fanned Garuda Tail Feathers (-X)
        const tailAngles = [-0.46, -0.23, 0, 0.23, 0.46];
        for (let ti = 0; ti < tailAngles.length; ti++) {
          const ta = tailAngles[ti];
          const tLen = ti === 2 ? 32 : (ti === 1 || ti === 3 ? 29 : 25);
          ctx.save();
          ctx.rotate(ta);
          ctx.fillStyle = ti % 2 === 0 ? '#b91c1c' : '#d97706';
          ctx.beginPath();
          ctx.moveTo(-10, -2.5);
          ctx.lineTo(-tLen, -4.2);
          ctx.lineTo(-tLen - 4, 0);
          ctx.lineTo(-tLen, 4.2);
          ctx.lineTo(-10, 2.5);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.moveTo(-tLen + 4, -2.4);
          ctx.lineTo(-tLen - 4, 0);
          ctx.lineTo(-tLen + 4, 2.4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // 2b. Symmetrical Outstretched Layered Garuda Wings (Left & Right)
        for (let side = -1; side <= 1; side += 2) {
          // Outer primary dark bronze-crimson feathers with 5 scalloped tips
          ctx.fillStyle = '#991b1b';
          ctx.beginPath();
          ctx.moveTo(8, side * 5);
          ctx.quadraticCurveTo(10 - sweep * 0.4, side * (span * 0.62), -sweep, side * span);
          ctx.lineTo(-sweep - 8, side * (span * 0.87));
          ctx.lineTo(-sweep - 3, side * (span * 0.78));
          ctx.lineTo(-sweep - 13, side * (span * 0.66));
          ctx.lineTo(-sweep - 6, side * (span * 0.56));
          ctx.lineTo(-sweep - 15, side * (span * 0.42));
          ctx.lineTo(-sweep - 8, side * (span * 0.30));
          ctx.lineTo(-14, side * 9);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Mid burnished-gold secondary wing feathers
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.moveTo(9, side * 5);
          ctx.quadraticCurveTo(8 - sweep * 0.35, side * (span * 0.52), -sweep * 0.78, side * (span * 0.82));
          ctx.lineTo(-sweep * 0.78 - 7, side * (span * 0.62));
          ctx.lineTo(-sweep * 0.65 - 9, side * (span * 0.40));
          ctx.lineTo(-10, side * 8);
          ctx.closePath();
          ctx.fill();

          // Inner radiant golden shoulder plumes
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.moveTo(10, side * 4);
          ctx.quadraticCurveTo(6 - sweep * 0.2, side * (span * 0.32), -sweep * 0.45, side * (span * 0.52));
          ctx.lineTo(-6, side * 7);
          ctx.closePath();
          ctx.fill();
        }

        // 2c. Extended Golden Talons (cakar menyambar saat menukik!)
        if (gd.diving || gd.talonFlashTimer > 0) {
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(8, -6);
          ctx.lineTo(19, -11);
          ctx.moveTo(10, -5);
          ctx.lineTo(22, -7);
          ctx.moveTo(8, 6);
          ctx.lineTo(19, 11);
          ctx.moveTo(10, 5);
          ctx.lineTo(22, 7);
          ctx.stroke();
        }

        // 2d. Muscular Golden-Bronze Torso + Royal Chest Crest
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(0, -4.5);
        ctx.lineTo(-7, 0);
        ctx.lineTo(0, 4.5);
        ctx.closePath();
        ctx.fill();

        // 2e. Proud Garuda Head, Royal Crown (Mahkota) & Hooked Beak
        // Golden neck ruff
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.ellipse(12, 0, 7.5, 6.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crowned head
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.ellipse(17, 0, 6.5, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Royal swept-back golden crown crest (mahkota Garuda)
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(15, -4);
        ctx.lineTo(6, -10);
        ctx.lineTo(11, -2);
        ctx.lineTo(4, 0);
        ctx.lineTo(11, 2);
        ctx.lineTo(6, 10);
        ctx.lineTo(15, 4);
        ctx.closePath();
        ctx.fill();

        // Sharp hooked golden raptor beak
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(21, -3.2);
        ctx.quadraticCurveTo(29, -1.5, 31, 0.8);
        ctx.quadraticCurveTo(26, 3.2, 21, 3.2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Fierce glowing Garuda eyes
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(18.5, -2.5, 1.9, 0, Math.PI * 2);
        ctx.arc(18.5, 2.5, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(19.2, -2.5, 0.9, 0, Math.PI * 2);
        ctx.arc(19.2, 2.5, 0.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        ctx.restore();
      }

      function drawFlyingDragon(dg) {
        const segs = dg.segs;
        if (!segs || segs.length < 2) return;
        const fadeAlpha = dg.life < 0.85 ? Math.max(0, dg.life / 0.85) : Math.min(1, dg.age * 4);

        ctx.save();
        ctx.globalAlpha = fadeAlpha;

        // 1. Tail fiery plume tip
        const tail = segs[segs.length - 1];
        const prevTail = segs[segs.length - 2];
        const tailAng = Math.atan2(tail.y - prevTail.y, tail.x - prevTail.x);
        ctx.save();
        ctx.translate(tail.x, tail.y);
        ctx.rotate(tailAng);
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(0, -4.5);
        ctx.lineTo(15, 0);
        ctx.lineTo(0, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(1, -2.2);
        ctx.lineTo(10, 0);
        ctx.lineTo(1, 2.2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // 2. Articulated Golden-Crimson Serpent Body (drawn tail -> neck, flat fills = ultra GPU-light)
        for (let s = segs.length - 1; s >= 1; s--) {
          const cur = segs[s];
          const nxt = segs[s - 1];
          const ang = Math.atan2(nxt.y - cur.y, nxt.x - cur.x);
          const ratio = 1 - (s / segs.length);
          const radius = 4.2 + ratio * 7.6;

          // Mini golden claws at front & rear body segments
          if (s === 4 || s === 11) {
            const perpX = -Math.sin(ang);
            const perpY = Math.cos(ang);
            const legSwing = Math.sin(simTime * 10 + s) * 2.5;
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(cur.x + perpX * radius * 0.7, cur.y + perpY * radius * 0.7);
            ctx.lineTo(cur.x + perpX * (radius + 7) + legSwing, cur.y + perpY * (radius + 7));
            ctx.moveTo(cur.x - perpX * radius * 0.7, cur.y - perpY * radius * 0.7);
            ctx.lineTo(cur.x - perpX * (radius + 7) - legSwing, cur.y - perpY * (radius + 7));
            ctx.stroke();
          }

          // Outer crimson-orange serpent scale
          ctx.fillStyle = s % 2 === 0 ? '#dc2626' : '#ea580c';
          ctx.beginPath();
          ctx.arc(cur.x, cur.y, radius, 0, Math.PI * 2);
          ctx.fill();

          // Golden belly/ridge inner scale highlight
          ctx.fillStyle = s % 2 === 0 ? '#facc15' : '#fef08a';
          ctx.beginPath();
          ctx.arc(cur.x, cur.y, radius * 0.54, 0, Math.PI * 2);
          ctx.fill();

          // Pointed golden dorsal ridge fin on every 2nd segment
          if (s % 2 === 1 && s < segs.length - 2) {
            const finX = cur.x - Math.sin(ang) * (radius + 4.5);
            const finY = cur.y + Math.cos(ang) * (radius + 4.5);
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.moveTo(cur.x - Math.cos(ang) * 3.5, cur.y - Math.sin(ang) * 3.5);
            ctx.lineTo(finX, finY);
            ctx.lineTo(cur.x + Math.cos(ang) * 3.5, cur.y + Math.sin(ang) * 3.5);
            ctx.closePath();
            ctx.fill();
          }
        }

        // 3. Expressive Serpent Dragon Head
        ctx.save();
        ctx.translate(dg.x, dg.y);
        ctx.rotate(dg.angle);

        // Fiery mouth breath burst when slashing a kite
        if (dg.mouthFireTimer > 0) {
          const fl = 18 + Math.sin(simTime * 50) * 5;
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(13, -4);
          ctx.lineTo(13 + fl, 0);
          ctx.lineTo(13, 4);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.moveTo(13, -2);
          ctx.lineTo(13 + fl * 0.65, 0);
          ctx.lineTo(13, 2);
          ctx.closePath();
          ctx.fill();
        }

        // Swept-back golden dragon horns / antlers
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-4, -7);
        ctx.lineTo(-16, -14);
        ctx.moveTo(-4, 7);
        ctx.lineTo(-16, 14);
        ctx.stroke();

        // Crimson-gold mane ruff behind head
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.ellipse(-5, 0, 9.5, 11.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Main crimson dragon head + snout
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(-7, -9);
        ctx.lineTo(8, -6.5);
        ctx.lineTo(17, -2.5);
        ctx.lineTo(17, 2.5);
        ctx.lineTo(8, 6.5);
        ctx.lineTo(-7, 9);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Golden forehead crest
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(-4, -3);
        ctx.lineTo(7, 0);
        ctx.lineTo(-4, 3);
        ctx.closePath();
        ctx.fill();

        // Glowing amber dragon eyes
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(4, -4.8, 2.6, 0, Math.PI * 2);
        ctx.arc(4, 4.8, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(5, -4.8, 1.1, 0, Math.PI * 2);
        ctx.arc(5, 4.8, 1.1, 0, Math.PI * 2);
        ctx.fill();

        // Flowing golden dragon whiskers (kumis naga)
        const wWave = Math.sin(simTime * 16) * 4;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(13, -4);
        ctx.quadraticCurveTo(18, -11 + wWave, 6, -15 + wWave);
        ctx.moveTo(13, 4);
        ctx.quadraticCurveTo(18, 11 - wWave, 6, 15 - wWave);
        ctx.stroke();

        ctx.restore();

        // 4. Compact Summoner Tag + Remaining Duration Bar above Dragon Head
        if (dg.life > 0.2) {
          const secLeft = Math.max(1, Math.ceil(dg.life));
          const tagText = '🐉 ' + dg.ownerName + ' • ' + secLeft + 'd';
          ctx.font = '900 9px -apple-system, BlinkMacSystemFont, sans-serif';
          const tw = Math.min(126, ctx.measureText(tagText).width + 14);
          const bx = Math.max(6, Math.min(W - tw - 6, dg.x - tw * 0.5));
          const by = Math.max(68, dg.y - 30);

          ctx.fillStyle = 'rgba(124, 45, 18, 0.88)';
          ctx.beginPath();
          ctx.roundRect(bx, by, tw, 15, 7.5);
          ctx.fill();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = '#fef08a';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tagText, bx + tw * 0.5, by + 7.5, tw - 8);

          const prog = Math.max(0, Math.min(1, dg.life / dg.maxLife));
          ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          ctx.fillRect(bx + 6, by + 16.5, tw - 12, 2.8);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(bx + 6, by + 16.5, (tw - 12) * prog, 2.8);
        }

        ctx.restore();
      }

      function drawChaser(ch) {
        const y = getHillSurfaceY(Math.max(0, Math.min(1, ch.x / W)));
        const legSwing = Math.sin(ch.phase) * 5;
        ctx.save();
        ctx.translate(ch.x, y);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(-legSwing, 0);
        ctx.moveTo(0, -8);
        ctx.lineTo(legSwing, 0);
        ctx.stroke();
        ctx.fillStyle = ch.shirt;
        ctx.fillRect(-3.5, -16, 7, 9);
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath();
        ctx.arc(0, -19.5, 3.4, 0, Math.PI * 2);
        ctx.fill();
        // Waving arms up chasing cut kite
        ctx.strokeStyle = '#fed7aa';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(ch.dir * 5, -22 + Math.sin(ch.phase) * 2);
        ctx.stroke();
        ctx.restore();
      }

      function drawKiteString(k) {
        const p = getKiteStringControlPoint(k);
        const attacking = k.action === 'tarik' || k.action === 'jepret' || k.diveState === 'pulling_up' || Boolean(k.giftAttack);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p.ax, p.ay);
        ctx.quadraticCurveTo(p.cx, p.cy, k.x, k.y);

        if (k.giftAttack && k.trailColor) {
          ctx.strokeStyle = k.trailColor;
          ctx.lineWidth = 2.3;
        } else if (k.clashFlash > 0) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.2;
        } else if (k.tier >= 3) {
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.92)';
          ctx.lineWidth = 2.0;
        } else if (attacking) {
          ctx.strokeStyle = 'rgba(37, 244, 238, 0.92)';
          ctx.lineWidth = 1.75;
        } else {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
          ctx.lineWidth = 1.15;
        }
        ctx.stroke();
        ctx.restore();
      }

      function drawKiteMotionTrail(k) {
        if (!k.trail || k.trail.length < 2) return;
        const isGift = Boolean(k.giftAttack);
        const color = k.trailColor || (k.diveState !== 'none' ? 'rgba(255, 255, 255, 0.55)' : 'rgba(56, 189, 248, 0.62)');
        ctx.save();
        ctx.lineCap = 'round';
        for (let i = 1; i < k.trail.length; i++) {
          const frac = i / k.trail.length;
          ctx.globalAlpha = frac * (isGift ? 0.78 : 0.36);
          ctx.strokeStyle = color;
          ctx.lineWidth = (isGift ? 9.5 : 4.2) * frac;
          ctx.beginPath();
          ctx.moveTo(k.trail[i - 1].x, k.trail[i - 1].y);
          ctx.lineTo(k.trail[i].x, k.trail[i].y);
          ctx.stroke();
        }
        ctx.restore();
      }

      let cachedFlashKiteGrad = null;
      let cachedJetKiteGrad = null;
      let cachedRocketKiteGrad = null;

      function drawKiteShape(k, isDrifting) {
        const isDragonKite = k.shape === 'NAGA';
        const isCustomFullSize = isDragonKite || k.shape === 'SUKHOI_JET' || k.shape === 'ROKET';
        const baseScale = isCustomFullSize ? 1.0 : (k.tier >= 3 ? 1.32 : k.tier === 2 ? 1.24 : k.tier === 1 ? 1.12 : 1.0);
        const scale = baseScale * (k.pulseScale || 1.0);

        if (isDragonKite) {
          // ================================================================
          // FULL-SIZE ARTICULATED SERPENT DRAGON KITE (exact 1:1 scale as gift dragon!)
          // ================================================================
          const segs = [{ x: k.x, y: k.y }].concat(k.tail || []);
          const dScale = 1.0 * (k.pulseScale || 1.0);

          ctx.save();
          // 1. Tail fiery plume tip
          if (segs.length >= 2) {
            const tail = segs[segs.length - 1];
            const prevTail = segs[segs.length - 2];
            const tailAng = Math.atan2(tail.y - prevTail.y, tail.x - prevTail.x);
            ctx.save();
            ctx.translate(tail.x, tail.y);
            ctx.rotate(tailAng);
            ctx.scale(dScale, dScale);
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(0, -4.5);
            ctx.lineTo(15, 0);
            ctx.lineTo(0, 4.5);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.moveTo(1, -2.2);
            ctx.lineTo(10, 0);
            ctx.lineTo(1, 2.2);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // 2. Articulated Golden-Crimson Serpent Body (tail -> neck, GPU-light flat fills)
          for (let s = segs.length - 1; s >= 1; s--) {
            const cur = segs[s];
            const nxt = segs[s - 1];
            const ang = Math.atan2(nxt.y - cur.y, nxt.x - cur.x);
            const ratio = 1 - (s / segs.length);
            const radius = (4.2 + ratio * 7.6) * dScale;

            // Golden claws at front & rear body segments (matching gift dragon)
            if (s === 4 || s === 11) {
              const perpX = -Math.sin(ang);
              const perpY = Math.cos(ang);
              const legSwing = Math.sin(simTime * 10 + s) * 2.5;
              ctx.strokeStyle = '#facc15';
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(cur.x + perpX * radius * 0.7, cur.y + perpY * radius * 0.7);
              ctx.lineTo(cur.x + perpX * (radius + 7) + legSwing, cur.y + perpY * (radius + 7));
              ctx.moveTo(cur.x - perpX * radius * 0.7, cur.y - perpY * radius * 0.7);
              ctx.lineTo(cur.x - perpX * (radius + 7) - legSwing, cur.y - perpY * (radius + 7));
              ctx.stroke();
            }

            // Outer crimson-orange serpent scale
            ctx.fillStyle = s % 2 === 0 ? '#dc2626' : '#ea580c';
            ctx.beginPath();
            ctx.arc(cur.x, cur.y, radius, 0, Math.PI * 2);
            ctx.fill();

            // Golden belly/ridge inner scale highlight
            ctx.fillStyle = s % 2 === 0 ? '#facc15' : '#fef08a';
            ctx.beginPath();
            ctx.arc(cur.x, cur.y, radius * 0.54, 0, Math.PI * 2);
            ctx.fill();

            // Pointed golden dorsal ridge fin on every 2nd segment
            if (s % 2 === 1 && s < segs.length - 2) {
              const finX = cur.x - Math.sin(ang) * (radius + 4.5);
              const finY = cur.y + Math.cos(ang) * (radius + 4.5);
              ctx.fillStyle = '#fde047';
              ctx.beginPath();
              ctx.moveTo(cur.x - Math.cos(ang) * 3.5, cur.y - Math.sin(ang) * 3.5);
              ctx.lineTo(finX, finY);
              ctx.lineTo(cur.x + Math.cos(ang) * 3.5, cur.y + Math.sin(ang) * 3.5);
              ctx.closePath();
              ctx.fill();
            }
          }

          // Shield halo / Golden Dragon aura around kite head
          if (!isDrifting) {
            ctx.beginPath();
            ctx.arc(k.x, k.y, 28, 0, Math.PI * 2);
            ctx.strokeStyle = k.shieldTimer > 0 ? 'rgba(56, 189, 248, 0.78)' : 'rgba(250, 204, 21, 0.78)';
            ctx.lineWidth = 2.2;
            ctx.setLineDash(k.shieldTimer > 0 ? [5, 4] : []);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // 3. Full-Size Expressive Serpent Dragon Head (facing skyward + banking with kite angle)
          ctx.save();
          ctx.translate(k.x, k.y);
          ctx.rotate(k.angle - Math.PI * 0.5);
          ctx.scale(dScale, dScale);

          // Flame breath burst when slashing/attacking
          if (!isDrifting && (k.giftAttack || k.action === 'jepret' || k.action === 'tarik')) {
            const fl = 18 + Math.sin(simTime * 50) * 5;
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(13, -4);
            ctx.lineTo(13 + fl, 0);
            ctx.lineTo(13, 4);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.moveTo(13, -2);
            ctx.lineTo(13 + fl * 0.65, 0);
            ctx.lineTo(13, 2);
            ctx.closePath();
            ctx.fill();
          }

          // Swept-back golden dragon horns / antlers
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-4, -7);
          ctx.lineTo(-16, -14);
          ctx.moveTo(-4, 7);
          ctx.lineTo(-16, 14);
          ctx.stroke();

          // Crimson-gold mane ruff behind head
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.ellipse(-5, 0, 9.5, 11.5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Main crimson dragon head + snout
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.moveTo(-7, -9);
          ctx.lineTo(8, -6.5);
          ctx.lineTo(17, -2.5);
          ctx.lineTo(17, 2.5);
          ctx.lineTo(8, 6.5);
          ctx.lineTo(-7, 9);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Golden forehead crest
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.moveTo(-4, -3);
          ctx.lineTo(7, 0);
          ctx.lineTo(-4, 3);
          ctx.closePath();
          ctx.fill();

          // Glowing amber dragon eyes
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(4, -4.8, 2.6, 0, Math.PI * 2);
          ctx.arc(4, 4.8, 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(5, -4.8, 1.1, 0, Math.PI * 2);
          ctx.arc(5, 4.8, 1.1, 0, Math.PI * 2);
          ctx.fill();

          // Flowing golden dragon whiskers (kumis naga)
          const wWave = Math.sin(simTime * 16 + (k.phase || 0)) * 4;
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(13, -4);
          ctx.quadraticCurveTo(18, -11 + wWave, 6, -15 + wWave);
          ctx.moveTo(13, 4);
          ctx.quadraticCurveTo(18, 11 - wWave, 6, 15 - wWave);
          ctx.stroke();

          ctx.restore();

          // Upright viewer avatar medallion nestled cleanly at the dragon collar
          const dAvR = 9.8;
          const dAvY = k.y + 15;
          ctx.save();
          ctx.beginPath();
          ctx.arc(k.x, dAvY, dAvR, 0, Math.PI * 2);
          ctx.closePath();
          ctx.fillStyle = '#0f172a';
          ctx.fill();
          ctx.clip();
          const dImg = getAvatarImage(k.avatarUrl);
          if (dImg) {
            drawAvatarCover(ctx, dImg, k.x, dAvY, dAvR);
          } else {
            ctx.fillStyle = k.palette.shirt;
            ctx.fillRect(k.x - dAvR, dAvY - dAvR, dAvR * 2, dAvR * 2);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 9.5px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(k.name.charAt(0).toUpperCase(), k.x, dAvY + 0.5);
          }
          ctx.restore();
          ctx.beginPath();
          ctx.arc(k.x, dAvY, dAvR, 0, Math.PI * 2);
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.8;
          ctx.stroke();

          ctx.restore();
        } else {
          // 1. Multi-segment fluttering tail ribbon
          if (k.tail && k.tail.length > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(k.x, k.y);
            for (let t = 0; t < k.tail.length; t++) {
              ctx.lineTo(k.tail[t].x, k.tail[t].y);
            }
            ctx.strokeStyle = k.tier >= 2 ? '#facc15' : k.palette.tail;
            ctx.lineWidth = k.tier >= 2 ? 3.2 : 2.3;
            ctx.lineCap = 'round';
            ctx.stroke();

            // Cute little bow ties along the ribbon tail (AI Studio kite animation charm!)
            for (let t = 1; t < k.tail.length; t += 2) {
              const tn = k.tail[t];
              ctx.fillStyle = t % 4 === 1 ? k.palette.secondary : k.palette.accent;
              ctx.beginPath();
              ctx.ellipse(tn.x, tn.y, 4.2, 2.0, 0.35, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          // 2. Kite Body
          ctx.save();
          ctx.translate(k.x, k.y);
          ctx.rotate(k.angle);
          ctx.scale(scale, scale);

          // Shield halo or Legendary aura
          if (!isDrifting && (k.shieldTimer > 0 || k.tier >= 2 || k.shape === 'GARUDA' || k.shape === 'PETIR' || k.shape === 'SUKHOI_JET' || k.shape === 'ROKET')) {
            const haloR = k.shape === 'SUKHOI_JET'
              ? 45
              : k.shape === 'ROKET'
                ? 40
                : k.shape === 'GARUDA'
                  ? 33
                  : k.shape === 'PETIR'
                    ? 30
                    : 26;
            ctx.beginPath();
            ctx.arc(0, 0, haloR, 0, Math.PI * 2);
            ctx.strokeStyle = k.shieldTimer > 0
              ? 'rgba(56, 189, 248, 0.78)'
              : k.shape === 'ROKET'
                ? 'rgba(251, 146, 60, 0.82)'
                : k.shape === 'SUKHOI_JET'
                  ? 'rgba(37, 244, 238, 0.75)'
                  : (k.tier >= 3 || k.shape === 'GARUDA' || k.shape === 'PETIR')
                    ? 'rgba(250, 204, 21, 0.85)'
                    : 'rgba(251, 146, 60, 0.55)';
            ctx.lineWidth = (k.tier >= 3 || k.shape === 'GARUDA' || k.shape === 'PETIR' || k.shape === 'SUKHOI_JET' || k.shape === 'ROKET') ? 2.2 : 1.8;
            ctx.setLineDash(k.shieldTimer > 0 ? [5, 4] : []);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          if (k.shape === 'BEBEAN') {
            // Wide wing Balinese Bebean silhouette
            ctx.beginPath();
            ctx.moveTo(0, -18);
            ctx.quadraticCurveTo(22, -10, 17, 4);
            ctx.lineTo(6, 8);
            ctx.lineTo(0, 18);
            ctx.lineTo(-6, 8);
            ctx.lineTo(-17, 4);
            ctx.quadraticCurveTo(-22, -10, 0, -18);
            ctx.closePath();
            ctx.fillStyle = k.palette.primary;
            ctx.fill();
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = '#ffffff';
            ctx.stroke();

            // Inner chevron highlight
            ctx.beginPath();
            ctx.moveTo(0, -14);
            ctx.lineTo(11, -1);
            ctx.lineTo(0, 6);
            ctx.lineTo(-11, -1);
            ctx.closePath();
            ctx.fillStyle = k.palette.secondary;
            ctx.fill();
          } else if (k.shape === 'GARUDA') {
            // ================================================================
            // MAJESTIC LAYANG-LAYANG BURUNG GARUDA (Upright Bird Kite!)
            // ================================================================
            const gFlap = Math.sin(simTime * 7.8 + (k.phase || 0)) * 3.8;

            // 1. Ceremonial Garuda Fanned Tail (+Y downward)
            const tAngles = [-0.42, -0.21, 0, 0.21, 0.42];
            for (let ti = 0; ti < tAngles.length; ti++) {
              ctx.save();
              ctx.rotate(tAngles[ti]);
              ctx.fillStyle = ti % 2 === 0 ? '#b91c1c' : '#d97706';
              ctx.beginPath();
              ctx.moveTo(-2.5, 8);
              ctx.lineTo(-4.2, 24);
              ctx.lineTo(0, 28);
              ctx.lineTo(4.2, 24);
              ctx.lineTo(2.5, 8);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#fde047';
              ctx.beginPath();
              ctx.moveTo(-2.3, 21);
              ctx.lineTo(0, 28);
              ctx.lineTo(2.3, 21);
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            }

            // 2. Wide Symmetrical Outstretched Garuda Kite Wings (±X)
            for (let side = -1; side <= 1; side += 2) {
              // Outer crimson-bronze primary wing feathers (5 tips)
              ctx.fillStyle = '#991b1b';
              ctx.beginPath();
              ctx.moveTo(side * 5, -9);
              ctx.quadraticCurveTo(side * 22, -16 - gFlap * 0.45, side * 34, -4 + gFlap);
              ctx.lineTo(side * 29, 3 + gFlap * 0.85);
              ctx.lineTo(side * 31, 7 + gFlap * 0.75);
              ctx.lineTo(side * 24, 11 + gFlap * 0.55);
              ctx.lineTo(side * 25, 14 + gFlap * 0.4);
              ctx.lineTo(side * 16, 14);
              ctx.lineTo(side * 8, 9);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 1.25;
              ctx.stroke();

              // Mid golden wing feathers
              ctx.fillStyle = '#f59e0b';
              ctx.beginPath();
              ctx.moveTo(side * 5, -8);
              ctx.quadraticCurveTo(side * 18, -13 - gFlap * 0.35, side * 27, -2 + gFlap * 0.75);
              ctx.lineTo(side * 20, 8 + gFlap * 0.4);
              ctx.lineTo(side * 8, 7);
              ctx.closePath();
              ctx.fill();

              // Inner radiant golden shoulder highlight
              ctx.fillStyle = '#fef08a';
              ctx.beginPath();
              ctx.moveTo(side * 4, -7);
              ctx.quadraticCurveTo(side * 13, -10 - gFlap * 0.2, side * 17, -1 + gFlap * 0.4);
              ctx.lineTo(side * 7, 4);
              ctx.closePath();
              ctx.fill();
            }

            // 3. Kite Bamboo Cross-Frame Hint (Arku) + Royal Chest Shield
            ctx.fillStyle = '#d97706';
            ctx.beginPath();
            ctx.ellipse(0, -1, 10, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1.4;
            ctx.stroke();

            // 4. Proud Garuda Head, Royal Golden Crown & Hooked Beak (-Y upward)
            ctx.fillStyle = '#b91c1c';
            ctx.beginPath();
            ctx.ellipse(0, -15, 5.8, 6.2, 0, 0, Math.PI * 2);
            ctx.fill();

            // Golden Crown Crest (Mahkota Garuda)
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.moveTo(-5, -18);
            ctx.lineTo(-7, -25);
            ctx.lineTo(-2, -21);
            ctx.lineTo(0, -27);
            ctx.lineTo(2, -21);
            ctx.lineTo(7, -25);
            ctx.lineTo(5, -18);
            ctx.closePath();
            ctx.fill();

            // Sharp Hooked Golden Beak (facing right-upward proudly)
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.moveTo(3, -17.5);
            ctx.quadraticCurveTo(10.5, -17, 11.5, -13.5);
            ctx.quadraticCurveTo(7.5, -12.5, 3, -13);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#92400e';
            ctx.lineWidth = 0.9;
            ctx.stroke();

            // Glowing Eyes
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(-2.2, -15.5, 1.5, 0, Math.PI * 2);
            ctx.arc(2.4, -15.5, 1.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(-2.2, -15.5, 0.7, 0, Math.PI * 2);
            ctx.arc(2.4, -15.5, 0.7, 0, Math.PI * 2);
            ctx.fill();
          } else if (k.shape === 'PETIR') {
            // ================================================================
            // THE FLASH LIGHTNING KITE (Visible Bamboo Arku + Edge Ornaments!)
            // ================================================================
            const fWave = Math.sin(simTime * 11 + (k.phase || 0)) * 3.0;
            const fWave2 = Math.cos(simTime * 13 + (k.phase || 0)) * 2.4;

            // 1. Decorative Side Wing Lightning Fins & Fluttering Edge Tassels (Hiasan Pinggir)
            for (let side = -1; side <= 1; side += 2) {
              // Iconic Flash helmet-style golden wing-bolt ear ornament on left & right tips
              ctx.fillStyle = '#facc15';
              ctx.beginPath();
              ctx.moveTo(side * 19, -7);
              ctx.lineTo(side * 28, -12 + fWave * 0.25);
              ctx.lineTo(side * 23, -5);
              ctx.lineTo(side * 29, -4 + fWave * 0.2);
              ctx.lineTo(side * 20, 0);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#991b1b';
              ctx.lineWidth = 0.85;
              ctx.stroke();

              // Fluttering crimson-gold corner tassel ribbons hanging from wingtips
              ctx.strokeStyle = '#ef4444';
              ctx.lineWidth = 1.9;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(side * 20.5, -4);
              ctx.quadraticCurveTo(side * 24 + fWave * 0.7, 5, side * 19 + fWave, 15);
              ctx.stroke();

              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 1.3;
              ctx.beginPath();
              ctx.moveTo(side * 19.5, -2.5);
              ctx.quadraticCurveTo(side * 21.5 + fWave2, 6, side * 16.5 + fWave2 * 1.1, 13);
              ctx.stroke();

              // Lower edge mini golden streamer ribbons
              ctx.strokeStyle = '#facc15';
              ctx.lineWidth = 1.35;
              ctx.beginPath();
              ctx.moveTo(side * 11, 9);
              ctx.quadraticCurveTo(side * 13 + fWave * 0.5, 16, side * 9 + fWave * 0.8, 22);
              ctx.stroke();

              // Small golden bead charm at wingtip & lower ornament anchor
              ctx.fillStyle = '#fef08a';
              ctx.beginPath();
              ctx.arc(side * 20.5, -4.5, 2.0, 0, Math.PI * 2);
              ctx.arc(side * 11, 9, 1.5, 0, Math.PI * 2);
              ctx.fill();
            }

            // 2. Classic Sharp Fighter Kite Diamond Body (Scarlet The Flash Crimson)
            // Left & right two-tone crimson facets for crisp 3D depth
            ctx.beginPath();
            ctx.moveTo(0, -25);
            ctx.lineTo(21, -5);
            ctx.lineTo(0, 24);
            ctx.lineTo(-21, -5);
            ctx.closePath();
            if (!cachedFlashKiteGrad) {
              cachedFlashKiteGrad = ctx.createLinearGradient(-18, -24, 18, 24);
              cachedFlashKiteGrad.addColorStop(0, '#ef4444');
              cachedFlashKiteGrad.addColorStop(0.45, '#dc2626');
              cachedFlashKiteGrad.addColorStop(1, '#991b1b');
            }
            ctx.fillStyle = cachedFlashKiteGrad;
            ctx.fill();

            // Subtle darker right-wing shading for traditional kite paper fold look
            ctx.beginPath();
            ctx.moveTo(0, -25);
            ctx.lineTo(21, -5);
            ctx.lineTo(0, 24);
            ctx.closePath();
            ctx.fillStyle = 'rgba(127, 29, 29, 0.28)';
            ctx.fill();

            // 3. Ornamental Golden Trim & Scalloped Border Accents Around Kite Perimeter
            ctx.beginPath();
            ctx.moveTo(0, -25);
            ctx.lineTo(21, -5);
            ctx.lineTo(0, 24);
            ctx.lineTo(-21, -5);
            ctx.closePath();
            ctx.lineWidth = 2.0;
            ctx.strokeStyle = '#facc15';
            ctx.stroke();

            // Inner golden ornamental pinstripe + corner diamond studs
            ctx.beginPath();
            ctx.moveTo(0, -21.5);
            ctx.lineTo(17.5, -5);
            ctx.lineTo(0, 20.5);
            ctx.lineTo(-17.5, -5);
            ctx.closePath();
            ctx.lineWidth = 0.9;
            ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
            ctx.stroke();

            // Top crown & bottom tailtip golden ornamental finials
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.moveTo(0, -28.5);
            ctx.lineTo(3, -24);
            ctx.lineTo(0, -22);
            ctx.lineTo(-3, -24);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(0, 27);
            ctx.lineTo(2.6, 23);
            ctx.lineTo(0, 21.5);
            ctx.lineTo(-2.6, 23);
            ctx.closePath();
            ctx.fill();

            // 4. Visible Traditional Bamboo Kite Frame / Arku (Rangka Layangan Tetap Terlihat!)
            ctx.save();
            ctx.lineCap = 'round';
            // Vertical bamboo spine (tulang tengah)
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(0, -24);
            ctx.lineTo(0, 23);
            ctx.stroke();
            ctx.strokeStyle = '#fcd34d';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(0, -23.5);
            ctx.lineTo(0, 22.5);
            ctx.stroke();

            // Bowed horizontal bamboo cross-spar (sayap bambu melengkung)
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-20.2, -5);
            ctx.quadraticCurveTo(0, -11.5, 20.2, -5);
            ctx.stroke();
            ctx.strokeStyle = '#fcd34d';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(-19.8, -5);
            ctx.quadraticCurveTo(0, -11.2, 19.8, -5);
            ctx.stroke();

            // Bamboo cross-joint lashing knot & tiny node ticks
            ctx.fillStyle = '#451a03';
            ctx.beginPath();
            ctx.arc(0, -8.1, 2.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 0.8;
            ctx.stroke();
            ctx.restore();

            // 5. Iconic "The Flash" White Speed Circle + Slashing Golden Lightning Bolt Emblem
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, -2, 10.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.8;
            ctx.stroke();

            // Bold iconic Flash lightning bolt streaking diagonally behind/across the emblem!
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.moveTo(9.5, -18.5);
            ctx.lineTo(-1.5, -5.5);
            ctx.lineTo(4.2, -5.0);
            ctx.lineTo(-3.5, 2.0);
            ctx.lineTo(2.5, 2.5);
            ctx.lineTo(-9.5, 16.5);
            ctx.lineTo(-1.0, 4.5);
            ctx.lineTo(-6.2, 4.0);
            ctx.lineTo(1.5, -3.2);
            ctx.lineTo(-4.2, -3.6);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#b45309';
            ctx.lineWidth = 0.9;
            ctx.stroke();

            // 6. Lightweight Crackling Golden Speed-Force Micro-Sparks on Perimeter
            if (!isDrifting) {
              const sparkPhase = Math.floor(simTime * 14 + (k.phase || 0)) % 4;
              const arcPts = [
                { x: -13, y: -15, dx: 4, dy: -3 },
                { x: 13, y: -15, dx: -4, dy: -3 },
                { x: 12, y: 11, dx: 4, dy: 3 },
                { x: -12, y: 11, dx: -4, dy: 3 }
              ];
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = 1.35;
              ctx.beginPath();
              for (let a = 0; a < 2; a++) {
                const pt = arcPts[(sparkPhase + a * 2) % 4];
                ctx.moveTo(pt.x, pt.y);
                ctx.lineTo(pt.x + pt.dx, pt.y + pt.dy * 0.4);
                ctx.lineTo(pt.x + pt.dx * 0.4, pt.y + pt.dy * 1.4);
              }
              ctx.stroke();
            }
          } else if (k.shape === 'SUKHOI_JET') {
            // ================================================================
            // 2X GIANT SUKHOI FIGHTER JET KITE (5-Coin Gift Upgrade!)
            // ================================================================
            const jetFlicker = Math.sin(simTime * 42 + (k.phase || 0)) * 3.5;

            // 1. Twin Animated Jet Afterburner Flames at Rear (+Y)
            for (let side = -1; side <= 1; side += 2) {
              const exX = side * 6.2;
              const flLen = 12 + jetFlicker;
              ctx.fillStyle = '#38bdf8';
              ctx.beginPath();
              ctx.moveTo(exX - 3.2, 34);
              ctx.lineTo(exX, 34 + flLen);
              ctx.lineTo(exX + 3.2, 34);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#fef08a';
              ctx.beginPath();
              ctx.moveTo(exX - 1.7, 34);
              ctx.lineTo(exX, 34 + flLen * 0.62);
              ctx.lineTo(exX + 1.7, 34);
              ctx.closePath();
              ctx.fill();
            }

            // 2. Swept Delta Main Wings + Forward Sukhoi Canards + Twin Tailplanes
            // Main Stealth Steel-Blue Jet Silhouette
            if (!cachedJetKiteGrad) {
              cachedJetKiteGrad = ctx.createLinearGradient(0, -44, 0, 36);
              cachedJetKiteGrad.addColorStop(0, '#e0f2fe');
              cachedJetKiteGrad.addColorStop(0.28, '#38bdf8');
              cachedJetKiteGrad.addColorStop(0.68, '#1d4ed8');
              cachedJetKiteGrad.addColorStop(1, '#1e293b');
            }
            ctx.fillStyle = cachedJetKiteGrad;

            ctx.beginPath();
            ctx.moveTo(0, -44);          // Pointed nose cone
            ctx.lineTo(5, -26);
            ctx.lineTo(15, -20);         // Right forward canard
            ctx.lineTo(14, -14);
            ctx.lineTo(8, -14);
            ctx.lineTo(36, 9);           // Right wide swept delta wingtip
            ctx.lineTo(36, 17);
            ctx.lineTo(12, 16);
            ctx.lineTo(22, 29);          // Right rear horizontal stabilizer
            ctx.lineTo(20, 35);
            ctx.lineTo(10, 32);
            ctx.lineTo(9, 36);           // Right engine nozzle
            ctx.lineTo(3, 36);
            ctx.lineTo(2, 30);           // Center tail sting (signature Su-27/35 stinger!)
            ctx.lineTo(0, 34);
            ctx.lineTo(-2, 30);
            ctx.lineTo(-3, 36);          // Left engine nozzle
            ctx.lineTo(-9, 36);
            ctx.lineTo(-10, 32);
            ctx.lineTo(-20, 35);         // Left rear horizontal stabilizer
            ctx.lineTo(-22, 29);
            ctx.lineTo(-12, 16);
            ctx.lineTo(-36, 17);         // Left wide swept delta wingtip
            ctx.lineTo(-36, 9);
            ctx.lineTo(-8, -14);
            ctx.lineTo(-14, -14);        // Left forward canard
            ctx.lineTo(-15, -20);
            ctx.lineTo(-5, -26);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // 3. Tactical Fighter Wing Stripes, Missile Rails & Twin Vertical Rudder Fins
            for (let side = -1; side <= 1; side += 2) {
              // Red-Gold military chevron stripe across main delta wing
              ctx.fillStyle = '#ef4444';
              ctx.beginPath();
              ctx.moveTo(side * 12, -3);
              ctx.lineTo(side * 30, 10);
              ctx.lineTo(side * 27, 14);
              ctx.lineTo(side * 11, 4);
              ctx.closePath();
              ctx.fill();

              // Bright cyan leading-edge highlight
              ctx.strokeStyle = '#25f4ee';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(side * 8, -14);
              ctx.lineTo(side * 35.5, 9);
              ctx.stroke();

              // Wingtip missile launcher pod
              ctx.fillStyle = '#fde047';
              ctx.fillRect(side > 0 ? 34.5 : -37.5, 6, 3, 13);

              // Twin vertical tail fin ridges
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(side * 9.5, 16);
              ctx.lineTo(side * 11.5, 31);
              ctx.stroke();

              // Gunmetal twin thruster nozzles
              ctx.fillStyle = '#0f172a';
              ctx.fillRect(side * 6.2 - 3.2, 32, 6.4, 4.5);
            }

            // 4. Nose Radar Cone + Pitot Needle + Visible Kite Bamboo Spine Spar
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.moveTo(0, -44);
            ctx.lineTo(3.4, -32);
            ctx.lineTo(-3.4, -32);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(0, -44);
            ctx.lineTo(0, -49);
            ctx.stroke();

            // Subtle bamboo arku kite frame lines across jet spine & wings
            ctx.strokeStyle = 'rgba(254, 240, 138, 0.48)';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(0, -32);
            ctx.lineTo(0, 32);
            ctx.moveTo(-34, 12);
            ctx.quadraticCurveTo(0, 2, 34, 12);
            ctx.stroke();

            // 5. Tinted Glass Fighter Cockpit Canopy (framing avatar medallion!)
            ctx.fillStyle = '#0c4a6e';
            ctx.beginPath();
            ctx.ellipse(0, -9, 7.2, 14.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#25f4ee';
            ctx.lineWidth = 1.6;
            ctx.stroke();
          } else if (k.shape === 'ROKET') {
            // ================================================================
            // GIANT ROCKET-STYLE KITE (Salvo Roket Gift Upgrade!)
            // ================================================================
            const rFlicker = Math.sin(simTime * 46 + (k.phase || 0)) * 4.5;

            // 1. Blazing 3-Layer Rocket Thruster Flame Plume (+Y downward)
            const plumeH = 16 + rFlicker;
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.moveTo(-8.5, 31);
            ctx.quadraticCurveTo(0, 31 + plumeH + 6, 8.5, 31);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(-5.8, 31);
            ctx.quadraticCurveTo(0, 31 + plumeH + 1, 5.8, 31);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.moveTo(-3.2, 31);
            ctx.quadraticCurveTo(0, 31 + plumeH * 0.68, 3.2, 31);
            ctx.closePath();
            ctx.fill();

            // 2. Wide Swept Crimson-Gold Rocket Stabilizer Fins (±X)
            for (let side = -1; side <= 1; side += 2) {
              ctx.fillStyle = '#dc2626';
              ctx.beginPath();
              ctx.moveTo(side * 10, 4);
              ctx.quadraticCurveTo(side * 24, 12, side * 28, 30);
              ctx.lineTo(side * 19, 32);
              ctx.lineTo(side * 11, 24);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 1.5;
              ctx.stroke();

              // Golden fin racing stripe
              ctx.fillStyle = '#f59e0b';
              ctx.beginPath();
              ctx.moveTo(side * 11, 10);
              ctx.lineTo(side * 23, 25);
              ctx.lineTo(side * 19, 27);
              ctx.lineTo(side * 11, 17);
              ctx.closePath();
              ctx.fill();
            }

            // 3. Tall Aerodynamic Aerospace White-Silver Rocket Fuselage
            if (!cachedRocketKiteGrad) {
              cachedRocketKiteGrad = ctx.createLinearGradient(-13, 0, 13, 0);
              cachedRocketKiteGrad.addColorStop(0, '#cbd5e1');
              cachedRocketKiteGrad.addColorStop(0.35, '#ffffff');
              cachedRocketKiteGrad.addColorStop(0.75, '#e2e8f0');
              cachedRocketKiteGrad.addColorStop(1, '#94a3b8');
            }
            ctx.fillStyle = cachedRocketKiteGrad;
            ctx.beginPath();
            ctx.moveTo(0, -39);
            ctx.quadraticCurveTo(13.5, -20, 12.5, 16);
            ctx.lineTo(9.5, 28);
            ctx.lineTo(-9.5, 28);
            ctx.lineTo(-12.5, 16);
            ctx.quadraticCurveTo(-13.5, -20, 0, -39);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = 1.4;
            ctx.stroke();

            // 4. Crimson-Orange Aerodynamic Nose Cone & Racing Stripes
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.moveTo(0, -39);
            ctx.quadraticCurveTo(8.5, -27, 10.6, -18);
            ctx.lineTo(-10.6, -18);
            ctx.quadraticCurveTo(-8.5, -27, 0, -39);
            ctx.closePath();
            ctx.fill();

            // Golden collar bands + lower red-orange stripe
            ctx.fillStyle = '#facc15';
            ctx.fillRect(-10.8, -18.5, 21.6, 3.2);
            ctx.fillStyle = '#f97316';
            ctx.fillRect(-11.4, 15, 22.8, 4.5);

            // Gunmetal Rocket Engine Thruster Bell
            ctx.fillStyle = '#334155';
            ctx.beginPath();
            ctx.moveTo(-8.5, 27.5);
            ctx.lineTo(8.5, 27.5);
            ctx.lineTo(10.5, 32.5);
            ctx.lineTo(-10.5, 32.5);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 1.1;
            ctx.stroke();

            // Subtle bamboo kite cross-spar (arku) connecting stabilizer fins
            ctx.strokeStyle = 'rgba(180, 83, 9, 0.55)';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(-25, 24);
            ctx.quadraticCurveTo(0, 14, 25, 24);
            ctx.stroke();

            // Spacecraft Porthole Ring behind viewer avatar
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(0, -3, 11.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#f97316';
            ctx.lineWidth = 2.0;
            ctx.stroke();
          } else {
            // Classic Indonesian Fighter Kite (Layangan Sukhoi)
            // Left half
            ctx.beginPath();
            ctx.moveTo(0, -21);
            ctx.lineTo(0, 20);
            ctx.lineTo(-17, -4);
            ctx.closePath();
            ctx.fillStyle = k.palette.primary;
            ctx.fill();

            // Right half
            ctx.beginPath();
            ctx.moveTo(0, -21);
            ctx.lineTo(17, -4);
            ctx.lineTo(0, 20);
            ctx.closePath();
            ctx.fillStyle = k.palette.secondary;
            ctx.fill();

            // Crisp outer edge & bamboo cross-frame (arku)
            ctx.beginPath();
            ctx.moveTo(0, -21);
            ctx.lineTo(17, -4);
            ctx.lineTo(0, 20);
            ctx.lineTo(-17, -4);
            ctx.closePath();
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = k.tier >= 1 ? '#fde047' : '#ffffff';
            ctx.stroke();

            ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(0, -20);
            ctx.lineTo(0, 19);
            ctx.moveTo(-16, -4);
            ctx.quadraticCurveTo(0, -9, 16, -4);
            ctx.stroke();
          }

          // Viewer Profile Avatar Medallion centered on Kite
          const avR = k.shape === 'SUKHOI_JET' ? 11.4 : k.shape === 'ROKET' ? 10.8 : k.shape === 'GARUDA' ? 10.5 : 10.2;
          const avCy = k.shape === 'SUKHOI_JET' ? -8 : k.shape === 'ROKET' ? -3 : -2;
          ctx.save();
          ctx.beginPath();
          ctx.arc(0, avCy, avR, 0, Math.PI * 2);
          ctx.closePath();
          ctx.fillStyle = '#0f172a';
          ctx.fill();
          ctx.clip();
          const img = getAvatarImage(k.avatarUrl);
          if (img) {
            drawAvatarCover(ctx, img, 0, avCy, avR);
          } else {
            ctx.fillStyle = k.palette.shirt;
            ctx.fillRect(-avR, avCy - avR, avR * 2, avR * 2);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(k.name.charAt(0).toUpperCase(), 0, avCy + 0.5);
          }
          ctx.restore();

          ctx.beginPath();
          ctx.arc(0, avCy, avR, 0, Math.PI * 2);
          ctx.strokeStyle = k.shape === 'SUKHOI_JET'
            ? '#25f4ee'
            : k.shape === 'ROKET'
              ? '#fde047'
              : (k.tier >= 1 ? '#facc15' : '#ffffff');
          ctx.lineWidth = 1.7;
          ctx.stroke();

          ctx.restore();
        }

        // 3. Nameplate, Streak & Gelasan HP Bar (upright, easy to read on Live!)
        if (!isDrifting) {
          const isGarudaKite = k.shape === 'GARUDA';
          const isSukhoiJetKite = k.shape === 'SUKHOI_JET';
          const isRocketKite = k.shape === 'ROKET';
          const labelY = isDragonKite
            ? (k.y + 28 * (k.pulseScale || 1.0))
            : isSukhoiJetKite
              ? (k.y + 50 * scale)
              : isRocketKite
                ? (k.y + 49 * scale)
                : isGarudaKite
                  ? (k.y + 31 * scale)
                  : (k.y + 24 * scale);
          const displayLabel = (k.streak > 0 ? '👑' + k.streak + ' ' : '') + k.name;
          ctx.font = '800 9.5px -apple-system, BlinkMacSystemFont, sans-serif';
          const tw = Math.min(110, ctx.measureText(displayLabel).width + 12);
          const bx = k.x - tw * 0.5;

          ctx.fillStyle = 'rgba(8, 20, 38, 0.76)';
          ctx.beginPath();
          ctx.roundRect(bx, labelY, tw, 15, 7);
          ctx.fill();

          ctx.fillStyle = k.tier >= 2 ? '#fde047' : '#ffffff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(displayLabel, k.x, labelY + 7.5, tw - 6);

          // Gelasan HP Bar + Numeric Point Readout (100 default, 200 gift 1 koin, 500 gift 5+ koin)
          const hpRatio = Math.max(0, Math.min(1, k.hp / k.maxHp));
          const barW = k.maxHp >= 500 ? 54 : k.maxHp >= 200 ? 46 : 40;
          const barH = 4.5;
          const barX = k.x - barW * 0.5;
          const barY = labelY + 17;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
          ctx.beginPath();
          ctx.roundRect(barX, barY, barW, barH, 2.5);
          ctx.fill();

          const barColor = hpRatio <= 0.25
            ? '#ef4444'
            : hpRatio <= 0.5
              ? '#f59e0b'
              : (k.maxHp >= 500 ? '#facc15' : k.maxHp >= 200 ? '#38bdf8' : '#22c55e');
          if (hpRatio > 0) {
            ctx.fillStyle = barColor;
            ctx.beginPath();
            ctx.roundRect(barX, barY, Math.max(2, barW * hpRatio), barH, 2.5);
            ctx.fill();
          }
          if (k.maxHp >= 200) {
            ctx.strokeStyle = k.maxHp >= 500 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(125, 211, 252, 0.8)';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.roundRect(barX, barY, barW, barH, 2.5);
            ctx.stroke();
          }

          ctx.font = '800 8px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = 'rgba(8, 20, 38, 0.85)';
          const hpText = Math.ceil(Math.max(0, k.hp)) + '/' + k.maxHp;
          ctx.strokeText(hpText, k.x, barY + barH + 1.5);
          ctx.fillStyle = k.maxHp >= 500 ? '#fef08a' : k.maxHp >= 200 ? '#bae6fd' : '#e2e8f0';
          ctx.fillText(hpText, k.x, barY + barH + 1.5);

        }
      }

      function drawFlyerSpeechBubbles() {
        const placed = [];
        ctx.font = '800 9.5px -apple-system, BlinkMacSystemFont, sans-serif';
        for (let i = 0; i < kites.length; i++) {
          const k = kites[i];
          if (!(k.bubbleTimer > 0 && k.bubbleText)) continue;

          const fx = k.anchorNormX * W;
          const fy = getHillSurfaceY(k.anchorNormX);
          const bw = Math.min(144, ctx.measureText(k.bubbleText).width + 14);
          const bh = 18;
          const bubX = Math.max(6, Math.min(W - bw - 6, fx - bw * 0.5));
          let bubY = fy - 52;

          // Lightweight anti-overlap lift if two nearby characters talk at once
          for (let p = 0; p < placed.length; p++) {
            const box = placed[p];
            const overlapX = bubX < box.x + box.w + 4 && bubX + bw + 4 > box.x;
            const overlapY = Math.abs(bubY - box.y) < bh + 4;
            if (overlapX && overlapY) {
              bubY = box.y - bh - 5;
            }
          }
          placed.push({ x: bubX, y: bubY, w: bw, h: bh });

          const tipX = Math.max(bubX + 8, Math.min(bubX + bw - 8, fx));
          const fade = k.bubbleTimer < 0.35 ? Math.max(0, k.bubbleTimer / 0.35) : 1;

          ctx.save();
          ctx.globalAlpha = fade;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
          ctx.beginPath();
          ctx.roundRect(bubX, bubY, bw, bh, 9);
          ctx.fill();

          // Small speech tail pointing down toward the character's head
          ctx.beginPath();
          ctx.moveTo(tipX - 4, bubY + bh - 1);
          ctx.lineTo(tipX + 4, bubY + bh - 1);
          ctx.lineTo(tipX, bubY + bh + 5);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = k.palette.shirt || '#38bdf8';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(bubX, bubY, bw, bh, 9);
          ctx.stroke();

          ctx.fillStyle = '#0f172a';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(k.bubbleText, bubX + bw * 0.5, bubY + bh * 0.5, bw - 10);
          ctx.restore();
        }
      }

      function renderScene() {
        const atmo = getAtmosphere();
        if (bgDirty || lastBgThemeKey !== atmo.key) {
          rebuildStaticBackdrop(atmo);
        }

        ctx.save();
        if (shakeTime > 0) {
          const sx = (Math.random() - 0.5) * shakeMag;
          const sy = (Math.random() - 0.5) * shakeMag;
          ctx.translate(sx, sy);
        }

        // 1. Blit pre-rendered static sky & hills backdrop (single fast GPU call)
        ctx.drawImage(bgCanvas, 0, 0, W, H);

        // 2. Drifting clouds
        for (let i = 0; i < clouds.length; i++) {
          const cl = clouds[i];
          drawCloud(cl.x, cl.y, cl.scale, atmo.cloudColor);
        }

        // 3. Soft wind-stream ribbons
        ctx.strokeStyle = atmo.isNight ? 'rgba(186, 230, 253, 0.14)' : 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        for (let i = 0; i < windRibbons.length; i++) {
          const wr = windRibbons[i];
          ctx.beginPath();
          ctx.moveTo(wr.x, wr.y);
          ctx.quadraticCurveTo(
            wr.x + wr.len * 0.5,
            wr.y + Math.sin(wr.phase) * wr.amp,
            wr.x + wr.len,
            wr.y
          );
          ctx.stroke();
        }

        // 4. Tiny distant birds
        ctx.strokeStyle = atmo.isNight ? 'rgba(226, 232, 240, 0.4)' : 'rgba(15, 23, 42, 0.42)';
        ctx.lineWidth = 1.3;
        for (let i = 0; i < birds.length; i++) {
          const bd = birds[i];
          const wingY = Math.sin(bd.flap) * 3.5;
          ctx.beginPath();
          ctx.moveTo(bd.x - 5, bd.y + wingY);
          ctx.quadraticCurveTo(bd.x - 2, bd.y - 2, bd.x, bd.y);
          ctx.quadraticCurveTo(bd.x + 2, bd.y - 2, bd.x + 5, bd.y + wingY);
          ctx.stroke();
        }

        // 5. Kite strings (drawn behind kites)
        for (let i = 0; i < kites.length; i++) {
          drawKiteString(kites[i]);
        }

        // 6. Hilltop kite flyers, chasers & character comment bubbles
        for (let i = 0; i < kites.length; i++) {
          drawKiteFlyer(kites[i]);
        }
        for (let i = 0; i < chasers.length; i++) {
          drawChaser(chasers[i]);
        }
        drawFlyerSpeechBubbles();

        // 7. Drifting cut kites
        for (let i = 0; i < driftingKites.length; i++) {
          drawKiteShape(driftingKites[i], true);
        }

        // 8. Motion trails & Active kites (gift attackers drawn prominently on top)
        for (let i = 0; i < kites.length; i++) {
          drawKiteMotionTrail(kites[i]);
        }
        for (let i = 0; i < kites.length; i++) {
          if (!kites[i].giftAttack) drawKiteShape(kites[i], false);
        }
        for (let i = 0; i < kites.length; i++) {
          if (kites[i].giftAttack) drawKiteShape(kites[i], false);
        }

        // 8b. Expanding Shockwave Rings
        for (let i = 0; i < shockwaves.length; i++) {
          const sw = shockwaves[i];
          const alpha = Math.max(0, sw.life / sw.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha * 0.85;
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = sw.lineWidth * alpha + 0.6;
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 8c. Razor Slash Cut Arcs
        for (let i = 0; i < slashArcs.length; i++) {
          const sl = slashArcs[i];
          const alpha = Math.max(0, sl.life / sl.maxLife);
          ctx.save();
          ctx.translate(sl.x, sl.y);
          ctx.rotate(sl.angle);
          ctx.globalAlpha = alpha;
          ctx.lineCap = 'round';
          const half = sl.len * (1.2 - alpha * 0.25);
          ctx.strokeStyle = sl.color;
          ctx.lineWidth = 4.5 * alpha + 1;
          ctx.beginPath();
          ctx.moveTo(-half, -6);
          ctx.quadraticCurveTo(0, -14, half, 6);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.8 * alpha + 0.5;
          ctx.beginPath();
          ctx.moveTo(-half * 0.85, -4);
          ctx.quadraticCurveTo(0, -11, half * 0.85, 4);
          ctx.stroke();
          if (sl.doubleCross) {
            ctx.rotate(Math.PI * 0.52);
            ctx.strokeStyle = sl.color;
            ctx.lineWidth = 3.8 * alpha + 0.8;
            ctx.beginPath();
            ctx.moveTo(-half * 0.85, -4);
            ctx.quadraticCurveTo(0, -11, half * 0.85, 4);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 8d. Jagged Lightning Bolts (Rajawali Petir)
        for (let i = 0; i < lightningBolts.length; i++) {
          const lb = lightningBolts[i];
          const alpha = Math.max(0, lb.life / lb.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = lb.color;
          ctx.lineWidth = 3.2;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(lb.pts[0].x, lb.pts[0].y);
          for (let p = 1; p < lb.pts.length; p++) {
            ctx.lineTo(lb.pts[p].x, lb.pts[p].y);
          }
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.3;
          ctx.stroke();
          ctx.restore();
        }

        // 8e. Smoke Puffs, Homing Rockets & Flying Golden Serpent Dragons
        for (let i = 0; i < smokePuffs.length; i++) {
          const sm = smokePuffs[i];
          ctx.save();
          ctx.globalAlpha = Math.max(0, sm.life / sm.maxLife) * 0.62;
          ctx.fillStyle = sm.color;
          ctx.beginPath();
          ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        for (let i = 0; i < rockets.length; i++) {
          drawRocket(rockets[i]);
        }
        for (let i = 0; i < flyingGarudas.length; i++) {
          drawFlyingGaruda(flyingGarudas[i]);
        }
        for (let i = 0; i < flyingDragons.length; i++) {
          drawFlyingDragon(flyingDragons[i]);
        }

        // 9. Friction sparks
        for (let i = 0; i < sparks.length; i++) {
          const sp = sparks[i];
          ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        ctx.restore();
      }

      // ================================================================
      // 11. LEADERBOARD UI UPDATE
      // ================================================================
      function updateLeaderboardUi() {
        const sorted = Array.from(leaderboardMap.values())
          .sort(function (a, b) { return b.cuts - a.cuts; })
          .slice(0, 3);
        for (let i = 0; i < 3; i++) {
          const nameEl = document.getElementById('lbName' + i);
          const scoreEl = document.getElementById('lbScore' + i);
          if (sorted[i]) {
            nameEl.textContent = sorted[i].name;
            scoreEl.textContent = sorted[i].cuts + ' pt';
          } else {
            nameEl.textContent = i === 0 ? 'Menunggu...' : '—';
            scoreEl.textContent = '0 pt';
          }
        }
      }

      // ================================================================
      // 12. TIKTOK LIVE EVENT HANDLERS
      // ================================================================
      function extractViewerInfo(d) {
        const safe = (d && typeof d === 'object') ? d : {};
        const nestedUser = (safe.user && typeof safe.user === 'object')
          ? safe.user
          : (safe.userDetails && typeof safe.userDetails === 'object' ? safe.userDetails : null);
        const rawName = safe.nickname || safe.uniqueId || safe.username ||
          (typeof safe.user === 'string' ? safe.user : '') ||
          (nestedUser && (nestedUser.nickname || nestedUser.uniqueId || nestedUser.username)) ||
          'Penonton';
        const rawAvatar =
          sanitizeAvatarUrl(safe.profilePic) ||
          sanitizeAvatarUrl(safe.userAvatar) ||
          sanitizeAvatarUrl(safe.profilePictureUrl) ||
          sanitizeAvatarUrl(safe.avatarUrl) ||
          sanitizeAvatarUrl(safe.avatar) ||
          sanitizeAvatarUrl(safe.avatarThumb) ||
          sanitizeAvatarUrl(safe.avatarLarger) ||
          sanitizeAvatarUrl(safe.profile_pic) ||
          (nestedUser && (
            sanitizeAvatarUrl(nestedUser.profilePic) ||
            sanitizeAvatarUrl(nestedUser.userAvatar) ||
            sanitizeAvatarUrl(nestedUser.profilePictureUrl) ||
            sanitizeAvatarUrl(nestedUser.avatarUrl) ||
            sanitizeAvatarUrl(nestedUser.avatarThumb) ||
            sanitizeAvatarUrl(nestedUser.avatarLarger)
          )) ||
          '';
        if (rawAvatar) getAvatarImage(rawAvatar);
        return {
          name: String(rawName).trim().replace(/^@+/, '').slice(0, 18) || 'Penonton',
          avatarUrl: rawAvatar
        };
      }

      function handleViewerJoin(d) {
        const v = extractViewerInfo(d);
        spawnKite({
          name: v.name,
          avatarUrl: v.avatarUrl,
          isBot: false,
          bubbleText: '🪁 Terbang!'
        });
      }

      function handleViewerChat(d) {
        const v = extractViewerInfo(d);
        const msg = String(d.comment || d.message || d.text || '').trim();
        const lower = msg.toLowerCase();
        const userKey = normalizeUserKey(v.name);
        const existing = findKiteByUser(userKey);
        if (existing && v.avatarUrl && existing.avatarUrl !== v.avatarUrl) {
          existing.avatarUrl = v.avatarUrl;
        }
        const isJoinCmd = /(^|\s)!?join(\s|$)/i.test(lower);

        if (isJoinCmd) {
          if (existing) {
            if (v.avatarUrl && existing.avatarUrl !== v.avatarUrl) existing.avatarUrl = v.avatarUrl;
            existing.lastActiveAt = simTime;
            setKiteBubble(existing, '🪁 Sudah Terbang!', 2.4);
            return;
          }
          const wasCut = eliminatedUsers.has(userKey);
          eliminatedUsers.delete(userKey);
          const rejoined = spawnKite({
            name: v.name,
            avatarUrl: v.avatarUrl,
            isBot: false,
            forceRejoin: true,
            bubbleText: wasCut ? '🪁 JOIN LAGI!' : '🪁 JOIN TERBANG!'
          });
          if (rejoined) {
            playPowerUpSound();
            for (let i = 0; i < 10; i++) {
              spawnSpark(rejoined.x, rejoined.y, i % 2 === 0 ? '#38bdf8' : '#fde047', 1.2);
            }
            spawnFloatText(rejoined.x, rejoined.y - 24, wasCut ? '🪁 JOIN LAGI!' : '🪁 GABUNG!', '#38bdf8');
            showBanner(
              wasCut
                ? ('🪁 @' + rejoined.name + ' masuk lagi ke langit (JOIN)!')
                : ('🪁 @' + rejoined.name + ' ikut terbang ke langit (JOIN)!')
            );
          }
          return;
        }

        // If viewer's kite was already cut, require typing "join" (or sending a gift) to respawn
        if (!existing && eliminatedUsers.has(userKey)) {
          showBanner('💬 Layangan @' + v.name + ' sudah putus! Ketik JOIN untuk terbang lagi!');
          return;
        }

        const kite = existing || spawnKite({ name: v.name, avatarUrl: v.avatarUrl, isBot: false });
        if (!kite) return;

        if (/(tarik|betot|serang|gas|hajar|adu)/.test(lower)) {
          commandKiteAction(kite, 'tarik', '⚡ ' + (msg.slice(0, 18) || 'TARIK!'));
        } else if (/(jepret|putar|sabet|potong|tebas|gunting)/.test(lower)) {
          commandKiteAction(kite, 'jepret', '🔥 ' + (msg.slice(0, 18) || 'JEPRET!'));
        } else if (/(ulur|naik|hindar|aman|tinggi|terbang)/.test(lower)) {
          commandKiteAction(kite, 'ulur', '🌬️ ' + (msg.slice(0, 18) || 'ULUR!'));
        } else if (msg) {
          setKiteBubble(kite, msg, 3.4);
          kite.lastActiveAt = simTime;
        }
      }

      function handleViewerLike(d) {
        const v = extractViewerInfo(d);
        const userKey = normalizeUserKey(v.name);
        const existing = findKiteByUser(userKey);
        if (existing && v.avatarUrl && existing.avatarUrl !== v.avatarUrl) {
          existing.avatarUrl = v.avatarUrl;
        }
        if (!existing && eliminatedUsers.has(userKey)) return;
        const kite = existing || spawnKite({ name: v.name, avatarUrl: v.avatarUrl, isBot: false });
        if (!kite) return;
        const hpGain = 2;
        kite.hp = Math.min(kite.maxHp, kite.hp + hpGain);
        kite.sharpness = Math.min(3.5, kite.sharpness + 0.08);
        spawnSpark(kite.x, kite.y, '#f472b6', 0.9);
        spawnFloatText(kite.x, kite.y - 24, '❤️ +' + hpGain + ' HP', '#f472b6');
        setKiteBubble(kite, '❤️ +' + hpGain + ' HP (' + Math.ceil(kite.hp) + '/' + kite.maxHp + ')', 2.0);
      }

      function handleViewerFollow(d) {
        const v = extractViewerInfo(d);
        const kite = spawnKite({ name: v.name, avatarUrl: v.avatarUrl, isBot: false });
        if (!kite) return;
        kite.shieldTimer = Math.max(kite.shieldTimer, 8.5);
        kite.sharpness = Math.min(3.5, kite.sharpness + 0.25);
        kite.hp = kite.maxHp;
        setKiteBubble(kite, '🛡️ Follow Anti-Putus!', 3.2);
        spawnFloatText(kite.x, kite.y - 24, '🌟 FOLLOW SHIELD!', '#38bdf8');
      }

      function resolveGiftTriggerKey(giftName, totalCoins) {
        const rules = config.giftTriggers || createDefaultGiftTriggers();

        // 1. Exact Gift Icon / Name matches take priority when enabled
        const iconMatches = [];
        GIFT_TRIGGER_ORDER.forEach(function (key) {
          const rule = rules[key];
          if (!rule || !rule.enabled) return;
          if ((rule.matchMode === 'icon' || rule.matchMode === 'both') && matchesGiftCatalog(giftName, rule.giftId)) {
            iconMatches.push({ key: key, prio: GIFT_TRIGGER_META[key].priority, coins: rule.minCoins });
          }
        });
        if (iconMatches.length > 0) {
          iconMatches.sort(function (a, b) {
            if (b.prio !== a.prio) return b.prio - a.prio;
            return b.coins - a.coins;
          });
          return iconMatches[0].key;
        }

        // 2. Coin threshold matches (highest minCoins eligible wins)
        const coinMatches = [];
        GIFT_TRIGGER_ORDER.forEach(function (key) {
          const rule = rules[key];
          if (!rule || !rule.enabled) return;
          if ((rule.matchMode === 'coin' || rule.matchMode === 'both') && totalCoins >= rule.minCoins) {
            coinMatches.push({ key: key, prio: GIFT_TRIGGER_META[key].priority, coins: rule.minCoins });
          }
        });
        if (coinMatches.length > 0) {
          coinMatches.sort(function (a, b) {
            if (b.coins !== a.coins) return b.coins - a.coins;
            return b.prio - a.prio;
          });
          return coinMatches[0].key;
        }

        return '';
      }

      function applyGiftHpBoost(kite, totalCoins) {
        if (!kite) return 100;
        const coins = Math.max(1, parseInt(totalCoins, 10) || 1);
        // Gift 1-4 koin -> Max HP 200 Full; Gift 5+ koin -> Max HP 500 Full
        const giftMaxHp = coins >= 5 ? 500 : 200;
        kite.maxHp = Math.max(kite.maxHp, giftMaxHp);
        kite.hp = kite.maxHp;
        spawnFloatText(kite.x, kite.y - 28, '💚 HP FULL ' + kite.maxHp + '!', giftMaxHp >= 500 ? '#fde047' : '#4ade80');
        return kite.maxHp;
      }

      function executeGiftTrigger(triggerKey, kite, v, giftName, totalCoins) {
        if (!kite) return;
        // Every Gift refills HP to FULL and boosts max HP (200 for 1-4 coins, 500 for 5+ coins)
        applyGiftHpBoost(kite, totalCoins);
        const rules = config.giftTriggers || createDefaultGiftTriggers();
        if (triggerKey === 'rocket') {
          const rRule = rules.rocket || { rocketCount: 5, rocketDamage: 115 };
          const count = Math.max(1, Math.min(15, parseInt(rRule.rocketCount, 10) || 5));
          const rDmg = Math.max(10, Math.min(500, parseInt(rRule.rocketDamage, 10) || 115));
          upgradeKite(kite, 2, '🚀 LAYANGAN ROKET!', 'ROKET');
          launchRocketSalvo(kite, count, rDmg, giftName);
        } else if (triggerKey === 'boss') {
          const lRule = rules.boss || { lightningCount: 3, lightningDamage: 100 };
          const lCount = Math.max(1, Math.min(10, parseInt(lRule.lightningCount, 10) || 3));
          const lDmg = Math.max(10, Math.min(500, parseInt(lRule.lightningDamage, 10) || 100));
          upgradeKite(kite, 2, '⚡ PETIR ' + lCount + 'x!', 'PETIR');
          speakAnnouncement(v.name + ' memanggil ' + lCount + ' sambaran petir!');
          launchLightningStorm(kite, lCount, lDmg, giftName);
          startGiftSwoopAttack(kite, {
            maxTargets: 1,
            swoopDur: 0.42,
            instantCut: false,
            slashDamage: Math.round(lDmg * 0.5),
            trailColor: '#fde047',
            sparkColor: '#38bdf8',
            ringRadius: 78,
            sparkCount: 18,
            lightning: true,
            doubleCross: true
          });
        } else if (triggerKey === 'garuda') {
          const gRule = rules.garuda || { garudaDuration: 6, garudaDamage: 130 };
          const durSec = Math.max(3, Math.min(30, parseInt(gRule.garudaDuration, 10) || 6));
          const gDmg = Math.max(10, Math.min(500, parseInt(gRule.garudaDamage, 10) || 130));
          upgradeKite(kite, 2, '🦅 LAYANGAN GARUDA!', 'GARUDA');
          spawnFlyingGaruda(kite, durSec, gDmg, giftName);
          speakAnnouncement(v.name + ' memanggil Burung Garuda Emas menyambar langit!');
        } else if (triggerKey === 'dragon') {
          const dRule = rules.dragon || { dragonDuration: 8, dragonDamage: 150 };
          const durSec = Math.max(3, Math.min(30, parseInt(dRule.dragonDuration, 10) || 8));
          const dDmg = Math.max(10, Math.min(500, parseInt(dRule.dragonDamage, 10) || 150));
          upgradeKite(kite, 3, '🐉 LAYANGAN NAGA!');
          spawnFlyingDragon(kite, durSec, dDmg, giftName);
          speakAnnouncement(v.name + ' memanggil Ular Naga Emas terbang menebas langit!');
        } else if (triggerKey === 'sukhoi') {
          const sRule = rules.sukhoi || { targetCount: 1, damage: 95 };
          const sTargets = Math.max(1, Math.min(5, parseInt(sRule.targetCount, 10) || 1));
          const sDmg = Math.max(10, Math.min(500, parseInt(sRule.damage, 10) || 95));
          upgradeKite(kite, 1, '✈️ PESAWAT SUKHOI 2X!', 'SUKHOI_JET');
          showBanner('✈️ @' + v.name + ' aktifkan Layangan Pesawat Sukhoi 2x (' + giftName + ')!');
          startGiftSwoopAttack(kite, {
            maxTargets: sTargets,
            swoopDur: 0.45,
            instantCut: false,
            slashDamage: sDmg,
            trailColor: '#25f4ee',
            sparkColor: '#fde047',
            ringRadius: 62,
            sparkCount: 14,
            lightning: false,
            doubleCross: sTargets > 1
          });
        } else if (triggerKey === 'rose') {
          const jRule = rules.rose || { targetCount: 1, damage: 68 };
          const jTargets = Math.max(1, Math.min(5, parseInt(jRule.targetCount, 10) || 1));
          const jDmg = Math.max(10, Math.min(500, parseInt(jRule.damage, 10) || 68));
          kite.sharpness = Math.min(3.5, kite.sharpness + 0.35);
          setKiteBubble(kite, '🌹 JEPRET KILAT!', 3.0);
          playPowerUpSound();
          showBanner('🌹 @' + v.name + ' menyambar dengan Jepret Kilat (' + giftName + ')!');
          startGiftSwoopAttack(kite, {
            maxTargets: jTargets,
            swoopDur: 0.48,
            instantCut: false,
            slashDamage: jDmg,
            trailColor: '#fb7185',
            sparkColor: '#fecdd3',
            ringRadius: 54,
            sparkCount: 12,
            lightning: false,
            doubleCross: false
          });
        } else {
          // Fallback boost (HP already upgraded & refilled full above!)
          kite.sharpness = Math.min(3.5, kite.sharpness + 0.15);
          spawnSpark(kite.x, kite.y, '#fde047', 1.2);
          setKiteBubble(kite, '🎁 ' + giftName.slice(0, 14) + ' • HP ' + kite.maxHp, 2.8);
          showBanner('🎁 @' + v.name + ' kirim ' + giftName + ' • HP FULL ' + kite.maxHp + '!');
        }
      }

      function handleViewerGift(d) {
        const v = extractViewerInfo(d);
        const giftName = String(d.giftName || d.gift || 'Gift').trim();
        const repeat = Math.max(1, parseInt(d.repeatCount || d.count || 1, 10) || 1);
        const unitCoins = Math.max(1, parseInt(d.diamondCount || d.coins || d.cost || 1, 10) || 1);
        const totalCoins = unitCoins * repeat;

        const kite = spawnKite({ name: v.name, avatarUrl: v.avatarUrl, isBot: false, forceRejoin: true });
        if (!kite) return;

        const matchedKey = resolveGiftTriggerKey(giftName, totalCoins);
        executeGiftTrigger(matchedKey, kite, v, giftName, totalCoins);
      }

      function handleIncomingLiveEvent(type, data) {
        if (!data || typeof data !== 'object') return;
        if (type === 'viewer-join' || type === 'member' || type === 'join') {
          handleViewerJoin(data);
        } else if (type === 'chat' || type === 'comment') {
          handleViewerChat(data);
        } else if (type === 'gift') {
          handleViewerGift(data);
        } else if (type === 'like') {
          handleViewerLike(data);
        } else if (type === 'follow' || type === 'social') {
          handleViewerFollow(data);
        }
      }

      // Native Android WebView bridge hook (FloatingChatService / LiveStudioStageScreen)
      window.triggerSocketEvent = function (type, rawData) {
        try {
          const parsed = (typeof rawData === 'string') ? JSON.parse(rawData) : rawData;
          handleIncomingLiveEvent(type, parsed);
        } catch (_) {}
      };

      // ================================================================
      // 13. SOCKET.IO CONNECTION
      // ================================================================
      let socket = null;
      let socketRetryTimer = null;
      let socketFallbackInjected = false;

      function getQueryParam(name) {
        try { return new URLSearchParams(window.location.search).get(name) || ''; } catch (_) { return ''; }
      }

      function getServerHost() {
        const s = getQueryParam('server').trim();
        return s || atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=');
      }

      function connectSocket(roomName, attempt) {
        const tries = attempt || 0;
        clearTimeout(socketRetryTimer);
        const cleanRoom = String(roomName || '').replace(/^@+/, '').trim();
        if (socket) {
          try { socket.disconnect(); } catch (_) {}
          socket = null;
        }
        connDot.classList.remove('online');
        if (!cleanRoom) {
          connStatusText.textContent = 'Mode Stand-alone / Siap terima event dari Aplikasi Host.';
          return;
        }
        const serverHost = getServerHost();
        if (typeof io !== 'function') {
          if (!socketFallbackInjected && tries >= 2 && document.head) {
            socketFallbackInjected = true;
            const sEl = document.createElement('script');
            sEl.src = serverHost.replace(/\/+$/, '') + '/socket.io/socket.io.js';
            sEl.async = true;
            document.head.appendChild(sEl);
          }
          if (tries < 20) {
            socketRetryTimer = setTimeout(function () { connectSocket(cleanRoom, tries + 1); }, 450);
          }
          return;
        }

        try {
          connStatusText.textContent = 'Menghubungkan ke Live @' + cleanRoom + '...';
          socket = io(serverHost, {
            query: { room: cleanRoom },
            transports: ['websocket', 'polling'],
            reconnection: true
          });
          window.socket = socket;

          socket.on('connect', function () {
            connDot.classList.add('online');
            connStatusText.textContent = 'Terhubung ke TikTok Live @' + cleanRoom;
            socket.emit('connect-tiktok', { username: cleanRoom, room: cleanRoom });
          });
          socket.on('disconnect', function () {
            connDot.classList.remove('online');
            connStatusText.textContent = 'Terputus, mencoba menyambung ulang...';
          });
          socket.on('viewer-join', function (d) { handleIncomingLiveEvent('viewer-join', d); });
          socket.on('member', function (d) { handleIncomingLiveEvent('member', d); });
          socket.on('join', function (d) { handleIncomingLiveEvent('join', d); });
          socket.on('chat', function (d) { handleIncomingLiveEvent('chat', d); });
          socket.on('comment', function (d) { handleIncomingLiveEvent('comment', d); });
          socket.on('like', function (d) { handleIncomingLiveEvent('like', d); });
          socket.on('gift', function (d) { handleIncomingLiveEvent('gift', d); });
          socket.on('follow', function (d) { handleIncomingLiveEvent('follow', d); });
        } catch (_) {}
      }

      // ================================================================
      // 14. HOST TOUCH INTERACTION (TAP KITE = TARIK, SWIPE = ANGIN)
      // ================================================================
      let pointerDown = false;
      let lastPtrX = 0;
      let lastPtrY = 0;
      let ptrMoved = false;

      canvas.addEventListener('pointerdown', function (e) {
        const rect = canvas.getBoundingClientRect();
        lastPtrX = e.clientX - rect.left;
        lastPtrY = e.clientY - rect.top;
        pointerDown = true;
        ptrMoved = false;
        ensureAudio();
      });

      canvas.addEventListener('pointermove', function (e) {
        if (!pointerDown) return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const dx = x - lastPtrX;
        const dy = y - lastPtrY;
        if (Math.hypot(dx, dy) > 6) {
          ptrMoved = true;
          manualWindBoostX = Math.max(-140, Math.min(140, manualWindBoostX + dx * 2.2));
          manualWindBoostY = Math.max(-90, Math.min(90, manualWindBoostY + dy * 1.4));
          lastPtrX = x;
          lastPtrY = y;
        }
      });

      canvas.addEventListener('pointerup', function (e) {
        if (!pointerDown) return;
        pointerDown = false;
        if (!ptrMoved) {
          const rect = canvas.getBoundingClientRect();
          const tx = e.clientX - rect.left;
          const ty = e.clientY - rect.top;
          // Check if Host tapped near a kite
          let nearest = null;
          let minD = 44 * 44;
          for (let i = 0; i < kites.length; i++) {
            const d = (kites[i].x - tx) * (kites[i].x - tx) + (kites[i].y - ty) * (kites[i].y - ty);
            if (d < minD) {
              minD = d;
              nearest = kites[i];
            }
          }
          if (nearest) {
            nearest.hp = Math.min(nearest.maxHp, nearest.hp + 2);
            commandKiteAction(nearest, 'jepret', '⚡ +2 HP TARIK!');
            spawnFloatText(nearest.x, nearest.y - 24, '❤️ +2 HP', '#f472b6');
            spawnSpark(nearest.x, nearest.y, '#38bdf8', 1.1);
          }
        }
      });

      // ================================================================
      // 15. SETTINGS UI, CONFIGURABLE GIFT TRIGGERS & BUTTON WIRING
      // ================================================================
      let openGiftPickerKey = '';

      function triggerTestGiftRule(key) {
        const rules = config.giftTriggers || createDefaultGiftTriggers();
        const rule = rules[key];
        const meta = GIFT_TRIGGER_META[key];
        if (!rule || !meta) return;
        ensureAudio();
        const curPreset = getGiftPresetById(rule.giftId);
        const pick = kites.length > 0 ? kites[Math.floor(Math.random() * kites.length)].name : ('Tes_' + meta.shortLabel);
        const senderKite = spawnKite({ name: pick, isBot: false });
        if (senderKite) {
          executeGiftTrigger(
            key,
            senderKite,
            { name: senderKite.name, avatarUrl: senderKite.avatarUrl },
            curPreset.label,
            rule.minCoins
          );
        }
      }

      function updateBottomGiftLegend() {
        const row = document.getElementById('giftLegendRow');
        if (!row) return;
        const rules = config.giftTriggers || createDefaultGiftTriggers();
        // Dynamically sort enabled rules from lowest coin to highest coin
        const sortedKeys = GIFT_TRIGGER_ORDER.filter(function (key) {
          return rules[key] && rules[key].enabled;
        }).sort(function (a, b) {
          const ca = (rules[a] && rules[a].minCoins) || 1;
          const cb = (rules[b] && rules[b].minCoins) || 1;
          if (ca !== cb) return ca - cb;
          return GIFT_TRIGGER_META[a].priority - GIFT_TRIGGER_META[b].priority;
        });

        row.innerHTML = '';
        sortedKeys.forEach(function (key) {
          const rule = rules[key];
          const meta = GIFT_TRIGGER_META[key];
          const preset = getGiftPresetById(rule.giftId);
          const pill = document.createElement('button');
          pill.type = 'button';
          pill.className = 'gift-pill' + (meta.isRocket ? ' rocket-pill' : meta.isGaruda ? ' garuda-pill' : '');
          pill.setAttribute('aria-label', 'Tes Gift ' + preset.label + ' (' + meta.shortLabel + ')');
          pill.title = 'Ketuk untuk Tes ' + meta.shortLabel;

          const img = document.createElement('img');
          img.src = preset.asset;
          img.alt = preset.label;
          pill.appendChild(img);

          const labelSpan = document.createElement('span');
          if (meta.isLightning) {
            labelSpan.textContent = '⚡' + (rule.lightningCount || 3) + 'x';
          } else if (meta.isGaruda) {
            labelSpan.textContent = '🦅' + (rule.garudaDuration || 6) + 'd';
          } else if (meta.isDragon) {
            labelSpan.textContent = '🐉' + (rule.dragonDuration || 8) + 'd';
          } else if (meta.isRocket) {
            labelSpan.textContent = '🚀' + (rule.rocketCount || 5) + 'x';
          } else {
            const tCnt = rule.targetCount || 1;
            labelSpan.textContent = tCnt > 1 ? (meta.shortLabel + ' ' + tCnt + 'x') : meta.shortLabel;
          }
          pill.appendChild(labelSpan);

          if (rule.matchMode !== 'icon') {
            const coinSpan = document.createElement('span');
            coinSpan.className = 'gp-coin';
            coinSpan.textContent = rule.minCoins + '🪙';
            pill.appendChild(coinSpan);
          }

          pill.addEventListener('pointerdown', function (ev) {
            ev.stopPropagation();
          });
          pill.addEventListener('click', function (ev) {
            ev.stopPropagation();
            pill.classList.add('pressed');
            setTimeout(function () {
              pill.classList.remove('pressed');
            }, 180);
            triggerTestGiftRule(key);
          });

          row.appendChild(pill);
        });
      }

      function renderGiftTriggerSettings() {
        const container = document.getElementById('giftTriggerList');
        if (!container) return;
        const rules = config.giftTriggers || (config.giftTriggers = createDefaultGiftTriggers());
        container.innerHTML = '';

        GIFT_TRIGGER_ORDER.forEach(function (key) {
          const rule = rules[key];
          const meta = GIFT_TRIGGER_META[key];
          const preset = getGiftPresetById(rule.giftId);

          const card = document.createElement('div');
          card.className = 'gift-rule-card' + (meta.isRocket ? ' rocket-rule' : '');

          // Header + Enable toggle
          const head = document.createElement('div');
          head.className = 'gift-rule-head';
          const titleBox = document.createElement('div');
          const titleEl = document.createElement('div');
          titleEl.className = 'gift-rule-title';
          titleEl.textContent = meta.title;
          const subEl = document.createElement('div');
          subEl.className = 'gift-rule-sub';
          subEl.textContent = meta.sub;
          titleBox.appendChild(titleEl);
          titleBox.appendChild(subEl);

          const tglBtn = document.createElement('button');
          tglBtn.type = 'button';
          tglBtn.className = 'toggle-btn' + (rule.enabled ? ' on' : '');
          tglBtn.textContent = rule.enabled ? 'ON' : 'OFF';
          tglBtn.addEventListener('click', function () {
            rule.enabled = !rule.enabled;
            saveConfig();
            renderGiftTriggerSettings();
            updateBottomGiftLegend();
          });
          head.appendChild(titleBox);
          head.appendChild(tglBtn);
          card.appendChild(head);

          // Gift Icon Picker button
          const pickerBtn = document.createElement('button');
          pickerBtn.type = 'button';
          pickerBtn.className = 'gift-picker-btn';
          const leftWrap = document.createElement('span');
          leftWrap.className = 'gift-picker-left';
          const thumb = document.createElement('img');
          thumb.className = 'gift-picker-thumb';
          thumb.src = preset.asset;
          thumb.alt = preset.label;
          const nameSpan = document.createElement('span');
          nameSpan.className = 'gift-picker-name';
          nameSpan.textContent = preset.label + ' (' + preset.coin + '🪙)';
          leftWrap.appendChild(thumb);
          leftWrap.appendChild(nameSpan);
          const metaSpan = document.createElement('span');
          metaSpan.className = 'gift-picker-meta';
          metaSpan.textContent = openGiftPickerKey === key ? 'Tutup ▴' : 'Ganti Ikon ▾';
          pickerBtn.appendChild(leftWrap);
          pickerBtn.appendChild(metaSpan);
          pickerBtn.addEventListener('click', function () {
            openGiftPickerKey = openGiftPickerKey === key ? '' : key;
            renderGiftTriggerSettings();
          });
          card.appendChild(pickerBtn);

          // Collapsible 28-Icon Grid
          const grid = document.createElement('div');
          grid.className = 'gift-picker-grid' + (openGiftPickerKey === key ? ' open' : '');
          if (openGiftPickerKey === key) {
            GIFT_ICON_CATALOG.forEach(function (item) {
              const opt = document.createElement('button');
              opt.type = 'button';
              opt.className = 'gift-icon-opt' + (item.id === rule.giftId ? ' active' : '');
              const oImg = document.createElement('img');
              oImg.src = item.asset;
              oImg.alt = item.label;
              const oName = document.createElement('span');
              oName.className = 'gi-name';
              oName.textContent = item.label;
              const oCoin = document.createElement('span');
              oCoin.className = 'gi-coin';
              oCoin.textContent = item.coin + '🪙';
              opt.appendChild(oImg);
              opt.appendChild(oName);
              opt.appendChild(oCoin);
              opt.addEventListener('click', function () {
                rule.giftId = item.id;
                rule.minCoins = Math.max(1, item.coin);
                openGiftPickerKey = '';
                saveConfig();
                renderGiftTriggerSettings();
                updateBottomGiftLegend();
              });
              grid.appendChild(opt);
            });
          }
          card.appendChild(grid);

          // Min Coins row (stepper + direct input)
          const coinRow = document.createElement('div');
          coinRow.className = 'gift-inline-row';
          const coinLbl = document.createElement('span');
          coinLbl.className = 'gift-inline-label';
          coinLbl.textContent = '🪙 Minimal Koin Trigger';
          const coinWrap = document.createElement('div');
          coinWrap.className = 'coin-input-wrap';

          const stepDelta = function (cur, dir) {
            const step = cur >= 100 ? 25 : cur >= 20 ? 5 : 1;
            return Math.max(1, Math.min(99999, cur + dir * step));
          };

          const btnCoinMinus = document.createElement('button');
          btnCoinMinus.type = 'button';
          btnCoinMinus.className = 'stepper-btn';
          btnCoinMinus.textContent = '−';

          const coinInput = document.createElement('input');
          coinInput.type = 'number';
          coinInput.min = '1';
          coinInput.max = '99999';
          coinInput.className = 'coin-num-input';
          coinInput.value = String(rule.minCoins);

          const btnCoinPlus = document.createElement('button');
          btnCoinPlus.type = 'button';
          btnCoinPlus.className = 'stepper-btn';
          btnCoinPlus.textContent = '+';

          btnCoinMinus.addEventListener('click', function () {
            rule.minCoins = stepDelta(rule.minCoins, -1);
            coinInput.value = String(rule.minCoins);
            saveConfig();
            updateBottomGiftLegend();
          });
          btnCoinPlus.addEventListener('click', function () {
            rule.minCoins = stepDelta(rule.minCoins, 1);
            coinInput.value = String(rule.minCoins);
            saveConfig();
            updateBottomGiftLegend();
          });
          coinInput.addEventListener('change', function () {
            rule.minCoins = Math.max(1, Math.min(99999, parseInt(coinInput.value, 10) || 1));
            coinInput.value = String(rule.minCoins);
            saveConfig();
            updateBottomGiftLegend();
          });

          coinWrap.appendChild(btnCoinMinus);
          coinWrap.appendChild(coinInput);
          coinWrap.appendChild(btnCoinPlus);
          coinRow.appendChild(coinLbl);
          coinRow.appendChild(coinWrap);
          card.appendChild(coinRow);

          // Helper to create a clean stepper row
          const addStepperRow = function (labelText, getVal, setVal, minV, maxV, stepV, formatVal) {
            const sRow = document.createElement('div');
            sRow.className = 'gift-inline-row';
            const sLbl = document.createElement('span');
            sLbl.className = 'gift-inline-label';
            sLbl.textContent = labelText;
            const sWrap = document.createElement('div');
            sWrap.className = 'coin-input-wrap';

            const btnM = document.createElement('button');
            btnM.type = 'button';
            btnM.className = 'stepper-btn';
            btnM.textContent = '−';

            const valPill = document.createElement('span');
            valPill.className = 'stepper-val-pill';
            valPill.textContent = formatVal(getVal());

            const btnP = document.createElement('button');
            btnP.type = 'button';
            btnP.className = 'stepper-btn';
            btnP.textContent = '+';

            btnM.addEventListener('click', function () {
              const next = Math.max(minV, getVal() - stepV);
              setVal(next);
              valPill.textContent = formatVal(next);
              saveConfig();
              updateBottomGiftLegend();
            });
            btnP.addEventListener('click', function () {
              const next = Math.min(maxV, getVal() + stepV);
              setVal(next);
              valPill.textContent = formatVal(next);
              saveConfig();
              updateBottomGiftLegend();
            });

            sWrap.appendChild(btnM);
            sWrap.appendChild(valPill);
            sWrap.appendChild(btnP);
            sRow.appendChild(sLbl);
            sRow.appendChild(sWrap);
            card.appendChild(sRow);
          };

          // Jepret Kilat & Sukhoi Pro configurable Target & Damage
          if (meta.hasTargetDmg) {
            addStepperRow(
              '🎯 Jumlah Target Sambar',
              function () { return rule.targetCount || 1; },
              function (v) { rule.targetCount = v; },
              1, 5, 1,
              function (v) { return v + ' Target'; }
            );
            addStepperRow(
              '💥 Damage Sambar',
              function () { return rule.damage || (key === 'sukhoi' ? 95 : 68); },
              function (v) { rule.damage = v; },
              10, 500, 10,
              function (v) { return v + ' DMG'; }
            );
          }

          // Lightning Strike configurable Count & Damage (10 Koin / Rosa default)
          if (meta.isLightning) {
            addStepperRow(
              '⚡ Jumlah Sambaran Petir',
              function () { return rule.lightningCount || 3; },
              function (v) { rule.lightningCount = v; },
              1, 10, 1,
              function (v) { return v + ' Petir'; }
            );
            addStepperRow(
              '💥 Damage per Petir',
              function () { return rule.lightningDamage || 100; },
              function (v) { rule.lightningDamage = v; },
              10, 500, 10,
              function (v) { return v + ' DMG'; }
            );
          }

          // Garuda Duration & Damage rows (20 Koin default)
          if (meta.isGaruda) {
            addStepperRow(
              '⏱️ Durasi Garuda Terbang',
              function () { return rule.garudaDuration || 6; },
              function (v) { rule.garudaDuration = v; },
              3, 30, 1,
              function (v) { return v + ' Detik'; }
            );
            addStepperRow(
              '💥 Damage Sambaran Garuda',
              function () { return rule.garudaDamage || 130; },
              function (v) { rule.garudaDamage = v; },
              10, 500, 10,
              function (v) { return v + ' DMG'; }
            );
          }

          // Dragon Duration & Damage rows (30 Koin / Donat default)
          if (meta.isDragon) {
            addStepperRow(
              '⏱️ Durasi Ular Naga Terbang',
              function () { return rule.dragonDuration || 8; },
              function (v) { rule.dragonDuration = v; },
              3, 30, 1,
              function (v) { return v + ' Detik'; }
            );
            addStepperRow(
              '💥 Damage Tebasan Naga',
              function () { return rule.dragonDamage || 150; },
              function (v) { rule.dragonDamage = v; },
              10, 500, 10,
              function (v) { return v + ' DMG'; }
            );
          }

          // Rocket Count & Damage rows (Salvo Roket)
          if (meta.isRocket) {
            addStepperRow(
              '🚀 Jumlah Roket Diluncurkan',
              function () { return rule.rocketCount || 5; },
              function (v) { rule.rocketCount = v; },
              1, 15, 1,
              function (v) { return v + ' Roket'; }
            );
            addStepperRow(
              '💥 Damage per Roket',
              function () { return rule.rocketDamage || 115; },
              function (v) { rule.rocketDamage = v; },
              10, 500, 10,
              function (v) { return v + ' DMG'; }
            );
          }

          // Match Mode selector (Ikon/Koin | Ikon Saja | Koin Saja)
          const modeRow = document.createElement('div');
          modeRow.className = 'mode-pill-row';
          [
            { id: 'both', label: 'Ikon / Koin' },
            { id: 'icon', label: 'Khusus Ikon' },
            { id: 'coin', label: 'Khusus Koin' }
          ].forEach(function (m) {
            const mb = document.createElement('button');
            mb.type = 'button';
            mb.className = 'mode-pill' + (rule.matchMode === m.id ? ' active' : '');
            mb.textContent = m.label;
            mb.addEventListener('click', function () {
              rule.matchMode = m.id;
              saveConfig();
              renderGiftTriggerSettings();
              updateBottomGiftLegend();
            });
            modeRow.appendChild(mb);
          });
          card.appendChild(modeRow);

          // Dedicated Test Button inside each Gift Rule card!
          const testBtn = document.createElement('button');
          testBtn.type = 'button';
          testBtn.className = 'rule-test-btn';
          testBtn.textContent = meta.testLabel || ('▶ Tes ' + meta.shortLabel);
          testBtn.addEventListener('click', function () {
            triggerTestGiftRule(key);
            settingsModal.classList.remove('show');
          });
          card.appendChild(testBtn);

          container.appendChild(card);
        });
      }

      const TICKER_SPEED_DURATIONS = [60, 48, 38, 32, 27, 23, 19, 15, 12, 9];
      const TICKER_SPEED_LABELS = [
        'Paling Lambat', 'Sangat Lambat', 'Santai', 'Agak Lambat', 'Sedang',
        'Sedang+', 'Agak Cepat', 'Cepat', 'Lebih Cepat', 'Sangat Cepat'
      ];

      function applyTickerSpeed() {
        const lvl = Math.max(1, Math.min(10, parseInt(config.tickerSpeed, 10) || 3));
        config.tickerSpeed = lvl;
        const durSec = TICKER_SPEED_DURATIONS[lvl - 1] || 38;
        const label = TICKER_SPEED_LABELS[lvl - 1] || 'Santai';
        const tickerEl = document.getElementById('tickerText');
        if (tickerEl) {
          tickerEl.style.animationDuration = durSec + 's';
        }
        const sliderEl = document.getElementById('tickerSpeedSlider');
        if (sliderEl) sliderEl.value = String(lvl);
        const lblEl = document.getElementById('tickerSpeedLabel');
        if (lblEl) lblEl.textContent = label + ' (' + lvl + '/10)';
      }

      function syncSettingsUi() {
        document.querySelectorAll('#skyModeRow .opt-pill').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-sky') === config.skyMode);
        });
        document.querySelectorAll('#windModeRow .opt-pill').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-wind') === config.windMode);
        });
        document.querySelectorAll('#roundTargetRow .opt-pill').forEach(function (b) {
          b.classList.toggle('active', parseInt(b.getAttribute('data-target'), 10) === config.roundTarget);
        });
        document.getElementById('maxKitesSlider').value = String(config.maxKites);
        document.getElementById('maxKitesLabel').textContent = config.maxKites + ' Layangan';
        applyTickerSpeed();

        const setTgl = function (id, val) {
          const el = document.getElementById(id);
          if (!el) return;
          el.textContent = val ? 'ON' : 'OFF';
          el.classList.toggle('on', Boolean(val));
        };
        setTgl('tglAutoBots', config.autoBots);
        setTgl('tglShowEventBanner', config.showEventBanner !== false);
        setTgl('tglShowGuide', config.showGuide);
        setTgl('tglSfx', config.sfxEnabled);
        setTgl('tglTts', config.ttsEnabled);

        btnSound.textContent = config.sfxEnabled ? '🔊' : '🔇';
        btnSound.classList.toggle('active', config.sfxEnabled);
        if (eventBanner) {
          if (config.showEventBanner === false) {
            clearTimeout(bannerTimer);
            eventBanner.classList.remove('show');
            eventBanner.style.display = 'none';
          } else {
            eventBanner.style.display = '';
          }
        }
        bottomGuide.style.display = config.showGuide ? 'flex' : 'none';
        renderGiftTriggerSettings();
        updateBottomGiftLegend();
      }

      document.getElementById('btnSettings').addEventListener('click', function () {
        syncSettingsUi();
        const saveBtn = document.getElementById('btnSaveSettings');
        if (saveBtn) {
          saveBtn.classList.remove('saved');
          saveBtn.textContent = '💾 Simpan Pengaturan';
        }
        settingsModal.classList.add('show');
      });
      document.getElementById('btnCloseSettings').addEventListener('click', function () {
        settingsModal.classList.remove('show');
      });
      document.getElementById('btnSaveSettings').addEventListener('click', function () {
        // Flush any currently edited numeric coin inputs before saving
        document.querySelectorAll('#giftTriggerList .coin-num-input').forEach(function (inp) {
          inp.dispatchEvent(new Event('change'));
        });
        saveConfig();
        syncSettingsUi();
        bgDirty = true;
        const saveBtn = document.getElementById('btnSaveSettings');
        if (saveBtn) {
          saveBtn.classList.add('saved');
          saveBtn.textContent = '✅ Pengaturan Tersimpan!';
        }
        showBanner('✅ Pengaturan Game Adu Layang-Layang tersimpan!', false);
        setTimeout(function () {
          settingsModal.classList.remove('show');
          if (saveBtn) {
            saveBtn.classList.remove('saved');
            saveBtn.textContent = '💾 Simpan Pengaturan';
          }
        }, 420);
      });
      settingsModal.addEventListener('click', function (e) {
        if (e.target === settingsModal) settingsModal.classList.remove('show');
      });

      btnSound.addEventListener('click', function () {
        config.sfxEnabled = !config.sfxEnabled;
        saveConfig();
        syncSettingsUi();
      });

      document.getElementById('btnReset').addEventListener('click', function () {
        resetRound();
      });

      document.getElementById('btnQuickDemo').addEventListener('click', function () {
        ensureAudio();
        if (kites.length < 4) {
          for (let i = 0; i < 3; i++) {
            const nm = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
            spawnKite({ name: nm, isBot: true });
          }
        }
        if (kites.length >= 2) {
          const k1 = kites[Math.floor(Math.random() * kites.length)];
          commandKiteAction(k1, Math.random() > 0.45 ? 'jepret' : 'tarik');
        }
      });

      document.querySelectorAll('#skyModeRow .opt-pill').forEach(function (b) {
        b.addEventListener('click', function () {
          config.skyMode = b.getAttribute('data-sky');
          bgDirty = true;
          saveConfig();
          syncSettingsUi();
        });
      });

      document.querySelectorAll('#windModeRow .opt-pill').forEach(function (b) {
        b.addEventListener('click', function () {
          config.windMode = b.getAttribute('data-wind');
          windGustTimer = 0;
          saveConfig();
          syncSettingsUi();
        });
      });

      document.querySelectorAll('#roundTargetRow .opt-pill').forEach(function (b) {
        b.addEventListener('click', function () {
          config.roundTarget = parseInt(b.getAttribute('data-target'), 10) || 0;
          saveConfig();
          syncSettingsUi();
        });
      });

      document.getElementById('maxKitesSlider').addEventListener('input', function (e) {
        config.maxKites = parseInt(e.target.value, 10) || 10;
        saveConfig();
        syncSettingsUi();
      });

      document.getElementById('tickerSpeedSlider').addEventListener('input', function (e) {
        config.tickerSpeed = Math.max(1, Math.min(10, parseInt(e.target.value, 10) || 3));
        applyTickerSpeed();
        saveConfig();
      });

      document.getElementById('tglAutoBots').addEventListener('click', function () {
        config.autoBots = !config.autoBots;
        saveConfig();
        syncSettingsUi();
      });
      document.getElementById('tglShowEventBanner').addEventListener('click', function () {
        config.showEventBanner = config.showEventBanner === false;
        saveConfig();
        syncSettingsUi();
      });
      document.getElementById('tglShowGuide').addEventListener('click', function () {
        config.showGuide = !config.showGuide;
        saveConfig();
        syncSettingsUi();
      });
      document.getElementById('tglSfx').addEventListener('click', function () {
        config.sfxEnabled = !config.sfxEnabled;
        saveConfig();
        syncSettingsUi();
      });
      document.getElementById('tglTts').addEventListener('click', function () {
        config.ttsEnabled = !config.ttsEnabled;
        saveConfig();
        syncSettingsUi();
      });

      // Simulation test buttons inside Settings (only Tambah Penonton & Reset Skor)
      document.getElementById('simJoinBtn').addEventListener('click', function () {
        const randName = 'Penonton_' + Math.floor(10 + Math.random() * 89);
        handleViewerJoin({ nickname: randName });
      });
      document.getElementById('btnResetGiftDefaults').addEventListener('click', function () {
        config.giftTriggers = createDefaultGiftTriggers();
        openGiftPickerKey = '';
        saveConfig();
        renderGiftTriggerSettings();
        updateBottomGiftLegend();
        showBanner('🎁 Aturan Gift dikembalikan ke urutan Default!');
      });
      document.getElementById('simResetAllBtn').addEventListener('click', function () {
        resetRound();
        settingsModal.classList.remove('show');
      });

      // ================================================================
      // 16. RESIZE & 30 FPS BROADCAST-FRIENDLY MAIN LOOP
      // ================================================================
      function resizeCanvas() {
        const frame = document.getElementById('gameFrame');
        const rect = frame.getBoundingClientRect();
        W = Math.max(240, Math.round(rect.width));
        H = Math.max(400, Math.round(rect.height));
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        bgDirty = true;
      }

      const FRAME_INTERVAL_MS = 1000 / 30; // Smooth locked 30 FPS for crisp TikTok Live & RTMP encoding
      let lastFrameMs = 0;

      function gameLoop(nowMs) {
        requestAnimationFrame(gameLoop);
        if (document.hidden) {
          lastFrameMs = nowMs;
          return;
        }
        if (nowMs - lastFrameMs < FRAME_INTERVAL_MS) return;
        const dt = Math.min(0.05, Math.max(0.01, (nowMs - lastFrameMs) / 1000));
        lastFrameMs = nowMs;

        updateSimulation(dt);
        renderScene();
      }

      // Bootstrap
      window.addEventListener('resize', resizeCanvas);
      resizeCanvas();
      initSceneryEntities();
      syncSettingsUi();
      updateLeaderboardUi();

      // Seed initial lively sky with 6 kites immediately on launch
      for (let i = 0; i < 6; i++) {
        spawnKite({ name: BOT_NAMES[i], isBot: true });
      }

      const roomParam = getQueryParam('room');
      connectSocket(roomParam, 0);
      requestAnimationFrame(gameLoop);
    })();

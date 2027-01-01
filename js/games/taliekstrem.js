(function () {
      'use strict';

      // ================================================================
      // 1. GIFT CATALOG & DEFAULT TRIGGER SETTINGS
      // ================================================================
      const GIFT_PRESETS = [
        { name: 'Mawar', aliases: ['rose', 'mawar'], icon: 'img/tiktokgift/mawar.png', coins: 1 },
        { name: 'TikTok', aliases: ['tiktok'], icon: 'img/tiktokgift/tiktok.png', coins: 1 },
        { name: 'Finger Heart', aliases: ['finger heart', 'hati jari'], icon: 'img/tiktokgift/fingerheart.png', coins: 5 },
        { name: 'Kopi', aliases: ['kopi', 'coffee', 'gg'], icon: 'img/tiktokgift/kopi.png', coins: 1 },
        { name: 'Es Krim', aliases: ['es krim', 'ice cream', 'ice cream cone', 'kerucut'], icon: 'img/tiktokgift/kerucuteskrim.png', coins: 1 },
        { name: 'Donat', aliases: ['donat', 'donut', 'doughnut'], icon: 'img/tiktokgift/donat.png', coins: 30 },
        { name: 'Hearts', aliases: ['hearts', 'hati'], icon: 'img/tiktokgift/Hearts.png', coins: 10 },
        { name: 'Perfume', aliases: ['perfume', 'parfum', 'ronatipis'], icon: 'img/tiktokgift/Ronatipis.png', coins: 20 },
        { name: 'Bouquet', aliases: ['bouquet', 'buket'], icon: 'img/tiktokgift/Bouquet.png', coins: 30 },
        { name: 'Confetti', aliases: ['confetti'], icon: 'img/tiktokgift/Confetti.png', coins: 100 },
        { name: 'Power Hug', aliases: ['power hug', 'peluk'], icon: 'img/tiktokgift/powerhug.png', coins: 10 },
        { name: 'Paper Crane', aliases: ['paper crane', 'bangau'], icon: 'img/tiktokgift/PaperCrane.png', coins: 99 },
        { name: 'Sayap Peri', aliases: ['sayap peri', 'fairy wings'], icon: 'img/tiktokgift/Sayapperi.png', coins: 50 },
        { name: 'Mode Murka', aliases: ['mode murka', 'rage'], icon: 'img/tiktokgift/ModeMurka.png', coins: 20 },
        { name: 'Kecup Jauh', aliases: ['kecup jauh', 'kiss'], icon: 'img/tiktokgift/kecupjauh.png', coins: 25 },
        { name: 'Whale Diving', aliases: ['whale diving', 'paus'], icon: 'img/tiktokgift/WhaleDiving.png', coins: 2150 }
      ];

      const ACTION_META = [
        { key: 'bird', label: '🦅 Serangan Burung', desc: 'Kawanan gagak menabrak & menggoyang tongkat' },
        { key: 'weight_left', label: '🏋️ Beban Tongkat Kiri', desc: 'Menambah piringan besi di ujung KIRI tongkat' },
        { key: 'weight_right', label: '🏋️ Beban Tongkat Kanan', desc: 'Menambah piringan besi di ujung KANAN tongkat' },
        { key: 'tornado', label: '🌪️ Angin Topan', desc: 'Hembusan topan kencang mendorong kiri/kanan' },
        { key: 'ball', label: '💣 Bola Besi Ekstra', desc: 'Ayunan bola besi berduri tepat di depan host' },
        { key: 'buddha_palm', label: '🖐️ Tapak Suci Buddha', desc: 'Telapak tangan raksasa dari langit menepuk — 1x pukul langsung jatuh!' },
        { key: 'steady', label: '🛡️ Steady (Bantu Host)', desc: 'Lepas beban, usir burung & stabilkan tongkat 6 dtk' },
        { key: 'save', label: '💾 Save Checkpoint', desc: 'Tambah +1 Save & simpan posisi aman sekarang' }
      ];

      const STORAGE_KEY = 'tali_ekstrem_3d_settings_v1';

      function createDefaultSettings() {
        return {
          arenaTheme: 'lava',
          difficulty: 'normal',
          balanceStrength: 80,
          sensitivity: 1.0,
          showControls: true,
          chatTriggers: true,
          tapThreshold: 100,
          soundEnabled: true,
          bannerText: '🌹 MAWAR = BURUNG • 🫰 FINGER = BEBAN KIRI • ☕ KOPI = BEBAN KANAN • 🍩 DONAT = TOPAN • 🎊 CONFETTI = TAPAK BUDDHA',
          rules: {
            bird:         { giftName: 'Mawar',        icon: 'img/tiktokgift/mawar.png',         power: 1.0, enabled: true },
            weight_left:  { giftName: 'Finger Heart', icon: 'img/tiktokgift/fingerheart.png',   power: 1.0, enabled: true },
            weight_right: { giftName: 'Kopi',         icon: 'img/tiktokgift/kopi.png',          power: 1.0, enabled: true },
            tornado:      { giftName: 'Donat',        icon: 'img/tiktokgift/donat.png',         power: 1.0, enabled: true },
            ball:         { giftName: 'Es Krim',      icon: 'img/tiktokgift/kerucuteskrim.png', power: 1.0, enabled: true },
            buddha_palm:  { giftName: 'Confetti',     icon: 'img/tiktokgift/Confetti.png',      power: 1.0, enabled: true },
            steady:       { giftName: 'TikTok',       icon: 'img/tiktokgift/tiktok.png',        power: 1.0, enabled: true },
            save:         { giftName: 'Bouquet',      icon: 'img/tiktokgift/Bouquet.png',       power: 1.0, enabled: true }
          }
        };
      }

      function clampBalanceStrength(val) {
        const n = Number(val);
        if (!Number.isFinite(n)) return 80;
        return Math.max(20, Math.min(100, Math.round(n)));
      }

      function getBalanceStrengthLabel(val) {
        const v = clampBalanceStrength(val);
        if (v >= 85) return v + '% • Sangat Kuat';
        if (v >= 65) return v + '% • Kuat';
        if (v >= 45) return v + '% • Sedang';
        return v + '% • Lemah';
      }

      function getBalanceMetrics(overrideStrength) {
        const pct = clampBalanceStrength(overrideStrength !== undefined ? overrideStrength : settings.balanceStrength);
        const s = pct / 100; // 0.20 (weak) .. 1.00 (super strong), default 0.80 (strong)
        const safeLimit = 0.16 + s * 0.66; // 0.292 @ 20%, 0.688 @ 80%, 0.82 @ 100%
        const dangerLimit = Math.min(0.94, safeLimit + (1.0 - safeLimit) * 0.50);
        return {
          pct: pct,
          s: s,
          safeLimit: safeLimit,
          dangerLimit: dangerLimit,
          coreBrace: 0.25 + s * 1.95,          // Active self-stabilization inside green zone
          externalResist: 1.24 - s * 0.62,     // Reduces push of weights, wind & birds
          dropJoltScale: 1.15 - s * 0.65,      // Initial kick when a weight drops on pole
          gravityInside: 0.20 + (1 - s) * 0.58,// Cushioned inverted-pendulum inside green zone
          dampingWalk: 1.65 + s * 0.85,
          dampingStop: 3.0 + s * 1.1
        };
      }

      function loadSettings() {
        const def = createDefaultSettings();
        try {
          let raw = null;
          if (window.AndroidGameSettings && typeof window.AndroidGameSettings.loadSettings === 'function') {
            raw = window.AndroidGameSettings.loadSettings(STORAGE_KEY);
          }
          if (!raw) raw = localStorage.getItem(STORAGE_KEY);
          if (!raw) return def;
          const parsed = JSON.parse(raw);
          const merged = Object.assign({}, def, parsed);
          // Migrate legacy 'city' theme cleanly to the new 'lava' (Neraka Menuju Surga) theme
          merged.arenaTheme = merged.arenaTheme === 'cliff' ? 'cliff' : 'lava';
          merged.balanceStrength = clampBalanceStrength(parsed.balanceStrength !== undefined ? parsed.balanceStrength : def.balanceStrength);
          merged.rules = Object.assign({}, def.rules);
          if (parsed.rules) {
            Object.keys(def.rules).forEach(function (k) {
              if (parsed.rules[k]) {
                merged.rules[k] = Object.assign({}, def.rules[k], parsed.rules[k]);
              }
            });
          }
          return merged;
        } catch (_) {
          return def;
        }
      }

      function saveSettings(cfg) {
        try {
          const payload = JSON.stringify(cfg);
          localStorage.setItem(STORAGE_KEY, payload);
          if (window.AndroidGameSettings && typeof window.AndroidGameSettings.saveSettings === 'function') {
            window.AndroidGameSettings.saveSettings(STORAGE_KEY, payload);
          }
        } catch (_) {}
      }

      let settings = loadSettings();

      function isCliffTheme() {
        return settings.arenaTheme === 'cliff';
      }

      // ================================================================
      // 2. LOAD GENERATED VISUAL ASSETS (Arena & Character Sprites)
      // ================================================================
      const assets = {
        lavaHeavenBg: new Image(),
        lavaCrag: new Image(),
        lavaIsland: new Image(),
        heavenGate: new Image(),
        cliffValley: new Image(),
        cliffPlatform: new Image(),
        cliffPillar: new Image(),
        cliffRock: new Image(),
        walker: new Image(),
        walkerWalk: new Image(),
        walkerIdle: new Image(),
        walkerIdleLeft: new Image(),
        walkerLeanLeft: new Image(),
        walkerLeanRight: new Image(),
        walkerFall: new Image(),
        crow: new Image(),
        buddhaPalm: new Image(),
        ready: {
          lavaHeavenBg: false, lavaCrag: false, lavaIsland: false, heavenGate: false,
          cliffValley: false, cliffPlatform: false, cliffPillar: false, cliffRock: false,
          walker: false, walkerWalk: false, walkerIdle: false, walkerIdleLeft: false,
          walkerLeanLeft: false, walkerLeanRight: false, walkerFall: false,
          crow: false, buddhaPalm: false
        }
      };

      assets.lavaHeavenBg.onload = function () { assets.ready.lavaHeavenBg = true; };
      assets.lavaCrag.onload = function () { assets.ready.lavaCrag = true; };
      assets.lavaIsland.onload = function () { assets.ready.lavaIsland = true; };
      assets.heavenGate.onload = function () { assets.ready.heavenGate = true; };
      assets.cliffValley.onload = function () { assets.ready.cliffValley = true; };
      assets.cliffPlatform.onload = function () { assets.ready.cliffPlatform = true; };
      assets.cliffPillar.onload = function () { assets.ready.cliffPillar = true; };
      assets.cliffRock.onload = function () { assets.ready.cliffRock = true; };
      assets.walker.onload = function () { assets.ready.walker = true; };
      assets.walkerWalk.onload = function () { assets.ready.walkerWalk = true; };
      assets.walkerIdle.onload = function () { assets.ready.walkerIdle = true; };
      assets.walkerIdleLeft.onload = function () { assets.ready.walkerIdleLeft = true; };
      assets.walkerLeanLeft.onload = function () { assets.ready.walkerLeanLeft = true; };
      assets.walkerLeanRight.onload = function () { assets.ready.walkerLeanRight = true; };
      assets.walkerFall.onload = function () { assets.ready.walkerFall = true; };
      assets.crow.onload = function () { assets.ready.crow = true; };
      assets.buddhaPalm.onload = function () { assets.ready.buddhaPalm = true; };

      assets.lavaHeavenBg.src = 'tightrope/lava_heaven_bg.jpg';
      assets.lavaCrag.src = 'tightrope/lava_crag_pillar.png';
      assets.lavaIsland.src = 'tightrope/lava_floating_island.png';
      assets.heavenGate.src = 'tightrope/heaven_gate.png';
      assets.cliffValley.src = 'tightrope/cliff_valley_bg.jpg';
      assets.cliffPlatform.src = 'tightrope/cliff_platform.png';
      assets.cliffPillar.src = 'tightrope/cliff_pillar.png';
      assets.cliffRock.src = 'tightrope/cliff_rock_wall.jpg';
      assets.walker.src = 'tightrope/walker_back.png';
      assets.walkerWalk.src = 'tightrope/walker_walk_sheet.png';
      assets.walkerIdle.src = 'tightrope/walker_idle.png';
      assets.walkerIdleLeft.src = 'tightrope/walker_idle_left.png';
      assets.walkerLeanLeft.src = 'tightrope/walker_lean_left.png';
      assets.walkerLeanRight.src = 'tightrope/walker_lean_right.png';
      assets.walkerFall.src = 'tightrope/walker_fall.png';
      assets.crow.src = 'tightrope/crow_attack.png';
      assets.buddhaPalm.src = 'tightrope/buddha_palm.png';

      // ================================================================
      // 3. AUDIO ENGINE (WebAudio Synth + Bundled MP3 SFX)
      // ================================================================
      let audioCtx = null;
      const sfxHitAudio = new Audio('sounds/pukulan.mp3');
      sfxHitAudio.preload = 'auto';

      function unlockAudio() {
        try {
          if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) audioCtx = new Ctx();
          }
          if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume();
          }
        } catch (_) {}
      }

      function playTone(freqStart, freqEnd, duration, type, gainVal) {
        if (!settings.soundEnabled) return;
        unlockAudio();
        if (!audioCtx) return;
        try {
          const now = audioCtx.currentTime;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = type || 'sine';
          osc.frequency.setValueAtTime(freqStart, now);
          osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
          gain.gain.setValueAtTime(gainVal || 0.14, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now);
          osc.stop(now + duration + 0.02);
        } catch (_) {}
      }

      function playNoise(duration, filterFreq, gainVal) {
        if (!settings.soundEnabled) return;
        unlockAudio();
        if (!audioCtx) return;
        try {
          const sampleRate = audioCtx.sampleRate;
          const frameCount = Math.floor(sampleRate * duration);
          const buffer = audioCtx.createBuffer(1, frameCount, sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < frameCount; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.sin((i / frameCount) * Math.PI);
          }
          const src = audioCtx.createBufferSource();
          src.buffer = buffer;
          const filter = audioCtx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.value = filterFreq || 600;
          const gain = audioCtx.createGain();
          gain.gain.value = gainVal || 0.18;
          src.connect(filter);
          filter.connect(gain);
          gain.connect(audioCtx.destination);
          src.start();
        } catch (_) {}
      }

      const SFX = {
        crow: function () {
          playTone(920, 480, 0.16, 'sawtooth', 0.13);
          setTimeout(function () { playTone(860, 420, 0.18, 'sawtooth', 0.11); }, 140);
        },
        hit: function () {
          if (!settings.soundEnabled) return;
          try {
            const clone = sfxHitAudio.cloneNode();
            clone.volume = 0.72;
            clone.play().catch(function () {});
          } catch (_) {
            playTone(180, 55, 0.15, 'square', 0.18);
          }
        },
        weightClang: function () {
          playTone(540, 210, 0.22, 'triangle', 0.18);
          playTone(1080, 820, 0.28, 'sine', 0.12);
        },
        tornado: function () {
          playNoise(1.4, 420, 0.24);
          playTone(220, 390, 0.8, 'sine', 0.08);
        },
        fallScream: function () {
          playTone(760, 150, 0.95, 'sawtooth', 0.14);
          playTone(520, 110, 1.05, 'triangle', 0.12);
        },
        steady: function () {
          playTone(440, 660, 0.15, 'sine', 0.14);
          setTimeout(function () { playTone(660, 880, 0.22, 'sine', 0.15); }, 120);
        },
        save: function () {
          playTone(523, 659, 0.12, 'triangle', 0.14);
          setTimeout(function () { playTone(659, 784, 0.12, 'triangle', 0.14); }, 110);
          setTimeout(function () { playTone(784, 1046, 0.26, 'triangle', 0.16); }, 220);
        },
        levelWin: function () {
          [523, 659, 784, 1046].forEach(function (f, i) {
            setTimeout(function () { playTone(f, f * 1.03, 0.22, 'triangle', 0.16); }, i * 110);
          });
        },
        step: function () {
          playTone(145, 95, 0.05, 'sine', 0.045);
        },
        buddhaOmen: function () {
          // Resonant sacred temple gong + celestial wind descending from the heavens
          playTone(110, 96, 1.25, 'sine', 0.20);
          playTone(220, 214, 1.15, 'triangle', 0.14);
          playTone(330, 322, 0.95, 'sine', 0.10);
          playTone(660, 645, 0.72, 'sine', 0.07);
          playNoise(0.75, 520, 0.16);
        },
        buddhaSlap: function () {
          // Earth-shattering open-palm slap impact + thunderous bass shockwave
          if (settings.soundEnabled) {
            try {
              const clone = sfxHitAudio.cloneNode();
              clone.volume = 1.0;
              clone.play().catch(function () {});
            } catch (_) {}
          }
          playTone(125, 28, 0.58, 'triangle', 0.30);
          playTone(72, 22, 0.70, 'sine', 0.32);
          playNoise(0.52, 340, 0.36);
          setTimeout(function () { playTone(260, 196, 0.85, 'sine', 0.12); }, 90);
        }
      };

      // ================================================================
      // 4. DOM REFERENCES & CANVAS SETUP
      // ================================================================
      const canvas = document.getElementById('gameCanvas');
      const ctx = canvas.getContext('2d');

      const elTriggerBanner = document.getElementById('triggerBanner');
      const elConnDot = document.getElementById('connDot');
      const elConnLabel = document.getElementById('connLabel');
      const elLevelTitle = document.getElementById('levelTitle');
      const elBalanceBar = document.getElementById('balanceBar');
      const elBalanceSafeLeft = document.getElementById('balanceSafeLeft');
      const elBalanceSafeRight = document.getElementById('balanceSafeRight');
      const elBalanceNeedle = document.getElementById('balanceNeedle');
      const elProgressFill = document.getElementById('progressFill');
      const elProgressPct = document.getElementById('progressPct');
      const elActiveEffects = document.getElementById('activeEffectsRow');
      const elToastStack = document.getElementById('toastStack');
      const elFallsCount = document.getElementById('fallsCount');
      const elSavesCount = document.getElementById('savesCount');
      const elCenterBanner = document.getElementById('centerBanner');
      const elBannerTitle = document.getElementById('bannerTitle');
      const elBannerSub = document.getElementById('bannerSub');
      const elHostControls = document.getElementById('hostControlsBar');
      const elQuickTestBar = document.getElementById('quickTestBar');
      const elBtnResetCam = document.getElementById('btnResetCam');
      const elBtnThemeToggle = document.getElementById('btnThemeToggle');
      const elBtnSound = document.getElementById('btnSound');
      const elBtnQuickTest = document.getElementById('btnQuickTest');
      const elBtnSettings = document.getElementById('btnSettings');
      const elSettingsModal = document.getElementById('settingsModal');
      const elRulesContainer = document.getElementById('rulesContainer');

      let W = 360;
      let H = 640;
      let dpr = 1;

      function resizeCanvas() {
        const rect = canvas.parentElement.getBoundingClientRect();
        W = Math.max(240, Math.round(rect.width));
        H = Math.max(400, Math.round(rect.height));
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      window.addEventListener('resize', resizeCanvas);
      resizeCanvas();

      // ================================================================
      // 5. CORE GAME STATE & LEVEL GENERATOR (50 LEVELS)
      // ================================================================
      const input = { a: false, d: false, w: false, s: false };

      const state = {
        level: 1,
        maxLevel: 50,
        falls: 0,
        saves: 0,
        tapProgress: 0,
        ropeLength: 100,
        playerZ: 0,
        checkpointZ: 0,
        islandCheckpointZ: 0,
        speed: 0,
        walkPhase: 0,
        lastStepSide: 0,
        wHoldTime: 0,
        singleStepActive: false,
        singleStepProgress: 0,
        singleStepSide: 0, // 0 = right foot step (frames 0..4), 1 = left foot step (frames 5..9)
        nextStepSide: 0,
        queuedStep: false,
        stepFrameFloat: 0,

        // Balance physics: tilt in [-1.0, +1.0], falls when |tilt| >= 1.0
        tilt: 0,
        tiltVel: 0,

        // Active viewer chaos effects
        leftWeights: [],   // [{ remaining, mass, sender }]
        rightWeights: [],  // [{ remaining, mass, sender }]
        windDir: 0,        // -1 left, +1 right
        windTime: 0,
        windStrength: 0,
        steadyTime: 0,

        // World entities
        birds: [],
        wreckingBalls: [],
        ropeAnchors: [],   // Rock-to-rock / cliff rope anchor points that bend the tightrope path!
        checkpointIslands: [], // Floating volcanic/sacred checkpoint islands along the tightrope!
        beams: [],
        buntings: [],
        feathers: [],
        confetti: [],
        windStreaks: [],
        streetCars: [],

        // Realistic tightrope spring-wave sway & footstep bounce physics
        ropeSagDyn: 0,
        ropeSagVel: 0,
        ropeSwayDyn: 0,
        ropeSwayVel: 0,
        ropeRippleAmp: 0,
        ropeRipplePhase: 0,
        camFollowX: 0,

        // Phase: 'playing' | 'falling' | 'blackout' | 'level_clear'
        phase: 'playing',
        phaseTimer: 0,
        fallY: 0,
        fallX: 0,
        fallVelY: 0,
        fallSpin: 0,
        poleDropY: 0,
        poleDropSpin: 0,
        shakeTime: 0,
        shakeMag: 0,
        hitFlash: 0,
        goldFlash: 0,
        buddhaPalm: null,
        worldTime: 0,

        // Manual swipe 3D camera orbit/pan (swipe left/right & up/down on screen!)
        camYaw: 0,
        camPitch: 0,
        camTargetYaw: 0,
        camTargetPitch: 0,
        walkerScreenX: 180,
        walkerScreenY: 360
      };

      // Deterministic pseudo-random helper per level so every level has a unique zig-zag anchor layout
      function levelRand(seed) {
        const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
        return x - Math.floor(x);
      }

      // Returns base (un-swayed) tightrope X and active span info along the zig-zag anchor beam path
      function getRopeSpanInfo(z) {
        const anchors = state.ropeAnchors;
        if (!anchors || anchors.length < 2) {
          return { baseX: 0, spanT: 0.5, spanIdx: 0, a: { z: 0, x: 0 }, b: { z: 100, x: 0 } };
        }
        if (z <= anchors[0].z) {
          return { baseX: anchors[0].x, spanT: 0, spanIdx: 0, a: anchors[0], b: anchors[1] };
        }
        for (let i = 0; i < anchors.length - 1; i++) {
          const a = anchors[i];
          const b = anchors[i + 1];
          if (z <= b.z || i === anchors.length - 2) {
            const len = Math.max(0.001, b.z - a.z);
            const spanT = Math.max(0, Math.min(1, (z - a.z) / len));
            const baseX = a.x + (b.x - a.x) * spanT;
            return { baseX: baseX, spanT: spanT, spanIdx: i, a: a, b: b };
          }
        }
        const last = anchors[anchors.length - 1];
        return { baseX: last.x, spanT: 1, spanIdx: anchors.length - 2, a: anchors[anchors.length - 2], b: last };
      }

      function getRopeBaseX(z) {
        return getRopeSpanInfo(z).baseX;
      }

      // Computes realistic live 3D (x, y) position of the tightrope at any depth z:
      // Rigidly tied at every jutting building anchor beam (sin(spanT*PI)=0),
      // while realistically swaying sideways, dipping, and rippling under the walker's footsteps!
      function getLiveRopePos(z) {
        const info = getRopeSpanInfo(z);
        const anchorClamp = Math.sin(info.spanT * Math.PI);
        const playerInfo = getRopeSpanInfo(state.playerZ);
        const onActiveSpan = info.spanIdx === playerInfo.spanIdx;
        const nearSpanFactor = onActiveSpan ? 1.0 : (Math.abs(info.spanIdx - playerInfo.spanIdx) === 1 ? 0.28 : 0.0);

        const distFromFeet = Math.abs(z - state.playerZ);
        const footProximity = Math.exp(-Math.pow(distFromFeet * 0.22, 2));

        // Natural heavy rope catenary sag between anchor beams
        const catenaryY = -anchorClamp * 0.16;

        // Travelling wave ripple radiating outward from footsteps along the rope
        const rippleWave = nearSpanFactor * anchorClamp *
          Math.sin(distFromFeet * 1.35 - state.ropeRipplePhase) *
          state.ropeRippleAmp * Math.exp(-distFromFeet * 0.11);

        // Vertical depression & spring bounce under walker's weight/steps
        const dynamicSagY = onActiveSpan
          ? anchorClamp * ((-0.13 + state.ropeSagDyn) * (0.35 + 0.65 * footProximity))
          : 0;

        // Side-to-side dynamic sway from footsteps, balance lean, wind & ambient canyon breeze
        const windAmp = state.windTime > 0 ? (state.windDir * state.windStrength * 0.24) : 0;
        const ambientBreezeX = Math.sin(state.worldTime * 2.3 + info.spanIdx * 1.9 + z * 0.18) * 0.045;
        const dynamicSwayX = anchorClamp * (
          nearSpanFactor * state.ropeSwayDyn * (0.32 + 0.68 * footProximity) +
          windAmp + ambientBreezeX
        );

        return {
          x: info.baseX + dynamicSwayX,
          y: catenaryY + dynamicSagY + rippleWave,
          baseX: info.baseX
        };
      }

      function buildLevel(lvl) {
        state.level = Math.max(1, Math.min(state.maxLevel, lvl));
        state.ropeLength = 95 + state.level * 8;
        state.playerZ = 0;
        state.checkpointZ = 0;
        state.islandCheckpointZ = 0;
        state.speed = 0;
        state.wHoldTime = 0;
        state.singleStepActive = false;
        state.singleStepProgress = 0;
        state.queuedStep = false;
        state.nextStepSide = 0;
        state.stepFrameFloat = 0;
        state.tilt = 0;
        state.tiltVel = 0;
        state.leftWeights = [];
        state.rightWeights = [];
        state.windTime = 0;
        state.windDir = 0;
        state.windStrength = 0;
        state.steadyTime = 0;
        state.birds = [];
        state.feathers = [];
        state.confetti = [];
        state.ropeSagDyn = 0;
        state.ropeSagVel = 0;
        state.ropeSwayDyn = 0;
        state.ropeSwayVel = 0;
        state.ropeRippleAmp = 0;
        state.ropeRipplePhase = 0;
        state.camFollowX = 0;
        state.buddhaPalm = null;
        state.goldFlash = 0;
        state.phase = 'playing';
        state.phaseTimer = 0;

        // Floating volcanic-sacred checkpoint islands along the Lava Hell-to-Heaven route (~34% & ~68%)
        const cp1Z = Math.round(state.ropeLength * 0.34);
        const cp2Z = Math.round(state.ropeLength * 0.68);
        const cp1X = (levelRand(state.level * 17 + 5) - 0.5) * 1.15;
        const cp2X = -cp1X * 0.85;
        state.checkpointIslands = [
          { z: cp1Z, x: cp1X, label: 'CHECKPOINT 1', reached: false, pulse: 0, bobPhase: 0.4 },
          { z: cp2Z, x: cp2X, label: 'CHECKPOINT 2', reached: false, pulse: 0, bobPhase: 2.3 }
        ];

        // Build rock-to-rock / cliff anchor points so the tightrope physically ties from rock to rock
        // and passes directly through the floating checkpoint islands!
        state.ropeAnchors = [
          { z: -1.6, x: 0, side: 0, isAnchorBeam: false, hasBalcony: false, isCheckpointIsland: false }
        ];
        const numAnchors = Math.min(10, 5 + Math.floor(state.level / 6));
        const usableSpan = state.ropeLength - 18;
        const stepZ = usableSpan / (numAnchors + 0.4);
        let prevSide = (state.level % 2 === 0) ? -1 : 1;
        for (let i = 0; i < numAnchors; i++) {
          const r1 = levelRand(state.level * 37 + i * 19 + 3);
          const r2 = levelRand(state.level * 53 + i * 29 + 11);
          const az = 11 + i * stepZ + (r1 - 0.5) * 3.2;
          // Skip rock crag anchors that sit too close to a floating checkpoint island
          if (Math.abs(az - cp1Z) < 4.5 || Math.abs(az - cp2Z) < 4.5) continue;
          const side = (r2 > 0.2) ? -prevSide : prevSide;
          prevSide = side;
          const protrusion = 2.65 + r1 * 2.35;
          const tipX = Math.max(-1.68, Math.min(1.68, side * (4.35 - protrusion)));
          state.ropeAnchors.push({
            z: az,
            x: tipX,
            side: side,
            isAnchorBeam: true,
            hasBalcony: (i % 2 === 0) || r2 > 0.45,
            isCheckpointIsland: false
          });
        }
        // Tie the tightrope directly through each floating checkpoint island's center anchor stone
        for (let c = 0; c < state.checkpointIslands.length; c++) {
          const cp = state.checkpointIslands[c];
          state.ropeAnchors.push({
            z: cp.z,
            x: cp.x,
            side: 0,
            isAnchorBeam: false,
            hasBalcony: false,
            isCheckpointIsland: true
          });
        }
        state.ropeAnchors.push({
          z: state.ropeLength + 1.5,
          x: 0,
          side: 0,
          isAnchorBeam: false,
          hasBalcony: false,
          isCheckpointIsland: false
        });
        state.ropeAnchors.sort((a, b) => a.z - b.z);

        // Build swinging wrecking balls positioned along the mid-spans (keeping clear of floating islands!)
        state.wreckingBalls = [];
        const ballCount = Math.min(9, 2 + Math.floor(state.level / 2));
        for (let i = 0; i < ballCount; i++) {
          let z = 16 + (i + 0.85) * ((state.ropeLength - 26) / (ballCount + 0.4));
          if (Math.abs(z - cp1Z) < 4.5) z += (z >= cp1Z ? 4.6 : -4.6);
          if (Math.abs(z - cp2Z) < 4.5) z += (z >= cp2Z ? 4.6 : -4.6);
          state.wreckingBalls.push({
            z: z,
            phase: i * 1.45,
            speed: 1.55 + Math.min(1.4, state.level * 0.04) + (i % 2) * 0.25,
            amp: 2.15,
            radius: 0.60,
            isExtra: false
          });
        }

        // Keep beams array empty (structural rock/cliff anchors are in state.ropeAnchors!)
        state.beams = [];

        // Ambient ember / atmospheric drift markers along the rope
        state.buntings = [];
        for (let z = 4; z < state.ropeLength + 12; z += 11) {
          state.buntings.push({ z: z, seed: z * 13 });
        }

        updateHudStatic();
      }

      function respawnAtCheckpoint() {
        const useSave = state.saves > 0 && state.checkpointZ > 5;
        const useIslandCheckpoint = !isCliffTheme() && state.islandCheckpointZ > 5;
        if (useSave) {
          state.saves = Math.max(0, state.saves - 1);
          state.playerZ = state.checkpointZ;
          showToast('💾', 'CHECKPOINT SAVE dipakai! Lanjut di ' + Math.round((state.playerZ / state.ropeLength) * 100) + '%');
        } else if (useIslandCheckpoint) {
          state.playerZ = state.islandCheckpointZ;
          showToast('🏝️', 'Lanjut dari Pulau Checkpoint (' + Math.round((state.playerZ / state.ropeLength) * 100) + '%)!');
        } else {
          state.playerZ = 0;
          state.checkpointZ = 0;
          state.islandCheckpointZ = 0;
          for (let i = 0; i < state.checkpointIslands.length; i++) {
            state.checkpointIslands[i].reached = false;
            state.checkpointIslands[i].pulse = 0;
          }
        }
        state.speed = 0;
        state.wHoldTime = 0;
        state.singleStepActive = false;
        state.singleStepProgress = 0;
        state.queuedStep = false;
        state.nextStepSide = 0;
        state.stepFrameFloat = 0;
        state.tilt = 0;
        state.tiltVel = 0;
        state.leftWeights = [];
        state.rightWeights = [];
        state.birds = [];
        state.steadyTime = 1.6; // brief spawn grace stability
        state.ropeSagDyn = 0;
        state.ropeSagVel = 0;
        state.ropeSwayDyn = 0;
        state.ropeSwayVel = 0;
        state.ropeRippleAmp = 0;
        state.camFollowX = getRopeBaseX(state.playerZ) * 0.68;
        state.buddhaPalm = null;
        state.goldFlash = 0;
        state.phase = 'playing';
        state.phaseTimer = 0;
        updateHudStatic();
      }

      function triggerFall(reasonText, opts) {
        if (state.phase !== 'playing') return;
        const isBuddhaSlam = !!(opts && opts.buddhaSlam);
        state.phase = 'falling';
        state.phaseTimer = 0;
        state.falls += 1;
        state.fallY = isBuddhaSlam ? 34 : 0;
        state.fallX = state.tilt * 60;
        state.fallVelY = isBuddhaSlam ? 250 : 40;
        state.fallSpin = (state.tilt >= 0 ? 1 : -1) * (isBuddhaSlam ? 5.6 : 3.8);
        state.poleDropY = isBuddhaSlam ? 10 : -12;
        state.poleDropSpin = -state.fallSpin * 1.4;
        state.shakeTime = isBuddhaSlam ? 0.72 : 0.45;
        state.shakeMag = isBuddhaSlam ? 18 : 10;
        state.hitFlash = isBuddhaSlam ? 0.45 : 0.55;
        SFX.fallScream();
        if (reasonText) showToast(isBuddhaSlam ? '🖐️' : '😱', reasonText);
        updateHudStatic();
      }

      // ================================================================
      // 6. INTERACTIVE CHAOS TRIGGERS (Viewer Gifts / Taps / Chat / Test)
      // ================================================================
      function showToast(emojiOrIcon, message, isImage) {
        const div = document.createElement('div');
        div.className = 'event-toast';
        if (isImage) {
          const img = document.createElement('img');
          img.src = emojiOrIcon;
          div.appendChild(img);
        } else {
          const sp = document.createElement('span');
          sp.textContent = emojiOrIcon;
          div.appendChild(sp);
        }
        const txt = document.createElement('span');
        txt.textContent = message;
        div.appendChild(txt);
        elToastStack.appendChild(div);
        while (elToastStack.children.length > 3) {
          elToastStack.removeChild(elToastStack.firstChild);
        }
        setTimeout(function () {
          if (div.parentNode) div.parentNode.removeChild(div);
        }, 2800);
      }

      function spawnFeathers(cx, cy, count) {
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 65 + Math.random() * 170;
          state.feathers.push({
            x: cx + (Math.random() - 0.5) * 34,
            y: cy + (Math.random() - 0.5) * 26,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 45,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 10,
            life: 0.9 + Math.random() * 0.8,
            maxLife: 1.7,
            size: 6 + Math.random() * 6
          });
        }
      }

      function spawnConfetti() {
        const colors = ['#facc15', '#38bdf8', '#4ade80', '#f472b6', '#fb923c', '#ffffff'];
        for (let i = 0; i < 65; i++) {
          state.confetti.push({
            x: Math.random() * W,
            y: -20 - Math.random() * 140,
            vx: (Math.random() - 0.5) * 110,
            vy: 90 + Math.random() * 180,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 8,
            w: 6 + Math.random() * 5,
            h: 4 + Math.random() * 4,
            color: colors[i % colors.length],
            life: 2.6 + Math.random() * 1.2
          });
        }
      }

      function executeAction(actionKey, senderName, count) {
        const qty = Math.max(1, Math.min(5, count || 1));
        const who = (senderName || 'Penonton').slice(0, 18);
        const rule = settings.rules[actionKey];
        const power = rule ? (rule.power || 1.0) : 1.0;

        if (actionKey === 'bird') {
          const birdCount = Math.min(5, 2 + qty);
          for (let i = 0; i < birdCount; i++) {
            const fromRight = (i % 2 === 0) ? (Math.random() > 0.35) : (Math.random() < 0.35);
            state.birds.push({
              fromRight: fromRight,
              x: fromRight ? W + 70 + i * 55 : -70 - i * 55,
              y: H * (0.28 + Math.random() * 0.24),
              targetX: W * 0.5 + (Math.random() - 0.5) * 32,
              targetY: H * (0.43 + Math.random() * 0.1),
              speed: 340 + Math.random() * 120,
              hit: false,
              flapPhase: Math.random() * 6,
              scale: 0.8 + Math.random() * 0.25,
              power: power,
              exitVy: -90 - Math.random() * 110
            });
          }
          SFX.crow();
          showToast('🦅', who + ' → SERANGAN BURUNG!');
        } else if (actionKey === 'weight_left') {
          for (let i = 0; i < Math.min(2, qty); i++) {
            if (state.leftWeights.length < 4) {
              state.leftWeights.push({
                remaining: 9.5 + power * 2.5,
                mass: 0.36 * power,
                sender: who,
                dropAnim: 1.0
              });
            } else {
              state.leftWeights[0].remaining = 11;
            }
          }
          if (state.phase === 'playing' && state.steadyTime <= 0) {
            const bal = getBalanceMetrics();
            state.tiltVel -= 0.36 * power * bal.dropJoltScale;
          }
          state.shakeTime = 0.22;
          state.shakeMag = 6;
          SFX.weightClang();
          showToast('🏋️', who + ' → +BEBAN KIRI! (Tekan D ➡️)');
        } else if (actionKey === 'weight_right') {
          for (let i = 0; i < Math.min(2, qty); i++) {
            if (state.rightWeights.length < 4) {
              state.rightWeights.push({
                remaining: 9.5 + power * 2.5,
                mass: 0.36 * power,
                sender: who,
                dropAnim: 1.0
              });
            } else {
              state.rightWeights[0].remaining = 11;
            }
          }
          if (state.phase === 'playing' && state.steadyTime <= 0) {
            const bal = getBalanceMetrics();
            state.tiltVel += 0.36 * power * bal.dropJoltScale;
          }
          state.shakeTime = 0.22;
          state.shakeMag = 6;
          SFX.weightClang();
          showToast('🏋️', who + ' → +BEBAN KANAN! (Tekan A ⬅️)');
        } else if (actionKey === 'tornado') {
          const dir = Math.random() < 0.5 ? -1 : 1;
          state.windDir = dir;
          state.windTime = Math.min(12, Math.max(state.windTime, 5.5) + 1.5 * qty);
          state.windStrength = 0.72 * power;
          state.shakeTime = 0.4;
          state.shakeMag = 7;
          for (let i = 0; i < 24; i++) {
            state.windStreaks.push({
              x: Math.random() * W,
              y: Math.random() * H,
              len: 45 + Math.random() * 90,
              spd: 460 + Math.random() * 340,
              alpha: 0.28 + Math.random() * 0.45
            });
          }
          SFX.tornado();
          showToast('🌪️', who + ' → ANGIN TOPAN ' + (dir < 0 ? 'KIRI <<<' : 'KANAN >>>'));
        } else if (actionKey === 'ball') {
          const spawnZ = Math.min(state.ropeLength - 5, state.playerZ + 12 + Math.random() * 5);
          state.wreckingBalls.push({
            z: spawnZ,
            phase: Math.PI * 0.5,
            speed: 2.35 * power,
            amp: 2.4,
            radius: 0.68,
            isExtra: true
          });
          SFX.hit();
          showToast('💣', who + ' → BOLA BESI DI DEPAN! (Tekan S!)');
        } else if (actionKey === 'buddha_palm') {
          if (state.phase !== 'playing') return;
          if (state.buddhaPalm && state.buddhaPalm.active) return;
          state.buddhaPalm = {
            active: true,
            timer: 0,
            sender: who,
            impacted: false,
            fallTriggered: false,
            targetX: state.walkerScreenX || W * 0.5,
            targetY: state.walkerScreenY || H * 0.56,
            shockwaves: [],
            sparks: []
          };
          state.shakeTime = Math.max(state.shakeTime, 0.45);
          state.shakeMag = Math.max(state.shakeMag, 5);
          SFX.buddhaOmen();
          showToast('🖐️', who + ' → TAPAK SUCI BUDDHA DARI LANGIT!');
        } else if (actionKey === 'steady') {
          state.leftWeights = [];
          state.rightWeights = [];
          state.birds = [];
          state.windTime = 0;
          state.windStrength = 0;
          state.steadyTime = Math.max(state.steadyTime, 6.0);
          state.tilt *= 0.25;
          state.tiltVel = 0;
          SFX.steady();
          showToast('🛡️', who + ' → STEADY! Tongkat Stabil 6 dtk');
        } else if (actionKey === 'save') {
          state.saves += qty;
          state.checkpointZ = Math.max(state.checkpointZ, state.playerZ);
          SFX.save();
          updateHudStatic();
          showToast('💾', who + ' → +1 CHECKPOINT SAVE!');
        }
      }

      // ================================================================
      // 7. MATCH INCOMING TIKTOK LIVE EVENTS (Gift / Like / Chat)
      // ================================================================
      function normalizeText(s) {
        return String(s || '').trim().toLowerCase();
      }

      function matchesGiftName(targetRaw, incomingRaw) {
        const target = normalizeText(targetRaw);
        const incoming = normalizeText(incomingRaw);
        if (!target || !incoming) return false;
        if (incoming === target || incoming.indexOf(target) >= 0 || target.indexOf(incoming) >= 0) return true;
        for (let i = 0; i < GIFT_PRESETS.length; i++) {
          const g = GIFT_PRESETS[i];
          const all = [g.name.toLowerCase()].concat(g.aliases);
          const tMatch = all.some(function (a) { return target.indexOf(a) >= 0 || a.indexOf(target) >= 0; });
          const iMatch = all.some(function (a) { return incoming.indexOf(a) >= 0 || a.indexOf(incoming) >= 0; });
          if (tMatch && iMatch) return true;
        }
        return false;
      }

      const recentEventKeys = new Map();
      function isDuplicateEvent(key) {
        const now = Date.now();
        if (recentEventKeys.has(key) && now - recentEventKeys.get(key) < 420) return true;
        recentEventKeys.set(key, now);
        if (recentEventKeys.size > 60) {
          recentEventKeys.forEach(function (ts, k) {
            if (now - ts > 2500) recentEventKeys.delete(k);
          });
        }
        return false;
      }

      function handleIncomingLiveEvent(type, payload) {
        let data = payload;
        if (typeof payload === 'string') {
          try { data = JSON.parse(payload); } catch (_) { data = {}; }
        }
        data = data || {};
        const sender = data.nickname || data.uniqueId || data.username || 'Penonton';

        if (type === 'gift') {
          const giftName = data.giftName || data.name || '';
          const repeatCount = Math.max(1, parseInt(data.repeatCount || data.giftCount || 1, 10) || 1);
          const dedupKey = 'g:' + sender + ':' + giftName + ':' + repeatCount;
          if (isDuplicateEvent(dedupKey)) return;

          // Find matching rule
          let matchedKey = null;
          for (let i = 0; i < ACTION_META.length; i++) {
            const ak = ACTION_META[i].key;
            const rule = settings.rules[ak];
            if (rule && rule.enabled && matchesGiftName(rule.giftName, giftName)) {
              matchedKey = ak;
              break;
            }
          }
          // Fallback: any unmapped gift still triggers fun chaos based on coin value
          if (!matchedKey) {
            const coins = parseInt(data.diamondCount || 1, 10) || 1;
            if (coins >= 200) matchedKey = 'buddha_palm';
            else if (coins >= 50) matchedKey = 'tornado';
            else if (coins >= 10) matchedKey = Math.random() < 0.5 ? 'weight_left' : 'weight_right';
            else matchedKey = 'bird';
          }
          executeAction(matchedKey, sender, repeatCount);
        } else if (type === 'like') {
          const threshold = parseInt(settings.tapThreshold, 10) || 0;
          if (threshold <= 0) return;
          const inc = Math.max(1, parseInt(data.likeCount || data.totalLikes || 1, 10) || 1);
          const stepInc = Math.min(inc, 30);
          state.tapProgress += stepInc;
          if (state.tapProgress >= threshold) {
            state.tapProgress = state.tapProgress % threshold;
            executeAction('bird', sender + ' (Tap-Tap)', 1);
          }
        } else if (type === 'chat' || type === 'comment') {
          if (!settings.chatTriggers) return;
          const txt = normalizeText(data.comment || data.text || '');
          if (!txt) return;
          const dedupKey = 'c:' + sender + ':' + txt;
          if (isDuplicateEvent(dedupKey)) return;
          if (txt === 'kiri' || txt === 'beban kiri') executeAction('weight_left', sender, 1);
          else if (txt === 'kanan' || txt === 'beban kanan') executeAction('weight_right', sender, 1);
          else if (txt === 'burung' || txt === 'gagak') executeAction('bird', sender, 1);
          else if (txt === 'topan' || txt === 'angin') executeAction('tornado', sender, 1);
          else if (txt === 'tapak buddha' || txt === 'tapak budha' || txt === 'tapak suci') executeAction('buddha_palm', sender, 1);
          else if (txt === 'steady' || txt === 'bantu') executeAction('steady', sender, 1);
        }
      }

      // Native Android WebView bridge hook
      window.triggerSocketEvent = function (type, rawData) {
        setConnectionOnline(true, 'LIVE BRIDGE');
        handleIncomingLiveEvent(type, rawData);
      };

      function setConnectionOnline(online, label) {
        if (online) {
          elConnDot.classList.add('online');
          elConnLabel.textContent = label || 'LIVE TERHUBUNG';
        } else {
          elConnDot.classList.remove('online');
          elConnLabel.textContent = label || 'OFFLINE / TEST';
        }
      }

      function initSocketConnection() {
        try {
          const params = new URLSearchParams(window.location.search);
          const room = (params.get('room') || '').replace(/^@/, '').trim();
          const server = (params.get('server') || atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=')).trim();
          if (!room || !server || typeof window.io !== 'function') return;
          const socket = window.io(server, {
            transports: ['websocket', 'polling'],
            reconnection: true
          });
          window.socket = socket;
          socket.on('connect', function () {
            setConnectionOnline(true, '@' + room);
            socket.emit('join-room', room);
            socket.emit('setUniqueId', room, {});
          });
          socket.on('disconnect', function () {
            setConnectionOnline(false, 'RECONNECT...');
          });
          socket.on('gift', function (d) { handleIncomingLiveEvent('gift', d); });
          socket.on('like', function (d) { handleIncomingLiveEvent('like', d); });
          socket.on('chat', function (d) { handleIncomingLiveEvent('chat', d); });
          socket.on('comment', function (d) { handleIncomingLiveEvent('chat', d); });
        } catch (_) {}
      }

      setTimeout(initSocketConnection, 600);

      // ================================================================
      // 8. HOST CONTROLS (Touch Multi-Button + Physical Keyboard A/W/S/D)
      // ================================================================
      const keyBtnMap = {
        a: document.getElementById('btnCtrlA'),
        d: document.getElementById('btnCtrlD'),
        w: document.getElementById('btnCtrlW'),
        s: document.getElementById('btnCtrlS')
      };

      function triggerSingleFootstep() {
        if (state.phase !== 'playing' || input.s) return;
        if (!state.singleStepActive) {
          state.singleStepActive = true;
          state.singleStepProgress = 0;
          state.singleStepSide = state.nextStepSide;
          state.nextStepSide = 1 - state.nextStepSide;
          state.queuedStep = false;
        } else if (state.singleStepProgress >= 0.35) {
          state.queuedStep = true;
        }
      }

      function setKeyState(k, pressed) {
        if (!(k in input)) return;
        const wasPressed = input[k];
        input[k] = pressed;
        const btn = keyBtnMap[k];
        if (btn) {
          if (pressed) btn.classList.add('pressed');
          else btn.classList.remove('pressed');
        }
        if (pressed) {
          unlockAudio();
          if (k === 'w' && !wasPressed) {
            state.wHoldTime = 0;
            triggerSingleFootstep();
          } else if (k === 's') {
            state.singleStepActive = false;
            state.queuedStep = false;
            state.wHoldTime = 0;
          }
        } else if (k === 'w') {
          state.wHoldTime = 0;
        }
      }

      Object.keys(keyBtnMap).forEach(function (k) {
        const btn = keyBtnMap[k];
        btn.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          try { btn.setPointerCapture(e.pointerId); } catch (_) {}
          setKeyState(k, true);
        });
        const release = function (e) {
          e.preventDefault();
          setKeyState(k, false);
        };
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointercancel', release);
        btn.addEventListener('lostpointercapture', function () { setKeyState(k, false); });
      });

      window.addEventListener('keydown', function (e) {
        if (elSettingsModal.classList.contains('open')) return;
        if (e.repeat) return;
        const code = e.code;
        if (code === 'KeyA' || code === 'ArrowLeft') setKeyState('a', true);
        else if (code === 'KeyD' || code === 'ArrowRight') setKeyState('d', true);
        else if (code === 'KeyW' || code === 'ArrowUp') setKeyState('w', true);
        else if (code === 'KeyS' || code === 'ArrowDown') setKeyState('s', true);
      });

      window.addEventListener('keyup', function (e) {
        const code = e.code;
        if (code === 'KeyA' || code === 'ArrowLeft') setKeyState('a', false);
        else if (code === 'KeyD' || code === 'ArrowRight') setKeyState('d', false);
        else if (code === 'KeyW' || code === 'ArrowUp') setKeyState('w', false);
        else if (code === 'KeyS' || code === 'ArrowDown') setKeyState('s', false);
      });

      // Manual Swipe Camera Controls (geser kiri/kanan & atas/bawah langsung di layar!)
      let activeCamPointerId = null;
      let camDragLastX = 0;
      let camDragLastY = 0;
      let camDragMoved = 0;
      let lastCanvasTapTime = 0;

      function resetCameraView() {
        state.camTargetYaw = 0;
        state.camTargetPitch = 0;
      }

      elBtnResetCam.onclick = function () {
        resetCameraView();
      };

      canvas.addEventListener('pointerdown', function (e) {
        if (elSettingsModal.classList.contains('open')) return;
        if (activeCamPointerId !== null) return;
        activeCamPointerId = e.pointerId;
        camDragLastX = e.clientX;
        camDragLastY = e.clientY;
        camDragMoved = 0;
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        unlockAudio();
      });

      canvas.addEventListener('pointermove', function (e) {
        if (e.pointerId !== activeCamPointerId) return;
        const dx = e.clientX - camDragLastX;
        const dy = e.clientY - camDragLastY;
        camDragLastX = e.clientX;
        camDragLastY = e.clientY;
        camDragMoved += Math.hypot(dx, dy);

        // Swipe right pans view left-to-right smoothly; swipe down/up tilts vertical pitch
        const yawSens = 2.6 / Math.max(240, W);
        const pitchSens = 2.2 / Math.max(380, H);
        state.camTargetYaw = Math.max(-1.05, Math.min(1.05, state.camTargetYaw - dx * yawSens));
        state.camTargetPitch = Math.max(-0.78, Math.min(0.88, state.camTargetPitch + dy * pitchSens));
      });

      function endCamPointer(e) {
        if (e.pointerId !== activeCamPointerId) return;
        activeCamPointerId = null;
        if (camDragMoved < 10) {
          const now = Date.now();
          if (now - lastCanvasTapTime < 280) {
            resetCameraView();
            lastCanvasTapTime = 0;
          } else {
            lastCanvasTapTime = now;
          }
        }
      }

      canvas.addEventListener('pointerup', endCamPointer);
      canvas.addEventListener('pointercancel', endCamPointer);
      canvas.addEventListener('lostpointercapture', function () {
        activeCamPointerId = null;
      });

      // ================================================================
      // 9. SETTINGS MODAL & QUICK TEST UI
      // ================================================================
      let openPickerActionKey = null;

      function updateBalanceBarVisual(overrideStrength) {
        if (!elBalanceBar) return;
        const bal = getBalanceMetrics(overrideStrength);
        // Align green safe zone stops 1-to-1 with balance needle coordinate (50 +/- tilt * 44)%
        const safeL = 50 - bal.safeLimit * 44;
        const safeR = 50 + bal.safeLimit * 44;
        const dangerL = 50 - bal.dangerLimit * 44;
        const dangerR = 50 + bal.dangerLimit * 44;
        const warnL = Math.max(0, dangerL - 2);
        const warnR = Math.min(100, dangerR + 2);
        const greenInnerL = Math.min(48, safeL + 3.5);
        const greenInnerR = Math.max(52, safeR - 3.5);

        elBalanceBar.style.background =
          'linear-gradient(90deg, ' +
          '#ef4444 0%, ' +
          '#f97316 ' + warnL.toFixed(1) + '%, ' +
          '#facc15 ' + Math.max(0, safeL - 1.5).toFixed(1) + '%, ' +
          '#22c55e ' + greenInnerL.toFixed(1) + '%, ' +
          '#2dd4bf 50%, ' +
          '#22c55e ' + greenInnerR.toFixed(1) + '%, ' +
          '#facc15 ' + Math.min(100, safeR + 1.5).toFixed(1) + '%, ' +
          '#f97316 ' + warnR.toFixed(1) + '%, ' +
          '#ef4444 100%)';

        if (elBalanceSafeLeft) elBalanceSafeLeft.style.left = safeL.toFixed(1) + '%';
        if (elBalanceSafeRight) elBalanceSafeRight.style.left = safeR.toFixed(1) + '%';
      }

      function updateHudStatic() {
        elLevelTitle.textContent = 'LEVEL ' + state.level + '/' + state.maxLevel;
        elFallsCount.textContent = String(state.falls);
        elSavesCount.textContent = String(state.saves);
        elTriggerBanner.textContent = settings.bannerText || createDefaultSettings().bannerText;
        elBtnSound.textContent = settings.soundEnabled ? '🔊' : '🔇';
        if (elBtnThemeToggle) {
          elBtnThemeToggle.textContent = isCliffTheme() ? '🏔️' : '🔥';
          elBtnThemeToggle.title = isCliffTheme()
            ? 'Tema: Bukit Batu / Tebing (Ketuk untuk Lava Neraka→Surga)'
            : 'Tema: Neraka Menuju Surga (Ketuk untuk Bukit Batu)';
        }
        updateBalanceBarVisual();
        if (settings.showControls) elHostControls.classList.remove('hidden');
        else elHostControls.classList.add('hidden');
      }

      function renderRulesEditor() {
        elRulesContainer.innerHTML = '';
        ACTION_META.forEach(function (meta) {
          const rule = settings.rules[meta.key];
          const card = document.createElement('div');
          card.className = 'trigger-rule-card';

          const head = document.createElement('div');
          head.className = 'rule-head';

          const nameWrap = document.createElement('div');
          nameWrap.className = 'rule-name';
          const iconImg = document.createElement('img');
          iconImg.className = 'rule-gift-icon';
          iconImg.src = rule.icon || 'img/tiktokgift/mawar.png';
          nameWrap.appendChild(iconImg);

          const titleSpan = document.createElement('span');
          titleSpan.textContent = meta.label;
          nameWrap.appendChild(titleSpan);

          const rightWrap = document.createElement('div');
          rightWrap.style.display = 'flex';
          rightWrap.style.alignItems = 'center';
          rightWrap.style.gap = '6px';

          const testBtn = document.createElement('button');
          testBtn.className = 'rule-test-btn';
          testBtn.textContent = '▶ Tes';
          testBtn.onclick = function () {
            elSettingsModal.classList.remove('open');
            executeAction(meta.key, 'Host_Tes', 1);
          };

          const toggle = document.createElement('input');
          toggle.type = 'checkbox';
          toggle.checked = !!rule.enabled;
          toggle.onchange = function () { rule.enabled = toggle.checked; };

          rightWrap.appendChild(testBtn);
          rightWrap.appendChild(toggle);
          head.appendChild(nameWrap);
          head.appendChild(rightWrap);
          card.appendChild(head);

          const desc = document.createElement('div');
          desc.style.fontSize = '9.5px';
          desc.style.color = '#94a3b8';
          desc.textContent = meta.desc;
          card.appendChild(desc);

          const fields = document.createElement('div');
          fields.className = 'rule-fields';

          const giftInp = document.createElement('input');
          giftInp.type = 'text';
          giftInp.className = 'form-input';
          giftInp.value = rule.giftName;
          giftInp.placeholder = 'Nama Gift';
          giftInp.oninput = function () { rule.giftName = giftInp.value; };

          const pickBtn = document.createElement('button');
          pickBtn.className = 'btn-secondary';
          pickBtn.style.height = '30px';
          pickBtn.style.fontSize = '10px';
          pickBtn.style.padding = '0 6px';
          pickBtn.textContent = openPickerActionKey === meta.key ? 'Tutup' : '🎁 Pilih';
          pickBtn.onclick = function () {
            openPickerActionKey = (openPickerActionKey === meta.key) ? null : meta.key;
            renderRulesEditor();
          };

          fields.appendChild(giftInp);
          fields.appendChild(pickBtn);
          card.appendChild(fields);

          if (openPickerActionKey === meta.key) {
            const grid = document.createElement('div');
            grid.className = 'gift-grid';
            GIFT_PRESETS.forEach(function (gp) {
              const opt = document.createElement('button');
              opt.className = 'gift-opt' + (matchesGiftName(rule.giftName, gp.name) ? ' selected' : '');
              const gImg = document.createElement('img');
              gImg.src = gp.icon;
              const gLbl = document.createElement('span');
              gLbl.textContent = gp.name;
              opt.appendChild(gImg);
              opt.appendChild(gLbl);
              opt.onclick = function () {
                rule.giftName = gp.name;
                rule.icon = gp.icon;
                openPickerActionKey = null;
                renderRulesEditor();
              };
              grid.appendChild(opt);
            });
            card.appendChild(grid);
          }

          elRulesContainer.appendChild(card);
        });
      }

      if (elBtnThemeToggle) {
        elBtnThemeToggle.onclick = function () {
          settings.arenaTheme = isCliffTheme() ? 'lava' : 'cliff';
          saveSettings(settings);
          updateHudStatic();
          unlockAudio();
          showToast(
            isCliffTheme() ? '🏔️' : '🔥',
            isCliffTheme() ? 'Tema: Bukit Batu / Tebing' : 'Tema: Neraka Menuju Surga (Lava)'
          );
        };
      }

      elBtnSound.onclick = function () {
        settings.soundEnabled = !settings.soundEnabled;
        saveSettings(settings);
        updateHudStatic();
        if (settings.soundEnabled) unlockAudio();
      };

      elBtnQuickTest.onclick = function () {
        elQuickTestBar.classList.toggle('open');
        elBtnQuickTest.classList.toggle('active', elQuickTestBar.classList.contains('open'));
        unlockAudio();
      };

      elQuickTestBar.querySelectorAll('.qtest-btn').forEach(function (b) {
        b.onclick = function () {
          unlockAudio();
          executeAction(b.getAttribute('data-test'), 'Tes_Penonton', 1);
        };
      });

      elBtnSettings.onclick = function () {
        document.getElementById('cfgLevelInput').value = state.level;
        document.getElementById('cfgArenaTheme').value = isCliffTheme() ? 'cliff' : 'lava';
        document.getElementById('cfgDifficulty').value = settings.difficulty;
        const balStrength = clampBalanceStrength(settings.balanceStrength);
        document.getElementById('cfgBalanceStrength').value = balStrength;
        document.getElementById('lblBalanceStrength').textContent = getBalanceStrengthLabel(balStrength);
        document.getElementById('cfgSens').value = settings.sensitivity;
        document.getElementById('lblSens').textContent = Number(settings.sensitivity).toFixed(1) + 'x';
        document.getElementById('cfgShowControls').checked = !!settings.showControls;
        document.getElementById('cfgChatTriggers').checked = !!settings.chatTriggers;
        document.getElementById('cfgTapThreshold').value = settings.tapThreshold;
        document.getElementById('cfgBannerText').value = settings.bannerText;
        openPickerActionKey = null;
        renderRulesEditor();
        elSettingsModal.classList.add('open');
      };

      document.getElementById('cfgBalanceStrength').oninput = function (e) {
        const val = clampBalanceStrength(e.target.value);
        document.getElementById('lblBalanceStrength').textContent = getBalanceStrengthLabel(val);
        updateBalanceBarVisual(val);
      };

      document.getElementById('cfgSens').oninput = function (e) {
        document.getElementById('lblSens').textContent = Number(e.target.value).toFixed(1) + 'x';
      };

      document.getElementById('btnCloseSettings').onclick = function () {
        updateBalanceBarVisual();
        elSettingsModal.classList.remove('open');
      };

      document.getElementById('btnResetProgress').onclick = function () {
        state.falls = 0;
        state.saves = 0;
        buildLevel(1);
        elSettingsModal.classList.remove('open');
        showToast('🔄', 'Game direset ke Level 1!');
      };

      document.getElementById('btnSaveSettings').onclick = function () {
        const nextLvl = Math.max(1, Math.min(50, parseInt(document.getElementById('cfgLevelInput').value, 10) || state.level));
        settings.arenaTheme = document.getElementById('cfgArenaTheme').value === 'cliff' ? 'cliff' : 'lava';
        settings.difficulty = document.getElementById('cfgDifficulty').value;
        settings.balanceStrength = clampBalanceStrength(document.getElementById('cfgBalanceStrength').value);
        settings.sensitivity = parseFloat(document.getElementById('cfgSens').value) || 1.0;
        settings.showControls = document.getElementById('cfgShowControls').checked;
        settings.chatTriggers = document.getElementById('cfgChatTriggers').checked;
        settings.tapThreshold = Math.max(0, parseInt(document.getElementById('cfgTapThreshold').value, 10) || 0);
        settings.bannerText = document.getElementById('cfgBannerText').value.trim() || createDefaultSettings().bannerText;
        saveSettings(settings);
        if (nextLvl !== state.level) {
          buildLevel(nextLvl);
        } else {
          updateHudStatic();
        }
        elSettingsModal.classList.remove('open');
        showToast('✅', 'Pengaturan tersimpan! Keseimbangan: ' + getBalanceStrengthLabel(settings.balanceStrength));
      };

      // ================================================================
      // 10. SIMULATION UPDATE LOOP (Physics, Obstacles, Chaos Effects)
      // ================================================================
      function getDiffMult() {
        if (settings.difficulty === 'easy') return 0.72;
        if (settings.difficulty === 'hard') return 1.32;
        return 1.0;
      }

      function update(dt) {
        state.worldTime += dt;
        if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
        if (state.hitFlash > 0) state.hitFlash = Math.max(0, state.hitFlash - dt * 1.9);
        if (state.goldFlash > 0) state.goldFlash = Math.max(0, state.goldFlash - dt * 1.85);

        // Update colossal Tapak Suci Buddha open-palm slap sequence (runs seamlessly across playing & falling!)
        if (state.buddhaPalm && state.buddhaPalm.active) {
          const bp = state.buddhaPalm;
          bp.timer += dt;
          if (!bp.impacted && state.phase === 'playing') {
            // Lock onto live walker position right until the slap impacts!
            bp.targetX = state.walkerScreenX || W * 0.5;
            bp.targetY = state.walkerScreenY || H * 0.56;
          }
          // Expanding golden lotus shockwave rings & divine impact sparks
          for (let i = bp.shockwaves.length - 1; i >= 0; i--) {
            const sw = bp.shockwaves[i];
            sw.r += sw.speed * dt;
            sw.alpha = Math.max(0, sw.alpha - dt * sw.fade);
            if (sw.alpha <= 0) bp.shockwaves.splice(i, 1);
          }
          for (let i = bp.sparks.length - 1; i >= 0; i--) {
            const sp = bp.sparks[i];
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            sp.vy += 120 * dt;
            sp.vx *= 0.96;
            sp.life -= dt;
            if (sp.life <= 0) bp.sparks.splice(i, 1);
          }
          // Impact frame: t = 0.72s — giant open palm SLAPS straight down onto the walker!
          if (!bp.impacted && bp.timer >= 0.72) {
            bp.impacted = true;
            SFX.buddhaSlap();
            state.goldFlash = 1.0;
            state.shakeTime = 0.80;
            state.shakeMag = 22;
            state.ropeSagDyn = 1.45;
            state.ropeSagVel = 4.6;
            state.ropeRippleAmp = 0.60;
            state.speed = 0;
            bp.shockwaves.push(
              { r: 22, speed: 560, alpha: 1.0, fade: 1.65, width: 14, color: '#fef08a' },
              { r: 12, speed: 410, alpha: 0.92, fade: 1.35, width: 8, color: '#f59e0b' },
              { r: 6, speed: 290, alpha: 0.85, fade: 1.15, width: 5, color: '#ffffff' }
            );
            for (let k = 0; k < 34; k++) {
              const ang = (k / 34) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
              const spd = 140 + Math.random() * 340;
              bp.sparks.push({
                x: bp.targetX + (Math.random() - 0.5) * 40,
                y: bp.targetY + (Math.random() - 0.5) * 24,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 65,
                size: 3 + Math.random() * 5.5,
                life: 0.55 + Math.random() * 0.55,
                maxLife: 1.1,
                gold: k % 3 !== 0
              });
            }
          }
          // 0.22s crush beat on the rope so viewers see the giant palm flatten the walker, then instant 1-hit fall!
          if (bp.impacted && !bp.fallTriggered && bp.timer >= 0.94) {
            bp.fallTriggered = true;
            if (state.phase === 'playing') {
              state.steadyTime = 0; // Tapak Suci Buddha breaks through all balance & steady shields!
              state.tilt = (Math.random() < 0.5 ? -1 : 1) * 0.95;
              triggerFall('TAPAK SUCI BUDDHA! 1x Hantam Langsung Jatuh (' + bp.sender + ')', { buddhaSlam: true });
            }
          }
          if (bp.timer >= 1.72) {
            state.buddhaPalm = null;
          }
        }

        // Smooth damped camera pan/pitch interpolation from manual swipe
        const camLerp = Math.min(1, dt * 13);
        state.camYaw += (state.camTargetYaw - state.camYaw) * camLerp;
        state.camPitch += (state.camTargetPitch - state.camPitch) * camLerp;
        const isCamOffset = Math.abs(state.camTargetYaw) > 0.05 || Math.abs(state.camTargetPitch) > 0.05;
        elBtnResetCam.classList.toggle('cam-reset-hidden', !isCamOffset);

        // Street traffic moves continuously far below
        for (let i = 0; i < state.streetCars.length; i++) {
          const car = state.streetCars[i];
          car.pos += car.speed * dt;
          if (car.pos > 1.15) car.pos = -0.15;
          if (car.pos < -0.15) car.pos = 1.15;
        }

        // Update particles (feathers & confetti)
        for (let i = state.feathers.length - 1; i >= 0; i--) {
          const f = state.feathers[i];
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          f.vy += 170 * dt;
          f.vx *= 0.985;
          f.rot += f.vrot * dt;
          f.life -= dt;
          if (f.life <= 0) state.feathers.splice(i, 1);
        }

        for (let i = state.confetti.length - 1; i >= 0; i--) {
          const c = state.confetti[i];
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.rot += c.vrot * dt;
          c.life -= dt;
          if (c.life <= 0) state.confetti.splice(i, 1);
        }

        // Update wind streaks
        if (state.windTime > 0) {
          state.windTime = Math.max(0, state.windTime - dt);
          for (let i = 0; i < state.windStreaks.length; i++) {
            const ws = state.windStreaks[i];
            ws.x += state.windDir * ws.spd * dt;
            ws.y += Math.sin(state.worldTime * 8 + i) * 35 * dt;
            if (ws.x > W + 120) ws.x = -120;
            if (ws.x < -120) ws.x = W + 120;
          }
          if (state.windTime <= 0) {
            state.windStrength = 0;
            state.windStreaks = [];
          }
        }

        // Phase transitions
        if (state.phase === 'falling') {
          state.phaseTimer += dt;
          state.fallVelY += 460 * dt;
          state.fallY += state.fallVelY * dt;
          state.fallX += (state.tilt >= 0 ? 1 : -1) * 42 * dt;
          state.poleDropY += state.fallVelY * 0.72 * dt;
          if (state.phaseTimer >= 1.65) {
            state.phase = 'blackout';
            state.phaseTimer = 0;
          }
          return;
        }

        if (state.phase === 'blackout') {
          state.phaseTimer += dt;
          if (state.phaseTimer >= 0.45) {
            respawnAtCheckpoint();
          }
          return;
        }

        if (state.phase === 'level_clear') {
          state.phaseTimer += dt;
          if (state.phaseTimer >= 2.2) {
            elCenterBanner.classList.remove('show');
            const next = state.level < state.maxLevel ? state.level + 1 : 1;
            buildLevel(next);
          }
          return;
        }

        // --- PLAYING PHASE ---
        const diff = getDiffMult();
        const levelScale = 1 + (state.level - 1) * 0.018;

        // Decay steady aura & weights
        if (state.steadyTime > 0) state.steadyTime = Math.max(0, state.steadyTime - dt);

        for (let i = state.leftWeights.length - 1; i >= 0; i--) {
          state.leftWeights[i].remaining -= dt;
          state.leftWeights[i].dropAnim = Math.max(0, state.leftWeights[i].dropAnim - dt * 5);
          if (state.leftWeights[i].remaining <= 0) state.leftWeights.splice(i, 1);
        }
        for (let i = state.rightWeights.length - 1; i >= 0; i--) {
          state.rightWeights[i].remaining -= dt;
          state.rightWeights[i].dropAnim = Math.max(0, state.rightWeights[i].dropAnim - dt * 5);
          if (state.rightWeights[i].remaining <= 0) state.rightWeights.splice(i, 1);
        }

        // Forward movement:
        // - Single tap W = 1 deliberate alternating footstep (right foot -> left foot -> right foot...)
        // - Hold W (>= 0.24s) = smooth continuous walking forward
        // - Press S = immediate stop
        const maxSpeed = 7.4;
        const holdWalkThreshold = 0.24;
        const singleStepDuration = 0.34;
        const singleStepDist = 1.18;

        if (input.s) {
          state.singleStepActive = false;
          state.queuedStep = false;
          state.wHoldTime = 0;
          state.speed = Math.max(0, state.speed - 28 * dt);
          state.playerZ += state.speed * dt;
        } else {
          if (input.w) {
            state.wHoldTime += dt;
          }

          if (input.w && state.wHoldTime >= holdWalkThreshold) {
            // CONTINUOUS WALKING MODE (holding W down!)
            state.singleStepActive = false;
            state.queuedStep = false;
            state.speed = Math.min(maxSpeed, state.speed + 16 * dt);
            state.playerZ += state.speed * dt;
            state.stepFrameFloat = (state.stepFrameFloat + state.speed * dt * 2.15) % 10;
            state.walkPhase = (state.stepFrameFloat / 10) * Math.PI * 2;
            state.nextStepSide = (state.stepFrameFloat >= 3 && state.stepFrameFloat < 8) ? 1 : 0;

            const stepSide = state.stepFrameFloat < 5 ? 1 : -1;
            if (stepSide !== state.lastStepSide) {
              state.lastStepSide = stepSide;
              state.ropeSagVel -= 1.25 + state.speed * 0.14;
              state.ropeSwayVel += stepSide * (0.72 + state.speed * 0.09);
              state.ropeRippleAmp = Math.min(0.11, state.ropeRippleAmp + 0.052);
              SFX.step();
            }
          } else if (state.singleStepActive) {
            // SINGLE-TAP 1-FOOTSTEP MODE:
            // Right foot step (side 0): frames 9->0->1->2->3 (lands flat on Frame 3 tandem right-forward!)
            // Left foot step  (side 1): frames 4->5->6->7->8 (lands flat on Frame 8 tandem left-forward!)
            const prevProg = state.singleStepProgress;
            state.singleStepProgress = Math.min(1, prevProg + dt / singleStepDuration);
            const midProg = (prevProg + state.singleStepProgress) * 0.5;
            const bell = Math.sin(midProg * Math.PI);
            // Smooth forward stride totaling exactly ~singleStepDist over the single footstep
            const stepMove = bell * (Math.PI * 0.5) * singleStepDist * (dt / singleStepDuration);
            state.playerZ += stepMove;
            state.speed = bell * 3.4;
            const startFrame = state.singleStepSide === 0 ? 9 : 4;
            state.stepFrameFloat = (startFrame + state.singleStepProgress * 4.4) % 10;
            state.walkPhase = (state.stepFrameFloat / 10) * Math.PI * 2;

            // Foot plant impact on the yellow tightrope right as the stepping foot lands!
            if (prevProg < 0.62 && state.singleStepProgress >= 0.62) {
              const stepSide = state.singleStepSide === 0 ? 1 : -1;
              state.lastStepSide = stepSide;
              state.ropeSagVel -= 1.35;
              state.ropeSwayVel += stepSide * 0.78;
              state.ropeRippleAmp = Math.min(0.11, state.ropeRippleAmp + 0.052);
              SFX.step();
            }

            if (state.singleStepProgress >= 1) {
              if (state.queuedStep) {
                state.queuedStep = false;
                state.singleStepProgress = 0;
                state.singleStepSide = state.nextStepSide;
                state.nextStepSide = 1 - state.nextStepSide;
              } else {
                state.singleStepActive = false;
                state.singleStepProgress = 0;
                state.speed = 0;
              }
            }
          } else {
            // Coast smoothly to a stop after releasing a continuous hold
            state.speed = Math.max(0, state.speed - 16 * dt);
            state.playerZ += state.speed * dt;
            if (state.speed > 0.18) {
              state.stepFrameFloat = (state.stepFrameFloat + state.speed * dt * 2.15) % 10;
              state.walkPhase = (state.stepFrameFloat / 10) * Math.PI * 2;
              state.nextStepSide = (state.stepFrameFloat >= 3 && state.stepFrameFloat < 8) ? 1 : 0;
            }
          }
        }

        // Update damped spring-wave physics for realistic swaying & bouncing tightrope!
        const walkTransferForce = state.speed > 0.2 ? Math.sin(state.walkPhase) * 0.36 : 0;
        const leanForce = state.tilt * 1.85;
        const windSwayForce = state.windTime > 0 ? state.windDir * state.windStrength * 2.4 : 0;

        // Vertical rope spring (stiff taut cable bounce)
        const sagAccel = -56 * state.ropeSagDyn - 6.8 * state.ropeSagVel;
        state.ropeSagVel += sagAccel * dt;
        state.ropeSagDyn = Math.max(-0.34, Math.min(0.24, state.ropeSagDyn + state.ropeSagVel * dt));

        // Lateral rope spring (realistic pendulum sway under footsteps, lean & wind)
        const swayAccel = -30 * state.ropeSwayDyn - 4.1 * state.ropeSwayVel + walkTransferForce + leanForce + windSwayForce;
        state.ropeSwayVel += swayAccel * dt;
        state.ropeSwayDyn = Math.max(-0.48, Math.min(0.48, state.ropeSwayDyn + state.ropeSwayVel * dt));

        // Travelling wave propagation & decay along the tightrope
        state.ropeRipplePhase += dt * 15.5;
        state.ropeRippleAmp = Math.max(0, state.ropeRippleAmp - dt * 0.085);

        // Smooth camera lateral tracking along the zig-zag tightrope path
        const targetFollowX = getRopeBaseX(state.playerZ) * 0.68;
        state.camFollowX += (targetFollowX - state.camFollowX) * Math.min(1, dt * 4.2);

        // Automatic 50% halfway checkpoint if host has a Save active
        if (state.saves > 0 && state.playerZ > state.checkpointZ + 20) {
          state.checkpointZ = Math.max(state.checkpointZ, state.playerZ - 1);
        }

        // Check Floating Island Checkpoints along the tightrope!
        for (let i = 0; i < state.checkpointIslands.length; i++) {
          const cp = state.checkpointIslands[i];
          if (cp.pulse > 0) cp.pulse = Math.max(0, cp.pulse - dt * 1.4);
          if (!cp.reached && state.playerZ >= cp.z - 0.85) {
            cp.reached = true;
            cp.pulse = 1.0;
            state.islandCheckpointZ = Math.max(state.islandCheckpointZ, cp.z);
            if (!isCliffTheme()) {
              SFX.save();
              showToast('🏝️', cp.label + ' PULAU MELAYANG TERCAPAI!');
            }
          }
        }

        // Balance torque physics (scaled by configurable Kekuatan Keseimbangan!)
        const bal = getBalanceMetrics();
        let leftTorque = 0;
        for (let i = 0; i < state.leftWeights.length; i++) leftTorque += state.leftWeights[i].mass;
        let rightTorque = 0;
        for (let i = 0; i < state.rightWeights.length; i++) rightTorque += state.rightWeights[i].mass;

        const sens = settings.sensitivity || 1.0;
        const hostAccel = 2.75 * sens;
        let accel = 0;

        if (input.a) accel -= hostAccel;
        if (input.d) accel += hostAccel;

        if (state.steadyTime > 0) {
          // Steady helper gently centers the walker
          accel += -state.tilt * 5.2 - state.tiltVel * 3.8;
        } else {
          const absTilt = Math.abs(state.tilt);
          const tiltSign = state.tilt >= 0 ? 1 : -1;

          // Active core balance resistance: strong inside the green safe zone so single weights don't immediately topple the host!
          let coreRestore = 0;
          let gravityPull = 0;
          if (absTilt <= bal.safeLimit) {
            const safeRatio = absTilt / Math.max(0.08, bal.safeLimit);
            const braceFactor = Math.max(0.42, 1.0 - safeRatio * safeRatio * safeRatio * 0.45);
            coreRestore = -state.tilt * bal.coreBrace * braceFactor;
            gravityPull = state.tilt * bal.gravityInside * diff * levelScale;
          } else {
            // Outside the green safe zone: core brace fades while gravity pulls harder toward falling
            const overRatio = Math.min(1, (absTilt - bal.safeLimit) / Math.max(0.08, 1.0 - bal.safeLimit));
            coreRestore = -state.tilt * bal.coreBrace * 0.48 * (1 - overRatio * 0.85);
            gravityPull = tiltSign * (bal.safeLimit * bal.gravityInside + overRatio * (1.45 + absTilt * 0.65)) * diff * levelScale;
          }

          // Natural subtle breeze + walking wobble (attenuated by balance strength)
          const ambientSway = (Math.sin(state.worldTime * 1.75) * 0.22 +
            Math.cos(state.worldTime * 3.1) * 0.12 +
            (state.speed > 0.5 ? Math.sin(state.walkPhase * 1.2) * 0.22 : 0)) * diff * bal.externalResist;

          // Weight plates torque + tornado wind push (cushioned by character balance strength)
          const weightTorque = (rightTorque - leftTorque) * 1.18 * diff * bal.externalResist;
          const windPush = state.windTime > 0 ? (state.windDir * state.windStrength * 1.28 * diff * bal.externalResist) : 0;

          accel += coreRestore + gravityPull + ambientSway + weightTorque + windPush;
        }

        // Extra stance damping when holding S (Berhenti) and higher damping for stronger balance
        const damping = input.s ? bal.dampingStop : bal.dampingWalk;
        state.tiltVel += accel * dt;
        state.tiltVel *= Math.max(0, 1 - damping * dt);
        state.tiltVel = Math.max(-3.6, Math.min(3.6, state.tiltVel));
        state.tilt += state.tiltVel * dt;

        // Update swooping Attacking Crows
        for (let i = state.birds.length - 1; i >= 0; i--) {
          const b = state.birds[i];
          b.flapPhase += dt * 19;
          if (!b.hit) {
            const tx = state.walkerScreenX;
            const ty = state.walkerScreenY;
            const dx = tx - b.x;
            const dy = ty - b.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 28) {
              b.hit = true;
              const hitDir = b.fromRight ? -1 : 1;
              if (state.steadyTime <= 0) {
                state.tiltVel += hitDir * (0.64 + Math.random() * 0.26) * b.power * diff * bal.externalResist;
                state.tilt += hitDir * 0.07 * b.power * bal.externalResist;
                // Crow strike visibly jolts the tightrope sideways & downward!
                state.ropeSwayVel += hitDir * 2.2 * b.power;
                state.ropeSagVel -= 1.4 * b.power;
                state.ropeRippleAmp = Math.min(0.13, state.ropeRippleAmp + 0.08);
              }
              state.shakeTime = 0.24;
              state.shakeMag = 7;
              state.hitFlash = 0.3;
              spawnFeathers(tx, ty, 10);
              SFX.hit();
            } else {
              b.x += (dx / dist) * b.speed * dt;
              b.y += (dy / dist) * b.speed * dt;
            }
          } else {
            b.x += (b.fromRight ? -1 : 1) * (b.speed * 1.25) * dt;
            b.y += b.exitVy * dt;
            if (b.x < -140 || b.x > W + 140 || b.y < -120) {
              state.birds.splice(i, 1);
            }
          }
        }

        // Check Swinging Wrecking Ball collisions (centered around the zig-zag tightrope path at ball.z!)
        if (state.playerZ > 4 && state.playerZ < state.ropeLength - 2) {
          const liveWalkerRope = getLiveRopePos(state.playerZ);
          for (let i = 0; i < state.wreckingBalls.length; i++) {
            const ball = state.wreckingBalls[i];
            const dz = Math.abs(ball.z - state.playerZ);
            if (dz < 1.15) {
              const ropeCenterAtBall = getRopeBaseX(ball.z);
              const swingX = ropeCenterAtBall + Math.sin(state.worldTime * ball.speed + ball.phase) * ball.amp;
              const playerBodyX = liveWalkerRope.x + state.tilt * 0.65;
              if (Math.abs(swingX - playerBodyX) < 0.72) {
                if (state.steadyTime > 0) {
                  state.shakeTime = 0.16;
                  state.shakeMag = 4;
                } else {
                  const pushDir = swingX >= playerBodyX ? -1 : 1;
                  state.tilt = pushDir * 1.05;
                  triggerFall('💥 TERTABRAK BOLA BESI!');
                  return;
                }
              }
            }
          }
        }

        // Fall check when balance exceeds danger limits!
        if (Math.abs(state.tilt) >= 1.0) {
          triggerFall(state.tilt < 0 ? '😱 JATUH KE KIRI!' : '😱 JATUH KE KANAN!');
          return;
        }

        // Check Level Finish!
        if (state.playerZ >= state.ropeLength) {
          state.playerZ = state.ropeLength;
          state.phase = 'level_clear';
          state.phaseTimer = 0;
          state.tilt = 0;
          state.tiltVel = 0;
          spawnConfetti();
          SFX.levelWin();
          elBannerTitle.textContent = '🎉 LEVEL ' + state.level + ' SELESAI!';
          elBannerSub.textContent = state.level < state.maxLevel
            ? 'Menuju LEVEL ' + (state.level + 1) + '/' + state.maxLevel + '...'
            : 'JUARA 50/50 TALI EKSTREM!';
          elCenterBanner.classList.add('show');
        }

        updateDynamicHud();
      }

      let lastEffectsHtml = '';
      function updateDynamicHud() {
        // Needle position: 6% to 94% aligned with dynamic green/yellow/red balance zones
        const bal = getBalanceMetrics();
        const clamped = Math.max(-1, Math.min(1, state.tilt));
        const pct = 50 + clamped * 44;
        elBalanceNeedle.style.left = pct.toFixed(1) + '%';
        const absT = Math.abs(clamped);
        elBalanceNeedle.classList.toggle('danger', absT >= bal.dangerLimit);
        elBalanceNeedle.classList.toggle('warn', absT >= bal.safeLimit && absT < bal.dangerLimit);

        const prog = Math.max(0, Math.min(100, Math.round((state.playerZ / state.ropeLength) * 100)));
        elProgressFill.style.width = prog + '%';
        elProgressPct.textContent = prog + '%';

        // Active effects chips
        const chips = [];
        if (state.buddhaPalm && state.buddhaPalm.active) {
          chips.push('<span class="effect-chip buddha">🖐️ TAPAK SUCI BUDDHA!</span>');
        }
        if (state.steadyTime > 0) {
          chips.push('<span class="effect-chip steady">🛡️ STEADY ' + state.steadyTime.toFixed(1) + 'd</span>');
        }
        if (state.windTime > 0) {
          const arrow = state.windDir < 0 ? '<<< KIRI' : 'KANAN >>>';
          chips.push('<span class="effect-chip wind">🌪️ TOPAN ' + arrow + ' ' + state.windTime.toFixed(1) + 'd</span>');
        }
        if (state.leftWeights.length > 0) {
          chips.push('<span class="effect-chip weight">🏋️ BEBAN KIRI ×' + state.leftWeights.length + '</span>');
        }
        if (state.rightWeights.length > 0) {
          chips.push('<span class="effect-chip weight">🏋️ BEBAN KANAN ×' + state.rightWeights.length + '</span>');
        }
        if (settings.tapThreshold > 0 && state.tapProgress > 0) {
          chips.push('<span class="effect-chip tap">❤️ TAP ' + state.tapProgress + '/' + settings.tapThreshold + '</span>');
        }
        const nextHtml = chips.join('');
        if (nextHtml !== lastEffectsHtml) {
          lastEffectsHtml = nextHtml;
          elActiveEffects.innerHTML = nextHtml;
        }
      }

      // ================================================================
      // 11. 3D PERSPECTIVE RENDERER (Skyscraper Canyon, Rope, Walker, Chaos)
      // ================================================================
      let activeCamX = 0;
      let activeCamY = 1.95;

      function project3D(wx, wy, wz, camZ, vpX, vpY) {
        const dz = wz - camZ;
        if (dz <= 0.25) return null;
        const fov = W * 0.92;
        const s = fov / dz;
        return {
          x: vpX + (wx - activeCamX) * s,
          y: vpY - (wy - activeCamY) * s,
          s: s,
          dz: dz
        };
      }

      function drawWalkingCliffBackdrop(camZ, vpX, vpY) {
        const pitchShiftY = (vpY - H * 0.40) * 0.85;
        const yawShiftX = (vpX - W * 0.5) * 0.72;
        const prog = Math.max(0, Math.min(1, state.playerZ / Math.max(1, state.ropeLength)));

        // 1. Pale bright misty Himalayan / Zhangjiajie overcast mountain sky base
        const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
        skyGrad.addColorStop(0, '#d5e4ed');
        skyGrad.addColorStop(0.45, '#e6eff5');
        skyGrad.addColorStop(0.75, '#f0f5f8');
        skyGrad.addColorStop(1, '#e4edf2');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, W, H);

        // 2. Full-bleed generated misty karst mountain valley backdrop with generous overscan (zero exposed edges on pan/zoom!)
        const zoomGrow = 1.08 + prog * 0.20;
        ctx.save();
        ctx.translate(W * 0.5 + yawShiftX * 0.42, vpY + pitchShiftY * 0.22);
        ctx.scale(zoomGrow, zoomGrow);
        ctx.translate(-W * 0.5, -H * 0.40);

        if (assets.ready.cliffValley) {
          const img = assets.cliffValley;
          const imgAspect = img.width / Math.max(1, img.height);
          let drawW = W * 1.44;
          let drawH = drawW / imgAspect;
          if (drawH < H * 1.42) {
            drawH = H * 1.42;
            drawW = drawH * imgAspect;
          }
          const dx = (W - drawW) * 0.5;
          const dy = (H - drawH) * 0.44;
          ctx.drawImage(img, dx, dy, drawW, drawH);
        }

        // 3. Soft sunlit atmospheric valley haze smoothing the distant horizon
        const mistBand = ctx.createLinearGradient(0, H * 0.30, 0, H * 0.85);
        mistBand.addColorStop(0, 'rgba(236, 245, 250, 0)');
        mistBand.addColorStop(0.48, 'rgba(241, 247, 251, 0.24)');
        mistBand.addColorStop(1, 'rgba(244, 249, 252, 0.46)');
        ctx.fillStyle = mistBand;
        ctx.fillRect(-W * 0.4, H * 0.30, W * 1.8, H * 0.70);

        ctx.restore();
      }

      function drawWalkingSkyAndCityBackdrop(camZ, vpX, vpY) {
        if (isCliffTheme()) {
          drawWalkingCliffBackdrop(camZ, vpX, vpY);
          return;
        }
        // 🔥 NERAKA MENUJU SURGA (LAVA ABYSS BELOW → RADIANT HEAVEN ABOVE)
        const pitchShiftY = (vpY - H * 0.40) * 0.9;
        const yawShiftX = (vpX - W * 0.5) * 0.72;
        const prog = Math.max(0, Math.min(1, state.playerZ / Math.max(1, state.ropeLength)));

        // 1. Rich Hell-to-Heaven vertical gradient fallback
        const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
        skyGrad.addColorStop(0, '#fff7d6');
        skyGrad.addColorStop(0.28, '#fde68a');
        skyGrad.addColorStop(0.50, '#ea580c');
        skyGrad.addColorStop(0.74, '#7c2d12');
        skyGrad.addColorStop(1, '#1c0a05');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, W, H);

        // 2. Full-bleed epic Lava-to-Heaven portrait artwork with subtle progress zoom toward Heaven!
        const zoomGrow = 1.04 + prog * 0.22;
        ctx.save();
        ctx.translate(W * 0.5 + yawShiftX * 0.38, vpY);
        ctx.scale(zoomGrow, zoomGrow);
        ctx.translate(-W * 0.5, -H * 0.40);

        if (assets.ready.lavaHeavenBg) {
          const img = assets.lavaHeavenBg;
          const imgAspect = img.width / Math.max(1, img.height);
          const screenAspect = W / Math.max(1, H);
          let drawW, drawH;
          if (screenAspect > imgAspect) {
            drawW = W * 1.18;
            drawH = drawW / imgAspect;
          } else {
            drawH = H * 1.18;
            drawW = drawH * imgAspect;
          }
          const dx = (W - drawW) * 0.5;
          const dy = (H - drawH) * 0.44 + pitchShiftY * 0.24 - prog * H * 0.04;
          ctx.drawImage(img, dx, dy, drawW, drawH);
        }

        // 3. Animated radiant golden Heaven sunbeams shining down from upper center (intensifies as you approach Pintu Surga!)
        const rayCx = W * 0.5;
        const rayCy = H * 0.04;
        const rayStrength = 0.20 + prog * 0.22;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let r = 0; r < 6; r++) {
          const angle = -0.58 + r * 0.23 + Math.sin(state.worldTime * 0.45 + r) * 0.04;
          const len = H * 0.72;
          const spread = W * (0.09 + (r % 2) * 0.04);
          const gx = rayCx + Math.sin(angle) * len;
          const gy = rayCy + Math.cos(angle) * len;
          const rg = ctx.createLinearGradient(rayCx, rayCy, gx, gy);
          rg.addColorStop(0, 'rgba(255, 251, 214, ' + (rayStrength * 0.95).toFixed(2) + ')');
          rg.addColorStop(0.55, 'rgba(253, 224, 71, ' + (rayStrength * 0.35).toFixed(2) + ')');
          rg.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.moveTo(rayCx - spread * 0.22, rayCy);
          ctx.lineTo(rayCx + spread * 0.22, rayCy);
          ctx.lineTo(gx + spread, gy);
          ctx.lineTo(gx - spread, gy);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        ctx.restore();
      }

      function drawCliffCanyonPillars(camZ, vpX, vpY) {
        // Towering flanking sandstone karst rock spires that plunge INFINITELY down past the bottom of the screen
        // into one seamless, unified drifting mountain cloud sea (zero boxy edges or cut-off bottoms!)
        const pitchShiftY = (vpY - H * 0.40) * 0.85;
        const yawShiftX = (vpX - W * 0.5) * 0.72;
        const spacing = 16;
        const firstIdx = Math.max(-1, Math.floor((camZ + 2) / spacing));
        const lastIdx = Math.floor((camZ + 76) / spacing);

        for (let idx = lastIdx; idx >= firstIdx; idx--) {
          const baseZ = idx * spacing + 7;
          for (let s = 0; s < 2; s++) {
            const side = s === 0 ? -1 : 1;
            const zJitter = ((idx * 37 + s * 19) % 5) - 2;
            const pz = baseZ + zJitter;
            const dz = pz - camZ;
            if (dz < 2.2 || dz > 76) continue;

            // Wide airy gorge framing left & right flanks with tall dramatic karst rock towers
            const latOffset = 5.9 + ((Math.abs(idx * 13 + s * 7)) % 3) * 0.95;
            const summitY = 2.4 + ((Math.abs(idx * 11 + s * 5)) % 4) * 1.15;
            const pTop = project3D(side * latOffset, summitY, pz, camZ, vpX, vpY);
            if (!pTop) continue;

            const pillarW = Math.max(30, pTop.s * (3.2 + (Math.abs(idx) % 2) * 0.6));
            const img = assets.cliffPillar;
            const pillarH = assets.ready.cliffPillar
              ? pillarW * (img.height / Math.max(1, img.width))
              : pillarW * 2.45;
            // Atmospheric depth fade so distant spires blend organically into the misty valley backdrop
            const distAlpha = Math.max(0.24, Math.min(0.95, 1 - (dz / 84) * 0.72));

            ctx.save();
            ctx.globalAlpha = distAlpha;
            if (assets.ready.cliffPillar) {
              // 1. Draw the pine-crowned summit + upper rock head at exact natural aspect ratio (top 44%)
              const splitRatio = 0.44;
              const topDstH = pillarH * splitRatio;
              const targetBotY = Math.max(pTop.y + pillarH, H + 80);
              const shaftDstH = Math.max(pillarH * (1 - splitRatio), targetBotY - (pTop.y + topDstH) + 8);
              ctx.save();
              ctx.translate(pTop.x, pTop.y);
              if (side > 0) ctx.scale(-1, 1);

              // Seamless single-piece vertical sandstone shaft plunging all the way below the screen!
              const shaftSrcY = Math.floor(img.height * (splitRatio - 0.04));
              const shaftSrcH = Math.floor(img.height * (0.96 - (splitRatio - 0.04)));
              ctx.drawImage(
                img,
                0, shaftSrcY, img.width, shaftSrcH,
                -pillarW * 0.5, topDstH - 6, pillarW, shaftDstH + 6
              );

              // Pine-crowned summit seamlessly overlapping the top of the shaft
              ctx.drawImage(
                img,
                0, 0, img.width, Math.floor(img.height * splitRatio),
                -pillarW * 0.5, 0, pillarW, topDstH
              );
              ctx.restore();
            } else {
              ctx.fillStyle = '#8b6343';
              ctx.fillRect(pTop.x - pillarW * 0.45, pTop.y, pillarW * 0.9, Math.max(pillarH, H - pTop.y + 60));
            }
            ctx.restore();
          }
        }

        // UNIFIED FULL-WIDTH VALLEY SEA OF CLOUDS & MIST (drapes smoothly across the entire lower gorge with ZERO rectangular seams!)
        ctx.save();
        const valleyFog = ctx.createLinearGradient(0, H * 0.54, 0, H + 20);
        valleyFog.addColorStop(0, 'rgba(238, 245, 250, 0)');
        valleyFog.addColorStop(0.55, 'rgba(238, 245, 250, 0.38)');
        valleyFog.addColorStop(1, 'rgba(244, 249, 252, 0.86)');
        ctx.fillStyle = valleyFog;
        ctx.fillRect(0, H * 0.54, W, H * 0.48);

        for (let c = 0; c < 8; c++) {
          const speed = 6 + (c % 3) * 3.5;
          const wrapW = W + 280;
          const cx = ((c * 139 + state.worldTime * speed * (c % 2 === 0 ? 1 : -0.65)) % wrapW + wrapW) % wrapW - 140 + yawShiftX * 0.32;
          const cy = H * (0.68 + (c % 4) * 0.085) + pitchShiftY * 0.25;
          const rx = W * (0.32 + (c % 3) * 0.11);
          const ry = H * (0.075 + (c % 2) * 0.032);
          const cloudGrad = ctx.createRadialGradient(cx, cy, rx * 0.05, cx, cy, rx);
          cloudGrad.addColorStop(0, 'rgba(255, 255, 255, 0.56)');
          cloudGrad.addColorStop(0.55, 'rgba(241, 247, 251, 0.26)');
          cloudGrad.addColorStop(1, 'rgba(241, 247, 251, 0)');
          ctx.fillStyle = cloudGrad;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      function drawLavaVolcanicCrags(camZ, vpX, vpY) {
        // Towering volcanic obsidian & magma-veined rock crag spires flanking the burning chasm,
        // plunging seamlessly past H + 80 right into a unified glowing molten lava mist!
        const spacing = 16;
        const firstIdx = Math.max(-1, Math.floor((camZ + 2) / spacing));
        const lastIdx = Math.floor((camZ + 76) / spacing);

        for (let idx = lastIdx; idx >= firstIdx; idx--) {
          const baseZ = idx * spacing + 7;
          for (let s = 0; s < 2; s++) {
            const side = s === 0 ? -1 : 1;
            const zJitter = ((idx * 37 + s * 19) % 5) - 2;
            const pz = baseZ + zJitter;
            const dz = pz - camZ;
            if (dz < 2.2 || dz > 76) continue;

            const latOffset = 5.6 + ((Math.abs(idx * 13 + s * 7)) % 3) * 0.9;
            const summitY = 2.0 + ((Math.abs(idx * 11 + s * 5)) % 4) * 1.1;
            const pTop = project3D(side * latOffset, summitY, pz, camZ, vpX, vpY);
            if (!pTop) continue;

            const pillarW = Math.max(28, pTop.s * (2.9 + (Math.abs(idx) % 2) * 0.55));
            const img = assets.lavaCrag;
            const pillarH = assets.ready.lavaCrag
              ? pillarW * (img.height / Math.max(1, img.width))
              : pillarW * 2.55;
            const distAlpha = Math.max(0.28, Math.min(0.96, 1 - (dz / 84) * 0.68));

            ctx.save();
            ctx.globalAlpha = distAlpha;
            if (assets.ready.lavaCrag) {
              const splitRatio = 0.42;
              const topDstH = pillarH * splitRatio;
              const targetBotY = Math.max(pTop.y + pillarH, H + 80);
              const shaftDstH = Math.max(pillarH * (1 - splitRatio), targetBotY - (pTop.y + topDstH) + 8);
              ctx.save();
              ctx.translate(pTop.x, pTop.y);
              if (side > 0) ctx.scale(-1, 1);

              // Continuous vertical volcanic rock shaft extending seamlessly past bottom of screen
              const shaftSrcY = Math.floor(img.height * (splitRatio - 0.04));
              const shaftSrcH = Math.floor(img.height * (0.96 - (splitRatio - 0.04)));
              ctx.drawImage(
                img,
                0, shaftSrcY, img.width, shaftSrcH,
                -pillarW * 0.5, topDstH - 6, pillarW, shaftDstH + 6
              );
              // Jagged volcanic summit overlapping seamlessly
              ctx.drawImage(
                img,
                0, 0, img.width, Math.floor(img.height * splitRatio),
                -pillarW * 0.5, 0, pillarW, topDstH
              );
              ctx.restore();
            } else {
              ctx.fillStyle = '#291511';
              ctx.fillRect(pTop.x - pillarW * 0.45, pTop.y, pillarW * 0.9, Math.max(pillarH, H - pTop.y + 60));
            }
            ctx.restore();
          }
        }

        // UNIFIED LOWER MOLTEN MAGMA GLOW & PULSING HEAT HAZE (zero rectangular edges!)
        ctx.save();
        const pulse = 0.5 + 0.5 * Math.sin(state.worldTime * 2.6);
        const magmaGlow = ctx.createLinearGradient(0, H * 0.62, 0, H + 15);
        magmaGlow.addColorStop(0, 'rgba(234, 88, 12, 0)');
        magmaGlow.addColorStop(0.55, 'rgba(234, 88, 12, ' + (0.20 + pulse * 0.08).toFixed(2) + ')');
        magmaGlow.addColorStop(0.86, 'rgba(249, 115, 22, ' + (0.42 + pulse * 0.10).toFixed(2) + ')');
        magmaGlow.addColorStop(1, 'rgba(253, 224, 71, ' + (0.50 + pulse * 0.12).toFixed(2) + ')');
        ctx.fillStyle = magmaGlow;
        ctx.fillRect(0, H * 0.62, W, H * 0.42);
        ctx.restore();
      }

      function drawSkyscraperWalls(camZ, vpX, vpY) {
        if (isCliffTheme()) {
          drawCliffCanyonPillars(camZ, vpX, vpY);
          return;
        }
        drawLavaVolcanicCrags(camZ, vpX, vpY);
      }

      function drawCliffPlatform(platformZ, isFinish, camZ, vpX, vpY) {
        const pCenter = project3D(0, -0.14, platformZ, camZ, vpX, vpY);
        if (!pCenter || pCenter.dz > 140) return;

        ctx.save();
        if (!isFinish) {
          // Near Start Cliff Plateau (organic curved grassy cliff hilltop + natural rocky rim — NO rigid straight box!)
          if (pCenter.dz < 9.5) {
            const deckTop = pCenter.y - pCenter.s * 0.34;
            if (deckTop < H + 40) {
              // Natural curved hilltop rim sloping organically downward on both flanks
              const rimPath = function (yOff) {
                ctx.beginPath();
                ctx.moveTo(-20, deckTop + yOff + 26);
                ctx.quadraticCurveTo(pCenter.x - W * 0.24, deckTop + yOff - 8, pCenter.x, deckTop + yOff);
                ctx.quadraticCurveTo(pCenter.x + W * 0.24, deckTop + yOff - 6, W + 20, deckTop + yOff + 28);
                ctx.lineTo(W + 20, H + 40);
                ctx.lineTo(-20, H + 40);
                ctx.closePath();
              };

              // Craggy sandstone rim just peeking along the curved cliff lip
              rimPath(-5);
              ctx.fillStyle = '#735032';
              ctx.fill();

              // Lush mossy green grass hill surface
              rimPath(0);
              const grassGrad = ctx.createLinearGradient(0, deckTop - 8, 0, H);
              grassGrad.addColorStop(0, '#699e32');
              grassGrad.addColorStop(0.28, '#4f7d22');
              grassGrad.addColorStop(1, '#2b4713');
              ctx.fillStyle = grassGrad;
              ctx.fill();
            }
          }

          // Rustic wooden rope-tie stake anchored into the grassy launch cliff
          const stakeW = Math.max(8, pCenter.s * 0.34);
          const stakeH = Math.max(14, pCenter.s * 0.65);
          ctx.fillStyle = '#5c3a21';
          ctx.strokeStyle = '#29170b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(pCenter.x - stakeW * 0.5, pCenter.y - stakeH * 0.55, stakeW, stakeH, 3);
          ctx.fill();
          ctx.stroke();

          // Coiled hemp rope knot around the wooden stake
          ctx.strokeStyle = '#eab308';
          ctx.lineWidth = Math.max(2.5, stakeW * 0.24);
          ctx.beginPath();
          ctx.moveTo(pCenter.x - stakeW * 0.62, pCenter.y - stakeH * 0.1);
          ctx.lineTo(pCenter.x + stakeW * 0.62, pCenter.y - stakeH * 0.1);
          ctx.stroke();
        } else {
          // HERO DESTINATION ROCKY CLIFF PLATEAU ("Bukit Batu" towering all the way down past H + 60 into the valley fog!)
          const platW = Math.max(76, Math.min(W * 1.45, pCenter.s * 8.4));
          const img = assets.cliffPlatform;
          const aspect = assets.ready.cliffPlatform
            ? (img.height / Math.max(1, img.width))
            : 1.08;
          const platH = platW * aspect;
          // Align the grassy top plateau surface right at pCenter.y (top ~25.5% of cliff_platform.png is trees + green grass deck!)
          const imgX = pCenter.x - platW * 0.5;
          const imgY = pCenter.y - platH * 0.255;

          if (assets.ready.cliffPlatform) {
            // 1. Seamless single-piece towering vertical sandstone cliff column plunging ALL THE WAY BELOW H + 80!
            // Zero visible bottom cut edge, zero repeating horizontal seams!
            const splitRatio = 0.52;
            const topDstH = platH * splitRatio;
            const targetBotY = Math.max(imgY + platH, H + 80);
            const shaftDstH = Math.max(platH * (1 - splitRatio), targetBotY - (imgY + topDstH) + 8);
            const shaftSrcY = Math.floor(img.height * (splitRatio - 0.04));
            const shaftSrcH = Math.floor(img.height * (0.96 - (splitRatio - 0.04)));

            ctx.drawImage(
              img,
              0, shaftSrcY, img.width, shaftSrcH,
              imgX, imgY + topDstH - 6, platW, shaftDstH + 6
            );

            // 2. Grassy pine-topped plateau summit at exact natural aspect ratio seamlessly capping the cliff!
            ctx.drawImage(
              img,
              0, 0, img.width, Math.floor(img.height * splitRatio),
              imgX, imgY, platW, topDstH
            );
          } else {
            ctx.fillStyle = '#8b5e3c';
            ctx.fillRect(imgX + platW * 0.1, pCenter.y, platW * 0.8, Math.max(platH, H - pCenter.y + 60));
            ctx.fillStyle = '#4d7c0f';
            ctx.beginPath();
            ctx.ellipse(pCenter.x, pCenter.y, platW * 0.44, platH * 0.1, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          // Smooth full-width drifting cloud wisps softly veiling the deep lower canyon base of the mountain!
          const deepMistStart = Math.max(pCenter.y + platH * 0.42, H * 0.64);
          if (deepMistStart < H + 10) {
            const deepMist = ctx.createLinearGradient(0, deepMistStart, 0, H + 10);
            deepMist.addColorStop(0, 'rgba(241, 247, 251, 0)');
            deepMist.addColorStop(0.6, 'rgba(241, 247, 251, 0.34)');
            deepMist.addColorStop(1, 'rgba(244, 249, 252, 0.72)');
            ctx.fillStyle = deepMist;
            ctx.fillRect(0, deepMistStart, W, H - deepMistStart + 20);
          }

          // RUSTIC WOODEN TIMBER FINISH ARCHWAY ON TOP OF THE GRASSY CLIFF (matching video!)
          const archW = platW * 0.34;
          const archH = platW * 0.26;
          const archBaseY = pCenter.y - platH * 0.035;
          const postW = Math.max(2.6, archW * 0.095);
          const leftPostX = pCenter.x - archW * 0.5;
          const rightPostX = pCenter.x + archW * 0.5;
          const topBeamY = archBaseY - archH;

          // Subtle ground shadow under archway
          ctx.fillStyle = 'rgba(15, 23, 12, 0.32)';
          ctx.beginPath();
          ctx.ellipse(pCenter.x, archBaseY + 2, archW * 0.62, Math.max(2.5, archH * 0.09), 0, 0, Math.PI * 2);
          ctx.fill();

          // Left & Right wooden timber posts + top crossbeam
          ctx.fillStyle = '#6b4226';
          ctx.strokeStyle = '#2e1a0d';
          ctx.lineWidth = Math.max(1, postW * 0.22);
          ctx.fillRect(leftPostX - postW * 0.5, topBeamY, postW, archH);
          ctx.strokeRect(leftPostX - postW * 0.5, topBeamY, postW, archH);
          ctx.fillRect(rightPostX - postW * 0.5, topBeamY, postW, archH);
          ctx.strokeRect(rightPostX - postW * 0.5, topBeamY, postW, archH);

          // Overhanging top wooden lintel beam
          const beamOver = postW * 1.45;
          ctx.fillStyle = '#7c4d2b';
          ctx.fillRect(leftPostX - beamOver, topBeamY - postW * 0.45, archW + beamOver * 2, postW * 1.05);
          ctx.strokeRect(leftPostX - beamOver, topBeamY - postW * 0.45, archW + beamOver * 2, postW * 1.05);

          // COLORFUL TIBETAN PRAYER FLAGS strung across archway & down to side cliff stakes!
          const prayerColors = ['#ef4444', '#facc15', '#2563eb', '#22c55e', '#f8fafc'];
          const drawFlagSpan = function (x0, y0, x1, y1, sag, count, seedOffset) {
            const mx = (x0 + x1) * 0.5;
            const my = (y0 + y1) * 0.5 + sag;
            ctx.strokeStyle = 'rgba(30, 20, 12, 0.85)';
            ctx.lineWidth = Math.max(1, postW * 0.18);
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.quadraticCurveTo(mx, my, x1, y1);
            ctx.stroke();

            for (let f = 1; f < count; f++) {
              const t = f / count;
              const mt = 1 - t;
              const fx = mt * mt * x0 + 2 * mt * t * mx + t * t * x1;
              const fy = mt * mt * y0 + 2 * mt * t * my + t * t * y1;
              const fw = Math.max(2.6, archW * 0.115);
              const fh = Math.max(3.6, archH * 0.20);
              const flutter = Math.sin(state.worldTime * 5.6 + f * 0.9 + seedOffset) * fw * 0.28;
              ctx.fillStyle = prayerColors[(f + seedOffset) % prayerColors.length];
              ctx.beginPath();
              ctx.moveTo(fx - fw * 0.48, fy);
              ctx.lineTo(fx + fw * 0.48, fy);
              ctx.lineTo(fx + fw * 0.44 + flutter, fy + fh);
              ctx.lineTo(fx - fw * 0.46 + flutter, fy + fh * 0.94);
              ctx.closePath();
              ctx.fill();
            }
          };

          // Archway top prayer flags + left & right guy-line prayer flag strings
          drawFlagSpan(leftPostX, topBeamY + postW * 0.65, rightPostX, topBeamY + postW * 0.65, archH * 0.14, 7, 0);
          drawFlagSpan(leftPostX - archW * 0.68, archBaseY - archH * 0.15, leftPostX, topBeamY + postW * 0.4, archH * 0.1, 5, 2);
          drawFlagSpan(rightPostX, topBeamY + postW * 0.4, rightPostX + archW * 0.68, archBaseY - archH * 0.15, archH * 0.1, 5, 4);

          // Front wooden rope-tie anchor stake at cliff edge
          const fStakeW = Math.max(3.5, postW * 0.85);
          const fStakeH = Math.max(6, archH * 0.24);
          ctx.fillStyle = '#5c3a21';
          ctx.fillRect(pCenter.x - fStakeW * 0.5, pCenter.y - fStakeH * 0.55, fStakeW, fStakeH);
          ctx.strokeStyle = '#29170b';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(pCenter.x - fStakeW * 0.5, pCenter.y - fStakeH * 0.55, fStakeW, fStakeH);

          // Crisp rustic wooden LEVEL sign above the archway!
          if (platW > 74) {
            const signFont = Math.max(9, Math.min(20, Math.round(platW * 0.088)));
            ctx.font = '900 ' + signFont + 'px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fef08a';
            ctx.strokeStyle = '#29170b';
            ctx.lineWidth = 3;
            const label = '🏁 LV ' + state.level;
            ctx.strokeText(label, pCenter.x, topBeamY - postW * 1.1);
            ctx.fillText(label, pCenter.x, topBeamY - postW * 1.1);
          }
        }
        ctx.restore();
      }

      function drawLavaCheckpointIslands(camZ, vpX, vpY, onlyBehindPlayer) {
        if (isCliffTheme()) return;
        for (let i = state.checkpointIslands.length - 1; i >= 0; i--) {
          const cp = state.checkpointIslands[i];
          const isBehind = cp.z < state.playerZ;
          if (onlyBehindPlayer !== isBehind) continue;
          const dz = cp.z - camZ;
          if (dz < 0.75 || dz > 115) continue;

          // Gentle mystical levitation bobbing of the floating checkpoint island!
          const bobY = Math.sin(state.worldTime * 1.9 + cp.bobPhase) * 0.08;
          const pCenter = project3D(cp.x, -0.06 + bobY, cp.z, camZ, vpX, vpY);
          if (!pCenter) continue;

          const islandW = Math.max(36, pCenter.s * 3.85);
          const img = assets.lavaIsland;
          const islandH = assets.ready.lavaIsland
            ? islandW * (img.height / Math.max(1, img.width))
            : islandW * 0.78;

          ctx.save();
          // Warm golden celestial aura underneath & around the floating island
          const auraR = islandW * (cp.reached ? 0.78 : 0.62);
          const aura = ctx.createRadialGradient(
            pCenter.x, pCenter.y - islandH * 0.05, auraR * 0.08,
            pCenter.x, pCenter.y - islandH * 0.05, auraR
          );
          if (cp.reached) {
            aura.addColorStop(0, 'rgba(254, 249, 195, 0.62)');
            aura.addColorStop(0.5, 'rgba(250, 204, 21, 0.28)');
            aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
          } else {
            aura.addColorStop(0, 'rgba(251, 146, 60, 0.42)');
            aura.addColorStop(0.55, 'rgba(234, 88, 12, 0.16)');
            aura.addColorStop(1, 'rgba(234, 88, 12, 0)');
          }
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(pCenter.x, pCenter.y - islandH * 0.05, auraR, 0, Math.PI * 2);
          ctx.fill();

          // Draw floating volcanic rock island sprite aligned so flat rocky deck meets the tightrope!
          if (assets.ready.lavaIsland) {
            ctx.drawImage(
              img,
              pCenter.x - islandW * 0.5,
              pCenter.y - islandH * 0.18,
              islandW,
              islandH
            );
          } else {
            ctx.fillStyle = '#292524';
            ctx.beginPath();
            ctx.ellipse(pCenter.x, pCenter.y, islandW * 0.48, islandH * 0.22, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          // Twin mini golden Heaven Checkpoint Arch Pillars framing the tightrope across the floating island!
          const gateHalfW = islandW * 0.28;
          const gateH = Math.max(18, pCenter.s * 1.65);
          const pillarW = Math.max(3, gateHalfW * 0.18);
          const baseY = pCenter.y - islandH * 0.02;

          // Subtle glowing celestial checkpoint arch halo
          ctx.strokeStyle = cp.reached ? '#fef08a' : 'rgba(253, 224, 71, 0.85)';
          ctx.lineWidth = Math.max(2, pillarW * 0.72);
          ctx.shadowColor = cp.reached ? '#fde047' : '#f59e0b';
          ctx.shadowBlur = cp.reached ? 16 : 8;
          ctx.beginPath();
          ctx.moveTo(pCenter.x - gateHalfW, baseY);
          ctx.lineTo(pCenter.x - gateHalfW, baseY - gateH * 0.72);
          ctx.arc(pCenter.x, baseY - gateH * 0.72, gateHalfW, Math.PI, 0, false);
          ctx.lineTo(pCenter.x + gateHalfW, baseY);
          ctx.stroke();

          // Inner warm sunlight veil inside the checkpoint arch
          const veilGrad = ctx.createLinearGradient(0, baseY - gateH, 0, baseY);
          veilGrad.addColorStop(0, cp.reached ? 'rgba(254, 249, 195, 0.42)' : 'rgba(253, 224, 71, 0.22)');
          veilGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = veilGrad;
          ctx.beginPath();
          ctx.moveTo(pCenter.x - gateHalfW, baseY);
          ctx.lineTo(pCenter.x - gateHalfW, baseY - gateH * 0.72);
          ctx.arc(pCenter.x, baseY - gateH * 0.72, gateHalfW, Math.PI, 0, false);
          ctx.lineTo(pCenter.x + gateHalfW, baseY);
          ctx.closePath();
          ctx.fill();
          ctx.shadowBlur = 0;

          // Stone anchor boulder tying the rope cleanly on the floating island
          const stoneR = Math.max(4, pCenter.s * 0.16);
          ctx.fillStyle = '#44403c';
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(pCenter.x, pCenter.y + 1, stoneR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Floating checkpoint label above arch
          if (pCenter.s > 6.5) {
            ctx.font = '900 ' + Math.max(9, Math.min(14, Math.round(pCenter.s * 0.34))) + 'px sans-serif';
            ctx.textAlign = 'center';
            const lbl = cp.reached ? '✨ ' + cp.label + ' ✓' : '🏝️ ' + cp.label;
            ctx.strokeStyle = '#1c0a05';
            ctx.lineWidth = 3;
            ctx.strokeText(lbl, pCenter.x, baseY - gateH - 6);
            ctx.fillStyle = cp.reached ? '#fef08a' : '#fde68a';
            ctx.fillText(lbl, pCenter.x, baseY - gateH - 6);
          }

          ctx.restore();
        }
      }

      function drawLavaPlatform(platformZ, isFinish, camZ, vpX, vpY) {
        const pCenter = project3D(0, -0.10, platformZ, camZ, vpX, vpY);
        if (!pCenter || pCenter.dz > 145) return;

        ctx.save();
        if (!isFinish) {
          // START FLOATING VOLCANIC ROCK ISLAND right under the walker's starting tightrope tie!
          const bobY = Math.sin(state.worldTime * 1.5) * 0.04;
          const pStart = project3D(0, -0.12 + bobY, platformZ, camZ, vpX, vpY);
          if (pStart && pStart.dz < 14) {
            const islandW = Math.max(W * 0.96, pStart.s * 5.2);
            const img = assets.lavaIsland;
            const islandH = assets.ready.lavaIsland
              ? islandW * (img.height / Math.max(1, img.width))
              : islandW * 0.72;
            if (assets.ready.lavaIsland) {
              ctx.drawImage(
                img,
                pStart.x - islandW * 0.5,
                pStart.y - islandH * 0.22,
                islandW,
                islandH
              );
            } else {
              ctx.fillStyle = '#292524';
              ctx.beginPath();
              ctx.ellipse(pStart.x, pStart.y + 18, islandW * 0.45, 42, 0, 0, Math.PI * 2);
              ctx.fill();
            }

            // Volcanic rock tie boulder at exact rope start anchor
            const rockW = Math.max(20, pStart.s * 0.62);
            const rockH = Math.max(14, pStart.s * 0.42);
            ctx.fillStyle = '#1c1917';
            ctx.strokeStyle = '#f97316';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(pStart.x - rockW * 0.5, pStart.y - rockH * 0.55, rockW, rockH, 6);
            ctx.fill();
            ctx.stroke();
          }
        } else {
          // ✨ FINISH DESTINATION: GRAND FLOATING GATE OF HEAVEN ("PINTU SURGA") ✨
          const bobY = Math.sin(state.worldTime * 1.35) * 0.10;
          const pGate = project3D(0, -0.05 + bobY, platformZ, camZ, vpX, vpY);
          if (!pGate) { ctx.restore(); return; }

          // Scale generously so Pintu Surga is a grand iconic beacon visible even from the very start!
          const gateW = Math.max(76, Math.min(W * 0.94, pGate.s * 6.8));
          const img = assets.heavenGate;
          const gateH = assets.ready.heavenGate
            ? gateW * (img.height / Math.max(1, img.width))
            : gateW * 1.32;

          // 1. Rotating golden divine halo & radiant heavenly light behind Pintu Surga!
          const haloCx = pGate.x;
          const haloCy = pGate.y - gateH * 0.36;
          const haloR = gateW * 0.88;
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          const haloGrad = ctx.createRadialGradient(haloCx, haloCy, haloR * 0.08, haloCx, haloCy, haloR);
          haloGrad.addColorStop(0, 'rgba(255, 253, 232, 0.92)');
          haloGrad.addColorStop(0.42, 'rgba(253, 224, 71, 0.46)');
          haloGrad.addColorStop(0.76, 'rgba(251, 191, 36, 0.14)');
          haloGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = haloGrad;
          ctx.beginPath();
          ctx.arc(haloCx, haloCy, haloR, 0, Math.PI * 2);
          ctx.fill();

          // Subtle rotating celestial sunburst beams behind the golden gate
          ctx.translate(haloCx, haloCy);
          ctx.rotate(state.worldTime * 0.18);
          for (let b = 0; b < 10; b++) {
            const a = (b / 10) * Math.PI * 2;
            ctx.fillStyle = 'rgba(255, 251, 214, 0.14)';
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, haloR * 1.05, a - 0.09, a + 0.09);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          // 2. Draw the majestic Golden Gate of Heaven floating sanctuary island!
          // Position so the marble stairs bottom aligns smoothly where the tightrope arrives!
          if (assets.ready.heavenGate) {
            ctx.drawImage(
              img,
              pGate.x - gateW * 0.5,
              pGate.y - gateH * 0.68,
              gateW,
              gateH
            );
          } else {
            ctx.fillStyle = '#fef3c7';
            ctx.beginPath();
            ctx.arc(pGate.x, pGate.y - gateH * 0.35, gateW * 0.38, Math.PI, 0);
            ctx.fill();
          }

          // 3. Soft glowing "✨ PINTU SURGA ✨" title floating above the golden arch!
          if (gateW > 64) {
            ctx.font = '900 ' + Math.max(11, Math.min(18, Math.round(gateW * 0.11))) + 'px sans-serif';
            ctx.textAlign = 'center';
            const titleY = pGate.y - gateH * 0.72;
            ctx.strokeStyle = 'rgba(69, 26, 3, 0.88)';
            ctx.lineWidth = 3.5;
            ctx.strokeText('✨ PINTU SURGA ✨', pGate.x, titleY);
            ctx.fillStyle = '#fef9c3';
            ctx.fillText('✨ PINTU SURGA ✨', pGate.x, titleY);
          }
        }
        ctx.restore();
      }

      function drawPlatform(platformZ, isFinish, camZ, vpX, vpY) {
        if (isCliffTheme()) {
          drawCliffPlatform(platformZ, isFinish, camZ, vpX, vpY);
          return;
        }
        drawLavaPlatform(platformZ, isFinish, camZ, vpX, vpY);
      }

      function drawCliffPrayerFlags(camZ, vpX, vpY) {
        // Colorful Himalayan / Tibetan rectangular prayer flag strings fluttering high across the rocky cliff gorge!
        const flagColors = ['#ef4444', '#facc15', '#2563eb', '#22c55e', '#f8fafc'];
        for (let i = state.buntings.length - 1; i >= 0; i--) {
          const b = state.buntings[i];
          const dz = b.z - camZ;
          if (dz < 2.2 || dz > 66) continue;
          const pL = project3D(-5.4, 3.8, b.z, camZ, vpX, vpY);
          const pR = project3D(5.4, 3.8, b.z, camZ, vpX, vpY);
          if (!pL || !pR) continue;

          ctx.save();
          const alpha = Math.max(0.25, Math.min(0.95, 1 - (dz / 74) * 0.65));
          ctx.globalAlpha = alpha;
          const midX = (pL.x + pR.x) * 0.5;
          const sagY = (pL.y + pR.y) * 0.5 + pL.s * 0.78;
          ctx.strokeStyle = 'rgba(41, 28, 18, 0.78)';
          ctx.lineWidth = Math.max(1.1, pL.s * 0.032);
          ctx.beginPath();
          ctx.moveTo(pL.x, pL.y);
          ctx.quadraticCurveTo(midX, sagY, pR.x, pR.y);
          ctx.stroke();

          const count = 11;
          for (let f = 1; f < count; f++) {
            const t = f / count;
            const mt = 1 - t;
            const fx = mt * mt * pL.x + 2 * mt * t * midX + t * t * pR.x;
            const fy = mt * mt * pL.y + 2 * mt * t * sagY + t * t * pR.y;
            const fw = pL.s * 0.34;
            const fh = pL.s * 0.48;
            const windWave = Math.sin(state.worldTime * 5.2 + f * 0.75 + i) * fw * 0.24;
            ctx.fillStyle = flagColors[(f + i) % flagColors.length];
            ctx.beginPath();
            ctx.moveTo(fx - fw * 0.46, fy);
            ctx.lineTo(fx + fw * 0.46, fy);
            ctx.lineTo(fx + fw * 0.42 + windWave, fy + fh);
            ctx.lineTo(fx - fw * 0.44 + windWave, fy + fh * 0.94);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
      }

      function drawLavaHeavenAtmosphere(camZ, vpX, vpY) {
        // Rising fiery magma embers from the burning abyss below + luminous golden heaven motes above!
        ctx.save();
        for (let i = 0; i < 24; i++) {
          const seed = i * 97.3;
          const isHeavenMote = i % 3 === 0;
          const speedY = isHeavenMote ? (14 + (i % 4) * 5) : (32 + (i % 5) * 12);
          const rawY = ((seed * 13 - state.worldTime * speedY) % (H * 0.92) + H * 0.92) % (H * 0.92);
          const py = isHeavenMote ? rawY * 0.62 : (H * 0.25 + rawY * 0.78);
          const drift = Math.sin(state.worldTime * (1.2 + (i % 3) * 0.5) + seed) * 24;
          const px = ((seed * 41) % W) + drift;
          const rad = isHeavenMote ? (1.8 + (i % 3) * 0.9) : (1.5 + (i % 3) * 0.8);
          const alpha = 0.35 + 0.55 * Math.abs(Math.sin(state.worldTime * 3.1 + i));

          if (isHeavenMote) {
            ctx.fillStyle = 'rgba(254, 249, 195, ' + alpha.toFixed(2) + ')';
            ctx.shadowColor = '#fde047';
            ctx.shadowBlur = 8;
          } else {
            ctx.fillStyle = i % 2 === 0
              ? 'rgba(251, 146, 60, ' + alpha.toFixed(2) + ')'
              : 'rgba(253, 224, 71, ' + (alpha * 0.9).toFixed(2) + ')';
            ctx.shadowColor = '#ea580c';
            ctx.shadowBlur = 7;
          }
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      function drawBuntingsAndCrane(camZ, vpX, vpY) {
        if (isCliffTheme()) {
          drawCliffPrayerFlags(camZ, vpX, vpY);
          return;
        }
        drawLavaHeavenAtmosphere(camZ, vpX, vpY);
      }

      function drawFallingCliffAbyssScene() {
        // EXCLUSIVE VERTIGO PLUNGE INTO THE MISTY MOUNTAIN GORGE (Bukit Batu / Tebing theme!)
        const t = Math.max(0, Math.min(1, state.phaseTimer / 1.65));

        // 1. Deep swirling luminous sea of white clouds & canyon fog far below
        const gorgeGrad = ctx.createLinearGradient(0, 0, 0, H);
        gorgeGrad.addColorStop(0, '#c8dce6');
        gorgeGrad.addColorStop(0.35, '#dceaf1');
        gorgeGrad.addColorStop(0.75, '#f1f6f9');
        gorgeGrad.addColorStop(1, '#ffffff');
        ctx.fillStyle = gorgeGrad;
        ctx.fillRect(0, 0, W, H);

        // Animated billowing cloud layers rushing upward as the walker plummets!
        for (let c = 0; c < 9; c++) {
          const cx = W * (0.2 + ((c * 0.23) % 0.65));
          const cy = H * (0.25 + ((c * 0.14 - t * 0.22 + 1) % 0.78));
          const rx = W * (0.24 + (c % 3) * 0.08);
          const ry = H * (0.08 + (c % 2) * 0.03);
          const cg = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
          cg.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
          cg.addColorStop(0.55, 'rgba(226, 238, 245, 0.45)');
          cg.addColorStop(1, 'rgba(226, 238, 245, 0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // 2. Plunging rugged brown-ochre sandstone cliff walls on LEFT & RIGHT sides!
        const drawPlungeCliffWall = function (isRight) {
          ctx.save();
          ctx.beginPath();
          if (!isRight) {
            ctx.moveTo(0, 0);
            ctx.lineTo(W * 0.28, 0);
            ctx.lineTo(W * 0.21, H * 0.35);
            ctx.lineTo(W * 0.26, H * 0.68);
            ctx.lineTo(W * 0.16, H + 10);
            ctx.lineTo(0, H + 10);
          } else {
            ctx.moveTo(W, 0);
            ctx.lineTo(W * 0.70, 0);
            ctx.lineTo(W * 0.76, H * 0.32);
            ctx.lineTo(W * 0.69, H * 0.65);
            ctx.lineTo(W * 0.78, H + 10);
            ctx.lineTo(W, H + 10);
          }
          ctx.closePath();
          ctx.clip();

          const wx = isRight ? W * 0.62 : 0;
          const ww = W * 0.42;
          if (assets.ready.cliffRock) {
            const scrollY = -(t * H * 0.28) % H;
            ctx.drawImage(assets.cliffRock, wx, scrollY, ww, H * 1.1);
            ctx.drawImage(assets.cliffRock, wx, scrollY + H * 1.05, ww, H * 1.1);
          } else {
            ctx.fillStyle = '#7c5536';
            ctx.fillRect(wx, 0, ww, H);
          }

          const cliffMist = ctx.createLinearGradient(0, H * 0.52, 0, H);
          cliffMist.addColorStop(0, 'rgba(241, 247, 250, 0)');
          cliffMist.addColorStop(1, 'rgba(248, 251, 254, 0.78)');
          ctx.fillStyle = cliffMist;
          ctx.fillRect(wx, H * 0.52, ww, H * 0.48);
          ctx.restore();
        };
        drawPlungeCliffWall(false);
        drawPlungeCliffWall(true);

        // 3. Stretched golden-yellow tightrope high overhead
        ctx.save();
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 13;
        ctx.beginPath();
        ctx.moveTo(W * 0.78, -10);
        ctx.lineTo(W * 0.54, H + 20);
        ctx.stroke();

        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(W * 0.78, -10);
        ctx.lineTo(W * 0.54, H + 20);
        ctx.stroke();

        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 12]);
        ctx.beginPath();
        ctx.moveTo(W * 0.78, -10);
        ctx.lineTo(W * 0.54, H + 20);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // 4. Detached silver balance pole + walker plummeting into the misty cloud sea!
        const shrink = Math.max(0.20, 1 - t * 0.74);
        const baseSize = W * 0.42;
        const fx = W * 0.48 + (state.tilt >= 0 ? 16 : -16) + state.fallX * 0.14;
        const fy = H * 0.27 + t * H * 0.54;

        ctx.save();
        ctx.translate(fx + (state.tilt >= 0 ? -34 : 34) * shrink, fy - 54 * shrink);
        ctx.rotate(state.phaseTimer * state.poleDropSpin * 0.75);
        ctx.scale(shrink * 0.92, shrink * 0.92);
        drawBalancePoleAndWeights(W * 0.72, 0);
        ctx.restore();

        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(Math.PI * 0.12 + state.phaseTimer * state.fallSpin * 0.85);
        ctx.scale(shrink, shrink);
        if (assets.ready.walkerFall) {
          const fallSz = baseSize * 1.18;
          ctx.drawImage(assets.walkerFall, -fallSz * 0.5, -fallSz * 0.5, fallSz, fallSz);
        } else if (assets.ready.walker) {
          ctx.drawImage(assets.walker, -baseSize * 0.5, -baseSize * 0.5, baseSize, baseSize);
        }
        ctx.restore();

        // Soft cloud fade enveloping the walker near the bottom of the plunge
        const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.25, W * 0.5, H * 0.5, H * 0.65);
        vig.addColorStop(0, 'rgba(255,255,255,0)');
        vig.addColorStop(1, 'rgba(215,232,242,0.45)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      }

      function drawFallingAbyssScene() {
        if (isCliffTheme()) {
          drawFallingCliffAbyssScene();
          return;
        }
        // 🔥 VERTIGO PLUNGE INTO THE BOILING MOLTEN MAGMA & LAVA CHASM!
        const t = Math.max(0, Math.min(1, state.phaseTimer / 1.65));

        // 1. Boiling molten lava ocean far below
        const lavaBg = ctx.createLinearGradient(0, 0, 0, H);
        lavaBg.addColorStop(0, '#450a0a');
        lavaBg.addColorStop(0.35, '#9a3412');
        lavaBg.addColorStop(0.72, '#ea580c');
        lavaBg.addColorStop(1, '#facc15');
        ctx.fillStyle = lavaBg;
        ctx.fillRect(0, 0, W, H);

        // Glowing flowing magma veins & boiling pools below
        ctx.save();
        for (let r = 0; r < 8; r++) {
          const rx = W * (0.22 + ((r * 0.17) % 0.58));
          const ry = H * (((r * 0.16 + state.worldTime * 0.12) % 0.92) + 0.06);
          const rad = W * (0.14 + (r % 3) * 0.06);
          const pool = ctx.createRadialGradient(rx, ry, rad * 0.08, rx, ry, rad);
          pool.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
          pool.addColorStop(0.45, 'rgba(249, 115, 22, 0.52)');
          pool.addColorStop(1, 'rgba(154, 52, 18, 0)');
          ctx.fillStyle = pool;
          ctx.beginPath();
          ctx.ellipse(rx, ry, rad, rad * 0.62, r * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 2. Jagged plunging obsidian cliff walls on left & right flanks
        if (assets.ready.lavaCrag) {
          ctx.save();
          ctx.drawImage(assets.lavaCrag, -W * 0.16, -20, W * 0.44, H + 50);
          ctx.translate(W, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(assets.lavaCrag, -W * 0.16, -20, W * 0.44, H + 50);
          ctx.restore();
        } else {
          ctx.fillStyle = '#1c0a05';
          ctx.fillRect(0, 0, W * 0.22, H);
          ctx.fillRect(W * 0.78, 0, W * 0.22, H);
        }

        // 3. Golden tightrope high above as the walker plummets away from it
        ctx.save();
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(W * 0.78, -10);
        ctx.lineTo(W * 0.56, H + 20);
        ctx.stroke();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(W * 0.78, -10);
        ctx.lineTo(W * 0.56, H + 20);
        ctx.stroke();
        ctx.restore();

        // 4. Walker & detached balance pole plummeting down toward the boiling lava!
        const shrink = Math.max(0.20, 1 - t * 0.74);
        const baseSize = W * 0.42;
        const fx = W * 0.50 + (state.tilt >= 0 ? 16 : -16) + state.fallX * 0.14;
        const fy = H * 0.27 + t * H * 0.54;

        ctx.save();
        ctx.translate(fx + (state.tilt >= 0 ? -34 : 34) * shrink, fy - 54 * shrink);
        ctx.rotate(state.phaseTimer * state.poleDropSpin * 0.75);
        ctx.scale(shrink * 0.92, shrink * 0.92);
        drawBalancePoleAndWeights(W * 0.72, 0);
        ctx.restore();

        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(Math.PI * 0.12 + state.phaseTimer * state.fallSpin * 0.85);
        ctx.scale(shrink, shrink);
        if (assets.ready.walkerFall) {
          const fallSz = baseSize * 1.18;
          ctx.drawImage(assets.walkerFall, -fallSz * 0.5, -fallSz * 0.5, fallSz, fallSz);
        } else if (assets.ready.walker) {
          ctx.drawImage(assets.walker, -baseSize * 0.5, -baseSize * 0.5, baseSize, baseSize);
        }
        ctx.restore();

        // Fiery heat haze & sparks rushing upward
        for (let s = 0; s < 16; s++) {
          const sx = W * (0.18 + ((s * 0.19) % 0.64));
          const sy = H * (((1 - t * 1.4 + s * 0.13) % 1 + 1) % 1);
          ctx.fillStyle = s % 2 === 0 ? '#fef08a' : '#fb923c';
          ctx.beginPath();
          ctx.arc(sx, sy, 2.4 + (s % 3), 0, Math.PI * 2);
          ctx.fill();
        }

        const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.22, W * 0.5, H * 0.5, H * 0.68);
        vig.addColorStop(0, 'rgba(234,88,12,0)');
        vig.addColorStop(1, 'rgba(69,10,10,0.52)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      }

      function drawAnchorBeams(camZ, vpX, vpY, onlyBehindPlayer) {
        // Draw variable-length yellow-black striped anchor beams (tiang) protruding from the buildings!
        // The yellow tightrope is physically tied to the tip of each beam, bending the walkway left & right!
        const wallHalfX = 4.35;
        for (let i = state.ropeAnchors.length - 1; i >= 0; i--) {
          const a = state.ropeAnchors[i];
          if (!a.isAnchorBeam) continue;
          const isBehind = a.z < state.playerZ;
          if (onlyBehindPlayer !== isBehind) continue;
          if (a.z <= camZ + 0.45 || a.z > camZ + 72) continue;

          const wallX = a.side * wallHalfX;
          const pWall = project3D(wallX, 0.0, a.z, camZ, vpX, vpY);
          const pTip = project3D(a.x, 0.0, a.z, camZ, vpX, vpY);
          const pBraceWall = project3D(wallX, -1.25, a.z, camZ, vpX, vpY);
          const pBraceMid = project3D(wallX - a.side * Math.min(1.5, Math.abs(wallX - a.x) * 0.55), -0.08, a.z, camZ, vpX, vpY);
          if (!pWall || !pTip) continue;

          const bh = Math.max(5.5, Math.min(26, pTip.s * 0.24));
          const xLeft = Math.min(pWall.x, pTip.x);
          const bw = Math.max(8, Math.abs(pWall.x - pTip.x));
          const beamY = pTip.y + bh * 0.22; // Sits just under the tied yellow tightrope!

          ctx.save();
          if (isCliffTheme()) {
            // BUKIT BATU THEME: Rugged weathered mountain timber anchor log protruding from mossy cliff rock ledge!
            if (pBraceWall && pBraceMid) {
              ctx.strokeStyle = '#4a2e19';
              ctx.lineWidth = Math.max(2, bh * 0.36);
              ctx.beginPath();
              ctx.moveTo(pBraceWall.x, pBraceWall.y);
              ctx.lineTo(pBraceMid.x, pBraceMid.y + bh * 0.38);
              ctx.stroke();
            }

            // Mossy cliff rock outcrop at the anchor base
            const rockW = Math.max(12, bh * 2.2);
            const rockH = Math.max(14, bh * 2.5);
            ctx.fillStyle = '#785233';
            ctx.strokeStyle = '#3b2412';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(pWall.x - rockW * 0.5, beamY - rockH * 0.45, rockW, rockH, 5);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#4d7c0f';
            ctx.fillRect(pWall.x - rockW * 0.46, beamY - rockH * 0.45, rockW * 0.92, Math.max(3, rockH * 0.2));

            // Natural weathered wooden timber log beam
            const woodGrad = ctx.createLinearGradient(0, beamY - bh * 0.5, 0, beamY + bh * 0.5);
            woodGrad.addColorStop(0, '#9a6b42');
            woodGrad.addColorStop(0.5, '#6b4226');
            woodGrad.addColorStop(1, '#3e2311');
            ctx.fillStyle = woodGrad;
            ctx.beginPath();
            ctx.roundRect(xLeft, beamY - bh * 0.46, bw, bh * 0.92, 3);
            ctx.fill();
            ctx.strokeStyle = '#29170b';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Coiled hemp rope lashing collar where the yellow tightrope bends!
            const clampW = Math.max(7, bh * 1.05);
            const clampH = Math.max(7, bh * 1.15);
            ctx.fillStyle = '#ca8a04';
            ctx.strokeStyle = '#422006';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(pTip.x - clampW * 0.5, pTip.y - clampH * 0.44, clampW, clampH, 3);
            ctx.fill();
            ctx.stroke();

            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(pTip.x - clampW * 0.3, pTip.y - clampH * 0.2);
            ctx.lineTo(pTip.x + clampW * 0.3, pTip.y - clampH * 0.2);
            ctx.moveTo(pTip.x - clampW * 0.3, pTip.y + clampH * 0.14);
            ctx.lineTo(pTip.x + clampW * 0.3, pTip.y + clampH * 0.14);
            ctx.stroke();
          } else {
            // 🔥 LAVA THEME: Rugged jagged volcanic rock crags jutting across the magma gorge — tightrope tied directly from rock to rock!
            // 1. Diagonal volcanic rock bridge/crag arm extending from flanking obsidian cliff to the rope tie boulder
            const rockGrad = ctx.createLinearGradient(0, beamY - bh * 0.9, 0, beamY + bh * 1.2);
            rockGrad.addColorStop(0, '#44403c');
            rockGrad.addColorStop(0.5, '#1c1917');
            rockGrad.addColorStop(1, '#0c0a09');
            ctx.fillStyle = rockGrad;
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(pWall.x, beamY - bh * 0.95);
            ctx.lineTo((pWall.x + pTip.x) * 0.5, beamY - bh * 0.62);
            ctx.lineTo(pTip.x, beamY - bh * 0.35);
            ctx.lineTo(pTip.x, beamY + bh * 0.55);
            ctx.lineTo((pWall.x + pTip.x) * 0.45, beamY + bh * 1.05);
            ctx.lineTo(pWall.x, beamY + bh * 1.55);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Glowing orange molten magma crack veining along the jutting volcanic rock
            ctx.strokeStyle = '#f97316';
            ctx.lineWidth = Math.max(1.2, bh * 0.14);
            ctx.beginPath();
            ctx.moveTo(pWall.x, beamY + bh * 0.25);
            ctx.lineTo((pWall.x + pTip.x) * 0.52, beamY + bh * 0.08);
            ctx.lineTo(pTip.x - (pTip.x > pWall.x ? bh * 0.4 : -bh * 0.4), beamY + bh * 0.22);
            ctx.stroke();

            // 2. Volcanic anchor boulder right at the rope bend tip (tali terikat pada batuan!)
            const boulderRx = Math.max(9, bh * 1.35);
            const boulderRy = Math.max(8, bh * 1.15);
            ctx.fillStyle = '#292524';
            ctx.strokeStyle = '#0c0a09';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(pTip.x - boulderRx, pTip.y + boulderRy * 0.35);
            ctx.lineTo(pTip.x - boulderRx * 0.65, pTip.y - boulderRy * 0.65);
            ctx.lineTo(pTip.x + boulderRx * 0.2, pTip.y - boulderRy * 0.85);
            ctx.lineTo(pTip.x + boulderRx * 0.95, pTip.y - boulderRy * 0.2);
            ctx.lineTo(pTip.x + boulderRx * 0.72, pTip.y + boulderRy * 0.88);
            ctx.lineTo(pTip.x - boulderRx * 0.55, pTip.y + boulderRy * 0.95);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Warm fiery magma rim glow on underside of anchor boulder
            ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
            ctx.lineWidth = Math.max(1.2, bh * 0.14);
            ctx.beginPath();
            ctx.moveTo(pTip.x - boulderRx * 0.5, pTip.y + boulderRy * 0.82);
            ctx.lineTo(pTip.x + boulderRx * 0.62, pTip.y + boulderRy * 0.75);
            ctx.stroke();

            // Coiled golden rope knot lashed tightly around the volcanic rock!
            const knotW = Math.max(7, bh * 1.05);
            const knotH = Math.max(7, bh * 1.15);
            ctx.fillStyle = '#ca8a04';
            ctx.strokeStyle = '#422006';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(pTip.x - knotW * 0.5, pTip.y - knotH * 0.44, knotW, knotH, 3);
            ctx.fill();
            ctx.stroke();

            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(pTip.x - knotW * 0.32, pTip.y - knotH * 0.18);
            ctx.lineTo(pTip.x + knotW * 0.32, pTip.y - knotH * 0.18);
            ctx.moveTo(pTip.x - knotW * 0.32, pTip.y + knotH * 0.14);
            ctx.lineTo(pTip.x + knotW * 0.32, pTip.y + knotH * 0.14);
            ctx.stroke();
          }

          ctx.restore();
        }
      }

      function drawTightrope(camZ, vpX, vpY) {
        // True 3D thick braided golden-yellow tightrope tied to each variable-length building anchor beam!
        // Path bends/zig-zags from beam to beam, AND visibly sways, bounces, and ripples under footsteps!
        const startZ = Math.max(camZ + 0.42, -1.6);
        const endZ = state.ropeLength + 1.5;

        // Build densely sampled z-points INCLUDING every exact anchor beam z so bends at clamps are razor sharp!
        const zPoints = [];
        const nearEnd = Math.min(endZ, camZ + 14);
        const nearSteps = 34;
        for (let i = 0; i < nearSteps; i++) {
          zPoints.push(startZ + (i / nearSteps) * Math.max(0.5, nearEnd - startZ));
        }
        const farSteps = 34;
        for (let i = 0; i <= farSteps; i++) {
          zPoints.push(nearEnd + (i / farSteps) * Math.max(0.1, endZ - nearEnd));
        }
        for (let i = 0; i < state.ropeAnchors.length; i++) {
          const az = state.ropeAnchors[i].z;
          if (az > startZ && az < endZ) zPoints.push(az);
        }
        zPoints.sort(function (a, b) { return a - b; });

        ctx.save();
        for (let i = zPoints.length - 2; i >= 0; i--) {
          const z0 = zPoints[i];
          const z1 = zPoints[i + 1];
          if (z1 <= camZ + 0.32 || z1 - z0 < 0.02) continue;

          const r0 = getLiveRopePos(z0);
          const r1 = getLiveRopePos(z1);

          const p0 = project3D(r0.x, r0.y, z0, camZ, vpX, vpY);
          const p1 = project3D(r1.x, r1.y, z1, camZ, vpX, vpY);
          if (!p0 || !p1) continue;

          const thick = Math.max(2.6, Math.min(26, p0.s * 0.165));
          const twist = Math.floor(z0 * 3.4) % 2 === 0;

          // Dark outer rope outline
          ctx.strokeStyle = '#1c1917';
          ctx.lineWidth = thick + 2.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          // Warm golden-yellow twisted rope body
          ctx.strokeStyle = twist ? '#facc15' : '#ca8a04';
          ctx.lineWidth = thick;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          // Sunlit specular ridge along top/left of rope
          ctx.strokeStyle = twist ? 'rgba(254, 249, 195, 0.78)' : 'rgba(253, 224, 71, 0.52)';
          ctx.lineWidth = Math.max(1.1, thick * 0.28);
          ctx.beginPath();
          ctx.moveTo(p0.x - thick * 0.18, p0.y);
          ctx.lineTo(p1.x - thick * 0.16, p1.y);
          ctx.stroke();

          // Diagonal braided twist texture lines on close segments
          if (thick > 6.5 && twist) {
            ctx.strokeStyle = 'rgba(113, 63, 18, 0.62)';
            ctx.lineWidth = Math.max(1.2, thick * 0.13);
            ctx.beginPath();
            ctx.moveTo(p0.x - thick * 0.42, p0.y - 1);
            ctx.lineTo(p1.x + thick * 0.42, p1.y + 1);
            ctx.stroke();
          }
        }

        // Checkpoint marker ring if saved (placed on the actual bent tightrope!)
        if (state.checkpointZ > 3) {
          const cpPos = getLiveRopePos(state.checkpointZ);
          const cp = project3D(cpPos.x, cpPos.y + 0.04, state.checkpointZ, camZ, vpX, vpY);
          if (cp && cp.dz > 0.6 && cp.dz < 70) {
            ctx.fillStyle = '#22c55e';
            ctx.beginPath();
            ctx.arc(cp.x, cp.y, Math.max(4, cp.s * 0.18), 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      function drawObstacles3D(camZ, vpX, vpY, onlyBehindPlayer) {
        // Draw Swinging Wrecking Balls sorted far-to-near, centered over the zig-zag tightrope!
        const drawList = [];

        for (let i = 0; i < state.wreckingBalls.length; i++) {
          const b = state.wreckingBalls[i];
          const isBehind = b.z < state.playerZ;
          if (onlyBehindPlayer !== isBehind) continue;
          if (b.z > camZ + 0.6 && b.z < camZ + 68) {
            drawList.push({ kind: 'ball', z: b.z, ref: b });
          }
        }

        drawList.sort(function (a, b) { return b.z - a.z; });

        for (let i = 0; i < drawList.length; i++) {
          const b = drawList[i].ref;
          const ropeCenterX = getRopeBaseX(b.z);
          const swingOffset = Math.sin(state.worldTime * b.speed + b.phase) * b.amp;
          const swingX = ropeCenterX + swingOffset;
          const swingY = 1.15 + (1 - Math.cos(swingOffset * 0.45)) * 1.55;
          const pAnchor = project3D(ropeCenterX, 6.2, b.z, camZ, vpX, vpY);
          const pBall = project3D(swingX, swingY, b.z, camZ, vpX, vpY);
          if (!pAnchor || !pBall) continue;

          const rad = Math.max(6, b.radius * pBall.s);
          ctx.save();
          // Overhead crane cable
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = Math.max(2, rad * 0.14);
          ctx.beginPath();
          ctx.moveTo(pAnchor.x, pAnchor.y);
          ctx.lineTo(pBall.x, pBall.y);
          ctx.stroke();

          // Yellow-black collar on cable
          ctx.fillStyle = '#facc15';
          ctx.fillRect(pBall.x - rad * 0.22, pBall.y - rad * 1.35, rad * 0.44, rad * 0.45);

          // Wrecking ball sphere (black & yellow hazard style matching video!)
          const grad = ctx.createRadialGradient(
            pBall.x - rad * 0.32, pBall.y - rad * 0.32, rad * 0.1,
            pBall.x, pBall.y, rad
          );
          grad.addColorStop(0, '#475569');
          grad.addColorStop(0.55, '#111827');
          grad.addColorStop(1, '#020617');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(pBall.x, pBall.y, rad, 0, Math.PI * 2);
          ctx.fill();

          // Yellow hazard stripe ring + red core studs
          ctx.strokeStyle = b.isExtra ? '#ef4444' : '#facc15';
          ctx.lineWidth = Math.max(2.5, rad * 0.24);
          ctx.beginPath();
          ctx.arc(pBall.x, pBall.y, rad * 0.62, 0.2, Math.PI - 0.2);
          ctx.stroke();

          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(pBall.x, pBall.y, rad * 0.18, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#090d16';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pBall.x, pBall.y, rad, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      function drawBalancePoleAndWeights(poleLen, handY) {
        const halfPole = poleLen * 0.5;

        // Metallic silver balance bar (gleaming 3D steel!)
        const poleGrad = ctx.createLinearGradient(0, handY - 5, 0, handY + 5);
        poleGrad.addColorStop(0, '#f8fafc');
        poleGrad.addColorStop(0.45, '#cbd5e1');
        poleGrad.addColorStop(0.8, '#475569');
        poleGrad.addColorStop(1, '#e2e8f0');

        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(-halfPole - 2, handY - 5.5, poleLen + 4, 11, 5);
        ctx.fill();

        ctx.fillStyle = poleGrad;
        ctx.beginPath();
        ctx.roundRect(-halfPole, handY - 3.8, poleLen, 7.6, 4);
        ctx.fill();

        // Standard small end caps on both sides
        [-1, 1].forEach(function (side) {
          const ex = side * (halfPole - 4);
          ctx.fillStyle = '#64748b';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.roundRect(ex - 4, handY - 12, 8, 24, 3);
          ctx.fill();
          ctx.stroke();
        });

        // LEFT STACKED BARBELL WEIGHT PLATES
        for (let i = 0; i < state.leftWeights.length; i++) {
          const wt = state.leftWeights[i];
          const px = -halfPole + 10 + i * 11;
          const dropOffset = wt.dropAnim * -28;
          drawWeightPlate(px, handY + dropOffset, 10, 38 + i * 3, '#38bdf8', '#94a3b8');
        }

        // RIGHT STACKED BARBELL WEIGHT PLATES
        for (let i = 0; i < state.rightWeights.length; i++) {
          const wt = state.rightWeights[i];
          const px = halfPole - 10 - i * 11;
          const dropOffset = wt.dropAnim * -28;
          drawWeightPlate(px, handY + dropOffset, 10, 38 + i * 3, '#fb923c', '#94a3b8');
        }
      }

      function drawWeightPlate(cx, cy, w, h, accent, metal) {
        ctx.save();
        const g = ctx.createLinearGradient(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2);
        g.addColorStop(0, '#f1f5f9');
        g.addColorStop(0.5, metal);
        g.addColorStop(1, '#334155');

        ctx.fillStyle = g;
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 4);
        ctx.fill();
        ctx.stroke();

        // Bright colored ring stripe so viewer weights pop immediately on stream
        ctx.fillStyle = accent;
        ctx.fillRect(cx - w * 0.22, cy - h * 0.38, w * 0.44, h * 0.76);
        ctx.restore();
      }

      function drawPoleWeightsAtTips(leftX, leftY, rightX, rightY) {
        if (state.leftWeights.length === 0 && state.rightWeights.length === 0) return;
        const dx = rightX - leftX;
        const dy = rightY - leftY;
        const len = Math.max(1, Math.hypot(dx, dy));
        const ux = dx / len;
        const uy = dy / len;
        const poleAngle = Math.atan2(dy, dx);

        // LEFT STACKED BARBELL WEIGHT PLATES mounted right onto the sprite's metallic silver pole!
        for (let i = 0; i < state.leftWeights.length; i++) {
          const wt = state.leftWeights[i];
          const inset = 8 + i * 11;
          const dropOffset = wt.dropAnim * -28;
          ctx.save();
          ctx.translate(leftX + ux * inset, leftY + uy * inset + dropOffset);
          ctx.rotate(poleAngle);
          drawWeightPlate(0, 0, 10, 36 + i * 3, '#38bdf8', '#94a3b8');
          ctx.restore();
        }

        // RIGHT STACKED BARBELL WEIGHT PLATES mounted right onto the sprite's metallic silver pole!
        for (let i = 0; i < state.rightWeights.length; i++) {
          const wt = state.rightWeights[i];
          const inset = 8 + i * 11;
          const dropOffset = wt.dropAnim * -28;
          ctx.save();
          ctx.translate(rightX - ux * inset, rightY - uy * inset + dropOffset);
          ctx.rotate(poleAngle);
          drawWeightPlate(0, 0, 10, 36 + i * 3, '#fb923c', '#94a3b8');
          ctx.restore();
        }
      }

      function drawWalker(camZ, vpX, vpY) {
        // Lock walker's feet directly onto the LIVE swaying, bouncing, zig-zagging yellow tightrope!
        const liveRope = getLiveRopePos(state.playerZ);
        const pFoot = project3D(liveRope.x, liveRope.y, state.playerZ, camZ, vpX, vpY);
        if (!pFoot) return;

        const baseSize = Math.min(W * 0.46, Math.max(126, pFoot.s * 1.60));
        const poleLen = Math.min(W * 0.9, baseSize * 2.16);
        state.walkerScreenX = pFoot.x;
        state.walkerScreenY = pFoot.y - baseSize * 0.62;

        ctx.save();
        const walkAmt = Math.max(0, Math.min(1, state.speed / 3.8));
        const strideSin = Math.sin(state.walkPhase);
        const idleBreath = Math.sin(state.worldTime * 3.0) * 1.5;
        const absTilt = Math.abs(state.tilt);

        // Determine active animation state from live physics:
        // - 'walk'      : W pressed or walking forward -> always use walkingstring.gif animation even while tilting!
        // - 'lean_right': stopped & leaning right (stands on right foot only, left leg lifted out to balance!)
        // - 'lean_left' : stopped & leaning left (stands on left foot only, right leg lifted out to balance!)
        // - 'idle'      : stopped upright on the rope!
        const leanThreshold = 0.18;
        const isWalking = input.w || state.singleStepActive || state.speed >= 0.22;
        let poseMode = 'idle';
        if (isWalking) {
          poseMode = 'walk';
        } else if (state.tilt >= leanThreshold) {
          poseMode = 'lean_right';
        } else if (state.tilt <= -leanThreshold) {
          poseMode = 'lean_left';
        }

        const isLeaningPose = poseMode === 'lean_right' || poseMode === 'lean_left';
        const stepLean = poseMode === 'walk' ? strideSin * 0.045 * walkAmt : 0;

        // Calculate natural body pivot angle around the planted bare foot on the tightrope!
        // Lean sprites already carry ~0.20 rad of baked torso/pole lean, so subtract smoothly for zero jump!
        let angleRad = state.tilt * 0.98 + stepLean;
        if (poseMode === 'lean_right') {
          const quiver = Math.sin(state.worldTime * 11.5) * 0.024 * Math.min(1, absTilt * 1.4);
          angleRad = Math.max(0, state.tilt - 0.18) * 0.92 + quiver;
        } else if (poseMode === 'lean_left') {
          const quiver = Math.sin(state.worldTime * 11.5) * 0.024 * Math.min(1, absTilt * 1.4);
          angleRad = Math.min(0, state.tilt + 0.18) * 0.92 + quiver;
        }

        ctx.translate(pFoot.x, pFoot.y);
        // Squash/crush visual right under the colossal open Buddha palm at the instant of slap impact!
        if (state.buddhaPalm && state.buddhaPalm.impacted && !state.buddhaPalm.fallTriggered) {
          ctx.translate(0, 18);
          ctx.scale(1.18, 0.68);
        }

        // Steady helper aura glow (soft blue-green shield above waist, never a yellow circle under feet)
        if (state.steadyTime > 0) {
          const glow = ctx.createRadialGradient(0, -baseSize * 0.56, 8, 0, -baseSize * 0.56, baseSize * 0.68);
          glow.addColorStop(0, 'rgba(74, 222, 128, 0.42)');
          glow.addColorStop(0.6, 'rgba(56, 189, 248, 0.20)');
          glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, -baseSize * 0.56, baseSize * 0.68, 0, Math.PI * 2);
          ctx.fill();
        }

        // Subtle dark foot contact shadow directly on the yellow rope (tighter when standing on one foot!)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
        ctx.beginPath();
        ctx.ellipse(0, 1, baseSize * (isLeaningPose ? 0.075 : 0.11), 3.6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Rotate whole character around the planted foot contact point!
        ctx.rotate(angleRad);

        // 16:9 sprite framing matching walkingstring.gif (384x216 per frame)
        let spriteH = baseSize * 1.28;
        let spriteW = spriteH * (16 / 9);
        if (spriteW > W * 0.98) {
          spriteW = W * 0.98;
          spriteH = spriteW * (9 / 16);
        }

        const hasFullSpriteSet = assets.ready.walkerWalk || assets.ready.walkerIdle || assets.ready.walkerIdleLeft || assets.ready.walkerLeanRight;
        let bodyBobY = 0;

        if (hasFullSpriteSet) {
          if (poseMode === 'lean_right' && assets.ready.walkerLeanRight) {
            // Standing ONLY on right bare foot (anchored at x=0.475, y=0.965), left leg lifted out to balance!
            bodyBobY = walkAmt > 0.08 ? -Math.abs(strideSin) * 2.4 : 0;
            const dx = -spriteW * 0.475;
            const dy = -spriteH * 0.965 + bodyBobY;
            ctx.drawImage(assets.walkerLeanRight, dx, dy, spriteW, spriteH);
            // Attach viewer gift weights onto the sprite's real tilted silver pole tips!
            drawPoleWeightsAtTips(
              dx + spriteW * 0.26, dy + spriteH * 0.10,
              dx + spriteW * 0.825, dy + spriteH * 0.33
            );
          } else if (poseMode === 'lean_left' && assets.ready.walkerLeanLeft) {
            // Standing ONLY on left bare foot (anchored at x=0.525, y=0.965), right leg lifted out to balance!
            bodyBobY = walkAmt > 0.08 ? -Math.abs(strideSin) * 2.4 : 0;
            const dx = -spriteW * 0.525;
            const dy = -spriteH * 0.965 + bodyBobY;
            ctx.drawImage(assets.walkerLeanLeft, dx, dy, spriteW, spriteH);
            drawPoleWeightsAtTips(
              dx + spriteW * 0.175, dy + spriteH * 0.33,
              dx + spriteW * 0.74, dy + spriteH * 0.10
            );
          } else if (poseMode === 'walk' && assets.ready.walkerWalk) {
            // 10-frame full alternating gait cycle from walkingstring.gif:
            // Frames 9->0..3 = Right foot step, Frames 4->5..8 = Left foot step!
            const cols = 5;
            const rows = 3;
            const frameW = assets.walkerWalk.width / cols;
            const frameH = assets.walkerWalk.height / rows;
            const frameIdx = ((Math.floor(state.stepFrameFloat) % 10) + 10) % 10;
            const col = frameIdx % cols;
            const row = Math.floor(frameIdx / cols);

            const dx = -spriteW * 0.5;
            const dy = -spriteH * 0.965;
            ctx.drawImage(
              assets.walkerWalk,
              col * frameW, row * frameH, frameW, frameH,
              dx, dy, spriteW, spriteH
            );
            drawPoleWeightsAtTips(
              dx + spriteW * 0.125, dy + spriteH * 0.175,
              dx + spriteW * 0.885, dy + spriteH * 0.195
            );
          } else if (assets.ready.walkerIdle || assets.ready.walkerIdleLeft) {
            // Standing still / idle upright with BOTH feet planted flat in ONE straight tandem line on the rope!
            // Matches whichever foot just finished stepping forward (zero foot pop on stop).
            const idleSprite = (state.nextStepSide === 0 && assets.ready.walkerIdleLeft)
              ? assets.walkerIdleLeft
              : (assets.ready.walkerIdle ? assets.walkerIdle : assets.walkerIdleLeft);
            bodyBobY = idleBreath;
            const dx = -spriteW * 0.5;
            const dy = -spriteH * 0.965 + bodyBobY * 0.55;
            ctx.drawImage(idleSprite, dx, dy, spriteW, spriteH);
            drawPoleWeightsAtTips(
              dx + spriteW * 0.125, dy + spriteH * 0.172,
              dx + spriteW * 0.885, dy + spriteH * 0.192
            );
          } else if (assets.ready.walkerWalk) {
            // Fallback frame 0 if idle is still loading
            const frameW = assets.walkerWalk.width / 5;
            const frameH = assets.walkerWalk.height / 3;
            const dx = -spriteW * 0.5;
            const dy = -spriteH * 0.965;
            ctx.drawImage(assets.walkerWalk, 0, 0, frameW, frameH, dx, dy, spriteW, spriteH);
          }
        } else {
          // Legacy fallback while images load on first frame
          const handY = -baseSize * 0.89 + idleBreath;
          drawBalancePoleAndWeights(poleLen, handY);
          if (assets.ready.walker) {
            ctx.drawImage(assets.walker, -baseSize * 0.5, -baseSize * 0.98, baseSize, baseSize);
          } else {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-26, -90, 52, 52);
            ctx.fillStyle = '#2563eb';
            ctx.fillRect(-26, -38, 52, 24);
          }
        }

        // Panic sweat drops when dangerously tilted!
        if (Math.abs(state.tilt) > 0.6) {
          ctx.fillStyle = '#7dd3fc';
          for (let d = 0; d < 3; d++) {
            const dx = (d - 1) * 26 + Math.sin(state.worldTime * 16 + d) * 6;
            const dy = -baseSize * 0.95 + bodyBobY - ((state.worldTime * 60 + d * 17) % 24);
            ctx.beginPath();
            ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
      }

      function drawAttackingBirds() {
        for (let i = 0; i < state.birds.length; i++) {
          const b = state.birds[i];
          ctx.save();
          ctx.translate(b.x, b.y);
          // Flip horizontally if flying left-to-right (sprite faces left naturally)
          if (!b.fromRight) ctx.scale(-1, 1);
          const flapScaleY = 0.84 + Math.sin(b.flapPhase) * 0.2;
          const tiltRot = Math.sin(b.flapPhase) * 0.14;
          ctx.rotate(tiltRot);
          ctx.scale(b.scale, b.scale * flapScaleY);
          const sz = 112;
          if (assets.ready.crow) {
            ctx.drawImage(assets.crow, -sz * 0.5, -sz * 0.5, sz, sz);
          } else {
            ctx.fillStyle = '#111827';
            ctx.beginPath();
            ctx.arc(0, 0, 24, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      function drawWindAndParticles() {
        // Tornado / Hurricane howling wind streaks + funnel haze
        if (state.windTime > 0) {
          ctx.save();
          ctx.fillStyle = 'rgba(186, 230, 253, 0.11)';
          ctx.fillRect(0, 0, W, H);
          for (let i = 0; i < state.windStreaks.length; i++) {
            const ws = state.windStreaks[i];
            ctx.strokeStyle = 'rgba(224, 242, 254,' + ws.alpha.toFixed(2) + ')';
            ctx.lineWidth = 2.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ws.x, ws.y);
            ctx.lineTo(ws.x - state.windDir * ws.len, ws.y - 6);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Flying black crow feathers
        for (let i = 0; i < state.feathers.length; i++) {
          const f = state.feathers[i];
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, f.life / f.maxLife));
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.ellipse(0, 0, f.size, f.size * 0.36, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Victory confetti
        for (let i = 0; i < state.confetti.length; i++) {
          const c = state.confetti[i];
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rot);
          ctx.fillStyle = c.color;
          ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
          ctx.restore();
        }
      }

      function drawBuddhaPalm() {
        const bp = state.buddhaPalm;
        if (!bp || !bp.active) return;

        const t = bp.timer;
        const tx = bp.targetX;
        const ty = bp.targetY;
        const isFalling = state.phase === 'falling';

        ctx.save();

        // 1. Radiant golden pillar of light descending from the heavens right onto the walker
        const beamFade = t < 0.16 ? (t / 0.16) : (t > 1.05 ? Math.max(0, 1 - (t - 1.05) / 0.62) : 1);
        const beamW = W * (bp.impacted ? 0.96 : (0.48 + Math.min(0.36, t * 0.65)));
        const beamGrad = ctx.createLinearGradient(tx - beamW * 0.5, 0, tx + beamW * 0.5, 0);
        beamGrad.addColorStop(0, 'rgba(250, 204, 21, 0)');
        beamGrad.addColorStop(0.24, 'rgba(251, 191, 36, ' + (0.18 * beamFade).toFixed(3) + ')');
        beamGrad.addColorStop(0.5, 'rgba(254, 249, 195, ' + (0.42 * beamFade).toFixed(3) + ')');
        beamGrad.addColorStop(0.76, 'rgba(251, 191, 36, ' + (0.18 * beamFade).toFixed(3) + ')');
        beamGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(tx - beamW * 0.5, 0, beamW, H);

        // 2. Overhead glowing sacred golden lotus mandala seal & looming shadow before slap impact
        if (!isFalling) {
          const omenProg = Math.min(1, t / 0.72);
          const sealR = (38 + omenProg * 68) * (bp.impacted ? 1.45 : 1);
          const sealAlpha = bp.impacted ? Math.max(0, 1 - (t - 0.72) / 0.45) : (0.35 + omenProg * 0.55);
          if (sealAlpha > 0.02) {
            ctx.save();
            ctx.translate(tx, ty + 24);
            ctx.scale(1, 0.36); // Perspective ground/rope projection ring beneath walker!
            ctx.globalAlpha = sealAlpha;
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 4;
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 18;
            ctx.beginPath();
            ctx.arc(0, 0, sealR, 0, Math.PI * 2);
            ctx.stroke();

            // Inner spinning 8-petal sacred lotus geometry
            ctx.rotate(t * 2.8);
            ctx.lineWidth = 2.4;
            for (let p = 0; p < 8; p++) {
              const a = (p / 8) * Math.PI * 2;
              ctx.beginPath();
              ctx.ellipse(Math.cos(a) * sealR * 0.45, Math.sin(a) * sealR * 0.45, sealR * 0.36, sealR * 0.14, a, 0, Math.PI * 2);
              ctx.stroke();
            }
            // Dark looming shadow of the giant palm descending directly overhead
            ctx.fillStyle = 'rgba(28, 12, 0, ' + (0.45 * omenProg).toFixed(2) + ')';
            ctx.beginPath();
            ctx.arc(0, 0, sealR * 0.72, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        // 3. Colossal Open Golden Buddha Palm ("Menepuk" downward from the heavens!)
        // - Phase A (0.00s - 0.54s): Emerges from the clouds at top, wrist above, wide-open palm cocked slightly back ready to slap down!
        // - Phase B (0.54s - 0.72s): Blindingly fast downward OPEN-PALM SLAP SLAM straight onto the walker!
        // - Phase C (0.72s - 1.05s): Heavy impact hold pressing downward into golden shockwaves!
        // - Phase D (1.05s - 1.72s): Majestically fades/dissolves upward into heavenly golden radiance!
        const palmW = Math.min(W * 0.90, 390);
        const aspect = assets.ready.buddhaPalm
          ? (assets.buddhaPalm.height / Math.max(1, assets.buddhaPalm.width))
          : 1.55;
        const palmH = palmW * aspect;

        let palmY = -palmH * 0.55;
        let palmScaleX = 1.0;
        let palmScaleY = 0.88;
        let palmRot = -0.10;
        let palmAlpha = 1.0;

        if (t < 0.54) {
          // Omen descent & cock-back windup
          const u = t / 0.54;
          const easeOut = 1 - Math.pow(1 - u, 2.2);
          palmY = -palmH * 0.62 + easeOut * (H * 0.14 + palmH * 0.44);
          // Slight cock-back stretch right before the slap!
          const windUp = u > 0.72 ? ((u - 0.72) / 0.28) : 0;
          palmY -= windUp * 26;
          palmScaleX = 0.72 + easeOut * 0.30;
          palmScaleY = 0.68 + easeOut * 0.20 - windUp * 0.10;
          palmRot = -0.14 + easeOut * 0.08 - windUp * 0.06;
          palmAlpha = Math.min(1, u * 3.2);
        } else if (t < 0.72) {
          // Lightning-fast OPEN-PALM SLAP straight down onto the walker!
          const u = (t - 0.54) / 0.18;
          const slam = u * u * u;
          const startY = H * 0.14 - palmH * 0.18 - 26;
          const hitY = ty - palmH * 0.08;
          palmY = startY + slam * (hitY - startY);
          palmScaleX = 1.02 + slam * 0.14;
          palmScaleY = 0.78 + slam * 0.26;
          palmRot = -0.12 + slam * 0.14;
          // Draw blazing vertical golden motion speed-lines trailing the slapping palm!
          ctx.save();
          ctx.strokeStyle = 'rgba(254, 240, 138, ' + (0.68 * u).toFixed(2) + ')';
          ctx.lineWidth = 3.5;
          for (let s = 0; s < 10; s++) {
            const sx = tx + (s - 4.5) * (palmW * 0.10);
            const syTop = Math.max(0, palmY - palmH * 0.62 - Math.random() * 90);
            ctx.beginPath();
            ctx.moveTo(sx, syTop);
            ctx.lineTo(sx, palmY + palmH * 0.18);
            ctx.stroke();
          }
          ctx.restore();
        } else if (t < 1.05) {
          // Crushing slap impact hold right on target (slight seismic bounce!)
          const u = (t - 0.72) / 0.33;
          const jitter = Math.sin(u * Math.PI * 5) * (1 - u) * 7;
          palmY = (isFalling ? H * 0.24 : ty - palmH * 0.04) + jitter;
          palmScaleX = 1.18 - u * 0.06;
          palmScaleY = 1.04 - u * 0.04;
          palmRot = 0.02;
          palmAlpha = isFalling ? Math.max(0.25, 0.85 - u * 0.55) : 1.0;
        } else {
          // Divine golden fade-out ascending back to heaven
          const u = Math.min(1, (t - 1.05) / 0.67);
          palmY = (isFalling ? H * 0.24 : ty - palmH * 0.04) - u * 110;
          palmScaleX = 1.12 + u * 0.12;
          palmScaleY = 1.00;
          palmRot = 0.02;
          palmAlpha = Math.max(0, (isFalling ? 0.45 : 0.9) * (1 - u));
        }

        if (palmAlpha > 0.01) {
          ctx.save();
          ctx.translate(tx, palmY);
          ctx.rotate(palmRot);
          ctx.scale(palmScaleX, palmScaleY);
          ctx.globalAlpha = palmAlpha;

          // Radiant divine golden halo behind the colossal open palm
          const auraR = palmW * 0.72;
          const aura = ctx.createRadialGradient(0, 0, auraR * 0.10, 0, 0, auraR);
          aura.addColorStop(0, 'rgba(255, 251, 235, 0.82)');
          aura.addColorStop(0.42, 'rgba(250, 204, 21, 0.46)');
          aura.addColorStop(0.75, 'rgba(234, 88, 12, 0.16)');
          aura.addColorStop(1, 'rgba(234, 88, 12, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(0, 0, auraR, 0, Math.PI * 2);
          ctx.fill();

          // Rotate 180deg so wrist descends FROM THE SKY and all 5 open fingers spread downward to slap!
          ctx.rotate(Math.PI);
          ctx.shadowColor = '#facc15';
          ctx.shadowBlur = bp.impacted ? 36 : 22;

          if (assets.ready.buddhaPalm) {
            ctx.drawImage(assets.buddhaPalm, -palmW * 0.5, -palmH * 0.5, palmW, palmH);
          } else {
            // Crisp open-palm fallback silhouette if asset is still loading
            ctx.fillStyle = '#eab308';
            ctx.beginPath();
            ctx.ellipse(0, 12, palmW * 0.34, palmH * 0.30, 0, 0, Math.PI * 2);
            ctx.fill();
            for (let f = -2; f <= 2; f++) {
              ctx.beginPath();
              ctx.roundRect(f * palmW * 0.12 - palmW * 0.05, -palmH * 0.44, palmW * 0.10, palmH * 0.34, 14);
              ctx.fill();
            }
          }
          ctx.restore();
        }

        // 4. Expanding golden lotus shockwave rings & divine impact sparks
        for (let i = 0; i < bp.shockwaves.length; i++) {
          const sw = bp.shockwaves[i];
          ctx.save();
          ctx.translate(tx, isFalling ? H * 0.32 : ty);
          ctx.scale(1, 0.48);
          ctx.globalAlpha = sw.alpha;
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = sw.width;
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(0, 0, sw.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        for (let i = 0; i < bp.sparks.length; i++) {
          const sp = bp.sparks[i];
          const a = Math.max(0, Math.min(1, sp.life / sp.maxLife));
          ctx.save();
          ctx.globalAlpha = a;
          ctx.fillStyle = sp.gold ? '#fef08a' : '#ffffff';
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 5. Dramatic golden calligraphy callout text during descent & slam!
        if (t < 1.15) {
          const txtAlpha = t < 0.15 ? (t / 0.15) : (t > 0.85 ? Math.max(0, 1 - (t - 0.85) / 0.30) : 1);
          const txtScale = bp.impacted ? 1.16 : (0.94 + Math.min(0.12, t * 0.2));
          ctx.save();
          ctx.translate(W * 0.5, H * 0.22);
          ctx.scale(txtScale, txtScale);
          ctx.globalAlpha = txtAlpha;
          ctx.font = '900 22px sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 6;
          ctx.strokeText('🖐️ TAPAK SUCI BUDDHA!', 0, 0);
          ctx.fillStyle = '#fef08a';
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 16;
          ctx.fillText('🖐️ TAPAK SUCI BUDDHA!', 0, 0);
          ctx.restore();
        }

        ctx.restore();
      }

      function render() {
        ctx.save();

        // Screen shake on impacts / wind
        if (state.shakeTime > 0) {
          const mag = state.shakeMag * (state.shakeTime / 0.35);
          ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
        }

        if (state.phase === 'falling') {
          // EXCLUSIVE FALLING CAMERA: Pitch straight down into the chasm showing lava / cliff below!
          drawFallingAbyssScene();
          drawWindAndParticles();
          drawBuddhaPalm();
        } else {
          // WALKING / BALANCING CAMERA: Tracks the zig-zag tightrope smoothly + manual swipe pan/pitch!
          const camZ = state.playerZ - 3.55;
          activeCamX = state.camFollowX + state.camYaw * 1.9;
          activeCamY = 1.95 + state.camPitch * 0.85;
          const vpX = W * 0.5 - state.tilt * 14 - state.camYaw * W * 0.36;
          const vpY = H * (0.40 - state.camPitch * 0.30);

          // 1. Hell-to-Heaven Lava Sky or Cliff Valley Backdrop
          drawWalkingSkyAndCityBackdrop(camZ, vpX, vpY);

          // 2. 3D Perspective Side Volcanic Crags / Cliff Walls
          drawSkyscraperWalls(camZ, vpX, vpY);

          // 3. Rising Embers / Heaven Motes / Mountain Eagles
          drawBuntingsAndCrane(camZ, vpX, vpY);

          // 4. Finish Destination (Pintu Surga / Bukit Batu) & Start Floating Rock Platform
          drawPlatform(state.ropeLength + 1.5, true, camZ, vpX, vpY);
          drawLavaCheckpointIslands(camZ, vpX, vpY, false);
          drawPlatform(-1.6, false, camZ, vpX, vpY);

          // 5. Rock-to-Rock / Cliff Anchor Outcrops IN FRONT of walker
          drawAnchorBeams(camZ, vpX, vpY, false);

          // 6. Thick Braided Yellow Tightrope tied between rocks & islands, swaying & bouncing realistically!
          drawTightrope(camZ, vpX, vpY);

          // 7. Swinging Wrecking Balls IN FRONT of walker
          drawObstacles3D(camZ, vpX, vpY, false);

          // 8. Tightrope Walker with animated stepping bare feet locked onto the swaying rope!
          drawWalker(camZ, vpX, vpY);

          // 9. Floating Checkpoint Islands, Anchor Rocks & Obstacles BEHIND walker (for proper foreground depth)
          drawLavaCheckpointIslands(camZ, vpX, vpY, true);
          drawAnchorBeams(camZ, vpX, vpY, true);
          drawObstacles3D(camZ, vpX, vpY, true);

          // 10. Attacking Crows + Tornado Streaks + Feathers + Confetti + Tapak Suci Buddha!
          drawAttackingBirds();
          drawWindAndParticles();
          drawBuddhaPalm();
        }

        // Blinding golden heavenly flash on Tapak Suci Buddha impact
        if (state.goldFlash > 0) {
          ctx.fillStyle = 'rgba(254, 240, 138,' + (state.goldFlash * 0.62).toFixed(2) + ')';
          ctx.fillRect(0, 0, W, H);
        }

        // Red impact flash
        if (state.hitFlash > 0) {
          ctx.fillStyle = 'rgba(239, 68, 68,' + (state.hitFlash * 0.35).toFixed(2) + ')';
          ctx.fillRect(0, 0, W, H);
        }

        // Brief blackout transition before respawn (matching video!)
        if (state.phase === 'blackout') {
          const alpha = Math.sin(Math.min(1, state.phaseTimer / 0.45) * Math.PI);
          ctx.fillStyle = 'rgba(0, 0, 0,' + Math.max(0.88, alpha).toFixed(2) + ')';
          ctx.fillRect(0, 0, W, H);
        }

        ctx.restore();
      }

      // ================================================================
      // 12. MAIN 60FPS ANIMATION LOOP
      // ================================================================
      let lastTs = performance.now();
      function loop(now) {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;
        update(dt);
        render();
        requestAnimationFrame(loop);
      }

      buildLevel(1);
      updateHudStatic();
      requestAnimationFrame(loop);
    })();

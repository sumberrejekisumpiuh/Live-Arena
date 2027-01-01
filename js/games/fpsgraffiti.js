(() => {
      'use strict';

      /* =====================================================================
         1. CANVAS SETUP & RESPONSIVE GEOMETRY
         ===================================================================== */
      const stageEl = document.getElementById('stage');
      const canvas = document.getElementById('gameCanvas');
      const ctx = canvas.getContext('2d', { alpha: false });

      let W = window.innerWidth || 360;
      let H = window.innerHeight || 640;
      let DPR = Math.min(window.devicePixelRatio || 1, 1.35);

      function readPersistentRaw(key) {
        try {
          if (window.AndroidGameSettings && typeof window.AndroidGameSettings.loadSettings === 'function') {
            const nativeVal = window.AndroidGameSettings.loadSettings(key);
            if (typeof nativeVal === 'string' && nativeVal.trim().length > 0) return nativeVal;
          }
        } catch (e) {}
        try {
          const localVal = localStorage.getItem(key);
          if (typeof localVal === 'string' && localVal.trim().length > 0) return localVal;
        } catch (e) {}
        return null;
      }

      function writePersistentRaw(key, value) {
        let ok = false;
        try {
          if (window.AndroidGameSettings && typeof window.AndroidGameSettings.saveSettings === 'function') {
            if (window.AndroidGameSettings.saveSettings(key, value)) ok = true;
          }
        } catch (e) {}
        try {
          localStorage.setItem(key, value);
          ok = true;
        } catch (e) {}
        return ok;
      }

      function resizeCanvas() {
        W = Math.max(240, stageEl.clientWidth || window.innerWidth || 360);
        H = Math.max(360, stageEl.clientHeight || window.innerHeight || 640);
        DPR = Math.min(window.devicePixelRatio || 1, 1.35);
        canvas.width = Math.round(W * DPR);
        canvas.height = Math.round(H * DPR);
        canvas.style.width = W + 'px';
        canvas.style.height = H + 'px';
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      }

      // Vertical layout proportions matching the reference screenshot & video
      function getLayout() {
        const skyBottom = H * 0.145;
        const parapetTop = H * 0.145;
        const wallTop = H * 0.215;
        const wallBottom = H * 0.755;
        const hazardBottom = H * 0.835;
        return { skyBottom, parapetTop, wallTop, wallBottom, hazardBottom };
      }

      /* =====================================================================
         2. PROCEDURAL WEB AUDIO ENGINE (AIRSOFT POP, SPLAT, CHIME, THUNDER)
         ===================================================================== */
      let audioCtx = null;
      let soundEnabled = true;

      function ensureAudio() {
        if (!soundEnabled) return null;
        try {
          if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) audioCtx = new Ctx();
          }
          if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
          }
          return audioCtx;
        } catch (e) {
          return null;
        }
      }

      /* Real MP3 Weapon Sound Pools (assets/sounds/*.mp3) */
      const WEAPON_SOUND_PATHS = {
        rifle: 'sounds/gunshots.mp3',
        pistol: 'sounds/pistol.mp3',
        shotgun: 'sounds/shotgun.mp3'
      };
      // Measured directly from shotgun.mp3 waveform:
      // 0.00s..0.30s = pump/reload, 0.30s..0.60s = pause, 0.62s = HUGE BLAST!
      const SHOTGUN_BLAST_DELAY_SEC = 0.62;
      const weaponAudioPools = {
        rifle: [],
        pistol: [],
        shotgun: []
      };
      function getPooledWeaponAudio(weaponType, maxPool) {
        const path = WEAPON_SOUND_PATHS[weaponType];
        if (!path) return null;
        const pool = weaponAudioPools[weaponType] || (weaponAudioPools[weaponType] = []);
        let player = pool.find((a) => a.paused || a.ended);
        if (!player) {
          if (pool.length < (maxPool || 6)) {
            player = new Audio(path);
            player.preload = 'auto';
            pool.push(player);
          } else {
            player = pool[0];
          }
        }
        return player;
      }
      // Preload one instance of each weapon sound so first shot has zero delay
      try {
        ['rifle', 'pistol', 'shotgun'].forEach((t) => {
          const a = getPooledWeaponAudio(t, 4);
          if (a) a.load();
        });
      } catch (e) {}

      let activeRifleBurstAudio = null;
      let lastRifleSoundAtMs = 0;

      function playWeaponAudio(weaponType, opts) {
        if (!soundEnabled) return;
        ensureAudio();
        const options = opts || {};
        try {
          if (weaponType === 'pistol') {
            // Pistol: crisp single bullet sound — overlaps cleanly when multiple bullets fire!
            const a = getPooledWeaponAudio('pistol', 8);
            if (!a) return;
            a.currentTime = 0;
            a.volume = 0.92;
            const p = a.play();
            if (p && p.catch) p.catch(() => {});
            return;
          }
          if (weaponType === 'rifle') {
            const nowMs = performance.now();
            if (!options.singleTap && activeRifleBurstAudio && !activeRifleBurstAudio.paused && (nowMs - lastRifleSoundAtMs < 1100)) {
              return;
            }
            const a = getPooledWeaponAudio('rifle', 4);
            if (!a) return;
            a.currentTime = 0;
            a.volume = options.singleTap ? 0.85 : 0.95;
            if (options.singleTap) {
              if (a._stopTimer) clearTimeout(a._stopTimer);
              a._stopTimer = setTimeout(() => {
                try { a.pause(); a.currentTime = 0; } catch (e) {}
              }, 380);
            } else if (a._stopTimer) {
              clearTimeout(a._stopTimer);
              a._stopTimer = null;
            }
            activeRifleBurstAudio = a;
            lastRifleSoundAtMs = nowMs;
            const p = a.play();
            if (p && p.catch) p.catch(() => {});
            return;
          }
          if (weaponType === 'shotgun') {
            const a = getPooledWeaponAudio('shotgun', 4);
            if (!a) return;
            // If triggered directly without reload phase, jump straight to blast at 0.60s
            a.currentTime = options.skipReload ? 0.60 : 0.0;
            a.volume = 0.98;
            const p = a.play();
            if (p && p.catch) p.catch(() => {});
            return;
          }
        } catch (e) {}
      }

      function playAirsoftShot(weaponType, opts) {
        if (!soundEnabled) return;
        if (WEAPON_SOUND_PATHS[weaponType]) {
          playWeaponAudio(weaponType, opts);
          return;
        }
        const ac = ensureAudio();
        if (!ac) return;
        const t = ac.currentTime;
        try {
          // Fallback procedural pop for any unknown weapon type
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(310, t);
          osc.frequency.exponentialRampToValueAtTime(52, t + 0.085);
          gain.gain.setValueAtTime(0.24, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.10);
        } catch (e) {}
      }

      function playPaintSplat(isBig) {
        const ac = ensureAudio();
        if (!ac) return;
        const t = ac.currentTime;
        try {
          const bufLen = Math.floor(ac.sampleRate * (isBig ? 0.18 : 0.10));
          const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < bufLen; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.35));
          }
          const src = ac.createBufferSource();
          src.buffer = buf;
          const flt = ac.createBiquadFilter();
          flt.type = 'lowpass';
          flt.frequency.setValueAtTime(isBig ? 950 : 1400, t);
          flt.frequency.exponentialRampToValueAtTime(220, t + (isBig ? 0.17 : 0.09));
          const g = ac.createGain();
          g.gain.setValueAtTime(isBig ? 0.30 : 0.18, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + (isBig ? 0.18 : 0.10));
          src.connect(flt);
          flt.connect(g);
          g.connect(ac.destination);
          src.start(t);
        } catch (e) {}
      }

      function playBugSquish() {
        const ac = ensureAudio();
        if (!ac) return;
        const t = ac.currentTime;
        try {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(520, t);
          osc.frequency.exponentialRampToValueAtTime(110, t + 0.12);
          g.gain.setValueAtTime(0.22, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
          osc.connect(g);
          g.connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.14);
        } catch (e) {}
      }

      function playThankYouChime() {
        const ac = ensureAudio();
        if (!ac) return;
        const t = ac.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          try {
            const osc = ac.createOscillator();
            const g = ac.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, t + idx * 0.075);
            g.gain.setValueAtTime(0.001, t + idx * 0.075);
            g.gain.linearRampToValueAtTime(0.14, t + idx * 0.075 + 0.02);
            g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.075 + 0.32);
            osc.connect(g);
            g.connect(ac.destination);
            osc.start(t + idx * 0.075);
            osc.stop(t + idx * 0.075 + 0.35);
          } catch (e) {}
        });
      }

      function playWallWhoosh() {
        const ac = ensureAudio();
        if (!ac) return;
        const t = ac.currentTime;
        try {
          const bufLen = Math.floor(ac.sampleRate * 0.45);
          const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < bufLen; i++) {
            const env = Math.sin((i / bufLen) * Math.PI);
            data[i] = (Math.random() * 2 - 1) * env;
          }
          const src = ac.createBufferSource();
          src.buffer = buf;
          const flt = ac.createBiquadFilter();
          flt.type = 'lowpass';
          flt.frequency.setValueAtTime(240, t);
          flt.frequency.linearRampToValueAtTime(620, t + 0.22);
          flt.frequency.linearRampToValueAtTime(180, t + 0.45);
          const g = ac.createGain();
          g.gain.setValueAtTime(0.18, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
          src.connect(flt);
          flt.connect(g);
          g.connect(ac.destination);
          src.start(t);
        } catch (e) {}
      }

      /* =====================================================================
         3. NEON GRAFFITI PALETTE & AVATAR IMAGE CACHE
         ===================================================================== */
      const SPLAT_PALETTES = [
        { fill: '#ff2e93', glow: '#ff77c8', dark: '#a80c59', accent: '#ffe1f2' }, // Hot Pink
        { fill: '#00e5ff', glow: '#7ef3ff', dark: '#007d94', accent: '#e0fbff' }, // Neon Cyan
        { fill: '#ff6d00', glow: '#ffab40', dark: '#a84200', accent: '#fff0db' }, // Vivid Orange
        { fill: '#22e555', glow: '#86efac', dark: '#0d7a2b', accent: '#dcfce7' }, // Acid Green
        { fill: '#facc15', glow: '#fef08a', dark: '#a16207', accent: '#fefce8' }, // Cyber Yellow
        { fill: '#a855f7', glow: '#d8b4fe', dark: '#581c87', accent: '#f3e8ff' }, // Electric Violet
        { fill: '#f43f5e', glow: '#fda4af', dark: '#881337', accent: '#ffe4e6' }, // Neon Crimson
        { fill: '#38bdf8', glow: '#bae6fd', dark: '#0369a1', accent: '#e0f2fe' }  // Sky Neon
      ];

      const avatarCache = new Map();
      function getAvatarEntry(url) {
        if (!url || typeof url !== 'string' || !url.startsWith('http')) return null;
        if (avatarCache.has(url)) return avatarCache.get(url);
        const entry = { img: new Image(), loaded: false, failed: false };
        entry.img.crossOrigin = 'anonymous';
        entry.img.onload = () => { entry.loaded = true; };
        entry.img.onerror = () => {
          // Retry without crossOrigin if CORS blocked (still drawable on canvas if not read back)
          if (entry.img.crossOrigin) {
            const retryImg = new Image();
            retryImg.onload = () => { entry.img = retryImg; entry.loaded = true; };
            retryImg.onerror = () => { entry.failed = true; };
            retryImg.src = url;
          } else {
            entry.failed = true;
          }
        };
        entry.img.src = url;
        avatarCache.set(url, entry);
        if (avatarCache.size > 160) {
          const oldest = avatarCache.keys().next().value;
          avatarCache.delete(oldest);
        }
        return entry;
      }

      // User-Uploaded Magenta Cyber Assault Rifle PNG Sprite Frames (gif/riflekanan/layer_0..5.png)
      const RIFLE_FRAME_SOURCES = [
        'gif/riflekanan/layer_0.png', // 0: Equip raise start
        'gif/riflekanan/layer_1.png', // 1: Equip raise mid
        'gif/riflekanan/layer_2.png', // 2: Equip settle
        'gif/riflekanan/layer_3.png', // 3: Fire recoil kick A
        'gif/riflekanan/layer_4.png', // 4: Fire recoil kick B
        'gif/riflekanan/layer_5.png'  // 5: Full ready / aiming pose
      ];
      const RIFLE_MUZZLE_NORM = [
        { x: 0.310, y: 0.890 }, // layer_0
        { x: 0.330, y: 0.680 }, // layer_1
        { x: 0.355, y: 0.535 }, // layer_2
        { x: 0.655, y: 0.168 }, // layer_3
        { x: 0.655, y: 0.168 }, // layer_4
        { x: 0.422, y: 0.342 }  // layer_5
      ];
      const RIFLE_BREECH_NORM = [
        { x: 0.850, y: 0.960 }, // layer_0
        { x: 0.860, y: 0.880 }, // layer_1
        { x: 0.870, y: 0.800 }, // layer_2
        { x: 0.930, y: 0.670 }, // layer_3
        { x: 0.930, y: 0.670 }, // layer_4
        { x: 0.875, y: 0.700 }  // layer_5
      ];
      const rifleSprites = RIFLE_FRAME_SOURCES.map((src) => {
        const img = new Image();
        const entry = { img, loaded: false };
        img.onload = () => { entry.loaded = true; };
        img.src = src;
        return entry;
      });
      let giftSideCounter = 0;

      // User-Uploaded Purple Cyber Shotgun PNG Sprite Frames (gif/shotgun/layer_0..4.png)
      const SHOTGUN_FRAME_SOURCES = [
        'gif/shotgun/layer_0.png', // 0: Equip raise start (low)
        'gif/shotgun/layer_1.png', // 1: Equip raise mid
        'gif/shotgun/layer_2.png', // 2: Level aim / recoil dip recovery
        'gif/shotgun/layer_3.png', // 3: Full ready / aiming pose
        'gif/shotgun/layer_4.png'  // 4: Peak firing recoil kick-up
      ];
      const SHOTGUN_MUZZLE_NORM = [
        { x: 0.405, y: 0.805 }, // layer_0
        { x: 0.460, y: 0.480 }, // layer_1
        { x: 0.475, y: 0.390 }, // layer_2
        { x: 0.575, y: 0.210 }, // layer_3
        { x: 0.675, y: 0.145 }  // layer_4
      ];
      const SHOTGUN_BREECH_NORM = [
        { x: 0.890, y: 0.950 }, // layer_0
        { x: 0.900, y: 0.860 }, // layer_1
        { x: 0.910, y: 0.820 }, // layer_2
        { x: 0.920, y: 0.780 }, // layer_3
        { x: 0.940, y: 0.720 }  // layer_4
      ];
      const shotgunSprites = SHOTGUN_FRAME_SOURCES.map((src) => {
        const img = new Image();
        const entry = { img, loaded: false };
        img.onload = () => { entry.loaded = true; };
        img.src = src;
        return entry;
      });

      // User-Uploaded Dual-Hand Cyber Pistol PNG Sprite Frames (gif/pistol/layer_0..4.png)
      const PISTOL_FRAME_SOURCES = [
        'gif/pistol/layer_0.png', // 0: Equip draw start (low)
        'gif/pistol/layer_1.png', // 1: Equip mid raise
        'gif/pistol/layer_2.png', // 2: Settle / recoil recovery dip
        'gif/pistol/layer_3.png', // 3: Full ready / aiming pose
        'gif/pistol/layer_4.png'  // 4: Peak firing recoil kick-up
      ];
      const PISTOL_MUZZLE_NORM = [
        { x: 0.620, y: 0.495 }, // layer_0
        { x: 0.600, y: 0.335 }, // layer_1
        { x: 0.530, y: 0.285 }, // layer_2
        { x: 0.585, y: 0.215 }, // layer_3
        { x: 0.545, y: 0.095 }  // layer_4
      ];
      const PISTOL_BREECH_NORM = [
        { x: 0.460, y: 0.720 }, // layer_0
        { x: 0.440, y: 0.580 }, // layer_1
        { x: 0.415, y: 0.520 }, // layer_2
        { x: 0.425, y: 0.460 }, // layer_3
        { x: 0.390, y: 0.365 }  // layer_4
      ];
      const pistolSprites = PISTOL_FRAME_SOURCES.map((src) => {
        const img = new Image();
        const entry = { img, loaded: false };
        img.onload = () => { entry.loaded = true; };
        img.src = src;
        return entry;
      });

      // User-Uploaded Gloved Finger-Heart PNG Sprite Frames (gif/fingerheart/layer_0..1.png)
      const HEART_FRAME_SOURCES = [
        'gif/fingerheart/layer_0.png',
        'gif/fingerheart/layer_1.png'
      ];
      const heartSprites = HEART_FRAME_SOURCES.map((src) => {
        const img = new Image();
        const entry = { img, loaded: false };
        img.onload = () => { entry.loaded = true; };
        img.src = src;
        return entry;
      });

      /* =====================================================================
         4. WORLD STATE: PANNING CONCRETE WALL, SLOTS, SPLATS, BUGS, PHYSICS
         ===================================================================== */
      let cameraX = 0;
      let targetCameraX = 0;
      let wallPageIndex = 0;
      let currentSlotIndex = 0;

      // Dynamic First-Person Camera FX (shooting zoom-in/out, recoil kick, & wall-pan walking motion)
      const cameraFx = {
        zoom: 1.0,
        zoomVel: 0,
        focusX: 0.5,
        focusY: 0.42,
        shakeAmp: 0,
        shakeX: 0,
        shakeY: 0,
        shakeRoll: 0,
        panActive: false,
        panStartX: 0,
        panTargetX: 0,
        panProgress: 1,
        panDuration: 0.92,
        panBlend: 0,
        panDir: 1,
        walkPhase: 0,
        walkBobX: 0,
        walkBobY: 0,
        strafeRoll: 0,
        panZoomOffset: 0,
        weaponBobX: 0,
        weaponBobY: 0,
        weaponTilt: 0
      };
      const GRID_COLS = 4;
      const GRID_ROWS = 3;
      const SLOTS_PER_WALL = GRID_COLS * GRID_ROWS; // 12 graffiti slots per concrete panel

      const wallSplats = [];       // Committed paint splats on the world wall (worldX, y)
      const wallBulletHoles = [];  // Host Rifle bullet holes on wall (no paint, no 'H' badge)
      const projectiles = [];      // Flying paintballs & Host rifle bullets from muzzle -> wall target
      const particles = [];        // Paint spray droplets, concrete dust & sparks
      const floorBalls = [];       // Bouncing 3D paintballs on the floor
      const floorPuddles = [];     // Flat glossy neon paint puddles on floor
      const floatingBanners = [];  // "KECOA CRUSHED!", "KELABANG SPLAT!", etc.
      const floatingHearts = [];   // 3D glossy hearts rising during Finger-Heart pose
      const bugs = [];             // Crawling cockroaches & centipedes on wall
      const bugSplats = [];        // Temporary red blood splatters (with drips) that fade out on wall
      const bugFragments = [];     // Split/shattered bug & gecko body parts tumbling down to the floor

      // Action queue so rapid live events animate smoothly one by one
      const shotQueue = [];
      let activeAction = null;

      // Contributor leaderboard
      const contributorScores = new Map();
      const topContribNameEl = document.getElementById('topContribName');

      function recordContribution(name, points) {
        const clean = (name || 'Penonton').trim();
        if (!clean) return;
        const nextScore = (contributorScores.get(clean) || 0) + points;
        contributorScores.set(clean, nextScore);
        let bestName = clean;
        let bestScore = -1;
        for (const [k, v] of contributorScores.entries()) {
          if (v > bestScore) { bestScore = v; bestName = k; }
        }
        if (topContribNameEl) {
          topContribNameEl.textContent = `${bestName} (${bestScore})`;
        }
      }

      // Crosshair & Weapon state
      const weaponState = {
        mode: 'rifle',          // Default idle weapon: 'rifle' ('shotgun' | 'pistol' | 'rifle' | 'heart')
        aimX: 0.5,              // Normalized screen X (0..1)
        aimY: 0.42,             // Normalized screen Y (0..1)
        targetAimX: 0.5,
        targetAimY: 0.42,
        recoil: 0,              // 0..1 kickback impulse
        muzzleFlash: 0,         // 0..1 flash glow
        muzzleColor: '#ff2e93',
        tracerAlpha: 0,
        tracerColor: '#ff52d9',
        tracerStartX: 0,
        tracerStartY: 0,
        tracerEndX: 0,
        tracerEndY: 0,
        sideSign: 1,            // 1 = native orientation, -1 = mirrored horizontally
        sideBlend: 1,           // Smoothly interpolated -1..1
        heartTimer: 0,          // > 0 shows Finger-Heart pose
        heartDuration: 2.8,
        heartPop: 0,            // 0..1 rise-in animation
        rifleEquipProgress: 1,  // 0..1 animates layer_0 -> layer_1 -> layer_2 -> layer_5
        rifleShotToggle: false, // Alternates layer_3 / layer_4 during rapid burst
        shotgunEquipProgress: 1,// 0..1 animates layer_0 -> layer_1 -> layer_2 -> layer_3
        pistolEquipProgress: 1, // 0..1 animates layer_0 -> layer_1 -> layer_2 -> layer_3
        swayPhase: 0,
        idleTime: 0,
        combatAimBlend: 0       // 0 = normal upright idle stance, 1 = barrel aligned to shot target
      };

      // Lightning state
      const lightning = {
        alpha: 0,
        nextBoltIn: 3.5,
        boltPoints: []
      };

      // Deterministic pseudo-random helper for wall cracks & grime per wall tile
      function seededRand(seed) {
        let s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
        return s - Math.floor(s);
      }

      /* =====================================================================
         5. BUGS & GECKO (CICAK) SYSTEM WITH SPLIT DEBRIS & FADING BLOOD SPLAT
         ===================================================================== */
      let bugsEnabled = true;
      let lightningEnabled = true;

      // Single-PNG realistic top-down sprites (head pointing UP) animated procedurally via spine-strip deformation!
      const BUG_SPRITE_SOURCES = {
        roach: 'img/bugs/kecoa.png',
        gecko: 'img/bugs/cicak.png',
        centipede: 'img/bugs/kelabang.png'
      };
      const bugSprites = {};
      Object.keys(BUG_SPRITE_SOURCES).forEach((k) => {
        const img = new Image();
        const entry = { img, loaded: false };
        img.onload = () => { entry.loaded = true; };
        img.src = BUG_SPRITE_SOURCES[k];
        bugSprites[k] = entry;
      });

      function spawnBug(forceType) {
        const { wallTop, wallBottom } = getLayout();
        let type = forceType;
        if (!type) {
          const r = Math.random();
          type = r < 0.40 ? 'roach' : (r < 0.74 ? 'gecko' : 'centipede');
        }
        const fromLeft = Math.random() < 0.5;
        const startX = cameraX + (fromLeft ? -36 : W + 36);
        const startY = wallTop + 30 + Math.random() * (wallBottom - wallTop - 68);
        const angle = fromLeft
          ? (Math.random() - 0.5) * 0.85
          : Math.PI + (Math.random() - 0.5) * 0.85;
        const speed = type === 'gecko'
          ? (52 + Math.random() * 32)
          : (type === 'roach' ? (44 + Math.random() * 36) : (34 + Math.random() * 24));
        const scale = type === 'gecko'
          ? (0.95 + Math.random() * 0.25)
          : (type === 'roach' ? (0.88 + Math.random() * 0.28) : (0.92 + Math.random() * 0.24));
        const segCount = type === 'centipede' ? 11 : (type === 'gecko' ? 10 : 1);
        const segSpacing = (type === 'gecko' ? 9.2 : 9.2) * scale;
        const segments = [];
        for (let i = 0; i < segCount; i++) {
          segments.push({
            x: startX - Math.cos(angle) * i * segSpacing,
            y: startY - Math.sin(angle) * i * segSpacing
          });
        }
        bugs.push({
          type,
          x: startX,
          y: startY,
          angle,
          turnVel: 0,
          speed,
          legPhase: Math.random() * Math.PI * 2,
          scale,
          pauseTimer: 0,
          moveTimer: 1.2 + Math.random() * 1.5,
          segments,
          alive: true
        });
      }

      function initInitialBugs() {
        bugs.length = 0;
        if (!bugsEnabled) return;
        const { wallTop, wallBottom } = getLayout();
        const wallH = wallBottom - wallTop;

        spawnBug('roach');
        const r1 = bugs[bugs.length - 1];
        r1.x = cameraX + W * 0.20;
        r1.y = wallTop + wallH * 0.62;

        spawnBug('gecko');
        const g1 = bugs[bugs.length - 1];
        g1.x = cameraX + W * 0.54;
        g1.y = wallTop + wallH * 0.34;
        g1.angle = -0.35;
        g1.segments.forEach((s, idx) => {
          s.x = g1.x - Math.cos(g1.angle) * idx * 9.2 * g1.scale;
          s.y = g1.y - Math.sin(g1.angle) * idx * 9.2 * g1.scale;
        });

        spawnBug('centipede');
        const c = bugs[bugs.length - 1];
        c.x = cameraX + W * 0.80;
        c.y = wallTop + wallH * 0.18;
        c.segments.forEach((s, idx) => { s.x = c.x + idx * 9.2 * c.scale; s.y = c.y; });
      }

      function spawnBugDebris(b, hitWorldX, hitY) {
        const { wallBottom } = getLayout();
        const baseFloorY = wallBottom + 20 + Math.random() * Math.max(24, (H - wallBottom) * 0.45);
        const pushFrag = (bugType, part, wx, wy, vx, vy, rot, vrot, scale, extra) => {
          bugFragments.push(Object.assign({
            bugType,
            part,
            worldX: wx,
            y: wy,
            vx,
            vy,
            rot,
            vrot,
            scale,
            floorY: Math.min(H - 12, baseFloorY + (Math.random() - 0.5) * 26),
            bounces: 0,
            age: 0,
            holdLife: 2.0 + Math.random() * 0.8,
            fadeLife: 1.1,
            wigglePhase: Math.random() * Math.PI * 2
          }, extra || {}));
        };

        const sc = b.scale || 1;
        const baseRot = b.angle + Math.PI * 0.5;

        if (b.type === 'roach') {
          pushFrag('roach', 'roach_front', b.x - 4, b.y - 4, -62 - Math.random() * 68, -145 - Math.random() * 75, baseRot - 0.3, -9 - Math.random() * 7, sc, {
            v0: 0.0, v1: 0.48, bodyH: 58 * sc, cutTop: false, cutBottom: true
          });
          pushFrag('roach', 'roach_rear', b.x + 5, b.y + 4, 60 + Math.random() * 68, -115 - Math.random() * 70, baseRot + 0.4, 8 + Math.random() * 7, sc, {
            v0: 0.48, v1: 1.0, bodyH: 58 * sc, cutTop: true, cutBottom: false
          });
          for (let l = 0; l < 3; l++) {
            const ang = Math.random() * Math.PI * 2;
            pushFrag('roach', 'bug_leg', b.x, b.y, Math.cos(ang) * (70 + Math.random() * 75), -100 - Math.random() * 90, ang, (Math.random() - 0.5) * 22, sc);
          }
        } else if (b.type === 'gecko') {
          const segs = b.segments || [];
          const pHead = segs[1] || { x: b.x, y: b.y };
          const pMid = segs[4] || { x: b.x + 6, y: b.y + 4 };
          const pTail = segs[7] || { x: b.x - 6, y: b.y + 6 };
          const totalH = 84 * sc;
          pushFrag('gecko', 'gecko_head', pHead.x, pHead.y, -68 - Math.random() * 62, -150 - Math.random() * 75, baseRot - 0.25, -8 - Math.random() * 6, sc, {
            v0: 0.0, v1: 0.36, bodyH: totalH, cutTop: false, cutBottom: true
          });
          pushFrag('gecko', 'gecko_torso', pMid.x, pMid.y, 54 + Math.random() * 65, -120 - Math.random() * 70, baseRot + 0.35, 7 + Math.random() * 6, sc, {
            v0: 0.36, v1: 0.64, bodyH: totalH, cutTop: true, cutBottom: true
          });
          pushFrag('gecko', 'gecko_tail', pTail.x, pTail.y, (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 58), -175 - Math.random() * 80, baseRot + 1.1, (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 8), sc, {
            v0: 0.64, v1: 1.0, bodyH: totalH, cutTop: true, cutBottom: false, wriggleTail: true
          });
        } else {
          const segs = b.segments || [{ x: b.x, y: b.y }];
          const pieces = 5;
          const totalH = 94 * sc;
          for (let p = 0; p < pieces; p++) {
            const segIdx = Math.min(segs.length - 1, Math.round((p + 0.5) / pieces * (segs.length - 1)));
            const s = segs[segIdx];
            const dirX = (s.x - hitWorldX) * 2.2 + (Math.random() - 0.5) * 125;
            const dirY = -115 - Math.random() * 120;
            pushFrag('centipede', 'centipede_chunk', s.x, s.y, dirX, dirY, baseRot + (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 20, sc, {
              v0: p / pieces,
              v1: (p + 1) / pieces,
              bodyH: totalH,
              cutTop: p > 0,
              cutBottom: p < pieces - 1,
              stripeAlt: p % 2 === 0
            });
          }
        }
        if (bugFragments.length > 48) {
          bugFragments.splice(0, bugFragments.length - 48);
        }
      }

      function updateBugs(dt) {
        // 1. Update fading red blood splatters & slow wall drips
        for (let i = bugSplats.length - 1; i >= 0; i--) {
          const bs = bugSplats[i];
          bs.age += dt;
          if (bs.drips) {
            for (let d = 0; d < bs.drips.length; d++) {
              const dr = bs.drips[d];
              if (dr.len < dr.maxLen) {
                dr.len = Math.min(dr.maxLen, dr.len + dr.speed * dt);
              }
            }
          }
          const totalLife = bs.holdDuration + bs.fadeDuration;
          if (bs.age <= bs.holdDuration) {
            bs.alpha = 1;
          } else {
            bs.alpha = Math.max(0, 1 - (bs.age - bs.holdDuration) / bs.fadeDuration);
          }
          if (bs.age >= totalLife) {
            bugSplats.splice(i, 1);
          }
        }

        // 2. Update tumbling split/shattered bug & gecko body parts falling to floor
        for (let i = bugFragments.length - 1; i >= 0; i--) {
          const f = bugFragments[i];
          f.age += dt;
          f.wigglePhase += dt * 18;
          if (f.y < f.floorY || f.vy < 0) {
            f.vy += 880 * dt;
            f.worldX += f.vx * dt;
            f.y += f.vy * dt;
            f.rot += f.vrot * dt;
            if (f.y >= f.floorY) {
              f.y = f.floorY;
              if (f.bounces < 2 && Math.abs(f.vy) > 95) {
                f.vy = -Math.abs(f.vy) * 0.34;
                f.vx *= 0.55;
                f.vrot *= 0.45;
                f.bounces += 1;
              } else {
                f.vy = 0;
                f.vx *= 0.15;
                f.vrot = 0;
                f.bounces = 3;
              }
            }
          } else {
            f.worldX += f.vx * dt;
            f.vx *= Math.max(0, 1 - dt * 10);
          }
          if (f.age >= f.holdLife + f.fadeLife) {
            bugFragments.splice(i, 1);
          }
        }

        if (!bugsEnabled) {
          bugs.length = 0;
          return;
        }
        const { wallTop, wallBottom } = getLayout();
        if (bugs.length < 5 && Math.random() < dt * 0.65) {
          spawnBug();
        }
        for (let i = bugs.length - 1; i >= 0; i--) {
          const b = bugs[i];

          let moveFactor = 1;
          if (b.type === 'gecko') {
            if (b.pauseTimer > 0) {
              b.pauseTimer -= dt;
              moveFactor = 0;
              b.legPhase += dt * 3.5;
              if (b.pauseTimer <= 0) {
                b.moveTimer = 1.1 + Math.random() * 1.6;
                b.turnVel += (Math.random() - 0.5) * 1.4;
              }
            } else {
              b.moveTimer -= dt;
              b.legPhase += dt * 16;
              if (b.moveTimer <= 0 && Math.random() < 0.72) {
                b.pauseTimer = 0.55 + Math.random() * 1.15;
              } else if (b.moveTimer <= 0) {
                b.moveTimer = 1.0 + Math.random() * 1.2;
              }
            }
          } else {
            b.legPhase += dt * (b.type === 'roach' ? 24 : 20);
          }

          if (moveFactor > 0) {
            b.turnVel += (Math.random() - 0.5) * dt * (b.type === 'gecko' ? 3.2 : 4.5);
            b.turnVel *= Math.pow(0.25, dt);
            b.angle += b.turnVel * dt;

            if (b.y < wallTop + 24) b.angle += (Math.PI * 0.5 - b.angle) * dt * 2.6;
            if (b.y > wallBottom - 24) b.angle += (-Math.PI * 0.5 - b.angle) * dt * 2.6;

            const wobble = b.type === 'centipede'
              ? Math.sin(b.legPhase * 0.45) * 0.35
              : (b.type === 'gecko' ? Math.sin(b.legPhase * 0.55) * 0.14 : 0);
            b.x += Math.cos(b.angle + wobble) * b.speed * moveFactor * dt;
            b.y += Math.sin(b.angle + wobble) * b.speed * moveFactor * dt;
            b.y = Math.max(wallTop + 16, Math.min(wallBottom - 16, b.y));
          }

          if (b.type === 'centipede' || b.type === 'gecko') {
            b.segments[0].x = b.x;
            b.segments[0].y = b.y;
            const segDist = 9.2 * b.scale;
            for (let s = 1; s < b.segments.length; s++) {
              const prev = b.segments[s - 1];
              const cur = b.segments[s];
              const dx = cur.x - prev.x;
              const dy = cur.y - prev.y;
              const d = Math.hypot(dx, dy) || 0.001;
              cur.x = prev.x + (dx / d) * segDist;
              cur.y = prev.y + (dy / d) * segDist;
            }
          }

          const sx = b.x - cameraX;
          if (sx < -130 || sx > W + 130) {
            bugs.splice(i, 1);
          }
        }
      }

      function checkBugHit(worldX, worldY, hitRadius, killerName) {
        if (!bugsEnabled) return;
        for (let i = bugs.length - 1; i >= 0; i--) {
          const b = bugs[i];
          const reach = hitRadius + (b.type === 'gecko' ? 26 : (b.type === 'centipede' ? 24 : 26));
          let hit = Math.hypot(b.x - worldX, b.y - worldY) <= reach;
          let impactX = b.x;
          let impactY = b.y;
          if (!hit && b.segments && b.segments.length > 1) {
            for (let s = 1; s < b.segments.length; s++) {
              if (Math.hypot(b.segments[s].x - worldX, b.segments[s].y - worldY) <= reach) {
                hit = true;
                impactX = b.segments[s].x;
                impactY = b.segments[s].y;
                break;
              }
            }
          }
          if (hit) {
            bugs.splice(i, 1);
            playBugSquish();

            // 1. Temporary red blood splatter on wall with slow gravity drips (auto-fades out!)
            const splatR = b.type === 'gecko' ? 26 : (b.type === 'centipede' ? 25 : 21);
            const dripCount = b.type === 'gecko' ? 3 : 2;
            const drips = [];
            for (let d = 0; d < dripCount; d++) {
              drips.push({
                offX: (Math.random() - 0.5) * splatR * 1.1,
                startY: (Math.random() - 0.2) * splatR * 0.4,
                len: 2,
                maxLen: 14 + Math.random() * 24,
                speed: 8 + Math.random() * 11,
                width: 1.8 + Math.random() * 1.8
              });
            }
            bugSplats.push({
              worldX: impactX,
              y: impactY,
              radius: splatR,
              alpha: 1,
              seed: Math.random() * 100,
              age: 0,
              holdDuration: 3.6 + Math.random() * 1.4,
              fadeDuration: 2.2,
              drips
            });

            // 2. Split & shatter body into realistic tumbling parts falling down to the floor!
            spawnBugDebris(b, impactX, impactY);

            // 3. Red crimson blood mist & droplets bursting from hit
            const bloodPalette = ['#7f1d1d', '#991b1b', '#dc2626', '#ef4444'];
            for (let k = 0; k < 16; k++) {
              const ang = Math.random() * Math.PI * 2;
              const spd = 60 + Math.random() * 150;
              particles.push({
                x: impactX - cameraX,
                y: impactY,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 40,
                r: 2.2 + Math.random() * 3.8,
                color: bloodPalette[Math.floor(Math.random() * bloodPalette.length)],
                life: 0.48 + Math.random() * 0.28,
                maxLife: 0.76
              });
            }
          }
        }
      }

      /* =====================================================================
         6. GRAFFITI SLOT ALLOCATION & SMOOTH WALL PANNING
         ===================================================================== */
      function getSlotWorldPos(pageIdx, slotIdx) {
        const { wallTop, wallBottom } = getLayout();
        const col = slotIdx % GRID_COLS;
        const row = Math.floor(slotIdx / GRID_COLS);
        const padX = W * 0.12;
        const usableW = W - padX * 2;
        const colStep = GRID_COLS > 1 ? usableW / (GRID_COLS - 1) : 0;
        const padTop = (wallBottom - wallTop) * 0.13;
        const padBot = (wallBottom - wallTop) * 0.27;
        const usableH = (wallBottom - wallTop) - padTop - padBot;
        const rowStep = GRID_ROWS > 1 ? usableH / (GRID_ROWS - 1) : 0;

        // Slight organic street-graffiti jitter so it looks natural
        const jitterX = (seededRand(pageIdx * 31 + slotIdx * 7) - 0.5) * (W * 0.026);
        const jitterY = (seededRand(pageIdx * 47 + slotIdx * 13) - 0.5) * 8;

        return {
          worldX: pageIdx * W + padX + col * colStep + jitterX,
          y: wallTop + padTop + row * rowStep + jitterY
        };
      }

      function panToFreshWall() {
        wallPageIndex += 1;
        currentSlotIndex = 0;
        const prevCamX = cameraX;
        targetCameraX = wallPageIndex * W;
        cameraFx.panActive = true;
        cameraFx.panStartX = prevCamX;
        cameraFx.panTargetX = targetCameraX;
        cameraFx.panProgress = 0;
        cameraFx.panDuration = 0.92;
        cameraFx.panDir = targetCameraX >= prevCamX ? 1 : -1;
        playWallWhoosh();
        // Prune very old splats from > 2 walls ago to keep 60fps rock-solid
        const cutoffX = (wallPageIndex - 2) * W;
        while (wallSplats.length > 0 && wallSplats[0].worldX < cutoffX) {
          wallSplats.shift();
        }
        while (bugSplats.length > 0 && bugSplats[0].worldX < cutoffX) {
          bugSplats.shift();
        }
        while (wallBulletHoles.length > 0 && wallBulletHoles[0].worldX < cutoffX) {
          wallBulletHoles.shift();
        }
      }

      function createSplatGeometry(seed, radius, isBig) {
        const lobes = isBig ? 18 : 14;
        const points = [];
        for (let i = 0; i < lobes; i++) {
          const a = (i / lobes) * Math.PI * 2;
          const rMult = 0.78 + seededRand(seed + i * 3.7) * 0.48 + (i % 2 === 0 ? 0.14 : -0.06);
          points.push({ a, r: radius * rMult });
        }
        const drips = [];
        const dripCount = isBig ? 7 : 4;
        for (let i = 0; i < dripCount; i++) {
          const offsetX = (seededRand(seed + 40 + i * 5.1) - 0.5) * radius * 1.45;
          const len = radius * (0.45 + seededRand(seed + 70 + i * 2.3) * 0.95);
          const thick = (isBig ? 5.5 : 3.6) + seededRand(seed + 90 + i) * 4.5;
          drips.push({ offsetX, len, thick, progress: 0 });
        }
        const droplets = [];
        const dropCount = isBig ? 14 : 9;
        for (let i = 0; i < dropCount; i++) {
          const a = seededRand(seed + 110 + i * 9.3) * Math.PI * 2;
          const dist = radius * (1.12 + seededRand(seed + 130 + i * 4.1) * 0.62);
          const dr = (isBig ? 3.5 : 2.2) + seededRand(seed + 150 + i) * (isBig ? 6 : 3.8);
          droplets.push({ dx: Math.cos(a) * dist, dy: Math.sin(a) * dist, r: dr });
        }
        return { points, drips, droplets };
      }

      function commitGraffitiSplat(worldX, y, job, palette, isBig) {
        const baseR = isBig
          ? Math.min(W * 0.255, 112)
          : Math.min(W * 0.112, 48);
        const seed = Math.random() * 1000;
        const geom = createSplatGeometry(seed, baseR, isBig);
        const splat = {
          worldX,
          y,
          radius: baseR,
          palette,
          geom,
          isBig,
          username: job.username || 'Penonton',
          avatarUrl: job.avatarUrl || '',
          avatarEntry: getAvatarEntry(job.avatarUrl),
          eventType: job.eventType || 'join',
          giftLabel: job.giftLabel || '',
          scale: 0.05,
          scaleVel: 0,
          createdAt: performance.now(),
          thankYouAlpha: isBig ? 1 : 0
        };
        wallSplats.push(splat);
        if (wallSplats.length > 48) wallSplats.shift();

        // Check if any cockroach/centipede was crushed by this paint splat!
        checkBugHit(worldX, y, baseR * 0.95, splat.username);

        // Spawn paint spray particles & bouncing floor paintballs!
        const screenX = worldX - cameraX;
        const pCount = isBig ? 32 : 16;
        for (let i = 0; i < pCount; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = (isBig ? 95 : 55) + Math.random() * (isBig ? 220 : 140);
          particles.push({
            x: screenX,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 45,
            r: (isBig ? 3.5 : 2.2) + Math.random() * 5,
            color: i % 4 === 0 ? palette.glow : palette.fill,
            life: 0.45 + Math.random() * 0.35,
            maxLife: 0.8
          });
        }

        // Bouncing paintballs falling onto the concrete floor (just like the video!)
        const ballCount = isBig ? 6 : 2 + Math.floor(Math.random() * 2);
        const { wallBottom } = getLayout();
        for (let i = 0; i < ballCount; i++) {
          const ballPalette = (isBig && i % 2 === 1)
            ? SPLAT_PALETTES[Math.floor(Math.random() * SPLAT_PALETTES.length)]
            : palette;
          floorBalls.push({
            x: screenX + (Math.random() - 0.5) * 32,
            y: y + (Math.random() - 0.5) * 20,
            vx: (Math.random() - 0.5) * 165,
            vy: -40 - Math.random() * 110,
            r: 6 + Math.random() * 4.5,
            color: ballPalette.fill,
            highlight: ballPalette.accent,
            dark: ballPalette.dark,
            floorY: wallBottom + 18 + Math.random() * (H - wallBottom - 40),
            bounces: 0,
            maxBounces: 2 + Math.floor(Math.random() * 2)
          });
        }
      }

      /* =====================================================================
         7. SHOOTING & ACTION QUEUE CONTROLLER
         ===================================================================== */
      function queueGraffitiAction(job) {
        if (shotQueue.length > 28) {
          // Keep gifts prioritized if queue gets busy during viral stream
          if (job.eventType !== 'gift') return;
          shotQueue.shift();
        }
        shotQueue.push(job);
      }

      function getCurrentRifleFrameIndex() {
        const eq = weaponState.rifleEquipProgress;
        if (eq < 0.28) return 0;
        if (eq < 0.56) return 1;
        if (eq < 0.84) return 2;
        if (weaponState.recoil > 0.24) {
          return weaponState.recoil > 0.56
            ? (weaponState.rifleShotToggle ? 3 : 4)
            : (weaponState.rifleShotToggle ? 4 : 3);
        }
        return 5;
      }

      // Shared vector-aligned barrel solver: rotates weapon sprite around wrist/stock pivot
      // so Breech -> Muzzle -> Bullet -> Target form ONE straight collinear line!
      function computeAlignedWeaponLayout(cfg) {
        const {
          img, flip, drawW, drawH,
          pivotNorm, pivotScreenX, pivotScreenY,
          breechNorm, muzzleNorm,
          minRotNative, maxRotNative, alignWeight
        } = cfg;

        const targetX = weaponState.aimX * W;
        const targetY = weaponState.aimY * H;

        // Flipped unrotated local vectors relative to pivot
        const bfx = flip * (breechNorm.x - pivotNorm.x) * drawW;
        const bfy = (breechNorm.y - pivotNorm.y) * drawH;
        const mfx = flip * (muzzleNorm.x - pivotNorm.x) * drawW;
        const mfy = (muzzleNorm.y - pivotNorm.y) * drawH;

        const nativeBoreAngle = Math.atan2(mfy - bfy, mfx - bfx);
        const minRot = flip >= 0 ? minRotNative : -maxRotNative;
        const maxRot = flip >= 0 ? maxRotNative : -minRotNative;

        // Solve exact rotation so rotated bore line passes straight through (targetX, targetY)
        let rot = 0;
        const wAlign = Math.max(0, Math.min(1, alignWeight));
        if (wAlign > 0.001) {
          for (let iter = 0; iter < 2; iter++) {
            const c = Math.cos(rot);
            const s = Math.sin(rot);
            const bx = pivotScreenX + bfx * c - bfy * s;
            const by = pivotScreenY + bfx * s + bfy * c;
            const desiredAngle = Math.atan2(targetY - by, targetX - bx);
            let delta = desiredAngle - nativeBoreAngle;
            while (delta > Math.PI) delta -= Math.PI * 2;
            while (delta < -Math.PI) delta += Math.PI * 2;
            rot = Math.max(minRot, Math.min(maxRot, delta)) * wAlign;
          }
        }

        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);
        const muzzleX = pivotScreenX + mfx * cosR - mfy * sinR;
        const muzzleY = pivotScreenY + mfx * sinR + mfy * cosR;

        return {
          img, flip, drawW, drawH,
          pivotNorm, pivotScreenX, pivotScreenY,
          rot, muzzleX, muzzleY
        };
      }

      function drawAlignedWeaponSprite(layout, flashScale) {
        // Neon paint muzzle flash at exact rotated barrel tip
        drawMuzzleBurst(layout.muzzleX, layout.muzzleY, flashScale, weaponState.muzzleColor);

        ctx.save();
        ctx.translate(layout.pivotScreenX, layout.pivotScreenY);
        ctx.rotate(layout.rot);
        if (layout.flip < 0) {
          ctx.scale(-1, 1);
        }
        ctx.drawImage(
          layout.img,
          -layout.pivotNorm.x * layout.drawW,
          -layout.pivotNorm.y * layout.drawH,
          layout.drawW,
          layout.drawH
        );
        ctx.restore();
      }

      function getRifleSpriteLayout(frameIdx) {
        const entry = rifleSprites[frameIdx] || rifleSprites[5];
        if (!entry || !entry.loaded || !entry.img.naturalWidth) return null;
        const img = entry.img;
        const aspect = img.naturalHeight / img.naturalWidth;
        const drawW = Math.min(W * 0.90, H * 0.56);
        const drawH = drawW * aspect;
        const flip = weaponState.sideSign >= 0 ? 1 : -1;
        const swayX = Math.sin(weaponState.swayPhase) * 2.5;
        const swayY = Math.cos(weaponState.swayPhase * 1.3) * 2.0;
        const kick = weaponState.recoil;
        const combat = weaponState.combatAimBlend;
        const aimShiftX = (weaponState.aimX - 0.5) * W * 0.14 * combat;
        const lowerDrop = Math.max(0, (weaponState.aimY - 0.34) * H * 0.18) * combat;

        // Anchored cleanly to bottom-right (flip +1) or bottom-left (flip -1) so barrel faces inward toward target
        const pivotNorm = (frameIdx === 3 || frameIdx === 4)
          ? { x: 0.92, y: 0.93 }
          : { x: 0.90, y: 0.92 };
        const pivotScreenX = W * 0.5 + flip * W * 0.48 + aimShiftX + swayX + flip * kick * 6;
        const pivotScreenY = H * 1.07 + lowerDrop + swayY + kick * 8;
        const alignWeight = Math.min(1, Math.max(0, (weaponState.rifleEquipProgress - 0.30) / 0.52)) * combat;

        return computeAlignedWeaponLayout({
          img, flip, drawW, drawH,
          pivotNorm, pivotScreenX, pivotScreenY,
          breechNorm: RIFLE_BREECH_NORM[frameIdx] || RIFLE_BREECH_NORM[5],
          muzzleNorm: RIFLE_MUZZLE_NORM[frameIdx] || RIFLE_MUZZLE_NORM[5],
          minRotNative: -0.22,
          maxRotNative: 0.38,
          alignWeight
        });
      }

      function renderRifleSprite() {
        const frameIdx = getCurrentRifleFrameIndex();
        const layout = getRifleSpriteLayout(frameIdx);
        if (!layout) {
          renderLongGunFPS(true);
          return;
        }
        drawAlignedWeaponSprite(layout, 1.18);
      }

      function getCurrentShotgunFrameIndex() {
        const eq = weaponState.shotgunEquipProgress;
        if (eq < 0.25) return 0;
        if (eq < 0.55) return 1;
        if (eq < 0.82) return 2;
        if (weaponState.recoil > 0.52) return 4; // Peak upward blast recoil
        if (weaponState.recoil > 0.20) return 2; // Pump recovery dip
        return 3;                                // Full ready aiming stance
      }

      function getShotgunSpriteLayout(frameIdx) {
        const entry = shotgunSprites[frameIdx] || shotgunSprites[3];
        if (!entry || !entry.loaded || !entry.img.naturalWidth) return null;
        const img = entry.img;
        const aspect = img.naturalHeight / img.naturalWidth;
        const drawW = Math.min(W * 0.86, H * 0.54);
        const drawH = drawW * aspect;
        // Native shotgun sits on RIGHT pointing UP-LEFT (+1); flip = -1 mirrors to LEFT pointing UP-RIGHT
        const flip = weaponState.sideSign >= 0 ? 1 : -1;
        const swayX = Math.sin(weaponState.swayPhase) * 2.5;
        const swayY = Math.cos(weaponState.swayPhase * 1.3) * 2.0;
        const kick = weaponState.recoil;
        const combat = weaponState.combatAimBlend;
        const aimShiftX = (weaponState.aimX - 0.5) * W * 0.18 * combat;
        const lowerDrop = Math.max(0, (weaponState.aimY - 0.34) * H * 0.22) * combat;

        const pivotNorm = { x: 0.86, y: 0.94 };
        const pivotScreenX = W * 0.5 + flip * W * 0.40 + aimShiftX + swayX + flip * kick * 6;
        const pivotScreenY = H * 1.05 + lowerDrop + swayY + kick * 8;
        const alignWeight = Math.min(1, Math.max(0, (weaponState.shotgunEquipProgress - 0.30) / 0.52)) * combat;

        return computeAlignedWeaponLayout({
          img, flip, drawW, drawH,
          pivotNorm, pivotScreenX, pivotScreenY,
          breechNorm: SHOTGUN_BREECH_NORM[frameIdx] || SHOTGUN_BREECH_NORM[3],
          muzzleNorm: SHOTGUN_MUZZLE_NORM[frameIdx] || SHOTGUN_MUZZLE_NORM[3],
          minRotNative: -0.34,
          maxRotNative: 0.38,
          alignWeight
        });
      }

      function renderShotgunSprite() {
        const frameIdx = getCurrentShotgunFrameIndex();
        const layout = getShotgunSpriteLayout(frameIdx);
        if (!layout) {
          renderLongGunFPS(false);
          return;
        }
        drawAlignedWeaponSprite(layout, 1.12);
      }

      function getCurrentPistolFrameIndex() {
        const eq = weaponState.pistolEquipProgress;
        if (eq < 0.25) return 0;
        if (eq < 0.55) return 1;
        if (eq < 0.82) return 2;
        if (weaponState.recoil > 0.52) return 4; // Peak firing recoil kick-up
        if (weaponState.recoil > 0.20) return 2; // Recoil recovery dip
        return 3;                                // Full ready aiming stance
      }

      function getPistolSpriteLayout(frameIdx) {
        const entry = pistolSprites[frameIdx] || pistolSprites[3];
        if (!entry || !entry.loaded || !entry.img.naturalWidth) return null;
        const img = entry.img;
        const aspect = img.naturalHeight / img.naturalWidth;
        // Slightly wider foreground base so forearms stay flush at bottom even when pitching way up at Row 1
        const drawW = Math.min(W * 0.96, H * 0.60);
        const drawH = drawW * aspect;
        // Native pistol points UP-RIGHT (+1); flip = -1 mirrors UP-LEFT for left targets
        const flip = weaponState.sideSign >= 0 ? 1 : -1;
        const swayX = Math.sin(weaponState.swayPhase * 1.1) * 2.4;
        const swayY = Math.cos(weaponState.swayPhase * 1.4) * 2.0;
        const kick = weaponState.recoil;

        const combat = weaponState.combatAimBlend;
        // Track target column + offset slightly opposite the barrel lean so bore aligns directly at target
        const aimShiftX = ((weaponState.aimX - 0.5) * W * 0.32 - flip * W * 0.07) * combat;
        // Elevate slightly when aiming high (Row 1) & lower slightly when aiming low (Row 2/3)
        const verticalTrack = (weaponState.aimY - 0.42) * H * 0.16 * combat;

        const pivotNorm = { x: 0.48, y: 0.96 };
        const pivotScreenX = W * 0.5 + aimShiftX + swayX;
        const pivotScreenY = H * 1.07 + verticalTrack + swayY + kick * 8;
        const alignWeight = Math.min(1, Math.max(0, (weaponState.pistolEquipProgress - 0.30) / 0.52)) * combat;

        return computeAlignedWeaponLayout({
          img, flip, drawW, drawH,
          pivotNorm, pivotScreenX, pivotScreenY,
          breechNorm: PISTOL_BREECH_NORM[frameIdx] || PISTOL_BREECH_NORM[3],
          muzzleNorm: PISTOL_MUZZLE_NORM[frameIdx] || PISTOL_MUZZLE_NORM[3],
          // Allow generous upward pitch (-33 deg) so pistol tilts up cleanly when shooting top row!
          minRotNative: -0.58,
          maxRotNative: 0.24,
          alignWeight
        });
      }

      function renderPistolSprite() {
        const frameIdx = getCurrentPistolFrameIndex();
        const layout = getPistolSpriteLayout(frameIdx);
        if (!layout) {
          renderDualPistolFPS();
          return;
        }
        drawAlignedWeaponSprite(layout, 0.95);
      }

      function getFingerHeartSpriteLayout() {
        const frameIdx = Math.floor(performance.now() / 280) % heartSprites.length;
        const entry = heartSprites[frameIdx] || heartSprites[0];
        if (!entry || !entry.loaded || !entry.img.naturalWidth) return null;
        const img = entry.img;
        const aspect = img.naturalHeight / img.naturalWidth;
        const drawW = Math.min(W * 0.64, H * 0.42);
        const drawH = drawW * aspect;
        const popEase = 1 - Math.pow(1 - weaponState.heartPop, 3);
        const ySlide = (1 - popEase) * 165;
        const bob = Math.sin(performance.now() * 0.008) * 4;

        const centerX = W * 0.50;
        const drawY = H - drawH + 10 + ySlide + bob;
        const tipX = centerX - drawW * 0.5 + 0.505 * drawW;
        const tipY = drawY + 0.355 * drawH;
        return { img, centerX, drawY, drawW, drawH, tipX, tipY };
      }

      function renderFingerHeartSprite() {
        const layout = getFingerHeartSpriteLayout();
        if (!layout) {
          renderFingerHeartPose();
          return;
        }
        ctx.save();
        ctx.drawImage(layout.img, layout.centerX - layout.drawW * 0.5, layout.drawY, layout.drawW, layout.drawH);
        const pulse = 1 + Math.sin(performance.now() * 0.015) * 0.14;
        drawGlossyHeart(layout.tipX, layout.tipY - 12, 14 * pulse, '#facc15');
        ctx.restore();
      }

      function getMuzzleScreenPos(mode) {
        if (mode === 'pistol') {
          const pLayout = getPistolSpriteLayout(getCurrentPistolFrameIndex());
          if (pLayout) {
            return { x: pLayout.muzzleX, y: pLayout.muzzleY };
          }
          return {
            x: W * (0.50 + (weaponState.aimX - 0.5) * 0.24),
            y: H * 0.75
          };
        }
        if (mode === 'rifle') {
          const layout = getRifleSpriteLayout(getCurrentRifleFrameIndex());
          if (layout) {
            return { x: layout.muzzleX, y: layout.muzzleY };
          }
          const sx = weaponState.sideBlend;
          return {
            x: W * (0.5 + sx * 0.13 + (weaponState.aimX - 0.5) * 0.22),
            y: H * 0.72
          };
        }
        // Shotgun
        const sgLayout = getShotgunSpriteLayout(getCurrentShotgunFrameIndex());
        if (sgLayout) {
          return { x: sgLayout.muzzleX, y: sgLayout.muzzleY };
        }
        const sx = weaponState.sideBlend;
        return {
          x: W * (0.5 + sx * 0.08 + (weaponState.aimX - 0.5) * 0.22),
          y: H * 0.72
        };
      }

      function fireSinglePaintball(targetWorldX, targetY, palette, job, isBigCommit, commitOnHit, optsSkipSound) {
        const screenTargetX = targetWorldX - cameraX;
        // Lock aim exactly onto shot target & trigger firing frame BEFORE sampling rotated muzzle
        // so barrel, muzzle flash, tracer, bullet, and target are 100% collinear!
        weaponState.aimX = Math.max(0.05, Math.min(0.95, screenTargetX / W));
        weaponState.aimY = Math.max(0.16, Math.min(0.76, targetY / H));
        weaponState.targetAimX = weaponState.aimX;
        weaponState.targetAimY = weaponState.aimY;
        weaponState.recoil = 1.0;
        weaponState.muzzleFlash = 1.0;
        weaponState.muzzleColor = palette.fill;

        // Realistic FPS camera zoom-in kick & micro-recoil impulse toward shot target
        cameraFx.focusX = 0.5 + (weaponState.aimX - 0.5) * 0.52;
        cameraFx.focusY = 0.43 + (weaponState.aimY - 0.43) * 0.52;
        const isHeavy = weaponState.mode === 'rifle' || isBigCommit;
        const isMid = weaponState.mode === 'shotgun';
        const zoomKick = isHeavy ? 0.088 : (isMid ? 0.068 : 0.048);
        const zoomVelImpulse = isHeavy ? 0.62 : (isMid ? 0.48 : 0.34);
        const shakeImpulse = isHeavy ? 5.8 : (isMid ? 4.4 : 2.9);
        cameraFx.zoom = Math.min(1.13, Math.max(cameraFx.zoom, 1.0 + zoomKick * 0.52));
        cameraFx.zoomVel = Math.max(cameraFx.zoomVel, zoomVelImpulse);
        cameraFx.shakeAmp = Math.min(9.0, cameraFx.shakeAmp + shakeImpulse);

        if (weaponState.mode === 'rifle') {
          weaponState.rifleEquipProgress = 1;
          weaponState.rifleShotToggle = !weaponState.rifleShotToggle;
        } else if (weaponState.mode === 'shotgun') {
          weaponState.shotgunEquipProgress = 1;
        } else if (weaponState.mode === 'pistol') {
          weaponState.pistolEquipProgress = 1;
        }
        weaponState.combatAimBlend = 1;
        const muzzle = getMuzzleScreenPos(weaponState.mode);
        weaponState.tracerAlpha = 0.90;
        weaponState.tracerColor = palette.glow;
        weaponState.tracerStartX = muzzle.x;
        weaponState.tracerStartY = muzzle.y;
        weaponState.tracerEndX = screenTargetX;
        weaponState.tracerEndY = targetY;

        if (!optsSkipSound) {
          playAirsoftShot(weaponState.mode, { skipReload: weaponState.mode === 'shotgun' });
        }

        projectiles.push({
          startX: muzzle.x,
          startY: muzzle.y,
          targetWorldX,
          targetY,
          t: 0,
          dur: weaponState.mode === 'rifle' ? 0.12 : 0.145,
          color: palette.fill,
          glow: palette.glow,
          dark: palette.dark,
          r: isBigCommit ? 11 : 8,
          job,
          palette,
          isBigCommit,
          commitOnHit
        });
      }

      // Host free-play Rifle shot: kills bugs & leaves concrete bullet crater with ZERO paint splat or 'H' badge
      function fireHostRifleShot(targetWorldX, targetY) {
        const screenTargetX = targetWorldX - cameraX;
        const normX = Math.max(0.05, Math.min(0.95, screenTargetX / W));
        const normY = Math.max(0.16, Math.min(0.76, targetY / H));
        weaponState.mode = 'rifle';
        weaponState.heartTimer = 0;
        weaponState.sideSign = normX <= 0.50 ? 1 : -1;
        weaponState.aimX = normX;
        weaponState.aimY = normY;
        weaponState.targetAimX = normX;
        weaponState.targetAimY = normY;
        weaponState.recoil = 1.0;
        weaponState.muzzleFlash = 1.0;
        weaponState.muzzleColor = '#ffb020';
        weaponState.rifleEquipProgress = 1;
        weaponState.rifleShotToggle = !weaponState.rifleShotToggle;
        weaponState.combatAimBlend = 1;
        weaponState.idleTime = 0;

        // Crisp FPS camera zoom-in kick & micro-recoil impulse
        cameraFx.focusX = 0.5 + (weaponState.aimX - 0.5) * 0.45;
        cameraFx.focusY = 0.43 + (weaponState.aimY - 0.43) * 0.45;
        cameraFx.zoom = Math.min(1.12, Math.max(cameraFx.zoom, 1.038));
        cameraFx.zoomVel = Math.max(cameraFx.zoomVel, 0.38);
        cameraFx.shakeAmp = Math.min(7.5, cameraFx.shakeAmp + 3.6);

        const muzzle = getMuzzleScreenPos('rifle');
        weaponState.tracerAlpha = 0.92;
        weaponState.tracerColor = '#fde047';
        weaponState.tracerStartX = muzzle.x;
        weaponState.tracerStartY = muzzle.y;
        weaponState.tracerEndX = screenTargetX;
        weaponState.tracerEndY = targetY;

        playAirsoftShot('rifle', { singleTap: true });

        projectiles.push({
          startX: muzzle.x,
          startY: muzzle.y,
          targetWorldX,
          targetY,
          t: 0,
          dur: 0.058,
          color: '#fef08a',
          glow: '#fb923c',
          dark: '#78350f',
          r: 4.5,
          isHostBullet: true
        });
      }

      function startNextAction() {
        if (activeAction || shotQueue.length === 0) return;
        // Wait while wall is smoothly panning more than 40px
        if (Math.abs(targetCameraX - cameraX) > 40) return;

        const job = shotQueue.shift();

        // Queued Host free-play Rifle shot (no paint splat, no 'H' avatar circle)
        if (job.eventType === 'host_rifle') {
          fireHostRifleShot(job.manualWorldX, job.manualY);
          return;
        }

        // Support Host-configurable trigger modes (from Gift Rules or standard events)
        const triggerMode = job.triggerMode || (
          job.eventType === 'gift' ? 'rifle_vip' : (job.eventType === 'join' ? 'pistol' : 'shotgun')
        );

        if (triggerMode === 'none') {
          startNextAction();
          return;
        }

        if (triggerMode === 'slide_wall') {
          panToFreshWall();
          recordContribution(job.username, Math.max(5, (job.diamonds || 1) * 3));
          return;
        }

        if (triggerMode === 'heart_only') {
          weaponState.mode = 'heart';
          weaponState.heartTimer = 2.45;
          weaponState.heartDuration = 2.45;
          weaponState.heartPop = 0;
          playThankYouChime();
          recordContribution(job.username, Math.max(5, (job.diamonds || 1) * 3));
          activeAction = {
            job,
            palette: SPLAT_PALETTES[0],
            targetWorldX: wallPageIndex * W + W * 0.5,
            targetY: H * 0.40,
            isBigGift: false,
            withHeart: false,
            burstSpread: 0,
            phase: 'post',
            timer: 0,
            aimDuration: 0,
            shotsRemaining: 0,
            shotInterval: 0.1,
            shotCooldown: 0,
            postDelay: 2.45
          };
          return;
        }

        const isBigGift = triggerMode === 'rifle_vip';
        const isRifleNormal = triggerMode === 'rifle_normal';
        let nextWeapon = 'shotgun';
        if (isBigGift || isRifleNormal) {
          nextWeapon = 'rifle';
        } else if (triggerMode === 'pistol') {
          nextWeapon = 'pistol';
        } else {
          nextWeapon = 'shotgun';
        }

        // Decide wall target coordinates
        let targetPos;
        if (job.manualWorldX !== undefined && job.manualY !== undefined) {
          targetPos = { worldX: job.manualWorldX, y: job.manualY };
        } else if (isBigGift) {
          // Gift VIP splats dead-center in the spotlight cone (just like 00:02 & 00:55 in the video!)
          const { wallTop, wallBottom } = getLayout();
          targetPos = {
            worldX: wallPageIndex * W + W * 0.50,
            y: wallTop + (wallBottom - wallTop) * 0.40
          };
        } else {
          if (currentSlotIndex >= SLOTS_PER_WALL) {
            panToFreshWall();
            // Put job back at front so it fires once the new clean wall slides in
            shotQueue.unshift(job);
            return;
          }
          targetPos = getSlotWorldPos(wallPageIndex, currentSlotIndex);
          currentSlotIndex += 1;
        }

        const palette = isBigGift
          ? SPLAT_PALETTES[0] // Iconic hot-pink hero gift splat (matching video 00:02 & 00:55!)
          : SPLAT_PALETTES[Math.floor(Math.random() * SPLAT_PALETTES.length)];

        const normTargetX = Math.max(0.08, Math.min(0.92, (targetPos.worldX - targetCameraX) / W));
        const normTargetY = Math.max(0.20, Math.min(0.74, targetPos.y / H));

        const prevMode = weaponState.mode;
        const prevSide = weaponState.sideSign;
        weaponState.mode = nextWeapon;
        weaponState.heartTimer = 0;
        weaponState.targetAimX = normTargetX;
        weaponState.targetAimY = normTargetY;
        if (nextWeapon === 'rifle') {
          if (prevMode !== 'rifle' || isBigGift) {
            weaponState.rifleEquipProgress = 0;
          }
          weaponState.sideSign = isBigGift
            ? ((giftSideCounter++ % 2 === 0) ? 1 : -1)
            : (normTargetX <= 0.50 ? 1 : -1);
        } else if (nextWeapon === 'shotgun') {
          const newSide = normTargetX <= 0.50 ? 1 : -1;
          weaponState.sideSign = newSide;
          if (prevMode !== 'shotgun') {
            weaponState.shotgunEquipProgress = 0;
          } else if (prevSide !== newSide) {
            weaponState.shotgunEquipProgress = 0.35;
          }
        } else if (nextWeapon === 'pistol') {
          const newSide = normTargetX >= 0.48 ? 1 : -1;
          weaponState.sideSign = newSide;
          if (prevMode !== 'pistol') {
            weaponState.pistolEquipProgress = 0;
          } else if (prevSide !== newSide) {
            weaponState.pistolEquipProgress = 0.40;
          }
        } else {
          weaponState.sideSign = normTargetX <= 0.50 ? 1 : -1;
        }

        const isShotgunAction = nextWeapon === 'shotgun';
        // Shotgun plays reload sound first (0.00s..0.62s) while raising & aiming so bullet blasts RIGHT at 0.62s!
        if (isShotgunAction) {
          playWeaponAudio('shotgun', { skipReload: false });
        }
        activeAction = {
          job,
          palette,
          targetWorldX: targetPos.worldX,
          targetY: targetPos.y,
          isBigGift,
          withHeart: isBigGift,
          burstSpread: isBigGift ? 34 : (isRifleNormal ? 16 : 0),
          phase: 'aim',
          timer: 0,
          aimDuration: isShotgunAction ? SHOTGUN_BLAST_DELAY_SEC : (isBigGift ? 0.24 : 0.16),
          shotsRemaining: isBigGift ? 7 : (isRifleNormal ? 3 : 1),
          shotInterval: isBigGift ? 0.095 : (isRifleNormal ? 0.085 : 0.1),
          shotCooldown: 0,
          postDelay: isBigGift ? 2.55 : 0.18,
          shotgunSoundStarted: isShotgunAction,
          rifleBurstStarted: false
        };

        // Update Top Contributor scoreboard
        const pts = job.eventType === 'gift'
          ? Math.max(10, (job.diamonds || 1) * 5)
          : (job.eventType === 'follow' ? 5 : (job.eventType === 'share' ? 3 : 1));
        recordContribution(job.username, pts);
      }

      function updateActions(dt) {
        if (!activeAction) {
          startNextAction();
          return;
        }

        const act = activeAction;
        act.timer += dt;

        if (act.phase === 'aim') {
          if (act.timer >= act.aimDuration) {
            act.phase = 'fire';
            act.timer = 0;
            act.shotCooldown = 0;
          }
        } else if (act.phase === 'fire') {
          act.shotCooldown -= dt;
          if (act.shotCooldown <= 0 && act.shotsRemaining > 0) {
            const isLast = act.shotsRemaining === 1;
            const spread = (!isLast && act.burstSpread) ? act.burstSpread : 0;
            const sx = act.targetWorldX + (Math.random() - 0.5) * spread;
            const sy = act.targetY + (Math.random() - 0.5) * spread;
            const shotPalette = (act.isBigGift && !isLast && act.shotsRemaining % 2 === 0)
              ? SPLAT_PALETTES[1 + (act.shotsRemaining % 4)]
              : act.palette;

            let skipShotSound = false;
            if (weaponState.mode === 'shotgun' && act.shotgunSoundStarted) {
              skipShotSound = true;
            } else if (weaponState.mode === 'rifle') {
              if (act.rifleBurstStarted) {
                skipShotSound = true;
              } else {
                act.rifleBurstStarted = true;
              }
            }
            fireSinglePaintball(sx, sy, shotPalette, act.job, act.isBigGift, isLast, skipShotSound);
            act.shotsRemaining -= 1;
            act.shotCooldown = act.shotInterval;

            if (act.shotsRemaining <= 0) {
              act.phase = 'post';
              act.timer = 0;
              if (act.withHeart) {
                // Trigger iconic Gloved Finger-Heart "THANK YOU" celebration!
                weaponState.mode = 'heart';
                weaponState.heartTimer = 2.45;
                weaponState.heartDuration = 2.45;
                weaponState.heartPop = 0;
                playThankYouChime();
              }
            }
          }
        } else if (act.phase === 'post') {
          if (act.timer >= act.postDelay) {
            const wasBigGift = act.isBigGift;
            activeAction = null;
            if (wasBigGift || weaponState.mode === 'heart') {
              weaponState.mode = 'rifle';
              // After a giant centerpiece gift celebration, slide smoothly to a fresh wall if half-full!
              if (wasBigGift && currentSlotIndex >= 4) {
                panToFreshWall();
              }
            } else if (currentSlotIndex >= SLOTS_PER_WALL) {
              panToFreshWall();
            }
            if (shotQueue.length === 0 && weaponState.heartTimer <= 0 && weaponState.mode !== 'rifle') {
              weaponState.mode = 'rifle';
              weaponState.sideSign = 1;
              weaponState.rifleEquipProgress = 0;
            }
            startNextAction();
          }
        }
      }

      /* =====================================================================
         8. PHYSICS UPDATE (CAMERA, PROJECTILES, PARTICLES, FLOOR BALLS, HEARTS)
         ===================================================================== */
      function updatePhysics(dt) {
        // 1. Realistic First-Person Wall Panning (S-curve sidestep + head-bob + bank roll + FOV breath)
        if (cameraFx.panActive) {
          cameraFx.panProgress = Math.min(1, cameraFx.panProgress + dt / Math.max(0.2, cameraFx.panDuration));
          const t = cameraFx.panProgress;
          const ease = t < 0.5 ? (4 * t * t * t) : (1 - Math.pow(-2 * t + 2, 3) / 2);
          cameraX = cameraFx.panStartX + (cameraFx.panTargetX - cameraFx.panStartX) * ease;
          const panEnvelope = Math.sin(t * Math.PI);
          cameraFx.panBlend += (panEnvelope - cameraFx.panBlend) * Math.min(1, dt * 14);
          if (t >= 1) {
            cameraX = cameraFx.panTargetX;
            cameraFx.panActive = false;
          }
        } else {
          cameraX += (targetCameraX - cameraX) * Math.min(1, dt * 5.2);
          if (Math.abs(targetCameraX - cameraX) < 0.5) cameraX = targetCameraX;
          cameraFx.panBlend *= Math.max(0, 1 - dt * 10);
        }

        if (cameraFx.panBlend > 0.004) {
          cameraFx.walkPhase += dt * (12.5 + cameraFx.panBlend * 3.5);
          const pb = cameraFx.panBlend;
          const dir = cameraFx.panDir;
          cameraFx.walkBobY = Math.sin(cameraFx.walkPhase * 2) * 8.0 * pb;
          cameraFx.walkBobX = Math.cos(cameraFx.walkPhase) * 4.2 * pb;
          cameraFx.strafeRoll = (-0.022 * dir + Math.sin(cameraFx.walkPhase) * 0.0065) * pb;
          cameraFx.panZoomOffset = 0.044 * pb;
          cameraFx.weaponBobX = (-14 * dir + Math.cos(cameraFx.walkPhase) * 8.5) * pb;
          cameraFx.weaponBobY = (Math.abs(Math.sin(cameraFx.walkPhase)) * 13 + 6) * pb;
          cameraFx.weaponTilt = (-0.030 * dir + Math.cos(cameraFx.walkPhase) * 0.011) * pb;
        } else {
          cameraFx.walkBobX *= Math.max(0, 1 - dt * 12);
          cameraFx.walkBobY *= Math.max(0, 1 - dt * 12);
          cameraFx.strafeRoll *= Math.max(0, 1 - dt * 12);
          cameraFx.panZoomOffset *= Math.max(0, 1 - dt * 10);
          cameraFx.weaponBobX *= Math.max(0, 1 - dt * 12);
          cameraFx.weaponBobY *= Math.max(0, 1 - dt * 12);
          cameraFx.weaponTilt *= Math.max(0, 1 - dt * 12);
        }

        // 2. Shooting Camera Zoom-In / Zoom-Out Spring & Recoil Micro-Shake
        let shootTargetZoom = 1.0;
        let desiredFocusX = 0.5;
        let desiredFocusY = 0.43;
        if (activeAction && activeAction.phase === 'aim') {
          shootTargetZoom = activeAction.isBigGift ? 1.052 : 1.028;
          desiredFocusX = 0.5 + (weaponState.aimX - 0.5) * 0.52;
          desiredFocusY = 0.43 + (weaponState.aimY - 0.43) * 0.52;
        } else if (activeAction && activeAction.phase === 'fire') {
          shootTargetZoom = activeAction.isBigGift ? 1.076 : 1.046;
          desiredFocusX = 0.5 + (weaponState.aimX - 0.5) * 0.52;
          desiredFocusY = 0.43 + (weaponState.aimY - 0.43) * 0.52;
        } else if (weaponState.mode === 'heart' && weaponState.heartTimer > 0) {
          shootTargetZoom = 1.015;
          desiredFocusX = 0.5;
          desiredFocusY = 0.44;
        }
        cameraFx.focusX += (desiredFocusX - cameraFx.focusX) * Math.min(1, dt * 8);
        cameraFx.focusY += (desiredFocusY - cameraFx.focusY) * Math.min(1, dt * 8);

        const desiredZoom = shootTargetZoom + cameraFx.panZoomOffset;
        cameraFx.zoomVel += (desiredZoom - cameraFx.zoom) * 42 * dt;
        cameraFx.zoomVel *= Math.pow(0.012, dt);
        cameraFx.zoom = Math.max(1.0, Math.min(1.14, cameraFx.zoom + cameraFx.zoomVel * dt));

        cameraFx.shakeAmp = Math.max(0, cameraFx.shakeAmp - dt * 26);
        if (cameraFx.shakeAmp > 0.08) {
          const a = cameraFx.shakeAmp;
          cameraFx.shakeX = (Math.random() - 0.5) * 2 * a;
          cameraFx.shakeY = (Math.random() - 0.5) * 2 * a * 0.82 - a * 0.25;
          cameraFx.shakeRoll = (Math.random() - 0.5) * 0.0020 * a;
        } else {
          cameraFx.shakeX *= Math.max(0, 1 - dt * 18);
          cameraFx.shakeY *= Math.max(0, 1 - dt * 18);
          cameraFx.shakeRoll *= Math.max(0, 1 - dt * 18);
        }

        // Weapon smooth tracking & spring recoil
        weaponState.swayPhase += dt * 2.4;
        weaponState.aimX += (weaponState.targetAimX - weaponState.aimX) * Math.min(1, dt * 14);
        weaponState.aimY += (weaponState.targetAimY - weaponState.aimY) * Math.min(1, dt * 14);
        weaponState.sideBlend += (weaponState.sideSign - weaponState.sideBlend) * Math.min(1, dt * 10);
        weaponState.recoil = Math.max(0, weaponState.recoil - dt * 6.5);
        weaponState.muzzleFlash = Math.max(0, weaponState.muzzleFlash - dt * 14);
        weaponState.tracerAlpha = Math.max(0, weaponState.tracerAlpha - dt * 7.5);
        if (weaponState.mode === 'rifle' && weaponState.rifleEquipProgress < 1) {
          weaponState.rifleEquipProgress = Math.min(1, weaponState.rifleEquipProgress + dt / 0.22);
        }
        if (weaponState.mode === 'shotgun' && weaponState.shotgunEquipProgress < 1) {
          weaponState.shotgunEquipProgress = Math.min(1, weaponState.shotgunEquipProgress + dt / 0.16);
        }
        if (weaponState.mode === 'pistol' && weaponState.pistolEquipProgress < 1) {
          weaponState.pistolEquipProgress = Math.min(1, weaponState.pistolEquipProgress + dt / 0.15);
        }

        // Smoothly return weapon to normal upright (un-tilted) pose when idle; align sharply while aiming/firing
        const isCombatAiming = Boolean(
          (activeAction && (activeAction.phase === 'aim' || activeAction.phase === 'fire')) ||
          weaponState.recoil > 0.04 ||
          weaponState.muzzleFlash > 0.04
        );
        const aimBlendTarget = isCombatAiming ? 1 : 0;
        const aimBlendRate = isCombatAiming ? 16 : 6;
        weaponState.combatAimBlend += (aimBlendTarget - weaponState.combatAimBlend) * Math.min(1, dt * aimBlendRate);
        if (Math.abs(aimBlendTarget - weaponState.combatAimBlend) < 0.002) {
          weaponState.combatAimBlend = aimBlendTarget;
        }

        // Subtle idle crosshair wander & default Rifle stance when no viewers are active
        if (!activeAction && shotQueue.length === 0) {
          weaponState.idleTime += dt;
          if (weaponState.heartTimer <= 0 && weaponState.mode !== 'rifle' && weaponState.idleTime > 0.35) {
            weaponState.mode = 'rifle';
            weaponState.sideSign = 1;
            weaponState.rifleEquipProgress = 0;
          }
          weaponState.targetAimX = 0.5 + Math.sin(weaponState.idleTime * 0.7) * 0.14;
          weaponState.targetAimY = 0.38 + Math.cos(weaponState.idleTime * 0.55) * 0.05;
        } else {
          weaponState.idleTime = 0;
        }

        // Finger-Heart celebration pose & floating hearts fountain
        if (weaponState.heartTimer > 0) {
          weaponState.heartTimer = Math.max(0, weaponState.heartTimer - dt);
          weaponState.heartPop = Math.min(1, weaponState.heartPop + dt * 5.2);
          if (Math.random() < dt * 13) {
            const heartColors = ['#ff2e93', '#fb7185', '#f472b6', '#facc15', '#ff5da2'];
            const hLayout = getFingerHeartSpriteLayout();
            const originX = hLayout ? hLayout.tipX : W * 0.50;
            const originY = hLayout ? (hLayout.tipY - 8) : H * 0.68;
            floatingHearts.push({
              x: originX + (Math.random() - 0.5) * 28,
              y: originY + (Math.random() - 0.5) * 14,
              vx: (Math.random() - 0.5) * 55,
              vy: -95 - Math.random() * 90,
              size: 11 + Math.random() * 11,
              color: heartColors[Math.floor(Math.random() * heartColors.length)],
              wobble: Math.random() * Math.PI * 2,
              life: 1.3 + Math.random() * 0.5,
              maxLife: 1.8
            });
          }
        }

        // Update flying paintballs & Host rifle bullets
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const p = projectiles[i];
          p.t += dt / p.dur;
          if (p.t >= 1) {
            projectiles.splice(i, 1);
            if (p.isHostBullet) {
              // Host Rifle impact: check bug kill + concrete bullet hole + dust/sparks (NO paint splat, NO 'H' circle!)
              checkBugHit(p.targetWorldX, p.targetY, 24, 'Host');
              wallBulletHoles.push({
                worldX: p.targetWorldX,
                y: p.targetY,
                r: 4.2 + Math.random() * 2.2,
                seed: Math.random() * 100
              });
              if (wallBulletHoles.length > 260) wallBulletHoles.shift();

              const sx = p.targetWorldX - cameraX;
              const dustColors = ['#e2e8f0', '#cbd5e1', '#94a3b8', '#64748b'];
              for (let k = 0; k < 9; k++) {
                const a = Math.random() * Math.PI * 2;
                const sp = 35 + Math.random() * 115;
                particles.push({
                  x: sx,
                  y: p.targetY,
                  vx: Math.cos(a) * sp,
                  vy: Math.sin(a) * sp - 30,
                  r: 2.0 + Math.random() * 3.8,
                  color: k < 3 ? '#fbbf24' : dustColors[k % dustColors.length],
                  life: 0.28 + Math.random() * 0.25,
                  maxLife: 0.53
                });
              }
            } else if (p.commitOnHit) {
              playPaintSplat(p.isBigCommit);
              commitGraffitiSplat(p.targetWorldX, p.targetY, p.job, p.palette, p.isBigCommit);
            } else {
              // Intermediate rapid-fire burst impact sparks
              playPaintSplat(false);
              const sx = p.targetWorldX - cameraX;
              for (let k = 0; k < 8; k++) {
                const a = Math.random() * Math.PI * 2;
                const sp = 50 + Math.random() * 120;
                particles.push({
                  x: sx,
                  y: p.targetY,
                  vx: Math.cos(a) * sp,
                  vy: Math.sin(a) * sp - 25,
                  r: 2.5 + Math.random() * 4,
                  color: p.color,
                  life: 0.35 + Math.random() * 0.25,
                  maxLife: 0.6
                });
              }
            }
          }
        }

        // Spring-bounce wall splats & slowly grow paint drips
        for (let i = 0; i < wallSplats.length; i++) {
          const s = wallSplats[i];
          if (s.scale < 1 || Math.abs(s.scaleVel) > 0.002) {
            const force = (1 - s.scale) * 260;
            s.scaleVel = (s.scaleVel + force * dt) * Math.pow(0.06, dt);
            s.scale = Math.max(0.05, s.scale + s.scaleVel * dt);
          }
          for (let d = 0; d < s.geom.drips.length; d++) {
            const dr = s.geom.drips[d];
            if (dr.progress < 1) {
              dr.progress = Math.min(1, dr.progress + dt * (0.55 + d * 0.07));
            }
          }
          if (s.isBig && s.thankYouAlpha > 0) {
            const age = (performance.now() - s.createdAt) / 1000;
            if (age > 4.0) {
              s.thankYouAlpha = Math.max(0, 1 - (age - 4.0) * 0.8);
            }
          }
        }

        // Spray particles
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.vy += 420 * dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;
          if (pt.life <= 0) particles.splice(i, 1);
        }

        // Bouncing 3D paintballs on concrete floor -> flatten into glossy puddles!
        for (let i = floorBalls.length - 1; i >= 0; i--) {
          const fb = floorBalls[i];
          fb.vy += 920 * dt;
          fb.x += fb.vx * dt;
          fb.y += fb.vy * dt;
          if (fb.y >= fb.floorY) {
            fb.y = fb.floorY;
            fb.vy = -Math.abs(fb.vy) * 0.48;
            fb.vx *= 0.78;
            fb.bounces += 1;
            if (fb.bounces > fb.maxBounces || Math.abs(fb.vy) < 42) {
              floorPuddles.push({
                worldX: fb.x + cameraX,
                y: fb.floorY,
                rx: fb.r * (1.85 + Math.random() * 0.9),
                ry: fb.r * (0.58 + Math.random() * 0.25),
                color: fb.color,
                highlight: fb.highlight,
                dark: fb.dark
              });
              if (floorPuddles.length > 42) floorPuddles.shift();
              floorBalls.splice(i, 1);
            }
          }
        }

        // Floating hearts
        for (let i = floatingHearts.length - 1; i >= 0; i--) {
          const h = floatingHearts[i];
          h.wobble += dt * 6;
          h.x += (h.vx + Math.sin(h.wobble) * 24) * dt;
          h.y += h.vy * dt;
          h.life -= dt;
          if (h.life <= 0) floatingHearts.splice(i, 1);
        }

        // Floating bug-crushed banners
        for (let i = floatingBanners.length - 1; i >= 0; i--) {
          const b = floatingBanners[i];
          b.y -= 26 * dt;
          b.life -= dt;
          if (b.life <= 0) floatingBanners.splice(i, 1);
        }

        // Lightning timer
        if (lightningEnabled) {
          lightning.nextBoltIn -= dt;
          if (lightning.nextBoltIn <= 0) {
            lightning.alpha = 1.0;
            lightning.nextBoltIn = 4.0 + Math.random() * 6.5;
            // Generate jagged comic lightning bolt in upper sky
            const bx = W * (0.15 + Math.random() * 0.72);
            const { skyBottom } = getLayout();
            const pts = [{ x: bx, y: 0 }];
            let cx = bx, cy = 0;
            for (let k = 1; k <= 6; k++) {
              cx += (Math.random() - 0.5) * 34;
              cy = (k / 6) * (skyBottom * 1.15);
              pts.push({ x: cx, y: cy });
            }
            lightning.boltPoints = pts;
          }
          if (lightning.alpha > 0) {
            lightning.alpha = Math.max(0, lightning.alpha - dt * 3.4);
          }
        } else {
          lightning.alpha = 0;
        }
      }

      /* =====================================================================
         9. RENDERING: STORMY SKY, WATCHTOWER, BARBED WIRE, CONCRETE WALL & FLOOR
         ===================================================================== */
      function drawCloudBand(yBase, color, amp, freq, offsetX) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, yBase + 60);
        for (let x = -20; x <= W + 20; x += 22) {
          const wx = x + offsetX;
          const bump = Math.abs(Math.sin(wx * freq)) * amp + Math.sin(wx * freq * 2.1) * (amp * 0.35);
          ctx.lineTo(x, yBase - bump);
        }
        ctx.lineTo(W + 20, yBase + 60);
        ctx.closePath();
        ctx.fill();
      }

      function drawWatchtower(xCenter, parapetY) {
        const tw = Math.min(82, W * 0.22);
        const th = parapetY * 0.62;
        const baseY = parapetY + 2;
        const topY = baseY - th;

        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        // Support legs & cross braces
        ctx.strokeStyle = '#111522';
        ctx.lineWidth = 3;
        ctx.fillStyle = '#252c3e';
        ctx.beginPath();
        ctx.moveTo(xCenter - tw * 0.30, baseY);
        ctx.lineTo(xCenter - tw * 0.22, topY + th * 0.42);
        ctx.lineTo(xCenter + tw * 0.22, topY + th * 0.42);
        ctx.lineTo(xCenter + tw * 0.30, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Diagonal X bracing
        ctx.beginPath();
        ctx.moveTo(xCenter - tw * 0.27, baseY - 2);
        ctx.lineTo(xCenter + tw * 0.22, topY + th * 0.45);
        ctx.moveTo(xCenter + tw * 0.27, baseY - 2);
        ctx.lineTo(xCenter - tw * 0.22, topY + th * 0.45);
        ctx.stroke();

        // Observation booth body
        ctx.fillStyle = '#333b4d';
        ctx.beginPath();
        ctx.moveTo(xCenter - tw * 0.38, topY + th * 0.46);
        ctx.lineTo(xCenter - tw * 0.44, topY + th * 0.14);
        ctx.lineTo(xCenter + tw * 0.44, topY + th * 0.14);
        ctx.lineTo(xCenter + tw * 0.38, topY + th * 0.46);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Dark observation glass window
        ctx.fillStyle = '#141925';
        ctx.fillRect(xCenter - tw * 0.30, topY + th * 0.19, tw * 0.60, th * 0.18);
        ctx.strokeRect(xCenter - tw * 0.30, topY + th * 0.19, tw * 0.60, th * 0.18);

        // Sloped roof overhang
        ctx.fillStyle = '#1c2231';
        ctx.beginPath();
        ctx.moveTo(xCenter - tw * 0.56, topY + th * 0.15);
        ctx.lineTo(xCenter - tw * 0.42, topY);
        ctx.lineTo(xCenter + tw * 0.42, topY);
        ctx.lineTo(xCenter + tw * 0.56, topY + th * 0.15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Small rooftop dish / spotlight nub
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(xCenter + tw * 0.22, topY - 4, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      }

      function drawBarbedWireSection(tileStartX, parapetTop) {
        const fenceH = Math.max(16, H * 0.032);
        const wireBottom = parapetTop;
        const wireTop = parapetTop - fenceH;

        ctx.save();
        ctx.strokeStyle = '#121622';
        ctx.lineWidth = 2.2;

        // Vertical fence posts
        const postStep = Math.max(24, W / 13);
        for (let x = tileStartX; x <= tileStartX + W; x += postStep) {
          ctx.beginPath();
          ctx.moveTo(x, wireBottom + 2);
          ctx.lineTo(x + 3, wireTop);
          ctx.stroke();
        }

        // Horizontal razor wire strands
        ctx.lineWidth = 1.4;
        for (let row = 0; row < 3; row++) {
          const y = wireTop + (row / 2) * (fenceH * 0.72) + 2;
          ctx.beginPath();
          ctx.moveTo(tileStartX, y);
          ctx.lineTo(tileStartX + W, y);
          ctx.stroke();
        }

        // Coiled razor wire spirals across the top
        ctx.lineWidth = 1.3;
        const coilStep = 14;
        for (let x = tileStartX; x < tileStartX + W; x += coilStep) {
          ctx.beginPath();
          ctx.ellipse(x + coilStep * 0.5, wireTop + fenceH * 0.42, coilStep * 0.62, fenceH * 0.44, 0.25, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      function drawConcreteWallTile(tileIdx, screenX) {
        const { parapetTop, wallTop, wallBottom } = getLayout();
        const wallH = wallBottom - wallTop;

        // 1. Watchtower & Barbed Wire Fence
        drawWatchtower(screenX + W * 0.58, parapetTop);
        drawBarbedWireSection(screenX, parapetTop);

        // 2. Top Concrete Parapet Coping Block
        ctx.fillStyle = '#6c727a';
        ctx.fillRect(screenX, parapetTop, W + 1, wallTop - parapetTop);
        ctx.fillStyle = '#565c64';
        ctx.fillRect(screenX, wallTop - 8, W + 1, 8);

        // Bold comic horizontal borders on parapet
        ctx.strokeStyle = '#141820';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(screenX, parapetTop);
        ctx.lineTo(screenX + W, parapetTop);
        ctx.moveTo(screenX, wallTop);
        ctx.lineTo(screenX + W, wallTop);
        ctx.stroke();

        // 3. Main Concrete Wall Slab
        const wallGrad = ctx.createLinearGradient(0, wallTop, 0, wallBottom);
        wallGrad.addColorStop(0, '#787e86');
        wallGrad.addColorStop(0.12, '#8b9198');
        wallGrad.addColorStop(0.84, '#7f858d');
        wallGrad.addColorStop(1, '#61676f');
        ctx.fillStyle = wallGrad;
        ctx.fillRect(screenX, wallTop, W + 1, wallH);

        // 4. Vertical Concrete Panel Seams
        ctx.strokeStyle = 'rgba(20, 24, 32, 0.55)';
        ctx.lineWidth = 2;
        const panels = 3;
        for (let p = 0; p < panels; p++) {
          const px = screenX + (p / panels) * W;
          ctx.beginPath();
          ctx.moveTo(px, wallTop);
          ctx.lineTo(px, wallBottom);
          ctx.stroke();
        }

        // 5. Comic Water/Grime Drip Stains from top ledge (exact match to screenshot!)
        ctx.fillStyle = 'rgba(42, 46, 54, 0.24)';
        const stainCount = 14;
        for (let i = 0; i < stainCount; i++) {
          const sx = screenX + seededRand(tileIdx * 53 + i * 7.3) * W;
          const sw = 10 + seededRand(tileIdx * 29 + i * 4.1) * 26;
          const sh = wallH * (0.10 + seededRand(tileIdx * 71 + i * 9.7) * 0.34);
          ctx.beginPath();
          ctx.moveTo(sx, wallTop);
          ctx.lineTo(sx + sw, wallTop);
          ctx.lineTo(sx + sw * 0.76, wallTop + sh * 0.72);
          ctx.quadraticCurveTo(sx + sw * 0.5, wallTop + sh, sx + sw * 0.25, wallTop + sh * 0.74);
          ctx.closePath();
          ctx.fill();
        }

        // 6. Hand-Drawn Comic Concrete Cracks (matching screenshot!)
        ctx.strokeStyle = '#1e232b';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const crackCount = 6;
        for (let c = 0; c < crackCount; c++) {
          let cx = screenX + (0.08 + seededRand(tileIdx * 101 + c * 17.3) * 0.84) * W;
          let cy = wallTop + (0.04 + seededRand(tileIdx * 83 + c * 11.7) * 0.70) * wallH;
          const segs = 5 + Math.floor(seededRand(tileIdx * 41 + c * 5.9) * 5);
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          for (let s = 0; s < segs; s++) {
            cx += (seededRand(tileIdx * 19 + c * 31 + s * 7) - 0.5) * 24;
            cy += 10 + seededRand(tileIdx * 23 + c * 37 + s * 11) * 18;
            ctx.lineTo(cx, Math.min(wallBottom - 4, cy));
          }
          ctx.stroke();
        }

        // Bottom concrete curb outline
        ctx.strokeStyle = '#141820';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(screenX, wallBottom);
        ctx.lineTo(screenX + W, wallBottom);
        ctx.stroke();

        // 7. Mounted Industrial Floodlight Cone & Fixture (exact match to screenshot & video!)
        if (lightningEnabled) {
          const lampX = screenX + W * 0.58;
          const lampY = wallTop - 6;
          const coneTopW = Math.min(48, W * 0.13);
          const coneBotW = W * 0.78;
          const coneBotY = H * 0.96;

          // Warm trapezoidal spotlight cone illuminating concrete & floor
          ctx.save();
          const coneGrad = ctx.createLinearGradient(0, lampY, 0, coneBotY);
          coneGrad.addColorStop(0.0, 'rgba(255, 250, 214, 0.58)');
          coneGrad.addColorStop(0.45, 'rgba(255, 248, 216, 0.34)');
          coneGrad.addColorStop(0.78, 'rgba(255, 246, 212, 0.24)');
          coneGrad.addColorStop(1.0, 'rgba(255, 245, 200, 0.04)');
          ctx.fillStyle = coneGrad;
          ctx.beginPath();
          ctx.moveTo(lampX - coneTopW * 0.5, lampY + 12);
          ctx.lineTo(lampX + coneTopW * 0.5, lampY + 12);
          ctx.lineTo(lampX + coneBotW * 0.52, coneBotY);
          ctx.lineTo(lampX - coneBotW * 0.58, coneBotY);
          ctx.closePath();
          ctx.fill();

          // Subtle crisp comic edges on spotlight cone
          ctx.strokeStyle = 'rgba(255, 252, 224, 0.22)';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Steel mounting stem & box
          ctx.fillStyle = '#333a47';
          ctx.strokeStyle = '#111520';
          ctx.lineWidth = 2.4;
          ctx.fillRect(lampX - 4, parapetTop - 2, 8, (wallTop - parapetTop) + 28);
          ctx.strokeRect(lampX - 4, parapetTop - 2, 8, (wallTop - parapetTop) + 28);

          // Glowing lamp hood
          const lw = Math.min(46, W * 0.13);
          const lh = 22;
          ctx.fillStyle = '#1e2433';
          ctx.beginPath();
          ctx.moveTo(lampX - lw * 0.42, lampY - lh * 0.55);
          ctx.lineTo(lampX + lw * 0.42, lampY - lh * 0.55);
          ctx.lineTo(lampX + lw * 0.56, lampY + lh * 0.45);
          ctx.lineTo(lampX - lw * 0.56, lampY + lh * 0.45);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Bright cream-white bulb face
          ctx.fillStyle = '#fffde7';
          ctx.shadowBlur = 0;
          ctx.fillRect(lampX - lw * 0.44, lampY - lh * 0.25, lw * 0.88, lh * 0.58);

          // Small metal bracket cap underneath
          ctx.fillStyle = '#334155';
          ctx.fillRect(lampX - 7, wallTop + 20, 14, 9);
          ctx.strokeRect(lampX - 7, wallTop + 20, 14, 9);
          ctx.restore();
        }
      }

      function drawFloorTile(tileIdx, screenX) {
        const { wallBottom, hazardBottom } = getLayout();
        const floorH = H - wallBottom;

        // 1. Hazard-Striped Concrete Edge Band (exact match to screenshot!)
        ctx.fillStyle = '#3c424b';
        ctx.fillRect(screenX, wallBottom, W + 1, hazardBottom - wallBottom);

        ctx.save();
        ctx.beginPath();
        ctx.rect(screenX, wallBottom, W, hazardBottom - wallBottom);
        ctx.clip();

        ctx.fillStyle = '#d4af2a';
        const stripeW = 24;
        const stripeGap = 44;
        for (let sx = screenX - 60; sx < screenX + W + 60; sx += stripeGap) {
          ctx.beginPath();
          ctx.moveTo(sx, wallBottom);
          ctx.lineTo(sx + stripeW, wallBottom);
          ctx.lineTo(sx + stripeW - 36, hazardBottom);
          ctx.lineTo(sx - 36, hazardBottom);
          ctx.closePath();
          ctx.fill();
        }
        // Subtle dark grime fade over stripes
        const hShade = ctx.createLinearGradient(0, wallBottom, 0, hazardBottom);
        hShade.addColorStop(0, 'rgba(15, 18, 24, 0.36)');
        hShade.addColorStop(1, 'rgba(15, 18, 24, 0.14)');
        ctx.fillStyle = hShade;
        ctx.fillRect(screenX, wallBottom, W, hazardBottom - wallBottom);
        ctx.restore();

        // Bold border line below hazard strip
        ctx.strokeStyle = '#141820';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(screenX, hazardBottom);
        ctx.lineTo(screenX + W, hazardBottom);
        ctx.stroke();

        // 2. Main Dark Concrete Floor Slab
        const fGrad = ctx.createLinearGradient(0, hazardBottom, 0, H);
        fGrad.addColorStop(0, '#4c525c');
        fGrad.addColorStop(0.55, '#3b4048');
        fGrad.addColorStop(1, '#262a31');
        ctx.fillStyle = fGrad;
        ctx.fillRect(screenX, hazardBottom, W + 1, H - hazardBottom);

        // Subtle reflective water puddle on floor
        ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.beginPath();
        ctx.ellipse(screenX + W * 0.42, hazardBottom + floorH * 0.36, W * 0.24, 16, 0, 0, Math.PI * 2);
        ctx.fill();

        // Perspective concrete slab expansion lines
        ctx.strokeStyle = 'rgba(18, 22, 30, 0.45)';
        ctx.lineWidth = 1.6;
        for (let k = 0; k < 4; k++) {
          const gx = screenX + (k / 4) * W;
          ctx.beginPath();
          ctx.moveTo(gx, hazardBottom);
          ctx.lineTo(gx - 28, H);
          ctx.stroke();
        }
      }

      function renderBackground() {
        const { skyBottom } = getLayout();

        // 1. Stormy Midnight Sky
        const skyGrad = ctx.createLinearGradient(0, 0, 0, skyBottom + 30);
        skyGrad.addColorStop(0, '#090e1f');
        skyGrad.addColorStop(0.55, '#182246');
        skyGrad.addColorStop(1, '#26305c');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, W, skyBottom + 40);

        // Lightning sky illumination flash
        if (lightning.alpha > 0.02) {
          ctx.fillStyle = `rgba(186, 230, 253, ${(lightning.alpha * 0.32).toFixed(3)})`;
          ctx.fillRect(0, 0, W, skyBottom + 40);
        }

        // Layered parallax comic storm clouds
        drawCloudBand(skyBottom * 0.62, '#1d264a', 18, 0.018, cameraX * 0.15);
        drawCloudBand(skyBottom * 0.85, '#2b3563', 15, 0.024, cameraX * 0.28 + 40);

        // Jagged Lightning Bolt
        if (lightning.alpha > 0.05 && lightning.boltPoints.length > 1) {
          ctx.save();
          ctx.strokeStyle = `rgba(224, 242, 254, ${lightning.alpha.toFixed(3)})`;
          ctx.shadowBlur = 0;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(lightning.boltPoints[0].x, lightning.boltPoints[0].y);
          for (let i = 1; i < lightning.boltPoints.length; i++) {
            ctx.lineTo(lightning.boltPoints[i].x, lightning.boltPoints[i].y);
          }
          ctx.stroke();
          ctx.restore();
        }

        // 2. Visible Concrete Wall & Floor Tiles (seamless infinite pan!)
        const firstTile = Math.floor(cameraX / W);
        const lastTile = firstTile + 1;
        for (let t = firstTile; t <= lastTile; t++) {
          const sx = t * W - cameraX;
          drawConcreteWallTile(t, sx);
          drawFloorTile(t, sx);
        }
      }

      /* =====================================================================
         10. RENDERING: GRAFFITI SPLATS + PROFILE PHOTOS + BUGS + FLOOR BALLS
         ===================================================================== */
      function drawSplatBlob(cx, cy, geom, scale, color) {
        const pts = geom.points;
        const n = pts.length;
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const p0 = pts[i];
          const p1 = pts[(i + 1) % n];
          const x0 = cx + Math.cos(p0.a) * p0.r * scale;
          const y0 = cy + Math.sin(p0.a) * p0.r * scale;
          const x1 = cx + Math.cos(p1.a) * p1.r * scale;
          const y1 = cy + Math.sin(p1.a) * p1.r * scale;
          const mx = (x0 + x1) * 0.5;
          const my = (y0 + y1) * 0.5;
          if (i === 0) {
            const prev = pts[n - 1];
            const px = cx + Math.cos(prev.a) * prev.r * scale;
            const py = cy + Math.sin(prev.a) * prev.r * scale;
            ctx.moveTo((px + x0) * 0.5, (py + y0) * 0.5);
          }
          ctx.quadraticCurveTo(x0, y0, mx, my);
        }
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      }

      function drawRoundRect(x, y, w, h, r) {
        const rr = Math.min(r, w * 0.5, h * 0.5);
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.lineTo(x + w - rr, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
        ctx.lineTo(x + w, y + h - rr);
        ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
        ctx.lineTo(x + rr, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
        ctx.lineTo(x, y + rr);
        ctx.quadraticCurveTo(x, y, x + rr, y);
        ctx.closePath();
      }

      function drawGraffitiSplat(s) {
        const sx = s.worldX - cameraX;
        if (sx < -s.radius * 2.5 || sx > W + s.radius * 2.5) return;
        const sy = s.y;
        const sc = s.scale;
        const pal = s.palette;

        ctx.save();

        // 1. Subtle wall drop shadow
        drawSplatBlob(sx + 3, sy + 4, s.geom, sc * 1.03, 'rgba(10, 12, 18, 0.42)');

        // 2. Outer neon glow for Gift centerpiece
        if (s.isBig) {
          ctx.save();
          ctx.shadowBlur = 0;
          drawSplatBlob(sx, sy, s.geom, sc * 1.07, pal.glow);
          ctx.restore();
        }

        // 3. Main vibrant neon paint splash body
        drawSplatBlob(sx, sy, s.geom, sc, pal.fill);

        // 4. Wet dripping paint streaks running downward
        ctx.fillStyle = pal.fill;
        for (let i = 0; i < s.geom.drips.length; i++) {
          const dr = s.geom.drips[i];
          const len = dr.len * dr.progress * sc;
          if (len < 2) continue;
          const dx = sx + dr.offsetX * sc;
          const dy = sy + s.radius * 0.55 * sc;
          const w = dr.thick * sc;
          ctx.beginPath();
          ctx.moveTo(dx - w * 0.5, dy);
          ctx.lineTo(dx + w * 0.5, dy);
          ctx.lineTo(dx + w * 0.36, dy + len);
          ctx.arc(dx, dy + len, w * 0.52, 0, Math.PI, false);
          ctx.closePath();
          ctx.fill();
        }

        // 5. Satellite paint droplets around splash
        for (let i = 0; i < s.geom.droplets.length; i++) {
          const dp = s.geom.droplets[i];
          ctx.beginPath();
          ctx.arc(sx + dp.dx * sc, sy + dp.dy * sc, dp.r * sc, 0, Math.PI * 2);
          ctx.fillStyle = i % 3 === 0 ? pal.glow : pal.fill;
          ctx.fill();
        }

        // 6. Inner bright halo behind profile photo
        const photoR = s.radius * (s.isBig ? 0.56 : 0.60) * sc;
        ctx.beginPath();
        ctx.arc(sx, sy - 2 * sc, photoR + 3.5 * sc, 0, Math.PI * 2);
        ctx.fillStyle = pal.accent;
        ctx.fill();

        // 7. Viewer Profile Photo clipped inside circle (or stylized colored monogram fallback)
        ctx.save();
        ctx.beginPath();
        ctx.arc(sx, sy - 2 * sc, photoR, 0, Math.PI * 2);
        ctx.clip();

        if (s.avatarEntry && s.avatarEntry.loaded && !s.avatarEntry.failed) {
          const img = s.avatarEntry.img;
          const side = Math.min(img.naturalWidth || 1, img.naturalHeight || 1);
          const srcX = ((img.naturalWidth || side) - side) * 0.5;
          const srcY = ((img.naturalHeight || side) - side) * 0.5;
          ctx.drawImage(img, srcX, srcY, side, side, sx - photoR, sy - 2 * sc - photoR, photoR * 2, photoR * 2);
        } else {
          // Crisp illustrated avatar card fallback
          const avGrad = ctx.createLinearGradient(sx - photoR, sy - photoR, sx + photoR, sy + photoR);
          avGrad.addColorStop(0, '#1e293b');
          avGrad.addColorStop(1, pal.dark);
          ctx.fillStyle = avGrad;
          ctx.fillRect(sx - photoR, sy - 2 * sc - photoR, photoR * 2, photoR * 2);

          // Silhouette & initial
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.beginPath();
          ctx.arc(sx, sy - photoR * 0.18, photoR * 0.36, 0, Math.PI * 2);
          ctx.fill();

          const initial = (s.username || 'U').replace(/^@/, '').charAt(0).toUpperCase() || 'U';
          ctx.fillStyle = '#ffffff';
          ctx.font = `900 ${Math.max(12, Math.round(photoR * 0.92))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(initial, sx, sy - 1 * sc);
        }
        ctx.restore();

        // Crisp dark comic ring around avatar (clean without top-right gift/corner badge)
        ctx.beginPath();
        ctx.arc(sx, sy - 2 * sc, photoR, 0, Math.PI * 2);
        ctx.strokeStyle = '#111520';
        ctx.lineWidth = Math.max(1.6, 2.2 * sc);
        ctx.stroke();

        // 8. Dark Username Pill below profile photo (exact match to video!)
        const rawName = (s.username || 'Penonton').trim();
        const displayLabel = rawName.length > 14 ? rawName.slice(0, 13) + '…' : rawName;
        const fontSize = Math.max(8.5, Math.round((s.isBig ? 13 : 9.2) * sc));
        ctx.font = `800 ${fontSize}px 'Segoe UI', Roboto, sans-serif`;
        const textW = ctx.measureText(displayLabel).width;
        const pillW = Math.min(s.isBig ? W * 0.56 : W * 0.25, textW + 14 * sc);
        const pillH = fontSize + 7 * sc;
        const pillX = sx - pillW * 0.5;
        const pillY = sy + photoR - 4 * sc;

        drawRoundRect(pillX, pillY, pillW, pillH, pillH * 0.5);
        ctx.fillStyle = 'rgba(10, 13, 22, 0.90)';
        ctx.fill();
        ctx.strokeStyle = pal.glow;
        ctx.lineWidth = 1.2 * sc;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(displayLabel, sx, pillY + pillH * 0.52);

        // 9. Animated "★ THANK YOU ★" Banner positioned cleanly below Username Pill on Gift VIP Splat
        if (s.isBig && s.thankYouAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = s.thankYouAlpha;
          const pulse = 1 + Math.sin(performance.now() * 0.012) * 0.05;
          const bannerW = Math.min(W * 0.52, 168) * sc;
          const bannerH = 24 * sc;
          const bannerY = pillY + pillH + bannerH * 0.5 + 6 * sc;
          ctx.translate(sx, bannerY);
          ctx.scale(pulse, pulse);

          drawRoundRect(-bannerW * 0.5, -bannerH * 0.5, bannerW, bannerH, 8 * sc);
          const bGrad = ctx.createLinearGradient(-bannerW * 0.5, 0, bannerW * 0.5, 0);
          bGrad.addColorStop(0, '#0f172a');
          bGrad.addColorStop(0.5, '#1e293b');
          bGrad.addColorStop(1, '#0f172a');
          ctx.fillStyle = bGrad;
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = Math.max(1.5, 2.2 * sc);
          ctx.stroke();

          ctx.fillStyle = '#facc15';
          ctx.font = `900 ${Math.max(9.5, Math.round(12 * sc))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('★ THANK YOU ★', 0, 1);
          ctx.restore();
        }

        ctx.restore();
      }

      function drawHostBulletHoles() {
        for (let i = 0; i < wallBulletHoles.length; i++) {
          const h = wallBulletHoles[i];
          const sx = h.worldX - cameraX;
          if (sx < -24 || sx > W + 24) continue;
          const r = h.r;
          ctx.save();
          // Outer chipped concrete crater rim
          ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
          ctx.beginPath();
          ctx.arc(sx, h.y, r * 1.55, 0, Math.PI * 2);
          ctx.fill();

          // Dark impact ring
          ctx.fillStyle = 'rgba(30, 35, 48, 0.72)';
          ctx.beginPath();
          ctx.arc(sx, h.y, r * 1.12, 0, Math.PI * 2);
          ctx.fill();

          // Deep bullet hole core
          ctx.fillStyle = '#090b10';
          ctx.beginPath();
          ctx.arc(sx, h.y, r * 0.72, 0, Math.PI * 2);
          ctx.fill();

          // Short radial concrete cracks
          ctx.strokeStyle = 'rgba(15, 20, 30, 0.68)';
          ctx.lineWidth = 1.0;
          for (let c = 0; c < 4; c++) {
            const ang = seededRand(h.seed + c * 7.3) * Math.PI * 2;
            const len = r * (1.5 + seededRand(h.seed + c * 13.1) * 1.2);
            ctx.beginPath();
            ctx.moveTo(sx + Math.cos(ang) * r * 0.6, h.y + Math.sin(ang) * r * 0.6);
            ctx.lineTo(sx + Math.cos(ang) * len, h.y + Math.sin(ang) * len);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      function drawBugSplatMarks() {
        for (let i = 0; i < bugSplats.length; i++) {
          const bs = bugSplats[i];
          if (bs.alpha <= 0.01) continue;
          const sx = bs.worldX - cameraX;
          if (sx < -80 || sx > W + 80) continue;

          ctx.save();
          ctx.globalAlpha = bs.alpha * 0.88;

          // 1. Slow trickling gravity blood drips running down concrete wall
          if (bs.drips) {
            ctx.lineCap = 'round';
            for (let d = 0; d < bs.drips.length; d++) {
              const dr = bs.drips[d];
              const dx = sx + dr.offX;
              const dy0 = bs.y + dr.startY;
              const dy1 = dy0 + dr.len;
              ctx.strokeStyle = '#7f1d1d';
              ctx.lineWidth = dr.width + 0.8;
              ctx.beginPath();
              ctx.moveTo(dx, dy0);
              ctx.lineTo(dx, dy1);
              ctx.stroke();

              ctx.strokeStyle = '#b91c1c';
              ctx.lineWidth = dr.width * 0.75;
              ctx.beginPath();
              ctx.moveTo(dx, dy0);
              ctx.lineTo(dx, dy1);
              ctx.stroke();

              ctx.fillStyle = '#991b1b';
              ctx.beginPath();
              ctx.arc(dx, dy1, dr.width * 0.72, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // 2. Jagged outer dark-crimson blood splatter on concrete
          ctx.fillStyle = '#7f1d1d';
          ctx.beginPath();
          const spikes = 16;
          for (let k = 0; k < spikes; k++) {
            const a = (k / spikes) * Math.PI * 2;
            const r = bs.radius * (k % 2 === 0
              ? (0.78 + seededRand(bs.seed + k * 3.7) * 0.72)
              : (0.42 + seededRand(bs.seed + k * 5.1) * 0.34));
            const px = sx + Math.cos(a) * r;
            const py = bs.y + Math.sin(a) * r;
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();

          // 3. Vivid crimson core burst
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2 + 0.25;
            const r = bs.radius * (0.36 + seededRand(bs.seed + k * 7.9) * 0.44);
            const px = sx + Math.cos(a) * r;
            const py = bs.y + Math.sin(a) * r;
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();

          // 4. Scattered directional satellite blood droplets
          for (let m = 0; m < 8; m++) {
            const a = seededRand(bs.seed + m * 11.3) * Math.PI * 2;
            const dist = bs.radius * (0.95 + seededRand(bs.seed + m * 17.1) * 0.85);
            const dr = 1.4 + seededRand(bs.seed + m * 23.7) * 2.8;
            ctx.fillStyle = m % 2 === 0 ? '#991b1b' : '#dc2626';
            ctx.beginPath();
            ctx.ellipse(sx + Math.cos(a) * dist, bs.y + Math.sin(a) * dist, dr * 1.25, dr * 0.8, a, 0, Math.PI * 2);
            ctx.fill();
          }

          // 5. Subtle wet sheen highlight
          const wet = Math.max(0, 1 - bs.age / 2.6);
          if (wet > 0.05) {
            ctx.fillStyle = `rgba(254, 202, 202, ${(wet * 0.38).toFixed(3)})`;
            ctx.beginPath();
            ctx.ellipse(sx - bs.radius * 0.16, bs.y - bs.radius * 0.14, bs.radius * 0.20, bs.radius * 0.11, -0.4, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }
      }

      // Interpolate smooth position & tangent along a creature's live crawling spine
      function sampleBugSpine(segs, fallbackAngle, tNorm) {
        const last = segs.length - 1;
        const u = Math.max(0, Math.min(last, tNorm * last));
        const idx = Math.min(last - 1, Math.floor(u));
        const frac = u - idx;
        const p0 = segs[idx];
        const p1 = segs[idx + 1];
        const x = p0.x + (p1.x - p0.x) * frac;
        const y = p0.y + (p1.y - p0.y) * frac;
        const dx = p0.x - p1.x;
        const dy = p0.y - p1.y;
        const ang = (dx * dx + dy * dy) > 0.0001 ? Math.atan2(dy, dx) : fallbackAngle;
        return { x, y, ang };
      }

      // Draw a single vertical PNG deformed smoothly along a live crawling spine with leg-stride shear & tail wag!
      function drawSpineAnimatedSprite(b, entry, drawH, stripCount, opts) {
        const img = entry.img;
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;
        if (!iw || !ih) return false;
        const segs = b.segments;
        if (!segs || segs.length < 2) return false;
        const headSx = segs[0].x - cameraX;
        if (headSx < -130 || headSx > W + 130) return true;

        const drawW = drawH * (iw / ih);
        const stripDstH = (drawH / stripCount) * 1.24;

        // 1. Subtle soft contact shadow along spine on concrete wall
        ctx.save();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(6, drawW * (opts.shadowWidthRatio || 0.34));
        ctx.beginPath();
        for (let i = 0; i < segs.length; i++) {
          const sx = segs[i].x - cameraX + 2.4;
          const sy = segs[i].y + 3.4;
          if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();

        // 2. Render sliced PNG strips mapped to curved spine + alive locomotion wave + alternating leg stride shear!
        for (let s = 0; s < stripCount; s++) {
          const vm = (s + 0.5) / stripCount;
          const sp = sampleBugSpine(segs, b.angle, vm);
          const nx = -Math.sin(sp.ang);
          const ny = Math.cos(sp.ang);

          let latWave = 0;
          let strideSkew = 0;
          if (opts.mode === 'gecko') {
            const isPaused = b.pauseTimer > 0;
            if (isPaused) {
              latWave = vm > 0.62 ? Math.sin(b.legPhase) * 2.4 * ((vm - 0.62) / 0.38) * b.scale : 0;
            } else {
              const tailAmp = vm > 0.62 ? (2.2 + 4.8 * ((vm - 0.62) / 0.38)) : (vm < 0.22 ? 0.6 : 2.1);
              latWave = Math.sin(b.legPhase * 0.9 - vm * 5.6) * tailAmp * b.scale;
              if (vm >= 0.18 && vm <= 0.40) {
                strideSkew = Math.sin(b.legPhase) * 0.24;
              } else if (vm >= 0.46 && vm <= 0.66) {
                strideSkew = -Math.sin(b.legPhase) * 0.24;
              }
            }
          } else if (opts.mode === 'centipede') {
            latWave = Math.sin(b.legPhase * 0.85 - vm * 8.2) * 2.8 * b.scale;
            strideSkew = Math.sin(b.legPhase * 1.8 - vm * 16.0) * 0.26;
          }

          const sy0 = Math.max(0, (s / stripCount) * ih - 1.5);
          const sy1 = Math.min(ih, ((s + 1) / stripCount) * ih + 1.5);
          const sh = Math.max(1, sy1 - sy0);

          ctx.save();
          ctx.translate((sp.x - cameraX) + nx * latWave, sp.y + ny * latWave);
          ctx.rotate(sp.ang + Math.PI * 0.5);
          if (Math.abs(strideSkew) > 0.004) {
            ctx.transform(1, strideSkew, 0, 1, 0, 0);
          }
          ctx.drawImage(img, 0, sy0, iw, sh, -drawW * 0.5, -stripDstH * 0.5, drawW, stripDstH);
          ctx.restore();
        }
        return true;
      }

      function drawCockroach(b) {
        const sx = b.x - cameraX;
        if (sx < -70 || sx > W + 70) return;

        const entry = bugSprites.roach;
        if (entry && entry.loaded && entry.img.naturalWidth) {
          const img = entry.img;
          const iw = img.naturalWidth;
          const ih = img.naturalHeight;
          const drawH = 56 * b.scale;
          const drawW = drawH * (iw / ih);
          const strips = 10;
          const stripDstH = (drawH / strips) * 1.22;
          const bodyYaw = Math.sin(b.legPhase * 0.9) * 0.065;

          ctx.save();
          ctx.translate(sx, b.y);
          ctx.rotate(b.angle + Math.PI * 0.5 + bodyYaw);

          ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
          ctx.beginPath();
          ctx.ellipse(2.2, 4.5, drawW * 0.26, drawH * 0.30, 0, 0, Math.PI * 2);
          ctx.fill();

          for (let s = 0; s < strips; s++) {
            const vm = (s + 0.5) / strips;
            const localY = (vm - 0.5) * drawH;
            let xOff = 0;
            let strideSkew = 0;
            if (vm < 0.30) {
              xOff = Math.sin(b.legPhase * 0.85 + vm * 4.0) * 2.8 * (0.32 - vm) * 3.0 * b.scale;
              strideSkew = Math.cos(b.legPhase * 0.85) * 0.12;
            } else {
              strideSkew = Math.sin(b.legPhase * 1.45 - vm * 6.5) * 0.18;
            }
            const sy0 = Math.max(0, (s / strips) * ih - 1.5);
            const sy1 = Math.min(ih, ((s + 1) / strips) * ih + 1.5);
            const sh = Math.max(1, sy1 - sy0);

            ctx.save();
            ctx.translate(xOff, localY);
            if (Math.abs(strideSkew) > 0.004) {
              ctx.transform(1, strideSkew, 0, 1, 0, 0);
            }
            ctx.drawImage(img, 0, sy0, iw, sh, -drawW * 0.5, -stripDstH * 0.5, drawW, stripDstH);
            ctx.restore();
          }
          ctx.restore();
          return;
        }

        ctx.save();
        ctx.translate(sx, b.y);
        ctx.rotate(b.angle + Math.PI * 0.5);
        ctx.scale(b.scale, b.scale);
        ctx.fillStyle = '#7c2d12';
        ctx.beginPath();
        ctx.ellipse(0, 2, 9.5, 15.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function drawCentipede(b) {
        const entry = bugSprites.centipede;
        if (entry && entry.loaded && entry.img.naturalWidth) {
          drawSpineAnimatedSprite(b, entry, 94 * b.scale, 22, { mode: 'centipede', shadowWidthRatio: 0.32 });
          return;
        }
        const segs = b.segments;
        if (!segs || segs.length < 2) return;
        ctx.save();
        for (let i = segs.length - 1; i >= 0; i--) {
          const sx = segs[i].x - cameraX;
          if (sx < -60 || sx > W + 60) continue;
          ctx.fillStyle = i % 2 === 0 ? '#f59e0b' : '#b45309';
          ctx.beginPath();
          ctx.arc(sx, segs[i].y, 5.5 * b.scale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Photorealistic Single-PNG House Gecko ("Cicak") animated along live curved spine!
      function drawGecko(b) {
        const entry = bugSprites.gecko;
        if (entry && entry.loaded && entry.img.naturalWidth) {
          drawSpineAnimatedSprite(b, entry, 84 * b.scale, 20, { mode: 'gecko', shadowWidthRatio: 0.28 });
          return;
        }
        const segs = b.segments;
        if (!segs || segs.length < 2) return;
        ctx.save();
        ctx.strokeStyle = '#d6c6a8';
        ctx.lineWidth = 8 * b.scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i < segs.length; i++) {
          const sx = segs[i].x - cameraX;
          if (i === 0) ctx.moveTo(sx, segs[i].y); else ctx.lineTo(sx, segs[i].y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Render split / shattered REAL PNG body halves & wriggling detached cicak tail tumbling to the floor!
      function renderBugFragments() {
        for (let i = 0; i < bugFragments.length; i++) {
          const f = bugFragments[i];
          const sx = f.worldX - cameraX;
          if (sx < -70 || sx > W + 70) continue;
          const alpha = f.age <= f.holdLife
            ? 1
            : Math.max(0, 1 - (f.age - f.holdLife) / f.fadeLife);
          if (alpha <= 0.01) continue;

          ctx.save();
          ctx.globalAlpha = alpha;

          const distFloor = Math.max(0, f.floorY - f.y);
          if (distFloor < 130) {
            const shScale = Math.max(0.3, 1 - distFloor / 130);
            ctx.fillStyle = `rgba(15, 23, 42, ${(0.34 * shScale * alpha).toFixed(3)})`;
            ctx.beginPath();
            ctx.ellipse(sx, f.floorY + 2, 9 * f.scale * shScale, 2.8 * f.scale * shScale, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.translate(sx, f.y);
          ctx.rotate(f.rot);

          const spriteEntry = f.bugType ? bugSprites[f.bugType] : null;
          if (f.part !== 'bug_leg' && spriteEntry && spriteEntry.loaded && spriteEntry.img.naturalWidth && typeof f.v0 === 'number') {
            const img = spriteEntry.img;
            const iw = img.naturalWidth;
            const ih = img.naturalHeight;
            const fullH = f.bodyH || (64 * f.scale);
            const fullW = fullH * (iw / ih);
            const sliceFrac = Math.max(0.05, f.v1 - f.v0);
            const dstH = fullH * sliceFrac;

            if (f.wriggleTail) {
              const tailStrips = 5;
              const subH = (dstH / tailStrips) * 1.18;
              const wagAmp = f.bounces >= 3 ? 2.6 : 5.2;
              for (let ts = 0; ts < tailStrips; ts++) {
                const tv0 = f.v0 + (ts / tailStrips) * sliceFrac;
                const tv1 = f.v0 + ((ts + 1) / tailStrips) * sliceFrac;
                const u = (ts + 0.5) / tailStrips;
                const bendX = Math.sin(f.wigglePhase - u * 3.4) * wagAmp * u * f.scale;
                const bendRot = Math.cos(f.wigglePhase - u * 3.4) * 0.22 * u;
                const sy = Math.floor(tv0 * ih);
                const sh = Math.max(1, Math.ceil((tv1 - tv0) * ih) + 1);
                ctx.save();
                ctx.translate(bendX, (u - 0.5) * dstH);
                ctx.rotate(bendRot);
                ctx.drawImage(img, 0, sy, iw, sh, -fullW * 0.5, -subH * 0.5, fullW, subH);
                ctx.restore();
              }
            } else {
              const sy = Math.floor(f.v0 * ih);
              const sh = Math.max(1, Math.ceil(sliceFrac * ih));
              ctx.drawImage(img, 0, sy, iw, sh, -fullW * 0.5, -dstH * 0.5, fullW, dstH);
            }

            const cutW = Math.max(6, fullW * (f.bugType === 'roach' ? 0.34 : 0.30));
            ctx.fillStyle = '#991b1b';
            if (f.cutTop) {
              ctx.beginPath();
              ctx.ellipse(0, -dstH * 0.48, cutW * 0.52, 2.5 * f.scale, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#dc2626';
              ctx.beginPath();
              ctx.ellipse(0, -dstH * 0.48, cutW * 0.30, 1.5 * f.scale, 0, 0, Math.PI * 2);
              ctx.fill();
            }
            if (f.cutBottom) {
              ctx.fillStyle = '#991b1b';
              ctx.beginPath();
              ctx.ellipse(0, dstH * 0.48, cutW * 0.52, 2.5 * f.scale, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#dc2626';
              ctx.beginPath();
              ctx.ellipse(0, dstH * 0.48, cutW * 0.30, 1.5 * f.scale, 0, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            ctx.scale(f.scale, f.scale);
            ctx.strokeStyle = '#3b1106';
            ctx.lineWidth = 2.0;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-6, -2);
            ctx.lineTo(0, 1);
            ctx.lineTo(7, -3);
            ctx.stroke();
          }

          ctx.restore();
        }
      }

      function renderFloorPuddlesAndBalls() {
        // Glossy flattened neon paint puddles on the concrete floor
        for (let i = 0; i < floorPuddles.length; i++) {
          const fp = floorPuddles[i];
          const sx = fp.worldX - cameraX;
          if (sx < -60 || sx > W + 60) continue;
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(sx, fp.y, fp.rx, fp.ry, 0, 0, Math.PI * 2);
          ctx.fillStyle = fp.color;
          ctx.fill();
          ctx.strokeStyle = '#111520';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // Glossy white highlight arc
          ctx.beginPath();
          ctx.ellipse(sx - fp.rx * 0.22, fp.y - fp.ry * 0.24, fp.rx * 0.35, fp.ry * 0.28, -0.1, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.fill();
          ctx.restore();
        }

        // Active bouncing 3D paintballs
        for (let i = 0; i < floorBalls.length; i++) {
          const fb = floorBalls[i];
          ctx.save();
          // Ground shadow
          const distFloor = Math.max(0, fb.floorY - fb.y);
          const shScale = Math.max(0.35, 1 - distFloor / 180);
          ctx.fillStyle = 'rgba(0,0,0,0.38)';
          ctx.beginPath();
          ctx.ellipse(fb.x, fb.floorY + 2, fb.r * shScale * 1.1, fb.r * shScale * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();

          // 3D Glossy Sphere
          const g = ctx.createRadialGradient(fb.x - fb.r * 0.32, fb.y - fb.r * 0.32, 1, fb.x, fb.y, fb.r);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.28, fb.highlight);
          g.addColorStop(0.65, fb.color);
          g.addColorStop(1, fb.dark);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(fb.x, fb.y, fb.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#111520';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.restore();
        }
      }

      /* =====================================================================
         11. RENDERING: TACTICAL CROSSHAIR, TRACER, & FLYING PAINTBALLS
         ===================================================================== */
      function renderCrosshairAndProjectiles() {
        const cx = weaponState.aimX * W;
        const cy = weaponState.aimY * H;

        // Laser tracer line on shot (anchored to aiming muzzle tip)
        if (weaponState.tracerAlpha > 0.03) {
          ctx.save();
          ctx.globalAlpha = weaponState.tracerAlpha;
          ctx.strokeStyle = weaponState.tracerColor;
          ctx.shadowBlur = 0;
          ctx.lineWidth = weaponState.mode === 'rifle' ? 4.0 : 2.6;
          ctx.beginPath();
          ctx.moveTo(weaponState.tracerStartX, weaponState.tracerStartY);
          ctx.lineTo(weaponState.tracerEndX, weaponState.tracerEndY);
          ctx.stroke();
          ctx.restore();
        }

        // White Tactical Crosshair Reticle (exact match to video!)
        if (weaponState.mode !== 'heart') {
          ctx.save();
          ctx.translate(cx, cy);
          const r = 15 + weaponState.recoil * 6;
          ctx.strokeStyle = 'rgba(15, 18, 28, 0.72)';
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.moveTo(-r - 8, 0); ctx.lineTo(-r + 5, 0);
          ctx.moveTo(r - 5, 0);  ctx.lineTo(r + 8, 0);
          ctx.moveTo(0, -r - 8); ctx.lineTo(0, -r + 5);
          ctx.moveTo(0, r - 5);  ctx.lineTo(0, r + 8);
          ctx.stroke();

          ctx.fillStyle = weaponState.muzzleFlash > 0.1 ? weaponState.muzzleColor : '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Flying 3D Paintballs & Supersonic Host Rifle Bullets
        for (let i = 0; i < projectiles.length; i++) {
          const p = projectiles[i];
          const tx = p.targetWorldX - cameraX;
          const ty = p.targetY;
          const u = Math.min(1, p.t);
          const px = p.startX + (tx - p.startX) * u;
          const py = p.startY + (ty - p.startY) * u;

          if (p.isHostBullet) {
            ctx.save();
            ctx.strokeStyle = '#fde047';
            ctx.shadowBlur = 0;
            ctx.lineWidth = 3.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(px - (tx - p.startX) * 0.24, py - (ty - p.startY) * 0.24);
            ctx.lineTo(px, py);
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(px, py, 3.0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            continue;
          }

          const pr = p.r * (1.18 - u * 0.40);

          ctx.save();
          // Glowing trail
          ctx.strokeStyle = p.glow;
          ctx.globalAlpha = 0.65;
          ctx.lineWidth = pr * 1.1;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px - (tx - p.startX) * 0.10, py - (ty - p.startY) * 0.10);
          ctx.lineTo(px, py);
          ctx.stroke();

          ctx.globalAlpha = 1;
          const pg = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, 1, px, py, pr);
          pg.addColorStop(0, '#ffffff');
          pg.addColorStop(0.35, p.glow);
          pg.addColorStop(0.75, p.color);
          pg.addColorStop(1, p.dark);
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#111520';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        }
      }

      /* =====================================================================
         12. RENDERING: CEL-SHADED FIRST-PERSON WEAPONS + GLOVED HANDS (EXACT VIDEO MATCH!)
         ===================================================================== */
      function drawPurpleCamoPatches(x, y, w, h, seed) {
        const colors = ['#7e22ce', '#a855f7', '#d946ef', '#3b0764'];
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = colors[i % colors.length];
          const px = x + seededRand(seed + i * 3.1) * (w * 0.72);
          const py = y + seededRand(seed + i * 7.3) * (h * 0.72);
          const pw = 8 + seededRand(seed + i * 5.7) * 14;
          const ph = 6 + seededRand(seed + i * 2.9) * 11;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + pw, py + 2);
          ctx.lineTo(px + pw * 0.7, py + ph);
          ctx.lineTo(px - 2, py + ph * 0.8);
          ctx.closePath();
          ctx.fill();
        }
      }

      function drawMuzzleBurst(x, y, scale, color) {
        if (weaponState.muzzleFlash <= 0.04) return;
        ctx.save();
        ctx.translate(x, y);
        const f = weaponState.muzzleFlash;
        ctx.globalAlpha = f;
        ctx.fillStyle = color;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        const spikes = 9;
        for (let i = 0; i < spikes * 2; i++) {
          const a = (i / (spikes * 2)) * Math.PI * 2 + f;
          const r = (i % 2 === 0 ? 40 : 14) * scale * (0.6 + f * 0.65);
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 12 * scale * f, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // WEAPON 1 & 3: Purple-Black Cyber Tactical Shotgun OR Neon Magenta-Cyan Cyber Assault Rifle
      function renderLongGunFPS(isGiftRifle) {
        const sc = Math.min(W / 360, H / 640) * 1.06;
        const flip = weaponState.sideSign; // +1 = gun on right aimed up-left, -1 = gun on left aimed up-right
        const swayX = Math.sin(weaponState.swayPhase) * 4;
        const swayY = Math.cos(weaponState.swayPhase * 1.3) * 3.5;
        const kick = weaponState.recoil;

        // Track crosshair angle naturally while actively aiming/firing; stay upright when idle
        const combat = weaponState.combatAimBlend;
        const aimOffsetX = (weaponState.aimX - 0.5) * W * 0.24 * combat;
        const aimOffsetY = (weaponState.aimY - 0.45) * H * 0.14 * combat;

        ctx.save();
        const anchorX = (flip > 0 ? W * 0.72 : W * 0.28) + aimOffsetX * 0.65 + swayX + flip * kick * 18;
        const anchorY = H * 0.90 + aimOffsetY * 0.45 + swayY + kick * 24;

        ctx.translate(anchorX, anchorY);
        ctx.scale(flip * sc, sc);
        // Aim pitch + recoil kick tilt
        const tilt = (((weaponState.aimY - 0.45) * 0.24) + (flip * (weaponState.aimX - 0.5) * -0.18)) * combat + kick * 0.11;
        ctx.rotate(tilt);

        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        // ---- 1. Muzzle Flash behind barrel tip ----
        drawMuzzleBurst(-158, -198, isGiftRifle ? 1.3 : 1.0, weaponState.muzzleColor);

        // ---- 2. Comic Cel-Shaded Forearm (entering from bottom-left of weapon) ----
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-250, 110);
        ctx.lineTo(-102, -32);
        ctx.lineTo(-56, 8);
        ctx.lineTo(-190, 145);
        ctx.closePath();
        const skinGrad = ctx.createLinearGradient(-190, 20, -100, 95);
        skinGrad.addColorStop(0, '#f3c19d');
        skinGrad.addColorStop(0.68, '#e3a67f');
        skinGrad.addColorStop(1, '#ba7c58');
        ctx.fillStyle = skinGrad;
        ctx.fill();
        ctx.strokeStyle = '#11131a';
        ctx.lineWidth = 3.6;
        ctx.stroke();

        // Cel-shaded forearm shadow strip
        ctx.fillStyle = 'rgba(124, 62, 34, 0.28)';
        ctx.beginPath();
        ctx.moveTo(-210, 128);
        ctx.lineTo(-80, -4);
        ctx.lineTo(-60, 10);
        ctx.lineTo(-185, 142);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // ---- 3. GUN BODY (Shotgun vs Neon Gift Assault Rifle) ----
        ctx.save();
        ctx.rotate(-0.62); // Classic FPS diagonal perspective pointing up-center!

        // Colors: Shotgun = Obsidian Black + Electric Purple lines; Gift Rifle = Neon Pink/Magenta + Cyan stripes
        const bodyPrimary = isGiftRifle ? '#c026d3' : '#1b1c26';
        const bodyDark = isGiftRifle ? '#581c87' : '#0f1017';
        const bodyMid = isGiftRifle ? '#e879f9' : '#2d2f3f';
        const neonMain = isGiftRifle ? '#22d3ee' : '#a855f7';
        const neonHot = isGiftRifle ? '#67e8f9' : '#e879f9';

        // Barrel & under-barrel magazine tube
        ctx.fillStyle = '#252834';
        ctx.strokeStyle = '#0c0d12';
        ctx.lineWidth = 3.4;
        drawRoundRect(-235, -36, 118, 17, 4);
        ctx.fill(); ctx.stroke();

        // Lower magazine tube / gas block
        ctx.fillStyle = '#171922';
        drawRoundRect(-222, -19, 98, 13, 3);
        ctx.fill(); ctx.stroke();

        // Muzzle tip & vents
        ctx.fillStyle = '#12131b';
        drawRoundRect(-248, -39, 20, 23, 3);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = neonMain;
        ctx.fillRect(-243, -34, 5, 13);

        // Ribbed tactical handguard / forend
        ctx.fillStyle = bodyPrimary;
        drawRoundRect(-142, -40, 124, 46, 7);
        ctx.fill(); ctx.stroke();

        // Cyber diagonal stripes / purple tech cuts on handguard
        ctx.fillStyle = neonMain;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(-124 + i * 24, -36);
          ctx.lineTo(-113 + i * 24, -36);
          ctx.lineTo(-122 + i * 24, -2);
          ctx.lineTo(-133 + i * 24, -2);
          ctx.closePath();
          ctx.fill();
        }

        // Main Receiver Body
        const recGrad = ctx.createLinearGradient(-30, -48, 145, 28);
        recGrad.addColorStop(0, bodyMid);
        recGrad.addColorStop(0.45, bodyPrimary);
        recGrad.addColorStop(1, bodyDark);
        ctx.fillStyle = recGrad;
        ctx.beginPath();
        ctx.moveTo(-26, -46);
        ctx.lineTo(148, -46);
        ctx.lineTo(174, -22);
        ctx.lineTo(165, 34);
        ctx.lineTo(-22, 24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Curved Neon Magazine (for Gift Assault Rifle!)
        if (isGiftRifle) {
          ctx.fillStyle = '#7e22ce';
          ctx.beginPath();
          ctx.moveTo(-18, 18);
          ctx.lineTo(24, 18);
          ctx.quadraticCurveTo(18, 72, -10, 96);
          ctx.lineTo(-42, 84);
          ctx.quadraticCurveTo(-22, 56, -18, 18);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Cyan cyber stripe on magazine
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-8, 30);
          ctx.quadraticCurveTo(-12, 58, -26, 78);
          ctx.stroke();
          ctx.strokeStyle = '#0c0d12';
          ctx.lineWidth = 3.4;
        }

        // Glowing Neon Cyber Circuit Lines on Receiver (matching video 00:00 & 00:07!)
        ctx.save();
        ctx.strokeStyle = neonHot;
        ctx.shadowBlur = 0;
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(-10, -28);
        ctx.lineTo(44, -28);
        ctx.lineTo(58, -14);
        ctx.lineTo(126, -14);
        ctx.moveTo(8, 2);
        ctx.lineTo(52, 2);
        ctx.lineTo(66, -6);
        ctx.lineTo(118, -6);
        ctx.stroke();

        // Side energy panel core
        ctx.fillStyle = neonMain;
        drawRoundRect(68, -32, 34, 10, 3);
        ctx.fill();
        ctx.restore();

        // Top Picatinny Rail Notches
        ctx.fillStyle = '#11131b';
        ctx.fillRect(-102, -52, 224, 7);
        ctx.strokeRect(-102, -52, 224, 7);
        ctx.fillStyle = '#475569';
        for (let r = -96; r < 114; r += 13) {
          ctx.fillRect(r, -51, 7, 4);
        }

        // ---- 4. EOTech Holographic Red-Dot Sight (exact match to video!) ----
        const sightX = 28;
        const sightY = -98;
        // Hood frame
        ctx.fillStyle = isGiftRifle ? '#9333ea' : '#2a2e3c';
        ctx.strokeStyle = '#0c0d12';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(sightX - 24, sightY + 46);
        ctx.lineTo(sightX - 16, sightY + 6);
        ctx.quadraticCurveTo(sightX + 22, sightY - 4, sightX + 54, sightY + 8);
        ctx.lineTo(sightX + 62, sightY + 46);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Sight window glass with glowing pink/cyan reticle
        ctx.fillStyle = '#111827';
        drawRoundRect(sightX - 6, sightY + 12, 52, 27, 5);
        ctx.fill();
        ctx.stroke();

        ctx.save();
        ctx.strokeStyle = isGiftRifle ? '#38bdf8' : '#f43f5e';
        ctx.shadowBlur = 0;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sightX + 20, sightY + 25, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sightX + 20, sightY + 25, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Sight metallic top highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sightX - 10, sightY + 9);
        ctx.lineTo(sightX + 44, sightY + 9);
        ctx.stroke();

        ctx.restore(); // End rotated gun body

        // ---- 5. PURPLE-CAMO TACTICAL FINGERLESS GLOVE GRIPPING FOREND (exact video match!) ----
        ctx.save();
        ctx.translate(-72, -16);
        ctx.rotate(-0.55);

        // Wrist velcro cuff
        ctx.fillStyle = '#181822';
        ctx.strokeStyle = '#0b0c12';
        ctx.lineWidth = 3.4;
        drawRoundRect(-46, -12, 34, 54, 6);
        ctx.fill(); ctx.stroke();

        // Main glove hand body with purple cyber camo!
        ctx.save();
        drawRoundRect(-22, -22, 66, 66, 14);
        ctx.fillStyle = '#1f1b2e';
        ctx.fill();
        ctx.clip();
        drawPurpleCamoPatches(-22, -22, 66, 66, 17);
        ctx.restore();
        drawRoundRect(-22, -22, 66, 66, 14);
        ctx.stroke();

        // Carbon knuckle armor pads
        ctx.fillStyle = '#334155';
        for (let k = 0; k < 3; k++) {
          drawRoundRect(22, -14 + k * 19, 18, 14, 5);
          ctx.fill(); ctx.stroke();
        }

        // Bare fingertips wrapping around the shotgun/rifle forend
        ctx.fillStyle = '#ebb692';
        for (let f = 0; f < 3; f++) {
          drawRoundRect(38, -14 + f * 18, 17, 13, 6);
          ctx.fill(); ctx.stroke();
        }

        // Thumb resting up along the left side of the barrel
        ctx.fillStyle = '#1f1b2e';
        drawRoundRect(-4, -36, 30, 18, 8);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ebb692';
        drawRoundRect(20, -35, 16, 14, 6);
        ctx.fill(); ctx.stroke();

        ctx.restore();
        ctx.restore();
      }

      // WEAPON 2: Dual-Hand Tactical Cyber Pistol with Cyan Glow & Holo Sight (exact video match 00:27–01:02!)
      function renderDualPistolFPS() {
        const sc = Math.min(W / 360, H / 640) * 1.05;
        const swayX = Math.sin(weaponState.swayPhase * 1.1) * 3;
        const swayY = Math.cos(weaponState.swayPhase * 1.4) * 3;
        const kick = weaponState.recoil;

        const combat = weaponState.combatAimBlend;
        const trackX = (weaponState.aimX - 0.5) * W * 0.42 * combat;
        const trackY = (weaponState.aimY - 0.45) * H * 0.16 * combat;

        ctx.save();
        ctx.translate(W * 0.50 + trackX + swayX, H * 0.87 + trackY + swayY + kick * 18);
        ctx.scale(sc, sc);
        const yawTilt = (weaponState.aimX - 0.5) * 0.28 * combat;
        ctx.rotate(yawTilt);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        // Muzzle flash behind pistol top
        drawMuzzleBurst(0, -108 - kick * 8, 0.9, weaponState.muzzleColor);

        // ---- 1. Left & Right Bare Forearms entering from bottom corners ----
        const drawArm = (side) => {
          ctx.save();
          ctx.fillStyle = '#e7ae88';
          ctx.strokeStyle = '#11131a';
          ctx.lineWidth = 3.4;
          ctx.beginPath();
          ctx.moveTo(side * 190, 140);
          ctx.lineTo(side * 58, 12);
          ctx.lineTo(side * 22, 42);
          ctx.lineTo(side * 120, 165);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Paint-splattered black tactical glove
          ctx.fillStyle = '#191d26';
          ctx.beginPath();
          ctx.ellipse(side * 34, 16, 28, 34, side * -0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Colorful neon paint splatters on gloves (exact match to video 00:31 & 01:01!)
          const specks = ['#22d3ee', '#ff2e93', '#facc15', '#4ade80'];
          for (let s = 0; s < 5; s++) {
            ctx.fillStyle = specks[(s + (side > 0 ? 1 : 0)) % specks.length];
            ctx.beginPath();
            ctx.arc(side * (24 + s * 4), 2 + (s % 3) * 11, 2.4 + (s % 2), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        };
        drawArm(-1);
        drawArm(1);

        // ---- 2. Futuristic Black & Electric-Cyan Cyber Pistol (centered FPS view!) ----
        ctx.save();
        ctx.translate(0, -kick * 10);

        // Pistol lower grip & frame
        ctx.fillStyle = '#1c212b';
        ctx.strokeStyle = '#0b0e14';
        ctx.lineWidth = 3.2;
        drawRoundRect(-22, -62, 44, 88, 7);
        ctx.fill(); ctx.stroke();

        // Top slide (snaps back during recoil)
        const slideOffset = kick * 12;
        const slideGrad = ctx.createLinearGradient(-24, -104, 24, -40);
        slideGrad.addColorStop(0, '#475569');
        slideGrad.addColorStop(0.5, '#1e2430');
        slideGrad.addColorStop(1, '#0f131a');
        ctx.fillStyle = slideGrad;
        drawRoundRect(-20, -102 + slideOffset, 40, 62, 6);
        ctx.fill(); ctx.stroke();

        // Glowing Electric Cyan-Mint Cyber LED Rails along both sides of slide (exact match!)
        ctx.save();
        ctx.strokeStyle = '#22d3ee';
        ctx.shadowBlur = 0;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-16, -96 + slideOffset);
        ctx.lineTo(-16, -50 + slideOffset);
        ctx.moveTo(16, -96 + slideOffset);
        ctx.lineTo(16, -50 + slideOffset);
        ctx.moveTo(-12, -46 + slideOffset);
        ctx.lineTo(12, -46 + slideOffset);
        ctx.stroke();
        ctx.restore();

        // Mini Holographic Red-Dot Sight mounted on pistol slide
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#0b0e14';
        ctx.lineWidth = 2.8;
        drawRoundRect(-17, -118 + slideOffset, 34, 22, 5);
        ctx.fill(); ctx.stroke();

        // Glowing green-cyan optic lens & red dot
        ctx.fillStyle = 'rgba(34, 211, 238, 0.28)';
        drawRoundRect(-12, -114 + slideOffset, 24, 14, 3);
        ctx.fill();
        ctx.fillStyle = '#fb7185';
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(0, -107 + slideOffset, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.restore();

        // ---- 3. Overlapping Wrapped Gloved Fingers & Thumbs ----
        ctx.fillStyle = '#1f2430';
        ctx.strokeStyle = '#0b0e14';
        ctx.lineWidth = 3.0;
        drawRoundRect(-36, -12, 24, 36, 9);
        ctx.fill(); ctx.stroke();
        drawRoundRect(12, -12, 24, 36, 9);
        ctx.fill(); ctx.stroke();
        // Bare fingertips peeking on top
        ctx.fillStyle = '#ebb692';
        ctx.beginPath();
        ctx.ellipse(-18, -14, 8, 11, 0.2, 0, Math.PI * 2);
        ctx.ellipse(18, -14, 8, 11, -0.2, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        ctx.restore();
      }

      // POSE 4: Gloved Finger-Heart "THANK YOU" Gesture (exact match to video 00:03–00:05 & 00:56–00:58!)
      function renderFingerHeartPose() {
        const sc = Math.min(W / 360, H / 640) * 1.05;
        const popEase = 1 - Math.pow(1 - weaponState.heartPop, 3);
        const ySlide = (1 - popEase) * 180;
        const bob = Math.sin(performance.now() * 0.008) * 5;

        ctx.save();
        ctx.translate(W * 0.49, H * 0.87 + ySlide + bob);
        ctx.scale(sc, sc);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#11131a';
        ctx.lineWidth = 3.2;

        // Paint-splattered bare forearm rising from bottom center
        const armGrad = ctx.createLinearGradient(-28, 10, 32, 130);
        armGrad.addColorStop(0, '#e9b28a');
        armGrad.addColorStop(1, '#c4835b');
        ctx.fillStyle = armGrad;
        ctx.beginPath();
        ctx.moveTo(-30, 140);
        ctx.lineTo(-24, 24);
        ctx.lineTo(26, 24);
        ctx.lineTo(36, 140);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Paint splatters on forearm (lime, pink, cyan)
        ctx.fillStyle = '#4ade80';
        ctx.beginPath(); ctx.arc(-10, 62, 4, 0, Math.PI * 2); ctx.arc(14, 84, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff2e93';
        ctx.beginPath(); ctx.arc(8, 52, 3.6, 0, Math.PI * 2); ctx.fill();

        // Black Tactical Fingerless Glove Palm / Fist
        const gloveGrad = ctx.createLinearGradient(-44, -64, 44, 34);
        gloveGrad.addColorStop(0, '#333947');
        gloveGrad.addColorStop(0.55, '#1b1f29');
        gloveGrad.addColorStop(1, '#101218');
        ctx.fillStyle = gloveGrad;
        drawRoundRect(-44, -52, 86, 82, 22);
        ctx.fill(); ctx.stroke();

        // Wrist tactical strap
        ctx.fillStyle = '#0f1219';
        drawRoundRect(-36, 12, 70, 18, 6);
        ctx.fill(); ctx.stroke();

        // Curled middle, ring, pinky fingers (bare fingertips curled into palm)
        ctx.fillStyle = '#e5aa82';
        for (let i = 0; i < 3; i++) {
          drawRoundRect(-38 + i * 18, -36 + i * 5, 19, 32, 9);
          ctx.fill(); ctx.stroke();
        }

        // Index finger rising up on the right-back of the finger-heart
        ctx.fillStyle = '#ecc09c';
        ctx.beginPath();
        ctx.moveTo(2, -52);
        ctx.quadraticCurveTo(6, -104, 18, -112);
        ctx.quadraticCurveTo(32, -114, 30, -92);
        ctx.lineTo(26, -46);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Thumb crossing forward over index finger to form Korean Finger-Heart (🫰)!
        ctx.fillStyle = '#f2c3a0';
        ctx.beginPath();
        ctx.moveTo(32, -32);
        ctx.quadraticCurveTo(36, -78, 10, -96);
        ctx.quadraticCurveTo(-8, -96, -2, -76);
        ctx.quadraticCurveTo(10, -64, 10, -34);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Paint specks on glove knuckles
        const specks = ['#22d3ee', '#ff2e93', '#facc15', '#4ade80'];
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = specks[i % specks.length];
          ctx.beginPath();
          ctx.arc(-24 + i * 11, -8 + (i % 2) * 14, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Glowing Golden Heart right above crossed fingertips!
        const pulse = 1 + Math.sin(performance.now() * 0.015) * 0.14;
        drawGlossyHeart(12, -124, 15 * pulse, '#facc15');

        ctx.restore();
      }

      function drawGlossyHeart(x, y, size, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = color;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(0, size * 0.35);
        ctx.bezierCurveTo(-size * 0.9, -size * 0.35, -size * 0.85, -size * 1.05, 0, -size * 0.45);
        ctx.bezierCurveTo(size * 0.85, -size * 1.05, size * 0.9, -size * 0.35, 0, size * 0.35);
        ctx.closePath();
        ctx.fill();

        // Specular highlight dot
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.ellipse(-size * 0.32, -size * 0.45, size * 0.16, size * 0.10, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function renderParticlesHeartsAndBanners() {
        // Spray droplets
        for (let i = 0; i < particles.length; i++) {
          const pt = particles[i];
          ctx.save();
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Floating 3D Hearts
        for (let i = 0; i < floatingHearts.length; i++) {
          const h = floatingHearts[i];
          ctx.save();
          ctx.globalAlpha = Math.min(1, (h.life / h.maxLife) * 1.5);
          drawGlossyHeart(h.x, h.y, h.size, h.color);
          ctx.restore();
        }

        // Bug Crushed Comic Badges
        for (let i = 0; i < floatingBanners.length; i++) {
          const b = floatingBanners[i];
          const alpha = Math.min(1, b.life * 1.6);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.font = '900 10.5px sans-serif';
          const tw = ctx.measureText(b.text).width;
          const pw = tw + 16;
          const ph = 20;
          drawRoundRect(b.x - pw * 0.5, b.y - ph * 0.5, pw, ph, 6);
          ctx.fillStyle = 'rgba(15, 18, 28, 0.92)';
          ctx.fill();
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 1.6;
          ctx.stroke();

          ctx.fillStyle = b.color;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.text, b.x, b.y + 0.5);
          ctx.restore();
        }
      }

      /* =====================================================================
         13. MAIN 60FPS ANIMATION LOOP
         ===================================================================== */
      let lastTs = performance.now();
      let lastRenderTs = 0;
      const LIVE_FRAME_INTERVAL_MS = 1000 / 30;
      function frameLoop(now) {
        requestAnimationFrame(frameLoop);
        if (document.hidden) {
          lastTs = now;
          lastRenderTs = now;
          return;
        }
        if (lastRenderTs > 0 && (now - lastRenderTs) < (LIVE_FRAME_INTERVAL_MS - 1.5)) {
          return;
        }
        lastRenderTs = (lastRenderTs > 0 && (now - lastRenderTs) <= LIVE_FRAME_INTERVAL_MS * 2.5)
          ? (lastRenderTs + LIVE_FRAME_INTERVAL_MS)
          : now;
        const dt = Math.min(0.065, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;

        updateActions(dt);
        updateBugs(dt);
        updatePhysics(dt);

        // Apply unified FPS Camera Transform (zoom-in/out + recoil kick + wall-pan head-bob & bank roll)
        // Safety zoom guarantees zero exposed canvas edges during shake/roll!
        const fx = W * cameraFx.focusX;
        const fy = H * cameraFx.focusY;
        const camTx = cameraFx.shakeX + cameraFx.walkBobX;
        const camTy = cameraFx.shakeY + cameraFx.walkBobY;
        const camRoll = cameraFx.shakeRoll + cameraFx.strafeRoll;
        const minEdgeX = Math.max(0.22 * W, Math.min(fx, W - fx));
        const minEdgeY = Math.max(0.22 * H, Math.min(fy, H - fy));
        const safetyZoom = 1
          + (Math.abs(camTx) + Math.abs(camRoll) * H * 0.65) / minEdgeX
          + (Math.abs(camTy) + Math.abs(camRoll) * W * 0.65) / minEdgeY;
        const finalCamZoom = Math.max(cameraFx.zoom, safetyZoom);
        const hasCamFx = finalCamZoom > 1.0004 || Math.abs(camTx) > 0.05 || Math.abs(camTy) > 0.05 || Math.abs(camRoll) > 0.0002;

        ctx.save();
        if (hasCamFx) {
          ctx.translate(fx + camTx, fy + camTy);
          ctx.rotate(camRoll);
          ctx.scale(finalCamZoom, finalCamZoom);
          ctx.translate(-fx, -fy);
        }

        // 1. Stormy Sky + Watchtower + Barbed Wire + Concrete Wall + Floodlight + Hazard Floor
        renderBackground();

        // 2. Floor Neon Paint Puddles & Bouncing Paintballs
        renderFloorPuddlesAndBalls();

        // 3. Host Rifle Bullet Holes & Squished Bug Splat Marks
        drawHostBulletHoles();
        drawBugSplatMarks();

        // 4. Wall Graffiti Splats + Profile Photos (regular first, big gift hero splats on top)
        for (let i = 0; i < wallSplats.length; i++) {
          if (!wallSplats[i].isBig) drawGraffitiSplat(wallSplats[i]);
        }
        for (let i = 0; i < wallSplats.length; i++) {
          if (wallSplats[i].isBig) drawGraffitiSplat(wallSplats[i]);
        }

        // 5. Crawling Animated Cockroaches, House Geckos (Cicak), Centipedes & Falling Split Fragments
        for (let i = 0; i < bugs.length; i++) {
          if (bugs[i].type === 'roach') drawCockroach(bugs[i]);
          else if (bugs[i].type === 'gecko') drawGecko(bugs[i]);
          else drawCentipede(bugs[i]);
        }
        renderBugFragments();

        // 6. Crosshair, Laser Tracer & Flying Paintballs
        renderCrosshairAndProjectiles();

        // 7. Particles, Floating Hearts & Comic Banners
        renderParticlesHeartsAndBanners();

        // 8. Foreground First-Person Weapon / Gloved Finger-Heart Pose
        // Keeps pixel-exact alignment with tracer/muzzle during shooting zoom,
        // and adds realistic FPS parallax walk-bob when stepping sideways to a fresh wall!
        ctx.save();
        if (Math.abs(cameraFx.weaponBobX) > 0.05 || Math.abs(cameraFx.weaponBobY) > 0.05 || Math.abs(cameraFx.weaponTilt) > 0.0002) {
          ctx.translate(W * 0.5 + cameraFx.weaponBobX, H + cameraFx.weaponBobY);
          ctx.rotate(cameraFx.weaponTilt);
          ctx.translate(-W * 0.5, -H);
        }
        if (weaponState.mode === 'heart' && weaponState.heartTimer > 0) {
          renderFingerHeartSprite();
        } else if (weaponState.mode === 'pistol') {
          renderPistolSprite();
        } else if (weaponState.mode === 'rifle') {
          renderRifleSprite();
        } else {
          renderShotgunSprite();
        }
        ctx.restore();

        ctx.restore();
      }

      /* =====================================================================
         14. MANUAL TAP-TO-SHOOT INTERACTION ON WALL
         ===================================================================== */
      canvas.addEventListener('pointerdown', (e) => {
        ensureAudio();
        const rect = canvas.getBoundingClientRect();
        const sx = (e.clientX - rect.left) * (W / Math.max(1, rect.width));
        const sy = (e.clientY - rect.top) * (H / Math.max(1, rect.height));
        const { wallTop, wallBottom } = getLayout();
        if (sy < wallTop || sy > wallBottom) return;

        // Host free-play Rifle shot: shoot bugs & concrete wall without paint splat or 'H' circle!
        const wx = sx + cameraX;
        if (!activeAction && Math.abs(targetCameraX - cameraX) <= 40) {
          fireHostRifleShot(wx, sy);
        } else {
          queueGraffitiAction({
            username: 'Host',
            avatarUrl: '',
            eventType: 'host_rifle',
            manualWorldX: wx,
            manualY: sy
          });
        }
      });

      /* =====================================================================
         15. TIKTOK LIVE BRIDGE & SOCKET.IO CONNECTION (CROSS-DEDUPLICATED)
         ===================================================================== */
      const recentEventKeys = new Map();
      function isDuplicateEvent(type, key) {
        const now = Date.now();
        const fullKey = `${type}|${key}`;
        const prev = recentEventKeys.get(fullKey);
        if (prev && (now - prev) < 2500) return true;
        recentEventKeys.set(fullKey, now);
        if (recentEventKeys.size > 150) {
          const oldest = recentEventKeys.keys().next().value;
          recentEventKeys.delete(oldest);
        }
        return false;
      }

      function extractName(data) {
        return String(data?.nickname || data?.uniqueId || data?.username || data?.user || 'Penonton').trim() || 'Penonton';
      }

      function extractAvatar(data) {
        return String(data?.profilePic || data?.profilePictureUrl || data?.userAvatar || data?.avatarUrl || data?.avatar || '').trim();
      }

      // =====================================================================
      // HOST-CONFIGURABLE GIFT RULES (LOCALSTORAGE)
      // =====================================================================
      const FPS_GIFT_RULES_KEY = 'fpsgraffiti_gift_rules_v2';
      const FPS_TRIGGER_OPTIONS = {
        pistol:       '🔫 Pistol (Normal)',
        shotgun:      '💥 Shotgun (Normal)',
        rifle_normal: '🔥 Rifle Burst 3x',
        rifle_vip:    '🎁 Rifle VIP + Finger Heart 🫰',
        heart_only:   '🫰 Finger Heart Saja',
        slide_wall:   '➡️ Geser Tembok Baru',
        none:         '🚫 Abaikan (Nonaktif)'
      };
      const DEFAULT_FPS_GIFT_RULES = [
        { label: '🌹 Mawar',        keyword: 'mawar, rose, tiktok, kopi, kerucut es krim, kecup jauh, headphone, peluk erat, hug', minDiamonds: 1,  trigger: 'shotgun'      },
        { label: '🫰 Finger Heart', keyword: 'finger heart, finger_heart, jari hati, bola berputar',                            minDiamonds: 5,  trigger: 'rifle_normal' },
        { label: '🥀 Rosa',         keyword: 'rosa, lollipop, lolipop',                                                          minDiamonds: 10, trigger: 'rifle_vip'    },
        { label: '🍩 Donut',        keyword: 'donut, donat, doughnut',                                                         minDiamonds: 30, trigger: 'rifle_vip'    }
      ];

      function loadFpsGiftRules() {
        try {
          const raw = readPersistentRaw(FPS_GIFT_RULES_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
          }
        } catch (e) {}
        return DEFAULT_FPS_GIFT_RULES.map(r => ({ ...r }));
      }

      let fpsGiftRules = loadFpsGiftRules();

      function saveFpsGiftRules() {
        try { writePersistentRaw(FPS_GIFT_RULES_KEY, JSON.stringify(fpsGiftRules)); } catch (e) {}
      }

      function resolveFpsGiftRule(giftName, totalDiamonds) {
        const rawName = String(giftName || '').toLowerCase().trim();
        const normName = rawName.replace(/[_\s]+/g, ' ');
        const dia = Math.max(0, Number(totalDiamonds) || 0);

        if (normName) {
          for (let i = 0; i < fpsGiftRules.length; i++) {
            const r = fpsGiftRules[i];
            const kws = String(r.keyword || '')
              .toLowerCase()
              .split(',')
              .map(s => s.trim().replace(/[_\s]+/g, ' '))
              .filter(Boolean);
            if (kws.some(kw => normName.includes(kw) || rawName.includes(kw.replace(/\s+/g, '_')))) {
              return r;
            }
          }
        }

        const byDia = [...fpsGiftRules].sort((a, b) => (b.minDiamonds || 0) - (a.minDiamonds || 0));
        for (let i = 0; i < byDia.length; i++) {
          if (dia >= (byDia[i].minDiamonds || 0)) return byDia[i];
        }
        return byDia[byDia.length - 1] || DEFAULT_FPS_GIFT_RULES[0];
      }

      function renderFpsGiftRulesUi() {
        const listEl = document.getElementById('fpsGiftRulesList');
        if (!listEl) return;
        listEl.innerHTML = '';

        fpsGiftRules.forEach((rule, idx) => {
          const card = document.createElement('div');
          card.className = 'fps-gift-rule-card';

          const topRow = document.createElement('div');
          topRow.className = 'fps-gift-rule-row';

          const inpKw = document.createElement('input');
          inpKw.className = 'fps-rule-input';
          inpKw.type = 'text';
          inpKw.placeholder = 'Nama/Keyword Gift (mis. rose, mawar)';
          inpKw.value = rule.keyword || rule.label || '';
          inpKw.onchange = () => {
            const val = inpKw.value.trim();
            fpsGiftRules[idx].keyword = val;
            fpsGiftRules[idx].label = val.split(',')[0].trim() || `Gift ${fpsGiftRules[idx].minDiamonds}💎`;
            saveFpsGiftRules();
          };

          const inpDia = document.createElement('input');
          inpDia.className = 'fps-rule-num';
          inpDia.type = 'number';
          inpDia.min = '1';
          inpDia.value = String(rule.minDiamonds || 1);
          inpDia.onchange = () => {
            fpsGiftRules[idx].minDiamonds = Math.max(1, parseInt(inpDia.value, 10) || 1);
            inpDia.value = String(fpsGiftRules[idx].minDiamonds);
            saveFpsGiftRules();
          };

          const diaSpan = document.createElement('span');
          diaSpan.style.fontSize = '11px';
          diaSpan.textContent = '💎';

          topRow.appendChild(inpKw);
          topRow.appendChild(inpDia);
          topRow.appendChild(diaSpan);

          const botRow = document.createElement('div');
          botRow.className = 'fps-gift-rule-row';

          const sel = document.createElement('select');
          sel.className = 'fps-rule-select';
          Object.keys(FPS_TRIGGER_OPTIONS).forEach((k) => {
            const opt = document.createElement('option');
            opt.value = k;
            opt.textContent = FPS_TRIGGER_OPTIONS[k];
            if (rule.trigger === k) opt.selected = true;
            sel.appendChild(opt);
          });
          sel.onchange = () => {
            fpsGiftRules[idx].trigger = sel.value;
            saveFpsGiftRules();
          };

          const btnTest = document.createElement('button');
          btnTest.className = 'fps-rule-mini-btn';
          btnTest.style.background = '#16a34a';
          btnTest.textContent = '▶';
          btnTest.title = 'Uji aturan gift ini';
          btnTest.onclick = () => {
            ensureAudio();
            closeDrawer();
            const r = fpsGiftRules[idx];
            const firstKw = (r.keyword || r.label || 'Gift').split(',')[0].trim();
            const randUser = DEMO_USERS[Math.floor(Math.random() * DEMO_USERS.length)];
            queueGraffitiAction({
              username: randUser,
              avatarUrl: '',
              eventType: 'gift',
              giftLabel: `1x ${firstKw}`,
              diamonds: r.minDiamonds || 1,
              triggerMode: r.trigger || 'rifle_vip'
            });
          };

          const btnDel = document.createElement('button');
          btnDel.className = 'fps-rule-mini-btn';
          btnDel.style.background = '#dc2626';
          btnDel.textContent = '✕';
          btnDel.title = 'Hapus aturan';
          btnDel.onclick = () => {
            if (fpsGiftRules.length <= 1) return;
            fpsGiftRules.splice(idx, 1);
            saveFpsGiftRules();
            renderFpsGiftRulesUi();
          };

          botRow.appendChild(sel);
          botRow.appendChild(btnTest);
          botRow.appendChild(btnDel);

          card.appendChild(topRow);
          card.appendChild(botRow);
          listEl.appendChild(card);
        });
      }

      document.getElementById('btnAddFpsGiftRule')?.addEventListener('click', () => {
        fpsGiftRules.push({
          label: '🎵 TikTok',
          keyword: 'tiktok',
          minDiamonds: 1,
          trigger: 'pistol'
        });
        saveFpsGiftRules();
        renderFpsGiftRulesUi();
      });

      document.getElementById('btnResetFpsGiftRules')?.addEventListener('click', () => {
        fpsGiftRules = DEFAULT_FPS_GIFT_RULES.map(r => ({ ...r }));
        saveFpsGiftRules();
        renderFpsGiftRulesUi();
        showToast('↺ Aturan Gift FPS direset ke default');
      });

      renderFpsGiftRulesUi();

      function handleIncomingLiveEvent(type, data) {
        if (!data || typeof data !== 'object') return;
        const name = extractName(data);
        const uid = String(data.uniqueId || data.username || name).toLowerCase();
        const avatar = extractAvatar(data);

        if (type === 'gift') {
          if (!document.getElementById('chkGift')?.checked) return;
          const giftName = String(data.giftName || data.name || 'Gift');
          const count = Number(data.repeatCount || data.giftCount || 1) || 1;
          const diamonds = Number(data.diamondCount || 1) || 1;
          const totalDiamonds = diamonds * count;
          if (isDuplicateEvent('gift', `${uid}|${giftName}|${count}`)) return;
          const matchedRule = resolveFpsGiftRule(giftName, totalDiamonds);
          const triggerMode = matchedRule ? matchedRule.trigger : 'rifle_vip';
          if (triggerMode === 'none') return;
          queueGraffitiAction({
            username: name,
            avatarUrl: avatar,
            eventType: 'gift',
            giftLabel: `${count}x ${giftName}`,
            diamonds: totalDiamonds,
            triggerMode
          });
          return;
        }

        if (type === 'like') {
          if (!document.getElementById('chkLike')?.checked) return;
          if (isDuplicateEvent('like', uid)) return;
          queueGraffitiAction({
            username: name,
            avatarUrl: avatar,
            eventType: 'like'
          });
          return;
        }

        if (type === 'viewer-join' || type === 'member' || type === 'join') {
          if (!document.getElementById('chkJoin')?.checked) return;
          if (isDuplicateEvent('join', uid)) return;
          queueGraffitiAction({
            username: name,
            avatarUrl: avatar,
            eventType: 'join'
          });
          return;
        }

        if (type === 'follow' || (type === 'social' && String(data.displayType || '').toLowerCase().includes('follow'))) {
          if (!document.getElementById('chkFollow')?.checked) return;
          if (isDuplicateEvent('follow', uid)) return;
          queueGraffitiAction({
            username: name,
            avatarUrl: avatar,
            eventType: 'follow'
          });
          return;
        }

        if (type === 'share' || (type === 'social' && String(data.displayType || '').toLowerCase().includes('share'))) {
          if (!document.getElementById('chkShare')?.checked) return;
          if (isDuplicateEvent('share', uid)) return;
          queueGraffitiAction({
            username: name,
            avatarUrl: avatar,
            eventType: 'share'
          });
          return;
        }

        if (type === 'chat') {
          if (!document.getElementById('chkChat')?.checked) return;
          const msg = String(data.comment || data.text || '').trim();
          if (!msg || isDuplicateEvent('chat', `${uid}|${msg}`)) return;
          queueGraffitiAction({
            username: name,
            avatarUrl: avatar,
            eventType: 'chat'
          });
        }
      }

      // Global Android Bridge Entry Point (used by FloatingChatService & OverlayViewModel)
      window.triggerSocketEvent = function (type, rawData) {
        try {
          const parsed = (typeof rawData === 'string') ? JSON.parse(rawData) : rawData;
          handleIncomingLiveEvent(type, parsed);
        } catch (e) {}
      };

      const urlParams = new URLSearchParams(window.location.search);
      let currentRoom = (urlParams.get('room') || '').replace(/^@/, '').trim();
      const SERVER_HOST = urlParams.get('server') || atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=');
      const connDot = document.getElementById('connDot');
      const inpRoom = document.getElementById('inpRoom');
      if (inpRoom && currentRoom) inpRoom.value = currentRoom;

      let socket = null;
      function connectSocket(roomName) {
        currentRoom = (roomName || '').replace(/^@/, '').trim();
        if (!currentRoom) return;
        if (socket) {
          try { socket.disconnect(); } catch (e) {}
          socket = null;
        }
        if (typeof io !== 'function') return;
        try {
          socket = io(SERVER_HOST, {
            query: { room: currentRoom },
            transports: ['websocket', 'polling'],
            reconnection: true
          });
          window.socket = socket;
          socket.on('connect', () => {
            if (connDot) connDot.classList.add('online');
            if (currentRoom) socket.emit('connect-tiktok', { username: currentRoom, room: currentRoom });
          });
          socket.on('disconnect', () => {
            if (connDot) connDot.classList.remove('online');
          });
          socket.on('viewer-join', (d) => handleIncomingLiveEvent('viewer-join', d));
          socket.on('member', (d) => handleIncomingLiveEvent('member', d));
          socket.on('like', (d) => handleIncomingLiveEvent('like', d));
          socket.on('gift', (d) => handleIncomingLiveEvent('gift', d));
          socket.on('follow', (d) => handleIncomingLiveEvent('follow', d));
          socket.on('share', (d) => handleIncomingLiveEvent('share', d));
          socket.on('social', (d) => handleIncomingLiveEvent('social', d));
          socket.on('chat', (d) => handleIncomingLiveEvent('chat', d));
        } catch (e) {}
      }

      /* =====================================================================
         16. UI CONTROLS, TOAST, DEMO LOOP & LIFECYCLE
         ===================================================================== */
      const drawer = document.getElementById('settingsDrawer');
      const backdrop = document.getElementById('drawerBackdrop');
      const toastEl = document.getElementById('toast');
      let toastTimer = null;

      function showToast(msg) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
      }

      function openDrawer() {
        drawer.classList.add('open');
        backdrop.classList.add('open');
      }

      function closeDrawer() {
        drawer.classList.remove('open');
        backdrop.classList.remove('open');
      }

      document.getElementById('btnOpenSettings').addEventListener('click', () => { ensureAudio(); openDrawer(); });
      document.getElementById('btnRestoreHud').addEventListener('click', () => { ensureAudio(); openDrawer(); });
      document.getElementById('btnCloseSettings').addEventListener('click', closeDrawer);
      backdrop.addEventListener('click', closeDrawer);

      const FPS_HOST_SETTINGS_KEY = 'fpsgraffiti_host_settings_v1';
      let fpsSaveBtnTimer = null;

      function collectFpsHostSettings() {
        const chk = (id, defVal) => {
          const el = document.getElementById(id);
          return el ? !!el.checked : defVal;
        };
        return {
          chkJoin: chk('chkJoin', true),
          chkLike: chk('chkLike', true),
          chkGift: chk('chkGift', true),
          chkFollow: chk('chkFollow', true),
          chkShare: chk('chkShare', true),
          chkChat: chk('chkChat', false),
          chkBugs: chk('chkBugs', true),
          chkLightning: chk('chkLightning', true),
          chkSound: chk('chkSound', true),
          chkShowBar: chk('chkShowBar', true),
          room: (document.getElementById('inpRoom')?.value || '').replace(/^@/, '').trim(),
          savedAt: Date.now()
        };
      }

      function saveFpsHostSettings(showFeedback = false) {
        const payload = collectFpsHostSettings();
        const ok = writePersistentRaw(FPS_HOST_SETTINGS_KEY, JSON.stringify(payload));
        saveFpsGiftRules();
        const statusEl = document.getElementById('hostSettingsStatus');
        if (statusEl && ok) {
          const t = new Date(payload.savedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          statusEl.textContent = `✅ Tersimpan di HP (${t})`;
          statusEl.style.color = '#86efac';
        }
        if (showFeedback) {
          const btn = document.getElementById('btnSaveHostSettings');
          if (btn) {
            btn.classList.add('saved');
            btn.textContent = '✅ Pengaturan Tersimpan!';
            clearTimeout(fpsSaveBtnTimer);
            fpsSaveBtnTimer = setTimeout(() => {
              btn.classList.remove('saved');
              btn.textContent = '💾 Simpan Pengaturan';
            }, 2000);
          }
          showToast('💾 Pengaturan FPS Graffiti tersimpan di HP!');
        }
      }

      function loadFpsHostSettings() {
        try {
          const raw = readPersistentRaw(FPS_HOST_SETTINGS_KEY);
          if (!raw) return;
          const s = JSON.parse(raw);
          if (!s || typeof s !== 'object') return;
          const setChk = (id, val) => {
            const el = document.getElementById(id);
            if (el && typeof val === 'boolean') el.checked = val;
          };
          setChk('chkJoin', s.chkJoin);
          setChk('chkLike', s.chkLike);
          setChk('chkGift', s.chkGift);
          setChk('chkFollow', s.chkFollow);
          setChk('chkShare', s.chkShare);
          setChk('chkChat', s.chkChat);
          setChk('chkBugs', s.chkBugs);
          setChk('chkLightning', s.chkLightning);
          setChk('chkSound', s.chkSound);
          setChk('chkShowBar', s.chkShowBar);
          bugsEnabled = document.getElementById('chkBugs')?.checked ?? true;
          lightningEnabled = document.getElementById('chkLightning')?.checked ?? true;
          soundEnabled = document.getElementById('chkSound')?.checked ?? true;
          const showBar = document.getElementById('chkShowBar')?.checked ?? true;
          stageEl.classList.toggle('hud-hidden', !showBar);
          if (s.room && !urlParams.get('room') && inpRoom) {
            inpRoom.value = s.room;
            currentRoom = s.room;
          }
          if (s.savedAt) {
            const statusEl = document.getElementById('hostSettingsStatus');
            if (statusEl) {
              const t = new Date(s.savedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
              statusEl.textContent = `✅ Pengaturan dimuat (${t})`;
              statusEl.style.color = '#86efac';
            }
          }
        } catch (e) {}
      }

      ['chkJoin', 'chkLike', 'chkGift', 'chkFollow', 'chkShare', 'chkChat'].forEach((id) => {
        document.getElementById(id)?.addEventListener('change', () => saveFpsHostSettings(false));
      });
      document.getElementById('btnSaveHostSettings')?.addEventListener('click', () => saveFpsHostSettings(true));

      const chkShowBar = document.getElementById('chkShowBar');
      document.getElementById('btnHideBar').addEventListener('click', () => {
        stageEl.classList.add('hud-hidden');
        if (chkShowBar) chkShowBar.checked = false;
        saveFpsHostSettings(false);
      });
      chkShowBar.addEventListener('change', () => {
        stageEl.classList.toggle('hud-hidden', !chkShowBar.checked);
        saveFpsHostSettings(false);
      });

      document.getElementById('chkBugs').addEventListener('change', (e) => {
        bugsEnabled = !!e.target.checked;
        if (bugsEnabled && bugs.length === 0) initInitialBugs();
        saveFpsHostSettings(false);
      });

      document.getElementById('chkLightning').addEventListener('change', (e) => {
        lightningEnabled = !!e.target.checked;
        saveFpsHostSettings(false);
      });

      document.getElementById('chkSound').addEventListener('change', (e) => {
        soundEnabled = !!e.target.checked;
        saveFpsHostSettings(false);
      });

      const DEMO_USERS = ['Citra_Yulandari', 'Afdal_138', 'Enfia3', 'Aquarius_1102', 'Budi_Santoso', 'Rina_Cantik', 'Surya_Live', 'Nadia_Star', 'Dika_Pro'];
      let demoIdx = 0;

      document.getElementById('btnTestJoin').addEventListener('click', () => {
        ensureAudio(); closeDrawer();
        const u = DEMO_USERS[demoIdx++ % DEMO_USERS.length];
        queueGraffitiAction({ username: u, avatarUrl: '', eventType: 'join' });
      });

      document.getElementById('btnTestLike').addEventListener('click', () => {
        ensureAudio(); closeDrawer();
        const u = DEMO_USERS[demoIdx++ % DEMO_USERS.length];
        queueGraffitiAction({ username: u, avatarUrl: '', eventType: 'like' });
      });

      document.getElementById('btnTestGift').addEventListener('click', () => {
        ensureAudio(); closeDrawer();
        const u = DEMO_USERS[demoIdx++ % DEMO_USERS.length];
        queueGraffitiAction({ username: u, avatarUrl: '', eventType: 'gift', giftLabel: '1x Rosa', diamonds: 10 });
      });

      document.getElementById('btnTestFollow').addEventListener('click', () => {
        ensureAudio(); closeDrawer();
        const u = DEMO_USERS[demoIdx++ % DEMO_USERS.length];
        queueGraffitiAction({ username: u, avatarUrl: '', eventType: 'follow' });
      });

      document.getElementById('btnTestShare').addEventListener('click', () => {
        ensureAudio(); closeDrawer();
        const u = DEMO_USERS[demoIdx++ % DEMO_USERS.length];
        queueGraffitiAction({ username: u, avatarUrl: '', eventType: 'share' });
      });

      document.getElementById('btnSlideWall').addEventListener('click', () => {
        ensureAudio(); closeDrawer();
        panToFreshWall();
        showToast('➡️ Tembok baru siap ditembak!');
      });

      const btnQuickNextWall = document.getElementById('btnQuickNextWall');
      if (btnQuickNextWall) {
        btnQuickNextWall.addEventListener('pointerdown', (e) => e.stopPropagation());
        btnQuickNextWall.addEventListener('click', (e) => {
          e.stopPropagation();
          ensureAudio();
          panToFreshWall();
          showToast('➡️ Tembok baru siap ditembak!');
        });
      }

      document.getElementById('btnClearWall').addEventListener('click', () => {
        closeDrawer();
        wallSplats.length = 0;
        wallBulletHoles.length = 0;
        bugSplats.length = 0;
        bugFragments.length = 0;
        floorPuddles.length = 0;
        floorBalls.length = 0;
        shotQueue.length = 0;
        activeAction = null;
        currentSlotIndex = 0;
        weaponState.mode = 'rifle';
        weaponState.heartTimer = 0;
        showToast('🧹 Tembok dibersihkan');
      });

      document.getElementById('btnConnectRoom').addEventListener('click', () => {
        const r = (inpRoom.value || '').replace(/^@/, '').trim();
        if (!r) return;
        saveFpsHostSettings(false);
        connectSocket(r);
        closeDrawer();
        showToast(`📡 Menghubungkan ke @${r}...`);
      });

      // Optional Auto-Demo Loop (OFF by default, stoppable via window.stopDemo)
      let autoDemoTimer = null;
      function stopAutoDemo() {
        if (autoDemoTimer) {
          clearInterval(autoDemoTimer);
          autoDemoTimer = null;
        }
        const chk = document.getElementById('chkAutoDemo');
        if (chk) chk.checked = false;
      }
      window.stopDemo = stopAutoDemo;

      document.getElementById('chkAutoDemo').addEventListener('change', (e) => {
        ensureAudio();
        if (e.target.checked) {
          stopAutoDemo();
          e.target.checked = true;
          let step = 0;
          autoDemoTimer = setInterval(() => {
            const u = DEMO_USERS[demoIdx++ % DEMO_USERS.length];
            const cycle = ['join', 'like', 'like', 'follow', 'share', 'gift'];
            const ev = cycle[step++ % cycle.length];
            queueGraffitiAction({ username: u, avatarUrl: '', eventType: ev, diamonds: ev === 'gift' ? 10 : 1 });
          }, 1350);
          showToast('🤖 Demo otomatis aktif');
        } else {
          stopAutoDemo();
          showToast('⏹️ Demo otomatis dimatikan');
        }
      });

      window.addEventListener('resize', resizeCanvas);
      window.addEventListener('pagehide', () => {
        stopAutoDemo();
        try { if (socket) socket.disconnect(); } catch (e) {}
      });

      // Boot
      resizeCanvas();
      loadFpsHostSettings();
      initInitialBugs();
      if (currentRoom) {
        setTimeout(() => connectSocket(currentRoom), 400);
      }
      requestAnimationFrame(frameLoop);
    })();

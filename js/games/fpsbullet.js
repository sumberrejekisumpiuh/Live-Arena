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

      function getLayout() {
        const skyBottom = H * 0.145;
        const parapetTop = H * 0.145;
        const wallTop = H * 0.215;
        const wallBottom = H * 0.755;
        const hazardBottom = H * 0.835;
        return { skyBottom, parapetTop, wallTop, wallBottom, hazardBottom };
      }

      function seededRand(seed) {
        const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
        return s - Math.floor(s);
      }

      /* =====================================================================
         2. PROCEDURAL WEB AUDIO ENGINE (LIVE GUNSHOTS, CONCRETE CHIP, SHELL CLINK)
         ===================================================================== */
      let audioCtx = null;
      let soundEnabled = true;
      let lastShotAudioMs = 0;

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

      function playLiveGunshot(weaponType) {
        const nowMs = performance.now();
        // Throttle rapid-fire audio slightly so machine-gun bursts stay crisp & punchy
        const minGap = weaponType === 'rifle' ? 48 : (weaponType === 'pistol' ? 55 : 65);
        if (nowMs - lastShotAudioMs < minGap) return;
        lastShotAudioMs = nowMs;

        const ac = ensureAudio();
        if (!ac) return;
        const t = ac.currentTime;
        try {
          // 1. Sharp gunpowder crack (high-impact filtered noise)
          const dur = weaponType === 'shotgun' ? 0.14 : (weaponType === 'rifle' ? 0.095 : 0.08);
          const bufLen = Math.floor(ac.sampleRate * dur);
          const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < bufLen; i++) {
            const env = Math.exp(-i / (bufLen * (weaponType === 'shotgun' ? 0.24 : 0.18)));
            data[i] = (Math.random() * 2 - 1) * env;
          }
          const noise = ac.createBufferSource();
          noise.buffer = buf;

          const hp = ac.createBiquadFilter();
          hp.type = 'bandpass';
          hp.frequency.value = weaponType === 'pistol' ? 1850 : (weaponType === 'rifle' ? 1400 : 880);
          hp.Q.value = 0.7;

          const nGain = ac.createGain();
          nGain.gain.setValueAtTime(weaponType === 'shotgun' ? 0.34 : 0.26, t);
          nGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

          noise.connect(hp);
          hp.connect(nGain);
          nGain.connect(ac.destination);
          noise.start(t);

          // 2. Low-end ballistic punch thump
          const osc = ac.createOscillator();
          const oGain = ac.createGain();
          osc.type = 'triangle';
          const f0 = weaponType === 'shotgun' ? 155 : (weaponType === 'rifle' ? 220 : 280);
          osc.frequency.setValueAtTime(f0, t);
          osc.frequency.exponentialRampToValueAtTime(36, t + 0.075);
          oGain.gain.setValueAtTime(weaponType === 'shotgun' ? 0.30 : 0.20, t);
          oGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
          osc.connect(oGain);
          oGain.connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.085);
        } catch (e) {}
      }

      function playConcreteImpact() {
        const ac = ensureAudio();
        if (!ac) return;
        const t = ac.currentTime;
        try {
          const bufLen = Math.floor(ac.sampleRate * 0.055);
          const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < bufLen; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.22));
          }
          const src = ac.createBufferSource();
          src.buffer = buf;
          const flt = ac.createBiquadFilter();
          flt.type = 'highpass';
          flt.frequency.value = 2100;
          const g = ac.createGain();
          g.gain.setValueAtTime(0.10, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
          src.connect(flt);
          flt.connect(g);
          g.connect(ac.destination);
          src.start(t);
        } catch (e) {}
      }

      function playShellClink() {
        const ac = ensureAudio();
        if (!ac) return;
        const t = ac.currentTime;
        try {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(3400 + Math.random() * 900, t);
          g.gain.setValueAtTime(0.035, t);
          g.gain.exponentialRampToValueAtTime(0.0008, t + 0.055);
          osc.connect(g);
          g.connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.06);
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
          const bufLen = Math.floor(ac.sampleRate * 0.48);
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
          flt.frequency.setValueAtTime(220, t);
          flt.frequency.linearRampToValueAtTime(580, t + 0.22);
          flt.frequency.linearRampToValueAtTime(170, t + 0.48);
          const g = ac.createGain();
          g.gain.setValueAtTime(0.18, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
          src.connect(flt);
          flt.connect(g);
          g.connect(ac.destination);
          src.start(t);
        } catch (e) {}
      }

      /* =====================================================================
         3. PRE-BAKED CONCRETE BULLET CRATER STAMPS (60 FPS PHOTOREALISTIC HOLES!)
         ===================================================================== */
      const CRATER_VARIANTS = 6;
      const CRATER_STAMP_PX = 48;
      const craterStamps = [];

      function buildCraterStamps() {
        for (let v = 0; v < CRATER_VARIANTS; v++) {
          const c = document.createElement('canvas');
          c.width = CRATER_STAMP_PX;
          c.height = CRATER_STAMP_PX;
          const g = c.getContext('2d');
          const cx = CRATER_STAMP_PX * 0.5;
          const cy = CRATER_STAMP_PX * 0.5;
          const seed = (v + 1) * 37.9;

          // 1. Subtle gunpowder scorch & concrete dust ring
          const dustGrad = g.createRadialGradient(cx, cy, 4, cx, cy, 22);
          dustGrad.addColorStop(0, 'rgba(18, 20, 26, 0.52)');
          dustGrad.addColorStop(0.55, 'rgba(218, 222, 228, 0.34)');
          dustGrad.addColorStop(1, 'rgba(200, 206, 214, 0)');
          g.fillStyle = dustGrad;
          g.beginPath();
          g.arc(cx, cy, 22, 0, Math.PI * 2);
          g.fill();

          // 2. Fine radial stress cracks into surrounding concrete
          g.strokeStyle = 'rgba(18, 22, 28, 0.85)';
          g.lineCap = 'round';
          const crackCount = 4 + (v % 3);
          for (let k = 0; k < crackCount; k++) {
            const ang = (k / crackCount) * Math.PI * 2 + seededRand(seed + k * 7.1) * 0.9;
            const len = 10 + seededRand(seed + k * 11.3) * 11;
            const midA = ang + (seededRand(seed + k * 5.7) - 0.5) * 0.45;
            g.lineWidth = 0.85 + seededRand(seed + k * 2.1) * 0.65;
            g.beginPath();
            g.moveTo(cx + Math.cos(ang) * 4, cy + Math.sin(ang) * 4);
            g.lineTo(cx + Math.cos(midA) * (len * 0.55), cy + Math.sin(midA) * (len * 0.55));
            g.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
            g.stroke();
          }

          // 3. Jagged light-chalk chipped concrete outer crater rim
          g.beginPath();
          const rimPts = 11;
          for (let i = 0; i < rimPts; i++) {
            const a = (i / rimPts) * Math.PI * 2;
            const r = 8.4 + seededRand(seed + i * 9.3) * 3.8;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
          }
          g.closePath();
          g.fillStyle = '#cfd5dc';
          g.fill();
          g.strokeStyle = 'rgba(32, 37, 46, 0.55)';
          g.lineWidth = 1.0;
          g.stroke();

          // 4. Mid crushed charcoal concrete bevel
          g.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            const r = 6.2 + seededRand(seed + 40 + i * 6.1) * 2.2;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
          }
          g.closePath();
          g.fillStyle = '#3c434f';
          g.fill();

          // 5. Deep pitch-black impact bore core (gives razor-sharp contrast for bullet letters!)
          g.beginPath();
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * Math.PI * 2;
            const r = 4.3 + seededRand(seed + 80 + i * 4.7) * 1.3;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
          }
          g.closePath();
          g.fillStyle = '#07090d';
          g.fill();

          // Subtle lower-right chipped highlight crescent for 3D depth under floodlight
          g.strokeStyle = 'rgba(241, 245, 249, 0.72)';
          g.lineWidth = 1.1;
          g.beginPath();
          g.arc(cx, cy, 7.6, 0.25, 1.85);
          g.stroke();

          craterStamps.push(c);
        }
      }

      // Dedicated TIGHT high-contrast bullet-hole stamps for text & portraits so letters stay razor-sharp!
      const textCraterStamps = [];
      function buildTextCraterStamps() {
        for (let v = 0; v < CRATER_VARIANTS; v++) {
          const c = document.createElement('canvas');
          c.width = CRATER_STAMP_PX;
          c.height = CRATER_STAMP_PX;
          const g = c.getContext('2d');
          const cx = CRATER_STAMP_PX * 0.5;
          const cy = CRATER_STAMP_PX * 0.5;
          const seed = (v + 7) * 53.3;

          // 1. Tight micro-cracks confined strictly near rim (never bridging adjacent letters!)
          g.strokeStyle = 'rgba(14, 18, 24, 0.72)';
          g.lineCap = 'round';
          const crackCount = 3 + (v % 2);
          for (let k = 0; k < crackCount; k++) {
            const ang = (k / crackCount) * Math.PI * 2 + seededRand(seed + k * 5.1) * 1.1;
            const len = 14 + seededRand(seed + k * 7.3) * 4.5;
            g.lineWidth = 1.0;
            g.beginPath();
            g.moveTo(cx + Math.cos(ang) * 9, cy + Math.sin(ang) * 9);
            g.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
            g.stroke();
          }

          // 2. Crisp bright chalk-white chipped concrete collar for instant contrast on grey concrete!
          g.beginPath();
          const rimPts = 10;
          for (let i = 0; i < rimPts; i++) {
            const a = (i / rimPts) * Math.PI * 2;
            const r = 13.5 + seededRand(seed + i * 8.1) * 2.8;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
          }
          g.closePath();
          g.fillStyle = '#e8eef5';
          g.fill();

          // 3. Dark recessed bevel ring
          g.beginPath();
          g.arc(cx, cy, 11.2, 0, Math.PI * 2);
          g.fillStyle = '#252b35';
          g.fill();

          // 4. Deep jet-black bullet bore core (large & crisp so letter shapes read effortlessly!)
          g.beginPath();
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * Math.PI * 2;
            const r = 8.4 + seededRand(seed + 40 + i * 3.9) * 1.5;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
          }
          g.closePath();
          g.fillStyle = '#05070b';
          g.fill();

          textCraterStamps.push(c);
        }
      }
      buildCraterStamps();
      buildTextCraterStamps();

      /* =====================================================================
         4. AVATAR CACHE & USER WEAPON SPRITES (EXACT SAME ASSETS AS FPS GRAFFITI)
         ===================================================================== */
      const avatarCache = new Map();
      function getAvatarEntry(url) {
        if (!url || typeof url !== 'string' || !url.startsWith('http')) return null;
        if (avatarCache.has(url)) return avatarCache.get(url);
        const entry = { img: new Image(), loaded: false, failed: false, corsOk: true };
        entry.img.crossOrigin = 'anonymous';
        entry.img.onload = () => { entry.loaded = true; };
        entry.img.onerror = () => {
          if (entry.img.crossOrigin) {
            const retryImg = new Image();
            retryImg.onload = () => {
              entry.img = retryImg;
              entry.loaded = true;
              entry.corsOk = false;
            };
            retryImg.onerror = () => { entry.failed = true; };
            retryImg.src = url;
          } else {
            entry.failed = true;
          }
        };
        entry.img.src = url;
        avatarCache.set(url, entry);
        if (avatarCache.size > 120) {
          const oldest = avatarCache.keys().next().value;
          avatarCache.delete(oldest);
        }
        return entry;
      }

      // User-Uploaded Magenta Cyber Assault Rifle PNG Sprite Frames
      const RIFLE_FRAME_SOURCES = [
        'gif/riflekanan/layer_0.png',
        'gif/riflekanan/layer_1.png',
        'gif/riflekanan/layer_2.png',
        'gif/riflekanan/layer_3.png',
        'gif/riflekanan/layer_4.png',
        'gif/riflekanan/layer_5.png'
      ];
      const RIFLE_MUZZLE_NORM = [
        { x: 0.310, y: 0.890 },
        { x: 0.330, y: 0.680 },
        { x: 0.355, y: 0.535 },
        { x: 0.655, y: 0.168 },
        { x: 0.655, y: 0.168 },
        { x: 0.422, y: 0.342 }
      ];
      const RIFLE_BREECH_NORM = [
        { x: 0.850, y: 0.960 },
        { x: 0.860, y: 0.880 },
        { x: 0.870, y: 0.800 },
        { x: 0.930, y: 0.670 },
        { x: 0.930, y: 0.670 },
        { x: 0.875, y: 0.700 }
      ];
      const rifleSprites = RIFLE_FRAME_SOURCES.map((src) => {
        const img = new Image();
        const entry = { img, loaded: false };
        img.onload = () => { entry.loaded = true; };
        img.src = src;
        return entry;
      });
      let giftSideCounter = 0;

      // User-Uploaded Purple Cyber Shotgun PNG Sprite Frames
      const SHOTGUN_FRAME_SOURCES = [
        'gif/shotgun/layer_0.png',
        'gif/shotgun/layer_1.png',
        'gif/shotgun/layer_2.png',
        'gif/shotgun/layer_3.png',
        'gif/shotgun/layer_4.png'
      ];
      const SHOTGUN_MUZZLE_NORM = [
        { x: 0.405, y: 0.805 },
        { x: 0.460, y: 0.480 },
        { x: 0.475, y: 0.390 },
        { x: 0.575, y: 0.210 },
        { x: 0.675, y: 0.145 }
      ];
      const SHOTGUN_BREECH_NORM = [
        { x: 0.890, y: 0.950 },
        { x: 0.900, y: 0.860 },
        { x: 0.910, y: 0.820 },
        { x: 0.920, y: 0.780 },
        { x: 0.940, y: 0.720 }
      ];
      const shotgunSprites = SHOTGUN_FRAME_SOURCES.map((src) => {
        const img = new Image();
        const entry = { img, loaded: false };
        img.onload = () => { entry.loaded = true; };
        img.src = src;
        return entry;
      });

      // User-Uploaded Dual-Hand Cyber Pistol PNG Sprite Frames
      const PISTOL_FRAME_SOURCES = [
        'gif/pistol/layer_0.png',
        'gif/pistol/layer_1.png',
        'gif/pistol/layer_2.png',
        'gif/pistol/layer_3.png',
        'gif/pistol/layer_4.png'
      ];
      const PISTOL_MUZZLE_NORM = [
        { x: 0.620, y: 0.495 },
        { x: 0.600, y: 0.335 },
        { x: 0.530, y: 0.285 },
        { x: 0.585, y: 0.215 },
        { x: 0.545, y: 0.095 }
      ];
      const PISTOL_BREECH_NORM = [
        { x: 0.460, y: 0.720 },
        { x: 0.440, y: 0.580 },
        { x: 0.415, y: 0.520 },
        { x: 0.425, y: 0.460 },
        { x: 0.390, y: 0.365 }
      ];
      const pistolSprites = PISTOL_FRAME_SOURCES.map((src) => {
        const img = new Image();
        const entry = { img, loaded: false };
        img.onload = () => { entry.loaded = true; };
        img.src = src;
        return entry;
      });

      // User-Uploaded Gloved Finger-Heart PNG Sprite Frames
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
         5. WORLD STATE: BULLET HOLES, STIPPLE OVERLAYS, DUST, RUBBLE, SHELLS, BUGS
         ===================================================================== */
      let cameraX = 0;
      let targetCameraX = 0;
      let wallPageIndex = 0;

      // Smart row-based wall packing state (resets whenever panning to a fresh wall)
      let wallCursorY = 0;
      let smallColIndex = 0;
      let wallUsedBands = 0;

      // Dynamic First-Person Camera FX (shooting zoom-in/out + recoil kick + wall-pan walking motion)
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

      const wallBulletHoles = [];  // Permanent bullet craters: { worldX, y, size, stampIdx, isCrisp, bornMs }
      const wallCarvedTexts = [];  // Chiseled concrete groove backing revealed progressively as bullets punch each letter!
      const portraitFallbacks = []; // Only used if external TikTok avatar blocks CORS pixel read
      const projectiles = [];      // Supersonic live tracer bullets in flight
      const dustClouds = [];       // Billowing concrete wall dust plumes on bullet impact
      const rubbleChips = [];      // Flying concrete chips & stone fragments
      const sparks = [];           // Hot golden-orange ricochet sparks
      const shellCasings = [];     // Ejected brass shell casings bouncing on concrete floor
      const restingShells = [];    // Brass shells resting on the floor
      const floatingBanners = [];  // "KECOA CRUSHED!", "★ THANK YOU ★", etc.
      const floatingHearts = [];   // 3D glossy hearts rising during Finger-Heart pose
      const bugs = [];             // Crawling cockroaches, centipedes & house geckos (cicak) on wall
      const bugSplats = [];        // Temporary red blood splatters (with drips) that fade out on wall
      const bugFragments = [];     // Split/shattered bug & gecko body parts tumbling down to the floor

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
        mode: 'rifle',
        aimX: 0.5,
        aimY: 0.42,
        targetAimX: 0.5,
        targetAimY: 0.42,
        recoil: 0,
        muzzleFlash: 0,
        muzzleColor: '#ffae2b',
        tracerAlpha: 0,
        tracerColor: '#fde047',
        tracerStartX: 0,
        tracerStartY: 0,
        tracerEndX: 0,
        tracerEndY: 0,
        sideSign: 1,
        sideBlend: 1,
        heartTimer: 0,
        heartDuration: 2.5,
        heartPop: 0,
        rifleEquipProgress: 1,
        rifleShotToggle: false,
        shotgunEquipProgress: 1,
        pistolEquipProgress: 1,
        swayPhase: 0,
        idleTime: 0,
        combatAimBlend: 0       // 0 = normal upright idle stance, 1 = barrel aligned to shot target
      };

      const lightning = {
        alpha: 0,
        nextBoltIn: 3.5,
        boltPoints: []
      };

      /* =====================================================================
         6. BUGS & GECKO (CICAK) SYSTEM WITH SPLIT DEBRIS & FADING BLOOD SPLAT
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
          type, x: startX, y: startY, angle, turnVel: 0, speed,
          legPhase: Math.random() * Math.PI * 2,
          scale,
          pauseTimer: 0,
          moveTimer: 1.2 + Math.random() * 1.5,
          segments, alive: true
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
          // Split real cockroach PNG into front head/antennae half + rear wing/abdomen half + side shards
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
          // Split real house gecko (cicak) PNG into head/front-legs, mid-torso/hind-legs, and wriggling detached tail!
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
          // Shatter real centipede PNG into 5 tumbling sliced body chunks along its curved spine!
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
        // 1. Update fading red blood splatters & slow wall drips (always runs even if bugs toggled off)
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
        if (bugs.length < 5 && Math.random() < dt * 0.65) spawnBug();
        for (let i = bugs.length - 1; i >= 0; i--) {
          const b = bugs[i];

          // Realistic pause-and-dart gait for house gecko (cicak)!
          let moveFactor = 1;
          if (b.type === 'gecko') {
            if (b.pauseTimer > 0) {
              b.pauseTimer -= dt;
              moveFactor = 0;
              b.legPhase += dt * 3.5; // gentle tail-tip twitch while paused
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
          if (sx < -130 || sx > W + 130) bugs.splice(i, 1);
        }
      }

      function checkBugHit(worldX, worldY, hitRadius, killerName) {
        if (!bugsEnabled) return;
        for (let i = bugs.length - 1; i >= 0; i--) {
          const b = bugs[i];
          const reach = hitRadius + (b.type === 'gecko' ? 24 : (b.type === 'centipede' ? 22 : 22));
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
            const splatR = b.type === 'gecko' ? 25 : (b.type === 'centipede' ? 23 : 19);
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

            // 3. Red crimson blood mist & flying droplets on impact
            const bloodPalette = ['#7f1d1d', '#991b1b', '#dc2626', '#ef4444'];
            for (let k = 0; k < 16; k++) {
              const ang = Math.random() * Math.PI * 2;
              const spd = 55 + Math.random() * 155;
              rubbleChips.push({
                x: impactX - cameraX,
                y: impactY,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 45,
                size: 2.0 + Math.random() * 3.8,
                color: bloodPalette[Math.floor(Math.random() * bloodPalette.length)],
                rot: Math.random() * 6,
                vrot: (Math.random() - 0.5) * 14,
                life: 0.42 + Math.random() * 0.30,
                maxLife: 0.72
              });
            }
          }
        }
      }

      /* =====================================================================
         7. BULLET TYPOGRAPHY, DECORATIVE RIBBON/CROWN FRAMES & STIPPLE PORTRAIT ENGINE
         ===================================================================== */
      const samplerCanvas = document.createElement('canvas');
      const samplerCtx = samplerCanvas.getContext('2d', { willReadFrequently: true });

      function resetWallCursor() {
        const { wallTop } = getLayout();
        wallCursorY = wallTop + 20;
        smallColIndex = 0;
        wallUsedBands = 0;
      }

      function panToFreshWall() {
        wallPageIndex += 1;
        resetWallCursor();
        const prevCamX = cameraX;
        targetCameraX = wallPageIndex * W;
        cameraFx.panActive = true;
        cameraFx.panStartX = prevCamX;
        cameraFx.panTargetX = targetCameraX;
        cameraFx.panProgress = 0;
        cameraFx.panDuration = 0.92;
        cameraFx.panDir = targetCameraX >= prevCamX ? 1 : -1;
        playWallWhoosh();

        // Prune old holes/splats from > 2 walls ago to keep 60 FPS locked
        const cutoffX = (wallPageIndex - 2) * W;
        while (wallBulletHoles.length > 0 && wallBulletHoles[0].worldX < cutoffX) {
          wallBulletHoles.shift();
        }
        while (wallCarvedTexts.length > 0 && wallCarvedTexts[0].worldCenterX < cutoffX) {
          wallCarvedTexts.shift();
        }
        while (portraitFallbacks.length > 0 && portraitFallbacks[0].worldX < cutoffX) {
          portraitFallbacks.shift();
        }
        while (bugSplats.length > 0 && bugSplats[0].worldX < cutoffX) {
          bugSplats.shift();
        }
        while (restingShells.length > 0 && restingShells[0].worldX < cutoffX) {
          restingShells.shift();
        }
      }

      function getBandHeightForStyle(style) {
        const { wallTop, wallBottom } = getLayout();
        const wallH = wallBottom - wallTop;
        if (style === 'small') return Math.max(38, wallH * 0.13);
        if (style === 'medium' || style === 'medium_star' || style === 'medium_arrow') return Math.max(52, wallH * 0.17);
        if (style === 'large') return Math.max(66, wallH * 0.22);
        if (style === 'large_ribbon') return Math.max(92, wallH * 0.30);
        if (style === 'large_crown') return Math.max(102, wallH * 0.33);
        if (style === 'portrait_stipple') return wallH * 0.88;
        return 56;
      }

      function allocateWallSlot(style, nameLen) {
        const { wallTop, wallBottom } = getLayout();
        const bandH = getBandHeightForStyle(style);
        const maxBottom = wallBottom - 12;

        if (style === 'portrait_stipple') {
          if (wallUsedBands > 0) return null; // Request fresh wall so portrait gets full clean spotlight!
          wallUsedBands = 99; // Mark wall reserved
          wallCursorY = maxBottom;
          return {
            worldCenterX: wallPageIndex * W + W * 0.50,
            centerY: wallTop + (wallBottom - wallTop) * 0.48,
            boxW: W * 0.90,
            boxH: wallBottom - wallTop - 22
          };
        }

        // Pack 2 small names side-by-side ONLY if short (<= 7 chars); longer names get full readable width!
        if (style === 'small' && (nameLen || 0) <= 7) {
          if (smallColIndex === 0 && wallCursorY + bandH > maxBottom) return null;
          const col = smallColIndex;
          const cy = wallCursorY + bandH * 0.5;
          const cx = wallPageIndex * W + (col === 0 ? W * 0.275 : W * 0.725);
          if (smallColIndex === 0) {
            smallColIndex = 1;
          } else {
            smallColIndex = 0;
            wallCursorY += bandH + 6;
          }
          wallUsedBands += 1;
          return { worldCenterX: cx, centerY: cy, boxW: W * 0.44, boxH: bandH };
        }

        // Full-width styles close any half-used small row first
        if (smallColIndex === 1) {
          wallCursorY += getBandHeightForStyle('small') + 6;
          smallColIndex = 0;
        }
        if (wallCursorY + bandH > maxBottom) return null;

        const cy = wallCursorY + bandH * 0.5;
        wallCursorY += bandH + 8;
        wallUsedBands += 1;
        return {
          worldCenterX: wallPageIndex * W + W * 0.50,
          centerY: cy,
          boxW: W * 0.88,
          boxH: bandH
        };
      }

      /* =====================================================================
         DYNAMIC BULLET TEXT FONT PRESETS (5 CLEAR, READABLE STYLES)
         ===================================================================== */
      const BULLET_FONT_STORAGE_KEY = 'fpsbullet_font_style_v1';
      const BULLET_FONT_PRESETS = [
        {
          key: 'tactical',
          label: '1. Taktis Blok',
          desc: 'Tegas, tebal & super jelas',
          sample: 'BUDI LIVE',
          family: "'BulletAnton', 'Segoe UI', Roboto, Arial, sans-serif",
          loadFace: "400 32px 'BulletAnton'",
          weight: '400',
          uppercase: true,
          sizeScale: 1.08,
          spacingRatio: 0.11,
          stepFactor: 0.132,
          strokeRatio: 0.105
        },
        {
          key: 'marker',
          label: '2. Tulis Tangan Spidol',
          desc: 'Mirip spidol tebal, rapi dibaca',
          sample: 'Budi Live',
          family: "'BulletMarker', 'Segoe UI', Roboto, sans-serif",
          loadFace: "400 32px 'BulletMarker'",
          weight: '400',
          uppercase: false,
          sizeScale: 1.04,
          spacingRatio: 0.085,
          stepFactor: 0.128,
          strokeRatio: 0.10
        },
        {
          key: 'handwriting',
          label: '3. Tulis Tangan Kuas',
          desc: 'Tulisan tangan santai & jelas',
          sample: 'Budi Live',
          family: "'BulletBrush', 'Segoe UI', Roboto, sans-serif",
          loadFace: "400 32px 'BulletBrush'",
          weight: '400',
          uppercase: false,
          sizeScale: 1.24,
          spacingRatio: 0.06,
          stepFactor: 0.118,
          strokeRatio: 0.095
        },
        {
          key: 'comic',
          label: '4. Komik Street',
          desc: 'Gaya komik poster & mencolok',
          sample: 'BUDI LIVE',
          family: "'BulletBangers', Impact, Arial, sans-serif",
          loadFace: "400 32px 'BulletBangers'",
          weight: '400',
          uppercase: true,
          sizeScale: 1.18,
          spacingRatio: 0.11,
          stepFactor: 0.128,
          strokeRatio: 0.10
        },
        {
          key: 'classic',
          label: '5. Klasik Stempel',
          desc: 'Serif tebal bergaya ukiran batu',
          sample: 'BUDI LIVE',
          family: "'BulletSlab', Georgia, serif",
          loadFace: "400 32px 'BulletSlab'",
          weight: '400',
          uppercase: true,
          sizeScale: 1.02,
          spacingRatio: 0.10,
          stepFactor: 0.128,
          strokeRatio: 0.105
        }
      ];

      let currentBulletFontKey = (() => {
        try {
          const saved = readPersistentRaw(BULLET_FONT_STORAGE_KEY);
          if (saved && BULLET_FONT_PRESETS.some((f) => f.key === saved)) return saved;
        } catch (e) {}
        return 'tactical';
      })();

      function getActiveBulletFont() {
        return BULLET_FONT_PRESETS.find((f) => f.key === currentBulletFontKey) || BULLET_FONT_PRESETS[0];
      }

      // Preload all 5 bundled local TTF fonts immediately so Canvas sampling never misses a font
      if (document.fonts && typeof document.fonts.load === 'function') {
        BULLET_FONT_PRESETS.forEach((fp) => {
          document.fonts.load(fp.loadFace).catch(() => {});
        });
      }

      // Measure & draw character-spaced text so letters NEVER blur or crowd together!
      function measureSpacedText(g, text, letterSpacing) {
        if (!text) return 0;
        let total = 0;
        for (let i = 0; i < text.length; i++) {
          total += g.measureText(text[i]).width;
          if (i < text.length - 1) total += letterSpacing;
        }
        return total;
      }

      function drawSpacedText(g, text, centerX, centerY, letterSpacing, mode) {
        const totalW = measureSpacedText(g, text, letterSpacing);
        let curX = centerX - totalW * 0.5;
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          const cw = g.measureText(ch).width;
          if (mode === 'stroke') g.strokeText(ch, curX, centerY);
          else g.fillText(ch, curX, centerY);
          curX += cw + letterSpacing;
        }
        return totalW;
      }

      // Sample ultra-legible, generously spaced bullet-hole points spelling ANY username using the selected font!
      function sampleTextBulletPoints(text, centerWorldX, centerY, maxW, targetFontPx, stepHint, holeScale) {
        const preset = getActiveBulletFont();
        const rawTrim = String(text || 'User').trim().slice(0, 14) || 'User';
        const clean = preset.uppercase ? rawTrim.toUpperCase() : rawTrim;

        let fontPx = Math.round(targetFontPx * (preset.sizeScale || 1));
        let letterSpacing = Math.max(1.8, fontPx * (preset.spacingRatio || 0.11));
        const fontSpec = (px) => `${preset.weight} ${px}px ${preset.family}`;

        samplerCtx.font = fontSpec(fontPx);
        let measured = measureSpacedText(samplerCtx, clean, letterSpacing);
        if (measured > maxW * 0.92 && measured > 1) {
          const ratio = (maxW * 0.92) / measured;
          fontPx = Math.max(15, Math.floor(fontPx * ratio));
          letterSpacing = Math.max(1.4, fontPx * (preset.spacingRatio || 0.11));
          samplerCtx.font = fontSpec(fontPx);
          measured = measureSpacedText(samplerCtx, clean, letterSpacing);
        }

        const cw = Math.min(580, Math.max(64, Math.ceil(measured + 28)));
        const ch = Math.min(200, Math.max(44, Math.ceil(fontPx * 1.68)));
        samplerCanvas.width = cw;
        samplerCanvas.height = ch;

        samplerCtx.clearRect(0, 0, cw, ch);
        samplerCtx.fillStyle = '#ffffff';
        samplerCtx.font = fontSpec(fontPx);
        drawSpacedText(samplerCtx, clean, cw * 0.5, ch * 0.52, letterSpacing, 'fill');

        const imgData = samplerCtx.getImageData(0, 0, cw, ch).data;
        const pts = [];
        // Tight proportional step so every glyph arm is cleanly dotted without clogging O/A/B/E counters!
        const step = Math.max(3.0, Math.min(stepHint || 5.0, fontPx * (preset.stepFactor || 0.13)));
        const holeSize = Math.max(3.0, step * (holeScale || 0.92));

        // Scan column-by-column left-to-right so gunfire carves each letter progressively!
        for (let x = step * 0.5; x < cw - 1; x += step) {
          const ix = Math.floor(x);
          for (let y = step * 0.5; y < ch - 1; y += step) {
            const iy = Math.floor(y);
            const alpha = imgData[(iy * cw + ix) * 4 + 3];
            if (alpha > 130) {
              // Ultra-tight ±0.2px ballistic micro-variation keeps letters razor sharp
              const jx = (Math.random() - 0.5) * 0.4;
              const jy = (Math.random() - 0.5) * 0.4;
              pts.push({
                wx: centerWorldX + (x - cw * 0.5) + jx,
                y: centerY + (y - ch * 0.5) + jy,
                size: holeSize * (0.94 + Math.random() * 0.12),
                kind: 'text'
              });
            }
          }
        }

        const carvedMeta = {
          text: clean,
          worldCenterX: centerWorldX,
          centerY,
          fontPx,
          fontSpec: fontSpec(fontPx),
          strokeRatio: preset.strokeRatio || 0.105,
          letterSpacing,
          textW: measured,
          startWorldX: centerWorldX - measured * 0.5 - 8,
          endWorldX: centerWorldX + measured * 0.5 + 8,
          revealWorldX: centerWorldX - measured * 0.5 - 8
        };
        return { pts, textW: measured, fontPx, carvedMeta };
      }

      // Helper to sample bullet dots along a polyline path
      function addLineBulletPoints(out, x0, y0, x1, y1, spacing, holeSize, kind) {
        const dist = Math.hypot(x1 - x0, y1 - y0);
        const count = Math.max(1, Math.round(dist / spacing));
        for (let i = 0; i <= count; i++) {
          const u = i / count;
          out.push({
            wx: x0 + (x1 - x0) * u + (Math.random() - 0.5) * 0.7,
            y: y0 + (y1 - y0) * u + (Math.random() - 0.5) * 0.7,
            size: holeSize * (0.92 + Math.random() * 0.18),
            kind: kind || 'frame'
          });
        }
      }

      // Decorative Bullet-Carved Ribbon Banner ("Bingkai Pita") for Finger Heart & VIP!
      function buildRibbonFramePoints(centerWorldX, centerY, textW, bandH, holeSize) {
        const pts = [];
        const halfW = Math.min(W * 0.36, Math.max(textW * 0.56 + 18, W * 0.24));
        const halfH = Math.max(20, Math.min(28, bandH * 0.29));
        const sp = Math.max(6.2, holeSize * 0.92);

        // Top gently arched ribbon border
        const topSteps = Math.max(12, Math.round((halfW * 2) / sp));
        for (let i = 0; i <= topSteps; i++) {
          const u = i / topSteps;
          const x = centerWorldX - halfW + u * halfW * 2;
          const arch = -Math.sin(u * Math.PI) * 5.5;
          pts.push({ wx: x, y: centerY - halfH + arch, size: holeSize, kind: 'frame' });
        }
        // Bottom gently arched ribbon border
        for (let i = topSteps; i >= 0; i--) {
          const u = i / topSteps;
          const x = centerWorldX - halfW + u * halfW * 2;
          const arch = -Math.sin(u * Math.PI) * 5.5;
          pts.push({ wx: x, y: centerY + halfH + arch, size: holeSize, kind: 'frame' });
        }

        // Left & Right vertical sides + Forked V-Notch Ribbon Tails ("Ekor Pita")!
        const tailW = Math.min(28, W * 0.075);
        const tailDrop = 7;
        for (const side of [-1, 1]) {
          const bx = centerWorldX + side * halfW;
          addLineBulletPoints(pts, bx, centerY - halfH, bx, centerY + halfH, sp, holeSize, 'frame');
          // Outer ribbon tail top edge
          const txOuter = bx + side * tailW;
          const txNotch = bx + side * (tailW * 0.45);
          addLineBulletPoints(pts, bx, centerY - halfH + tailDrop, txOuter, centerY - halfH + tailDrop, sp, holeSize * 0.9, 'frame');
          // V-notch inward cut
          addLineBulletPoints(pts, txOuter, centerY - halfH + tailDrop, txNotch, centerY + tailDrop * 0.5, sp, holeSize * 0.9, 'frame');
          addLineBulletPoints(pts, txNotch, centerY + tailDrop * 0.5, txOuter, centerY + halfH + tailDrop, sp, holeSize * 0.9, 'frame');
          // Outer ribbon tail bottom edge
          addLineBulletPoints(pts, txOuter, centerY + halfH + tailDrop, bx, centerY + halfH + tailDrop, sp, holeSize * 0.9, 'frame');
          // Corner decorative rivet bullet
          pts.push({ wx: bx - side * 7, y: centerY, size: holeSize * 1.15, kind: 'frame' });
        }
        return pts;
      }

      // Decorative Bullet-Carved Crown & Shield Frame ("Bingkai Mahkota & Tameng")
      function buildCrownFramePoints(centerWorldX, centerY, textW, bandH, holeSize) {
        const pts = [];
        const halfW = Math.min(W * 0.40, Math.max(textW * 0.56 + 16, W * 0.25));
        const sp = Math.max(6.2, holeSize * 0.92);

        // 3-Peak Royal Crown carved above the name
        const crownY = centerY - bandH * 0.25;
        const cw = 36;
        const ch = 18;
        const crownPoly = [
          [centerWorldX - cw, crownY + 4],
          [centerWorldX - cw - 4, crownY - ch + 3],
          [centerWorldX - cw * 0.42, crownY - 3],
          [centerWorldX, crownY - ch - 4],
          [centerWorldX + cw * 0.42, crownY - 3],
          [centerWorldX + cw + 4, crownY - ch + 3],
          [centerWorldX + cw, crownY + 4],
          [centerWorldX - cw, crownY + 4]
        ];
        for (let i = 0; i < crownPoly.length - 1; i++) {
          addLineBulletPoints(
            pts,
            crownPoly[i][0], crownPoly[i][1],
            crownPoly[i + 1][0], crownPoly[i + 1][1],
            sp * 0.85, holeSize * 0.92, 'frame'
          );
        }

        // Flanking tactical wing bars + lower shield chevron arc
        const botY = centerY + bandH * 0.30;
        addLineBulletPoints(pts, centerWorldX - halfW, botY - 8, centerWorldX, botY + 8, sp, holeSize, 'frame');
        addLineBulletPoints(pts, centerWorldX, botY + 8, centerWorldX + halfW, botY - 8, sp, holeSize, 'frame');
        addLineBulletPoints(pts, centerWorldX - halfW, centerY - 6, centerWorldX - halfW + 10, centerY - 6, sp, holeSize, 'frame');
        addLineBulletPoints(pts, centerWorldX + halfW - 10, centerY - 6, centerWorldX + halfW, centerY - 6, sp, holeSize, 'frame');
        return pts;
      }

      // Draw a richly shaded procedural grayscale studio portrait onto an offscreen canvas
      // (used for demo tests or users without avatar so the micro-bullet grayscale face looks unmistakably human!)
      function drawProceduralDemoPortrait(g, size, seedVal) {
        const variant = Math.abs(Math.floor(seedVal)) % 3;
        // Neutral bright studio backdrop with subtle vignette
        const bgGrad = g.createRadialGradient(size * 0.5, size * 0.44, size * 0.08, size * 0.5, size * 0.5, size * 0.52);
        bgGrad.addColorStop(0, '#f4f4f5');
        bgGrad.addColorStop(0.72, '#d4d4d8');
        bgGrad.addColorStop(1, '#71717a');
        g.fillStyle = bgGrad;
        g.fillRect(0, 0, size, size);

        // Shoulders & jacket with collar V-neck shading
        const shGrad = g.createLinearGradient(0, size * 0.72, 0, size);
        shGrad.addColorStop(0, '#27272a');
        shGrad.addColorStop(1, '#09090b');
        g.fillStyle = shGrad;
        g.beginPath();
        g.ellipse(size * 0.5, size * 0.96, size * 0.40, size * 0.25, 0, Math.PI, Math.PI * 2);
        g.fill();

        // Inner shirt collar highlight
        g.fillStyle = '#d4d4d8';
        g.beginPath();
        g.moveTo(size * 0.41, size * 0.73);
        g.lineTo(size * 0.50, size * 0.87);
        g.lineTo(size * 0.59, size * 0.73);
        g.closePath();
        g.fill();

        // Neck with soft jaw cast shadow
        const neckGrad = g.createLinearGradient(0, size * 0.62, 0, size * 0.78);
        neckGrad.addColorStop(0, '#3f3f46');
        neckGrad.addColorStop(0.55, '#a1a1aa');
        neckGrad.addColorStop(1, '#d4d4d8');
        g.fillStyle = neckGrad;
        g.fillRect(size * 0.425, size * 0.62, size * 0.15, size * 0.16);

        // Ears
        g.fillStyle = '#b4b4bc';
        g.beginPath();
        g.ellipse(size * 0.285, size * 0.49, size * 0.032, size * 0.062, -0.1, 0, Math.PI * 2);
        g.ellipse(size * 0.715, size * 0.49, size * 0.032, size * 0.062, 0.1, 0, Math.PI * 2);
        g.fill();

        // Sculpted 3D studio-lit face oval (bright left-front highlight, shadowed right cheek & jawline)
        const faceGrad = g.createRadialGradient(size * 0.44, size * 0.43, size * 0.03, size * 0.51, size * 0.49, size * 0.28);
        faceGrad.addColorStop(0, '#fafafa');
        faceGrad.addColorStop(0.58, '#d4d4d8');
        faceGrad.addColorStop(0.86, '#71717a');
        faceGrad.addColorStop(1, '#27272a');
        g.fillStyle = faceGrad;
        g.beginPath();
        g.moveTo(size * 0.30, size * 0.41);
        g.quadraticCurveTo(size * 0.29, size * 0.59, size * 0.40, size * 0.68);
        g.quadraticCurveTo(size * 0.50, size * 0.74, size * 0.60, size * 0.68);
        g.quadraticCurveTo(size * 0.71, size * 0.59, size * 0.70, size * 0.41);
        g.quadraticCurveTo(size * 0.70, size * 0.22, size * 0.50, size * 0.22);
        g.quadraticCurveTo(size * 0.30, size * 0.22, size * 0.30, size * 0.41);
        g.closePath();
        g.fill();

        // Subtle cheekbone & eye-socket shadows for realistic portrait depth
        g.fillStyle = 'rgba(24, 24, 27, 0.24)';
        g.beginPath();
        g.ellipse(size * 0.40, size * 0.455, size * 0.068, size * 0.035, 0, 0, Math.PI * 2);
        g.ellipse(size * 0.60, size * 0.455, size * 0.068, size * 0.035, 0, 0, Math.PI * 2);
        g.fill();

        // Hair / Cap / Styled silhouette
        g.fillStyle = '#111114';
        if (variant === 0) {
          // Layered modern hair + crisp sunglasses
          g.beginPath();
          g.arc(size * 0.50, size * 0.36, size * 0.225, Math.PI * 0.96, Math.PI * 2.04);
          g.quadraticCurveTo(size * 0.65, size * 0.29, size * 0.50, size * 0.32);
          g.quadraticCurveTo(size * 0.35, size * 0.29, size * 0.28, size * 0.40);
          g.closePath();
          g.fill();

          // Dark aviator sunglasses with subtle lens sheen
          g.fillStyle = '#09090b';
          g.fillRect(size * 0.32, size * 0.42, size * 0.155, size * 0.088);
          g.fillRect(size * 0.525, size * 0.42, size * 0.155, size * 0.088);
          g.fillRect(size * 0.465, size * 0.44, size * 0.07, size * 0.022);
          g.fillStyle = 'rgba(244, 244, 245, 0.45)';
          g.fillRect(size * 0.34, size * 0.435, size * 0.045, size * 0.016);
          g.fillRect(size * 0.545, size * 0.435, size * 0.045, size * 0.016);
        } else {
          // Hair (variant 1: parted hair; variant 2: cap)
          if (variant === 1) {
            g.beginPath();
            g.arc(size * 0.50, size * 0.36, size * 0.23, Math.PI * 0.94, Math.PI * 2.06);
            g.quadraticCurveTo(size * 0.64, size * 0.28, size * 0.47, size * 0.33);
            g.quadraticCurveTo(size * 0.35, size * 0.30, size * 0.28, size * 0.41);
            g.closePath();
            g.fill();
          } else {
            g.beginPath();
            g.arc(size * 0.50, size * 0.34, size * 0.235, Math.PI, Math.PI * 2);
            g.fill();
            g.fillRect(size * 0.24, size * 0.315, size * 0.52, size * 0.055);
          }

          // Expressive eyebrows
          g.strokeStyle = '#18181b';
          g.lineWidth = size * 0.024;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(size * 0.34, size * 0.415);
          g.quadraticCurveTo(size * 0.40, size * 0.395, size * 0.455, size * 0.415);
          g.moveTo(size * 0.545, size * 0.415);
          g.quadraticCurveTo(size * 0.60, size * 0.395, size * 0.66, size * 0.415);
          g.stroke();

          // Detailed eyes (sclera + dark iris + bright catchlight)
          [0.40, 0.60].forEach((ex) => {
            g.fillStyle = '#f4f4f5';
            g.beginPath();
            g.ellipse(size * ex, size * 0.46, size * 0.048, size * 0.025, 0, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#09090b';
            g.beginPath();
            g.arc(size * ex, size * 0.46, size * 0.023, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#ffffff';
            g.beginPath();
            g.arc(size * ex - size * 0.008, size * 0.453, size * 0.007, 0, Math.PI * 2);
            g.fill();
            // Upper lash line
            g.strokeStyle = '#09090b';
            g.lineWidth = size * 0.014;
            g.beginPath();
            g.arc(size * ex, size * 0.468, size * 0.046, Math.PI * 1.15, Math.PI * 1.85);
            g.stroke();
          });
        }

        // Nose bridge shadow + nostrils
        g.strokeStyle = '#3f3f46';
        g.lineWidth = size * 0.016;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(size * 0.515, size * 0.455);
        g.lineTo(size * 0.525, size * 0.535);
        g.quadraticCurveTo(size * 0.50, size * 0.555, size * 0.475, size * 0.538);
        g.stroke();

        // Realistic upper & lower lip shading
        g.fillStyle = '#27272a';
        g.beginPath();
        g.moveTo(size * 0.415, size * 0.605);
        g.quadraticCurveTo(size * 0.50, size * 0.585, size * 0.585, size * 0.605);
        g.quadraticCurveTo(size * 0.50, size * 0.635, size * 0.415, size * 0.605);
        g.fill();

        g.strokeStyle = '#09090b';
        g.lineWidth = size * 0.013;
        g.beginPath();
        g.moveTo(size * 0.42, size * 0.606);
        g.quadraticCurveTo(size * 0.50, size * 0.622, size * 0.58, size * 0.606);
        g.stroke();
      }

      // Reusable gritty concrete micro-bullet grain overlay (used when CORS blocks pixel read on external avatars)
      const portraitBulletGrainCanvas = (() => {
        const sz = 192;
        const c = document.createElement('canvas');
        c.width = sz;
        c.height = sz;
        const g = c.getContext('2d');
        const half = sz * 0.5;
        const rMax = half - 2;
        // Thousands of tiny irregular bullet-pit speckles & concrete chalk chips
        for (let i = 0; i < 2400; i++) {
          const ang = seededRand(i * 11.7 + 3.1) * Math.PI * 2;
          const rad = Math.sqrt(seededRand(i * 19.3 + 7.4)) * rMax;
          const x = half + Math.cos(ang) * rad;
          const y = half + Math.sin(ang) * rad;
          const dr = 0.7 + seededRand(i * 29.1) * 1.35;
          if (i % 3 === 0) {
            g.fillStyle = 'rgba(235, 240, 248, 0.32)';
            g.beginPath();
            g.arc(x - 0.5, y - 0.5, dr * 0.95, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = i % 2 === 0 ? 'rgba(10, 12, 16, 0.46)' : 'rgba(28, 32, 40, 0.34)';
          g.beginPath();
          g.arc(x, y, dr, 0, Math.PI * 2);
          g.fill();
        }
        return c;
      })();

      // Bake a high-clarity GRITTY MICRO-BULLET STIPPLED GRAYSCALE portrait canvas!
      // Combines auto-leveled grayscale + Sobel facial edge contrast + coarse Bayer concrete grain
      // + 92x92 Floyd-Steinberg micro-bullet dot stippling so the face stays 100% recognizable while
      // looking rough, porous, and genuinely blasted into concrete by thousands of tiny bullets!
      function bakeGrittyBulletPortraitCanvas(pixels, srcSize) {
        const outSize = 192;
        const outCanvas = document.createElement('canvas');
        outCanvas.width = outSize;
        outCanvas.height = outSize;
        const g = outCanvas.getContext('2d');

        // 1. Compute raw grayscale luminance & auto-level contrast inside the circular face
        const rawLum = new Float32Array(srcSize * srcSize);
        const hist = new Uint32Array(256);
        let insideCount = 0;
        for (let y = 0; y < srcSize; y++) {
          const ny = ((y + 0.5) / srcSize) * 2 - 1;
          for (let x = 0; x < srcSize; x++) {
            const nx = ((x + 0.5) / srcSize) * 2 - 1;
            const i = y * srcSize + x;
            const l = (0.299 * pixels[i * 4] + 0.587 * pixels[i * 4 + 1] + 0.114 * pixels[i * 4 + 2]) / 255;
            rawLum[i] = l;
            if (nx * nx + ny * ny <= 0.92) {
              hist[Math.min(255, Math.max(0, Math.round(l * 255)))]++;
              insideCount++;
            }
          }
        }

        // Find 4th & 96th percentile luminance for crisp portrait dynamic range
        let acc = 0, loBin = 12, hiBin = 242;
        const loTarget = insideCount * 0.04;
        const hiTarget = insideCount * 0.96;
        for (let b = 0; b < 256; b++) {
          acc += hist[b];
          if (acc >= loTarget) { loBin = b; break; }
        }
        acc = 0;
        for (let b = 0; b < 256; b++) {
          acc += hist[b];
          if (acc >= hiTarget) { hiBin = b; break; }
        }
        const loL = loBin / 255;
        const spanL = Math.max(0.24, (hiBin - loBin) / 255);

        const normLum = new Float32Array(srcSize * srcSize);
        for (let i = 0; i < srcSize * srcSize; i++) {
          let v = (rawLum[i] - loL) / spanL;
          v = Math.max(0, Math.min(1, v));
          // Slight S-curve contrast boost so eyes, hair & jawline read sharply on concrete
          v = v * v * (3 - 2 * v) * 0.35 + v * 0.65;
          normLum[i] = v;
        }

        // 2. Layer A: Coarse, gritty porous grayscale concrete under-etch (NOT smooth!)
        const imgOut = g.createImageData(outSize, outSize);
        const od = imgOut.data;
        const bayer4 = [
          0, 8, 2, 10,
          12, 4, 14, 6,
          3, 11, 1, 9,
          15, 7, 13, 5
        ];

        for (let y = 0; y < outSize; y++) {
          const ny = ((y + 0.5) / outSize) * 2 - 1;
          const sy = Math.min(srcSize - 2, Math.max(1, Math.floor((y / outSize) * srcSize)));
          for (let x = 0; x < outSize; x++) {
            const nx = ((x + 0.5) / outSize) * 2 - 1;
            const r2 = nx * nx + ny * ny;
            if (r2 > 0.985) continue;

            const sx = Math.min(srcSize - 2, Math.max(1, Math.floor((x / outSize) * srcSize)));
            const sIdx = sy * srcSize + sx;
            const lum = normLum[sIdx];

            // Sobel edge gradient makes eyes, lashes, nose & mouth super clear!
            const gx = Math.abs(normLum[sIdx + 1] - normLum[sIdx - 1]);
            const gy = Math.abs(normLum[sIdx + srcSize] - normLum[sIdx - srcSize]);
            const edge = Math.min(0.45, Math.hypot(gx, gy) * 1.45);
            const effLum = Math.max(0, Math.min(1, lum - edge * 0.55));

            // Coarse 2px-clustered Bayer + high-frequency ballistic grit breaks up smooth gradients!
            const bx = (x >> 1) & 3;
            const by = (y >> 1) & 3;
            const bayerVal = (bayer4[by * 4 + bx] / 16) - 0.5;
            const grain = (seededRand(x * 1.37 + y * 3.91) - 0.5) * 0.24 + bayerVal * 0.18;
            const gritty = Math.max(0, Math.min(1, effLum + grain));

            // Quantize into 5 rough concrete tones (with transparent micro-pores so wall texture shows!)
            const level = Math.round(gritty * 4) / 4;
            const edgeFade = r2 > 0.86 ? Math.max(0, 1 - (r2 - 0.86) / 0.125) : 1;

            const oIdx = (y * outSize + x) * 4;
            if (level <= 0.14) {
              // Deep bullet-charred charcoal shadow
              od[oIdx] = 12; od[oIdx + 1] = 14; od[oIdx + 2] = 19;
              od[oIdx + 3] = Math.round(218 * edgeFade);
            } else if (level <= 0.38) {
              // Dark concrete soot mid-shadow
              od[oIdx] = 34; od[oIdx + 1] = 38; od[oIdx + 2] = 46;
              od[oIdx + 3] = Math.round(168 * edgeFade);
            } else if (level <= 0.62) {
              // Mid-grey rough concrete shading (porous)
              od[oIdx] = 74; od[oIdx + 1] = 80; od[oIdx + 2] = 90;
              od[oIdx + 3] = Math.round(115 * edgeFade);
            } else if (level <= 0.84) {
              // Bright chalk highlight (gives sunlit skin contrast against grey wall!)
              od[oIdx] = 216; od[oIdx + 1] = 222; od[oIdx + 2] = 230;
              od[oIdx + 3] = Math.round(128 * edgeFade);
            } else {
              // Peak white-chalk chipped highlight
              od[oIdx] = 242; od[oIdx + 1] = 245; od[oIdx + 2] = 250;
              od[oIdx + 3] = Math.round(175 * edgeFade);
            }
          }
        }
        g.putImageData(imgOut, 0, 0);

        // 3. Layer B: High-density 92x92 Floyd-Steinberg Micro-Bullet Stipple Dots!
        // Thousands of tiny (0.7px - 1.9px) bullet pits + chipped chalk rims sculpt every facial detail
        const grid = 92;
        const errBuf = new Float32Array(grid * grid);
        const darkBuf = new Float32Array(grid * grid);
        for (let gy = 0; gy < grid; gy++) {
          const sy = Math.min(srcSize - 2, Math.max(1, Math.floor(((gy + 0.5) / grid) * srcSize)));
          for (let gx = 0; gx < grid; gx++) {
            const sx = Math.min(srcSize - 2, Math.max(1, Math.floor(((gx + 0.5) / grid) * srcSize)));
            const sIdx = sy * srcSize + sx;
            const lum = normLum[sIdx];
            const ex = Math.abs(normLum[sIdx + 1] - normLum[sIdx - 1]);
            const ey = Math.abs(normLum[sIdx + srcSize] - normLum[sIdx - srcSize]);
            const edge = Math.min(0.45, Math.hypot(ex, ey) * 1.6);
            const d = Math.max(0, Math.min(1, (1 - lum) * 0.96 + edge * 0.52));
            errBuf[gy * grid + gx] = d;
            darkBuf[gy * grid + gx] = d;
          }
        }

        const cellOut = outSize / grid;
        for (let gy = 1; gy < grid - 1; gy++) {
          const ny = ((gy + 0.5) / grid) * 2 - 1;
          for (let gx = 1; gx < grid - 1; gx++) {
            const nx = ((gx + 0.5) / grid) * 2 - 1;
            if (nx * nx + ny * ny > 0.94) continue;

            const idx = gy * grid + gx;
            const val = errBuf[idx];
            const thresh = 0.44 + (seededRand(gx * 13.7 + gy * 29.3) - 0.5) * 0.12;
            const fire = val > thresh ? 1 : 0;
            const err = val - fire;

            // Diffuse quantization error to neighbors (Floyd-Steinberg)
            errBuf[idx + 1] += err * (7 / 16);
            errBuf[idx + grid - 1] += err * (3 / 16);
            errBuf[idx + grid] += err * (5 / 16);
            errBuf[idx + grid + 1] += err * (1 / 16);

            if (fire) {
              const darkness = darkBuf[idx];
              const cx = (gx + 0.5) * cellOut + (seededRand(idx * 5.1) - 0.5) * 0.85;
              const cy = (gy + 0.5) * cellOut + (seededRand(idx * 9.7) - 0.5) * 0.85;
              const dotR = 0.68 + darkness * 1.12;

              // Tiny bright chalk chipped rim on upper-left of bullet pit
              g.fillStyle = `rgba(236, 240, 246, ${(0.28 + darkness * 0.28).toFixed(2)})`;
              g.beginPath();
              g.arc(cx - 0.35, cy - 0.35, dotR * 1.18, 0, Math.PI * 2);
              g.fill();

              // Pitch-dark sunken micro-bullet dot core
              g.fillStyle = `rgba(8, 10, 15, ${(0.72 + darkness * 0.26).toFixed(2)})`;
              g.beginPath();
              g.arc(cx, cy, dotR, 0, Math.PI * 2);
              g.fill();
            }
          }
        }

        return outCanvas;
      }

      // Generate Gritty Micro-Bullet Grayscale Portrait + Progressive Top-to-Bottom Gunfire Sweep Points!
      function buildPortraitStipplePoints(centerWorldX, centerY, radius, avatarEntry, seedVal) {
        const pts = [];
        const pSize = 192;
        samplerCanvas.width = pSize;
        samplerCanvas.height = pSize;
        samplerCtx.clearRect(0, 0, pSize, pSize);

        let pixels = null;
        let usedFallbackOverlay = false;

        if (avatarEntry && avatarEntry.loaded && !avatarEntry.failed) {
          try {
            const img = avatarEntry.img;
            const side = Math.min(img.naturalWidth || 1, img.naturalHeight || 1);
            const sx = ((img.naturalWidth || side) - side) * 0.5;
            const sy = ((img.naturalHeight || side) - side) * 0.5;
            samplerCtx.drawImage(img, sx, sy, side, side, 0, 0, pSize, pSize);
            pixels = samplerCtx.getImageData(0, 0, pSize, pSize).data;
          } catch (corsErr) {
            // External TikTok CDN blocked pixel read -> use gritty bullet-grained grayscale fallback!
            usedFallbackOverlay = true;
          }
        }

        if (!pixels && !usedFallbackOverlay) {
          drawProceduralDemoPortrait(samplerCtx, pSize, seedVal);
          pixels = samplerCtx.getImageData(0, 0, pSize, pSize).data;
        }

        // Bake the gritty, rough micro-bullet stippled grayscale portrait canvas!
        const bakedCanvas = pixels ? bakeGrittyBulletPortraitCanvas(pixels, pSize) : null;

        // 1. Circular Bullet-Hole Medallion Ring (36 craters around portrait border + 4 tactical ticks)
        const ringCount = 36;
        for (let i = 0; i < ringCount; i++) {
          const a = -Math.PI * 0.5 + (i / ringCount) * Math.PI * 2;
          pts.push({
            wx: centerWorldX + Math.cos(a) * (radius + 4),
            y: centerY + Math.sin(a) * (radius + 4),
            size: 6.0,
            kind: 'frame'
          });
        }
        // 4 outer crosshair ticks
        for (let k = 0; k < 4; k++) {
          const a = k * Math.PI * 0.5;
          pts.push({
            wx: centerWorldX + Math.cos(a) * (radius + 11),
            y: centerY + Math.sin(a) * (radius + 11),
            size: 7.0,
            kind: 'frame'
          });
        }

        // 2. Top-to-bottom rapid-fire micro-crater sweep points inside the portrait!
        // Kept ultra-fine (2.0px - 3.1px) so live gunfire reveals the gritty grayscale face cleanly
        // with dust plumes & sparks WITHOUT covering facial features with giant blobs!
        if (pixels) {
          const grid = 20;
          const cellPx = pSize / grid;
          for (let gy = 1; gy < grid - 1; gy++) {
            const ny = ((gy + 0.5) / grid) * 2 - 1;
            const leftToRight = (gy % 2 === 0);
            for (let stepX = 1; stepX < grid - 1; stepX++) {
              const gx = leftToRight ? stepX : (grid - 1 - stepX);
              const nx = ((gx + 0.5) / grid) * 2 - 1;
              if (nx * nx + ny * ny > 0.88) continue;

              const px = Math.min(pSize - 2, Math.max(1, Math.floor((gx + 0.5) * cellPx)));
              const py = Math.min(pSize - 2, Math.max(1, Math.floor((gy + 0.5) * cellPx)));
              const idx = py * pSize + px;
              const lum = (0.299 * pixels[idx * 4] + 0.587 * pixels[idx * 4 + 1] + 0.114 * pixels[idx * 4 + 2]) / 255;
              const darkness = 1 - lum;
              const edgeX = Math.abs(pixels[(idx + 1) * 4] - pixels[(idx - 1) * 4]) / 255;
              const edgeY = Math.abs(pixels[(idx + pSize) * 4] - pixels[(idx - pSize) * 4]) / 255;
              const weight = darkness * 0.85 + Math.hypot(edgeX, edgeY) * 0.65;

              // Fire tiny micro-bullet accent pits mainly on darker contours + occasional midtone scan dots
              if (weight > 0.34 || ((gx + gy) % 3 === 0 && weight > 0.14)) {
                pts.push({
                  wx: centerWorldX + nx * radius * 0.92 + (Math.random() - 0.5) * 1.4,
                  y: centerY + ny * radius * 0.92 + (Math.random() - 0.5) * 1.4,
                  size: 1.9 + Math.min(1, weight) * 1.3,
                  kind: 'portrait'
                });
              }
            }
          }
        } else if (usedFallbackOverlay) {
          // CORS-blocked external avatar: zig-zag top-to-bottom micro-crater sweep revealing gritty grayscale face
          const rows = 11;
          for (let ry = 0; ry < rows; ry++) {
            const ny = -0.82 + (ry / (rows - 1)) * 1.64;
            const spanX = Math.sqrt(Math.max(0.05, 0.86 - ny * ny));
            const cols = Math.max(3, Math.round(spanX * 9));
            const leftToRight = (ry % 2 === 0);
            for (let cxIdx = 0; cxIdx < cols; cxIdx++) {
              const u = cols > 1 ? (cxIdx / (cols - 1)) : 0.5;
              const nx = (leftToRight ? -1 : 1) * (-spanX + u * spanX * 2);
              pts.push({
                wx: centerWorldX + nx * radius * 0.90 + (Math.random() - 0.5) * 1.8,
                y: centerY + ny * radius * 0.90 + (Math.random() - 0.5) * 1.8,
                size: 2.2 + Math.random() * 1.0,
                kind: 'portrait'
              });
            }
          }
        }

        return { pts, usedFallbackOverlay, bakedCanvas };
      }

      // Master builder: converts a job + style into an ordered list of bullet impact targets
      function buildBulletArtPlan(job, style, slot) {
        const cleanName = String(job.username || 'Penonton').replace(/^@/, '').trim() || 'Penonton';
        const cx = slot.worldCenterX;
        const cy = slot.centerY;
        const boxW = slot.boxW;
        const boxH = slot.boxH;
        const allPts = [];
        const carvedList = [];
        let portraitFallbackData = null;

        if (style === 'small') {
          const { pts, carvedMeta } = sampleTextBulletPoints(cleanName, cx, cy, boxW, 22, 3.6, 0.88);
          allPts.push(...pts);
          carvedList.push(carvedMeta);
        } else if (style === 'medium') {
          const { pts, textW, carvedMeta } = sampleTextBulletPoints(cleanName, cx, cy - 3, boxW, 30, 4.2, 0.90);
          allPts.push(...pts);
          carvedList.push(carvedMeta);
          const uw = Math.min(boxW * 0.85, textW * 0.95);
          addLineBulletPoints(allPts, cx - uw * 0.5, cy + 19, cx + uw * 0.5, cy + 19, 10, 5.4, 'frame');
        } else if (style === 'medium_star') {
          const label = `★ ${cleanName} ★`;
          const { pts, carvedMeta } = sampleTextBulletPoints(label, cx, cy, boxW, 29, 4.2, 0.90);
          allPts.push(...pts);
          carvedList.push(carvedMeta);
        } else if (style === 'medium_arrow') {
          const label = `» ${cleanName} «`;
          const { pts, carvedMeta } = sampleTextBulletPoints(label, cx, cy, boxW, 29, 4.2, 0.90);
          allPts.push(...pts);
          carvedList.push(carvedMeta);
        } else if (style === 'large') {
          const { pts, textW, carvedMeta } = sampleTextBulletPoints(cleanName, cx, cy, boxW, 44, 5.0, 0.94);
          allPts.push(...pts);
          carvedList.push(carvedMeta);
          const bw = Math.min(boxW * 0.88, textW * 0.96);
          addLineBulletPoints(allPts, cx - bw * 0.45, cy - 28, cx + bw * 0.45, cy - 28, 12, 5.6, 'frame');
          addLineBulletPoints(allPts, cx - bw * 0.45, cy + 28, cx + bw * 0.45, cy + 28, 12, 5.6, 'frame');
        } else if (style === 'large_ribbon') {
          const { pts, textW, carvedMeta } = sampleTextBulletPoints(cleanName, cx, cy, boxW * 0.72, 36, 4.6, 0.92);
          allPts.push(...pts);
          carvedList.push(carvedMeta);
          const ribbonPts = buildRibbonFramePoints(cx, cy, textW, boxH, 6.2);
          allPts.push(...ribbonPts);
        } else if (style === 'large_crown') {
          const { pts, textW, carvedMeta } = sampleTextBulletPoints(cleanName, cx, cy + 8, boxW * 0.84, 38, 4.8, 0.92);
          allPts.push(...pts);
          carvedList.push(carvedMeta);
          const crownPts = buildCrownFramePoints(cx, cy + 4, textW, boxH, 6.2);
          allPts.push(...crownPts);
        } else if (style === 'portrait_stipple') {
          const portraitR = Math.min(boxW * 0.28, boxH * 0.28, 86);
          const portraitY = cy - boxH * 0.16;
          const avatarEntry = getAvatarEntry(job.avatarUrl);
          const seedVal = cleanName.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);

          const { pts: portraitPts, usedFallbackOverlay, bakedCanvas } = buildPortraitStipplePoints(
            cx, portraitY, portraitR, avatarEntry, seedVal
          );
          allPts.push(...portraitPts);

          if (bakedCanvas || (usedFallbackOverlay && avatarEntry)) {
            portraitFallbackData = {
              worldX: cx,
              y: portraitY,
              radius: portraitR,
              bakedCanvas: bakedCanvas || null,
              avatarEntry: usedFallbackOverlay ? avatarEntry : null,
              revealY: portraitY - portraitR,
              alpha: 0
            };
          }

          const nameY = portraitY + portraitR + 34;
          const { pts: namePts, textW, carvedMeta: nameCarved } = sampleTextBulletPoints(cleanName, cx, nameY, boxW * 0.72, 30, 4.3, 0.90);
          allPts.push(...namePts);
          carvedList.push(nameCarved);
          const ribbonPts = buildRibbonFramePoints(cx, nameY, textW, 74, 5.8);
          allPts.push(...ribbonPts);

          const tyY = nameY + 42;
          const { pts: tyPts, carvedMeta: tyCarved } = sampleTextBulletPoints('THANK YOU', cx, tyY, boxW * 0.56, 17, 3.4, 0.86);
          allPts.push(...tyPts);
          carvedList.push(tyCarved);
        }

        if (allPts.length > 460) {
          const stride = allPts.length / 460;
          const thinned = [];
          for (let i = 0; i < 460; i++) thinned.push(allPts[Math.floor(i * stride)]);
          return { points: thinned, portraitFallbackData, carvedList };
        }
        return { points: allPts, portraitFallbackData, carvedList };
      }

      /* =====================================================================
         8. CONCRETE BULLET IMPACT FX (HOLES, DUST CLOUDS, RUBBLE, SPARKS, SHELLS)
         ===================================================================== */
      function spawnConcreteBulletImpact(worldX, y, holeSize, killerName, isHeavyDust, isCrispDot) {
        // 1. Stamp permanent bullet crater on wall
        wallBulletHoles.push({
          worldX,
          y,
          size: holeSize,
          stampIdx: Math.floor(Math.random() * CRATER_VARIANTS),
          isCrisp: !!isCrispDot,
          bornMs: performance.now()
        });
        if (wallBulletHoles.length > 2800) {
          wallBulletHoles.splice(0, 200);
        }

        const sx = worldX - cameraX;

        // 2. Billowing Concrete Wall Dust Plumes (requested by user!)
        const dustCount = isHeavyDust ? 5 : 3;
        for (let i = 0; i < dustCount; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 12 + Math.random() * (isHeavyDust ? 48 : 32);
          dustClouds.push({
            worldX: worldX + (Math.random() - 0.5) * 4,
            y: y + (Math.random() - 0.5) * 4,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - (14 + Math.random() * 20),
            r: (isHeavyDust ? 7 : 5) + Math.random() * 6,
            grow: 18 + Math.random() * 22,
            alpha: isHeavyDust ? 0.56 : 0.44,
            shade: Math.random() < 0.55 ? '218, 222, 228' : '178, 184, 192',
            life: 0.55 + Math.random() * 0.50,
            maxLife: 1.05
          });
        }
        if (dustClouds.length > 180) dustClouds.splice(0, dustClouds.length - 180);

        // 3. Flying Concrete Rubble Chips / Stone Shards
        const chipCount = isHeavyDust ? 6 : 3;
        for (let i = 0; i < chipCount; i++) {
          const ang = -Math.PI * 0.95 + Math.random() * Math.PI * 1.9;
          const spd = 45 + Math.random() * 145;
          rubbleChips.push({
            x: sx,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 40,
            size: 1.6 + Math.random() * 2.6,
            color: Math.random() < 0.5 ? '#cbd5e1' : '#64748b',
            rot: Math.random() * 6,
            vrot: (Math.random() - 0.5) * 16,
            life: 0.35 + Math.random() * 0.35,
            maxLife: 0.70
          });
        }
        if (rubbleChips.length > 160) rubbleChips.splice(0, rubbleChips.length - 160);

        // 4. Hot Golden-Orange Ricochet Sparks
        const sparkCount = isHeavyDust ? 5 : 3;
        for (let i = 0; i < sparkCount; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 90 + Math.random() * 210;
          sparks.push({
            x: sx,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 30,
            color: i % 2 === 0 ? '#fef08a' : '#fb923c',
            life: 0.14 + Math.random() * 0.14,
            maxLife: 0.28
          });
        }
        if (sparks.length > 120) sparks.splice(0, sparks.length - 120);

        // 5. Check cockroach / centipede / gecko hit!
        const hitRad = (!killerName || killerName === 'Host')
          ? Math.max(24, holeSize * 2.0)
          : Math.max(12, holeSize * 1.4);
        checkBugHit(worldX, y, hitRad, killerName || 'Host');
      }

      function ejectBrassShell(muzzleX, muzzleY, mode) {
        const { wallBottom } = getLayout();
        const dir = weaponState.sideSign >= 0 ? 1 : -1;
        shellCasings.push({
          x: muzzleX + dir * 24,
          y: muzzleY + 42,
          vx: dir * (75 + Math.random() * 85),
          vy: -135 - Math.random() * 95,
          rot: Math.random() * Math.PI * 2,
          vrot: dir * (12 + Math.random() * 14),
          len: mode === 'shotgun' ? 11 : (mode === 'rifle' ? 9 : 7),
          thick: mode === 'shotgun' ? 4.4 : 3.2,
          isRedShell: mode === 'shotgun',
          floorY: wallBottom + 24 + Math.random() * Math.max(20, (H - wallBottom) * 0.45),
          bounces: 0
        });
        if (shellCasings.length > 24) shellCasings.shift();
      }

      /* =====================================================================
         9. VECTOR-ALIGNED WEAPON SPRITES (EXACT BARREL-TO-TARGET COLLINEARITY)
         ===================================================================== */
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

      function computeAlignedWeaponLayout(cfg) {
        const {
          img, flip, drawW, drawH,
          pivotNorm, pivotScreenX, pivotScreenY,
          breechNorm, muzzleNorm,
          minRotNative, maxRotNative, alignWeight
        } = cfg;

        const targetX = weaponState.aimX * W;
        const targetY = weaponState.aimY * H;

        const bfx = flip * (breechNorm.x - pivotNorm.x) * drawW;
        const bfy = (breechNorm.y - pivotNorm.y) * drawH;
        const mfx = flip * (muzzleNorm.x - pivotNorm.x) * drawW;
        const mfy = (muzzleNorm.y - pivotNorm.y) * drawH;

        const nativeBoreAngle = Math.atan2(mfy - bfy, mfx - bfx);
        const minRot = flip >= 0 ? minRotNative : -maxRotNative;
        const maxRot = flip >= 0 ? maxRotNative : -minRotNative;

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
          const a = (i / (spikes * 2)) * Math.PI * 2 + f * 1.4;
          const r = (i % 2 === 0 ? 38 : 13) * scale * (0.6 + f * 0.6);
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(0, 0, 11 * scale * f, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function drawAlignedWeaponSprite(layout, flashScale) {
        drawMuzzleBurst(layout.muzzleX, layout.muzzleY, flashScale, '#ff9d2e');
        ctx.save();
        ctx.translate(layout.pivotScreenX, layout.pivotScreenY);
        ctx.rotate(layout.rot);
        if (layout.flip < 0) ctx.scale(-1, 1);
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
        const swayX = Math.sin(weaponState.swayPhase) * 2.4;
        const swayY = Math.cos(weaponState.swayPhase * 1.3) * 1.9;
        const kick = weaponState.recoil;
        const combat = weaponState.combatAimBlend;
        const aimShiftX = (weaponState.aimX - 0.5) * W * 0.14 * combat;
        const lowerDrop = Math.max(0, (weaponState.aimY - 0.34) * H * 0.18) * combat;

        const pivotNorm = (frameIdx === 3 || frameIdx === 4) ? { x: 0.92, y: 0.93 } : { x: 0.90, y: 0.92 };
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

      function getCurrentShotgunFrameIndex() {
        const eq = weaponState.shotgunEquipProgress;
        if (eq < 0.25) return 0;
        if (eq < 0.55) return 1;
        if (eq < 0.82) return 2;
        if (weaponState.recoil > 0.52) return 4;
        if (weaponState.recoil > 0.20) return 2;
        return 3;
      }

      function getShotgunSpriteLayout(frameIdx) {
        const entry = shotgunSprites[frameIdx] || shotgunSprites[3];
        if (!entry || !entry.loaded || !entry.img.naturalWidth) return null;
        const img = entry.img;
        const aspect = img.naturalHeight / img.naturalWidth;
        const drawW = Math.min(W * 0.86, H * 0.54);
        const drawH = drawW * aspect;
        const flip = weaponState.sideSign >= 0 ? 1 : -1;
        const swayX = Math.sin(weaponState.swayPhase) * 2.4;
        const swayY = Math.cos(weaponState.swayPhase * 1.3) * 1.9;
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

      function getCurrentPistolFrameIndex() {
        const eq = weaponState.pistolEquipProgress;
        if (eq < 0.25) return 0;
        if (eq < 0.55) return 1;
        if (eq < 0.82) return 2;
        if (weaponState.recoil > 0.52) return 4;
        if (weaponState.recoil > 0.20) return 2;
        return 3;
      }

      function getPistolSpriteLayout(frameIdx) {
        const entry = pistolSprites[frameIdx] || pistolSprites[3];
        if (!entry || !entry.loaded || !entry.img.naturalWidth) return null;
        const img = entry.img;
        const aspect = img.naturalHeight / img.naturalWidth;
        const drawW = Math.min(W * 0.96, H * 0.60);
        const drawH = drawW * aspect;
        const flip = weaponState.sideSign >= 0 ? 1 : -1;
        const swayX = Math.sin(weaponState.swayPhase * 1.1) * 2.4;
        const swayY = Math.cos(weaponState.swayPhase * 1.4) * 2.0;
        const kick = weaponState.recoil;

        const combat = weaponState.combatAimBlend;
        const aimShiftX = ((weaponState.aimX - 0.5) * W * 0.32 - flip * W * 0.07) * combat;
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
          minRotNative: -0.58,
          maxRotNative: 0.24,
          alignWeight
        });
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

      function getMuzzleScreenPos(mode) {
        if (mode === 'pistol') {
          const pLayout = getPistolSpriteLayout(getCurrentPistolFrameIndex());
          if (pLayout) return { x: pLayout.muzzleX, y: pLayout.muzzleY };
          return { x: W * (0.50 + (weaponState.aimX - 0.5) * 0.24), y: H * 0.75 };
        }
        if (mode === 'rifle') {
          const layout = getRifleSpriteLayout(getCurrentRifleFrameIndex());
          if (layout) return { x: layout.muzzleX, y: layout.muzzleY };
          return { x: W * (0.5 + weaponState.sideBlend * 0.13), y: H * 0.72 };
        }
        const sgLayout = getShotgunSpriteLayout(getCurrentShotgunFrameIndex());
        if (sgLayout) return { x: sgLayout.muzzleX, y: sgLayout.muzzleY };
        return { x: W * (0.5 + weaponState.sideBlend * 0.08), y: H * 0.72 };
      }

      /* =====================================================================
         10. LIVE-AMMO SHOOTING & RAPID-FIRE CARVING QUEUE CONTROLLER
         ===================================================================== */
      function queueBulletAction(job) {
        if (shotQueue.length > 26) {
          if (job.eventType !== 'gift') return;
          shotQueue.shift();
        }
        shotQueue.push(job);
      }

      function fireLiveBullet(targetWorldX, targetY, holeSize, killerName, isHeavy, spawnShell) {
        const screenTargetX = targetWorldX - cameraX;
        weaponState.aimX = Math.max(0.04, Math.min(0.96, screenTargetX / W));
        weaponState.aimY = Math.max(0.16, Math.min(0.76, targetY / H));
        weaponState.targetAimX = weaponState.aimX;
        weaponState.targetAimY = weaponState.aimY;
        weaponState.recoil = 1.0;
        weaponState.muzzleFlash = 1.0;
        weaponState.muzzleColor = '#ffb020';

        // Realistic FPS camera zoom-in kick & micro-recoil impulse toward active bullet point
        cameraFx.focusX = 0.5 + (weaponState.aimX - 0.5) * 0.45;
        cameraFx.focusY = 0.43 + (weaponState.aimY - 0.43) * 0.45;
        const zoomKick = isHeavy ? 0.072 : 0.046;
        const shakeImpulse = isHeavy ? 3.8 : 2.4;
        cameraFx.zoom = Math.min(1.12, Math.max(cameraFx.zoom, 1.0 + zoomKick * 0.55));
        cameraFx.zoomVel = Math.max(cameraFx.zoomVel, isHeavy ? 0.34 : 0.24);
        cameraFx.shakeAmp = Math.min(7.5, cameraFx.shakeAmp + shakeImpulse);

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
        weaponState.tracerAlpha = 0.92;
        weaponState.tracerColor = '#fde047';
        weaponState.tracerStartX = muzzle.x;
        weaponState.tracerStartY = muzzle.y;
        weaponState.tracerEndX = screenTargetX;
        weaponState.tracerEndY = targetY;

        playLiveGunshot(weaponState.mode);
        if (spawnShell) ejectBrassShell(muzzle.x, muzzle.y, weaponState.mode);

        // Supersonic live bullet flying straight along the bore axis!
        projectiles.push({
          startX: muzzle.x,
          startY: muzzle.y,
          targetWorldX,
          targetY,
          t: 0,
          dur: 0.055,
          holeSize,
          killerName,
          isHeavy,
          isCrispDot: !!arguments[6]
        });
      }

      function resolveDefaultStyleForEvent(job) {
        if (job.triggerMode) return job.triggerMode;
        if (job.eventType === 'manual') return 'manual_shot';
        if (job.eventType === 'join' || job.eventType === 'chat') return 'small';
        if (job.eventType === 'like') return 'medium';
        if (job.eventType === 'follow') return 'medium_star';
        if (job.eventType === 'share') return 'medium_arrow';
        if (job.eventType === 'gift') return 'large';
        return 'small';
      }

      function startNextAction() {
        if (activeAction || shotQueue.length === 0) return;
        if (Math.abs(targetCameraX - cameraX) > 40) return;

        const job = shotQueue.shift();
        const style = resolveDefaultStyleForEvent(job);

        if (style === 'none') {
          startNextAction();
          return;
        }

        if (style === 'slide_wall') {
          panToFreshWall();
          recordContribution(job.username, Math.max(5, (job.diamonds || 1) * 3));
          return;
        }

        // Manual tap-to-shoot single sharp Rifle bullet!
        if (style === 'manual_shot') {
          const normX = Math.max(0.06, Math.min(0.94, (job.manualWorldX - cameraX) / W));
          const normY = Math.max(0.18, Math.min(0.75, job.manualY / H));
          weaponState.mode = 'rifle';
          weaponState.heartTimer = 0;
          weaponState.sideSign = normX <= 0.50 ? 1 : -1;
          weaponState.targetAimX = normX;
          weaponState.targetAimY = normY;
          activeAction = {
            job,
            style,
            points: [{ wx: job.manualWorldX, y: job.manualY, size: 10.5, kind: 'manual' }],
            pointIdx: 0,
            batchSize: 1,
            isHero: false,
            withHeart: false,
            phase: 'fire',
            timer: 0,
            aimDuration: 0.02,
            shotInterval: 0.05,
            shotCooldown: 0,
            postDelay: 0.06
          };
          return;
        }

        // Allocate clean space on the concrete wall; auto-pan to fresh empty wall if full!
        const cleanLen = String(job.username || 'Penonton').replace(/^@/, '').trim().length;
        const slot = allocateWallSlot(style, cleanLen);
        if (!slot) {
          panToFreshWall();
          shotQueue.unshift(job);
          return;
        }

        const plan = buildBulletArtPlan(job, style, slot);
        if (!plan.points || plan.points.length === 0) {
          startNextAction();
          return;
        }

        if (plan.portraitFallbackData) {
          portraitFallbacks.push(plan.portraitFallbackData);
          if (portraitFallbacks.length > 10) portraitFallbacks.shift();
        }
        if (plan.carvedList && plan.carvedList.length > 0) {
          for (let i = 0; i < plan.carvedList.length; i++) {
            wallCarvedTexts.push(plan.carvedList[i]);
          }
          if (wallCarvedTexts.length > 48) wallCarvedTexts.splice(0, wallCarvedTexts.length - 48);
        }

        // Pick weapon & rapid-fire cadence based on bullet art tier!
        const isHero = (style === 'portrait_stipple' || style === 'large_ribbon' || style === 'large_crown');
        const withHeart = (style === 'portrait_stipple' || style === 'large_ribbon');
        let nextWeapon = 'rifle';
        if (style === 'small') nextWeapon = 'pistol';
        else if (style === 'medium' || style === 'medium_star' || style === 'medium_arrow') nextWeapon = 'shotgun';
        else nextWeapon = 'rifle';

        const firstPt = plan.points[0];
        const normX = Math.max(0.08, Math.min(0.92, (firstPt.wx - targetCameraX) / W));
        const normY = Math.max(0.18, Math.min(0.74, firstPt.y / H));

        const prevMode = weaponState.mode;
        const prevSide = weaponState.sideSign;
        weaponState.mode = nextWeapon;
        weaponState.heartTimer = 0;
        weaponState.targetAimX = normX;
        weaponState.targetAimY = normY;

        if (nextWeapon === 'rifle') {
          if (prevMode !== 'rifle' || isHero) weaponState.rifleEquipProgress = 0;
          weaponState.sideSign = (giftSideCounter++ % 2 === 0) ? 1 : -1;
        } else if (nextWeapon === 'shotgun') {
          const newSide = normX <= 0.50 ? 1 : -1;
          weaponState.sideSign = newSide;
          if (prevMode !== 'shotgun') weaponState.shotgunEquipProgress = 0;
          else if (prevSide !== newSide) weaponState.shotgunEquipProgress = 0.35;
        } else {
          const newSide = normX >= 0.48 ? 1 : -1;
          weaponState.sideSign = newSide;
          if (prevMode !== 'pistol') weaponState.pistolEquipProgress = 0;
          else if (prevSide !== newSide) weaponState.pistolEquipProgress = 0.40;
        }

        // Calculate snappy rapid-fire pacing so every name/portrait feels electric & fast!
        const targetCarveSec = style === 'small' ? 0.55
          : (style === 'portrait_stipple' ? 1.95
            : (style === 'large_ribbon' || style === 'large_crown' ? 1.35
              : (style === 'large' ? 1.05 : 0.78)));
        const tickInterval = 0.032; // ~31 bursts/sec smooth machine-gun carving
        const totalTicks = Math.max(8, Math.round(targetCarveSec / tickInterval));
        const batchSize = Math.max(1, Math.ceil(plan.points.length / totalTicks));

        activeAction = {
          job,
          style,
          points: plan.points,
          pointIdx: 0,
          batchSize,
          portraitFallbackData: plan.portraitFallbackData,
          carvedList: plan.carvedList || [],
          isHero,
          withHeart,
          phase: 'aim',
          timer: 0,
          aimDuration: isHero ? 0.22 : 0.14,
          shotInterval: tickInterval,
          shotCooldown: 0,
          postDelay: withHeart ? 2.45 : 0.22
        };

        const ptsScore = job.eventType === 'gift'
          ? Math.max(10, (job.diamonds || 1) * 5)
          : (job.eventType === 'follow' ? 5 : (job.eventType === 'share' ? 3 : 1));
        recordContribution(job.username, ptsScore);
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
          if (act.shotCooldown <= 0 && act.pointIdx < act.points.length) {
            const endIdx = Math.min(act.points.length, act.pointIdx + act.batchSize);
            const isHeavy = act.style === 'large' || act.style === 'large_ribbon' || act.style === 'large_crown' || act.style === 'portrait_stipple';

            for (let k = act.pointIdx; k < endIdx; k++) {
              const pt = act.points[k];
              const isLead = (k === endIdx - 1);
              const isCrispDot = (pt.kind === 'text' || pt.kind === 'portrait');
              // Progressively reveal gritty micro-bullet grayscale portrait row-by-row as bullets sweep down!
              if (pt.kind === 'portrait' && act.portraitFallbackData) {
                act.portraitFallbackData.revealY = Math.max(act.portraitFallbackData.revealY, pt.y + 9);
                act.portraitFallbackData.alpha = Math.min(0.95, Math.max(act.portraitFallbackData.alpha, 0.88));
              }
              // Progressively reveal chiseled concrete letter groove in sync with bullets hitting that row!
              if (pt.kind === 'text' && act.carvedList && act.carvedList.length > 0) {
                for (let c = 0; c < act.carvedList.length; c++) {
                  const cm = act.carvedList[c];
                  if (Math.abs(pt.y - cm.centerY) <= cm.fontPx * 0.72) {
                    cm.revealWorldX = Math.max(cm.revealWorldX, pt.wx + 4);
                  }
                }
              }
              if (isLead) {
                fireLiveBullet(pt.wx, pt.y, pt.size, act.job.username, isHeavy, (k % 3 === 0), isCrispDot);
              } else {
                spawnConcreteBulletImpact(pt.wx, pt.y, pt.size, act.job.username, false, isCrispDot);
              }
            }
            act.pointIdx = endIdx;
            act.shotCooldown = act.shotInterval;

            if (act.pointIdx >= act.points.length) {
              // Ensure full reveal on completion
              if (act.portraitFallbackData) {
                act.portraitFallbackData.revealY = act.portraitFallbackData.y + act.portraitFallbackData.radius + 4;
                act.portraitFallbackData.alpha = 0.95;
              }
              if (act.carvedList) {
                for (let c = 0; c < act.carvedList.length; c++) {
                  act.carvedList[c].revealWorldX = act.carvedList[c].endWorldX;
                }
              }
              act.phase = 'post';
              act.timer = 0;
              if (act.withHeart) {
                weaponState.mode = 'heart';
                weaponState.heartTimer = 2.40;
                weaponState.heartDuration = 2.40;
                weaponState.heartPop = 0;
                playThankYouChime();
              }
            }
          }
        } else if (act.phase === 'post') {
          if (act.timer >= act.postDelay) {
            const wasPortrait = act.style === 'portrait_stipple';
            activeAction = null;
            if (weaponState.mode === 'heart') {
              weaponState.mode = 'rifle';
            }
            // After a full-wall VIP Portrait Sketch, smoothly step to a fresh empty wall if queue has more!
            if (wasPortrait && shotQueue.length > 0) {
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
         11. PHYSICS UPDATE (CAMERA FX, BULLETS, DUST CLOUDS, RUBBLE, SHELLS)
         ===================================================================== */
      function updatePhysics(dt) {
        // 1. Realistic First-Person Wall Panning (S-curve sidestep + head-bob + strafe roll + FOV breath)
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

        // 2. Shooting Camera Zoom-In / Zoom-Out Spring & Recoil Shake
        let shootTargetZoom = 1.0;
        let desiredFocusX = 0.5;
        let desiredFocusY = 0.43;
        if (activeAction && activeAction.phase === 'aim') {
          shootTargetZoom = activeAction.isHero ? 1.048 : 1.026;
          desiredFocusX = 0.5 + (weaponState.aimX - 0.5) * 0.45;
          desiredFocusY = 0.43 + (weaponState.aimY - 0.43) * 0.45;
        } else if (activeAction && activeAction.phase === 'fire') {
          shootTargetZoom = activeAction.isHero ? 1.068 : 1.044;
          desiredFocusX = 0.5 + (weaponState.aimX - 0.5) * 0.45;
          desiredFocusY = 0.43 + (weaponState.aimY - 0.43) * 0.45;
        } else if (weaponState.mode === 'heart' && weaponState.heartTimer > 0) {
          shootTargetZoom = 1.015;
        }
        cameraFx.focusX += (desiredFocusX - cameraFx.focusX) * Math.min(1, dt * 8);
        cameraFx.focusY += (desiredFocusY - cameraFx.focusY) * Math.min(1, dt * 8);

        const desiredZoom = shootTargetZoom + cameraFx.panZoomOffset;
        cameraFx.zoomVel += (desiredZoom - cameraFx.zoom) * 42 * dt;
        cameraFx.zoomVel *= Math.pow(0.012, dt);
        cameraFx.zoom = Math.max(1.0, Math.min(1.13, cameraFx.zoom + cameraFx.zoomVel * dt));

        cameraFx.shakeAmp = Math.max(0, cameraFx.shakeAmp - dt * 28);
        if (cameraFx.shakeAmp > 0.08) {
          const a = cameraFx.shakeAmp;
          cameraFx.shakeX = (Math.random() - 0.5) * 2 * a;
          cameraFx.shakeY = (Math.random() - 0.5) * 2 * a * 0.80 - a * 0.25;
          cameraFx.shakeRoll = (Math.random() - 0.5) * 0.0018 * a;
        } else {
          cameraFx.shakeX *= Math.max(0, 1 - dt * 18);
          cameraFx.shakeY *= Math.max(0, 1 - dt * 18);
          cameraFx.shakeRoll *= Math.max(0, 1 - dt * 18);
        }

        // 3. Weapon tracking & recoil recovery
        weaponState.swayPhase += dt * 2.4;
        weaponState.aimX += (weaponState.targetAimX - weaponState.aimX) * Math.min(1, dt * 18);
        weaponState.aimY += (weaponState.targetAimY - weaponState.aimY) * Math.min(1, dt * 18);
        weaponState.sideBlend += (weaponState.sideSign - weaponState.sideBlend) * Math.min(1, dt * 10);
        weaponState.recoil = Math.max(0, weaponState.recoil - dt * 7.8);
        weaponState.muzzleFlash = Math.max(0, weaponState.muzzleFlash - dt * 18);
        weaponState.tracerAlpha = Math.max(0, weaponState.tracerAlpha - dt * 14);
        if (weaponState.mode === 'rifle' && weaponState.rifleEquipProgress < 1) {
          weaponState.rifleEquipProgress = Math.min(1, weaponState.rifleEquipProgress + dt / 0.20);
        }
        if (weaponState.mode === 'shotgun' && weaponState.shotgunEquipProgress < 1) {
          weaponState.shotgunEquipProgress = Math.min(1, weaponState.shotgunEquipProgress + dt / 0.15);
        }
        if (weaponState.mode === 'pistol' && weaponState.pistolEquipProgress < 1) {
          weaponState.pistolEquipProgress = Math.min(1, weaponState.pistolEquipProgress + dt / 0.14);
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

        // Finger-Heart floating hearts fountain
        if (weaponState.heartTimer > 0) {
          weaponState.heartTimer = Math.max(0, weaponState.heartTimer - dt);
          weaponState.heartPop = Math.min(1, weaponState.heartPop + dt * 5.2);
          if (Math.random() < dt * 13) {
            const heartColors = ['#facc15', '#fb923c', '#ff2e93', '#fb7185', '#fde047'];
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

        // 4. Supersonic Bullets in Flight -> Concrete Impact
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const p = projectiles[i];
          p.t += dt / p.dur;
          if (p.t >= 1) {
            projectiles.splice(i, 1);
            playConcreteImpact();
            spawnConcreteBulletImpact(p.targetWorldX, p.targetY, p.holeSize, p.killerName, p.isHeavy, p.isCrispDot);
          }
        }

        // 5. Billowing Concrete Dust Clouds
        for (let i = dustClouds.length - 1; i >= 0; i--) {
          const d = dustClouds[i];
          d.worldX += d.vx * dt;
          d.y += d.vy * dt;
          d.vx *= Math.pow(0.18, dt);
          d.vy *= Math.pow(0.28, dt);
          d.vy -= 6 * dt; // Slight warm dust uplift
          d.r += d.grow * dt;
          d.life -= dt;
          if (d.life <= 0) dustClouds.splice(i, 1);
        }

        // 6. Concrete Rubble Chips
        for (let i = rubbleChips.length - 1; i >= 0; i--) {
          const rc = rubbleChips[i];
          rc.vy += 560 * dt;
          rc.x += rc.vx * dt;
          rc.y += rc.vy * dt;
          rc.rot += rc.vrot * dt;
          rc.life -= dt;
          if (rc.life <= 0) rubbleChips.splice(i, 1);
        }

        // 7. Ricochet Sparks
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.vy += 320 * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.life -= dt;
          if (sp.life <= 0) sparks.splice(i, 1);
        }

        // 8. Ejected Brass Shell Casings bouncing onto concrete floor
        for (let i = shellCasings.length - 1; i >= 0; i--) {
          const sh = shellCasings[i];
          sh.vy += 980 * dt;
          sh.x += sh.vx * dt;
          sh.y += sh.vy * dt;
          sh.rot += sh.vrot * dt;
          if (sh.y >= sh.floorY) {
            sh.y = sh.floorY;
            sh.vy = -Math.abs(sh.vy) * 0.42;
            sh.vx *= 0.72;
            sh.vrot *= 0.68;
            if (sh.bounces === 0) playShellClink();
            sh.bounces += 1;
            if (sh.bounces >= 3 || Math.abs(sh.vy) < 35) {
              restingShells.push({
                worldX: sh.x + cameraX,
                y: sh.floorY,
                rot: (Math.random() - 0.5) * 0.9,
                len: sh.len,
                thick: sh.thick,
                isRedShell: sh.isRedShell
              });
              if (restingShells.length > 52) restingShells.shift();
              shellCasings.splice(i, 1);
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

        // Floating banners
        for (let i = floatingBanners.length - 1; i >= 0; i--) {
          const b = floatingBanners[i];
          b.y -= 24 * dt;
          b.life -= dt;
          if (b.life <= 0) floatingBanners.splice(i, 1);
        }

        // Lightning
        if (lightningEnabled) {
          lightning.nextBoltIn -= dt;
          if (lightning.nextBoltIn <= 0) {
            lightning.alpha = 1.0;
            lightning.nextBoltIn = 4.0 + Math.random() * 6.5;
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
          if (lightning.alpha > 0) lightning.alpha = Math.max(0, lightning.alpha - dt * 3.4);
        } else {
          lightning.alpha = 0;
        }
      }

      /* =====================================================================
         12. RENDERING: CONCRETE WALL, WATCHTOWER, FLOODLIGHT & FLOOR (IDENTICAL STAGE)
         ===================================================================== */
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

        ctx.beginPath();
        ctx.moveTo(xCenter - tw * 0.27, baseY - 2);
        ctx.lineTo(xCenter + tw * 0.22, topY + th * 0.45);
        ctx.moveTo(xCenter + tw * 0.27, baseY - 2);
        ctx.lineTo(xCenter - tw * 0.22, topY + th * 0.45);
        ctx.stroke();

        ctx.fillStyle = '#333b4d';
        ctx.beginPath();
        ctx.moveTo(xCenter - tw * 0.38, topY + th * 0.46);
        ctx.lineTo(xCenter - tw * 0.44, topY + th * 0.14);
        ctx.lineTo(xCenter + tw * 0.44, topY + th * 0.14);
        ctx.lineTo(xCenter + tw * 0.38, topY + th * 0.46);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#141925';
        ctx.fillRect(xCenter - tw * 0.30, topY + th * 0.19, tw * 0.60, th * 0.18);
        ctx.strokeRect(xCenter - tw * 0.30, topY + th * 0.19, tw * 0.60, th * 0.18);

        ctx.fillStyle = '#1c2231';
        ctx.beginPath();
        ctx.moveTo(xCenter - tw * 0.56, topY + th * 0.15);
        ctx.lineTo(xCenter - tw * 0.42, topY);
        ctx.lineTo(xCenter + tw * 0.42, topY);
        ctx.lineTo(xCenter + tw * 0.56, topY + th * 0.15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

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
        const postStep = Math.max(24, W / 13);
        for (let x = tileStartX; x <= tileStartX + W; x += postStep) {
          ctx.beginPath();
          ctx.moveTo(x, wireBottom + 2);
          ctx.lineTo(x + 3, wireTop);
          ctx.stroke();
        }
        ctx.lineWidth = 1.4;
        for (let row = 0; row < 3; row++) {
          const y = wireTop + (row / 2) * (fenceH * 0.72) + 2;
          ctx.beginPath();
          ctx.moveTo(tileStartX, y);
          ctx.lineTo(tileStartX + W, y);
          ctx.stroke();
        }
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

        drawWatchtower(screenX + W * 0.58, parapetTop);
        drawBarbedWireSection(screenX, parapetTop);

        ctx.fillStyle = '#6c727a';
        ctx.fillRect(screenX, parapetTop, W + 1, wallTop - parapetTop);
        ctx.fillStyle = '#565c64';
        ctx.fillRect(screenX, wallTop - 8, W + 1, 8);

        ctx.strokeStyle = '#141820';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(screenX, parapetTop);
        ctx.lineTo(screenX + W, parapetTop);
        ctx.moveTo(screenX, wallTop);
        ctx.lineTo(screenX + W, wallTop);
        ctx.stroke();

        // Main Concrete Slab
        const wallGrad = ctx.createLinearGradient(0, wallTop, 0, wallBottom);
        wallGrad.addColorStop(0, '#7c828a');
        wallGrad.addColorStop(0.12, '#91979f');
        wallGrad.addColorStop(0.84, '#848a92');
        wallGrad.addColorStop(1, '#666c74');
        ctx.fillStyle = wallGrad;
        ctx.fillRect(screenX, wallTop, W + 1, wallH);

        // Panel seams
        ctx.strokeStyle = 'rgba(20, 24, 32, 0.48)';
        ctx.lineWidth = 1.8;
        for (let p = 0; p < 3; p++) {
          const px = screenX + (p / 3) * W;
          ctx.beginPath();
          ctx.moveTo(px, wallTop);
          ctx.lineTo(px, wallBottom);
          ctx.stroke();
        }

        // Grime stains from top coping
        ctx.fillStyle = 'rgba(42, 46, 54, 0.20)';
        for (let i = 0; i < 12; i++) {
          const sx = screenX + seededRand(tileIdx * 53 + i * 7.3) * W;
          const sw = 10 + seededRand(tileIdx * 29 + i * 4.1) * 26;
          const sh = wallH * (0.10 + seededRand(tileIdx * 71 + i * 9.7) * 0.30);
          ctx.beginPath();
          ctx.moveTo(sx, wallTop);
          ctx.lineTo(sx + sw, wallTop);
          ctx.lineTo(sx + sw * 0.76, wallTop + sh * 0.72);
          ctx.quadraticCurveTo(sx + sw * 0.5, wallTop + sh, sx + sw * 0.25, wallTop + sh * 0.74);
          ctx.closePath();
          ctx.fill();
        }

        // Ambient concrete cracks
        ctx.strokeStyle = 'rgba(30, 35, 43, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let c = 0; c < 5; c++) {
          let cx = screenX + (0.08 + seededRand(tileIdx * 101 + c * 17.3) * 0.84) * W;
          let cy = wallTop + (0.04 + seededRand(tileIdx * 83 + c * 11.7) * 0.70) * wallH;
          const segs = 4 + Math.floor(seededRand(tileIdx * 41 + c * 5.9) * 4);
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          for (let s = 0; s < segs; s++) {
            cx += (seededRand(tileIdx * 19 + c * 31 + s * 7) - 0.5) * 22;
            cy += 10 + seededRand(tileIdx * 23 + c * 37 + s * 11) * 16;
            ctx.lineTo(cx, Math.min(wallBottom - 4, cy));
          }
          ctx.stroke();
        }

        ctx.strokeStyle = '#141820';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(screenX, wallBottom);
        ctx.lineTo(screenX + W, wallBottom);
        ctx.stroke();

        // Industrial Floodlight Cone
        if (lightningEnabled) {
          const lampX = screenX + W * 0.58;
          const lampY = wallTop - 6;
          const coneTopW = Math.min(48, W * 0.13);
          const coneBotW = W * 0.80;
          const coneBotY = H * 0.96;

          ctx.save();
          const coneGrad = ctx.createLinearGradient(0, lampY, 0, coneBotY);
          coneGrad.addColorStop(0.0, 'rgba(255, 250, 214, 0.52)');
          coneGrad.addColorStop(0.45, 'rgba(255, 248, 216, 0.28)');
          coneGrad.addColorStop(0.78, 'rgba(255, 246, 212, 0.20)');
          coneGrad.addColorStop(1.0, 'rgba(255, 245, 200, 0.03)');
          ctx.fillStyle = coneGrad;
          ctx.beginPath();
          ctx.moveTo(lampX - coneTopW * 0.5, lampY + 12);
          ctx.lineTo(lampX + coneTopW * 0.5, lampY + 12);
          ctx.lineTo(lampX + coneBotW * 0.52, coneBotY);
          ctx.lineTo(lampX - coneBotW * 0.58, coneBotY);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#333a47';
          ctx.strokeStyle = '#111520';
          ctx.lineWidth = 2.4;
          ctx.fillRect(lampX - 4, parapetTop - 2, 8, (wallTop - parapetTop) + 28);
          ctx.strokeRect(lampX - 4, parapetTop - 2, 8, (wallTop - parapetTop) + 28);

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

          ctx.fillStyle = '#fffde7';
          ctx.shadowBlur = 0;
          ctx.fillRect(lampX - lw * 0.44, lampY - lh * 0.25, lw * 0.88, lh * 0.58);

          ctx.fillStyle = '#334155';
          ctx.fillRect(lampX - 7, wallTop + 20, 14, 9);
          ctx.strokeRect(lampX - 7, wallTop + 20, 14, 9);
          ctx.restore();
        }
      }

      function drawFloorTile(tileIdx, screenX) {
        const { wallBottom, hazardBottom } = getLayout();
        const floorH = H - wallBottom;

        ctx.fillStyle = '#3c424b';
        ctx.fillRect(screenX, wallBottom, W + 1, hazardBottom - wallBottom);

        ctx.save();
        ctx.beginPath();
        ctx.rect(screenX, wallBottom, W, hazardBottom - wallBottom);
        ctx.clip();

        ctx.fillStyle = '#d4af2a';
        for (let sx = screenX - 60; sx < screenX + W + 60; sx += 44) {
          ctx.beginPath();
          ctx.moveTo(sx, wallBottom);
          ctx.lineTo(sx + 24, wallBottom);
          ctx.lineTo(sx + 24 - 36, hazardBottom);
          ctx.lineTo(sx - 36, hazardBottom);
          ctx.closePath();
          ctx.fill();
        }
        const hShade = ctx.createLinearGradient(0, wallBottom, 0, hazardBottom);
        hShade.addColorStop(0, 'rgba(15, 18, 24, 0.36)');
        hShade.addColorStop(1, 'rgba(15, 18, 24, 0.14)');
        ctx.fillStyle = hShade;
        ctx.fillRect(screenX, wallBottom, W, hazardBottom - wallBottom);
        ctx.restore();

        ctx.strokeStyle = '#141820';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(screenX, hazardBottom);
        ctx.lineTo(screenX + W, hazardBottom);
        ctx.stroke();

        const fGrad = ctx.createLinearGradient(0, hazardBottom, 0, H);
        fGrad.addColorStop(0, '#4c525c');
        fGrad.addColorStop(0.55, '#3b4048');
        fGrad.addColorStop(1, '#262a31');
        ctx.fillStyle = fGrad;
        ctx.fillRect(screenX, hazardBottom, W + 1, H - hazardBottom);

        ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.beginPath();
        ctx.ellipse(screenX + W * 0.42, hazardBottom + floorH * 0.36, W * 0.24, 16, 0, 0, Math.PI * 2);
        ctx.fill();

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
        const skyGrad = ctx.createLinearGradient(0, 0, 0, skyBottom + 30);
        skyGrad.addColorStop(0, '#090e1f');
        skyGrad.addColorStop(0.55, '#182246');
        skyGrad.addColorStop(1, '#26305c');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, W, skyBottom + 40);

        if (lightning.alpha > 0.02) {
          ctx.fillStyle = `rgba(186, 230, 253, ${(lightning.alpha * 0.32).toFixed(3)})`;
          ctx.fillRect(0, 0, W, skyBottom + 40);
        }

        drawCloudBand(skyBottom * 0.62, '#1d264a', 18, 0.018, cameraX * 0.15);
        drawCloudBand(skyBottom * 0.85, '#2b3563', 15, 0.024, cameraX * 0.28 + 40);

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

        const firstTile = Math.floor(cameraX / W);
        const lastTile = firstTile + 1;
        for (let t = firstTile; t <= lastTile; t++) {
          const sx = t * W - cameraX;
          drawConcreteWallTile(t, sx);
          drawFloorTile(t, sx);
        }
      }

      /* =====================================================================
         13. RENDERING: BULLET CRATERS, STIPPLE FALLBACKS, DUST, RUBBLE, SHELLS, BUGS
         ===================================================================== */
      const corsPortraitScratch = document.createElement('canvas');
      corsPortraitScratch.width = 72;
      corsPortraitScratch.height = 72;
      const corsPortraitScratchCtx = corsPortraitScratch.getContext('2d');

      function renderPortraitFallbacks() {
        for (let i = 0; i < portraitFallbacks.length; i++) {
          const pf = portraitFallbacks[i];
          const sx = pf.worldX - cameraX;
          if (sx < -pf.radius * 2 || sx > W + pf.radius * 2) continue;
          const topY = pf.y - pf.radius;
          const revH = Math.max(0, Math.min(pf.radius * 2 + 4, (pf.revealY || topY) - topY));
          if (revH <= 1 || pf.alpha <= 0.01) continue;

          ctx.save();
          // Clip cleanly to the portrait medallion circle
          ctx.beginPath();
          ctx.arc(sx, pf.y, pf.radius, 0, Math.PI * 2);
          ctx.clip();

          // Progressive top-to-bottom reveal synced with Rifle bullets sweeping across the face
          ctx.beginPath();
          ctx.rect(sx - pf.radius - 2, topY - 2, pf.radius * 2 + 4, revH + 2);
          ctx.clip();

          if (pf.bakedCanvas) {
            // Gritty micro-bullet Floyd-Steinberg stippled grayscale portrait carved into concrete!
            ctx.globalAlpha = pf.alpha;
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(pf.bakedCanvas, sx - pf.radius, topY, pf.radius * 2, pf.radius * 2);
            ctx.imageSmoothingEnabled = true;
          } else if (pf.avatarEntry && pf.avatarEntry.loaded && !pf.avatarEntry.failed) {
            // CORS-blocked external avatar: coarse 72x72 gritty grayscale + porous micro-bullet stipple grain
            const img = pf.avatarEntry.img;
            const side = Math.min(img.naturalWidth || 1, img.naturalHeight || 1);
            const srcX = ((img.naturalWidth || side) - side) * 0.5;
            const srcY = ((img.naturalHeight || side) - side) * 0.5;

            corsPortraitScratchCtx.clearRect(0, 0, 72, 72);
            corsPortraitScratchCtx.filter = 'grayscale(100%) contrast(185%) brightness(90%)';
            corsPortraitScratchCtx.drawImage(img, srcX, srcY, side, side, 0, 0, 72, 72);
            corsPortraitScratchCtx.filter = 'none';

            ctx.globalAlpha = pf.alpha * 0.86;
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(corsPortraitScratch, sx - pf.radius, topY, pf.radius * 2, pf.radius * 2);
            ctx.imageSmoothingEnabled = true;

            // Overlay dense micro-bullet concrete pits & chalk chips so it looks rough & shot by bullets!
            ctx.globalAlpha = pf.alpha * 0.94;
            ctx.drawImage(portraitBulletGrainCanvas, sx - pf.radius, topY, pf.radius * 2, pf.radius * 2);
          }

          ctx.restore();
        }
      }

      function renderWallCarvedTexts() {
        for (let i = 0; i < wallCarvedTexts.length; i++) {
          const ct = wallCarvedTexts[i];
          const sx = ct.worldCenterX - cameraX;
          const halfW = ct.textW * 0.5 + 14;
          if (sx + halfW < -20 || sx - halfW > W + 20) continue;

          const startX = ct.startWorldX - cameraX;
          const revX = ct.revealWorldX - cameraX;
          const clipW = Math.max(0, revX - startX);
          if (clipW <= 1) continue;

          ctx.save();
          ctx.beginPath();
          ctx.rect(startX, ct.centerY - ct.fontPx * 0.98, clipW, ct.fontPx * 1.96);
          ctx.clip();

          ctx.font = ct.fontSpec || `800 ${ct.fontPx}px 'Segoe UI', Roboto, Arial, sans-serif`;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';

          // 1. Chipped light-chalk concrete outer bevel (gives unmistakable contrast against grey concrete!)
          ctx.strokeStyle = 'rgba(235, 240, 246, 0.74)';
          ctx.lineWidth = Math.max(2.4, ct.fontPx * (ct.strokeRatio || 0.105));
          drawSpacedText(ctx, ct.text, sx, ct.centerY + 0.8, ct.letterSpacing, 'stroke');

          // 2. Deep recessed dark concrete carved cavity (topped by real bullet holes in next layer!)
          ctx.fillStyle = 'rgba(11, 14, 20, 0.78)';
          drawSpacedText(ctx, ct.text, sx, ct.centerY, ct.letterSpacing, 'fill');
          ctx.restore();
        }
      }

      function renderWallBulletHoles(nowMs) {
        for (let i = 0; i < wallBulletHoles.length; i++) {
          const bh = wallBulletHoles[i];
          const sx = bh.worldX - cameraX;
          if (sx < -28 || sx > W + 28) continue;

          const drawSize = bh.isCrisp ? (bh.size * 1.48) : (bh.size * 2.05);
          const half = drawSize * 0.5;
          const stamp = bh.isCrisp ? textCraterStamps[bh.stampIdx] : craterStamps[bh.stampIdx];
          ctx.drawImage(stamp, sx - half, bh.y - half, drawSize, drawSize);

          // Hot freshly-impacted gunpowder glow (first 220ms!)
          const age = nowMs - bh.bornMs;
          if (age < 220) {
            const hot = 1 - age / 220;
            ctx.save();
            ctx.globalAlpha = hot * 0.85;
            ctx.fillStyle = age < 85 ? '#fef08a' : '#f97316';
            ctx.beginPath();
            ctx.arc(sx, bh.y, bh.size * 0.38 * hot, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      function renderFloorShells() {
        // Resting brass/shotgun casings on the floor
        for (let i = 0; i < restingShells.length; i++) {
          const sh = restingShells[i];
          const sx = sh.worldX - cameraX;
          if (sx < -20 || sx > W + 20) continue;
          ctx.save();
          ctx.translate(sx, sh.y);
          ctx.rotate(sh.rot);
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(-sh.len * 0.5 + 1, 2, sh.len, sh.thick * 0.7);
          ctx.fillStyle = sh.isRedShell ? '#dc2626' : '#d97706';
          ctx.fillRect(-sh.len * 0.5, -sh.thick * 0.5, sh.len, sh.thick);
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(-sh.len * 0.5, -sh.thick * 0.5, sh.len * 0.32, sh.thick);
          ctx.restore();
        }

        // Tumbling active ejected shells
        for (let i = 0; i < shellCasings.length; i++) {
          const sh = shellCasings[i];
          ctx.save();
          ctx.translate(sh.x, sh.y);
          ctx.rotate(sh.rot);
          ctx.fillStyle = sh.isRedShell ? '#ef4444' : '#f59e0b';
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 0.8;
          ctx.fillRect(-sh.len * 0.5, -sh.thick * 0.5, sh.len, sh.thick);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(-sh.len * 0.5, -sh.thick * 0.5, sh.len * 0.35, sh.thick);
          ctx.strokeRect(-sh.len * 0.5, -sh.thick * 0.5, sh.len, sh.thick);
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

              // Wet droplet bead at drip tip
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

          // 5. Subtle wet sheen highlight (fades as blood dries)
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
              // Still body while pausing on wall, only subtle tail-tip flick!
              latWave = vm > 0.62 ? Math.sin(b.legPhase) * 2.4 * ((vm - 0.62) / 0.38) * b.scale : 0;
            } else {
              // Authentic reptilian S-curve trot & sinuous tail whip
              const tailAmp = vm > 0.62 ? (2.2 + 4.8 * ((vm - 0.62) / 0.38)) : (vm < 0.22 ? 0.6 : 2.1);
              latWave = Math.sin(b.legPhase * 0.9 - vm * 5.6) * tailAmp * b.scale;
              // Opposite-phase diagonal leg stride at shoulders (v~0.24..0.38) & hips (v~0.48..0.63)
              if (vm >= 0.18 && vm <= 0.40) {
                strideSkew = Math.sin(b.legPhase) * 0.24;
              } else if (vm >= 0.46 && vm <= 0.66) {
                strideSkew = -Math.sin(b.legPhase) * 0.24;
              }
            }
          } else if (opts.mode === 'centipede') {
            // Travelling sinuous S-body wave + rapid metachronal ripple across all 20 pairs of legs!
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

          // Soft contact shadow beneath roach on concrete wall
          ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
          ctx.beginPath();
          ctx.ellipse(2.2, 4.5, drawW * 0.26, drawH * 0.30, 0, 0, Math.PI * 2);
          ctx.fill();

          // Sliced PNG strips: twitching antennae at top + rapid scurrying alternating tripod legs!
          for (let s = 0; s < strips; s++) {
            const vm = (s + 0.5) / strips;
            const localY = (vm - 0.5) * drawH;
            let xOff = 0;
            let strideSkew = 0;
            if (vm < 0.30) {
              // Fast sweeping/twitching long antennae
              xOff = Math.sin(b.legPhase * 0.85 + vm * 4.0) * 2.8 * (0.32 - vm) * 3.0 * b.scale;
              strideSkew = Math.cos(b.legPhase * 0.85) * 0.12;
            } else {
              // Rapid alternating 6-leg scamper shear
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

        // Silent vector fallback while PNG loads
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

          // Subtle floor shadow as fragment nears the concrete ground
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
              // Detached cicak PNG tail continues twisting & wriggling in 5 live mini-strips!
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

            // Visceral crimson torn-flesh edge along each split seam!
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
            // Detached splintered cockroach leg shard (or fallback)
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

      function renderCrosshairAndBullets() {
        const cx = weaponState.aimX * W;
        const cy = weaponState.aimY * H;

        // Hot supersonic orange-gold bullet tracer streak
        if (weaponState.tracerAlpha > 0.04) {
          ctx.save();
          ctx.globalAlpha = weaponState.tracerAlpha;
          ctx.strokeStyle = '#fde047';
          ctx.shadowBlur = 0;
          ctx.lineWidth = weaponState.mode === 'rifle' ? 2.8 : 2.0;
          ctx.beginPath();
          ctx.moveTo(weaponState.tracerStartX, weaponState.tracerStartY);
          ctx.lineTo(weaponState.tracerEndX, weaponState.tracerEndY);
          ctx.stroke();
          ctx.restore();
        }

        // Flying live brass/tracer bullets
        for (let i = 0; i < projectiles.length; i++) {
          const p = projectiles[i];
          const tx = p.targetWorldX - cameraX;
          const ty = p.targetY;
          const u = Math.min(1, p.t);
          const px = p.startX + (tx - p.startX) * u;
          const py = p.startY + (ty - p.startY) * u;
          const ang = Math.atan2(ty - p.startY, tx - p.startX);

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang);
          // Supersonic glowing golden tail
          const grad = ctx.createLinearGradient(-22, 0, 5, 0);
          grad.addColorStop(0, 'rgba(251, 146, 60, 0)');
          grad.addColorStop(0.6, 'rgba(253, 224, 71, 0.85)');
          grad.addColorStop(1, '#ffffff');
          ctx.fillStyle = grad;
          ctx.fillRect(-22, -1.6, 27, 3.2);

          // Pointed brass bullet tip
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.moveTo(7, 0);
          ctx.lineTo(-2, -2.4);
          ctx.lineTo(-2, 2.4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Tactical Crosshair Reticle
        if (weaponState.mode !== 'heart') {
          ctx.save();
          ctx.translate(cx, cy);
          const r = 13 + weaponState.recoil * 5;
          ctx.strokeStyle = 'rgba(15, 18, 28, 0.72)';
          ctx.lineWidth = 3.8;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.moveTo(-r - 7, 0); ctx.lineTo(-r + 4, 0);
          ctx.moveTo(r - 4, 0);  ctx.lineTo(r + 7, 0);
          ctx.moveTo(0, -r - 7); ctx.lineTo(0, -r + 4);
          ctx.moveTo(0, r - 4);  ctx.lineTo(0, r + 7);
          ctx.stroke();

          ctx.fillStyle = weaponState.muzzleFlash > 0.1 ? '#fb923c' : '#fde047';
          ctx.beginPath();
          ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      function renderDustSparksHeartsAndBanners() {
        // 1. Concrete Wall Dust Clouds (billowing chalky smoke!)
        for (let i = 0; i < dustClouds.length; i++) {
          const d = dustClouds[i];
          const sx = d.worldX - cameraX;
          if (sx < -40 || sx > W + 40) continue;
          const ratio = Math.max(0, d.life / d.maxLife);
          const a = d.alpha * ratio;
          const gr = ctx.createRadialGradient(sx, d.y, d.r * 0.1, sx, d.y, d.r);
          gr.addColorStop(0, `rgba(${d.shade}, ${a.toFixed(3)})`);
          gr.addColorStop(0.6, `rgba(${d.shade}, ${(a * 0.55).toFixed(3)})`);
          gr.addColorStop(1, `rgba(${d.shade}, 0)`);
          ctx.fillStyle = gr;
          ctx.beginPath();
          ctx.arc(sx, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // 2. Chipped Concrete Rubble Shards
        for (let i = 0; i < rubbleChips.length; i++) {
          const rc = rubbleChips[i];
          ctx.save();
          ctx.globalAlpha = Math.max(0, rc.life / rc.maxLife);
          ctx.translate(rc.x, rc.y);
          ctx.rotate(rc.rot);
          ctx.fillStyle = rc.color;
          ctx.fillRect(-rc.size * 0.5, -rc.size * 0.5, rc.size, rc.size * 0.78);
          ctx.restore();
        }

        // 3. Hot Golden-Orange Ricochet Sparks
        for (let i = 0; i < sparks.length; i++) {
          const sp = sparks[i];
          ctx.save();
          ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = 1.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y);
          ctx.lineTo(sp.x - sp.vx * 0.025, sp.y - sp.vy * 0.025);
          ctx.stroke();
          ctx.restore();
        }

        // 4. Floating 3D Hearts (Finger-Heart celebration)
        for (let i = 0; i < floatingHearts.length; i++) {
          const h = floatingHearts[i];
          ctx.save();
          ctx.globalAlpha = Math.min(1, (h.life / h.maxLife) * 1.5);
          drawGlossyHeart(h.x, h.y, h.size, h.color);
          ctx.restore();
        }

        // 5. Comic Floating Banners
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
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.ellipse(-size * 0.32, -size * 0.45, size * 0.16, size * 0.10, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function renderActiveWeapon() {
        if (weaponState.mode === 'heart' && weaponState.heartTimer > 0) {
          const layout = getFingerHeartSpriteLayout();
          if (layout) {
            ctx.save();
            ctx.drawImage(layout.img, layout.centerX - layout.drawW * 0.5, layout.drawY, layout.drawW, layout.drawH);
            const pulse = 1 + Math.sin(performance.now() * 0.015) * 0.14;
            drawGlossyHeart(layout.tipX, layout.tipY - 12, 14 * pulse, '#facc15');
            ctx.restore();
          }
          return;
        }
        if (weaponState.mode === 'pistol') {
          const layout = getPistolSpriteLayout(getCurrentPistolFrameIndex());
          if (layout) drawAlignedWeaponSprite(layout, 0.95);
          return;
        }
        if (weaponState.mode === 'rifle') {
          const layout = getRifleSpriteLayout(getCurrentRifleFrameIndex());
          if (layout) drawAlignedWeaponSprite(layout, 1.15);
          return;
        }
        const sgLayout = getShotgunSpriteLayout(getCurrentShotgunFrameIndex());
        if (sgLayout) drawAlignedWeaponSprite(sgLayout, 1.10);
      }

      /* =====================================================================
         14. MAIN 60FPS ANIMATION LOOP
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

        // Unified FPS Camera Transform (shooting zoom-in/out + recoil kick + wall-pan walking motion)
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

        // 2. Floor Ejected Brass & Shotgun Shell Casings
        renderFloorShells();

        // 3. Squished Bug Marks
        drawBugSplatMarks();

        // 4. Optional CORS-Fallback Stipple Portrait Layer & Chiseled Concrete Text Grooves
        renderPortraitFallbacks();
        renderWallCarvedTexts();

        // 5. Permanent Concrete Bullet Holes (Typography + Ribbon/Crown Frames + Stipple Portraits!)
        renderWallBulletHoles(now);

        // 6. Crawling Cockroaches, House Geckos (Cicak), Centipedes & Falling Split Fragments
        for (let i = 0; i < bugs.length; i++) {
          if (bugs[i].type === 'roach') drawCockroach(bugs[i]);
          else if (bugs[i].type === 'gecko') drawGecko(bugs[i]);
          else drawCentipede(bugs[i]);
        }
        renderBugFragments();

        // 7. Crosshair, Golden Tracer & Supersonic Bullets
        renderCrosshairAndBullets();

        // 8. Concrete Wall Dust Plumes, Rubble Chips, Ricochet Sparks, Hearts & Banners
        renderDustSparksHeartsAndBanners();

        // 9. Foreground First-Person Weapon / Gloved Finger-Heart Pose
        ctx.save();
        if (Math.abs(cameraFx.weaponBobX) > 0.05 || Math.abs(cameraFx.weaponBobY) > 0.05 || Math.abs(cameraFx.weaponTilt) > 0.0002) {
          ctx.translate(W * 0.5 + cameraFx.weaponBobX, H + cameraFx.weaponBobY);
          ctx.rotate(cameraFx.weaponTilt);
          ctx.translate(-W * 0.5, -H);
        }
        renderActiveWeapon();
        ctx.restore();

        ctx.restore();
      }

      /* =====================================================================
         15. MANUAL TAP-TO-SHOOT TARGET ON WALL
         ===================================================================== */
      canvas.addEventListener('pointerdown', (e) => {
        ensureAudio();
        const rect = canvas.getBoundingClientRect();
        const sx = (e.clientX - rect.left) * (W / Math.max(1, rect.width));
        const sy = (e.clientY - rect.top) * (H / Math.max(1, rect.height));
        const { wallTop, wallBottom } = getLayout();
        if (sy < wallTop || sy > wallBottom) return;

        // If idle, fire live sharp Rifle bullet immediately so Host can play & hunt bugs; otherwise queue cleanly
        if (!activeAction && Math.abs(targetCameraX - cameraX) <= 40) {
          const wx = sx + cameraX;
          weaponState.mode = 'rifle';
          weaponState.heartTimer = 0;
          weaponState.idleTime = 0;
          weaponState.sideSign = (sx / W) <= 0.50 ? 1 : -1;
          fireLiveBullet(wx, sy, 10.5, 'Host', true, true);
        } else {
          queueBulletAction({
            username: 'Host',
            eventType: 'manual',
            manualWorldX: sx + cameraX,
            manualY: sy
          });
        }
      });

      /* =====================================================================
         16. HOST-CONFIGURABLE GIFT RULES & TIKTOK LIVE BRIDGE
         ===================================================================== */
      const BULLET_GIFT_RULES_KEY = 'fpsbullet_gift_rules_v2';
      const BULLET_TRIGGER_OPTIONS = {
        small:            '🔫 Pistol: Tulisan Kecil',
        medium:           '💥 Shotgun: Tulisan Sedang',
        medium_star:      '⭐ Shotgun: Sedang + Bintang (★)',
        large:            '🔥 Rifle: Tulisan Besar',
        large_ribbon:     '🎀 Rifle: Besar + Bingkai Pita + 🫰',
        large_crown:      '👑 Rifle: Besar + Mahkota & Tameng',
        portrait_stipple: '🖼️ VIP: Sketsa Foto Peluru + Pita + 🫰',
        slide_wall:       '➡️ Geser Tembok Kosong',
        none:             '🚫 Abaikan (Nonaktif)'
      };

      const DEFAULT_BULLET_GIFT_RULES = [
        { label: '🌹 Mawar',          keyword: 'mawar, rose, tiktok, kopi, kerucut es krim, kecup jauh, headphone, peluk erat, hug', minDiamonds: 1,  trigger: 'large'            },
        { label: '🫰 Finger Heart',   keyword: 'finger heart, finger_heart, jari hati, bola berputar',                            minDiamonds: 5,  trigger: 'large_ribbon'     },
        { label: '🥀 Rosa / Lollipop',keyword: 'rosa, lollipop, lolipop, perfume, parfum',                                         minDiamonds: 10, trigger: 'large_crown'      },
        { label: '🍩 Donut (VIP)',    keyword: 'donut, donat, doughnut, corgi, galaxy, lion, singa',                              minDiamonds: 30, trigger: 'portrait_stipple' }
      ];

      function loadBulletGiftRules() {
        try {
          const raw = readPersistentRaw(BULLET_GIFT_RULES_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
          }
        } catch (e) {}
        return DEFAULT_BULLET_GIFT_RULES.map(r => ({ ...r }));
      }

      let bulletGiftRules = loadBulletGiftRules();

      function saveBulletGiftRules() {
        try { writePersistentRaw(BULLET_GIFT_RULES_KEY, JSON.stringify(bulletGiftRules)); } catch (e) {}
      }

      function resolveBulletGiftRule(giftName, totalDiamonds) {
        const rawName = String(giftName || '').toLowerCase().trim();
        const normName = rawName.replace(/[_\s]+/g, ' ');
        const dia = Math.max(0, Number(totalDiamonds) || 0);

        if (normName) {
          for (let i = 0; i < bulletGiftRules.length; i++) {
            const r = bulletGiftRules[i];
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

        const byDia = [...bulletGiftRules].sort((a, b) => (b.minDiamonds || 0) - (a.minDiamonds || 0));
        for (let i = 0; i < byDia.length; i++) {
          if (dia >= (byDia[i].minDiamonds || 0)) return byDia[i];
        }
        return byDia[byDia.length - 1] || DEFAULT_BULLET_GIFT_RULES[0];
      }

      const DEMO_USERS = ['Citra_Live', 'Afdal_138', 'Rina_Star', 'Budi_Pro', 'Nadia_VIP', 'Surya_99', 'Dika_Art', 'Yulan_ID'];
      let demoIdx = 0;

      function renderGiftRulesUi() {
        const listEl = document.getElementById('fpsGiftRulesList');
        if (!listEl) return;
        listEl.innerHTML = '';

        bulletGiftRules.forEach((rule, idx) => {
          const card = document.createElement('div');
          card.className = 'fps-gift-rule-card';

          const topRow = document.createElement('div');
          topRow.className = 'fps-gift-rule-row';

          const inpKw = document.createElement('input');
          inpKw.className = 'fps-rule-input';
          inpKw.type = 'text';
          inpKw.placeholder = 'Keyword Gift (mis. rose, mawar)';
          inpKw.value = rule.keyword || rule.label || '';
          inpKw.onchange = () => {
            const val = inpKw.value.trim();
            bulletGiftRules[idx].keyword = val;
            bulletGiftRules[idx].label = val.split(',')[0].trim() || `Gift ${bulletGiftRules[idx].minDiamonds}💎`;
            saveBulletGiftRules();
          };

          const inpDia = document.createElement('input');
          inpDia.className = 'fps-rule-num';
          inpDia.type = 'number';
          inpDia.min = '1';
          inpDia.value = String(rule.minDiamonds || 1);
          inpDia.onchange = () => {
            bulletGiftRules[idx].minDiamonds = Math.max(1, parseInt(inpDia.value, 10) || 1);
            inpDia.value = String(bulletGiftRules[idx].minDiamonds);
            saveBulletGiftRules();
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
          Object.keys(BULLET_TRIGGER_OPTIONS).forEach((k) => {
            const opt = document.createElement('option');
            opt.value = k;
            opt.textContent = BULLET_TRIGGER_OPTIONS[k];
            if (rule.trigger === k) opt.selected = true;
            sel.appendChild(opt);
          });
          sel.onchange = () => {
            bulletGiftRules[idx].trigger = sel.value;
            saveBulletGiftRules();
          };

          const btnTest = document.createElement('button');
          btnTest.className = 'fps-rule-mini-btn';
          btnTest.style.background = '#16a34a';
          btnTest.textContent = '▶';
          btnTest.title = 'Uji aturan gift ini';
          btnTest.onclick = () => {
            ensureAudio();
            closeDrawer();
            const r = bulletGiftRules[idx];
            const firstKw = (r.keyword || r.label || 'Gift').split(',')[0].trim();
            const randUser = DEMO_USERS[demoIdx++ % DEMO_USERS.length];
            queueBulletAction({
              username: randUser,
              avatarUrl: '',
              eventType: 'gift',
              giftLabel: `1x ${firstKw}`,
              diamonds: r.minDiamonds || 1,
              triggerMode: r.trigger || 'large'
            });
          };

          const btnDel = document.createElement('button');
          btnDel.className = 'fps-rule-mini-btn';
          btnDel.style.background = '#dc2626';
          btnDel.textContent = '✕';
          btnDel.title = 'Hapus aturan';
          btnDel.onclick = () => {
            if (bulletGiftRules.length <= 1) return;
            bulletGiftRules.splice(idx, 1);
            saveBulletGiftRules();
            renderGiftRulesUi();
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
        bulletGiftRules.push({
          label: '🍦 Ice Cream',
          keyword: 'ice cream, es krim',
          minDiamonds: 1,
          trigger: 'medium_star'
        });
        saveBulletGiftRules();
        renderGiftRulesUi();
      });

      document.getElementById('btnResetFpsGiftRules')?.addEventListener('click', () => {
        bulletGiftRules = DEFAULT_BULLET_GIFT_RULES.map(r => ({ ...r }));
        saveBulletGiftRules();
        renderGiftRulesUi();
        showToast('↺ Aturan Gift Bullet Art direset ke default');
      });

      renderGiftRulesUi();

      // Cross-deduplicated TikTok Live Event Receiver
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
          const matchedRule = resolveBulletGiftRule(giftName, totalDiamonds);
          const triggerMode = matchedRule ? matchedRule.trigger : 'large';
          if (triggerMode === 'none') return;
          // Preload avatar immediately if it will be used for portrait stipple
          if (triggerMode === 'portrait_stipple' && avatar) getAvatarEntry(avatar);
          queueBulletAction({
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
          queueBulletAction({ username: name, avatarUrl: avatar, eventType: 'like', triggerMode: 'medium' });
          return;
        }

        if (type === 'viewer-join' || type === 'member' || type === 'join') {
          if (!document.getElementById('chkJoin')?.checked) return;
          if (isDuplicateEvent('join', uid)) return;
          queueBulletAction({ username: name, avatarUrl: avatar, eventType: 'join', triggerMode: 'small' });
          return;
        }

        if (type === 'follow' || (type === 'social' && String(data.displayType || '').toLowerCase().includes('follow'))) {
          if (!document.getElementById('chkFollow')?.checked) return;
          if (isDuplicateEvent('follow', uid)) return;
          queueBulletAction({ username: name, avatarUrl: avatar, eventType: 'follow', triggerMode: 'medium_star' });
          return;
        }

        if (type === 'share' || (type === 'social' && String(data.displayType || '').toLowerCase().includes('share'))) {
          if (!document.getElementById('chkShare')?.checked) return;
          if (isDuplicateEvent('share', uid)) return;
          queueBulletAction({ username: name, avatarUrl: avatar, eventType: 'share', triggerMode: 'medium_arrow' });
          return;
        }

        if (type === 'chat') {
          if (!document.getElementById('chkChat')?.checked) return;
          const msg = String(data.comment || data.text || '').trim();
          if (!msg || isDuplicateEvent('chat', `${uid}|${msg}`)) return;
          queueBulletAction({ username: name, avatarUrl: avatar, eventType: 'chat', triggerMode: 'small' });
        }
      }

      // Global Android Bridge Entry Point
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
         17. UI CONTROLS, TEST BUTTONS, DEMO LOOP & LIFECYCLE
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

      const BULLET_HOST_SETTINGS_KEY = 'fpsbullet_host_settings_v1';
      let bulletSaveBtnTimer = null;

      function collectBulletHostSettings() {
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
          fontKey: currentBulletFontKey,
          savedAt: Date.now()
        };
      }

      function saveBulletHostSettings(showFeedback = false) {
        const payload = collectBulletHostSettings();
        const ok = writePersistentRaw(BULLET_HOST_SETTINGS_KEY, JSON.stringify(payload));
        writePersistentRaw(BULLET_FONT_STORAGE_KEY, currentBulletFontKey);
        saveBulletGiftRules();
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
            clearTimeout(bulletSaveBtnTimer);
            bulletSaveBtnTimer = setTimeout(() => {
              btn.classList.remove('saved');
              btn.textContent = '💾 Simpan Pengaturan';
            }, 2000);
          }
          showToast('💾 Pengaturan FPS Bullet tersimpan di HP!');
        }
      }

      function loadBulletHostSettings() {
        try {
          const raw = readPersistentRaw(BULLET_HOST_SETTINGS_KEY);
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
          if (s.fontKey && BULLET_FONT_PRESETS.some((f) => f.key === s.fontKey)) {
            currentBulletFontKey = s.fontKey;
            renderBulletFontPicker();
          }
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
        document.getElementById(id)?.addEventListener('change', () => saveBulletHostSettings(false));
      });
      document.getElementById('btnSaveHostSettings')?.addEventListener('click', () => saveBulletHostSettings(true));

      const chkShowBar = document.getElementById('chkShowBar');
      document.getElementById('btnHideBar').addEventListener('click', () => {
        stageEl.classList.add('hud-hidden');
        if (chkShowBar) chkShowBar.checked = false;
        saveBulletHostSettings(false);
      });
      chkShowBar.addEventListener('change', () => {
        stageEl.classList.toggle('hud-hidden', !chkShowBar.checked);
        saveBulletHostSettings(false);
      });

      document.getElementById('chkBugs').addEventListener('change', (e) => {
        bugsEnabled = !!e.target.checked;
        if (bugsEnabled && bugs.length === 0) initInitialBugs();
        saveBulletHostSettings(false);
      });

      document.getElementById('chkLightning').addEventListener('change', (e) => {
        lightningEnabled = !!e.target.checked;
        saveBulletHostSettings(false);
      });

      document.getElementById('chkSound').addEventListener('change', (e) => {
        soundEnabled = !!e.target.checked;
        saveBulletHostSettings(false);
      });

      document.getElementById('btnTestJoin').addEventListener('click', () => {
        ensureAudio(); closeDrawer();
        const u = DEMO_USERS[demoIdx++ % DEMO_USERS.length];
        queueBulletAction({ username: u, eventType: 'join', triggerMode: 'small' });
      });

      document.getElementById('btnTestLike').addEventListener('click', () => {
        ensureAudio(); closeDrawer();
        const u = DEMO_USERS[demoIdx++ % DEMO_USERS.length];
        queueBulletAction({ username: u, eventType: 'like', triggerMode: 'medium' });
      });

      document.getElementById('btnTestRose').addEventListener('click', () => {
        ensureAudio(); closeDrawer();
        const u = DEMO_USERS[demoIdx++ % DEMO_USERS.length];
        queueBulletAction({ username: u, eventType: 'gift', diamonds: 1, triggerMode: 'large' });
      });

      document.getElementById('btnTestHeart').addEventListener('click', () => {
        ensureAudio(); closeDrawer();
        const u = DEMO_USERS[demoIdx++ % DEMO_USERS.length];
        queueBulletAction({ username: u, eventType: 'gift', diamonds: 5, triggerMode: 'large_ribbon' });
      });

      document.getElementById('btnTestCrown').addEventListener('click', () => {
        ensureAudio(); closeDrawer();
        const u = DEMO_USERS[demoIdx++ % DEMO_USERS.length];
        queueBulletAction({ username: u, eventType: 'gift', diamonds: 10, triggerMode: 'large_crown' });
      });

      document.getElementById('btnTestFollow').addEventListener('click', () => {
        ensureAudio(); closeDrawer();
        const u = DEMO_USERS[demoIdx++ % DEMO_USERS.length];
        queueBulletAction({ username: u, eventType: 'follow', triggerMode: 'medium_star' });
      });

      document.getElementById('btnTestPortrait').addEventListener('click', () => {
        ensureAudio(); closeDrawer();
        const u = DEMO_USERS[demoIdx++ % DEMO_USERS.length];
        queueBulletAction({ username: u, eventType: 'gift', diamonds: 30, triggerMode: 'portrait_stipple' });
      });

      document.getElementById('btnSlideWall').addEventListener('click', () => {
        ensureAudio(); closeDrawer();
        panToFreshWall();
        showToast('➡️ Tembok kosong baru siap ditembak!');
      });

      const btnQuickNextWall = document.getElementById('btnQuickNextWall');
      if (btnQuickNextWall) {
        btnQuickNextWall.addEventListener('pointerdown', (e) => e.stopPropagation());
        btnQuickNextWall.addEventListener('click', (e) => {
          e.stopPropagation();
          ensureAudio();
          panToFreshWall();
          showToast('➡️ Tembok kosong baru siap ditembak!');
        });
      }

      // Render Dynamic 5-Font Selector in Settings Panel
      const bulletFontListEl = document.getElementById('bulletFontList');
      function renderBulletFontPicker() {
        if (!bulletFontListEl) return;
        bulletFontListEl.innerHTML = '';
        BULLET_FONT_PRESETS.forEach((preset) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'font-option-btn' + (preset.key === currentBulletFontKey ? ' active' : '');

          const meta = document.createElement('div');
          meta.className = 'font-option-meta';

          const nameEl = document.createElement('div');
          nameEl.className = 'font-option-name';
          nameEl.textContent = preset.key === currentBulletFontKey ? `${preset.label}  ✓` : preset.label;

          const descEl = document.createElement('div');
          descEl.className = 'font-option-desc';
          descEl.textContent = preset.desc;

          meta.appendChild(nameEl);
          meta.appendChild(descEl);

          const previewEl = document.createElement('span');
          previewEl.className = 'font-option-preview';
          previewEl.style.fontFamily = preset.family;
          previewEl.style.fontWeight = preset.weight;
          previewEl.textContent = preset.sample;

          btn.appendChild(meta);
          btn.appendChild(previewEl);

          btn.addEventListener('click', () => {
            currentBulletFontKey = preset.key;
            writePersistentRaw(BULLET_FONT_STORAGE_KEY, preset.key);
            if (document.fonts && typeof document.fonts.load === 'function') {
              document.fonts.load(preset.loadFace).catch(() => {});
            }
            renderBulletFontPicker();
            saveBulletHostSettings(false);
            showToast(`🔤 Font teks: ${preset.label}`);
          });

          bulletFontListEl.appendChild(btn);
        });
      }
      renderBulletFontPicker();

      document.getElementById('btnClearWall').addEventListener('click', () => {
        closeDrawer();
        wallBulletHoles.length = 0;
        wallCarvedTexts.length = 0;
        portraitFallbacks.length = 0;
        bugSplats.length = 0;
        bugFragments.length = 0;
        restingShells.length = 0;
        shellCasings.length = 0;
        dustClouds.length = 0;
        shotQueue.length = 0;
        activeAction = null;
        resetWallCursor();
        weaponState.mode = 'rifle';
        weaponState.heartTimer = 0;
        showToast('🧹 Tembok beton dibersihkan');
      });

      document.getElementById('btnConnectRoom').addEventListener('click', () => {
        const r = (inpRoom.value || '').replace(/^@/, '').trim();
        if (!r) return;
        saveBulletHostSettings(false);
        connectSocket(r);
        closeDrawer();
        showToast(`📡 Menghubungkan ke @${r}...`);
      });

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
            const cycle = ['small', 'small', 'medium', 'large', 'large_ribbon', 'large_crown', 'portrait_stipple'];
            const mode = cycle[step++ % cycle.length];
            queueBulletAction({ username: u, eventType: mode === 'small' ? 'join' : 'gift', diamonds: 10, triggerMode: mode });
          }, 2400);
          showToast('🤖 Demo otomatis aktif');
        } else {
          stopAutoDemo();
          showToast('⏹️ Demo otomatis dimatikan');
        }
      });

      window.addEventListener('resize', () => {
        resizeCanvas();
        if (wallUsedBands === 0) resetWallCursor();
      });
      window.addEventListener('pagehide', () => {
        stopAutoDemo();
        try { if (socket) socket.disconnect(); } catch (e) {}
      });

      // Boot
      resizeCanvas();
      resetWallCursor();
      loadBulletHostSettings();
      initInitialBugs();
      if (currentRoom) {
        setTimeout(() => connectSocket(currentRoom), 400);
      }
      requestAnimationFrame(frameLoop);
    })();

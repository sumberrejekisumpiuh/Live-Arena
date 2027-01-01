(function () {
    'use strict';

    // =========================================================================
    // 1. CONSTANTS, ASSET PATHS & TRIGGER METADATA (SAME AS GEARWARS.HTML)
    // =========================================================================
    const IS_ANDROID_LOCAL = window.location.protocol === 'file:';
    const ASSET_BASE = IS_ANDROID_LOCAL ? 'https://appassets.androidplatform.net/assets/' : '';
    const SETTINGS_STORAGE_KEY = 'gangsing_host_settings_v2';

    const ARENA_WORLD_RADIUS = 10.0;
    const MAX_PLAYERS = 36;
    const POINTS_PER_DIAMOND = 100;
    const ZERO_POINT_ELIMINATION_MS = 10000;
    const TARGET_ARENA_OCCUPANCY = 0.44;
    const MIN_CROWD_SCALE = 0.44;

    const TRIGGER_META = {
      tembak:     { label: '🔫 Tembak',      defaultDamage: 3,   defaultDurationSec: 5,  defaultCount: 3,  countLabel: 'Peluru', color: 0xf472b6 },
      seruduk:    { label: '⚡ Seruduk',     defaultDamage: 24,  defaultDurationSec: 5,  defaultCount: 3,  countLabel: 'Seruduk', color: 0xf97316 },
      acak:       { label: '🌪️ Acak Acak',   defaultDamage: 18,  defaultDurationSec: 6,  defaultCount: 3,  countLabel: 'Putaran', color: 0xc084fc },
      petir:      { label: '🌩️ Petir',       defaultDamage: 100, defaultDurationSec: 5,  defaultCount: 5,  countLabel: 'Petir', color: 0x38bdf8 },
      roket:      { label: '🚀 Roket',       defaultDamage: 100, defaultDurationSec: 5,  defaultCount: 10, countLabel: 'Roket', color: 0xfb923c },
      surge:      { label: '⚡ Surge',       defaultDamage: 50,  defaultDurationSec: 5,  defaultCount: 5,  countLabel: 'Gelombang', color: 0x2dd4bf },
      meteor:     { label: '☄️ Meteor',      defaultDamage: 200, defaultDurationSec: 10, defaultCount: 8,  countLabel: 'Meteor', color: 0xef4444 },
      lord_storm: { label: '⛈️ Lord Storm',  defaultDamage: 300, defaultDurationSec: 15, defaultCount: 5,  countLabel: 'Tornado', color: 0xa855f7 },
      none:       { label: '🚫 Abaikan',     defaultDamage: 0,   defaultDurationSec: 0,  defaultCount: 0,  countLabel: 'Jumlah', color: 0x94a3b8 }
    };

    const DEFAULT_GIFT_RULES = [
      { id: 'r_taptap', keyword: '👆 Tap Tap',      minDiamonds: 0,  trigger: 'tembak',     damage: 3,   durationSec: 5,  count: 3 },
      { id: 'r_mawar',  keyword: '🌹 Mawar',        minDiamonds: 1,  trigger: 'surge',      damage: 50,  durationSec: 5,  count: 5 },
      { id: 'r_finger', keyword: '🫰 Finger Heart', minDiamonds: 5,  trigger: 'petir',      damage: 100, durationSec: 5,  count: 5 },
      { id: 'r_rosa',   keyword: '🥀 Rosa',         minDiamonds: 10, trigger: 'roket',      damage: 100, durationSec: 5,  count: 10 },
      { id: 'r_donut',  keyword: '🍩 Donut',        minDiamonds: 30, trigger: 'meteor',     damage: 200, durationSec: 10, count: 8 },
      { id: 'r_donut2', keyword: '🍩🍩 Donut 2x',   minDiamonds: 60, trigger: 'lord_storm', damage: 300, durationSec: 15, count: 5 }
    ];

    const SPEED_PRESETS = {
      slow:  { spinMul: 1.44, moveMul: 1.56, impulseMul: 1.45 },
      fast:  { spinMul: 2.0,  moveMul: 2.0,  impulseMul: 1.80 },
      turbo: { spinMul: 2.96, moveMul: 2.64, impulseMul: 2.25 }
    };

    const PLAYER_PALETTE = [
      0x00e5ff, 0xff5252, 0xffab00, 0x69f0ae, 0xe040fb,
      0x40c4ff, 0xff6e40, 0xeeff41, 0x18ffff, 0xff4081,
      0x7c4dff, 0x00e676, 0xffd740, 0xf50057, 0x2979ff
    ];

    const BOT_NAMES = [
      'RajaGasing', 'DragoSpin', 'ValkyrieX', 'Pegasus3D', 'PhoenixID',
      'CyberTop', 'TurboBlaze', 'KsatriaSpin', 'StormBreaker', 'NovaVortex',
      'ShadowBlade', 'TitanSpin', 'Ares3D', 'ZeroGravity', 'HyperSpin',
      'LigerStrike', 'MeteorSpin', 'VoltStriker', 'FlashTop', 'OmegaBlade'
    ];

    // =========================================================================
    // 2. SETTINGS & GAME STATE
    // =========================================================================
    let hostSettings = {
      startPoints: 100,
      roundDurationSec: 600,
      winnerDurationSec: 3,
      speedPreset: 'fast',
      cameraPreset: 'ideal',
      cameraZoomPct: 100,
      arenaBgTheme: 'stadium',
      freeCamYaw: 0,
      freeCamPitch: 0.96,
      freeCamDist: 48.0,
      notificationsEnabled: false,
      audioEnabled: true,
      liveSmoothMode: true,
      liveSmoothDefaultV1: true,
      targetFps: 60,
      arenaInnerRatio: 0.86,
      gasingModelScale: 1.0,
      bowlDepth: 1.10,
      gasingYOffset: 0.0,
      giftRules: JSON.parse(JSON.stringify(DEFAULT_GIFT_RULES))
    };

    const GANGSING_GIFT_ICON_PRESETS = [
      { asset: 'builtin://tap_love_red', label: 'Love Tap', fallback: '❤️', coin: 0 },
      { asset: 'img/tiktokgift/mawar.png', label: 'Mawar', fallback: '🌹', coin: 1 },
      { asset: 'img/tiktokgift/tiktok.png', label: 'TikTok', fallback: '🎵', coin: 1 },
      { asset: 'img/tiktokgift/kopi.png', label: 'Kopi', fallback: '☕', coin: 1 },
      { asset: 'img/tiktokgift/kerucuteskrim.png', label: 'Es Krim', fallback: '🍦', coin: 1 },
      { asset: 'img/tiktokgift/kecupjauh.png', label: 'Kecup', fallback: '😘', coin: 1 },
      { asset: 'img/tiktokgift/ketupat.png', label: 'Ketupat', fallback: '🥟', coin: 1 },
      { asset: 'img/tiktokgift/Sayapperi.png', label: 'Sayap Peri', fallback: '🧚', coin: 1 },
      { asset: 'img/tiktokgift/headphone.png', label: 'Headphone', fallback: '🎧', coin: 1 },
      { asset: 'img/tiktokgift/powerhug.png', label: 'Power Hug', fallback: '🫂', coin: 1 },
      { asset: 'img/tiktokgift/fingerheart.png', label: 'Finger', fallback: '🫰', coin: 5 },
      { asset: 'img/tiktokgift/Ronatipis.png', label: 'Rona Tipis', fallback: '🍑', coin: 5 },
      { asset: 'img/tiktokgift/rose.png', label: 'Rosa', fallback: '🥀', coin: 10 },
      { asset: 'img/tiktokgift/TiketPerjalanan.png', label: 'Tiket', fallback: '🎫', coin: 10 },
      { asset: 'img/tiktokgift/Slowmotion.png', label: 'Slow Mo', fallback: '🐌', coin: 10 },
      { asset: 'img/tiktokgift/Barvo.png', label: 'Bravo', fallback: '🎶', coin: 15 },
      { asset: 'img/tiktokgift/Apresiasi.png', label: 'Apresiasi', fallback: '🎸', coin: 20 },
      { asset: 'img/tiktokgift/ModeMurka.png', label: 'Murka', fallback: '🌶️', coin: 20 },
      { asset: 'img/tiktokgift/LOL.png', label: 'LOL', fallback: '😂', coin: 20 },
      { asset: 'img/tiktokgift/donat.png', label: 'Donat', fallback: '🍩', coin: 30 },
      { asset: 'img/tiktokgift/PaperCrane.png', label: 'Crane', fallback: '🦢', coin: 99 },
      { asset: 'img/tiktokgift/JamurBernyanyi.png', label: 'Jamur', fallback: '🍄', coin: 99 },
      { asset: 'img/tiktokgift/Confetti.png', label: 'Confetti', fallback: '🎉', coin: 100 },
      { asset: 'img/tiktokgift/Bouquet.png', label: 'Bouquet', fallback: '💐', coin: 100 },
      { asset: 'img/tiktokgift/Chickenandcola.png', label: 'Chicken', fallback: '🍗', coin: 100 },
      { asset: 'img/tiktokgift/KacamataCinta.png', label: 'Kacamata', fallback: '🕶️', coin: 149 },
      { asset: 'img/tiktokgift/Hearts.png', label: 'Hearts', fallback: '💗', coin: 199 },
      { asset: 'img/tiktokgift/NaughtyCicken.png', label: 'Naughty', fallback: '🐥', coin: 299 },
      { asset: 'img/tiktokgift/WhaleDiving.png', label: 'Whale', fallback: '🐋', coin: 2150 }
    ];

    const state = {
      players: [],
      playerMap: new Map(),
      eliminatedIds: new Set(),
      totalLikes: 0,
      roundTimeLeft: 600,
      winnerTimeLeft: 0,
      winnerRemainingSec: 0,
      isWinnerPhase: false,
      isPanelOpen: false,
      openGiftIconPickerIdx: -1,
      crowdScale: 1.0,
      nextColorIdx: 0,
      botCounter: 1,
      autoLikeTimer: null,
      settingsDirty: false,
      resetConfirmPending: false,
      screenShake: 0,
      cameraTime: 0,
      laserShots: [],
      shotImpacts: [],
      surgeWaves: [],
      lightningEffects: [],
      rocketsArray: [],
      rocketExplosions: [],
      meteorStrikes: [],
      meteorCraters: [],
      petirLocks: [],
      lordStorms: [],
      particlesArray: [],
      floatingTexts: [],
      winnerConfetti: [],
      winnerFireworks: [],
      winnerCelebrationAcc: 0
    };

    // =========================================================================
    // 3. WEB AUDIO SYNTHESIZED SFX (NO EXTERNAL AUDIO FILES REQUIRED)
    // =========================================================================
    let audioCtx = null;
    function getAudioCtx() {
      if (!hostSettings.audioEnabled) return null;
      try {
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) audioCtx = new AC();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
          audioCtx.resume().catch(() => {});
        }
        return audioCtx;
      } catch (_) {
        return null;
      }
    }

    let lastClashSfxAt = 0;
    function playSfx(type, intensity = 1) {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      try {
        if (type === 'clash') {
          if (now - lastClashSfxAt < 0.055) return;
          lastClashSfxAt = now;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          const baseFreq = 680 + Math.random() * 520;
          osc.frequency.setValueAtTime(baseFreq, now);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.9, now + 0.025);
          osc.frequency.exponentialRampToValueAtTime(240, now + 0.09);
          const vol = Math.min(0.18, 0.05 + intensity * 0.08);
          gain.gain.setValueAtTime(vol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.1);
        } else if (type === 'shoot') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(920, now);
          osc.frequency.exponentialRampToValueAtTime(260, now + 0.08);
          gain.gain.setValueAtTime(0.06, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.09);
        } else if (type === 'boom' || type === 'meteor') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(type === 'meteor' ? 150 : 210, now);
          osc.frequency.exponentialRampToValueAtTime(34, now + 0.28);
          gain.gain.setValueAtTime(0.18, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.31);
        } else if (type === 'zap') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(1400, now);
          osc.frequency.exponentialRampToValueAtTime(180, now + 0.14);
          gain.gain.setValueAtTime(0.11, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.16);
        } else if (type === 'surge') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.exponentialRampToValueAtTime(660, now + 0.2);
          gain.gain.setValueAtTime(0.11, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.23);
        } else if (type === 'ko') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(380, now);
          osc.frequency.exponentialRampToValueAtTime(95, now + 0.35);
          gain.gain.setValueAtTime(0.12, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.37);
        }
      } catch (_) {}
    }

    // =========================================================================
    // 4. THREE.JS 3D SCENE, LIGHTING, ARENA & .GLB MODEL LOADER
    // =========================================================================
    const container = document.getElementById('threeContainer');
    const scene = new THREE.Scene();
    scene.fog = null;

    const camera = new THREE.PerspectiveCamera(42, 9 / 16, 0.2, 320);
    camera.position.set(0, 45.5, 32.0);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // Lighting rig: clear Hemisphere + Directional keyLight (no extra rim PointLights for lighter GPU shader cost)
    const hemiLight = new THREE.HemisphereLight(0xdbf0ff, 0x221b42, 1.28);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.50);
    keyLight.position.set(10, 22, 14);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 55;
    const shDim = 14;
    keyLight.shadow.camera.left = -shDim;
    keyLight.shadow.camera.right = shDim;
    keyLight.shadow.camera.top = shDim;
    keyLight.shadow.camera.bottom = -shDim;
    scene.add(keyLight);

    // Subtle Starfield / Stadium Ambient Backdrop Particles
    const bgStarsGeo = new THREE.BufferGeometry();
    const starPositions = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 16 + Math.random() * 24;
      starPositions[i * 3] = Math.cos(ang) * rad;
      starPositions[i * 3 + 1] = -4 + Math.random() * 22;
      starPositions[i * 3 + 2] = Math.sin(ang) * rad;
    }
    bgStarsGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const bgStarsMat = new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.16, transparent: true, opacity: 0.55 });
    const bgStars = new THREE.Points(bgStarsGeo, bgStarsMat);
    scene.add(bgStars);

    // Groups for Arena, Tops, VFX, and Calibration Boundary Ring
    const arenaRoot = new THREE.Group();
    scene.add(arenaRoot);

    const topsRoot = new THREE.Group();
    scene.add(topsRoot);

    // 2D VFX Overlay Canvas (synced with Three.js camera projection for exact Gear Wars animations)
    const vfxCanvas = document.getElementById('vfxCanvas');
    const vfxCtx = vfxCanvas.getContext('2d');
    let vfxWidth = 390;
    let vfxHeight = 693;
    const _projVec = new THREE.Vector3();
    const _projTargetVec = new THREE.Vector3();
    const _camTargetVec = new THREE.Vector3();

    function project3D(wx, wy, wz) {
      _projTargetVec.set(wx, wy, wz);
      _projVec.copy(_projTargetVec).project(camera);
      const sx = (_projVec.x * 0.5 + 0.5) * vfxWidth;
      const sy = (-_projVec.y * 0.5 + 0.5) * vfxHeight;
      const camDist = camera.position.distanceTo(_projTargetVec);
      const scale = Math.max(0.45, Math.min(2.4, 34.0 / Math.max(4, camDist)));
      return { x: sx, y: sy, scale, visible: _projVec.z < 1.05 };
    }

    function getArenaTiltYFactor() {
      const camLen = Math.max(0.01, camera.position.length());
      return Math.max(0.24, Math.min(0.98, Math.abs(camera.position.y) / camLen));
    }

    // Crisp boundary ring indicator (matches exact physics collision boundary clearly without bowl rim spotlights)
    const boundaryRingMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide
    });
    const boundaryRingMesh = new THREE.Mesh(new THREE.RingGeometry(0.975, 1.0, 64), boundaryRingMat);
    boundaryRingMesh.rotation.x = -Math.PI / 2;
    scene.add(boundaryRingMesh);

    // =========================================================================
    // 4B. SURROUNDING ARENA STADIUM ENVIRONMENT & THEMED BACKDROP (NO SPOTLIGHTS)
    // =========================================================================
    const arenaEnvGroup = new THREE.Group();
    scene.add(arenaEnvGroup);

    const envRuntime = {
      deckMesh: null,
      deckMat: null,
      deckTextures: {},
      haloGroup: new THREE.Group(),
      haloMatA: null,
      haloMatB: null,
      skyCyl: null,
      skyMat: null,
      embers: null,
      emberPositions: null,
      emberSpeeds: null,
      emberMat: null
    };

    function createEnvDeckTexture(theme) {
      if (envRuntime.deckTextures[theme]) return envRuntime.deckTextures[theme];
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const g = c.getContext('2d');
      const cx = 256, cy = 256;
      g.clearRect(0, 0, 512, 512);

      const isLava = theme === 'lava';
      const isGalaxy = theme === 'galaxy';
      const cPrimary = isLava ? '#ff6a00' : (isGalaxy ? '#a855f7' : '#00e5ff');
      const cSecondary = isLava ? '#fde047' : (isGalaxy ? '#38bdf8' : '#ff8c1a');
      const baseInner = isLava ? 'rgba(38, 12, 8, 0.92)' : (isGalaxy ? 'rgba(15, 10, 38, 0.88)' : 'rgba(10, 18, 36, 0.90)');
      const baseMid = isLava ? 'rgba(24, 8, 6, 0.72)' : (isGalaxy ? 'rgba(10, 8, 28, 0.65)' : 'rgba(7, 12, 26, 0.70)');

      // Smooth radial deck fill fading transparently into the outer backdrop
      const grad = g.createRadialGradient(cx, cy, 85, cx, cy, 256);
      grad.addColorStop(0, baseInner);
      grad.addColorStop(0.55, baseMid);
      grad.addColorStop(0.84, 'rgba(6, 9, 18, 0.28)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, 256, 0, Math.PI * 2);
      g.fill();

      // Concentric glowing cyber / stadium rings
      [118, 152, 186, 218].forEach((r, idx) => {
        g.save();
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.strokeStyle = idx % 2 === 0 ? cPrimary : cSecondary;
        g.globalAlpha = idx === 0 ? 0.55 : (0.32 - idx * 0.05);
        g.lineWidth = idx === 0 ? 3.5 : 2;
        if (idx === 2) g.setLineDash([14, 10]);
        g.stroke();
        g.restore();
      });

      // 16 Radial power conduits + glowing tech notches
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const col = i % 2 === 0 ? cPrimary : cSecondary;
        g.save();
        const lGrad = g.createLinearGradient(cx + ca * 112, cy + sa * 112, cx + ca * 242, cy + sa * 242);
        lGrad.addColorStop(0, col);
        lGrad.addColorStop(0.65, col);
        lGrad.addColorStop(1, 'rgba(0,0,0,0)');
        g.strokeStyle = lGrad;
        g.globalAlpha = i % 2 === 0 ? 0.52 : 0.34;
        g.lineWidth = i % 2 === 0 ? 2.6 : 1.5;
        g.beginPath();
        g.moveTo(cx + ca * 112, cy + sa * 112);
        g.lineTo(cx + ca * 242, cy + sa * 242);
        g.stroke();

        // Stadium tech pad nodes along inner deck
        g.fillStyle = col;
        g.globalAlpha = 0.65;
        g.beginPath();
        g.arc(cx + ca * 152, cy + sa * 152, 3.6, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }

      // Outer radial mask fade so edges never look sharp
      g.globalCompositeOperation = 'destination-in';
      const maskGrad = g.createRadialGradient(cx, cy, 105, cx, cy, 255);
      maskGrad.addColorStop(0, 'rgba(255,255,255,1)');
      maskGrad.addColorStop(0.72, 'rgba(255,255,255,0.82)');
      maskGrad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = maskGrad;
      g.fillRect(0, 0, 512, 512);
      g.globalCompositeOperation = 'source-over';

      const tex = new THREE.CanvasTexture(c);
      envRuntime.deckTextures[theme] = tex;
      return tex;
    }

    (function buildArena3DEnvironment() {
      // 1. Cyber-Tech Surrounding Colosseum Deck
      const deckGeo = new THREE.RingGeometry(1.06, 2.55, 72);
      deckGeo.rotateX(-Math.PI / 2);
      // Planar top-down UVs so radial CanvasTexture maps accurately around the ring
      const posAttr = deckGeo.attributes.position;
      const uvArr = new Float32Array(posAttr.count * 2);
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const z = posAttr.getZ(i);
        uvArr[i * 2] = 0.5 + x / 5.1;
        uvArr[i * 2 + 1] = 0.5 + z / 5.1;
      }
      deckGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));

      envRuntime.deckMat = new THREE.MeshBasicMaterial({
        map: createEnvDeckTexture('stadium'),
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      envRuntime.deckMesh = new THREE.Mesh(deckGeo, envRuntime.deckMat);
      arenaEnvGroup.add(envRuntime.deckMesh);

      // 3. Elevated Floating Holographic Stadium Halo Ring
      envRuntime.haloMatA = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.40,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      envRuntime.haloMatB = new THREE.MeshBasicMaterial({
        color: 0xff8c1a,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      for (let i = 0; i < 4; i++) {
        const segGeo = new THREE.RingGeometry(1.62, 1.69, 28, 1, i * Math.PI * 0.5 + 0.12, Math.PI * 0.36);
        segGeo.rotateX(-Math.PI / 2);
        const segMesh = new THREE.Mesh(segGeo, i % 2 === 0 ? envRuntime.haloMatA : envRuntime.haloMatB);
        envRuntime.haloGroup.add(segMesh);
      }
      arenaEnvGroup.add(envRuntime.haloGroup);

      // 4. 360-Degree Panoramic Colosseum Sky Cylinder (sized generously for zoomed-out & Top View cameras)
      const skyGeo = new THREE.CylinderGeometry(150, 150, 220, 40, 1, true);
      envRuntime.skyMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.42,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false
      });
      envRuntime.skyCyl = new THREE.Mesh(skyGeo, envRuntime.skyMat);
      envRuntime.skyCyl.position.y = 35;
      scene.add(envRuntime.skyCyl);

      const texLoader = new THREE.TextureLoader();
      texLoader.load(
        ASSET_BASE + 'gangsing/arena_sky.jpg',
        (tex) => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.encoding = THREE.sRGBEncoding;
          envRuntime.skyMat.map = tex;
          envRuntime.skyMat.needsUpdate = true;
        },
        undefined,
        () => {}
      );

      // 5. Rising Glowing Stadium Embers / Energy Sparks around the outer arena perimeter
      const emberCount = 170;
      const emberPos = new Float32Array(emberCount * 3);
      const emberSpd = new Float32Array(emberCount);
      for (let i = 0; i < emberCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const rad = 11.2 + Math.random() * 14.5;
        emberPos[i * 3] = Math.cos(a) * rad;
        emberPos[i * 3 + 1] = -2.5 + Math.random() * 18.0;
        emberPos[i * 3 + 2] = Math.sin(a) * rad;
        emberSpd[i] = 0.8 + Math.random() * 1.9;
      }
      const emberGeo = new THREE.BufferGeometry();
      emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
      envRuntime.emberMat = new THREE.PointsMaterial({
        color: 0x38bdf8,
        size: 0.24,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      envRuntime.embers = new THREE.Points(emberGeo, envRuntime.emberMat);
      envRuntime.emberPositions = emberPos;
      envRuntime.emberSpeeds = emberSpd;
      scene.add(envRuntime.embers);
    })();

    function applyArenaBgTheme(themeName) {
      const theme = ['stadium', 'galaxy', 'lava', 'minimal'].includes(themeName) ? themeName : 'stadium';
      const isSmooth = !!hostSettings.liveSmoothMode;
      hostSettings.arenaBgTheme = theme;

      const bgImg = document.getElementById('arenaBgImg');
      const bgGlow = document.getElementById('arenaBgGlow');

      if (theme === 'stadium') {
        if (bgImg) {
          bgImg.style.backgroundImage = `url('${ASSET_BASE}gangsing/arena_bg.jpg')`;
          bgImg.style.opacity = '0.92';
          bgImg.style.filter = 'saturate(1.14) contrast(1.06) brightness(0.86)';
        }
        if (bgGlow) {
          bgGlow.style.background =
            'radial-gradient(circle at 50% 50%, transparent 48%, rgba(3, 5, 14, 0.58) 100%)';
        }
        if (scene.fog) scene.fog.color.setHex(0x070a18);
        arenaEnvGroup.visible = true;
        envRuntime.deckMat.map = createEnvDeckTexture('stadium');
        envRuntime.deckMat.needsUpdate = true;
        envRuntime.haloMatA.color.setHex(0x38bdf8);
        envRuntime.haloMatB.color.setHex(0xff8c1a);
        envRuntime.emberMat.color.setHex(0x7dd3fc);
        envRuntime.embers.visible = !isSmooth;
        bgStars.visible = !isSmooth;
        envRuntime.skyCyl.visible = true;
        envRuntime.skyMat.opacity = 0.38;
      } else if (theme === 'galaxy') {
        if (bgImg) {
          bgImg.style.backgroundImage = `url('${ASSET_BASE}gangsing/arena_sky.jpg')`;
          bgImg.style.opacity = '0.95';
          bgImg.style.filter = 'saturate(1.22) contrast(1.08) brightness(0.84)';
        }
        if (bgGlow) {
          bgGlow.style.background =
            'radial-gradient(circle at 50% 50%, transparent 48%, rgba(4, 3, 18, 0.62) 100%)';
        }
        if (scene.fog) scene.fog.color.setHex(0x08061a);
        arenaEnvGroup.visible = true;
        envRuntime.deckMat.map = createEnvDeckTexture('galaxy');
        envRuntime.deckMat.needsUpdate = true;
        envRuntime.haloMatA.color.setHex(0xc084fc);
        envRuntime.haloMatB.color.setHex(0x38bdf8);
        envRuntime.emberMat.color.setHex(0xd8b4fe);
        envRuntime.embers.visible = !isSmooth;
        bgStars.visible = !isSmooth;
        envRuntime.skyCyl.visible = true;
        envRuntime.skyMat.opacity = 0.72;
      } else if (theme === 'lava') {
        if (bgImg) {
          bgImg.style.backgroundImage = `url('${ASSET_BASE}gangsing/arena_bg.jpg')`;
          bgImg.style.opacity = '0.78';
          bgImg.style.filter = 'hue-rotate(-145deg) saturate(1.65) contrast(1.15) brightness(0.76)';
        }
        if (bgGlow) {
          bgGlow.style.background =
            'radial-gradient(circle at 50% 50%, transparent 48%, rgba(16, 4, 2, 0.64) 100%)';
        }
        if (scene.fog) scene.fog.color.setHex(0x160705);
        arenaEnvGroup.visible = true;
        envRuntime.deckMat.map = createEnvDeckTexture('lava');
        envRuntime.deckMat.needsUpdate = true;
        envRuntime.haloMatA.color.setHex(0xff5500);
        envRuntime.haloMatB.color.setHex(0xfbbf24);
        envRuntime.emberMat.color.setHex(0xfb923c);
        envRuntime.embers.visible = !isSmooth;
        bgStars.visible = !isSmooth;
        envRuntime.skyCyl.visible = false;
      } else {
        // minimal
        if (bgImg) {
          bgImg.style.backgroundImage = 'none';
          bgImg.style.opacity = '0';
        }
        if (bgGlow) {
          bgGlow.style.background = 'radial-gradient(circle at 50% 42%, #191d36 0%, #090b16 62%, #04050a 100%)';
        }
        if (scene.fog) scene.fog.color.setHex(0x070914);
        arenaEnvGroup.visible = false;
        envRuntime.embers.visible = false;
        bgStars.visible = false;
        envRuntime.skyCyl.visible = false;
      }
    }

    function applyLivePerformanceMode() {
      const isSmooth = !!hostSettings.liveSmoothMode;
      const frameEl = document.getElementById('gameFrame');
      if (frameEl) {
        frameEl.classList.toggle('live-smooth', isSmooth);
      }
      renderer.shadowMap.enabled = !isSmooth;
      keyLight.castShadow = !isSmooth;
      if (!isSmooth) {
        renderer.shadowMap.needsUpdate = true;
      }
      if (typeof state !== 'undefined' && Array.isArray(state.players)) {
        for (let i = 0; i < state.players.length; i++) {
          const p = state.players[i];
          if (p && p.heavyBladeMeshes) {
            for (let j = 0; j < p.heavyBladeMeshes.length; j++) {
              p.heavyBladeMeshes[j].visible = !isSmooth;
            }
          }
        }
      }
      applyArenaBgTheme(hostSettings.arenaBgTheme || 'stadium');
      handleResize();
    }

    function updateBoundaryRingVisual() {
      const rBound = getArenaInnerRadius();
      boundaryRingMesh.scale.set(rBound, rBound, 1);
      boundaryRingMesh.position.y = getBowlY(rBound, 0) + 0.06;

      // Keep 3D Surrounding Stadium Environment cleanly framed around the outer rim of the bowl
      const rimY = getBowlY(rBound, 0);
      arenaEnvGroup.scale.set(rBound, rBound, rBound);
      arenaEnvGroup.position.y = rimY - 0.18;
      envRuntime.haloGroup.position.y = 0.42;
    }

    // Shared High-Speed Curved Crescent Spinning Blade Geometries (mounted around every top's perimeter)
    const SHARED_SPIN_BLADE_GEOS = (function createSharedSpinBladeGeometries() {
      const bodyShape = new THREE.Shape();
      // Razor-sharp swept curved blade arc in XY (then rotated flat into XZ)
      const segs = 16;
      const startAng = 0;
      const sweep = 1.06; // ~61 degrees per curved crescent blade
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const ang = startAng - sweep * t;
        // Outer curved cutting edge tapers smoothly from sharp tip (r=1.30) to rim tail (r=1.02)
        const rOuter = 1.30 - 0.05 * Math.sin(t * Math.PI * 0.5) - 0.23 * Math.pow(t, 1.35);
        const x = Math.cos(ang) * rOuter;
        const y = Math.sin(ang) * rOuter;
        if (i === 0) bodyShape.moveTo(x, y);
        else bodyShape.lineTo(x, y);
      }
      for (let i = segs; i >= 0; i--) {
        const t = i / segs;
        const ang = startAng - sweep * t;
        // Inner curved hollow sweeps cleanly around top perimeter (r=1.01 -> 1.11 -> tip 1.30)
        const rInner = i === 0 ? 1.30 : (1.01 + 0.11 * Math.pow(1 - t, 1.45));
        bodyShape.lineTo(Math.cos(ang) * rInner, Math.sin(ang) * rInner);
      }
      bodyShape.closePath();
      const bodyGeo = new THREE.ShapeGeometry(bodyShape);
      bodyGeo.rotateX(-Math.PI / 2);

      // Thin white-hot razor outer cutting edge highlight along the leading sweep
      const edgeShape = new THREE.Shape();
      const edgeSweep = 0.74;
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        const ang = startAng - edgeSweep * t;
        const rOuter = 1.31 - 0.04 * Math.sin(t * Math.PI * 0.5) - 0.17 * Math.pow(t, 1.3);
        const x = Math.cos(ang) * rOuter;
        const y = Math.sin(ang) * rOuter;
        if (i === 0) edgeShape.moveTo(x, y);
        else edgeShape.lineTo(x, y);
      }
      for (let i = 12; i >= 0; i--) {
        const t = i / 12;
        const ang = startAng - edgeSweep * t;
        const rOuter = 1.31 - 0.04 * Math.sin(t * Math.PI * 0.5) - 0.17 * Math.pow(t, 1.3);
        const thickness = 0.042 * (1 - t * 0.72);
        const rIn = i === 0 ? rOuter : (rOuter - thickness);
        edgeShape.lineTo(Math.cos(ang) * rIn, Math.sin(ang) * rIn);
      }
      edgeShape.closePath();
      const edgeGeo = new THREE.ShapeGeometry(edgeShape);
      edgeGeo.rotateX(-Math.PI / 2);

      const trailRingGeo = new THREE.RingGeometry(1.04, 1.24, 40);
      trailRingGeo.rotateX(-Math.PI / 2);

      const blurDiscGeo = new THREE.PlaneGeometry(2.75, 2.75);
      blurDiscGeo.rotateX(-Math.PI / 2);

      const vortexDiscGeo = new THREE.PlaneGeometry(3.25, 3.25);
      vortexDiscGeo.rotateX(-Math.PI / 2);

      // Procedural High-RPM Radial Motion-Blur Texture (asymmetric sweeping speed smears -> zero wagon-wheel strobe!)
      function makeSpinBlurTexture(isOuterWind) {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const g = c.getContext('2d');
        const cx = 128, cy = 128;
        g.clearRect(0, 0, 256, 256);

        if (!isOuterWind) {
          // Soft luminous centrifugal disc glow around the spinning attack ring
          const rad = g.createRadialGradient(cx, cy, 24, cx, cy, 122);
          rad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
          rad.addColorStop(0.45, 'rgba(255,255,255,0.08)');
          rad.addColorStop(0.76, 'rgba(255,255,255,0.34)');
          rad.addColorStop(0.92, 'rgba(255,255,255,0.16)');
          rad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
          g.fillStyle = rad;
          g.beginPath();
          g.arc(cx, cy, 122, 0, Math.PI * 2);
          g.fill();

          // Asymmetric multi-radius spinning motion-blur arcs (creates unmistakable 10,000 RPM visual smear)
          const arcs = [
            { r: 74, w: 6, a0: 0.1, span: 2.35, alpha: 0.65 },
            { r: 86, w: 8, a0: 1.9, span: 2.75, alpha: 0.80 },
            { r: 96, w: 10, a0: 0.55, span: 3.10, alpha: 0.92 },
            { r: 104, w: 7, a0: 3.55, span: 2.40, alpha: 0.85 },
            { r: 112, w: 5, a0: 2.45, span: 2.95, alpha: 0.72 },
            { r: 118, w: 3.5, a0: 5.10, span: 2.10, alpha: 0.55 }
          ];
          g.lineCap = 'round';
          for (const arc of arcs) {
            const steps = 20;
            for (let s = 0; s < steps; s++) {
              const t0 = s / steps;
              const t1 = (s + 1) / steps;
              const aStart = arc.a0 + arc.span * t0;
              const aEnd = arc.a0 + arc.span * t1 + 0.02;
              const fade = Math.pow(t1, 1.75) * arc.alpha;
              g.strokeStyle = `rgba(255,255,255,${fade.toFixed(3)})`;
              g.lineWidth = arc.w * (0.35 + 0.65 * t1);
              g.beginPath();
              g.arc(cx, cy, arc.r, aStart, aEnd);
              g.stroke();
            }
          }
        } else {
          // Outer supersonic wind-slash vortex lines
          const windArcs = [
            { r: 94, w: 3.5, a0: 0.3, span: 1.85, alpha: 0.78 },
            { r: 106, w: 4.5, a0: 2.6, span: 2.25, alpha: 0.92 },
            { r: 116, w: 3.0, a0: 4.4, span: 1.75, alpha: 0.72 },
            { r: 123, w: 2.2, a0: 1.15, span: 2.15, alpha: 0.56 }
          ];
          g.lineCap = 'round';
          for (const arc of windArcs) {
            const steps = 18;
            for (let s = 0; s < steps; s++) {
              const t0 = s / steps;
              const t1 = (s + 1) / steps;
              const aStart = arc.a0 + arc.span * t0;
              const aEnd = arc.a0 + arc.span * t1 + 0.02;
              const fade = Math.pow(t1, 2.0) * arc.alpha;
              g.strokeStyle = `rgba(255,255,255,${fade.toFixed(3)})`;
              g.lineWidth = arc.w * (0.25 + 0.75 * t1);
              g.beginPath();
              g.arc(cx, cy, arc.r, aStart, aEnd);
              g.stroke();
            }
          }
        }

        const tex = new THREE.CanvasTexture(c);
        tex.needsUpdate = true;
        return tex;
      }

      const spinBlurTex = makeSpinBlurTexture(false);
      const windStreakTex = makeSpinBlurTexture(true);

      return { bodyGeo, edgeGeo, trailRingGeo, blurDiscGeo, vortexDiscGeo, spinBlurTex, windStreakTex };
    })();

    function createSpinningBladesGroup(colorHex) {
      const bladeGroup = new THREE.Group();
      const bodyMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const ghostMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const edgeMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.86,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const trailMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const blurMat = new THREE.MeshBasicMaterial({
        map: SHARED_SPIN_BLADE_GEOS.spinBlurTex,
        color: colorHex,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const vortexMat = new THREE.MeshBasicMaterial({
        map: SHARED_SPIN_BLADE_GEOS.windStreakTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });

      const heavyBladeMeshes = [];
      const showHeavy = !hostSettings.liveSmoothMode;
      const bladeCount = 3;
      const bladeRadiusStagger = [1.08, 0.96, 1.02];
      for (let i = 0; i < bladeCount; i++) {
        const ang = (i / bladeCount) * Math.PI * 2;
        const rScale = bladeRadiusStagger[i];
        const bMesh = new THREE.Mesh(SHARED_SPIN_BLADE_GEOS.bodyGeo, bodyMat);
        bMesh.rotation.y = ang;
        bMesh.scale.set(rScale, 1, rScale);
        bladeGroup.add(bMesh);

        // Trailing motion-blur afterimage ghost blade offset behind each primary blade
        const gMesh = new THREE.Mesh(SHARED_SPIN_BLADE_GEOS.bodyGeo, ghostMat);
        gMesh.rotation.y = ang - 0.36;
        gMesh.scale.set(rScale * 0.98, 1, rScale * 0.98);
        gMesh.position.y = -0.008;
        gMesh.visible = showHeavy;
        bladeGroup.add(gMesh);
        heavyBladeMeshes.push(gMesh);

        const eMesh = new THREE.Mesh(SHARED_SPIN_BLADE_GEOS.edgeGeo, edgeMat);
        eMesh.rotation.y = ang;
        eMesh.scale.set(rScale, 1, rScale);
        eMesh.position.y = 0.012;
        eMesh.visible = showHeavy;
        bladeGroup.add(eMesh);
        heavyBladeMeshes.push(eMesh);
      }

      const trailMesh = new THREE.Mesh(SHARED_SPIN_BLADE_GEOS.trailRingGeo, trailMat);
      trailMesh.position.y = -0.01;
      trailMesh.visible = showHeavy;
      bladeGroup.add(trailMesh);
      heavyBladeMeshes.push(trailMesh);

      const blurMesh = new THREE.Mesh(SHARED_SPIN_BLADE_GEOS.blurDiscGeo, blurMat);
      blurMesh.position.y = 0.02;
      bladeGroup.add(blurMesh);

      const vortexMesh = new THREE.Mesh(SHARED_SPIN_BLADE_GEOS.vortexDiscGeo, vortexMat);
      vortexMesh.position.y = 0.045;
      vortexMesh.visible = showHeavy;
      bladeGroup.add(vortexMesh);
      heavyBladeMeshes.push(vortexMesh);

      return { bladeGroup, bodyMat, ghostMat, edgeMat, trailMat, blurMesh, blurMat, vortexMesh, vortexMat, heavyBladeMeshes };
    }

    // =========================================================================
    // 5. PROCEDURAL 3D STADIUM & GANGSING + GLB AUTO-NORMALIZER
    // =========================================================================
    const glbTemplates = {
      arenaCustom: null,
      gasingTiers: [null, null, null], // [0]=gasing.glb (0-999), [1]=gasing2.glb (1000-4999), [2]=gasing3.glb (5000+)
      gasingCustomUpload: null
    };

    function createStadiumFloorTexture() {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const g = c.getContext('2d');
      const cx = 256, cy = 256;

      const bg = g.createRadialGradient(cx, cy, 12, cx, cy, 256);
      bg.addColorStop(0, '#1e293b');
      bg.addColorStop(0.35, '#131c31');
      bg.addColorStop(0.75, '#0d1426');
      bg.addColorStop(1, '#080c18');
      g.fillStyle = bg;
      g.fillRect(0, 0, 512, 512);

      // Concentric Beystadium energy rings
      [52, 110, 174, 224, 244].forEach((rad, i) => {
        g.beginPath();
        g.arc(cx, cy, rad, 0, Math.PI * 2);
        g.strokeStyle = i === 0 ? 'rgba(255, 159, 67, 0.7)' :
                        i === 4 ? 'rgba(0, 229, 255, 0.85)' :
                        'rgba(56, 189, 248, 0.25)';
        g.lineWidth = i === 4 ? 5 : (i === 0 ? 4 : 2);
        g.stroke();
      });

      // Radial launch lines
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
        g.lineTo(cx + Math.cos(a) * 244, cy + Math.sin(a) * 244);
        g.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        g.lineWidth = 2;
        g.stroke();
      }

      // Center clash emblem
      g.beginPath();
      g.arc(cx, cy, 24, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255, 107, 53, 0.18)';
      g.fill();
      g.strokeStyle = '#ff9f43';
      g.lineWidth = 3;
      g.stroke();

      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }

    function buildProceduralArena() {
      const group = new THREE.Group();
      const R = ARENA_WORLD_RADIUS;
      const bowlD = hostSettings.bowlDepth;

      // Sculpted parabolic Beystadium dish using LatheGeometry
      const pts = [];
      const steps = 22;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const r = t * R * 0.94;
        const y = bowlD * t * t;
        pts.push(new THREE.Vector2(r, y));
      }
      // Vertical inner lip + outer rim bevel
      pts.push(new THREE.Vector2(R * 0.96, bowlD + 1.05));
      pts.push(new THREE.Vector2(R * 1.12, bowlD + 1.18));
      pts.push(new THREE.Vector2(R * 1.22, bowlD + 0.2));
      pts.push(new THREE.Vector2(R * 1.16, -0.9));
      pts.push(new THREE.Vector2(0, -0.9));

      const latheGeo = new THREE.LatheGeometry(pts, 64);
      // Planar top UVs for radial texture
      const pos = latheGeo.attributes.position;
      const uv = latheGeo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        uv.setXY(i, (x / (R * 2.0)) + 0.5, (z / (R * 2.0)) + 0.5);
      }

      const floorTex = createStadiumFloorTexture();
      const dishMat = new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.36,
        metalness: 0.45,
        side: THREE.DoubleSide
      });
      const dishMesh = new THREE.Mesh(latheGeo, dishMat);
      dishMesh.receiveShadow = true;
      group.add(dishMesh);

      // Glowing Neon Xtreme Rail around rim
      const railGeo = new THREE.TorusGeometry(R * 0.96, 0.14, 14, 72);
      const railMat = new THREE.MeshStandardMaterial({
        color: 0x00e5ff,
        emissive: 0x00b8d4,
        emissiveIntensity: 0.9,
        roughness: 0.2,
        metalness: 0.7
      });
      const railMesh = new THREE.Mesh(railGeo, railMat);
      railMesh.rotation.x = Math.PI / 2;
      railMesh.position.y = bowlD + 1.05;
      group.add(railMesh);

      // Outer Orange Accent Rail
      const outerRailGeo = new THREE.TorusGeometry(R * 1.12, 0.12, 12, 72);
      const outerRailMat = new THREE.MeshStandardMaterial({
        color: 0xff7a1a,
        emissive: 0xea580c,
        emissiveIntensity: 0.65,
        roughness: 0.28,
        metalness: 0.65
      });
      const outerRailMesh = new THREE.Mesh(outerRailGeo, outerRailMat);
      outerRailMesh.rotation.x = Math.PI / 2;
      outerRailMesh.position.y = bowlD + 1.15;
      group.add(outerRailMesh);

      // 4 Stadium Corner Pillars / Bumpers
      const pillarGeo = new THREE.BoxGeometry(1.5, 1.35, 1.8);
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.8 });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const p = new THREE.Mesh(pillarGeo, pillarMat);
        p.position.set(Math.cos(a) * (R * 1.14), bowlD + 0.85, Math.sin(a) * (R * 1.14));
        p.rotation.y = -a;
        p.castShadow = true;
        p.receiveShadow = true;
        group.add(p);
      }

      return group;
    }

    function buildProceduralGasing(accentHex) {
      const group = new THREE.Group();

      // 1. Conical metallic performance tip (y = 0 at tip point)
      const tipGeo = new THREE.ConeGeometry(0.24, 0.42, 18);
      const tipMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18 });
      const tip = new THREE.Mesh(tipGeo, tipMat);
      tip.rotation.x = Math.PI;
      tip.position.y = 0.21;
      tip.castShadow = true;
      group.add(tip);

      // 2. Heavy forged weight disk
      const diskGeo = new THREE.CylinderGeometry(0.74, 0.52, 0.28, 24);
      const diskMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
      const disk = new THREE.Mesh(diskGeo, diskMat);
      disk.position.y = 0.50;
      disk.castShadow = true;
      group.add(disk);

      // 3. Colored energy layer body
      const bodyGeo = new THREE.CylinderGeometry(0.92, 0.78, 0.30, 24);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.28,
        metalness: 0.55,
        roughness: 0.25
      });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 0.78;
      body.castShadow = true;
      group.add(body);

      // 4. 6 Sharp Attack Blades around perimeter (radius ~ 1.0)
      const bladeGeo = new THREE.BoxGeometry(0.36, 0.18, 0.14);
      const bladeMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: accentHex,
        emissiveIntensity: 0.35,
        metalness: 0.9,
        roughness: 0.15
      });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const blade = new THREE.Mesh(bladeGeo, bladeMat);
        blade.position.set(Math.cos(a) * 0.86, 0.78, Math.sin(a) * 0.86);
        blade.rotation.y = -a + 0.45;
        blade.castShadow = true;
        group.add(blade);
      }

      // 5. Glowing LED Energy Ring on top
      const ringGeo = new THREE.TorusGeometry(0.68, 0.065, 10, 32);
      const ringMat = new THREE.MeshBasicMaterial({ color: accentHex });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.95;
      group.add(ring);

      // 6. Center Bolt Cap
      const capGeo = new THREE.CylinderGeometry(0.38, 0.42, 0.14, 16);
      const capMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.3 });
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = 0.98;
      group.add(cap);

      return group;
    }

    function computeMeshBox3(rootObj) {
      rootObj.updateMatrixWorld(true);
      const box = new THREE.Box3();
      const tmpBox = new THREE.Box3();
      rootObj.traverse((child) => {
        if (child.isMesh && child.geometry) {
          if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
          if (child.geometry.boundingBox) {
            tmpBox.copy(child.geometry.boundingBox).applyMatrix4(child.matrixWorld);
            box.union(tmpBox);
          }
        }
      });
      if (box.isEmpty()) {
        box.setFromObject(rootObj);
      }
      return box;
    }

    function checkIfModelUpsideDown(rootObj, box) {
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      if (size.y <= 0.0001) return false;

      const loCut = box.min.y + size.y * 0.22;
      const hiCut = box.max.y - size.y * 0.22;
      const v = new THREE.Vector3();
      let loSum = 0, loCnt = 0, hiSum = 0, hiCnt = 0;

      rootObj.traverse((child) => {
        if (!child.isMesh || !child.geometry || !child.geometry.attributes || !child.geometry.attributes.position) return;
        const pos = child.geometry.attributes.position;
        const step = Math.max(1, Math.floor(pos.count / 1200));
        for (let i = 0; i < pos.count; i += step) {
          v.fromBufferAttribute(pos, i).applyMatrix4(child.matrixWorld);
          const r = Math.hypot(v.x - center.x, v.z - center.z);
          if (v.y <= loCut) { loSum += r; loCnt++; }
          if (v.y >= hiCut) { hiSum += r; hiCnt++; }
        }
      });
      if (loCnt === 0 || hiCnt === 0) return false;
      const loAvg = loSum / loCnt;
      const hiAvg = hiSum / hiCnt;
      // Spinning top has a narrow pointy tip at the bottom and wider body/ring near the top
      return loAvg > hiAvg * 1.18;
    }

    function detectGlbSpinAxis(rootObj) {
      rootObj.updateMatrixWorld(true);
      const localSize = new THREE.Vector3();
      const col0 = new THREE.Vector3();
      const col1 = new THREE.Vector3();
      const col2 = new THREE.Vector3();

      // Method 1 (Exact 0.00° precision): Find the largest circular disk/body mesh
      // and extract its world-transformed symmetry axis (handles Sketchfab tilted root matrices like gasing.glb!)
      let bestDiskDiag = -1;
      let bestDiskAxis = null;
      rootObj.traverse((child) => {
        if (!child.isMesh || !child.geometry) return;
        if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
        const bb = child.geometry.boundingBox;
        if (!bb || bb.isEmpty()) return;
        bb.getSize(localSize);
        const me = child.matrixWorld.elements;
        col0.set(me[0], me[1], me[2]);
        col1.set(me[4], me[5], me[6]);
        col2.set(me[8], me[9], me[10]);
        const wx = localSize.x * col0.length();
        const wy = localSize.y * col1.length();
        const wz = localSize.z * col2.length();
        const exts = [wx, wy, wz];
        const sorted = exts.slice().sort((a, b) => a - b);
        if (sorted[2] <= 0.00001) return;
        // Circular disk/top body: two large nearly-equal horizontal axes and one shorter spin axis
        if (sorted[1] / sorted[2] >= 0.80 && sorted[0] / sorted[2] <= 0.85) {
          const diag = Math.hypot(sorted[1], sorted[2]);
          if (diag > bestDiskDiag) {
            bestDiskDiag = diag;
            const minIdx = (wx <= wy && wx <= wz) ? 0 : (wy <= wz ? 1 : 2);
            const axisCol = minIdx === 0 ? col0 : (minIdx === 1 ? col1 : col2);
            if (axisCol.lengthSq() > 1e-10) {
              bestDiskAxis = axisCol.clone().normalize();
            }
          }
        }
      });
      if (bestDiskAxis) return bestDiskAxis;

      // Method 2 (3D PCA fallback for models with arbitrary tilt baked directly into vertices)
      const pts = [];
      const v = new THREE.Vector3();
      let mx = 0, my = 0, mz = 0;
      rootObj.traverse((child) => {
        if (!child.isMesh || !child.geometry || !child.geometry.attributes || !child.geometry.attributes.position) return;
        const pos = child.geometry.attributes.position;
        const step = Math.max(1, Math.floor(pos.count / 900));
        for (let i = 0; i < pos.count; i += step) {
          v.fromBufferAttribute(pos, i).applyMatrix4(child.matrixWorld);
          pts.push(v.x, v.y, v.z);
          mx += v.x; my += v.y; mz += v.z;
        }
      });
      const nPts = pts.length / 3;
      if (nPts >= 12) {
        mx /= nPts; my /= nPts; mz /= nPts;
        let c00 = 0, c01 = 0, c02 = 0, c11 = 0, c12 = 0, c22 = 0;
        for (let i = 0; i < pts.length; i += 3) {
          const dx = pts[i] - mx, dy = pts[i + 1] - my, dz = pts[i + 2] - mz;
          c00 += dx * dx; c01 += dx * dy; c02 += dx * dz;
          c11 += dy * dy; c12 += dy * dz; c22 += dz * dz;
        }
        const M = [
          [c00 / nPts, c01 / nPts, c02 / nPts],
          [c01 / nPts, c11 / nPts, c12 / nPts],
          [c02 / nPts, c12 / nPts, c22 / nPts]
        ];
        const V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
        for (let iter = 0; iter < 24; iter++) {
          let p = 0, q = 1, maxOff = Math.abs(M[0][1]);
          if (Math.abs(M[0][2]) > maxOff) { p = 0; q = 2; maxOff = Math.abs(M[0][2]); }
          if (Math.abs(M[1][2]) > maxOff) { p = 1; q = 2; maxOff = Math.abs(M[1][2]); }
          if (maxOff < 1e-10) break;
          const phi = (M[q][q] - M[p][p]) / (2 * M[p][q]);
          const t = (phi < 0 ? -1 : 1) / (Math.abs(phi) + Math.sqrt(phi * phi + 1));
          const c = 1 / Math.sqrt(1 + t * t);
          const s = t * c;
          const tau = s / (1 + c);
          const h = t * M[p][q];
          M[p][p] -= h; M[q][q] += h; M[p][q] = M[q][p] = 0;
          for (let r = 0; r < 3; r++) {
            if (r !== p && r !== q) {
              const g = M[r][p], h2 = M[r][q];
              M[r][p] = M[p][r] = g - s * (h2 + g * tau);
              M[r][q] = M[q][r] = h2 + s * (g - h2 * tau);
            }
          }
          for (let r = 0; r < 3; r++) {
            const g = V[r][p], h2 = V[r][q];
            V[r][p] = g - s * (h2 + g * tau);
            V[r][q] = h2 + s * (g - h2 * tau);
          }
        }
        const eigs = [
          { val: M[0][0], vec: new THREE.Vector3(V[0][0], V[1][0], V[2][0]).normalize() },
          { val: M[1][1], vec: new THREE.Vector3(V[0][1], V[1][1], V[2][1]).normalize() },
          { val: M[2][2], vec: new THREE.Vector3(V[0][2], V[1][2], V[2][2]).normalize() }
        ].sort((a, b) => a.val - b.val);
        if (eigs[1].val > 1e-9 && eigs[0].val < eigs[1].val * 0.85) {
          return eigs[0].vec;
        }
      }
      return null;
    }

    function normalizeGlbModel(rawScene, targetRadius, centerBottomY = true, autoOrientSpinAxis = true, ensureTipDown = false) {
      // 1. Strip any embedded cameras/lights exported inside Sketchfab GLB files
      const toRemove = [];
      rawScene.traverse((child) => {
        if (child.isLight || child.isCamera) toRemove.push(child);
      });
      for (const rem of toRemove) {
        if (rem.parent) rem.parent.remove(rem);
      }

      const wrapper = new THREE.Group();
      const orientGroup = new THREE.Group();
      orientGroup.add(rawScene);
      wrapper.add(orientGroup);

      // 2. Auto-detect exact 3D spin/symmetry axis (fixes Z-up, X-up, AND arbitrarily tilted Sketchfab exports!)
      let box = computeMeshBox3(orientGroup);
      const size = new THREE.Vector3();
      box.getSize(size);

      if (autoOrientSpinAxis && size.x > 0 && size.y > 0 && size.z > 0) {
        const detectedAxis = detectGlbSpinAxis(orientGroup);
        if (detectedAxis) {
          const upVec = new THREE.Vector3(0, 1, 0);
          const d = detectedAxis.dot(upVec);
          if (d < -0.99999) {
            orientGroup.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
          } else if (d < 0.99999) {
            orientGroup.quaternion.setFromUnitVectors(detectedAxis, upVec);
          }
        } else {
          const pairXZ = Math.min(size.x, size.z) / Math.max(size.x, size.z) + 0.04; // Y is spin axis
          const pairXY = Math.min(size.x, size.y) / Math.max(size.x, size.y);        // Z is spin axis
          const pairYZ = Math.min(size.y, size.z) / Math.max(size.y, size.z);        // X is spin axis

          if (pairXY >= pairXZ && pairXY >= pairYZ) {
            orientGroup.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
          } else if (pairYZ >= pairXZ && pairYZ >= pairXY) {
            orientGroup.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
          }
        }
        box = computeMeshBox3(orientGroup);

        // 3. For spinning tops, ensure narrow pointy tip points DOWN (-Y) onto the arena floor
        if (ensureTipDown && checkIfModelUpsideDown(orientGroup, box)) {
          const qFlip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
          orientGroup.quaternion.premultiply(qFlip);
          box = computeMeshBox3(orientGroup);
        }
        box.getSize(size);
      }

      // 4. Uniform scale so horizontal collision radius matches targetRadius accurately
      const horizRadius = Math.max(size.x, size.z) * 0.5;
      const scale = horizRadius > 0.0001 ? (targetRadius / horizRadius) : 1.0;
      orientGroup.scale.setScalar(scale);

      // 5. Center precisely on vertical spin axis (X=0, Z=0) and seat tip cleanly at Y=0
      const box2 = computeMeshBox3(orientGroup);
      const center2 = new THREE.Vector3();
      box2.getCenter(center2);

      orientGroup.position.x -= center2.x;
      orientGroup.position.z -= center2.z;
      if (centerBottomY) {
        orientGroup.position.y -= box2.min.y;
      } else {
        orientGroup.position.y -= center2.y;
      }

      rawScene.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach((m) => {
              if ('envMapIntensity' in m) m.envMapIntensity = 1.1;
            });
          }
        }
      });

      return wrapper;
    }

    function mountArenaMesh() {
      while (arenaRoot.children.length > 0) {
        arenaRoot.remove(arenaRoot.children[0]);
      }
      if (glbTemplates.arenaCustom) {
        const clone = glbTemplates.arenaCustom.clone(true);
        arenaRoot.add(clone);
      } else {
        arenaRoot.add(buildProceduralArena());
      }
      updateBoundaryRingVisual();
    }

    function refreshAllPlayerMeshes() {
      for (const p of state.players) {
        rebuildPlayerVisualMesh(p);
      }
    }

    const gltfLoader = typeof THREE.GLTFLoader === 'function' ? new THREE.GLTFLoader() : null;

    function loadGlbFromUrl(url) {
      return new Promise((resolve, reject) => {
        if (!gltfLoader) return reject(new Error('GLTFLoader unavailable'));
        gltfLoader.load(url, (gltf) => resolve(gltf.scene), undefined, (err) => reject(err));
      });
    }

    function loadGlbFromFile(file) {
      return new Promise((resolve, reject) => {
        if (!gltfLoader) return reject(new Error('GLTFLoader unavailable'));
        const reader = new FileReader();
        reader.onload = (ev) => {
          try {
            gltfLoader.parse(ev.target.result, '', (gltf) => resolve(gltf.scene), (err) => reject(err));
          } catch (e) { reject(e); }
        };
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
      });
    }

    async function loadLocalGlbAssets() {
      const arenaBadge = document.getElementById('arenaAssetStatus');
      const gasingBadge = document.getElementById('gasingAssetStatus');

      // 1. Arena GLB: app/src/main/assets/gangsing/arena.glb
      try {
        const arenaScene = await loadGlbFromUrl(ASSET_BASE + 'gangsing/arena.glb');
        glbTemplates.arenaCustom = normalizeGlbModel(arenaScene, ARENA_WORLD_RADIUS * 1.16, true, true, false);
        arenaBadge.textContent = 'GLB Aktif ✓';
        arenaBadge.className = 'badge-ok';
      } catch (_) {
        glbTemplates.arenaCustom = null;
        arenaBadge.textContent = '3D Default';
        arenaBadge.className = 'badge-fb';
      }
      mountArenaMesh();

      // 2. Gasing GLBs mapped to point tiers:
      //    Tier 0 (0-999): gasing.glb | Tier 1 (1000-4999): gasing2.glb | Tier 2 (5000+): gasing3.glb
      const tierFiles = ['gangsing/gasing.glb', 'gangsing/gasing2.glb', 'gangsing/gasing3.glb'];
      glbTemplates.gasingTiers = [null, null, null];
      glbTemplates.gasingCustomUpload = null;
      let loadedCount = 0;
      for (let i = 0; i < tierFiles.length; i++) {
        try {
          const gScene = await loadGlbFromUrl(ASSET_BASE + tierFiles[i]);
          glbTemplates.gasingTiers[i] = normalizeGlbModel(gScene, 1.0, true, true, true);
          loadedCount++;
        } catch (_) {}
      }
      if (loadedCount > 0) {
        gasingBadge.textContent = `GLB Tier (${loadedCount}/3) ✓`;
        gasingBadge.className = 'badge-ok';
      } else {
        gasingBadge.textContent = '3D Default';
        gasingBadge.className = 'badge-fb';
      }
      refreshAllPlayerMeshes();
    }

    // =========================================================================
    // 6. PLAYER AVATAR BADGE (CRISP 3D SPRITE ABOVE EACH SPINNING TOP)
    // =========================================================================
    const avatarImageCache = new Map();

    function getFallbackAvatarUrl(name) {
      const initial = encodeURIComponent((name || 'G').charAt(0).toUpperCase());
      return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" rx="48" fill="%231e293b"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="%2338bdf8" font-family="Arial" font-size="44" font-weight="bold">${initial}</text></svg>`;
    }

    function drawPlayerBadgeCanvas(p) {
      const c = p.badgeCanvas;
      const g = c.getContext('2d');
      const w = c.width, h = c.height;
      g.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = 66;
      const r = 46;
      const hexStr = '#' + p.colorHex.toString(16).padStart(6, '0');

      // Outer glow ring
      g.save();
      g.beginPath();
      g.arc(cx, cy, r + 6, 0, Math.PI * 2);
      g.fillStyle = p.zeroSince ? 'rgba(239, 68, 68, 0.85)' : hexStr;
      g.shadowColor = p.zeroSince ? '#ef4444' : hexStr;
      g.shadowBlur = 14;
      g.fill();
      g.restore();

      // Circular avatar clip
      g.save();
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = '#0f172a';
      g.fillRect(cx - r, cy - r, r * 2, r * 2);
      if (p.avatarImg && p.avatarImg.complete && p.avatarImg.naturalWidth > 0) {
        g.drawImage(p.avatarImg, cx - r, cy - r, r * 2, r * 2);
      } else {
        g.fillStyle = '#38bdf8';
        g.font = 'bold 46px Arial';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText((p.name || '?').charAt(0).toUpperCase(), cx, cy + 2);
      }
      g.restore();

      // Points pill under avatar
      const ptsText = p.points >= 1000 ? (p.points / 1000).toFixed(1) + 'K' : String(Math.max(0, Math.round(p.points)));
      let label;
      if (p.zeroSince) {
        const remSec = Math.max(1, Math.ceil((ZERO_POINT_ELIMINATION_MS - (performance.now() - p.zeroSince)) / 1000));
        label = `💀 ${remSec}s`;
      } else {
        const buffIcon = p.buffType === 'seruduk' ? '⚡' :
                         p.buffType === 'acak' ? '🌪️' :
                         (p.points > 0 && p.points < 50) ? '⚠️' : '';
        label = (buffIcon ? buffIcon + ' ' : '') + ptsText;
      }

      g.font = '900 28px Arial';
      const tw = g.measureText(label).width;
      const pw = Math.max(76, tw + 24);
      const px = cx - pw / 2;
      const py = 114;
      const ph = 34;

      const isLowPts = !p.zeroSince && p.points > 0 && p.points < 50;
      g.fillStyle = p.zeroSince ? 'rgba(185, 28, 28, 0.94)' : (isLowPts ? 'rgba(120, 53, 15, 0.94)' : 'rgba(8, 12, 24, 0.92)');
      g.strokeStyle = p.zeroSince ? '#fca5a5' : (isLowPts ? '#fbbf24' : hexStr);
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(px, py, pw, ph, 12);
      g.fill();
      g.stroke();

      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(label, cx, py + ph / 2 + 1);

      if (p.badgeTexture) p.badgeTexture.needsUpdate = true;
      p.badgeDirty = false;
      p.lastBadgeDrawAt = performance.now();
    }

    function scheduleBadgeRedraw(p) {
      if (!p) return;
      p.badgeDirty = true;
    }

    function flushDirtyBadges(now) {
      let updated = 0;
      for (let i = 0; i < state.players.length; i++) {
        const p = state.players[i];
        if (!p.badgeDirty) continue;
        if (now - (p.lastBadgeDrawAt || 0) < 150) continue;
        drawPlayerBadgeCanvas(p);
        updated++;
        if (updated >= 2) break;
      }
    }

    function getGangsingProxyBase() {
      try {
        const params = new URLSearchParams(window.location.search);
        const isLocal = window.location.protocol === 'file:' || window.location.hostname === 'appassets.androidplatform.net';
        return (params.get('server') || (isLocal ? atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=') : window.location.origin)).replace(/\/+$/, '');
      } catch (_) {
        return atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=');
      }
    }

    function loadAvatarForPlayer(p, url) {
      const targetUrl = url || getFallbackAvatarUrl(p.name);
      if (avatarImageCache.has(targetUrl)) {
        p.avatarImg = avatarImageCache.get(targetUrl);
        drawPlayerBadgeCanvas(p);
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      let triedProxy = targetUrl.includes('/api/proxy-image');
      img.onload = () => {
        avatarImageCache.set(targetUrl, img);
        p.avatarImg = img;
        drawPlayerBadgeCanvas(p);
      };
      img.onerror = () => {
        // TikTok CDN omits CORS headers which blocks WebGL texImage2D; retry via CORS-enabled server proxy first!
        if (!triedProxy && /^https?:\/\//i.test(targetUrl)) {
          triedProxy = true;
          img.crossOrigin = 'anonymous';
          img.src = `${getGangsingProxyBase()}/api/proxy-image?url=${encodeURIComponent(targetUrl)}`;
          return;
        }
        const fallback = getFallbackAvatarUrl(p.name);
        if (targetUrl !== fallback) {
          loadAvatarForPlayer(p, fallback);
        }
      };
      img.src = targetUrl;
    }

    // =========================================================================
    // 7. 3D ARENA BOWL GEOMETRY & PHYSICS HELPERS
    // =========================================================================
    function getArenaInnerRadius() {
      return ARENA_WORLD_RADIUS * hostSettings.arenaInnerRatio;
    }

    function getBowlY(x, z) {
      const rBound = getArenaInnerRadius();
      const dist = Math.hypot(x, z);
      const t = Math.min(1.08, dist / Math.max(1, rBound));
      return hostSettings.bowlDepth * t * t;
    }

    function computeBaseRadiusForPoints(pts) {
      const p = Math.max(0, pts);
      // Scales smoothly from 0.95 up to 1.88 world units based on points
      return Math.min(1.88, 0.95 + Math.pow(p / 100, 0.42) * 0.28);
    }

    function computeCrowdScale() {
      const active = state.players;
      if (active.length <= 2) return 1.0;
      const rInner = getArenaInnerRadius();
      const arenaArea = Math.PI * rInner * rInner;
      let totalBaseArea = 0;
      for (const p of active) {
        const br = computeBaseRadiusForPoints(p.points);
        totalBaseArea += Math.PI * br * br;
      }
      if (totalBaseArea <= 0.001) return 1.0;
      const maxAllowed = arenaArea * TARGET_ARENA_OCCUPANCY;
      if (totalBaseArea <= maxAllowed) return 1.0;
      return Math.max(MIN_CROWD_SCALE, Math.sqrt(maxAllowed / totalBaseArea));
    }

    function findSpaciousSpawnPoint(radius) {
      const maxR = Math.max(1.2, getArenaInnerRadius() - radius - 0.55);
      let bestX = 0, bestZ = 0, bestClearance = -999;
      for (let i = 0; i < 28; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * maxR;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        let minClear = 999;
        for (const p of state.players) {
          const c = Math.hypot(x - p.x, z - p.z) - (radius + p.radius);
          if (c < minClear) minClear = c;
        }
        if (minClear > bestClearance) {
          bestClearance = minClear;
          bestX = x;
          bestZ = z;
        }
      }
      return { x: bestX, z: bestZ };
    }

    // =========================================================================
    // 8. PLAYER CREATION, VISUAL BUILDING & ELIMINATION
    // =========================================================================
    function getGasingTierForPoints(pts) {
      const val = Math.max(0, Number(pts) || 0);
      if (val >= 5000) return 2;
      if (val >= 1000) return 1;
      return 0;
    }

    function getTemplateForTier(tier) {
      if (glbTemplates.gasingCustomUpload) return glbTemplates.gasingCustomUpload;
      const tiers = glbTemplates.gasingTiers || [];
      if (tiers[tier]) return tiers[tier];
      for (let i = tier - 1; i >= 0; i--) {
        if (tiers[i]) return tiers[i];
      }
      for (let i = 0; i < tiers.length; i++) {
        if (tiers[i]) return tiers[i];
      }
      return null;
    }

    function rebuildPlayerVisualMesh(p) {
      if (p.spinGroup) {
        while (p.spinGroup.children.length > 0) {
          p.spinGroup.remove(p.spinGroup.children[0]);
        }
        const tier = getGasingTierForPoints(p.points);
        p.modelTier = tier;
        const tpl = getTemplateForTier(tier);
        const bodyMesh = tpl ? tpl.clone(true) : buildProceduralGasing(p.colorHex);
        p.spinGroup.add(bodyMesh);
      }
    }

    function syncPlayerModelTier(p, withUpgradeFx = true) {
      if (!p) return;
      const newTier = getGasingTierForPoints(p.points);
      if (p.modelTier === newTier) return;
      const prevTier = typeof p.modelTier === 'number' ? p.modelTier : 0;
      rebuildPlayerVisualMesh(p);
      if (withUpgradeFx && newTier > prevTier) {
        const fxCol = newTier === 2 ? 0xfacc15 : 0x38bdf8;
        const fxCss = newTier === 2 ? '#facc15' : '#38bdf8';
        spawnShockwave(p.x, p.z, fxCol, 3.2, 0.46);
        spawnSparks(p.x, getBowlY(p.x, p.z) + 0.85, p.z, fxCol, 16, 8);
        addFloatingText(p.x, p.z, newTier === 2 ? '⚡ TIER 3 MAX!' : '✨ TIER 2 UP!', fxCss, 16);
      }
    }

    function spawnOrGetPlayer(userId, name, avatarUrl, extraPoints = 0) {
      const key = String(userId || name || ('u_' + Date.now())).toLowerCase();
      let p = state.playerMap.get(key);
      if (p) {
        if (name) p.name = name;
        if (avatarUrl && avatarUrl !== p.avatarUrl) {
          p.avatarUrl = avatarUrl;
          loadAvatarForPlayer(p, avatarUrl);
        }
        if (extraPoints > 0) {
          addPlayerPoints(p, extraPoints);
        }
        return p;
      }

      // Enforce MAX_PLAYERS by replacing lowest-point player if full
      if (state.players.length >= MAX_PLAYERS) {
        let lowest = state.players[0];
        for (const cand of state.players) {
          if (cand.points < lowest.points) lowest = cand;
        }
        if (lowest) removePlayer(lowest, false);
      }

      const colorHex = PLAYER_PALETTE[state.nextColorIdx % PLAYER_PALETTE.length];
      state.nextColorIdx++;

      const startPts = Math.max(10, Number(hostSettings.startPoints) || 100) + Math.max(0, extraPoints);
      const initRadius = computeBaseRadiusForPoints(startPts) * state.crowdScale;
      const pos = findSpaciousSpawnPoint(initRadius);

      // Root group (positioned on bowl surface + drop height)
      const rootGroup = new THREE.Group();
      // Tilt group (handles bowl slope alignment & impact wobble precession)
      const tiltGroup = new THREE.Group();
      // Spin group (spins rapidly around local Y axis)
      const spinGroup = new THREE.Group();
      // High-speed curved spinning blades around the top's circular perimeter
      const bladeFx = createSpinningBladesGroup(colorHex);

      tiltGroup.add(spinGroup);
      tiltGroup.add(bladeFx.bladeGroup);
      rootGroup.add(tiltGroup);

      // Ground neon halo ring under top (shows exact collision hitbox + aura)
      const auraGeo = new THREE.RingGeometry(0.90, 1.06, 32);
      const auraMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide
      });
      const auraMesh = new THREE.Mesh(auraGeo, auraMat);
      auraMesh.rotation.x = -Math.PI / 2;
      auraMesh.position.y = 0.08;
      rootGroup.add(auraMesh);

      // Floating Avatar + Points Sprite
      const badgeCanvas = document.createElement('canvas');
      badgeCanvas.width = 160;
      badgeCanvas.height = 160;
      const badgeTexture = new THREE.CanvasTexture(badgeCanvas);
      const badgeMat = new THREE.SpriteMaterial({ map: badgeTexture, transparent: true, depthTest: false });
      const badgeSprite = new THREE.Sprite(badgeMat);
      badgeSprite.renderOrder = 10;
      rootGroup.add(badgeSprite);

      // Initial launch velocity angled smoothly inward across the parabolic bowl (prevents instant wall-orbit pinning)
      const initPreset = SPEED_PRESETS[hostSettings.speedPreset] || SPEED_PRESETS.fast;
      const toCenterAng = Math.atan2(-pos.z, -pos.x);
      const launchDir = Math.random() < 0.5 ? 1 : -1;
      const ang = toCenterAng + launchDir * (0.42 + Math.random() * 0.55);
      const speed = (4.2 + Math.random() * 2.4) * initPreset.moveMul;

      p = {
        id: key,
        name: name || 'Pemain',
        avatarUrl: avatarUrl || '',
        avatarImg: null,
        colorHex,
        variantIdx: state.nextColorIdx,
        points: startPts,
        lastRenderedPoints: -1,
        radius: initRadius,
        targetRadius: initRadius,
        mass: 1.0,
        x: pos.x,
        z: pos.z,
        vx: Math.cos(ang) * speed,
        vz: Math.sin(ang) * speed,
        dropY: 5.5,
        vyDrop: 0,
        spinAngle: Math.random() * Math.PI * 2,
        bladeAngle: Math.random() * Math.PI * 2,
        blurAngle: Math.random() * Math.PI * 2,
        vortexAngle: Math.random() * Math.PI * 2,
        rpm: 18 + Math.random() * 6,
        wobbleAmp: 0.0,
        wobblePhase: Math.random() * Math.PI * 2,
        bankTiltX: 0.0,
        bankTiltZ: 0.0,
        rimSparkCooldown: 0,
        movePattern: 'center_dive',
        patternUntil: performance.now() + 1800 + Math.random() * 2200,
        orbitDir: launchDir,
        flowerPhase: 0,
        navTargetX: (Math.random() - 0.5) * 2.4,
        navTargetZ: (Math.random() - 0.5) * 2.4,
        smoothNavX: pos.x,
        smoothNavZ: pos.z,
        badgeDirty: false,
        lastBadgeDrawAt: 0,
        fallProgress: 0.0,
        fallDir: Math.random() * Math.PI * 2,
        lastZeroSecShown: -1,
        hitFlash: 0,
        zeroSince: 0,
        buffType: null,
        buffUntil: 0,
        buffDamage: 0,
        buffTickAt: 0,
        buffTarget: null,
        lastHitMap: new Map(),
        rootGroup,
        tiltGroup,
        spinGroup,
        bladeGroup: bladeFx.bladeGroup,
        bladeBodyMat: bladeFx.bodyMat,
        bladeGhostMat: bladeFx.ghostMat,
        bladeEdgeMat: bladeFx.edgeMat,
        bladeTrailMat: bladeFx.trailMat,
        blurMesh: bladeFx.blurMesh,
        blurMat: bladeFx.blurMat,
        vortexMesh: bladeFx.vortexMesh,
        vortexMat: bladeFx.vortexMat,
        heavyBladeMeshes: bladeFx.heavyBladeMeshes,
        auraMesh,
        auraMat,
        badgeCanvas,
        badgeTexture,
        badgeSprite
      };

      rebuildPlayerVisualMesh(p);
      drawPlayerBadgeCanvas(p);
      loadAvatarForPlayer(p, avatarUrl);

      topsRoot.add(rootGroup);
      state.players.push(p);
      state.playerMap.set(key, p);

      spawnShockwave(pos.x, pos.z, colorHex, 2.2, 0.35);
      updateHudStats();
      return p;
    }

    function addPlayerPoints(p, amount) {
      if (!p || amount <= 0) return;
      p.points += amount;
      if (p.points > 0) {
        p.zeroSince = 0;
        p.lastZeroSecShown = -1;
      }
      p.rpm = Math.min(32, p.rpm + 1.2);
      syncPlayerModelTier(p, true);
      drawPlayerBadgeCanvas(p);
    }

    function damagePlayer(target, dmg, attacker = null, knockVx = 0, knockVz = 0, floatColor = null) {
      if (!target || dmg <= 0) return;
      const actual = Math.max(1, Math.round(dmg));
      target.points = Math.max(0, target.points - actual);
      target.hitFlash = 1.0;

      // Gyroscopic stability:
      // - >= 50 pts: high-RPM centrifugal rigidity resists knock wobble
      // - < 50 pts: low-RPM top loses balance & wobbles strongly on impact
      // - 0 pts: stops spinning and collapses off-axis onto its side
      const preset = SPEED_PRESETS[hostSettings.speedPreset] || SPEED_PRESETS.fast;
      if (target.points <= 0) {
        if (!target.zeroSince) {
          target.zeroSince = performance.now();
          target.fallDir = target.wobblePhase;
          target.lastZeroSecShown = 10;
        }
        target.wobbleAmp = Math.min(0.62, Math.max(0.32, target.wobbleAmp + 0.16));
      } else if (target.points < 50) {
        target.wobbleAmp = Math.min(0.56, Math.max(0.20, target.wobbleAmp + 0.09));
      } else {
        const spinNorm = preset.spinMul * 0.5;
        const tinyBump = 0.022 / Math.max(1.0, spinNorm * spinNorm);
        target.wobbleAmp = Math.min(0.045, target.wobbleAmp + tinyBump);
      }
      target.vx += knockVx;
      target.vz += knockVz;

      if (attacker && attacker !== target && actual >= 5) {
        attacker.points += Math.max(1, Math.round(actual * 0.25));
        syncPlayerModelTier(attacker, true);
        scheduleBadgeRedraw(attacker);
      }

      if (floatColor && actual >= 3) {
        addFloatingText(target.x, target.z, `-${actual}`, floatColor, actual >= 100 ? 17 : 14);
      }

      syncPlayerModelTier(target, false);
      scheduleBadgeRedraw(target);
    }

    function removePlayer(p, showKoToast = true) {
      const idx = state.players.indexOf(p);
      if (idx !== -1) state.players.splice(idx, 1);
      state.playerMap.delete(p.id);
      if (p.rootGroup && p.rootGroup.parent) {
        p.rootGroup.parent.remove(p.rootGroup);
      }
      if (p.badgeTexture) p.badgeTexture.dispose();
      if (p.bladeBodyMat) p.bladeBodyMat.dispose();
      if (p.bladeGhostMat) p.bladeGhostMat.dispose();
      if (p.bladeEdgeMat) p.bladeEdgeMat.dispose();
      if (p.bladeTrailMat) p.bladeTrailMat.dispose();
      if (p.blurMat) p.blurMat.dispose();
      if (p.vortexMat) p.vortexMat.dispose();
      if (p.auraMat) p.auraMat.dispose();
      if (showKoToast) {
        state.eliminatedIds.add(p.id);
        createGiftExplosion(p.x, p.z, '#f43f5e', 20);
        addFloatingText(p.x, p.z, 'KO!', '#fb7185', 20);
        state.rocketExplosions.push({
          x: p.x, z: p.z, y: getBowlY(p.x, p.z) + 0.6,
          life: 24, maxLife: 24, maxRadius: 42
        });
        playSfx('ko');
        showToast(`💥 ${p.name} terlempar keluar arena!`, p.avatarUrl, 'ko');
      }
      updateHudStats();
    }

    // =========================================================================
    // 9. GEARWARS-IDENTICAL VFX SYSTEM (PROJECTED ONTO 3D ARENA & TOPS)
    // =========================================================================
    function hexNumToCss(num) {
      if (typeof num === 'string') return num;
      return '#' + (Number(num) || 0xffffff).toString(16).padStart(6, '0');
    }

    function addFloatingText(wx, wz, text, color = '#ffffff', size = 15) {
      state.floatingTexts.push({
        x: wx + (Math.random() - 0.5) * 0.6,
        z: wz + (Math.random() - 0.5) * 0.6,
        y: getBowlY(wx, wz) + 1.8,
        vy: 0.085,
        text,
        color,
        size,
        life: 36,
        maxLife: 36
      });
      if (state.floatingTexts.length > 34) {
        state.floatingTexts.splice(0, state.floatingTexts.length - 34);
      }
    }

    function spawnSparks(wx, wy, wz, colorVal, count = 10, speed = 7) {
      const col = hexNumToCss(colorVal);
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (speed * 0.032) * (0.45 + Math.random() * 0.85);
        state.particlesArray.push({
          x: wx,
          y: wy,
          z: wz,
          vx: Math.cos(ang) * spd,
          vy: 0.12 + Math.random() * 0.22,
          vz: Math.sin(ang) * spd,
          radius: 2.2 + Math.random() * 2.8,
          color: i % 3 === 0 ? '#ffffff' : col,
          alpha: 1,
          decay: 0.028 + Math.random() * 0.022
        });
      }
      if (state.particlesArray.length > 180) {
        state.particlesArray.splice(0, state.particlesArray.length - 180);
      }
    }

    function createGiftExplosion(wx, wz, colorVal, count = 14) {
      const col = hexNumToCss(colorVal);
      const y0 = getBowlY(wx, wz) + 0.55;
      const palette = ['#ffffff', '#fde047', col];
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 / count) * i + Math.random() * 0.3;
        const spd = 0.09 + Math.random() * 0.22;
        state.particlesArray.push({
          x: wx, y: y0, z: wz,
          vx: Math.cos(ang) * spd,
          vy: 0.14 + Math.random() * 0.24,
          vz: Math.sin(ang) * spd,
          radius: 2.4 + Math.random() * 3.0,
          color: palette[i % palette.length],
          alpha: 1,
          decay: 0.026 + Math.random() * 0.02
        });
      }
      if (state.particlesArray.length > 180) {
        state.particlesArray.splice(0, state.particlesArray.length - 180);
      }
    }

    function spawnShockwave(wx, wz, colorVal, maxWorldRadius = 3.5, durationSec = 0.45) {
      const col = hexNumToCss(colorVal);
      state.shotImpacts.push({
        x: wx,
        z: wz,
        y: getBowlY(wx, wz) + 0.35,
        color: col,
        maxRingR: Math.max(18, maxWorldRadius * 14),
        isHeavy: maxWorldRadius >= 3.0,
        isMuzzle: false,
        life: Math.max(10, Math.round(durationSec * 45)),
        maxLife: Math.max(10, Math.round(durationSec * 45)),
        sparks: []
      });
    }

    function spawnShotImpact(wx, wz, colorCss, isHeavy = false, isMuzzle = false) {
      const spCount = isMuzzle ? 5 : (isHeavy ? 12 : 8);
      const sparks = [];
      for (let i = 0; i < spCount; i++) {
        const a = (Math.PI * 2 / spCount) * i + (Math.random() - 0.5) * 0.4;
        const spd = (isMuzzle ? 0.09 : (isHeavy ? 0.24 : 0.16)) * (0.6 + Math.random() * 0.7);
        sparks.push({
          x: wx, z: wz,
          vx: Math.cos(a) * spd,
          vz: Math.sin(a) * spd,
          size: isHeavy ? 3.2 : 2.3,
          color: i % 2 === 0 ? '#ffffff' : colorCss
        });
      }
      const maxLife = isMuzzle ? 9 : (isHeavy ? 18 : 13);
      state.shotImpacts.push({
        x: wx, z: wz, y: getBowlY(wx, wz) + 0.75,
        color: colorCss,
        maxRingR: isMuzzle ? 16 : (isHeavy ? 36 : 24),
        isHeavy, isMuzzle,
        life: maxLife, maxLife,
        sparks
      });
    }

    // Fractal 3D branching lightning path (direct port from gearwars.html)
    function buildFractalLightningPath3D(x0, y0, z0, x1, y1, z1, disp, depth) {
      let pts = [{ x: x0, y: y0, z: z0 }, { x: x1, y: y1, z: z1 }];
      let d = disp;
      for (let iter = 0; iter < depth; iter++) {
        const next = [pts[0]];
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          const mx = (a.x + b.x) * 0.5 + (Math.random() - 0.5) * d;
          const my = (a.y + b.y) * 0.5 + (Math.random() - 0.5) * d * 0.35;
          const mz = (a.z + b.z) * 0.5 + (Math.random() - 0.5) * d;
          next.push({ x: mx, y: my, z: mz }, b);
        }
        pts = next;
        d *= 0.54;
      }
      return pts;
    }

    function createRealisticLightningBolt(endX, endZ, startHeight = 16.5, palette = null) {
      const endY = getBowlY(endX, endZ) + 0.55;
      const startX = endX + (Math.random() - 0.5) * 4.2;
      const startZ = endZ - 2.2 + (Math.random() - 0.5) * 2.5;
      const mainPoints = buildFractalLightningPath3D(startX, startHeight, startZ, endX, endY, endZ, 1.85, 4);
      const branches = [];
      const branchCount = 3 + Math.floor(Math.random() * 3);
      const totalPts = mainPoints.length;

      for (let b = 0; b < branchCount; b++) {
        const idx = Math.floor(totalPts * (0.18 + Math.random() * 0.58));
        const origin = mainPoints[Math.max(1, Math.min(totalPts - 2, idx))];
        const side = (b % 2 === 0 ? 1 : -1);
        const bAngle = Math.random() * Math.PI * 2;
        const bLen = 1.8 + Math.random() * 2.8;
        const bEndX = origin.x + Math.cos(bAngle) * bLen * side;
        const bEndZ = origin.z + Math.sin(bAngle) * bLen;
        const bEndY = Math.max(endY + 0.4, origin.y - (2.2 + Math.random() * 3.4));
        const branchPts = buildFractalLightningPath3D(origin.x, origin.y, origin.z, bEndX, bEndY, bEndZ, 0.85, 3);
        branches.push({ points: branchPts, level: 1 });

        if (Math.random() < 0.55 && branchPts.length > 3) {
          const subOrigin = branchPts[Math.floor(branchPts.length * 0.48)];
          const sLen = 1.0 + Math.random() * 1.6;
          const sAng = bAngle + (Math.random() > 0.5 ? 0.7 : -0.7);
          const sEndX = subOrigin.x + Math.cos(sAng) * sLen;
          const sEndZ = subOrigin.z + Math.sin(sAng) * sLen;
          const sEndY = Math.max(endY + 0.3, subOrigin.y - (1.0 + Math.random() * 1.8));
          branches.push({
            points: buildFractalLightningPath3D(subOrigin.x, subOrigin.y, subOrigin.z, sEndX, sEndY, sEndZ, 0.45, 2),
            level: 2
          });
        }
      }

      state.screenShake = Math.max(state.screenShake, 0.24);

      return {
        points: mainPoints,
        branches,
        endX, endY, endZ,
        outerColor: (palette && palette.outer) || '#60a5fa',
        midColor: (palette && palette.mid) || '#38bdf8',
        coreColor: (palette && palette.core) || '#ffffff',
        life: 16,
        maxLife: 16,
        alpha: 1
      };
    }

    function drawRocketSprite(ctx, x, y, angle, s) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      // 1. Flickering 3-layer Rocket Thruster Flame (exact Gear Wars look)
      const flicker = 0.78 + Math.random() * 0.52;
      const flameLen = (18 + Math.random() * 10) * s * flicker;
      const flameW = 5.6 * s;

      ctx.beginPath();
      ctx.moveTo(-10 * s, -flameW * 0.95);
      ctx.quadraticCurveTo(-10 * s - flameLen * 0.55, 0, -10 * s - flameLen, 0);
      ctx.quadraticCurveTo(-10 * s - flameLen * 0.55, 0, -10 * s, flameW * 0.95);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 61, 0, 0.85)';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-9.5 * s, -flameW * 0.62);
      ctx.lineTo(-9.5 * s - flameLen * 0.68, 0);
      ctx.lineTo(-9.5 * s, flameW * 0.62);
      ctx.closePath();
      ctx.fillStyle = '#ffea00';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-9.5 * s, -flameW * 0.3);
      ctx.lineTo(-9.5 * s - flameLen * 0.36, 0);
      ctx.lineTo(-9.5 * s, flameW * 0.3);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      // 2. Red Tail Fins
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

      // 3. Nozzle
      ctx.fillStyle = '#334155';
      ctx.fillRect(-10.5 * s, -3.2 * s, 3.2 * s, 6.4 * s);

      // 4. Metallic White Fuselage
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

      // 5. Red-Orange Warhead Nose
      ctx.beginPath();
      ctx.moveTo(14.2 * s, 0);
      ctx.quadraticCurveTo(10.5 * s, -3.6 * s, 5.5 * s, -4.1 * s);
      ctx.lineTo(5.5 * s, 4.1 * s);
      ctx.quadraticCurveTo(10.5 * s, 3.6 * s, 14.2 * s, 0);
      ctx.closePath();
      ctx.fillStyle = '#ff3d00';
      ctx.fill();

      // 6. Cyan Tactical Window
      ctx.beginPath();
      ctx.arc(0.5 * s, 0, 2.2 * s, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(0.8, 0.9 * s);
      ctx.stroke();

      ctx.restore();
    }

    function drawTargetLockReticle(ctx, wx, wz, worldRadius, colorCss, nowTs, tiltY, intensity = 1.0) {
      const floorY = getBowlY(wx, wz) + 0.22;
      const p = project3D(wx, floorY, wz);
      if (!p.visible) return;
      const pulse = 0.90 + 0.12 * Math.sin(nowTs * 0.018);
      const rPx = Math.max(16, (worldRadius * 24 + 8) * p.scale) * pulse;
      const rot = nowTs * 0.0045;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(1, tiltY);
      ctx.globalAlpha = Math.min(1, 0.88 * intensity);

      // Soft target glow fill
      ctx.beginPath();
      ctx.arc(0, 0, rPx, 0, Math.PI * 2);
      ctx.fillStyle = colorCss;
      ctx.globalAlpha = 0.14 * intensity;
      ctx.fill();

      // Rotating segmented tactical lock ring
      ctx.globalAlpha = 0.92 * intensity;
      ctx.strokeStyle = colorCss;
      ctx.lineWidth = Math.max(2, 2.8 * p.scale);
      for (let k = 0; k < 4; k++) {
        const a0 = rot + k * (Math.PI / 2) + 0.22;
        const a1 = rot + (k + 1) * (Math.PI / 2) - 0.22;
        ctx.beginPath();
        ctx.arc(0, 0, rPx, a0, a1);
        ctx.stroke();

        // Crosshair tick pointing inward
        const midA = rot + k * (Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(Math.cos(midA) * (rPx + 6), Math.sin(midA) * (rPx + 6));
        ctx.lineTo(Math.cos(midA) * (rPx - 5), Math.sin(midA) * (rPx - 5));
        ctx.stroke();
      }

      // Inner bright target core ring
      ctx.beginPath();
      ctx.arc(0, 0, rPx * 0.48, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.72 * intensity;
      ctx.lineWidth = Math.max(1.2, 1.5 * p.scale);
      ctx.stroke();
      ctx.restore();
    }

    function getEnemyTargets(caster, count = 1) {
      const enemies = state.players.filter((p) => p !== caster);
      if (enemies.length === 0) return [];
      // Fisher-Yates shuffle for genuinely random enemy target selection
      const pool = enemies.slice();
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = pool[i];
        pool[i] = pool[j];
        pool[j] = tmp;
      }
      const out = [];
      for (let i = 0; i < count; i++) {
        out.push(pool[i % pool.length]);
      }
      return out;
    }

    function pickRandomEnemy(caster, exclude = null) {
      const enemies = state.players.filter((p) => p !== caster && p !== exclude);
      if (enemies.length > 0) return enemies[Math.floor(Math.random() * enemies.length)];
      const fallback = state.players.filter((p) => p !== caster);
      return fallback.length > 0 ? fallback[Math.floor(Math.random() * fallback.length)] : null;
    }

    function triggerSkillEffect(caster, triggerType, damage, durationSec, count) {
      if (!caster || !triggerType || triggerType === 'none') return;
      const meta = TRIGGER_META[triggerType] || TRIGGER_META.tembak;
      const dmg = Math.max(1, Number(damage) || meta.defaultDamage || 10);
      const durMs = Math.max(1000, (Number(durationSec) || meta.defaultDurationSec || 5) * 1000);
      const cnt = Math.max(1, Math.min(24, Number(count) || meta.defaultCount || 3));

      if (triggerType === 'tembak') {
        const targets = getEnemyTargets(caster, cnt);
        if (targets.length === 0) return;
        const col = hexNumToCss(caster.colorHex);
        targets.forEach((tgt, idx) => {
          setTimeout(() => {
            if (!state.playerMap.has(caster.id)) return;
            const liveTgt = (tgt && state.playerMap.has(tgt.id)) ? tgt : pickRandomEnemy(caster);
            if (!liveTgt) return;
            const dx = liveTgt.x - caster.x;
            const dz = liveTgt.z - caster.z;
            const baseAng = Math.atan2(dz, dx) + (Math.random() - 0.5) * 0.22;
            const startX = caster.x + Math.cos(baseAng) * (caster.radius * 0.75);
            const startZ = caster.z + Math.sin(baseAng) * (caster.radius * 0.75);
            spawnShotImpact(startX, startZ, col, dmg >= 20, true);
            state.laserShots.push({
              caster,
              target: liveTgt,
              targetX: liveTgt.x,
              targetZ: liveTgt.z,
              x: startX,
              z: startZ,
              angle: baseAng,
              speed: 0.36,
              isHeavy: dmg >= 20,
              color: col,
              damage: dmg,
              age: 0,
              maxLife: 75,
              trail: [{ x: startX, z: startZ }],
              sparks: []
            });
            playSfx('shoot');
          }, idx * 95);
        });
      } else if (triggerType === 'seruduk') {
        caster.buffType = 'seruduk';
        caster.buffUntil = performance.now() + durMs;
        caster.buffDamage = dmg;
        caster.buffTickAt = 0;
        caster.buffTarget = pickRandomEnemy(caster);
        caster.rpm = Math.min(34, caster.rpm + 8);
        spawnShockwave(caster.x, caster.z, '#f97316', 3.8, 0.45);
        addFloatingText(caster.x, caster.z, '⚡ SERUDUK!', '#fb923c', 16);
        playSfx('surge');
        drawPlayerBadgeCanvas(caster);
      } else if (triggerType === 'acak') {
        caster.buffType = 'acak';
        caster.buffUntil = performance.now() + durMs;
        caster.buffDamage = dmg;
        caster.buffTickAt = 0;
        caster.buffTarget = pickRandomEnemy(caster);
        caster.rpm = Math.min(38, caster.rpm + 12);
        spawnShockwave(caster.x, caster.z, '#c084fc', 4.2, 0.45);
        addFloatingText(caster.x, caster.z, '🌪️ ACAK!', '#e879f9', 16);
        playSfx('surge');
        drawPlayerBadgeCanvas(caster);
      } else if (triggerType === 'petir') {
        const targets = getEnemyTargets(caster, cnt);
        if (targets.length === 0) return;
        targets.forEach((tgt, idx) => {
          setTimeout(() => {
            const liveTgt = (tgt && state.playerMap.has(tgt.id)) ? tgt : pickRandomEnemy(caster);
            if (!liveTgt) return;
            const lockMs = 260;
            const nowTs = performance.now();
            // Clear telegraph electric target lock before lightning slams directly onto locked target
            state.petirLocks.push({
              caster,
              target: liveTgt,
              startAt: nowTs,
              strikeAt: nowTs + lockMs,
              damage: dmg
            });
          }, idx * 240);
        });
      } else if (triggerType === 'roket') {
        const targets = getEnemyTargets(caster, cnt);
        if (targets.length === 0) return;
        targets.forEach((tgt, idx) => {
          setTimeout(() => {
            if (!state.playerMap.has(caster.id)) return;
            const liveTgt = (tgt && state.playerMap.has(tgt.id)) ? tgt : pickRandomEnemy(caster);
            if (!liveTgt) return;
            const spreadAng = (idx / Math.max(1, cnt)) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
            const startY = getBowlY(caster.x, caster.z) + 0.9;
            // Steep upward VLS launch vector (14-24 deg tilt outward so multiple rockets fan gracefully skyward)
            const tiltRad = 0.22 + Math.random() * 0.18;
            const dx0 = Math.cos(spreadAng) * Math.sin(tiltRad);
            const dy0 = Math.cos(tiltRad);
            const dz0 = Math.sin(spreadAng) * Math.sin(tiltRad);
            const tx = liveTgt.x;
            const tz = liveTgt.z;

            state.rocketsArray.push({
              caster,
              target: liveTgt,
              fallbackX: tx,
              fallbackZ: tz,
              phase: 'climb',
              flightSec: 0,
              curveSec: 0,
              climbTargetY: startY + 12.2 + Math.random() * 3.4,
              climbMinSec: 0.42 + Math.random() * 0.12,
              spreadAng,
              x: caster.x,
              y: startY,
              z: caster.z,
              dx: dx0,
              dy: dy0,
              dz: dz0,
              speed: 0.44 + Math.random() * 0.06,
              maxDiveSpeed: 0.64,
              trail: [{ x: caster.x, y: startY, z: caster.z }],
              trailTick: 0,
              screenAngle: -Math.PI / 2,
              damage: dmg
            });
            // Ignition puff at launch pad on caster top
            for (let k = 0; k < 5; k++) {
              state.particlesArray.push({
                x: caster.x + (Math.random() - 0.5) * 0.4,
                y: startY,
                z: caster.z + (Math.random() - 0.5) * 0.4,
                vx: (Math.random() - 0.5) * 0.12,
                vy: 0.06 + Math.random() * 0.10,
                vz: (Math.random() - 0.5) * 0.12,
                radius: 2.6 + Math.random() * 2.2,
                color: k < 2 ? '#fde047' : '#e2e8f0',
                alpha: 0.85,
                decay: 0.055
              });
            }
            playSfx('shoot');
          }, idx * 125);
        });
      } else if (triggerType === 'surge') {
        const interval = Math.max(280, Math.floor(durMs / cnt));
        for (let i = 0; i < cnt; i++) {
          setTimeout(() => {
            if (!state.playerMap.has(caster.id)) return;
            state.surgeWaves.push({
              attacker: caster,
              x: caster.x,
              z: caster.z,
              r: Math.max(0.8, caster.radius),
              maxR: getArenaInnerRadius() * 1.55,
              speed: 0.30,
              damage: dmg,
              color: '#00ffea',
              alpha: 1,
              hitSet: new Set()
            });
            if (state.surgeWaves.length > 24) state.surgeWaves.shift();
            playSfx('surge');
          }, i * interval);
        }
      } else if (triggerType === 'meteor') {
        const targets = getEnemyTargets(caster, cnt);
        if (targets.length === 0) return;
        const interval = Math.max(300, Math.floor(durMs / cnt));
        targets.forEach((tgt, i) => {
          setTimeout(() => {
            const liveTgt = (tgt && state.playerMap.has(tgt.id)) ? tgt : pickRandomEnemy(caster);
            if (!liveTgt) return;
            const tx = liveTgt.x;
            const tz = liveTgt.z;
            // Dramatic angled entry trajectory from upper sky toward the locked enemy
            const entryAng = -Math.PI * 0.65 + (Math.random() - 0.5) * 0.7;
            const entryDist = 8.5 + Math.random() * 4.0;
            const sx = tx + Math.cos(entryAng) * entryDist;
            const sz = tz + Math.sin(entryAng) * entryDist;

            state.meteorStrikes.push({
              attacker: caster,
              target: liveTgt,
              sx, sz, sy: 21.0,
              tx, tz,
              progress: 0,
              speed: 0.028 + Math.random() * 0.008,
              radius: 15 + Math.random() * 4,
              splashWorldR: 3.4,
              damage: dmg,
              spin: Math.random() * Math.PI * 2,
              spinDir: Math.random() < 0.5 ? 1 : -1,
              trail: []
            });
            if (state.meteorStrikes.length > 10) state.meteorStrikes.shift();
          }, i * interval);
        });
      } else if (triggerType === 'lord_storm') {
        const tCount = Math.min(3, cnt);
        const targets = getEnemyTargets(caster, tCount);
        if (targets.length === 0) return;
        const nowTs = performance.now();
        for (let i = 0; i < targets.length; i++) {
          const tgt = targets[i];
          // Spawn tornado near outer rim on approach vector toward its locked target
          const approachAng = Math.atan2(tgt.z, tgt.x) + (Math.random() - 0.5) * 1.1;
          const spawnR = getArenaInnerRadius() * 0.72;
          const debris = [];
          for (let d = 0; d < 6; d++) {
            debris.push({
              phase: Math.random() * Math.PI * 2,
              heightFrac: Math.random(),
              speed: 0.14 + Math.random() * 0.12,
              size: 1.8 + Math.random() * 2.5,
              color: d % 3 === 0 ? '#cbd5e1' : (d % 3 === 1 ? '#94a3b8' : '#7dd3fc')
            });
          }
          state.lordStorms.push({
            attacker: caster,
            target: tgt,
            x: Math.cos(approachAng) * spawnR,
            z: Math.sin(approachAng) * spawnR,
            vx: 0,
            vz: 0,
            orbitAngle: approachAng,
            spin: Math.random() * Math.PI * 2,
            funnelHeight: 14.5,
            reachWorld: 3.3,
            damage: dmg,
            debris,
            nextTickAt: nowTs + 260 + i * 160,
            endTime: nowTs + durMs
          });
        }
        if (state.lordStorms.length > 6) {
          state.lordStorms.splice(0, state.lordStorms.length - 6);
        }
        state.screenShake = Math.max(state.screenShake, 0.24);
        playSfx('surge');
      }
    }

    // =========================================================================
    // 10. ACCURATE 3D BOWL & SPINNING-TOP COLLISION PHYSICS ENGINE
    // =========================================================================
    function pickNextMovePattern(p, rBound, now, forcePattern = null) {
      // Minimalist, steady circular glide & gentle bowl exploration (no jerky direction flips)
      p.movePattern = forcePattern || 'glide';
      const a = Math.random() * Math.PI * 2;
      const rad = rBound * (0.08 + Math.random() * 0.42);
      p.navTargetX = Math.cos(a) * rad;
      p.navTargetZ = Math.sin(a) * rad;
      p.patternUntil = now + 3200 + Math.random() * 1800;
    }

    function stepPhysics(dt) {
      const now = performance.now();
      const preset = SPEED_PRESETS[hostSettings.speedPreset] || SPEED_PRESETS.fast;
      const rBound = getArenaInnerRadius();
      const isLiveSmooth = !!hostSettings.liveSmoothMode;

      // Update dynamic crowd auto-scale smoothly
      const targetCrowd = computeCrowdScale();
      state.crowdScale += (targetCrowd - state.crowdScale) * Math.min(1, dt * 5);

      const players = state.players;
      for (const p of players) {
        p.targetRadius = computeBaseRadiusForPoints(p.points) * state.crowdScale;
        p.radius += (p.targetRadius - p.radius) * Math.min(1, dt * 7);
        p.mass = Math.max(0.65, p.radius * p.radius);

        // Drop-in gravity animation when newly spawned
        if (p.dropY > 0) {
          p.vyDrop -= 28 * dt;
          p.dropY += p.vyDrop * dt;
          if (p.dropY <= 0) {
            p.dropY = 0;
            p.vyDrop = 0;
            spawnShockwave(p.x, p.z, p.colorHex, p.radius * 1.9, 0.32);
            playSfx('clash', 0.6);
          }
        }

        // Expire active buffs
        if (p.buffType && now >= p.buffUntil) {
          p.buffType = null;
          p.buffTarget = null;
          drawPlayerBadgeCanvas(p);
        }

        // Active buff homing movement — ALWAYS locks onto a clear live enemy target!
        if (p.buffType === 'seruduk' && now >= p.buffTickAt) {
          p.buffTickAt = now + 380;
          if (!p.buffTarget || !state.playerMap.has(p.buffTarget.id)) {
            p.buffTarget = pickRandomEnemy(p);
          }
          if (p.buffTarget) {
            const dx = p.buffTarget.x - p.x;
            const dz = p.buffTarget.z - p.z;
            const d = Math.max(0.1, Math.hypot(dx, dz));
            const targetVx = (dx / d) * 15.2 * preset.moveMul;
            const targetVz = (dz / d) * 15.2 * preset.moveMul;
            p.vx += (targetVx - p.vx) * 0.62;
            p.vz += (targetVz - p.vz) * 0.62;
            spawnSparks(p.x, getBowlY(p.x, p.z) + 0.5, p.z, 0xf97316, 5, 6);
          }
        } else if (p.buffType === 'acak' && now >= p.buffTickAt) {
          p.buffTickAt = now + 300;
          // Chain-dash from one random live enemy top to another!
          const nextTgt = pickRandomEnemy(p, p.buffTarget);
          p.buffTarget = nextTgt;
          if (nextTgt) {
            const dx = nextTgt.x - p.x;
            const dz = nextTgt.z - p.z;
            const d = Math.max(0.1, Math.hypot(dx, dz));
            const spd = (14.5 + Math.random() * 4.0) * preset.moveMul;
            const targetVx = (dx / d) * spd;
            const targetVz = (dz / d) * spd;
            p.vx += (targetVx - p.vx) * 0.62;
            p.vz += (targetVz - p.vz) * 0.62;
            spawnSparks(p.x, getBowlY(p.x, p.z) + 0.5, p.z, 0xc084fc, 5, 6);
          }
        } else if (!p.buffType && !p.zeroSince && p.points > 0) {
          // Minimal smooth idle exploration: infrequent gentle target updates
          const distToNav = Math.hypot((p.navTargetX || 0) - p.x, (p.navTargetZ || 0) - p.z);
          if (!p.patternUntil || now >= p.patternUntil || distToNav < Math.max(1.4, p.radius * 1.4)) {
            pickNextMovePattern(p, rBound, now);
          }
        }
      }

      // Lightweight sub-stepping (3 substeps in Hemat GPU mode, 5 in full mode)
      const SUBSTEPS = isLiveSmooth ? 3 : 5;
      const subDt = dt / SUBSTEPS;

      for (let s = 0; s < SUBSTEPS; s++) {
        const effectiveDepth = Math.max(0.45, hostSettings.bowlDepth);
        const rBoundSq = Math.max(1.0, rBound * rBound);
        for (const p of players) {
          const isFallen = (p.zeroSince > 0 || p.points <= 0);
          const isLowPts = !isFallen && p.points < 50;
          const dist = Math.hypot(p.x, p.z);
          const rFrac = Math.min(1.15, dist / Math.max(1.0, rBound));
          const slopeGrad = (2.0 * effectiveDepth * dist) / rBoundSq;

          if (dist > 0.05) {
            const nx = p.x / dist;
            const nz = p.z / dist;
            const tangX = -nz;
            const tangZ = nx;

            // Clean parabolic dish gravity pulling smoothly toward center basin
            const gravityAccel = (15.5 * slopeGrad + 1.8 * rFrac) * Math.pow(preset.moveMul, 1.2) * (isFallen ? 0.55 : 1.0);
            p.vx -= nx * gravityAccel * subDt;
            p.vz -= nz * gravityAccel * subDt;

            if (!isFallen && !p.buffType) {
              // Simple steady circular orbit assist (no abrupt zig-zag or direction flips)
              const lowGyroMul = isLowPts ? (0.4 + (p.points / 50) * 0.6) : 1.0;
              const tangVel = p.vx * tangX + p.vz * tangZ;
              if (rFrac > 0.55) {
                const bleedRate = Math.min(0.35, 1.4 * rFrac * subDt);
                p.vx -= tangX * tangVel * bleedRate;
                p.vz -= tangZ * tangVel * bleedRate;
              }
              const gentleOrbit = (0.75 + 0.9 * slopeGrad) * (p.orbitDir || 1) * preset.moveMul * lowGyroMul;
              p.vx += tangX * gentleOrbit * subDt;
              p.vz += tangZ * gentleOrbit * subDt;
            }
          }

          if (!isFallen && !p.buffType) {
            // Very gentle, minimal steering toward target zone inside the bowl
            const navAlpha = Math.min(1, subDt * 4.5);
            const rawTx = p.navTargetX || 0;
            const rawTz = p.navTargetZ || 0;
            p.smoothNavX = (p.smoothNavX !== undefined ? p.smoothNavX : rawTx) + (rawTx - (p.smoothNavX !== undefined ? p.smoothNavX : rawTx)) * navAlpha;
            p.smoothNavZ = (p.smoothNavZ !== undefined ? p.smoothNavZ : rawTz) + (rawTz - (p.smoothNavZ !== undefined ? p.smoothNavZ : rawTz)) * navAlpha;
            const tdx = p.smoothNavX - p.x;
            const tdz = p.smoothNavZ - p.z;
            const td = Math.hypot(tdx, tdz);
            if (td > 0.25) {
              const lowSteer = isLowPts ? (0.45 + (p.points / 50) * 0.55) : 1.0;
              const steerStrength = 4.8 * preset.moveMul * lowSteer;
              p.vx += (tdx / td) * steerStrength * subDt;
              p.vz += (tdz / td) * steerStrength * subDt;
            }
          }

          if (isFallen) {
            const slideDrag = Math.max(0, 1 - (dist > 0.45 ? 4.8 : 9.6) * subDt);
            p.vx *= slideDrag;
            p.vz *= slideDrag;
            if (dist < 0.45 && Math.hypot(p.vx, p.vz) < 0.06) {
              p.vx = 0;
              p.vz = 0;
            }
          } else {
            const spd = Math.hypot(p.vx, p.vz);
            const lowMoveMul = isLowPts ? (0.40 + (p.points / 50) * 0.45) : 1.0;
            const minCruise = (p.buffType ? 7.5 : 3.2) * preset.moveMul * lowMoveMul;
            const maxSpeed = (p.buffType ? 19.0 : 11.2) * preset.moveMul * (isLowPts ? (0.50 + (p.points / 50) * 0.38) : 1.0);
            if (spd < minCruise && spd > 0.01) {
              const boost = (minCruise / spd - 1) * 4.2 * subDt;
              p.vx += p.vx * boost;
              p.vz += p.vz * boost;
            } else if (spd <= 0.01) {
              const a = Math.random() * Math.PI * 2;
              p.vx = Math.cos(a) * minCruise;
              p.vz = Math.sin(a) * minCruise;
            } else if (spd > maxSpeed) {
              const damp = 1 - (1 - maxSpeed / spd) * 0.55;
              p.vx *= damp;
              p.vz *= damp;
            }

            const drag = Math.max(0, 1 - (0.36 + rFrac * 0.25) * subDt);
            p.vx *= drag;
            p.vz *= drag;
          }

          p.x += p.vx * subDt;
          p.z += p.vz * subDt;
        }

        // B. Pairwise Elastic Top-to-Top Collisions + Anti-Overlap Separation
        for (let i = 0; i < players.length; i++) {
          const a = players[i];
          for (let j = i + 1; j < players.length; j++) {
            const b = players[j];
            const dx = b.x - a.x;
            const dz = b.z - a.z;
            const distSq = dx * dx + dz * dz;
            const minDist = a.radius + b.radius;

            if (distSq < minDist * minDist) {
              const dist = Math.sqrt(distSq);
              let nx, nz;
              if (dist > 0.0001) {
                nx = dx / dist;
                nz = dz / dist;
              } else {
                const randA = Math.random() * Math.PI * 2;
                nx = Math.cos(randA);
                nz = Math.sin(randA);
              }

              const overlap = minDist - dist;
              const invMassA = 1 / a.mass;
              const invMassB = 1 / b.mass;
              const invMassSum = invMassA + invMassB;

              // 1. Positional separation (prevents stacking even with 30+ tops)
              const corr = overlap * 0.92;
              a.x -= nx * corr * (invMassA / invMassSum);
              a.z -= nz * corr * (invMassA / invMassSum);
              b.x += nx * corr * (invMassB / invMassSum);
              b.z += nz * corr * (invMassB / invMassSum);

              // 2. Elastic normal impulse + tangential spinning-blade kick
              const rvx = b.vx - a.vx;
              const rvz = b.vz - a.vz;
              const velAlongNormal = rvx * nx + rvz * nz;

              if (velAlongNormal < 0) {
                const restitution = 0.92;
                const jImp = (-(1 + restitution) * velAlongNormal) / invMassSum;
                const extraKick = (1.15 + ((a.buffType || b.buffType) ? 1.8 : 0)) * preset.impulseMul;
                const totalImp = jImp + extraKick;

                a.vx -= totalImp * nx * invMassA;
                a.vz -= totalImp * nz * invMassA;
                b.vx += totalImp * nx * invMassB;
                b.vz += totalImp * nz * invMassB;

                // Tangential blade grind deflection
                const tx = -nz;
                const tz = nx;
                const spinKick = 0.85 * preset.impulseMul;
                a.vx += tx * spinKick * invMassA;
                a.vz += tz * spinKick * invMassA;
                b.vx -= tx * spinKick * invMassB;
                b.vz -= tz * spinKick * invMassB;

                // 3. Clash combat damage & 3D spark burst (debounced per pair)
                const lastPairHit = a.lastHitMap.get(b.id) || 0;
                if (now - lastPairHit > 240) {
                  a.lastHitMap.set(b.id, now);
                  b.lastHitMap.set(a.id, now);

                  const impactSpeed = Math.abs(velAlongNormal);
                  const cx = a.x + nx * a.radius;
                  const cz = a.z + nz * a.radius;
                  const cy = getBowlY(cx, cz) + 0.55;

                  const dmgFromA = a.zeroSince ? 0 : Math.round(
                    (a.buffType ? Math.max(8, a.buffDamage * 0.65) : 3) +
                    impactSpeed * 0.32 +
                    (a.radius > b.radius ? 2 : 0)
                  );
                  const dmgFromB = b.zeroSince ? 0 : Math.round(
                    (b.buffType ? Math.max(8, b.buffDamage * 0.65) : 3) +
                    impactSpeed * 0.32 +
                    (b.radius > a.radius ? 2 : 0)
                  );

                  if (dmgFromA > 0) damagePlayer(b, dmgFromA, a);
                  if (dmgFromB > 0) damagePlayer(a, dmgFromB, b);

                  const sparkCount = isLiveSmooth ? (impactSpeed > 14 ? 4 : 2) : (impactSpeed > 12 ? 10 : 5);
                  spawnSparks(cx, cy, cz, 0xfef08a, sparkCount, 6 + impactSpeed * 0.32);
                  if (!isLiveSmooth && (impactSpeed > 14 || a.buffType || b.buffType)) {
                    spawnShockwave(cx, cz, 0xfacc15, 2.0, 0.25);
                    state.screenShake = Math.max(state.screenShake, 0.14);
                  } else if (isLiveSmooth && (a.buffType || b.buffType)) {
                    spawnShockwave(cx, cz, 0xfacc15, 2.0, 0.25);
                  }
                  playSfx('clash', Math.min(1.5, impactSpeed / 14));
                }
              }
            }
          }
        }

        // C. Accurate Circular 3D Arena Rim Boundary Reflection (rebounds inward to keep center action lively!)
        for (const p of players) {
          const dist = Math.hypot(p.x, p.z);
          const maxDist = Math.max(0.5, rBound - p.radius);
          if (dist > maxDist) {
            const nx = p.x / dist;
            const nz = p.z / dist;
            p.x = nx * maxDist;
            p.z = nz * maxDist;

            const vOut = p.vx * nx + p.vz * nz;
            if (vOut > 0) {
              const wallRestitution = 0.88;
              p.vx -= (1 + wallRestitution) * vOut * nx;
              p.vz -= (1 + wallRestitution) * vOut * nz;
              const inwardKick = 1.45 * preset.moveMul;
              p.vx -= nx * inwardKick;
              p.vz -= nz * inwardKick;
              if (!isLiveSmooth && vOut > 6.5) {
                spawnSparks(p.x + nx * p.radius * 0.8, getBowlY(p.x, p.z) + 0.5, p.z + nz * p.radius * 0.8, 0x38bdf8, 5, 5);
              }
            }
          }
        }
      }

      // D. Elimination check (10s countdown when at 0 points) & Visual Transform Sync
      for (let i = players.length - 1; i >= 0; i--) {
        const p = players[i];
        if (p.points <= 0 && p.zeroSince > 0 && now - p.zeroSince >= ZERO_POINT_ELIMINATION_MS) {
          removePlayer(p, true);
          continue;
        }

        const bowlY = getBowlY(p.x, p.z);
        p.rootGroup.position.set(p.x, bowlY + hostSettings.gasingYOffset + p.dropY, p.z);

        // Scale spinning top to match exact physics radius * user calibration scale
        let meshScale = p.radius * hostSettings.gasingModelScale;

        // Authentic 3-Stage Spinning-Top Gyroscopic Physics:
        // 1. Points <= 0 (zeroSince): spin stops completely & top falls off its axis onto its side until 10s vanish!
        // 2. 0 < Points < 50: low-RPM spin -> loses gyroscopic stability & wobbles heavily like it's about to fall!
        // 3. Points >= 50: high-RPM centrifugal force holds the top rock-steady upright!
        let currentSpinFactor = preset.spinMul;
        const isZeroFallen = (p.zeroSince > 0 || p.points <= 0);
        const isLowEnergy = !isZeroFallen && p.points < 50;

        // Compute true parabolic bowl surface-normal inward banking angle at (p.x, p.z)
        // Near center (r ≈ 0) the bowl is flat -> top stands vertical; on steep outer wall -> top banks inward!
        const posDist = Math.hypot(p.x, p.z);
        const posNx = posDist > 0.001 ? p.x / posDist : 0;
        const posNz = posDist > 0.001 ? p.z / posDist : 0;
        const rawSlopeGrad = (2.0 * Math.max(0.35, hostSettings.bowlDepth) * posDist) / Math.max(1.0, rBound * rBound);
        const bowlNormalAngle = Math.atan(rawSlopeGrad * 1.95);
        const tangSpeed = Math.abs(-p.vx * posNz + p.vz * posNx);
        const centrifugalBank = isZeroFallen ? 0 : Math.min(0.18, (tangSpeed * (posDist / Math.max(1.0, rBound))) * 0.011);
        const targetSurfaceAngle = Math.min(0.56, bowlNormalAngle + centrifugalBank);
        const targetBankX = -posNz * targetSurfaceAngle;
        const targetBankZ = posNx * targetSurfaceAngle;
        const bankLerp = Math.min(1, dt * 11.5);
        p.bankTiltX = (p.bankTiltX || 0) + (targetBankX - (p.bankTiltX || 0)) * bankLerp;
        p.bankTiltZ = (p.bankTiltZ || 0) + (targetBankZ - (p.bankTiltZ || 0)) * bankLerp;

        if (isZeroFallen) {
          if (!p.zeroSince) {
            p.zeroSince = now;
            p.fallDir = p.wobblePhase;
          }
          const zeroElapsedMs = Math.max(0, now - p.zeroSince);
          const zeroSec = zeroElapsedMs / 1000;
          const zeroProgress = Math.min(1, zeroElapsedMs / ZERO_POINT_ELIMINATION_MS);

          // Live 10 -> 1 second badge countdown (updates once per second)
          const secLeft = Math.max(1, Math.ceil((ZERO_POINT_ELIMINATION_MS - zeroElapsedMs) / 1000));
          if (secLeft !== p.lastZeroSecShown) {
            p.lastZeroSecShown = secLeft;
            drawPlayerBadgeCanvas(p);
          }

          // Smooth shrink-out right at the 10th second before vanishing
          if (zeroProgress > 0.93) {
            const vanishMul = Math.max(0.05, (1 - zeroProgress) / 0.07);
            meshScale *= vanishMul;
          }
          p.spinGroup.scale.set(meshScale, meshScale, meshScale);

          // Spin rapidly brakes to a FULL STOP (0 RPM after 0.55s)
          const spinBrake = Math.max(0, 1 - zeroSec / 0.55);
          currentSpinFactor = preset.spinMul * 0.11 * spinBrake * spinBrake;
          p.spinAngle += p.rpm * currentSpinFactor * dt;
          p.spinGroup.rotation.y = p.spinAngle;

          // Topple off its spin axis & come to rest fallen on its side (~70 deg) aligned with the bowl slope
          p.fallProgress = Math.min(1, zeroSec / 0.68);
          const fallEase = 1 - Math.pow(1 - p.fallProgress, 2.6);
          const settleT = Math.max(0, zeroSec - 0.62);
          const floorBounce = settleT > 0 ? Math.exp(-settleT * 5.2) * Math.cos(settleT * 16) * 0.11 : 0;
          const fallAngle = Math.max(0.28, 1.22 * fallEase - Math.abs(floorBounce));

          const tiltX = p.bankTiltX + Math.sin(p.fallDir) * fallAngle;
          const tiltZ = p.bankTiltZ + Math.cos(p.fallDir) * fallAngle;
          p.tiltGroup.rotation.set(tiltX, 0, tiltZ);
          // Lift pivot slightly as rim tips down so fallen top rests cleanly ON TOP of the bowl surface
          p.tiltGroup.position.y = fallEase * (meshScale * 0.44) + Math.sin(bowlNormalAngle) * meshScale * 0.14;
        } else if (isLowEnergy) {
          p.spinGroup.scale.set(meshScale, meshScale, meshScale);
          // Recover smoothly if revived from fallen state
          p.fallProgress = Math.max(0, p.fallProgress - dt * 4.5);
          p.tiltGroup.position.y = p.fallProgress * (meshScale * 0.44) + Math.sin(bowlNormalAngle) * meshScale * 0.12;

          // Low points (<50) -> noticeably low RPM & unstable precessing wobble like it's about to fall!
          const lowRatio = Math.max(0, Math.min(1, (50 - p.points) / 50)); // 0 near 50 -> 1 near 1
          const lowSpinMul = 0.22 - lowRatio * 0.14; // Keeps low-energy spin authentically slow & unsteady
          const activeSpinMul = preset.spinMul * (p.buffType ? 1.25 : 1.0) * lowSpinMul;
          currentSpinFactor = activeSpinMul;
          p.spinAngle += Math.min(p.rpm * activeSpinMul * 0.65 * dt, 0.10);
          p.spinGroup.rotation.y = p.spinAngle;

          // Pronounced unsteady wobble/sway (~10 deg at 49 pts up to ~32 deg near 1 pt) + erratic micro-stagger
          const targetWobble = 0.18 + lowRatio * 0.38;
          p.wobbleAmp += (targetWobble - p.wobbleAmp) * Math.min(1, dt * 4.2);
          p.wobblePhase += dt * (8.8 - lowRatio * 3.6);
          const stagger = Math.sin(p.wobblePhase * 2.35) * (0.04 + 0.07 * lowRatio);
          const dynAmp = p.wobbleAmp + stagger;

          const tiltX = p.bankTiltX + Math.sin(p.wobblePhase) * dynAmp;
          const tiltZ = p.bankTiltZ + Math.cos(p.wobblePhase) * dynAmp;
          p.tiltGroup.rotation.set(tiltX, 0, tiltZ);
        } else {
          p.spinGroup.scale.set(meshScale, meshScale, meshScale);
          p.fallProgress = Math.max(0, p.fallProgress - dt * 5.5);
          // Keep tip planted cleanly while banked inward on steep parabolic wall
          p.tiltGroup.position.y = p.fallProgress * (meshScale * 0.44) + Math.sin(targetSurfaceAngle) * meshScale * 0.12;

          const activeSpinMul = preset.spinMul * (p.buffType ? 1.55 : 1.0);
          currentSpinFactor = activeSpinMul;
          // Gentle, GPU-friendly 3D body rotation (avoids 3D reflection flicker & wagon-wheel stutter;
          // outer blade + blur ring handles the high-speed spinning visual effect)
          const maxBodyStep = (hostSettings.speedPreset === 'turbo' || p.buffType)
            ? 0.22
            : (hostSettings.speedPreset === 'slow' ? 0.12 : 0.17);
          const rawBodyStep = p.rpm * activeSpinMul * 0.24 * dt;
          p.spinAngle += Math.min(rawBodyStep, maxBodyStep);
          p.spinGroup.rotation.y = p.spinAngle;

          // Strong gyroscopic self-righting relative to the curved bowl normal!
          const spinNorm = preset.spinMul * 0.5;
          const rightingRate = 8.0 * spinNorm * spinNorm;
          p.wobbleAmp += (0 - p.wobbleAmp) * Math.min(1, dt * rightingRate);
          if (p.wobbleAmp < 0.002) p.wobbleAmp = 0;
          p.wobblePhase += dt * (12 * spinNorm);

          // Real parabolic bowl banking: leans cleanly along the concave curvature + subtle centrifugal cornering lean
          const tiltX = p.bankTiltX + Math.sin(p.wobblePhase) * p.wobbleAmp;
          const tiltZ = p.bankTiltZ + Math.cos(p.wobblePhase) * p.wobbleAmp;
          p.tiltGroup.rotation.set(tiltX, 0, tiltZ);

          // High-speed rim-scrape friction sparks (disabled in Hemat GPU mode to save GPU particles)
          if (!isLiveSmooth) {
            p.rimSparkCooldown = Math.max(0, (p.rimSparkCooldown || 0) - dt);
            if (posDist > rBound * 0.72 && tangSpeed > 8.5 && p.rimSparkCooldown <= 0) {
              p.rimSparkCooldown = 0.09 + Math.random() * 0.12;
              const sparkX = p.x + posNx * p.radius * 0.55;
              const sparkZ = p.z + posNz * p.radius * 0.55;
              spawnSparks(sparkX, getBowlY(sparkX, sparkZ) + 0.25, sparkZ, p.colorHex, 2, 4.5);
            }
          }
        }

        // Ultra-High-Speed Curved Spinning Blades + Radial Motion-Blur Vortex around the top's perimeter
        if (p.bladeGroup) {
          if (isZeroFallen) {
            const zeroSec = Math.max(0, now - p.zeroSince) / 1000;
            const bladeFade = Math.max(0, 1 - zeroSec / 0.45);
            if (bladeFade <= 0.01) {
              p.bladeGroup.visible = false;
            } else {
              p.bladeGroup.visible = true;
              p.bladeAngle += Math.min(p.rpm * currentSpinFactor * 1.4 * dt, 0.35);
              p.bladeGroup.rotation.y = p.bladeAngle;
              p.bladeBodyMat.color.setHex(0xef4444);
              p.bladeBodyMat.opacity = 0.28 * bladeFade;
              if (!isLiveSmooth) {
                if (p.bladeGhostMat) {
                  p.bladeGhostMat.color.setHex(0xef4444);
                  p.bladeGhostMat.opacity = 0.12 * bladeFade;
                }
                p.bladeEdgeMat.opacity = 0.26 * bladeFade;
                p.bladeTrailMat.color.setHex(0xef4444);
                p.bladeTrailMat.opacity = 0.08 * bladeFade;
              }
              if (p.blurMat) p.blurMat.opacity = 0;
              if (p.vortexMat) p.vortexMat.opacity = 0;
            }
          } else {
            p.bladeGroup.visible = true;
            // Sub-Nyquist forward sweep for 3 curved blades (max ~50°/frame -> zero reverse strobe!)
            const maxBladeStep = isLowEnergy
              ? 0.42
              : ((hostSettings.speedPreset === 'turbo' || p.buffType) ? 0.90 : (hostSettings.speedPreset === 'slow' ? 0.62 : 0.82));
            const rawBladeStep = p.rpm * currentSpinFactor * 1.45 * dt;
            p.bladeAngle += Math.min(rawBladeStep, maxBladeStep);
            p.bladeGroup.rotation.y = p.bladeAngle;

            // Asymmetric radial motion-blur & supersonic wind vortex spin independently at blistering speed
            const blurSpeed = isLowEnergy ? 0.25 : ((hostSettings.speedPreset === 'turbo' || p.buffType) ? 1.28 : (hostSettings.speedPreset === 'slow' ? 0.78 : 1.08));
            p.blurAngle += Math.min(blurSpeed * (dt * 60), 1.32);
            if (p.blurMesh) p.blurMesh.rotation.y = p.blurAngle - p.bladeAngle;
            if (!isLiveSmooth && p.vortexMesh && p.vortexMesh.visible) {
              p.vortexAngle += Math.min(blurSpeed * 1.18 * (dt * 60), 1.48);
              p.vortexMesh.rotation.y = p.vortexAngle - p.bladeAngle;
            }

            const bladeScale = p.radius * (p.buffType ? 1.14 : 1.02);
            p.bladeGroup.scale.set(bladeScale, 1, bladeScale);
            p.bladeGroup.position.y = Math.max(0.28, meshScale * 0.44);

            if (isLowEnergy) {
              const lowVis = 0.28 + (p.points / 50) * 0.52;
              const lowColor = p.points < 25 ? 0xf59e0b : p.colorHex;
              p.bladeBodyMat.color.setHex(lowColor);
              p.bladeBodyMat.opacity = 0.42 * lowVis;
              if (p.bladeGhostMat) {
                p.bladeGhostMat.color.setHex(lowColor);
                p.bladeGhostMat.opacity = 0.14 * lowVis;
              }
              p.bladeEdgeMat.opacity = 0.55 * lowVis;
              p.bladeTrailMat.color.setHex(lowColor);
              p.bladeTrailMat.opacity = 0.10 * lowVis;
              if (p.blurMat) {
                p.blurMat.color.setHex(lowColor);
                p.blurMat.opacity = 0.18 * (p.points / 50);
              }
              if (p.vortexMat) p.vortexMat.opacity = 0.08 * (p.points / 50);
            } else {
              const speedBoost = Math.min(1.0, Math.max(0.55, (currentSpinFactor * 0.5) / 1.25));
              if (p.hitFlash > 0) {
                p.bladeBodyMat.color.setHex(0xffffff);
                p.bladeBodyMat.opacity = 0.94;
                if (p.bladeGhostMat) { p.bladeGhostMat.color.setHex(0xffffff); p.bladeGhostMat.opacity = 0.58; }
                p.bladeEdgeMat.opacity = 1.0;
                p.bladeTrailMat.color.setHex(0xffffff);
                p.bladeTrailMat.opacity = 0.48;
                if (p.blurMat) { p.blurMat.color.setHex(0xffffff); p.blurMat.opacity = 0.88; }
                if (p.vortexMat) { p.vortexMat.color.setHex(0xffffff); p.vortexMat.opacity = 0.78; }
              } else if (p.buffType === 'seruduk') {
                p.bladeBodyMat.color.setHex(0xff7a1a);
                p.bladeBodyMat.opacity = 0.90;
                if (p.bladeGhostMat) { p.bladeGhostMat.color.setHex(0xff7a1a); p.bladeGhostMat.opacity = 0.54; }
                p.bladeEdgeMat.opacity = 0.98;
                p.bladeTrailMat.color.setHex(0xf97316);
                p.bladeTrailMat.opacity = 0.44;
                if (p.blurMat) { p.blurMat.color.setHex(0xf97316); p.blurMat.opacity = 0.86; }
                if (p.vortexMat) { p.vortexMat.color.setHex(0xfef08a); p.vortexMat.opacity = 0.74; }
              } else if (p.buffType === 'acak') {
                p.bladeBodyMat.color.setHex(0xc084fc);
                p.bladeBodyMat.opacity = 0.90;
                if (p.bladeGhostMat) { p.bladeGhostMat.color.setHex(0xc084fc); p.bladeGhostMat.opacity = 0.54; }
                p.bladeEdgeMat.opacity = 0.98;
                p.bladeTrailMat.color.setHex(0xa855f7);
                p.bladeTrailMat.opacity = 0.44;
                if (p.blurMat) { p.blurMat.color.setHex(0xc084fc); p.blurMat.opacity = 0.86; }
                if (p.vortexMat) { p.vortexMat.color.setHex(0xe9d5ff); p.vortexMat.opacity = 0.74; }
              } else {
                p.bladeBodyMat.color.setHex(p.colorHex);
                p.bladeBodyMat.opacity = 0.56 + 0.34 * speedBoost;
                if (p.bladeGhostMat) { p.bladeGhostMat.color.setHex(p.colorHex); p.bladeGhostMat.opacity = 0.28 + 0.26 * speedBoost; }
                p.bladeEdgeMat.opacity = 0.72 + 0.26 * speedBoost;
                p.bladeTrailMat.color.setHex(p.colorHex);
                p.bladeTrailMat.opacity = 0.22 + 0.22 * speedBoost;
                if (p.blurMat) { p.blurMat.color.setHex(p.colorHex); p.blurMat.opacity = 0.46 + 0.36 * speedBoost; }
                if (p.vortexMat) { p.vortexMat.color.setHex(0xffffff); p.vortexMat.opacity = 0.30 + 0.34 * speedBoost; }
              }
            }
          }
        }

        // Aura ring tracks exact physics radius, hugs curved parabolic bowl slope & flashes on hit or buff
        p.auraMesh.scale.set(p.radius, p.radius, 1);
        p.auraMesh.rotation.set(-Math.PI / 2 + (-posNz * bowlNormalAngle * 0.85), posNx * bowlNormalAngle * 0.85, 0);
        p.auraMesh.position.y = 0.08 + Math.sin(bowlNormalAngle) * p.radius * 0.16;
        if (p.hitFlash > 0) {
          p.hitFlash = Math.max(0, p.hitFlash - dt * 4.5);
          p.auraMat.color.setHex(0xffffff);
          p.auraMat.opacity = 0.95;
        } else if (p.buffType === 'seruduk') {
          p.auraMat.color.setHex(0xf97316);
          p.auraMat.opacity = 0.85;
        } else if (p.buffType === 'acak') {
          p.auraMat.color.setHex(0xc084fc);
          p.auraMat.opacity = 0.85;
        } else if (p.zeroSince) {
          p.auraMat.color.setHex(0xef4444);
          p.auraMat.opacity = 0.4 + Math.abs(Math.sin(now * 0.012)) * 0.55;
        } else {
          p.auraMat.color.setHex(p.colorHex);
          p.auraMat.opacity = 0.52;
        }

        // Badge floats with generous vertical clearance above the spinning top & blade vortex
        const badgeSize = Math.max(1.35, p.radius * 1.55);
        p.badgeSprite.scale.set(badgeSize, badgeSize, 1);
        p.badgeSprite.position.set(0, Math.max(2.35, meshScale * 1.85) + badgeSize * 0.52 + 0.65, 0);
      }
    }

    // =========================================================================
    // 11. GEARWARS-IDENTICAL VFX UPDATE & 2D OVERLAY RENDERER
    // =========================================================================
    function stepAndRenderVfx(dt, nowTs) {
      const ctx = vfxCtx;
      ctx.clearRect(0, 0, vfxWidth, vfxHeight);
      const step = dt * 60;
      const tiltY = getArenaTiltYFactor();
      const rInner = getArenaInnerRadius();

      // 0A. SCORCHED MOLTEN METEOR CRATERS ON BOWL FLOOR (lightweight layered circles, zero radial gradient allocation)
      for (let i = state.meteorCraters.length - 1; i >= 0; i--) {
        const cr = state.meteorCraters[i];
        cr.life -= dt * 60;
        if (cr.life <= 0) {
          state.meteorCraters.splice(i, 1);
          continue;
        }
        const alpha = Math.min(1, cr.life / (cr.maxLife * 0.45));
        const cp = project3D(cr.x, getBowlY(cr.x, cr.z) + 0.12, cr.z);
        const rPx = cr.radiusPx * cp.scale;
        ctx.save();
        ctx.translate(cp.x, cp.y);
        ctx.scale(1, tiltY);
        ctx.globalAlpha = 0.56 * alpha;
        ctx.fillStyle = '#1c1917';
        ctx.beginPath();
        ctx.arc(0, 0, rPx, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.58 * alpha;
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(0, 0, rPx * 0.58, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.72 * alpha;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(0, 0, rPx * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 0B. SERUDUK & ACAK SPINNING ENERGY SLASH AURAS + CLEAR TARGET LOCK & CHARGE BEAM
      for (const p of state.players) {
        if (!p.buffType) continue;
        const pp = project3D(p.x, getBowlY(p.x, p.z) + hostSettings.gasingYOffset + 0.55, p.z);
        const auraR = Math.max(16, p.radius * 23 * pp.scale);
        const col = p.buffType === 'seruduk' ? '#ff9100' : '#c084fc';
        const phase = nowTs * 0.015;
        ctx.save();
        ctx.translate(pp.x, pp.y);
        ctx.scale(1, tiltY);
        for (let sIdx = 0; sIdx < 2; sIdx++) {
          const baseA = phase + sIdx * Math.PI;
          ctx.beginPath();
          ctx.arc(0, 0, auraR, baseA, baseA + 1.9);
          ctx.strokeStyle = col;
          ctx.globalAlpha = 0.65;
          ctx.lineWidth = 5.5;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(0, 0, auraR, baseA + 0.9, baseA + 1.9);
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = 0.9;
          ctx.lineWidth = 2.4;
          ctx.stroke();
        }
        ctx.restore();

        // Draw clear target lock reticle & glowing charge vector line toward locked enemy
        if (p.buffTarget && state.playerMap.has(p.buffTarget.id)) {
          drawTargetLockReticle(ctx, p.buffTarget.x, p.buffTarget.z, p.buffTarget.radius, col, nowTs, tiltY, 0.92);
          const tp = project3D(p.buffTarget.x, getBowlY(p.buffTarget.x, p.buffTarget.z) + 0.6, p.buffTarget.z);
          ctx.save();
          ctx.setLineDash([7, 6]);
          ctx.lineDashOffset = -(nowTs * 0.04);
          ctx.beginPath();
          ctx.moveTo(pp.x, pp.y);
          ctx.lineTo(tp.x, tp.y);
          ctx.strokeStyle = col;
          ctx.globalAlpha = 0.68;
          ctx.lineWidth = 2.6;
          ctx.stroke();
          ctx.restore();
        }
      }

      // 0C. PETIR TELEGRAPH TARGET LOCKS (LOCK -> LIGHTNING STRIKE DIRECTLY ON TARGET)
      for (let i = state.petirLocks.length - 1; i >= 0; i--) {
        const pl = state.petirLocks[i];
        const alive = pl.target && state.playerMap.has(pl.target.id);
        if (!alive) {
          state.petirLocks.splice(i, 1);
          continue;
        }
        const prog = Math.min(1, (nowTs - pl.startAt) / Math.max(1, pl.strikeAt - pl.startAt));
        drawTargetLockReticle(ctx, pl.target.x, pl.target.z, pl.target.radius * (1.25 - prog * 0.25), '#38bdf8', nowTs, tiltY, 0.7 + prog * 0.3);

        // Energy guide beam from caster to locked target
        if (pl.caster && state.playerMap.has(pl.caster.id)) {
          const cp = project3D(pl.caster.x, getBowlY(pl.caster.x, pl.caster.z) + 0.8, pl.caster.z);
          const tp = project3D(pl.target.x, getBowlY(pl.target.x, pl.target.z) + 0.8, pl.target.z);
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(cp.x, cp.y);
          ctx.lineTo(tp.x, tp.y);
          ctx.strokeStyle = '#7dd3fc';
          ctx.globalAlpha = 0.45 * (1 - prog * 0.4);
          ctx.lineWidth = 2.2;
          ctx.setLineDash([6, 6]);
          ctx.stroke();
          ctx.restore();
        }

        if (nowTs >= pl.strikeAt) {
          const tgt = pl.target;
          state.lightningEffects.push(createRealisticLightningBolt(tgt.x, tgt.z, 17.5));
          createGiftExplosion(tgt.x, tgt.z, '#7dd3fc', 16);
          const ang = pl.caster ? Math.atan2(tgt.z - pl.caster.z, tgt.x - pl.caster.x) : Math.random() * Math.PI * 2;
          damagePlayer(tgt, pl.damage, pl.caster, Math.cos(ang) * 5.8, Math.sin(ang) * 5.8, '#38bdf8');
          playSfx('zap');
          state.petirLocks.splice(i, 1);
        }
      }

      // 1. SURGE WAVES (GELOMBANG PLASMA 3D MENYAPU ARENA + ELECTRIC ARC KE TARGET)
      for (let i = state.surgeWaves.length - 1; i >= 0; i--) {
        const sw = state.surgeWaves[i];
        sw.r += sw.speed * (dt * 60);
        const progress = Math.min(1, sw.r / sw.maxR);
        sw.alpha = Math.max(0, 1 - progress * 0.92);
        if (sw.r >= sw.maxR || sw.alpha <= 0.03) {
          state.surgeWaves.splice(i, 1);
          continue;
        }

        for (const other of state.players) {
          if (other === sw.attacker || sw.hitSet.has(other)) continue;
          const dx = other.x - sw.x;
          const dz = other.z - sw.z;
          const dist = Math.hypot(dx, dz);
          if (Math.abs(dist - sw.r) <= other.radius + 1.1) {
            sw.hitSet.add(other);
            const nx = dx / Math.max(0.05, dist);
            const nz = dz / Math.max(0.05, dist);
            damagePlayer(other, sw.damage, sw.attacker, nx * 8.2, nz * 8.2, '#00ffea');
            createGiftExplosion(other.x, other.z, sw.color, 12);
            // Snap a vivid cyan surge arc from caster/wave straight onto the hit target
            const fromX = sw.x + nx * Math.max(0.2, sw.r - 1.2);
            const fromZ = sw.z + nz * Math.max(0.2, sw.r - 1.2);
            const arcPts = buildFractalLightningPath3D(
              fromX, getBowlY(fromX, fromZ) + 0.7, fromZ,
              other.x, getBowlY(other.x, other.z) + 0.7, other.z,
              0.75, 3
            );
            state.lightningEffects.push({
              points: arcPts,
              branches: [],
              endX: other.x, endY: getBowlY(other.x, other.z) + 0.65, endZ: other.z,
              outerColor: '#06b6d4', midColor: '#00ffea', coreColor: '#ffffff',
              life: 11, maxLife: 11, alpha: 1
            });
          }
        }

        const segs = 56;
        ctx.save();
        ctx.beginPath();
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          let wx = sw.x + Math.cos(a) * sw.r;
          let wz = sw.z + Math.sin(a) * sw.r;
          const dC = Math.hypot(wx, wz);
          if (dC > rInner) {
            const cl = rInner / dC;
            wx *= cl;
            wz *= cl;
          }
          const pt = project3D(wx, getBowlY(wx, wz) + 0.25, wz);
          if (s === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();
        ctx.globalAlpha = sw.alpha * 0.30;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 14;
        ctx.stroke();

        ctx.globalAlpha = sw.alpha * 0.85;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 4.4;
        ctx.stroke();

        ctx.globalAlpha = sw.alpha * 0.95;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }

      // 2. PARTICLES (GRAVITASI 3D DENGAN GLOW HALO)
      for (let i = state.particlesArray.length - 1; i >= 0; i--) {
        const p = state.particlesArray[i];
        const step = dt * 60;
        p.x += p.vx * step;
        p.z += p.vz * step;
        p.y += p.vy * step;
        p.vy -= 0.015 * step;
        const floorY = getBowlY(p.x, p.z) + 0.1;
        if (p.y < floorY) {
          p.y = floorY;
          p.vy = Math.abs(p.vy) * 0.32;
        }
        p.alpha -= p.decay * step;
        if (p.alpha <= 0) {
          state.particlesArray.splice(i, 1);
          continue;
        }
        const sp = project3D(p.x, p.y, p.z);
        ctx.save();
        ctx.globalAlpha = p.alpha * 0.35;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, p.radius * 1.9 * sp.scale, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, p.radius * sp.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. PLASMA BULLET PROJECTILES (TEMBAK — IDENTIK GEARWARS)
      for (let i = state.laserShots.length - 1; i >= 0; i--) {
        const shot = state.laserShots[i];
        const step = dt * 60;
        shot.age += step;

        const targetAlive = shot.target && state.playerMap.has(shot.target.id);
        if (targetAlive) {
          shot.targetX = shot.target.x;
          shot.targetZ = shot.target.z;
          drawTargetLockReticle(ctx, shot.target.x, shot.target.z, shot.target.radius * 0.95, shot.color, nowTs, tiltY, 0.55);
        }

        const dx = shot.targetX - shot.x;
        const dz = shot.targetZ - shot.z;
        const dist = Math.hypot(dx, dz);
        const hitR = targetAlive ? (shot.target.radius * 0.9 + 0.45) : 0.65;

        const desiredAngle = Math.atan2(dz, dx);
        let diff = desiredAngle - shot.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        shot.angle += diff * Math.min(0.55, 0.22 + shot.age * 0.025);
        shot.speed = Math.min(shot.speed * 1.035, shot.isHeavy ? 0.68 : 0.58);
        const vx = Math.cos(shot.angle) * shot.speed * step;
        const vz = Math.sin(shot.angle) * shot.speed * step;

        if (dist <= hitR + shot.speed || shot.age >= shot.maxLife) {
          if (targetAlive && shot.age < shot.maxLife) {
            damagePlayer(shot.target, shot.damage, shot.caster, Math.cos(shot.angle) * 3.4, Math.sin(shot.angle) * 3.4, shot.color);
          }
          spawnShotImpact(shot.x, shot.z, shot.color, shot.isHeavy, false);
          state.laserShots.splice(i, 1);
          continue;
        }

        shot.x += vx;
        shot.z += vz;
        shot.trail.push({ x: shot.x, z: shot.z });
        if (shot.trail.length > (shot.isHeavy ? 11 : 9)) shot.trail.shift();

        ctx.save();
        const tLen = shot.trail.length;
        const headY = getBowlY(shot.x, shot.z) + 0.85;
        const projHead = project3D(shot.x, headY, shot.z);
        let screenAngle = shot.angle;
        if (tLen >= 2) {
          ctx.lineCap = 'round';
          for (let t = 1; t < tLen; t++) {
            const frac = t / (tLen - 1);
            const p0 = project3D(shot.trail[t - 1].x, getBowlY(shot.trail[t - 1].x, shot.trail[t - 1].z) + 0.85, shot.trail[t - 1].z);
            const p1 = project3D(shot.trail[t].x, getBowlY(shot.trail[t].x, shot.trail[t].z) + 0.85, shot.trail[t].z);
            if (t === tLen - 1) screenAngle = Math.atan2(p1.y - p0.y, p1.x - p0.x);

            ctx.beginPath();
            ctx.strokeStyle = shot.color;
            ctx.globalAlpha = frac * frac * 0.34;
            ctx.lineWidth = (shot.isHeavy ? 15 : 11) * frac * p1.scale;
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();

            ctx.beginPath();
            ctx.strokeStyle = shot.color;
            ctx.globalAlpha = frac * 0.82;
            ctx.lineWidth = (shot.isHeavy ? 6.5 : 4.8) * frac * p1.scale;
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();

            ctx.beginPath();
            ctx.strokeStyle = '#ffffff';
            ctx.globalAlpha = frac * 0.92;
            ctx.lineWidth = (shot.isHeavy ? 2.6 : 1.9) * frac * p1.scale;
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
        }

        ctx.translate(projHead.x, projHead.y);
        ctx.rotate(screenAngle);
        const headLen = (shot.isHeavy ? 15 : 11.5) * projHead.scale;
        const headW = (shot.isHeavy ? 5.2 : 3.9) * projHead.scale;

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

      // 4. MUZZLE FLASH & IMPACT EXPLOSION BURSTS (8-POINT STAR + RING + STREAKS)
      for (let i = state.shotImpacts.length - 1; i >= 0; i--) {
        const imp = state.shotImpacts[i];
        const progress = 1 - (imp.life / imp.maxLife);
        const alpha = Math.max(0, imp.life / imp.maxLife);
        const impProj = project3D(imp.x, imp.y, imp.z);

        ctx.save();
        const ringR = Math.max(2, imp.maxRingR * (0.25 + 0.75 * Math.pow(progress, 0.7)) * impProj.scale);
        ctx.beginPath();
        ctx.strokeStyle = imp.color;
        ctx.globalAlpha = alpha * (imp.isMuzzle ? 0.55 : 0.85);
        ctx.lineWidth = (imp.isMuzzle ? 2 : (imp.isHeavy ? 4.2 : 3)) * alpha * impProj.scale;
        ctx.arc(impProj.x, impProj.y, ringR, 0, Math.PI * 2);
        ctx.stroke();

        if (progress < 0.55) {
          const flareAlpha = (1 - progress / 0.55) * 0.95;
          const flareLen = (imp.isMuzzle ? 10 : (imp.isHeavy ? 20 : 14)) * (1 - progress * 0.4) * impProj.scale;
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
          sp.x += sp.vx * (dt * 60);
          sp.z += sp.vz * (dt * 60);
          sp.vx *= 0.88;
          sp.vz *= 0.88;
          const spP = project3D(sp.x, imp.y, sp.z);
          const spTail = project3D(sp.x - sp.vx * 2.2, imp.y, sp.z - sp.vz * 2.2);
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

        imp.life -= dt * 60;
        if (imp.life <= 0) state.shotImpacts.splice(i, 1);
      }

      // 5. REALISTIC FIERY METEOR SHOWER (LOCKED TARGET + ROARING FIREBALL COMA + SMOKE PLUME + MOLTEN ASTEROID)
      for (let i = state.meteorStrikes.length - 1; i >= 0; i--) {
        const m = state.meteorStrikes[i];
        const step = dt * 60;
        m.progress = Math.min(1, m.progress + m.speed * step);
        m.spin += 0.14 * m.spinDir * step;

        // Actively home onto locked target during descent so meteor hits the clear chosen target
        const tgtAlive = m.target && state.playerMap.has(m.target.id);
        if (tgtAlive && m.progress < 0.88) {
          m.tx += (m.target.x - m.tx) * Math.min(1, 0.24 * step);
          m.tz += (m.target.z - m.tz) * Math.min(1, 0.24 * step);
        }

        const curX = m.sx + (m.tx - m.sx) * m.progress;
        const curZ = m.sz + (m.tz - m.sz) * m.progress;
        const groundY = getBowlY(m.tx, m.tz) + 0.22;
        const curY = groundY + (m.sy - groundY) * Math.pow(1 - m.progress, 1.38);

        m.trail.push({
          x: curX, y: curY, z: curZ,
          jx: (Math.random() - 0.5) * 0.32,
          jz: (Math.random() - 0.5) * 0.32
        });
        if (m.trail.length > 8) m.trail.shift();

        // Shed lightweight fiery sparks mid-air along meteor flight path
        if (Math.random() < 0.26) {
          state.particlesArray.push({
            x: curX + (Math.random() - 0.5) * 0.45,
            y: curY + (Math.random() - 0.5) * 0.45,
            z: curZ + (Math.random() - 0.5) * 0.45,
            vx: (Math.random() - 0.5) * 0.08,
            vy: 0.06 + Math.random() * 0.12,
            vz: (Math.random() - 0.5) * 0.08,
            radius: 1.8 + Math.random() * 2.4,
            color: Math.random() < 0.45 ? '#fef08a' : '#ff6d00',
            alpha: 0.9,
            decay: 0.045 + Math.random() * 0.025
          });
        }

        // Clear fiery target-lock crosshair right under the locked enemy
        const targetFloor = project3D(m.tx, groundY, m.tz);
        const lockRad = tgtAlive ? Math.max(1.2, m.target.radius * 1.1) : 1.5;
        drawTargetLockReticle(ctx, m.tx, m.tz, lockRad, '#ff5722', nowTs, tiltY, 0.55 + 0.45 * m.progress);

        // Darkening heat-zone shadow directly beneath descending meteor
        ctx.save();
        const shR = m.radius * (0.6 + 0.85 * m.progress) * targetFloor.scale;
        ctx.globalAlpha = 0.16 + 0.40 * m.progress;
        ctx.beginPath();
        ctx.ellipse(targetFloor.x, targetFloor.y, shR, shR * tiltY, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#09090b';
        ctx.fill();
        ctx.restore();

        const mp = project3D(curX, curY, curZ);
        const rHead = m.radius * mp.scale;
        let flyAng = Math.PI * 0.6;
        if (m.trail.length >= 2) {
          const prevPt = m.trail[m.trail.length - 2];
          const pp = project3D(prevPt.x, prevPt.y, prevPt.z);
          flyAng = Math.atan2(mp.y - pp.y, mp.x - pp.x);
        }

        // A. Lightweight Blazing Fireball Comet Trail
        ctx.save();
        const tLen = m.trail.length;
        for (let t = 0; t < tLen; t++) {
          const frac = (t + 1) / tLen;
          const pt = m.trail[t];
          const sp = project3D(pt.x + pt.jx * (1 - frac), pt.y, pt.z + pt.jz * (1 - frac));
          const fireR = m.radius * (0.42 + frac * 0.98) * sp.scale;
          ctx.globalAlpha = 0.52 * frac;
          ctx.fillStyle = frac < 0.45 ? '#ea580c' : (frac > 0.78 ? '#fbbf24' : '#ff6d00');
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, fireR, 0, Math.PI * 2);
          ctx.fill();
        }

        // B. Lightweight Layered Fireball Sphere (no per-frame createRadialGradient)
        const comaR = rHead * 1.85;
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(mp.x, mp.y, comaR, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.78;
        ctx.fillStyle = '#ff9100';
        ctx.beginPath();
        ctx.arc(mp.x, mp.y, rHead * 1.18, 0, Math.PI * 2);
        ctx.fill();

        // C. Crisp incandescent fireball core + swept flame tongues
        ctx.save();
        ctx.translate(mp.x, mp.y);
        ctx.rotate(flyAng);
        const corePulse = 0.94 + 0.08 * Math.sin(nowTs * 0.05 + m.spin);

        ctx.globalAlpha = 0.88;
        ctx.fillStyle = '#ff9f1c';
        ctx.beginPath();
        ctx.moveTo(rHead * 0.35, -rHead * 0.70 * corePulse);
        ctx.quadraticCurveTo(-rHead * 1.4, -rHead * 0.5, -rHead * 2.0 * corePulse, 0);
        ctx.quadraticCurveTo(-rHead * 1.4, rHead * 0.5, rHead * 0.35, rHead * 0.70 * corePulse);
        ctx.arc(0, 0, rHead * 0.75 * corePulse, Math.PI * 0.38, -Math.PI * 0.38, true);
        ctx.closePath();
        ctx.fill();

        ctx.globalAlpha = 1.0;
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(0, 0, rHead * 0.56 * corePulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.restore();

        if (m.progress >= 1) {
          playSfx('meteor');
          state.screenShake = Math.max(state.screenShake, 0.36);

          // Scorching lingering lava crater on arena floor (capped for low GPU load)
          state.meteorCraters.push({
            x: m.tx, z: m.tz,
            radiusPx: m.splashWorldR * 12,
            life: 120, maxLife: 120
          });
          if (state.meteorCraters.length > 5) state.meteorCraters.shift();

          state.rocketExplosions.push({
            x: m.tx, z: m.tz, y: groundY + 0.5,
            life: 24, maxLife: 24, maxRadius: m.splashWorldR * 18
          });
          createGiftExplosion(m.tx, m.tz, '#ff5722', 10);
          createGiftExplosion(m.tx, m.tz, '#fde047', 5);

          for (const other of state.players) {
            if (other === m.attacker) continue;
            const d = Math.hypot(other.x - m.tx, other.z - m.tz);
            if (d <= m.splashWorldR + other.radius) {
              const kAng = Math.atan2(other.z - m.tz, other.x - m.tx);
              damagePlayer(other, m.damage, m.attacker, Math.cos(kAng) * 9.8, Math.sin(kAng) * 9.8, '#ff9100');
            }
          }
          state.meteorStrikes.splice(i, 1);
        }
      }

      // 6. LORD STORM — OPTIMIZED TORNADO FUNNEL + STORM CLOUD + TARGET LOCK
      for (let i = state.lordStorms.length - 1; i >= 0; i--) {
        const st = state.lordStorms[i];
        if (nowTs >= st.endTime || state.isWinnerPhase) {
          state.lordStorms.splice(i, 1);
          continue;
        }
        const step = dt * 60;

        if (!st.target || !state.playerMap.has(st.target.id)) {
          st.target = pickRandomEnemy(st.attacker);
        }

        st.orbitAngle += 0.065 * step;
        st.spin += 0.32 * step;
        if (st.target) {
          const toX = st.target.x - st.x;
          const toZ = st.target.z - st.z;
          const d = Math.max(0.1, Math.hypot(toX, toZ));
          const chaseSpeed = d > 1.8 ? 0.22 : 0.10;
          st.vx = st.vx * 0.86 + ((toX / d) * chaseSpeed + Math.cos(st.orbitAngle) * 0.04) * 0.14 * step;
          st.vz = st.vz * 0.86 + ((toZ / d) * chaseSpeed + Math.sin(st.orbitAngle) * 0.04) * 0.14 * step;
        } else {
          st.vx = Math.cos(st.orbitAngle) * 0.10;
          st.vz = Math.sin(st.orbitAngle) * 0.10;
        }
        st.x += st.vx * step;
        st.z += st.vz * step;

        const dArena = Math.hypot(st.x, st.z);
        if (dArena > rInner * 0.85) {
          const sc = (rInner * 0.85) / dArena;
          st.x *= sc;
          st.z *= sc;
        }

        if (st.target && state.playerMap.has(st.target.id)) {
          drawTargetLockReticle(ctx, st.target.x, st.target.z, st.target.radius * 1.15, '#a855f7', nowTs, tiltY, 0.82);
        }

        // Continuous vortex pull + periodic tornado wind & lightning damage
        for (const other of state.players) {
          if (other === st.attacker) continue;
          const dx = st.x - other.x;
          const dz = st.z - other.z;
          const dist = Math.hypot(dx, dz);
          if (dist < st.reachWorld + other.radius + 1.4 && dist > 0.15) {
            const pull = 0.28 * step;
            const tangX = -dz / dist;
            const tangZ = dx / dist;
            other.vx += (dx / dist) * pull + tangX * 0.35 * step;
            other.vz += (dz / dist) * pull + tangZ * 0.35 * step;
          }
        }

        if (nowTs >= st.nextTickAt) {
          st.nextTickAt = nowTs + 420;
          let hitAny = false;
          for (const other of state.players) {
            if (other === st.attacker) continue;
            const dx = other.x - st.x;
            const dz = other.z - st.z;
            const dist = Math.hypot(dx, dz);
            if (dist <= st.reachWorld + other.radius) {
              hitAny = true;
              const ang = Math.atan2(dz, dx) + 1.15;
              damagePlayer(other, Math.max(10, Math.round(st.damage * 0.36)), st.attacker, Math.cos(ang) * 7.5, Math.sin(ang) * 7.5, '#c084fc');
              if (Math.random() < 0.38) {
                state.lightningEffects.push(createRealisticLightningBolt(other.x, other.z, st.funnelHeight, {
                  outer: '#7c3aed', mid: '#c084fc', core: '#f0f9ff'
                }));
                playSfx('zap');
              }
            }
          }
          if (hitAny) state.screenShake = Math.max(state.screenShake, 0.18);
        }

        // RENDER OPTIMIZED TORNADO FUNNEL (no per-frame createRadialGradient, lightweight 9-segment spine)
        const remainAlpha = Math.min(1, (st.endTime - nowTs) / 600);
        const baseFloor = getBowlY(st.x, st.z) + 0.12;
        const spineCount = 9;
        const spine = [];
        for (let l = 0; l < spineCount; l++) {
          const frac = l / (spineCount - 1);
          const wy = baseFloor + frac * st.funnelHeight;
          const swayX = Math.sin(st.spin * 0.32 + frac * 4.2) * (0.18 + Math.pow(frac, 1.35) * 1.45);
          const swayZ = Math.cos(st.spin * 0.27 + frac * 3.6) * (0.14 + Math.pow(frac, 1.35) * 1.05);
          const sp = project3D(st.x + swayX, wy, st.z + swayZ);
          const radiusPx = (10 + Math.pow(frac, 1.55) * 58 + Math.sin(frac * Math.PI) * 7) * sp.scale;
          spine.push({ x: sp.x, y: sp.y, r: radiusPx, scale: sp.scale, frac });
        }

        ctx.save();
        // 1. Lightweight swirling dust ring at ground contact
        const basePt = spine[0];
        ctx.save();
        ctx.translate(basePt.x, basePt.y);
        ctx.scale(1, tiltY);
        const dustR = 34 * basePt.scale;
        ctx.globalAlpha = 0.28 * remainAlpha;
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(0, 0, dustR, 0, Math.PI * 2);
        ctx.fill();
        for (let g = 0; g < 2; g++) {
          const ga = st.spin * 1.5 + g * Math.PI;
          ctx.beginPath();
          ctx.arc(0, 0, dustR * (0.62 + g * 0.22), ga, ga + 1.55);
          ctx.strokeStyle = g === 0 ? '#e2e8f0' : '#7dd3fc';
          ctx.globalAlpha = 0.6 * remainAlpha;
          ctx.lineWidth = Math.max(1.5, 2.3 * basePt.scale);
          ctx.stroke();
        }
        ctx.restore();

        // 2. Tapered translucent Tornado Funnel silhouette
        ctx.beginPath();
        for (let l = 0; l < spineCount; l++) {
          const pt = spine[l];
          if (l === 0) ctx.moveTo(pt.x - pt.r, pt.y);
          else ctx.lineTo(pt.x - pt.r, pt.y);
        }
        for (let l = spineCount - 1; l >= 0; l--) {
          const pt = spine[l];
          ctx.lineTo(pt.x + pt.r, pt.y);
        }
        ctx.closePath();
        const topPt = spine[spineCount - 1];
        ctx.globalAlpha = 0.46 * remainAlpha;
        ctx.fillStyle = '#64748b';
        ctx.fill();

        // 3. Crisp helical wind whip arcs along the funnel
        ctx.lineCap = 'round';
        for (let l = 0; l < spineCount; l++) {
          const pt = spine[l];
          const arcA = st.spin * (1.35 - pt.frac * 0.35) + l * 0.9;
          ctx.beginPath();
          ctx.ellipse(pt.x, pt.y, pt.r * 1.02, Math.max(3, pt.r * 0.33), 0, arcA, arcA + 1.9);
          ctx.strokeStyle = l % 3 === 0 ? '#f1f5f9' : (l % 3 === 1 ? '#bae6fd' : '#c4b5fd');
          ctx.globalAlpha = remainAlpha * (0.76 - pt.frac * 0.22);
          ctx.lineWidth = Math.max(1.4, (3.1 - pt.frac * 1.0) * pt.scale);
          ctx.stroke();
        }

        // 4. Lightweight rising debris specks
        if (st.debris) {
          for (const db of st.debris) {
            db.phase += db.speed * step;
            db.heightFrac += 0.012 * step;
            if (db.heightFrac > 0.92) db.heightFrac = 0.04;
            const idxF = db.heightFrac * (spineCount - 1);
            const idx0 = Math.min(spineCount - 2, Math.floor(idxF));
            const fracSub = idxF - idx0;
            const sA = spine[idx0], sB = spine[idx0 + 1];
            const cx = sA.x + (sB.x - sA.x) * fracSub;
            const cy = sA.y + (sB.y - sA.y) * fracSub;
            const orbitR = (sA.r + (sB.r - sA.r) * fracSub) * 1.18;
            const dx = cx + Math.cos(db.phase) * orbitR;
            const dy = cy + Math.sin(db.phase) * orbitR * 0.34;
            ctx.globalAlpha = remainAlpha * 0.72;
            ctx.fillStyle = db.color;
            ctx.beginPath();
            ctx.arc(dx, dy, db.size * sA.scale, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 5. Lightweight Storm Cloud Crown at top of tornado (3 flat translucent ellipses, no radial gradient)
        for (let c = 0; c < 3; c++) {
          const ca = st.spin * 0.18 + (c / 3) * Math.PI * 2;
          const ox = Math.cos(ca) * topPt.r * 0.45;
          const oy = Math.sin(ca) * topPt.r * 0.16;
          const puffR = topPt.r * (0.72 + (c % 2) * 0.18);
          ctx.globalAlpha = 0.56 * remainAlpha;
          ctx.fillStyle = c === 0 ? '#1e1b4b' : '#334155';
          ctx.beginPath();
          ctx.ellipse(topPt.x + ox, topPt.y + oy, puffR * 1.25, puffR * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 8. REALISTIC 3D FRACTAL BRANCHING LIGHTNING (IDENTIK GEARWARS)
      for (let i = state.lightningEffects.length - 1; i >= 0; i--) {
        const bolt = state.lightningEffects[i];
        const flicker = (Math.floor(bolt.life) % 3 === 0) ? 0.62 : 1.0;
        const alpha = Math.max(0, bolt.alpha * flicker);

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (bolt.branches && bolt.branches.length > 0) {
          for (const br of bolt.branches) {
            if (!br.points || br.points.length < 2) continue;
            const isPrimary = br.level === 1;
            ctx.beginPath();
            for (let p = 0; p < br.points.length; p++) {
              const sp = project3D(br.points[p].x, br.points[p].y, br.points[p].z);
              if (p === 0) ctx.moveTo(sp.x, sp.y);
              else ctx.lineTo(sp.x, sp.y);
            }
            ctx.globalAlpha = alpha * (isPrimary ? 0.34 : 0.22);
            ctx.strokeStyle = bolt.midColor;
            ctx.lineWidth = isPrimary ? 6.5 : 3.5;
            ctx.stroke();

            ctx.globalAlpha = alpha * (isPrimary ? 0.85 : 0.65);
            ctx.strokeStyle = bolt.coreColor;
            ctx.lineWidth = isPrimary ? 1.8 : 1.0;
            ctx.stroke();
          }
        }

        ctx.beginPath();
        for (let p = 0; p < bolt.points.length; p++) {
          const sp = project3D(bolt.points[p].x, bolt.points[p].y, bolt.points[p].z);
          if (p === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        }
        ctx.globalAlpha = alpha * 0.24;
        ctx.strokeStyle = bolt.outerColor;
        ctx.lineWidth = 17;
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.72;
        ctx.strokeStyle = bolt.midColor;
        ctx.lineWidth = 6.2;
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        const lastProj = project3D(bolt.endX, bolt.endY, bolt.endZ);
        const impactR = (14 + (bolt.maxLife - bolt.life) * 1.4) * lastProj.scale;
        ctx.globalAlpha = alpha * 0.36;
        ctx.beginPath();
        ctx.ellipse(lastProj.x, lastProj.y, impactR + 8, (impactR + 8) * tiltY, 0, 0, Math.PI * 2);
        ctx.fillStyle = bolt.midColor;
        ctx.fill();

        ctx.globalAlpha = alpha * 0.88;
        ctx.beginPath();
        ctx.arc(lastProj.x, lastProj.y, (10 + Math.random() * 5) * lastProj.scale, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.restore();

        bolt.life -= dt * 60;
        bolt.alpha = Math.max(0, bolt.life / bolt.maxLife);
        if (bolt.life <= 0) state.lightningEffects.splice(i, 1);
      }

      // 9. REALISTIC HIGH-ALTITUDE LAUNCH -> OVERHEAD ARCH PITCH-OVER -> HOMING DIVE ROCKETS
      for (let i = state.rocketsArray.length - 1; i >= 0; i--) {
        const r = state.rocketsArray[i];
        const step = dt * 60;
        let exploded = false;
        const prevX = r.x, prevY = r.y, prevZ = r.z;
        r.flightSec += dt;

        // Live target tracking & re-acquisition if original target is KO'd
        if (!r.target || !state.playerMap.has(r.target.id)) {
          r.target = pickRandomEnemy(r.caster);
        }
        if (r.target && state.playerMap.has(r.target.id)) {
          drawTargetLockReticle(ctx, r.target.x, r.target.z, r.target.radius * 1.08, '#ff6d00', nowTs, tiltY, r.phase === 'climb' ? 0.55 : 0.92);
          r.fallbackX = r.target.x;
          r.fallbackZ = r.target.z;
        }

        const destX = r.target ? r.target.x : r.fallbackX;
        const destZ = r.target ? r.target.z : r.fallbackZ;
        const destY = getBowlY(destX, destZ) + 0.72;

        if (r.phase === 'climb') {
          // Stage 1: Steep high-thrust vertical climb with subtle ballistic slowdown approaching apex
          const heightRatio = Math.min(1, r.y / Math.max(1, r.climbTargetY));
          const targetClimbSpeed = 0.48 - heightRatio * 0.17; // slows naturally near peak for weighty realism
          r.speed += (targetClimbSpeed - r.speed) * Math.min(1, dt * 5.0);

          // Begin gently curving outward near the upper 25% of climb so transition to apex arch is seamless
          if (heightRatio > 0.72) {
            const toX = destX - r.x;
            const toZ = destZ - r.z;
            const d2 = Math.hypot(toX, toZ) || 1;
            const nudge = dt * 0.65;
            r.dx += (toX / d2) * nudge;
            r.dz += (toZ / d2) * nudge;
            r.dy -= dt * 0.28;
            const invL = 1 / (Math.hypot(r.dx, r.dy, r.dz) || 1);
            r.dx *= invL; r.dy *= invL; r.dz *= invL;
          }

          r.x += r.dx * r.speed * step;
          r.y += r.dy * r.speed * step;
          r.z += r.dz * r.speed * step;

          if ((r.y >= r.climbTargetY && r.flightSec >= r.climbMinSec) || r.flightSec >= r.climbMinSec + 0.45) {
            r.phase = 'curve';
            r.curveSec = 0;
          }
        } else {
          // Stage 2 & 3: Realistic 3D high-altitude pitch-over curve -> supersonic homing dive onto target
          r.curveSec += dt;
          const toX = destX - r.x;
          const toY = destY - r.y;
          const toZ = destZ - r.z;
          const dist3d = Math.hypot(toX, toY, toZ) || 0.0001;
          const dist2d = Math.hypot(toX, toZ);
          const tx = toX / dist3d;
          const ty = toY / dist3d;
          const tz = toZ / dist3d;

          // True 3D spherical direction steering (Rodrigues rotation) for graceful, physically authentic curve
          let dot = Math.max(-1, Math.min(1, r.dx * tx + r.dy * ty + r.dz * tz));
          const angBetween = Math.acos(dot);

          // Wide realistic overhead arch turn rate near apex, tightening smoothly into lock-on dive
          let turnRateRadSec;
          if (r.phase === 'curve') {
            turnRateRadSec = 2.65 + Math.min(2.2, r.curveSec * 3.2);
            // Smooth moderate cruise speed through the top curve so the parabolic arch is dramatic & readable
            const curveCruise = 0.30 + Math.min(0.14, r.curveSec * 0.25);
            r.speed += (curveCruise - r.speed) * Math.min(1, dt * 4.5);
            if (r.dy <= -0.15 || r.curveSec >= 0.52) {
              r.phase = 'dive';
            }
          } else {
            turnRateRadSec = dist3d < 5.5 ? 9.5 : 5.6;
            // Afterburner dive acceleration straight toward target
            r.speed = Math.min(r.maxDiveSpeed, r.speed + 0.022 * step);
          }

          const maxRot = turnRateRadSec * dt;
          if (angBetween > 0.001) {
            // Cross product axis = current dir x target dir
            let ax = r.dy * tz - r.dz * ty;
            let ay = r.dz * tx - r.dx * tz;
            let az = r.dx * ty - r.dy * tx;
            let aLen = Math.hypot(ax, ay, az);
            if (aLen < 0.001) {
              // Antiparallel fallback: pitch gracefully outward along initial spread azimuth
              ax = -Math.sin(r.spreadAng);
              ay = 0;
              az = Math.cos(r.spreadAng);
              aLen = 1;
            }
            ax /= aLen; ay /= aLen; az /= aLen;
            const rot = Math.min(angBetween, maxRot);
            const c = Math.cos(rot);
            const s = Math.sin(rot);
            // Rodrigues' rotation formula (v_rot = v*c + (a x v)*s + a*(a.v)*(1-c))
            const cxvX = ay * r.dz - az * r.dy;
            const cxvY = az * r.dx - ax * r.dz;
            const cxvZ = ax * r.dy - ay * r.dx;
            const ndx = r.dx * c + cxvX * s;
            const ndy = r.dy * c + cxvY * s;
            const ndz = r.dz * c + cxvZ * s;
            const invN = 1 / (Math.hypot(ndx, ndy, ndz) || 1);
            r.dx = ndx * invN;
            r.dy = ndy * invN;
            r.dz = ndz * invN;
          }

          r.x += r.dx * r.speed * step;
          r.y += r.dy * r.speed * step;
          r.z += r.dz * r.speed * step;

          const floorHere = getBowlY(r.x, r.z);
          const hitR = r.target ? Math.max(1.25, r.target.radius + 0.65) : 1.15;
          if (dist3d <= hitR || (r.y <= floorHere + 0.45 && dist2d <= hitR + 0.8) || r.y <= floorHere + 0.1 || r.flightSec > 4.2) {
            // Detonate Rocket!
            const hitX = r.target && dist2d < 2.2 ? r.target.x : r.x;
            const hitZ = r.target && dist2d < 2.2 ? r.target.z : r.z;
            state.rocketExplosions.push({
              x: hitX, z: hitZ, y: getBowlY(hitX, hitZ) + 0.55,
              life: 24, maxLife: 24, maxRadius: 50
            });
            createGiftExplosion(hitX, hitZ, '#ff9100', 16);
            state.screenShake = Math.max(state.screenShake, 0.26);
            playSfx('boom');
            for (const tgt of state.players) {
              if (tgt === r.caster) continue;
              const d = Math.hypot(tgt.x - hitX, tgt.z - hitZ);
              if (d <= 2.95 + tgt.radius) {
                const ang = Math.atan2(tgt.z - hitZ, tgt.x - hitX);
                damagePlayer(tgt, r.damage, r.caster, Math.cos(ang) * 8.2, Math.sin(ang) * 8.2, '#fb923c');
              }
            }
            state.rocketsArray.splice(i, 1);
            exploded = true;
          }
        }

        if (!exploded) {
          // Record smooth 3D trajectory points for curved smoke contrail ribbon
          r.trail.push({ x: r.x, y: r.y, z: r.z });
          if (r.trail.length > 26) r.trail.shift();

          r.trailTick++;
          if (r.trailTick % 2 === 0) {
            const isBoost = r.phase === 'climb' || r.phase === 'dive';
            state.particlesArray.push({
              x: r.x - r.dx * 0.25,
              y: r.y - r.dy * 0.25,
              z: r.z - r.dz * 0.25,
              vx: (Math.random() - 0.5) * 0.045,
              vy: 0.015 + Math.random() * 0.035,
              vz: (Math.random() - 0.5) * 0.045,
              radius: isBoost ? (2.5 + Math.random() * 2.4) : (2.0 + Math.random() * 1.8),
              color: Math.random() < 0.45 ? '#ff9100' : (Math.random() < 0.45 ? '#fde047' : '#e2e8f0'),
              alpha: isBoost ? 0.85 : 0.68,
              decay: 0.042
            });
          }

          // Render smooth tapered curved contrail ribbon along the high-altitude arc
          if (r.trail.length >= 2) {
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            for (let tIdx = 1; tIdx < r.trail.length; tIdx++) {
              const frac = tIdx / r.trail.length;
              const pA = project3D(r.trail[tIdx - 1].x, r.trail[tIdx - 1].y, r.trail[tIdx - 1].z);
              const pB = project3D(r.trail[tIdx].x, r.trail[tIdx].y, r.trail[tIdx].z);
              if (!pA.visible && !pB.visible) continue;
              // Soft white smoke vapor ribbon
              ctx.beginPath();
              ctx.moveTo(pA.x, pA.y);
              ctx.lineTo(pB.x, pB.y);
              ctx.strokeStyle = frac > 0.72
                ? `rgba(255, 196, 70, ${frac * 0.65})`
                : `rgba(226, 232, 240, ${frac * 0.48})`;
              ctx.lineWidth = Math.max(1.2, (1.5 + frac * 4.4) * pB.scale);
              ctx.stroke();
            }
            ctx.restore();
          }

          // Altitude-aware ground shadow (shrinks & softens as rocket climbs high!)
          const floorY = getBowlY(r.x, r.z);
          const alt = Math.max(0, r.y - floorY);
          const altFade = Math.max(0.14, 1 - alt / 22);
          const rFloor = project3D(r.x, floorY + 0.1, r.z);
          ctx.save();
          ctx.globalAlpha = 0.28 * altFade;
          ctx.fillStyle = '#000000';
          ctx.beginPath();
          ctx.ellipse(rFloor.x, rFloor.y, (4.5 + 4.5 * altFade) * rFloor.scale, (2.6 + 2.4 * altFade) * rFloor.scale * tiltY, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Smooth screen-space nose alignment along 3D curved tangent
          const pPrev = project3D(prevX, prevY, prevZ);
          const pNow = project3D(r.x, r.y, r.z);
          if (Math.hypot(pNow.x - pPrev.x, pNow.y - pPrev.y) > 0.25) {
            const rawAng = Math.atan2(pNow.y - pPrev.y, pNow.x - pPrev.x);
            let aDiff = rawAng - r.screenAngle;
            while (aDiff > Math.PI) aDiff -= Math.PI * 2;
            while (aDiff < -Math.PI) aDiff += Math.PI * 2;
            r.screenAngle += aDiff * Math.min(1, dt * 18);
          }
          drawRocketSprite(ctx, pNow.x, pNow.y, r.screenAngle, pNow.scale * 0.98);
        }
      }

      // 10. REALISTIC MULTI-STAGE FIREBALL & SHOCKWAVE EXPLOSIONS (ROKET & METEOR)
      for (let i = state.rocketExplosions.length - 1; i >= 0; i--) {
        const exp = state.rocketExplosions[i];
        const progress = 1 - (exp.life / exp.maxLife);
        const alpha = Math.max(0, exp.life / exp.maxLife);
        const ep = project3D(exp.x, exp.y, exp.z);
        const ringR = exp.maxRadius * (0.26 + Math.pow(progress, 0.72) * 0.96) * ep.scale;

        ctx.save();
        // Expanding billowing smoke & fiery bloom gradient
        const fireGrad = ctx.createRadialGradient(ep.x, ep.y, ringR * 0.06, ep.x, ep.y, ringR);
        fireGrad.addColorStop(0, `rgba(255, 255, 230, ${alpha * (progress < 0.5 ? 0.96 : 0.55)})`);
        fireGrad.addColorStop(0.28, `rgba(255, 196, 0, ${alpha * 0.85})`);
        fireGrad.addColorStop(0.58, `rgba(255, 69, 0, ${alpha * 0.62})`);
        fireGrad.addColorStop(0.84, `rgba(41, 37, 36, ${alpha * 0.42})`);
        fireGrad.addColorStop(1, 'rgba(15, 15, 20, 0)');
        ctx.fillStyle = fireGrad;
        ctx.beginPath();
        ctx.arc(ep.x, ep.y, ringR, 0, Math.PI * 2);
        ctx.fill();

        // Ground blast shockwave ring
        ctx.globalAlpha = alpha * 0.88;
        ctx.beginPath();
        ctx.ellipse(ep.x, ep.y, ringR * 1.18, ringR * 1.18 * tiltY, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = Math.max(1.5, 4.8 * alpha * ep.scale);
        ctx.stroke();
        ctx.restore();

        exp.life -= dt * 60;
        if (exp.life <= 0) state.rocketExplosions.splice(i, 1);
      }

      // 11. FLOATING DAMAGE & SKILL CALLOUT TEXTS (-100 / -200 / KO!)
      for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
        const ft = state.floatingTexts[i];
        const step = dt * 60;
        ft.y += ft.vy * step;
        ft.life -= step;
        const alpha = Math.max(0, Math.min(1, ft.life / (ft.maxLife * 0.65)));
        const fp = project3D(ft.x, ft.y, ft.z);

        ctx.save();
        ctx.globalAlpha = alpha;
        const fontPx = Math.max(10, Math.round(ft.size * fp.scale));
        ctx.font = `900 ${fontPx}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(2.6, fontPx * 0.22);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.92)';
        ctx.strokeText(ft.text, fp.x, fp.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, fp.x, fp.y);
        ctx.restore();

        if (ft.life <= 0) state.floatingTexts.splice(i, 1);
      }

      // 10. WINNER CELEBRATION FIREWORKS & CONFETTI OVER THE CENTER OF THE ARENA
      if (state.winnerFireworks.length > 0) {
        for (let i = state.winnerFireworks.length - 1; i >= 0; i--) {
          const fw = state.winnerFireworks[i];
          fw.x += fw.vx * step;
          fw.y += fw.vy * step;
          fw.vy += 0.095 * step;
          fw.vx *= Math.pow(0.965, step);
          fw.vy *= Math.pow(0.965, step);
          fw.life -= step;
          if (fw.life <= 0) {
            state.winnerFireworks.splice(i, 1);
            continue;
          }
          const a = Math.max(0, Math.min(1, fw.life / fw.maxLife));
          ctx.save();
          ctx.globalAlpha = a;
          ctx.fillStyle = fw.color;
          ctx.shadowColor = fw.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(fw.x, fw.y, fw.size * (0.45 + 0.55 * a), 0, Math.PI * 2);
          ctx.fill();
          // Bright trailing sparkle tail
          ctx.strokeStyle = fw.color;
          ctx.lineWidth = Math.max(1.2, fw.size * 0.55);
          ctx.beginPath();
          ctx.moveTo(fw.x, fw.y);
          ctx.lineTo(fw.x - fw.vx * 2.2, fw.y - fw.vy * 2.2);
          ctx.stroke();
          ctx.restore();
        }
      }

      if (state.winnerConfetti.length > 0) {
        for (let i = state.winnerConfetti.length - 1; i >= 0; i--) {
          const cf = state.winnerConfetti[i];
          cf.x += cf.vx * step;
          cf.y += cf.vy * step;
          cf.vy += 0.075 * step;
          cf.vx *= Math.pow(0.985, step);
          cf.rot += cf.vrot * step;
          cf.wobble += 0.16 * step;
          cf.life -= step;
          if (cf.life <= 0) {
            state.winnerConfetti.splice(i, 1);
            continue;
          }
          const a = Math.max(0, Math.min(1, cf.life / (cf.maxLife * 0.35)));
          const flipScale = 0.25 + 0.75 * Math.abs(Math.cos(cf.wobble));
          ctx.save();
          ctx.globalAlpha = a;
          ctx.translate(cf.x, cf.y);
          ctx.rotate(cf.rot);
          ctx.scale(1, flipScale);
          ctx.fillStyle = cf.color;
          ctx.fillRect(-cf.w * 0.5, -cf.h * 0.5, cf.w, cf.h);
          ctx.restore();
        }
      }
    }

    // =========================================================================
    // 12. CAMERA RIG & RESPONSIVE RESIZE
    // =========================================================================
    function updateCamera(dt) {
      state.cameraTime += dt;
      const asp = camera.aspect || (9 / 16);
      const portraitScale = asp < 0.56
        ? Math.min(1.26, 0.56 / Math.max(0.42, asp))
        : (asp > 0.85 ? Math.max(0.62, 0.56 / asp) : 1.0);
      const zoomPct = Math.max(65, Math.min(185, Number(hostSettings.cameraZoomPct) || 100));
      const camScale = portraitScale * (100 / zoomPct);

      let baseX = 0, baseY = 45.5 * camScale, baseZ = 32.0 * camScale;
      let lookY = -0.3;
      let lerpSpeed = 6;

      if (hostSettings.cameraPreset === 'top') {
        baseX = 0;
        baseY = 56.5 * camScale;
        baseZ = 5.5 * camScale;
        lookY = 0;
      } else if (hostSettings.cameraPreset === 'cinematic') {
        baseX = Math.sin(state.cameraTime * 0.35) * 9.5 * camScale;
        baseY = (43.5 + Math.cos(state.cameraTime * 0.25) * 3.5) * camScale;
        baseZ = (36.0 + Math.cos(state.cameraTime * 0.35) * 4.0) * camScale;
        lookY = -0.2;
      } else if (hostSettings.cameraPreset === 'free') {
        const yaw = Number.isFinite(Number(hostSettings.freeCamYaw)) ? Number(hostSettings.freeCamYaw) : 0;
        const pitch = Math.max(0.18, Math.min(1.52, Number.isFinite(Number(hostSettings.freeCamPitch)) ? Number(hostSettings.freeCamPitch) : 0.96));
        const dist = Math.max(12.0, Math.min(82.0, Number.isFinite(Number(hostSettings.freeCamDist)) ? Number(hostSettings.freeCamDist) : 48.0));
        const horiz = Math.cos(pitch) * dist;
        baseX = Math.sin(yaw) * horiz;
        baseY = Math.sin(pitch) * dist;
        baseZ = Math.cos(yaw) * horiz;
        lookY = -0.35;
        lerpSpeed = 14;
      }

      let shakeX = 0, shakeY = 0;
      if (state.screenShake > 0.001) {
        shakeX = (Math.random() - 0.5) * state.screenShake * 2.2;
        shakeY = (Math.random() - 0.5) * state.screenShake * 2.2;
        state.screenShake = Math.max(0, state.screenShake - dt * 1.4);
      }

      _camTargetVec.set(baseX + shakeX, baseY + shakeY, baseZ);
      const camAlpha = 1 - Math.exp(-lerpSpeed * dt);
      camera.position.lerp(_camTargetVec, camAlpha);
      camera.lookAt(0, lookY, 0);
    }

    function handleResize() {
      const frame = document.getElementById('gameFrame');
      const rect = frame.getBoundingClientRect();
      const w = Math.max(100, rect.width);
      const h = Math.max(100, rect.height);
      const isSmooth = !!hostSettings.liveSmoothMode;
      const nativeDpr = window.devicePixelRatio || 1;
      const webglDpr = isSmooth ? 1.0 : Math.min(nativeDpr, 2);
      if (renderer.getPixelRatio() !== webglDpr) {
        renderer.setPixelRatio(webglDpr);
      }
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      // Sync 2D VFX overlay canvas cleanly with DPR
      const dpr = isSmooth ? Math.min(nativeDpr, 1.15) : Math.min(nativeDpr, 2);
      vfxWidth = w;
      vfxHeight = h;
      vfxCanvas.width = Math.round(w * dpr);
      vfxCanvas.height = Math.round(h * dpr);
      vfxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Responsive HUD scaling matching gearwars.html
      const uiScale = Math.max(0.62, Math.min(1.08, w / 390));
      frame.style.setProperty('--ui-scale', uiScale.toFixed(3));
    }
    window.addEventListener('resize', handleResize);

    // =========================================================================
    // 13. GIFT MATCHING, TIKTOK LIVE EVENTS & ANDROID BRIDGE
    // =========================================================================
    function findMatchingGiftRule(giftName, diamondCost) {
      const nameClean = String(giftName || '').replace(/[^\p{L}\p{N}\s]/gu, '').trim().toLowerCase();
      const rules = hostSettings.giftRules || [];
      // 1. Score keyword matches: exact match > longest matching keyword > diamond cost match
      // Prevents shorter keywords like "donut" from hijacking "donut 2x" (lord_storm)!
      let bestKwRule = null;
      let bestKwScore = -1;
      for (const r of rules) {
        const kw = String(r.keyword || '').replace(/[^\p{L}\p{N}\s]/gu, '').trim().toLowerCase();
        if (!kw) continue;
        const isExact = nameClean === kw;
        const isSub = !isExact && nameClean.includes(kw);
        if (!isExact && !isSub) continue;
        const minD = Number(r.minDiamonds) || 0;
        const meetsDiamond = diamondCost >= minD ? 1 : 0;
        const score = (isExact ? 100000 : 0) + kw.length * 1000 + meetsDiamond * 200 + minD;
        if (score > bestKwScore) {
          bestKwScore = score;
          bestKwRule = r;
        }
      }
      if (bestKwRule) return bestKwRule;

      // 2. Fallback: highest minDiamonds rule <= diamondCost
      let best = null;
      for (const r of rules) {
        const minD = Number(r.minDiamonds) || 0;
        if (diamondCost >= minD) {
          if (!best || minD >= (Number(best.minDiamonds) || 0)) best = r;
        }
      }
      return best;
    }

    function extractEventIdentity(data, fallbackName = 'Pemain') {
      const uid = data && (data.uniqueId || data.username || data.userId || data.nickname);
      const name = (data && (data.nickname || data.uniqueId || data.username || data.userId)) || fallbackName;
      const avatar = (data && (data.profilePic || data.profilePictureUrl || data.userAvatar || data.avatarUrl)) || '';
      const key = String(uid || name).trim().toLowerCase();
      return { uid: uid || name, name, avatar, key };
    }

    const _gsRecentEvents = new Map();
    function isGangsingDuplicate(key, windowMs) {
      const now = Date.now();
      const prev = _gsRecentEvents.get(key);
      if (prev && (now - prev) < windowMs) return true;
      _gsRecentEvents.set(key, now);
      if (_gsRecentEvents.size > 200) {
        const oldest = _gsRecentEvents.keys().next().value;
        _gsRecentEvents.delete(oldest);
      }
      return false;
    }

    function handleMemberEvent(data) {
      if (!data || state.isWinnerPhase) return;
      const { uid, name, avatar, key } = extractEventIdentity(data, 'Pemain');
      if (!uid) return;
      const existed = state.playerMap.has(key);
      const wasEliminated = !existed && state.eliminatedIds.has(key);
      const p = spawnOrGetPlayer(uid, name, avatar, 0);
      state.eliminatedIds.delete(key);
      if (!existed) {
        showToast(wasEliminated ? `🔄 ${p.name} kembali masuk arena!` : `🌀 ${p.name} masuk arena Gangsing 3D!`, p.avatarUrl);
      }
    }

    function handleLikeEvent(data) {
      if (!data || state.isWinnerPhase) return;
      const { uid, name, avatar, key } = extractEventIdentity(data, 'Pemain');
      if (!uid) return;
      const count = Math.max(1, Number(data.likeCount || data.count || 1) || 1);
      if (isGangsingDuplicate(`like:${key}:${count}`, 700)) return;
      state.totalLikes += count;

      const existed = state.playerMap.has(key);
      const wasEliminated = !existed && state.eliminatedIds.has(key);
      const p = spawnOrGetPlayer(uid, name, avatar, Math.min(40, count * 2));
      state.eliminatedIds.delete(key);
      if (wasEliminated) {
        showToast(`🔄 ${p.name} respawn lewat Tap-Tap!`, p.avatarUrl);
      } else if (!existed) {
        showToast(`🌀 ${p.name} masuk arena lewat Tap-Tap!`, p.avatarUrl);
      }

      const tapRule = (hostSettings.giftRules || []).find((r) => Number(r.minDiamonds) === 0);
      if (tapRule && tapRule.trigger !== 'none') {
        triggerSkillEffect(p, tapRule.trigger, tapRule.damage, tapRule.durationSec, Math.min(4, tapRule.count || 2));
      }
      updateHudStats();
    }

    function handleChatEvent(data) {
      if (!data || state.isWinnerPhase) return;
      const { uid, name, avatar, key } = extractEventIdentity(data, 'Pemain');
      if (!uid) return;
      const msg = String(data.comment || data.message || '').toLowerCase().trim();
      if (isGangsingDuplicate(`chat:${key}:${msg}`, 1200)) return;
      const existed = state.playerMap.has(key);
      const wasEliminated = !existed && state.eliminatedIds.has(key);
      const p = spawnOrGetPlayer(uid, name, avatar, 5);
      state.eliminatedIds.delete(key);
      if (wasEliminated) {
        showToast(`🔄 ${p.name} respawn lewat Komentar!`, p.avatarUrl);
      }

      if (msg.includes('seruduk') || msg.includes('serang')) {
        triggerSkillEffect(p, 'seruduk', 14, 3, 2);
      } else if (msg.includes('tembak')) {
        triggerSkillEffect(p, 'tembak', 5, 3, 3);
      } else if (msg.includes('acak')) {
        triggerSkillEffect(p, 'acak', 12, 3, 2);
      } else if (msg.includes('petir')) {
        triggerSkillEffect(p, 'petir', 25, 3, 1);
      }
    }

    function handleGiftEvent(data) {
      if (!data || state.isWinnerPhase) return;
      // Only skip unfinished combo streak when repeatEnd is explicitly false
      if (data.giftType === 1 && data.repeatEnd === false) return;
      const { uid, name, avatar, key } = extractEventIdentity(data, 'Sultan');
      if (!uid) return;
      const rawGiftName = data.giftName || data.gift || 'Gift';
      const repeatCount = Math.max(1, Number(data.repeatCount ?? data.giftCount ?? data.count ?? 1) || 1);
      const rawUnitCoins = Math.max(0, Number(data.coinCount ?? data.diamondCount ?? data.diamonds ?? data.coins ?? 0) || 0);
      const explicitTotal = Number(data.totalDiamonds ?? data.totalCoins ?? 0) || 0;
      const totalDiamonds = explicitTotal > 0 ? explicitTotal : (rawUnitCoins > 0 ? rawUnitCoins * repeatCount : repeatCount);
      if (isGangsingDuplicate(`gift:${key}:${rawGiftName}:${repeatCount}:${totalDiamonds}`, 1200)) return;
      const effectiveGiftName = (repeatCount > 1 && rawGiftName && !/\b\d+\s*x\b|\bx\s*\d+\b/i.test(rawGiftName))
        ? `${rawGiftName} ${repeatCount}x`
        : rawGiftName;
      const bonusPoints = Math.max(POINTS_PER_DIAMOND, totalDiamonds * POINTS_PER_DIAMOND);

      const p = spawnOrGetPlayer(uid, name, avatar, bonusPoints);
      state.eliminatedIds.delete(key);
      const rule = findMatchingGiftRule(effectiveGiftName, totalDiamonds);
      if (rule && rule.trigger !== 'none') {
        triggerSkillEffect(p, rule.trigger, rule.damage, rule.durationSec, rule.count);
        const tLabel = (TRIGGER_META[rule.trigger] && TRIGGER_META[rule.trigger].label) || rule.trigger;
        showToast(`🎁 ${p.name} kirim ${effectiveGiftName} (${totalDiamonds}💎) → ${tLabel}!`, p.avatarUrl, 'gift');
      } else {
        showToast(`🎁 ${p.name} kirim ${effectiveGiftName} (+${bonusPoints} poin)!`, p.avatarUrl, 'gift');
      }
      updateHudStats();
    }

    // Android WebView Native Event Bridge (matches gearwars.html & FloatingChatService)
    window.triggerSocketEvent = function (eventName, payload) {
      try {
        const data = typeof payload === 'string' ? JSON.parse(payload) : (payload || {});
        if (eventName === 'member' || eventName === 'viewer-join' || eventName === 'join') handleMemberEvent(data);
        else if (eventName === 'like') handleLikeEvent(data);
        else if (eventName === 'chat' || eventName === 'comment') handleChatEvent(data);
        else if (eventName === 'gift') handleGiftEvent(data);
      } catch (e) {
        console.warn('triggerSocketEvent err', e);
      }
    };

    // Socket.IO connection (exact same join-room protocol as gearwars.html & Demo/Live Server)
    let socket = null;
    function connectSocket() {
      const params = new URLSearchParams(window.location.search);
      const room = (params.get('room') || localStorage.getItem('room') || '').replace(/^@+/, '').trim();
      const isLocalAsset = window.location.protocol === 'file:' || window.location.hostname === 'appassets.androidplatform.net';
      const server = (params.get('server') || atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=')).trim();
      const dot = document.getElementById('statusDot');
      const txt = document.getElementById('statusText');

      if (!server || typeof io !== 'function') {
        txt.textContent = room ? `Lokal (@${room})` : 'Mode Lokal / Bridge';
        return;
      }
      try {
        socket = io(server, {
          query: { room },
          transports: ['websocket', 'polling'],
          reconnection: true
        });
        window.socket = socket;
        socket.on('connect', () => {
          dot.classList.add('connected');
          txt.textContent = room ? `LIVE @${room}` : 'Terhubung';
          if (room) {
            socket.emit('join-room', { room });
          }
        });
        socket.on('disconnect', () => {
          dot.classList.remove('connected');
          txt.textContent = 'Terputus...';
        });
        socket.on('member', handleMemberEvent);
        socket.on('viewer-join', handleMemberEvent);
        socket.on('join', handleMemberEvent);
        socket.on('like', handleLikeEvent);
        socket.on('chat', handleChatEvent);
        socket.on('comment', handleChatEvent);
        socket.on('gift', handleGiftEvent);
      } catch (_) {
        txt.textContent = 'Mode Lokal';
      }
    }

    // =========================================================================
    // 14. HUD, RANKING, TOASTS & ROUND TIMER
    // =========================================================================
    function showToast(text, avatarUrl = '', type = '') {
      if (!hostSettings.notificationsEnabled) return;
      const box = document.getElementById('toastContainer');
      const el = document.createElement('div');
      el.className = 'toast' + (type ? ' ' + type : '');
      if (avatarUrl) {
        const img = document.createElement('img');
        img.className = 'toast-avatar';
        img.src = avatarUrl;
        img.onerror = () => { img.style.display = 'none'; };
        el.appendChild(img);
      }
      const span = document.createElement('span');
      span.textContent = text;
      el.appendChild(span);
      box.appendChild(el);
      while (box.children.length > 3) box.removeChild(box.firstChild);
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 3200);
    }

    function formatTime(sec) {
      const s = Math.max(0, Math.floor(sec));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
    }

    function updateHudStats() {
      document.getElementById('playerCount').textContent = state.players.length;
      document.getElementById('totalLikes').textContent = state.totalLikes;
      document.getElementById('timeDisplay').textContent = formatTime(state.roundTimeLeft);

      const sorted = state.players.slice().sort((a, b) => b.points - a.points);
      const leader = sorted[0];
      const totalPts = sorted.reduce((sum, p) => sum + Math.max(0, p.points), 0);

      if (leader) {
        document.getElementById('leaderName').textContent = `${leader.name} (${Math.round(leader.points)})`;
        const pct = totalPts > 0 ? Math.min(100, Math.round((leader.points / totalPts) * 100)) : 0;
        document.getElementById('leaderBar').style.width = pct + '%';
      } else {
        document.getElementById('leaderName').textContent = 'Menunggu...';
        document.getElementById('leaderBar').style.width = '0%';
      }

      const rankList = document.getElementById('rankingList');
      rankList.innerHTML = '';
      sorted.slice(0, 6).forEach((p, idx) => {
        const row = document.createElement('div');
        row.className = 'rank-item';
        const hex = '#' + p.colorHex.toString(16).padStart(6, '0');
        row.innerHTML = `<span class="rank-name"><span class="rank-dot" style="background:${hex}"></span>${idx + 1}. ${escapeHtml(p.name)}</span><span class="rank-score">${Math.round(p.points)}</span>`;
        rankList.appendChild(row);
      });
    }

    function escapeHtml(str) {
      return String(str || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
    }

    function spawnWinnerCelebrationBurst(isInitial = false) {
      const cx = vfxWidth * 0.5;
      const cy = vfxHeight * 0.5;
      const palette = ['#fde047', '#facc15', '#38f9d7', '#f472b6', '#38bdf8', '#fb923c', '#ffffff'];

      // 3D golden shockwave & spark fountain right in the center of the arena
      spawnShockwave(0, 0, isInitial ? 0xfacc15 : 0x38bdf8, isInitial ? 9.5 : 7.0, 0.72);
      spawnSparks(0, getBowlY(0, 0) + 1.1, 0, 0xfacc15, isInitial ? 28 : 16, isInitial ? 12 : 9);
      spawnSparks(0, getBowlY(0, 0) + 1.3, 0, 0x38f9d7, isInitial ? 16 : 10, 10);

      // 2D celebratory confetti ribbons bursting outward from center of arena
      const confettiCount = isInitial ? 52 : 24;
      for (let i = 0; i < confettiCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (isInitial ? 2.6 : 1.9) + Math.random() * 5.8;
        state.winnerConfetti.push({
          x: cx + (Math.random() - 0.5) * 34,
          y: cy + (Math.random() - 0.5) * 24,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (2.2 + Math.random() * 2.8),
          w: 5 + Math.random() * 6,
          h: 3 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.28,
          wobble: Math.random() * Math.PI * 2,
          color: palette[Math.floor(Math.random() * palette.length)],
          life: 65 + Math.random() * 55,
          maxLife: 115
        });
      }

      // 2D celebratory firework star-bursts popping around the compact center trophy card
      const burstCount = isInitial ? 3 : 2;
      for (let b = 0; b < burstCount; b++) {
        const bAng = (b / burstCount) * Math.PI * 2 + Math.random() * 0.8;
        const bDist = 55 + Math.random() * 65;
        const bx = cx + Math.cos(bAng) * bDist;
        const by = cy + Math.sin(bAng) * bDist * 0.78;
        const bColor = palette[Math.floor(Math.random() * palette.length)];
        const sparks = 18;
        for (let s = 0; s < sparks; s++) {
          const sa = (s / sparks) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
          const ss = 1.8 + Math.random() * 4.2;
          state.winnerFireworks.push({
            x: bx,
            y: by,
            vx: Math.cos(sa) * ss,
            vy: Math.sin(sa) * ss - 0.8,
            size: 2.2 + Math.random() * 2.2,
            color: s % 3 === 0 ? '#ffffff' : bColor,
            life: 28 + Math.random() * 24,
            maxLife: 50
          });
        }
      }
      if (state.winnerConfetti.length > 160) state.winnerConfetti.splice(0, state.winnerConfetti.length - 160);
      if (state.winnerFireworks.length > 140) state.winnerFireworks.splice(0, state.winnerFireworks.length - 140);
    }

    function triggerWinnerPhase() {
      const durSec = Math.max(1, Number(hostSettings.winnerDurationSec) || 3);
      state.isWinnerPhase = true;
      state.winnerTimeLeft = durSec;
      state.winnerRemainingSec = durSec;
      state.winnerCelebrationAcc = 0;
      const sorted = state.players.slice().sort((a, b) => b.points - a.points);
      const winner = sorted[0];
      const ov = document.getElementById('winnerOverlay');
      document.getElementById('winnerName').textContent = winner ? winner.name : 'Tidak Ada Pemain';
      document.getElementById('winnerPts').textContent = winner ? `${Math.round(winner.points)} Poin` : '0 Poin';
      document.getElementById('winnerAvatar').src = (winner && winner.avatarUrl) ? winner.avatarUrl : getFallbackAvatarUrl(winner ? winner.name : 'G');
      document.getElementById('winnerCountdown').textContent = durSec;
      ov.classList.remove('show');
      void ov.offsetWidth; // restart pop-in spring celebration animation cleanly
      ov.classList.add('show');
      spawnWinnerCelebrationBurst(true);
      playSfx('surge');
    }

    function resetRound() {
      state.isWinnerPhase = false;
      state.winnerTimeLeft = 0;
      state.winnerRemainingSec = 0;
      document.getElementById('winnerOverlay').classList.remove('show');
      while (state.players.length > 0) {
        removePlayer(state.players[0], false);
      }
      state.laserShots = [];
      state.shotImpacts = [];
      state.surgeWaves = [];
      state.lightningEffects = [];
      state.rocketsArray = [];
      state.rocketExplosions = [];
      state.meteorStrikes = [];
      state.meteorCraters = [];
      state.petirLocks = [];
      state.lordStorms = [];
      state.particlesArray = [];
      state.floatingTexts = [];
      state.winnerConfetti = [];
      state.winnerFireworks = [];
      state.winnerCelebrationAcc = 0;
      state.eliminatedIds.clear();
      state.totalLikes = 0;
      state.roundTimeLeft = Math.max(30, Number(hostSettings.roundDurationSec) || 600);
      updateHudStats();
    }

    function ensureTestActors() {
      // Only used when Host clicks manual Test buttons in Panel on an empty/solo arena
      while (state.players.length < 2) {
        spawnBot();
      }
      return state.players[Math.floor(Math.random() * state.players.length)];
    }

    function spawnBot() {
      const name = BOT_NAMES[(state.botCounter - 1) % BOT_NAMES.length] + (state.botCounter > BOT_NAMES.length ? state.botCounter : '');
      const id = 'bot_' + state.botCounter++;
      return spawnOrGetPlayer(id, name, '', 0);
    }

    // =========================================================================
    // 15. GIFT RULES PANEL UI & HOST SETTINGS PERSISTENCE
    // =========================================================================
    function markSettingsDirty() {
      state.settingsDirty = true;
      const st = document.getElementById('saveSettingsStatus');
      const btn = document.getElementById('btnSaveSettings');
      st.textContent = 'Ada perubahan belum disimpan';
      st.className = 'save-settings-status dirty';
      btn.classList.add('dirty');
    }

    function markSettingsSaved(msg = 'Pengaturan Host tersimpan ✓') {
      state.settingsDirty = false;
      const st = document.getElementById('saveSettingsStatus');
      const btn = document.getElementById('btnSaveSettings');
      st.textContent = msg;
      st.className = 'save-settings-status saved';
      btn.classList.remove('dirty');
    }

    function resolveGangsingGiftIconMeta(keyword, minDiamonds) {
      const kw = String(keyword || '').toLowerCase();
      const d = Number(minDiamonds) || 0;
      if (kw.includes('tap') || kw.includes('like') || kw === 'love' || (d === 0 && !kw.includes('mawar') && !kw.includes('rose') && !kw.includes('rosa'))) {
        return { isTapLove: true, asset: '', fallback: '❤️', label: 'Love Tap-Tap' };
      }
      if (kw.includes('mawar')) return { isTapLove: false, asset: 'img/tiktokgift/mawar.png', fallback: '🌹', label: 'Mawar' };
      if (kw.includes('rosa') || kw.includes('rose')) return { isTapLove: false, asset: 'img/tiktokgift/rose.png', fallback: '🥀', label: 'Rosa' };
      if (kw.includes('ketupat')) return { isTapLove: false, asset: 'img/tiktokgift/ketupat.png', fallback: '🥟', label: 'Ketupat' };
      if (kw.includes('sayap') || kw.includes('peri') || kw.includes('fairy')) return { isTapLove: false, asset: 'img/tiktokgift/Sayapperi.png', fallback: '🧚', label: 'Sayap Peri' };
      if (kw.includes('rona') || kw.includes('blush') || kw.includes('peach')) return { isTapLove: false, asset: 'img/tiktokgift/Ronatipis.png', fallback: '🍑', label: 'Rona Tipis' };
      if (kw.includes('tiket') || kw.includes('perjalanan') || kw.includes('journey') || kw.includes('travel')) return { isTapLove: false, asset: 'img/tiktokgift/TiketPerjalanan.png', fallback: '🎫', label: 'Tiket Perjalanan' };
      if (kw.includes('slow') || kw.includes('snail') || kw.includes('siput')) return { isTapLove: false, asset: 'img/tiktokgift/Slowmotion.png', fallback: '🐌', label: 'Slow Motion' };
      if (kw.includes('bravo') || kw.includes('barvo')) return { isTapLove: false, asset: 'img/tiktokgift/Barvo.png', fallback: '🎶', label: 'Bravo' };
      if (kw.includes('apresiasi') || kw.includes('appreciation') || kw.includes('busker') || kw.includes('guitar')) return { isTapLove: false, asset: 'img/tiktokgift/Apresiasi.png', fallback: '🎸', label: 'Apresiasi' };
      if (kw.includes('murka') || kw.includes('rage') || kw.includes('angry') || kw.includes('chili')) return { isTapLove: false, asset: 'img/tiktokgift/ModeMurka.png', fallback: '🌶️', label: 'Mode Murka' };
      if (kw.includes('lol')) return { isTapLove: false, asset: 'img/tiktokgift/LOL.png', fallback: '😂', label: 'LOL' };
      if (kw.includes('donat') || kw.includes('donut')) return { isTapLove: false, asset: 'img/tiktokgift/donat.png', fallback: '🍩', label: 'Donat' };
      if (kw.includes('crane')) return { isTapLove: false, asset: 'img/tiktokgift/PaperCrane.png', fallback: '🦢', label: 'Paper Crane' };
      if (kw.includes('jamur') || kw.includes('mushroom')) return { isTapLove: false, asset: 'img/tiktokgift/JamurBernyanyi.png', fallback: '🍄', label: 'Jamur Bernyanyi' };
      if (kw.includes('confetti')) return { isTapLove: false, asset: 'img/tiktokgift/Confetti.png', fallback: '🎉', label: 'Confetti' };
      if (kw.includes('bouquet') || kw.includes('buket')) return { isTapLove: false, asset: 'img/tiktokgift/Bouquet.png', fallback: '💐', label: 'Bouquet' };
      if (kw.includes('cola')) return { isTapLove: false, asset: 'img/tiktokgift/Chickenandcola.png', fallback: '🍗', label: 'Chicken & Cola' };
      if (kw.includes('kacamata') || kw.includes('glasses')) return { isTapLove: false, asset: 'img/tiktokgift/KacamataCinta.png', fallback: '🕶️', label: 'Kacamata Cinta' };
      if (kw.includes('hearts')) return { isTapLove: false, asset: 'img/tiktokgift/Hearts.png', fallback: '💗', label: 'Hearts' };
      if (kw.includes('naughty') || kw.includes('chicken') || kw.includes('ayam')) return { isTapLove: false, asset: 'img/tiktokgift/NaughtyCicken.png', fallback: '🐥', label: 'Naughty Chicken' };
      if (kw.includes('whale') || kw.includes('paus')) return { isTapLove: false, asset: 'img/tiktokgift/WhaleDiving.png', fallback: '🐋', label: 'Whale Diving' };
      if (kw.includes('finger') || kw.includes('heart') || kw.includes('hati')) return { isTapLove: false, asset: 'img/tiktokgift/fingerheart.png', fallback: '🫰', label: 'Finger Heart' };
      if (kw.includes('tiktok')) return { isTapLove: false, asset: 'img/tiktokgift/tiktok.png', fallback: '🎵', label: 'TikTok' };
      if (kw.includes('kopi') || kw.includes('coffee')) return { isTapLove: false, asset: 'img/tiktokgift/kopi.png', fallback: '☕', label: 'Kopi' };
      if (kw.includes('krim') || kw.includes('cream') || kw.includes('kerucut')) return { isTapLove: false, asset: 'img/tiktokgift/kerucuteskrim.png', fallback: '🍦', label: 'Es Krim' };
      if (kw.includes('kecup') || kw.includes('kiss')) return { isTapLove: false, asset: 'img/tiktokgift/kecupjauh.png', fallback: '😘', label: 'Kecup Jauh' };
      if (kw.includes('headphone')) return { isTapLove: false, asset: 'img/tiktokgift/headphone.png', fallback: '🎧', label: 'Headphone' };
      if (kw.includes('hug') || kw.includes('peluk')) return { isTapLove: false, asset: 'img/tiktokgift/powerhug.png', fallback: '🫂', label: 'Power Hug' };
      return { isTapLove: false, asset: '', fallback: '🎁', label: 'Gift' };
    }

    function findPresetByAssetPath(assetPath) {
      if (!assetPath) return null;
      return GANGSING_GIFT_ICON_PRESETS.find((p) => p.asset === assetPath) || null;
    }

    function buildGiftIconVisualHtml(info, sizePx = 18) {
      if (info.isTapLove) {
        const s = Math.max(13, sizePx - 3);
        return `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-label="Tap Love"><path fill="#ff2a55" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
      }
      if (info.asset) {
        const src = ASSET_BASE + info.asset;
        return `<img class="gift-rule-icon-img" style="width:${sizePx}px;height:${sizePx}px;" src="${escapeHtml(src)}" alt="${escapeHtml(info.label)}" onerror="this.outerHTML='${escapeHtml(info.fallback)}'">`;
      }
      return escapeHtml(info.fallback);
    }

    function resolveEffectiveRuleIconMeta(rule) {
      const explicit = rule && rule.iconAsset ? findPresetByAssetPath(rule.iconAsset) : null;
      if (explicit) {
        return {
          isTapLove: explicit.asset === 'builtin://tap_love_red',
          asset: explicit.asset === 'builtin://tap_love_red' ? '' : explicit.asset,
          fallback: explicit.fallback,
          label: explicit.label,
          rawAsset: explicit.asset
        };
      }
      const auto = resolveGangsingGiftIconMeta(rule ? rule.keyword : '', rule ? rule.minDiamonds : 0);
      return {
        isTapLove: auto.isTapLove,
        asset: auto.asset,
        fallback: auto.fallback,
        label: auto.label,
        rawAsset: auto.isTapLove ? 'builtin://tap_love_red' : (auto.asset || '')
      };
    }

    function buildGiftRuleIconInnerHtml(ruleOrKeyword, minDiamonds) {
      const info = (ruleOrKeyword && typeof ruleOrKeyword === 'object')
        ? resolveEffectiveRuleIconMeta(ruleOrKeyword)
        : resolveGangsingGiftIconMeta(ruleOrKeyword, minDiamonds);
      return buildGiftIconVisualHtml(info, 18);
    }

    function renderGiftRulesUi() {
      const list = document.getElementById('giftRulesList');
      list.innerHTML = '';

      (hostSettings.giftRules || []).forEach((rule, idx) => {
        const meta = TRIGGER_META[rule.trigger] || TRIGGER_META.tembak;
        const card = document.createElement('div');
        card.className = 'gift-rule-card';

        const triggerOptions = Object.keys(TRIGGER_META).map((k) =>
          `<option value="${k}" ${rule.trigger === k ? 'selected' : ''}>${TRIGGER_META[k].label}</option>`
        ).join('');

        const iconInfo = resolveEffectiveRuleIconMeta(rule);
        const iconInnerHtml = buildGiftIconVisualHtml(iconInfo, 18);
        const isPickerOpen = state.openGiftIconPickerIdx === idx;

        let pickerHtml = '';
        if (isPickerOpen) {
          const itemsHtml = GANGSING_GIFT_ICON_PRESETS.map((preset) => {
            const isActive = iconInfo.rawAsset === preset.asset;
            const itemVisual = buildGiftIconVisualHtml({
              isTapLove: preset.asset === 'builtin://tap_love_red',
              asset: preset.asset === 'builtin://tap_love_red' ? '' : preset.asset,
              fallback: preset.fallback,
              label: preset.label
            }, 20);
            return `<button type="button" class="gift-icon-picker-item ${isActive ? 'active' : ''}" data-pick-asset="${escapeHtml(preset.asset)}" title="${escapeHtml(preset.label)}">${itemVisual}<span class="gift-icon-picker-lbl">${escapeHtml(preset.label)}</span></button>`;
          }).join('');
          pickerHtml = `
            <div class="gift-icon-picker">
              <div class="gift-icon-picker-head">
                <span>🎨 Pilih Ikon Gift (Assets)</span>
                <button type="button" class="gift-icon-picker-close" data-action="close-picker">Tutup</button>
              </div>
              <div class="gift-icon-picker-grid">${itemsHtml}</div>
            </div>
          `;
        }

        card.innerHTML = `
          <div class="gift-rule-row">
            <input class="gift-rule-input" type="text" value="${escapeHtml(rule.keyword)}" placeholder="Nama Gift / Keyword" data-field="keyword">
            <button type="button" class="gift-rule-icon-btn ${isPickerOpen ? 'open' : ''}" data-action="pick-icon" title="Ketuk untuk ganti ikon gift dari assets">${iconInnerHtml}</button>
            <span class="gift-rule-tag">💎</span>
            <input class="gift-rule-num" type="number" min="0" value="${Number(rule.minDiamonds) || 0}" data-field="minDiamonds" title="Minimal Diamond">
            <button class="gift-rule-mini-btn" style="background:#b91c1c;" data-action="delete" title="Hapus">✕</button>
          </div>
          ${pickerHtml}
          <div class="gift-rule-row">
            <select class="gift-rule-select" data-field="trigger">${triggerOptions}</select>
          </div>
          <div class="gift-rule-row">
            <div class="gift-rule-meta-group">
              <span class="gift-rule-count-label">💥Dmg</span>
              <input class="gift-rule-dmg" type="number" min="0" value="${Number(rule.damage) || 0}" data-field="damage">
            </div>
            <div class="gift-rule-meta-group">
              <span class="gift-rule-count-label">⏱S</span>
              <input class="gift-rule-dur" type="number" min="1" value="${Number(rule.durationSec) || 5}" data-field="durationSec">
            </div>
            <div class="gift-rule-meta-group">
              <span class="gift-rule-count-label">${meta.countLabel}</span>
              <input class="gift-rule-count" type="number" min="1" value="${Number(rule.count) || 1}" data-field="count">
            </div>
          </div>
        `;

        const kwInput = card.querySelector('[data-field="keyword"]');
        const iconBtn = card.querySelector('[data-action="pick-icon"]');
        if (kwInput && iconBtn) {
          kwInput.addEventListener('input', (e) => {
            rule.keyword = e.target.value;
            if (!rule.iconAsset) {
              iconBtn.innerHTML = buildGiftRuleIconInnerHtml(rule);
            }
            markSettingsDirty();
          });
        }

        if (iconBtn) {
          iconBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            state.openGiftIconPickerIdx = (state.openGiftIconPickerIdx === idx) ? -1 : idx;
            renderGiftRulesUi();
          });
        }

        const closePickerBtn = card.querySelector('[data-action="close-picker"]');
        if (closePickerBtn) {
          closePickerBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            state.openGiftIconPickerIdx = -1;
            renderGiftRulesUi();
          });
        }

        card.querySelectorAll('[data-pick-asset]').forEach((pickBtn) => {
          pickBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const pickedAsset = pickBtn.getAttribute('data-pick-asset') || '';
            rule.iconAsset = pickedAsset;
            const preset = findPresetByAssetPath(pickedAsset);
            if (preset && (!rule.keyword || rule.keyword.trim() === '' || rule.keyword.includes('Gift Baru'))) {
              rule.keyword = `${preset.fallback} ${preset.label}`;
            }
            state.openGiftIconPickerIdx = -1;
            renderGiftRulesUi();
            markSettingsDirty();
          });
        });

        card.querySelectorAll('input, select').forEach((inp) => {
          inp.addEventListener('change', (e) => {
            const field = e.target.getAttribute('data-field');
            if (field === 'keyword') {
              rule.keyword = e.target.value;
              if (iconBtn && !rule.iconAsset) iconBtn.innerHTML = buildGiftRuleIconInnerHtml(rule);
            } else if (field === 'trigger') {
              rule.trigger = e.target.value;
              const nm = TRIGGER_META[rule.trigger];
              if (nm) {
                rule.damage = nm.defaultDamage;
                rule.durationSec = nm.defaultDurationSec;
                rule.count = nm.defaultCount;
              }
              renderGiftRulesUi();
            } else {
              rule[field] = Number(e.target.value) || 0;
              if (field === 'minDiamonds' && iconBtn && !rule.iconAsset) {
                iconBtn.innerHTML = buildGiftRuleIconInnerHtml(rule);
              }
            }
            markSettingsDirty();
          });
        });

        card.querySelector('[data-action="delete"]').addEventListener('click', () => {
          hostSettings.giftRules.splice(idx, 1);
          if (state.openGiftIconPickerIdx === idx) state.openGiftIconPickerIdx = -1;
          else if (state.openGiftIconPickerIdx > idx) state.openGiftIconPickerIdx -= 1;
          renderGiftRulesUi();
          markSettingsDirty();
        });

        list.appendChild(card);
      });
    }

    function syncControlsFromSettings() {
      document.getElementById('inputStartPoints').value = hostSettings.startPoints;
      document.getElementById('inputRoundDuration').value = hostSettings.roundDurationSec;
      document.getElementById('inputWinnerDuration').value = hostSettings.winnerDurationSec;

      document.getElementById('rangeArenaInner').value = hostSettings.arenaInnerRatio;
      document.getElementById('valArenaInner').textContent = Number(hostSettings.arenaInnerRatio).toFixed(2);
      document.getElementById('rangeGasingScale').value = hostSettings.gasingModelScale;
      document.getElementById('valGasingScale').textContent = Number(hostSettings.gasingModelScale).toFixed(2);
      document.getElementById('rangeBowlDepth').value = hostSettings.bowlDepth;
      document.getElementById('valBowlDepth').textContent = Number(hostSettings.bowlDepth).toFixed(2);
      document.getElementById('rangeGasingY').value = hostSettings.gasingYOffset;
      document.getElementById('valGasingY').textContent = Number(hostSettings.gasingYOffset).toFixed(2);

      document.querySelectorAll('[data-cam]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-cam') === hostSettings.cameraPreset);
      });
      document.querySelectorAll('[data-bg]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-bg') === (hostSettings.arenaBgTheme || 'stadium'));
      });
      applyArenaBgTheme(hostSettings.arenaBgTheme || 'stadium');
      const zoomPctVal = Math.max(65, Math.min(185, Math.round(Number(hostSettings.cameraZoomPct) || 100)));
      const zoomRangeEl = document.getElementById('rangeCamZoom');
      const zoomValEl = document.getElementById('valCamZoom');
      if (zoomRangeEl) zoomRangeEl.value = zoomPctVal;
      if (zoomValEl) zoomValEl.textContent = zoomPctVal + '%';
      const presetZoomBox = document.getElementById('presetCamZoomBox');
      if (presetZoomBox) {
        presetZoomBox.style.display = hostSettings.cameraPreset === 'free' ? 'none' : 'block';
      }
      const freeHint = document.getElementById('freeCamHint');
      if (freeHint) {
        freeHint.style.display = hostSettings.cameraPreset === 'free' ? 'block' : 'none';
      }
      const frameEl = document.getElementById('gameFrame');
      if (frameEl) {
        frameEl.style.touchAction = 'none';
      }
      document.querySelectorAll('[data-speed]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-speed') === hostSettings.speedPreset);
      });

      const nBtn = document.getElementById('btnToggleNotif');
      nBtn.textContent = hostSettings.notificationsEnabled ? '🔔 Notifikasi: AKTIF' : '🔕 Notifikasi: NONAKTIF';
      nBtn.classList.toggle('off', !hostSettings.notificationsEnabled);

      const liveBtn = document.getElementById('btnToggleLiveSmooth');
      if (liveBtn) {
        const isSmooth = !!hostSettings.liveSmoothMode;
        liveBtn.textContent = isSmooth ? '📡 Mode Hemat GPU: AKTIF' : '📡 Mode Hemat GPU: NONAKTIF';
        liveBtn.classList.toggle('off', !isSmooth);
      }
      const targetFpsStr = String(Number(hostSettings.targetFps) || 60);
      document.querySelectorAll('[data-fps]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-fps') === targetFpsStr);
      });
      applyLivePerformanceMode();

      document.getElementById('btnToggleAudio').textContent = hostSettings.audioEnabled ? '🔊 SFX: ON' : '🔇 SFX: OFF';
      renderGiftRulesUi();
    }

    function saveHostSettings() {
      const json = JSON.stringify(hostSettings);
      try { localStorage.setItem(SETTINGS_STORAGE_KEY, json); } catch (_) {}
      try {
        if (window.AndroidGameSettings && typeof window.AndroidGameSettings.saveSettings === 'function') {
          window.AndroidGameSettings.saveSettings(SETTINGS_STORAGE_KEY, json);
        }
      } catch (_) {}
      markSettingsSaved('Pengaturan Host tersimpan ✓');
    }

    function loadHostSettings() {
      let raw = null;
      try {
        if (window.AndroidGameSettings && typeof window.AndroidGameSettings.loadSettings === 'function') {
          raw = window.AndroidGameSettings.loadSettings(SETTINGS_STORAGE_KEY);
        }
      } catch (_) {}
      if (!raw) {
        try { raw = localStorage.getItem(SETTINGS_STORAGE_KEY); } catch (_) {}
      }
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          hostSettings = Object.assign({}, hostSettings, parsed);
          if (parsed.liveSmoothDefaultV1 !== true) {
            hostSettings.liveSmoothMode = true;
            hostSettings.liveSmoothDefaultV1 = true;
          }
          if (!Array.isArray(hostSettings.giftRules) || hostSettings.giftRules.length === 0) {
            hostSettings.giftRules = JSON.parse(JSON.stringify(DEFAULT_GIFT_RULES));
          }
          markSettingsSaved('Pengaturan Host dimuat ✓');
        } catch (_) {}
      }
      state.roundTimeLeft = Math.max(30, Number(hostSettings.roundDurationSec) || 600);
      syncControlsFromSettings();
    }

    // =========================================================================
    // 16. UI EVENT LISTENERS & HOST CAMERA
    // =========================================================================
    let hostCamStream = null;
    async function toggleHostCamera() {
      const ov = document.getElementById('hostCamOverlay');
      const vid = document.getElementById('hostCamVideo');
      if (hostCamStream) {
        hostCamStream.getTracks().forEach((t) => t.stop());
        hostCamStream = null;
        vid.srcObject = null;
        ov.classList.remove('active');
        return;
      }
      try {
        hostCamStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
        vid.srcObject = hostCamStream;
        ov.classList.add('active');
      } catch (_) {
        showToast('📷 Kamera Host tidak tersedia di perangkat ini');
      }
    }

    function wireUiControls() {
      const frame = document.getElementById('gameFrame');
      const simPanelEl = document.getElementById('simPanel');

      let panelJustClosedAt = 0;
      const setSimPanelOpen = (open) => {
        const nextOpen = !!open;
        if (state.isPanelOpen && !nextOpen) panelJustClosedAt = performance.now();
        state.isPanelOpen = nextOpen;
        simPanelEl.classList.toggle('hidden', !state.isPanelOpen);
        frame.classList.toggle('panel-open', state.isPanelOpen);
      };
      const closeSimPanel = () => setSimPanelOpen(false);

      // Scoreboard minimize
      const sb = document.getElementById('scoreboard');
      const sbBtn = document.getElementById('btnToggleScoreboard');
      sbBtn.addEventListener('click', () => {
        const isMin = sb.classList.toggle('minimized');
        sbBtn.textContent = isMin ? '+' : '−';
      });

      // Bottom bar toggle
      document.getElementById('btnToggleRank').addEventListener('click', () => {
        document.getElementById('rankingBoard').classList.toggle('hidden');
      });
      document.getElementById('btnTogglePanel').addEventListener('click', (e) => {
        e.stopPropagation();
        setSimPanelOpen(!state.isPanelOpen);
      });
      const bc = document.getElementById('bottomControls');
      const bcBtn = document.getElementById('btnCollapseBottom');
      bcBtn.addEventListener('click', () => {
        const col = bc.classList.toggle('collapsed');
        bcBtn.textContent = col ? '◂' : '▸';
      });

      // Auto-close Settings Panel when tapping/clicking anywhere on the Battle Arena outside the panel
      frame.addEventListener('pointerdown', (e) => {
        if (!state.isPanelOpen) return;
        const target = e.target;
        if (target && typeof target.closest === 'function' && target.closest('#simPanel, #btnTogglePanel')) {
          return;
        }
        closeSimPanel();
      }, true);

      // Bot & Like Simulation
      document.getElementById('btnAddBot').addEventListener('click', () => {
        const b = spawnBot();
        showToast(`🌀 ${b.name} bergabung ke arena!`);
      });
      document.getElementById('btnSimLike').addEventListener('click', () => {
        closeSimPanel();
        const target = ensureTestActors();
        handleLikeEvent({ userId: target.id, nickname: target.name, likeCount: 3 });
      });
      document.getElementById('btnAutoLike').addEventListener('click', () => {
        closeSimPanel();
        if (state.autoLikeTimer) return;
        state.autoLikeTimer = setInterval(() => {
          if (state.isWinnerPhase) return;
          if (state.players.length < 10 && Math.random() < 0.25) spawnBot();
          const target = state.players[Math.floor(Math.random() * state.players.length)];
          if (target) handleLikeEvent({ userId: target.id, nickname: target.name, likeCount: 2 });
        }, 700);
        showToast('🤖 Auto Like / Simulasi aktif');
      });
      document.getElementById('btnStopAuto').addEventListener('click', () => {
        if (state.autoLikeTimer) { clearInterval(state.autoLikeTimer); state.autoLikeTimer = null; }
        showToast('⏹ Auto Like dihentikan');
      });

      // Runtime GLB Uploaders & Reload
      document.getElementById('btnUploadArenaGlb').addEventListener('click', () => {
        document.getElementById('inputArenaGlb').click();
      });
      document.getElementById('inputArenaGlb').addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const loaded = await loadGlbFromFile(file);
          glbTemplates.arenaCustom = normalizeGlbModel(loaded, ARENA_WORLD_RADIUS * 1.16, true, true, false);
          mountArenaMesh();
          const b = document.getElementById('arenaAssetStatus');
          b.textContent = file.name.slice(0, 14) + ' ✓';
          b.className = 'badge-ok';
          showToast('🏟️ Arena 3D .glb berhasil dimuat!');
        } catch (err) {
          showToast('❌ Gagal memuat file Arena .glb');
        }
      });

      document.getElementById('btnUploadGasingGlb').addEventListener('click', () => {
        document.getElementById('inputGasingGlb').click();
      });
      document.getElementById('inputGasingGlb').addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const loaded = await loadGlbFromFile(file);
          glbTemplates.gasingCustomUpload = normalizeGlbModel(loaded, 1.0, true, true, true);
          refreshAllPlayerMeshes();
          const b = document.getElementById('gasingAssetStatus');
          b.textContent = file.name.slice(0, 14) + ' ✓';
          b.className = 'badge-ok';
          showToast('🌀 Model Gasing 3D .glb berhasil dimuat!');
        } catch (err) {
          showToast('❌ Gagal memuat file Gasing .glb');
        }
      });

      document.getElementById('btnReloadGlbAssets').addEventListener('click', () => {
        loadLocalGlbAssets().then(() => showToast('🔄 Asset lokal .glb dimuat ulang'));
      });

      // 3D Calibration Sliders
      document.getElementById('rangeArenaInner').addEventListener('input', (e) => {
        hostSettings.arenaInnerRatio = parseFloat(e.target.value);
        document.getElementById('valArenaInner').textContent = hostSettings.arenaInnerRatio.toFixed(2);
        updateBoundaryRingVisual();
        markSettingsDirty();
      });
      document.getElementById('rangeGasingScale').addEventListener('input', (e) => {
        hostSettings.gasingModelScale = parseFloat(e.target.value);
        document.getElementById('valGasingScale').textContent = hostSettings.gasingModelScale.toFixed(2);
        markSettingsDirty();
      });
      document.getElementById('rangeBowlDepth').addEventListener('input', (e) => {
        hostSettings.bowlDepth = parseFloat(e.target.value);
        document.getElementById('valBowlDepth').textContent = hostSettings.bowlDepth.toFixed(2);
        if (!glbTemplates.arenaCustom) mountArenaMesh();
        else updateBoundaryRingVisual();
        markSettingsDirty();
      });
      document.getElementById('rangeGasingY').addEventListener('input', (e) => {
        hostSettings.gasingYOffset = parseFloat(e.target.value);
        document.getElementById('valGasingY').textContent = hostSettings.gasingYOffset.toFixed(2);
        markSettingsDirty();
      });

      // Camera presets
      document.querySelectorAll('[data-cam]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const camMode = btn.getAttribute('data-cam');
          hostSettings.cameraPreset = camMode;
          syncControlsFromSettings();
          markSettingsDirty();
          if (camMode === 'free') {
            closeSimPanel();
            showToast('🖐️ Kamera Bebas: Geser untuk putar, cubit 2 jari untuk zoom');
          }
        });
      });

      const camZoomRange = document.getElementById('rangeCamZoom');
      const camZoomVal = document.getElementById('valCamZoom');
      const applyPresetZoomPct = (nextPct) => {
        const clamped = Math.max(65, Math.min(185, Math.round(Number(nextPct) || 100)));
        hostSettings.cameraZoomPct = clamped;
        if (camZoomRange) camZoomRange.value = clamped;
        if (camZoomVal) camZoomVal.textContent = clamped + '%';
        markSettingsDirty();
      };
      if (camZoomRange) {
        camZoomRange.addEventListener('input', (e) => {
          applyPresetZoomPct(parseFloat(e.target.value));
        });
      }
      const resetCamZoomBtn = document.getElementById('btnResetCamZoom');
      if (resetCamZoomBtn) {
        resetCamZoomBtn.addEventListener('click', () => {
          applyPresetZoomPct(100);
          showToast('↺ Zoom kamera direset ke 100%');
        });
      }

      const resetFreeCamBtn = document.getElementById('btnResetFreeCam');
      if (resetFreeCamBtn) {
        resetFreeCamBtn.addEventListener('click', () => {
          hostSettings.freeCamYaw = 0;
          hostSettings.freeCamPitch = 0.96;
          hostSettings.freeCamDist = 48.0;
          markSettingsDirty();
          showToast('↺ Sudut kamera bebas direset');
        });
      }

      // Camera Touch Gestures: Free Mode (1-finger orbit + 2-finger pinch zoom) & Preset Modes (2-finger pinch zoom + wheel zoom)
      (function wireFreeCameraGestures() {
        const frame = document.getElementById('gameFrame');
        const HUD_BLOCK_SELECTOR = '#simPanel, .debug-panel, .scoreboard, .ranking-board, .bottom-controls, #hostCamOverlay, #winnerOverlay, button, input, select, textarea';
        let isDragging = false;
        let isPinching = false;
        let lastX = 0;
        let lastY = 0;
        let lastPinchDist = 0;
        let movedDuringGesture = false;

        const isBlockedTarget = (target) => {
          return !!(target && typeof target.closest === 'function' && target.closest(HUD_BLOCK_SELECTOR));
        };

        const clampFreeCam = () => {
          hostSettings.freeCamPitch = Math.max(0.18, Math.min(1.52, Number(hostSettings.freeCamPitch) || 0.96));
          hostSettings.freeCamDist = Math.max(12.0, Math.min(82.0, Number(hostSettings.freeCamDist) || 48.0));
        };

        frame.addEventListener('touchstart', (e) => {
          if (state.isPanelOpen || performance.now() - panelJustClosedAt < 220) return;
          if (isBlockedTarget(e.target)) return;
          const isFree = hostSettings.cameraPreset === 'free';
          movedDuringGesture = false;
          if (e.touches.length === 1 && isFree) {
            isDragging = true;
            isPinching = false;
            lastX = e.touches[0].clientX;
            lastY = e.touches[0].clientY;
            e.preventDefault();
          } else if (e.touches.length >= 2) {
            isDragging = false;
            isPinching = true;
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            lastPinchDist = Math.max(10, Math.hypot(dx, dy));
            lastX = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
            lastY = (e.touches[0].clientY + e.touches[1].clientY) * 0.5;
            e.preventDefault();
          }
        }, { passive: false });

        frame.addEventListener('touchmove', (e) => {
          if (!isDragging && !isPinching) return;
          const isFree = hostSettings.cameraPreset === 'free';
          if (e.touches.length === 1 && isDragging && isFree) {
            const tx = e.touches[0].clientX;
            const ty = e.touches[0].clientY;
            const dx = tx - lastX;
            const dy = ty - lastY;
            lastX = tx;
            lastY = ty;
            hostSettings.freeCamYaw = (Number(hostSettings.freeCamYaw) || 0) - dx * 0.008;
            hostSettings.freeCamPitch = (Number(hostSettings.freeCamPitch) || 0.96) + dy * 0.0068;
            clampFreeCam();
            movedDuringGesture = true;
            e.preventDefault();
          } else if (e.touches.length >= 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const dist = Math.max(10, Math.hypot(dx, dy));
            if (isPinching && lastPinchDist > 0) {
              if (isFree) {
                const ratio = lastPinchDist / dist;
                hostSettings.freeCamDist = (Number(hostSettings.freeCamDist) || 48.0) * ratio;
                clampFreeCam();
              } else {
                const ratio = dist / lastPinchDist;
                applyPresetZoomPct((Number(hostSettings.cameraZoomPct) || 100) * ratio);
              }
              movedDuringGesture = true;
            }
            lastPinchDist = dist;
            isPinching = true;
            isDragging = false;
            e.preventDefault();
          }
        }, { passive: false });

        const endTouch = (e) => {
          if (e.touches.length === 1 && isPinching && hostSettings.cameraPreset === 'free') {
            isPinching = false;
            isDragging = true;
            lastX = e.touches[0].clientX;
            lastY = e.touches[0].clientY;
            return;
          }
          if (e.touches.length === 0) {
            if (movedDuringGesture) markSettingsDirty();
            isDragging = false;
            isPinching = false;
            movedDuringGesture = false;
          }
        };
        frame.addEventListener('touchend', endTouch, { passive: true });
        frame.addEventListener('touchcancel', endTouch, { passive: true });

        // Desktop / mouse drag (free) & wheel zoom (all camera modes)
        frame.addEventListener('mousedown', (e) => {
          if (state.isPanelOpen || performance.now() - panelJustClosedAt < 220) return;
          if (hostSettings.cameraPreset !== 'free' || e.button !== 0) return;
          if (isBlockedTarget(e.target)) return;
          isDragging = true;
          movedDuringGesture = false;
          lastX = e.clientX;
          lastY = e.clientY;
        });
        window.addEventListener('mousemove', (e) => {
          if (!isDragging || hostSettings.cameraPreset !== 'free') return;
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          lastX = e.clientX;
          lastY = e.clientY;
          hostSettings.freeCamYaw = (Number(hostSettings.freeCamYaw) || 0) - dx * 0.0075;
          hostSettings.freeCamPitch = (Number(hostSettings.freeCamPitch) || 0.96) + dy * 0.0065;
          clampFreeCam();
          movedDuringGesture = true;
        });
        window.addEventListener('mouseup', () => {
          if (isDragging && movedDuringGesture) markSettingsDirty();
          isDragging = false;
          movedDuringGesture = false;
        });
        frame.addEventListener('wheel', (e) => {
          if (isBlockedTarget(e.target)) return;
          if (hostSettings.cameraPreset === 'free') {
            hostSettings.freeCamDist = (Number(hostSettings.freeCamDist) || 48.0) * (e.deltaY > 0 ? 1.07 : 0.93);
            clampFreeCam();
            markSettingsDirty();
          } else {
            applyPresetZoomPct((Number(hostSettings.cameraZoomPct) || 100) * (e.deltaY > 0 ? 0.93 : 1.07));
          }
          e.preventDefault();
        }, { passive: false });
      })();

      // Arena Background Theme Presets
      document.querySelectorAll('[data-bg]').forEach((btn) => {
        btn.addEventListener('click', () => {
          hostSettings.arenaBgTheme = btn.getAttribute('data-bg');
          syncControlsFromSettings();
          markSettingsDirty();
        });
      });

      // Speed presets
      document.querySelectorAll('[data-speed]').forEach((btn) => {
        btn.addEventListener('click', () => {
          hostSettings.speedPreset = btn.getAttribute('data-speed');
          syncControlsFromSettings();
          markSettingsDirty();
        });
      });

      // Gift Rules Add/Reset
      document.getElementById('btnAddGiftRule').addEventListener('click', () => {
        hostSettings.giftRules.push({
          id: 'r_' + Date.now(),
          keyword: '🎁 Gift Baru',
          iconAsset: '',
          minDiamonds: 1,
          trigger: 'seruduk',
          damage: 24,
          durationSec: 5,
          count: 3
        });
        state.openGiftIconPickerIdx = hostSettings.giftRules.length - 1;
        renderGiftRulesUi();
        markSettingsDirty();
      });
      document.getElementById('btnResetGiftRules').addEventListener('click', () => {
        hostSettings.giftRules = JSON.parse(JSON.stringify(DEFAULT_GIFT_RULES));
        state.openGiftIconPickerIdx = -1;
        renderGiftRulesUi();
        markSettingsDirty();
      });

      // Quick Test Gift & Trigger Buttons
      const testGiftMap = {
        taptap: { giftName: 'Tap Tap', diamondCount: 0 },
        mawar:  { giftName: 'Mawar', diamondCount: 1 },
        finger: { giftName: 'Finger Heart', diamondCount: 5 },
        rosa:   { giftName: 'Rosa', diamondCount: 10 },
        donut:  { giftName: 'Donut', diamondCount: 30 },
        donut2: { giftName: 'Donut 2x', diamondCount: 60 }
      };
      document.querySelectorAll('[data-test-gift]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cfg = testGiftMap[btn.getAttribute('data-test-gift')];
          if (!cfg) return;
          closeSimPanel();
          const caster = ensureTestActors();
          if (cfg.diamondCount === 0) {
            handleLikeEvent({ userId: caster.id, nickname: caster.name, likeCount: 5 });
          } else {
            handleGiftEvent({
              userId: caster.id,
              nickname: caster.name,
              giftName: cfg.giftName,
              diamondCount: cfg.diamondCount,
              repeatCount: 1,
              repeatEnd: true
            });
          }
        });
      });
      document.querySelectorAll('[data-test-trigger]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const trig = btn.getAttribute('data-test-trigger');
          closeSimPanel();
          const caster = ensureTestActors();
          const m = TRIGGER_META[trig];
          triggerSkillEffect(caster, trig, m.defaultDamage, m.defaultDurationSec, m.defaultCount);
          showToast(`🧪 ${caster.name} aktifkan ${m.label}!`, caster.avatarUrl, 'gift');
        });
      });

      // Audio / Notif / Host Cam / Live Smooth
      document.getElementById('btnToggleNotif').addEventListener('click', () => {
        hostSettings.notificationsEnabled = !hostSettings.notificationsEnabled;
        syncControlsFromSettings();
        markSettingsDirty();
      });
      document.getElementById('btnToggleLiveSmooth').addEventListener('click', () => {
        hostSettings.liveSmoothMode = !hostSettings.liveSmoothMode;
        hostSettings.liveSmoothDefaultV1 = true;
        syncControlsFromSettings();
        markSettingsDirty();
        showToast(hostSettings.liveSmoothMode
          ? '📡 Mode Hemat GPU AKTIF (Stabil & lebih lancar di Live)'
          : '⚡ Mode Hemat GPU NONAKTIF (Grafis Penuh)');
      });
      document.querySelectorAll('[data-fps]').forEach((btn) => {
        btn.addEventListener('click', () => {
          hostSettings.targetFps = Number(btn.getAttribute('data-fps')) || 60;
          syncControlsFromSettings();
          markSettingsDirty();
        });
      });
      document.getElementById('btnToggleAudio').addEventListener('click', () => {
        hostSettings.audioEnabled = !hostSettings.audioEnabled;
        syncControlsFromSettings();
        markSettingsDirty();
      });
      document.getElementById('btnToggleHostCam').addEventListener('click', toggleHostCamera);

      // Round inputs
      document.getElementById('inputStartPoints').addEventListener('change', (e) => {
        hostSettings.startPoints = Math.max(10, Number(e.target.value) || 100);
        markSettingsDirty();
      });
      document.getElementById('inputRoundDuration').addEventListener('change', (e) => {
        hostSettings.roundDurationSec = Math.max(30, Number(e.target.value) || 600);
        markSettingsDirty();
      });
      document.getElementById('inputWinnerDuration').addEventListener('change', (e) => {
        hostSettings.winnerDurationSec = Math.max(1, Number(e.target.value) || 3);
        markSettingsDirty();
      });
      document.getElementById('btnResetRound').addEventListener('click', () => {
        closeSimPanel();
        resetRound();
      });

      // Save & Reset All Settings
      document.getElementById('btnSaveSettings').addEventListener('click', saveHostSettings);
      const resetAllBtn = document.getElementById('btnResetAllSettings');
      resetAllBtn.addEventListener('click', () => {
        if (!state.resetConfirmPending) {
          state.resetConfirmPending = true;
          resetAllBtn.textContent = '⚠️ Klik Lagi untuk Konfirmasi Reset';
          resetAllBtn.classList.add('confirm');
          setTimeout(() => {
            state.resetConfirmPending = false;
            resetAllBtn.textContent = '↺ Reset Semua Pengaturan';
            resetAllBtn.classList.remove('confirm');
          }, 3500);
          return;
        }
        state.resetConfirmPending = false;
        resetAllBtn.textContent = '↺ Reset Semua Pengaturan';
        resetAllBtn.classList.remove('confirm');
        hostSettings = {
          startPoints: 100,
          roundDurationSec: 600,
          winnerDurationSec: 3,
          speedPreset: 'fast',
          cameraPreset: 'ideal',
          cameraZoomPct: 100,
          arenaBgTheme: 'stadium',
          freeCamYaw: 0,
          freeCamPitch: 0.96,
          freeCamDist: 48.0,
          notificationsEnabled: false,
          audioEnabled: true,
          liveSmoothMode: true,
          liveSmoothDefaultV1: true,
          targetFps: 60,
          arenaInnerRatio: 0.86,
          gasingModelScale: 1.0,
          bowlDepth: 1.10,
          gasingYOffset: 0.0,
          giftRules: JSON.parse(JSON.stringify(DEFAULT_GIFT_RULES))
        };
        syncControlsFromSettings();
        if (!glbTemplates.arenaCustom) mountArenaMesh();
        else updateBoundaryRingVisual();
        saveHostSettings();
      });
    }

    // =========================================================================
    // 17. MAIN ANIMATION LOOP & LIFECYCLE
    // =========================================================================
    let lastFrameTime = performance.now();
    let smoothedDt = 1 / 60;
    let hudTimerAcc = 0;
    let animFrameId = 0;
    let panelRenderToggle = false;

    function animate(now) {
      animFrameId = requestAnimationFrame(animate);
      const targetFps = Math.max(24, Math.min(60, Number(hostSettings.targetFps) || 60));
      if (targetFps < 58) {
        const minFrameMs = 1000 / targetFps;
        if (now - lastFrameTime < minFrameMs - 1.5) return;
      }
      const rawDt = Math.min(0.06, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;
      if (targetFps >= 58 && rawDt < 0.045) {
        smoothedDt = smoothedDt * 0.65 + rawDt * 0.35;
      } else {
        smoothedDt = rawDt;
      }
      const dt = smoothedDt;
      flushDirtyBadges(now);

      const isLiveSmooth = !!hostSettings.liveSmoothMode;
      if (bgStars.visible && !isLiveSmooth) {
        bgStars.rotation.y += dt * 0.03;
      }

      // Animate lightweight halo ring only in full-graphics mode
      if (arenaEnvGroup.visible && !isLiveSmooth) {
        envRuntime.haloGroup.rotation.y -= dt * 0.22;
      }
      if (envRuntime.skyCyl && envRuntime.skyCyl.visible && !isLiveSmooth) {
        envRuntime.skyCyl.rotation.y += dt * 0.025;
      }
      if (envRuntime.embers && envRuntime.embers.visible && !isLiveSmooth) {
        const ep = envRuntime.emberPositions;
        const es = envRuntime.emberSpeeds;
        for (let i = 0; i < es.length; i++) {
          ep[i * 3 + 1] += es[i] * dt;
          if (ep[i * 3 + 1] > 16.5) {
            ep[i * 3 + 1] = -2.5;
          }
        }
        envRuntime.embers.geometry.attributes.position.needsUpdate = true;
        envRuntime.embers.rotation.y += dt * 0.07;
      }

      if (!state.isWinnerPhase) {
        stepPhysics(dt);
      } else {
        // Keep arena alive in slow-motion spin & pop periodic celebratory fireworks during the 3s winner phase
        for (const p of state.players) {
          if (!p.zeroSince && p.points > 0) {
            p.spinAngle += Math.min(p.rpm * 0.18 * dt, 0.12);
            p.spinGroup.rotation.y = p.spinAngle;
            if (p.bladeGroup && p.bladeGroup.visible) {
              p.bladeAngle += Math.min(p.rpm * 0.85 * dt, 0.72);
              p.bladeGroup.rotation.y = p.bladeAngle;
            }
          }
        }
        state.winnerCelebrationAcc += dt;
        if (state.winnerCelebrationAcc >= 0.85) {
          state.winnerCelebrationAcc = 0;
          spawnWinnerCelebrationBurst(false);
        }
      }
      updateCamera(dt);
      // Lightly pace GPU rendering while Settings Panel is open so Android WebView scrolling stays silky 60fps
      try {
        if (!state.isPanelOpen || (panelRenderToggle = !panelRenderToggle)) {
          renderer.render(scene, camera);
          stepAndRenderVfx(dt, now);
        }
      } catch (renderErr) {
        console.error('Render/VFX error:', renderErr);
      }

      // Exact continuous 3s winner celebration countdown (independent of hudTimerAcc remainder or render hiccups)
      if (state.isWinnerPhase) {
        state.winnerRemainingSec = Math.max(0, state.winnerRemainingSec - dt);
        const displaySec = state.winnerRemainingSec > 0 ? Math.ceil(state.winnerRemainingSec) : 0;
        if (displaySec !== state.winnerTimeLeft) {
          state.winnerTimeLeft = displaySec;
          const cdEl = document.getElementById('winnerCountdown');
          if (cdEl) cdEl.textContent = displaySec;
        }
        if (state.winnerRemainingSec <= 0) {
          resetRound();
          hudTimerAcc = 0;
        }
      }

      hudTimerAcc += dt;
      if (hudTimerAcc >= 1.0) {
        hudTimerAcc -= 1.0;
        if (!state.isWinnerPhase) {
          state.roundTimeLeft = Math.max(0, state.roundTimeLeft - 1);
          if (state.roundTimeLeft <= 0) {
            triggerWinnerPhase();
          }
        }
        updateHudStats();
      }
    }

    // Clean disposal on WebView close/reload
    window.addEventListener('pagehide', () => {
      if (animFrameId) cancelAnimationFrame(animFrameId);
      if (state.autoLikeTimer) clearInterval(state.autoLikeTimer);
      if (hostCamStream) hostCamStream.getTracks().forEach((t) => t.stop());
      if (socket) { try { socket.disconnect(); } catch (_) {} }
      try { renderer.dispose(); } catch (_) {}
    });

    // Boot sequence (Arena starts completely empty waiting for real TikTok Live players)
    loadHostSettings();
    wireUiControls();
    handleResize();
    updateCamera(10);
    mountArenaMesh();
    loadLocalGlbAssets();
    updateHudStats();
    connectSocket();
    requestAnimationFrame(animate);
  })();

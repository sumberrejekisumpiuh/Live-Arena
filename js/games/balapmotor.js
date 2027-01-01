(function () {
      'use strict';

      // ============================================================
      // 1. CONSTANTS, RANDOM MOTORCYCLE CATALOG & PERSISTED SETTINGS
      // ============================================================
      const STORAGE_KEY = 'balapan_motor_3d_v1_settings';
      const STAGE_W = 390;
      const STAGE_H = 693.3333;

      // 4 side-by-side racing lanes (4 riders fit cleanly per row!)
      const LANE_X = [-0.66, -0.22, 0.22, 0.66];
      const RIDERS_PER_ROW = 4;
      const MAX_RACERS = 24;

      const BIKE_TYPES = [
        { id: 'vespa',  name: 'Motor Vespa',  icon: '🛵', path: 'img/macet/bike_vespa.png',  color: '#2dd4bf', isPolice: false },
        { id: 'trail',  name: 'Motor Trail',  icon: '🏍️', path: 'img/macet/bike_trail.png',  color: '#f97316', isPolice: false },
        { id: 'polisi', name: 'Motor Polisi', icon: '🚓', path: 'img/macet/bike_polisi.png', color: '#38bdf8', isPolice: true  },
        { id: 'sport',  name: 'Motor Sport',  icon: '🏁', path: 'img/macet/bike_sport.png',  color: '#ef4444', isPolice: false }
      ];

      const AVATAR_PALETTE = [
        '#ef4444', '#f97316', '#eab308', '#22c55e',
        '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'
      ];

      const BOT_NAMES = [
        'budi_speed', 'siti_vespa', 'agus_trail', 'rina_gaspol',
        'doni_patwal', 'putri_turbo', 'fajar_racing', 'nadia_drift',
        'rizky_kopling', 'dewi_ngebut', 'bayu_motor', 'intan_live'
      ];

      const CAMERA_ZOOM_MIN = 0.35;
      const CAMERA_ZOOM_MAX = 1.60;

      const settings = {
        raceDistanceM: 500,
        cameraZoom: 1.0,
        weather: 'siang',
        autoJoinChat: true,
        roadItems: true,
        soundOn: true
      };

      function clampZoom(z) {
        return Math.max(CAMERA_ZOOM_MIN, Math.min(CAMERA_ZOOM_MAX, Math.round(z * 100) / 100));
      }

      function loadPersistedSettings() {
        try {
          let raw = '';
          if (window.AndroidGameSettings && typeof window.AndroidGameSettings.loadSettings === 'function') {
            raw = window.AndroidGameSettings.loadSettings(STORAGE_KEY) || '';
          }
          if (!raw) raw = localStorage.getItem(STORAGE_KEY) || '';
          if (!raw) return;
          const parsed = JSON.parse(raw);
          if (typeof parsed.raceDistanceM === 'number') {
            settings.raceDistanceM = Math.max(100, Math.min(5000, Math.round(parsed.raceDistanceM / 100) * 100));
          }
          if (typeof parsed.cameraZoom === 'number' && Number.isFinite(parsed.cameraZoom)) {
            settings.cameraZoom = clampZoom(parsed.cameraZoom);
          }
          if (['siang', 'sore', 'malam', 'hujan'].includes(parsed.weather)) settings.weather = parsed.weather;
          if (typeof parsed.autoJoinChat === 'boolean') settings.autoJoinChat = parsed.autoJoinChat;
          if (typeof parsed.roadItems === 'boolean') settings.roadItems = parsed.roadItems;
          if (typeof parsed.soundOn === 'boolean') settings.soundOn = parsed.soundOn;
        } catch (_) {}
      }

      function savePersistedSettings() {
        try {
          const json = JSON.stringify(settings);
          localStorage.setItem(STORAGE_KEY, json);
          if (window.AndroidGameSettings && typeof window.AndroidGameSettings.saveSettings === 'function') {
            window.AndroidGameSettings.saveSettings(STORAGE_KEY, json);
          }
        } catch (_) {}
      }

      loadPersistedSettings();

      function readHostFromUrl() {
        try {
          const params = new URLSearchParams(window.location.search || '');
          const raw = params.get('room') || params.get('host') || params.get('username') || '';
          const clean = raw.replace(/^@+/, '').trim();
          return {
            username: clean || 'host_live',
            hasLiveRoom: clean.length > 0,
            server: (params.get('server') || atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=')).trim()
          };
        } catch (_) {
          return { username: 'host_live', hasLiveRoom: false, server: '' };
        }
      }
      const hostInfo = readHostFromUrl();

      // ============================================================
      // 2. PRELOAD ASSETS (3D BUILDINGS, PEDESTRIANS, 4 MOTORCYCLES)
      // ============================================================
      const ENV_ASSET_SPECS = {
        tower_glass:  { path: 'img/macet/tex_tower_glass.jpg' },
        ruko_ind:     { path: 'img/macet/tex_ruko_ind.jpg' },
        hotel_modern: { path: 'img/macet/tex_hotel_modern.jpg' },
        ped_away:     { path: 'img/macet/ped_walk_away.png',   baseW: 36, baseH: 92 },
        ped_toward:   { path: 'img/macet/ped_walk_toward.png', baseW: 36, baseH: 92 }
      };
      const envSprites = {};
      Object.entries(ENV_ASSET_SPECS).forEach(([key, spec]) => {
        const img = new Image();
        img.src = spec.path;
        envSprites[key] = { img, loaded: false, spec };
        img.onload = () => { envSprites[key].loaded = true; };
      });

      const bikeSprites = {};
      BIKE_TYPES.forEach(bt => {
        const img = new Image();
        img.src = bt.path;
        bikeSprites[bt.id] = { img, loaded: false, def: bt };
        img.onload = () => { bikeSprites[bt.id].loaded = true; };
      });

      // Viewer TikTok Profile Photo Cache
      const avatarCache = new Map();
      function getAvatarImage(url) {
        if (!url) return null;
        if (avatarCache.has(url)) return avatarCache.get(url);
        const rec = { img: new Image(), loaded: false, failed: false };
        rec.img.referrerPolicy = 'no-referrer';
        rec.img.onload = () => { rec.loaded = true; };
        rec.img.onerror = () => { rec.failed = true; };
        rec.img.src = url;
        avatarCache.set(url, rec);
        return rec;
      }

      // ============================================================
      // 3. LIGHTWEIGHT WEB AUDIO SFX ENGINE
      // ============================================================
      let audioCtx = null;
      function ensureAudio() {
        if (!settings.soundOn) return null;
        if (!audioCtx) {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (Ctx) audioCtx = new Ctx();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
          audioCtx.resume().catch(() => {});
        }
        return audioCtx;
      }

      function playTone(freq, dur, type = 'sine', vol = 0.08, delay = 0, endFreq = null) {
        const ctx = ensureAudio();
        if (!ctx) return;
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== null) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
        }
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }

      function playJoinSfx() {
        playTone(440, 0.09, 'triangle', 0.07, 0, 660);
      }

      function playSteerSfx() {
        playTone(320, 0.07, 'sine', 0.05, 0, 460);
      }

      function playTapSfx() {
        playTone(520, 0.08, 'triangle', 0.05, 0, 740);
      }

      function playTurboSfx() {
        playTone(220, 0.28, 'sawtooth', 0.09, 0, 780);
        playTone(520, 0.34, 'triangle', 0.08, 0.08, 1040);
      }

      function playCountdownBeep(isGo) {
        if (isGo) {
          playTone(880, 0.38, 'triangle', 0.13, 0, 1175);
        } else {
          playTone(440, 0.14, 'sine', 0.10, 0);
        }
      }

      function playWinFanfare() {
        [523, 659, 784, 1046].forEach((f, idx) => {
          playTone(f, 0.24, 'triangle', 0.11, idx * 0.10);
        });
      }

      // ============================================================
      // 4. RACE SIMULATION STATE + 3D LOW-POLY CITY & PEDESTRIANS
      // ============================================================
      const race = {
        phase: 'lobby', // 'lobby' | 'countdown' | 'racing' | 'finished'
        countdownTimer: 0,
        lastCountdownInt: 4,
        elapsedSec: 0,
        cameraDistM: -18,
        cameraSpeedKmh: 0,
        smoothZoom: settings.cameraZoom,
        roadZ: 0,
        roadCurve: 0,
        targetCurve: 0,
        headingDeg: 0,
        camYawDeg: 0,
        camDragging: false,
        camLastX: 0,
        pinchStartDist: 0,
        pinchStartZoom: 1.0,
        shakePower: 0,
        racers: [],       // Active viewer motorcycles
        racerMap: new Map(), // normalized username -> racer object
        finishOrder: [],  // Ordered racers who crossed finish line
        roadItems: [],    // Lane boost pads & cone obstacles
        roadsideProps: [],
        pedestrians: [],
        rainDrops: [],
        particles: [],
        floatingTexts: [],
        botCursor: 0
      };

      // Low-Poly 3D Realistic City Blocks (EXACT SAME BACKGROUND!)
      const BUILDING_ARCHETYPES = [
        { texKey: 'tower_glass',  height: 365, width: 175, depthZ: 24, roofColor: '#334155', accent: '#38bdf8', sign: 'PLAZA' },
        { texKey: 'ruko_ind',     height: 195, width: 155, depthZ: 20, roofColor: '#475569', accent: '#f59e0b', sign: 'RUKO' },
        { texKey: 'hotel_modern', height: 295, width: 168, depthZ: 22, roofColor: '#3f3f46', accent: '#fbbf24', sign: 'HOTEL' },
        { texKey: 'tower_glass',  height: 410, width: 182, depthZ: 25, roofColor: '#1e293b', accent: '#60a5fa', sign: 'TOWER' },
        { texKey: 'ruko_ind',     height: 178, width: 148, depthZ: 19, roofColor: '#52525b', accent: '#ef4444', sign: '' },
        { texKey: 'hotel_modern', height: 265, width: 162, depthZ: 22, roofColor: '#334155', accent: '#34d399', sign: 'RESIDENCE' }
      ];
      function makeBuildingBlock(idx, side, zStart) {
        const tpl = BUILDING_ARCHETYPES[idx % BUILDING_ARCHETYPES.length];
        const heightVar = 0.90 + ((idx * 17) % 5) * 0.055;
        return {
          texKey: tpl.texKey,
          side,
          z: zStart,
          depthZ: tpl.depthZ,
          width: tpl.width,
          height: Math.round(tpl.height * heightVar),
          roofColor: tpl.roofColor,
          accent: tpl.accent,
          sign: tpl.sign
        };
      }
      const BLOCK_SPACING = 29;
      const BLOCKS_PER_SIDE = 8;
      for (let i = 0; i < BLOCKS_PER_SIDE; i++) {
        race.roadsideProps.push(makeBuildingBlock(i * 2, -1, 6 + i * BLOCK_SPACING));
        race.roadsideProps.push(makeBuildingBlock(i * 2 + 1, 1, 16 + i * BLOCK_SPACING));
      }

      // Sidewalk Pedestrians walking strictly ATAS-BAWAH (Away & Toward Camera)
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const walkDir = i % 2 === 0 ? 1 : -1;
        race.pedestrians.push({
          kind: walkDir > 0 ? 'ped_away' : 'ped_toward',
          side,
          z: 20 + i * 26,
          walkDir,
          walkSpeed: 7.5 + (i % 3) * 2.4,
          phase: Math.random() * Math.PI * 2,
          trotoarOffset: 1.21 + (i % 2) * 0.13
        });
      }

      // Raindrop Pool
      for (let i = 0; i < 90; i++) {
        race.rainDrops.push({
          x: Math.random() * STAGE_W,
          y: Math.random() * STAGE_H,
          len: 12 + Math.random() * 14,
          spd: 520 + Math.random() * 280
        });
      }

      // ============================================================
      // 5. RACER SPAWN (4 PER ROW GRID), STEERING, TAP-TAP & GIFT BOOST
      // ============================================================
      function normalizeUserKey(name) {
        return String(name || 'penonton').replace(/^@+/, '').trim().toLowerCase() || 'penonton';
      }

      function formatDisplayName(name) {
        const clean = String(name || 'penonton').replace(/^@+/, '').trim() || 'penonton';
        return clean.slice(0, 14);
      }

      function addFeedItem(text, cls = '') {
        const box = document.getElementById('eventFeed');
        const div = document.createElement('div');
        div.className = 'feed-item' + (cls ? ' ' + cls : '');
        div.textContent = text;
        box.appendChild(div);
        while (box.children.length > 4) box.removeChild(box.firstChild);
        setTimeout(() => { if (div.parentNode) div.parentNode.removeChild(div); }, 4200);
      }

      let alertTimer = null;
      function showGiftAlertBanner(icon, title, sub, borderColor = '#facc15') {
        const el = document.getElementById('giftAlertBanner');
        el.style.borderColor = borderColor;
        document.getElementById('giftAlertIcon').textContent = icon;
        document.getElementById('giftAlertTitle').textContent = title;
        document.getElementById('giftAlertSub').textContent = sub;
        el.classList.add('show');
        clearTimeout(alertTimer);
        alertTimer = setTimeout(() => el.classList.remove('show'), 3200);
      }

      function addFloatingText(text, x, y, color = '#facc15') {
        race.floatingTexts.push({ text, x, y, color, life: 1.25, maxLife: 1.25 });
      }

      function spawnSparks(x, y, color, count = 12) {
        for (let i = 0; i < count; i++) {
          race.particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 180,
            vy: -40 - Math.random() * 140,
            size: 2.5 + Math.random() * 3.5,
            color,
            life: 0.5 + Math.random() * 0.45
          });
        }
      }

      function getOrSpawnRacer(rawName, avatarUrl) {
        const key = normalizeUserKey(rawName);
        if (race.racerMap.has(key)) {
          const existing = race.racerMap.get(key);
          if (avatarUrl && !existing.avatarUrl) {
            existing.avatarUrl = avatarUrl;
            existing.avatarRec = getAvatarImage(avatarUrl);
          }
          return { racer: existing, isNew: false };
        }

        if (race.racers.length >= MAX_RACERS) {
          return { racer: null, isNew: false };
        }

        const idx = race.racers.length;
        // GRID FORMATION:
        // 4 riders side-by-side in Row 0 (barisan 1); riders 5..8 in Row 1 (barisan 2) behind them, etc.!
        const row = Math.floor(idx / RIDERS_PER_ROW);
        const col = idx % RIDERS_PER_ROW;
        const bikeDef = BIKE_TYPES[Math.floor(Math.random() * BIKE_TYPES.length)];
        const color = AVATAR_PALETTE[idx % AVATAR_PALETTE.length];

        let startDistM = -row * 9.5; // Row 0 = 0m, Row 1 = -9.5m behind, Row 2 = -19m behind
        let startSpeed = 0;
        if (race.phase === 'racing') {
          // Late-joiner enters smoothly near rear of active pack so they appear immediately on screen!
          const minDist = race.racers.length > 0
            ? Math.min(...race.racers.map(r => r.distM))
            : Math.max(0, race.cameraDistM + 6);
          startDistM = Math.max(race.cameraDistM + 5, minDist - 5);
          startSpeed = 62;
        }

        const racer = {
          id: key,
          name: formatDisplayName(rawName),
          avatarUrl: avatarUrl || '',
          avatarRec: avatarUrl ? getAvatarImage(avatarUrl) : null,
          color,
          bikeId: bikeDef.id,
          bikeName: bikeDef.name,
          bikeIcon: bikeDef.icon,
          gridIndex: idx,
          row,
          laneIdx: col,
          laneX: LANE_X[col],
          targetLaneX: LANE_X[col],
          steerTilt: 0,
          distM: startDistM,
          speedKmh: startSpeed,
          baseCruiseKmh: 58 + Math.random() * 11,
          tapBoostKmh: 0,
          tapGlow: 0,
          giftBoostTimer: 0,
          giftBoostPower: 0,
          padBoostTimer: 0,
          slowTimer: 0,
          actionTag: '',
          actionTagTimer: 0,
          actionTagColor: '#38bdf8',
          swaySeed: Math.random() * Math.PI * 2,
          finished: false,
          finishTime: 0,
          screenX: STAGE_W * 0.5,
          screenY: STAGE_H * 0.65
        };

        race.racers.push(racer);
        race.racerMap.set(key, racer);
        playJoinSfx();
        const rowLabel = row === 0 ? 'Baris 1' : `Baris ${row + 1}`;
        addFeedItem(`${bikeDef.icon} @${racer.name} naik ${bikeDef.name} (${rowLabel})`);
        return { racer, isNew: true };
      }

      function steerRacer(racer, dir) {
        if (!racer || racer.finished) return;
        const nextLane = Math.max(0, Math.min(3, racer.laneIdx + dir));
        racer.laneIdx = nextLane;
        racer.targetLaneX = LANE_X[nextLane];
        racer.steerTilt = dir * 0.24;
        racer.actionTag = dir < 0 ? '⬅️ KIRI' : 'KANAN ➡️';
        racer.actionTagColor = '#34d399';
        racer.actionTagTimer = 1.1;
        playSteerSfx();
        addFeedItem(`${dir < 0 ? '⬅️' : '➡️'} @${racer.name} belok ${dir < 0 ? 'KIRI' : 'KANAN'}`, 'steer');
      }

      function applyTapSpeed(racer, tapCount = 1) {
        if (!racer || racer.finished) return;
        const addKmh = Math.min(36, 12 + Math.sqrt(Math.max(1, tapCount)) * 6.5);
        racer.tapBoostKmh = Math.min(54, racer.tapBoostKmh + addKmh);
        racer.tapGlow = 0.85;
        racer.actionTag = '❤️ +NGEBUT!';
        racer.actionTagColor = '#fb7185';
        racer.actionTagTimer = 0.85;
        playTapSfx();
        if (race.phase === 'racing') {
          spawnSparks(racer.screenX, racer.screenY - 6, '#fb7185', 5);
        }
      }

      function applyGiftBoost(racer, giftName, coins = 1) {
        if (!racer || racer.finished) return;
        let power = 52;
        let dur = 3.6;
        let tier = '⚡ TURBO BOOST!';
        let col = '#38bdf8';
        if (coins >= 50) {
          power = 112;
          dur = 6.5;
          tier = '🚀 HYPER ROCKET!';
          col = '#facc15';
        } else if (coins >= 10) {
          power = 78;
          dur = 4.8;
          tier = '🔥 SUPER TURBO!';
          col = '#fb923c';
        }
        racer.giftBoostPower = Math.max(racer.giftBoostPower, power);
        racer.giftBoostTimer = Math.max(racer.giftBoostTimer, dur);
        racer.slowTimer = 0;
        racer.actionTag = tier;
        racer.actionTagColor = col;
        racer.actionTagTimer = 1.8;
        race.shakePower = Math.max(race.shakePower, 6.5);
        playTurboSfx();
        spawnSparks(racer.screenX, racer.screenY - 10, col, 18);
        showGiftAlertBanner('🚀', `${tier} (@${racer.name})`, `Kirim ${giftName} ➔ +${power} km/j selama ${dur.toFixed(1)} dtk!`, col);
        addFeedItem(`🎁 @${racer.name} dapat ${tier}`, 'gift');
      }

      function populateRoadItems() {
        race.roadItems = [];
        if (!settings.roadItems) return;
        const maxM = settings.raceDistanceM - 35;
        for (let m = 55; m < maxM; m += 42 + Math.floor(Math.random() * 22)) {
          const boostLane = Math.floor(Math.random() * 4);
          race.roadItems.push({ kind: 'boost', distM: m, laneIdx: boostLane, hitBy: new Set() });
          const coneLane = (boostLane + 1 + Math.floor(Math.random() * 3)) % 4;
          race.roadItems.push({ kind: 'cone', distM: m + 14, laneIdx: coneLane, hitBy: new Set() });
        }
      }

      function startRaceCountdown() {
        // Ensure at least 4 demo riders if host clicks Mulai when grid is empty
        if (race.racers.length === 0) {
          for (let i = 0; i < 4; i++) {
            const botName = BOT_NAMES[(race.botCursor++) % BOT_NAMES.length];
            getOrSpawnRacer(botName, '');
          }
          addFeedItem('🏁 4 motor peserta siap di garis start!');
        }

        // Line up all current participants neatly in 4-per-row grid formation!
        race.racers.forEach((r, idx) => {
          r.gridIndex = idx;
          r.row = Math.floor(idx / RIDERS_PER_ROW);
          r.col = idx % RIDERS_PER_ROW;
          r.laneIdx = r.col;
          r.laneX = LANE_X[r.col];
          r.targetLaneX = LANE_X[r.col];
          r.steerTilt = 0;
          r.distM = -r.row * 9.5;
          r.speedKmh = 0;
          r.tapBoostKmh = 0;
          r.giftBoostTimer = 0;
          r.giftBoostPower = 0;
          r.padBoostTimer = 0;
          r.slowTimer = 0;
          r.finished = false;
          r.finishTime = 0;
        });

        race.finishOrder = [];
        race.elapsedSec = 0;
        race.cameraDistM = getLobbyTargetCam(race.smoothZoom);
        race.cameraSpeedKmh = 0;
        race.phase = 'countdown';
        race.countdownTimer = 3.2;
        race.lastCountdownInt = 4;
        populateRoadItems();
        document.getElementById('finishModal').classList.remove('open');
        updateHostActionButton();
      }

      function resetLobby() {
        race.phase = 'lobby';
        race.elapsedSec = 0;
        race.cameraDistM = getLobbyTargetCam(race.smoothZoom);
        race.cameraSpeedKmh = 0;
        race.racers = [];
        race.racerMap.clear();
        race.finishOrder = [];
        race.roadItems = [];
        document.getElementById('finishModal').classList.remove('open');
        document.getElementById('countdownOverlay').classList.remove('show');
        updateHostActionButton();
        addFeedItem('🔄 Grid balapan direset! Menunggu penonton gabung...');
      }

      function updateHostActionButton() {
        const btn = document.getElementById('btnStartOrRestart');
        if (race.phase === 'lobby') {
          btn.textContent = '🚦 MULAI BALAPAN';
          btn.classList.remove('warn');
        } else if (race.phase === 'countdown') {
          btn.textContent = '⏱️ BERSIAP START...';
          btn.classList.add('warn');
        } else if (race.phase === 'racing') {
          btn.textContent = '🔁 ULANGI BALAPAN';
          btn.classList.add('warn');
        } else {
          btn.textContent = '🚦 BALAPAN RONDE BARU';
          btn.classList.remove('warn');
        }
      }

      function openFinishModal() {
        document.getElementById('finishSubtitle').textContent =
          `Jarak ${settings.raceDistanceM.toLocaleString('id-ID')} m • ${race.racers.length} Pembalap`;
        const list = document.getElementById('podiumList');
        list.innerHTML = '';
        const ranked = getRankedRacers().slice(0, 5);
        const medals = ['🥇', '🥈', '🥉', '#4', '#5'];
        ranked.forEach((r, idx) => {
          const row = document.createElement('div');
          row.className = 'podium-row' + (idx < 3 ? ` rank${idx + 1}` : '');
          const avatarHtml = r.avatarUrl
            ? `<div class="podium-avatar"><img src="${r.avatarUrl}" style="width:100%;height:100%;object-fit:cover;" onerror="this.remove();" /></div>`
            : `<div class="podium-avatar" style="background:${r.color};">${r.name.charAt(0).toUpperCase()}</div>`;
          const timeText = r.finished
            ? `${r.finishTime.toFixed(1)} dtk`
            : `${Math.max(0, Math.round(r.distM))} m`;
          row.innerHTML = `
            <div class="podium-rank">${medals[idx] || '#' + (idx + 1)}</div>
            ${avatarHtml}
            <div class="podium-info">
              <div class="podium-name">@${r.name}</div>
              <div class="podium-sub">${r.bikeIcon} ${r.bikeName}</div>
            </div>
            <div class="podium-time">${timeText}</div>
          `;
          list.appendChild(row);
        });
        document.getElementById('finishModal').classList.add('open');
        playWinFanfare();
        updateHostActionButton();
      }

      function getRankedRacers() {
        return race.racers.slice().sort((a, b) => {
          if (a.finished && b.finished) return a.finishTime - b.finishTime;
          if (a.finished) return -1;
          if (b.finished) return 1;
          return b.distM - a.distM;
        });
      }

      // ============================================================
      // 6. TIKTOK LIVE EVENT BRIDGE (Chat Kiri/Kanan, Tap-Tap, Gift)
      // ============================================================
      const _bmRecentEvents = new Map();
      function isBalapMotorDuplicate(key, windowMs) {
        const now = Date.now();
        const prev = _bmRecentEvents.get(key);
        if (prev && (now - prev) < windowMs) return true;
        _bmRecentEvents.set(key, now);
        if (_bmRecentEvents.size > 200) {
          const oldest = _bmRecentEvents.keys().next().value;
          _bmRecentEvents.delete(oldest);
        }
        return false;
      }

      function handleTikTokEvent(type, payload) {
        if (!payload) return;
        const uname = (payload.uniqueId || payload.nickname || payload.username || 'penonton').replace(/^@+/, '').trim() || 'penonton';
        const avatar = payload.profilePic || payload.profilePictureUrl || payload.userAvatar || payload.avatar || '';

        if (type === 'connected' || type === 'roomUser') {
          setLiveIndicator(true);
          return;
        }

        if (type === 'viewer-join' || type === 'member' || type === 'join') {
          if (isBalapMotorDuplicate(`join:${uname}`, 6000)) return;
          getOrSpawnRacer(uname, avatar);
          return;
        }

        if (type === 'gift') {
          if (payload.giftType === 1 && payload.repeatEnd === false) return;
          const gName = payload.giftName || 'Gift';
          const repeatCnt = Math.max(1, Number(payload.repeatCount || 1));
          const coins = Number(payload.diamondCount || payload.coinCount || payload.coins || 1) * repeatCnt;
          if (isBalapMotorDuplicate(`gift:${uname}:${gName}:${repeatCnt}`, 1200)) return;
          const { racer } = getOrSpawnRacer(uname, avatar);
          if (racer) applyGiftBoost(racer, gName, coins);
          return;
        }

        if (type === 'like') {
          const cnt = Math.max(1, Number(payload.likeCount || 1));
          if (isBalapMotorDuplicate(`like:${uname}:${cnt}`, 700)) return;
          const { racer } = getOrSpawnRacer(uname, avatar);
          if (racer) applyTapSpeed(racer, cnt);
          return;
        }

        if (type === 'chat' || type === 'comment') {
          const rawTxt = String(payload.comment || payload.text || '').trim();
          const lower = rawTxt.toLowerCase();
          if (!lower) return;
          if (isBalapMotorDuplicate(`chat:${uname}:${lower}`, 1200)) return;

          const wantsLeft = /\b(kiri|left|a)\b/.test(lower) || lower.includes('kiri');
          const wantsRight = /\b(kanan|right|d)\b/.test(lower) || lower.includes('kanan');
          const wantsJoin = /(ikut|gas|join|masuk|motor|balap|main|start|go|vespa|trail|polisi|sport)/.test(lower);

          if (wantsLeft || wantsRight || wantsJoin || settings.autoJoinChat) {
            const { racer } = getOrSpawnRacer(uname, avatar);
            if (!racer) return;
            if (wantsLeft && !wantsRight) {
              steerRacer(racer, -1);
            } else if (wantsRight && !wantsLeft) {
              steerRacer(racer, 1);
            } else if (lower.includes('gas') && race.phase === 'racing') {
              applyTapSpeed(racer, 2);
            }
          }
        }
      }

      window.triggerSocketEvent = function (type, rawData) {
        try {
          const data = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
          setLiveIndicator(true);
          handleTikTokEvent(type, data);
        } catch (_) {}
      };

      function setLiveIndicator(connected) {
        const dot = document.getElementById('liveStatusDot');
        if (connected) dot.classList.remove('offline');
        else dot.classList.add('offline');
      }

      function initOptionalSocket() {
        if (!hostInfo.server || !hostInfo.hasLiveRoom || typeof window.io !== 'function') return;
        try {
          const sock = window.io(hostInfo.server, {
            query: { room: hostInfo.username },
            transports: ['websocket', 'polling']
          });
          sock.on('connect', () => {
            setLiveIndicator(true);
            if (hostInfo.username) {
              sock.emit('join-room', { room: hostInfo.username });
            }
            sock.emit('setUniqueId', hostInfo.username, { enableExtendedGiftInfo: true });
          });
          ['viewer-join', 'member', 'join', 'gift', 'chat', 'comment', 'like', 'roomUser'].forEach(ev => {
            sock.on(ev, data => handleTikTokEvent(ev, data));
          });
        } catch (_) {}
      }

      // ============================================================
      // 7. 3D LOW-POLY CITY + ATAS-BAWAH PEDESTRIANS + RACING RENDERER
      // ============================================================
      const gameCanvas = document.getElementById('gameCanvas');
      const gCtx = gameCanvas.getContext('2d');

      function draw360Panorama(ctx, horizonY, weather) {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 12);
        if (weather === 'malam') {
          skyGrad.addColorStop(0, '#040814');
          skyGrad.addColorStop(0.55, '#0c1a38');
          skyGrad.addColorStop(1, '#1e294c');
        } else if (weather === 'sore') {
          skyGrad.addColorStop(0, '#1e1b4b');
          skyGrad.addColorStop(0.45, '#be185d');
          skyGrad.addColorStop(0.82, '#f97316');
          skyGrad.addColorStop(1, '#fde047');
        } else if (weather === 'hujan') {
          skyGrad.addColorStop(0, '#0f172a');
          skyGrad.addColorStop(0.6, '#1e293b');
          skyGrad.addColorStop(1, '#475569');
        } else {
          skyGrad.addColorStop(0, '#0284c7');
          skyGrad.addColorStop(0.55, '#38bdf8');
          skyGrad.addColorStop(1, '#bae6fd');
        }
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, STAGE_W, horizonY + 10);

        const totalYaw = (race.camYawDeg + race.headingDeg * 0.35);
        const panoW = 1080;
        const offsetPx = (((-totalYaw / 360) * panoW) % panoW + panoW) % panoW;

        if (weather === 'malam') {
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          for (let i = 0; i < 38; i++) {
            const sx = ((i * 73 + offsetPx * 0.4) % STAGE_W);
            const sy = 24 + ((i * 37) % Math.max(40, horizonY - 60));
            ctx.fillRect(sx, sy, 1.5, 1.5);
          }
        }

        const celX = ((220 + offsetPx) % panoW) - 180;
        if (celX > -60 && celX < STAGE_W + 60) {
          const celY = weather === 'sore' ? horizonY - 36 : horizonY - 96;
          const sunGrad = ctx.createRadialGradient(celX, celY, 4, celX, celY, 36);
          if (weather === 'malam') {
            sunGrad.addColorStop(0, '#f8fafc');
            sunGrad.addColorStop(0.35, 'rgba(226, 232, 240, 0.5)');
            sunGrad.addColorStop(1, 'rgba(226, 232, 240, 0)');
          } else {
            sunGrad.addColorStop(0, '#fef9c3');
            sunGrad.addColorStop(0.4, 'rgba(250, 204, 21, 0.55)');
            sunGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
          }
          ctx.fillStyle = sunGrad;
          ctx.beginPath();
          ctx.arc(celX, celY, 36, 0, Math.PI * 2);
          ctx.fill();
        }

        for (let rep = -1; rep <= 1; rep++) {
          const bx = offsetPx + rep * panoW - panoW * 0.5;
          ctx.fillStyle = weather === 'malam' ? '#0b152c' : (weather === 'hujan' ? '#1e293b' : '#335c81');
          ctx.beginPath();
          ctx.moveTo(bx, horizonY);
          const peaks = [0, 90, 210, 340, 480, 620, 770, 920, 1080];
          const heights = [22, 54, 34, 68, 40, 62, 30, 52, 22];
          for (let i = 0; i < peaks.length; i++) {
            ctx.lineTo(bx + peaks[i], horizonY - heights[i]);
          }
          ctx.lineTo(bx + panoW, horizonY);
          ctx.closePath();
          ctx.fill();

          // Low-Poly 3D Distant City Skyline (Two-Tone 3D Faces + Monas Monument)
          const bFront = weather === 'malam' ? '#0b1730' : (weather === 'sore' ? '#3b1d5a' : '#2c4c70');
          const bSide  = weather === 'malam' ? '#060d1f' : (weather === 'sore' ? '#24103f' : '#1b3554');
          const bRoof  = weather === 'malam' ? '#162748' : (weather === 'sore' ? '#6d285f' : '#4a6f96');
          const towers = [
            [36, 36, 58], [82, 28, 86], [118, 42, 48], [172, 32, 98], [214, 46, 66],
            [308, 34, 74], [352, 30, 108], [394, 44, 60], [456, 38, 82], [536, 50, 56],
            [606, 32, 96], [648, 42, 68], [716, 34, 88], [786, 44, 54], [852, 30, 78],
            [926, 42, 64], [986, 36, 84]
          ];
          towers.forEach(([tx, tw, th], idx) => {
            const x = bx + tx;
            if (x + tw + 12 < -40 || x > STAGE_W + 40) return;
            const sideW = Math.max(6, Math.round(tw * 0.28));
            const topY = horizonY - th;
            ctx.fillStyle = bFront;
            ctx.fillRect(x, topY, tw, th);
            ctx.fillStyle = bSide;
            ctx.beginPath();
            ctx.moveTo(x + tw, topY);
            ctx.lineTo(x + tw + sideW, topY + 6);
            ctx.lineTo(x + tw + sideW, horizonY);
            ctx.lineTo(x + tw, horizonY);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = bRoof;
            ctx.fillRect(x, topY, tw, 2.5);
            if (weather === 'siang') {
              ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
              for (let wx = x + 4; wx < x + tw - 4; wx += 7) {
                ctx.fillRect(wx, topY + 5, 2.5, th - 8);
              }
            } else {
              ctx.fillStyle = weather === 'malam' ? 'rgba(253, 224, 71, 0.56)' : 'rgba(253, 224, 71, 0.34)';
              for (let wy = topY + 6; wy < horizonY - 6; wy += 8) {
                for (let wx = x + 4; wx < x + tw - 5; wx += 7) {
                  if ((wx + wy + idx) % 3 !== 0) ctx.fillRect(wx, wy, 3, 3.5);
                }
              }
            }
          });

          const mx = bx + 278;
          if (mx > -40 && mx < STAGE_W + 40) {
            ctx.fillStyle = weather === 'malam' ? '#1e293b' : '#cbd5e1';
            ctx.fillRect(mx - 12, horizonY - 14, 24, 14);
            ctx.fillRect(mx - 4, horizonY - 82, 8, 68);
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.moveTo(mx, horizonY - 96);
            ctx.lineTo(mx + 4.5, horizonY - 82);
            ctx.lineTo(mx - 4.5, horizonY - 82);
            ctx.closePath();
            ctx.fill();
          }
        }

        const hazeGrad = ctx.createLinearGradient(0, horizonY - 38, 0, horizonY + 8);
        const hazeCol = weather === 'malam'
          ? 'rgba(15, 23, 42,'
          : (weather === 'sore'
            ? 'rgba(251, 146, 60,'
            : (weather === 'hujan' ? 'rgba(71, 85, 105,' : 'rgba(186, 230, 253,'));
        hazeGrad.addColorStop(0, hazeCol + '0)');
        hazeGrad.addColorStop(1, hazeCol + '0.46)');
        ctx.fillStyle = hazeGrad;
        ctx.fillRect(0, horizonY - 38, STAGE_W, 46);
      }

      // Draw Compact Realistic Motorcycle + Rider + Profile Photo & Username Tag Overhead
      function drawRacerBike(ctx, r, p, rankIdx, nowMs, weather) {
        const rec = bikeSprites[r.bikeId];
        const x = p.centerX + r.laneX * p.halfW;
        const groundY = p.y;
        r.screenX = x;
        r.screenY = groundY;

        // Compact motorcycle sizing so 4 bikes fit cleanly side-by-side in 1 row (Portrait 9:16!)
        const baseH = 82 * p.scale;
        const aspect = (rec && rec.loaded && rec.img.naturalHeight > 0)
          ? (rec.img.naturalWidth / rec.img.naturalHeight)
          : 0.56;
        const drawH = baseH;
        const drawW = Math.min(baseH * 0.72, baseH * aspect);

        const isMoving = race.phase === 'racing' && r.speedKmh > 4;
        const vib = isMoving ? Math.sin(nowMs * 0.032 + r.swaySeed) * 1.15 * p.scale : 0;
        const isTurbo = r.giftBoostTimer > 0 || r.padBoostTimer > 0;
        const isTap = r.tapGlow > 0;

        ctx.save();
        ctx.translate(x, groundY + vib);

        // 1. Soft elliptical ground contact shadow on asphalt
        const shadowW = drawW * 0.56;
        const shadowH = Math.max(3, drawH * 0.09);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
        ctx.beginPath();
        ctx.ellipse(0, 1.5 * p.scale, shadowW, shadowH, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2. Night/Rain forward headlight cone
        if (weather === 'malam' || weather === 'hujan') {
          const beamGrad = ctx.createLinearGradient(0, -drawH * 0.35, 0, -drawH * 1.9);
          beamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.32)');
          beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
          ctx.fillStyle = beamGrad;
          ctx.beginPath();
          ctx.moveTo(-drawW * 0.25, -drawH * 0.32);
          ctx.lineTo(-drawW * 0.78, -drawH * 1.9);
          ctx.lineTo(drawW * 0.78, -drawH * 1.9);
          ctx.lineTo(drawW * 0.25, -drawH * 0.32);
          ctx.closePath();
          ctx.fill();
        }

        // 3. Leaning motorcycle transform when steering KIRI / KANAN
        ctx.save();
        ctx.rotate(r.steerTilt);

        // Gift Turbo or Tap-Tap exhaust flames!
        if (isTurbo || isTap) {
          const flameLen = (isTurbo ? (24 + Math.random() * 14) : (12 + Math.random() * 6)) * p.scale;
          const exY = -drawH * 0.14;
          const fg = ctx.createLinearGradient(0, exY, 0, exY + flameLen);
          fg.addColorStop(0, '#ffffff');
          fg.addColorStop(0.35, isTurbo ? '#38bdf8' : '#fb7185');
          fg.addColorStop(0.75, '#facc15');
          fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.moveTo(-5.5 * p.scale, exY);
          ctx.lineTo(5.5 * p.scale, exY);
          ctx.lineTo(0, exY + flameLen);
          ctx.closePath();
          ctx.fill();
        }

        // Draw realistic motorcycle sprite
        if (rec && rec.loaded) {
          ctx.drawImage(rec.img, -drawW * 0.5, -drawH * 0.96, drawW, drawH);
        } else {
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.roundRect(-drawW * 0.4, -drawH * 0.9, drawW * 0.8, drawH * 0.86, 6 * p.scale);
          ctx.fill();
        }

        // Flashing Red-Blue Strobe Glow for Motor Polisi!
        if (rec && rec.def.isPolice) {
          const strobe = Math.floor(nowMs / 135) % 2 === 0;
          const sx = drawW * 0.16;
          const sy = -drawH * 0.78;
          const col = strobe ? 'rgba(239, 68, 68, 0.92)' : 'rgba(59, 130, 246, 0.92)';
          const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, 16 * p.scale);
          sg.addColorStop(0, '#ffffff');
          sg.addColorStop(0.35, col);
          sg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, 16 * p.scale, 0, Math.PI * 2);
          ctx.fill();
        }

        // Slowed smoke/bump tint if hit a cone
        if (r.slowTimer > 0) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
          ctx.beginPath();
          ctx.arc(0, -drawH * 0.5, drawW * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore(); // end bike lean

        // 4. PROFILE PHOTO (CIRCULAR AVATAR) + VIEWER USERNAME DIRECTLY ABOVE RIDER HELMET!
        if (p.scale > 0.16) {
          const tagScale = Math.max(0.56, Math.min(1.08, p.scale * 1.15));
          const avatarR = Math.round(11 * tagScale);
          const nameY = -drawH - 9 * tagScale;
          const avatarCy = nameY - avatarR - 8 * tagScale;

          // Rank / Turbo ring color
          const ringColor = isTurbo
            ? '#facc15'
            : (rankIdx === 0 ? '#facc15' : (rankIdx === 1 ? '#e2e8f0' : (rankIdx === 2 ? '#fb923c' : r.color)));

          // Circular Profile Photo Avatar
          ctx.save();
          if (isTurbo) {
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 10;
          }
          ctx.beginPath();
          ctx.arc(0, avatarCy, avatarR, 0, Math.PI * 2);
          ctx.closePath();
          ctx.fillStyle = r.color;
          ctx.fill();

          if (r.avatarRec && r.avatarRec.loaded && !r.avatarRec.failed) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(0, avatarCy, avatarR - 1.2, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(r.avatarRec.img, -(avatarR - 1.2), avatarCy - (avatarR - 1.2), (avatarR - 1.2) * 2, (avatarR - 1.2) * 2);
            ctx.restore();
          } else {
            ctx.fillStyle = '#ffffff';
            ctx.font = `900 ${Math.max(8, Math.round(10.5 * tagScale))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(r.name.charAt(0).toUpperCase(), 0, avatarCy + 0.5);
          }

          ctx.strokeStyle = ringColor;
          ctx.lineWidth = isTurbo ? 2.4 : 1.8;
          ctx.beginPath();
          ctx.arc(0, avatarCy, avatarR, 0, Math.PI * 2);
          ctx.stroke();

          // Tiny #1 crown above leader's avatar!
          if (rankIdx === 0 && race.racers.length > 1) {
            ctx.shadowBlur = 0;
            ctx.font = `${Math.max(9, Math.round(11 * tagScale))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('👑', 0, avatarCy - avatarR - 4 * tagScale);
          }
          ctx.restore();

          // Compact Username Pill under avatar (above rider helmet)
          ctx.save();
          const fontSize = Math.max(7.5, Math.round(9 * tagScale));
          ctx.font = `800 ${fontSize}px sans-serif`;
          const label = (isTurbo ? '⚡' : '') + r.name.slice(0, 10);
          const tw = ctx.measureText(label).width + 10 * tagScale;
          const th = Math.max(12, 14 * tagScale);
          ctx.fillStyle = isTurbo ? 'rgba(120, 53, 15, 0.92)' : 'rgba(9, 16, 32, 0.86)';
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.roundRect(-tw * 0.5, nameY - th * 0.5, tw, th, th * 0.5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = isTurbo ? '#fef08a' : '#f8fafc';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, 0, nameY + 0.5);
          ctx.restore();

          // Micro floating action tag (⬅️ KIRI / KANAN ➡️ / ❤️ +NGEBUT! / 🚀 TURBO!)
          if (r.actionTagTimer > 0 && r.actionTag) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, r.actionTagTimer * 1.4);
            ctx.font = `900 ${Math.max(8, Math.round(9.5 * tagScale))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.strokeStyle = '#091020';
            ctx.lineWidth = 3;
            const ay = avatarCy - avatarR - (rankIdx === 0 ? 15 : 6) * tagScale;
            ctx.strokeText(r.actionTag, 0, ay);
            ctx.fillStyle = r.actionTagColor;
            ctx.fillText(r.actionTag, 0, ay);
            ctx.restore();
          }
        }

        ctx.restore();
      }

      // Draw Checkered Start / Finish Line & 3D Overhead Gate
      function drawTrackBannerGate(ctx, p, label, isFinish) {
        const gw = p.halfW * 2.28;
        const gh = 112 * p.scale;
        ctx.save();

        // Checkered paint strip on asphalt
        const cols = 10;
        const cellW = (p.halfW * 2) / cols;
        const stripH = Math.max(4, 10 * p.scale);
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = c % 2 === 0 ? '#f8fafc' : '#0f172a';
          ctx.fillRect(p.centerX - p.halfW + c * cellW, p.y - stripH * 0.5, cellW + 0.5, stripH);
        }

        // Overhead Steel Arch Gantry
        ctx.strokeStyle = isFinish ? '#facc15' : '#38bdf8';
        ctx.lineWidth = Math.max(2, 5.5 * p.scale);
        ctx.beginPath();
        ctx.moveTo(p.centerX - gw * 0.5, p.y);
        ctx.lineTo(p.centerX - gw * 0.5, p.y - gh);
        ctx.lineTo(p.centerX + gw * 0.5, p.y - gh);
        ctx.lineTo(p.centerX + gw * 0.5, p.y);
        ctx.stroke();

        // Top Banner Board
        const bw = gw * 0.94;
        const bh = Math.max(12, 26 * p.scale);
        const bx = p.centerX - bw * 0.5;
        const by = p.y - gh - bh * 0.5;
        ctx.fillStyle = isFinish ? '#b45309' : '#0c4a6e';
        ctx.strokeStyle = isFinish ? '#fef08a' : '#7dd3fc';
        ctx.lineWidth = Math.max(1, 2 * p.scale);
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 5 * p.scale);
        ctx.fill();
        ctx.stroke();

        if (p.scale > 0.20) {
          ctx.fillStyle = '#ffffff';
          ctx.font = `900 ${Math.max(8, Math.round(13 * p.scale))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, p.centerX, by + bh * 0.52);
        }
        ctx.restore();
      }

      function getZPerMeter(zoom) {
        if (zoom <= 1.0) {
          return 2.15 * (0.28 + 0.72 * zoom);
        }
        return 2.15 * (1 + (zoom - 1) * 0.75);
      }

      function getLobbyTargetCam(zoom) {
        return -18 - Math.max(0, (1 / zoom - 1)) * 36 + Math.max(0, zoom - 1) * 10;
      }

      // Main 9:16 Portrait Frame Renderer
      function renderGameFrame() {
        const ctx = gCtx;
        const w = STAGE_W;
        const h = STAGE_H;
        const weather = settings.weather;
        const zoom = race.smoothZoom;
        // Zoom Out raises camera angle & widens city FOV so trailing riders behind stay clearly visible;
        // Zoom In drops lower & closer for dramatic front-pack close-up!
        const horizonY = 236 - (1 - zoom) * 56;
        const fovScale = 0.72 + zoom * 0.28;
        const camShiftX = -(race.camYawDeg / 90) * 105;

        ctx.save();
        if (race.shakePower > 0.1) {
          ctx.translate((Math.random() - 0.5) * race.shakePower, (Math.random() - 0.5) * race.shakePower);
        }

        // 1. 360° Panoramic Sky & Distant Low-Poly 3D City Skyline
        draw360Panorama(ctx, horizonY, weather);

        // 2. Urban Ground Base beside Sidewalks
        const groundGrad = ctx.createLinearGradient(0, horizonY, 0, h);
        if (weather === 'malam') {
          groundGrad.addColorStop(0, '#0a1220');
          groundGrad.addColorStop(1, '#111b2e');
        } else if (weather === 'hujan') {
          groundGrad.addColorStop(0, '#182330');
          groundGrad.addColorStop(1, '#223042');
        } else if (weather === 'sore') {
          groundGrad.addColorStop(0, '#362c38');
          groundGrad.addColorStop(1, '#443942');
        } else {
          groundGrad.addColorStop(0, '#475569');
          groundGrad.addColorStop(1, '#334155');
        }
        ctx.fillStyle = groundGrad;
        ctx.fillRect(0, horizonY, w, h - horizonY);

        // 3. 2.5D Perspective 4-Lane Racing Road + Concrete Sidewalks (Trotoar)
        const strips = 84;
        const roadTopW = 30 * fovScale;
        const roadBotW = 308 * fovScale;
        const zPerMeter = getZPerMeter(zoom);

        function roadProject(z) {
          const t = Math.max(0.001, Math.min(1, 1 - z / 240));
          const persp = Math.pow(t, 2.12);
          const y = horizonY + (h - horizonY) * persp;
          const halfW = (roadTopW + (roadBotW - roadTopW) * persp) * 0.5;
          const curveShift = race.roadCurve * Math.pow(1 - persp, 2) * 125;
          const centerX = w * 0.5 + curveShift + camShiftX * (1 - persp * 0.65);
          return { y, halfW, centerX, scale: (0.12 + persp * 0.96) * fovScale, persp };
        }

        // Convert world race meters to road screen depth Z (responds dynamically to camera zoom!)
        function metersToRoadZ(distM) {
          return 12 + (distM - race.cameraDistM) * zPerMeter;
        }

        let prev = null;
        for (let i = 0; i <= strips; i++) {
          const z = 240 - (i / strips) * 240;
          const p = roadProject(z);
          if (prev) {
            const worldBand = Math.floor((race.roadZ + z) / 14);
            const alt = worldBand % 2 === 0;

            // Concrete Sidewalks (Trotoar)
            const walkOuter1 = prev.halfW * 1.95;
            const walkOuter2 = p.halfW * 1.95;
            ctx.beginPath();
            ctx.moveTo(prev.centerX - walkOuter1, prev.y);
            ctx.lineTo(prev.centerX + walkOuter1, prev.y);
            ctx.lineTo(p.centerX + walkOuter2, p.y);
            ctx.lineTo(p.centerX - walkOuter2, p.y);
            ctx.closePath();
            if (weather === 'malam') ctx.fillStyle = alt ? '#233044' : '#1d283a';
            else if (weather === 'hujan') ctx.fillStyle = alt ? '#36465c' : '#2d3c50';
            else if (weather === 'sore') ctx.fillStyle = alt ? '#8c7e7a' : '#7d706c';
            else ctx.fillStyle = alt ? '#94a3b8' : '#8292a7';
            ctx.fill();

            // Yellow Indonesian Tactile Guide Strip
            [-1, 1].forEach(side => {
              const tIn1 = prev.halfW * 1.24, tOut1 = prev.halfW * 1.31;
              const tIn2 = p.halfW * 1.24, tOut2 = p.halfW * 1.31;
              ctx.beginPath();
              ctx.moveTo(prev.centerX + side * tIn1, prev.y);
              ctx.lineTo(prev.centerX + side * tOut1, prev.y);
              ctx.lineTo(p.centerX + side * tOut2, p.y);
              ctx.lineTo(p.centerX + side * tIn2, p.y);
              ctx.closePath();
              ctx.fillStyle = weather === 'malam' ? 'rgba(202, 138, 4, 0.55)' : 'rgba(250, 204, 21, 0.78)';
              ctx.fill();
            });

            // Red-White Indonesian Curbs
            const curbW1 = prev.halfW * 1.09, curbW2 = p.halfW * 1.09;
            ctx.beginPath();
            ctx.moveTo(prev.centerX - curbW1, prev.y);
            ctx.lineTo(prev.centerX + curbW1, prev.y);
            ctx.lineTo(p.centerX + curbW2, p.y);
            ctx.lineTo(p.centerX - curbW2, p.y);
            ctx.closePath();
            ctx.fillStyle = alt ? '#f1f5f9' : '#dc2626';
            ctx.fill();

            // Asphalt Racing Surface
            ctx.beginPath();
            ctx.moveTo(prev.centerX - prev.halfW, prev.y);
            ctx.lineTo(prev.centerX + prev.halfW, prev.y);
            ctx.lineTo(p.centerX + p.halfW, p.y);
            ctx.lineTo(p.centerX - p.halfW, p.y);
            ctx.closePath();
            if (weather === 'hujan') ctx.fillStyle = alt ? '#192231' : '#1f2b3d';
            else if (weather === 'malam') ctx.fillStyle = alt ? '#131a26' : '#182030';
            else ctx.fillStyle = alt ? '#2a3342' : '#313c4d';
            ctx.fill();

            // 4-Lane Racing Dividers (-0.44, 0, +0.44)
            if (alt) {
              [-0.44, 0, 0.44].forEach(laneMark => {
                const lw = laneMark === 0 ? 0.020 : 0.014;
                ctx.beginPath();
                ctx.moveTo(prev.centerX + prev.halfW * (laneMark - lw), prev.y);
                ctx.lineTo(prev.centerX + prev.halfW * (laneMark + lw), prev.y);
                ctx.lineTo(p.centerX + p.halfW * (laneMark + lw), p.y);
                ctx.lineTo(p.centerX + p.halfW * (laneMark - lw), p.y);
                ctx.closePath();
                ctx.fillStyle = laneMark === 0 ? 'rgba(250, 204, 21, 0.85)' : 'rgba(241, 245, 249, 0.72)';
                ctx.fill();
              });
            }

            // Street Lamps every 5 bands
            if (worldBand % 5 === 0 && (race.roadZ + z) % 14 < 3.2 && p.persp > 0.06) {
              const poleH = 88 * p.scale;
              [-1, 1].forEach(side => {
                const px = p.centerX + side * (p.halfW * 1.13);
                ctx.strokeStyle = '#475569';
                ctx.lineWidth = Math.max(1.2, 2.8 * p.scale);
                ctx.beginPath();
                ctx.moveTo(px, p.y);
                ctx.lineTo(px, p.y - poleH);
                ctx.lineTo(px - side * 14 * p.scale, p.y - poleH);
                ctx.stroke();
                if (weather !== 'siang') {
                  const lx = px - side * 14 * p.scale;
                  const ly = p.y - poleH;
                  const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 24 * p.scale);
                  lg.addColorStop(0, '#fef9c3');
                  lg.addColorStop(0.4, 'rgba(250, 204, 21, 0.45)');
                  lg.addColorStop(1, 'rgba(250, 204, 21, 0)');
                  ctx.fillStyle = lg;
                  ctx.beginPath();
                  ctx.arc(lx, ly, 24 * p.scale, 0, Math.PI * 2);
                  ctx.fill();
                }
              });
            }
          }
          prev = p;
        }

        // 4. Start Gate & Finish Archway on Road
        const startGateZ = metersToRoadZ(6);
        if (startGateZ > 6 && startGateZ < 225) {
          drawTrackBannerGate(ctx, roadProject(startGateZ), '🚦 GARIS START • BALAPAN MOTOR', false);
        }
        const finishGateZ = metersToRoadZ(settings.raceDistanceM);
        if (finishGateZ > 6 && finishGateZ < 230) {
          drawTrackBannerGate(ctx, roadProject(finishGateZ), '🏁 GARIS FINIS • JUARA!', true);
        }

        // 5. Road Lane Boost Pads (⚡) & Traffic Cones (🚧)
        const nowMs = performance.now();
        race.roadItems.forEach(item => {
          const iz = metersToRoadZ(item.distM);
          if (iz <= 6 || iz >= 220) return;
          const p = roadProject(iz);
          const ix = p.centerX + LANE_X[item.laneIdx] * p.halfW;
          if (item.kind === 'boost') {
            const bw = 28 * p.scale;
            const bh = 16 * p.scale;
            ctx.save();
            ctx.translate(ix, p.y);
            ctx.fillStyle = 'rgba(34, 197, 94, 0.34)';
            ctx.beginPath();
            ctx.ellipse(0, 0, bw * 0.72, bh * 0.55, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#4ade80';
            ctx.lineWidth = Math.max(1.5, 3 * p.scale);
            ctx.beginPath();
            ctx.moveTo(-bw * 0.38, bh * 0.2);
            ctx.lineTo(0, -bh * 0.36);
            ctx.lineTo(bw * 0.38, bh * 0.2);
            ctx.stroke();
            ctx.restore();
          }
        });

        // 6. Painter's Algorithm Depth-Sorted World:
        // Low-Poly 3D Buildings, Atas-Bawah Pedestrians, Road Cones, and Viewer Motorcycles!
        const rankedList = getRankedRacers();
        const rankById = new Map();
        rankedList.forEach((r, idx) => rankById.set(r.id, idx));

        const renderList = [];
        race.roadsideProps.forEach(prop => {
          if (prop.z + prop.depthZ > 5 && prop.z < 236) {
            renderList.push({ kind: 'building', z: prop.z + prop.depthZ * 0.45, obj: prop });
          }
        });
        race.pedestrians.forEach(ped => {
          if (ped.z > 4 && ped.z < 228) {
            renderList.push({ kind: 'ped', z: ped.z, obj: ped });
          }
        });
        race.roadItems.forEach(item => {
          if (item.kind !== 'cone') return;
          const iz = metersToRoadZ(item.distM);
          if (iz > 6 && iz < 220) {
            renderList.push({ kind: 'cone', z: iz, obj: item });
          }
        });
        race.racers.forEach(r => {
          const rz = metersToRoadZ(r.distM);
          if (rz > 4 && rz < 230) {
            renderList.push({ kind: 'racer', z: rz, obj: r });
          }
        });

        renderList.sort((a, b) => b.z - a.z);

        const weatherShade = weather === 'malam'
          ? 'rgba(8, 15, 34, 0.46)'
          : (weather === 'sore'
            ? 'rgba(154, 52, 18, 0.18)'
            : (weather === 'hujan' ? 'rgba(15, 23, 42, 0.28)' : ''));
        const fogBaseRgb = weather === 'malam'
          ? '12, 22, 46'
          : (weather === 'sore'
            ? '180, 92, 68'
            : (weather === 'hujan' ? '55, 70, 90' : '165, 212, 240'));

        // Ultra-lightweight Low-Poly 3D Perspective Building Renderer wrapped with Realistic Facade Texture
        function drawLowPoly3DBuilding(b) {
          const zNear = Math.max(2, b.z);
          const zFar = Math.min(239, b.z + b.depthZ);
          if (zFar <= zNear + 0.5) return;

          const pN = roadProject(zNear);
          const pF = roadProject(zFar);

          const innerNX = pN.centerX + b.side * (pN.halfW * 1.48);
          const innerFX = pF.centerX + b.side * (pF.halfW * 1.48);
          const outerNX = innerNX + b.side * (b.width * pN.scale);
          const outerFX = innerFX + b.side * (b.width * pF.scale);

          const baseNY = pN.y + 3 * pN.scale;
          const baseFY = pF.y + 3 * pF.scale;
          const roofNY = baseNY - b.height * pN.scale;
          const roofFY = baseFY - b.height * pF.scale;

          const minX = Math.min(innerNX, innerFX, outerNX, outerFX);
          const maxX = Math.max(innerNX, innerFX, outerNX, outerFX);
          if (maxX < -16 || minX > w + 16) return;

          const rec = envSprites[b.texKey];
          const texReady = !!(rec && rec.loaded);
          const img = texReady ? rec.img : null;
          const distFog = zNear > 105 ? Math.min(0.68, ((zNear - 105) / 130) * 0.68) : 0;

          ctx.save();

          // Ground contact shadow
          ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
          ctx.beginPath();
          ctx.moveTo(innerNX, baseNY);
          ctx.lineTo(innerFX, baseFY);
          ctx.lineTo(innerFX - b.side * (10 * pF.scale), baseFY + 2 * pF.scale);
          ctx.lineTo(innerNX - b.side * (14 * pN.scale), baseNY + 3 * pN.scale);
          ctx.closePath();
          ctx.fill();

          if (weather !== 'siang' && zNear < 150) {
            const midX = (innerNX + innerFX) * 0.5 - b.side * (8 * pN.scale);
            const midY = (baseNY + baseFY) * 0.5;
            const spillR = Math.max(8, 34 * pN.scale);
            const lg = ctx.createRadialGradient(midX, midY, 1, midX, midY, spillR);
            lg.addColorStop(0, 'rgba(253, 224, 71, 0.32)');
            lg.addColorStop(1, 'rgba(253, 224, 71, 0)');
            ctx.fillStyle = lg;
            ctx.beginPath();
            ctx.ellipse(midX, midY, spillR, Math.max(4, spillR * 0.34), 0, 0, Math.PI * 2);
            ctx.fill();
          }

          // FACE A: Receding Street Wall
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(innerNX, roofNY);
          ctx.lineTo(innerFX, roofFY);
          ctx.lineTo(innerFX, baseFY);
          ctx.lineTo(innerNX, baseNY);
          ctx.closePath();
          ctx.clip();

          if (texReady) {
            const slices = zNear < 55 ? 8 : (zNear < 130 ? 5 : 2);
            const iw = img.naturalWidth || img.width;
            const ih = img.naturalHeight || img.height;
            for (let s = 0; s < slices; s++) {
              const u0 = s / slices;
              const u1 = (s + 1) / slices;
              const x0 = innerNX + (innerFX - innerNX) * u0;
              const x1 = innerNX + (innerFX - innerNX) * u1;
              const top0 = roofNY + (roofFY - roofNY) * u0;
              const top1 = roofNY + (roofFY - roofNY) * u1;
              const bot0 = baseNY + (baseFY - baseNY) * u0;
              const bot1 = baseNY + (baseFY - baseNY) * u1;
              const topMid = (top0 + top1) * 0.5;
              const botMid = (bot0 + bot1) * 0.5;
              const padTop = Math.abs(top1 - top0) * 0.55 + 1;
              const padBot = Math.abs(bot1 - bot0) * 0.55 + 1;
              const dx = Math.min(x0, x1) - 0.6;
              const dw = Math.abs(x1 - x0) + 1.3;
              const dy = topMid - padTop;
              const dh = (botMid - topMid) + padTop + padBot;
              if (dw > 0.4 && dh > 1) {
                const sx = u0 * iw;
                const sw = Math.max(1, (u1 - u0) * iw);
                ctx.drawImage(img, sx, 0, sw, ih, dx, dy, dw, dh);
              }
            }
          } else {
            ctx.fillStyle = b.roofColor;
            ctx.fillRect(Math.min(innerNX, innerFX), Math.min(roofNY, roofFY), Math.abs(innerNX - innerFX) + 2, Math.max(baseNY, baseFY) - Math.min(roofNY, roofFY));
          }

          ctx.fillStyle = b.side === -1 ? 'rgba(15, 23, 42, 0.16)' : 'rgba(15, 23, 42, 0.24)';
          ctx.fill();
          if (weatherShade) { ctx.fillStyle = weatherShade; ctx.fill(); }
          if (weather === 'malam' && zNear < 165) {
            ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
            const rows = b.texKey === 'ruko_ind' ? 3 : 6;
            for (let r = 1; r < rows; r++) {
              const frac = r / (rows + 0.6);
              const wy0 = roofNY + (baseNY - roofNY) * frac;
              const wy1 = roofFY + (baseFY - roofFY) * frac;
              const bandH = Math.max(1.5, (baseNY - roofNY) * 0.055);
              ctx.beginPath();
              ctx.moveTo(innerNX, wy0);
              ctx.lineTo(innerFX, wy1);
              ctx.lineTo(innerFX, wy1 + bandH * (pF.scale / Math.max(0.08, pN.scale)));
              ctx.lineTo(innerNX, wy0 + bandH);
              ctx.closePath();
              ctx.fill();
            }
          }
          if (distFog > 0.01) {
            ctx.fillStyle = `rgba(${fogBaseRgb}, ${distFog.toFixed(2)})`;
            ctx.fill();
          }
          ctx.restore();

          // FACE B: Front-Facing 3D Wall
          const frontLeftX = Math.min(innerNX, outerNX);
          const frontW = Math.abs(outerNX - innerNX);
          const frontH = baseNY - roofNY;
          if (b.z >= 2.5 && frontW > 1.5 && frontH > 2 && frontLeftX < w + 8 && frontLeftX + frontW > -8) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(frontLeftX, roofNY, frontW, frontH);
            ctx.clip();
            if (texReady) {
              const iw = img.naturalWidth || img.width;
              const ih = img.naturalHeight || img.height;
              ctx.drawImage(img, iw * 0.08, 0, iw * 0.84, ih, frontLeftX, roofNY, frontW, frontH);
            } else {
              ctx.fillStyle = b.roofColor;
              ctx.fillRect(frontLeftX, roofNY, frontW, frontH);
            }
            ctx.fillStyle = b.side === -1 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(15, 23, 42, 0.10)';
            ctx.fillRect(frontLeftX, roofNY, frontW, frontH);
            if (weatherShade) { ctx.fillStyle = weatherShade; ctx.fillRect(frontLeftX, roofNY, frontW, frontH); }
            if (distFog > 0.01) { ctx.fillStyle = `rgba(${fogBaseRgb}, ${distFog.toFixed(2)})`; ctx.fillRect(frontLeftX, roofNY, frontW, frontH); }
            ctx.restore();

            const trimH = Math.max(2, 5.5 * pN.scale);
            ctx.fillStyle = weather === 'malam' ? '#1e293b' : b.roofColor;
            ctx.fillRect(frontLeftX, roofNY - trimH * 0.5, frontW, trimH);

            ctx.strokeStyle = weather === 'malam' ? '#334155' : '#64748b';
            ctx.lineWidth = Math.max(1, 2.4 * pN.scale);
            ctx.beginPath();
            ctx.moveTo(innerNX, roofNY);
            ctx.lineTo(innerFX, roofFY);
            ctx.stroke();

            ctx.strokeStyle = weather === 'malam' ? 'rgba(148, 163, 184, 0.28)' : 'rgba(241, 245, 249, 0.42)';
            ctx.lineWidth = Math.max(1, 1.8 * pN.scale);
            ctx.beginPath();
            ctx.moveTo(innerNX, roofNY);
            ctx.lineTo(innerNX, baseNY);
            ctx.stroke();

            if (b.sign && zNear > 12 && zNear < 120 && roofNY > 18 && roofNY < horizonY + 110) {
              const signW = Math.min(frontW * 0.72, 58 * pN.scale);
              const signH = Math.max(6, 13 * pN.scale);
              const sx = b.side === -1 ? (innerNX - signW - 4 * pN.scale) : (innerNX + 4 * pN.scale);
              const sy = roofNY - signH - 2 * pN.scale;
              ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
              ctx.fillRect(sx, sy, signW, signH);
              ctx.strokeStyle = b.accent;
              ctx.lineWidth = Math.max(0.8, 1.2 * pN.scale);
              ctx.strokeRect(sx, sy, signW, signH);
              if (pN.scale > 0.28) {
                ctx.fillStyle = weather === 'malam' ? b.accent : '#f8fafc';
                ctx.font = `900 ${Math.max(6, Math.round(8.5 * pN.scale))}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(b.sign, sx + signW * 0.5, sy + signH * 0.52);
              }
            }
          }
          ctx.restore();
        }

        renderList.forEach(item => {
          if (item.kind === 'building') {
            drawLowPoly3DBuilding(item.obj);
          } else if (item.kind === 'ped') {
            const ped = item.obj;
            const spriteKey = ped.walkDir > 0 ? 'ped_away' : 'ped_toward';
            const rec = envSprites[spriteKey];
            if (!rec || !rec.loaded) return;
            const p = roadProject(ped.z);
            const pw = rec.spec.baseW * p.scale;
            const ph = rec.spec.baseH * p.scale;
            const px = p.centerX + ped.side * (p.halfW * ped.trotoarOffset);

            const stepWave = nowMs * 0.0085 + ped.phase;
            const strideBob = Math.abs(Math.sin(stepWave)) * 3.0 * p.scale;
            const strideTilt = Math.sin(stepWave) * 0.026;
            const strideScaleY = 1.0 - Math.abs(Math.sin(stepWave)) * 0.025;

            ctx.save();
            ctx.translate(px, p.y);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
            ctx.beginPath();
            ctx.ellipse(0, 1 * p.scale, pw * 0.46, Math.max(2, 4.2 * p.scale), 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.translate(0, -strideBob);
            ctx.rotate(strideTilt);
            ctx.scale(1, strideScaleY);
            if (ped.z > 155) ctx.globalAlpha = Math.max(0.25, 1 - (ped.z - 155) / 95);
            ctx.drawImage(rec.img, -pw * 0.5, -ph, pw, ph);
            ctx.restore();
          } else if (item.kind === 'cone') {
            const c = item.obj;
            const p = roadProject(item.z);
            const cx = p.centerX + LANE_X[c.laneIdx] * p.halfW;
            const cw = 18 * p.scale;
            const ch = 22 * p.scale;
            ctx.save();
            ctx.translate(cx, p.y);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.beginPath();
            ctx.ellipse(0, 1, cw * 0.65, Math.max(2, 4 * p.scale), 0, 0, Math.PI * 2);
            ctx.fill();
            // Orange traffic cone with white reflective collar
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(-cw * 0.5, 0);
            ctx.lineTo(cw * 0.5, 0);
            ctx.lineTo(cw * 0.14, -ch);
            ctx.lineTo(-cw * 0.14, -ch);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(-cw * 0.28, -ch * 0.58, cw * 0.56, ch * 0.18);
            ctx.restore();
          } else if (item.kind === 'racer') {
            const r = item.obj;
            const p = roadProject(item.z);
            drawRacerBike(ctx, r, p, rankById.get(r.id) ?? 99, nowMs, weather);
          }
        });

        // 7. Rain FX
        if (weather === 'hujan') {
          ctx.save();
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.52)';
          ctx.lineWidth = 1.25;
          race.rainDrops.forEach(d => {
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x - 5, d.y + d.len);
            ctx.stroke();
          });
          ctx.restore();
        }

        // 8. Spark Particles & Floating Texts
        race.particles.forEach(pt => {
          ctx.save();
          ctx.globalAlpha = Math.max(0, pt.life);
          ctx.fillStyle = pt.color;
          ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
          ctx.restore();
        });

        race.floatingTexts.forEach(ft => {
          ctx.save();
          ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
          ctx.font = '900 12.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3.5;
          ctx.strokeText(ft.text, ft.x, ft.y);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x, ft.y);
          ctx.restore();
        });

        ctx.restore();
      }

      // ============================================================
      // 8. SIMULATION UPDATE LOOP
      // ============================================================
      let lastTs = performance.now();
      let hudTick = 0;

      function updateSimulation(dt) {
        const weather = settings.weather;
        race.shakePower = Math.max(0, race.shakePower - dt * 18);

        if (!race.camDragging && Math.abs(race.camYawDeg) > 0.5) {
          race.camYawDeg *= Math.pow(0.08, dt);
          if (Math.abs(race.camYawDeg) < 0.5) race.camYawDeg = 0;
        }

        if (weather === 'hujan') {
          race.rainDrops.forEach(d => {
            d.y += d.spd * dt;
            d.x -= d.spd * 0.28 * dt;
            if (d.y > STAGE_H) { d.y = -20; d.x = Math.random() * (STAGE_W + 60); }
            if (d.x < -10) d.x = STAGE_W + 10;
          });
        }

        race.particles = race.particles.filter(pt => {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy += 320 * dt;
          pt.life -= dt;
          return pt.life > 0;
        });

        race.floatingTexts = race.floatingTexts.filter(ft => {
          ft.y -= 34 * dt;
          ft.life -= dt;
          return ft.life > 0;
        });

        // Countdown phase (3 - 2 - 1 - GAS!)
        if (race.phase === 'countdown') {
          race.countdownTimer -= dt;
          const ov = document.getElementById('countdownOverlay');
          const numEl = document.getElementById('countdownNum');
          const subEl = document.getElementById('countdownSub');
          ov.classList.add('show');
          const curInt = Math.ceil(race.countdownTimer);
          if (curInt > 0) {
            if (curInt !== race.lastCountdownInt) {
              race.lastCountdownInt = curInt;
              numEl.textContent = String(curInt);
              subEl.textContent = 'TAP-TAP & KOMEN KIRI/KANAN!';
              playCountdownBeep(false);
            }
          } else {
            if (race.lastCountdownInt !== 0) {
              race.lastCountdownInt = 0;
              numEl.textContent = 'GAS!';
              subEl.textContent = '🏁 BALAPAN DIMULAI!';
              playCountdownBeep(true);
            }
            if (race.countdownTimer <= -0.45) {
              ov.classList.remove('show');
              race.phase = 'racing';
              updateHostActionButton();
            }
          }
        }

        // Update racers' lateral steering & physics
        let leaderDist = 0;
        if (race.racers.length > 0) {
          leaderDist = Math.max(...race.racers.map(r => r.distM));
        }

        let worldDeltaM = 0;
        if (race.phase === 'racing') {
          race.elapsedSec += dt;
          // Gentle scenic city road curvature
          race.targetCurve = Math.sin(race.elapsedSec * 0.24) * 0.42;
          race.roadCurve += (race.targetCurve - race.roadCurve) * Math.min(1, dt * 1.8);
          race.headingDeg = (race.headingDeg + race.roadCurve * dt * 12) % 360;

          let allFinished = race.racers.length > 0;
          race.racers.forEach(r => {
            // Smooth lane switch
            const laneDiff = r.targetLaneX - r.laneX;
            r.laneX += laneDiff * Math.min(1, dt * 9.5);
            r.steerTilt += (Math.max(-0.24, Math.min(0.24, laneDiff * 0.9)) - r.steerTilt) * Math.min(1, dt * 10);

            if (r.actionTagTimer > 0) r.actionTagTimer = Math.max(0, r.actionTagTimer - dt);
            if (r.tapGlow > 0) r.tapGlow = Math.max(0, r.tapGlow - dt);
            if (r.giftBoostTimer > 0) {
              r.giftBoostTimer = Math.max(0, r.giftBoostTimer - dt);
              if (r.giftBoostTimer <= 0) r.giftBoostPower = 0;
            }
            if (r.padBoostTimer > 0) r.padBoostTimer = Math.max(0, r.padBoostTimer - dt);
            if (r.slowTimer > 0) r.slowTimer = Math.max(0, r.slowTimer - dt);

            // Smooth decay of Tap-Tap boost so active tappers stay faster!
            r.tapBoostKmh = Math.max(0, r.tapBoostKmh - 14 * dt);

            if (r.finished) {
              // Coast gently past finish line
              r.speedKmh = Math.max(24, r.speedKmh - 26 * dt);
              r.distM += (r.speedKmh / 3.6) * dt * 0.45;
              return;
            }

            allFinished = false;

            // Slight natural pack rubber-banding so trailing riders remain visible & competitive
            const gapBehind = Math.max(0, leaderDist - r.distM);
            const slipstream = Math.min(16, gapBehind * 0.28);
            const waveVar = Math.sin(race.elapsedSec * 1.4 + r.swaySeed) * 4.5;

            let targetSpd = r.baseCruiseKmh + waveVar + slipstream + r.tapBoostKmh;
            if (r.giftBoostTimer > 0) targetSpd += r.giftBoostPower;
            if (r.padBoostTimer > 0) targetSpd += 36;
            if (r.slowTimer > 0) targetSpd = Math.max(24, targetSpd - 32);

            r.speedKmh += (targetSpd - r.speedKmh) * Math.min(1, dt * 4.2);
            const dMeters = (r.speedKmh / 3.6) * dt * 0.72;
            r.distM += dMeters;

            // Check Lane Boost Pads & Cones (makes KIRI / KANAN steering super rewarding!)
            for (let i = 0; i < race.roadItems.length; i++) {
              const item = race.roadItems[i];
              if (item.hitBy.has(r.id)) continue;
              if (Math.abs(r.distM - item.distM) < 3.2 && Math.abs(r.laneX - LANE_X[item.laneIdx]) < 0.20) {
                item.hitBy.add(r.id);
                if (item.kind === 'boost') {
                  r.padBoostTimer = 1.9;
                  r.actionTag = '⚡ JALUR BOOST!';
                  r.actionTagColor = '#4ade80';
                  r.actionTagTimer = 1.2;
                  playTapSfx();
                } else if (item.kind === 'cone' && r.giftBoostTimer <= 0) {
                  r.slowTimer = 1.25;
                  r.speedKmh *= 0.68;
                  r.actionTag = '🚧 NABRAK CONE!';
                  r.actionTagColor = '#f87171';
                  r.actionTagTimer = 1.2;
                  spawnSparks(r.screenX, r.screenY - 6, '#f97316', 8);
                }
              }
            }

            // Finish Line Cross!
            if (r.distM >= settings.raceDistanceM) {
              r.finished = true;
              r.finishTime = race.elapsedSec;
              race.finishOrder.push(r);
              const pos = race.finishOrder.length;
              const medal = pos === 1 ? '🥇' : (pos === 2 ? '🥈' : (pos === 3 ? '🥉' : `#${pos}`));
              addFeedItem(`${medal} @${r.name} FINIS (${r.finishTime.toFixed(1)} dtk)!`, 'gift');
              if (pos === 1) {
                showGiftAlertBanner('🏆', `JUARA 1: @${r.name}!`, `${r.bikeIcon} ${r.bikeName} • ${r.finishTime.toFixed(1)} detik!`, '#facc15');
                playWinFanfare();
              }
            }
          });

          // Smoothly glide camera zoom toward target setting
          race.smoothZoom += (settings.cameraZoom - race.smoothZoom) * Math.min(1, dt * 7.5);

          // Track leading pack smoothly — and pull further back toward rear riders when zoomed out!
          const ranked = getRankedRacers();
          const zZoom = race.smoothZoom;
          const leadDist = ranked.length > 0 ? ranked[0].distM : 0;
          const midPackDist = ranked.length > 0 ? ranked[Math.min(3, ranked.length - 1)].distM : 0;
          const tailDist = ranked.length > 0 ? ranked[ranked.length - 1].distM : 0;
          const outFactor = Math.max(0, Math.min(1, (1 - zZoom) / 0.65));
          const defaultFocus = leadDist * 0.72 + midPackDist * 0.28;
          const rearFocus = leadDist * 0.42 + tailDist * 0.58;
          const topFocus = defaultFocus * (1 - outFactor) + rearFocus * outFactor;
          const backOffsetM = zZoom <= 1.0
            ? (22 + (1 / zZoom - 1) * 32)
            : Math.max(12, 22 - (zZoom - 1) * 14);
          const minCamM = getLobbyTargetCam(zZoom);
          const prevCam = race.cameraDistM;
          const targetCam = Math.max(minCamM, topFocus - backOffsetM);
          race.cameraDistM += (targetCam - race.cameraDistM) * Math.min(1, dt * 4.8);
          worldDeltaM = Math.max(0, race.cameraDistM - prevCam);
          race.cameraSpeedKmh = (worldDeltaM / Math.max(0.001, dt)) * 3.6;

          // End race once top 3 finish (or all racers finish)
          const finishGoal = Math.min(3, race.racers.length);
          if ((race.finishOrder.length >= finishGoal && finishGoal > 0) || allFinished) {
            race.phase = 'finished';
            openFinishModal();
          }
        } else {
          // Smoothly glide camera zoom & camera pull-back in Lobby / Countdown / Finished too!
          race.smoothZoom += (settings.cameraZoom - race.smoothZoom) * Math.min(1, dt * 7.5);
          if (race.phase === 'lobby' || race.phase === 'countdown') {
            const lobbyTarget = getLobbyTargetCam(race.smoothZoom);
            race.cameraDistM += (lobbyTarget - race.cameraDistM) * Math.min(1, dt * 6.5);
          }

          // Lobby / Countdown / Finished: smooth steering animations still work on grid!
          race.racers.forEach(r => {
            const laneDiff = r.targetLaneX - r.laneX;
            r.laneX += laneDiff * Math.min(1, dt * 9.5);
            r.steerTilt += (Math.max(-0.22, Math.min(0.22, laneDiff * 0.8)) - r.steerTilt) * Math.min(1, dt * 10);
            if (r.actionTagTimer > 0) r.actionTagTimer = Math.max(0, r.actionTagTimer - dt);
          });
          // Gentle idle road drift only when finished
          if (race.phase === 'finished') {
            worldDeltaM = 4.5 * dt;
          }
        }

        // Advance road stripe & Low-Poly 3D City Blocks smoothly!
        const worldDeltaZ = worldDeltaM * getZPerMeter(race.smoothZoom);
        race.roadZ += worldDeltaZ;

        const totalBlockSpan = BLOCK_SPACING * BLOCKS_PER_SIDE;
        race.roadsideProps.forEach(prop => {
          prop.z -= worldDeltaZ * 0.85;
          if (prop.z + prop.depthZ < 4) {
            prop.z += totalBlockSpan;
            const tpl = BUILDING_ARCHETYPES[Math.floor(Math.random() * BUILDING_ARCHETYPES.length)];
            prop.texKey = tpl.texKey;
            prop.depthZ = tpl.depthZ;
            prop.width = tpl.width;
            prop.height = Math.round(tpl.height * (0.88 + Math.random() * 0.24));
            prop.roofColor = tpl.roofColor;
            prop.accent = tpl.accent;
            prop.sign = tpl.sign;
          }
        });

        // Sidewalk pedestrians ALWAYS walk smoothly ATAS-BAWAH (even while racers wait at start!)
        race.pedestrians.forEach(ped => {
          const pedRelZ = worldDeltaZ * 0.85 - ped.walkDir * ped.walkSpeed * dt * 0.75;
          ped.z -= pedRelZ;
          if (ped.z < 5) {
            ped.z += 224;
            ped.walkDir = Math.random() > 0.5 ? 1 : -1;
            ped.kind = ped.walkDir > 0 ? 'ped_away' : 'ped_toward';
          } else if (ped.z > 232) {
            ped.z -= 224;
            ped.walkDir = Math.random() > 0.5 ? 1 : -1;
            ped.kind = ped.walkDir > 0 ? 'ped_away' : 'ped_toward';
          }
        });
      }

      // ============================================================
      // 9. HUD SYNC & MAIN LOOP
      // ============================================================
      function updateHud() {
        const count = race.racers.length;
        const rows = Math.max(1, Math.ceil(count / RIDERS_PER_ROW));
        const statusEl = document.getElementById('hudRaceStatus');
        const countEl = document.getElementById('hudRiderCount');

        if (race.phase === 'lobby') {
          statusEl.textContent = 'LOBBY BALAPAN MOTOR';
          countEl.textContent = `${count} Peserta (${rows} Baris) • Siap Start`;
        } else if (race.phase === 'countdown') {
          statusEl.textContent = 'BERSIAP START!';
          countEl.textContent = `${count} Motor di Grid (${rows} Baris)`;
        } else if (race.phase === 'racing') {
          statusEl.textContent = `BALAPAN LIVE • ${race.elapsedSec.toFixed(0)}d`;
          countEl.textContent = `${count} Motor Melaju!`;
        } else {
          statusEl.textContent = 'BALAPAN SELESAI!';
          countEl.textContent = `${count} Peserta • Podium Siap`;
        }

        const ranked = getRankedRacers();
        const leadDist = ranked.length > 0 ? Math.max(0, Math.min(settings.raceDistanceM, ranked[0].distM)) : 0;
        const pct = Math.min(100, (leadDist / Math.max(100, settings.raceDistanceM)) * 100);
        document.getElementById('hudDistLabel').textContent = `🏁 Jarak: ${settings.raceDistanceM.toLocaleString('id-ID')} m`;
        document.getElementById('hudLeaderDist').textContent = `${Math.round(leadDist)} m / ${settings.raceDistanceM} m`;
        document.getElementById('hudProgressFill').style.width = `${pct.toFixed(1)}%`;

        // Rider progress dots on distance track
        const dotsEl = document.getElementById('hudProgressDots');
        dotsEl.innerHTML = ranked.slice(0, 8).map(r => {
          const rp = Math.max(0, Math.min(100, (Math.max(0, r.distM) / settings.raceDistanceM) * 100));
          return `<span class="r-dot" style="left:${rp.toFixed(1)}%;background:${r.color};"></span>`;
        }).join('');

        // Top-3 Live Leaderboard
        const strip = document.getElementById('leaderStrip');
        const medals = ['🥇', '🥈', '🥉'];
        const cls = ['p1', 'p2', 'p3'];
        let html = '';
        for (let i = 0; i < 3; i++) {
          const r = ranked[i];
          if (r) {
            const dTxt = r.finished ? '🏁' : `${Math.max(0, Math.round(r.distM))}m`;
            html += `<div class="leader-chip ${cls[i]}"><span>${medals[i]}</span><span class="leader-name">${r.name}</span><span class="leader-dist">${dTxt}</span></div>`;
          } else {
            html += `<div class="leader-chip ${cls[i]}"><span>${medals[i]}</span><span class="leader-name">-</span></div>`;
          }
        }
        strip.innerHTML = html;
      }

      function mainLoop(ts) {
        const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
        lastTs = ts;
        updateSimulation(dt);
        renderGameFrame();
        hudTick += dt;
        if (hudTick >= 0.09) {
          hudTick = 0;
          updateHud();
        }
        requestAnimationFrame(mainLoop);
      }

      // ============================================================
      // 10. UI EVENTS, SETTINGS MODAL & QUICK TEST CONTROLS
      // ============================================================
      function formatZoomLabel(z) {
        if (z <= 0.65) return `${z.toFixed(1)}x Jauh`;
        if (z >= 1.25) return `${z.toFixed(1)}x Dekat`;
        return `${z.toFixed(1)}x Normal`;
      }

      function updateZoomBadgeUI() {
        const badge = document.getElementById('btnZoomReset');
        if (badge) badge.textContent = `${settings.cameraZoom.toFixed(1)}x`;
      }

      let zoomSaveTimer = null;
      function setCameraZoom(nextZoom, persistNow = false) {
        settings.cameraZoom = clampZoom(nextZoom);
        updateZoomBadgeUI();
        if (persistNow) {
          clearTimeout(zoomSaveTimer);
          savePersistedSettings();
        } else {
          clearTimeout(zoomSaveTimer);
          zoomSaveTimer = setTimeout(savePersistedSettings, 350);
        }
      }

      function syncSettingsModalUI() {
        const slider = document.getElementById('sliderDistance');
        slider.value = String(settings.raceDistanceM);
        document.getElementById('lblDistPreview').textContent = `${settings.raceDistanceM.toLocaleString('id-ID')} m`;
        document.querySelectorAll('#distPresetChips .chip-btn').forEach(btn => {
          btn.classList.toggle('active', Number(btn.getAttribute('data-dist')) === settings.raceDistanceM);
        });
        const zoomSlider = document.getElementById('sliderCameraZoom');
        if (zoomSlider) {
          zoomSlider.value = String(Math.round(settings.cameraZoom * 100));
          document.getElementById('lblZoomPreview').textContent = formatZoomLabel(settings.cameraZoom);
          document.querySelectorAll('#zoomPresetChips .chip-btn').forEach(btn => {
            btn.classList.toggle('active', Math.abs(Number(btn.getAttribute('data-zoom')) - settings.cameraZoom) < 0.06);
          });
        }
        document.querySelectorAll('#weatherChips .chip-btn').forEach(btn => {
          btn.classList.toggle('active', btn.getAttribute('data-weather') === settings.weather);
        });
        document.getElementById('chkAutoJoinChat').checked = settings.autoJoinChat;
        document.getElementById('chkRoadItems').checked = settings.roadItems;
        document.getElementById('chkSoundOn').checked = settings.soundOn;
      }

      document.getElementById('sliderCameraZoom').addEventListener('input', (e) => {
        const z = clampZoom(Number(e.target.value) / 100);
        setCameraZoom(z, false);
        document.getElementById('lblZoomPreview').textContent = formatZoomLabel(z);
        document.querySelectorAll('#zoomPresetChips .chip-btn').forEach(btn => {
          btn.classList.toggle('active', Math.abs(Number(btn.getAttribute('data-zoom')) - z) < 0.06);
        });
      });

      document.querySelectorAll('#zoomPresetChips .chip-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const z = clampZoom(Number(btn.getAttribute('data-zoom')));
          setCameraZoom(z, false);
          document.getElementById('sliderCameraZoom').value = String(Math.round(z * 100));
          document.getElementById('lblZoomPreview').textContent = formatZoomLabel(z);
          document.querySelectorAll('#zoomPresetChips .chip-btn').forEach(b => b.classList.toggle('active', b === btn));
        });
      });

      document.getElementById('btnZoomIn').addEventListener('click', () => {
        setCameraZoom(settings.cameraZoom + 0.15, true);
      });

      document.getElementById('btnZoomOut').addEventListener('click', () => {
        setCameraZoom(settings.cameraZoom - 0.15, true);
      });

      document.getElementById('btnZoomReset').addEventListener('click', () => {
        // 1-tap toggle: if near 1.0x jump to Wide Rear View (0.5x), otherwise snap back to 1.0x Normal!
        const nextZ = Math.abs(settings.cameraZoom - 1.0) < 0.08 ? 0.5 : 1.0;
        setCameraZoom(nextZ, true);
      });

      document.getElementById('sliderDistance').addEventListener('input', (e) => {
        const v = Number(e.target.value);
        document.getElementById('lblDistPreview').textContent = `${v.toLocaleString('id-ID')} m`;
        document.querySelectorAll('#distPresetChips .chip-btn').forEach(btn => {
          btn.classList.toggle('active', Number(btn.getAttribute('data-dist')) === v);
        });
      });

      document.querySelectorAll('#distPresetChips .chip-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const v = Number(btn.getAttribute('data-dist'));
          document.getElementById('sliderDistance').value = String(v);
          document.getElementById('lblDistPreview').textContent = `${v.toLocaleString('id-ID')} m`;
          document.querySelectorAll('#distPresetChips .chip-btn').forEach(b => b.classList.toggle('active', b === btn));
        });
      });

      document.querySelectorAll('#weatherChips .chip-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          settings.weather = btn.getAttribute('data-weather');
          document.querySelectorAll('#weatherChips .chip-btn').forEach(b => b.classList.toggle('active', b === btn));
        });
      });

      document.getElementById('btnOpenSettings').addEventListener('click', () => {
        syncSettingsModalUI();
        document.getElementById('settingsModal').classList.add('open');
      });

      document.getElementById('btnCloseSettings').addEventListener('click', () => {
        document.getElementById('settingsModal').classList.remove('open');
      });

      document.getElementById('btnSaveSettings').addEventListener('click', () => {
        settings.raceDistanceM = Number(document.getElementById('sliderDistance').value) || 500;
        settings.cameraZoom = clampZoom((Number(document.getElementById('sliderCameraZoom').value) || 100) / 100);
        settings.autoJoinChat = document.getElementById('chkAutoJoinChat').checked;
        settings.roadItems = document.getElementById('chkRoadItems').checked;
        settings.soundOn = document.getElementById('chkSoundOn').checked;
        savePersistedSettings();
        updateZoomBadgeUI();
        populateRoadItems();
        updateHud();
        document.getElementById('settingsModal').classList.remove('open');
        addFeedItem(`⚙️ Jarak ${settings.raceDistanceM.toLocaleString('id-ID')} m • Zoom ${settings.cameraZoom.toFixed(1)}x!`);
      });

      document.getElementById('btnStartOrRestart').addEventListener('click', () => {
        ensureAudio();
        document.getElementById('testDrawer').classList.remove('open');
        startRaceCountdown();
      });

      document.getElementById('btnClearGrid').addEventListener('click', () => {
        resetLobby();
      });

      document.getElementById('btnPlayAgain').addEventListener('click', () => {
        startRaceCountdown();
      });

      document.getElementById('btnToggleTest').addEventListener('click', () => {
        document.getElementById('testDrawer').classList.toggle('open');
      });

      function pickRandomTestRacer() {
        if (race.racers.length === 0) {
          const name = BOT_NAMES[(race.botCursor++) % BOT_NAMES.length];
          return getOrSpawnRacer(name, '').racer;
        }
        return race.racers[Math.floor(Math.random() * race.racers.length)];
      }

      document.getElementById('btnTestAdd1').addEventListener('click', () => {
        ensureAudio();
        const name = BOT_NAMES[(race.botCursor++) % BOT_NAMES.length] + (race.botCursor > BOT_NAMES.length ? race.botCursor : '');
        getOrSpawnRacer(name, '');
      });

      document.getElementById('btnTestAdd6').addEventListener('click', () => {
        ensureAudio();
        for (let i = 0; i < 6; i++) {
          const name = BOT_NAMES[(race.botCursor++) % BOT_NAMES.length] + (race.botCursor > BOT_NAMES.length ? race.botCursor : '');
          getOrSpawnRacer(name, '');
        }
      });

      document.getElementById('btnTestLeft').addEventListener('click', () => {
        ensureAudio();
        steerRacer(pickRandomTestRacer(), -1);
      });

      document.getElementById('btnTestRight').addEventListener('click', () => {
        ensureAudio();
        steerRacer(pickRandomTestRacer(), 1);
      });

      document.getElementById('btnTestTap').addEventListener('click', () => {
        ensureAudio();
        applyTapSpeed(pickRandomTestRacer(), 5);
      });

      document.getElementById('btnTestGift').addEventListener('click', () => {
        ensureAudio();
        applyGiftBoost(pickRandomTestRacer(), 'Donat', 30);
      });

      // Swipe canvas left/right to pan camera subtly + Pinch-to-Zoom & Mouse Wheel Zoom!
      gameCanvas.addEventListener('pointerdown', (e) => {
        if (race.pinchStartDist > 0) return;
        race.camDragging = true;
        race.camLastX = e.clientX;
        ensureAudio();
      });
      window.addEventListener('pointermove', (e) => {
        if (!race.camDragging || race.pinchStartDist > 0) return;
        const dx = e.clientX - race.camLastX;
        race.camLastX = e.clientX;
        race.camYawDeg = Math.max(-45, Math.min(45, race.camYawDeg - dx * 0.28));
      });
      window.addEventListener('pointerup', () => { race.camDragging = false; });
      window.addEventListener('pointercancel', () => { race.camDragging = false; });

      // 2-Finger Pinch-to-Zoom on Touchscreen
      gameCanvas.addEventListener('touchstart', (e) => {
        if (e.touches && e.touches.length === 2) {
          const dx = e.touches[0].clientX - e.touches[1].clientX;
          const dy = e.touches[0].clientY - e.touches[1].clientY;
          race.pinchStartDist = Math.hypot(dx, dy);
          race.pinchStartZoom = settings.cameraZoom;
          race.camDragging = false;
        }
      }, { passive: true });
      gameCanvas.addEventListener('touchmove', (e) => {
        if (e.touches && e.touches.length === 2 && race.pinchStartDist > 10) {
          const dx = e.touches[0].clientX - e.touches[1].clientX;
          const dy = e.touches[0].clientY - e.touches[1].clientY;
          const dist = Math.hypot(dx, dy);
          const ratio = dist / race.pinchStartDist;
          setCameraZoom(race.pinchStartZoom * ratio, false);
        }
      }, { passive: true });
      gameCanvas.addEventListener('touchend', (e) => {
        if (!e.touches || e.touches.length < 2) {
          if (race.pinchStartDist > 0) {
            race.pinchStartDist = 0;
            savePersistedSettings();
          }
        }
      }, { passive: true });

      // Mouse Wheel / Trackpad Zoom
      gameCanvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.08 : -0.08;
        setCameraZoom(settings.cameraZoom + delta, false);
      }, { passive: false });

      // ============================================================
      // 11. BOOTSTRAP: SEED 4 DEMO RACERS ON ROW 1 SO STAGE LOOKS ALIVE!
      // ============================================================
      race.cameraDistM = getLobbyTargetCam(race.smoothZoom);
      updateZoomBadgeUI();
      for (let i = 0; i < 4; i++) {
        const botName = BOT_NAMES[(race.botCursor++) % BOT_NAMES.length];
        getOrSpawnRacer(botName, '');
      }
      updateHostActionButton();
      updateHud();
      initOptionalSocket();
      requestAnimationFrame(mainLoop);
    })();

(function () {
      'use strict';

      var SETTINGS_KEY = 'simulasihaji_settings_v1';
      var JOIN_GREETING_TEXT = "Assalamu'alaikum";
      var JOIN_GREETING_MS = 20000;
      var COMMENT_BUBBLE_MS = 20000;
      var RECYCLE_GRACE_DEDUP_MS = 1200;

      // Exact Ka'bah occlusion polygon normalized to img/haji_kabah_arena.jpg (720x1280)
      var KABAH_POLY_NORM = [
        [0.254, 0.282],
        [0.501, 0.272],
        [0.746, 0.284],
        [0.744, 0.496],
        [0.501, 0.535],
        [0.254, 0.494]
      ];

      var KABAH_CENTER_X_NORM = 0.50;
      var KABAH_CENTER_Y_NORM = 0.498;
      var KABAH_OCCLUDE_SPLIT_NORM = 0.492;

      var LEGACY_DOA_TEXT = 'Semoga Sehat Selalu, Panjang Umur dan di beri Keberkahan, Lancar Rejeki';
      var DEFAULT_DOA_TEXT = 'Semoga {Nama} Sehat Selalu, Panjang Umur dan di beri Keberkahan, Lancar Rejeki';
      var EXTRA_DOA_PRESET_TEXTS = [
        DEFAULT_DOA_TEXT,
        'Semoga {Nama} dan Keluarga Diberi Rezeki Berlimpah, Berkah, dan Segera Berangkat Haji & Umroh',
        'Semoga {Nama} Dimudahkan Segala Urusannya, Dikabulkan Hajatnya, dan Selalu Dalam Lindungan Allah',
        'Semoga {Nama} Diberi Kesehatan Lahir Batin, Hati Tenang, dan Kebahagiaan Dunia Akhirat'
      ];
      var MAX_DOA_RULES = 12;

      var GIFT_ASSET_CATALOG = [
        { label: 'Mawar', img: 'img/tiktokgift/mawar.png' },
        { label: 'Finger Heart', img: 'img/tiktokgift/fingerheart.png' },
        { label: 'TikTok', img: 'img/tiktokgift/tiktok.png' },
        { label: 'Kopi', img: 'img/tiktokgift/kopi.png' },
        { label: 'Es Krim', img: 'img/tiktokgift/kerucuteskrim.png' },
        { label: 'Kecup Jauh', img: 'img/tiktokgift/kecupjauh.png' },
        { label: 'Ketupat', img: 'img/tiktokgift/ketupat.png' },
        { label: 'Sayap Peri', img: 'img/tiktokgift/Sayapperi.png' },
        { label: 'Headphone', img: 'img/tiktokgift/headphone.png' },
        { label: 'Power Hug', img: 'img/tiktokgift/powerhug.png' },
        { label: 'Rosa', img: 'img/tiktokgift/rose.png' },
        { label: 'Donat', img: 'img/tiktokgift/donat.png' },
        { label: 'Bravo', img: 'img/tiktokgift/Barvo.png' },
        { label: 'LOL', img: 'img/tiktokgift/LOL.png' },
        { label: 'Confetti', img: 'img/tiktokgift/Confetti.png' },
        { label: 'Bouquet', img: 'img/tiktokgift/Bouquet.png' },
        { label: 'Hearts', img: 'img/tiktokgift/Hearts.png' },
        { label: 'Paper Crane', img: 'img/tiktokgift/PaperCrane.png' },
        { label: 'Tiket Perjalanan', img: 'img/tiktokgift/TiketPerjalanan.png' },
        { label: 'Whale Diving', img: 'img/tiktokgift/WhaleDiving.png' }
      ];

      // Ka'bah front-right side door normalized to img/haji_kabah_arena.jpg (matching right face slope)
      var KABAH_DOOR_NORM = {
        bl: [0.580, 0.522],
        br: [0.654, 0.510],
        tr: [0.654, 0.414],
        tl: [0.580, 0.426],
        threshold: [0.650, 0.556],
        portalFloor: [0.614, 0.512]
      };

      // Hajar Aswad fixed stage anchored against Ka'bah front-left wall (aligned with pria/wanita_cium_aswat.gif)
      var HAJAR_ASWAD_NORM = {
        stoneFoot: [0.448, 0.544],
        ctrlLeftCorner: [0.205, 0.540]
      };
      var HAJAR_CROP_X = 148;
      var HAJAR_CROP_Y = 2;
      var HAJAR_CROP_W = 344;
      var HAJAR_CROP_H = 354;
      var HAJAR_STONE_CX_RATIO = (414 - HAJAR_CROP_X) / HAJAR_CROP_W; // ~0.773
      var HAJAR_CHAR_CX_RATIO = (240 - HAJAR_CROP_X) / HAJAR_CROP_W;  // ~0.267
      var HAJAR_IDLE_SPLIT_RATIO = (324 - HAJAR_CROP_X) / HAJAR_CROP_W; // ~0.512 (clean gap between char & stone)

      var state = {
        width: 390,
        height: 693,
        dpr: 1,
        coverRect: { dx: 0, dy: 0, dw: 390, dh: 693 },
        occludeSplitY: 341,
        gpuEcoMode: true,
        botCount: 12,
        maxViewers: 30,
        cameraZoom: 1.0,
        cameraPanX: 0,
        cameraPanY: 0,
        walkSpeedMult: 1.0,
        charScaleMult: 1.0,
        chkJoin: true,
        chkChat: true,
        chkLike: true,
        joinBubbleSec: 20,
        commentBubbleSec: 20,
        joinBubbleScale: 0.45,
        commentBubbleScale: 0.45,
        tieredLanesEnabled: true,
        showLaneRings: false,
        tierHighMinLikes: 1000,
        tierMidMinLikes: 500,
        genderMode: 'auto',
        hudHidden: false,
        kabahGiftEnabled: true,
        kabahGiftMode: 'specific',
        kabahGiftName: 'Mawar',
        kabahStaySec: 4.0,
        doaMasterEnabled: false,
        doaGiftEnabled: true,
        doaGiftMode: 'specific',
        doaGiftName: 'Finger Heart',
        doaDurationSec: 8,
        doaText: DEFAULT_DOA_TEXT,
        doaRules: [
          {
            id: 'doa_1',
            enabled: true,
            mode: 'specific',
            giftName: 'Finger Heart',
            durationSec: 8,
            text: DEFAULT_DOA_TEXT
          }
        ],
        hajarGiftEnabled: true,
        hajarGiftMode: 'specific',
        hajarGiftName: 'Kopi',
        hajarStaySec: 3.5,
        spotlightEnabled: true,
        spotlightMode: 'crowd',
        spotlightMinCrowd: 20,
        doorOpenProgress: 0,
        hajarGlowProgress: 0,
        bots: [],
        viewers: [],
        floatingHearts: [],
        spotlightQueue: [],
        activeSpotlight: null,
        nextJoinId: 1
      };

      var TIER_LANE_RANGES = [
        [0.03, 0.16], // Jalur 1: VIP (Pemberi Gift, terdekat Ka'bah)
        [0.28, 0.43], // Jalur 2: Like Tinggi (default 1000+)
        [0.55, 0.70], // Jalur 3: Like Menengah (default 500-999)
        [0.81, 0.97]  // Jalur 4: Paling Luar (1-499, baru join & jamaah dasar)
      ];

      var canvas = null;
      var ctx = null;
      var offBgCanvas = null;
      var offBgCtx = null;
      var offKabahCanvas = null;
      var offKabahCtx = null;
      var bgCacheValid = false;
      var kabahBox = { x: 0, y: 0, w: 0, h: 0 };
      var doorGeom = null;
      var hajarGeom = null;

      var doaPaperStampCache = new Map();
      var doaInteriorTextCache = new Map();
      var doaPopCardCache = new Map();
      var comicBubbleStampCache = new Map();
      var heartStamps = null;

      var arenaImg = new Image();
      var arenaReady = false;
      var maleImg = new Image();
      var maleReady = false;
      var femaleImg = new Image();
      var femaleReady = false;
      var maleGifPack = null;
      var femaleGifPack = null;
      var maleKissGifPack = null;
      var femaleKissGifPack = null;
      var maleDoaGifPack = null;
      var femaleDoaGifPack = null;
      var hajarIdleCanvas = null;

      var avatarStampCache = new Map();
      var monogramStampCache = new Map();
      var viewerGenderPrefs = new Map();
      var viewerTierStats = new Map();
      var recentEventMap = new Map();
      var lastFrameMs = 0;
      var lastDrawMs = 0;
      var lastCountUiMs = 0;
      var rafId = 0;
      var socket = null;
      var currentRoom = '';
      var toastTimer = null;
      var saveBtnTimer = null;
      var spotlightTimer = null;
      var spotlightFadeTimer = null;

      function createOffscreenCanvas(w, h) {
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w));
        c.height = Math.max(1, Math.round(h));
        return c;
      }

      function showToast(msg) {
        var el = document.getElementById('toast');
        if (!el) return;
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
          el.classList.remove('show');
        }, 2100);
      }

      function loadPersistedSettings() {
        var raw = null;
        try {
          if (window.AndroidGameSettings && typeof window.AndroidGameSettings.loadSetting === 'function') {
            raw = window.AndroidGameSettings.loadSetting(SETTINGS_KEY);
          }
        } catch (e) {}
        if (!raw) {
          try {
            raw = window.localStorage.getItem(SETTINGS_KEY);
          } catch (e) {}
        }
        if (!raw) return;
        try {
          var parsed = JSON.parse(raw);
          if (typeof parsed.gpuEcoMode === 'boolean') state.gpuEcoMode = parsed.gpuEcoMode;
          if (typeof parsed.botCount === 'number') state.botCount = Math.max(1, Math.min(100, Math.round(parsed.botCount)));
          if (typeof parsed.maxViewers === 'number') state.maxViewers = Math.max(10, Math.min(1000, Math.round(parsed.maxViewers)));
          if (typeof parsed.cameraZoom === 'number') state.cameraZoom = Math.max(0.65, Math.min(2.2, parsed.cameraZoom));
          if (typeof parsed.cameraPanX === 'number') state.cameraPanX = parsed.cameraPanX;
          if (typeof parsed.cameraPanY === 'number') state.cameraPanY = parsed.cameraPanY;
          if (typeof parsed.walkSpeedMult === 'number') state.walkSpeedMult = Math.max(0.4, Math.min(2.0, parsed.walkSpeedMult));
          if (typeof parsed.charScaleMult === 'number') state.charScaleMult = Math.max(0.7, Math.min(1.4, parsed.charScaleMult));
          if (typeof parsed.chkJoin === 'boolean') state.chkJoin = parsed.chkJoin;
          if (typeof parsed.chkChat === 'boolean') state.chkChat = parsed.chkChat;
          if (typeof parsed.chkLike === 'boolean') state.chkLike = parsed.chkLike;
          if (typeof parsed.joinBubbleSec === 'number') {
            var loadedJoinSec = Math.max(1, Math.min(60, Math.round(parsed.joinBubbleSec)));
            state.joinBubbleSec = (!parsed.bubbleV2DefaultsApplied && loadedJoinSec === 5) ? 20 : loadedJoinSec;
          }
          if (typeof parsed.commentBubbleSec === 'number') {
            var loadedCommentSec = Math.max(1, Math.min(60, Math.round(parsed.commentBubbleSec)));
            state.commentBubbleSec = (!parsed.bubbleV2DefaultsApplied && loadedCommentSec === 6) ? 20 : loadedCommentSec;
          }
          if (typeof parsed.joinBubbleScale === 'number') {
            var loadedJoinScale = Math.max(0.25, Math.min(1.5, parsed.joinBubbleScale));
            state.joinBubbleScale = (!parsed.bubbleV3Scale45Applied && Math.abs(loadedJoinScale - 0.75) < 0.01) ? 0.45 : loadedJoinScale;
          }
          if (typeof parsed.commentBubbleScale === 'number') {
            var loadedCommentScale = Math.max(0.25, Math.min(1.5, parsed.commentBubbleScale));
            state.commentBubbleScale = (!parsed.bubbleV3Scale45Applied && Math.abs(loadedCommentScale - 0.80) < 0.01) ? 0.45 : loadedCommentScale;
          }
          if (typeof parsed.tieredLanesEnabled === 'boolean') state.tieredLanesEnabled = parsed.tieredLanesEnabled;
          if (typeof parsed.showLaneRings === 'boolean') {
            state.showLaneRings = (!parsed.laneRingsDefaultOffApplied && parsed.showLaneRings === true) ? false : parsed.showLaneRings;
          }
          if (typeof parsed.tierHighMinLikes === 'number') state.tierHighMinLikes = Math.max(2, Math.min(1000000, Math.round(parsed.tierHighMinLikes)));
          if (typeof parsed.tierMidMinLikes === 'number') state.tierMidMinLikes = Math.max(1, Math.min(state.tierHighMinLikes - 1, Math.round(parsed.tierMidMinLikes)));
          if (parsed.genderMode === 'auto' || parsed.genderMode === 'comment_only') state.genderMode = parsed.genderMode;
          if (typeof parsed.kabahGiftEnabled === 'boolean') state.kabahGiftEnabled = parsed.kabahGiftEnabled;
          if (parsed.kabahGiftMode === 'specific' || parsed.kabahGiftMode === 'all') state.kabahGiftMode = parsed.kabahGiftMode;
          if (typeof parsed.kabahGiftName === 'string' && parsed.kabahGiftName.trim()) state.kabahGiftName = parsed.kabahGiftName.trim();
          if (typeof parsed.kabahStaySec === 'number') state.kabahStaySec = Math.max(3.0, Math.min(5.0, parsed.kabahStaySec));
          if (typeof parsed.doaMasterEnabled === 'boolean') state.doaMasterEnabled = parsed.doaMasterEnabled;
          if (typeof parsed.doaGiftEnabled === 'boolean') state.doaGiftEnabled = parsed.doaGiftEnabled;
          if (parsed.doaGiftMode === 'specific' || parsed.doaGiftMode === 'all') state.doaGiftMode = parsed.doaGiftMode;
          if (typeof parsed.doaGiftName === 'string' && parsed.doaGiftName.trim()) state.doaGiftName = parsed.doaGiftName.trim();
          if (typeof parsed.doaDurationSec === 'number') state.doaDurationSec = Math.max(4, Math.min(30, Math.round(parsed.doaDurationSec)));
          if (typeof parsed.doaText === 'string' && parsed.doaText.trim()) {
            var loadedDoa = parsed.doaText.trim();
            state.doaText = (loadedDoa === LEGACY_DOA_TEXT) ? DEFAULT_DOA_TEXT : loadedDoa;
          }
          if (Array.isArray(parsed.doaRules) && parsed.doaRules.length > 0) {
            var sanitizedRules = [];
            for (var rIdx = 0; rIdx < parsed.doaRules.length && sanitizedRules.length < MAX_DOA_RULES; rIdx++) {
              var rawRule = parsed.doaRules[rIdx];
              if (!rawRule || typeof rawRule !== 'object') continue;
              var rawTxt = (typeof rawRule.text === 'string' && rawRule.text.trim()) ? rawRule.text.trim() : DEFAULT_DOA_TEXT;
              if (rIdx === 0 && rawTxt === LEGACY_DOA_TEXT) rawTxt = DEFAULT_DOA_TEXT;
              sanitizedRules.push({
                id: (typeof rawRule.id === 'string' && rawRule.id.trim()) ? rawRule.id.trim() : ('doa_' + (sanitizedRules.length + 1)),
                enabled: typeof rawRule.enabled === 'boolean' ? rawRule.enabled : true,
                mode: (rawRule.mode === 'all' || rawRule.mode === 'specific') ? rawRule.mode : 'specific',
                giftName: (typeof rawRule.giftName === 'string' && rawRule.giftName.trim()) ? rawRule.giftName.trim() : 'Finger Heart',
                durationSec: typeof rawRule.durationSec === 'number' ? Math.max(4, Math.min(30, Math.round(rawRule.durationSec))) : 8,
                text: rawTxt
              });
            }
            if (sanitizedRules.length > 0) {
              state.doaRules = sanitizedRules;
            }
          } else {
            state.doaRules = [
              {
                id: 'doa_1',
                enabled: state.doaGiftEnabled,
                mode: state.doaGiftMode,
                giftName: state.doaGiftName,
                durationSec: state.doaDurationSec,
                text: state.doaText
              }
            ];
          }
          syncLegacyDoaFieldsFromPrimary();
          if (typeof parsed.hajarGiftEnabled === 'boolean') state.hajarGiftEnabled = parsed.hajarGiftEnabled;
          if (parsed.hajarGiftMode === 'specific' || parsed.hajarGiftMode === 'all') state.hajarGiftMode = parsed.hajarGiftMode;
          if (typeof parsed.hajarGiftName === 'string' && parsed.hajarGiftName.trim()) state.hajarGiftName = parsed.hajarGiftName.trim();
          if (typeof parsed.hajarStaySec === 'number') state.hajarStaySec = Math.max(2.0, Math.min(5.0, parsed.hajarStaySec));
          if (typeof parsed.spotlightEnabled === 'boolean') state.spotlightEnabled = parsed.spotlightEnabled;
          if (parsed.spotlightMode === 'crowd' || parsed.spotlightMode === 'always') state.spotlightMode = parsed.spotlightMode;
          if (typeof parsed.spotlightMinCrowd === 'number') state.spotlightMinCrowd = Math.max(5, Math.min(200, Math.round(parsed.spotlightMinCrowd)));
        } catch (e) {}
      }

      function syncLegacyDoaFieldsFromPrimary() {
        if (!Array.isArray(state.doaRules) || state.doaRules.length === 0) {
          state.doaRules = [{
            id: 'doa_1',
            enabled: true,
            mode: 'specific',
            giftName: 'Finger Heart',
            durationSec: 8,
            text: DEFAULT_DOA_TEXT
          }];
        }
        var primary = state.doaRules[0];
        state.doaGiftEnabled = !!primary.enabled;
        state.doaGiftMode = primary.mode === 'all' ? 'all' : 'specific';
        state.doaGiftName = primary.giftName || 'Finger Heart';
        state.doaDurationSec = Math.max(4, Math.min(30, Math.round(primary.durationSec || 8)));
        state.doaText = (primary.text && primary.text.trim()) ? primary.text.trim() : DEFAULT_DOA_TEXT;
      }

      function pickUnusedGiftForNewDoaRule() {
        var used = {};
        used[String(state.kabahGiftName || '').trim().toLowerCase()] = true;
        used[String(state.hajarGiftName || '').trim().toLowerCase()] = true;
        for (var i = 0; i < state.doaRules.length; i++) {
          used[String(state.doaRules[i].giftName || '').trim().toLowerCase()] = true;
        }
        for (var j = 0; j < GIFT_ASSET_CATALOG.length; j++) {
          var lbl = GIFT_ASSET_CATALOG[j].label;
          if (!used[lbl.toLowerCase()]) return lbl;
        }
        return GIFT_ASSET_CATALOG[state.doaRules.length % GIFT_ASSET_CATALOG.length].label;
      }

      function persistSettings(silent) {
        syncLegacyDoaFieldsFromPrimary();
        var payload = JSON.stringify({
          gpuEcoMode: state.gpuEcoMode,
          botCount: state.botCount,
          maxViewers: state.maxViewers,
          cameraZoom: state.cameraZoom,
          cameraPanX: state.cameraPanX,
          cameraPanY: state.cameraPanY,
          walkSpeedMult: state.walkSpeedMult,
          charScaleMult: state.charScaleMult,
          chkJoin: state.chkJoin,
          chkChat: state.chkChat,
          chkLike: state.chkLike,
          joinBubbleSec: state.joinBubbleSec,
          commentBubbleSec: state.commentBubbleSec,
          joinBubbleScale: state.joinBubbleScale,
          commentBubbleScale: state.commentBubbleScale,
          bubbleV2DefaultsApplied: true,
          bubbleV3Scale45Applied: true,
          tieredLanesEnabled: state.tieredLanesEnabled,
          showLaneRings: state.showLaneRings,
          laneRingsDefaultOffApplied: true,
          tierHighMinLikes: state.tierHighMinLikes,
          tierMidMinLikes: state.tierMidMinLikes,
          genderMode: state.genderMode,
          kabahGiftEnabled: state.kabahGiftEnabled,
          kabahGiftMode: state.kabahGiftMode,
          kabahGiftName: state.kabahGiftName,
          kabahStaySec: state.kabahStaySec,
          doaMasterEnabled: state.doaMasterEnabled,
          doaGiftEnabled: state.doaGiftEnabled,
          doaGiftMode: state.doaGiftMode,
          doaGiftName: state.doaGiftName,
          doaDurationSec: state.doaDurationSec,
          doaText: state.doaText,
          doaRules: state.doaRules,
          hajarGiftEnabled: state.hajarGiftEnabled,
          hajarGiftMode: state.hajarGiftMode,
          hajarGiftName: state.hajarGiftName,
          hajarStaySec: state.hajarStaySec,
          spotlightEnabled: state.spotlightEnabled,
          spotlightMode: state.spotlightMode,
          spotlightMinCrowd: state.spotlightMinCrowd
        });
        try {
          window.localStorage.setItem(SETTINGS_KEY, payload);
        } catch (e) {}
        try {
          if (window.AndroidGameSettings && typeof window.AndroidGameSettings.saveSetting === 'function') {
            window.AndroidGameSettings.saveSetting(SETTINGS_KEY, payload);
          }
        } catch (e) {}

        if (!silent) {
          var btn = document.getElementById('btnSaveSettings');
          if (btn) {
            btn.textContent = '✓ Tersimpan!';
            clearTimeout(saveBtnTimer);
            saveBtnTimer = setTimeout(function () {
              btn.textContent = '💾 Simpan Pengaturan';
            }, 1500);
          }
          showToast('Pengaturan Simulasi Haji disimpan');
        }
      }

      var autoSaveTimer = null;
      function scheduleAutoSave() {
        clearTimeout(autoSaveTimer);
        autoSaveTimer = setTimeout(function () {
          persistSettings(true);
        }, 250);
      }

      function computeCoverRect(imgW, imgH, viewW, viewH) {
        var scale = Math.max(viewW / Math.max(1, imgW), viewH / Math.max(1, imgH));
        var dw = imgW * scale;
        var dh = imgH * scale;
        return {
          dx: (viewW - dw) * 0.5,
          dy: (viewH - dh) * 0.5,
          dw: dw,
          dh: dh
        };
      }

      function normToView(nx, ny) {
        var r = state.coverRect;
        return {
          x: r.dx + nx * r.dw,
          y: r.dy + ny * r.dh
        };
      }

      function rebuildArenaCaches() {
        if (!canvas || state.width <= 0 || state.height <= 0) return;

        var pixelW = Math.max(1, Math.round(state.width * state.dpr));
        var pixelH = Math.max(1, Math.round(state.height * state.dpr));

        if (!offBgCanvas) {
          offBgCanvas = createOffscreenCanvas(pixelW, pixelH);
          offBgCtx = offBgCanvas.getContext('2d');
        } else if (offBgCanvas.width !== pixelW || offBgCanvas.height !== pixelH) {
          offBgCanvas.width = pixelW;
          offBgCanvas.height = pixelH;
        }

        offBgCtx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        offBgCtx.clearRect(0, 0, state.width, state.height);

        var imgW = (arenaReady && arenaImg.naturalWidth) ? arenaImg.naturalWidth : 720;
        var imgH = (arenaReady && arenaImg.naturalHeight) ? arenaImg.naturalHeight : 1280;
        state.coverRect = computeCoverRect(imgW, imgH, state.width, state.height);
        state.occludeSplitY = normToView(KABAH_CENTER_X_NORM, KABAH_OCCLUDE_SPLIT_NORM).y;

        if (arenaReady) {
          offBgCtx.drawImage(
            arenaImg,
            state.coverRect.dx,
            state.coverRect.dy,
            state.coverRect.dw,
            state.coverRect.dh
          );
        } else {
          // Lightweight marble courtyard fallback before image finishes decoding
          var grad = offBgCtx.createLinearGradient(0, 0, 0, state.height);
          grad.addColorStop(0, '#f8ecd7');
          grad.addColorStop(0.5, '#f5efe6');
          grad.addColorStop(1, '#e7dccb');
          offBgCtx.fillStyle = grad;
          offBgCtx.fillRect(0, 0, state.width, state.height);

          var kCenter = normToView(0.5, 0.40);
          offBgCtx.fillStyle = '#18181b';
          offBgCtx.fillRect(kCenter.x - 68, kCenter.y - 72, 136, 136);
          offBgCtx.fillStyle = '#eab308';
          offBgCtx.fillRect(kCenter.x - 68, kCenter.y - 42, 136, 10);
        }

        // Pre-bake subtle circular tawaf lane rings on courtyard floor (zero per-frame GPU cost)
        if (state.tieredLanesEnabled && state.showLaneRings) {
          drawPrebakedTawafLaneRings(offBgCtx);
        }

        // Pre-cut Ka'bah foreground cube into offKabahCanvas once per resize for 3D depth occlusion
        var minX = state.width;
        var minY = state.height;
        var maxX = 0;
        var maxY = 0;
        var pts = [];
        for (var i = 0; i < KABAH_POLY_NORM.length; i++) {
          var p = normToView(KABAH_POLY_NORM[i][0], KABAH_POLY_NORM[i][1]);
          pts.push(p);
          if (p.x < minX) minX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.x > maxX) maxX = p.x;
          if (p.y > maxY) maxY = p.y;
        }

        kabahBox.x = Math.floor(minX);
        kabahBox.y = Math.floor(minY);
        kabahBox.w = Math.max(1, Math.ceil(maxX - kabahBox.x));
        kabahBox.h = Math.max(1, Math.ceil(maxY - kabahBox.y));

        var kPixelW = Math.max(1, Math.round(kabahBox.w * state.dpr));
        var kPixelH = Math.max(1, Math.round(kabahBox.h * state.dpr));
        if (!offKabahCanvas) {
          offKabahCanvas = createOffscreenCanvas(kPixelW, kPixelH);
          offKabahCtx = offKabahCanvas.getContext('2d');
        } else if (offKabahCanvas.width !== kPixelW || offKabahCanvas.height !== kPixelH) {
          offKabahCanvas.width = kPixelW;
          offKabahCanvas.height = kPixelH;
        }

        offKabahCtx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        offKabahCtx.clearRect(0, 0, kabahBox.w, kabahBox.h);

        if (arenaReady && pts.length > 0) {
          offKabahCtx.save();
          offKabahCtx.beginPath();
          offKabahCtx.moveTo(pts[0].x - kabahBox.x, pts[0].y - kabahBox.y);
          for (var j = 1; j < pts.length; j++) {
            offKabahCtx.lineTo(pts[j].x - kabahBox.x, pts[j].y - kabahBox.y);
          }
          offKabahCtx.closePath();
          offKabahCtx.clip();
          offKabahCtx.drawImage(
            arenaImg,
            state.coverRect.dx - kabahBox.x,
            state.coverRect.dy - kabahBox.y,
            state.coverRect.dw,
            state.coverRect.dh
          );
          offKabahCtx.restore();
        }

        doorGeom = {
          bl: normToView(KABAH_DOOR_NORM.bl[0], KABAH_DOOR_NORM.bl[1]),
          br: normToView(KABAH_DOOR_NORM.br[0], KABAH_DOOR_NORM.br[1]),
          tr: normToView(KABAH_DOOR_NORM.tr[0], KABAH_DOOR_NORM.tr[1]),
          tl: normToView(KABAH_DOOR_NORM.tl[0], KABAH_DOOR_NORM.tl[1]),
          threshold: normToView(KABAH_DOOR_NORM.threshold[0], KABAH_DOOR_NORM.threshold[1]),
          portalFloor: normToView(KABAH_DOOR_NORM.portalFloor[0], KABAH_DOOR_NORM.portalFloor[1])
        };

        hajarGeom = {
          stoneFoot: normToView(HAJAR_ASWAD_NORM.stoneFoot[0], HAJAR_ASWAD_NORM.stoneFoot[1]),
          ctrlLeftCorner: normToView(HAJAR_ASWAD_NORM.ctrlLeftCorner[0], HAJAR_ASWAD_NORM.ctrlLeftCorner[1])
        };

        bgCacheValid = true;
      }

      function traceOrbitRingPath(targetCtx, lane, reverse) {
        var steps = 72;
        for (var s = 0; s <= steps; s++) {
          var frac = reverse ? (1 - s / steps) : (s / steps);
          var ang = frac * Math.PI * 2;
          var pt = computeOrbitCoords(ang, lane);
          if (s === 0) targetCtx.moveTo(pt.x, pt.y);
          else targetCtx.lineTo(pt.x, pt.y);
        }
        targetCtx.closePath();
      }

      function drawLaneRingBadge(targetCtx, lane, text, isVipStyle) {
        var pt = computeOrbitCoords(Math.PI * 0.5, lane);
        targetCtx.save();
        targetCtx.font = isVipStyle
          ? '800 8.5px "Segoe UI", Roboto, sans-serif'
          : '700 8px "Segoe UI", Roboto, sans-serif';
        var tw = targetCtx.measureText(text).width + 12;
        var bh = isVipStyle ? 15 : 13.5;
        var bx = pt.x - tw * 0.5;
        var by = pt.y - bh * 0.5;
        if (isVipStyle) {
          targetCtx.fillStyle = 'rgba(120, 53, 15, 0.78)';
          targetCtx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
          targetCtx.lineWidth = 1.1;
        } else {
          targetCtx.fillStyle = 'rgba(15, 23, 42, 0.52)';
          targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
          targetCtx.lineWidth = 0.9;
        }
        drawRoundedRectPath(targetCtx, bx, by, tw, bh, bh * 0.5);
        targetCtx.fill();
        targetCtx.stroke();
        targetCtx.fillStyle = isVipStyle ? '#fef08a' : '#f8fafc';
        targetCtx.textAlign = 'center';
        targetCtx.textBaseline = 'middle';
        targetCtx.fillText(text, pt.x, pt.y + 0.4);
        targetCtx.restore();
      }

      function drawPrebakedTawafLaneRings(targetCtx) {
        if (!targetCtx) return;
        var highMin = Math.max(2, Math.round(state.tierHighMinLikes || 1000));
        var midMin = Math.max(1, Math.min(highMin - 1, Math.round(state.tierMidMinLikes || 500)));

        targetCtx.save();
        // Soft golden floor tint exclusively for VIP inner ring
        targetCtx.beginPath();
        traceOrbitRingPath(targetCtx, 0.22, false);
        traceOrbitRingPath(targetCtx, 0.01, true);
        targetCtx.fillStyle = 'rgba(251, 191, 36, 0.12)';
        targetCtx.fill('evenodd');

        // Divider ring 1: VIP outer border (solid luminous gold)
        targetCtx.beginPath();
        traceOrbitRingPath(targetCtx, 0.22, false);
        targetCtx.strokeStyle = 'rgba(245, 158, 11, 0.58)';
        targetCtx.lineWidth = 1.6;
        targetCtx.stroke();

        // Divider ring 2: High Likes outer border
        targetCtx.beginPath();
        traceOrbitRingPath(targetCtx, 0.49, false);
        targetCtx.strokeStyle = 'rgba(217, 119, 6, 0.36)';
        targetCtx.lineWidth = 1.2;
        if (targetCtx.setLineDash) targetCtx.setLineDash([5, 4]);
        targetCtx.stroke();

        // Divider ring 3: Mid Likes outer border
        targetCtx.beginPath();
        traceOrbitRingPath(targetCtx, 0.75, false);
        targetCtx.strokeStyle = 'rgba(180, 83, 9, 0.28)';
        targetCtx.lineWidth = 1.1;
        if (targetCtx.setLineDash) targetCtx.setLineDash([4, 4]);
        targetCtx.stroke();

        // Outer floor boundary
        targetCtx.beginPath();
        traceOrbitRingPath(targetCtx, 0.99, false);
        targetCtx.strokeStyle = 'rgba(120, 113, 108, 0.24)';
        targetCtx.lineWidth = 1.0;
        if (targetCtx.setLineDash) targetCtx.setLineDash([4, 5]);
        targetCtx.stroke();
        if (targetCtx.setLineDash) targetCtx.setLineDash([]);

        // Clean floor labels at front center of each ring
        drawLaneRingBadge(targetCtx, 0.11, '★ MABRUR', true);
        drawLaneRingBadge(targetCtx, 0.36, '❤️ ' + highMin + '+', false);
        drawLaneRingBadge(targetCtx, 0.63, '❤️ ' + midMin + '–' + (highMin - 1), false);
        drawLaneRingBadge(targetCtx, 0.89, '❤️ 1–' + Math.max(1, midMin - 1), false);
        targetCtx.restore();
      }

      function getHajarStageRect() {
        if (!hajarGeom || !hajarGeom.stoneFoot) return null;
        var stageH = Math.max(54, 70 * state.charScaleMult);
        var stageW = stageH * (HAJAR_CROP_W / HAJAR_CROP_H);
        var sx = hajarGeom.stoneFoot.x;
        var sy = hajarGeom.stoneFoot.y;
        var boxX = sx - stageW * HAJAR_STONE_CX_RATIO;
        var boxY = sy - stageH * 0.96;
        return {
          x: boxX,
          y: boxY,
          w: stageW,
          h: stageH,
          stoneX: sx,
          stoneY: sy,
          charFootX: boxX + stageW * HAJAR_CHAR_CX_RATIO,
          charFootY: sy
        };
      }

      function syncCanvasSizeIfNeeded(forceRebuild) {
        if (!canvas) return;
        var stage = document.getElementById('stage');
        var rect = stage ? stage.getBoundingClientRect() : null;
        var w = (rect && rect.width > 10) ? Math.round(rect.width) : (window.innerWidth || 390);
        var h = (rect && rect.height > 10) ? Math.round(rect.height) : (window.innerHeight || 693);
        // Protect against transient collapsed/stretched aspect during veil reveal
        if (w < 120 || h < 160) {
          w = 390;
          h = 693;
        }
        var maxDpr = state.gpuEcoMode ? 1.15 : 1.5;
        var targetDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
        var targetPxW = Math.max(1, Math.round(w * targetDpr));
        var targetPxH = Math.max(1, Math.round(h * targetDpr));

        if (
          forceRebuild ||
          !bgCacheValid ||
          state.width !== w ||
          state.height !== h ||
          Math.abs(state.dpr - targetDpr) > 0.01 ||
          canvas.width !== targetPxW ||
          canvas.height !== targetPxH
        ) {
          state.width = w;
          state.height = h;
          state.dpr = targetDpr;
          canvas.width = targetPxW;
          canvas.height = targetPxH;
          if (ctx) {
            ctx.setTransform(targetDpr, 0, 0, targetDpr, 0, 0);
          }
          rebuildArenaCaches();
        }
      }

      window.updateCanvasSize = function () {
        syncCanvasSizeIfNeeded(true);
      };

      function getServerHost() {
        var urlParams = new URLSearchParams(window.location.search);
        var IS_ANDROID_LOCAL =
          window.location.protocol === 'file:' ||
          window.location.hostname === 'appassets.androidplatform.net';
        return (
          urlParams.get('server') ||
          atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=')
        );
      }

      function renderVipAvatarFrameOnCanvas(sctx, drawPhotoFn) {
        var cx = 46;
        var cy = 46;
        var r = 28;

        // Soft radiant golden aura behind the frame
        var aura = sctx.createRadialGradient(cx, cy, r - 2, cx, cy, r + 13);
        aura.addColorStop(0, 'rgba(253, 224, 71, 0.50)');
        aura.addColorStop(0.65, 'rgba(245, 158, 11, 0.22)');
        aura.addColorStop(1, 'rgba(245, 158, 11, 0)');
        sctx.fillStyle = aura;
        sctx.beginPath();
        sctx.arc(cx, cy, r + 13, 0, Math.PI * 2);
        sctx.fill();

        // Clipped circular avatar or monogram
        sctx.save();
        sctx.beginPath();
        sctx.arc(cx, cy, r, 0, Math.PI * 2);
        sctx.closePath();
        sctx.clip();
        drawPhotoFn(cx - r, cy - r, r * 2, r * 2);
        sctx.restore();

        // Inner pearl trim
        sctx.lineWidth = 2.0;
        sctx.strokeStyle = '#fffbeb';
        sctx.beginPath();
        sctx.arc(cx, cy, r + 0.8, 0, Math.PI * 2);
        sctx.stroke();

        // Ornate metallic gold main ring
        var goldGrad = sctx.createLinearGradient(cx - 34, cy - 34, cx + 34, cy + 34);
        goldGrad.addColorStop(0, '#fef08a');
        goldGrad.addColorStop(0.32, '#f59e0b');
        goldGrad.addColorStop(0.65, '#b45309');
        goldGrad.addColorStop(1, '#fde047');
        sctx.lineWidth = 4.4;
        sctx.strokeStyle = goldGrad;
        sctx.beginPath();
        sctx.arc(cx, cy, r + 4.2, 0, Math.PI * 2);
        sctx.stroke();

        // Crisp outer hairline border for contrast against bright marble
        sctx.lineWidth = 1.2;
        sctx.strokeStyle = '#78350f';
        sctx.beginPath();
        sctx.arc(cx, cy, r + 6.5, 0, Math.PI * 2);
        sctx.stroke();

        // Decorative side jewel accents (3 o'clock & 9 o'clock)
        var sideXs = [cx - r - 4.4, cx + r + 4.4];
        for (var si = 0; si < sideXs.length; si++) {
          sctx.fillStyle = '#fef08a';
          sctx.strokeStyle = '#92400e';
          sctx.lineWidth = 1.1;
          sctx.beginPath();
          sctx.arc(sideXs[si], cy, 2.7, 0, Math.PI * 2);
          sctx.fill();
          sctx.stroke();
        }

        // Miniature royal golden crown perched at top of VIP frame
        var crownGrad = sctx.createLinearGradient(cx - 12, 4, cx + 12, 16);
        crownGrad.addColorStop(0, '#fef08a');
        crownGrad.addColorStop(0.5, '#f59e0b');
        crownGrad.addColorStop(1, '#d97706');
        sctx.fillStyle = crownGrad;
        sctx.strokeStyle = '#78350f';
        sctx.lineWidth = 1.4;
        sctx.lineJoin = 'round';
        sctx.beginPath();
        sctx.moveTo(cx - 12, 15.5);
        sctx.lineTo(cx - 14.5, 6.5);
        sctx.lineTo(cx - 6, 10.5);
        sctx.lineTo(cx, 3.5);
        sctx.lineTo(cx + 6, 10.5);
        sctx.lineTo(cx + 14.5, 6.5);
        sctx.lineTo(cx + 12, 15.5);
        sctx.closePath();
        sctx.fill();
        sctx.stroke();

        // Tiny ruby center jewel on crown
        sctx.fillStyle = '#ef4444';
        sctx.beginPath();
        sctx.arc(cx, 12.2, 1.8, 0, Math.PI * 2);
        sctx.fill();

        // Crisp bottom "★ MABRUR" emblem pill badge
        var bw = 70;
        var bh = 19;
        var bx = cx - bw * 0.5;
        var by = 74;
        var badgeGrad = sctx.createLinearGradient(bx, by, bx + bw, by + bh);
        badgeGrad.addColorStop(0, '#78350f');
        badgeGrad.addColorStop(0.5, '#b45309');
        badgeGrad.addColorStop(1, '#92400e');
        sctx.fillStyle = badgeGrad;
        sctx.strokeStyle = '#fde047';
        sctx.lineWidth = 1.8;
        drawRoundedRectPath(sctx, bx, by, bw, bh, 9.5);
        sctx.fill();
        sctx.stroke();

        sctx.fillStyle = '#fef9c3';
        sctx.font = '900 9.5px "Segoe UI", Roboto, sans-serif';
        sctx.textAlign = 'center';
        sctx.textBaseline = 'middle';
        sctx.fillText('★ MABRUR', cx, by + bh * 0.53);
      }

      function getAvatarStamp(avatarUrl, displayName, isVip) {
        var vipFlag = !!isVip;
        var cleanUrl = String(avatarUrl || '').trim();
        if (cleanUrl) {
          var cacheKey = cleanUrl + (vipFlag ? '|vip' : '|std');
          var cached = avatarStampCache.get(cacheKey);
          if (cached) {
            if (cached.ready && cached.stamp) return cached.stamp;
          } else {
            // Bounded LRU-like eviction to keep GPU textures small
            if (avatarStampCache.size >= 100) {
              var oldestKey = avatarStampCache.keys().next().value;
              if (oldestKey !== undefined) avatarStampCache.delete(oldestKey);
            }
            var entry = { ready: false, failed: false, stamp: null };
            avatarStampCache.set(cacheKey, entry);

            var loadAvatar = function (targetUrl, allowProxyFallback) {
              var img = new Image();
              try { img.referrerPolicy = 'no-referrer'; } catch (e) {}
              img.onload = function () {
                try {
                  var iw = img.naturalWidth || img.width || 60;
                  var ih = img.naturalHeight || img.height || 60;
                  if (iw < 2 || ih < 2) {
                    throw new Error('empty-image');
                  }
                  var side = Math.min(iw, ih);
                  var sx = (iw - side) * 0.5;
                  var sy = (ih - side) * 0.5;

                  var stamp;
                  var sctx;
                  if (vipFlag) {
                    stamp = createOffscreenCanvas(92, 96);
                    sctx = stamp.getContext('2d');
                    renderVipAvatarFrameOnCanvas(sctx, function (dx, dy, dw, dh) {
                      sctx.drawImage(img, sx, sy, side, side, dx, dy, dw, dh);
                    });
                  } else {
                    stamp = createOffscreenCanvas(68, 68);
                    sctx = stamp.getContext('2d');
                    sctx.beginPath();
                    sctx.arc(34, 34, 30, 0, Math.PI * 2);
                    sctx.closePath();
                    sctx.save();
                    sctx.clip();
                    sctx.drawImage(img, sx, sy, side, side, 4, 4, 60, 60);
                    sctx.restore();

                    sctx.lineWidth = 3.5;
                    sctx.strokeStyle = '#ffffff';
                    sctx.beginPath();
                    sctx.arc(34, 34, 30, 0, Math.PI * 2);
                    sctx.stroke();

                    sctx.lineWidth = 1.6;
                    sctx.strokeStyle = '#f59e0b';
                    sctx.beginPath();
                    sctx.arc(34, 34, 32, 0, Math.PI * 2);
                    sctx.stroke();
                  }

                  entry.stamp = stamp;
                  entry.ready = true;
                } catch (err) {
                  if (allowProxyFallback && !/^data:|^blob:/i.test(cleanUrl) && cleanUrl.indexOf('/api/proxy-image') === -1) {
                    var proxyUrl = getServerHost() + '/api/proxy-image?url=' + encodeURIComponent(cleanUrl);
                    loadAvatar(proxyUrl, false);
                  } else {
                    entry.failed = true;
                  }
                }
              };
              img.onerror = function () {
                if (allowProxyFallback && !/^data:|^blob:/i.test(cleanUrl) && cleanUrl.indexOf('/api/proxy-image') === -1) {
                  var proxyUrl = getServerHost() + '/api/proxy-image?url=' + encodeURIComponent(cleanUrl);
                  loadAvatar(proxyUrl, false);
                } else {
                  entry.failed = true;
                }
              };
              img.src = targetUrl;
            };
            loadAvatar(cleanUrl, true);
          }
        }

        // Fallback monogram circle stamp cached once per initial+palette+vip
        var nameStr = String(displayName || 'J').trim() || 'J';
        var initial = nameStr.charAt(0).toUpperCase();
        var palette = ['#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6'];
        var hash = 0;
        for (var i = 0; i < nameStr.length; i++) {
          hash = ((hash << 5) - hash) + nameStr.charCodeAt(i);
          hash |= 0;
        }
        var bgCol = palette[Math.abs(hash) % palette.length];
        var mKey = initial + '|' + bgCol + (vipFlag ? '|vip' : '|std');
        var mStamp = monogramStampCache.get(mKey);
        if (!mStamp) {
          if (monogramStampCache.size >= 64) {
            var firstM = monogramStampCache.keys().next().value;
            if (firstM !== undefined) monogramStampCache.delete(firstM);
          }
          if (vipFlag) {
            mStamp = createOffscreenCanvas(92, 96);
            var mvctx = mStamp.getContext('2d');
            renderVipAvatarFrameOnCanvas(mvctx, function (dx, dy, dw, dh) {
              mvctx.fillStyle = bgCol;
              mvctx.fillRect(dx, dy, dw, dh);
              mvctx.fillStyle = '#ffffff';
              mvctx.font = '800 28px "Segoe UI", Roboto, sans-serif';
              mvctx.textAlign = 'center';
              mvctx.textBaseline = 'middle';
              mvctx.fillText(initial, dx + dw * 0.5, dy + dh * 0.52);
            });
          } else {
            mStamp = createOffscreenCanvas(68, 68);
            var mctx = mStamp.getContext('2d');
            mctx.fillStyle = bgCol;
            mctx.beginPath();
            mctx.arc(34, 34, 30, 0, Math.PI * 2);
            mctx.fill();

            mctx.lineWidth = 3.5;
            mctx.strokeStyle = '#ffffff';
            mctx.stroke();

            mctx.fillStyle = '#ffffff';
            mctx.font = '800 28px "Segoe UI", Roboto, sans-serif';
            mctx.textAlign = 'center';
            mctx.textBaseline = 'middle';
            mctx.fillText(initial, 34, 36);
          }
          monogramStampCache.set(mKey, mStamp);
        }
        return mStamp;
      }

      // Pure scalloped comic thought-cloud silhouette (no sharp beak; 3 dynamic descending circles drawn live)
      function traceComicCloudBubblePath(c, x, y, w, h) {
        function px(u) { return x + u * w; }
        function py(v) { return y + v * h; }
        c.beginPath();
        c.moveTo(px(0.24), py(0.18));
        c.bezierCurveTo(px(0.33), py(0.01), px(0.59), py(0.01), px(0.67), py(0.17));
        c.bezierCurveTo(px(0.81), py(0.11), px(0.93), py(0.22), px(0.90), py(0.39));
        c.bezierCurveTo(px(0.99), py(0.50), px(0.96), py(0.74), px(0.81), py(0.79));
        c.bezierCurveTo(px(0.77), py(0.94), px(0.60), py(0.96), px(0.52), py(0.86));
        c.bezierCurveTo(px(0.43), py(0.97), px(0.27), py(0.95), px(0.22), py(0.82));
        c.bezierCurveTo(px(0.08), py(0.84), px(0.02), py(0.69), px(0.07), py(0.54));
        c.bezierCurveTo(px(0.01), py(0.34), px(0.11), py(0.14), px(0.24), py(0.18));
        c.closePath();
      }

      // Pre-render scalloped comic thought-cloud into a crisp 2x cached canvas stamp (zero per-frame Bezier cost)
      function ensureComicBubbleStamp(cleanKey, lines, cloudW, cloudH, lineH, fontPx) {
        var cacheKey = 'cloud3c|' + cleanKey + '|' + cloudW + 'x' + cloudH;
        var cached = comicBubbleStampCache.get(cacheKey);
        if (cached) return cached;

        var padL = 5;
        var padR = 4;
        var padT = 4;
        var padB = 6;
        var totalW = cloudW + padL + padR;
        var totalH = cloudH + padT + padB;
        var scale = 2;

        var sc = createOffscreenCanvas(Math.ceil(totalW * scale), Math.ceil(totalH * scale));
        var g = sc.getContext('2d');
        g.scale(scale, scale);

        var scaleFactor = Math.min(cloudW / 118, cloudH / 76);
        var shadowDx = Math.max(-3.6, Math.min(-1.2, -1.7 * scaleFactor));
        var shadowDy = Math.max(1.6, Math.min(4.6, 2.7 * scaleFactor));
        var outlineW = Math.max(1.5, Math.min(2.8, 1.9 * scaleFactor));
        var inkBlack = '#0a0a0a';

        g.lineJoin = 'round';
        g.lineCap = 'round';

        // 1. Offset hard comic ink shadow behind cloud
        g.save();
        g.translate(shadowDx, shadowDy);
        traceComicCloudBubblePath(g, padL, padT, cloudW, cloudH);
        g.fillStyle = inkBlack;
        g.fill();
        g.strokeStyle = inkBlack;
        g.lineWidth = outlineW;
        g.stroke();
        g.restore();

        // 2. Pure white scalloped cloud body
        traceComicCloudBubblePath(g, padL, padT, cloudW, cloudH);
        g.fillStyle = '#ffffff';
        g.fill();

        // 3. Crisp comic black outline
        g.strokeStyle = inkBlack;
        g.lineWidth = outlineW;
        g.stroke();

        // 4. Centered bold ink text safely inside the puffy cloud interior
        g.fillStyle = '#0f172a';
        g.font = '800 ' + fontPx.toFixed(1) + 'px "Segoe UI", Roboto, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';

        var textCenterX = padL + cloudW * 0.50;
        var safeTop = padT + cloudH * 0.17;
        var safeH = cloudH * 0.65;
        var blockH = lines.length * lineH;
        var firstLineY = safeTop + Math.max(0, (safeH - blockH) * 0.5) + lineH * 0.52;
        for (var i = 0; i < lines.length; i++) {
          g.fillText(lines[i], textCenterX, firstLineY + i * lineH);
        }

        if (comicBubbleStampCache.size >= 80) {
          var oldestKey = comicBubbleStampCache.keys().next().value;
          if (oldestKey !== undefined) comicBubbleStampCache.delete(oldestKey);
        }
        var entry = {
          canvas: sc,
          totalW: totalW,
          totalH: totalH,
          cloudW: cloudW,
          cloudH: cloudH,
          padL: padL,
          padT: padT,
          padB: padB,
          shadowDx: shadowDx,
          shadowDy: shadowDy,
          outlineW: outlineW
        };
        comicBubbleStampCache.set(cacheKey, entry);
        return entry;
      }

      // Pre-wrap speech bubble lines ONLY when text changes (never inside rAF!)
      function buildBubbleLayout(text) {
        var clean = String(text || '').replace(/\s+/g, ' ').trim();
        if (!clean) return null;
        if (clean.length > 84) {
          clean = clean.slice(0, 81).trim() + '...';
        }
        var words = clean.split(' ');
        var lines = [];
        var maxCharsPerLine = 17;
        var current = '';

        for (var i = 0; i < words.length; i++) {
          var word = words[i];
          if (word.length > maxCharsPerLine) {
            if (current) {
              lines.push(current);
              current = '';
            }
            while (word.length > maxCharsPerLine && lines.length < 3) {
              lines.push(word.slice(0, maxCharsPerLine - 1) + '-');
              word = word.slice(maxCharsPerLine - 1);
            }
            current = word;
          } else if (!current) {
            current = word;
          } else if ((current.length + 1 + word.length) <= maxCharsPerLine) {
            current += ' ' + word;
          } else {
            lines.push(current);
            current = word;
          }
          if (lines.length >= 3) {
            current = '';
            break;
          }
        }
        if (current && lines.length < 3) {
          lines.push(current);
        }
        if (lines.length === 0) lines.push(clean.slice(0, maxCharsPerLine));

        var fontPx = lines.length >= 3 ? 10.6 : 11.6;
        var lineH = lines.length >= 3 ? 12.6 : 13.8;
        var maxTextW = 50;
        if (ctx) {
          ctx.font = '800 ' + fontPx.toFixed(1) + 'px "Segoe UI", Roboto, sans-serif';
          for (var j = 0; j < lines.length; j++) {
            var w = ctx.measureText(lines[j]).width;
            if (w > maxTextW) maxTextW = w;
          }
        } else {
          for (var k = 0; k < lines.length; k++) {
            var est = lines[k].length * (fontPx * 0.58);
            if (est > maxTextW) maxTextW = est;
          }
        }

        var cloudW = Math.min(194, Math.max(102, Math.ceil((maxTextW + 16) / 0.74)));
        var textH = lines.length * lineH;
        var minPuffyH = Math.round(cloudW * 0.38);
        var cloudH = Math.min(98, Math.max(50, minPuffyH, Math.ceil((textH + 12) / 0.60)));
        var stamp = ensureComicBubbleStamp(clean, lines, cloudW, cloudH, lineH, fontPx);

        return {
          text: clean,
          lines: lines,
          boxW: cloudW,
          boxH: cloudH,
          lineH: lineH,
          stamp: stamp
        };
      }

      function getViewerTierStat(uid) {
        var key = String(uid || '').trim().toLowerCase();
        if (!key) return { likes: 0, isVip: false };
        var s = viewerTierStats.get(key);
        if (!s) {
          if (viewerTierStats.size >= 1500) {
            var firstKey = viewerTierStats.keys().next().value;
            if (firstKey !== undefined) viewerTierStats.delete(firstKey);
          }
          s = { likes: 0, isVip: false };
          viewerTierStats.set(key, s);
        }
        return s;
      }

      function getTierBandForPilgrim(isVip, likeTotal) {
        if (isVip) return 0; // Jalur 1: VIP Pemberi Gift (terdekat Ka'bah)
        var highMin = Math.max(2, Math.round(state.tierHighMinLikes || 1000));
        var midMin = Math.max(1, Math.min(highMin - 1, Math.round(state.tierMidMinLikes || 500)));
        if (likeTotal >= highMin) return 1; // Jalur 2: Like Tinggi
        if (likeTotal >= midMin) return 2;  // Jalur 3: Like Menengah
        return 3;                           // Jalur 4: Paling Luar (1-499 / baru join)
      }

      function computeTargetLaneForPilgrim(p) {
        if (!state.tieredLanesEnabled) {
          return typeof p.freeLane === 'number' ? p.freeLane : p.lane;
        }
        // Ambient bots (Jamaah Dasar) are evenly distributed across all 4 circular lanes by default;
        // Live viewers follow strict VIP + Like circular tier lanes.
        var bandIdx = p.isViewer
          ? getTierBandForPilgrim(!!p.isVip, p.totalLikes || 0)
          : (typeof p.botBand === 'number' ? (p.botBand % TIER_LANE_RANGES.length) : 3);
        var range = TIER_LANE_RANGES[bandIdx] || TIER_LANE_RANGES[3];
        var slot = typeof p.laneSlot === 'number' ? p.laneSlot : 0.5;
        return range[0] + slot * (range[1] - range[0]);
      }

      function createPilgrim(opts) {
        var now = Date.now();
        var initAngle = typeof opts.angle === 'number' ? opts.angle : (Math.random() * Math.PI * 2);
        var freeLane = typeof opts.lane === 'number' ? opts.lane : Math.random();
        var laneSlot = typeof opts.laneSlot === 'number' ? opts.laneSlot : Math.random();
        var botBand = typeof opts.botBand === 'number' ? opts.botBand : Math.floor(Math.random() * TIER_LANE_RANGES.length);
        var isVip = !!opts.isVip;
        var totalLikes = typeof opts.totalLikes === 'number' ? Math.max(0, Math.round(opts.totalLikes)) : 0;
        var p = {
          id: opts.id,
          isViewer: !!opts.isViewer,
          uid: opts.uid || '',
          username: opts.username || '',
          avatarUrl: opts.avatarUrl || '',
          gender: opts.gender || (Math.random() < 0.55 ? 'male' : 'female'),
          freeLane: freeLane,
          laneSlot: laneSlot,
          botBand: botBand,
          lane: freeLane,
          isVip: isVip,
          totalLikes: totalLikes,
          angle: initAngle,
          facingLeft: Math.sin(initAngle) < 0,
          baseSpeed: typeof opts.baseSpeed === 'number' ? opts.baseSpeed : (0.20 + Math.random() * 0.11),
          phase: Math.random() * Math.PI * 2,
          animOffsetMs: Math.floor(Math.random() * 3000),
          scaleVar: 0.94 + Math.random() * 0.12,
          joinedAt: now,
          lastActiveAt: now,
          bubbleLayout: opts.bubbleText ? buildBubbleLayout(opts.bubbleText) : null,
          bubbleKind: opts.bubbleKind || 'comment',
          bubbleUntil: opts.bubbleDurationMs ? (now + opts.bubbleDurationMs) : 0,
          highlightUntil: opts.highlightMs ? (now + opts.highlightMs) : 0,
          kabahVisit: null,
          hajarVisit: null,
          doaVisit: null,
          doaUntil: 0,
          doaGiftName: '',
          doaText: ''
        };
        p.lane = computeTargetLaneForPilgrim(p);
        return p;
      }

      function syncAmbientBotPool() {
        var desired = state.botCount;
        while (state.bots.length < desired) {
          var idx = state.bots.length;
          // Distribute ambient bots evenly across all 4 circular lanes with golden-ratio spacing
          var goldenSlot = ((idx * 0.381966) % 1);
          state.bots.push(createPilgrim({
            id: 'bot_' + idx,
            isViewer: false,
            gender: idx % 2 === 0 ? 'male' : 'female',
            lane: goldenSlot,
            laneSlot: goldenSlot,
            botBand: idx % TIER_LANE_RANGES.length,
            angle: ((idx * 2.399963) % (Math.PI * 2)),
            baseSpeed: 0.19 + (idx % 7) * 0.017
          }));
        }
        if (state.bots.length > desired) {
          state.bots.length = desired;
        }
      }

      function enforceViewerCap() {
        var now = Date.now();
        while (state.viewers.length > state.maxViewers) {
          var oldestIdx = 0;
          var oldestScore = Infinity;
          for (var i = 0; i < state.viewers.length; i++) {
            var v = state.viewers[i];
            var protectedBonus = (v.kabahVisit || v.hajarVisit || v.doaVisit || now < (v.doaUntil || 0)) ? 1000000000 : 0;
            var vipBonus = v.isVip ? 300000000 : 0;
            var score = v.lastActiveAt + protectedBonus + vipBonus;
            if (score < oldestScore) {
              oldestScore = score;
              oldestIdx = i;
            }
          }
          state.viewers.splice(oldestIdx, 1);
        }
      }

      function findViewer(uid, username) {
        var normUid = String(uid || '').trim().toLowerCase();
        var normName = String(username || '').trim().toLowerCase();
        for (var i = 0; i < state.viewers.length; i++) {
          var v = state.viewers[i];
          if (normUid && v.uid === normUid) return v;
          if (normName && v.username.toLowerCase() === normName) return v;
        }
        return null;
      }

      function handleViewerJoin(data) {
        if (!state.chkJoin) return;
        var d = data || {};
        var name = extractName(d);
        var uid = extractUid(d, name);
        var avatar = extractAvatar(d);
        if (isDuplicateEvent('join', uid)) return;

        var savedGender = getSavedViewerGender(uid);
        var explicitGender = parseExplicitGenderField(d);
        if (explicitGender) saveViewerGenderPref(uid, explicitGender);
        var tierStat = getViewerTierStat(uid);

        var now = Date.now();
        var joinDurMs = Math.max(1000, Math.min(60000, Math.round((state.joinBubbleSec || 20) * 1000)));
        var existing = findViewer(uid, name);
        if (existing) {
          if (avatar) existing.avatarUrl = avatar;
          if (name) existing.username = name;
          if (explicitGender || savedGender) {
            existing.gender = explicitGender || savedGender;
          }
          existing.isVip = existing.isVip || tierStat.isVip;
          existing.totalLikes = Math.max(existing.totalLikes || 0, tierStat.likes);
          existing.lastActiveAt = now;
          existing.bubbleLayout = buildBubbleLayout(JOIN_GREETING_TEXT);
          existing.bubbleKind = 'join';
          existing.bubbleUntil = now + joinDurMs;
          existing.highlightUntil = now + 2200;
          return;
        }

        // Mode wajib komen pria/wanita dulu: tunda spawn saat join kecuali sudah pernah memilih atau eksplisit
        if (state.genderMode === 'comment_only' && !savedGender && !explicitGender) {
          return;
        }

        // Place new joiner nicely in front half of courtyard so viewer sees themselves immediately
        var frontAngle = Math.PI * (0.18 + Math.random() * 0.64);
        var resolvedGender = pickGenderFromData(d, uid, name, '');
        var viewer = createPilgrim({
          id: 'viewer_' + (state.nextJoinId++),
          isViewer: true,
          uid: uid,
          username: name,
          avatarUrl: avatar,
          gender: resolvedGender,
          isVip: tierStat.isVip,
          totalLikes: tierStat.likes,
          lane: 0.14 + Math.random() * 0.72,
          angle: frontAngle,
          baseSpeed: 0.21 + Math.random() * 0.08,
          bubbleText: JOIN_GREETING_TEXT,
          bubbleKind: 'join',
          bubbleDurationMs: joinDurMs,
          highlightMs: 2400
        });
        state.viewers.push(viewer);
        enforceViewerCap();
        updatePilgrimCounterUi(now, true);
      }

      function handleViewerChat(data) {
        if (!state.chkChat) return;
        var d = data || {};
        // Bubble content must strictly be the clean comment value ONLY
        var rawComment = d.comment !== undefined ? d.comment : (d.message !== undefined ? d.message : d.text);
        var commentText = String(rawComment || '').replace(/\s+/g, ' ').trim();
        if (!commentText) return;

        var name = extractName(d);
        var uid = extractUid(d, name);
        var avatar = extractAvatar(d);
        if (isDuplicateEvent('chat', uid + '|' + commentText)) return;

        var commentGender = detectGenderFromComment(commentText);
        if (commentGender) {
          saveViewerGenderPref(uid, commentGender);
        }
        var tierStat = getViewerTierStat(uid);

        var now = Date.now();
        var commentDurMs = Math.max(1000, Math.min(60000, Math.round((state.commentBubbleSec || 20) * 1000)));
        var existing = findViewer(uid, name);
        if (existing) {
          if (avatar) existing.avatarUrl = avatar;
          if (name) existing.username = name;
          if (commentGender && existing.gender !== commentGender) {
            existing.gender = commentGender;
          }
          existing.isVip = existing.isVip || tierStat.isVip;
          existing.totalLikes = Math.max(existing.totalLikes || 0, tierStat.likes);
          existing.lastActiveAt = now;
          existing.bubbleLayout = buildBubbleLayout(commentText);
          existing.bubbleKind = 'comment';
          existing.bubbleUntil = now + commentDurMs;
          existing.highlightUntil = now + 2000;
          return;
        }

        var savedGender = getSavedViewerGender(uid);
        var explicitGender = parseExplicitGenderField(d);
        if (state.genderMode === 'comment_only' && !commentGender && !savedGender && !explicitGender) {
          return;
        }

        // If viewer commented before a join event arrived, attach photo + clean comment bubble
        var frontAngle = Math.PI * (0.16 + Math.random() * 0.68);
        var resolvedGender = pickGenderFromData(d, uid, name, commentText);
        var viewer = createPilgrim({
          id: 'viewer_' + (state.nextJoinId++),
          isViewer: true,
          uid: uid,
          username: name,
          avatarUrl: avatar,
          gender: resolvedGender,
          isVip: tierStat.isVip,
          totalLikes: tierStat.likes,
          lane: 0.16 + Math.random() * 0.70,
          angle: frontAngle,
          baseSpeed: 0.21 + Math.random() * 0.08,
          bubbleText: commentText,
          bubbleKind: 'comment',
          bubbleDurationMs: commentDurMs,
          highlightMs: 2200
        });
        state.viewers.push(viewer);
        enforceViewerCap();
        updatePilgrimCounterUi(now, true);
      }

      function sanitizeAvatarUrl(raw) {
        if (!raw || typeof raw !== 'string') return '';
        var s = raw.trim();
        if (!s || s === 'null' || s === 'undefined' || s === 'false' || s === '[object Object]') {
          return '';
        }
        if (s.indexOf('//') === 0) s = 'https:' + s;
        return s;
      }

      function pickAvatarFromObject(obj) {
        if (!obj || typeof obj !== 'object') return '';
        var keys = [
          'profilePic',
          'profilePictureUrl',
          'userAvatar',
          'profilePicUrl',
          'avatarUrl',
          'avatar',
          'avatarLarger',
          'avatarMedium',
          'avatarThumb',
          'photo',
          'picture',
          'avatar_url',
          'profile_pic'
        ];
        for (var i = 0; i < keys.length; i++) {
          var val = obj[keys[i]];
          if (typeof val === 'string') {
            var clean = sanitizeAvatarUrl(val);
            if (clean) return clean;
          } else if (val && typeof val === 'object' && Array.isArray(val.urlList) && val.urlList.length > 0) {
            var fromList = sanitizeAvatarUrl(String(val.urlList[0] || ''));
            if (fromList) return fromList;
          }
        }
        if (Array.isArray(obj.profilePictureUrls) && obj.profilePictureUrls.length > 0) {
          var firstUrl = sanitizeAvatarUrl(String(obj.profilePictureUrls[0] || ''));
          if (firstUrl) return firstUrl;
        }
        return '';
      }

      function extractName(data) {
        var u = (data && (data.user || data.userDetails || data.extendedUser)) || {};
        var name = String(
          (data && (data.nickname || data.uniqueId || data.username || data.name)) ||
          u.nickname || u.uniqueId || u.username || u.name ||
          'Jamaah'
        ).trim();
        return name || 'Jamaah';
      }

      function extractUid(data, fallbackName) {
        var u = (data && (data.user || data.userDetails || data.extendedUser)) || {};
        var uid = String(
          (data && (data.userId || data.uniqueId || data.username)) ||
          u.userId || u.uniqueId || u.username ||
          fallbackName ||
          'guest'
        ).trim().toLowerCase();
        return uid || 'guest';
      }

      function extractAvatar(data) {
        if (!data || typeof data !== 'object') return '';
        var direct = pickAvatarFromObject(data);
        if (direct) return direct;
        var nestedKeys = ['user', 'userDetails', 'extendedUser', 'data', 'payload'];
        for (var i = 0; i < nestedKeys.length; i++) {
          var nested = pickAvatarFromObject(data[nestedKeys[i]]);
          if (nested) return nested;
        }
        return '';
      }

      var FEMALE_NAME_TOKENS = {
        ibu: 1, bu: 1, mbak: 1, mba: 1, ukhti: 1, ukhty: 1, akhwat: 1, teteh: 1, teh: 1, neng: 1,
        hajjah: 1, hajah: 1, hj: 1, ustadzah: 1, ustazah: 1, nyai: 1, ummu: 1, binti: 1,
        siti: 1, aisyah: 1, aisya: 1, fatimah: 1, fatima: 1, khadijah: 1, khadija: 1, zainab: 1,
        maryam: 1, mariam: 1, aminah: 1, halimah: 1, rahma: 1, rahmawati: 1, nurul: 1, nisa: 1,
        annisa: 1, anisa: 1, khairunnisa: 1, fitri: 1, fitria: 1, fitriani: 1, putri: 1, dewi: 1,
        sari: 1, rani: 1, rina: 1, rini: 1, wati: 1, yanti: 1, yuni: 1, yulia: 1, yuli: 1,
        susanti: 1, susan: 1, lestari: 1, indri: 1, indah: 1, intan: 1, amel: 1, amelia: 1,
        nadia: 1, nabila: 1, salma: 1, zahra: 1, azizah: 1, latifah: 1, kartika: 1, ratna: 1,
        maya: 1, laila: 1, layla: 1, hana: 1, hannah: 1, dian: 1, ayu: 1, citra: 1, bunga: 1,
        melati: 1, mawar: 1, cewek: 1, cewe: 1, wanita: 1, perempuan: 1, girl: 1, lady: 1,
        queen: 1, princess: 1, mama: 1, bunda: 1, umi: 1, ummi: 1, tante: 1, dina: 1, dinda: 1,
        desi: 1, desy: 1, devi: 1, diana: 1, erna: 1, erika: 1, fika: 1, gina: 1, gita: 1,
        hani: 1, ika: 1, ina: 1, irma: 1, ita: 1, lina: 1, linda: 1, lisa: 1, mega: 1,
        mira: 1, mutia: 1, nana: 1, nani: 1, nia: 1, nila: 1, nina: 1, nita: 1, nova: 1,
        novi: 1, novita: 1, puspa: 1, rahayu: 1, ratih: 1, reni: 1, rika: 1, risma: 1, rita: 1,
        rosa: 1, rosita: 1, santi: 1, sarah: 1, selvi: 1, sinta: 1, shinta: 1, silvi: 1, siska: 1,
        sri: 1, suci: 1, sulastri: 1, tari: 1, tia: 1, tika: 1, tina: 1, tini: 1, tiara: 1,
        utami: 1, vera: 1, vina: 1, vivi: 1, widya: 1, wulan: 1, yani: 1, yasmin: 1, yati: 1,
        yenni: 1, yuliana: 1, yunita: 1, zakia: 1, muslimah: 1
      };

      var MALE_NAME_TOKENS = {
        pak: 1, bapak: 1, mas: 1, bang: 1, abang: 1, bro: 1, om: 1, ikhwan: 1, akhi: 1, akhy: 1,
        kang: 1, aa: 1, ustadz: 1, ustad: 1, ust: 1, habib: 1, kyai: 1, kiai: 1, haji: 1, bin: 1,
        abdul: 1, abdullah: 1, ahmad: 1, muhammad: 1, mohammad: 1, muhamad: 1, mohamad: 1, mhd: 1,
        ali: 1, umar: 1, utsman: 1, usman: 1, ibrahim: 1, ismail: 1, yusuf: 1, zakaria: 1,
        hasan: 1, husain: 1, husein: 1, bilal: 1, salman: 1, hamzah: 1, farhan: 1, fajar: 1,
        ilham: 1, rizki: 1, rizky: 1, reza: 1, andi: 1, budi: 1, agus: 1, joko: 1, eko: 1,
        dedi: 1, dedy: 1, hendri: 1, hendra: 1, adi: 1, bayu: 1, bagus: 1, bagas: 1, dimas: 1,
        yoga: 1, arif: 1, hidayat: 1, taufik: 1, taufiq: 1, irfan: 1, ikhsan: 1, ihsan: 1,
        akbar: 1, fauzan: 1, fauzi: 1, wahyu: 1, slamet: 1, pria: 1, laki: 1, cowok: 1, cowo: 1,
        boy: 1, king: 1, papa: 1, ayah: 1, abi: 1, abuya: 1, adit: 1, aditya: 1, agung: 1,
        akmal: 1, alif: 1, amin: 1, amir: 1, andre: 1, andika: 1, angga: 1, anton: 1, anwar: 1,
        ardiansyah: 1, ari: 1, arifin: 1, arman: 1, asep: 1, azis: 1, aziz: 1, bambang: 1,
        beni: 1, bima: 1, candra: 1, chandra: 1, dani: 1, danu: 1, darwis: 1, daud: 1, deni: 1,
        denny: 1, dika: 1, doni: 1, edi: 1, eddy: 1, fadhil: 1, fadli: 1, fahmi: 1, faizal: 1,
        farid: 1, ferdi: 1, ferry: 1, fikri: 1, firmansyah: 1, galih: 1, gilang: 1, gunawan: 1,
        hadi: 1, hafiz: 1, haikal: 1, hakim: 1, hamid: 1, hanif: 1, hari: 1, haris: 1,
        hartono: 1, hasyim: 1, heri: 1, heru: 1, hilman: 1, imam: 1, imron: 1, indra: 1,
        iqbal: 1, irwan: 1, iskandar: 1, jamal: 1, johan: 1, junaidi: 1, kadir: 1, kamal: 1,
        karim: 1, kurniawan: 1, lukman: 1, luqman: 1, mahmud: 1, malik: 1, mansur: 1, maulana: 1,
        miftah: 1, mukhlis: 1, mulyadi: 1, munir: 1, musa: 1, mustofa: 1, nafis: 1, nasir: 1,
        naufal: 1, nugroho: 1, nurdin: 1, panji: 1, pratama: 1, prayoga: 1, purwanto: 1, putra: 1,
        rachman: 1, rafli: 1, rahmat: 1, ramadhan: 1, rendi: 1, rendy: 1, reyhan: 1, ridho: 1,
        ridwan: 1, rifai: 1, rifki: 1, riko: 1, rio: 1, riswan: 1, robi: 1, rohman: 1, roni: 1,
        rony: 1, rudy: 1, rudi: 1, rusdi: 1, saiful: 1, samsul: 1, sandi: 1, santoso: 1,
        saputra: 1, satria: 1, setiawan: 1, sholeh: 1, sigit: 1, solihin: 1, subhan: 1, sugeng: 1,
        suherman: 1, sulaiman: 1, supri: 1, surya: 1, sutrisno: 1, syahrul: 1, syaiful: 1,
        syamsul: 1, syarif: 1, teguh: 1, toni: 1, tony: 1, wahyudi: 1, waluyo: 1, wawan: 1,
        wibowo: 1, widodo: 1, wijaya: 1, wildan: 1, wisnu: 1, yayan: 1, yogi: 1, yudi: 1,
        zainal: 1, zaki: 1, zulkifli: 1
      };

      var FEMALE_SUBSTRINGS = ['siti', 'aisyah', 'fatimah', 'khadijah', 'putri', 'dewi', 'ukhti', 'akhwat', 'wanita', 'perempuan', 'cewek', 'mbak', 'bunda', 'muslimah', 'wati'];
      var MALE_SUBSTRINGS = ['ahmad', 'muhammad', 'mohammad', 'abdul', 'putra', 'ikhwan', 'pria', 'cowok', 'bapak', 'bang', 'haji', 'ustadz', 'akhi'];

      function saveViewerGenderPref(uid, gender) {
        if (!uid || (gender !== 'male' && gender !== 'female')) return;
        if (viewerGenderPrefs.size >= 300) {
          var firstKey = viewerGenderPrefs.keys().next().value;
          if (firstKey !== undefined) viewerGenderPrefs.delete(firstKey);
        }
        viewerGenderPrefs.set(uid, gender);
      }

      function getSavedViewerGender(uid) {
        return uid ? (viewerGenderPrefs.get(uid) || '') : '';
      }

      function parseExplicitGenderField(data) {
        if (!data || typeof data !== 'object') return '';
        var u = data.user || data.userDetails || data.extendedUser || {};
        var raw = data.gender !== undefined ? data.gender : (data.sex !== undefined ? data.sex : u.gender);
        if (raw === 2 || raw === '2') return 'female';
        if (raw === 1 || raw === '1') return 'male';
        var g = String(raw || '').trim().toLowerCase();
        if (g === 'female' || g === 'wanita' || g === 'perempuan' || g === 'cewek' || g === 'cewe' || g === 'f') return 'female';
        if (g === 'male' || g === 'pria' || g === 'laki' || g === 'laki-laki' || g === 'cowok' || g === 'cowo' || g === 'm') return 'male';
        return '';
      }

      function detectGenderFromComment(commentText) {
        var clean = String(commentText || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        if (!clean) return '';
        var tokens = clean.split(/\s+/);
        var hasMale = false;
        var hasFemale = false;
        for (var i = 0; i < tokens.length; i++) {
          var t = tokens[i];
          if (t === 'pria' || t === 'laki' || t === 'lakilaki' || t === 'cowok' || t === 'cowo' || t === 'ikhwan' || t === 'akhi' || t === 'akhy' || t === 'male') {
            hasMale = true;
          } else if (t === 'wanita' || t === 'perempuan' || t === 'cewek' || t === 'cewe' || t === 'akhwat' || t === 'ukhti' || t === 'ukhty' || t === 'female' || t === 'muslimah') {
            hasFemale = true;
          }
        }
        if (hasMale && !hasFemale) return 'male';
        if (hasFemale && !hasMale) return 'female';
        return '';
      }

      function detectGenderFromName(nameStr, uidStr) {
        var combined = (String(nameStr || '') + ' ' + String(uidStr || '')).toLowerCase();
        var tokens = combined.replace(/[^a-z]+/g, ' ').trim().split(/\s+/);
        var maleScore = 0;
        var femaleScore = 0;

        for (var i = 0; i < tokens.length; i++) {
          var t = tokens[i];
          if (!t) continue;
          if (FEMALE_NAME_TOKENS[t]) femaleScore += 3;
          if (MALE_NAME_TOKENS[t]) maleScore += 3;
        }

        if (femaleScore === maleScore) {
          var compact = combined.replace(/[^a-z]/g, '');
          for (var f = 0; f < FEMALE_SUBSTRINGS.length; f++) {
            if (compact.indexOf(FEMALE_SUBSTRINGS[f]) !== -1) {
              femaleScore += 1;
            }
          }
          for (var m = 0; m < MALE_SUBSTRINGS.length; m++) {
            if (compact.indexOf(MALE_SUBSTRINGS[m]) !== -1) {
              maleScore += 1;
            }
          }
        }

        if (femaleScore > maleScore) return 'female';
        if (maleScore > femaleScore) return 'male';
        return '';
      }

      function pickGenderFromData(data, seedStr, nameStr, commentText) {
        var fromComment = commentText ? detectGenderFromComment(commentText) : '';
        if (fromComment) return fromComment;

        var saved = getSavedViewerGender(seedStr);
        if (saved) return saved;

        var explicit = parseExplicitGenderField(data);
        if (explicit) return explicit;

        var fromName = detectGenderFromName(nameStr || extractName(data || {}), seedStr);
        if (fromName) return fromName;

        var s = String(seedStr || 'guest');
        var h = 0;
        for (var i = 0; i < s.length; i++) {
          h = ((h << 5) - h) + s.charCodeAt(i);
          h |= 0;
        }
        return (Math.abs(h) % 2 === 0) ? 'male' : 'female';
      }

      function isDuplicateEvent(type, key) {
        var now = Date.now();
        var fullKey = type + ':' + key;
        var prev = recentEventMap.get(fullKey) || 0;
        if (now - prev < RECYCLE_GRACE_DEDUP_MS) return true;
        recentEventMap.set(fullKey, now);
        if (recentEventMap.size > 150) {
          var cutoff = now - 5000;
          recentEventMap.forEach(function (ts, k) {
            if (ts < cutoff) recentEventMap.delete(k);
          });
        }
        return false;
      }

      function refreshExistingViewerAvatar(data) {
        var avatar = extractAvatar(data);
        if (!avatar) return;
        var name = extractName(data);
        var uid = extractUid(data, name);
        var existing = findViewer(uid, name);
        if (existing && !existing.avatarUrl) {
          existing.avatarUrl = avatar;
        }
      }

      var TIKTOK_GIFT_ID_FALLBACK = {
        '5655': 'Rose',
        '5487': 'Finger Heart',
        '5269': 'TikTok',
        '5827': 'Ice Cream Cone',
        '5879': 'Doughnut',
        '6064': 'GG'
      };

      function extractGiftName(data) {
        if (!data || typeof data !== 'object') return '';
        var gd = data.giftDetails || data.giftData || {};
        var ext = data.extendedGiftInfo || {};
        var giftField = (data.gift && typeof data.gift === 'object')
          ? (data.gift.name || data.gift.giftName || data.gift.title || data.gift.describe || '')
          : (typeof data.gift === 'string' ? data.gift : '');
        var raw =
          data.giftName ||
          giftField ||
          data.giftTitle ||
          data.gift_name ||
          gd.giftName ||
          gd.name ||
          ext.name ||
          ext.giftName ||
          (typeof data.title === 'string' ? data.title : '') ||
          (typeof data.name === 'string' ? data.name : '') ||
          (typeof data.describe === 'string' ? data.describe : '') ||
          '';
        var cleaned = String(raw || '').trim();
        if (!cleaned && (data.giftId !== undefined && data.giftId !== null)) {
          cleaned = TIKTOK_GIFT_ID_FALLBACK[String(data.giftId)] || '';
        }
        return cleaned;
      }

      var GIFT_ALIAS_GROUPS = [
        ['mawar', 'rose'],
        ['finger heart', 'fingerheart', 'hati jari', 'jari hati'],
        ['kopi', 'coffee', 'iced coffee'],
        ['donat', 'donut', 'doughnut'],
        ['es krim', 'eskrim', 'ice cream', 'ice cream cone', 'kerucut es krim'],
        ['kecup jauh', 'cium jauh', 'blow a kiss', 'flying kiss', 'air kiss'],
        ['sayap peri', 'fairy wings'],
        ['headphone', 'headphones'],
        ['power hug', 'pelukan hangat', 'warm hug'],
        ['confetti', 'konfeti'],
        ['bouquet', 'buket', 'flower bouquet'],
        ['hearts', 'heart me', 'hati'],
        ['paper crane', 'bangau kertas'],
        ['tiket perjalanan', 'travel ticket'],
        ['whale diving', 'paus menyelam']
      ];

      function normalizeGiftToken(str) {
        return String(str || '')
          .toLowerCase()
          .replace(/🌹/g, ' mawar ')
          .replace(/[^\w\s]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
      }

      function tokenMatchesAliasList(normStr, aliases) {
        for (var a = 0; a < aliases.length; a++) {
          var al = aliases[a];
          if (normStr === al) return true;
          if (al.length >= 4 && normStr.indexOf(al) !== -1) return true;
        }
        return false;
      }

      function matchesGiftFilter(mode, configuredName, incomingGiftName) {
        if (mode === 'all') return true;
        var incRaw = String(incomingGiftName || '').trim().toLowerCase();
        var inc = normalizeGiftToken(incomingGiftName);
        var cfgRaw = String(configuredName || '').trim().toLowerCase();
        if ((!inc && !incRaw) || !cfgRaw) return false;
        var parts = cfgRaw.split(',');
        for (var i = 0; i < parts.length; i++) {
          var partRaw = parts[i].trim();
          var target = normalizeGiftToken(partRaw);
          if (!target && !partRaw) continue;
          if (target && inc) {
            if (inc === target) return true;
            // Avoid falsely matching "rosa" with "rose" or tiny 1-2 char substrings
            if (target.length >= 3 && inc.length >= 3) {
              if (inc.indexOf(target) !== -1 || target.indexOf(inc) !== -1) return true;
            }
          }
          if (partRaw && incRaw && (incRaw === partRaw || (partRaw.length >= 3 && incRaw.indexOf(partRaw) !== -1))) {
            return true;
          }
          for (var g = 0; g < GIFT_ALIAS_GROUPS.length; g++) {
            var grp = GIFT_ALIAS_GROUPS[g];
            if (tokenMatchesAliasList(target, grp) && tokenMatchesAliasList(inc, grp)) {
              return true;
            }
          }
        }
        return false;
      }

      function computeOrbitCoords(angle, lane) {
        var r = state.coverRect;
        var cx = r.dx + KABAH_CENTER_X_NORM * r.dw;
        var cy = r.dy + KABAH_CENTER_Y_NORM * r.dh;
        var rx = (0.315 + lane * 0.165) * r.dw;
        var sinA = Math.sin(angle);
        var cosA = Math.cos(angle);
        var ry = sinA < 0
          ? (0.048 + lane * 0.068) * r.dh
          : (0.105 + lane * 0.255) * r.dh;
        return { x: cx + rx * cosA, y: cy + ry * sinA };
      }

      function ensureOrCreateGiftViewer(data) {
        var d = data || {};
        var name = extractName(d);
        var uid = extractUid(d, name);
        var avatar = extractAvatar(d);
        var savedGender = getSavedViewerGender(uid);
        var explicitGender = parseExplicitGenderField(d);
        if (explicitGender) saveViewerGenderPref(uid, explicitGender);

        var tierStat = getViewerTierStat(uid);
        tierStat.isVip = true;

        var now = Date.now();
        var viewer = findViewer(uid, name);
        if (viewer) {
          if (avatar) viewer.avatarUrl = avatar;
          if (name) viewer.username = name;
          if (explicitGender || savedGender) {
            viewer.gender = explicitGender || savedGender;
          }
          viewer.isVip = true;
          viewer.totalLikes = Math.max(viewer.totalLikes || 0, tierStat.likes);
          viewer.lastActiveAt = now;
          return viewer;
        }

        var frontAngle = Math.PI * (0.20 + Math.random() * 0.56);
        var resolvedGender = pickGenderFromData(d, uid, name, '');
        viewer = createPilgrim({
          id: 'viewer_' + (state.nextJoinId++),
          isViewer: true,
          uid: uid,
          username: name,
          avatarUrl: avatar,
          gender: resolvedGender,
          isVip: true,
          totalLikes: tierStat.likes,
          lane: 0.18 + Math.random() * 0.55,
          angle: frontAngle,
          baseSpeed: 0.21 + Math.random() * 0.08,
          highlightMs: 3600
        });
        state.viewers.push(viewer);
        enforceViewerCap();
        updatePilgrimCounterUi(now, true);
        return viewer;
      }

      function triggerKabahDoorVisit(viewer, nowMs) {
        if (!viewer || viewer.kabahVisit || viewer.hajarVisit) return;
        var startPos = computeOrbitCoords(viewer.angle, viewer.lane);
        var stayDurationMs = Math.max(3000, Math.min(5000, Math.round((state.kabahStaySec || 4.0) * 1000)));
        viewer.kabahVisit = {
          stage: 'to_door',
          stageStartMs: nowMs,
          toDoorDurationMs: 1350,
          enterDurationMs: 750,
          stayDurationMs: stayDurationMs,
          exitDurationMs: 750,
          returnDurationMs: 1200,
          startX: startPos.x,
          startY: startPos.y,
          returnAngle: Math.PI * 0.32
        };
        viewer.highlightUntil = Math.max(viewer.highlightUntil, nowMs + stayDurationMs + 4200);
      }

      function triggerHajarAswadVisit(viewer, nowMs) {
        if (!viewer || viewer.hajarVisit || viewer.kabahVisit) return;
        var startPos = computeOrbitCoords(viewer.angle, viewer.lane);
        var kissDurationMs = Math.max(2000, Math.min(5000, Math.round((state.hajarStaySec || 3.5) * 1000)));
        viewer.hajarVisit = {
          stage: 'to_stone',
          stageStartMs: nowMs,
          toStoneDurationMs: 1350,
          kissDurationMs: kissDurationMs,
          returnDurationMs: 1150,
          startX: startPos.x,
          startY: startPos.y,
          arcLeftCorner: startPos.y < state.occludeSplitY,
          returnAngle: Math.PI * 0.64
        };
        viewer.highlightUntil = Math.max(viewer.highlightUntil, nowMs + kissDurationMs + 3200);
      }

      function findMatchingDoaRule(giftName) {
        if (!state.doaMasterEnabled) return null;
        if (!Array.isArray(state.doaRules) || state.doaRules.length === 0) return null;
        // Pass 1: Specific gift trigger always takes precedence over wildcard ("all")
        for (var i = 0; i < state.doaRules.length; i++) {
          var r = state.doaRules[i];
          if (r && r.enabled && r.mode !== 'all' && matchesGiftFilter('specific', r.giftName, giftName)) {
            return r;
          }
        }
        // Pass 2: Fallback to first enabled "all" rule
        for (var j = 0; j < state.doaRules.length; j++) {
          var rAll = state.doaRules[j];
          if (rAll && rAll.enabled && rAll.mode === 'all') {
            return rAll;
          }
        }
        return null;
      }

      function worldToScreenCoords(wx, wy) {
        var zoom = state.cameraZoom || 1.0;
        var focusX = state.width * 0.50;
        var focusY = state.height * 0.48;
        return {
          x: focusX + state.cameraPanX + (wx - focusX) * zoom,
          y: focusY + state.cameraPanY + (wy - focusY) * zoom,
          zoom: zoom
        };
      }

      function pickDoaShowcaseSlot(excludeViewer) {
        var counts = [0, 0, 0];
        for (var i = 0; i < state.viewers.length; i++) {
          var v = state.viewers[i];
          if (v && v !== excludeViewer && v.doaVisit) {
            var s = v.doaVisit.slotIdx;
            if (s >= 0 && s < counts.length) counts[s]++;
          }
        }
        var best = 0;
        for (var k = 1; k < counts.length; k++) {
          if (counts[k] < counts[best]) best = k;
        }
        return best;
      }

      function triggerDoaPaperForViewer(viewer, giftName, nowMs, doaRule) {
        if (!viewer) return;
        var activeRule = doaRule || (state.doaRules && state.doaRules[0]) || null;
        var sec = activeRule ? (activeRule.durationSec || 8) : (state.doaDurationSec || 8);
        var durMs = Math.max(4000, Math.min(30000, Math.round(sec * 1000)));
        var resolvedTemplate = (activeRule && activeRule.text && activeRule.text.trim())
          ? activeRule.text.trim()
          : (state.doaText || DEFAULT_DOA_TEXT);
        viewer.doaUntil = nowMs + durMs;
        viewer.doaGiftName = giftName || (activeRule && activeRule.giftName) || 'Gift';
        viewer.doaText = resolvedTemplate;
        viewer.highlightUntil = Math.max(viewer.highlightUntil, nowMs + durMs);

        // Start smooth foreground camera-walk showcase using doa_pria.gif / doa_wanita.gif
        if (viewer.kabahVisit || viewer.hajarVisit) {
          // Queue Doa showcase right after ongoing Ka'bah / Hajar Aswad visit finishes instead of dropping it
          viewer.pendingDoa = {
            giftName: viewer.doaGiftName,
            rule: activeRule
          };
          return;
        }

        var approachMs = 950;
        var returnMs = 900;
        var holdMs = Math.max(1800, durMs - approachMs - returnMs);
        if (viewer.doaVisit) {
          // Already showcasing: smoothly extend hold duration and update text without jumping
          var elapsedNow = nowMs - viewer.doaVisit.startMs;
          viewer.doaVisit.holdMs = Math.max(viewer.doaVisit.holdMs, elapsedNow - viewer.doaVisit.approachMs + holdMs);
          viewer.doaVisit.doaText = resolvedTemplate;
          viewer.doaVisit.giftName = viewer.doaGiftName;
        } else {
          var curProj = computePilgrimProjection(viewer, nowMs);
          var scr = worldToScreenCoords(curProj.footX, curProj.footY);
          viewer.doaVisit = {
            startMs: nowMs,
            approachMs: approachMs,
            holdMs: holdMs,
            returnMs: returnMs,
            slotIdx: pickDoaShowcaseSlot(viewer),
            startScreenX: scr.x,
            startScreenY: scr.y,
            startScreenH: Math.max(36, curProj.spriteH * scr.zoom),
            startFacingLeft: !!curProj.facingLeft,
            doaText: resolvedTemplate,
            giftName: viewer.doaGiftName
          };
        }
      }

      function dequeueNextViewerGiftAction(viewer, nowMs) {
        if (!viewer || viewer.doaVisit || viewer.kabahVisit || viewer.hajarVisit) return;
        if (viewer.pendingDoa) {
          var pd = viewer.pendingDoa;
          viewer.pendingDoa = null;
          if (state.doaMasterEnabled) {
            triggerDoaPaperForViewer(viewer, pd.giftName, nowMs, pd.rule);
            return;
          }
        }
        if (viewer.pendingHajar) {
          var ph = viewer.pendingHajar;
          viewer.pendingHajar = null;
          triggerHajarAswadVisit(viewer, nowMs);
          enqueueGiftSpotlight('hajar', viewer, ph.giftName, (state.hajarStaySec || 3.5) * 1000 + 1200, false);
        } else if (viewer.pendingKabah) {
          var pk = viewer.pendingKabah;
          viewer.pendingKabah = null;
          triggerKabahDoorVisit(viewer, nowMs);
          enqueueGiftSpotlight('kabah', viewer, pk.giftName, (state.kabahStaySec || 4.0) * 1000 + 1600, false);
        }
      }

      function ensureHeartStamps() {
        if (heartStamps) return heartStamps;
        var palette = [
          { fill: '#ef4444', stroke: '#ffffff', gloss: 'rgba(255,255,255,0.52)' },
          { fill: '#f43f5e', stroke: '#ffffff', gloss: 'rgba(255,255,255,0.52)' },
          { fill: '#ec4899', stroke: '#ffffff', gloss: 'rgba(255,255,255,0.52)' }
        ];
        heartStamps = [];
        for (var i = 0; i < palette.length; i++) {
          var size = 28;
          var c = createOffscreenCanvas(size, size);
          var g = c.getContext('2d');
          var cx = size * 0.5;
          var cy = size * 0.52;
          g.save();
          g.beginPath();
          g.moveTo(cx, cy + 8.5);
          g.bezierCurveTo(cx - 12.5, cy + 0.5, cx - 12.0, cy - 10.5, cx - 5.2, cy - 10.5);
          g.bezierCurveTo(cx - 1.6, cy - 10.5, cx, cy - 7.4, cx, cy - 5.2);
          g.bezierCurveTo(cx, cy - 7.4, cx + 1.6, cy - 10.5, cx + 5.2, cy - 10.5);
          g.bezierCurveTo(cx + 12.0, cy - 10.5, cx + 12.5, cy + 0.5, cx, cy + 8.5);
          g.closePath();
          g.fillStyle = palette[i].fill;
          g.fill();
          g.lineWidth = 2.0;
          g.lineJoin = 'round';
          g.strokeStyle = palette[i].stroke;
          g.stroke();

          // Soft glossy highlight on upper-left lobe
          g.beginPath();
          g.ellipse(cx - 4.6, cy - 5.4, 2.3, 1.35, -0.55, 0, Math.PI * 2);
          g.fillStyle = palette[i].gloss;
          g.fill();
          g.restore();
          heartStamps.push(c);
        }
        return heartStamps;
      }

      function spawnFloatingHeartsForViewer(viewer, likeCount, nowMs) {
        if (!viewer) return;
        var count = Math.max(1, Math.min(15, Math.round(likeCount) || 1));
        var proj = computePilgrimProjection(viewer, nowMs);
        var headTopY = proj.footY - proj.bob - proj.spriteH * 0.94;
        var avatarSize = Math.max(22, Math.min(34, 28 * proj.perspScale));
        var baseX = proj.footX;
        var baseY = viewer.isViewer ? (headTopY - avatarSize - 4) : (headTopY - 6);
        var MAX_HEARTS = 120;
        for (var k = 0; k < count; k++) {
          if (state.floatingHearts.length >= MAX_HEARTS) {
            state.floatingHearts.shift();
          }
          state.floatingHearts.push({
            targetId: viewer.id,
            fallbackX: baseX,
            fallbackY: baseY,
            spawnAtMs: nowMs + k * 130,
            durationMs: 1700 + Math.random() * 450,
            risePx: 54 + Math.random() * 24,
            offsetX: (Math.random() - 0.5) * 14,
            driftAmp: 6 + Math.random() * 8,
            driftPhase: Math.random() * Math.PI * 2,
            scale: 0.78 + Math.random() * 0.34,
            variant: (k + Math.floor(Math.random() * 3)) % 3
          });
        }
      }

      function handleViewerLike(data) {
        var d = data || {};
        refreshExistingViewerAvatar(d);

        var name = extractName(d);
        var uid = extractUid(d, name);
        var avatar = extractAvatar(d);
        var rawCount = (d.likeCount !== undefined && d.likeCount !== null)
          ? d.likeCount
          : ((d.count !== undefined && d.count !== null) ? d.count : (d.likes !== undefined ? d.likes : 1));
        var parsedCount = parseInt(rawCount, 10);
        var deltaLikes = (isNaN(parsedCount) || parsedCount < 1) ? 1 : parsedCount;
        var visualHeartCount = Math.min(15, deltaLikes);

        // Always accumulate viewer likes for circular tawaf lane progression
        var tierStat = getViewerTierStat(uid);
        var prevBand = getTierBandForPilgrim(tierStat.isVip, tierStat.likes);
        if (typeof d.userTotalLikes === 'number' && d.userTotalLikes > tierStat.likes) {
          tierStat.likes = Math.round(d.userTotalLikes);
        } else {
          tierStat.likes += deltaLikes;
        }
        var nextBand = getTierBandForPilgrim(tierStat.isVip, tierStat.likes);

        var now = Date.now();
        var viewer = findViewer(uid, name);
        if (viewer) {
          if (avatar) viewer.avatarUrl = avatar;
          if (name) viewer.username = name;
          viewer.isVip = viewer.isVip || tierStat.isVip;
          viewer.totalLikes = Math.max(viewer.totalLikes || 0, tierStat.likes);
          viewer.lastActiveAt = now;
          if (nextBand < prevBand) {
            viewer.highlightUntil = Math.max(viewer.highlightUntil || 0, now + 2600);
          }
        } else {
          var savedGender = getSavedViewerGender(uid);
          var explicitGender = parseExplicitGenderField(d);
          if (explicitGender) saveViewerGenderPref(uid, explicitGender);
          if (state.genderMode === 'comment_only' && !savedGender && !explicitGender) {
            return;
          }
          var frontAngle = Math.PI * (0.18 + Math.random() * 0.64);
          var resolvedGender = pickGenderFromData(d, uid, name, '');
          viewer = createPilgrim({
            id: 'viewer_' + (state.nextJoinId++),
            isViewer: true,
            uid: uid,
            username: name,
            avatarUrl: avatar,
            gender: resolvedGender,
            isVip: tierStat.isVip,
            totalLikes: tierStat.likes,
            lane: 0.16 + Math.random() * 0.68,
            angle: frontAngle,
            baseSpeed: 0.21 + Math.random() * 0.08,
            bubbleText: '',
            bubbleDurationMs: 0,
            highlightMs: 1200
          });
          state.viewers.push(viewer);
          enforceViewerCap();
          updatePilgrimCounterUi(now, true);
        }

        if (state.chkLike) {
          spawnFloatingHeartsForViewer(viewer, visualHeartCount, now);
        }
      }

      function shouldShowGiftSpotlight(forceShow) {
        if (!state.spotlightEnabled) return false;
        if (forceShow) return true;
        if (state.spotlightMode === 'always') return true;
        var totalCrowd = state.bots.length + state.viewers.length;
        return totalCrowd >= (state.spotlightMinCrowd || 20);
      }

      function setSpotlightAvatarDom(avatarEl, avatarUrl, username) {
        if (!avatarEl) return;
        var nameStr = String(username || 'J').trim() || 'J';
        var initial = nameStr.charAt(0).toUpperCase();
        avatarEl.innerHTML = '';
        var cleanUrl = sanitizeAvatarUrl(avatarUrl);
        if (!cleanUrl) {
          avatarEl.textContent = initial;
          return;
        }
        var img = document.createElement('img');
        img.alt = nameStr;
        try { img.referrerPolicy = 'no-referrer'; } catch (e) {}
        var triedProxy = false;
        img.onerror = function () {
          if (!triedProxy && !/^data:|^blob:/i.test(cleanUrl) && cleanUrl.indexOf('/api/proxy-image') === -1) {
            triedProxy = true;
            img.src = getServerHost() + '/api/proxy-image?url=' + encodeURIComponent(cleanUrl);
          } else {
            avatarEl.innerHTML = '';
            avatarEl.textContent = initial;
          }
        };
        img.src = cleanUrl;
        avatarEl.appendChild(img);
      }

      function clearGiftSpotlight() {
        clearTimeout(spotlightTimer);
        clearTimeout(spotlightFadeTimer);
        state.spotlightQueue = [];
        state.activeSpotlight = null;
        var overlay = document.getElementById('giftSpotlightOverlay');
        if (overlay) overlay.classList.remove('show');
      }

      function computeSpotlightTargetScreen() {
        var active = state.activeSpotlight;
        if (!active) return null;

        var zoom = state.cameraZoom || 1.0;
        var focusX = state.width * 0.50;
        var focusY = state.height * 0.48;
        var worldX = state.width * (active.kind === 'kabah' ? 0.62 : 0.40);
        var worldY = state.height * (active.kind === 'kabah' ? 0.44 : 0.48);

        // Anchor strictly above the base mini-animation spot (Ka'bah Door / Hajar Aswad stage)
        if (active.kind === 'kabah' && doorGeom) {
          worldX = (doorGeom.tl.x + doorGeom.tr.x) * 0.5;
          worldY = Math.min(doorGeom.tl.y, doorGeom.tr.y) - 4;
        } else if (active.kind === 'hajar') {
          var hStage = getHajarStageRect();
          if (hStage) {
            worldX = hStage.x + hStage.w * 0.5;
            worldY = hStage.y + hStage.h * 0.08;
          }
        }

        var sx = focusX + state.cameraPanX + (worldX - focusX) * zoom;
        var sy = focusY + state.cameraPanY + (worldY - focusY) * zoom;
        return {
          x: Math.max(24, Math.min(state.width - 24, sx)),
          y: Math.max(110, Math.min(state.height - 40, sy))
        };
      }

      function updateSpotlightCloudPosition() {
        var active = state.activeSpotlight;
        if (!active) return;
        var cardEl = document.getElementById('spotlightCard');
        var dot1 = document.getElementById('dreamBubble1');
        var dot2 = document.getElementById('dreamBubble2');
        var dot3 = document.getElementById('dreamBubble3');
        if (!cardEl) return;

        var target = computeSpotlightTargetScreen();
        if (!target) return;

        var isKabah = active.kind === 'kabah';
        var cloudW = isKabah ? 177 : 238;
        var cloudTotalH = isKabah ? 236 : 178;
        var halfW = cloudW * 0.5;

        // Place compact dream cloud right above the base mini-animation while keeping inside stage bounds
        var cloudCenterX = Math.max(halfW + 10, Math.min(state.width - halfW - 10, target.x));
        var desiredTop = target.y - cloudTotalH - 36;
        var cloudTop = Math.max(54, Math.min(state.height - cloudTotalH - 64, desiredTop));
        var cloudBottomY = cloudTop + cloudTotalH - 10;

        cardEl.style.left = Math.round(cloudCenterX) + 'px';
        cardEl.style.top = Math.round(cloudTop) + 'px';

        // Curve 3 trailing dream bubbles smoothly from cloud bottom straight down to base mini-animation
        var startX = cloudCenterX + (target.x - cloudCenterX) * 0.22;
        var startY = cloudBottomY + 4;
        var endX = target.x;
        var endY = Math.max(startY + 24, target.y - 4);
        var ctrlX = (startX + endX) * 0.5 + (endX >= startX ? 8 : -8);
        var ctrlY = (startY + endY) * 0.5;

        var dots = [
          { el: dot1, t: 0.22 },
          { el: dot2, t: 0.56 },
          { el: dot3, t: 0.86 }
        ];
        for (var d = 0; d < dots.length; d++) {
          var item = dots[d];
          if (!item.el) continue;
          var t = item.t;
          var omt = 1 - t;
          var bx = omt * omt * startX + 2 * omt * t * ctrlX + t * t * endX;
          var by = omt * omt * startY + 2 * omt * t * ctrlY + t * t * endY;
          item.el.style.left = Math.round(bx) + 'px';
          item.el.style.top = Math.round(by) + 'px';
        }
      }

      function pumpGiftSpotlight() {
        if (state.activeSpotlight || state.spotlightQueue.length === 0) return;
        var next = state.spotlightQueue.shift();
        state.activeSpotlight = next;

        var overlay = document.getElementById('giftSpotlightOverlay');
        var titleEl = document.getElementById('spotlightTitle');
        var subEl = document.getElementById('spotlightSub');
        var avatarEl = document.getElementById('spotlightAvatar');
        var frameEl = document.getElementById('spotlightFrame');
        var gifEl = document.getElementById('spotlightGif');
        var portraitSvg = document.getElementById('dreamCloudPortraitSvg');
        var landscapeSvg = document.getElementById('dreamCloudLandscapeSvg');

        if (titleEl) titleEl.textContent = next.title;
        if (subEl) subEl.textContent = next.subtitle;
        setSpotlightAvatarDom(avatarEl, next.avatarUrl, next.username);

        var isKabah = next.kind === 'kabah';
        if (frameEl) {
          frameEl.classList.remove('mode-kabah', 'mode-hajar');
          frameEl.classList.add(isKabah ? 'mode-kabah' : 'mode-hajar');
        }
        if (portraitSvg) portraitSvg.style.display = isKabah ? 'block' : 'none';
        if (landscapeSvg) landscapeSvg.style.display = isKabah ? 'none' : 'block';

        if (gifEl) {
          // Reset animated GIF cleanly to frame 0 without breaking local asset paths
          if (gifEl.removeAttribute) gifEl.removeAttribute('src');
          gifEl.src = next.gifSrc;
        }
        updateSpotlightCloudPosition(null);
        if (overlay) {
          overlay.classList.add('show');
        }

        clearTimeout(spotlightTimer);
        clearTimeout(spotlightFadeTimer);
        spotlightTimer = setTimeout(function () {
          if (overlay) overlay.classList.remove('show');
          spotlightFadeTimer = setTimeout(function () {
            state.activeSpotlight = null;
            pumpGiftSpotlight();
          }, 320);
        }, next.durationMs);
      }

      function enqueueGiftSpotlight(kind, viewer, giftName, durationMs, forceShow) {
        if (!viewer || !shouldShowGiftSpotlight(forceShow)) return;
        var donorName = String(viewer.username || 'Jamaah').trim() || 'Jamaah';
        var isFemale = viewer.gender === 'female';
        var gifSrc = kind === 'kabah'
          ? (isFemale ? './img/wanita_masuk_kabah.gif' : './img/pria_masuk_kabah.gif')
          : (isFemale ? './img/wanita_cium_aswat.gif' : './img/pria_cium_aswat.gif');
        var title = kind === 'kabah'
          ? (donorName + ' Memasuki Kabah')
          : (donorName + ' Mencium Hajar Aswad');
        var subtitle = '★ Jamaah Mabrur';

        if (state.spotlightQueue.length >= 6) {
          state.spotlightQueue.shift();
        }
        state.spotlightQueue.push({
          kind: kind,
          viewerId: viewer.id || '',
          username: donorName,
          avatarUrl: viewer.avatarUrl || '',
          gifSrc: gifSrc,
          title: title,
          subtitle: subtitle,
          durationMs: Math.max(2500, Math.min(8000, Math.round(durationMs || 4800)))
        });
        pumpGiftSpotlight();
      }

      function handleViewerGift(data) {
        var d = data || {};
        var giftName = extractGiftName(d);
        var name = extractName(d);
        var uid = extractUid(d, name);
        refreshExistingViewerAvatar(d);

        // Every gift sender immediately becomes VIP (inner VIP ring + VIP avatar frame & badge)
        var now = Date.now();
        var viewer = ensureOrCreateGiftViewer(d);

        var matchedDoaRule = findMatchingDoaRule(giftName);
        var wantDoa = !!matchedDoaRule;
        var wantHajar = state.hajarGiftEnabled && matchesGiftFilter(state.hajarGiftMode, state.hajarGiftName, giftName);
        var wantKabah = state.kabahGiftEnabled && matchesGiftFilter(state.kabahGiftMode, state.kabahGiftName, giftName);
        if (!wantKabah && !wantDoa && !wantHajar) return;

        var dedupKey = uid + '|' + normalizeGiftToken(giftName || 'gift');
        if (isDuplicateEvent('gift_anim', dedupKey)) return;

        // If any trigger matched a specific gift name, do not let another trigger's wildcard ("all") hijack it
        var doaSpecific = wantDoa && matchedDoaRule.mode !== 'all';
        var hajarSpecific = wantHajar && state.hajarGiftMode !== 'all';
        var kabahSpecific = wantKabah && state.kabahGiftMode !== 'all';
        var hasAnySpecific = doaSpecific || hajarSpecific || kabahSpecific;

        var runDoa = wantDoa && (!hasAnySpecific || doaSpecific);
        var runHajar = wantHajar && (!hasAnySpecific || hajarSpecific);
        var runKabah = wantKabah && (!hasAnySpecific || kabahSpecific);

        // Priority order matches settings panel: 1. Pegang Kertas Doa -> 2. Cium Hajar Aswad -> 3. Masuk Ka'bah
        // Never silently drop animations: if viewer is busy, queue the next action seamlessly
        if (runDoa) {
          triggerDoaPaperForViewer(viewer, giftName, now, matchedDoaRule);
        }
        if (runHajar) {
          if (!viewer.doaVisit && !viewer.kabahVisit && !viewer.hajarVisit) {
            triggerHajarAswadVisit(viewer, now);
            enqueueGiftSpotlight('hajar', viewer, giftName, (state.hajarStaySec || 3.5) * 1000 + 1200, false);
          } else {
            viewer.pendingHajar = { giftName: giftName };
          }
        }
        if (runKabah) {
          if (!viewer.doaVisit && !viewer.kabahVisit && !viewer.hajarVisit) {
            triggerKabahDoorVisit(viewer, now);
            enqueueGiftSpotlight('kabah', viewer, giftName, (state.kabahStaySec || 4.0) * 1000 + 1600, false);
          } else {
            viewer.pendingKabah = { giftName: giftName };
          }
        }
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
        }
      }

      window.triggerSocketEvent = function (type, rawData) {
        try {
          var parsed = (typeof rawData === 'string') ? JSON.parse(rawData) : rawData;
          handleIncomingLiveEvent(type, parsed);
        } catch (err) {}
      };

      var socketRetryTimer = null;
      var socketFallbackInjected = false;

      function connectSocket(roomName, retryAttempt) {
        var attempt = retryAttempt || 0;
        clearTimeout(socketRetryTimer);
        currentRoom = String(roomName || '').replace(/^@/, '').trim();
        var connDot = document.getElementById('connDot');
        if (socket) {
          try { socket.disconnect(); } catch (e) {}
          socket = null;
        }
        if (connDot) connDot.classList.remove('online');
        if (!currentRoom) return;

        var SERVER_HOST = getServerHost();

        if (typeof io !== 'function') {
          // If CDN socket.io is still loading or blocked on mobile network, inject server fallback & retry
          if (!socketFallbackInjected && attempt >= 2 && document && document.head) {
            socketFallbackInjected = true;
            try {
              var sEl = document.createElement('script');
              sEl.src = SERVER_HOST.replace(/\/+$/, '') + '/socket.io/socket.io.js';
              sEl.async = true;
              document.head.appendChild(sEl);
            } catch (e) {}
          }
          if (attempt < 25) {
            socketRetryTimer = setTimeout(function () {
              connectSocket(currentRoom, attempt + 1);
            }, 400);
          }
          return;
        }

        try {
          socket = io(SERVER_HOST, {
            query: { room: currentRoom },
            transports: ['websocket', 'polling'],
            reconnection: true
          });
          window.socket = socket;

          socket.on('connect', function () {
            if (connDot) connDot.classList.add('online');
            if (currentRoom) {
              socket.emit('connect-tiktok', { username: currentRoom, room: currentRoom });
            }
          });
          socket.on('disconnect', function () {
            if (connDot) connDot.classList.remove('online');
          });
          socket.on('viewer-join', function (d) { handleIncomingLiveEvent('viewer-join', d); });
          socket.on('member', function (d) { handleIncomingLiveEvent('member', d); });
          socket.on('join', function (d) { handleIncomingLiveEvent('join', d); });
          socket.on('chat', function (d) { handleIncomingLiveEvent('chat', d); });
          socket.on('like', function (d) { handleIncomingLiveEvent('like', d); });
          socket.on('gift', function (d) { handleIncomingLiveEvent('gift', d); });
        } catch (err) {}
      }

      function easeInOutQuad(t) {
        var c = Math.max(0, Math.min(1, t));
        return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
      }

      function computePilgrimProjection(p, nowMs) {
        var r = state.coverRect;
        var cx = r.dx + KABAH_CENTER_X_NORM * r.dw;
        var cy = r.dy + KABAH_CENTER_Y_NORM * r.dh;

        var rx = (0.315 + p.lane * 0.165) * r.dw;
        var sinA = Math.sin(p.angle);
        var cosA = Math.cos(p.angle);

        // Asymmetric vertical radii match the 35-degree front-elevated 3D camera angle
        var ry = sinA < 0
          ? (0.048 + p.lane * 0.068) * r.dh
          : (0.105 + p.lane * 0.255) * r.dh;

        var footX = cx + rx * cosA;
        var footY = cy + ry * sinA;
        var vx = sinA;
        var visitAlpha = 1;
        var visitScale = 1;
        var isInsideKabah = false;
        var isDoorInteraction = false;
        var isKissingHajar = false;

        if (p.kabahVisit && doorGeom) {
          var v = p.kabahVisit;
          var threshX = doorGeom.threshold.x;
          var threshY = doorGeom.threshold.y;
          var portalX = doorGeom.portalFloor.x;
          var portalY = doorGeom.portalFloor.y;
          var elapsed = nowMs - v.stageStartMs;

          if (v.stage === 'to_door') {
            var t1 = easeInOutQuad(elapsed / v.toDoorDurationMs);
            footX = v.startX + (threshX - v.startX) * t1;
            footY = v.startY + (threshY - v.startY) * t1;
            vx = threshX - v.startX;
            if (elapsed >= v.toDoorDurationMs) {
              v.stage = 'entering';
              v.stageStartMs = nowMs;
            }
          } else if (v.stage === 'entering') {
            var t2 = easeInOutQuad(elapsed / v.enterDurationMs);
            footX = threshX + (portalX - threshX) * t2;
            footY = threshY + (portalY - threshY) * t2;
            vx = portalX - threshX;
            visitAlpha = Math.max(0, 1 - t2);
            visitScale = 1 - 0.18 * t2;
            isDoorInteraction = true;
            if (elapsed >= v.enterDurationMs) {
              v.stage = 'inside';
              v.stageStartMs = nowMs;
              isInsideKabah = true;
            }
          } else if (v.stage === 'inside') {
            footX = portalX;
            footY = portalY;
            visitAlpha = 0;
            isInsideKabah = true;
            isDoorInteraction = true;
            if (elapsed >= v.stayDurationMs) {
              v.stage = 'exiting';
              v.stageStartMs = nowMs;
              isInsideKabah = false;
            }
          } else if (v.stage === 'exiting') {
            var t4 = easeInOutQuad(elapsed / v.exitDurationMs);
            footX = portalX + (threshX - portalX) * t4;
            footY = portalY + (threshY - portalY) * t4;
            vx = threshX - portalX;
            visitAlpha = Math.min(1, t4);
            visitScale = 0.82 + 0.18 * t4;
            isDoorInteraction = true;
            if (elapsed >= v.exitDurationMs) {
              v.stage = 'returning';
              v.stageStartMs = nowMs;
              p.angle = v.returnAngle;
            }
          } else if (v.stage === 'returning') {
            var targetOrb = computeOrbitCoords(p.angle, p.lane);
            var t5 = easeInOutQuad(elapsed / v.returnDurationMs);
            footX = threshX + (targetOrb.x - threshX) * t5;
            footY = threshY + (targetOrb.y - threshY) * t5;
            vx = targetOrb.x - threshX;
            if (elapsed >= v.returnDurationMs) {
              p.kabahVisit = null;
              dequeueNextViewerGiftAction(p, nowMs);
            }
          }
        } else if (p.hajarVisit && hajarGeom) {
          var hv = p.hajarVisit;
          var hStage = getHajarStageRect();
          if (hStage) {
            var kissX = hStage.charFootX;
            var kissY = hStage.charFootY;
            var hElapsed = nowMs - hv.stageStartMs;

            if (hv.stage === 'to_stone') {
              var ht1 = easeInOutQuad(hElapsed / hv.toStoneDurationMs);
              if (hv.arcLeftCorner) {
                var omt = 1 - ht1;
                var cX = hajarGeom.ctrlLeftCorner.x;
                var cY = hajarGeom.ctrlLeftCorner.y;
                footX = omt * omt * hv.startX + 2 * omt * ht1 * cX + ht1 * ht1 * kissX;
                footY = omt * omt * hv.startY + 2 * omt * ht1 * cY + ht1 * ht1 * kissY;
                vx = 2 * omt * (cX - hv.startX) + 2 * ht1 * (kissX - cX);
              } else {
                footX = hv.startX + (kissX - hv.startX) * ht1;
                footY = hv.startY + (kissY - hv.startY) * ht1;
                vx = kissX - hv.startX;
              }
              if (hElapsed >= hv.toStoneDurationMs) {
                hv.stage = 'kissing';
                hv.stageStartMs = nowMs;
                isKissingHajar = true;
              }
            } else if (hv.stage === 'kissing') {
              footX = kissX;
              footY = kissY;
              vx = 1; // Always face right toward Hajar Aswad
              isDoorInteraction = true;
              isKissingHajar = true;
              if (hElapsed >= hv.kissDurationMs) {
                hv.stage = 'returning';
                hv.stageStartMs = nowMs;
                isKissingHajar = false;
                p.angle = hv.returnAngle;
              }
            } else if (hv.stage === 'returning') {
              var targetHOrb = computeOrbitCoords(p.angle, p.lane);
              var ht5 = easeInOutQuad(hElapsed / hv.returnDurationMs);
              footX = kissX + (targetHOrb.x - kissX) * ht5;
              footY = kissY + (targetHOrb.y - kissY) * ht5;
              vx = targetHOrb.x - kissX;
              if (hElapsed >= hv.returnDurationMs) {
                p.hajarVisit = null;
                dequeueNextViewerGiftAction(p, nowMs);
              }
            }
          }
        }

        // 3D perspective depth scaling: smaller behind Ka'bah, larger in front courtyard
        var depthT = isDoorInteraction ? 0.56 : ((sinA + 1) * 0.5); // 0 = back, 1 = front
        var perspScale = (0.68 + depthT * 0.44 + p.lane * depthT * 0.10) * state.charScaleMult * p.scaleVar * visitScale;

        // Counterclockwise tangent vx: for decreasing angle, dx/dt = +rx * sin(angle)
        // Front (sinA > 0): moves left->right (+X); Back (sinA < 0): moves right->left (-X)
        if (vx < -0.025) p.facingLeft = true;
        else if (vx > 0.025) p.facingLeft = false;

        // Subtle width compression when rounding the left/right ends of the Ka'bah
        var turnScaleX = (p.kabahVisit || p.hajarVisit) ? 0.94 : (0.80 + 0.20 * Math.min(1, Math.abs(sinA) / 0.22));

        var gifPack = p.gender === 'female' ? femaleGifPack : maleGifPack;
        var usingGif = !!(gifPack && gifPack.frames.length > 0);
        var spriteHeight = 64 * perspScale;
        var spriteWidth = usingGif ? spriteHeight * (96 / 152) : spriteHeight;

        var kissPackForP = p.gender === 'female' ? femaleKissGifPack : maleKissGifPack;
        var isUsingKissAsset = !!(isKissingHajar && kissPackForP && kissPackForP.frames.length > 0);

        var doaPackForP = p.gender === 'female' ? femaleDoaGifPack : maleDoaGifPack;
        var isDoaShowcase = !!(p.doaVisit && doaPackForP && doaPackForP.frames && doaPackForP.frames.length > 0 && !isInsideKabah && !isKissingHajar);

        // Animated GIFs already include real walking stride; fallback bob only before GIF finishes decoding
        var bob = (usingGif || isKissingHajar) ? 0 : (Math.abs(Math.sin(p.phase)) * 3.0 * perspScale);
        var sway = usingGif ? 0 : (Math.cos(p.phase) * 0.032);

        return {
          p: p,
          footX: footX,
          footY: footY,
          vx: vx,
          facingLeft: p.facingLeft,
          turnScaleX: turnScaleX,
          perspScale: perspScale,
          spriteW: spriteWidth,
          spriteH: spriteHeight,
          bob: bob,
          sway: sway,
          visitAlpha: visitAlpha,
          isInsideKabah: isInsideKabah,
          isKissingHajar: isKissingHajar,
          isUsingKissAsset: isUsingKissAsset,
          isDoaShowcase: isDoaShowcase,
          isDoorInteraction: isDoorInteraction,
          isHoldingDoa: nowMs < (p.doaUntil || 0) && !isInsideKabah && !isDoaShowcase && visitAlpha > 0.25,
          isHighlight: nowMs < p.highlightUntil,
          hasBubble: !!(p.bubbleLayout && nowMs < p.bubbleUntil) && !isInsideKabah
        };
      }

      function drawRoundedRectPath(c, x, y, w, h, r) {
        var rad = Math.min(r, w * 0.5, h * 0.5);
        c.beginPath();
        c.moveTo(x + rad, y);
        c.lineTo(x + w - rad, y);
        c.quadraticCurveTo(x + w, y, x + w, y + rad);
        c.lineTo(x + w, y + h - rad);
        c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
        c.lineTo(x + rad, y + h);
        c.quadraticCurveTo(x, y + h, x, y + h - rad);
        c.lineTo(x, y + rad);
        c.quadraticCurveTo(x, y, x + rad, y);
        c.closePath();
      }

      function getCurrentGifFrame(pack, nowMs, animOffsetMs) {
        if (!pack || !pack.frames || pack.frames.length === 0) return null;
        var total = pack.totalDurationMs || 1000;
        var t = (nowMs * Math.max(0.5, state.walkSpeedMult) + animOffsetMs) % total;
        var cum = pack.cumDelays;
        var lo = 0;
        var hi = cum.length - 1;
        while (lo < hi) {
          var mid = (lo + hi) >> 1;
          if (t < cum[mid]) hi = mid;
          else lo = mid + 1;
        }
        return pack.frames[lo] || pack.frames[0];
      }

      function drawHeldDoaMiniPaper(item, nowMs) {
        var s = item.perspScale;
        var dir = item.facingLeft ? -1 : 1;
        var handWaveY = Math.sin(nowMs * 0.007 + item.p.phase) * 2.2 * s;
        var hx = item.footX + dir * item.spriteW * 0.34;
        var hy = item.footY - item.bob - item.spriteH * 0.50 + handWaveY;
        var pw = 16 * s;
        var ph = 20 * s;

        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(dir * 0.14);

        // Soft glowing highlight behind white prayer paper
        ctx.fillStyle = 'rgba(254, 240, 138, 0.38)';
        drawRoundedRectPath(ctx, -pw * 0.5 - 2.5 * s, -ph * 0.5 - 2.5 * s, pw + 5 * s, ph + 5 * s, 3 * s);
        ctx.fill();

        // Crisp white paper sheet held by character
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = Math.max(1, 1.3 * s);
        drawRoundedRectPath(ctx, -pw * 0.5, -ph * 0.5, pw, ph, 2.2 * s);
        ctx.fill();
        ctx.stroke();

        // Mini gold & ink lines on the held paper
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-pw * 0.34, -ph * 0.34, pw * 0.68, Math.max(1.2, 1.8 * s));
        ctx.fillStyle = '#334155';
        ctx.fillRect(-pw * 0.34, -ph * 0.10, pw * 0.68, Math.max(1, 1.4 * s));
        ctx.fillRect(-pw * 0.34, ph * 0.08, pw * 0.60, Math.max(1, 1.4 * s));
        ctx.fillRect(-pw * 0.34, ph * 0.25, pw * 0.52, Math.max(1, 1.4 * s));

        // Hand gripping lower corner of paper
        ctx.fillStyle = '#eab676';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = Math.max(0.8, 0.9 * s);
        ctx.beginPath();
        ctx.arc(-dir * pw * 0.28, ph * 0.26, 2.8 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      }

      function drawPilgrimSprite(item, nowMs, crowdLite) {
        var p = item.p;
        if (item.isInsideKabah || item.isUsingKissAsset || item.isDoaShowcase || item.visitAlpha <= 0.02) return;

        var gifPack = p.gender === 'female' ? femaleGifPack : maleGifPack;
        var gifFrame = getCurrentGifFrame(gifPack, nowMs, p.animOffsetMs);

        // GIF assets walk naturally to the RIGHT (+X): flip horizontally when walking LEFT (facingLeft)
        var shouldFlip;
        if (gifFrame) {
          shouldFlip = !!item.facingLeft;
        } else {
          shouldFlip = p.gender === 'female' ? !item.facingLeft : !!item.facingLeft;
        }

        // Ultra-fast GPU path for large crowds (>120 pilgrims): single drawImage blit without save/restore/shadow
        if (
          crowdLite &&
          gifFrame &&
          !shouldFlip &&
          !item.isHighlight &&
          !item.isHoldingDoa &&
          item.visitAlpha >= 0.999 &&
          !item.sway &&
          Math.abs(item.turnScaleX - 1) < 0.02
        ) {
          ctx.drawImage(
            gifFrame,
            item.footX - item.spriteW * 0.5,
            item.footY - item.bob - item.spriteH * 0.95,
            item.spriteW,
            item.spriteH
          );
          return;
        }

        ctx.save();
        if (item.visitAlpha < 0.999) {
          ctx.globalAlpha = item.visitAlpha;
        }

        // Subtle elliptical ground contact shadow (skipped in Crowd LOD mode unless highlighted)
        if (!crowdLite || item.isHighlight) {
          ctx.fillStyle = item.isHighlight ? 'rgba(217, 119, 6, 0.36)' : 'rgba(15, 23, 42, 0.22)';
          ctx.beginPath();
          ctx.ellipse(
            item.footX,
            item.footY + 1,
            item.spriteW * 0.30,
            item.spriteW * 0.10,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();

          if (item.isHighlight) {
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
        }

        ctx.save();
        ctx.translate(item.footX, item.footY - item.bob);
        ctx.scale((shouldFlip ? -1 : 1) * item.turnScaleX, 1);
        if (item.sway) ctx.rotate(item.sway);

        if (gifFrame) {
          ctx.drawImage(
            gifFrame,
            -item.spriteW * 0.5,
            -item.spriteH * 0.95,
            item.spriteW,
            item.spriteH
          );
        } else {
          var img = p.gender === 'female' ? femaleImg : maleImg;
          var ready = p.gender === 'female' ? femaleReady : maleReady;
          if (ready) {
            ctx.drawImage(
              img,
              -item.spriteW * 0.5,
              -item.spriteH * 0.94,
              item.spriteW,
              item.spriteH
            );
          } else {
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1.5;
            drawRoundedRectPath(ctx, -10 * item.perspScale, -42 * item.perspScale, 20 * item.perspScale, 34 * item.perspScale, 7);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#f1c27d';
            ctx.beginPath();
            ctx.arc(0, -49 * item.perspScale, 8 * item.perspScale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
        ctx.restore();

        if (item.isHoldingDoa) {
          drawHeldDoaMiniPaper(item, nowMs);
        }

        ctx.restore();
      }

      function formatDoaTextForViewer(templateStr, viewerName) {
        var tpl = String(templateStr || DEFAULT_DOA_TEXT).trim() || DEFAULT_DOA_TEXT;
        var donor = String(viewerName || 'Jamaah').replace(/\s+/g, ' ').trim() || 'Jamaah';
        if (/\{nama\}|\{name\}/i.test(tpl)) {
          return tpl.replace(/\{nama\}|\{name\}/gi, donor);
        }
        return tpl;
      }

      function wrapDoaTextLines(c, text, maxW) {
        var words = String(text || DEFAULT_DOA_TEXT).replace(/\s+/g, ' ').trim().split(' ');
        var lines = [];
        var line = '';
        for (var i = 0; i < words.length; i++) {
          var test = line ? (line + ' ' + words[i]) : words[i];
          if (c.measureText(test).width > maxW && line) {
            lines.push(line);
            line = words[i];
          } else {
            line = test;
          }
        }
        if (line) lines.push(line);
        return lines.slice(0, 6);
      }

      function ensureDoaPaperStamp(textStr) {
        var clean = String(textStr || DEFAULT_DOA_TEXT).trim() || DEFAULT_DOA_TEXT;
        var key = clean + '|' + state.dpr.toFixed(2);
        var cached = doaPaperStampCache.get(key);
        if (cached) return cached;

        var w = 192;
        var tmp = createOffscreenCanvas(w, 40);
        var tctx = tmp.getContext('2d');
        tctx.font = '700 10px "Segoe UI", Roboto, sans-serif';
        var lines = wrapDoaTextLines(tctx, clean, w - 26);
        var lineH = 13;
        var h = 24 + lines.length * lineH + 10;

        var dpr = Math.max(1, state.dpr || 1);
        var stampCanvas = createOffscreenCanvas(w * dpr, h * dpr);
        var pctx = stampCanvas.getContext('2d');
        pctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // Soft paper drop shadow
        pctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
        drawRoundedRectPath(pctx, 2, 3, w - 4, h - 4, 8);
        pctx.fill();

        // Pure crisp white prayer paper sheet
        pctx.fillStyle = '#ffffff';
        pctx.strokeStyle = '#d97706';
        pctx.lineWidth = 1.6;
        drawRoundedRectPath(pctx, 1, 1, w - 4, h - 5, 8);
        pctx.fill();
        pctx.stroke();

        // Corner fold triangle top-right for authentic paper look
        pctx.fillStyle = '#fef3c7';
        pctx.beginPath();
        pctx.moveTo(w - 16, 1);
        pctx.lineTo(w - 3, 14);
        pctx.lineTo(w - 16, 14);
        pctx.closePath();
        pctx.fill();
        pctx.strokeStyle = '#d97706';
        pctx.lineWidth = 1;
        pctx.stroke();

        // Top gold banner line: "✦ HARAPAN ✦"
        pctx.fillStyle = '#b45309';
        pctx.font = '800 9px "Segoe UI", Roboto, sans-serif';
        pctx.textAlign = 'center';
        pctx.textBaseline = 'middle';
        pctx.fillText('✦ HARAPAN ✦', (w - 4) * 0.5, 11);

        pctx.strokeStyle = 'rgba(217, 119, 6, 0.35)';
        pctx.lineWidth = 1;
        pctx.beginPath();
        pctx.moveTo(14, 18);
        pctx.lineTo(w - 18, 18);
        pctx.stroke();

        // Clean readable Doa text on white paper
        pctx.fillStyle = '#0f172a';
        pctx.font = '700 10px "Segoe UI", Roboto, sans-serif';
        pctx.textAlign = 'center';
        pctx.textBaseline = 'middle';
        var startY = 26 + lineH * 0.45;
        for (var j = 0; j < lines.length; j++) {
          pctx.fillText(lines[j], (w - 4) * 0.5, startY + j * lineH);
        }

        var entry = { canvas: stampCanvas, w: w, h: h };
        if (doaPaperStampCache.size >= 24) {
          var oldestKey = doaPaperStampCache.keys().next().value;
          if (oldestKey !== undefined) doaPaperStampCache.delete(oldestKey);
        }
        doaPaperStampCache.set(key, entry);
        return entry;
      }

      function drawKabahDoor(openProgress, nowMs, insideViewers) {
        if (!doorGeom || openProgress <= 0.005) return;
        var bl = doorGeom.bl;
        var br = doorGeom.br;
        var tr = doorGeom.tr;
        var tl = doorGeom.tl;

        ctx.save();
        ctx.globalAlpha = Math.min(1, openProgress * 1.4);

        // Glowing golden outer frame halo around Ka'bah door when active
        var pulse = 0.65 + 0.35 * Math.sin(nowMs * 0.006);
        ctx.strokeStyle = 'rgba(253, 224, 71, ' + (0.45 + 0.35 * pulse).toFixed(2) + ')';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(bl.x, bl.y);
        ctx.lineTo(tl.x, tl.y);
        ctx.lineTo(tr.x, tr.y);
        ctx.lineTo(br.x, br.y);
        ctx.closePath();
        ctx.stroke();

        // Sanctuary warm golden interior glow when doors swing open
        var grad = ctx.createLinearGradient(tl.x, tl.y, br.x, br.y);
        grad.addColorStop(0, '#451a03');
        grad.addColorStop(0.5, '#f59e0b');
        grad.addColorStop(1, '#fef08a');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(bl.x, bl.y);
        ctx.lineTo(tl.x, tl.y);
        ctx.lineTo(tr.x, tr.y);
        ctx.lineTo(br.x, br.y);
        ctx.closePath();
        ctx.fill();

        // Swinging double gilded door leaves (Bab al-Ka'bah)
        var leafRatio = Math.max(0.10, 0.50 * (1 - openProgress * 0.78));
        // Left leaf
        var mlTopX = tl.x + (tr.x - tl.x) * leafRatio;
        var mlTopY = tl.y + (tr.y - tl.y) * leafRatio;
        var mlBotX = bl.x + (br.x - bl.x) * leafRatio;
        var mlBotY = bl.y + (br.y - bl.y) * leafRatio;
        ctx.fillStyle = '#ca8a04';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(bl.x, bl.y);
        ctx.lineTo(tl.x, tl.y);
        ctx.lineTo(mlTopX, mlTopY);
        ctx.lineTo(mlBotX, mlBotY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Right leaf
        var mrTopX = tr.x - (tr.x - tl.x) * leafRatio;
        var mrTopY = tr.y - (tr.y - tl.y) * leafRatio;
        var mrBotX = br.x - (br.x - bl.x) * leafRatio;
        var mrBotY = br.y - (br.y - bl.y) * leafRatio;
        ctx.fillStyle = '#a16207';
        ctx.beginPath();
        ctx.moveTo(br.x, br.y);
        ctx.lineTo(tr.x, tr.y);
        ctx.lineTo(mrTopX, mrTopY);
        ctx.lineTo(mrBotX, mrBotY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Ornate gilded lintel border around door portal
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(bl.x, bl.y);
        ctx.lineTo(tl.x, tl.y);
        ctx.lineTo(tr.x, tr.y);
        ctx.lineTo(br.x, br.y);
        ctx.stroke();

        // Show badge + avatar(s) of pilgrim(s) currently praying inside Ka'bah
        if (insideViewers && insideViewers.length > 0) {
          var badgeX = (tl.x + tr.x) * 0.5;
          var badgeY = Math.min(tl.y, tr.y) - 18;
          var topVisitor = insideViewers[0];
          var avStamp = getAvatarStamp(topVisitor.avatarUrl, topVisitor.username);
          ctx.drawImage(avStamp, badgeX - 13, badgeY - 22, 26, 26);

          var labelTxt = '🕌 ' + (topVisitor.username || 'Jamaah').slice(0, 12);
          ctx.font = '800 9px "Segoe UI", Roboto, sans-serif';
          var tw = Math.min(118, ctx.measureText(labelTxt).width + 14);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 1.2;
          drawRoundedRectPath(ctx, badgeX - tw * 0.5, badgeY + 4, tw, 16, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fef3c7';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(labelTxt, badgeX, badgeY + 12.5);
        }

        ctx.restore();
      }

      function getKissGifFrame(pack, elapsedMs) {
        if (!pack || !pack.frames || pack.frames.length === 0) return null;
        var total = pack.totalDurationMs || 1000;
        var t = Math.max(0, elapsedMs) % total;
        var cum = pack.cumDelays;
        var lo = 0;
        var hi = cum.length - 1;
        while (lo < hi) {
          var mid = (lo + hi) >> 1;
          if (t < cum[mid]) hi = mid;
          else lo = mid + 1;
        }
        return pack.frames[lo] || pack.frames[0];
      }

      function drawHajarAswadStage(glowProgress, nowMs, kissingViewers) {
        var box = getHajarStageRect();
        if (!box) return;

        var activeViewer = (kissingViewers && kissingViewers.length > 0) ? kissingViewers[0] : null;
        var activePack = activeViewer
          ? (activeViewer.gender === 'female' ? femaleKissGifPack : maleKissGifPack)
          : null;
        var activeFrame = (activeViewer && activePack && activePack.frames.length > 0 && activeViewer.hajarVisit)
          ? getKissGifFrame(activePack, nowMs - activeViewer.hajarVisit.stageStartMs)
          : null;

        ctx.save();
        // Ground shadow beneath fixed Hajar Aswad pedestal
        ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
        ctx.beginPath();
        ctx.ellipse(box.stoneX, box.stoneY + 1, box.w * 0.16, box.w * 0.055, 0, 0, Math.PI * 2);
        ctx.fill();

        if (activeFrame) {
          // Golden highlight ring beneath the donor pilgrim while kissing Hajar Aswad
          ctx.fillStyle = 'rgba(217, 119, 6, 0.34)';
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(box.charFootX, box.charFootY + 1, box.w * 0.17, box.w * 0.058, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.drawImage(activeFrame, box.x, box.y, box.w, box.h);
        } else if (hajarIdleCanvas) {
          // Fixed idle Hajar Aswad from the asset ONLY (character hidden until gift triggers!)
          ctx.drawImage(hajarIdleCanvas, box.x, box.y, box.w, box.h);
        }

        // Subtle golden label above pedestal while kissing
        if (activeViewer && glowProgress > 0.2) {
          var badgeX = box.stoneX;
          var badgeY = box.y + box.h * 0.14;
          var labelTxt = '🖤 Hajar Aswad';
          ctx.globalAlpha = Math.min(1, glowProgress * 1.25);
          ctx.font = '800 8.5px "Segoe UI", Roboto, sans-serif';
          var tw = ctx.measureText(labelTxt).width + 12;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.1;
          drawRoundedRectPath(ctx, badgeX - tw * 0.5, badgeY - 8, tw, 15, 7.5);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#f8fafc';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(labelTxt, badgeX, badgeY);
        }
        ctx.restore();
      }

      function drawViewerHeadAccessories(item, nowMs, viewBounds) {
        var p = item.p;
        if (item.isInsideKabah || item.isDoaShowcase || item.visitAlpha <= 0.25) return;
        if (!p.isViewer && !item.hasBubble && !item.isHoldingDoa) return;

        var headTopY = item.footY - item.bob - item.spriteH * 0.94;
        var baseAvatarSize = Math.max(22, Math.min(34, 28 * item.perspScale));
        var isVip = !!p.isVip;
        var avatarDrawW = isVip ? (baseAvatarSize * 1.38) : baseAvatarSize;
        var avatarDrawH = isVip ? (avatarDrawW * (96 / 92)) : baseAvatarSize;
        var avatarY = headTopY - avatarDrawH * 0.48 - 2;
        var avatarTopEdge = avatarY - avatarDrawH * 0.5;

        if (p.isViewer) {
          var stamp = getAvatarStamp(p.avatarUrl, p.username, isVip);
          ctx.drawImage(
            stamp,
            item.footX - avatarDrawW * 0.5,
            avatarTopEdge,
            avatarDrawW,
            avatarDrawH
          );
        }

        // Expanded readable White Prayer Paper Card anchored above character holding the paper
        if (item.isHoldingDoa) {
          var activeDoaTemplate = p.doaText || (state.doaRules && state.doaRules[0] && state.doaRules[0].text) || state.doaText || DEFAULT_DOA_TEXT;
          var doaResolved = formatDoaTextForViewer(activeDoaTemplate, p.username);
          var doaEntry = ensureDoaPaperStamp(doaResolved);
          var minX = viewBounds ? (viewBounds.left + 6) : 6;
          var maxX = viewBounds ? (viewBounds.right - 6) : (state.width - 6);
          var minY = viewBounds ? (viewBounds.top + 8) : 8;
          var px = item.footX - doaEntry.w * 0.5;
          if (px < minX) px = minX;
          if (px + doaEntry.w > maxX) px = Math.max(minX, maxX - doaEntry.w);
          var baseTop = (p.isViewer ? (avatarTopEdge - 6) : (headTopY - 8));
          var py = Math.max(minY, baseTop - doaEntry.h - 4);
          var doaRemain = (p.doaUntil || 0) - nowMs;
          var doaAlpha = doaRemain < 400 ? Math.max(0, doaRemain / 400) : 1;

          ctx.save();
          if (doaAlpha < 1) ctx.globalAlpha = doaAlpha;
          ctx.drawImage(doaEntry.canvas, px, py, doaEntry.w, doaEntry.h);
          ctx.restore();
          return;
        }

        if (item.hasBubble && p.bubbleLayout) {
          // Clear expired bubbles cleanly without allocating during render
          if (nowMs >= p.bubbleUntil) {
            p.bubbleLayout = null;
            return;
          }
          var layout = p.bubbleLayout;
          var stamp = layout.stamp;
          if (!stamp || !stamp.canvas) return;

          var zoom = state.cameraZoom || 1.0;
          var edgePad = 4 / zoom;
          var vpLeft = viewBounds ? viewBounds.left : 0;
          var vpRight = viewBounds ? viewBounds.right : state.width;
          var vpTop = viewBounds ? viewBounds.top : 0;
          var vpBottom = viewBounds ? viewBounds.bottom : state.height;

          var anchorX = item.footX;
          var anchorY = p.isViewer ? (avatarTopEdge - 2) : (headTopY - 4);

          // When zoomed (e.g. 140%), pilgrims can walk outside the visible viewport.
          // Let the bubble smoothly glide off & fade once the pilgrim exits past the border instead of getting stuck.
          var exitOvershootX = 0;
          var exitDirX = 0;
          if (anchorX < vpLeft) {
            exitOvershootX = vpLeft - anchorX;
            exitDirX = -1;
          } else if (anchorX > vpRight) {
            exitOvershootX = anchorX - vpRight;
            exitDirX = 1;
          }
          if (exitOvershootX > 36 || anchorY < vpTop - 42 || anchorY > vpBottom + 56) {
            return;
          }
          var edgeFade = exitOvershootX > 12 ? Math.max(0, 1 - (exitOvershootX - 12) / 24) : 1;

          var bubbleScale = (p.bubbleKind === 'join')
            ? (state.joinBubbleScale || 0.45)
            : (state.commentBubbleScale || 0.45);
          var drawW = stamp.totalW * bubbleScale;
          var drawH = stamp.totalH * bubbleScale;

          // 3 descending thought circles (top largest -> bottom smallest) connecting cloud to pilgrim
          var r1 = 1.9 + 4.1 * bubbleScale;
          var r2 = 1.4 + 2.9 * bubbleScale;
          var r3 = 0.95 + 1.9 * bubbleScale;
          var trailGap = Math.round(2 * (r1 + r2 + r3) + 7 + 4.5 * bubbleScale);

          var minX = vpLeft + edgePad;
          var maxX = vpRight - edgePad;
          var minY = vpTop + (6 / zoom);

          // Center cloud horizontally above pilgrim, clamping neatly inside viewport while pilgrim is on-screen
          var bx = anchorX - drawW * 0.5;
          if (bx < minX) bx = minX;
          if (bx + drawW > maxX) bx = Math.max(minX, maxX - drawW);
          // Once pilgrim starts stepping past the zoomed edge, let the bubble glide slightly with them as it fades
          if (exitOvershootX > 12) {
            bx += exitDirX * (exitOvershootX - 12) * 0.65;
          }

          // Subtle Luna-style floating bob animation
          var floatBobY = Math.sin(nowMs * 0.00285 + (p.phase || 0)) * (1.6 * Math.max(0.6, bubbleScale));
          var by = Math.max(minY, anchorY - drawH - trailGap + ((stamp.padB || 6) * bubbleScale)) + floatBobY;

          // Dynamic 3-circle vertical trail: slides along the cloud bottom & tracks the pilgrim's direction near edges
          var cloudPadL = (stamp.padL || 5) * bubbleScale;
          var cloudDrawW = (stamp.cloudW || (stamp.totalW - 9)) * bubbleScale;
          var cloudPadT = (stamp.padT || 4) * bubbleScale;
          var cloudDrawH = (stamp.cloudH || (stamp.totalH - 10)) * bubbleScale;
          var startX = Math.max(bx + cloudPadL + cloudDrawW * 0.18, Math.min(bx + cloudPadL + cloudDrawW * 0.82, anchorX));
          var dx = anchorX - startX;
          var maxTrailDriftX = Math.max(28, drawW * 0.65);
          if (dx > maxTrailDriftX) dx = maxTrailDriftX;
          if (dx < -maxTrailDriftX) dx = -maxTrailDriftX;

          var startY = by + cloudPadT + cloudDrawH * 0.91;
          var endY = anchorY - r3 - 1.5;
          var spanY = Math.max(2 * (r1 + r2 + r3) + 4, endY - startY);
          var whitespace = Math.max(4, spanY - 2 * (r1 + r2 + r3));
          var gTop = whitespace * 0.22;
          var g12 = whitespace * 0.30;
          var g23 = whitespace * 0.30;

          var c1x = startX + dx * 0.20;
          var c1y = startY + gTop + r1;
          var c2x = startX + dx * 0.56;
          var c2y = c1y + r1 + g12 + r2;
          var c3x = startX + dx * 0.92;
          var c3y = c2y + r2 + g23 + r3;

          var remaining = p.bubbleUntil - nowMs;
          var fadeAlpha = (remaining < 350 ? Math.max(0, remaining / 350) : 1) * edgeFade;
          if (fadeAlpha <= 0.01) return;

          var cShadowDx = (stamp.shadowDx || -1.7) * Math.max(0.55, bubbleScale);
          var cShadowDy = (stamp.shadowDy || 2.5) * Math.max(0.55, bubbleScale);
          var cOutlineW = Math.max(0.95, Math.min(2.2, (stamp.outlineW || 1.8) * Math.max(0.62, bubbleScale)));

          ctx.save();
          if (fadeAlpha < 1) ctx.globalAlpha = fadeAlpha;

          // 1. Offset comic ink drop shadow under the 3 descending circles
          ctx.fillStyle = '#0a0a0a';
          ctx.beginPath();
          ctx.arc(c1x + cShadowDx, c1y + cShadowDy, r1 + cOutlineW * 0.45, 0, Math.PI * 2);
          ctx.moveTo(c2x + cShadowDx + r2 + cOutlineW * 0.45, c2y + cShadowDy);
          ctx.arc(c2x + cShadowDx, c2y + cShadowDy, r2 + cOutlineW * 0.45, 0, Math.PI * 2);
          ctx.moveTo(c3x + cShadowDx + r3 + cOutlineW * 0.45, c3y + cShadowDy);
          ctx.arc(c3x + cShadowDx, c3y + cShadowDy, r3 + cOutlineW * 0.45, 0, Math.PI * 2);
          ctx.fill();

          // 2. Scalloped comic cloud body
          ctx.drawImage(stamp.canvas, bx, by, drawW, drawH);

          // 3. Three descending white circles with crisp comic black outline pointing to pilgrim
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#0a0a0a';
          ctx.lineWidth = cOutlineW;
          var circles = [
            [c1x, c1y, r1],
            [c2x, c2y, r2],
            [c3x, c3y, r3]
          ];
          for (var ci = 0; ci < 3; ci++) {
            ctx.beginPath();
            ctx.arc(circles[ci][0], circles[ci][1], circles[ci][2], 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          ctx.restore();
        }
      }

      function drawFloatingHearts(projected, nowMs) {
        var hearts = state.floatingHearts;
        if (!hearts || hearts.length === 0) return;

        var stamps = ensureHeartStamps();
        var projMap = new Map();
        for (var i = 0; i < projected.length; i++) {
          var item = projected[i];
          if (item && item.p && item.p.id) {
            projMap.set(item.p.id, item);
          }
        }

        ctx.save();
        var writeIdx = 0;
        for (var j = 0; j < hearts.length; j++) {
          var h = hearts[j];
          var elapsed = nowMs - h.spawnAtMs;
          if (elapsed < 0) {
            // Waiting for staggered emission
            hearts[writeIdx++] = h;
            continue;
          }
          var t = elapsed / h.durationMs;
          if (t >= 1) {
            // Finished floating up and disappeared
            continue;
          }
          hearts[writeIdx++] = h;

          var targetProj = projMap.get(h.targetId);
          if (targetProj && !targetProj.isInsideKabah && targetProj.visitAlpha > 0.2) {
            var headTopY = targetProj.footY - targetProj.bob - targetProj.spriteH * 0.94;
            var avatarSize = Math.max(22, Math.min(34, 28 * targetProj.perspScale));
            h.fallbackX = targetProj.footX;
            h.fallbackY = targetProj.p.isViewer ? (headTopY - avatarSize - 4) : (headTopY - 6);
          }

          var easeRise = 1 - (1 - t) * (1 - t);
          var x = h.fallbackX + h.offsetX + Math.sin(t * 5.2 + h.driftPhase) * h.driftAmp;
          var y = h.fallbackY - easeRise * h.risePx;

          // Quick pop-in scale, gentle growth, smooth fade-out near the top
          var pop = t < 0.16 ? (0.45 + (t / 0.16) * 0.65) : (1.10 - (t - 0.16) * 0.14);
          var alpha = t < 0.12
            ? (t / 0.12)
            : (t > 0.56 ? Math.max(0, 1 - (t - 0.56) / 0.44) : 1);

          var drawSize = 19 * h.scale * pop;
          var stamp = stamps[h.variant % stamps.length];
          ctx.globalAlpha = alpha;
          ctx.drawImage(stamp, x - drawSize * 0.5, y - drawSize * 0.5, drawSize, drawSize);
        }
        hearts.length = writeIdx;
        ctx.restore();
      }

      function updatePilgrimCounterUi(nowMs, force) {
        if (!force && nowMs - lastCountUiMs < 600) return;
        lastCountUiMs = nowMs;
        var pill = document.getElementById('pilgrimCountPill');
        if (!pill) return;
        var total = state.bots.length + state.viewers.length;
        pill.textContent = total + ' Jamaah';
      }

      function stepSimulation(dtSec, nowMs) {
        syncAmbientBotPool();

        var i, p, targetLane;
        var laneEase = Math.min(1, dtSec * 2.6);
        var needDoorOpen = false;
        var needHajarGlow = false;
        for (i = 0; i < state.bots.length; i++) {
          p = state.bots[i];
          p.angle -= p.baseSpeed * state.walkSpeedMult * dtSec;
          p.phase += dtSec * 8.2 * state.walkSpeedMult;
          targetLane = computeTargetLaneForPilgrim(p);
          if (Math.abs(targetLane - p.lane) > 0.0005) {
            p.lane += (targetLane - p.lane) * laneEase;
          }
        }
        for (i = 0; i < state.viewers.length; i++) {
          p = state.viewers[i];
          if (p.kabahVisit) {
            if (p.kabahVisit.stage !== 'returning') {
              needDoorOpen = true;
            }
          } else if (p.hajarVisit) {
            if (p.hajarVisit.stage !== 'returning') {
              needHajarGlow = true;
            }
          } else {
            p.angle -= p.baseSpeed * state.walkSpeedMult * dtSec;
            targetLane = computeTargetLaneForPilgrim(p);
            if (Math.abs(targetLane - p.lane) > 0.0005) {
              p.lane += (targetLane - p.lane) * laneEase;
            }
          }
          p.phase += dtSec * 8.2 * state.walkSpeedMult;
          if (p.bubbleLayout && nowMs >= p.bubbleUntil) {
            p.bubbleLayout = null;
          }
        }
        if (needDoorOpen) {
          state.doorOpenProgress = Math.min(1, state.doorOpenProgress + dtSec * 3.2);
        } else {
          state.doorOpenProgress = Math.max(0, state.doorOpenProgress - dtSec * 2.4);
        }
        if (needHajarGlow) {
          state.hajarGlowProgress = Math.min(1, state.hajarGlowProgress + dtSec * 3.0);
        } else {
          state.hajarGlowProgress = Math.max(0, state.hajarGlowProgress - dtSec * 2.2);
        }
        updatePilgrimCounterUi(nowMs, false);
      }

      function clampCameraPan() {
        var zoom = state.cameraZoom;
        if (zoom <= 1.0) {
          state.cameraPanX = 0;
          state.cameraPanY = 0;
          return;
        }
        var maxPanX = state.width * (zoom - 1) * 0.5;
        var maxPanY = state.height * (zoom - 1) * 0.5;
        if (state.cameraPanX < -maxPanX) state.cameraPanX = -maxPanX;
        if (state.cameraPanX > maxPanX) state.cameraPanX = maxPanX;
        if (state.cameraPanY < -maxPanY) state.cameraPanY = -maxPanY;
        if (state.cameraPanY > maxPanY) state.cameraPanY = maxPanY;
      }

      function renderScene(nowMs) {
        if (!ctx || !bgCacheValid) return;

        var zoom = state.cameraZoom || 1.0;
        var focusX = state.width * 0.50;
        var focusY = state.height * 0.48;
        clampCameraPan();

        // Warm outer gradient backdrop visible when camera is zoomed out (< 100%)
        if (zoom < 0.999) {
          var outerGrad = ctx.createLinearGradient(0, 0, 0, state.height);
          outerGrad.addColorStop(0, '#f5e6cf');
          outerGrad.addColorStop(0.5, '#efe2cc');
          outerGrad.addColorStop(1, '#dfd0b8');
          ctx.fillStyle = outerGrad;
          ctx.fillRect(0, 0, state.width, state.height);
        }

        ctx.save();
        if (Math.abs(zoom - 1.0) > 0.001 || state.cameraPanX !== 0 || state.cameraPanY !== 0) {
          ctx.translate(focusX + state.cameraPanX, focusY + state.cameraPanY);
          ctx.scale(zoom, zoom);
          ctx.translate(-focusX, -focusY);
        }

        var viewBounds = {
          left: focusX - (focusX + state.cameraPanX) / zoom,
          right: focusX + (state.width - focusX - state.cameraPanX) / zoom,
          top: focusY - (focusY + state.cameraPanY) / zoom,
          bottom: focusY + (state.height - focusY - state.cameraPanY) / zoom
        };

        // 1. Pre-baked courtyard + Ka'bah background blit
        ctx.drawImage(offBgCanvas, 0, 0, state.width, state.height);

        // 2. Project and Y-sort all active pilgrims
        var projected = [];
        var insideVisitors = [];
        var kissingVisitors = [];
        var i;
        for (i = 0; i < state.bots.length; i++) {
          projected.push(computePilgrimProjection(state.bots[i], nowMs));
        }
        for (i = 0; i < state.viewers.length; i++) {
          var projV = computePilgrimProjection(state.viewers[i], nowMs);
          if (projV.isInsideKabah) {
            insideVisitors.push(state.viewers[i]);
          }
          if (projV.isKissingHajar) {
            kissingVisitors.push(state.viewers[i]);
          }
          projected.push(projV);
        }
        projected.sort(function (a, b) {
          return a.footY - b.footY;
        });

        // 3. Draw back-half pilgrims behind Ka'bah
        var crowdLite = projected.length > 120;
        var splitY = state.occludeSplitY;
        var splitIdx = projected.length;
        for (i = 0; i < projected.length; i++) {
          if (projected[i].footY >= splitY) {
            splitIdx = i;
            break;
          }
          drawPilgrimSprite(projected[i], nowMs, crowdLite);
        }

        // 4. Blit Ka'bah foreground cutout + Side Door + Fixed Hajar Aswad Asset Stage
        if (offKabahCanvas && kabahBox.w > 0 && kabahBox.h > 0) {
          ctx.drawImage(offKabahCanvas, kabahBox.x, kabahBox.y, kabahBox.w, kabahBox.h);
        }
        drawKabahDoor(state.doorOpenProgress, nowMs, insideVisitors);
        drawHajarAswadStage(state.hajarGlowProgress, nowMs, kissingVisitors);

        // 5. Draw front-half pilgrims in front of Ka'bah
        for (i = splitIdx; i < projected.length; i++) {
          drawPilgrimSprite(projected[i], nowMs, crowdLite);
        }

        // 6. Final pass: viewer profile photos, clean speech bubbles & white Doa paper
        // When viewers > 80, apply Smart Crowd Avatar LOD (cap 80 simultaneous avatars: VIP + bubbling + Doa + most recently active)
        var allowedAvatarIds = null;
        if (state.viewers.length > 80) {
          var MAX_CROWD_AVATARS = 80;
          allowedAvatarIds = new Set();
          var ranked = state.viewers.slice().sort(function (a, b) {
            var pa = (a.isVip ? 2000000000 : 0) + ((a.doaUntil > nowMs || a.bubbleUntil > nowMs) ? 1000000000 : 0) + (a.lastActiveAt || 0);
            var pb = (b.isVip ? 2000000000 : 0) + ((b.doaUntil > nowMs || b.bubbleUntil > nowMs) ? 1000000000 : 0) + (b.lastActiveAt || 0);
            return pb - pa;
          });
          var lim = Math.min(MAX_CROWD_AVATARS, ranked.length);
          for (i = 0; i < lim; i++) {
            allowedAvatarIds.add(ranked[i].id);
          }
        }

        for (i = 0; i < projected.length; i++) {
          var itemAcc = projected[i];
          if (allowedAvatarIds && itemAcc.p.isViewer && !itemAcc.hasBubble && !itemAcc.isHoldingDoa && !allowedAvatarIds.has(itemAcc.p.id)) {
            continue;
          }
          drawViewerHeadAccessories(itemAcc, nowMs, viewBounds);
        }

        // 7. Floating love icons from viewer tap-tap/like events
        drawFloatingHearts(projected, nowMs);

        ctx.restore();

        // 7.5. Foreground Doa Showcase (doa_pria.gif / doa_wanita.gif walking smoothly toward camera with Doa text inside white paper)
        drawForegroundDoaShowcases(projected, nowMs);

        // 8. Keep dream-cloud preview & trailing thought bubbles anchored above active gift character
        if (state.activeSpotlight) {
          updateSpotlightCloudPosition(projected);
        }
      }

      function smoothStepRange(edge0, edge1, x) {
        var t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
        return t * t * (3 - 2 * t);
      }

      function easeInOutCubic(t) {
        var c = Math.max(0, Math.min(1, t));
        return c < 0.5 ? (4 * c * c * c) : (1 - Math.pow(-2 * c + 2, 3) / 2);
      }

      function easeOutBack(t) {
        var c = Math.max(0, Math.min(1, t));
        var c1 = 1.18;
        var c3 = c1 + 1;
        return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
      }

      function ensureExpandedDoaPopCardStamp(textStr, targetMaxW) {
        var clean = String(textStr || DEFAULT_DOA_TEXT).trim() || DEFAULT_DOA_TEXT;
        var cardW = Math.max(210, Math.min(324, Math.round(targetMaxW / 8) * 8));
        var key = clean + '|' + cardW;
        var cached = doaPopCardCache.get(key);
        if (cached) return cached;

        var padX = 18;
        var maxTextW = cardW - padX * 2;
        var tmp = createOffscreenCanvas(16, 16);
        var tctx = tmp.getContext('2d');

        // Choose large, crystal-clear bold font size for effortless reading on mobile
        var fontPx = 16.5;
        var lineH = 23;
        var lines = [clean];
        var fontCandidates = [16.5, 15.5, 14.5, 13.5, 12.5];
        for (var fi = 0; fi < fontCandidates.length; fi++) {
          var cand = fontCandidates[fi];
          tctx.font = '800 ' + cand + 'px "Segoe UI", Roboto, sans-serif';
          var wrapped = wrapDoaTextLines(tctx, clean, maxTextW);
          fontPx = cand;
          lineH = Math.round(cand * 1.40);
          lines = wrapped;
          if (wrapped.length <= 5) break;
        }
        if (lines.length > 7) {
          lines = lines.slice(0, 7);
          lines[6] = lines[6].slice(0, Math.max(1, lines[6].length - 2)) + '…';
        }

        var headerAreaH = 34;
        var bottomPad = 16;
        var cardH = Math.max(104, headerAreaH + lines.length * lineH + bottomPad);
        var shadowPad = 14;
        var totalW = cardW + shadowPad * 2;
        var totalH = cardH + shadowPad * 2;

        var dprScale = 2;
        var c = createOffscreenCanvas(totalW * dprScale, totalH * dprScale);
        var g = c.getContext('2d');
        g.scale(dprScale, dprScale);

        var ox = shadowPad;
        var oy = shadowPad;

        // Soft floating elevation shadow + warm golden aura
        g.save();
        g.shadowColor = 'rgba(15, 23, 42, 0.44)';
        g.shadowBlur = 16;
        g.shadowOffsetY = 6;
        var bgGrad = g.createLinearGradient(ox, oy, ox, oy + cardH);
        bgGrad.addColorStop(0, '#ffffff');
        bgGrad.addColorStop(0.65, '#fffdf6');
        bgGrad.addColorStop(1, '#fef7df');
        g.fillStyle = bgGrad;
        drawRoundedRectPath(g, ox, oy, cardW, cardH, 16);
        g.fill();
        g.restore();

        // Crisp double gold ornamental frame
        g.strokeStyle = '#f59e0b';
        g.lineWidth = 2.4;
        drawRoundedRectPath(g, ox, oy, cardW, cardH, 16);
        g.stroke();

        g.strokeStyle = 'rgba(217, 119, 6, 0.30)';
        g.lineWidth = 1.1;
        drawRoundedRectPath(g, ox + 5, oy + 5, cardW - 10, cardH - 10, 12);
        g.stroke();

        // Regal top gold ribbon header
        var ribbonW = Math.min(cardW - 36, 134);
        var ribbonH = 21;
        var ribbonX = ox + (cardW - ribbonW) * 0.5;
        var ribbonY = oy + 8;
        var ribGrad = g.createLinearGradient(ribbonX, ribbonY, ribbonX + ribbonW, ribbonY);
        ribGrad.addColorStop(0, '#b45309');
        ribGrad.addColorStop(0.5, '#d97706');
        ribGrad.addColorStop(1, '#b45309');
        g.fillStyle = ribGrad;
        drawRoundedRectPath(g, ribbonX, ribbonY, ribbonW, ribbonH, 10.5);
        g.fill();

        g.font = '900 10.5px "Segoe UI", Roboto, sans-serif';
        g.fillStyle = '#fef9c3';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('✦ HARAPAN BAIK ✦', ox + cardW * 0.5, ribbonY + ribbonH * 0.52);

        // Large, high-contrast readable prayer text
        g.font = '800 ' + fontPx + 'px "Segoe UI", Roboto, sans-serif';
        g.fillStyle = '#0f172a';
        g.textAlign = 'center';
        g.textBaseline = 'middle';

        var bodyTop = oy + headerAreaH + 2;
        var bodyAvailH = cardH - headerAreaH - bottomPad;
        var blockH = lines.length * lineH;
        var startY = bodyTop + Math.max(0, (bodyAvailH - blockH) * 0.5) + lineH * 0.5;
        for (var li = 0; li < lines.length; li++) {
          g.fillText(lines[li], ox + cardW * 0.5, startY + li * lineH);
        }

        if (doaPopCardCache.size >= 24) {
          var oldestKey = doaPopCardCache.keys().next().value;
          if (oldestKey !== undefined) doaPopCardCache.delete(oldestKey);
        }
        var entry = { canvas: c, cardW: cardW, cardH: cardH, shadowPad: shadowPad, totalW: totalW, totalH: totalH };
        doaPopCardCache.set(key, entry);
        return entry;
      }

      function ensureDoaInteriorTextStamp(textStr, targetW, targetH) {
        var clean = String(textStr || DEFAULT_DOA_TEXT).trim() || DEFAULT_DOA_TEXT;
        var bw = Math.max(44, Math.round(targetW / 8) * 8);
        var bh = Math.max(52, Math.round(targetH / 8) * 8);
        var key = clean + '|' + bw + 'x' + bh;
        var cached = doaInteriorTextCache.get(key);
        if (cached) return cached;

        var scale = 2;
        var c = createOffscreenCanvas(bw * scale, bh * scale);
        var g = c.getContext('2d');
        g.scale(scale, scale);

        var padX = Math.max(3, bw * 0.04);
        var padTop = Math.max(3, bh * 0.03);
        var padBot = Math.max(3, bh * 0.04);
        var maxTextW = Math.max(24, bw - padX * 2);

        // Crisp mini header inside top of white paper
        var headerH = Math.max(10, Math.min(16, bh * 0.145));
        var headerFontPx = Math.max(6.5, Math.min(9.5, headerH * 0.64));
        g.font = '800 ' + headerFontPx.toFixed(1) + 'px "Segoe UI", Roboto, sans-serif';
        g.fillStyle = '#b45309';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('✦ HARAPAN ✦', bw * 0.5, padTop + headerH * 0.44);

        // Delicate gold divider line under header
        var lineY = padTop + headerH * 0.88;
        g.strokeStyle = 'rgba(217, 119, 6, 0.52)';
        g.lineWidth = 0.8;
        g.beginPath();
        g.moveTo(padX + maxTextW * 0.14, lineY);
        g.lineTo(bw - padX - maxTextW * 0.14, lineY);
        g.stroke();

        // Auto-fit body prayer text neatly inside the remaining white paper area
        var availTop = lineY + 3.5;
        var availH = Math.max(18, bh - availTop - padBot);
        var bestFont = 6.5;
        var bestLines = [clean];
        var bestLineH = 8;

        for (var fs = Math.min(14.5, Math.max(8, bw * 0.135)); fs >= 6.0; fs -= 0.5) {
          g.font = '700 ' + fs.toFixed(1) + 'px "Segoe UI", Roboto, sans-serif';
          var wrapped = wrapDoaTextLines(g, clean, maxTextW);
          var lh = fs * 1.24;
          var totalH = wrapped.length * lh;
          if (totalH <= availH) {
            bestFont = fs;
            bestLines = wrapped;
            bestLineH = lh;
            break;
          }
          bestFont = fs;
          bestLines = wrapped;
          bestLineH = lh;
        }

        // Clamp line count cleanly if text is extremely long
        var maxFitLines = Math.max(1, Math.floor(availH / bestLineH));
        if (bestLines.length > maxFitLines) {
          bestLines = bestLines.slice(0, maxFitLines);
          var lastLine = bestLines[bestLines.length - 1];
          if (lastLine.length > 3) {
            bestLines[bestLines.length - 1] = lastLine.slice(0, Math.max(1, lastLine.length - 2)) + '…';
          }
        }

        g.font = '700 ' + bestFont.toFixed(1) + 'px "Segoe UI", Roboto, sans-serif';
        g.fillStyle = '#0f172a';
        g.textAlign = 'center';
        g.textBaseline = 'middle';

        var blockH = bestLines.length * bestLineH;
        var startY = availTop + Math.max(0, (availH - blockH) * 0.5) + bestLineH * 0.5;
        for (var li = 0; li < bestLines.length; li++) {
          g.fillText(bestLines[li], bw * 0.5, startY + li * bestLineH);
        }

        if (doaInteriorTextCache.size >= 24) {
          var oldestKey = doaInteriorTextCache.keys().next().value;
          if (oldestKey !== undefined) doaInteriorTextCache.delete(oldestKey);
        }
        var entry = { canvas: c, w: bw, h: bh };
        doaInteriorTextCache.set(key, entry);
        return entry;
      }

      function drawForegroundDoaShowcases(projected, nowMs) {
        if (!projected || projected.length === 0) return;

        var activeList = [];
        for (var i = 0; i < projected.length; i++) {
          var item = projected[i];
          var p = item && item.p;
          if (!p || !p.doaVisit) continue;

          var dv = p.doaVisit;
          var totalMs = dv.approachMs + dv.holdMs + dv.returnMs;
          var elapsed = nowMs - dv.startMs;
          if (elapsed >= totalMs) {
            p.doaVisit = null;
            if (nowMs >= (p.doaUntil || 0) - 200) {
              p.doaUntil = 0;
            }
            dequeueNextViewerGiftAction(p, nowMs);
            continue;
          }

          var doaPack = p.gender === 'female' ? femaleDoaGifPack : maleDoaGifPack;
          if (!doaPack || !doaPack.frames || doaPack.frames.length === 0) {
            // Fallback lightweight pack while doa_pria.gif / doa_wanita.gif finishes decoding so trigger is never invisible
            var fbSprite = p.gender === 'female' ? (femaleReady ? femaleImg : null) : (maleReady ? maleImg : null);
            if (!fbSprite) continue;
            doaPack = {
              frames: [fbSprite],
              paperRects: [{ x: 0.28, y: 0.34, w: 0.44, h: 0.20 }],
              headRatios: [0.08],
              footRatios: [0.95],
              aspect: (fbSprite.naturalWidth && fbSprite.naturalHeight) ? (fbSprite.naturalWidth / fbSprite.naturalHeight) : 0.62
            };
          }

          activeList.push({ item: item, p: p, dv: dv, elapsed: elapsed, doaPack: doaPack });
        }

        if (activeList.length === 0) return;

        // Sort so side slots draw slightly behind center slot if multiple active
        activeList.sort(function (a, b) {
          return (b.dv.slotIdx === 0 ? 1 : 0) - (a.dv.slotIdx === 0 ? 1 : 0) || (a.dv.startMs - b.dv.startMs);
        });

        var multiScale = activeList.length >= 2 ? 0.84 : 1.0;
        var slotFracs = [0.50, 0.25, 0.75];

        for (var k = 0; k < activeList.length; k++) {
          var entry = activeList[k];
          var it = entry.item;
          var pObj = entry.p;
          var dvObj = entry.dv;
          var elMs = entry.elapsed;
          var pack = entry.doaPack;
          var frameCount = pack.frames.length;

          // Live orbit screen coordinates so return blends back into exact tawaf position
          var liveOrb = worldToScreenCoords(it.footX, it.footY);
          var liveOrbH = Math.max(36, it.spriteH * liveOrb.zoom);

          // Foreground close-up camera showcase target
          var heroX = state.width * (slotFracs[dvObj.slotIdx % slotFracs.length] || 0.50);
          var heroH = Math.min(state.height * 0.62, Math.max(268, state.width * 0.94)) * multiScale;
          var heroFootY = state.height * 0.90;

          var curX = heroX;
          var curY = heroFootY;
          var curH = heroH;
          var tawafAlpha = 0;
          var doaAlpha = 1;
          var inkAlpha = 1;
          var popLinear = 0;
          var popSpring = 0;
          var popBurst = 0;
          var popFloatY = 0;
          var frameIdx = frameCount - 1;
          var proximity = 1;

          if (elMs < dvObj.approachMs) {
            var aRaw = elMs / Math.max(1, dvObj.approachMs);
            var aEase = easeInOutCubic(aRaw);
            curX = dvObj.startScreenX + (heroX - dvObj.startScreenX) * aEase;
            curY = dvObj.startScreenY + (heroFootY - dvObj.startScreenY) * aEase;
            curH = dvObj.startScreenH + (heroH - dvObj.startScreenH) * aEase;
            proximity = aEase;

            // Smooth crossfade from walking tawaf sprite -> doa_pria/wanita walking toward camera
            doaAlpha = smoothStepRange(0.02, 0.40, aRaw);
            tawafAlpha = 1 - smoothStepRange(0.06, 0.44, aRaw);
            inkAlpha = smoothStepRange(0.20, 0.56, aRaw);

            // Advance smoothly through first half of walk-to-camera GIF frames (0 -> ~14)
            frameIdx = Math.min(frameCount - 1, Math.floor(aRaw * Math.floor(frameCount * 0.50)));
          } else if (elMs < dvObj.approachMs + dvObj.holdMs) {
            var holdEl = elMs - dvObj.approachMs;
            var holdRemain = dvObj.holdMs - holdEl;
            curX = heroX;
            curY = heroFootY + Math.sin(holdEl * 0.0034) * 2.0;
            curH = heroH;
            proximity = 1;
            tawafAlpha = 0;
            doaAlpha = 1;
            inkAlpha = 1;

            // Pop-out expanded readable Doa card out of the held paper once at camera, then tuck back in before return
            var popOutMs = 620;
            var popInMs = 460;
            if (holdEl < popOutMs) {
              var po = holdEl / popOutMs;
              popLinear = easeInOutCubic(po);
              popSpring = easeOutBack(po);
              popBurst = Math.sin(po * Math.PI);
            } else if (holdRemain < popInMs) {
              var pi = Math.max(0, holdRemain / popInMs);
              popLinear = easeInOutCubic(pi);
              popSpring = popLinear;
            } else {
              popLinear = 1;
              popSpring = 1;
            }
            popFloatY = Math.sin(holdEl * 0.0038) * 2.6 * popLinear;

            // Finish stepping right up to camera (frames 14 -> 29), then gentle living ping-pong (29 <-> 22)
            var midFrame = Math.floor(frameCount * 0.50);
            var remainingIntroFrames = Math.max(1, (frameCount - 1) - midFrame);
            var introStepMs = 95;
            var introDur = remainingIntroFrames * introStepMs;
            if (holdEl < introDur) {
              frameIdx = Math.min(frameCount - 1, midFrame + Math.floor(holdEl / introStepMs));
            } else {
              var loopMin = Math.max(0, frameCount - 8);
              var loopSpan = Math.max(1, (frameCount - 1) - loopMin);
              var pingStep = Math.floor((holdEl - introDur) / 145) % (loopSpan * 2);
              var offsetFromEnd = pingStep <= loopSpan ? pingStep : (loopSpan * 2 - pingStep);
              frameIdx = Math.max(0, Math.min(frameCount - 1, (frameCount - 1) - offsetFromEnd));
            }
          } else {
            var rRaw = (elMs - dvObj.approachMs - dvObj.holdMs) / Math.max(1, dvObj.returnMs);
            var rEase = easeInOutCubic(rRaw);
            curX = heroX + (liveOrb.x - heroX) * rEase;
            curY = heroFootY + (liveOrb.y - heroFootY) * rEase;
            curH = heroH + (liveOrbH - heroH) * rEase;
            proximity = 1 - rEase;

            // Smooth crossfade back from doa_pria/wanita -> live tawaf walking sprite
            doaAlpha = 1 - smoothStepRange(0.56, 0.96, rRaw);
            tawafAlpha = smoothStepRange(0.52, 0.92, rRaw);
            inkAlpha = 1 - smoothStepRange(0.42, 0.76, rRaw);

            // Reverse smoothly back from close-up to start frame
            var startRetFrame = Math.max(0, frameCount - 6);
            frameIdx = Math.max(0, Math.round(startRetFrame * (1 - rRaw)));
          }

          ctx.save();

          // 1. Soft warm golden aura behind foreground pilgrim
          if (proximity > 0.08) {
            var haloR = curH * 0.42;
            var haloGrad = ctx.createRadialGradient(curX, curY - curH * 0.48, haloR * 0.08, curX, curY - curH * 0.48, haloR);
            haloGrad.addColorStop(0, 'rgba(254, 243, 199, ' + (0.34 * proximity).toFixed(3) + ')');
            haloGrad.addColorStop(0.55, 'rgba(251, 191, 36, ' + (0.14 * proximity).toFixed(3) + ')');
            haloGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
            ctx.fillStyle = haloGrad;
            ctx.beginPath();
            ctx.arc(curX, curY - curH * 0.48, haloR, 0, Math.PI * 2);
            ctx.fill();
          }

          // 2. Soft ground contact shadow under pilgrim's sandals
          ctx.fillStyle = 'rgba(15, 23, 42, ' + (0.16 + 0.14 * proximity).toFixed(3) + ')';
          ctx.beginPath();
          ctx.ellipse(curX, curY + 2, curH * 0.15, Math.max(3, curH * 0.032), 0, 0, Math.PI * 2);
          ctx.fill();

          // 3. Crossfading normal tawaf sprite during early approach / late return
          if (tawafAlpha > 0.015) {
            var tawafPack = pObj.gender === 'female' ? femaleGifPack : maleGifPack;
            var tawafFrame = getCurrentGifFrame(tawafPack, nowMs, pObj.animOffsetMs);
            var tw = tawafFrame ? (curH * (96 / 152)) : curH;
            ctx.save();
            ctx.globalAlpha = tawafAlpha;
            ctx.translate(curX, curY);
            if (it.facingLeft) ctx.scale(-1, 1);
            if (tawafFrame) {
              ctx.drawImage(tawafFrame, -tw * 0.5, -curH * 0.95, tw, curH);
            } else {
              var fbImg = pObj.gender === 'female' ? femaleImg : maleImg;
              if (pObj.gender === 'female' ? femaleReady : maleReady) {
                ctx.drawImage(fbImg, -tw * 0.5, -curH * 0.94, tw, curH);
              }
            }
            ctx.restore();
          }

          // 4. Doa GIF character (doa_pria.gif / doa_wanita.gif) + Doa text inside paper + Pop-out readable Doa Card
          if (doaAlpha > 0.015) {
            var dFrame = pack.frames[frameIdx] || pack.frames[0];
            var footRatio = (pack.footRatios && pack.footRatios[frameIdx]) ? pack.footRatios[frameIdx] : 0.95;
            var drawH = curH;
            var drawW = drawH * (pack.aspect || (192 / 502));
            var drawX = curX - drawW * 0.5;
            var drawY = curY - drawH * footRatio;

            var pr = (pack.paperRects && pack.paperRects[frameIdx])
              ? pack.paperRects[frameIdx]
              : { x: 0.30, y: 0.32, w: 0.42, h: 0.19 };
            var paperX = drawX + pr.x * drawW;
            var paperY = drawY + pr.y * drawH;
            var paperW = pr.w * drawW;
            var paperH = pr.h * drawH;
            var paperCenterX = paperX + paperW * 0.5;
            var paperCenterY = paperY + paperH * 0.5;

            var tpl = dvObj.doaText || pObj.doaText || (state.doaRules && state.doaRules[0] && state.doaRules[0].text) || DEFAULT_DOA_TEXT;
            var resolvedDoa = formatDoaTextForViewer(tpl, pObj.username);

            ctx.save();
            ctx.globalAlpha = doaAlpha;
            ctx.drawImage(dFrame, drawX, drawY, drawW, drawH);

            // Render mini Doa text inside the held white paper (dims softly while big pop-out card is open)
            if (inkAlpha > 0.02) {
              var innerX = paperX + paperW * 0.135;
              var innerY = paperY + paperH * 0.07;
              var innerW = paperW * 0.73;
              var innerH = paperH * 0.86;
              var miniTextDim = 1 - popLinear * 0.75;

              if (innerW >= 22 && innerH >= 24 && miniTextDim > 0.05) {
                var txtStamp = ensureDoaInteriorTextStamp(resolvedDoa, innerW, innerH);
                ctx.save();
                ctx.globalAlpha = Math.min(1, doaAlpha * inkAlpha * miniTextDim * 0.96);
                ctx.drawImage(txtStamp.canvas, innerX, innerY, innerW, innerH);
                ctx.restore();
              }
            }
            ctx.restore();

            // 4b. Enlarged readable Doa Card emerging straight OUT of the held white paper at camera!
            if (popLinear > 0.01) {
              var popMaxW = Math.min(state.width - 24, activeList.length >= 2 ? 232 : 316);
              var popStamp = ensureExpandedDoaPopCardStamp(resolvedDoa, popMaxW);

              // Position big card centered over chest/paper while keeping pilgrim's smiling face visible above
              var destCX = Math.max(popStamp.cardW * 0.5 + 12, Math.min(state.width - popStamp.cardW * 0.5 - 12, curX));
              var minTopBelowFace = paperY - 6;
              var desiredCY = paperCenterY + Math.max(12, (popStamp.cardH - paperH) * 0.34);
              var minCY = minTopBelowFace + popStamp.cardH * 0.5;
              var maxCY = state.height - popStamp.cardH * 0.5 - 24;
              var destCY = Math.max(minCY, Math.min(maxCY, desiredCY)) + popFloatY;

              var cardCX = paperCenterX + (destCX - paperCenterX) * popLinear;
              var cardCY = paperCenterY + (destCY - paperCenterY) * popLinear;
              var curCardW = Math.max(paperW, paperW + (popStamp.cardW - paperW) * popSpring);
              var curCardH = Math.max(paperH, paperH + (popStamp.cardH - paperH) * popSpring);

              // Soft luminous golden burst + light beam from the paper edges as the prayer blooms outward
              if (popBurst > 0.03) {
                var burstR = Math.max(curCardW, curCardH) * 0.62;
                var burstGrad = ctx.createRadialGradient(paperCenterX, paperCenterY, 4, paperCenterX, paperCenterY, burstR);
                burstGrad.addColorStop(0, 'rgba(254, 249, 195, ' + (0.62 * popBurst).toFixed(3) + ')');
                burstGrad.addColorStop(0.5, 'rgba(251, 191, 36, ' + (0.28 * popBurst).toFixed(3) + ')');
                burstGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
                ctx.save();
                ctx.fillStyle = burstGrad;
                ctx.beginPath();
                ctx.arc(paperCenterX, paperCenterY, burstR, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }

              // Subtle golden glow bridge connecting the paper to the floating enlarged card
              if (popLinear > 0.12) {
                var cardLeft = cardCX - curCardW * 0.5;
                var cardTop = cardCY - curCardH * 0.5;
                var bridgeGrad = ctx.createLinearGradient(paperCenterX, paperY, cardCX, cardTop + curCardH);
                bridgeGrad.addColorStop(0, 'rgba(254, 243, 199, ' + (0.30 * popLinear).toFixed(3) + ')');
                bridgeGrad.addColorStop(1, 'rgba(251, 191, 36, ' + (0.06 * popLinear).toFixed(3) + ')');
                ctx.save();
                ctx.fillStyle = bridgeGrad;
                ctx.beginPath();
                ctx.moveTo(paperX, paperY);
                ctx.lineTo(paperX + paperW, paperY);
                ctx.lineTo(cardLeft + curCardW - 10, cardTop + curCardH - 8);
                ctx.lineTo(cardLeft + 10, cardTop + curCardH - 8);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
              }

              // Draw the crisp 2x cached enlarged Doa card (preserving proportional shadow pad)
              var scaleX = curCardW / popStamp.cardW;
              var scaleY = curCardH / popStamp.cardH;
              var blitW = popStamp.totalW * scaleX;
              var blitH = popStamp.totalH * scaleY;
              ctx.save();
              ctx.globalAlpha = Math.min(1, doaAlpha * smoothStepRange(0.0, 0.22, popLinear));
              ctx.drawImage(popStamp.canvas, cardCX - blitW * 0.5, cardCY - blitH * 0.5, blitW, blitH);
              ctx.restore();
            }

            // 5. VIP Avatar + donor name badge floating cleanly above pilgrim's head
            var headRatio = (pack.headRatios && pack.headRatios[frameIdx]) ? pack.headRatios[frameIdx] : 0.08;
            var headTopScreenY = drawY + drawH * headRatio;
            var avBase = Math.max(26, Math.min(46, curH * 0.13));
            var isVip = !!pObj.isVip;
            var avW = isVip ? (avBase * 1.38) : avBase;
            var avH = isVip ? (avW * (96 / 92)) : avBase;
            var avTopY = Math.max(48, headTopScreenY - avH - 6);

            ctx.save();
            ctx.globalAlpha = Math.min(1, doaAlpha * 0.98 + tawafAlpha * 0.98);
            var avStamp = getAvatarStamp(pObj.avatarUrl, pObj.username, isVip);
            ctx.drawImage(avStamp, curX - avW * 0.5, avTopY, avW, avH);

            if (proximity > 0.25) {
              var donorLabel = String(pObj.username || 'Jamaah').trim() || 'Jamaah';
              if (donorLabel.length > 18) donorLabel = donorLabel.slice(0, 17) + '…';
              ctx.font = '800 10.5px "Segoe UI", Roboto, sans-serif';
              var pillW = Math.min(state.width - 28, ctx.measureText('✦ ' + donorLabel).width + 18);
              var pillH = 20;
              var pillX = Math.max(8, Math.min(state.width - pillW - 8, curX - pillW * 0.5));
              var pillY = Math.max(52, avTopY - pillH - 4);
              ctx.globalAlpha = smoothStepRange(0.25, 0.70, proximity);
              ctx.fillStyle = 'rgba(120, 53, 15, 0.92)';
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 1.4;
              drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 10);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#fef9c3';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('✦ ' + donorLabel, pillX + pillW * 0.5, pillY + pillH * 0.5 + 0.5);
            }
            ctx.restore();
          }

          ctx.restore();
        }
      }

      function frameLoop(ts) {
        try {
          var perfTs = typeof ts === 'number' ? ts : performance.now();
          if (document.hidden) {
            lastFrameMs = perfTs;
            lastDrawMs = perfTs;
            return;
          }
          syncCanvasSizeIfNeeded(false);

          // Drift-free 30 FPS Live cadence in gpuEcoMode (default ON) or 60 FPS cap when off
          var totalActive = state.bots.length + state.viewers.length;
          var targetIntervalMs = state.gpuEcoMode
            ? (totalActive > 450 ? 40 : (1000 / 30))
            : (1000 / 60);

          if (lastDrawMs && (perfTs - lastDrawMs) < (targetIntervalMs - 1.5)) {
            return;
          }

          var nowMs = Date.now();
          var prevFrameTs = lastFrameMs || perfTs;
          var drawDt = Math.max(0.001, Math.min(0.08, (perfTs - prevFrameTs) / 1000));
          lastFrameMs = perfTs;
          lastDrawMs = (lastDrawMs && (perfTs - lastDrawMs) <= targetIntervalMs * 2.5)
            ? (lastDrawMs + targetIntervalMs)
            : perfTs;

          stepSimulation(drawDt, nowMs);
          renderScene(nowMs);
        } catch (err) {
          // Keep loop resilient
        } finally {
          rafId = window.requestAnimationFrame(frameLoop);
        }
      }

      function syncUiFromState() {
        var el;
        el = document.getElementById('chkJoin');
        if (el) el.checked = state.chkJoin;
        el = document.getElementById('rngJoinBubbleSec');
        if (el) el.value = String(state.joinBubbleSec);
        el = document.getElementById('valJoinBubbleSec');
        if (el) el.textContent = state.joinBubbleSec + ' dtk';
        el = document.getElementById('rngJoinBubbleScale');
        if (el) el.value = String(Math.round((state.joinBubbleScale || 0.45) * 100));
        el = document.getElementById('valJoinBubbleScale');
        if (el) el.textContent = Math.round((state.joinBubbleScale || 0.45) * 100) + '%';

        el = document.getElementById('chkChat');
        if (el) el.checked = state.chkChat;
        el = document.getElementById('rngCommentBubbleSec');
        if (el) el.value = String(state.commentBubbleSec);
        el = document.getElementById('valCommentBubbleSec');
        if (el) el.textContent = state.commentBubbleSec + ' dtk';
        el = document.getElementById('rngCommentBubbleScale');
        if (el) el.value = String(Math.round((state.commentBubbleScale || 0.45) * 100));
        el = document.getElementById('valCommentBubbleScale');
        if (el) el.textContent = Math.round((state.commentBubbleScale || 0.45) * 100) + '%';

        el = document.getElementById('chkLike');
        if (el) el.checked = state.chkLike;
        el = document.getElementById('selGenderMode');
        if (el) el.value = state.genderMode;
        el = document.getElementById('chkGpuEco');
        if (el) el.checked = state.gpuEcoMode;

        el = document.getElementById('rngBotCount');
        if (el) el.value = String(state.botCount);
        el = document.getElementById('valBotCount');
        if (el) el.textContent = String(state.botCount);

        el = document.getElementById('rngMaxViewers');
        if (el) el.value = String(state.maxViewers);
        el = document.getElementById('valMaxViewers');
        if (el) el.textContent = String(state.maxViewers);

        syncZoomUi();

        el = document.getElementById('rngWalkSpeed');
        if (el) el.value = String(Math.round(state.walkSpeedMult * 10));
        el = document.getElementById('valWalkSpeed');
        if (el) el.textContent = state.walkSpeedMult.toFixed(1) + 'x';

        el = document.getElementById('rngCharScale');
        if (el) el.value = String(Math.round(state.charScaleMult * 100));
        el = document.getElementById('valCharScale');
        if (el) el.textContent = Math.round(state.charScaleMult * 100) + '%';

        syncTieredLaneUi();
        syncGiftTriggerUi();
      }

      function syncTieredLaneUi() {
        var highMin = Math.max(2, Math.round(state.tierHighMinLikes || 1000));
        var midMin = Math.max(1, Math.min(highMin - 1, Math.round(state.tierMidMinLikes || 500)));
        state.tierHighMinLikes = highMin;
        state.tierMidMinLikes = midMin;

        var el = document.getElementById('chkTieredLanes');
        if (el) el.checked = state.tieredLanesEnabled;
        el = document.getElementById('chkShowLaneRings');
        if (el) el.checked = state.showLaneRings;
        el = document.getElementById('wrapTieredLaneConfig');
        if (el) el.style.display = state.tieredLanesEnabled ? 'flex' : 'none';
        el = document.getElementById('inpTierHighLikes');
        if (el && document.activeElement !== el) el.value = String(highMin);
        el = document.getElementById('inpTierMidLikes');
        if (el && document.activeElement !== el) el.value = String(midMin);
        el = document.getElementById('lblTierHighRange');
        if (el) el.textContent = highMin + '+ Like';
        el = document.getElementById('lblTierMidRange');
        if (el) el.textContent = midMin + ' – ' + (highMin - 1) + ' Like';
        el = document.getElementById('lblTierOuterRange');
        if (el) el.textContent = '1 – ' + Math.max(1, midMin - 1) + ' Like';
        el = document.getElementById('btnSimLikeHigh');
        if (el) el.textContent = '❤️ Uji Jalur 2 (' + highMin + '+)';
        el = document.getElementById('btnSimLikeMid');
        if (el) el.textContent = '❤️ Uji Jalur 3 (' + midMin + '+)';
      }

      function findGiftAssetImg(giftName) {
        var n = String(giftName || '').trim().toLowerCase();
        for (var i = 0; i < GIFT_ASSET_CATALOG.length; i++) {
          var g = GIFT_ASSET_CATALOG[i];
          if (g.label.toLowerCase() === n || n.indexOf(g.label.toLowerCase()) !== -1) {
            return g.img;
          }
        }
        if (n.indexOf('rose') !== -1) return 'img/tiktokgift/mawar.png';
        if (n.indexOf('finger') !== -1 || n.indexOf('hati') !== -1) return 'img/tiktokgift/fingerheart.png';
        if (n.indexOf('kopi') !== -1 || n.indexOf('coffee') !== -1) return 'img/tiktokgift/kopi.png';
        return 'img/tiktokgift/mawar.png';
      }

      function renderGiftGrid(containerId, activeName, onPick) {
        var grid = document.getElementById(containerId);
        if (!grid) return;
        grid.innerHTML = '';
        var cleanActive = String(activeName || '').trim().toLowerCase();
        for (var i = 0; i < GIFT_ASSET_CATALOG.length; i++) {
          (function (preset) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'gift-chip' + (preset.label.toLowerCase() === cleanActive ? ' active' : '');
            var img = document.createElement('img');
            img.src = './' + preset.img;
            img.alt = preset.label;
            var span = document.createElement('span');
            span.textContent = preset.label;
            btn.appendChild(img);
            btn.appendChild(span);
            btn.addEventListener('click', function () {
              onPick(preset);
            });
            grid.appendChild(btn);
          })(GIFT_ASSET_CATALOG[i]);
        }
      }

      function renderDoaRulesUi() {
        syncLegacyDoaFieldsFromPrimary();
        var container = document.getElementById('doaRulesContainer');
        if (!container) return;
        container.innerHTML = '';

        for (var i = 0; i < state.doaRules.length; i++) {
          (function (rule, idx) {
            var box = document.createElement('div');
            box.className = 'sub-box';
            box.dataset.doaRuleId = rule.id;

            var head = document.createElement('div');
            head.className = 'doa-rule-head';

            var switchLbl = document.createElement('label');
            switchLbl.className = 'switch-row';
            var titleSpan = document.createElement('span');
            if (idx === 0) {
              titleSpan.innerHTML = '<b>1. Pegang Kertas Doa</b>';
            } else {
              titleSpan.innerHTML = '<b>1.' + (idx + 1) + ' Pegang Kertas Doa ' + (idx + 1) + '</b>';
            }
            var chk = document.createElement('input');
            chk.type = 'checkbox';
            chk.checked = !!rule.enabled;
            chk.addEventListener('change', function (e) {
              rule.enabled = !!e.target.checked;
              syncLegacyDoaFieldsFromPrimary();
              persistSettings(true);
            });
            switchLbl.appendChild(titleSpan);
            switchLbl.appendChild(chk);
            head.appendChild(switchLbl);

            if (idx > 0) {
              var delBtn = document.createElement('button');
              delBtn.type = 'button';
              delBtn.className = 'doa-delete-btn';
              delBtn.textContent = '🗑️ Hapus';
              delBtn.addEventListener('click', function () {
                var pos = state.doaRules.indexOf(rule);
                if (pos > 0) {
                  state.doaRules.splice(pos, 1);
                  syncLegacyDoaFieldsFromPrimary();
                  persistSettings(true);
                  renderDoaRulesUi();
                  showToast('Pegang Kertas Doa ' + (idx + 1) + ' dihapus');
                }
              });
              head.appendChild(delBtn);
            }
            box.appendChild(head);

            var selMode = document.createElement('select');
            selMode.className = 'text-input';
            var optSpec = document.createElement('option');
            optSpec.value = 'specific';
            optSpec.textContent = 'Gift Tertentu (Pilih)';
            var optAll = document.createElement('option');
            optAll.value = 'all';
            optAll.textContent = 'Semua Gift TikTok';
            selMode.appendChild(optSpec);
            selMode.appendChild(optAll);
            selMode.value = rule.mode === 'all' ? 'all' : 'specific';
            box.appendChild(selMode);

            var wrapSpec = document.createElement('div');
            wrapSpec.style.display = rule.mode === 'all' ? 'none' : 'flex';
            wrapSpec.style.flexDirection = 'column';
            wrapSpec.style.gap = '6px';

            var selBar = document.createElement('div');
            selBar.className = 'selected-gift-bar';
            var imgSel = document.createElement('img');
            imgSel.src = './' + findGiftAssetImg(rule.giftName);
            imgSel.alt = 'Gift Doa ' + (idx + 1);
            var lblSel = document.createElement('span');
            lblSel.textContent = 'Gift Pemicu: ' + rule.giftName;
            selBar.appendChild(imgSel);
            selBar.appendChild(lblSel);
            wrapSpec.appendChild(selBar);

            var conflictWarn = document.createElement('div');
            conflictWarn.className = 'hint-note';
            conflictWarn.style.color = '#fbbf24';
            conflictWarn.style.display = 'none';
            var refreshConflictWarn = function () {
              var notes = [];
              if (rule.enabled && rule.mode !== 'all' && rule.giftName) {
                if (state.hajarGiftEnabled && state.hajarGiftMode !== 'all' && matchesGiftFilter('specific', state.hajarGiftName, rule.giftName)) {
                  notes.push('Cium Hajar Aswad');
                }
                if (state.kabahGiftEnabled && state.kabahGiftMode !== 'all' && matchesGiftFilter('specific', state.kabahGiftName, rule.giftName)) {
                  notes.push("Masuk Ka'bah");
                }
              }
              if (notes.length > 0) {
                conflictWarn.textContent = '⚠️ Gift sama dengan ' + notes.join(' & ') + ' — Pegang Kertas Doa akan jalan lebih dulu.';
                conflictWarn.style.display = 'block';
              } else {
                conflictWarn.style.display = 'none';
              }
            };
            refreshConflictWarn();
            wrapSpec.appendChild(conflictWarn);

            var gridEl = document.createElement('div');
            gridEl.className = 'gift-grid';
            var chipRefs = [];
            var renderLocalChips = function () {
              var cleanActive = String(rule.giftName || '').trim().toLowerCase();
              for (var c = 0; c < chipRefs.length; c++) {
                chipRefs[c].btn.classList.toggle('active', chipRefs[c].labelLower === cleanActive);
              }
            };
            for (var gIdx = 0; gIdx < GIFT_ASSET_CATALOG.length; gIdx++) {
              (function (preset) {
                var cBtn = document.createElement('button');
                cBtn.type = 'button';
                cBtn.className = 'gift-chip' + (preset.label.toLowerCase() === String(rule.giftName || '').trim().toLowerCase() ? ' active' : '');
                var cImg = document.createElement('img');
                cImg.src = './' + preset.img;
                cImg.alt = preset.label;
                var cSpan = document.createElement('span');
                cSpan.textContent = preset.label;
                cBtn.appendChild(cImg);
                cBtn.appendChild(cSpan);
                cBtn.addEventListener('click', function () {
                  rule.giftName = preset.label;
                  rule.mode = 'specific';
                  rule.enabled = true;
                  chk.checked = true;
                  selMode.value = 'specific';
                  wrapSpec.style.display = 'flex';
                  inpGift.value = rule.giftName;
                  lblSel.textContent = 'Gift Pemicu: ' + rule.giftName;
                  imgSel.src = './' + findGiftAssetImg(rule.giftName);
                  renderLocalChips();
                  refreshConflictWarn();
                  syncLegacyDoaFieldsFromPrimary();
                  persistSettings(true);
                });
                gridEl.appendChild(cBtn);
                chipRefs.push({ btn: cBtn, labelLower: preset.label.toLowerCase() });
              })(GIFT_ASSET_CATALOG[gIdx]);
            }
            wrapSpec.appendChild(gridEl);

            var inpGift = document.createElement('input');
            inpGift.type = 'text';
            inpGift.className = 'text-input';
            inpGift.value = rule.giftName;
            inpGift.placeholder = 'Atau ketik nama gift (misal: Finger Heart, TikTok, Donat)...';
            inpGift.addEventListener('input', function (e) {
              var v = e.target.value.trim();
              rule.giftName = v || 'Finger Heart';
              lblSel.textContent = 'Gift Pemicu: ' + rule.giftName;
              imgSel.src = './' + findGiftAssetImg(rule.giftName);
              renderLocalChips();
              refreshConflictWarn();
              syncLegacyDoaFieldsFromPrimary();
              scheduleAutoSave();
            });
            wrapSpec.appendChild(inpGift);
            box.appendChild(wrapSpec);

            selMode.addEventListener('change', function (e) {
              rule.mode = e.target.value === 'all' ? 'all' : 'specific';
              wrapSpec.style.display = rule.mode === 'all' ? 'none' : 'flex';
              refreshConflictWarn();
              syncLegacyDoaFieldsFromPrimary();
              persistSettings(true);
            });

            var txtGroup = document.createElement('div');
            txtGroup.className = 'slider-group';
            var txtHead = document.createElement('div');
            txtHead.className = 'slider-head';
            var txtLbl = document.createElement('span');
            txtLbl.textContent = 'Teks Doa ' + (idx === 0 ? '' : (idx + 1) + ' ') + '({Nama} = pemberi gift)';
            txtHead.appendChild(txtLbl);
            txtGroup.appendChild(txtHead);

            var txtArea = document.createElement('textarea');
            txtArea.rows = 3;
            txtArea.className = 'text-input';
            txtArea.style.resize = 'vertical';
            txtArea.style.fontFamily = 'inherit';
            txtArea.style.lineHeight = '1.3';
            txtArea.value = rule.text || DEFAULT_DOA_TEXT;
            txtArea.addEventListener('input', function (e) {
              rule.text = e.target.value.trim() || DEFAULT_DOA_TEXT;
              doaPaperStampCache.clear();
              doaInteriorTextCache.clear();
              doaPopCardCache.clear();
              syncLegacyDoaFieldsFromPrimary();
              scheduleAutoSave();
            });
            txtGroup.appendChild(txtArea);
            box.appendChild(txtGroup);

            var durGroup = document.createElement('div');
            durGroup.className = 'slider-group';
            var durHead = document.createElement('div');
            durHead.className = 'slider-head';
            var durLbl = document.createElement('span');
            durLbl.textContent = 'Durasi Pegang Kertas Doa' + (idx === 0 ? '' : ' ' + (idx + 1));
            var durVal = document.createElement('span');
            durVal.className = 'slider-val';
            durVal.textContent = (rule.durationSec || 8) + ' dtk';
            durHead.appendChild(durLbl);
            durHead.appendChild(durVal);
            durGroup.appendChild(durHead);

            var rngDur = document.createElement('input');
            rngDur.type = 'range';
            rngDur.min = '4';
            rngDur.max = '30';
            rngDur.step = '1';
            rngDur.value = String(rule.durationSec || 8);
            rngDur.addEventListener('input', function (e) {
              var val = parseInt(e.target.value, 10) || 8;
              rule.durationSec = Math.max(4, Math.min(30, val));
              durVal.textContent = rule.durationSec + ' dtk';
              syncLegacyDoaFieldsFromPrimary();
              scheduleAutoSave();
            });
            durGroup.appendChild(rngDur);
            box.appendChild(durGroup);

            var simBtn = document.createElement('button');
            simBtn.type = 'button';
            simBtn.className = 'action-btn green full';
            simBtn.textContent = '🤲 Uji Animasi Pegang Kertas Doa' + (idx === 0 ? '' : ' ' + (idx + 1));
            simBtn.addEventListener('click', function () {
              var simNames = ['Ahmad', 'Siti', 'Budi', 'Aisyah', 'Umar', 'Fatimah', 'Hassan', 'Nurul'];
              var simIdx = (state.nextJoinId || 1);
              var name = simNames[(simIdx - 1) % simNames.length] + '_' + simIdx;
              var simGift = rule.mode === 'all' ? 'Finger Heart' : (rule.giftName || 'Finger Heart');
              var v = ensureOrCreateGiftViewer({
                uniqueId: name.toLowerCase(),
                nickname: name,
                gender: detectGenderFromName(name, name.toLowerCase()) || (simIdx % 2 === 0 ? 'female' : 'male')
              });
              triggerDoaPaperForViewer(v, simGift, Date.now(), rule);
              closeDrawer();
              showToast('🤲 ' + v.username + ' memegang Kertas Doa ' + (idx + 1) + ' (' + simGift + ')');
            });
            box.appendChild(simBtn);

            container.appendChild(box);
          })(state.doaRules[i], i);
        }

        var addBtn = document.getElementById('btnAddDoaRule');
        if (addBtn) {
          var nextNum = state.doaRules.length + 1;
          addBtn.disabled = state.doaRules.length >= MAX_DOA_RULES;
          addBtn.textContent = state.doaRules.length >= MAX_DOA_RULES
            ? ('Maksimal ' + MAX_DOA_RULES + ' Pegang Kertas Doa')
            : ('➕ Tambah Pegang Kertas Doa ' + nextNum);
        }
      }

      function syncGiftTriggerUi() {
        var el = document.getElementById('chkGiftSpotlight');
        if (el) el.checked = state.spotlightEnabled;
        el = document.getElementById('selSpotlightMode');
        if (el) el.value = state.spotlightMode;
        el = document.getElementById('wrapSpotlightCrowd');
        if (el) el.style.display = (state.spotlightEnabled && state.spotlightMode === 'crowd') ? 'flex' : 'none';
        el = document.getElementById('rngSpotlightMinCrowd');
        if (el) el.value = String(state.spotlightMinCrowd);
        el = document.getElementById('valSpotlightMinCrowd');
        if (el) el.textContent = state.spotlightMinCrowd + ' Jamaah';

        // 1. Pegang Kertas Doa Master ON/OFF & rules (1, 2, 3, ...)
        var doaOn = !!state.doaMasterEnabled;
        el = document.getElementById('chkDoaMasterEnabled');
        if (el) el.checked = doaOn;
        el = document.getElementById('badgeDoaMasterStatus');
        if (el) {
          el.textContent = doaOn ? 'ON' : 'OFF';
          el.className = 'status-pill ' + (doaOn ? 'on' : 'off');
        }
        el = document.getElementById('hintDoaMasterOff');
        if (el) el.style.display = doaOn ? 'none' : 'block';
        el = document.getElementById('wrapDoaRulesSection');
        if (el) el.style.display = doaOn ? 'flex' : 'none';
        renderDoaRulesUi();

        // 2. Cium Hajar Aswad
        el = document.getElementById('chkHajarGift');
        if (el) el.checked = state.hajarGiftEnabled;
        el = document.getElementById('selHajarGiftMode');
        if (el) el.value = state.hajarGiftMode;
        el = document.getElementById('wrapHajarGiftSpecific');
        if (el) el.style.display = state.hajarGiftMode === 'all' ? 'none' : 'flex';
        el = document.getElementById('inpHajarGiftName');
        if (el) el.value = state.hajarGiftName;
        el = document.getElementById('lblHajarSelectedGift');
        if (el) el.textContent = 'Gift Pemicu: ' + state.hajarGiftName;
        el = document.getElementById('imgHajarSelectedGift');
        if (el) el.src = './' + findGiftAssetImg(state.hajarGiftName);
        el = document.getElementById('rngHajarStaySec');
        if (el) el.value = String(state.hajarStaySec);
        el = document.getElementById('valHajarStaySec');
        if (el) el.textContent = Number(state.hajarStaySec).toFixed(1) + ' dtk';

        renderGiftGrid('gridHajarGift', state.hajarGiftName, function (preset) {
          state.hajarGiftName = preset.label;
          state.hajarGiftMode = 'specific';
          state.hajarGiftEnabled = true;
          persistSettings(true);
          syncGiftTriggerUi();
        });

        // 3. Masuk Ka'bah
        el = document.getElementById('chkKabahGift');
        if (el) el.checked = state.kabahGiftEnabled;
        el = document.getElementById('selKabahGiftMode');
        if (el) el.value = state.kabahGiftMode;
        el = document.getElementById('wrapKabahGiftSpecific');
        if (el) el.style.display = state.kabahGiftMode === 'all' ? 'none' : 'flex';
        el = document.getElementById('inpKabahGiftName');
        if (el) el.value = state.kabahGiftName;
        el = document.getElementById('lblKabahSelectedGift');
        if (el) el.textContent = 'Gift Pemicu: ' + state.kabahGiftName;
        el = document.getElementById('imgKabahSelectedGift');
        if (el) el.src = './' + findGiftAssetImg(state.kabahGiftName);
        el = document.getElementById('rngKabahStaySec');
        if (el) el.value = String(state.kabahStaySec);
        el = document.getElementById('valKabahStaySec');
        if (el) el.textContent = Number(state.kabahStaySec).toFixed(1) + ' dtk';

        renderGiftGrid('gridKabahGift', state.kabahGiftName, function (preset) {
          state.kabahGiftName = preset.label;
          state.kabahGiftMode = 'specific';
          state.kabahGiftEnabled = true;
          persistSettings(true);
          syncGiftTriggerUi();
        });
      }

      function syncZoomUi() {
        var pct = Math.round(state.cameraZoom * 100);
        var rng = document.getElementById('rngCameraZoom');
        if (rng) rng.value = String(pct);
        var val = document.getElementById('valCameraZoom');
        if (val) val.textContent = pct + '%';
        var hudLbl = document.getElementById('lblHudZoom');
        if (hudLbl) hudLbl.textContent = pct + '%';
      }

      function setCameraZoom(nextZoom, resetPan) {
        state.cameraZoom = Math.max(0.65, Math.min(2.2, Math.round(nextZoom * 100) / 100));
        if (resetPan || state.cameraZoom <= 1.0) {
          state.cameraPanX = 0;
          state.cameraPanY = 0;
        } else {
          clampCameraPan();
        }
        syncZoomUi();
      }

      function openDrawer() {
        var drawer = document.getElementById('settingsDrawer');
        var backdrop = document.getElementById('drawerBackdrop');
        if (drawer) drawer.classList.add('open');
        if (backdrop) backdrop.classList.add('open');
      }

      function closeDrawer() {
        var drawer = document.getElementById('settingsDrawer');
        var backdrop = document.getElementById('drawerBackdrop');
        if (drawer) drawer.classList.remove('open');
        if (backdrop) backdrop.classList.remove('open');
        persistSettings(true);
      }

      function bindUiEvents() {
        var backdrop = document.getElementById('drawerBackdrop');
        var stage = document.getElementById('stage');

        document.getElementById('btnOpenSettings')?.addEventListener('click', openDrawer);
        document.getElementById('btnCloseSettings')?.addEventListener('click', closeDrawer);
        backdrop?.addEventListener('click', closeDrawer);

        document.getElementById('btnToggleHud')?.addEventListener('click', function () {
          state.hudHidden = !state.hudHidden;
          if (stage) stage.classList.toggle('hud-hidden', state.hudHidden);
        });

        document.getElementById('btnRestoreHud')?.addEventListener('click', function () {
          state.hudHidden = false;
          if (stage) stage.classList.remove('hud-hidden');
          openDrawer();
        });

        var sampleNames = ['Ahmad', 'Siti', 'Fajar', 'Aisyah', 'Rizky', 'Nurul', 'Budi', 'Fatimah'];
        var simCounter = 0;

        function runSimulatedJoin() {
          simCounter += 1;
          var name = sampleNames[(simCounter - 1) % sampleNames.length] + '_' + simCounter;
          var simUid = name.toLowerCase();
          var detectedGender = detectGenderFromName(name, simUid) || (simCounter % 2 === 0 ? 'female' : 'male');
          handleViewerJoin({
            uniqueId: simUid,
            nickname: name,
            gender: detectedGender
          });
          showToast(name + ' bergabung (' + (detectedGender === 'female' ? 'Wanita' : 'Pria') + ')');
        }

        document.getElementById('btnQuickJoinTest')?.addEventListener('click', runSimulatedJoin);
        document.getElementById('btnSimJoin')?.addEventListener('click', runSimulatedJoin);

        document.getElementById('btnSimLike')?.addEventListener('click', function () {
          var target = state.viewers.length > 0
            ? state.viewers[Math.floor(Math.random() * state.viewers.length)]
            : null;
          if (target) {
            handleViewerLike({
              uniqueId: target.uid,
              nickname: target.username,
              avatarUrl: target.avatarUrl,
              likeCount: 1
            });
            showToast('❤️ 1 Love melayang di atas ' + target.username);
          } else {
            simCounter += 1;
            var name = sampleNames[(simCounter - 1) % sampleNames.length] + '_' + simCounter;
            handleViewerLike({
              uniqueId: name.toLowerCase(),
              nickname: name,
              gender: detectGenderFromName(name, name.toLowerCase()) || (simCounter % 2 === 0 ? 'female' : 'male'),
              likeCount: 1
            });
            showToast('❤️ 1 Love melayang di atas ' + name);
          }
        });

        document.getElementById('btnSimComment')?.addEventListener('click', function () {
          var inp = document.getElementById('inpSimComment');
          var text = inp ? inp.value.trim() : '';
          if (!text) return;
          var target = state.viewers.length > 0
            ? state.viewers[Math.floor(Math.random() * state.viewers.length)]
            : null;
          if (target) {
            handleViewerChat({
              uniqueId: target.uid,
              nickname: target.username,
              avatarUrl: target.avatarUrl,
              comment: text
            });
          } else {
            simCounter += 1;
            handleViewerChat({
              uniqueId: 'tamu_' + simCounter,
              nickname: 'Tamu_' + simCounter,
              comment: text
            });
          }
        });

        document.getElementById('btnSimKabahGift')?.addEventListener('click', function () {
          simCounter += 1;
          var name = sampleNames[(simCounter - 1) % sampleNames.length] + '_' + simCounter;
          var simGift = state.kabahGiftMode === 'all' ? 'Mawar' : state.kabahGiftName;
          var v = ensureOrCreateGiftViewer({
            uniqueId: name.toLowerCase(),
            nickname: name,
            gender: detectGenderFromName(name, name.toLowerCase()) || (simCounter % 2 === 0 ? 'female' : 'male')
          });
          triggerKabahDoorVisit(v, Date.now());
          enqueueGiftSpotlight('kabah', v, simGift, (state.kabahStaySec || 4.0) * 1000 + 1600, true);
          closeDrawer();
          showToast('🕌 ' + v.username + ' Memasuki Kabah (' + simGift + ')');
        });

        document.getElementById('chkDoaMasterEnabled')?.addEventListener('change', function (e) {
          state.doaMasterEnabled = !!e.target.checked;
          if (!state.doaMasterEnabled) {
            for (var vi = 0; vi < state.viewers.length; vi++) {
              var vw = state.viewers[vi];
              if (!vw) continue;
              vw.doaUntil = 0;
              vw.doaVisit = null;
              vw.pendingDoa = null;
            }
          }
          syncGiftTriggerUi();
          persistSettings(true);
          showToast(state.doaMasterEnabled
            ? 'Trigger Pegang Kertas Doa: ON (Aktif)'
            : 'Trigger Pegang Kertas Doa: OFF (Nonaktif)');
        });

        document.getElementById('btnAddDoaRule')?.addEventListener('click', function () {
          if (state.doaRules.length >= MAX_DOA_RULES) {
            showToast('Maksimal ' + MAX_DOA_RULES + ' Pegang Kertas Doa');
            return;
          }
          var nextIdx = state.doaRules.length;
          var newGift = pickUnusedGiftForNewDoaRule();
          var presetText = EXTRA_DOA_PRESET_TEXTS[nextIdx % EXTRA_DOA_PRESET_TEXTS.length];
          state.doaRules.push({
            id: 'doa_' + Date.now() + '_' + (nextIdx + 1),
            enabled: true,
            mode: 'specific',
            giftName: newGift,
            durationSec: 8,
            text: presetText
          });
          syncLegacyDoaFieldsFromPrimary();
          persistSettings(true);
          renderDoaRulesUi();
          showToast('➕ Pegang Kertas Doa ' + (nextIdx + 1) + ' ditambahkan (' + newGift + ')');
        });

        document.getElementById('btnSimHajarGift')?.addEventListener('click', function () {
          simCounter += 1;
          var name = sampleNames[(simCounter - 1) % sampleNames.length] + '_' + simCounter;
          var simGift = state.hajarGiftMode === 'all' ? 'Kopi' : state.hajarGiftName;
          var v = ensureOrCreateGiftViewer({
            uniqueId: name.toLowerCase(),
            nickname: name,
            gender: detectGenderFromName(name, name.toLowerCase()) || (simCounter % 2 === 0 ? 'female' : 'male')
          });
          triggerHajarAswadVisit(v, Date.now());
          enqueueGiftSpotlight('hajar', v, simGift, (state.hajarStaySec || 3.5) * 1000 + 1200, true);
          closeDrawer();
          showToast('🕋 ' + v.username + ' Mencium Hajar Aswad (' + simGift + ')');
        });

        document.getElementById('chkGiftSpotlight')?.addEventListener('change', function (e) {
          state.spotlightEnabled = !!e.target.checked;
          if (!state.spotlightEnabled) clearGiftSpotlight();
          persistSettings(true);
          syncGiftTriggerUi();
        });
        document.getElementById('selSpotlightMode')?.addEventListener('change', function (e) {
          state.spotlightMode = e.target.value === 'always' ? 'always' : 'crowd';
          persistSettings(true);
          syncGiftTriggerUi();
        });
        document.getElementById('rngSpotlightMinCrowd')?.addEventListener('input', function (e) {
          var v = parseInt(e.target.value, 10);
          state.spotlightMinCrowd = isNaN(v) ? 20 : Math.max(5, Math.min(200, v));
          var lbl = document.getElementById('valSpotlightMinCrowd');
          if (lbl) lbl.textContent = state.spotlightMinCrowd + ' Jamaah';
          scheduleAutoSave();
        });

        document.getElementById('chkKabahGift')?.addEventListener('change', function (e) {
          state.kabahGiftEnabled = !!e.target.checked;
          persistSettings(true);
          renderDoaRulesUi();
        });
        document.getElementById('selKabahGiftMode')?.addEventListener('change', function (e) {
          state.kabahGiftMode = e.target.value === 'all' ? 'all' : 'specific';
          persistSettings(true);
          syncGiftTriggerUi();
        });
        document.getElementById('inpKabahGiftName')?.addEventListener('input', function (e) {
          var v = e.target.value.trim();
          state.kabahGiftName = v || 'Mawar';
          var lbl = document.getElementById('lblKabahSelectedGift');
          if (lbl) lbl.textContent = 'Gift Pemicu: ' + state.kabahGiftName;
          var im = document.getElementById('imgKabahSelectedGift');
          if (im) im.src = './' + findGiftAssetImg(state.kabahGiftName);
          scheduleAutoSave();
        });
        document.getElementById('rngKabahStaySec')?.addEventListener('input', function (e) {
          var val = parseFloat(e.target.value) || 4.0;
          state.kabahStaySec = Math.max(3.0, Math.min(5.0, val));
          var lbl = document.getElementById('valKabahStaySec');
          if (lbl) lbl.textContent = state.kabahStaySec.toFixed(1) + ' dtk';
          scheduleAutoSave();
        });

        document.getElementById('chkHajarGift')?.addEventListener('change', function (e) {
          state.hajarGiftEnabled = !!e.target.checked;
          persistSettings(true);
          renderDoaRulesUi();
        });
        document.getElementById('selHajarGiftMode')?.addEventListener('change', function (e) {
          state.hajarGiftMode = e.target.value === 'all' ? 'all' : 'specific';
          persistSettings(true);
          syncGiftTriggerUi();
        });
        document.getElementById('inpHajarGiftName')?.addEventListener('input', function (e) {
          var v = e.target.value.trim();
          state.hajarGiftName = v || 'Kopi';
          var lbl = document.getElementById('lblHajarSelectedGift');
          if (lbl) lbl.textContent = 'Gift Pemicu: ' + state.hajarGiftName;
          var im = document.getElementById('imgHajarSelectedGift');
          if (im) im.src = './' + findGiftAssetImg(state.hajarGiftName);
          scheduleAutoSave();
        });
        document.getElementById('rngHajarStaySec')?.addEventListener('input', function (e) {
          var val = parseFloat(e.target.value) || 3.5;
          state.hajarStaySec = Math.max(2.0, Math.min(5.0, val));
          var lbl = document.getElementById('valHajarStaySec');
          if (lbl) lbl.textContent = state.hajarStaySec.toFixed(1) + ' dtk';
          scheduleAutoSave();
        });

        document.getElementById('btnResetViewers')?.addEventListener('click', function () {
          state.viewers = [];
          state.floatingHearts = [];
          viewerTierStats.clear();
          clearGiftSpotlight();
          state.doorOpenProgress = 0;
          state.hajarGlowProgress = 0;
          updatePilgrimCounterUi(Date.now(), true);
          showToast('Jamaah penonton & status Mabrur direset');
        });

        document.getElementById('chkTieredLanes')?.addEventListener('change', function (e) {
          state.tieredLanesEnabled = !!e.target.checked;
          syncTieredLaneUi();
          rebuildArenaCaches();
        });

        document.getElementById('chkShowLaneRings')?.addEventListener('change', function (e) {
          state.showLaneRings = !!e.target.checked;
          rebuildArenaCaches();
          persistSettings(true);
        });

        document.getElementById('inpTierHighLikes')?.addEventListener('input', function (e) {
          var v = parseInt(e.target.value, 10);
          if (isNaN(v) || v < 2) return;
          state.tierHighMinLikes = Math.max(2, Math.min(1000000, v));
          if (state.tierMidMinLikes >= state.tierHighMinLikes) {
            state.tierMidMinLikes = Math.max(1, state.tierHighMinLikes - 1);
          }
          syncTieredLaneUi();
          rebuildArenaCaches();
        });

        document.getElementById('inpTierMidLikes')?.addEventListener('input', function (e) {
          var v = parseInt(e.target.value, 10);
          if (isNaN(v) || v < 1) return;
          var maxMid = Math.max(1, (state.tierHighMinLikes || 1000) - 1);
          state.tierMidMinLikes = Math.max(1, Math.min(maxMid, v));
          syncTieredLaneUi();
          rebuildArenaCaches();
        });

        document.getElementById('btnSimVip')?.addEventListener('click', function () {
          simCounter += 1;
          var name = sampleNames[(simCounter - 1) % sampleNames.length] + '_' + simCounter;
          var v = ensureOrCreateGiftViewer({
            uniqueId: name.toLowerCase(),
            nickname: name,
            gender: detectGenderFromName(name, name.toLowerCase()) || (simCounter % 2 === 0 ? 'female' : 'male')
          });
          v.lane = computeTargetLaneForPilgrim(v);
          v.highlightUntil = Date.now() + 3000;
          closeDrawer();
          showToast('★ ' + v.username + ' masuk Jalur Mabrur (Bingkai Mabrur)');
        });

        document.getElementById('btnSimLikeHigh')?.addEventListener('click', function () {
          simCounter += 1;
          var name = sampleNames[(simCounter - 1) % sampleNames.length] + '_' + simCounter;
          var targetLikes = state.tierHighMinLikes || 1000;
          handleViewerLike({
            uniqueId: name.toLowerCase(),
            nickname: name,
            gender: detectGenderFromName(name, name.toLowerCase()) || (simCounter % 2 === 0 ? 'female' : 'male'),
            likeCount: 3,
            userTotalLikes: targetLikes
          });
          closeDrawer();
          showToast('❤️ ' + name + ' (' + targetLikes + ' Like) di Jalur 2');
        });

        document.getElementById('btnSimLikeMid')?.addEventListener('click', function () {
          simCounter += 1;
          var name = sampleNames[(simCounter - 1) % sampleNames.length] + '_' + simCounter;
          var targetLikes = state.tierMidMinLikes || 500;
          handleViewerLike({
            uniqueId: name.toLowerCase(),
            nickname: name,
            gender: detectGenderFromName(name, name.toLowerCase()) || (simCounter % 2 === 0 ? 'female' : 'male'),
            likeCount: 2,
            userTotalLikes: targetLikes
          });
          closeDrawer();
          showToast('❤️ ' + name + ' (' + targetLikes + ' Like) di Jalur 3');
        });

        document.getElementById('btnConnectRoom')?.addEventListener('click', function () {
          var inp = document.getElementById('inpRoom');
          var val = inp ? inp.value.trim() : '';
          if (val) {
            connectSocket(val);
            showToast('Menghubungkan ke @' + val.replace(/^@/, ''));
          }
        });

        document.getElementById('chkJoin')?.addEventListener('change', function (e) {
          state.chkJoin = !!e.target.checked;
        });

        document.getElementById('rngJoinBubbleSec')?.addEventListener('input', function (e) {
          var val = parseInt(e.target.value, 10) || 20;
          state.joinBubbleSec = Math.max(1, Math.min(60, val));
          var lbl = document.getElementById('valJoinBubbleSec');
          if (lbl) lbl.textContent = state.joinBubbleSec + ' dtk';
          scheduleAutoSave();
        });

        document.getElementById('rngJoinBubbleScale')?.addEventListener('input', function (e) {
          var pct = parseInt(e.target.value, 10) || 45;
          var clamped = Math.max(25, Math.min(150, pct));
          state.joinBubbleScale = clamped / 100;
          var lbl = document.getElementById('valJoinBubbleScale');
          if (lbl) lbl.textContent = clamped + '%';
          scheduleAutoSave();
        });

        document.getElementById('chkChat')?.addEventListener('change', function (e) {
          state.chkChat = !!e.target.checked;
          persistSettings(true);
        });

        document.getElementById('rngCommentBubbleSec')?.addEventListener('input', function (e) {
          var val = parseInt(e.target.value, 10) || 20;
          state.commentBubbleSec = Math.max(1, Math.min(60, val));
          var lbl = document.getElementById('valCommentBubbleSec');
          if (lbl) lbl.textContent = state.commentBubbleSec + ' dtk';
          scheduleAutoSave();
        });

        document.getElementById('rngCommentBubbleScale')?.addEventListener('input', function (e) {
          var pct = parseInt(e.target.value, 10) || 45;
          var clamped = Math.max(25, Math.min(150, pct));
          state.commentBubbleScale = clamped / 100;
          var lbl = document.getElementById('valCommentBubbleScale');
          if (lbl) lbl.textContent = clamped + '%';
          scheduleAutoSave();
        });

        document.getElementById('chkLike')?.addEventListener('change', function (e) {
          state.chkLike = !!e.target.checked;
        });

        document.getElementById('selGenderMode')?.addEventListener('change', function (e) {
          var val = String(e.target.value || 'auto');
          state.genderMode = (val === 'comment_only') ? 'comment_only' : 'auto';
        });

        document.getElementById('chkGpuEco')?.addEventListener('change', function (e) {
          state.gpuEcoMode = !!e.target.checked;
          syncCanvasSizeIfNeeded(true);
        });

        document.getElementById('rngBotCount')?.addEventListener('input', function (e) {
          var v = parseInt(e.target.value, 10);
          state.botCount = isNaN(v) ? 12 : Math.max(1, Math.min(100, v));
          var lbl = document.getElementById('valBotCount');
          if (lbl) lbl.textContent = String(state.botCount);
          syncAmbientBotPool();
          updatePilgrimCounterUi(Date.now(), true);
        });

        document.getElementById('rngMaxViewers')?.addEventListener('input', function (e) {
          var v = parseInt(e.target.value, 10);
          state.maxViewers = isNaN(v) ? 30 : Math.max(10, Math.min(1000, v));
          var lbl = document.getElementById('valMaxViewers');
          if (lbl) lbl.textContent = String(state.maxViewers);
          enforceViewerCap();
        });

        document.getElementById('rngCameraZoom')?.addEventListener('input', function (e) {
          var pct = parseInt(e.target.value, 10);
          if (!isNaN(pct)) setCameraZoom(pct / 100, false);
        });

        document.getElementById('btnHudZoomOut')?.addEventListener('click', function () {
          setCameraZoom(state.cameraZoom - 0.10, false);
        });
        document.getElementById('btnHudZoomIn')?.addEventListener('click', function () {
          setCameraZoom(state.cameraZoom + 0.10, false);
        });
        document.getElementById('lblHudZoom')?.addEventListener('click', function () {
          setCameraZoom(1.0, true);
          showToast('Zoom kamera direset ke 100%');
        });
        document.getElementById('btnSetZoomOut')?.addEventListener('click', function () {
          setCameraZoom(state.cameraZoom - 0.10, false);
        });
        document.getElementById('btnSetZoomReset')?.addEventListener('click', function () {
          setCameraZoom(1.0, true);
        });
        document.getElementById('btnSetZoomIn')?.addEventListener('click', function () {
          setCameraZoom(state.cameraZoom + 0.10, false);
        });

        // Mouse wheel, pinch-to-zoom, drag pan & double-tap zoom reset on canvas
        if (canvas) {
          var pinchStartDist = 0;
          var pinchStartZoom = 1.0;
          var dragActive = false;
          var dragLastX = 0;
          var dragLastY = 0;
          var lastTapMs = 0;

          canvas.addEventListener('wheel', function (e) {
            e.preventDefault();
            var step = e.deltaY < 0 ? 0.08 : -0.08;
            setCameraZoom(state.cameraZoom + step, false);
          }, { passive: false });

          canvas.addEventListener('mousedown', function (e) {
            if (state.cameraZoom <= 1.0) return;
            dragActive = true;
            dragLastX = e.clientX;
            dragLastY = e.clientY;
          });

          window.addEventListener('mousemove', function (e) {
            if (!dragActive) return;
            var scale = window.__responsive916Scale || 1;
            state.cameraPanX += (e.clientX - dragLastX) / scale;
            state.cameraPanY += (e.clientY - dragLastY) / scale;
            dragLastX = e.clientX;
            dragLastY = e.clientY;
            clampCameraPan();
          });

          window.addEventListener('mouseup', function () {
            dragActive = false;
          });

          canvas.addEventListener('touchstart', function (e) {
            if (e.touches.length === 2) {
              var dx = e.touches[0].clientX - e.touches[1].clientX;
              var dy = e.touches[0].clientY - e.touches[1].clientY;
              pinchStartDist = Math.hypot(dx, dy) || 1;
              pinchStartZoom = state.cameraZoom;
              dragActive = false;
            } else if (e.touches.length === 1) {
              var now = Date.now();
              if (now - lastTapMs < 280) {
                setCameraZoom(1.0, true);
                lastTapMs = 0;
              } else {
                lastTapMs = now;
              }
              if (state.cameraZoom > 1.0) {
                dragActive = true;
                dragLastX = e.touches[0].clientX;
                dragLastY = e.touches[0].clientY;
              }
            }
          }, { passive: true });

          canvas.addEventListener('touchmove', function (e) {
            if (e.touches.length === 2 && pinchStartDist > 0) {
              e.preventDefault();
              var dx = e.touches[0].clientX - e.touches[1].clientX;
              var dy = e.touches[0].clientY - e.touches[1].clientY;
              var dist = Math.hypot(dx, dy);
              setCameraZoom(pinchStartZoom * (dist / pinchStartDist), false);
            } else if (e.touches.length === 1 && dragActive && state.cameraZoom > 1.0) {
              e.preventDefault();
              var scale = window.__responsive916Scale || 1;
              state.cameraPanX += (e.touches[0].clientX - dragLastX) / scale;
              state.cameraPanY += (e.touches[0].clientY - dragLastY) / scale;
              dragLastX = e.touches[0].clientX;
              dragLastY = e.touches[0].clientY;
              clampCameraPan();
            }
          }, { passive: false });

          canvas.addEventListener('touchend', function (e) {
            if (e.touches.length < 2) pinchStartDist = 0;
            if (e.touches.length === 0) dragActive = false;
          }, { passive: true });
        }

        document.getElementById('rngWalkSpeed')?.addEventListener('input', function (e) {
          var raw = parseInt(e.target.value, 10) || 10;
          state.walkSpeedMult = raw / 10;
          var lbl = document.getElementById('valWalkSpeed');
          if (lbl) lbl.textContent = state.walkSpeedMult.toFixed(1) + 'x';
        });

        document.getElementById('rngCharScale')?.addEventListener('input', function (e) {
          var raw = parseInt(e.target.value, 10) || 100;
          state.charScaleMult = raw / 100;
          var lbl = document.getElementById('valCharScale');
          if (lbl) lbl.textContent = raw + '%';
        });

        document.getElementById('btnSaveSettings')?.addEventListener('click', function () {
          persistSettings(false);
        });
      }

      // Remove solid white studio background around character once during GIF decode (preserves white ihram)
      function stripOuterWhiteBg(imgData, w, h) {
        var d = imgData.data;
        var total = w * h;
        var visited = new Uint8Array(total);
        var queue = new Int32Array(total);
        var head = 0;
        var tail = 0;

        function isWhiteBg(pIdx) {
          var o = pIdx * 4;
          var a = d[o + 3];
          if (a < 20) return true;
          var r = d[o];
          var g = d[o + 1];
          var b = d[o + 2];
          var minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
          var maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
          return minC >= 224 && (maxC - minC) <= 28;
        }

        var x, y, idx;
        for (x = 0; x < w; x++) {
          idx = x;
          if (!visited[idx] && isWhiteBg(idx)) { visited[idx] = 1; queue[tail++] = idx; }
          idx = (h - 1) * w + x;
          if (!visited[idx] && isWhiteBg(idx)) { visited[idx] = 1; queue[tail++] = idx; }
        }
        for (y = 0; y < h; y++) {
          idx = y * w;
          if (!visited[idx] && isWhiteBg(idx)) { visited[idx] = 1; queue[tail++] = idx; }
          idx = y * w + (w - 1);
          if (!visited[idx] && isWhiteBg(idx)) { visited[idx] = 1; queue[tail++] = idx; }
        }

        while (head < tail) {
          var cur = queue[head++];
          var cx = cur % w;
          var cy = (cur - cx) / w;
          if (cx > 0) {
            var l = cur - 1;
            if (!visited[l] && isWhiteBg(l)) { visited[l] = 1; queue[tail++] = l; }
          }
          if (cx + 1 < w) {
            var ri = cur + 1;
            if (!visited[ri] && isWhiteBg(ri)) { visited[ri] = 1; queue[tail++] = ri; }
          }
          if (cy > 0) {
            var u = cur - w;
            if (!visited[u] && isWhiteBg(u)) { visited[u] = 1; queue[tail++] = u; }
          }
          if (cy + 1 < h) {
            var dn = cur + w;
            if (!visited[dn] && isWhiteBg(dn)) { visited[dn] = 1; queue[tail++] = dn; }
          }
        }

        for (var i = 0; i < total; i++) {
          if (visited[i]) {
            d[i * 4 + 3] = 0;
          } else {
            // Soft 1px edge despill/feather where character outline borders cleared background
            var px = i % w;
            var py = (i - px) / w;
            if (
              (px > 0 && visited[i - 1]) ||
              (px + 1 < w && visited[i + 1]) ||
              (py > 0 && visited[i - w]) ||
              (py + 1 < h && visited[i + w])
            ) {
              var o = i * 4;
              var lum = (d[o] + d[o + 1] + d[o + 2]) / 3;
              if (lum > 195) d[o + 3] = Math.min(d[o + 3], 130);
            }
          }
        }
      }

      function decodeGifSpritePack(url, onReady, retryCount) {
        var tries = retryCount || 0;
        if (typeof window.gifler !== 'function') {
          if (tries < 25) {
            setTimeout(function () {
              decodeGifSpritePack(url, onReady, tries + 1);
            }, 120);
          }
          return;
        }
        try {
          window.gifler(url).get(function (anim) {
            try {
              if (!anim || !anim._frames || anim._frames.length === 0) return;
              var rawW = anim.width || 640;
              var rawH = anim.height || 360;

              var compCanvas = createOffscreenCanvas(rawW, rawH);
              var compCtx = compCanvas.getContext('2d');

              // Tight crop window covering all 30 frames of 640x360 pilgrim GIFs -> compact 96x152 VRAM frames
              var cropX = Math.min(195, Math.max(0, Math.floor(rawW * 0.305)));
              var cropY = Math.min(4, Math.max(0, Math.floor(rawH * 0.011)));
              var cropW = Math.min(224, rawW - cropX);
              var cropH = Math.min(354, rawH - cropY);
              var outW = 96;
              var outH = 152;

              var cropCanvas = createOffscreenCanvas(cropW, cropH);
              var cropCtx = cropCanvas.getContext('2d');

              var frames = [];
              var cumDelays = [];
              var totalMs = 0;

              for (var i = 0; i < anim._frames.length; i++) {
                var f = anim._frames[i];
                var prevBackup = f.disposal === 3 ? compCtx.getImageData(0, 0, rawW, rawH) : null;

                var bufCanvas = window.gifler.createBufferCanvas(f, rawW, rawH);
                compCtx.drawImage(bufCanvas, f.x, f.y);

                var cropData = compCtx.getImageData(cropX, cropY, cropW, cropH);
                stripOuterWhiteBg(cropData, cropW, cropH);
                cropCtx.putImageData(cropData, 0, 0);

                var smallCanvas = createOffscreenCanvas(outW, outH);
                var smallCtx = smallCanvas.getContext('2d');
                smallCtx.drawImage(cropCanvas, 0, 0, cropW, cropH, 0, 0, outW, outH);
                frames.push(smallCanvas);

                var delayMs = Math.max(50, (f.delay || 10) * 10);
                totalMs += delayMs;
                cumDelays.push(totalMs);

                if (f.disposal === 2) {
                  compCtx.clearRect(f.x, f.y, f.width, f.height);
                } else if (f.disposal === 3 && prevBackup) {
                  compCtx.putImageData(prevBackup, 0, 0);
                }
              }

              if (frames.length > 0) {
                onReady({
                  frames: frames,
                  cumDelays: cumDelays,
                  totalDurationMs: Math.max(100, totalMs)
                });
              }
            } catch (err) {}
          });
        } catch (err) {}
      }

      // Row-adaptive outer flood-fill for beige/grey studio backdrop in Hajar Aswad kissing GIFs
      function stripOuterStudioBg(fullImgData, cropImgData, cropX, cropY, cropW, cropH, fullW) {
        var fd = fullImgData.data;
        var d = cropImgData.data;
        var bgR = new Float32Array(cropH);
        var bgG = new Float32Array(cropH);
        var bgB = new Float32Array(cropH);
        var sampleLeftX = Math.min(14, fullW - 1);
        var sampleRightX = Math.max(0, fullW - 16);
        var y, x;

        for (y = 0; y < cropH; y++) {
          var sy = cropY + y;
          var oL = (sy * fullW + sampleLeftX) * 4;
          var oR = (sy * fullW + sampleRightX) * 4;
          bgR[y] = (fd[oL] + fd[oR]) * 0.5;
          bgG[y] = (fd[oL + 1] + fd[oR + 1]) * 0.5;
          bgB[y] = (fd[oL + 2] + fd[oR + 2]) * 0.5;
        }

        var total = cropW * cropH;
        var visited = new Uint8Array(total);
        var queue = new Int32Array(total);
        var head = 0;
        var tail = 0;

        function isStudioBg(pIdx) {
          var o = pIdx * 4;
          if (d[o + 3] < 20) return true;
          var r = d[o];
          var g = d[o + 1];
          var b = d[o + 2];
          var row = (pIdx / cropW) | 0;
          var diff = Math.abs(r - bgR[row]) + Math.abs(g - bgG[row]) + Math.abs(b - bgB[row]);
          var minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
          var maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
          return diff <= 56 && (maxC - minC) <= 40;
        }

        var idx;
        for (x = 0; x < cropW; x++) {
          idx = x;
          if (!visited[idx] && isStudioBg(idx)) { visited[idx] = 1; queue[tail++] = idx; }
          idx = (cropH - 1) * cropW + x;
          if (!visited[idx] && isStudioBg(idx)) { visited[idx] = 1; queue[tail++] = idx; }
        }
        for (y = 0; y < cropH; y++) {
          idx = y * cropW;
          if (!visited[idx] && isStudioBg(idx)) { visited[idx] = 1; queue[tail++] = idx; }
          idx = y * cropW + (cropW - 1);
          if (!visited[idx] && isStudioBg(idx)) { visited[idx] = 1; queue[tail++] = idx; }
        }

        while (head < tail) {
          var cur = queue[head++];
          var cx = cur % cropW;
          var cy = (cur - cx) / cropW;
          if (cx > 0) {
            var l = cur - 1;
            if (!visited[l] && isStudioBg(l)) { visited[l] = 1; queue[tail++] = l; }
          }
          if (cx + 1 < cropW) {
            var ri = cur + 1;
            if (!visited[ri] && isStudioBg(ri)) { visited[ri] = 1; queue[tail++] = ri; }
          }
          if (cy > 0) {
            var u = cur - cropW;
            if (!visited[u] && isStudioBg(u)) { visited[u] = 1; queue[tail++] = u; }
          }
          if (cy + 1 < cropH) {
            var dn = cur + cropW;
            if (!visited[dn] && isStudioBg(dn)) { visited[dn] = 1; queue[tail++] = dn; }
          }
        }

        for (var i = 0; i < total; i++) {
          if (visited[i]) {
            d[i * 4 + 3] = 0;
          } else {
            var px = i % cropW;
            var py = (i - px) / cropW;
            if (
              (px > 0 && visited[i - 1]) ||
              (px + 1 < cropW && visited[i + 1]) ||
              (py > 0 && visited[i - cropW]) ||
              (py + 1 < cropH && visited[i + cropW])
            ) {
              var o = i * 4;
              var diffEdge = Math.abs(d[o] - bgR[py]) + Math.abs(d[o + 1] - bgG[py]) + Math.abs(d[o + 2] - bgB[py]);
              if (diffEdge < 85) d[o + 3] = Math.min(d[o + 3], 115);
            }
          }
        }
      }

      function buildIdleStoneCutoutFromFrame(frameCanvas) {
        if (!frameCanvas) return null;
        var outW = frameCanvas.width;
        var outH = frameCanvas.height;
        var stoneOnly = createOffscreenCanvas(outW, outH);
        var sctx = stoneOnly.getContext('2d');
        sctx.drawImage(frameCanvas, 0, 0);
        // Clear the left character half so ONLY the Hajar Aswad pedestal remains fixed in place
        sctx.clearRect(0, 0, Math.round(outW * HAJAR_IDLE_SPLIT_RATIO), outH);
        return stoneOnly;
      }

      function decodeKissGifPack(url, onReady, retryCount, cropOffsetX, cropOffsetY) {
        var tries = retryCount || 0;
        var offX = cropOffsetX || 0;
        var offY = cropOffsetY || 0;
        if (typeof window.gifler !== 'function') {
          if (tries < 25) {
            setTimeout(function () {
              decodeKissGifPack(url, onReady, tries + 1, offX, offY);
            }, 140);
          }
          return;
        }
        try {
          window.gifler(url).get(function (anim) {
            try {
              if (!anim || !anim._frames || anim._frames.length === 0) return;
              var rawW = anim.width || 640;
              var rawH = anim.height || 360;

              var compCanvas = createOffscreenCanvas(rawW, rawH);
              var compCtx = compCanvas.getContext('2d');

              var cropW = Math.min(HAJAR_CROP_W, rawW);
              var cropH = Math.min(HAJAR_CROP_H, rawH);
              var cropX = Math.max(0, Math.min(rawW - cropW, HAJAR_CROP_X + offX));
              var cropY = Math.max(0, Math.min(rawH - cropH, HAJAR_CROP_Y + offY));
              var outW = 154;
              var outH = 160;

              var cropCanvas = createOffscreenCanvas(cropW, cropH);
              var cropCtx = cropCanvas.getContext('2d');

              var frames = [];
              var cumDelays = [];
              var totalMs = 0;

              for (var i = 0; i < anim._frames.length; i++) {
                var f = anim._frames[i];
                var prevBackup = f.disposal === 3 ? compCtx.getImageData(0, 0, rawW, rawH) : null;

                var bufCanvas = window.gifler.createBufferCanvas(f, rawW, rawH);
                compCtx.drawImage(bufCanvas, f.x, f.y);

                var fullData = compCtx.getImageData(0, 0, rawW, rawH);
                var cropData = compCtx.getImageData(cropX, cropY, cropW, cropH);
                stripOuterStudioBg(fullData, cropData, cropX, cropY, cropW, cropH, rawW);
                cropCtx.putImageData(cropData, 0, 0);

                var smallCanvas = createOffscreenCanvas(outW, outH);
                var smallCtx = smallCanvas.getContext('2d');
                smallCtx.drawImage(cropCanvas, 0, 0, cropW, cropH, 0, 0, outW, outH);
                frames.push(smallCanvas);

                var delayMs = Math.max(50, (f.delay || 10) * 10);
                totalMs += delayMs;
                cumDelays.push(totalMs);

                if (f.disposal === 2) {
                  compCtx.clearRect(f.x, f.y, f.width, f.height);
                } else if (f.disposal === 3 && prevBackup) {
                  compCtx.putImageData(prevBackup, 0, 0);
                }
              }

              if (frames.length > 0) {
                onReady({
                  frames: frames,
                  cumDelays: cumDelays,
                  totalDurationMs: Math.max(100, totalMs)
                });
              }
            } catch (err) {}
          });
        } catch (err) {}
      }

      function detectDoaFrameMetrics(cropData, w, h) {
        var d = cropData.data;
        var total = w * h;

        // 1. Find character head top & sandal foot bottom from non-transparent pixels
        var minCharY = h;
        var maxCharY = 0;
        for (var y = 0; y < h; y++) {
          var rowOff = y * w;
          for (var x = 0; x < w; x++) {
            var idx = (rowOff + x) * 4;
            if (d[idx + 3] > 80) {
              // Ignore faint grey ground ellipse under sandals for tight foot anchor
              var lum = (d[idx] + d[idx + 1] + d[idx + 2]) / 3;
              if (y > h * 0.86 && lum > 205 && Math.abs(d[idx] - d[idx + 2]) < 10) continue;
              if (y < minCharY) minCharY = y;
              if (y > maxCharY) maxCharY = y;
            }
          }
        }
        var headRatio = minCharY < h ? Math.max(0.01, minCharY / h) : 0.08;
        var footRatio = maxCharY > 0 ? Math.min(0.99, (maxCharY + 2) / h) : 0.95;

        // 2. Flood-fill the bright white paper held at chest center to locate exact paper rect
        var seedX = Math.round(w * 0.50);
        var seedY = Math.round(h * 0.42);
        var bestSeed = -1;
        for (var dy = -26; dy <= 26 && bestSeed === -1; dy += 2) {
          for (var dx = -20; dx <= 20; dx += 2) {
            var sx = seedX + dx;
            var sy = seedY + dy;
            if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
            var sIdx = sy * w + sx;
            var o = sIdx * 4;
            if (d[o + 3] > 230 && d[o] > 242 && d[o + 1] > 242 && d[o + 2] > 242 && Math.abs(d[o] - d[o + 2]) < 14) {
              bestSeed = sIdx;
              break;
            }
          }
        }

        var paperRect = { x: 0.30, y: 0.33, w: 0.42, h: 0.18 };
        if (bestSeed >= 0) {
          var vis = new Uint8Array(total);
          var q = new Int32Array(total);
          var qh = 0;
          var qt = 0;
          vis[bestSeed] = 1;
          q[qt++] = bestSeed;

          var pMinX = w, pMaxX = 0, pMinY = h, pMaxY = 0, pCount = 0;
          while (qh < qt) {
            var cur = q[qh++];
            var cx = cur % w;
            var cy = (cur - cx) / w;
            pCount++;
            if (cx < pMinX) pMinX = cx;
            if (cx > pMaxX) pMaxX = cx;
            if (cy < pMinY) pMinY = cy;
            if (cy > pMaxY) pMaxY = cy;

            var nbrs = [
              cx > 0 ? cur - 1 : -1,
              cx + 1 < w ? cur + 1 : -1,
              cy > 0 ? cur - w : -1,
              cy + 1 < h ? cur + w : -1
            ];
            for (var n = 0; n < 4; n++) {
              var ni = nbrs[n];
              if (ni < 0 || vis[ni]) continue;
              var no = ni * 4;
              if (d[no + 3] > 210 && d[no] > 224 && d[no + 1] > 224 && d[no + 2] > 224 && Math.abs(d[no] - d[no + 2]) < 18) {
                vis[ni] = 1;
                q[qt++] = ni;
              }
            }
          }

          var pw = pMaxX - pMinX;
          var ph = pMaxY - pMinY;
          if (pCount > 2500 && pw >= w * 0.25 && pw <= w * 0.65 && ph >= h * 0.11 && ph <= h * 0.30) {
            paperRect = {
              x: pMinX / w,
              y: pMinY / h,
              w: pw / w,
              h: ph / h
            };
          }
        }

        return { paperRect: paperRect, headRatio: headRatio, footRatio: footRatio };
      }

      function decodeDoaGifPack(url, onReady, retryCount) {
        var tries = retryCount || 0;
        if (typeof window.gifler !== 'function') {
          if (tries < 25) {
            setTimeout(function () {
              decodeDoaGifPack(url, onReady, tries + 1);
            }, 140);
          }
          return;
        }
        try {
          window.gifler(url).get(function (anim) {
            try {
              if (!anim || !anim._frames || anim._frames.length === 0) return;
              var rawW = anim.width || 360;
              var rawH = anim.height || 640;

              var compCanvas = createOffscreenCanvas(rawW, rawH);
              var compCtx = compCanvas.getContext('2d');

              // Tight vertical crop around full walking pilgrim in 360x640 doa_pria/doa_wanita GIFs
              var cropX = Math.max(0, Math.min(rawW - 10, Math.round(rawW * 0.20)));
              var cropY = Math.max(0, Math.min(rawH - 10, Math.round(rawH * 0.08)));
              var cropW = Math.min(rawW - cropX, Math.round(rawW * 0.62));
              var cropH = Math.min(rawH - cropY, Math.round(rawH * 0.90));

              var outW = 192;
              var outH = Math.round(outW * (cropH / cropW));

              var cropCanvas = createOffscreenCanvas(cropW, cropH);
              var cropCtx = cropCanvas.getContext('2d');

              var frames = [];
              var paperRects = [];
              var headRatios = [];
              var footRatios = [];

              for (var i = 0; i < anim._frames.length; i++) {
                var f = anim._frames[i];
                var prevBackup = f.disposal === 3 ? compCtx.getImageData(0, 0, rawW, rawH) : null;

                var bufCanvas = window.gifler.createBufferCanvas(f, rawW, rawH);
                compCtx.drawImage(bufCanvas, f.x, f.y);

                var cropData = compCtx.getImageData(cropX, cropY, cropW, cropH);
                stripOuterWhiteBg(cropData, cropW, cropH);
                var metrics = detectDoaFrameMetrics(cropData, cropW, cropH);
                cropCtx.putImageData(cropData, 0, 0);

                var frameCanvas = createOffscreenCanvas(outW, outH);
                var frameCtx = frameCanvas.getContext('2d');
                frameCtx.drawImage(cropCanvas, 0, 0, cropW, cropH, 0, 0, outW, outH);

                frames.push(frameCanvas);
                paperRects.push(metrics.paperRect);
                headRatios.push(metrics.headRatio);
                footRatios.push(metrics.footRatio);

                if (f.disposal === 2) {
                  compCtx.clearRect(f.x, f.y, f.width, f.height);
                } else if (f.disposal === 3 && prevBackup) {
                  compCtx.putImageData(prevBackup, 0, 0);
                }
              }

              if (frames.length > 0) {
                onReady({
                  frames: frames,
                  paperRects: paperRects,
                  headRatios: headRatios,
                  footRatios: footRatios,
                  aspect: outW / outH
                });
              }
            } catch (err) {}
          });
        } catch (err) {}
      }

      function preloadAssets() {
        arenaImg.onload = function () {
          arenaReady = true;
          rebuildArenaCaches();
        };
        arenaImg.src = './img/haji_kabah_arena.jpg';

        maleImg.onload = function () {
          maleReady = true;
        };
        maleImg.src = './img/haji_pria.png';

        femaleImg.onload = function () {
          femaleReady = true;
        };
        femaleImg.src = './img/haji_wanita.png';

        decodeGifSpritePack('./img/haji_pria.gif', function (pack) {
          maleGifPack = pack;
        }, 0);
        decodeGifSpritePack('./img/haji_wanita.gif', function (pack) {
          femaleGifPack = pack;
        }, 0);

        decodeKissGifPack('./img/wanita_cium_aswat.gif', function (pack) {
          femaleKissGifPack = pack;
          // Prefer wanita frame 0 for ultra-clean uniform studio cutout of idle Hajar Aswad pedestal
          hajarIdleCanvas = buildIdleStoneCutoutFromFrame(pack.frames[0]);
        }, 0, 0, 0);
        // Shift pria crop window (-7px X, +3px Y) so its Hajar Aswad pedestal aligns pixel-for-pixel with wanita's idle stone
        decodeKissGifPack('./img/pria_cium_aswat.gif', function (pack) {
          maleKissGifPack = pack;
          if (!hajarIdleCanvas) {
            hajarIdleCanvas = buildIdleStoneCutoutFromFrame(pack.frames[0]);
          }
        }, 0, -7, 3);

        decodeDoaGifPack('./img/doa_pria.gif', function (pack) {
          maleDoaGifPack = pack;
        }, 0);
        decodeDoaGifPack('./img/doa_wanita.gif', function (pack) {
          femaleDoaGifPack = pack;
        }, 0);
      }

      function initApp() {
        canvas = document.getElementById('gameCanvas');
        if (!canvas) return;
        ctx = canvas.getContext('2d');

        loadPersistedSettings();
        syncUiFromState();
        bindUiEvents();
        preloadAssets();

        syncAmbientBotPool();
        syncCanvasSizeIfNeeded(true);
        updatePilgrimCounterUi(Date.now(), true);

        if (typeof ResizeObserver === 'function') {
          try {
            var stageEl = document.getElementById('stage');
            if (stageEl) {
              var ro = new ResizeObserver(function () {
                syncCanvasSizeIfNeeded(false);
              });
              ro.observe(stageEl);
            }
          } catch (e) {}
        }

        window.addEventListener('resize', function () {
          syncCanvasSizeIfNeeded(false);
        });

        var urlParams = new URLSearchParams(window.location.search);
        var roomFromUrl = (urlParams.get('room') || '').replace(/^@/, '').trim();
        var inpRoom = document.getElementById('inpRoom');
        if (inpRoom && roomFromUrl) inpRoom.value = roomFromUrl;
        if (roomFromUrl) {
          connectSocket(roomFromUrl);
        }

        if (!rafId) {
          rafId = window.requestAnimationFrame(frameLoop);
        }
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initApp, { once: true });
      } else {
        initApp();
      }
    })();

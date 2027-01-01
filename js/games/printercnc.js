(function () {
      'use strict';

      /* =====================================================================
         1. CONFIGURATION & CONSTANTS
         ===================================================================== */
      window.DEFAULT_AVATAR_SVG = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#00f2fe"/><stop offset="100%" stop-color="#4facfe"/></linearGradient></defs><rect width="100" height="100" fill="url(#g)"/><circle cx="50" cy="38" r="18" fill="#ffffff" opacity="0.92"/><path d="M20 88 C20 66, 80 66, 80 88 Z" fill="#ffffff" opacity="0.92"/></svg>'
      );

      const PAPER_TEX_W = 900;
      const PAGE_TEX_H = 820;
      const PAPER_TEX_H = PAGE_TEX_H * 4;
      const PAPER_BASE_COLOR = '#ede5c6';

      const TIER_SPEC = {
        small:   { w: 256, h: 252, pad: 18, durationMs: 1120, bordered: true },
        medium:  { w: 400, h: 368, pad: 18, durationMs: 1580, bordered: false },
        large:   { w: 540, h: 490, pad: 20, durationMs: 1960, bordered: false },
        vip20:   { w: 690, h: 660, pad: 24, durationMs: 2450, bordered: false },
        royal30: { w: 830, h: 770, pad: 14, durationMs: 3050, bordered: false }
      };

      const DEMO_NAMES = [
        'Davidson', 'Raja_Mawar', 'Dewi_Art', 'Sultan_CNC', 'KopiSusu',
        'Ayu_Cantik', 'Bima_Live', 'Nadia_VIP', 'Aldo_Pro', 'Siti_Rose',
        'Fajar_99', 'Luna_Star', 'Hendra_ID', 'Cinta_Live', 'Vino_Max'
      ];

      /* =====================================================================
         2. DOM & TRANSPARENT CANVAS SETUP
         ===================================================================== */
      const canvas = document.getElementById('cncCanvas');
      const ctx = canvas.getContext('2d', { alpha: true }); // 100% TRANSPARENT ALPHA!

      const fxCanvas = document.getElementById('fxCanvas');
      const fxCtx = fxCanvas.getContext('2d', { alpha: true });

      const stageRoot = document.getElementById('stageRoot');

      const paperCanvas = document.createElement('canvas');
      paperCanvas.width = PAPER_TEX_W;
      paperCanvas.height = PAPER_TEX_H;
      const paperCtx = paperCanvas.getContext('2d');

      const cardCanvas = document.createElement('canvas');
      cardCanvas.width = PAPER_TEX_W;
      cardCanvas.height = PAGE_TEX_H;
      const cardCtx = cardCanvas.getContext('2d');

      let viewW = window.innerWidth || 360;
      let viewH = window.innerHeight || 640;
      let dpr = Math.min(window.devicePixelRatio || 1, 1.35);
      let geom = null;
      let wallBgPosition = 'bottom'; // 'bottom' (printer raised, video below) | 'top' (classic video above printer)

      /* =====================================================================
         3. 3D CAMERA & IMPROVED OUTWARD S-CURL GEOMETRY
         - Enlarged upper curve (R_bend1 = 0.32, THETA1_MAX = 104 deg) so the lower
           hanging curve is pulled clearly OUTWARD and never hides deep under the lip!
         - Smooth outward S-curl (104 deg -> 40 deg) with natural perspective taper
           so every moving photo on the hanging sheet is crystal-clear and fluid!
         - Prominent 3D Black CNC Machine Control Module visible at top!
         - 100% Transparent Background around the printer!
         ===================================================================== */
      function buildSceneGeometry(w, h) {
        const SCENE_SCALE = 1.00;
        const unit = Math.min(w, h * 0.72) * SCENE_SCALE;
        const cx = w * 0.5;
        // In bottom-video mode, lift the CNC printer high near the top bar so maximum space opens below for the video!
        const cy = wallBgPosition === 'bottom'
          ? Math.round(Math.max(h * 0.21, 0.3703 * unit + Math.min(48, h * 0.058)))
          : (h * 0.55);

        const L_flat = 1.80;
        const R_bend1 = 0.32;                      // Enlarged upper bend radius pulls lower sheet outward!
        const THETA1_MAX = (104 * Math.PI) / 180;  // Gentle inward curve (not over-tucked!)
        const L_bend1 = R_bend1 * THETA1_MAX;
        const L_hang = 1.24;                       // Long, clearly visible outward-curling hanging drop
        const S_total = L_flat + L_bend1 + L_hang;

        const eyeY = 3.45, eyeZ = 3.86;
        const tgtY = 0.96, tgtZ = -0.18;
        let fy = tgtY - eyeY, fz = tgtZ - eyeZ;
        const fLen = Math.hypot(fy, fz);
        fy /= fLen; fz /= fLen;

        const upY = fz;
        const upZ = -fy;
        const focalPx = unit * 1.48;

        function projectLookAt(wx, wy, wz) {
          const rx = wx;
          const ry = wy - eyeY;
          const rz = wz - eyeZ;

          const depth = ry * fy + rz * fz;
          const camX = rx;
          const camUp = ry * upY + rz * upZ;

          const invD = focalPx / Math.max(0.25, depth);
          return {
            x: cx + camX * invD,
            y: cy - camUp * invD,
            scale: invD,
            depth: depth
          };
        }

        // Pre-integrate smooth C1-continuous Curve 2 (pulled outward S-curl!)
        const HANG_STEPS = 120;
        const hangPts = [];
        {
          let hy = L_flat + R_bend1 * Math.sin(THETA1_MAX);
          let hz = -R_bend1 * (1 - Math.cos(THETA1_MAX));
          const ds = L_hang / HANG_STEPS;
          const alphaStart = THETA1_MAX;             // 104 deg
          const alphaEnd = (40 * Math.PI) / 180;     // 40 deg graceful outward flare!

          for (let i = 0; i <= HANG_STEPS; i++) {
            const u = i / HANG_STEPS;
            // Smooth outward uncurl right away so moving photos stay super visible!
            const easeOutCurl = Math.pow(u, 0.85);
            const alpha = alphaStart + (alphaEnd - alphaStart) * easeOutCurl;

            const ty = Math.cos(alpha);
            const tz = -Math.sin(alpha);
            hangPts.push({
              u,
              y: hy,
              z: hz,
              ny: Math.sin(alpha),
              nz: Math.cos(alpha),
              alpha
            });

            if (i < HANG_STEPS) {
              hy += ty * ds;
              hz += tz * ds;
            }
          }
        }

        function paperPoint(s) {
          if (s <= L_flat) {
            return { y: s, z: 0, ny: 0, nz: 1, zone: 'flat', u: s / L_flat };
          } else if (s <= L_flat + L_bend1) {
            const theta = ((s - L_flat) / L_bend1) * THETA1_MAX;
            return {
              y: L_flat + R_bend1 * Math.sin(theta),
              z: -R_bend1 * (1 - Math.cos(theta)),
              ny: Math.sin(theta),
              nz: Math.cos(theta),
              zone: 'bend1',
              theta
            };
          } else {
            const u = Math.max(0, Math.min(1, (s - (L_flat + L_bend1)) / L_hang));
            const idxF = u * HANG_STEPS;
            const idx0 = Math.min(HANG_STEPS - 1, Math.floor(idxF));
            const frac = idxF - idx0;
            const a = hangPts[idx0];
            const b = hangPts[idx0 + 1];
            return {
              y: a.y + (b.y - a.y) * frac,
              z: a.z + (b.z - a.z) * frac,
              ny: a.ny + (b.ny - a.ny) * frac,
              nz: a.nz + (b.nz - a.nz) * frac,
              zone: 'hang',
              u
            };
          }
        }

        const hangStrips = [];
        const frontStrips = [];

        function buildStripList(targetList, sStart, sEnd, count) {
          const ds = (sEnd - sStart) / count;
          for (let i = 0; i < count; i++) {
            const s0 = sStart + i * ds;
            const s1 = s0 + ds;
            const p0 = paperPoint(s0);
            const p1 = paperPoint(s1);
            const mid = paperPoint((s0 + s1) * 0.5);

            // Gentle realistic perspective taper on the hanging tail
            const halfW0 = p0.zone === 'hang' ? (1.0 - 0.065 * p0.u) : 1.0;
            const halfW1 = p1.zone === 'hang' ? (1.0 - 0.065 * p1.u) : 1.0;

            const l0 = projectLookAt(-halfW0, p0.y, p0.z);
            const r0 = projectLookAt(halfW0, p0.y, p0.z);
            const l1 = projectLookAt(-halfW1, p1.y, p1.z);
            const r1 = projectLookAt(halfW1, p1.y, p1.z);

            if (l1.y <= l0.y + 0.04) continue;

            let shade = 0;
            let alpha = 1.0;
            if (mid.zone === 'flat') {
              const t = s0 / L_flat;
              shade = (1 - t) * 0.045;
            } else if (mid.zone === 'bend1') {
              const th = mid.theta;
              if (th < 0.55) {
                shade = -0.06 * Math.sin((th / 0.55) * Math.PI);
              } else {
                const k = Math.min(1, (th - 0.55) / (THETA1_MAX - 0.55));
                shade = k * 0.25;
              }
            } else {
              // Hanging outward S-curl lighting:
              // Subtle crease shadow at inflection point -> brightens gently as outward curve faces up!
              const u = mid.u;
              const creaseShadow = Math.exp(-u * 6.0) * 0.26;
              const outwardGlow = Math.max(0, mid.nz) * 0.16;
              shade = Math.max(-0.04, 0.17 + creaseShadow - outwardGlow);

              // Seamless alpha dissolve on the bottom 15% of hanging tail for transparent background!
              if (u > 0.85) {
                alpha = Math.max(0, 1 - (u - 0.85) / 0.15);
              }
            }

            targetList.push({
              s0, s1,
              x0: l0.x, w0: r0.x - l0.x, y0: l0.y,
              x1: l1.x, w1: r1.x - l1.x, y1: l1.y,
              shade,
              alpha,
              zone: mid.zone
            });
          }
        }

        buildStripList(frontStrips, 0, L_flat, 36);
        buildStripList(frontStrips, L_flat, L_flat + L_bend1, 64);
        buildStripList(hangStrips, L_flat + L_bend1, S_total, 72);

        return {
          w, h, unit, cx, cy,
          L_flat, R_bend: R_bend1, L_bend: L_bend1, L_hang, S_total,
          project: projectLookAt,
          paperPoint,
          hangStrips,
          frontStrips,
          texPerWorldS: PAGE_TEX_H / L_flat
        };
      }

      function resizeCanvas() {
        const hasVisibleStage = stageRoot && stageRoot.clientWidth > 0 && stageRoot.clientHeight > 0;
        let nextW;
        let nextH;
        if (hasVisibleStage) {
          nextW = Math.round(stageRoot.clientWidth);
          nextH = Math.round(stageRoot.clientHeight);
        } else if (document.documentElement.getAttribute('data-self-responsive-stage') === 'true') {
          const refW = parseFloat(stageRoot && stageRoot.style.getPropertyValue('--stage-ref-w')) ||
            (document.body && document.body.classList.contains('tablet-display-mode') ? 520 : 390);
          const refH = parseFloat(stageRoot && stageRoot.style.getPropertyValue('--stage-ref-h')) || 693;
          nextW = Math.round(refW);
          nextH = Math.round(refH);
        } else {
          const rect = stageRoot.getBoundingClientRect();
          nextW = Math.round(rect.width || window.innerWidth || 390);
          nextH = Math.round(rect.height || window.innerHeight || 693);
        }
        viewW = Math.max(240, nextW);
        viewH = Math.max(320, nextH);
        dpr = Math.min(window.devicePixelRatio || 1, 1.35);

        const targetW = Math.round(viewW * dpr);
        const targetH = Math.round(viewH * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        if (fxCanvas.width !== targetW || fxCanvas.height !== targetH) {
          fxCanvas.width = targetW;
          fxCanvas.height = targetH;
        }
        geom = buildSceneGeometry(viewW, viewH);
        syncStudioBackdropLayout();
      }
      window.updateCanvasSize = resizeCanvas;

      /* =====================================================================
         3b. STUDIO WALL VIDEO BACKDROP CONTROLLER (AUTO-FIT ANY RESOLUTION)
         ===================================================================== */
      const WALL_BG_PREF_KEY = 'cnc_studio_wall_video_v1';
      const WALL_VIDEO_CLOSEUP_SRC = 'assets/mediacnc/apiunggun.mp4';
      const WALL_VIDEO_ROOM_SRC = 'assets/mediacnc/perapian.mp4';

      const studioBackdropEl = document.getElementById('studioBackdrop');
      const studioWallBgEl = document.getElementById('studioWallBg');
      const wallBgMediaLayerEl = document.getElementById('wallBgMediaLayer');
      const wallBgAmbientCanvas = document.getElementById('wallBgAmbientCanvas');
      const wallBgAmbientCtx = wallBgAmbientCanvas ? wallBgAmbientCanvas.getContext('2d') : null;
      const woodenTableTopEl = document.getElementById('woodenTableTop');
      const woodenTableEdgeEl = document.getElementById('woodenTableEdge');
      const woodenTableApronEl = document.getElementById('woodenTableApron');
      const wallBgVideoEl = document.getElementById('wallBgVideo');

      let wallBgVisible = true;
      let wallBgMode = 'closeup'; // 'closeup' (apiunggun.mp4) | 'room' (perapian.mp4) | 'custom'
      let wallBgFitMode = 'auto'; // 'auto' | 'contain' | 'cover'
      let wallBgZoomPct = 100;    // 60..140
      let wallVisibleHeightPx = 220;
      let wallBottomClearHeightPx = 220;
      let wallNeedsAmbientFill = false;
      let lastAmbientDrawTs = 0;
      let customWallVideoObjectUrl = null;
      let customWallVideoName = '';

      function applyWallVideoAutoFit() {
        if (!wallBgVideoEl || !wallBgMediaLayerEl) return;
        const isBottom = (wallBgPosition === 'bottom');
        const boxW = Math.max(120, wallBgMediaLayerEl.clientWidth || viewW || 360);
        const fullBoxH = Math.max(80, wallVisibleHeightPx || wallBgMediaLayerEl.clientHeight || 220);
        // When video is below the CNC printer, Otomatis & Pas Utuh stay cleanly below the hanging paper tail!
        const boxH = (isBottom && wallBgFitMode !== 'cover')
          ? Math.max(110, Math.min(fullBoxH, wallBottomClearHeightPx || fullBoxH))
          : fullBoxH;

        const vw = wallBgVideoEl.videoWidth || 0;
        const vh = wallBgVideoEl.videoHeight || 0;
        const zoomScale = Math.max(0.6, Math.min(1.4, (wallBgZoomPct || 100) / 100));

        wallBgVideoEl.classList.remove('feather-x', 'feather-y', 'feather-top');

        if (vw <= 0 || vh <= 0) {
          wallBgVideoEl.style.width = `${boxW}px`;
          wallBgVideoEl.style.height = `${boxH}px`;
          wallBgVideoEl.style.objectFit = 'contain';
          wallBgVideoEl.style.transform = `scale(${zoomScale.toFixed(3)})`;
          wallNeedsAmbientFill = isBottom && (boxH < fullBoxH - 3);
          if (wallBgAmbientCanvas) wallBgAmbientCanvas.style.display = (wallBgVisible && wallNeedsAmbientFill) ? 'block' : 'none';
          return;
        }

        const wallAR = boxW / boxH;
        const vidAR = vw / vh;
        const arRatio = vidAR / wallAR;

        // Auto-Fit logic:
        // - If video aspect ratio is close to the studio wall window (0.78..1.38), fill cleanly without over-zooming.
        // - If video is portrait/square or ultra-wide, fit 100% proportionally inside the visible wall window
        //   and seamlessly fill side/top margins with soft live blurred ambient video glow!
        let useContain = false;
        if (wallBgFitMode === 'contain') {
          useContain = true;
        } else if (wallBgFitMode === 'cover') {
          useContain = false;
        } else {
          useContain = (arRatio < 0.78 || arRatio > 1.38);
        }

        let drawW = boxW;
        let drawH = boxH;

        if (useContain) {
          if (vidAR > wallAR) {
            drawW = boxW;
            drawH = Math.max(1, Math.round(boxW / vidAR));
            if (drawH < fullBoxH - 4) {
              wallBgVideoEl.classList.add(isBottom ? 'feather-top' : 'feather-y');
            }
          } else {
            drawH = boxH;
            drawW = Math.max(1, Math.round(boxH * vidAR));
            if (drawW < boxW - 4) wallBgVideoEl.classList.add('feather-x');
            if (isBottom && drawH < fullBoxH - 4) wallBgVideoEl.classList.add('feather-top');
          }
          wallNeedsAmbientFill = (drawW < boxW - 3 || drawH < fullBoxH - 3 || zoomScale < 0.99);
        } else {
          if (vidAR > wallAR) {
            drawH = boxH;
            drawW = Math.max(boxW, Math.round(boxH * vidAR));
          } else {
            drawW = boxW;
            drawH = Math.max(boxH, Math.round(boxW / vidAR));
          }
          if (isBottom && drawH < fullBoxH - 4) {
            wallBgVideoEl.classList.add('feather-top');
          }
          wallNeedsAmbientFill = (drawH < fullBoxH - 3 || zoomScale < 0.99);
        }

        wallBgVideoEl.style.width = `${drawW}px`;
        wallBgVideoEl.style.height = `${drawH}px`;
        wallBgVideoEl.style.objectFit = 'fill';
        wallBgVideoEl.style.transform = `scale(${zoomScale.toFixed(3)})`;

        if (wallBgAmbientCanvas) {
          wallBgAmbientCanvas.style.display = (wallBgVisible && wallNeedsAmbientFill) ? 'block' : 'none';
        }
      }

      function updateWallAmbientFill(nowMs) {
        if (!wallBgVisible || !wallNeedsAmbientFill || !wallBgAmbientCtx || !wallBgAmbientCanvas || !wallBgVideoEl) return;
        if (wallBgVideoEl.readyState < 2 || wallBgVideoEl.paused) return;
        if (nowMs - lastAmbientDrawTs < 66) return; // lightweight ~15fps blurred ambient glow
        lastAmbientDrawTs = nowMs;
        try {
          wallBgAmbientCtx.drawImage(wallBgVideoEl, 0, 0, wallBgAmbientCanvas.width, wallBgAmbientCanvas.height);
        } catch (e) {}
      }

      function syncStudioBackdropLayout() {
        if (!geom || !studioWallBgEl || !woodenTableTopEl || !woodenTableEdgeEl || !woodenTableApronEl) return;
        const { L_flat, project } = geom;
        const pWallHorizon = project(0, -0.18, -0.02);
        const pModuleTop = project(0, -0.30, 0.20);
        const pTableFront = project(0, L_flat + 0.08, -0.02);
        const pTableEdgeBot = project(0, L_flat + 0.08, -0.15);

        const isBottom = (wallBgPosition === 'bottom');
        if (studioBackdropEl) {
          studioBackdropEl.classList.toggle('video-bottom', isBottom);
        }

        const tableTopY = Math.max(0, Math.round(pWallHorizon.y));
        const tableFrontY = Math.max(tableTopY + 20, Math.round(pTableFront.y));
        const edgeH = Math.max(8, Math.round(pTableEdgeBot.y - pTableFront.y));
        const apronTopY = tableFrontY + edgeH;

        if (isBottom) {
          const lowerTopY = Math.max(0, apronTopY - 2);
          const lowerH = Math.max(120, Math.round(viewH - lowerTopY));
          wallVisibleHeightPx = lowerH;

          // Compute clear vertical height below the hanging printed paper so Otomatis & Pas Utuh sit cleanly below it
          const lastHang = (geom.hangStrips && geom.hangStrips.length)
            ? geom.hangStrips[geom.hangStrips.length - 1]
            : null;
          const paperTailY = lastHang ? Math.round(lastHang.y1) : (apronTopY + 84);
          const clearTopY = Math.max(lowerTopY, Math.min(viewH - 120, paperTailY - 10));
          wallBottomClearHeightPx = Math.max(120, Math.round(viewH - clearTopY));

          studioWallBgEl.style.top = `${lowerTopY}px`;
          studioWallBgEl.style.bottom = '0px';
          studioWallBgEl.style.height = `${lowerH}px`;
          if (wallBgMediaLayerEl) {
            wallBgMediaLayerEl.style.height = `${lowerH}px`;
          }

          woodenTableApronEl.style.top = '0px';
          woodenTableApronEl.style.bottom = 'auto';
          woodenTableApronEl.style.height = `${Math.max(40, tableTopY + 4)}px`;
        } else {
          const wallH = Math.max(80, Math.round(pWallHorizon.y + 4));
          // Visible studio wall viewport stops cleanly at the top rim of the slim black CNC module!
          wallVisibleHeightPx = Math.max(80, Math.min(wallH, Math.round(pModuleTop.y + 10)));

          studioWallBgEl.style.top = '0px';
          studioWallBgEl.style.bottom = 'auto';
          studioWallBgEl.style.height = `${wallH}px`;
          if (wallBgMediaLayerEl) {
            wallBgMediaLayerEl.style.height = `${wallVisibleHeightPx}px`;
          }

          woodenTableApronEl.style.top = `${apronTopY}px`;
          woodenTableApronEl.style.bottom = '0px';
          woodenTableApronEl.style.height = 'auto';
        }

        woodenTableTopEl.style.top = `${tableTopY}px`;
        woodenTableTopEl.style.height = `${tableFrontY - tableTopY + 2}px`;
        woodenTableEdgeEl.style.top = `${tableFrontY}px`;
        woodenTableEdgeEl.style.height = `${edgeH}px`;

        applyWallVideoAutoFit();
      }

      if (wallBgVideoEl) {
        wallBgVideoEl.addEventListener('loadedmetadata', applyWallVideoAutoFit);
        wallBgVideoEl.addEventListener('loadeddata', applyWallVideoAutoFit);
        wallBgVideoEl.addEventListener('resize', applyWallVideoAutoFit);
      }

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

      function revokeIfBlobUrl(url) {
        if (url && typeof url === 'string' && url.startsWith('blob:')) {
          try { URL.revokeObjectURL(url); } catch (e) {}
        }
      }

      function isPersistedFileUri(url) {
        return !!(url && typeof url === 'string' && /^file:\/\//i.test(url));
      }

      function saveWallBgPrefs() {
        try {
          const canPersistCustom = wallBgMode === 'custom' && isPersistedFileUri(customWallVideoObjectUrl);
          writePersistentRaw(WALL_BG_PREF_KEY, JSON.stringify({
            visible: wallBgVisible,
            mode: canPersistCustom ? 'custom' : (wallBgMode === 'room' ? 'room' : 'closeup'),
            customUri: canPersistCustom ? customWallVideoObjectUrl : '',
            customName: canPersistCustom ? (customWallVideoName || 'Video Lokal HP') : '',
            position: wallBgPosition,
            fitMode: wallBgFitMode,
            zoomPct: wallBgZoomPct
          }));
        } catch (e) {}
      }

      function setWallVideoSource(targetSrc) {
        if (!wallBgVideoEl) return;
        const curAttr = wallBgVideoEl.getAttribute('src') || '';
        if (curAttr !== targetSrc) {
          wallBgVideoEl.src = targetSrc;
          wallBgVideoEl.load();
        }
        wallBgVideoEl.muted = true;
        wallBgVideoEl.loop = true;
        wallBgVideoEl.style.display = 'block';
        wallBgVideoEl.play().catch(() => {});
        applyWallVideoAutoFit();
      }

      if (wallBgVideoEl) {
        wallBgVideoEl.addEventListener('error', () => {
          if (wallBgMode === 'custom' && customWallVideoObjectUrl) {
            revokeIfBlobUrl(customWallVideoObjectUrl);
            customWallVideoObjectUrl = null;
            customWallVideoName = '';
            wallBgMode = 'closeup';
            saveWallBgPrefs();
            applyWallBgState(false);
            showToast('⚠️ File video dinding tidak ditemukan, kembali ke video default.');
          }
        });
      }

      function syncWallFitControlsUi() {
        const bPosTop = document.getElementById('btnWallPosTop');
        const bPosBot = document.getElementById('btnWallPosBottom');
        const bAuto = document.getElementById('btnWallFitAuto');
        const bContain = document.getElementById('btnWallFitContain');
        const bCover = document.getElementById('btnWallFitCover');
        const zSlider = document.getElementById('wallZoomSlider');
        const zLbl = document.getElementById('wallZoomLabel');
        if (bPosTop) bPosTop.classList.toggle('active', wallBgPosition === 'top');
        if (bPosBot) bPosBot.classList.toggle('active', wallBgPosition === 'bottom');
        if (bAuto) bAuto.classList.toggle('active', wallBgFitMode === 'auto');
        if (bContain) bContain.classList.toggle('active', wallBgFitMode === 'contain');
        if (bCover) bCover.classList.toggle('active', wallBgFitMode === 'cover');
        if (zSlider) zSlider.value = String(wallBgZoomPct);
        if (zLbl) zLbl.textContent = `${wallBgZoomPct}%`;
      }

      function applyWallBgState(showFeedbackToast) {
        if (studioBackdropEl) {
          studioBackdropEl.classList.toggle('hidden-transparent', !wallBgVisible);
          studioBackdropEl.classList.toggle('video-bottom', wallBgPosition === 'bottom');
        }
        const chkBackdrop = document.getElementById('chkShowBackdrop');
        if (chkBackdrop) chkBackdrop.checked = wallBgVisible;

        const btnClose = document.getElementById('btnWallVidCloseup');
        const btnRoom = document.getElementById('btnWallVidRoom');
        const btnUpload = document.getElementById('btnUploadWallVideo');
        const statusLbl = document.getElementById('wallVideoStatusLabel');

        if (btnClose) btnClose.classList.toggle('active', wallBgVisible && wallBgMode === 'closeup');
        if (btnRoom) btnRoom.classList.toggle('active', wallBgVisible && wallBgMode === 'room');
        if (btnUpload) btnUpload.classList.toggle('active', wallBgVisible && wallBgMode === 'custom');
        syncWallFitControlsUi();

        if (!wallBgVisible) {
          if (wallBgVideoEl) {
            try { wallBgVideoEl.pause(); } catch (e) {}
            wallBgVideoEl.style.display = 'none';
          }
          if (wallBgAmbientCanvas) wallBgAmbientCanvas.style.display = 'none';
          if (statusLbl) statusLbl.textContent = 'Aktif: 🫥 Mode Transparan (Tanpa Dinding Studio)';
          return;
        }

        const posTag = wallBgPosition === 'bottom' ? '⬇️ Bawah' : '⬆️ Atas';
        if (wallBgMode === 'closeup') {
          setWallVideoSource(WALL_VIDEO_CLOSEUP_SRC);
          if (statusLbl) statusLbl.textContent = `Aktif: 🔥 Api Unggun (apiunggun.mp4) • ${posTag}`;
          if (showFeedbackToast) showToast(`🔥 Api Unggun (apiunggun.mp4) • ${posTag}`);
        } else if (wallBgMode === 'room') {
          setWallVideoSource(WALL_VIDEO_ROOM_SRC);
          if (statusLbl) statusLbl.textContent = `Aktif: 🏛️ Perapian Ruangan (perapian.mp4) • ${posTag}`;
          if (showFeedbackToast) showToast(`🏛️ Perapian Ruangan (perapian.mp4) • ${posTag}`);
        } else if (wallBgMode === 'custom' && customWallVideoObjectUrl) {
          setWallVideoSource(customWallVideoObjectUrl);
          if (statusLbl) statusLbl.textContent = `Aktif: 📁 ${customWallVideoName || 'Video Lokal HP'} • ${posTag}`;
          if (showFeedbackToast) showToast(`🎬 Video Studio: ${customWallVideoName || 'Video HP'} • ${posTag}`);
        }
      }

      function setWallBgPosition(pos, showFeedbackToast) {
        wallBgPosition = (pos === 'top') ? 'top' : 'bottom';
        geom = buildSceneGeometry(viewW, viewH);
        syncStudioBackdropLayout();
        saveWallBgPrefs();
        applyWallBgState(false);
        if (showFeedbackToast) {
          showToast(wallBgPosition === 'bottom'
            ? '⬇️ Video di Bawah • Printer CNC Naik ke Atas'
            : '⬆️ Video di Atas • Printer CNC di Bawah');
        }
      }

      function restoreWallBgPrefs() {
        try {
          const raw = readPersistentRaw(WALL_BG_PREF_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (typeof parsed.visible === 'boolean') wallBgVisible = parsed.visible;
            if (parsed.mode === 'custom' && isPersistedFileUri(parsed.customUri)) {
              let exists = true;
              try {
                if (window.AndroidGameSettings && typeof window.AndroidGameSettings.fileExists === 'function') {
                  exists = !!window.AndroidGameSettings.fileExists(parsed.customUri);
                }
              } catch (e) {}
              if (exists) {
                wallBgMode = 'custom';
                customWallVideoObjectUrl = parsed.customUri;
                customWallVideoName = typeof parsed.customName === 'string' && parsed.customName.trim()
                  ? parsed.customName.trim()
                  : 'Video Lokal HP';
              } else {
                wallBgMode = 'closeup';
                customWallVideoObjectUrl = null;
                customWallVideoName = '';
              }
            } else if (parsed.mode === 'closeup' || parsed.mode === 'room') {
              wallBgMode = parsed.mode;
            }
            if (parsed.position === 'top' || parsed.position === 'bottom') wallBgPosition = parsed.position;
            if (parsed.fitMode === 'auto' || parsed.fitMode === 'contain' || parsed.fitMode === 'cover') {
              wallBgFitMode = parsed.fitMode;
            }
            if (typeof parsed.zoomPct === 'number' && parsed.zoomPct >= 60 && parsed.zoomPct <= 140) {
              wallBgZoomPct = Math.round(parsed.zoomPct);
            }
          } else {
            const qPos = (urlParams.get('wallPos') || '').trim().toLowerCase();
            if (qPos === 'top' || qPos === 'bottom') wallBgPosition = qPos;
            const qBackdrop = (urlParams.get('showBackdrop') || '').trim().toLowerCase();
            if (qBackdrop === '0' || qBackdrop === 'false') wallBgVisible = false;
            else if (qBackdrop === '1' || qBackdrop === 'true') wallBgVisible = true;
          }
        } catch (e) {}
        if (geom) {
          geom = buildSceneGeometry(viewW, viewH);
          syncStudioBackdropLayout();
        }
        applyWallBgState(false);
      }

      /* =====================================================================
         4. PAPER ROLL BUFFER & TEXTURE MANAGEMENT
         ===================================================================== */
      let viewTopY = 0;
      let pageCount = 1;
      let totalPrintsCount = 0;
      let currentPageRects = [];

      function fillPaperCreamTexture(targetCtx, x, y, w, h) {
        targetCtx.fillStyle = PAPER_BASE_COLOR;
        targetCtx.fillRect(x, y, w, h);

        targetCtx.save();
        targetCtx.fillStyle = 'rgba(130, 112, 72, 0.025)';
        for (let i = 0; i < 180; i++) {
          const gx = x + ((i * 97 + y * 13) % w);
          const gy = y + ((i * 53 + x * 7) % h);
          targetCtx.fillRect(gx, gy, 3 + (i % 6), 1.5);
        }
        targetCtx.restore();
      }

      function initPaperBuffer() {
        fillPaperCreamTexture(paperCtx, 0, 0, PAPER_TEX_W, PAPER_TEX_H);
        viewTopY = 0;
        pageCount = 1;
        currentPageRects = [];
        seedHangingPreviewCards();
      }

      function seedHangingPreviewCards() {
        const row1 = [
          { username: 'Nadia_Live', bg: '#0f172a', icon: '🌙' },
          { username: 'Raja_CNC',   bg: '#ef4444', icon: '🎯' },
          { username: 'Dewi_Art',   bg: '#86efac', icon: '🎨' }
        ];
        const row2 = [
          { username: 'Bima_Pro',   bg: '#1e293b', icon: '⚡' },
          { username: 'Ayu_Star',   bg: '#6366f1', icon: '✨' }
        ];
        const sw = TIER_SPEC.small.w;
        const sh = TIER_SPEC.small.h;
        const gap = 24;
        const startX1 = (PAPER_TEX_W - (sw * 3 + gap * 2)) * 0.5;
        const baseY1 = PAGE_TEX_H + 20;

        row1.forEach((s, idx) => {
          const c = document.createElement('canvas');
          c.width = sw;
          c.height = sh;
          drawStandardCardToCanvas(c.getContext('2d'), sw, sh, {
            username: s.username,
            tier: 'small',
            avatarImg: null,
            fallbackColor: s.bg,
            fallbackEmoji: s.icon
          });
          paperCtx.drawImage(c, startX1 + idx * (sw + gap), baseY1);
        });

        const startX2 = (PAPER_TEX_W - (sw * 2 + gap)) * 0.5;
        const baseY2 = baseY1 + sh + 26;
        row2.forEach((s, idx) => {
          const c = document.createElement('canvas');
          c.width = sw;
          c.height = sh;
          drawStandardCardToCanvas(c.getContext('2d'), sw, sh, {
            username: s.username,
            tier: 'small',
            avatarImg: null,
            fallbackColor: s.bg,
            fallbackEmoji: s.icon
          });
          paperCtx.drawImage(c, startX2 + idx * (sw + gap), baseY2);
        });
      }

      function shiftPaperBufferDownOnePage() {
        const temp = document.createElement('canvas');
        temp.width = PAPER_TEX_W;
        temp.height = PAPER_TEX_H - PAGE_TEX_H;
        temp.getContext('2d').drawImage(
          paperCanvas,
          0, 0, PAPER_TEX_W, temp.height,
          0, 0, PAPER_TEX_W, temp.height
        );
        fillPaperCreamTexture(paperCtx, 0, 0, PAPER_TEX_W, PAGE_TEX_H);
        paperCtx.drawImage(temp, 0, PAGE_TEX_H);
      }

      /* =====================================================================
         5. AVATAR LOADER WITH GRACEFUL FALLBACK
         ===================================================================== */
      const avatarCache = new Map();
      const AVATAR_PALETTES = [
        ['#1e293b', '#38bdf8'], ['#7f1d1d', '#f87171'], ['#14532d', '#4ade80'],
        ['#581c87', '#c084fc'], ['#78350f', '#fbbf24'], ['#1e3a8a', '#60a5fa'],
        ['#831843', '#f472b6'], ['#134e4a', '#2dd4bf']
      ];

      function hashStr(str) {
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) {
          h ^= str.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        return Math.abs(h);
      }

      function loadAvatarImage(url) {
        return new Promise((resolve) => {
          if (!url || typeof url !== 'string' || url.trim() === '') {
            resolve(null);
            return;
          }
          const cleanUrl = url.trim();
          if (avatarCache.has(cleanUrl)) {
            resolve(avatarCache.get(cleanUrl));
            return;
          }
          let done = false;
          const finish = (res) => {
            if (done) return;
            done = true;
            if (res) {
              if (avatarCache.size > 80) {
                const firstKey = avatarCache.keys().next().value;
                avatarCache.delete(firstKey);
              }
              avatarCache.set(cleanUrl, res);
            }
            resolve(res);
          };
          const timer = setTimeout(() => finish(null), 3500);
          const img = new Image();
          let triedProxy = cleanUrl.includes('/api/proxy-image');
          // Do NOT force crossOrigin='anonymous' for 2D canvas drawImage: TikTok CDN often omits CORS headers
          img.onload = () => { clearTimeout(timer); finish(img); };
          img.onerror = () => {
            if (!triedProxy && /^https?:\/\//i.test(cleanUrl)) {
              triedProxy = true;
              const params = new URLSearchParams(window.location.search);
              const host = (params.get('server') || atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=')).replace(/\/+$/, '');
              img.src = `${host}/api/proxy-image?url=${encodeURIComponent(cleanUrl)}`;
              return;
            }
            clearTimeout(timer);
            finish(null);
          };
          img.src = cleanUrl;
        });
      }

      function drawAvatarCircle(g, cx, cy, radius, avatarImg, username, strokeW, fallbackColor, fallbackEmoji) {
        g.save();
        g.beginPath();
        g.arc(cx, cy, radius, 0, Math.PI * 2);
        g.clip();

        if (avatarImg && avatarImg.complete && avatarImg.naturalWidth > 0) {
          const iw = avatarImg.naturalWidth;
          const ih = avatarImg.naturalHeight;
          const scale = Math.max((radius * 2) / iw, (radius * 2) / ih);
          const dw = iw * scale;
          const dh = ih * scale;
          g.drawImage(avatarImg, cx - dw * 0.5, cy - dh * 0.5, dw, dh);
        } else {
          const pal = AVATAR_PALETTES[hashStr(username || 'user') % AVATAR_PALETTES.length];
          const grad = g.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
          grad.addColorStop(0, fallbackColor || pal[0]);
          grad.addColorStop(1, pal[1]);
          g.fillStyle = grad;
          g.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

          g.strokeStyle = 'rgba(255,255,255,0.22)';
          g.lineWidth = Math.max(1.5, radius * 0.05);
          g.beginPath();
          g.arc(cx, cy, radius * 0.84, 0, Math.PI * 2);
          g.stroke();

          if (fallbackEmoji) {
            g.font = `bold ${Math.round(radius * 0.92)}px sans-serif`;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillStyle = '#ffffff';
            g.fillText(fallbackEmoji, cx, cy + radius * 0.04);
          } else {
            const letter = ((username || 'U').replace(/^@/, '').trim()[0] || 'U').toUpperCase();
            g.fillStyle = 'rgba(255,255,255,0.18)';
            g.beginPath();
            g.arc(cx, cy - radius * 0.22, radius * 0.34, 0, Math.PI * 2);
            g.fill();
            g.beginPath();
            g.arc(cx, cy + radius * 0.72, radius * 0.62, Math.PI, Math.PI * 2);
            g.fill();

            g.fillStyle = '#ffffff';
            g.font = `900 ${Math.round(radius * 0.88)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(letter, cx, cy + radius * 0.03);
          }
        }
        g.restore();

        if (strokeW > 0) {
          g.save();
          g.beginPath();
          g.arc(cx, cy, radius, 0, Math.PI * 2);
          g.lineWidth = strokeW;
          g.strokeStyle = '#151515';
          g.stroke();
          g.restore();
        }
      }

      /* =====================================================================
         6. CARD ARTWORK RENDERERS (STANDARD + VIP 20D + SUPER ROYAL 30D+)
         ===================================================================== */
      function truncateText(g, text, maxW) {
        if (!text) return 'User';
        if (g.measureText(text).width <= maxW) return text;
        let s = text;
        while (s.length > 2 && g.measureText(s + '…').width > maxW) {
          s = s.slice(0, -1);
        }
        return s + '…';
      }

      function drawStandardCardToCanvas(g, w, h, job) {
        g.fillStyle = PAPER_BASE_COLOR;
        g.fillRect(0, 0, w, h);

        const inset = 5;
        const borderW = job.tier === 'large' ? 4.5 : (job.tier === 'medium' ? 3.8 : 3.2);
        g.strokeStyle = '#141414';
        g.lineWidth = borderW;
        g.strokeRect(inset, inset, w - inset * 2, h - inset * 2);

        const avatarR = job.tier === 'large'
          ? Math.min(w, h) * 0.345
          : (job.tier === 'medium' ? Math.min(w, h) * 0.34 : Math.min(w, h) * 0.325);
        const avatarCx = w * 0.5;
        const avatarCy = h * 0.435;
        const avatarStroke = job.tier === 'large' ? 5.5 : (job.tier === 'medium' ? 4.5 : 3.6);

        drawAvatarCircle(
          g, avatarCx, avatarCy, avatarR,
          job.avatarImg, job.username, avatarStroke,
          job.fallbackColor, job.fallbackEmoji
        );

        const nameSize = job.tier === 'large' ? 31 : (job.tier === 'medium' ? 25 : 19);
        g.fillStyle = '#161616';
        g.font = `700 ${nameSize}px Georgia, "Times New Roman", serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';

        const cleanName = truncateText(g, job.username || 'Viewer', w - 42);
        const nameY = h * 0.86;
        g.fillText(cleanName, w * 0.5, nameY);
      }

      /* =====================================================================
         6b. BORDERLESS ORNATE METALLIC FILIGREE MEDALLION RENDERER
             - Gift 5-9D  ('silver'): Medium circular portrait wrapped in
               sculpted Silver Ring + Fine Silver Filigree Engravings
             - Gift 10-19D ('gold'):  Large circular portrait wrapped in
               luxurious Gold Ring + Baroque Gold Filigree Engravings
         ===================================================================== */
      function drawEngravedScrollCurl(g, len, wid, dir, pal, lw) {
        g.save();
        g.scale(1, dir);
        // Primary S-scroll tendril
        g.strokeStyle = pal.engraveInk;
        g.lineWidth = lw + 1.4;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(len * 0.34, -wid * 0.78, len * 0.82, -wid * 0.88, len, -wid * 0.24);
        g.bezierCurveTo(len * 1.12, wid * 0.26, len * 0.68, wid * 0.52, len * 0.54, wid * 0.14);
        g.bezierCurveTo(len * 0.48, -wid * 0.06, len * 0.68, -wid * 0.18, len * 0.76, -wid * 0.02);
        g.stroke();

        // Metallic sheen overlay stroke
        g.strokeStyle = pal.bright;
        g.lineWidth = lw * 0.72;
        g.stroke();

        // Secondary delicate inner leaf bud branching off the curl
        g.fillStyle = pal.mid;
        g.beginPath();
        g.moveTo(len * 0.34, -wid * 0.30);
        g.quadraticCurveTo(len * 0.54, -wid * 0.82, len * 0.72, -wid * 0.54);
        g.quadraticCurveTo(len * 0.52, -wid * 0.32, len * 0.34, -wid * 0.30);
        g.fill();
        g.strokeStyle = pal.engraveInk;
        g.lineWidth = Math.max(0.8, lw * 0.32);
        g.stroke();

        // Tiny engraved pearl at curl eye
        g.fillStyle = pal.specular;
        g.beginPath();
        g.arc(len * 0.66, wid * 0.04, Math.max(1.6, lw * 0.58), 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = pal.engraveInk;
        g.lineWidth = 0.8;
        g.stroke();
        g.restore();
      }

      function drawMetallicCrest(g, cx, topY, scale, pal, isGold) {
        g.save();
        g.translate(cx, topY);

        // Twin sweeping baroque filigree wings left & right of top crest
        for (const side of [-1, 1]) {
          g.save();
          g.scale(side, 1);
          g.translate(scale * 0.42, scale * 0.28);
          g.rotate(0.18);
          drawEngravedScrollCurl(g, scale * (isGold ? 2.15 : 1.75), scale * (isGold ? 0.88 : 0.72), 1, pal, isGold ? 2.6 : 2.1);
          g.restore();

          if (isGold) {
            g.save();
            g.scale(side, 1);
            g.translate(scale * 1.15, scale * 0.55);
            g.rotate(0.55);
            drawEngravedScrollCurl(g, scale * 1.25, scale * 0.55, -1, pal, 2.0);
            g.restore();
          }
        }

        // Central sculpted fleur-de-lis / royal filigree emblem
        const emblemGrad = g.createLinearGradient(0, -scale * 1.15, 0, scale * 0.55);
        emblemGrad.addColorStop(0.0, pal.specular);
        emblemGrad.addColorStop(0.35, pal.bright);
        emblemGrad.addColorStop(0.75, pal.mid);
        emblemGrad.addColorStop(1.0, pal.dark);

        // Side fleur petals
        for (const side of [-1, 1]) {
          g.save();
          g.scale(side, 1);
          g.fillStyle = emblemGrad;
          g.beginPath();
          g.moveTo(0, scale * 0.28);
          g.bezierCurveTo(scale * 0.48, -scale * 0.02, scale * 0.96, -scale * 0.48, scale * 0.64, -scale * 0.72);
          g.bezierCurveTo(scale * 0.40, -scale * 0.86, scale * 0.16, -scale * 0.36, 0, -scale * 0.08);
          g.closePath();
          g.fill();
          g.strokeStyle = pal.engraveInk;
          g.lineWidth = isGold ? 1.8 : 1.5;
          g.stroke();
          g.restore();
        }

        // Center pointed spear / diamond crest leaf
        g.fillStyle = emblemGrad;
        g.beginPath();
        g.moveTo(0, -scale * (isGold ? 1.22 : 1.02));
        g.bezierCurveTo(scale * 0.40, -scale * 0.64, scale * 0.34, -scale * 0.10, 0, scale * 0.34);
        g.bezierCurveTo(-scale * 0.34, -scale * 0.10, -scale * 0.40, -scale * 0.64, 0, -scale * (isGold ? 1.22 : 1.02));
        g.closePath();
        g.fill();
        g.strokeStyle = pal.engraveInk;
        g.lineWidth = isGold ? 1.9 : 1.6;
        g.stroke();

        // Inner center jewel / faceted diamond stud
        g.fillStyle = pal.gemCore;
        g.beginPath();
        g.moveTo(0, -scale * 0.58);
        g.lineTo(scale * 0.20, -scale * 0.28);
        g.lineTo(0, scale * 0.04);
        g.lineTo(-scale * 0.20, -scale * 0.28);
        g.closePath();
        g.fill();
        g.strokeStyle = pal.specular;
        g.lineWidth = 1.2;
        g.stroke();

        g.restore();
      }

      function drawMetallicOrnateCardToCanvas(g, w, h, job, metalType) {
        const isGold = metalType === 'gold';
        const pal = isGold ? {
          dark: '#78350f',
          mid: '#c27803',
          bright: '#facc15',
          specular: '#fef9c3',
          engraveInk: '#6b340a',
          shadow: 'rgba(68, 32, 6, 0.22)',
          gemCore: '#fde047',
          gemRim: '#92400e',
          textCol: '#451a03'
        } : {
          dark: '#475569',
          mid: '#94a3b8',
          bright: '#e2e8f0',
          specular: '#ffffff',
          engraveInk: '#334155',
          shadow: 'rgba(30, 41, 59, 0.20)',
          gemCore: '#e0f2fe',
          gemRim: '#475569',
          textCol: '#1e293b'
        };

        // Pure warm cream paper — NO rectangular frame border!
        g.fillStyle = PAPER_BASE_COLOR;
        g.fillRect(0, 0, w, h);

        const cx = w * 0.5;
        const cy = isGold ? (h * 0.442) : (h * 0.440);
        const photoR = isGold ? 132 : 100;
        const bandW = isGold ? 23 : 17;
        const outerRingR = photoR + bandW;

        // 1. Subtle embossed drop shadow beneath the entire circular medallion
        g.save();
        g.fillStyle = pal.shadow;
        g.beginPath();
        g.arc(cx + 3, cy + 5, outerRingR + (isGold ? 16 : 12), 0, Math.PI * 2);
        g.fill();
        g.restore();

        // 2. Outer Engraved Baroque Scalloped Filigree Halo (Ukiran Kelopak Melingkar)
        const lobeCount = isGold ? 20 : 16;
        const lobeOuterR = outerRingR + (isGold ? 22 : 16);
        g.save();
        g.translate(cx, cy);
        for (let i = 0; i < lobeCount; i++) {
          const a = (i / lobeCount) * Math.PI * 2;
          const step = (Math.PI * 2) / lobeCount;
          g.save();
          g.rotate(a);

          const lobeGrad = g.createRadialGradient(outerRingR, 0, 2, lobeOuterR, 0, isGold ? 24 : 18);
          lobeGrad.addColorStop(0.0, pal.mid);
          lobeGrad.addColorStop(0.55, pal.bright);
          lobeGrad.addColorStop(1.0, pal.specular);

          // Outer sculpted scalloped arch
          g.fillStyle = lobeGrad;
          g.beginPath();
          g.moveTo(outerRingR - 2, -Math.sin(step * 0.48) * outerRingR);
          g.quadraticCurveTo(
            lobeOuterR + (isGold ? 6 : 4), -Math.sin(step * 0.24) * lobeOuterR,
            lobeOuterR + (isGold ? 3 : 2), 0
          );
          g.quadraticCurveTo(
            lobeOuterR + (isGold ? 6 : 4), Math.sin(step * 0.24) * lobeOuterR,
            outerRingR - 2, Math.sin(step * 0.48) * outerRingR
          );
          g.closePath();
          g.fill();
          g.strokeStyle = pal.engraveInk;
          g.lineWidth = isGold ? 1.8 : 1.5;
          g.stroke();

          // Chased inner filigree scroll arch inside each lobe
          g.strokeStyle = pal.engraveInk;
          g.lineWidth = isGold ? 1.3 : 1.1;
          g.beginPath();
          g.arc(outerRingR + (isGold ? 5 : 4), 0, isGold ? 9.5 : 7.0, -Math.PI * 0.42, Math.PI * 0.42);
          g.stroke();

          // Fine metallic bead tip at every lobe crest
          g.fillStyle = pal.specular;
          g.beginPath();
          g.arc(lobeOuterR + (isGold ? 4.5 : 3.2), 0, isGold ? 3.2 : 2.5, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = pal.engraveInk;
          g.lineWidth = 1.0;
          g.stroke();

          // Delicate carved curls protruding along cardinal & diagonal axes
          if (i % (isGold ? 2 : 2) === 0) {
            g.save();
            g.translate(outerRingR + (isGold ? 12 : 9), 0);
            const curlLen = isGold ? 22 : 16;
            const curlWid = isGold ? 11 : 8;
            drawEngravedScrollCurl(g, curlLen, curlWid, 1, pal, isGold ? 1.7 : 1.4);
            drawEngravedScrollCurl(g, curlLen, curlWid, -1, pal, isGold ? 1.7 : 1.4);
            g.restore();
          }

          g.restore();
        }
        g.restore();

        // 3. Left & Right Flowing Side Filigree Swirls (Ukiran Samping Simetris)
        for (const side of [-1, 1]) {
          g.save();
          g.translate(cx + side * (outerRingR + (isGold ? 8 : 6)), cy);
          g.scale(side, 1);
          const sLen = isGold ? 38 : 26;
          const sWid = isGold ? 22 : 15;
          g.save(); g.rotate(-0.32); drawEngravedScrollCurl(g, sLen, sWid, -1, pal, isGold ? 2.2 : 1.7); g.restore();
          g.save(); g.rotate(0.32);  drawEngravedScrollCurl(g, sLen, sWid, 1, pal, isGold ? 2.2 : 1.7);  g.restore();
          g.restore();
        }

        // 4. Sculpted Main Metallic Circular Bezel Ring wrapping the Profile Photo
        g.save();
        // Outer metallic bevel ring
        const ringGrad = g.createLinearGradient(cx - outerRingR, cy - outerRingR, cx + outerRingR, cy + outerRingR);
        ringGrad.addColorStop(0.0, pal.dark);
        ringGrad.addColorStop(0.18, pal.bright);
        ringGrad.addColorStop(0.36, pal.specular);
        ringGrad.addColorStop(0.54, pal.mid);
        ringGrad.addColorStop(0.74, pal.bright);
        ringGrad.addColorStop(0.88, pal.dark);
        ringGrad.addColorStop(1.0, pal.bright);

        g.beginPath();
        g.arc(cx, cy, outerRingR, 0, Math.PI * 2);
        g.arc(cx, cy, photoR - 1, 0, Math.PI * 2, true);
        g.fillStyle = ringGrad;
        g.fill('evenodd');

        // Crisp outer & inner engraved rim borders
        g.strokeStyle = pal.engraveInk;
        g.lineWidth = isGold ? 2.4 : 2.0;
        g.beginPath();
        g.arc(cx, cy, outerRingR, 0, Math.PI * 2);
        g.stroke();

        // Recessed inner channel groove lines inside the metallic ring
        const midBandR = photoR + bandW * 0.5;
        g.strokeStyle = pal.engraveInk;
        g.lineWidth = 1.25;
        g.beginPath();
        g.arc(cx, cy, outerRingR - 3.6, 0, Math.PI * 2);
        g.stroke();

        g.strokeStyle = pal.specular;
        g.lineWidth = 1.3;
        g.beginPath();
        g.arc(cx, cy, photoR + 3.4, 0, Math.PI * 2);
        g.stroke();

        // Continuous engraved diamond-braid / wave etching inside the metallic ring band
        const waveSteps = isGold ? 72 : 56;
        g.strokeStyle = pal.engraveInk;
        g.lineWidth = isGold ? 1.4 : 1.15;
        g.beginPath();
        for (let i = 0; i <= waveSteps; i++) {
          const a = (i / waveSteps) * Math.PI * 2;
          const rOff = Math.sin(a * (isGold ? 24 : 18)) * (bandW * 0.22);
          const rx = cx + Math.cos(a) * (midBandR + rOff);
          const ry = cy + Math.sin(a) * (midBandR + rOff);
          if (i === 0) g.moveTo(rx, ry);
          else g.lineTo(rx, ry);
        }
        g.closePath();
        g.stroke();

        // Milgrain beaded pearl pearls running cleanly around the ring center
        const beadCount = isGold ? 40 : 32;
        const beadR = isGold ? 3.0 : 2.3;
        for (let i = 0; i < beadCount; i++) {
          const a = (i / beadCount) * Math.PI * 2;
          const bx = cx + Math.cos(a) * midBandR;
          const by = cy + Math.sin(a) * midBandR;
          g.fillStyle = pal.specular;
          g.beginPath();
          g.arc(bx, by, beadR, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = pal.engraveInk;
          g.lineWidth = 0.9;
          g.stroke();
        }

        // 8 Jewel-Cut Diamond Studs mounted around the ring bezel
        const studCount = isGold ? 8 : 4;
        for (let i = 0; i < studCount; i++) {
          const a = (i / studCount) * Math.PI * 2 - Math.PI * 0.5;
          const sx = cx + Math.cos(a) * midBandR;
          const sy = cy + Math.sin(a) * midBandR;
          const sr = isGold ? 6.5 : 5.2;
          g.save();
          g.translate(sx, sy);
          g.rotate(a + Math.PI * 0.25);
          g.fillStyle = pal.gemCore;
          g.beginPath();
          g.moveTo(0, -sr);
          g.lineTo(sr * 0.78, 0);
          g.lineTo(0, sr);
          g.lineTo(-sr * 0.78, 0);
          g.closePath();
          g.fill();
          g.strokeStyle = pal.engraveInk;
          g.lineWidth = 1.25;
          g.stroke();
          g.restore();
        }
        g.restore();

        // 5. Top Sculpted Metallic Crest & Bottom Engraved Scroll Bow
        drawMetallicCrest(g, cx, cy - outerRingR - (isGold ? 13 : 10), isGold ? 22 : 16, pal, isGold);

        // Bottom symmetrical filigree scroll flourish hugging the lower rim
        g.save();
        g.translate(cx, cy + outerRingR + (isGold ? 11 : 8));
        for (const side of [-1, 1]) {
          g.save();
          g.scale(side, 1);
          g.translate(isGold ? 5 : 4, 0);
          g.rotate(-0.14);
          drawEngravedScrollCurl(g, isGold ? 46 : 34, isGold ? 17 : 13, 1, pal, isGold ? 2.2 : 1.8);
          g.restore();
        }
        // Center drop jewel at bottom of ring
        const dropS = isGold ? 9 : 7;
        g.fillStyle = pal.gemCore;
        g.beginPath();
        g.moveTo(0, -dropS * 0.8);
        g.lineTo(dropS * 0.72, 0);
        g.lineTo(0, dropS * 1.15);
        g.lineTo(-dropS * 0.72, 0);
        g.closePath();
        g.fill();
        g.strokeStyle = pal.engraveInk;
        g.lineWidth = 1.4;
        g.stroke();
        g.restore();

        // 6. Circular Profile Photo tightly nestled inside the engraved bezel
        drawAvatarCircle(
          g, cx, cy, photoR,
          job.avatarImg, job.username, 0,
          job.fallbackColor, job.fallbackEmoji
        );

        // Crisp inner bevel shadow rim around photo edge
        g.save();
        g.strokeStyle = pal.engraveInk;
        g.lineWidth = isGold ? 2.4 : 2.0;
        g.beginPath();
        g.arc(cx, cy, photoR, 0, Math.PI * 2);
        g.stroke();

        // Subtle metallic specular glint arc on upper-left of ring
        g.strokeStyle = 'rgba(255, 255, 255, 0.58)';
        g.lineWidth = isGold ? 3.2 : 2.6;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(cx, cy, outerRingR - 2.5, Math.PI * 1.08, Math.PI * 1.42);
        g.stroke();
        g.restore();

        // 7. Elegant Engraved Nameplate Text & Metallic Tapered Flourish Underline (NO Box!)
        const nameY = isGold ? (h - 44) : (h - 32);
        const cleanName = truncateText(g, job.username || 'Viewer', w - 64);

        g.save();
        g.fillStyle = pal.textCol;
        g.font = `900 ${isGold ? 33 : 26}px Georgia, "Times New Roman", serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(isGold ? `❖ ${cleanName} ❖` : `✦ ${cleanName} ✦`, cx, nameY);

        // Tapered engraved metallic underline with center diamond
        const lineW = Math.min(w * 0.70, g.measureText(cleanName).width + (isGold ? 90 : 64));
        const lineY = nameY + (isGold ? 21 : 17);
        const uGrad = g.createLinearGradient(cx - lineW * 0.5, 0, cx + lineW * 0.5, 0);
        uGrad.addColorStop(0.0, 'rgba(0,0,0,0)');
        uGrad.addColorStop(0.22, pal.mid);
        uGrad.addColorStop(0.50, pal.engraveInk);
        uGrad.addColorStop(0.78, pal.mid);
        uGrad.addColorStop(1.0, 'rgba(0,0,0,0)');
        g.strokeStyle = uGrad;
        g.lineWidth = isGold ? 2.6 : 2.1;
        g.beginPath();
        g.moveTo(cx - lineW * 0.5, lineY);
        g.lineTo(cx + lineW * 0.5, lineY);
        g.stroke();

        // Small engraved metallic diamond in center of underline
        const ud = isGold ? 5.2 : 4.0;
        g.fillStyle = pal.bright;
        g.beginPath();
        g.moveTo(cx, lineY - ud);
        g.lineTo(cx + ud * 1.2, lineY);
        g.lineTo(cx, lineY + ud);
        g.lineTo(cx - ud * 1.2, lineY);
        g.closePath();
        g.fill();
        g.strokeStyle = pal.engraveInk;
        g.lineWidth = 1.1;
        g.stroke();
        g.restore();
      }

      function drawLeaf(g, x, y, angle, len, wid, color1, color2) {
        g.save();
        g.translate(x, y);
        g.rotate(angle);
        const grad = g.createLinearGradient(0, 0, len, 0);
        grad.addColorStop(0, color1);
        grad.addColorStop(1, color2);
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(len * 0.45, -wid, len, 0);
        g.quadraticCurveTo(len * 0.45, wid, 0, 0);
        g.fill();

        g.strokeStyle = 'rgba(255, 250, 220, 0.35)';
        g.lineWidth = Math.max(1, wid * 0.11);
        g.beginPath();
        g.moveTo(len * 0.1, 0);
        g.lineTo(len * 0.85, 0);
        g.stroke();
        g.restore();
      }

      function drawRoseBloom(g, x, y, size, outerCol, innerCol, centerCol, rot) {
        g.save();
        g.translate(x, y);
        g.rotate(rot);

        g.fillStyle = 'rgba(60, 35, 18, 0.14)';
        g.beginPath();
        g.arc(2, 3, size * 0.98, 0, Math.PI * 2);
        g.fill();

        const petals = 5;
        for (let i = 0; i < petals; i++) {
          const a = (i / petals) * Math.PI * 2;
          g.save();
          g.rotate(a);
          const grad = g.createRadialGradient(size * 0.32, 0, size * 0.08, size * 0.38, 0, size * 0.65);
          grad.addColorStop(0, innerCol);
          grad.addColorStop(1, outerCol);
          g.fillStyle = grad;
          g.beginPath();
          g.ellipse(size * 0.42, 0, size * 0.46, size * 0.38, 0, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = 'rgba(90, 10, 25, 0.22)';
          g.lineWidth = 1.2;
          g.stroke();
          g.restore();
        }

        for (let i = 0; i < petals; i++) {
          const a = (i / petals) * Math.PI * 2 + 0.62;
          g.save();
          g.rotate(a);
          g.fillStyle = innerCol;
          g.beginPath();
          g.ellipse(size * 0.24, 0, size * 0.30, size * 0.25, 0, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = 'rgba(255, 255, 255, 0.28)';
          g.lineWidth = 1;
          g.stroke();
          g.restore();
        }

        g.fillStyle = centerCol;
        g.beginPath();
        g.arc(0, 0, size * 0.22, 0, Math.PI * 2);
        g.fill();

        g.strokeStyle = 'rgba(255, 245, 210, 0.72)';
        g.lineWidth = Math.max(1.2, size * 0.06);
        g.beginPath();
        for (let t = 0; t < Math.PI * 3.2; t += 0.28) {
          const rr = (t / (Math.PI * 3.2)) * size * 0.20;
          const px = Math.cos(t) * rr;
          const py = Math.sin(t) * rr;
          if (t === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.stroke();
        g.restore();
      }

      function drawSakuraBlossom(g, x, y, size, color, rot) {
        g.save();
        g.translate(x, y);
        g.rotate(rot);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          g.save();
          g.rotate(a);
          g.fillStyle = color;
          g.beginPath();
          g.moveTo(0, 0);
          g.bezierCurveTo(size * 0.3, -size * 0.48, size * 0.92, -size * 0.34, size, -size * 0.08);
          g.lineTo(size * 0.82, 0);
          g.lineTo(size, size * 0.08);
          g.bezierCurveTo(size * 0.92, size * 0.34, size * 0.3, size * 0.48, 0, 0);
          g.fill();
          g.restore();
        }
        g.fillStyle = '#f59e0b';
        g.beginPath();
        g.arc(0, 0, size * 0.2, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fef08a';
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          g.beginPath();
          g.arc(Math.cos(a) * size * 0.26, Math.sin(a) * size * 0.26, size * 0.06, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
      }

      function drawVipRubberStamp(g, cx, cy, radius, isRoyal) {
        g.save();
        g.translate(cx, cy);
        g.rotate(isRoyal ? -0.22 : -0.28);

        const inkColor = isRoyal ? '#9f1239' : '#b91c1c';
        const goldColor = '#b45309';

        g.fillStyle = 'rgba(237, 229, 198, 0.88)';
        g.beginPath();
        g.arc(0, 0, radius, 0, Math.PI * 2);
        g.fill();

        g.strokeStyle = inkColor;
        g.lineWidth = radius * 0.095;
        g.beginPath();
        g.arc(0, 0, radius * 0.94, 0, Math.PI * 2);
        g.stroke();

        g.save();
        g.setLineDash([radius * 0.12, radius * 0.08]);
        g.lineWidth = radius * 0.04;
        g.strokeStyle = isRoyal ? goldColor : inkColor;
        g.beginPath();
        g.arc(0, 0, radius * 0.77, 0, Math.PI * 2);
        g.stroke();
        g.restore();

        g.fillStyle = inkColor;
        const bw = radius * 1.62;
        const bh = radius * 0.56;
        g.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);

        g.strokeStyle = '#fef3c7';
        g.lineWidth = 2;
        g.strokeRect(-bw * 0.5 + 3, -bh * 0.5 + 3, bw - 6, bh - 6);

        g.fillStyle = '#fffbeb';
        g.font = `900 ${Math.round(radius * (isRoyal ? 0.36 : 0.42))}px "Arial Black", Impact, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(isRoyal ? 'ROYAL VIP' : '★ VIP ★', 0, 1);

        g.fillStyle = inkColor;
        g.font = `900 ${Math.round(radius * 0.18)}px sans-serif`;
        g.fillText(isRoyal ? '👑 SUPER SULTAN 👑' : 'SPECIAL GIFT', 0, -radius * 0.54);
        g.fillText(isRoyal ? '30+ DIAMONDS' : '20 DIAMONDS', 0, radius * 0.56);

        g.fillStyle = PAPER_BASE_COLOR;
        for (let i = 0; i < 36; i++) {
          const sx = Math.cos(i * 2.3) * radius * (0.3 + (i % 7) * 0.09);
          const sy = Math.sin(i * 3.1) * radius * (0.3 + (i % 5) * 0.11);
          g.globalAlpha = 0.28;
          g.fillRect(sx, sy, 2.5, 2.5);
        }
        g.restore();
      }

      function drawFloralVipCardToCanvas(g, w, h, job, isRoyal) {
        // Pure cream paper — NO rectangular border box!
        g.fillStyle = PAPER_BASE_COLOR;
        g.fillRect(0, 0, w, h);

        const cx = w * 0.5;
        const cy = h * (isRoyal ? 0.455 : 0.45);
        const photoR = isRoyal ? Math.min(w, h) * 0.295 : Math.min(w, h) * 0.265;
        const ringR = photoR + (isRoyal ? 34 : 26);

        g.save();
        g.strokeStyle = isRoyal ? 'rgba(180, 128, 32, 0.55)' : 'rgba(166, 118, 42, 0.42)';
        g.lineWidth = isRoyal ? 3.5 : 2.5;
        g.beginPath();
        g.arc(cx, cy, ringR + 4, 0, Math.PI * 2);
        g.stroke();
        if (isRoyal) {
          g.setLineDash([8, 6]);
          g.lineWidth = 2.2;
          g.beginPath();
          g.arc(cx, cy, ringR + 36, 0, Math.PI * 2);
          g.stroke();
        }
        g.restore();

        const leafCount = isRoyal ? 38 : 22;
        for (let i = 0; i < leafCount; i++) {
          const a = (i / leafCount) * Math.PI * 2;
          const dist = ringR + (i % 2 === 0 ? 4 : (isRoyal ? 26 : 12));
          const lx = cx + Math.cos(a) * dist;
          const ly = cy + Math.sin(a) * dist;
          const leafAngle = a + (i % 2 === 0 ? 0.55 : -0.55);
          const len = isRoyal ? (42 + (i % 3) * 12) : (34 + (i % 3) * 8);
          const wid = len * 0.34;
          const greenA = (i % 3 === 0) ? '#166534' : ((i % 3 === 1) ? '#15803d' : '#3f6212');
          const greenB = (i % 3 === 0) ? '#4ade80' : '#86efac';
          drawLeaf(g, lx, ly, leafAngle, len, wid, greenA, greenB);
        }

        g.save();
        g.fillStyle = 'rgba(40, 26, 10, 0.18)';
        g.beginPath();
        g.arc(cx + 3, cy + 5, photoR + 6, 0, Math.PI * 2);
        g.fill();
        g.restore();

        drawAvatarCircle(g, cx, cy, photoR, job.avatarImg, job.username, 0);

        g.save();
        const ringGrad = g.createLinearGradient(cx - photoR, cy - photoR, cx + photoR, cy + photoR);
        ringGrad.addColorStop(0, '#92400e');
        ringGrad.addColorStop(0.35, '#facc15');
        ringGrad.addColorStop(0.7, '#b45309');
        ringGrad.addColorStop(1, '#fef08a');
        g.strokeStyle = ringGrad;
        g.lineWidth = isRoyal ? 7 : 5.5;
        g.beginPath();
        g.arc(cx, cy, photoR + 2, 0, Math.PI * 2);
        g.stroke();
        g.restore();

        const rosePalettes = [
          ['#9f1239', '#e11d48', '#fda4af'],
          ['#be185d', '#f472b6', '#fce7f3'],
          ['#c2410c', '#fb923c', '#ffedd5'],
          ['#b45309', '#f59e0b', '#fef3c7'],
          ['#9d174d', '#ec4899', '#fbcfe8']
        ];

        const mainBlooms = isRoyal ? 18 : 12;
        for (let i = 0; i < mainBlooms; i++) {
          const a = (i / mainBlooms) * Math.PI * 2 - Math.PI * 0.5;
          const jitterR = ringR + (i % 2 === 0 ? 4 : 16);
          const fx = cx + Math.cos(a) * jitterR;
          const fy = cy + Math.sin(a) * jitterR;
          const pal = rosePalettes[i % rosePalettes.length];
          const sz = isRoyal ? (36 + (i % 3) * 7) : (29 + (i % 3) * 5);
          drawRoseBloom(g, fx, fy, sz, pal[0], pal[1], pal[2], a * 1.4);
        }

        const sakuraCount = isRoyal ? 26 : 14;
        const sakuraColors = ['#f9a8d4', '#fde68a', '#fda4af', '#fbcfe8', '#fed7aa'];
        for (let i = 0; i < sakuraCount; i++) {
          const a = ((i + 0.5) / sakuraCount) * Math.PI * 2;
          const dist = ringR + (isRoyal ? (32 + (i % 3) * 16) : (18 + (i % 2) * 10));
          const sx = cx + Math.cos(a) * dist;
          const sy = cy + Math.sin(a) * dist;
          const sz = isRoyal ? (19 + (i % 3) * 5) : (15 + (i % 2) * 4);
          drawSakuraBlossom(g, sx, sy, sz, sakuraColors[i % sakuraColors.length], a * 2.1);
        }

        if (isRoyal) {
          const outerBlooms = 14;
          for (let i = 0; i < outerBlooms; i++) {
            const a = ((i + 0.35) / outerBlooms) * Math.PI * 2;
            const dist = ringR + 54 + (i % 2) * 14;
            const fx = cx + Math.cos(a) * dist;
            const fy = cy + Math.sin(a) * dist;
            if (fx > 38 && fx < w - 38 && fy > 38 && fy < h - 88) {
              const pal = rosePalettes[(i + 2) % rosePalettes.length];
              drawRoseBloom(g, fx, fy, 25 + (i % 3) * 5, pal[0], pal[1], pal[2], a * 2.7);
            }
          }

          for (let i = 0; i < 28; i++) {
            const a = (i / 28) * Math.PI * 2 + 0.15;
            const dist = ringR + 68 + (i % 4) * 12;
            const px = cx + Math.cos(a) * dist;
            const py = cy + Math.sin(a) * dist;
            if (px > 18 && px < w - 18 && py > 18 && py < h - 70) {
              g.save();
              g.translate(px, py);
              g.rotate(a);
              g.fillStyle = (i % 2 === 0) ? '#d97706' : '#f43f5e';
              g.globalAlpha = 0.72;
              g.beginPath();
              g.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2);
              g.fill();
              g.restore();
            }
          }
        }

        const stampR = isRoyal ? 78 : 68;
        const stampX = cx + photoR * 0.96;
        const stampY = cy - photoR * 0.76;
        drawVipRubberStamp(
          g,
          Math.min(w - stampR - 10, stampX),
          Math.max(stampR + 10, stampY),
          stampR,
          isRoyal
        );

        const nameY = h - (isRoyal ? 46 : 44);
        const cleanName = truncateText(g, job.username || 'Sultan_VIP', w - 80);

        g.save();
        g.fillStyle = isRoyal ? '#7c2d12' : '#1c1917';
        g.font = `900 ${isRoyal ? 38 : 34}px Georgia, "Times New Roman", serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(isRoyal ? `👑 ${cleanName} 👑` : `❀ ${cleanName} ❀`, cx, nameY);

        const tw = Math.min(w * 0.65, g.measureText(cleanName).width + 64);
        const lineGrad = g.createLinearGradient(cx - tw * 0.5, 0, cx + tw * 0.5, 0);
        lineGrad.addColorStop(0, 'rgba(180, 83, 9, 0)');
        lineGrad.addColorStop(0.5, isRoyal ? '#b45309' : '#9f1239');
        lineGrad.addColorStop(1, 'rgba(180, 83, 9, 0)');
        g.strokeStyle = lineGrad;
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(cx - tw * 0.5, nameY + 23);
        g.lineTo(cx + tw * 0.5, nameY + 23);
        g.stroke();
        g.restore();
      }

      /* =====================================================================
         7. DYNAMIC PAGE PACKER
         ===================================================================== */
      function rectsOverlap(a, b) {
        return !(
          a.x + a.w <= b.x ||
          b.x + b.w <= a.x ||
          a.y + a.h <= b.y ||
          b.y + b.h <= a.y
        );
      }

      function findSlotOnCurrentPage(tier) {
        const spec = TIER_SPEC[tier] || TIER_SPEC.small;
        const marginX = 34;
        const marginTop = 26;
        const marginBot = 24;
        const usableW = PAPER_TEX_W - marginX * 2;

        if (tier === 'vip20' || tier === 'royal30') {
          if (currentPageRects.length > 0) return null;
          return {
            x: Math.round((PAPER_TEX_W - spec.w) * 0.5),
            y: Math.round((PAGE_TEX_H - spec.h) * 0.5),
            w: spec.w,
            h: spec.h
          };
        }

        if (currentPageRects.some(r => r.tier === 'vip20' || r.tier === 'royal30')) {
          return null;
        }

        let candidateXs = [];
        if (tier === 'small') {
          const gap = (usableW - spec.w * 3) / 2;
          candidateXs = [marginX, marginX + spec.w + gap, marginX + (spec.w + gap) * 2];
        } else if (tier === 'medium') {
          const gap = usableW - spec.w * 2;
          candidateXs = [marginX, marginX + spec.w + Math.max(18, gap), Math.round((PAPER_TEX_W - spec.w) * 0.5)];
        } else {
          const preferRight = (pageCount % 2 === 0);
          candidateXs = preferRight
            ? [PAPER_TEX_W - marginX - spec.w, marginX, Math.round((PAPER_TEX_W - spec.w) * 0.5)]
            : [marginX, PAPER_TEX_W - marginX - spec.w, Math.round((PAPER_TEX_W - spec.w) * 0.5)];
        }

        const ySet = new Set([marginTop]);
        for (const r of currentPageRects) {
          ySet.add(r.y);
          ySet.add(r.y + r.h + 18);
        }
        const candidateYs = Array.from(ySet).sort((a, b) => a - b);

        for (const cy of candidateYs) {
          if (cy + spec.h > PAGE_TEX_H - marginBot) continue;
          for (const cx of candidateXs) {
            if (cx < marginX - 2 || cx + spec.w > PAPER_TEX_W - marginX + 2) continue;
            const probe = { x: cx - 8, y: cy - 8, w: spec.w + 16, h: spec.h + 16 };
            const hit = currentPageRects.some(r => rectsOverlap(probe, r));
            if (!hit) {
              return { x: Math.round(cx), y: Math.round(cy), w: spec.w, h: spec.h };
            }
          }
        }
        return null;
      }

      /* =====================================================================
         8. AUDIO ENGINE (CNC SERVO + PAPER FEED + POP & FIREWORK SFX)
         ===================================================================== */
      let audioCtx = null;
      let audioUnlocked = false;
      let servoOsc = null;
      let servoGain = null;

      function isSoundEnabled() {
        const chk = document.getElementById('chkSound');
        return !chk || chk.checked;
      }

      function unlockAudio() {
        if (audioUnlocked) return;
        audioUnlocked = true;
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC && !audioCtx) audioCtx = new AC();
          if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        } catch (e) {}
      }

      function startPrintSound(isGift) {
        if (!isSoundEnabled() || document.hidden) return;
        try {
          const el = document.getElementById(isGift ? 'sfxPrintGift' : 'sfxPrintComment');
          if (el) {
            el.volume = 0.28;
            el.currentTime = 0;
            el.play().catch(() => startSynthServo());
            return;
          }
        } catch (e) {}
        startSynthServo();
      }

      function startSynthServo() {
        if (!audioCtx || !isSoundEnabled()) return;
        stopSynthServo();
        try {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(240, audioCtx.currentTime);
          gain.gain.setValueAtTime(0.018, audioCtx.currentTime);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start();
          servoOsc = osc;
          servoGain = gain;
        } catch (e) {}
      }

      function modulateSynthServo(freq) {
        if (servoOsc && audioCtx) {
          try { servoOsc.frequency.setTargetAtTime(freq, audioCtx.currentTime, 0.03); } catch (e) {}
        }
      }

      function stopSynthServo() {
        if (servoOsc) {
          try { servoOsc.stop(); servoOsc.disconnect(); } catch (e) {}
          servoOsc = null;
        }
        if (servoGain) {
          try { servoGain.disconnect(); } catch (e) {}
          servoGain = null;
        }
      }

      function stopPrintSound() {
        stopSynthServo();
        ['sfxPrintComment', 'sfxPrintGift'].forEach(id => {
          const el = document.getElementById(id);
          if (el) {
            try { el.pause(); el.currentTime = 0; } catch (e) {}
          }
        });
      }

      function playPaperFeedSound() {
        if (!isSoundEnabled() || !audioCtx || document.hidden) return;
        try {
          const now = audioCtx.currentTime;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(115, now);
          osc.frequency.linearRampToValueAtTime(165, now + 0.35);
          osc.frequency.linearRampToValueAtTime(98, now + 1.0);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.035, now + 0.12);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now);
          osc.stop(now + 1.08);
        } catch (e) {}
      }

      function playBubblePopSound() {
        if (!isSoundEnabled() || !audioCtx || document.hidden) return;
        try {
          const now = audioCtx.currentTime;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(320, now);
          osc.frequency.exponentialRampToValueAtTime(960, now + 0.075);
          gain.gain.setValueAtTime(0.07, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now);
          osc.stop(now + 0.095);
        } catch (e) {}
      }

      function playFireworkBurstSound() {
        if (!isSoundEnabled() || !audioCtx || document.hidden) return;
        try {
          const now = audioCtx.currentTime;
          // Deep thump
          const osc = audioCtx.createOscillator();
          const g1 = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(150, now);
          osc.frequency.exponentialRampToValueAtTime(38, now + 0.25);
          g1.gain.setValueAtTime(0.09, now);
          g1.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          osc.connect(g1);
          g1.connect(audioCtx.destination);
          osc.start(now);
          osc.stop(now + 0.3);

          // Crisp crackle noise burst
          const bufLen = Math.floor(audioCtx.sampleRate * 0.24);
          const buf = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
          const ch = buf.getChannelData(0);
          for (let i = 0; i < bufLen; i++) {
            ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.35));
          }
          const src = audioCtx.createBufferSource();
          src.buffer = buf;
          const filt = audioCtx.createBiquadFilter();
          filt.type = 'bandpass';
          filt.frequency.value = 1800;
          const g2 = audioCtx.createGain();
          g2.gain.setValueAtTime(0.06, now);
          g2.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
          src.connect(filt);
          filt.connect(g2);
          g2.connect(audioCtx.destination);
          src.start(now);
        } catch (e) {}
      }

      function playVipChime() {
        if (!isSoundEnabled() || document.hidden) return;
        try {
          const el = document.getElementById('sfxPrintWinner');
          if (el) {
            el.volume = 0.4;
            el.currentTime = 0;
            el.play().catch(() => {});
          }
        } catch (e) {}
      }

      window.stopAllTts = function () {
        stopPrintSound();
      };

      /* =====================================================================
         9. SPECTACULAR 60FPS GIFT EFFECTS ENGINE (#fxCanvas)
         3 Modes:
          1) Balon Terbang (Flying glossy 3D balloons + Hero Donor Photo Balloon)
          2) Bubble Meledak (Giant iridescent photo-bubble rising & popping into photo-bubbles!)
          3) Kembang Api Bubble Foto (Firework rockets exploding where EVERY firework
             particle is an iridescent mini bubble containing the donor's profile photo!)
         ===================================================================== */
      const fx = {
        balloons: [],
        heroBubbles: [],
        popBubbles: [],
        rockets: [],
        fwPhotoBubbles: [],
        sparks: [],
        banners: []
      };

      function createAvatarStampCanvas(avatarImg, username, sizePx) {
        const c = document.createElement('canvas');
        c.width = sizePx;
        c.height = sizePx;
        const g = c.getContext('2d');
        drawAvatarCircle(g, sizePx * 0.5, sizePx * 0.5, sizePx * 0.46, avatarImg, username, 0);
        return c;
      }

      function drawIridescentPhotoBubble(g, x, y, r, avatarStamp, alpha, shimmerPhase) {
        if (r < 2 || alpha <= 0.01) return;
        g.save();
        g.globalAlpha = Math.max(0, Math.min(1, alpha));

        // 1. Donor circular photo inside the soap bubble
        if (avatarStamp) {
          g.save();
          g.beginPath();
          g.arc(x, y, r * 0.88, 0, Math.PI * 2);
          g.clip();
          g.globalAlpha = Math.max(0, Math.min(1, alpha * 0.92));
          g.drawImage(avatarStamp, x - r * 0.92, y - r * 0.92, r * 1.84, r * 1.84);
          g.restore();
        }

        // 2. Iridescent rainbow soap-bubble film overlay
        const rimGrad = g.createRadialGradient(x - r * 0.28, y - r * 0.28, r * 0.15, x, y, r);
        const hueA = Math.round((shimmerPhase * 70) % 360);
        const hueB = (hueA + 110) % 360;
        const hueC = (hueA + 220) % 360;
        rimGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.22)');
        rimGrad.addColorStop(0.62, 'rgba(255, 255, 255, 0.02)');
        rimGrad.addColorStop(0.84, `hsla(${hueA}, 95%, 72%, 0.46)`);
        rimGrad.addColorStop(0.94, `hsla(${hueB}, 95%, 68%, 0.72)`);
        rimGrad.addColorStop(1.0, `hsla(${hueC}, 95%, 78%, 0.88)`);

        g.fillStyle = rimGrad;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();

        // Crisp glowing outer bubble edge
        g.strokeStyle = `hsla(${hueB}, 100%, 84%, 0.88)`;
        g.lineWidth = Math.max(1.2, r * 0.075);
        g.stroke();

        // Glossy specular crescent reflection top-left
        g.fillStyle = 'rgba(255, 255, 255, 0.78)';
        g.beginPath();
        g.ellipse(x - r * 0.34, y - r * 0.34, r * 0.24, r * 0.12, -0.75, 0, Math.PI * 2);
        g.fill();

        // Tiny secondary reflection dot bottom-right
        g.fillStyle = 'rgba(255, 255, 255, 0.45)';
        g.beginPath();
        g.arc(x + r * 0.36, y + r * 0.36, r * 0.075, 0, Math.PI * 2);
        g.fill();

        g.restore();
      }

      function addFloatingBanner(username, giftLabel, accentColor) {
        fx.banners.push({
          text: `${username}`,
          sub: giftLabel || '🎁 GIFT!',
          color: accentColor || '#25f4ee',
          x: viewW * 0.5,
          y: viewH * 0.26,
          age: 0,
          life: 2.5
        });
      }

      // --- 1. BALON TERBANG ---
      async function playBalloonsGiftAnim(job, customCount) {
        const avatarImg = job.avatarImg || await loadAvatarImage(job.avatarUrl);
        const stamp = createAvatarStampCanvas(avatarImg, job.username, 140);
        const diamonds = Math.max(1, parseInt(job.totalDiamonds || job.count || 1, 10) || 1);
        const hasCustom = Number.isFinite(Number(customCount)) && Number(customCount) > 0;
        const totalBalloons = hasCustom
          ? Math.max(1, Math.min(60, Math.round(Number(customCount))))
          : Math.min(20, 11 + Math.floor(diamonds / 3));
        const surroundCount = Math.max(0, totalBalloons - 1);
        const colors = ['#ff3b7f', '#25f4ee', '#facc15', '#a855f7', '#fb7185', '#38bdf8', '#4ade80', '#fb923c'];

        // Hero Center Photo Balloon
        fx.balloons.push({
          isHero: true,
          x: viewW * 0.5,
          y: viewH + 75,
          vx: 0,
          vy: -(viewH * 0.23),
          rx: Math.min(54, viewW * 0.14),
          ry: Math.min(64, viewW * 0.165),
          color: '#ff2d75',
          swayAmp: 18,
          swayFreq: 2.2,
          phase: 0,
          stamp,
          username: job.username || 'Donor',
          giftLabel: job.giftName || '🎈 Gift!',
          age: 0
        });

        // Surrounding colorful glossy balloons (some with mini donor photo too!)
        for (let i = 0; i < surroundCount; i++) {
          const r = 18 + Math.random() * 18;
          fx.balloons.push({
            isHero: false,
            hasPhoto: (i % 3 === 0),
            x: viewW * (0.08 + Math.random() * 0.84),
            y: viewH + 40 + Math.random() * (surroundCount > 24 ? 340 : 220),
            vy: -(viewH * (0.20 + Math.random() * 0.16)),
            rx: r,
            ry: r * 1.22,
            color: colors[i % colors.length],
            swayAmp: 12 + Math.random() * 22,
            swayFreq: 1.8 + Math.random() * 2.0,
            phase: Math.random() * Math.PI * 2,
            stamp,
            age: 0
          });
        }
        addFloatingBanner(`🎈 ${job.username || 'Donor'}`, job.giftName || 'Balon Terbang!', '#f472b6');
      }

      // --- 2. BUBBLE MELEDAK ---
      async function playBubbleExplosionGiftAnim(job, customCount) {
        const avatarImg = job.avatarImg || await loadAvatarImage(job.avatarUrl);
        const stamp = createAvatarStampCanvas(avatarImg, job.username, 150);
        const diamonds = Math.max(1, parseInt(job.totalDiamonds || job.count || 1, 10) || 1);
        const hasCustom = Number.isFinite(Number(customCount)) && Number(customCount) > 0;
        const burstCount = hasCustom
          ? Math.max(1, Math.min(80, Math.round(Number(customCount))))
          : Math.min(44, 24 + Math.floor(diamonds * 0.8));

        fx.heroBubbles.push({
          x: viewW * (0.35 + Math.random() * 0.30),
          y: viewH * 0.86,
          targetY: viewH * (0.36 + Math.random() * 0.12),
          r: Math.min(56, viewW * 0.145),
          age: 0,
          popAt: 1.05,
          burstCount,
          stamp,
          username: job.username || 'Donor',
          giftLabel: job.giftName || '🫧 Bubble Pop!'
        });
      }

      // --- 3. KEMBANG API BUBBLE FOTO (Every firework particle is a donor photo-bubble!) ---
      async function playPhotoBubbleFireworksAnim(job, customCount) {
        const avatarImg = job.avatarImg || await loadAvatarImage(job.avatarUrl);
        const stamp = createAvatarStampCanvas(avatarImg, job.username, 96);
        const diamonds = Math.max(1, parseInt(job.totalDiamonds || job.count || 1, 10) || 1);
        const hasCustom = Number.isFinite(Number(customCount)) && Number(customCount) > 0;
        const salvoCount = hasCustom
          ? Math.max(1, Math.min(20, Math.round(Number(customCount))))
          : (diamonds >= 30 ? 5 : (diamonds >= 20 ? 4 : (diamonds >= 10 ? 3 : 2)));
        const delayStep = salvoCount > 10 ? 0.20 : (salvoCount > 5 ? 0.26 : 0.36);

        addFloatingBanner(`🎆 ${job.username || 'Donor'}`, job.giftName || 'Kembang Api Bubble Foto!', '#fb923c');

        for (let s = 0; s < salvoCount; s++) {
          const delay = s * delayStep;
          const startX = viewW * (0.2 + Math.random() * 0.6);
          const targetX = viewW * (0.22 + Math.random() * 0.56);
          const targetY = viewH * (0.20 + Math.random() * 0.24);

          fx.rockets.push({
            delay,
            launched: false,
            x: startX,
            y: viewH + 10,
            startX,
            startY: viewH + 10,
            targetX,
            targetY,
            age: 0,
            flightDur: 0.62 + Math.random() * 0.18,
            hue: (s * 85 + Math.random() * 40) % 360,
            particlesPerBurst: diamonds >= 20 ? 28 : 20,
            stamp
          });
        }
      }

      let lastGiftFxPick = -1;
      function triggerRandomGiftAnimation(job, customCount) {
        if (!document.getElementById('chkGiftFx')?.checked) return;
        let pick = Math.floor(Math.random() * 3);
        if (pick === lastGiftFxPick) pick = (pick + 1) % 3;
        lastGiftFxPick = pick;
        if (pick === 0) playBalloonsGiftAnim(job, customCount);
        else if (pick === 1) playBubbleExplosionGiftAnim(job, customCount);
        else playPhotoBubbleFireworksAnim(job, customCount);
      }

      function triggerGiftAnimationByMode(job, fxMode, customCount) {
        if (!document.getElementById('chkGiftFx')?.checked) return;
        if (!fxMode || fxMode === 'none') return;
        if (fxMode === 'balloon') playBalloonsGiftAnim(job, customCount);
        else if (fxMode === 'bubble') playBubbleExplosionGiftAnim(job, customCount);
        else if (fxMode === 'firework') playPhotoBubbleFireworksAnim(job, customCount);
        else triggerRandomGiftAnimation(job, customCount);
      }

      // =========================================================================
      // HOST-CONFIGURABLE GIFT RULES (LOCALSTORAGE)
      // =========================================================================
      const CNC_GIFT_RULES_KEY = 'printercnc_gift_rules_v3';
      const CNC_TIER_OPTIONS = {
        small:   '💬 Cetak Kecil (3 Kolom)',
        medium:  '🥈 Cetak Sedang (Perak)',
        large:   '🥇 Cetak Besar (Emas)',
        vip20:   '💐 Cetak VIP (Bunga)',
        royal30: '👑 Cetak Super Royal',
        none:    '🚫 Jangan Cetak (Efek Saja)'
      };
      const CNC_FX_OPTIONS = {
        none:     '🚫 Tanpa Efek',
        balloon:  '🎈 Balon Terbang',
        bubble:   '🫧 Bubble Meledak',
        firework: '🎆 Kembang Api Foto',
        random:   '✨ Efek Acak'
      };
      const CNC_FX_COUNT_CONFIG = {
        balloon:  { label: '🎈 Jumlah Balon:',       def: 12, min: 1, max: 60 },
        bubble:   { label: '🫧 Jumlah Bubble:',      def: 24, min: 1, max: 80 },
        firework: { label: '🎆 Jumlah Kembang Api:', def: 3,  min: 1, max: 20 },
        random:   { label: '✨ Jumlah Efek:',        def: 12, min: 1, max: 60 }
      };
      const DEFAULT_CNC_GIFT_RULES = [
        { label: '🌹 Mawar',        keyword: 'mawar, rose, tiktok, kopi, kerucut es krim, kecup jauh, headphone, peluk erat, hug', minDiamonds: 1,  tier: 'small',   fx: 'none', fxCount: 12 },
        { label: '🫰 Finger Heart', keyword: 'finger heart, finger_heart, jari hati, bola berputar',                            minDiamonds: 5,  tier: 'medium',  fx: 'none', fxCount: 12 },
        { label: '🥀 Rosa',         keyword: 'rosa, lollipop, lolipop',                                                          minDiamonds: 10, tier: 'large',   fx: 'none', fxCount: 24 },
        { label: '🧴 Parfum',       keyword: 'perfume, parfum',                                                                  minDiamonds: 20, tier: 'vip20',   fx: 'none', fxCount: 3  },
        { label: '🍩 Donat',        keyword: 'doughnut, donut, donat',                                                           minDiamonds: 30, tier: 'royal30', fx: 'none', fxCount: 5  }
      ];

      function normalizeRuleFxCount(fxMode, rawVal) {
        const cfg = CNC_FX_COUNT_CONFIG[fxMode];
        if (!cfg) return 0;
        const n = parseInt(rawVal, 10);
        if (!Number.isFinite(n) || n < cfg.min) return cfg.def;
        return Math.min(cfg.max, n);
      }

      function loadCncGiftRules() {
        try {
          const raw = readPersistentRaw(CNC_GIFT_RULES_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
              return parsed.map((r) => ({
                ...r,
                fx: r.fx || 'none',
                fxCount: r.fx && r.fx !== 'none' ? normalizeRuleFxCount(r.fx, r.fxCount) : (parseInt(r.fxCount, 10) || 12)
              }));
            }
          }
        } catch (e) {}
        return DEFAULT_CNC_GIFT_RULES.map(r => ({ ...r }));
      }

      let cncGiftRules = loadCncGiftRules();

      function saveCncGiftRules() {
        try { writePersistentRaw(CNC_GIFT_RULES_KEY, JSON.stringify(cncGiftRules)); } catch (e) {}
        syncCncGiftLegend();
      }

      function syncCncGiftLegend() {
        const legend = document.getElementById('cncRuleLegend');
        if (!legend) return;
        const lines = cncGiftRules.map((r) => {
          const tLabel = CNC_TIER_OPTIONS[r.tier] || CNC_TIER_OPTIONS.small;
          const fxKey = r.fx || 'none';
          const fxBase = CNC_FX_OPTIONS[fxKey] || CNC_FX_OPTIONS.none;
          const fxLabel = fxKey !== 'none'
            ? `${fxBase} (${normalizeRuleFxCount(fxKey, r.fxCount)}x)`
            : fxBase;
          const safeName = String(r.label || r.keyword || 'Gift').replace(/</g, '&lt;');
          return `• <b>${safeName} (${r.minDiamonds}💎):</b> ${tLabel} + ${fxLabel}`;
        });
        legend.innerHTML = lines.join('<br>');
      }

      function resolveCncGiftRule(giftName, totalDiamonds) {
        const rawName = String(giftName || '').toLowerCase().trim();
        const normName = rawName.replace(/[_\s]+/g, ' ');
        const dia = Math.max(0, parseInt(totalDiamonds, 10) || 0);

        if (normName) {
          for (let i = 0; i < cncGiftRules.length; i++) {
            const r = cncGiftRules[i];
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

        const byDia = [...cncGiftRules].sort((a, b) => (b.minDiamonds || 0) - (a.minDiamonds || 0));
        for (let i = 0; i < byDia.length; i++) {
          if (dia >= (byDia[i].minDiamonds || 0)) return byDia[i];
        }
        return byDia[byDia.length - 1] || DEFAULT_CNC_GIFT_RULES[0];
      }

      function renderCncGiftRulesUi() {
        const listEl = document.getElementById('cncGiftRulesList');
        if (!listEl) return;
        listEl.innerHTML = '';

        cncGiftRules.forEach((rule, idx) => {
          const card = document.createElement('div');
          card.className = 'cnc-gift-rule-card';

          const topRow = document.createElement('div');
          topRow.className = 'cnc-gift-rule-row';

          const inpKw = document.createElement('input');
          inpKw.className = 'cnc-rule-input';
          inpKw.type = 'text';
          inpKw.placeholder = 'Nama/Keyword Gift (mis. rose, mawar)';
          inpKw.value = rule.keyword || rule.label || '';
          inpKw.onchange = () => {
            const val = inpKw.value.trim();
            cncGiftRules[idx].keyword = val;
            cncGiftRules[idx].label = val.split(',')[0].trim() || `Gift ${cncGiftRules[idx].minDiamonds}💎`;
            saveCncGiftRules();
          };

          const inpDia = document.createElement('input');
          inpDia.className = 'cnc-rule-num';
          inpDia.type = 'number';
          inpDia.min = '1';
          inpDia.value = String(rule.minDiamonds || 1);
          inpDia.onchange = () => {
            cncGiftRules[idx].minDiamonds = Math.max(1, parseInt(inpDia.value, 10) || 1);
            inpDia.value = String(cncGiftRules[idx].minDiamonds);
            saveCncGiftRules();
          };

          const diaSpan = document.createElement('span');
          diaSpan.style.fontSize = '11px';
          diaSpan.textContent = '💎';

          topRow.appendChild(inpKw);
          topRow.appendChild(inpDia);
          topRow.appendChild(diaSpan);

          const midRow = document.createElement('div');
          midRow.className = 'cnc-gift-rule-row';

          const selTier = document.createElement('select');
          selTier.className = 'cnc-rule-select';
          Object.keys(CNC_TIER_OPTIONS).forEach((k) => {
            const opt = document.createElement('option');
            opt.value = k;
            opt.textContent = CNC_TIER_OPTIONS[k];
            if (rule.tier === k) opt.selected = true;
            selTier.appendChild(opt);
          });
          selTier.onchange = () => {
            cncGiftRules[idx].tier = selTier.value;
            saveCncGiftRules();
          };

          const selFx = document.createElement('select');
          selFx.className = 'cnc-rule-select';
          const curFx = rule.fx || 'none';
          Object.keys(CNC_FX_OPTIONS).forEach((k) => {
            const opt = document.createElement('option');
            opt.value = k;
            opt.textContent = CNC_FX_OPTIONS[k];
            if (curFx === k) opt.selected = true;
            selFx.appendChild(opt);
          });
          selFx.onchange = () => {
            const nextFx = selFx.value;
            const prevFx = cncGiftRules[idx].fx || 'none';
            cncGiftRules[idx].fx = nextFx;
            if (nextFx !== 'none' && nextFx !== prevFx) {
              const cfg = CNC_FX_COUNT_CONFIG[nextFx];
              if (cfg) cncGiftRules[idx].fxCount = cfg.def;
            }
            saveCncGiftRules();
            renderCncGiftRulesUi();
          };

          const btnTest = document.createElement('button');
          btnTest.className = 'cnc-rule-mini-btn';
          btnTest.style.background = '#16a34a';
          btnTest.textContent = '▶';
          btnTest.title = 'Uji aturan gift ini';
          btnTest.onclick = () => {
            closePanel();
            const r = cncGiftRules[idx];
            const firstKw = (r.keyword || r.label || 'Gift').split(',')[0].trim();
            const testJob = {
              username: SAMPLE_NAMES[Math.floor(Math.random() * SAMPLE_NAMES.length)],
              jobType: 'gift',
              giftName: `${firstKw} (${r.minDiamonds}💎)`,
              rawGiftName: firstKw,
              totalDiamonds: r.minDiamonds || 1,
              count: r.minDiamonds || 1,
              forcedTier: r.tier !== 'none' ? r.tier : null,
              avatarUrl: ''
            };
            triggerGiftAnimationByMode(testJob, r.fx || 'none', r.fxCount);
            if (r.tier !== 'none') {
              queuePrintJob(testJob);
            }
          };

          const btnDel = document.createElement('button');
          btnDel.className = 'cnc-rule-mini-btn';
          btnDel.style.background = '#dc2626';
          btnDel.textContent = '✕';
          btnDel.title = 'Hapus aturan';
          btnDel.onclick = () => {
            if (cncGiftRules.length <= 1) return;
            cncGiftRules.splice(idx, 1);
            saveCncGiftRules();
            renderCncGiftRulesUi();
          };

          midRow.appendChild(selTier);
          midRow.appendChild(selFx);
          midRow.appendChild(btnTest);
          midRow.appendChild(btnDel);

          card.appendChild(topRow);
          card.appendChild(midRow);

          // Row 3: Configurable Effect Count (Balloon / Bubble / Firework / Random)
          const fxCfg = CNC_FX_COUNT_CONFIG[curFx];
          if (fxCfg) {
            const countRow = document.createElement('div');
            countRow.className = 'cnc-gift-rule-row';
            countRow.style.marginTop = '2px';

            const countLbl = document.createElement('span');
            countLbl.style.cssText = 'flex:1; font-size:10.5px; color:#cbd5e1; font-weight:700;';
            countLbl.textContent = fxCfg.label;

            const curCount = normalizeRuleFxCount(curFx, rule.fxCount);
            cncGiftRules[idx].fxCount = curCount;

            const btnMinus = document.createElement('button');
            btnMinus.className = 'cnc-rule-mini-btn';
            btnMinus.style.background = 'rgba(255,255,255,0.12)';
            btnMinus.textContent = '−';

            const inpCount = document.createElement('input');
            inpCount.className = 'cnc-rule-num';
            inpCount.type = 'number';
            inpCount.min = String(fxCfg.min);
            inpCount.max = String(fxCfg.max);
            inpCount.value = String(curCount);
            inpCount.style.width = '50px';

            const btnPlus = document.createElement('button');
            btnPlus.className = 'cnc-rule-mini-btn';
            btnPlus.style.background = 'rgba(255,255,255,0.12)';
            btnPlus.textContent = '+';

            const applyCount = (nextVal) => {
              const clamped = Math.max(fxCfg.min, Math.min(fxCfg.max, parseInt(nextVal, 10) || fxCfg.def));
              cncGiftRules[idx].fxCount = clamped;
              inpCount.value = String(clamped);
              saveCncGiftRules();
            };

            btnMinus.onclick = () => applyCount((parseInt(inpCount.value, 10) || curCount) - 1);
            btnPlus.onclick = () => applyCount((parseInt(inpCount.value, 10) || curCount) + 1);
            inpCount.onchange = () => applyCount(inpCount.value);

            countRow.appendChild(countLbl);
            countRow.appendChild(btnMinus);
            countRow.appendChild(inpCount);
            countRow.appendChild(btnPlus);
            card.appendChild(countRow);
          }

          listEl.appendChild(card);
        });
        syncCncGiftLegend();
      }

      document.getElementById('btnAddCncGiftRule')?.addEventListener('click', () => {
        cncGiftRules.push({
          label: '🎵 TikTok',
          keyword: 'tiktok',
          minDiamonds: 1,
          tier: 'medium',
          fx: 'none',
          fxCount: 12
        });
        saveCncGiftRules();
        renderCncGiftRulesUi();
      });

      document.getElementById('btnResetCncGiftRules')?.addEventListener('click', () => {
        cncGiftRules = DEFAULT_CNC_GIFT_RULES.map(r => ({ ...r }));
        saveCncGiftRules();
        renderCncGiftRulesUi();
        showToast('↺ Aturan Gift CNC direset ke default (Tanpa Efek)');
      });

      renderCncGiftRulesUi();

      function updateAndRenderGiftFx(dt, nowSec) {
        const targetW = Math.round(viewW * dpr);
        const targetH = Math.round(viewH * dpr);
        if (fxCanvas.width !== targetW || fxCanvas.height !== targetH) {
          fxCanvas.width = targetW;
          fxCanvas.height = targetH;
        }

        fxCtx.save();
        fxCtx.setTransform(1, 0, 0, 1, 0, 0);
        fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

        const hasAny =
          fx.balloons.length || fx.heroBubbles.length || fx.popBubbles.length ||
          fx.rockets.length || fx.fwPhotoBubbles.length || fx.sparks.length || fx.banners.length;

        if (!hasAny) {
          fxCtx.restore();
          return;
        }

        fxCtx.scale(dpr, dpr);

        // 1. Update & Draw Balloons
        for (let i = fx.balloons.length - 1; i >= 0; i--) {
          const b = fx.balloons[i];
          b.age += dt;
          b.y += b.vy * dt;
          const drawX = b.x + Math.sin(b.age * b.swayFreq + b.phase) * b.swayAmp;

          // Curly string
          fxCtx.save();
          fxCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
          fxCtx.lineWidth = b.isHero ? 2.2 : 1.4;
          fxCtx.beginPath();
          fxCtx.moveTo(drawX, b.y + b.ry);
          fxCtx.quadraticCurveTo(
            drawX + Math.sin(b.age * 5 + b.phase) * 14, b.y + b.ry + 28,
            drawX - Math.sin(b.age * 5 + b.phase) * 10, b.y + b.ry + 58
          );
          fxCtx.stroke();

          // Balloon knot
          fxCtx.fillStyle = b.color;
          fxCtx.beginPath();
          fxCtx.moveTo(drawX - 5, b.y + b.ry + 3);
          fxCtx.lineTo(drawX + 5, b.y + b.ry + 3);
          fxCtx.lineTo(drawX, b.y + b.ry - 3);
          fxCtx.closePath();
          fxCtx.fill();

          // Glossy 3D balloon body
          const bGrad = fxCtx.createRadialGradient(
            drawX - b.rx * 0.35, b.y - b.ry * 0.35, b.rx * 0.08,
            drawX, b.y, b.ry * 1.15
          );
          bGrad.addColorStop(0, '#ffffff');
          bGrad.addColorStop(0.22, b.color);
          bGrad.addColorStop(1, '#1e1030');
          fxCtx.fillStyle = bGrad;
          fxCtx.beginPath();
          fxCtx.ellipse(drawX, b.y, b.rx, b.ry, 0, 0, Math.PI * 2);
          fxCtx.fill();

          // Donor photo inside Hero Balloon or selected balloons
          if ((b.isHero || b.hasPhoto) && b.stamp) {
            const pr = b.isHero ? b.rx * 0.74 : b.rx * 0.65;
            fxCtx.save();
            fxCtx.beginPath();
            fxCtx.arc(drawX, b.y - b.ry * 0.05, pr, 0, Math.PI * 2);
            fxCtx.clip();
            fxCtx.drawImage(b.stamp, drawX - pr, b.y - b.ry * 0.05 - pr, pr * 2, pr * 2);
            fxCtx.restore();

            fxCtx.strokeStyle = b.isHero ? '#fde047' : 'rgba(255,255,255,0.75)';
            fxCtx.lineWidth = b.isHero ? 3 : 1.5;
            fxCtx.beginPath();
            fxCtx.arc(drawX, b.y - b.ry * 0.05, pr, 0, Math.PI * 2);
            fxCtx.stroke();
          }

          // Specular glossy highlight
          fxCtx.fillStyle = 'rgba(255, 255, 255, 0.42)';
          fxCtx.beginPath();
          fxCtx.ellipse(drawX - b.rx * 0.38, b.y - b.ry * 0.38, b.rx * 0.16, b.ry * 0.26, -0.45, 0, Math.PI * 2);
          fxCtx.fill();

          // Hero floating username pill
          if (b.isHero) {
            fxCtx.font = '800 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            const label = `👑 ${b.username}`;
            const tw = fxCtx.measureText(label).width + 18;
            fxCtx.fillStyle = 'rgba(12, 16, 28, 0.85)';
            drawRoundRectPath(fxCtx, drawX - tw * 0.5, b.y + b.ry + 8, tw, 22, 11);
            fxCtx.fill();
            fxCtx.strokeStyle = '#fde047';
            fxCtx.lineWidth = 1.4;
            fxCtx.stroke();
            fxCtx.fillStyle = '#ffffff';
            fxCtx.textAlign = 'center';
            fxCtx.textBaseline = 'middle';
            fxCtx.fillText(label, drawX, b.y + b.ry + 19);
          }

          fxCtx.restore();

          if (b.y < -b.ry - 90) fx.balloons.splice(i, 1);
        }

        // 2. Update & Draw Hero Rising Bubble -> POP!
        for (let i = fx.heroBubbles.length - 1; i >= 0; i--) {
          const hb = fx.heroBubbles[i];
          hb.age += dt;
          const p = Math.min(1, hb.age / hb.popAt);
          const ease = 1 - Math.pow(1 - p, 3);
          const curY = hb.y + (hb.targetY - hb.y) * ease;
          const curX = hb.x + Math.sin(hb.age * 7) * 10;
          const pulseR = hb.r * (0.72 + 0.38 * ease + (p > 0.78 ? Math.sin((p - 0.78) * 55) * 0.1 : 0));

          drawIridescentPhotoBubble(fxCtx, curX, curY, pulseR, hb.stamp, 1, nowSec + i);

          if (hb.age >= hb.popAt) {
            playBubblePopSound();
            addFloatingBanner(`🫧 ${hb.username}`, hb.giftLabel, '#38bdf8');
            // Burst into dozens of iridescent donor photo-bubbles!
            for (let k = 0; k < hb.burstCount; k++) {
              const ang = (k / hb.burstCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
              const spd = 95 + Math.random() * 240;
              fx.popBubbles.push({
                x: curX,
                y: curY,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 45,
                r: 12 + Math.random() * 19,
                age: 0,
                life: 1.55 + Math.random() * 0.95,
                stamp: hb.stamp,
                phase: Math.random() * 6
              });
            }
            // Pop sparkle ring
            for (let k = 0; k < 22; k++) {
              const ang = (k / 22) * Math.PI * 2;
              const spd = 140 + Math.random() * 130;
              fx.sparks.push({
                x: curX, y: curY,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                size: 2.5 + Math.random() * 2.5,
                color: `hsl(${(k * 20) % 360}, 100%, 76%)`,
                age: 0, life: 0.55 + Math.random() * 0.25
              });
            }
            fx.heroBubbles.splice(i, 1);
          }
        }

        // 3. Update & Draw Popped Photo-Bubbles
        for (let i = fx.popBubbles.length - 1; i >= 0; i--) {
          const pb = fx.popBubbles[i];
          pb.age += dt;
          pb.vx *= Math.pow(0.28, dt);
          pb.vy = pb.vy * Math.pow(0.32, dt) - 26 * dt; // Gentle buoyant float!
          pb.x += pb.vx * dt + Math.sin(pb.age * 6 + pb.phase) * 14 * dt;
          pb.y += pb.vy * dt;

          const t = pb.age / pb.life;
          const alpha = t < 0.72 ? 1 : Math.max(0, 1 - (t - 0.72) / 0.28);
          drawIridescentPhotoBubble(fxCtx, pb.x, pb.y, pb.r, pb.stamp, alpha, nowSec * 1.4 + pb.phase);

          if (pb.age >= pb.life) fx.popBubbles.splice(i, 1);
        }

        // 4. Update & Draw Photo-Bubble Firework Rockets
        for (let i = fx.rockets.length - 1; i >= 0; i--) {
          const rk = fx.rockets[i];
          if (rk.delay > 0) {
            rk.delay -= dt;
            continue;
          }
          rk.age += dt;
          const p = Math.min(1, rk.age / rk.flightDur);
          const e = 1 - Math.pow(1 - p, 2.2);
          rk.x = rk.startX + (rk.targetX - rk.startX) * e;
          rk.y = rk.startY + (rk.targetY - rk.startY) * e;

          // Glowing rocket head + tail sparks
          fxCtx.save();
          fxCtx.fillStyle = `hsl(${rk.hue}, 100%, 75%)`;
          fxCtx.beginPath();
          fxCtx.arc(rk.x, rk.y, 4.5, 0, Math.PI * 2);
          fxCtx.fill();
          fxCtx.restore();

          if (Math.random() < 0.85) {
            fx.sparks.push({
              x: rk.x + (Math.random() - 0.5) * 4,
              y: rk.y + 4,
              vx: (Math.random() - 0.5) * 28,
              vy: 40 + Math.random() * 50,
              size: 2 + Math.random() * 2,
              color: `hsl(${(rk.hue + Math.random() * 40) % 360}, 100%, 78%)`,
              age: 0,
              life: 0.35 + Math.random() * 0.2
            });
          }

          if (p >= 1) {
            // EXPLODE INTO FIREWORK OF DONOR PHOTO-BUBBLES!!
            playFireworkBurstSound();
            const n = rk.particlesPerBurst;
            for (let k = 0; k < n; k++) {
              // Dual-ring firework pattern (inner + outer burst!)
              const isOuter = (k % 2 === 0);
              const ang = (k / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
              const spd = isOuter ? (135 + Math.random() * 75) : (68 + Math.random() * 45);
              fx.fwPhotoBubbles.push({
                x: rk.x,
                y: rk.y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 20,
                r: isOuter ? (13 + Math.random() * 8) : (10 + Math.random() * 6),
                hue: (rk.hue + k * 14) % 360,
                age: 0,
                life: 1.85 + Math.random() * 0.65,
                stamp: rk.stamp,
                trailTick: 0
              });
            }
            // Extra firework flash sparks
            for (let k = 0; k < 26; k++) {
              const ang = Math.random() * Math.PI * 2;
              const spd = 70 + Math.random() * 210;
              fx.sparks.push({
                x: rk.x, y: rk.y,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                size: 2.2 + Math.random() * 2.5,
                color: `hsl(${(rk.hue + k * 12) % 360}, 100%, 75%)`,
                age: 0, life: 0.65 + Math.random() * 0.35
              });
            }
            fx.rockets.splice(i, 1);
          }
        }

        // 5. Update & Draw Firework Photo-Bubble Particles (radiating in firework arcs with trails!)
        for (let i = fx.fwPhotoBubbles.length - 1; i >= 0; i--) {
          const fb = fx.fwPhotoBubbles[i];
          fb.age += dt;
          // Classic firework drag + gentle gravity droop!
          const drag = Math.pow(0.24, dt);
          fb.vx *= drag;
          fb.vy = fb.vy * drag + 88 * dt;
          fb.x += fb.vx * dt;
          fb.y += fb.vy * dt;

          // Sparkle stardust trail behind each photo-bubble firework particle
          fb.trailTick += dt;
          if (fb.trailTick > 0.06 && fb.age < fb.life * 0.72) {
            fb.trailTick = 0;
            fx.sparks.push({
              x: fb.x, y: fb.y,
              vx: (Math.random() - 0.5) * 14,
              vy: (Math.random() - 0.5) * 14,
              size: 1.8 + Math.random() * 1.4,
              color: `hsl(${fb.hue}, 100%, 76%)`,
              age: 0,
              life: 0.34
            });
          }

          const t = fb.age / fb.life;
          const scalePop = t < 0.12 ? (0.4 + 0.6 * (t / 0.12)) : 1.0;
          const alpha = t < 0.70 ? 1 : Math.max(0, 1 - (t - 0.70) / 0.30);
          drawIridescentPhotoBubble(
            fxCtx, fb.x, fb.y, fb.r * scalePop,
            fb.stamp, alpha, nowSec * 1.8 + fb.hue * 0.05
          );

          if (fb.age >= fb.life) fx.fwPhotoBubbles.splice(i, 1);
        }

        // 6. Update & Draw Firework / Pop Sparks
        for (let i = fx.sparks.length - 1; i >= 0; i--) {
          const sp = fx.sparks[i];
          sp.age += dt;
          sp.vx *= Math.pow(0.3, dt);
          sp.vy = sp.vy * Math.pow(0.3, dt) + 120 * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;

          const alpha = Math.max(0, 1 - sp.age / sp.life);
          fxCtx.save();
          fxCtx.globalAlpha = alpha;
          fxCtx.fillStyle = sp.color;
          fxCtx.beginPath();
          fxCtx.arc(sp.x, sp.y, sp.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
          fxCtx.fill();
          fxCtx.restore();

          if (sp.age >= sp.life) fx.sparks.splice(i, 1);
        }

        // 7. Floating Gift Donor Banners
        for (let i = fx.banners.length - 1; i >= 0; i--) {
          const bn = fx.banners[i];
          bn.age += dt;
          const t = bn.age / bn.life;
          const alpha = t < 0.12 ? t / 0.12 : (t > 0.78 ? Math.max(0, 1 - (t - 0.78) / 0.22) : 1);
          const yOff = bn.y - t * 28;

          fxCtx.save();
          fxCtx.globalAlpha = alpha;
          fxCtx.font = '900 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
          const mainW = fxCtx.measureText(bn.text).width;
          fxCtx.font = '700 10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
          const subW = fxCtx.measureText(bn.sub).width;
          const pillW = Math.max(mainW, subW) + 32;
          const pillH = 40;

          fxCtx.fillStyle = 'rgba(10, 14, 24, 0.86)';
          drawRoundRectPath(fxCtx, bn.x - pillW * 0.5, yOff - pillH * 0.5, pillW, pillH, 20);
          fxCtx.fill();
          fxCtx.strokeStyle = bn.color;
          fxCtx.lineWidth = 1.8;
          fxCtx.stroke();

          fxCtx.textAlign = 'center';
          fxCtx.textBaseline = 'middle';
          fxCtx.fillStyle = '#ffffff';
          fxCtx.font = '900 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
          fxCtx.fillText(bn.text, bn.x, yOff - 7);
          fxCtx.fillStyle = bn.color;
          fxCtx.font = '700 10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
          fxCtx.fillText(bn.sub, bn.x, yOff + 9);
          fxCtx.restore();

          if (bn.age >= bn.life) fx.banners.splice(i, 1);
        }

        fxCtx.restore();
      }

      /* =====================================================================
         10. CNC STATE MACHINE
         ===================================================================== */
      const cnc = {
        mode: 'idle',
        headU: 0,
        headV: 0.055,
        glowIntensity: 0,
        speedMult: 1.0,
        phaseStart: 0,
        phaseDur: 0,
        fromU: 0, fromV: 0,
        toU: 0, toV: 0,
        job: null,
        slot: null,
        printedRows: 0,
        feedStartViewY: 0,
        feedTargetViewY: 0,
        afterFeedJob: null
      };

      const printQueue = [];
      let isProcessingQueue = false;

      function updateStatusUi() {
        const lbl = document.getElementById('queueStatusLabel');
        if (lbl) {
          const st = cnc.mode === 'printing' ? 'MENCETAK' : (cnc.mode === 'feeding' ? 'GULUNG KERTAS' : 'STANDBY');
          lbl.textContent = `Antrian: ${printQueue.length} | Halaman: ${pageCount} | ${st}`;
        }
        const prEl = document.getElementById('printsLabel');
        if (prEl) prEl.textContent = `🖨️ ${totalPrintsCount}`;
      }

      function easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      }

      function easeOutQuad(t) {
        return 1 - (1 - t) * (1 - t);
      }

      function texToUV(tx, ty) {
        return {
          u: (tx / PAPER_TEX_W) * 2 - 1,
          v: Math.max(0.03, Math.min(0.96, ty / PAGE_TEX_H))
        };
      }

      function determineTier(job) {
        if (job.forcedTier && TIER_SPEC[job.forcedTier]) return job.forcedTier;
        const diamonds = Math.max(0, parseInt(job.totalDiamonds || job.count || 0, 10) || 0);
        if (job.jobType === 'gift') {
          const rule = resolveCncGiftRule(job.rawGiftName || job.giftName || '', diamonds);
          if (rule && rule.tier && TIER_SPEC[rule.tier]) return rule.tier;
          if (diamonds >= 30) return 'royal30';
          if (diamonds >= 20) return 'vip20';
          if (diamonds >= 10) return 'large';
          if (diamonds >= 5)  return 'medium';
          return 'small';
        }
        return 'small';
      }

      function queuePrintJob(job) {
        if (printQueue.length >= 28) {
          const dropIdx = printQueue.findIndex(j => j.tier !== 'vip20' && j.tier !== 'royal30');
          if (dropIdx >= 0) printQueue.splice(dropIdx, 1);
        }
        job.tier = determineTier(job);
        printQueue.push(job);
        updateStatusUi();
        kickQueue();
      }

      function triggerManualPaperFeed() {
        if (cnc.mode !== 'idle' && cnc.mode !== 'returning') {
          showToast('⏳ Tunggu cetakan saat ini selesai...');
          return;
        }
        startHomeAndFeed(null);
      }

      function startHomeAndFeed(pendingJob) {
        cnc.afterFeedJob = pendingJob;
        cnc.mode = 'home_for_feed';
        cnc.fromU = cnc.headU;
        cnc.fromV = cnc.headV;
        cnc.toU = 0;
        cnc.toV = 0.055;
        cnc.phaseStart = performance.now();
        const dist = Math.hypot(cnc.toU - cnc.fromU, cnc.toV - cnc.fromV);
        cnc.phaseDur = Math.max(240, Math.min(500, dist * 460)) / cnc.speedMult;
        updateStatusUi();
      }

      function beginPaperRollAnimation(now) {
        shiftPaperBufferDownOnePage();
        viewTopY = PAGE_TEX_H;
        currentPageRects = [];
        pageCount++;

        cnc.mode = 'feeding';
        cnc.feedStartViewY = PAGE_TEX_H;
        cnc.feedTargetViewY = 0;
        cnc.phaseStart = now;
        cnc.phaseDur = 1120 / Math.max(0.75, Math.min(1.5, cnc.speedMult));
        playPaperFeedSound();
        updateStatusUi();
      }

      async function kickQueue() {
        if (isProcessingQueue || cnc.mode === 'feeding' || cnc.mode === 'home_for_feed' || cnc.mode === 'seeking' || cnc.mode === 'printing') {
          return;
        }
        if (printQueue.length === 0) return;

        isProcessingQueue = true;
        const job = printQueue.shift();
        updateStatusUi();

        job.avatarImg = await loadAvatarImage(job.avatarUrl);

        const slot = findSlotOnCurrentPage(job.tier);
        if (!slot) {
          isProcessingQueue = false;
          startHomeAndFeed(job);
          return;
        }

        beginJobOnSlot(job, slot);
      }

      function beginJobOnSlot(job, slot) {
        cnc.job = job;
        cnc.slot = slot;
        cnc.printedRows = 0;

        cardCanvas.width = slot.w;
        cardCanvas.height = slot.h;
        cardCtx.clearRect(0, 0, slot.w, slot.h);

        if (job.tier === 'royal30') {
          drawFloralVipCardToCanvas(cardCtx, slot.w, slot.h, job, true);
        } else if (job.tier === 'vip20') {
          drawFloralVipCardToCanvas(cardCtx, slot.w, slot.h, job, false);
        } else if (job.tier === 'large') {
          drawMetallicOrnateCardToCanvas(cardCtx, slot.w, slot.h, job, 'gold');
        } else if (job.tier === 'medium') {
          drawMetallicOrnateCardToCanvas(cardCtx, slot.w, slot.h, job, 'silver');
        } else {
          drawStandardCardToCanvas(cardCtx, slot.w, slot.h, job);
        }

        currentPageRects.push({ x: slot.x, y: slot.y, w: slot.w, h: slot.h, tier: job.tier });

        const startPos = texToUV(slot.x + slot.w * 0.5, slot.y);
        cnc.mode = 'seeking';
        cnc.fromU = cnc.headU;
        cnc.fromV = cnc.headV;
        cnc.toU = startPos.u;
        cnc.toV = startPos.v;
        cnc.phaseStart = performance.now();
        const dist = Math.hypot(cnc.toU - cnc.fromU, cnc.toV - cnc.fromV);
        cnc.phaseDur = Math.max(220, Math.min(520, dist * 500)) / cnc.speedMult;
        updateStatusUi();
      }

      function updateCncMachine(now) {
        if (cnc.mode === 'idle') {
          cnc.glowIntensity = 0;
          return;
        }

        if (cnc.mode === 'home_for_feed') {
          const t = Math.min(1, (now - cnc.phaseStart) / Math.max(1, cnc.phaseDur));
          const e = easeInOutCubic(t);
          cnc.headU = cnc.fromU + (cnc.toU - cnc.fromU) * e;
          cnc.headV = cnc.fromV + (cnc.toV - cnc.fromV) * e;
          cnc.glowIntensity = 0;
          if (t >= 1) beginPaperRollAnimation(now);
          return;
        }

        if (cnc.mode === 'feeding') {
          const t = Math.min(1, (now - cnc.phaseStart) / Math.max(1, cnc.phaseDur));
          const e = easeInOutCubic(t);
          viewTopY = cnc.feedStartViewY + (cnc.feedTargetViewY - cnc.feedStartViewY) * e;
          cnc.headU = 0;
          cnc.headV = 0.055;
          cnc.glowIntensity = 0;
          if (t >= 1) {
            viewTopY = 0;
            const pending = cnc.afterFeedJob;
            cnc.afterFeedJob = null;
            if (pending) {
              const slot = findSlotOnCurrentPage(pending.tier);
              if (slot) {
                isProcessingQueue = true;
                beginJobOnSlot(pending, slot);
              } else {
                cnc.mode = 'idle';
                isProcessingQueue = false;
                updateStatusUi();
                kickQueue();
              }
            } else {
              cnc.mode = 'idle';
              isProcessingQueue = false;
              updateStatusUi();
              kickQueue();
            }
          }
          return;
        }

        if (cnc.mode === 'seeking') {
          const t = Math.min(1, (now - cnc.phaseStart) / Math.max(1, cnc.phaseDur));
          const e = easeInOutCubic(t);
          cnc.headU = cnc.fromU + (cnc.toU - cnc.fromU) * e;
          cnc.headV = cnc.fromV + (cnc.toV - cnc.fromV) * e;
          cnc.glowIntensity = 0;
          if (t >= 1) {
            const spec = TIER_SPEC[cnc.job.tier] || TIER_SPEC.small;
            cnc.mode = 'printing';
            cnc.phaseStart = now;
            cnc.phaseDur = spec.durationMs / cnc.speedMult;
            cnc.printedRows = 0;
            startPrintSound(cnc.job.jobType === 'gift');
            updateStatusUi();
          }
          return;
        }

        if (cnc.mode === 'printing') {
          const t = Math.min(1, (now - cnc.phaseStart) / Math.max(1, cnc.phaseDur));
          const slot = cnc.slot;
          const targetRow = Math.round(slot.h * t);

          if (targetRow > cnc.printedRows) {
            const bandH = targetRow - cnc.printedRows;
            paperCtx.drawImage(
              cardCanvas,
              0, cnc.printedRows, slot.w, bandH,
              slot.x, slot.y + cnc.printedRows, slot.w, bandH
            );
            cnc.printedRows = targetRow;
          }

          const sweepPasses = (cnc.job.tier === 'royal30' || cnc.job.tier === 'vip20') ? 9 : 5;
          const sweepOsc = Math.sin(t * Math.PI * 2 * sweepPasses) * 0.28;
          const scanTexX = slot.x + slot.w * (0.5 + sweepOsc);
          const scanTexY = slot.y + targetRow;
          const uv = texToUV(scanTexX, scanTexY);
          cnc.headU = uv.u;
          cnc.headV = uv.v;

          cnc.glowIntensity = 1.15 + Math.sin(now * 0.045) * 0.14;
          modulateSynthServo(260 + Math.abs(sweepOsc) * 260);

          if (t >= 1) {
            if (cnc.printedRows < slot.h) {
              paperCtx.drawImage(
                cardCanvas,
                0, cnc.printedRows, slot.w, slot.h - cnc.printedRows,
                slot.x, slot.y + cnc.printedRows, slot.w, slot.h - cnc.printedRows
              );
            }
            stopPrintSound();
            cnc.glowIntensity = 0;
            totalPrintsCount++;
            if (cnc.job.tier === 'vip20' || cnc.job.tier === 'royal30') {
              playVipChime();
            }

            isProcessingQueue = false;
            if (printQueue.length > 0) {
              cnc.mode = 'idle';
              updateStatusUi();
              kickQueue();
            } else {
              cnc.mode = 'returning';
              cnc.fromU = cnc.headU;
              cnc.fromV = cnc.headV;
              cnc.toU = 0;
              cnc.toV = 0.055;
              cnc.phaseStart = now;
              cnc.phaseDur = 500 / cnc.speedMult;
              updateStatusUi();
            }
          }
          return;
        }

        if (cnc.mode === 'returning') {
          const t = Math.min(1, (now - cnc.phaseStart) / Math.max(1, cnc.phaseDur));
          const e = easeOutQuad(t);
          cnc.headU = cnc.fromU + (cnc.toU - cnc.fromU) * e;
          cnc.headV = cnc.fromV + (cnc.toV - cnc.fromV) * e;
          cnc.glowIntensity = 0;
          if (t >= 1) {
            cnc.mode = 'idle';
            updateStatusUi();
            if (printQueue.length > 0) kickQueue();
          }
        }
      }

      /* =====================================================================
         11. 3D SCENE RENDERER (TRANSPARENT BG + BLACK TOP MODULE + S-CURVE PAPER)
         ===================================================================== */
      function drawQuad(pTL, pTR, pBR, pBL, fillStyle) {
        ctx.fillStyle = fillStyle;
        ctx.beginPath();
        ctx.moveTo(pTL.x, pTL.y);
        ctx.lineTo(pTR.x, pTR.y);
        ctx.lineTo(pBR.x, pBR.y);
        ctx.lineTo(pBL.x, pBL.y);
        ctx.closePath();
        ctx.fill();
      }

      function drawCylinderSegment(p0, p1, r0, r1, isHorizontal) {
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const len = Math.hypot(dx, dy);
        if (len < 1) return;
        const nx = -dy / len;
        const ny = dx / len;

        const a0x = p0.x + nx * r0, a0y = p0.y + ny * r0;
        const b0x = p0.x - nx * r0, b0y = p0.y - ny * r0;
        const a1x = p1.x + nx * r1, a1y = p1.y + ny * r1;
        const b1x = p1.x - nx * r1, b1y = p1.y - ny * r1;

        const mx = (p0.x + p1.x) * 0.5;
        const my = (p0.y + p1.y) * 0.5;
        const mr = (r0 + r1) * 0.5;

        const grad = ctx.createLinearGradient(
          mx + nx * mr, my + ny * mr,
          mx - nx * mr, my - ny * mr
        );
        if (isHorizontal) {
          grad.addColorStop(0.00, '#1f252d');
          grad.addColorStop(0.22, '#7c8794');
          grad.addColorStop(0.42, '#f4f7fb');
          grad.addColorStop(0.58, '#b2bcc7');
          grad.addColorStop(0.82, '#3d4652');
          grad.addColorStop(1.00, '#161b22');
        } else {
          grad.addColorStop(0.00, '#1c2128');
          grad.addColorStop(0.24, '#8d98a5');
          grad.addColorStop(0.44, '#ffffff');
          grad.addColorStop(0.62, '#9aa5b1');
          grad.addColorStop(0.84, '#3a424d');
          grad.addColorStop(1.00, '#15191f');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(a0x, a0y);
        ctx.lineTo(a1x, a1y);
        ctx.lineTo(b1x, b1y);
        ctx.lineTo(b0x, b0y);
        ctx.closePath();
        ctx.fill();
      }

      function drawRoundRectPath(c, x, y, w, h, r) {
        const rr = Math.min(r, w * 0.5, h * 0.5);
        c.beginPath();
        c.moveTo(x + rr, y);
        c.arcTo(x + w, y, x + w, y + h, rr);
        c.arcTo(x + w, y + h, x, y + h, rr);
        c.arcTo(x, y + h, x, y, rr);
        c.arcTo(x, y, x + w, y, rr);
        c.closePath();
      }

      function renderScene(now) {
        if (!geom) return;
        const targetW = Math.round(viewW * dpr);
        const targetH = Math.round(viewH * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const { w, h, L_flat, project, hangStrips, frontStrips, texPerWorldS } = geom;

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        // 1. 100% TRANSPARENT BACKGROUND!
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.scale(dpr, dpr);

        // 2. Warm Honey-Oak Wooden CNC Bed Tabletop (3D perspective trapezoid)
        const tblBackY = -0.18;
        const tblFrontY = L_flat + 0.08;
        const tblHalfW = 1.48;

        const tBL = project(-tblHalfW, tblBackY, -0.02);
        const tBR = project(tblHalfW, tblBackY, -0.02);
        const tFR = project(tblHalfW, tblFrontY, -0.02);
        const tFL = project(-tblHalfW, tblFrontY, -0.02);

        const woodGrad = ctx.createLinearGradient(0, tBL.y, 0, tFL.y);
        woodGrad.addColorStop(0.0, '#7c4319');
        woodGrad.addColorStop(0.18, '#a65c24');
        woodGrad.addColorStop(0.55, '#be6e2c');
        woodGrad.addColorStop(0.88, '#a85b22');
        woodGrad.addColorStop(1.0, '#783c14');
        drawQuad(tBL, tBR, tFR, tFL, woodGrad);

        // Wooden plank lines & subtle warm grain clipped to table deck
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(tBL.x, tBL.y);
        ctx.lineTo(tBR.x, tBR.y);
        ctx.lineTo(tFR.x, tFR.y);
        ctx.lineTo(tFL.x, tFL.y);
        ctx.closePath();
        ctx.clip();

        const plankCount = 22;
        for (let i = 0; i <= plankCount; i++) {
          const py = tblBackY + (i / plankCount) * (tblFrontY - tblBackY);
          const pL = project(-tblHalfW, py, -0.02);
          const pR = project(tblHalfW, py, -0.02);
          ctx.strokeStyle = (i % 3 === 0) ? 'rgba(42, 16, 4, 0.34)' : 'rgba(65, 28, 8, 0.16)';
          ctx.lineWidth = (i % 3 === 0) ? 1.5 : 0.9;
          ctx.beginPath();
          ctx.moveTo(pL.x, pL.y);
          ctx.lineTo(pR.x, pR.y);
          ctx.stroke();

          if (i % 3 === 0) {
            ctx.strokeStyle = 'rgba(255, 198, 128, 0.12)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(pL.x, pL.y + 1.5);
            ctx.lineTo(pR.x, pR.y + 1.5);
            ctx.stroke();
          }
        }

        const sideVig = ctx.createLinearGradient(tFL.x, 0, tFR.x, 0);
        sideVig.addColorStop(0.0, 'rgba(0,0,0,0.44)');
        sideVig.addColorStop(0.14, 'rgba(0,0,0,0.08)');
        sideVig.addColorStop(0.5, 'rgba(255,215,150,0.04)');
        sideVig.addColorStop(0.86, 'rgba(0,0,0,0.08)');
        sideVig.addColorStop(1.0, 'rgba(0,0,0,0.44)');
        ctx.fillStyle = sideVig;
        ctx.fillRect(tFL.x, tBL.y, tFR.x - tFL.x, tFL.y - tBL.y);
        ctx.restore();

        // 3. Wooden Table Front Bevel Thickness Edge (transparent below it!)
        const eFL = project(-tblHalfW, tblFrontY, -0.15);
        const eFR = project(tblHalfW, tblFrontY, -0.15);
        const edgeGrad = ctx.createLinearGradient(0, tFL.y, 0, eFL.y);
        edgeGrad.addColorStop(0, '#623010');
        edgeGrad.addColorStop(0.55, '#3b1a07');
        edgeGrad.addColorStop(1, '#1b0b03');
        drawQuad(tFL, tFR, eFR, eFL, edgeGrad);

        // 4. SLEEK SLIM 3D BLACK CNC MACHINE CONTROL MODULE BAR AT TOP
        const modBackY = -0.30;
        const modFrontY = -0.07;
        const modTopZ = 0.20;
        const modHalfW = 1.42;

        const mTopBL = project(-modHalfW, modBackY, modTopZ);
        const mTopBR = project(modHalfW, modBackY, modTopZ);
        const mTopFR = project(modHalfW, modFrontY, modTopZ);
        const mTopFL = project(-modHalfW, modFrontY, modTopZ);
        const mBotFL = project(-modHalfW, modFrontY, -0.02);
        const mBotFR = project(modHalfW, modFrontY, -0.02);

        // Slim top deck of black machine module
        const modTopGrad = ctx.createLinearGradient(0, mTopBL.y, 0, mTopFL.y);
        modTopGrad.addColorStop(0.0, '#101319');
        modTopGrad.addColorStop(0.45, '#1d222c');
        modTopGrad.addColorStop(0.88, '#282f3c');
        modTopGrad.addColorStop(1.0, '#363f4e');
        drawQuad(mTopBL, mTopBR, mTopFR, mTopFL, modTopGrad);

        // Subtle recessed center strip & compact cooling louvers on top deck
        const ventBL = project(-0.82, -0.25, modTopZ + 0.004);
        const ventBR = project(0.82, -0.25, modTopZ + 0.004);
        const ventFR = project(0.82, -0.12, modTopZ + 0.004);
        const ventFL = project(-0.82, -0.12, modTopZ + 0.004);
        drawQuad(ventBL, ventBR, ventFR, ventFL, 'rgba(6, 8, 12, 0.55)');
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ventBL.x, ventBL.y);
        ctx.lineTo(ventBR.x, ventBR.y);
        ctx.lineTo(ventFR.x, ventFR.y);
        ctx.lineTo(ventFL.x, ventFL.y);
        ctx.closePath();
        ctx.stroke();

        // Compact cooling louver slats on left & right of slim top deck
        for (const side of [-1, 1]) {
          for (let v = 0; v < 3; v++) {
            const vy = -0.24 + v * 0.052;
            const pA = project(side * 0.94, vy, modTopZ + 0.003);
            const pB = project(side * 1.28, vy, modTopZ + 0.003);
            ctx.strokeStyle = 'rgba(2, 4, 8, 0.78)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(pA.x, pA.y);
            ctx.lineTo(pB.x, pB.y);
            ctx.stroke();
          }
        }

        // Front vertical glossy face of slim black CNC machine module
        const modFaceGrad = ctx.createLinearGradient(0, mTopFL.y, 0, mBotFL.y);
        modFaceGrad.addColorStop(0.0, '#3a4352');
        modFaceGrad.addColorStop(0.12, '#171b24');
        modFaceGrad.addColorStop(0.58, '#0c0f15');
        modFaceGrad.addColorStop(0.92, '#06080c');
        modFaceGrad.addColorStop(1.0, '#020305');
        drawQuad(mTopFL, mTopFR, mBotFR, mBotFL, modFaceGrad);

        // Top front metallic bevel rim
        ctx.strokeStyle = 'rgba(200, 218, 240, 0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(mTopFL.x, mTopFL.y);
        ctx.lineTo(mTopFR.x, mTopFR.y);
        ctx.stroke();

        // Slim recessed paper feed slot opening along bottom of machine box
        const slotTL = project(-1.04, modFrontY + 0.003, 0.062);
        const slotTR = project(1.04, modFrontY + 0.003, 0.062);
        const slotBR = project(1.04, modFrontY + 0.003, -0.01);
        const slotBL = project(-1.04, modFrontY + 0.003, -0.01);
        drawQuad(slotTL, slotTR, slotBR, slotBL, '#020305');

        // Compact Status LEDs on front-left & subtle badge on slim front face
        const ledY = modFrontY + 0.004;
        const ledZ = modTopZ * 0.62;
        const ledPower = project(-1.24, ledY, ledZ);
        const ledPrint = project(-1.14, ledY, ledZ);
        const ledFeed  = project(-1.04, ledY, ledZ);
        const ledR = Math.max(2.0, ledPower.scale * 0.013);

        // Power LED (Green)
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(ledPower.x, ledPower.y, ledR, 0, Math.PI * 2);
        ctx.fill();

        // Active Print LED (Cyan blinking when printing)
        const printLedOn = cnc.mode === 'printing' ? (Math.sin(now * 0.018) > -0.2) : false;
        ctx.fillStyle = printLedOn ? '#25f4ee' : '#164e63';
        ctx.beginPath();
        ctx.arc(ledPrint.x, ledPrint.y, ledR, 0, Math.PI * 2);
        ctx.fill();

        // Paper Feed LED (Amber when rolling paper)
        ctx.fillStyle = cnc.mode === 'feeding' ? '#facc15' : '#451a03';
        ctx.beginPath();
        ctx.arc(ledFeed.x, ledFeed.y, ledR, 0, Math.PI * 2);
        ctx.fill();

        // Compact Brand Badge on right side of slim black machine front face
        const badgeP = project(1.14, ledY, ledZ);
        ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
        ctx.font = `900 ${Math.max(7, Math.round(badgeP.scale * 0.044))}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('CNC-3D', badgeP.x, badgeP.y);

        // Dynamic cyan reflection across front of slim black machine bar (ON only while printing)
        if (cnc.glowIntensity > 0.01) {
          const headReflectP = project(cnc.headU * 0.92, modFrontY, modTopZ * 0.48);
          const proxToTop = Math.max(0.22, 1 - cnc.headV * 1.05);
          const refRadius = geom.unit * 0.22;
          const refGrad = ctx.createRadialGradient(
            headReflectP.x, headReflectP.y, 2,
            headReflectP.x, headReflectP.y, refRadius
          );
          refGrad.addColorStop(0, `rgba(140, 248, 255, ${(0.40 * proxToTop * cnc.glowIntensity).toFixed(3)})`);
          refGrad.addColorStop(0.45, `rgba(56, 189, 248, ${(0.15 * proxToTop * cnc.glowIntensity).toFixed(3)})`);
          refGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(mTopBL.x, mTopBL.y);
          ctx.lineTo(mTopBR.x, mTopBR.y);
          ctx.lineTo(mBotFR.x, mBotFR.y);
          ctx.lineTo(mBotFL.x, mBotFL.y);
          ctx.closePath();
          ctx.clip();
          ctx.fillStyle = refGrad;
          ctx.fillRect(headReflectP.x - refRadius, headReflectP.y - refRadius, refRadius * 2, refRadius * 2);
          ctx.restore();
        }

        // Metallic paper-guide silver bar right in front of machine slot
        const guideL = project(-1.05, -0.02, 0.036);
        const guideR = project(1.05, -0.02, 0.036);
        drawCylinderSegment(guideL, guideR, guideL.scale * 0.024, guideR.scale * 0.024, true);

        // 5. Soft Paper Drop Shadow on Wooden Tabletop
        const psTL = project(-1.025, 0.0, -0.015);
        const psTR = project(1.025, 0.0, -0.015);
        const psBR = project(1.035, L_flat + 0.04, -0.015);
        const psBL = project(-1.035, L_flat + 0.04, -0.015);
        drawQuad(psTL, psTR, psBR, psBL, 'rgba(18, 8, 2, 0.34)');

        // 6. 3D DUAL S-CURVE PAPER ROLL (Outward-Pulled Lower Curve, Smooth Transparent Bottom Dissolve)
        function drawPaperStripPass(stripList) {
          for (let i = 0; i < stripList.length; i++) {
            const st = stripList[i];
            if (st.alpha <= 0.01) continue;

            const srcY0 = viewTopY + st.s0 * texPerWorldS;
            const srcY1 = viewTopY + st.s1 * texPerWorldS;
            const srcH = Math.max(0.5, srcY1 - srcY0);

            const dstY = st.y0;
            const dstH = Math.max(1.2, st.y1 - st.y0 + 0.8);
            const dstX = (st.x0 + st.x1) * 0.5;
            const dstW = (st.w0 + st.w1) * 0.5;

            const clampedSrcY = Math.max(0, Math.min(PAPER_TEX_H - 1, srcY0));
            const clampedSrcH = Math.max(0.5, Math.min(PAPER_TEX_H - clampedSrcY, srcH));

            ctx.save();
            if (st.alpha < 0.999) ctx.globalAlpha = st.alpha;
            ctx.drawImage(
              paperCanvas,
              0, clampedSrcY, PAPER_TEX_W, clampedSrcH,
              dstX, dstY, dstW, dstH
            );

            if (st.shade > 0.002) {
              ctx.fillStyle = `rgba(14, 10, 6, ${Math.min(0.68, st.shade).toFixed(3)})`;
              ctx.fillRect(dstX, dstY, dstW, dstH);
            } else if (st.shade < -0.002) {
              ctx.fillStyle = `rgba(255, 253, 240, ${Math.min(0.28, -st.shade).toFixed(3)})`;
              ctx.fillRect(dstX, dstY, dstW, dstH);
            }
            ctx.restore();
          }
        }

        // Draw hanging outward S-curve sheet first, then flat bed + large upper roll curve on top
        drawPaperStripPass(hangStrips);
        drawPaperStripPass(frontStrips);

        // Subtle shadow right where paper emerges from black machine module slot
        const emergeL = project(-1.0, 0, 0);
        const emergeR = project(1.0, 0, 0);
        const emergeGrad = ctx.createLinearGradient(0, emergeL.y, 0, emergeL.y + geom.unit * 0.042);
        emergeGrad.addColorStop(0, 'rgba(8, 6, 4, 0.36)');
        emergeGrad.addColorStop(1, 'rgba(8, 6, 4, 0)');
        ctx.fillStyle = emergeGrad;
        ctx.fillRect(emergeL.x, emergeL.y, emergeR.x - emergeL.x, geom.unit * 0.042);

        // 7. Dynamic Cyan-White Printhead Light Pool on Cream Paper (OFF when idle, ON only while printing)
        const headWorldY = cnc.headV * L_flat;
        const headWorldX = cnc.headU * 0.94;
        if (cnc.glowIntensity > 0.01) {
          const lightCenter = project(headWorldX, headWorldY + 0.03, 0.005);
          const lightRad = lightCenter.scale * (0.36 + 0.09 * cnc.glowIntensity);

          ctx.save();
          const clipTL = project(-1.0, 0, 0);
          const clipTR = project(1.0, 0, 0);
          const clipBR = project(1.0, L_flat + 0.18, 0);
          const clipBL = project(-1.0, L_flat + 0.18, 0);
          ctx.beginPath();
          ctx.moveTo(clipTL.x, clipTL.y);
          ctx.lineTo(clipTR.x, clipTR.y);
          ctx.lineTo(clipBR.x, clipBR.y);
          ctx.lineTo(clipBL.x, clipBL.y);
          ctx.closePath();
          ctx.clip();

          const poolGrad = ctx.createRadialGradient(
            lightCenter.x, lightCenter.y, 1,
            lightCenter.x, lightCenter.y, lightRad
          );
          const gAlpha = Math.min(1, cnc.glowIntensity);
          poolGrad.addColorStop(0.0, `rgba(225, 253, 255, ${(0.72 * gAlpha).toFixed(3)})`);
          poolGrad.addColorStop(0.32, `rgba(115, 236, 255, ${(0.34 * gAlpha).toFixed(3)})`);
          poolGrad.addColorStop(0.68, `rgba(56, 210, 248, ${(0.11 * gAlpha).toFixed(3)})`);
          poolGrad.addColorStop(1.0, 'rgba(56, 210, 248, 0)');
          ctx.fillStyle = poolGrad;
          ctx.fillRect(lightCenter.x - lightRad, lightCenter.y - lightRad, lightRad * 2, lightRad * 2);
          ctx.restore();
        }

        // 8. LEFT & RIGHT 3D CHROME CNC GUIDE RAILS + MOUNTING BLOCKS
        const railX = 1.24;
        const railStartY = -0.10;
        const railEndY = L_flat + 0.04;
        const railZ = 0.14;

        for (const sign of [-1, 1]) {
          const sh0 = project(sign * (railX + 0.05), railStartY, -0.01);
          const sh1 = project(sign * (railX + 0.06), railEndY, -0.01);
          ctx.strokeStyle = 'rgba(15, 6, 1, 0.36)';
          ctx.lineWidth = Math.max(4, sh1.scale * 0.045);
          ctx.beginPath();
          ctx.moveTo(sh0.x, sh0.y);
          ctx.lineTo(sh1.x, sh1.y);
          ctx.stroke();
        }

        for (const sign of [-1, 1]) {
          const pRear = project(sign * railX, railStartY, railZ);
          const pFront = project(sign * railX, railEndY, railZ);

          const rmW = pRear.scale * 0.085;
          const rmH = pRear.scale * 0.11;
          ctx.fillStyle = '#363d46';
          ctx.fillRect(pRear.x - rmW * 0.5, pRear.y - rmH * 0.3, rmW, rmH);
          ctx.fillStyle = '#687380';
          ctx.fillRect(pRear.x - rmW * 0.5, pRear.y - rmH * 0.3, rmW, rmH * 0.25);

          drawCylinderSegment(pRear, pFront, pRear.scale * 0.027, pFront.scale * 0.030, false);

          const fmW = pFront.scale * 0.095;
          const fmH = pFront.scale * 0.12;
          const fmGrad = ctx.createLinearGradient(pFront.x - fmW * 0.5, 0, pFront.x + fmW * 0.5, 0);
          fmGrad.addColorStop(0, '#2a3038');
          fmGrad.addColorStop(0.4, '#7d8895');
          fmGrad.addColorStop(1, '#232830');
          ctx.fillStyle = fmGrad;
          ctx.fillRect(pFront.x - fmW * 0.5, pFront.y - fmH * 0.35, fmW, fmH);
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.lineWidth = 1;
          ctx.strokeRect(pFront.x - fmW * 0.5, pFront.y - fmH * 0.35, fmW, fmH);
        }

        // 9. MOVING CNC GANTRY BRIDGE
        const gantryY = headWorldY;
        const gantryZ = railZ + 0.04;

        const gsL = project(-railX, gantryY + 0.07, 0.0);
        const gsR = project(railX, gantryY + 0.07, 0.0);
        ctx.strokeStyle = 'rgba(20, 15, 8, 0.18)';
        ctx.lineWidth = Math.max(4, gsL.scale * 0.055);
        ctx.beginPath();
        ctx.moveTo(gsL.x, gsL.y);
        ctx.lineTo(gsR.x, gsR.y);
        ctx.stroke();

        const rodTopL = project(-railX - 0.02, gantryY - 0.015, gantryZ + 0.022);
        const rodTopR = project(railX + 0.02, gantryY - 0.015, gantryZ + 0.022);
        const rodBotL = project(-railX - 0.02, gantryY + 0.018, gantryZ - 0.022);
        const rodBotR = project(railX + 0.02, gantryY + 0.018, gantryZ - 0.022);

        drawCylinderSegment(rodBotL, rodBotR, rodBotL.scale * 0.020, rodBotR.scale * 0.020, true);
        drawCylinderSegment(rodTopL, rodTopR, rodTopL.scale * 0.024, rodTopR.scale * 0.024, true);

        for (const sign of [-1, 1]) {
          const cp = project(sign * railX, gantryY, gantryZ);
          const cw = cp.scale * 0.14;
          const ch = cp.scale * 0.17;

          ctx.fillStyle = '#4c5560';
          ctx.fillRect(cp.x - cw * 0.58, cp.y - ch * 0.42, cw * 1.16, ch * 0.84);

          const cGrad = ctx.createLinearGradient(cp.x - cw * 0.5, cp.y - ch * 0.5, cp.x + cw * 0.5, cp.y + ch * 0.5);
          cGrad.addColorStop(0, '#b9c2cc');
          cGrad.addColorStop(0.35, '#e2e8f0');
          cGrad.addColorStop(0.7, '#64707d');
          cGrad.addColorStop(1, '#2b323b');
          ctx.fillStyle = cGrad;
          drawRoundRectPath(ctx, cp.x - cw * 0.48, cp.y - ch * 0.52, cw * 0.96, ch * 1.02, 4);
          ctx.fill();

          ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = '#1f262e';
          ctx.beginPath();
          ctx.arc(cp.x - cw * 0.22, cp.y - ch * 0.22, Math.max(1.5, cp.scale * 0.013), 0, Math.PI * 2);
          ctx.arc(cp.x + cw * 0.22, cp.y + ch * 0.22, Math.max(1.5, cp.scale * 0.013), 0, Math.PI * 2);
          ctx.fill();
        }

        // 10. 3D CNC PRINTHEAD MODULE
        const hp = project(headWorldX, gantryY, gantryZ + 0.025);
        const hw = hp.scale * 0.29;
        const hh = hp.scale * 0.23;

        const hSh = project(headWorldX, gantryY + 0.055, 0.005);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
        drawRoundRectPath(ctx, hSh.x - hw * 0.48, hSh.y - hh * 0.22, hw * 0.96, hh * 0.56, 5);
        ctx.fill();

        const bodyGrad = ctx.createLinearGradient(hp.x - hw * 0.5, hp.y, hp.x + hw * 0.5, hp.y + hh * 0.65);
        bodyGrad.addColorStop(0, '#1e242c');
        bodyGrad.addColorStop(0.5, '#0b0e12');
        bodyGrad.addColorStop(1, '#020305');
        ctx.fillStyle = bodyGrad;
        drawRoundRectPath(ctx, hp.x - hw * 0.46, hp.y - hh * 0.14, hw * 0.92, hh * 0.78, 5);
        ctx.fill();

        if (cnc.glowIntensity > 0.01) {
          ctx.fillStyle = `rgba(120, 248, 255, ${Math.min(0.95, 0.55 * cnc.glowIntensity)})`;
          ctx.fillRect(hp.x - hw * 0.30, hp.y + hh * 0.58, hw * 0.60, Math.max(2, hp.scale * 0.014));
        }

        const capGrad = ctx.createLinearGradient(hp.x, hp.y - hh * 0.54, hp.x, hp.y + hh * 0.16);
        capGrad.addColorStop(0.0, '#7c8794');
        capGrad.addColorStop(0.22, '#e8eef5');
        capGrad.addColorStop(0.55, '#9aa5b3');
        capGrad.addColorStop(0.85, '#525c68');
        capGrad.addColorStop(1.0, '#2a313a');
        ctx.fillStyle = capGrad;
        drawRoundRectPath(ctx, hp.x - hw * 0.50, hp.y - hh * 0.54, hw, hh * 0.66, 6);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.2;
        drawRoundRectPath(ctx, hp.x - hw * 0.47, hp.y - hh * 0.51, hw * 0.94, hh * 0.58, 5);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(15, 20, 28, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(hp.x - hw * 0.49, hp.y - hh * 0.06);
        ctx.lineTo(hp.x + hw * 0.49, hp.y - hh * 0.06);
        ctx.stroke();

        ctx.restore();
      }

      /* =====================================================================
         12. MAIN 60FPS ANIMATION LOOP
         ===================================================================== */
      let lastFrameTs = performance.now();
      let lastRenderTs = 0;
      const CNC_LIVE_INTERVAL_MS = 1000 / 30;
      let frameErrorCount = 0;
      function frameLoop(now) {
        requestAnimationFrame(frameLoop);
        if (document.hidden) {
          lastFrameTs = now;
          lastRenderTs = now;
          return;
        }
        if (lastRenderTs > 0 && (now - lastRenderTs) < (CNC_LIVE_INTERVAL_MS - 1.5)) {
          return;
        }
        lastRenderTs = (lastRenderTs > 0 && (now - lastRenderTs) <= CNC_LIVE_INTERVAL_MS * 2.5)
          ? (lastRenderTs + CNC_LIVE_INTERVAL_MS)
          : now;
        try {
          if (stageRoot && stageRoot.clientWidth > 0 && stageRoot.clientHeight > 0) {
            const curDpr = Math.min(window.devicePixelRatio || 1, 1.35);
            if (
              Math.abs(stageRoot.clientWidth - viewW) >= 2 ||
              Math.abs(stageRoot.clientHeight - viewH) >= 2 ||
              Math.abs(curDpr - dpr) > 0.01
            ) {
              resizeCanvas();
            }
          }
          const dt = Math.min(0.065, Math.max(0.001, (now - lastFrameTs) / 1000));
          lastFrameTs = now;
          updateWallAmbientFill(now);
          updateCncMachine(now);
          renderScene(now);
          updateAndRenderGiftFx(dt, now * 0.001);
        } catch (err) {
          frameErrorCount++;
          if (frameErrorCount <= 5) {
            console.error('[PrinterCNC] frameLoop error:', err);
          }
        }
      }

      /* =====================================================================
         13. HOST PROFILE & PIP CAMERA (RESTORED FROM ORIGINAL CODE)
         ===================================================================== */
      const HOST_PROFILE_KEY = 'cnc_host_profile_v1';
      let hostProfile = { streamerName: '@CNC_PRINTER_LIVE', avatarDataUrl: '' };

      function applyHostProfileToUi() {
        const nameLbl = document.getElementById('streamerNameLabel');
        const nameInp = document.getElementById('inpStreamerName');
        const hostImg = document.getElementById('hostAvatar');
        const prevImg = document.getElementById('settingsHostAvatarPreview');
        const src = hostProfile.avatarDataUrl || window.DEFAULT_AVATAR_SVG;
        if (nameLbl) nameLbl.textContent = hostProfile.streamerName || '@CNC_PRINTER_LIVE';
        if (nameInp) nameInp.value = hostProfile.streamerName || '@CNC_PRINTER_LIVE';
        if (hostImg) hostImg.src = src;
        if (prevImg) prevImg.src = src;
      }

      function saveHostProfile() {
        try { writePersistentRaw(HOST_PROFILE_KEY, JSON.stringify(hostProfile)); } catch (e) {}
      }

      function restoreHostProfile() {
        try {
          const raw = readPersistentRaw(HOST_PROFILE_KEY);
          if (raw) {
            const p = JSON.parse(raw);
            if (p && typeof p === 'object') hostProfile = { ...hostProfile, ...p };
          }
        } catch (e) {}
        applyHostProfileToUi();
      }

      document.getElementById('btnSaveStreamerName').addEventListener('click', () => {
        const v = (document.getElementById('inpStreamerName').value || '').trim();
        hostProfile.streamerName = v ? (v.startsWith('@') ? v : `@${v}`) : '@CNC_PRINTER_LIVE';
        saveHostProfile();
        applyHostProfileToUi();
        showToast(`✅ Nama Host: ${hostProfile.streamerName}`);
      });

      const hostAvatarInput = document.getElementById('hostAvatarInput');
      document.getElementById('btnUploadHostAvatar').addEventListener('click', () => hostAvatarInput.click());
      hostAvatarInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file || !file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = () => {
          hostProfile.avatarDataUrl = String(reader.result || '');
          saveHostProfile();
          applyHostProfileToUi();
          showToast('📸 Foto Host diperbarui!');
        };
        reader.readAsDataURL(file);
        e.target.value = '';
      });

      document.getElementById('btnResetHostProfile').addEventListener('click', () => {
        hostProfile = { streamerName: '@CNC_PRINTER_LIVE', avatarDataUrl: '' };
        saveHostProfile();
        applyHostProfileToUi();
        showToast('↺ Profil Host direset');
      });

      // Draggable Host PiP Camera
      let cameraStream = null;
      let cameraFacing = 'user';
      let cameraShape = 'circle';
      let cameraSizePx = 96;
      let cameraMirrored = true;

      function applyCameraStyle() {
        const wrap = document.getElementById('cameraWrapper');
        const vid = document.getElementById('cameraVideo');
        if (!wrap || !vid) return;
        wrap.style.width = `${cameraSizePx}px`;
        wrap.style.height = cameraShape === 'rect' ? `${Math.round(cameraSizePx * 1.32)}px` : `${cameraSizePx}px`;
        wrap.style.borderRadius = cameraShape === 'circle' ? '50%' : '14px';
        vid.style.transform = cameraMirrored ? 'scaleX(-1)' : 'scaleX(1)';
      }

      async function startCameraStream() {
        const wrap = document.getElementById('cameraWrapper');
        const vid = document.getElementById('cameraVideo');
        const btn = document.getElementById('btnToggleCam');
        if (cameraStream) {
          cameraStream.getTracks().forEach(t => t.stop());
          cameraStream = null;
        }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          showToast('⚠️ Kamera tidak tersedia');
          return false;
        }
        try {
          cameraStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: cameraFacing }, width: { ideal: 480 }, height: { ideal: 480 } },
            audio: false
          }).catch(() => navigator.mediaDevices.getUserMedia({ video: true, audio: false }));
          vid.srcObject = cameraStream;
          wrap.style.display = 'block';
          applyCameraStyle();
          await vid.play().catch(() => {});
          btn.textContent = '🔴 Matikan Kamera Host';
          btn.classList.add('danger');
          return true;
        } catch (e) {
          showToast('⚠️ Gagal akses kamera (cek izin)');
          return false;
        }
      }

      document.getElementById('btnToggleCam').addEventListener('click', async () => {
        const wrap = document.getElementById('cameraWrapper');
        const vid = document.getElementById('cameraVideo');
        const btn = document.getElementById('btnToggleCam');
        if (cameraStream) {
          cameraStream.getTracks().forEach(t => t.stop());
          cameraStream = null;
          vid.srcObject = null;
          wrap.style.display = 'none';
          btn.textContent = '🎥 Nyalakan Kamera Host';
          btn.classList.remove('danger');
          showToast('Kamera Host dimatikan');
          return;
        }
        const ok = await startCameraStream();
        if (ok) { closePanel(); showToast('🎥 Kamera Host Aktif (bisa digeser)'); }
      });

      document.getElementById('btnCamFront').addEventListener('click', async () => {
        cameraFacing = 'user'; cameraMirrored = true;
        document.getElementById('chkCamMirror').checked = true;
        document.getElementById('btnCamFront').classList.add('active');
        document.getElementById('btnCamBack').classList.remove('active');
        applyCameraStyle();
        if (cameraStream) await startCameraStream();
      });

      document.getElementById('btnCamBack').addEventListener('click', async () => {
        cameraFacing = 'environment'; cameraMirrored = false;
        document.getElementById('chkCamMirror').checked = false;
        document.getElementById('btnCamBack').classList.add('active');
        document.getElementById('btnCamFront').classList.remove('active');
        applyCameraStyle();
        if (cameraStream) await startCameraStream();
      });

      function setCamShape(shape) {
        cameraShape = shape;
        document.getElementById('btnShapeCircle').classList.toggle('active', shape === 'circle');
        document.getElementById('btnShapeSquare').classList.toggle('active', shape === 'square');
        document.getElementById('btnShapeRect').classList.toggle('active', shape === 'rect');
        applyCameraStyle();
      }
      document.getElementById('btnShapeCircle').addEventListener('click', () => setCamShape('circle'));
      document.getElementById('btnShapeSquare').addEventListener('click', () => setCamShape('square'));
      document.getElementById('btnShapeRect').addEventListener('click', () => setCamShape('rect'));

      document.getElementById('camSizeSlider').addEventListener('input', (e) => {
        cameraSizePx = parseInt(e.target.value, 10) || 96;
        document.getElementById('camSizeLabel').textContent = `${cameraSizePx}px`;
        applyCameraStyle();
      });
      document.getElementById('chkCamMirror').addEventListener('change', (e) => {
        cameraMirrored = !!e.target.checked;
        applyCameraStyle();
      });

      (function initCameraDrag() {
        const wrap = document.getElementById('cameraWrapper');
        let dragging = false, sx = 0, sy = 0, il = 0, it = 0;
        const onStart = (e) => {
          dragging = true;
          const r = wrap.getBoundingClientRect();
          const pr = stageRoot.getBoundingClientRect();
          il = r.left - pr.left; it = r.top - pr.top;
          sx = e.touches ? e.touches[0].clientX : e.clientX;
          sy = e.touches ? e.touches[0].clientY : e.clientY;
        };
        const onMove = (e) => {
          if (!dragging) return;
          if (e.cancelable) e.preventDefault();
          const cx = e.touches ? e.touches[0].clientX : e.clientX;
          const cy = e.touches ? e.touches[0].clientY : e.clientY;
          const pr = stageRoot.getBoundingClientRect();
          const nl = Math.max(4, Math.min(pr.width - wrap.offsetWidth - 4, il + cx - sx));
          const nt = Math.max(4, Math.min(pr.height - wrap.offsetHeight - 4, it + cy - sy));
          wrap.style.left = `${nl}px`;
          wrap.style.top = `${nt}px`;
          wrap.style.right = 'auto';
        };
        const onEnd = () => { dragging = false; };
        wrap.addEventListener('mousedown', onStart);
        wrap.addEventListener('touchstart', onStart, { passive: false });
        document.addEventListener('mousemove', onMove);
        document.addEventListener('touchmove', onMove, { passive: false });
        document.addEventListener('mouseup', onEnd);
        document.addEventListener('touchend', onEnd);
      })();

      /* =====================================================================
         14. UI CONTROLS, TOAST & DEMO SIMULATION
         ===================================================================== */
      let toastTimer = null;
      function showToast(msg) {
        const el = document.getElementById('gameToast');
        if (!el) return;
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
      }

      const panelOverlay = document.getElementById('panelOverlay');
      function openPanel() { unlockAudio(); panelOverlay.classList.add('open'); }
      function closePanel() { panelOverlay.classList.remove('open'); }

      document.getElementById('btnSettings').addEventListener('click', openPanel);
      document.getElementById('btnClosePanel').addEventListener('click', closePanel);
      panelOverlay.addEventListener('click', (e) => {
        if (e.target === panelOverlay) closePanel();
      });
      canvas.addEventListener('pointerdown', () => {
        unlockAudio();
        if (wallBgVisible && wallBgVideoEl && wallBgVideoEl.paused) {
          wallBgVideoEl.play().catch(() => {});
        }
      });

      // Studio Wall Video Controls (Video-Only: Close-Up Firewood, Room Fireplace, or Local Phone Video)
      const btnWallVidCloseup = document.getElementById('btnWallVidCloseup');
      const btnWallVidRoom = document.getElementById('btnWallVidRoom');
      const btnUploadWallVideo = document.getElementById('btnUploadWallVideo');
      const wallVideoFileInput = document.getElementById('wallVideoFileInput');
      const chkShowBackdrop = document.getElementById('chkShowBackdrop');

      if (btnWallVidCloseup) {
        btnWallVidCloseup.addEventListener('click', () => {
          wallBgVisible = true;
          wallBgMode = 'closeup';
          saveWallBgPrefs();
          applyWallBgState(true);
          closePanel();
        });
      }

      if (btnWallVidRoom) {
        btnWallVidRoom.addEventListener('click', () => {
          wallBgVisible = true;
          wallBgMode = 'room';
          saveWallBgPrefs();
          applyWallBgState(true);
          closePanel();
        });
      }

      window.__onAndroidPersistentVideoPicked = function(fileUri, displayName) {
        if (!fileUri) return;
        revokeIfBlobUrl(customWallVideoObjectUrl);
        customWallVideoObjectUrl = fileUri;
        customWallVideoName = (displayName && String(displayName).trim()) ? String(displayName).trim() : 'Video Lokal HP';
        wallBgVisible = true;
        wallBgMode = 'custom';
        saveWallBgPrefs();
        applyWallBgState(true);
        closePanel();
      };

      if (btnUploadWallVideo && wallVideoFileInput) {
        btnUploadWallVideo.addEventListener('click', () => {
          try {
            if (window.AndroidGameSettings &&
                typeof window.AndroidGameSettings.canPickPersistentVideo === 'function' &&
                window.AndroidGameSettings.canPickPersistentVideo() &&
                typeof window.AndroidGameSettings.pickPersistentVideo === 'function') {
              const launched = window.AndroidGameSettings.pickPersistentVideo();
              if (launched) return;
            }
          } catch (err) {}
          wallVideoFileInput.click();
        });
        wallVideoFileInput.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const isVideo = (file.type && file.type.startsWith('video/')) || /\.(mp4|webm|mov|mkv|m4v|3gp)$/i.test(file.name || '');
          if (!isVideo) {
            showToast('⚠️ Pilih file video (MP4 / WebM / MOV)');
            e.target.value = '';
            return;
          }
          revokeIfBlobUrl(customWallVideoObjectUrl);
          customWallVideoObjectUrl = URL.createObjectURL(file);
          customWallVideoName = file.name || 'Video Lokal HP';
          wallBgVisible = true;
          wallBgMode = 'custom';
          saveWallBgPrefs();
          applyWallBgState(true);
          closePanel();
          e.target.value = '';
        });
      }

      if (chkShowBackdrop) {
        chkShowBackdrop.addEventListener('change', (e) => {
          wallBgVisible = !!e.target.checked;
          saveWallBgPrefs();
          applyWallBgState(false);
          showToast(wallBgVisible ? '🔥 Dinding & Meja Studio Aktif' : '🫥 Mode Background Transparan');
        });
      }

      const btnWallPosTop = document.getElementById('btnWallPosTop');
      const btnWallPosBottom = document.getElementById('btnWallPosBottom');
      if (btnWallPosTop) {
        btnWallPosTop.addEventListener('click', () => {
          wallBgVisible = true;
          setWallBgPosition('top', true);
          closePanel();
        });
      }
      if (btnWallPosBottom) {
        btnWallPosBottom.addEventListener('click', () => {
          wallBgVisible = true;
          setWallBgPosition('bottom', true);
          closePanel();
        });
      }

      function setWallFitMode(fit) {
        wallBgFitMode = fit;
        saveWallBgPrefs();
        syncWallFitControlsUi();
        applyWallVideoAutoFit();
      }
      const btnWallFitAuto = document.getElementById('btnWallFitAuto');
      const btnWallFitContain = document.getElementById('btnWallFitContain');
      const btnWallFitCover = document.getElementById('btnWallFitCover');
      const wallZoomSlider = document.getElementById('wallZoomSlider');

      if (btnWallFitAuto) btnWallFitAuto.addEventListener('click', () => { setWallFitMode('auto'); showToast('✨ Video: Penyesuaian Otomatis'); });
      if (btnWallFitContain) btnWallFitContain.addEventListener('click', () => { setWallFitMode('contain'); showToast('🖼️ Video: Pas Utuh di Dinding'); });
      if (btnWallFitCover) btnWallFitCover.addEventListener('click', () => { setWallFitMode('cover'); showToast('🔍 Video: Penuh Layar Dinding'); });
      if (wallZoomSlider) {
        wallZoomSlider.addEventListener('input', (e) => {
          wallBgZoomPct = parseInt(e.target.value, 10) || 100;
          syncWallFitControlsUi();
          applyWallVideoAutoFit();
          saveWallBgPrefs();
        });
      }

      let testCounter = 0;
      function triggerQuickTest(forcedTier, diamonds, label) {
        unlockAudio();
        closePanel();
        const uname = DEMO_NAMES[testCounter % DEMO_NAMES.length];
        testCounter++;
        const job = {
          username: uname,
          jobType: diamonds > 0 ? 'gift' : 'comment',
          giftName: label,
          totalDiamonds: diamonds,
          count: diamonds || 1,
          forcedTier,
          avatarUrl: ''
        };
        if (diamonds >= 5) triggerRandomGiftAnimation(job);
        queuePrintJob(job);
      }

      document.getElementById('btnTestSmall').addEventListener('click', () => triggerQuickTest('small', 1, 'Tap / Rose 1D'));
      document.getElementById('btnTestMedium').addEventListener('click', () => triggerQuickTest('medium', 5, 'Finger Heart 5D'));
      document.getElementById('btnTestLarge').addEventListener('click', () => triggerQuickTest('large', 10, 'Rosa 10D'));
      document.getElementById('btnTestVip20').addEventListener('click', () => triggerQuickTest('vip20', 20, 'VIP Gift 20D'));
      document.getElementById('btnTestRoyal30').addEventListener('click', () => triggerQuickTest('royal30', 30, 'Super Royal 30D'));
      document.getElementById('btnFeedPaper').addEventListener('click', () => {
        unlockAudio(); closePanel(); triggerManualPaperFeed();
      });

      // Dedicated Gift Animation Test Buttons
      document.getElementById('btnTestBalloon').addEventListener('click', () => {
        unlockAudio(); closePanel();
        const uname = DEMO_NAMES[testCounter++ % DEMO_NAMES.length];
        playBalloonsGiftAnim({ username: uname, giftName: '🎈 Balon Terbang!', totalDiamonds: 10, avatarUrl: '' });
      });

      document.getElementById('btnTestBubble').addEventListener('click', () => {
        unlockAudio(); closePanel();
        const uname = DEMO_NAMES[testCounter++ % DEMO_NAMES.length];
        playBubbleExplosionGiftAnim({ username: uname, giftName: '🫧 Bubble Meledak!', totalDiamonds: 15, avatarUrl: '' });
      });

      document.getElementById('btnTestFirework').addEventListener('click', () => {
        unlockAudio(); closePanel();
        const uname = DEMO_NAMES[testCounter++ % DEMO_NAMES.length];
        playPhotoBubbleFireworksAnim({ username: uname, giftName: '🎆 Kembang Api Bubble Foto!', totalDiamonds: 30, avatarUrl: '' });
      });

      document.getElementById('btnClearPaper').addEventListener('click', () => {
        printQueue.length = 0;
        isProcessingQueue = false;
        stopPrintSound();
        cnc.mode = 'idle';
        cnc.glowIntensity = 0;
        cnc.headU = 0;
        cnc.headV = 0.055;
        initPaperBuffer();
        updateStatusUi();
        closePanel();
        showToast('🧹 Kertas & antrian dibersihkan');
      });

      const speedSlider = document.getElementById('speedSlider');
      const speedValLabel = document.getElementById('speedValLabel');
      speedSlider.addEventListener('input', () => {
        cnc.speedMult = parseFloat(speedSlider.value) || 1.0;
        speedValLabel.textContent = `${cnc.speedMult.toFixed(1)}x`;
      });

      const chkShowHud = document.getElementById('chkShowHud');
      chkShowHud.addEventListener('change', () => {
        stageRoot.classList.toggle('hud-hidden', !chkShowHud.checked);
      });

      // Local Auto-Demo Loop (OFF by default, stoppable from Android WebView)
      let demoTimer = null;
      let demoStep = 0;
      const btnToggleDemo = document.getElementById('btnToggleDemo');

      function stopDemoSimulationLoop() {
        if (demoTimer) {
          clearInterval(demoTimer);
          demoTimer = null;
        }
        if (btnToggleDemo) {
          btnToggleDemo.textContent = '▶️ Mulai Demo Cetak Otomatis';
          btnToggleDemo.classList.remove('demo-active');
        }
      }
      window.stopDemoSimulationLoop = stopDemoSimulationLoop;

      function startDemoSimulationLoop() {
        stopDemoSimulationLoop();
        const sequence = [
          { tier: 'small', d: 1, name: 'Rose 1D' },
          { tier: 'small', d: 1, name: 'Tap-Tap' },
          { tier: 'small', d: 1, name: 'Komentar' },
          { tier: 'medium', d: 5, name: 'Finger Heart 5D' },
          { tier: 'medium', d: 5, name: 'Donut 5D' },
          { tier: 'large', d: 10, name: 'Perfume 10D' },
          { tier: 'small', d: 1, name: 'Rose 1D' },
          { tier: 'vip20', d: 20, name: 'VIP Gift 20D' },
          { tier: 'royal30', d: 30, name: 'Super Royal 30D' }
        ];
        const fireNext = () => {
          if (printQueue.length > 3) return;
          const item = sequence[demoStep % sequence.length];
          const uname = DEMO_NAMES[demoStep % DEMO_NAMES.length];
          demoStep++;
          const job = {
            username: uname,
            jobType: item.d > 1 ? 'gift' : 'comment',
            giftName: item.name,
            totalDiamonds: item.d,
            count: item.d,
            forcedTier: item.tier,
            avatarUrl: ''
          };
          if (item.d >= 5) triggerRandomGiftAnimation(job);
          queuePrintJob(job);
        };
        fireNext();
        demoTimer = setInterval(fireNext, 2700);
        btnToggleDemo.textContent = '⏹️ Stop Demo Otomatis';
        btnToggleDemo.classList.add('demo-active');
      }

      btnToggleDemo.addEventListener('click', () => {
        unlockAudio();
        if (demoTimer) {
          stopDemoSimulationLoop();
          showToast('⏹️ Demo otomatis dihentikan');
        } else {
          startDemoSimulationLoop();
          closePanel();
          showToast('▶️ Demo cetak CNC berjalan');
        }
      });

      /* =====================================================================
         15. TIKTOK LIVE SOCKET + ANDROID WEBVIEW BRIDGE
         ===================================================================== */
      const recentEvents = new Map();
      const DEDUPE_MS = 2500;
      let totalLikesCounter = 0;
      let viewersCount = 0;

      function formatCompactNum(n) {
        if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
        if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
        return String(n);
      }

      function updateLikesHud(val) {
        totalLikesCounter = Math.max(totalLikesCounter, val);
        const el = document.getElementById('streamerLikesLabel');
        if (el) el.textContent = `❤️ ${formatCompactNum(totalLikesCounter)} Likes`;
      }

      function updateViewersHud(val) {
        viewersCount = Math.max(0, val);
        const el = document.getElementById('viewersLabel');
        if (el) el.textContent = `👁️ ${formatCompactNum(viewersCount)}`;
      }

      function isDuplicateEvent(type, sig) {
        const now = Date.now();
        const key = `${type}:${sig}`;
        const prev = recentEvents.get(key);
        if (prev && (now - prev) < DEDUPE_MS) return true;
        recentEvents.set(key, now);
        if (recentEvents.size > 60) {
          for (const [k, ts] of recentEvents.entries()) {
            if (now - ts > DEDUPE_MS) recentEvents.delete(k);
          }
        }
        return false;
      }

      function handleIncomingEvent(type, data) {
        if (!data || typeof data !== 'object') return;
        const name = data.nickname || data.uniqueId || data.username || data.nickName || 'Viewer';
        const avatar = data.profilePic || data.profilePictureUrl || data.avatarUrl || '';
        const msgId = data.msgId || '';

        if (type === 'room-stats') {
          if (data.viewerCount !== undefined) updateViewersHud(parseInt(data.viewerCount, 10) || 0);
          if (data.totalLikes !== undefined) updateLikesHud(parseInt(data.totalLikes, 10) || 0);
          return;
        }

        if (type === 'gift') {
          if (!document.getElementById('chkGift')?.checked) return;
          const giftName = data.giftName || 'Gift';
          const diamondUnit = Math.max(1, parseInt(data.diamondCount || data.coinCount || data.coins, 10) || 1);
          const repeatCount = Math.max(1, parseInt(data.repeatCount || data.count, 10) || 1);
          const totalDiamonds = diamondUnit * repeatCount;
          if (isDuplicateEvent('gift', `${msgId}|${name}|${giftName}|${totalDiamonds}`)) return;
          const matchedRule = resolveCncGiftRule(giftName, totalDiamonds);
          const giftJob = {
            username: name,
            jobType: 'gift',
            rawGiftName: giftName,
            giftName: `${giftName} x${repeatCount}`,
            diamondUnit,
            repeatCount,
            totalDiamonds,
            count: totalDiamonds,
            forcedTier: (matchedRule && matchedRule.tier && matchedRule.tier !== 'none') ? matchedRule.tier : null,
            avatarUrl: avatar
          };
          triggerGiftAnimationByMode(giftJob, matchedRule ? (matchedRule.fx || 'none') : 'none', matchedRule ? matchedRule.fxCount : null);
          if (!matchedRule || matchedRule.tier !== 'none') {
            queuePrintJob(giftJob);
          }
          return;
        }

        if (type === 'chat' || type === 'comment') {
          if (!document.getElementById('chkComment')?.checked) return;
          const comment = data.comment || data.text || '';
          if (isDuplicateEvent('chat', `${msgId}|${name}|${comment}`)) return;
          queuePrintJob({
            username: name,
            jobType: 'comment',
            commentText: comment,
            count: 1,
            avatarUrl: avatar
          });
          return;
        }

        if (type === 'like') {
          const cnt = Math.max(1, parseInt(data.likeCount || data.count, 10) || 1);
          const prevBucket = Math.floor(totalLikesCounter / 25);
          updateLikesHud(totalLikesCounter + cnt);
          const nextBucket = Math.floor(totalLikesCounter / 25);
          if (document.getElementById('chkLike')?.checked && nextBucket > prevBucket) {
            if (isDuplicateEvent('like', `${name}|${nextBucket}`)) return;
            queuePrintJob({
              username: name,
              jobType: 'like',
              giftName: '❤️ Tap-Tap',
              count: 1,
              avatarUrl: avatar
            });
          }
          return;
        }

        if (type === 'social' || type === 'share' || type === 'follow') {
          const disp = String(data.displayType || type || '').toLowerCase();
          const isShare = type === 'share' || disp.includes('share');
          const isFollow = type === 'follow' || disp.includes('follow');
          if (isShare && document.getElementById('chkShare')?.checked) {
            if (isDuplicateEvent('share', `${msgId}|${name}`)) return;
            queuePrintJob({ username: name, jobType: 'share', count: 1, avatarUrl: avatar });
          } else if (isFollow && document.getElementById('chkFollow')?.checked) {
            if (isDuplicateEvent('follow', `${msgId}|${name}`)) return;
            queuePrintJob({ username: name, jobType: 'follow', count: 1, avatarUrl: avatar });
          }
          return;
        }

        if (type === 'viewer-join' || type === 'member' || type === 'join') {
          updateViewersHud(viewersCount + 1);
          if (!document.getElementById('chkJoin')?.checked) return;
          if (isDuplicateEvent('join', `${msgId}|${name}`)) return;
          queuePrintJob({ username: name, jobType: 'viewer-join', count: 1, avatarUrl: avatar });
        }
      }

      window.triggerSocketEvent = function (type, rawData) {
        try {
          const parsed = (typeof rawData === 'string') ? JSON.parse(rawData) : rawData;
          handleIncomingEvent(type, parsed);
        } catch (e) {}
      };

      const urlParams = new URLSearchParams(window.location.search);
      let currentRoom = urlParams.get('room') || 'cnc_live';
      const SERVER_HOST = urlParams.get('server') || atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=');
      const connDot = document.getElementById('connDot');
      const targetUsernameInp = document.getElementById('targetUsername');
      if (targetUsernameInp) targetUsernameInp.value = currentRoom;

      let socket = null;
      window.socket = null;

      function connectRoomSocket(roomName) {
        currentRoom = (roomName || 'cnc_live').replace(/^@/, '').trim() || 'cnc_live';
        if (socket) {
          try { socket.disconnect(); } catch (e) {}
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
            showToast(`✅ Terhubung ke @${currentRoom}`);
          });
          socket.on('disconnect', () => {
            if (connDot) connDot.classList.remove('online');
          });
          socket.on('room-stats', (d) => handleIncomingEvent('room-stats', d));
          socket.on('chat', (d) => handleIncomingEvent('chat', d));
          socket.on('gift', (d) => handleIncomingEvent('gift', d));
          socket.on('like', (d) => handleIncomingEvent('like', d));
          socket.on('social', (d) => handleIncomingEvent('social', d));
          socket.on('viewer-join', (d) => handleIncomingEvent('viewer-join', d));
        } catch (e) {}
      }

      document.getElementById('targetConnect').addEventListener('click', () => {
        const u = (targetUsernameInp.value || '').replace(/^@/, '').trim();
        if (!u) return;
        connectRoomSocket(u);
        closePanel();
        showToast(`📡 Menghubungkan ke @${u}...`);
      });

      /* =====================================================================
         16. LIFECYCLE & INIT
         ===================================================================== */
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          stopPrintSound();
          if (wallBgVideoEl && !wallBgVideoEl.paused) {
            try { wallBgVideoEl.pause(); } catch (e) {}
          }
        } else if (wallBgVisible && wallBgVideoEl) {
          wallBgVideoEl.play().catch(() => {});
        }
      });

      window.addEventListener('pagehide', () => {
        stopPrintSound();
        stopDemoSimulationLoop();
        if (wallBgVideoEl) {
          try { wallBgVideoEl.pause(); } catch (e) {}
        }
        if (customWallVideoObjectUrl && customWallVideoObjectUrl.startsWith('blob:')) {
          revokeIfBlobUrl(customWallVideoObjectUrl);
          customWallVideoObjectUrl = null;
        }
        if (cameraStream) {
          cameraStream.getTracks().forEach(t => t.stop());
          cameraStream = null;
        }
        try { if (socket) socket.disconnect(); } catch (e) {}
      });

      window.addEventListener('resize', resizeCanvas);

      const CNC_GENERAL_SETTINGS_KEY = 'printercnc_general_settings_v1';
      let cncSaveBtnTimer = null;

      function saveCncGeneralSettings(showFeedback = false) {
        const chk = (id, defVal) => {
          const el = document.getElementById(id);
          return el ? !!el.checked : defVal;
        };
        const payload = {
          chkGift: chk('chkGift', true),
          chkComment: chk('chkComment', true),
          chkLike: chk('chkLike', true),
          chkFollow: chk('chkFollow', true),
          chkShare: chk('chkShare', true),
          chkJoin: chk('chkJoin', true),
          chkJoinDefaultMigratedV2: true,
          chkGiftFx: chk('chkGiftFx', true),
          chkSound: chk('chkSound', true),
          chkShowHud: chk('chkShowHud', false),
          chkShowHudDefaultOffMigratedV3: true,
          speedMult: cnc.speedMult,
          cameraFacing,
          cameraShape,
          cameraSizePx,
          cameraMirrored,
          targetUsername: (document.getElementById('targetUsername')?.value || '').replace(/^@/, '').trim(),
          savedAt: Date.now()
        };
        const ok = writePersistentRaw(CNC_GENERAL_SETTINGS_KEY, JSON.stringify(payload));
        saveWallBgPrefs();
        saveCncGiftRules();
        saveHostProfile();

        const statusEl = document.getElementById('cncSettingsStatus');
        if (statusEl && ok) {
          const t = new Date(payload.savedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          statusEl.textContent = `✅ Tersimpan di HP (${t})`;
          statusEl.style.color = '#86efac';
        }
        if (showFeedback) {
          const btn = document.getElementById('btnSaveCncSettings');
          if (btn) {
            btn.textContent = '✅ PENGATURAN TERSIMPAN!';
            clearTimeout(cncSaveBtnTimer);
            cncSaveBtnTimer = setTimeout(() => {
              btn.textContent = '💾 SIMPAN PENGATURAN';
            }, 2000);
          }
          showToast('💾 Pengaturan Printer CNC tersimpan di HP!');
        }
      }

      function restoreCncGeneralSettings() {
        try {
          const raw = readPersistentRaw(CNC_GENERAL_SETTINGS_KEY);
          if (!raw) {
            stageRoot.classList.toggle('hud-hidden', !(document.getElementById('chkShowHud')?.checked ?? false));
            return;
          }
          const s = JSON.parse(raw);
          if (!s || typeof s !== 'object') return;
          const setChk = (id, val) => {
            const el = document.getElementById(id);
            if (el && typeof val === 'boolean') el.checked = val;
          };
          setChk('chkGift', s.chkGift);
          setChk('chkComment', s.chkComment);
          setChk('chkLike', s.chkLike);
          setChk('chkFollow', s.chkFollow);
          setChk('chkShare', s.chkShare);
          setChk('chkJoin', s.chkJoinDefaultMigratedV2 === true ? s.chkJoin : true);
          setChk('chkGiftFx', s.chkGiftFx);
          setChk('chkSound', s.chkSound);
          setChk('chkShowHud', s.chkShowHudDefaultOffMigratedV3 === true ? s.chkShowHud : false);
          stageRoot.classList.toggle('hud-hidden', !(document.getElementById('chkShowHud')?.checked ?? false));
          if (typeof s.speedMult === 'number' && s.speedMult >= 0.6 && s.speedMult <= 2.2) {
            cnc.speedMult = s.speedMult;
            const slider = document.getElementById('speedSlider');
            const lbl = document.getElementById('speedValLabel');
            if (slider) slider.value = String(cnc.speedMult);
            if (lbl) lbl.textContent = `${cnc.speedMult.toFixed(1)}x`;
          }
          if (s.cameraFacing === 'user' || s.cameraFacing === 'environment') {
            cameraFacing = s.cameraFacing;
            document.getElementById('btnCamFront')?.classList.toggle('active', cameraFacing === 'user');
            document.getElementById('btnCamBack')?.classList.toggle('active', cameraFacing === 'environment');
          }
          if (s.cameraShape === 'circle' || s.cameraShape === 'square' || s.cameraShape === 'rect') {
            setCamShape(s.cameraShape);
          }
          if (typeof s.cameraSizePx === 'number' && s.cameraSizePx >= 64 && s.cameraSizePx <= 180) {
            cameraSizePx = s.cameraSizePx;
            const cSlider = document.getElementById('camSizeSlider');
            const cLbl = document.getElementById('camSizeLabel');
            if (cSlider) cSlider.value = String(cameraSizePx);
            if (cLbl) cLbl.textContent = `${cameraSizePx}px`;
          }
          if (typeof s.cameraMirrored === 'boolean') {
            cameraMirrored = s.cameraMirrored;
            const cMir = document.getElementById('chkCamMirror');
            if (cMir) cMir.checked = cameraMirrored;
          }
          applyCameraStyle();
          if (s.targetUsername && !urlParams.get('room') && targetUsernameInp) {
            targetUsernameInp.value = s.targetUsername;
            currentRoom = s.targetUsername;
          }
          if (s.savedAt) {
            const statusEl = document.getElementById('cncSettingsStatus');
            if (statusEl) {
              const t = new Date(s.savedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
              statusEl.textContent = `✅ Pengaturan dimuat (${t})`;
              statusEl.style.color = '#86efac';
            }
          }
        } catch (e) {}
      }

      ['chkGift', 'chkComment', 'chkLike', 'chkFollow', 'chkShare', 'chkJoin', 'chkGiftFx', 'chkSound', 'chkShowHud', 'chkCamMirror']
        .forEach((id) => document.getElementById(id)?.addEventListener('change', () => saveCncGeneralSettings(false)));
      document.getElementById('speedSlider')?.addEventListener('change', () => saveCncGeneralSettings(false));
      document.getElementById('camSizeSlider')?.addEventListener('change', () => saveCncGeneralSettings(false));
      document.getElementById('btnSaveCncSettings')?.addEventListener('click', () => saveCncGeneralSettings(true));

      if (typeof ResizeObserver === 'function' && stageRoot) {
        try {
          new ResizeObserver(() => resizeCanvas()).observe(stageRoot);
        } catch (e) {}
      }

      let hasBootedPrinterCnc = false;
      function bootPrinterCnc() {
        if (hasBootedPrinterCnc) return;
        hasBootedPrinterCnc = true;
        restoreHostProfile();
        restoreWallBgPrefs();
        restoreCncGeneralSettings();
        initPaperBuffer();
        resizeCanvas();
        updateStatusUi();
        connectRoomSocket(currentRoom);
        requestAnimationFrame(frameLoop);
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootPrinterCnc, { once: true });
      } else {
        bootPrinterCnc();
      }
    })();

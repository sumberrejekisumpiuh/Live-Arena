(function () {
      'use strict';

      // ================================================================
      // 1. WORLD CONSTANTS (Exact 9:16 coordinate system: 540 x 960)
      // ================================================================
      var WORLD_W = 540;
      var WORLD_H = 960;

      var canvas = document.getElementById('gameCanvas');
      var ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
      var stageEl = document.getElementById('stage');

      // Preload Night Horror Kuntilanak PNG asset (app/src/main/assets/img/kuntilanak.png)
      var kuntiImg = new Image();
      var kuntiImgReady = false;
      kuntiImg.onload = function () { kuntiImgReady = true; };
      kuntiImg.src = 'img/kuntilanak.png';

      // Preload Koperasi Desa Merah Putih building PNG asset (app/src/main/assets/kopdes.png)
      var kopdesImg = new Image();
      var kopdesImgReady = false;
      kopdesImg.onload = function () { kopdesImgReady = true; };
      kopdesImg.src = 'kopdes.png';

      // ================================================================
      // ANIMATED GIF SPRITE DECODER & 4-DIRECTIONAL TERNAK ASSET LOADER
      // Supports WebCodecs ImageDecoder (Chromium/WebView 94+) + pure-JS GIF89a LZW fallback
      // ================================================================
      function decodeGif89aFallback(arrayBuffer) {
        var d = new Uint8Array(arrayBuffer);
        if (d.length < 14 || d[0] !== 0x47 || d[1] !== 0x49 || d[2] !== 0x46) return null;
        var sw = d[6] | (d[7] << 8);
        var sh = d[8] | (d[9] << 8);
        if (!sw || !sh) return null;
        var pos = 10;
        var gctFlag = (d[pos] & 0x80) !== 0;
        var gctSize = 1 << ((d[pos] & 0x07) + 1);
        pos += 3;
        var gct = null;
        if (gctFlag) {
          gct = d.subarray(pos, pos + gctSize * 3);
          pos += gctSize * 3;
        }
        function readSubBlocks() {
          var chunks = [], total = 0;
          while (pos < d.length) {
            var len = d[pos++];
            if (len === 0) break;
            chunks.push(d.subarray(pos, pos + len));
            total += len;
            pos += len;
          }
          var out = new Uint8Array(total), o = 0;
          for (var i = 0; i < chunks.length; i++) { out.set(chunks[i], o); o += chunks[i].length; }
          return out;
        }
        function lzwDecode(minCodeSize, data, pixelCount) {
          var clearCode = 1 << minCodeSize;
          var eoiCode = clearCode + 1;
          var codeSize = minCodeSize + 1;
          var codeMask = (1 << codeSize) - 1;
          var nextCode = eoiCode + 1;
          var prefix = new Int32Array(4096);
          var suffix = new Uint8Array(4096);
          var stack = new Uint8Array(4096);
          for (var i = 0; i < clearCode; i++) { prefix[i] = -1; suffix[i] = i; }
          var out = new Uint8Array(pixelCount);
          var outPos = 0, bitPos = 0, bitBuf = 0, bytePos = 0;
          var oldCode = -1, firstChar = 0;
          while (outPos < pixelCount) {
            while (bitPos < codeSize) {
              if (bytePos >= data.length) return out;
              bitBuf |= data[bytePos++] << bitPos;
              bitPos += 8;
            }
            var code = bitBuf & codeMask;
            bitBuf >>= codeSize;
            bitPos -= codeSize;
            if (code === clearCode) {
              codeSize = minCodeSize + 1;
              codeMask = (1 << codeSize) - 1;
              nextCode = eoiCode + 1;
              oldCode = -1;
              continue;
            }
            if (code === eoiCode) break;
            if (oldCode === -1) {
              out[outPos++] = suffix[code];
              oldCode = code;
              firstChar = code;
              continue;
            }
            var inCode = code, sp = 0;
            if (code >= nextCode) {
              stack[sp++] = firstChar;
              code = oldCode;
            }
            while (code >= clearCode && sp < 4096) {
              stack[sp++] = suffix[code];
              code = prefix[code];
            }
            firstChar = suffix[code];
            stack[sp++] = firstChar;
            for (var k = sp - 1; k >= 0 && outPos < pixelCount; k--) out[outPos++] = stack[k];
            if (nextCode < 4096) {
              prefix[nextCode] = oldCode;
              suffix[nextCode] = firstChar;
              nextCode++;
              if (nextCode === (1 << codeSize) && codeSize < 12) {
                codeSize++;
                codeMask = (1 << codeSize) - 1;
              }
            }
            oldCode = inCode;
          }
          return out;
        }
        var compCanvas = document.createElement('canvas');
        compCanvas.width = sw; compCanvas.height = sh;
        var compCtx = compCanvas.getContext('2d');
        var frames = [];
        var gce = { delayMs: 100, transIdx: -1, disposal: 0 };
        while (pos < d.length) {
          var b = d[pos++];
          if (b === 0x3b) break; // Trailer
          if (b === 0x21) { // Extension
            var label = d[pos++];
            if (label === 0xf9) {
              var bsz = d[pos++];
              var packed = d[pos];
              var delayCs = d[pos + 1] | (d[pos + 2] << 8);
              gce = {
                disposal: (packed >> 2) & 0x07,
                transIdx: (packed & 0x01) ? d[pos + 3] : -1,
                delayMs: Math.max(40, (delayCs || 10) * 10)
              };
              pos += bsz + 1;
            } else {
              readSubBlocks();
            }
          } else if (b === 0x2c) { // Image Descriptor
            var ix = d[pos] | (d[pos + 1] << 8);
            var iy = d[pos + 2] | (d[pos + 3] << 8);
            var iw = d[pos + 4] | (d[pos + 5] << 8);
            var ih = d[pos + 6] | (d[pos + 7] << 8);
            var ipacked = d[pos + 8];
            pos += 9;
            var lctFlag = (ipacked & 0x80) !== 0;
            var interlace = (ipacked & 0x40) !== 0;
            var ct = gct;
            if (lctFlag) {
              var lctSize = 1 << ((ipacked & 0x07) + 1);
              ct = d.subarray(pos, pos + lctSize * 3);
              pos += lctSize * 3;
            }
            var minCode = d[pos++];
            var lzwBytes = readSubBlocks();
            var idxPixels = lzwDecode(minCode, lzwBytes, iw * ih);
            var prevSnapshot = null;
            if (gce.disposal === 3) {
              prevSnapshot = compCtx.getImageData(0, 0, sw, sh);
            }
            var frameData = compCtx.getImageData(ix, iy, iw, ih);
            var px = frameData.data;
            var passStart = [0, 4, 2, 1], passStep = [8, 8, 4, 2];
            var srcRow = 0;
            function paintRow(dy) {
              for (var dx = 0; dx < iw; dx++) {
                var ci = idxPixels[srcRow * iw + dx];
                if (ci === gce.transIdx || !ct) continue;
                var o = (dy * iw + dx) * 4;
                px[o] = ct[ci * 3];
                px[o + 1] = ct[ci * 3 + 1];
                px[o + 2] = ct[ci * 3 + 2];
                px[o + 3] = 255;
              }
              srcRow++;
            }
            if (interlace) {
              for (var p = 0; p < 4; p++) {
                for (var ry = passStart[p]; ry < ih; ry += passStep[p]) paintRow(ry);
              }
            } else {
              for (var ry2 = 0; ry2 < ih; ry2++) paintRow(ry2);
            }
            compCtx.putImageData(frameData, ix, iy);
            var fc = document.createElement('canvas');
            fc.width = sw; fc.height = sh;
            fc.getContext('2d').drawImage(compCanvas, 0, 0);
            frames.push({ canvas: fc, delayMs: gce.delayMs });
            if (gce.disposal === 2) {
              compCtx.clearRect(ix, iy, iw, ih);
            } else if (gce.disposal === 3 && prevSnapshot) {
              compCtx.putImageData(prevSnapshot, 0, 0);
            }
            gce = { delayMs: 100, transIdx: -1, disposal: 0 };
          }
        }
        return frames.length > 0 ? { frames: frames, width: sw, height: sh } : null;
      }

      function loadAnimatedGifSprite(url) {
        var sprite = {
          url: url,
          frames: [],
          totalMs: 1000,
          width: 0,
          height: 0,
          ready: false,
          fallbackImg: new Image(),
          fallbackReady: false
        };
        sprite.fallbackImg.onload = function () {
          sprite.fallbackReady = true;
          if (!sprite.width) {
            sprite.width = sprite.fallbackImg.naturalWidth || 100;
            sprite.height = sprite.fallbackImg.naturalHeight || 100;
          }
        };
        sprite.fallbackImg.src = url;

        function finishFrames(frameList, w, h) {
          if (!frameList || frameList.length === 0) return;
          var total = 0;
          for (var i = 0; i < frameList.length; i++) total += (frameList[i].delayMs || 100);
          sprite.frames = frameList;
          sprite.totalMs = Math.max(100, total);
          sprite.width = w || frameList[0].canvas.width;
          sprite.height = h || frameList[0].canvas.height;
          sprite.ready = true;
        }

        function decodeBuffer(buf) {
          if (!buf || buf.byteLength < 16) return;
          if (typeof ImageDecoder !== 'undefined') {
            try {
              var dec = new ImageDecoder({ data: buf.slice(0), type: 'image/gif' });
              dec.tracks.ready.then(function () {
                var track = dec.tracks.selectedTrack;
                var count = (track && track.frameCount) ? track.frameCount : 1;
                var outFrames = [];
                var idx = 0;
                function decodeNext() {
                  if (idx >= count) {
                    try { dec.close(); } catch (_) {}
                    if (outFrames.length > 0) {
                      finishFrames(outFrames, outFrames[0].canvas.width, outFrames[0].canvas.height);
                    }
                    return;
                  }
                  dec.decode({ frameIndex: idx, completeFramesOnly: true }).then(function (res) {
                    var vf = res.image;
                    var fw = vf.displayWidth || vf.codedWidth || 120;
                    var fh = vf.displayHeight || vf.codedHeight || 120;
                    var fc = document.createElement('canvas');
                    fc.width = fw; fc.height = fh;
                    fc.getContext('2d').drawImage(vf, 0, 0, fw, fh);
                    var delayMs = Math.max(40, Math.round((vf.duration || 100000) / 1000));
                    try { vf.close(); } catch (_) {}
                    outFrames.push({ canvas: fc, delayMs: delayMs });
                    idx++;
                    decodeNext();
                  }).catch(function () {
                    try { dec.close(); } catch (_) {}
                    var fb = decodeGif89aFallback(buf);
                    if (fb) finishFrames(fb.frames, fb.width, fb.height);
                  });
                }
                decodeNext();
              }).catch(function () {
                var fb = decodeGif89aFallback(buf);
                if (fb) finishFrames(fb.frames, fb.width, fb.height);
              });
              return;
            } catch (_) {}
          }
          var parsed = decodeGif89aFallback(buf);
          if (parsed) finishFrames(parsed.frames, parsed.width, parsed.height);
        }

        // XMLHttpRequest works reliably on both file:///android_asset/ (with allowFileAccessFromFileURLs) & http(s)://
        try {
          var xhr = new XMLHttpRequest();
          xhr.open('GET', url, true);
          xhr.responseType = 'arraybuffer';
          xhr.onload = function () {
            if ((xhr.status === 200 || xhr.status === 0) && xhr.response) {
              decodeBuffer(xhr.response);
            }
          };
          xhr.send();
        } catch (_) {}
        return sprite;
      }

      var TERNAK_GIFS = {
        cow: {
          up:   loadAnimatedGifSprite('gif/ternak/sapi-atas.gif'),
          down: loadAnimatedGifSprite('gif/ternak/sapi-bawah.gif'),
          left: loadAnimatedGifSprite('gif/ternak/sapi-kiri.gif')
        },
        goat: {
          up:   loadAnimatedGifSprite('gif/ternak/kambing-atas.gif'),
          down: loadAnimatedGifSprite('gif/ternak/kambing-bawah.gif'),
          left: loadAnimatedGifSprite('gif/ternak/kambing-kiri.gif')
        },
        lion: {
          up:   loadAnimatedGifSprite('gif/ternak/singa-atas.gif'),
          down: loadAnimatedGifSprite('gif/ternak/singa-bawah.gif'),
          left: loadAnimatedGifSprite('gif/ternak/singa-kiri.gif')
        }
      };

      function getTernakGifDrawInfo(kind, dir4, animTimeMs) {
        var set = TERNAK_GIFS[kind] || TERNAK_GIFS.goat;
        var flipX = (dir4 === 'right');
        var sprite = (dir4 === 'up') ? set.up : (dir4 === 'down' ? set.down : set.left);
        if (!sprite) return null;
        if (sprite.ready && sprite.frames.length > 0) {
          var tMs = ((animTimeMs % sprite.totalMs) + sprite.totalMs) % sprite.totalMs;
          var acc = 0;
          var chosen = sprite.frames[0].canvas;
          for (var i = 0; i < sprite.frames.length; i++) {
            acc += (sprite.frames[i].delayMs || 100);
            if (tMs <= acc) { chosen = sprite.frames[i].canvas; break; }
          }
          return { img: chosen, w: chosen.width, h: chosen.height, flipX: flipX };
        }
        if (sprite.fallbackReady && sprite.fallbackImg.naturalWidth > 0) {
          return {
            img: sprite.fallbackImg,
            w: sprite.fallbackImg.naturalWidth,
            h: sprite.fallbackImg.naturalHeight,
            flipX: flipX
          };
        }
        return null;
      }

      function updateLivestockDir4(ent, dx, dy, nowMs, forceInstant) {
        if (!ent) return;
        var absX = Math.abs(dx);
        var absY = Math.abs(dy);
        if (!forceInstant && (absX + absY) < 1.2) return;
        var cur = ent.dir4 || (ent.dir >= 0 ? 'right' : 'left');
        var curIsVert = (cur === 'up' || cur === 'down');
        var next = cur;
        if (curIsVert) {
          if (absX > absY * 1.32 && absX > 0.15) {
            next = dx >= 0 ? 'right' : 'left';
          } else if (absY > 0.15) {
            next = dy > 0 ? 'down' : 'up';
          }
        } else {
          if (absY > absX * 1.32 && absY > 0.15) {
            next = dy > 0 ? 'down' : 'up';
          } else if (absX > 0.15) {
            next = dx >= 0 ? 'right' : 'left';
          }
        }
        if (next !== cur) {
          var tMs = nowMs || 0;
          if (!forceInstant && tMs > 0 && ent.lastDirFlipMs && (tMs - ent.lastDirFlipMs) < 160) {
            return;
          }
          ent.dir4 = next;
          if (tMs > 0) ent.lastDirFlipMs = tMs;
        }
        if (next === 'right') ent.dir = 1;
        else if (next === 'left') ent.dir = -1;
      }

      var state = {
        timeMode: 'morning', // auto | morning | afternoon | sunset | night
        cyclePhase: 0.18,    // 0..1 when auto
        showLabels: true,
        demoEnabled: true,
        liveLiteMode: true,
        maxVillagers: 35,
        charScale: 1.0,
        cowScale: 1.0,
        goatScale: 1.0,
        lionScale: 1.0,
        bubbleSec: 7,
        // Interactive Live Modes & Toggles
        gameMode: 'all',          // all | santai | gotong_royong | lomba_mancing | ronda_horor
        likeFollowEnabled: true,
        giftSpecialEnabled: true,
        horrorNightEnabled: true,
        showMissionBar: true,
        showLeaderboard: true,
        likeGoal: 100,
        likeProgress: 0,
        // Village Progression & Cooperative Missions
        desaLevel: 1,
        missionIdx: 0,
        missionProgress: 0,
        missionTarget: 12,
        // Timed Celebrations & Weather
        fireworksUntilMs: 0,
        blessingRainUntilMs: 0,
        pasarMalamUntilMs: 0,
        coinRainUntilMs: 0,
        kadesUid: '',
        kadesName: '',
        // Fishing Tournament (Lomba Mancing Kilat - 2 minutes)
        fishingComp: {
          active: false,
          endMs: 0,
          scores: {},
          nextAutoMs: Date.now() + 95000
        },
        // Random Emergency Events (Ternak Kabur / Maling Ayam)
        emergency: {
          active: false,
          type: '',
          x: 254,
          y: 598,
          tx: 342,
          ty: 598,
          dir: 1,
          hits: 0,
          targetHits: 7,
          endMs: 0,
          kentonganRingT: 0,
          nextAutoMs: Date.now() + 55000
        },
        // Combat, Survival & Configurable Gift Trigger Rules
        combatEnabled: true,
        mushollaShelterSec: 10,
        ketuaRtUid: '',
        combatRules: {
          startPoints: 100,
          maxGhosts: 2,
          maxRunaways: 2,
          ghostHp: 120,
          ghostDmg: 20,
          animalHp: 100,
          animalDmg: 18,
          tapDmg: 12
        },
        giftRules: {
          shootGiftId: 'mawar',
          shootDmg: 28,
          shootShots: 5,
          rocketGiftId: 'fingerheart',
          rocketDmg: 55,
          rocketCount: 2,
          lightningGiftId: 'donat',
          lightningDmg: 85,
          lightningCount: 2,
          guardianGiftEnabled: true,
          guardianProtectMode: 'all', // 'all' (Semua Warga) | 'owner' (Pemilik / Pemberi Hadiah Saja)
          guardianGoatCoin: 10,
          guardianGoatGiftId: 'coin',
          guardianCowCoin: 30,
          guardianCowGiftId: 'coin',
          guardianLionCoin: 100,
          guardianLionGiftId: 'coin'
        },
        // Multiple Active Threats (Kuntilanak & Runaway Livestock) + Cemetery Graves
        kuntilanaks: [],
        runaways: [],
        graves: [],
        nextGhostSpawnMs: Date.now() + 2500,
        nextRunawayAutoMs: Date.now() + 48000,
        // Weapon & Combat FX pools
        projectiles: [],
        rockets: [],
        lightnings: [],
        explosions: [],
        damageTexts: [],
        skyFlashAlpha: 0,
        shakeMag: 0,
        // River Dermaga Wooden Boat (Kapal Desa yang bisa dinaiki warga!)
        boat: {
          x: 164,
          y: 267,
          dir: 1,
          phase: 'docked', // docked | sailing_west | sailing_east | returning
          waitUntilMs: Date.now() + 5000,
          passengers: []   // array of villager uids (max 3)
        },
        // Visual FX pools
        fireworks: [],
        rainDrops: [],
        fallingCoins: [],
        zoom: 1.0,
        panX: 0,
        panY: 0,
        viewW: 390,
        viewH: 693.33,
        dpr: 1,
        coverScale: 1,
        offsetX: 0,
        offsetY: 0,
        villagers: [],
        particles: [],
        kois: [],
        clouds: [],
        birds: [],
        fireflies: [],
        ducks: [],
        livestock: [],
        dustPuffs: [],
        bannerTimer: null,
        hasLiveViewer: false
      };

      // ================================================================
      // 2. VILLAGE LANDMARKS & FOOTPATH WAYPOINT GRAPH (JALAN SETAPAK)
      // ================================================================
      // River centerline control points (flows gently from top-left to mid-right)
      function getRiverY(x) {
        return 236 + Math.sin((x / WORLD_W) * Math.PI * 1.45 - 0.5) * 28 + (x / WORLD_W) * 32;
      }

      var BRIDGE_X = 270;
      var BRIDGE_Y = getRiverY(BRIDGE_X);
      var DERMAGA_X = 164;
      var DERMAGA_WATER_Y = getRiverY(DERMAGA_X);
      state.boat.x = DERMAGA_X;
      state.boat.y = DERMAGA_WATER_Y;

      // Clean 100% Orthogonal Footpath Graph (Jalan Setapak: Atas-Bawah & Kiri-Kanan + Belokan Rapi)
      var NODES = {
        // North bank main road (y = 198)
        n_school:        { x: 100, y: 198 },
        n_mid:           { x: 270, y: 198 },
        n_rt:            { x: 270, y: 168 },
        n_koperasi:      { x: 434, y: 198 },
        bridge_north:    { x: 270, y: 224 },
        bridge_center:   { x: 270, y: 250 },
        bridge_south:    { x: 270, y: 286 },

        // River Dermaga pier spur directly north of w_upper (x = 164)
        river_dermaga:   { x: 164, y: 294 },

        // Upper-mid horizontal avenue (y = 316)
        w_upper:         { x: 164, y: 316 },
        mid_top:         { x: 270, y: 316 },
        e_upper:         { x: 342, y: 316 },

        // West vertical street (x = 164) & neat horizontal spurs
        w_house2:        { x: 164, y: 382 },
        house2_yard:     { x: 104, y: 382 },
        w_beringin:      { x: 164, y: 424 },
        beringin_yard:   { x: 228, y: 424 },
        w_house3:        { x: 164, y: 498 },
        house3_yard:     { x: 104, y: 498 },

        // Middle horizontal avenue (y = 598) & Kuburan Warga gate right below Pos Ronda
        pos_ronda:       { x: 96,  y: 598 },
        kuburan_gate:    { x: 96,  y: 622 },
        w_south:         { x: 164, y: 598 },
        mushola_yard:    { x: 254, y: 598 },
        e_south:         { x: 342, y: 598 },

        // East vertical street (x = 342) & neat horizontal spurs
        e_warung:        { x: 342, y: 396 },
        warung_yard:     { x: 436, y: 396 },
        e_pond:          { x: 342, y: 526 },
        pond_pier:       { x: 378, y: 526 },
        e_house4:        { x: 342, y: 688 },
        house4_yard:     { x: 432, y: 688 },
        e_saung:         { x: 342, y: 720 },
        sawah_saung:     { x: 286, y: 720 },
        sawah_west:      { x: 136, y: 720 },
        e_kandang:       { x: 342, y: 814 },
        kandang_yard:    { x: 364, y: 814 }
      };

      // Every single edge is strictly horizontal (a.y === b.y) or vertical (a.x === b.x)!
      var EDGES = [
        // North bank & wooden bridge
        ['n_school', 'n_mid'],
        ['n_mid', 'n_rt'],
        ['n_mid', 'n_koperasi'],
        ['n_mid', 'bridge_north'],
        ['bridge_north', 'bridge_center'],
        ['bridge_center', 'bridge_south'],
        ['bridge_south', 'mid_top'],

        // River Dermaga pier spur
        ['w_upper', 'river_dermaga'],

        // Upper-mid avenue
        ['w_upper', 'mid_top'],
        ['mid_top', 'e_upper'],

        // West street & spurs
        ['w_upper', 'w_house2'],
        ['w_house2', 'house2_yard'],
        ['w_house2', 'w_beringin'],
        ['w_beringin', 'beringin_yard'],
        ['w_beringin', 'w_house3'],
        ['w_house3', 'house3_yard'],
        ['w_house3', 'w_south'],

        // Middle avenue (Pos Ronda — Kuburan Gate — Mushola — East)
        ['pos_ronda', 'kuburan_gate'],
        ['pos_ronda', 'w_south'],
        ['w_south', 'mushola_yard'],
        ['mushola_yard', 'e_south'],

        // East street & spurs (Warung, Kolam, Rumah, Sawah dike, Kandang)
        ['e_upper', 'e_warung'],
        ['e_warung', 'warung_yard'],
        ['e_warung', 'e_pond'],
        ['e_pond', 'pond_pier'],
        ['e_pond', 'e_south'],
        ['e_south', 'e_house4'],
        ['e_house4', 'house4_yard'],
        ['e_house4', 'e_saung'],
        ['e_saung', 'sawah_saung'],
        ['sawah_saung', 'sawah_west'],
        ['e_saung', 'e_kandang'],
        ['e_kandang', 'kandang_yard']
      ];

      // Build adjacency list
      var ADJ = {};
      Object.keys(NODES).forEach(function (k) { ADJ[k] = []; });
      EDGES.forEach(function (pair) {
        ADJ[pair[0]].push(pair[1]);
        ADJ[pair[1]].push(pair[0]);
      });

      function findShortestPath(startKey, goalKey) {
        if (!NODES[startKey] || !NODES[goalKey]) return [goalKey];
        if (startKey === goalKey) return [goalKey];
        var queue = [[startKey]];
        var visited = {};
        visited[startKey] = true;
        while (queue.length > 0) {
          var path = queue.shift();
          var curr = path[path.length - 1];
          var neighbors = ADJ[curr] || [];
          for (var i = 0; i < neighbors.length; i++) {
            var next = neighbors[i];
            if (visited[next]) continue;
            var newPath = path.concat(next);
            if (next === goalKey) return newPath;
            visited[next] = true;
            queue.push(newPath);
          }
        }
        return [goalKey];
      }

      // Activity destinations around the village
      var ACTIVITIES = [
        { id: 'sekolah',  node: 'n_school',      label: '📚 Belajar',    ox: 0,  oy: -4, spread: 16 },
        { id: 'mushola',  node: 'mushola_yard',  label: '🕌 Mengaji',    ox: 0,  oy: -6, spread: 16 },
        { id: 'sawah',    node: 'sawah_west',    label: '🌾 Bertani',    ox: 0,  oy: 0,  spread: 14 },
        { id: 'saung',    node: 'sawah_saung',   label: '🌾 Istirahat',  ox: 0,  oy: -2, spread: 10 },
        { id: 'kolam',    node: 'pond_pier',     label: '🎣 Mancing',    ox: 4,  oy: 0,  spread: 6  },
        { id: 'sungai',   node: 'bridge_center', label: '🌊 Sungai',     ox: 0,  oy: 0,  spread: 8  },
        { id: 'beringin', node: 'beringin_yard', label: '🌳 Beringin',   ox: 14, oy: 2,  spread: 14 },
        { id: 'rumah1',   node: 'n_rt',          label: '🏡 Teras RT',   ox: 0,  oy: 0,  spread: 12 },
        { id: 'rumah2',   node: 'house2_yard',   label: '🏡 Rumah',      ox: -4, oy: 0,  spread: 12 },
        { id: 'rumah3',   node: 'house3_yard',   label: '🏡 Rumah',      ox: -4, oy: 0,  spread: 12 },
        { id: 'warung',   node: 'warung_yard',   label: '☕ Ngopi',      ox: 6,  oy: 0,  spread: 14 },
        { id: 'rumah5',   node: 'house4_yard',   label: '🏡 Rumah',      ox: 4,  oy: 0,  spread: 12 },
        { id: 'koperasi', node: 'n_koperasi',    label: '🏛️ Koperasi',   ox: 0,  oy: -4, spread: 18 },
        { id: 'kandang',  node: 'kandang_yard',  label: '🐄 Beternak',   ox: 0,  oy: 0,  spread: 8  },
        { id: 'ronda',    node: 'pos_ronda',     label: '🏮 Pos Ronda',  ox: -6, oy: -4, spread: 12 },
        { id: 'dermaga',  node: 'river_dermaga', label: '⛵ Dermaga',    ox: 0,  oy: 0,  spread: 5  },
        { id: 'kuburan',  node: 'kuburan_gate',  label: '🪦 Ziarah',     ox: 2,  oy: 0,  spread: 8  }
      ];

      // ================================================================
      // 3. STATIC SCENERY DATA (Trees, Houses, Sawah, Flowers, Pond)
      // ================================================================
      var HOUSES = [
        { x: 270, y: 128, w: 68, h: 42, roof: '#c2410c', wall: '#fef3c7', door: '#78350f', name: 'Rumah Pak RT' },
        { x: 82,  y: 344, w: 72, h: 44, roof: '#b91c1c', wall: '#ffedd5', door: '#7c2d12', name: 'Rumah Warga' },
        { x: 82,  y: 460, w: 70, h: 44, roof: '#9a3412', wall: '#ecfccb', door: '#713f12', name: 'Rumah Warga' },
        { x: 456, y: 650, w: 74, h: 44, roof: '#b45309', wall: '#e0f2fe', door: '#78350f', name: 'Rumah Warga' }
      ];

      var TREES = [
        // North horizon trees
        { x: 28,  y: 126, r: 21, kind: 'banyan' },
        { x: 188, y: 124, r: 18, kind: 'palm' },
        { x: 344, y: 124, r: 19, kind: 'banyan' },
        { x: 522, y: 126, r: 19, kind: 'palm' },
        // Perimeter village trees (clear of orthogonal streets, Dermaga & TPU Desa)
        { x: 24,  y: 318, r: 19, kind: 'banyan' },
        { x: 516, y: 318, r: 19, kind: 'palm' },
        { x: 24,  y: 422, r: 18, kind: 'palm' },
        { x: 516, y: 454, r: 19, kind: 'banyan' },
        { x: 516, y: 604, r: 18, kind: 'palm' },
        { x: 520, y: 718, r: 18, kind: 'palm' },
        // South border trees (clear of TPU Desa graveyard at x=46..284, y=882..940)
        { x: 24,  y: 906, r: 20, kind: 'banyan' },
        { x: 314, y: 866, r: 18, kind: 'banyan' },
        { x: 514, y: 908, r: 20, kind: 'banyan' }
      ];

      var FLOWERS = [];
      (function initFlowers() {
        var colors = ['#fde047', '#fb7185', '#f8fafc', '#c084fc', '#fb923c'];
        var spots = [
          [52, 212], [186, 174], [356, 176], [494, 212],
          [194, 344], [312, 344], [194, 464], [314, 464],
          [134, 418], [52, 412], [134, 536], [398, 428], [492, 428],
          [382, 594], [478, 596], [386, 734], [498, 734],
          [396, 882], [470, 882]
        ];
        for (var i = 0; i < spots.length; i++) {
          FLOWERS.push({
            x: spots[i][0],
            y: spots[i][1],
            color: colors[i % colors.length],
            phase: i * 0.7
          });
        }
      })();

      // Initialize swimming Koi fish inside Kolam Ikan (center 446, 526, rx=60, ry=46)
      var POND = { cx: 446, cy: 526, rx: 60, ry: 46 };
      (function initAmbient() {
        var koiColors = ['#f97316', '#ef4444', '#facc15', '#ffffff', '#fb923c'];
        for (var i = 0; i < 5; i++) {
          state.kois.push({
            angle: (i / 5) * Math.PI * 2,
            speed: (0.28 + i * 0.06) * (i % 2 === 0 ? 1 : -1),
            rx: 18 + (i % 3) * 13,
            ry: 13 + ((i + 1) % 3) * 9,
            color: koiColors[i],
            size: 5 + (i % 2) * 1.4
          });
        }
        for (var c = 0; c < 4; c++) {
          state.clouds.push({
            x: c * 155 + 30,
            y: 26 + (c % 2) * 24,
            scale: 0.7 + (c % 3) * 0.22,
            speed: 5 + c * 1.8
          });
        }
        for (var b = 0; b < 3; b++) {
          state.birds.push({
            x: 80 + b * 160,
            y: 44 + b * 14,
            speed: 14 + b * 4,
            phase: b * 1.5
          });
        }
        for (var f = 0; f < 20; f++) {
          state.fireflies.push({
            x: 30 + Math.random() * (WORLD_W - 60),
            y: 150 + Math.random() * (WORLD_H - 220),
            phase: Math.random() * Math.PI * 2,
            speed: 0.6 + Math.random() * 0.8
          });
        }
        state.ducks = [
          { x: 374, y: 586, homeX: 374, homeY: 586, phase: 0.2, dir: 1 },
          { x: 390, y: 594, homeX: 390, homeY: 594, phase: 1.9, dir: -1 }
        ];
        // Livestock inside Kandang Ternak + Free-roaming Cows & Goats grazing cleanly outside!
        var penBounds     = { minX: 386, maxX: 504, minY: 792, maxY: 846 };
        var southEastMdw  = { minX: 366, maxX: 492, minY: 886, maxY: 932 };
        var midEastMdw    = { minX: 374, maxX: 490, minY: 716, maxY: 744 };
        var eastPondMdw   = { minX: 386, maxX: 492, minY: 432, maxY: 462 };

        state.livestock = [
          // Inside Kandang Ternak (fenced)
          { kind: 'cow',  coat: '#ffffff', spot: '#1e293b', x: 404, y: 816, tx: 432, ty: 824, dir: 1,  speed: 8.5,  phase: 0.4, pauseUntil: 0, graze: false, bounds: penBounds },
          { kind: 'cow',  coat: '#b45309', spot: '#fef3c7', x: 472, y: 808, tx: 454, ty: 818, dir: -1, speed: 7.8,  phase: 2.1, pauseUntil: 0, graze: true,  bounds: penBounds },
          { kind: 'goat', coat: '#f8fafc', spot: '#cbd5e1', x: 436, y: 842, tx: 406, ty: 838, dir: -1, speed: 13.0, phase: 1.1, pauseUntil: 0, graze: false, bounds: penBounds },
          // Free-roaming outside Kandang (grazing in lush green meadows!)
          { kind: 'cow',  coat: '#fef3c7', spot: '#92400e', x: 410, y: 904, tx: 466, ty: 912, dir: 1,  speed: 8.2,  phase: 3.0, pauseUntil: 0, graze: false, bounds: southEastMdw },
          { kind: 'goat', coat: '#d6a37a', spot: '#78350f', x: 458, y: 924, tx: 392, ty: 916, dir: -1, speed: 13.8, phase: 4.2, pauseUntil: 0, graze: true,  bounds: southEastMdw },
          { kind: 'goat', coat: '#f8fafc', spot: '#94a3b8', x: 416, y: 730, tx: 468, ty: 726, dir: 1,  speed: 12.8, phase: 5.1, pauseUntil: 0, graze: false, bounds: midEastMdw },
          { kind: 'goat', coat: '#fef9c3', spot: '#a16207', x: 432, y: 448, tx: 468, ty: 444, dir: 1,  speed: 12.2, phase: 1.7, pauseUntil: 0, graze: true,  bounds: eastPondMdw }
        ];
      })();

      // ================================================================
      // 4. AVATAR LOADING, GENDER & VIEWER EXTRACTION (Battle-Tested)
      // ================================================================
      var avatarCache = new Map();

      function sanitizeAvatarUrl(raw) {
        if (!raw || typeof raw !== 'string') return '';
        var s = raw.trim();
        if (!s || s === 'null' || s === 'undefined') return '';
        if (s.indexOf('//') === 0) s = 'https:' + s;
        if (!/^https?:\/\//i.test(s) && !/^data:image\//i.test(s)) return '';
        return s;
      }

      function pickAvatarFromObject(obj) {
        if (!obj || typeof obj !== 'object') return '';
        var keys = [
          'profilePic', 'profilePictureUrl', 'userAvatar', 'profilePicUrl',
          'avatarUrl', 'avatar', 'avatarLarger', 'avatarMedium', 'avatarThumb',
          'photo', 'picture', 'avatar_url', 'profile_pic'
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
          u.nickname || u.uniqueId || u.username || u.name || 'Warga'
        ).trim();
        return name || 'Warga';
      }

      function extractUid(data, fallbackName) {
        var u = (data && (data.user || data.userDetails || data.extendedUser)) || {};
        var uid = String(
          (data && (data.userId || data.uniqueId || data.username)) ||
          u.userId || u.uniqueId || u.username || fallbackName || 'warga'
        ).trim().toLowerCase();
        return uid || 'warga';
      }

      function extractAvatar(data) {
        if (!data || typeof data !== 'object') return '';
        var direct = pickAvatarFromObject(data);
        if (direct) return direct;
        var nested = ['user', 'userDetails', 'extendedUser', 'data', 'payload'];
        for (var i = 0; i < nested.length; i++) {
          var hit = pickAvatarFromObject(data[nested[i]]);
          if (hit) return hit;
        }
        return '';
      }

      function getCachedAvatarImg(url) {
        if (!url) return null;
        var entry = avatarCache.get(url);
        if (entry) return entry.loaded ? entry.img : null;
        var img = new Image();
        img.referrerPolicy = 'no-referrer';
        var record = { img: img, loaded: false, failed: false };
        avatarCache.set(url, record);
        img.onload = function () { record.loaded = true; };
        img.onerror = function () { record.failed = true; };
        img.src = url;
        return null;
      }

      var FEMALE_HINTS = ['siti','aisyah','fatimah','putri','dewi','sari','rina','rani','fitri','nabila','zahra','nadia','indah','intan','maya','ayu','bunga','cinta','dina','dinda','hana','linda','lisa','mega','nina','nurul','rahma','ratna','santi','sinta','siska','sri','tiara','wulan','mbak','bu ','ibu ','bunda','teh ','neng','cewek','girl','queen','angel','cantik','amel','citra','dian','gita','karina','melati','mawar','salma'];
      function guessGender(name) {
        var low = String(name || '').toLowerCase();
        for (var i = 0; i < FEMALE_HINTS.length; i++) {
          if (low.indexOf(FEMALE_HINTS[i]) !== -1) return 'female';
        }
        return 'male';
      }

      var OUTFIT_COLORS_M = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#0891b2', '#dc2626', '#4f46e5'];
      var OUTFIT_COLORS_F = ['#ec4899', '#f43f5e', '#a855f7', '#14b8a6', '#f59e0b', '#0ea5e9', '#e11d48'];
      var SKIN_TONES = ['#f5cba7', '#e8be9e', '#d6a37a', '#f0c4a0'];

      function hashString(str) {
        var h = 2166136261;
        for (var i = 0; i < str.length; i++) {
          h ^= str.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        return Math.abs(h);
      }

      // ================================================================
      // 5. VILLAGER AI & VILLAGE POPULATION
      // ================================================================
      function findVillager(uid) {
        for (var i = 0; i < state.villagers.length; i++) {
          if (state.villagers[i].uid === uid) return state.villagers[i];
        }
        return null;
      }

      var BIKE_COLORS = ['#dc2626', '#2563eb', '#16a34a', '#d97706', '#0891b2', '#7c3aed'];
      var MOTOR_COLORS = ['#0284c7', '#dc2626', '#16a34a', '#7c3aed', '#f59e0b', '#0f766e'];
      var BECAK_COLORS = ['#dc2626', '#0284c7', '#15803d', '#d97706', '#9333ea'];

      function isBikeCommand(text) {
        return /\b(sepeda|sepedaan|gowes|onthel|ontel|bike|bersepeda)\b/i.test(String(text || ''));
      }
      function isMotorCommand(text) {
        return /\b(motor|vespa|ojek|matic|balap|ngebut|scooter)\b/i.test(String(text || ''));
      }
      function isBecakCommand(text) {
        return /\b(becak|narik|penarik|ngayuh)\b/i.test(String(text || ''));
      }
      function isMushollaCommand(text) {
        return /\b(musholla|mushola|musolla|musola|masjid|berlindung)\b/i.test(String(text || ''));
      }

      // Musholla Building Sanctuary Geometry (center x=254, y=518; interior walls x=218..290, y=508..542)
      var MUSHOLLA_POS = { cx: 254, cy: 518, doorX: 254, doorY: 544, insideY: 526 };

      function findNearestNodeKey(x, y) {
        var bestKey = 'mushola_yard';
        var bestD = Infinity;
        var keys = Object.keys(NODES);
        for (var i = 0; i < keys.length; i++) {
          var n = NODES[keys[i]];
          var d = Math.hypot(n.x - x, n.y - y);
          if (d < bestD) { bestD = d; bestKey = keys[i]; }
        }
        return bestKey;
      }

      function isVillagerInMusholla(v, nowMs) {
        return !!(v && v.inMusholla && nowMs < (v.mushollaUntilMs || 0));
      }

      function hasAnyVillagerInMusholla(nowMs) {
        for (var i = 0; i < state.villagers.length; i++) {
          if (isVillagerInMusholla(state.villagers[i], nowMs)) return true;
        }
        return false;
      }

      function pickCowWanderPoint() {
        // Walkable village areas south of the river, staying clear of Musholla interior
        for (var attempt = 0; attempt < 18; attempt++) {
          var wx = 44 + Math.random() * (WORLD_W - 88);
          var wy = 304 + Math.random() * 548;
          if (Math.hypot(wx - MUSHOLLA_POS.cx, wy - MUSHOLLA_POS.insideY) < 92) continue;
          return { x: wx, y: wy };
        }
        return { x: 430, y: 740 };
      }

      function pickFarPointFromMusholla(x, y, allowNorth) {
        var dx = x - MUSHOLLA_POS.cx;
        var dy = y - MUSHOLLA_POS.insideY;
        var dist = Math.hypot(dx, dy);
        if (dist < 4) {
          var a = Math.random() * Math.PI * 2;
          dx = Math.cos(a);
          dy = Math.sin(a);
          dist = 1;
        }
        var minY = allowNorth ? 168 : 306;
        var fx = Math.max(44, Math.min(WORLD_W - 44, MUSHOLLA_POS.cx + (dx / dist) * 215));
        var fy = Math.max(minY, Math.min(846, MUSHOLLA_POS.insideY + (dy / dist) * 215));
        if (Math.hypot(fx - MUSHOLLA_POS.cx, fy - MUSHOLLA_POS.insideY) < 155) {
          var corners = allowNorth
            ? [[74, 200], [468, 205], [76, 822], [466, 816]]
            : [[74, 336], [468, 344], [76, 822], [466, 816]];
          var best = corners[0], bestD = -1;
          for (var c = 0; c < corners.length; c++) {
            var cd = Math.hypot(corners[c][0] - x, corners[c][1] - y);
            if (cd > bestD) { bestD = cd; best = corners[c]; }
          }
          fx = best[0] + (Math.random() - 0.5) * 24;
          fy = best[1] + (Math.random() - 0.5) * 24;
        }
        return { x: fx, y: fy };
      }

      function repelThreatsFromMusholla(nowMs, shelteredUid) {
        var repelledAny = false;
        for (var k = 0; k < state.kuntilanaks.length; k++) {
          var kt = state.kuntilanaks[k];
          if (kt.hp <= 0) continue;
          var distM = Math.hypot(kt.x - MUSHOLLA_POS.cx, kt.y - MUSHOLLA_POS.insideY);
          if ((shelteredUid && kt.targetUid === shelteredUid) || distM < 165) {
            kt.targetUid = '';
            var fpG = pickFarPointFromMusholla(kt.x, kt.y, true);
            kt.fleeX = fpG.x;
            kt.fleeY = fpG.y;
            kt.fleeUntilMs = Math.max(kt.fleeUntilMs || 0, nowMs + 4200);
            kt.whisperText = 'Panas! Menjauh dari Musholla! 👻💨';
            kt.whisperUntilMs = nowMs + 3200;
            spawnParticles(kt.x, kt.y - 26, '💨', 3);
            repelledAny = true;
          }
        }
        for (var r = 0; r < state.runaways.length; r++) {
          var ra = state.runaways[r];
          if (ra.hp <= 0) continue;
          var distR = Math.hypot(ra.x - MUSHOLLA_POS.cx, ra.y - MUSHOLLA_POS.insideY);
          if ((shelteredUid && ra.targetUid === shelteredUid) || distR < 165) {
            ra.targetUid = '';
            var fpR = pickFarPointFromMusholla(ra.x, ra.y, false);
            ra.fleeX = fpR.x;
            ra.fleeY = fpR.y;
            ra.fleeUntilMs = Math.max(ra.fleeUntilMs || 0, nowMs + 4000);
            spawnParticles(ra.x, ra.y - 16, '💨', 3);
            repelledAny = true;
          }
        }
        return repelledAny;
      }

      function sendVillagerToMusholla(v, nowMs) {
        if (!v) return;
        var shelterSec = Math.max(5, state.mushollaShelterSec || 10);
        if (isVillagerInMusholla(v, nowMs)) {
          v.mushollaUntilMs = nowMs + shelterSec * 1000;
          repelThreatsFromMusholla(nowMs, v.uid);
          spawnParticles(MUSHOLLA_POS.cx, MUSHOLLA_POS.cy, '✨', 4);
          showCloudBubble(v, '🕌 Tetap aman di dalam Musholla (' + shelterSec + ' dtk)! ✨', 3800);
          return;
        }
        detachFromBoat(v);
        detachBecakPair(v);
        v.onBike = false;
        v.vehicleType = '';
        v.rushingMusholla = true;
        v.inMusholla = false;
        v.fishState = 'idle';
        v.targetActivity = ACTIVITIES[1];

        var startNode = findNearestNodeKey(v.x, v.y);
        v.currentNode = startNode;
        var pathNodes = findShortestPath(startNode, 'mushola_yard');
        v.path = [];
        for (var i = 1; i < pathNodes.length; i++) {
          var pn = NODES[pathNodes[i]];
          v.path.push({ node: pathNodes[i], x: pn.x, y: pn.y });
        }
        // Step up to the front yard if not already right there, then straight THROUGH the arched door into Musholla interior!
        if (Math.hypot(v.x - NODES.mushola_yard.x, v.y - NODES.mushola_yard.y) > 26 && v.path.length === 0) {
          v.path.push({ node: 'mushola_yard', x: NODES.mushola_yard.x, y: NODES.mushola_yard.y });
        }
        // Compute a neat interior standing spot inside the Musholla walls (x: 230..278, y: 522..534)
        var insideCount = 0;
        for (var j = 0; j < state.villagers.length; j++) {
          if (state.villagers[j].inMusholla || state.villagers[j].rushingMusholla) insideCount++;
        }
        var slotOffsets = [0, -16, 16, -24, 24, -8, 8];
        var ox = slotOffsets[(insideCount - 1) % slotOffsets.length] || 0;
        var oy = ((insideCount - 1) % 2) * 5;
        v.mushollaSlotX = MUSHOLLA_POS.cx + ox;
        v.mushollaSlotY = MUSHOLLA_POS.insideY + oy;

        v.path.push({ node: 'mushola_yard', x: MUSHOLLA_POS.doorX, y: MUSHOLLA_POS.doorY });
        v.path.push({ node: 'mushola_yard', x: v.mushollaSlotX, y: v.mushollaSlotY, enterMusholla: true });
        v.state = 'walking';
        showCloudBubble(v, '🏃 Cepat berlindung masuk ke dalam Musholla! 🕌', 3600);
        spawnParticles(v.x, v.y - 16, '🕌', 2);
      }

      function pickDestinationFromComment(text) {
        var t = String(text || '').toLowerCase();
        if (/\b(kapal|perahu|dermaga|berlayar|sampan|naik kapal)\b/.test(t)) return ACTIVITIES[15];
        if (/\b(kuburan|makam|tpu|ziarah|nisan)\b/.test(t)) return ACTIVITIES[16];
        if (/\b(koperasi|kopdes|merah putih|kdmp|sembako|belanja)\b/.test(t)) return ACTIVITIES[12];
        if (/\b(warung|kopi|ngopi|jajan|gorengan|teh|mie)\b/.test(t)) return ACTIVITIES[10];
        if (/\b(ronda|pos ronda|siskamling|gardu|kentongan|jaga)\b/.test(t)) return ACTIVITIES[14];
        if (/\b(beringin|alun|tengah|nongkrong|ngobrol)\b/.test(t)) return ACTIVITIES[6];
        if (/\b(kandang|ternak|sapi|kambing|beternak|domba)\b/.test(t)) return ACTIVITIES[13];
        if (/\b(sawah|padi|panen|tani|bertani|cangkul)\b/.test(t)) return ACTIVITIES[2];
        if (/\b(saung|gubuk)\b/.test(t)) return ACTIVITIES[3];
        if (/\b(mushola|musola|masjid|sholat|solat|ngaji|mengaji|doa|adzan)\b/.test(t)) return ACTIVITIES[1];
        if (/\b(sekolah|belajar|guru|kelas|sd|baca)\b/.test(t)) return ACTIVITIES[0];
        if (/\b(kolam|ikan|mancing|memancing|koi|strike)\b/.test(t)) return ACTIVITIES[4];
        if (/\b(sungai|kali|jembatan|air)\b/.test(t)) return ACTIVITIES[5];
        if (/\b(rumah|pulang)\b/.test(t)) {
          var homes = [ACTIVITIES[7], ACTIVITIES[8], ACTIVITIES[9], ACTIVITIES[11]];
          return homes[Math.floor(Math.random() * homes.length)];
        }
        return null;
      }

      function detachBecakPair(v) {
        if (!v) return;
        if (v.passengerUid) {
          var pax = findVillager(v.passengerUid);
          if (pax) {
            pax.driverUid = '';
            if (pax.vehicleType === 'becak_passenger') pax.vehicleType = '';
            pax.x = Math.max(28, Math.min(WORLD_W - 28, v.x + 12));
            pax.y = Math.max(138, Math.min(WORLD_H - 36, v.y + 4));
            pax.currentNode = v.currentNode;
            pax.state = 'idle';
            pax.path = [];
            pax.idleUntilMs = Date.now() + 2500 + Math.random() * 2500;
          }
          v.passengerUid = '';
        }
        if (v.driverUid) {
          var drv = findVillager(v.driverUid);
          if (drv && drv.passengerUid === v.uid) drv.passengerUid = '';
          v.driverUid = '';
        }
        if (v.vehicleType === 'becak_driver' || v.vehicleType === 'becak_passenger') {
          v.vehicleType = '';
        }
      }

      function detachFromBoat(v) {
        if (!v || !v.onBoat) return;
        v.onBoat = false;
        var idx = state.boat.passengers.indexOf(v.uid);
        if (idx >= 0) state.boat.passengers.splice(idx, 1);
      }

      function pairBecakRide(driver, passenger, forcedDest) {
        if (!driver) return;
        detachFromBoat(driver);
        detachBecakPair(driver);
        if (passenger && passenger.uid !== driver.uid) {
          detachFromBoat(passenger);
          detachBecakPair(passenger);
          driver.passengerUid = passenger.uid;
          passenger.driverUid = driver.uid;
          passenger.vehicleType = 'becak_passenger';
          passenger.onBike = false;
          passenger.path = [];
          passenger.state = 'riding_becak';
          passenger.x = driver.x;
          passenger.y = driver.y;
          passenger.currentNode = driver.currentNode;
        }
        assignNewActivity(driver, forcedDest || null, { forceVehicle: 'becak_driver', keepPassenger: true });
      }

      function findAvailableBecakPassenger(driver) {
        var best = null;
        var bestDist = 180;
        for (var i = 0; i < state.villagers.length; i++) {
          var cand = state.villagers[i];
          if (cand.uid === driver.uid || cand.onBoat || cand.inMusholla || cand.rushingMusholla) continue;
          if (cand.vehicleType === 'becak_driver' || cand.vehicleType === 'becak_passenger') continue;
          if (cand.activity && cand.activity.id === 'kolam' && cand.state === 'idle') continue;
          var d = Math.hypot(cand.x - driver.x, cand.y - driver.y);
          if (d < bestDist) {
            bestDist = d;
            best = cand;
          }
        }
        if (!best) {
          for (var j = 0; j < state.villagers.length; j++) {
            var c2 = state.villagers[j];
            if (c2.uid !== driver.uid && !c2.onBoat && !c2.inMusholla && !c2.rushingMusholla && !c2.vehicleType) {
              best = c2;
              break;
            }
          }
        }
        return best;
      }

      function assignNewActivity(v, forcedActivity, opts) {
        var options = opts || {};
        if (!options.keepPassenger) {
          detachBecakPair(v);
        }
        if (v.onBoat) detachFromBoat(v);
        v.inMusholla = false;
        v.rushingMusholla = false;
        v.mushollaUntilMs = 0;

        var act = forcedActivity || ACTIVITIES[Math.floor(Math.random() * ACTIVITIES.length)];
        var wantsVeh = options.forceVehicle || (options.forceBike === true ? 'bike' : '');
        if ((wantsVeh || options.forceBike) && act.node === v.currentNode) {
          var farChoices = ACTIVITIES.filter(function (a) { return a.node !== v.currentNode && a.id !== 'dermaga'; });
          act = farChoices[Math.floor(Math.random() * farChoices.length)] || act;
        }
        var pathNodes = findShortestPath(v.currentNode, act.node);
        v.path = [];
        for (var i = 1; i < pathNodes.length; i++) {
          var n = NODES[pathNodes[i]];
          v.path.push({
            node: pathNodes[i],
            x: n.x + (Math.random() - 0.5) * 3,
            y: n.y + (Math.random() - 0.5) * 3
          });
        }
        var endNode = NODES[act.node];
        var angle = Math.random() * Math.PI * 2;
        var dist = Math.random() * act.spread;
        v.path.push({
          node: act.node,
          x: Math.max(28, Math.min(WORLD_W - 28, endNode.x + act.ox + Math.cos(angle) * dist)),
          y: Math.max(138, Math.min(WORLD_H - 36, endNode.y + act.oy + Math.sin(angle) * dist * 0.65))
        });
        v.targetActivity = act;
        v.state = 'walking';
        v.fishState = 'idle';

        if (wantsVeh === 'becak_driver') {
          v.vehicleType = 'becak_driver';
          v.onBike = true;
          if (!v.passengerUid && !options.noAutoPassenger) {
            var autoPax = findAvailableBecakPassenger(v);
            if (autoPax) {
              v.passengerUid = autoPax.uid;
              autoPax.driverUid = v.uid;
              autoPax.vehicleType = 'becak_passenger';
              autoPax.onBike = false;
              autoPax.path = [];
              autoPax.state = 'riding_becak';
              autoPax.x = v.x;
              autoPax.y = v.y;
            }
          }
        } else if (wantsVeh === 'motor') {
          v.vehicleType = 'motor';
          v.onBike = true;
        } else if (wantsVeh === 'bike' || options.forceBike === true) {
          v.vehicleType = 'bike';
          v.onBike = true;
        } else if (options.forceBike === false || options.forceVehicle === 'walk') {
          v.vehicleType = '';
          v.onBike = false;
        } else if (v.path.length >= 2 && act.id !== 'dermaga' && act.id !== 'kuburan') {
          var roll = Math.random();
          if (roll < 0.14) {
            v.vehicleType = 'motor';
            v.onBike = true;
          } else if (roll < 0.25) {
            v.vehicleType = 'becak_driver';
            v.onBike = true;
            if (Math.random() < 0.65) {
              var rndPax = findAvailableBecakPassenger(v);
              if (rndPax) {
                v.passengerUid = rndPax.uid;
                rndPax.driverUid = v.uid;
                rndPax.vehicleType = 'becak_passenger';
                rndPax.onBike = false;
                rndPax.path = [];
                rndPax.state = 'riding_becak';
                rndPax.x = v.x;
                rndPax.y = v.y;
              }
            }
          } else if (roll < 0.44) {
            v.vehicleType = 'bike';
            v.onBike = true;
          } else {
            v.vehicleType = '';
            v.onBike = false;
          }
        } else {
          v.vehicleType = '';
          v.onBike = false;
        }
      }

      function spawnOrUpdateVillager(data, opts) {
        var options = opts || {};
        var name = extractName(data);
        var uid = extractUid(data, name);
        var avatarUrl = extractAvatar(data);

        if (!options.isDemo) {
          state.hasLiveViewer = true;
          for (var d = state.villagers.length - 1; d >= 0; d--) {
            if (state.villagers[d].isDemo && state.villagers.length >= 6) {
              detachFromBoat(state.villagers[d]);
              detachBecakPair(state.villagers[d]);
              state.villagers.splice(d, 1);
              break;
            }
          }
        }

        var existing = findVillager(uid);
        if (existing) {
          existing.name = name;
          if (avatarUrl) {
            existing.avatarUrl = avatarUrl;
            getCachedAvatarImg(avatarUrl);
          }
          existing.lastActiveMs = Date.now();
          if (options.isVip) existing.isVip = true;
          return existing;
        }

        // If this viewer previously died and had a gravestone in TPU Desa, revive them cleanly!
        var wasRevived = false;
        var lowName = String(name || '').trim().toLowerCase();
        for (var g = state.graves.length - 1; g >= 0; g--) {
          var gr = state.graves[g];
          var sameUid = (gr.uid && gr.uid === uid);
          var sameName = (lowName && gr.name && String(gr.name).trim().toLowerCase() === lowName);
          if (sameUid || sameName) {
            state.graves.splice(g, 1);
            wasRevived = true;
          }
        }
        if (wasRevived) {
          // Re-pack remaining grave slot coordinates neatly
          for (var rg = 0; rg < state.graves.length; rg++) {
            var sl = getGraveSlotPos(rg);
            state.graves[rg].x = sl.x;
            state.graves[rg].y = sl.y;
          }
        }

        // Cap villager count (evict oldest non-VIP demo or oldest idle villager)
        if (state.villagers.length >= state.maxVillagers) {
          var evictIdx = state.villagers.findIndex(function (x) { return x.isDemo; });
          if (evictIdx < 0) {
            var oldestTime = Infinity;
            for (var k = 0; k < state.villagers.length; k++) {
              if (!state.villagers[k].isVip && state.villagers[k].lastActiveMs < oldestTime) {
                oldestTime = state.villagers[k].lastActiveMs;
                evictIdx = k;
              }
            }
          }
          if (evictIdx < 0) evictIdx = 0;
          detachFromBoat(state.villagers[evictIdx]);
          detachBecakPair(state.villagers[evictIdx]);
          state.villagers.splice(evictIdx, 1);
        }

        var h = hashString(uid + name);
        var gender = guessGender(name);
        var spawnKeys = ['mid_top', 'w_beringin', 'mushola_yard', 'e_south', 'w_south', 'n_mid'];
        var startKey = spawnKeys[h % spawnKeys.length];
        var startPos = NODES[startKey];
        if (avatarUrl) getCachedAvatarImg(avatarUrl);

        var palette = gender === 'female' ? OUTFIT_COLORS_F : OUTFIT_COLORS_M;
        var initialPoints = state.combatRules.startPoints || 100;
        var villager = {
          uid: uid,
          name: name,
          avatarUrl: avatarUrl,
          gender: gender,
          shirtColor: palette[h % palette.length],
          pantsColor: gender === 'female' ? '#1e293b' : '#334155',
          skinTone: SKIN_TONES[h % SKIN_TONES.length],
          badgeBg: palette[(h + 2) % palette.length],
          x: startPos.x + (Math.random() - 0.5) * 6,
          y: startPos.y + (Math.random() - 0.5) * 6,
          currentNode: startKey,
          path: [],
          state: 'idle',
          activity: ACTIVITIES[6],
          targetActivity: null,
          idleUntilMs: Date.now() + 900 + Math.random() * 1400,
          walkSpeed: 28 + (h % 14),
          walkPhase: Math.random() * Math.PI * 2,
          facing: 1,
          dir4: 'down',
          moveX: 0,
          moveY: 1,
          onBike: false,
          vehicleType: '',            // '' | 'bike' | 'motor' | 'becak_driver' | 'becak_passenger'
          bikeColor: BIKE_COLORS[h % BIKE_COLORS.length],
          motorColor: MOTOR_COLORS[h % MOTOR_COLORS.length],
          becakColor: BECAK_COLORS[h % BECAK_COLORS.length],
          passengerUid: '',
          driverUid: '',
          onBoat: false,
          wheelAngle: Math.random() * Math.PI * 2,
          bikeDustTimer: 0,
          specialVehicle: '',          // '' | 'golden_bike' | 'vespa' | 'becak'
          specialVehicleUntilMs: 0,
          fishState: 'idle',
          fishTimer: 0,
          caughtFishColor: '#f97316',
          caughtFishName: 'Ikan Koi',
          caughtAnimT: 0,
          jumpOffset: 0,
          jumpVel: 0,
          isVip: !!options.isVip,
          isFollower: !!options.isFollower,
          isDemo: !!options.isDemo,
          points: initialPoints,
          defendUntilMs: wasRevived ? (Date.now() + 3000) : 0,
          shooterUntilMs: 0,
          hurtFlashUntilMs: 0,
          nextAutoShotMs: 0,
          inMusholla: false,
          rushingMusholla: false,
          mushollaUntilMs: 0,
          mushollaSlotX: MUSHOLLA_POS.cx,
          mushollaSlotY: MUSHOLLA_POS.insideY,
          wasRevived: wasRevived,
          fishCount: 0,
          farmCount: 0,
          rondaCount: 0,
          kopdesCount: 0,
          heroBadge: '',
          traktirUntilMs: 0,
          lastActiveMs: Date.now(),
          spawnAnimMs: Date.now(),
          bubbleText: '',
          bubbleCreatedMs: 0,
          bubbleExpiresMs: 0
        };

        state.villagers.push(villager);
        assignNewActivity(villager, null);
        updateHudCount();
        updateInteractiveHud(Date.now(), true);
        return villager;
      }

      function showCloudBubble(villager, text, durationMs) {
        if (!villager || !text) return;
        var clean = String(text).replace(/\s+/g, ' ').trim();
        if (!clean) return;
        if (clean.length > 76) clean = clean.slice(0, 75) + '…';
        var now = Date.now();
        villager.bubbleText = clean;
        villager.bubbleCreatedMs = now;
        villager.bubbleExpiresMs = now + (durationMs || state.bubbleSec * 1000);
        villager.lastActiveMs = now;
        villager.jumpVel = -95;
      }

      function spawnParticles(x, y, emoji, count) {
        for (var i = 0; i < count; i++) {
          state.particles.push({
            x: x + (Math.random() - 0.5) * 26,
            y: y - 16 + (Math.random() - 0.5) * 12,
            vx: (Math.random() - 0.5) * 32,
            vy: -36 - Math.random() * 38,
            emoji: emoji,
            life: 1.0,
            decay: 0.55 + Math.random() * 0.35,
            size: 12 + Math.random() * 6
          });
        }
      }

      function spawnDamageText(x, y, text, color) {
        state.damageTexts.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y,
          vy: -34,
          text: String(text || ''),
          color: color || '#fef08a',
          life: 1.0,
          decay: 0.85
        });
      }

      function spawnExplosion(x, y, maxR, color) {
        state.explosions.push({
          x: x,
          y: y,
          r: 6,
          maxR: maxR || 36,
          color: color || '#fb923c',
          life: 1.0,
          decay: 2.1
        });
      }

      function speakVillageBannerToOverlayTts(rawText, priority) {
        if (!rawText) return;
        try {
          var bridge = window.AndroidTts;
          if (!bridge || typeof bridge.speakVillageNotif !== 'function') return;
          var spoken = String(rawText)
            .replace(/[\uD83C-\uDBFF][\uDC00-\uDFFF]/g, ' ')
            .replace(/[\u2600-\u27BF\uFE0F\u200D]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          if (!spoken) return;
          bridge.speakVillageNotif(spoken, !!priority);
        } catch (err) {}
      }

      function showVillageBanner(text, opts) {
        var el = document.getElementById('villageBanner');
        if (!el) return;
        el.textContent = text;
        el.classList.add('show');
        clearTimeout(state.bannerTimer);
        state.bannerTimer = setTimeout(function () {
          el.classList.remove('show');
        }, 3800);
        if (!opts || !opts.silent) {
          var spokenText = (opts && opts.speech) ? opts.speech : text;
          speakVillageBannerToOverlayTts(spokenText, !!(opts && opts.priority));
        }
      }

      function updateHudCount() {
        var el = document.getElementById('villagerCountPill');
        if (el) {
          var gTxt = state.graves.length > 0 ? (' • 🪦 ' + state.graves.length) : '';
          el.textContent = '👥 ' + state.villagers.length + ' Warga' + gTxt;
        }
      }

      function seedDemoVillagers() {
        if (!state.demoEnabled || state.villagers.length > 0) return;
        var demos = [
          { uniqueId: 'demo_budi',  nickname: 'Kang Budi',    comment: 'Tarik becak keliling desa dulu! 🛺', veh: 'becak_driver' },
          { uniqueId: 'demo_siti',  nickname: 'Teh Siti',     comment: 'Naik becak santai ke Kopdes Merah Putih! 🏛️', veh: 'becak_passenger' },
          { uniqueId: 'demo_andi',  nickname: 'Mas Andi',     comment: 'Mancing di kolam ikan, semoga strike! 🎣', instantFish: true },
          { uniqueId: 'demo_putri', nickname: 'Putri Ayu',    comment: 'Naik kapal di Dermaga Sungai yuk! ⛵', destIdx: 15 },
          { uniqueId: 'demo_dika',  nickname: 'Dika Pratama', comment: 'Keliling desa naik motor matic! 🛵', veh: 'motor' },
          { uniqueId: 'demo_rani',  nickname: 'Rani Lestari', comment: 'Gowes sepeda ke sawah lihat padi 🌾🚲', veh: 'bike' }
        ];
        var spawned = [];
        demos.forEach(function (d) {
          spawned.push(spawnOrUpdateVillager(d, { isDemo: true }));
        });
        // Pair Kang Budi (driver) + Teh Siti (passenger) on a Becak right away!
        if (spawned[0] && spawned[1]) {
          pairBecakRide(spawned[0], spawned[1], ACTIVITIES[12]);
          showCloudBubble(spawned[0], demos[0].comment, 6500);
        }
        // Place Mas Andi fishing at Kolam Ikan
        if (spawned[2]) {
          var mv = spawned[2];
          mv.x = NODES.pond_pier.x + 4;
          mv.y = NODES.pond_pier.y;
          mv.currentNode = 'pond_pier';
          mv.path = [];
          mv.state = 'idle';
          mv.onBike = false;
          mv.vehicleType = '';
          mv.activity = ACTIVITIES[4];
          mv.targetActivity = ACTIVITIES[4];
          mv.fishState = 'casting';
          mv.fishTimer = 1.6;
          mv.idleUntilMs = Date.now() + 22000;
          showCloudBubble(mv, demos[2].comment, 6500);
        }
        // Send Putri Ayu to Dermaga Sungai to board the wooden boat!
        if (spawned[3]) {
          assignNewActivity(spawned[3], ACTIVITIES[15], { forceVehicle: 'walk' });
          showCloudBubble(spawned[3], demos[3].comment, 6500);
        }
        // Dika rides a realistic 4-directional Motor!
        if (spawned[4]) {
          assignNewActivity(spawned[4], ACTIVITIES[10], { forceVehicle: 'motor' });
        }
        // Rani rides a bicycle to Sawah!
        if (spawned[5]) {
          assignNewActivity(spawned[5], ACTIVITIES[2], { forceVehicle: 'bike' });
        }
      }

      // ================================================================
      // 5B. INTERACTIVE MODES, SURVIVAL COMBAT, WEAPONS & LEADERBOARD
      // ================================================================
      var DESA_LEVEL_NAMES = ['Desa Asri', 'Desa Maju', 'Desa Mandiri', 'Desa Makmur', 'Desa Nusantara Emas'];
      var COOPERATIVE_MISSIONS = [
        { id: 'panen',    title: '🌾 Gotong Royong Panen Padi',    target: 12, hint: 'Ketik sawah / Tap Like!' },
        { id: 'mancing',  title: '🎣 Panen Ikan Kolam Desa',       target: 6,  hint: 'Ketik mancing / kolam!' },
        { id: 'ronda',    title: '🏮 Siskamling Jaga Desa',        target: 8,  hint: 'Ketik ronda / jaga!' },
        { id: 'koperasi', title: '🏛️ Ramaikan Kopdes Merah Putih', target: 10, hint: 'Ketik koperasi / belanja!' }
      ];

      function getCurrentMission() {
        return COOPERATIVE_MISSIONS[state.missionIdx % COOPERATIVE_MISSIONS.length];
      }

      function getDesaLevelTitle() {
        var idx = Math.min(DESA_LEVEL_NAMES.length - 1, Math.max(0, state.desaLevel - 1));
        return DESA_LEVEL_NAMES[idx];
      }

      function getVillagerTitleBadge(v) {
        if (!v) return '';
        if (state.ketuaRtUid && v.uid === state.ketuaRtUid) return '👑';
        if (state.kadesUid && v.uid === state.kadesUid) return '👑';
        if (v.heroBadge === 'fishing_champ') return '🏆';
        if (v.heroBadge === 'ronda_hero') return '🛡️';
        if (v.fishCount >= 3) return '🎣';
        if (v.farmCount >= 3) return '🌾';
        if (v.rondaCount >= 3) return '🏮';
        if (v.kopdesCount >= 3) return '🏛️';
        if (v.isVip) return '👑';
        if (v.isFollower) return '⭐';
        return '';
      }

      function awardVillagerPoints(v, pts, cat) {
        if (!v) return;
        v.points = Math.max(0, (v.points || 0) + (pts || 0));
        if (cat === 'fish') v.fishCount = (v.fishCount || 0) + 1;
        else if (cat === 'farm') v.farmCount = (v.farmCount || 0) + 1;
        else if (cat === 'ronda') v.rondaCount = (v.rondaCount || 0) + 1;
        else if (cat === 'koperasi') v.kopdesCount = (v.kopdesCount || 0) + 1;
        updateInteractiveHud(Date.now(), true);
      }

      // ---- SURVIVAL DEATH -> KUBURAN WARGA (TPU DESA) ----
      function killVillager(v, cause) {
        if (!v) return;
        v.inMusholla = false;
        v.rushingMusholla = false;
        v.mushollaUntilMs = 0;
        detachFromBoat(v);
        detachBecakPair(v);
        var idx = state.villagers.indexOf(v);
        if (idx >= 0) state.villagers.splice(idx, 1);

        // Keep max 20 visible gravestones in TPU Desa (recycle oldest if full)
        if (state.graves.length >= 20) {
          state.graves.shift();
          for (var i = 0; i < state.graves.length; i++) {
            var sl = getGraveSlotPos(i);
            state.graves[i].x = sl.x;
            state.graves[i].y = sl.y;
          }
        }
        var slot = getGraveSlotPos(state.graves.length);
        state.graves.push({
          uid: v.uid,
          name: v.name,
          avatarUrl: v.avatarUrl,
          cause: cause || 'Serangan',
          x: slot.x,
          y: slot.y,
          diedAtMs: Date.now()
        });
        spawnParticles(v.x, v.y - 16, '💀', 4);
        spawnParticles(slot.x, slot.y - 14, '🪦', 3);
        var causeText = cause || 'Serangan';
        showVillageBanner(
          '🪦 Innalillahi! ' + v.name + ' gugur (' + causeText + ') & dimakamkan di Kuburan Warga!',
          {
            priority: true,
            speech: 'Innalillahi! ' + v.name + ' gugur karena ' + causeText + ' dan dimakamkan di Kuburan Warga.'
          }
        );
        updateHudCount();
        updateInteractiveHud(Date.now(), true);
      }

      function damageVillager(v, dmg, cause, attackerX, attackerY) {
        if (!v || !state.combatEnabled || v.onBoat) return false;
        var nowMs = Date.now();
        // Villagers sheltering inside Musholla are 100% protected!
        if (isVillagerInMusholla(v, nowMs)) return false;
        var isDefending = nowMs < (v.defendUntilMs || 0);
        if (isDefending) {
          spawnDamageText(v.x, v.y - 44, '🛡️ TANGKIS!', '#38bdf8');
          spawnParticles(v.x, v.y - 22, '🛡️', 2);
          v.jumpVel = -65;
          return false;
        }
        // Nearby donated guardian livestock can intercept and shield the villager from harm!
        var protectOwnerOnly = (state.giftRules.guardianProtectMode === 'owner');
        for (var gi = 0; gi < state.livestock.length; gi++) {
          var guardAni = state.livestock[gi];
          if (!guardAni || !guardAni.isDonated) continue;
          if (protectOwnerOnly && (!guardAni.ownerUid || guardAni.ownerUid !== v.uid)) continue;
          if (nowMs < (guardAni.shieldCooldownMs || 0)) continue;
          if (Math.hypot(guardAni.x - v.x, guardAni.y - v.y) <= 62) {
            guardAni.shieldCooldownMs = nowMs + 1800;
            guardAni.strikeAnimUntilMs = nowMs + 560;
            guardAni.guarding = true;
            if (typeof attackerX === 'number' && typeof attackerY === 'number') {
              updateLivestockDir4(guardAni, attackerX - guardAni.x, attackerY - guardAni.y);
            }
            spawnDamageText(v.x, v.y - 44, '🛡️ DILINDUNGI TERNAK!', '#34d399');
            spawnParticles(guardAni.x, guardAni.y - 16, '🛡️', 3);
            spawnParticles(v.x, v.y - 20, '✨', 2);
            v.jumpVel = -55;
            var nearTh = findNearestThreat(v.x, v.y, nowMs);
            if (nearTh && Math.hypot(nearTh.x - v.x, nearTh.y - v.y) <= 84) {
              var gOwner = guardAni.ownerUid ? findVillager(guardAni.ownerUid) : null;
              var gCounterDmg = guardAni.kind === 'lion' ? 26 : (guardAni.kind === 'cow' ? 18 : 15);
              damageThreat(nearTh.ref, nearTh.type, gCounterDmg, gOwner, '#34d399');
              nearTh.ref.attackCooldownMs = Math.max(nearTh.ref.attackCooldownMs || 0, nowMs + 1250);
            }
            return false;
          }
        }
        var actualDmg = Math.max(1, Math.round(dmg));
        v.points = Math.max(0, (v.points || 0) - actualDmg);
        v.hurtFlashUntilMs = nowMs + 650;
        v.jumpVel = -105;
        // Small knockback away from attacker
        if (typeof attackerX === 'number' && typeof attackerY === 'number') {
          var kdx = v.x - attackerX, kdy = v.y - attackerY;
          var kd = Math.hypot(kdx, kdy) || 1;
          v.x = Math.max(28, Math.min(WORLD_W - 28, v.x + (kdx / kd) * 12));
          v.y = Math.max(138, Math.min(WORLD_H - 36, v.y + (kdy / kd) * 12));
        }
        spawnParticles(v.x, v.y - 20, '😱', 2);
        if (v.points <= 0) {
          killVillager(v, cause);
          return true;
        } else {
          var attackerName = 'Musuh';
          var lowCause = String(cause || '').toLowerCase();
          if (lowCause.indexOf('kuntilanak') !== -1) attackerName = 'Hantu Kuntilanak';
          else if (lowCause.indexOf('sapi') !== -1) attackerName = 'Sapi Kabur';
          else if (lowCause.indexOf('kambing') !== -1) attackerName = 'Sapi Kabur';
          showCloudBubble(v, 'Aduh, aku diserang oleh ' + attackerName + '! Tolong bantu tap tap layar! 😱', 3600);
          updateInteractiveHud(nowMs, true);
          return false;
        }
      }

      // ---- MULTI-THREAT SPAWNERS (KUNTILANAK & SAPI PUTIH CORAK HITAM KABUR) ----
      var threatIdSeq = 1;
      function spawnKuntilanak(nowMs, ignoreCap) {
        var cap = Math.max(1, state.combatRules.maxGhosts || 2);
        if (!ignoreCap && state.kuntilanaks.length >= cap) return null;
        if (state.kuntilanaks.length >= 6) return null;
        var ang = Math.random() * Math.PI * 2;
        var hp = state.combatRules.ghostHp || 120;
        var ghost = {
          id: 'ghost_' + (threatIdSeq++),
          kind: 'kuntilanak',
          x: 254 + Math.cos(ang) * (28 + Math.random() * 34),
          y: 376 + Math.sin(ang) * 20,
          facing: Math.random() < 0.5 ? 1 : -1,
          hp: hp,
          maxHp: hp,
          speed: 32 + Math.random() * 11,
          targetUid: '',
          attackCooldownMs: nowMs + 1400,
          hurtFlashUntilMs: 0,
          repelUntilMs: 0,
          fleeUntilMs: 0,
          fleeX: 90,
          fleeY: 200,
          whisperText: 'Hihihihi... 👻',
          whisperUntilMs: nowMs + 3400,
          nextWhisperMs: nowMs + 7500 + Math.random() * 4500,
          orbitPhase: Math.random() * Math.PI * 2
        };
        state.kuntilanaks.push(ghost);
        spawnParticles(ghost.x, ghost.y - 26, '👻', 4);
        updateInteractiveHud(nowMs, true);
        return ghost;
      }

      function spawnRunawayAnimal(kind, nowMs, ignoreCap) {
        var cap = Math.max(1, state.combatRules.maxRunaways || 2);
        if (!ignoreCap && state.runaways.length >= cap) return null;
        if (state.runaways.length >= 6) return null;
        var hp = state.combatRules.animalHp || 100;
        var wp = pickCowWanderPoint();
        var ra = {
          id: 'runaway_' + (threatIdSeq++),
          kind: 'cow',
          x: 342 + (Math.random() - 0.5) * 40,
          y: 785 + (Math.random() - 0.5) * 35,
          dir: -1,
          dir4: 'left',
          hp: hp,
          maxHp: hp,
          speed: 86,
          targetUid: '',
          attackCooldownMs: nowMs + 1200,
          hurtFlashUntilMs: 0,
          fleeUntilMs: 0,
          fleeX: 440,
          fleeY: 790,
          wanderX: wp.x,
          wanderY: wp.y,
          chargePhase: Math.random() * Math.PI * 2,
          coat: '#ffffff',
          spot: '#111827'
        };
        state.runaways.push(ra);
        spawnParticles(ra.x, ra.y - 16, '🐄', 4);
        showVillageBanner(
          '🐄 SAPI KABUR MENGAMUK! Tap-Tap / Gift buat lawan atau ketik "musholla" berlindung!',
          {
            priority: true,
            speech: 'Awas! Sapi kabur mengamuk di desa! Tap tap atau kirim gift untuk melawannya, atau ketik musholla untuk berlindung!'
          }
        );
        updateInteractiveHud(nowMs, true);
        return ra;
      }

      function getAllActiveThreats(nowMs) {
        var list = [];
        for (var i = 0; i < state.kuntilanaks.length; i++) {
          var kt = state.kuntilanaks[i];
          if (kt.hp > 0 && nowMs >= (kt.repelUntilMs || 0)) list.push({ ref: kt, type: 'kuntilanak', x: kt.x, y: kt.y - 26 });
        }
        for (var j = 0; j < state.runaways.length; j++) {
          var ra = state.runaways[j];
          if (ra.hp > 0) list.push({ ref: ra, type: 'runaway', x: ra.x, y: ra.y - 12 });
        }
        return list;
      }

      function findNearestThreat(x, y, nowMs) {
        var threats = getAllActiveThreats(nowMs);
        var best = null;
        var bestD = Infinity;
        for (var i = 0; i < threats.length; i++) {
          var d = Math.hypot(threats[i].x - x, threats[i].y - y);
          if (d < bestD) { bestD = d; best = threats[i]; }
        }
        return best;
      }

      function damageThreat(threatRef, threatType, dmg, attacker, hitColor) {
        if (!threatRef || threatRef.hp <= 0) return false;
        var nowMs = Date.now();
        var dealt = Math.max(1, Math.round(dmg));
        threatRef.hp = Math.max(0, threatRef.hp - dealt);
        threatRef.hurtFlashUntilMs = nowMs + 260;
        var ty = threatType === 'kuntilanak' ? (threatRef.y - 46) : (threatRef.y - 28);
        spawnDamageText(threatRef.x, ty, '-' + dealt, hitColor || '#fde047');

        if (threatRef.hp <= 0) {
          spawnExplosion(threatRef.x, threatRef.y - 18, 36, threatType === 'kuntilanak' ? '#a855f7' : '#fb923c');
          spawnParticles(threatRef.x, threatRef.y - 18, threatType === 'kuntilanak' ? '💨' : '✨', 5);
          if (threatType === 'kuntilanak') {
            var gi = state.kuntilanaks.indexOf(threatRef);
            if (gi >= 0) state.kuntilanaks.splice(gi, 1);
            if (attacker) {
              awardVillagerPoints(attacker, 35, 'ronda');
              showCloudBubble(attacker, '👻 Kuntilanak berhasil dikalahkan! +35 PT!', 5000);
            }
            var ghostSlayer = attacker ? attacker.name : 'Warga';
            showVillageBanner(
              '✨ ' + ghostSlayer + ' mengalahkan Hantu Kuntilanak! (+35 PT)',
              {
                priority: true,
                speech: 'Mantap! ' + ghostSlayer + ' berhasil mengalahkan Hantu Kuntilanak dan mendapat 35 poin!'
              }
            );
          } else {
            var ri = state.runaways.indexOf(threatRef);
            if (ri >= 0) state.runaways.splice(ri, 1);
            if (attacker) {
              awardVillagerPoints(attacker, 30, 'ronda');
              showCloudBubble(attacker, '🐄 Sapi kabur berhasil dilumpuhkan! +30 PT!', 5000);
            }
            var cowTamer = attacker ? attacker.name : 'Warga';
            showVillageBanner(
              '🎉 ' + cowTamer + ' menjinakkan Sapi Kabur! (+30 PT)',
              {
                priority: true,
                speech: 'Hebat! ' + cowTamer + ' berhasil menjinakkan Sapi Kabur dan mendapat 30 poin!'
              }
            );
          }
          updateInteractiveHud(nowMs, true);
          return true;
        }
        return false;
      }

      // ---- TIKTOK GIFT ICON CATALOG (Assets in img/tiktokgift/) & WEAPON MATCHER ----
      var DESA_GIFT_CATALOG = [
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

      function getGiftPresetById(id) {
        for (var i = 0; i < DESA_GIFT_CATALOG.length; i++) {
          if (DESA_GIFT_CATALOG[i].id === id) return DESA_GIFT_CATALOG[i];
        }
        return DESA_GIFT_CATALOG[0];
      }

      function matchesSelectedGift(giftName, selectedGiftId) {
        var preset = getGiftPresetById(selectedGiftId);
        if (!preset) return false;
        var low = String(giftName || '').toLowerCase().trim();
        if (!low) return false;
        if (low.indexOf(preset.label.toLowerCase()) !== -1) return true;
        for (var i = 0; i < preset.keywords.length; i++) {
          var kw = preset.keywords[i].toLowerCase();
          if (kw && low.indexOf(kw) !== -1) return true;
        }
        return false;
      }

      function inferCatalogCoinByName(giftName) {
        var low = String(giftName || '').toLowerCase().trim();
        if (!low) return 0;
        for (var i = 0; i < DESA_GIFT_CATALOG.length; i++) {
          var g = DESA_GIFT_CATALOG[i];
          if (low.indexOf(g.label.toLowerCase()) !== -1) return g.coin;
          for (var j = 0; j < g.keywords.length; j++) {
            if (g.keywords[j] && low.indexOf(g.keywords[j].toLowerCase()) !== -1) return g.coin;
          }
        }
        return 0;
      }

      function resolveGuardianGiftReward(giftName, diamonds) {
        if (!state.giftRules.guardianGiftEnabled) return '';
        var lionGiftId = state.giftRules.guardianLionGiftId || 'coin';
        var cowGiftId = state.giftRules.guardianCowGiftId || 'coin';
        var goatGiftId = state.giftRules.guardianGoatGiftId || 'coin';
        var lionCoin = Math.max(1, Number(state.giftRules.guardianLionCoin) || 100);
        var cowCoin = Math.max(1, Number(state.giftRules.guardianCowCoin) || 30);
        var goatCoin = Math.max(1, Number(state.giftRules.guardianGoatCoin) || 10);

        // 1. Specific TikTok gift icon triggers take priority when configured
        if (lionGiftId !== 'coin' && matchesSelectedGift(giftName, lionGiftId)) return 'lion';
        if (cowGiftId !== 'coin' && matchesSelectedGift(giftName, cowGiftId)) return 'cow';
        if (goatGiftId !== 'coin' && matchesSelectedGift(giftName, goatGiftId)) return 'goat';

        // 2. Coin threshold triggers (default: >=100 -> Singa, >=30 -> Sapi, >=10 -> Kambing)
        // Pick the eligible guardian with the highest configured coin threshold
        var candidates = [];
        if (lionGiftId === 'coin' && diamonds >= lionCoin) candidates.push({ kind: 'lion', coin: lionCoin, prio: 3 });
        if (cowGiftId === 'coin' && diamonds >= cowCoin) candidates.push({ kind: 'cow', coin: cowCoin, prio: 2 });
        if (goatGiftId === 'coin' && diamonds >= goatCoin) candidates.push({ kind: 'goat', coin: goatCoin, prio: 1 });
        if (candidates.length === 0) return '';
        candidates.sort(function (a, b) {
          if (b.coin !== a.coin) return b.coin - a.coin;
          return b.prio - a.prio;
        });
        return candidates[0].kind;
      }

      function fireVillagerBullets(v, count, dmg, nowMs) {
        if (!v) return;
        var shots = Math.max(1, count || state.giftRules.shootShots || 5);
        var perDmg = dmg || state.giftRules.shootDmg || 28;
        v.shooterUntilMs = Math.max(v.shooterUntilMs || 0, nowMs + 14000);
        v.defendUntilMs = Math.max(v.defendUntilMs || 0, nowMs + 5000);
        var threats = getAllActiveThreats(nowMs);
        for (var s = 0; s < shots; s++) {
          var tgt = threats.length > 0 ? threats[s % threats.length] : null;
          var ang = tgt
            ? Math.atan2(tgt.y - (v.y - 20), tgt.x - v.x) + (Math.random() - 0.5) * 0.14
            : (-Math.PI * 0.5 + (s - shots * 0.5) * 0.25);
          state.projectiles.push({
            x: v.x,
            y: v.y - 22,
            vx: Math.cos(ang) * 290,
            vy: Math.sin(ang) * 290,
            dmg: perDmg,
            ownerUid: v.uid,
            targetRef: tgt ? tgt.ref : null,
            targetType: tgt ? tgt.type : '',
            color: '#f43f5e',
            glow: '#fde047',
            delay: s * 0.11,
            life: 2.2
          });
        }
        spawnParticles(v.x, v.y - 24, '🔫', 3);
      }

      function launchHomingRockets(v, count, dmg, nowMs) {
        if (!v) return;
        var total = Math.max(1, count || state.giftRules.rocketCount || 2);
        var perDmg = dmg || state.giftRules.rocketDmg || 55;
        v.defendUntilMs = Math.max(v.defendUntilMs || 0, nowMs + 5500);
        var threats = getAllActiveThreats(nowMs);
        for (var r = 0; r < total; r++) {
          var tgt = threats.length > 0 ? threats[r % threats.length] : null;
          state.rockets.push({
            x: v.x + (r - (total - 1) * 0.5) * 14,
            y: v.y - 28,
            vx: (r - (total - 1) * 0.5) * 32,
            vy: -260 - r * 20,
            phase: 'ascent', // launches straight UP into the sky, then turns and DIVES onto enemy!
            apexY: 36 + r * 14,
            dmg: perDmg,
            ownerUid: v.uid,
            targetRef: tgt ? tgt.ref : null,
            targetType: tgt ? tgt.type : '',
            fallbackX: tgt ? tgt.x : (254 + (Math.random() - 0.5) * 160),
            fallbackY: tgt ? tgt.y : (460 + (Math.random() - 0.5) * 140),
            trail: [],
            life: 6.0
          });
        }
        spawnParticles(v.x, v.y - 26, '🚀', 4);
      }

      function buildJaggedBolt(tx, ty) {
        var pts = [{ x: tx + (Math.random() - 0.5) * 44, y: 0 }];
        var segs = 9;
        for (var k = 1; k < segs; k++) {
          var f = k / segs;
          pts.push({
            x: pts[0].x + (tx - pts[0].x) * f + (Math.random() - 0.5) * 34,
            y: ty * f
          });
        }
        pts.push({ x: tx, y: ty });
        return pts;
      }

      function executeLightningStrike(lt, nowMs) {
        var threats = getAllActiveThreats(nowMs);
        var target = null;
        if (threats.length > 0) {
          target = threats[(lt.strikeIdx || 0) % threats.length];
        }
        var tx = target ? target.x : (140 + Math.random() * 260);
        var ty = target ? target.y : (340 + Math.random() * 240);
        lt.points = buildJaggedBolt(tx, ty);
        lt.tx = tx;
        lt.ty = ty;
        lt.triggered = true;
        state.skyFlashAlpha = Math.max(state.skyFlashAlpha, 0.78);
        state.shakeMag = Math.max(state.shakeMag, 8.0);
        spawnExplosion(tx, ty, 44, '#38bdf8');
        if (target) {
          var owner = lt.ownerUid ? findVillager(lt.ownerUid) : null;
          damageThreat(target.ref, target.type, lt.dmg, owner, '#7dd3fc');
        }
      }

      function summonPetirDahsyat(v, dmg, nowMs, count) {
        var perDmg = dmg || state.giftRules.lightningDmg || 85;
        var totalBolts = Math.max(1, count || state.giftRules.lightningCount || 2);
        if (v) v.defendUntilMs = Math.max(v.defendUntilMs || 0, nowMs + 6500);
        for (var b = 0; b < totalBolts; b++) {
          var bolt = {
            points: [],
            tx: 254,
            ty: 392,
            dmg: perDmg,
            ownerUid: v ? v.uid : '',
            strikeIdx: b,
            delay: b * 0.18,
            triggered: false,
            life: 1.0,
            decay: 1.45
          };
          if (b === 0) {
            executeLightningStrike(bolt, nowMs);
          }
          state.lightnings.push(bolt);
        }
        if (v) spawnParticles(v.x, v.y - 26, '⚡', 5);
      }

      function launchFireworkBurst(cx, cy) {
        var palette = ['#fde047', '#fb7185', '#38bdf8', '#4ade80', '#c084fc', '#fb923c'];
        var col = palette[Math.floor(Math.random() * palette.length)];
        for (var i = 0; i < 16; i++) {
          var ang = (i / 16) * Math.PI * 2 + Math.random() * 0.2;
          var spd = 42 + Math.random() * 68;
          state.fireworks.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            color: col,
            life: 1.0,
            decay: 0.85 + Math.random() * 0.4
          });
        }
      }

      function triggerLikeCelebration(nowMs) {
        state.fireworksUntilMs = Math.max(state.fireworksUntilMs, nowMs + 12000);
        state.blessingRainUntilMs = Math.max(state.blessingRainUntilMs, nowMs + 14000);
        launchFireworkBurst(150, 72);
        launchFireworkBurst(270, 56);
        launchFireworkBurst(390, 74);
        showVillageBanner(
          '🎆 TARGET LIKE TERCAPAI! Pesta Kembang Api & Hujan Berkah! 🌧️✨',
          { priority: true, speech: 'Target like tercapai! Pesta kembang api dan hujan berkah dimulai!' }
        );
        for (var i = 0; i < state.villagers.length; i++) {
          var v = state.villagers[i];
          v.jumpVel = -105;
          if (v.activity && v.activity.id === 'kolam' && v.state === 'idle') {
            v.fishTimer = Math.min(v.fishTimer || 1, 0.4);
          }
        }
      }

      function triggerPasarMalamAndCoinRain(nowMs, sultanName) {
        state.pasarMalamUntilMs = Math.max(state.pasarMalamUntilMs, nowMs + 22000);
        state.coinRainUntilMs = Math.max(state.coinRainUntilMs, nowMs + 16000);
        state.fireworksUntilMs = Math.max(state.fireworksUntilMs, nowMs + 10000);
        launchFireworkBurst(254, 62);
        for (var c = 0; c < 26; c++) {
          state.fallingCoins.push({
            x: 24 + Math.random() * (WORLD_W - 48),
            y: -20 - Math.random() * 260,
            vy: 85 + Math.random() * 65,
            spin: Math.random() * Math.PI * 2,
            life: 1.0
          });
        }
        showVillageBanner(
          '👑 ' + sultanName + ' jadi PAK KADES! Pasar Malam & Hujan Koin! 🎡🪙',
          { priority: true, speech: 'Selamat! ' + sultanName + ' menjadi Pak Kades! Pasar malam dan hujan koin dimulai!' }
        );
      }

      function isPointInPond(x, y, pad) {
        var p = pad || 12;
        var dx = (x - POND.cx) / (POND.rx + p);
        var dy = (y - POND.cy) / (POND.ry + p);
        return (dx * dx + dy * dy) < 1;
      }

      function isPointSafeForResidentialLivestock(x, y) {
        if (x < 40 || x > WORLD_W - 40) return false;
        // Strictly stay inside the residential settlement (pemukiman warga), well above Kandang, Sawah & Kuburan!
        if (y < 168 || y > 616) return false;
        // Keep out of river water channel
        var ry = getRiverY(x);
        if (Math.abs(y - ry) < 30) return false;
        // Keep out of Kolam Ikan
        if (isPointInPond(x, y, 16)) return false;
        // Keep out of Kuburan Warga
        if (x >= CEMETERY_BOX.x - 10 && x <= CEMETERY_BOX.x + CEMETERY_BOX.w + 10 &&
            y >= CEMETERY_BOX.y - 10 && y <= CEMETERY_BOX.y + CEMETERY_BOX.h + 10) return false;
        // Keep out of Musholla interior walls
        if (x >= MUSHOLLA_POS.cx - 46 && x <= MUSHOLLA_POS.cx + 46 &&
            y >= MUSHOLLA_POS.cy - 44 && y <= MUSHOLLA_POS.cy + 26) return false;
        // Keep clear of house roofs/walls
        for (var hi = 0; hi < HOUSES.length; hi++) {
          var h = HOUSES[hi];
          if (x >= h.x - h.w * 0.54 && x <= h.x + h.w * 0.54 &&
              y >= h.y - h.h * 0.56 && y <= h.y + h.h * 0.45) return false;
        }
        return true;
      }

      function pickResidentialLivestockPoint(ownerUid) {
        // 50% chance to patrol near owner or another living villager in the residential area
        if (Math.random() < 0.50 && state.villagers.length > 0) {
          var targetV = ownerUid ? findVillager(ownerUid) : null;
          if (!targetV || targetV.onBoat || targetV.y > 620) {
            var resVillagers = state.villagers.filter(function (vv) {
              return !vv.onBoat && vv.y >= 168 && vv.y <= 616;
            });
            if (resVillagers.length > 0) {
              targetV = resVillagers[Math.floor(Math.random() * resVillagers.length)];
            }
          }
          if (targetV) {
            for (var vt = 0; vt < 10; vt++) {
              var vx = targetV.x + (Math.random() - 0.5) * 68;
              var vy = targetV.y + (Math.random() - 0.5) * 52;
              if (isPointSafeForResidentialLivestock(vx, vy)) {
                return { x: vx, y: vy };
              }
            }
          }
        }
        // Roam freely across core pemukiman warga (Rumah Warga, Beringin, Warung, Pos Ronda, Musholla yard, Teras RT/Kopdes)
        var residentialSpots = [
          { x: 164, y: 316 }, { x: 270, y: 316 }, { x: 342, y: 316 },
          { x: 132, y: 386 }, { x: 222, y: 426 }, { x: 306, y: 424 },
          { x: 424, y: 404 }, { x: 136, y: 504 }, { x: 164, y: 594 },
          { x: 254, y: 594 }, { x: 342, y: 594 }, { x: 102, y: 594 },
          { x: 270, y: 196 }, { x: 144, y: 198 }, { x: 396, y: 198 }
        ];
        if (Math.random() < 0.65) {
          var spot = residentialSpots[Math.floor(Math.random() * residentialSpots.length)];
          var sx = spot.x + (Math.random() - 0.5) * 34;
          var sy = spot.y + (Math.random() - 0.5) * 24;
          if (isPointSafeForResidentialLivestock(sx, sy)) return { x: sx, y: sy };
        }
        for (var attempt = 0; attempt < 22; attempt++) {
          var rx = 44 + Math.random() * (WORLD_W - 88);
          var ry = 310 + Math.random() * 298;
          if (isPointSafeForResidentialLivestock(rx, ry)) return { x: rx, y: ry };
        }
        return { x: 254, y: 594 };
      }

      function spawnDonatedLivestock(ownerName, ownerUid, forcedKind) {
        var donatedIndices = [];
        var sameOwnerCount = 0;
        for (var di = 0; di < state.livestock.length; di++) {
          if (state.livestock[di].isDonated) {
            donatedIndices.push(di);
            if (ownerUid && state.livestock[di].ownerUid === ownerUid) sameOwnerCount++;
          }
        }
        if (donatedIndices.length >= 8) {
          // Recycle oldest donated animal (preferring one whose owner is no longer active)
          var removeIdx = donatedIndices[0];
          for (var ri = 0; ri < donatedIndices.length; ri++) {
            var candidate = state.livestock[donatedIndices[ri]];
            if (!candidate.ownerUid || !findVillager(candidate.ownerUid)) {
              removeIdx = donatedIndices[ri];
              break;
            }
          }
          state.livestock.splice(removeIdx, 1);
        }
        var chosenKind = (forcedKind === 'lion' || forcedKind === 'cow' || forcedKind === 'goat')
          ? forcedKind
          : (Math.random() < 0.5 ? 'cow' : 'goat');
        var isLion = (chosenKind === 'lion');
        var isCow = (chosenKind === 'cow');
        // Unique companion angle so multiple guardians for the same owner stand neatly beside them
        var followAngle = Math.PI * 0.78 + sameOwnerCount * 1.15 + (Math.random() - 0.5) * 0.35;
        var ownerV = ownerUid ? findVillager(ownerUid) : null;
        var spawnPt;
        if (ownerV) {
          if (ownerV.onBoat) {
            spawnPt = { x: DERMAGA_X + Math.cos(followAngle) * 20, y: 298 };
          } else {
            var sx = Math.max(36, Math.min(WORLD_W - 36, ownerV.x + Math.cos(followAngle) * 26));
            var sy = Math.max(164, Math.min(WORLD_H - 46, ownerV.y + Math.sin(followAngle) * 18));
            if (isPointInPond(sx, sy, 12)) {
              var spdx = sx - POND.cx, spdy = sy - POND.cy, spd = Math.hypot(spdx, spdy) || 1;
              sx = POND.cx + (spdx / spd) * (POND.rx + 14);
              sy = POND.cy + (spdy / spd) * (POND.ry + 14);
            }
            spawnPt = { x: sx, y: sy };
          }
        } else {
          spawnPt = pickResidentialLivestockPoint(ownerUid);
        }
        var nextPt = ownerV ? { x: spawnPt.x, y: spawnPt.y } : pickResidentialLivestockPoint(ownerUid);
        var dxInit = ownerV ? (ownerV.x - spawnPt.x) : (nextPt.x - spawnPt.x);
        var dyInit = ownerV ? (ownerV.y - spawnPt.y) : (nextPt.y - spawnPt.y);
        var initDir4 = Math.abs(dyInit) > Math.abs(dxInit) ? (dyInit >= 0 ? 'down' : 'up') : (dxInit >= 0 ? 'right' : 'left');
        var created = {
          kind: chosenKind,
          coat: isLion ? '#f59e0b' : (isCow ? '#fef08a' : '#ffffff'),
          spot: isLion ? '#92400e' : (isCow ? '#b45309' : '#f59e0b'),
          x: spawnPt.x,
          y: spawnPt.y,
          tx: nextPt.x,
          ty: nextPt.y,
          dir: dxInit >= 0 ? 1 : -1,
          dir4: initDir4,
          speed: isLion ? 30 : (isCow ? 26 : 30),
          guardSpeed: isLion ? 132 : (isCow ? 112 : 120),
          followAngle: followAngle,
          phase: Math.random() * Math.PI * 2,
          animClockMs: Math.random() * 1200,
          curSpeed: 0,
          lastDirFlipMs: 0,
          pauseUntil: 0,
          graze: false,
          isDonated: true,
          guarding: false,
          attackCooldownMs: 0,
          shieldCooldownMs: 0,
          strikeStartMs: 0,
          strikeDurationMs: 460,
          strikeAnimUntilMs: 0,
          strikeDirX: dxInit >= 0 ? 1 : -1,
          strikeDirY: 0,
          strikeHitX: spawnPt.x,
          strikeHitY: spawnPt.y,
          ownerUid: ownerUid || '',
          ownerName: String(ownerName || 'Warga')
        };
        state.livestock.push(created);
        spawnParticles(spawnPt.x, spawnPt.y - 14, isLion ? '🦁' : '🛡️', 3);
        return created;
      }

      function advanceMission(missionType, amount) {
        if (state.gameMode === 'santai' || state.gameMode === 'lomba_mancing') return;
        var m = getCurrentMission();
        if (missionType !== 'any' && m.id !== missionType) return;
        state.missionProgress += (amount || 1);
        if (state.missionProgress >= m.target) {
          state.desaLevel += 1;
          state.missionIdx = (state.missionIdx + 1) % COOPERATIVE_MISSIONS.length;
          state.missionProgress = 0;
          state.missionTarget = getCurrentMission().target;
          var nowMs = Date.now();
          state.fireworksUntilMs = Math.max(state.fireworksUntilMs, nowMs + 9500);
          launchFireworkBurst(200, 65);
          launchFireworkBurst(340, 65);
          showVillageBanner(
            '🎉 MISI SELESAI! Desa naik ke Lv.' + state.desaLevel + ' (' + getDesaLevelTitle() + ')!',
            { priority: true, speech: 'Misi selesai! Desa naik ke level ' + state.desaLevel + ', ' + getDesaLevelTitle() + '!' }
          );
        }
        updateInteractiveHud(Date.now(), true);
      }

      function startFishingCompetition(nowMs) {
        state.fishingComp.active = true;
        state.fishingComp.endMs = nowMs + 120000;
        state.fishingComp.scores = {};
        showVillageBanner(
          '🎣 LOMBA MANCING KILAT (2 Menit) DIMULAI! Ketik "mancing"!',
          { priority: true, speech: 'Lomba mancing kilat dimulai! Ayo ketik mancing sekarang!' }
        );
        var sent = 0;
        for (var i = 0; i < state.villagers.length && sent < 2; i++) {
          var v = state.villagers[i];
          if (!v.onBoat && v.activity && v.activity.id !== 'kolam') {
            assignNewActivity(v, ACTIVITIES[4]);
            sent++;
          }
        }
        updateInteractiveHud(nowMs, true);
      }

      function recordFishingCatch(v, fishName, weightKg) {
        awardVillagerPoints(v, 18, 'fish');
        advanceMission('mancing', 1);
        if (!state.fishingComp.active) return;
        var rec = state.fishingComp.scores[v.uid];
        if (!rec) {
          rec = { uid: v.uid, name: v.name, count: 0, maxKg: 0 };
          state.fishingComp.scores[v.uid] = rec;
        }
        rec.name = v.name;
        rec.count += 1;
        if (weightKg > rec.maxKg) rec.maxKg = weightKg;
        updateInteractiveHud(Date.now(), true);
      }

      function finishFishingCompetition(nowMs) {
        state.fishingComp.active = false;
        state.fishingComp.nextAutoMs = nowMs + (state.gameMode === 'lomba_mancing' ? 8000 : 140000);
        var entries = Object.keys(state.fishingComp.scores).map(function (k) { return state.fishingComp.scores[k]; });
        entries.sort(function (a, b) { return (b.count - a.count) || (b.maxKg - a.maxKg); });
        if (entries.length > 0) {
          var win = entries[0];
          var wv = findVillager(win.uid);
          if (wv) {
            wv.heroBadge = 'fishing_champ';
            awardVillagerPoints(wv, 50, 'fish');
            showCloudBubble(wv, '🏆 Juara Mancing! (' + win.count + ' ikan, ' + win.maxKg.toFixed(1) + 'kg)', 7500);
          }
          state.fireworksUntilMs = Math.max(state.fireworksUntilMs, nowMs + 8000);
          launchFireworkBurst(420, 74);
          showVillageBanner(
            '🏆 JUARA LOMBA MANCING: ' + win.name + ' (' + win.count + ' ekor)!',
            { priority: true, speech: 'Juara lomba mancing adalah ' + win.name + ' dengan ' + win.count + ' ekor ikan!' }
          );
        } else {
          showVillageBanner('🎣 Lomba Mancing selesai! Siap ronde berikutnya!');
        }
        updateInteractiveHud(nowMs, true);
      }

      function startEmergencyEvent(type, nowMs) {
        var em = state.emergency;
        var atmo = getAtmosphere();
        var chosen = type || ((atmo.isNight || Math.random() < 0.45) ? 'chicken_thief' : 'runaway_goat');
        if (chosen === 'runaway_goat') {
          spawnRunawayAnimal('', nowMs, false);
          return;
        }
        em.active = true;
        em.type = chosen;
        em.hits = 0;
        em.targetHits = 6;
        em.endMs = nowMs + 42000;
        em.kentonganRingT = 0;
        em.x = 408; em.y = 780; em.tx = 350; em.ty = 770; em.dir = -1;
        showVillageBanner(
          '🚨 MALING AYAM DEKAT KANDANG! Ketik "ronda" bunyikan kentongan! 🏮',
          { priority: true, speech: 'Waspada! Ada maling ayam dekat kandang! Ketik ronda untuk membunyikan kentongan!' }
        );
        updateInteractiveHud(nowMs, true);
      }

      function contributeEmergency(v, amount) {
        var em = state.emergency;
        if (!em.active) return;
        em.hits += (amount || 1);
        em.kentonganRingT = 1.0;
        spawnParticles(82, 540, '🔔', 2);
        if (v) awardVillagerPoints(v, 10, 'ronda');
        if (em.hits >= em.targetHits) {
          em.active = false;
          em.nextAutoMs = Date.now() + 75000;
          if (v) {
            v.heroBadge = 'ronda_hero';
            awardVillagerPoints(v, 40, 'ronda');
            showCloudBubble(v, '🛡️ Maling kabur! Desa aman!', 6500);
          }
          state.fireworksUntilMs = Math.max(state.fireworksUntilMs, Date.now() + 6500);
          launchFireworkBurst(270, 64);
          var rondaHero = v ? v.name : 'Warga';
          showVillageBanner(
            '🛡️ PAHLAWAN RONDA! ' + rondaHero + ' usir maling ayam! 🏮',
            { priority: true, speech: 'Pahlawan ronda! ' + rondaHero + ' berhasil mengusir maling ayam!' }
          );
        }
        updateInteractiveHud(Date.now(), true);
      }

      var lastHudSyncMs = 0;
      function updateInteractiveHud(nowMs, force) {
        if (!force && nowMs - lastHudSyncMs < 260) return;
        lastHudSyncMs = nowMs;

        var mHud = document.getElementById('missionHud');
        var lHud = document.getElementById('leaderHud');
        var mTitle = document.getElementById('missionTitle');
        var mMeta = document.getElementById('missionMeta');
        var mFill = document.getElementById('missionFill');
        var likeBadge = document.getElementById('likeSpiritBadge');
        var desaChip = document.getElementById('desaLevelChip');
        var lList = document.getElementById('leaderList');

        if (mHud) {
          var hideBar = !state.showMissionBar || (state.gameMode === 'santai' && !state.likeFollowEnabled);
          mHud.classList.toggle('hidden-by-setting', hideBar);
          mHud.classList.remove('urgent', 'festive');

          if (likeBadge) {
            likeBadge.style.display = state.likeFollowEnabled ? 'inline-block' : 'none';
            likeBadge.textContent = '❤️ ' + state.likeProgress + '/' + state.likeGoal;
          }

          var activeGhosts = state.kuntilanaks.length;
          var activeRunaways = state.runaways.length;
          if (state.combatEnabled && (activeGhosts > 0 || activeRunaways > 0)) {
            mHud.classList.add('urgent');
            var totalHp = 0, totalMaxHp = 0;
            for (var gi = 0; gi < state.kuntilanaks.length; gi++) {
              totalHp += state.kuntilanaks[gi].hp;
              totalMaxHp += state.kuntilanaks[gi].maxHp;
            }
            for (var ri = 0; ri < state.runaways.length; ri++) {
              totalHp += state.runaways[ri].hp;
              totalMaxHp += state.runaways[ri].maxHp;
            }
            var parts = [];
            if (activeGhosts > 0) parts.push('👻 ' + activeGhosts + ' Kuntilanak');
            if (activeRunaways > 0) parts.push('🐄 ' + activeRunaways + ' Sapi Kabur');
            if (mTitle) mTitle.textContent = '⚔️ SERANGAN: ' + parts.join(' & ') + ' • Tap-Tap / Gift!';
            if (mMeta) mMeta.textContent = 'HP ' + Math.round(totalHp);
            if (mFill) mFill.style.width = Math.min(100, (totalHp / Math.max(1, totalMaxHp)) * 100) + '%';
          } else if (state.emergency.active) {
            mHud.classList.add('urgent');
            var em = state.emergency;
            var remSec = Math.max(0, Math.ceil((em.endMs - nowMs) / 1000));
            if (mTitle) mTitle.textContent = '🚨 MALING AYAM! Ketik "ronda" (' + remSec + 'd)';
            if (mMeta) mMeta.textContent = em.hits + '/' + em.targetHits;
            if (mFill) mFill.style.width = Math.min(100, (em.hits / em.targetHits) * 100) + '%';
          } else if (state.fishingComp.active) {
            mHud.classList.add('festive');
            var fSec = Math.max(0, Math.ceil((state.fishingComp.endMs - nowMs) / 1000));
            var mm = Math.floor(fSec / 60);
            var ss = String(fSec % 60).padStart(2, '0');
            var topFish = null;
            Object.keys(state.fishingComp.scores).forEach(function (k) {
              var s = state.fishingComp.scores[k];
              if (!topFish || s.count > topFish.count) topFish = s;
            });
            if (mTitle) {
              mTitle.textContent = '🎣 Lomba Mancing' + (topFish ? (' • #1 ' + topFish.name.slice(0, 10) + ' (' + topFish.count + ')') : ' • Ketik "mancing"!');
            }
            if (mMeta) mMeta.textContent = '⏱ ' + mm + ':' + ss;
            if (mFill) mFill.style.width = Math.min(100, (fSec / 120) * 100) + '%';
          } else if (state.pasarMalamUntilMs > nowMs) {
            mHud.classList.add('festive');
            var pSec = Math.max(0, Math.ceil((state.pasarMalamUntilMs - nowMs) / 1000));
            if (mTitle) mTitle.textContent = '🎡 PASAR MALAM SULTAN ' + (state.kadesName || 'DESA') + ' • Hujan Koin!';
            if (mMeta) mMeta.textContent = pSec + 'd';
            if (mFill) mFill.style.width = Math.min(100, (pSec / 22) * 100) + '%';
          } else if (state.gameMode === 'santai') {
            if (mTitle) mTitle.textContent = '🏡 Mode Santai • ' + getDesaLevelTitle();
            if (mMeta) mMeta.textContent = 'Lv.' + state.desaLevel;
            if (mFill) mFill.style.width = Math.min(100, (state.likeProgress / Math.max(1, state.likeGoal)) * 100) + '%';
          } else {
            var curM = getCurrentMission();
            if (mTitle) mTitle.textContent = curM.title + ' • Lv.' + state.desaLevel + ' ' + getDesaLevelTitle();
            if (mMeta) mMeta.textContent = state.missionProgress + '/' + curM.target;
            if (mFill) mFill.style.width = Math.min(100, (state.missionProgress / Math.max(1, curM.target)) * 100) + '%';
          }
        }

        // Compute Top Villagers & Designate Highest-Point Villager as KETUA RT!
        var sortedAll = state.villagers.slice().sort(function (a, b) {
          var pd = (b.points || 0) - (a.points || 0);
          if (pd !== 0) return pd;
          if (!!a.isDemo !== !!b.isDemo) return a.isDemo ? 1 : -1;
          return (b.lastActiveMs || 0) - (a.lastActiveMs || 0);
        });
        var topKetua = sortedAll.length > 0 ? sortedAll[0] : null;
        var prevKetuaUid = state.ketuaRtUid;
        state.ketuaRtUid = topKetua ? topKetua.uid : '';
        if (topKetua && prevKetuaUid && state.ketuaRtUid !== prevKetuaUid && (topKetua.points || 0) > (state.combatRules.startPoints || 100)) {
          showVillageBanner(
            '👑 ' + topKetua.name + ' resmi menjadi KETUA RT baru! (' + topKetua.points + ' PT)',
            { priority: true, speech: 'Selamat! ' + topKetua.name + ' resmi menjadi Ketua RT baru dengan ' + topKetua.points + ' poin!' }
          );
        }

        if (lHud) {
          lHud.classList.toggle('hidden-by-setting', !state.showLeaderboard);
          if (desaChip) desaChip.textContent = 'Lv.' + state.desaLevel;
          if (lList && state.showLeaderboard) {
            var sorted = sortedAll.slice(0, 3);
            var medals = ['🥇', '🥈', '🥉'];
            var html = '';
            for (var r = 0; r < sorted.length; r++) {
              var sv = sorted[r];
              var badge = getVillagerTitleBadge(sv);
              html += '<div class="leader-row"><span class="leader-name">' + medals[r] + (badge ? badge + ' ' : ' ') + sv.name.replace(/</g, '&lt;') + '</span><span class="leader-pts">' + (sv.points || 0) + '</span></div>';
            }
            lList.innerHTML = html || '<div class="leader-row"><span class="leader-name">Menunggu warga...</span></div>';
          }
        }

        // Update Top-Center Ketua RT Winged Profile Photo HUD (right next to TOP Warga)
        var rtHud = document.getElementById('ketuaRtHud');
        if (rtHud) {
          rtHud.classList.toggle('hidden-by-setting', !state.showLeaderboard);
          var rtImg = document.getElementById('ketuaRtAvatarImg');
          var rtFb = document.getElementById('ketuaRtAvatarFallback');
          var rtName = document.getElementById('ketuaRtName');
          var rtPts = document.getElementById('ketuaRtPts');
          if (topKetua) {
            if (rtName) rtName.textContent = topKetua.name;
            if (rtPts) rtPts.textContent = Math.round(topKetua.points || 0) + ' PT';
            if (rtFb) {
              rtFb.textContent = String(topKetua.name || 'RT').trim().slice(0, 2).toUpperCase();
              rtFb.style.background = topKetua.badgeBg || '#b45309';
            }
            if (rtImg && rtFb) {
              var nextSrc = topKetua.avatarUrl || '';
              if (nextSrc) {
                if (rtImg.getAttribute('data-url') !== nextSrc) {
                  rtImg.setAttribute('data-url', nextSrc);
                  rtImg.onerror = function () {
                    rtImg.style.display = 'none';
                    rtFb.style.display = 'flex';
                  };
                  rtImg.onload = function () {
                    rtImg.style.display = 'block';
                    rtFb.style.display = 'none';
                  };
                  rtImg.src = nextSrc;
                } else if (rtImg.complete && rtImg.naturalWidth > 0) {
                  rtImg.style.display = 'block';
                  rtFb.style.display = 'none';
                }
              } else {
                rtImg.removeAttribute('data-url');
                rtImg.style.display = 'none';
                rtFb.style.display = 'flex';
              }
            }
          } else {
            if (rtName) rtName.textContent = 'Belum Ada';
            if (rtPts) rtPts.textContent = '0 PT';
            if (rtImg) { rtImg.removeAttribute('data-url'); rtImg.style.display = 'none'; }
            if (rtFb) { rtFb.textContent = 'RT'; rtFb.style.background = '#78350f'; rtFb.style.display = 'flex'; }
          }
        }
      }

      // ================================================================
      // 6. TIKTOK LIVE EVENT HANDLERS (Socket.IO + Android Native Bridge)
      // ================================================================
      function handleViewerJoin(data) {
        var v = spawnOrUpdateVillager(data, { isDemo: false });
        if (v.wasRevived) {
          v.wasRevived = false;
          spawnParticles(v.x, v.y - 12, '✨', 6);
          spawnParticles(v.x, v.y - 16, '🔄', 3);
          showCloudBubble(v, 'Aku hidup kembali & gabung desa lagi! Modal ' + v.points + ' PT! 🔄✨', 5200);
          showVillageBanner('🔄 ' + v.name + ' masuk live lagi & hidup kembali di desa (' + v.points + ' PT)!');
        } else {
          spawnParticles(v.x, v.y - 10, '✨', 4);
          showCloudBubble(v, 'Halo warga desa! Modal ' + v.points + ' PT siap bertahan! 👋', 4800);
          showVillageBanner('👋 ' + v.name + ' tiba di desa dengan ' + v.points + ' Point!', { silent: true });
        }
      }

      function handleViewerChat(data) {
        var d = data || {};
        var comment = String(d.comment || d.message || d.text || '').trim();
        var v = spawnOrUpdateVillager(d, { isDemo: false });
        var nowMs = Date.now();
        if (v.wasRevived) {
          v.wasRevived = false;
          spawnParticles(v.x, v.y - 12, '🔄', 3);
          showVillageBanner('🔄 ' + v.name + ' kembali aktif & hidup lagi di desa!');
        }
        if (comment) {
          var low = comment.toLowerCase();
          showCloudBubble(v, comment, state.bubbleSec * 1000);
          awardVillagerPoints(v, 3, '');

          // Emergency event chat trigger
          if (state.emergency.active && /\b(ronda|kentongan|usir|tangkap|jaga|maling)\b/.test(low)) {
            contributeEmergency(v, 1);
          }

          // Shelter inside Musholla command ("Musholla" -> rush INSIDE Musholla for 10s, repels ghosts & cows!)
          if (isMushollaCommand(comment)) {
            sendVillagerToMusholla(v, nowMs);
            return;
          }

          // Prayer / ronda chat pushes back & weakens all active Kuntilanaks!
          if (state.horrorNightEnabled && state.kuntilanaks.length > 0 && /\b(doa|ngaji|bismillah|sholat|usir|ronda)\b/.test(low)) {
            for (var k = state.kuntilanaks.length - 1; k >= 0; k--) {
              var kt = state.kuntilanaks[k];
              kt.repelUntilMs = nowMs + 3500;
              damageThreat(kt, 'kuntilanak', 15, v, '#67e8f9');
            }
            spawnParticles(254, 372, '✨', 6);
            showVillageBanner('🕌 Doa ' + v.name + ' melemahkan & memukul mundur Kuntilanak!');
          }

          var wantsBecak = isBecakCommand(comment);
          var wantsMotor = isMotorCommand(comment);
          var wantsBike = isBikeCommand(comment);
          var dest = pickDestinationFromComment(comment);

          if (dest) {
            if (dest.id === 'sawah') { awardVillagerPoints(v, 4, 'farm'); advanceMission('panen', 1); }
            else if (dest.id === 'ronda') { awardVillagerPoints(v, 4, 'ronda'); advanceMission('ronda', 1); }
            else if (dest.id === 'koperasi') { awardVillagerPoints(v, 4, 'koperasi'); advanceMission('koperasi', 1); }
            else if (dest.id === 'kolam') { awardVillagerPoints(v, 3, ''); }
          }

          if (wantsBecak) {
            var pax = findAvailableBecakPassenger(v);
            spawnParticles(v.x, v.y - 14, '🛺', 3);
            pairBecakRide(v, pax, dest);
          } else if (wantsMotor) {
            spawnParticles(v.x, v.y - 14, '🛵', 3);
            assignNewActivity(v, dest, { forceVehicle: 'motor' });
          } else if (wantsBike) {
            spawnParticles(v.x, v.y - 14, '🚲', 3);
            assignNewActivity(v, dest, { forceVehicle: 'bike' });
          } else if (dest) {
            assignNewActivity(v, dest);
          }
        }
      }

      function handleViewerGift(data) {
        var d = data || {};
        var nowMs = Date.now();
        var giftName = String(d.giftName || d.gift || 'Mawar').trim();
        var rawUnitCoin = Number(d.diamondCount || d.coins || d.cost || d.value || 0);
        if (!rawUnitCoin || rawUnitCoin <= 0) {
          rawUnitCoin = inferCatalogCoinByName(giftName) || 1;
        }
        var diamonds = rawUnitCoin * Math.max(1, Number(d.repeatCount || 1));
        var lowName = giftName.toLowerCase();
        var tier = d.tier || '';
        if (!tier) {
          if (diamonds >= 100 || /singa|lion|paus|whale|mahkota|crown|istana|castle|universe|planet|sultan|mobil|yacht/.test(lowName)) tier = 'big';
          else if (diamonds >= 10 || /donat|doughnut|topi|hat|parfum|perfume|corgi|vespa|motor|becak|hand heart|sunglasses/.test(lowName)) tier = 'medium';
          else tier = 'small';
        }

        var v = spawnOrUpdateVillager(d, { isDemo: false, isVip: true });
        v.isVip = true;
        spawnParticles(v.x, v.y - 14, '🎁', 5);
        spawnParticles(v.x, v.y - 18, '⭐', 5);

        // 1) CONFIGURABLE GIFT SUPERPOWER WEAPONS (Selected TikTok Gift Icons, Editable Damage & Count)!
        var usedWeapon = false;
        if (state.combatEnabled) {
          if (d.forceWeapon === 'lightning' || matchesSelectedGift(giftName, state.giftRules.lightningGiftId)) {
            usedWeapon = true;
            awardVillagerPoints(v, 45, '');
            var lCnt = Math.max(1, state.giftRules.lightningCount || 2);
            summonPetirDahsyat(v, state.giftRules.lightningDmg, nowMs, lCnt);
            showCloudBubble(v, '⚡ ' + giftName + '! ' + lCnt + 'x PETIR DAHSYAT MENYAMBAR! ⚡', 7500);
            showVillageBanner('⚡ ' + v.name + ' kirim ' + giftName + ' — ' + lCnt + 'x PETIR (' + state.giftRules.lightningDmg + ' DMG) menyambar musuh!');
          } else if (d.forceWeapon === 'rocket' || matchesSelectedGift(giftName, state.giftRules.rocketGiftId)) {
            usedWeapon = true;
            awardVillagerPoints(v, 35, '');
            var rCnt = Math.max(1, state.giftRules.rocketCount || 2);
            launchHomingRockets(v, rCnt, state.giftRules.rocketDmg, nowMs);
            showCloudBubble(v, '🚀 ' + giftName + '! Meluncurkan ' + rCnt + 'x ROKET PELACAK! 🚀', 7500);
            showVillageBanner('🚀 ' + v.name + ' kirim ' + giftName + ' — ' + rCnt + 'x ROKET (' + state.giftRules.rocketDmg + ' DMG) menghantam musuh!');
          } else if (d.forceWeapon === 'shoot' || matchesSelectedGift(giftName, state.giftRules.shootGiftId)) {
            usedWeapon = true;
            awardVillagerPoints(v, 25, '');
            var sCnt = Math.max(1, state.giftRules.shootShots || 5);
            fireVillagerBullets(v, sCnt, state.giftRules.shootDmg, nowMs);
            showCloudBubble(v, '🔫 ' + giftName + '! ' + sCnt + 'x Tembakan Penembak Aktif! 💥', 7500);
            showVillageBanner('🔫 ' + v.name + ' kirim ' + giftName + ' — ' + sCnt + 'x Tembakan (' + state.giftRules.shootDmg + ' DMG) menghujani musuh!');
          }
        }

        // 2) CONFIGURABLE GUARDIAN LIVESTOCK REWARD (Default: >=10 -> Kambing, >=30 -> Sapi, >=100 -> Singa)
        var rewardGuardianKind = d.forceGuardianKind || resolveGuardianGiftReward(giftName, diamonds);
        var spawnedGuardian = null;
        var guardianDesc = '';
        if (rewardGuardianKind === 'lion' || rewardGuardianKind === 'cow' || rewardGuardianKind === 'goat') {
          spawnedGuardian = spawnDonatedLivestock(v.name, v.uid, rewardGuardianKind);
          guardianDesc = rewardGuardianKind === 'lion'
            ? 'Singa Penjaga 🛡️🦁'
            : (rewardGuardianKind === 'cow' ? 'Sapi Penjaga 🛡️🐄' : 'Kambing Penjaga 🛡️🐐');
          var guardianPop = rewardGuardianKind === 'lion'
            ? '🛡️🦁 +SINGA PENJAGA!'
            : (rewardGuardianKind === 'cow' ? '🛡️🐄 +SAPI PENJAGA!' : '🛡️🐐 +KAMBING PENJAGA!');
          spawnDamageText(v.x, v.y - 46, guardianPop, rewardGuardianKind === 'lion' ? '#fbbf24' : '#34d399');
          if (usedWeapon) {
            showVillageBanner('🛡️ ' + v.name + ' kirim ' + giftName + ' (' + diamonds + '🪙) — Senjata Aktif + dapat ' + guardianDesc + '!');
          }
        }

        if (!state.giftSpecialEnabled) {
          if (!usedWeapon) {
            awardVillagerPoints(v, 25, '');
            if (spawnedGuardian) {
              showCloudBubble(v, '🎁 Kirim ' + giftName + '! Dapat ' + guardianDesc + '!', Math.max(state.bubbleSec, 8) * 1000);
              showVillageBanner('🛡️ ' + v.name + ' kirim ' + giftName + ' (' + diamonds + '🪙) & mendapat ' + guardianDesc + '!');
            } else {
              showCloudBubble(v, '🎁 Kirim ' + giftName + '! Berkah selalu!', Math.max(state.bubbleSec, 8) * 1000);
              showVillageBanner('👑 ' + v.name + ' kirim ' + giftName + '!', { silent: true });
            }
          }
          return;
        }

        if (tier === 'big') {
          state.kadesUid = v.uid;
          state.kadesName = v.name;
          v.specialVehicle = 'golden_bike';
          v.specialVehicleUntilMs = nowMs + 120000;
          awardVillagerPoints(v, 250, '');
          advanceMission('any', 4);
          if (state.combatEnabled && (state.kuntilanaks.length > 0 || state.runaways.length > 0)) {
            summonPetirDahsyat(v, state.giftRules.lightningDmg + 40, nowMs, state.giftRules.lightningCount || 2);
          }
          showCloudBubble(v, '👑 Kirim ' + giftName + '! Pasar Malam, Hujan Koin' + (spawnedGuardian ? (' & ' + guardianDesc) : '') + '! 🎡', 9500);
          triggerPasarMalamAndCoinRain(nowMs, v.name);
          assignNewActivity(v, ACTIVITIES[6], { forceVehicle: 'motor' });
        } else if (tier === 'medium' && !usedWeapon) {
          var vehChoices = ['motor', 'becak_driver', 'bike'];
          var chosenVeh = vehChoices[Math.floor(Math.random() * vehChoices.length)];
          var vehLabel = chosenVeh === 'motor' ? 'Motor Desa 🛵' : (chosenVeh === 'becak_driver' ? 'Becak Desa 🛺' : 'Sepeda Emas ✨🚲');
          if (chosenVeh === 'bike') {
            v.specialVehicle = 'golden_bike';
            v.specialVehicleUntilMs = nowMs + 95000;
          }
          awardVillagerPoints(v, 65, '');
          advanceMission('any', 2);
          if (spawnedGuardian) {
            showCloudBubble(v, '🎁 ' + giftName + '! Naik ' + vehLabel + ' & dapat ' + guardianDesc + '!', 8500);
            showVillageBanner('🛡️ ' + v.name + ' kirim ' + giftName + ' (' + diamonds + '🪙) — dapat ' + guardianDesc + ' & naik ' + vehLabel + '!');
          } else {
            showCloudBubble(v, '🎁 ' + giftName + '! Keliling desa naik ' + vehLabel + '!', 8500);
            showVillageBanner('🎁 ' + v.name + ' kirim ' + giftName + ' & keliling naik ' + vehLabel + '!');
          }
          if (chosenVeh === 'becak_driver') pairBecakRide(v, findAvailableBecakPassenger(v), ACTIVITIES[12]);
          else assignNewActivity(v, ACTIVITIES[12], { forceVehicle: chosenVeh });
        } else if (!usedWeapon) {
          awardVillagerPoints(v, 25, '');
          advanceMission('any', 1);
          if (spawnedGuardian) {
            showCloudBubble(v, '🎁 ' + giftName + '! Dapat hadiah ' + guardianDesc + '!', 8000);
            showVillageBanner('🛡️ ' + v.name + ' kirim ' + giftName + ' (' + diamonds + '🪙) & mendapat ' + guardianDesc + '!');
          } else if ((v.activity && v.activity.id === 'kolam') || /ikan|fish|kolam|koi/.test(lowName)) {
            v.x = NODES.pond_pier.x + 4; v.y = NODES.pond_pier.y;
            v.currentNode = 'pond_pier'; v.path = []; v.state = 'idle'; v.onBike = false; v.vehicleType = '';
            v.activity = ACTIVITIES[4]; v.targetActivity = ACTIVITIES[4];
            v.fishState = 'bite'; v.fishTimer = 0.8; v.caughtAnimT = 0;
            v.caughtFishColor = '#facc15'; v.caughtFishName = 'KOI EMAS RAKSASA!';
            v.idleUntilMs = nowMs + 9000;
            showCloudBubble(v, '🎁 ' + giftName + '! Langsung STRIKE Koi Emas! 🐟✨', 7500);
            showVillageBanner('🐟 ' + v.name + ' memicu STRIKE KOI EMAS di Kolam Ikan!');
          } else {
            v.traktirUntilMs = nowMs + 10000;
            for (var i = 0; i < state.villagers.length; i++) {
              spawnParticles(state.villagers[i].x, state.villagers[i].y - 16, '☕', 2);
            }
            showCloudBubble(v, '☕ Traktir kopi sekampung berkat ' + giftName + '!', 7500);
            showVillageBanner('☕ ' + v.name + ' traktir kopi warga di Warung Desa!');
            assignNewActivity(v, ACTIVITIES[10]);
          }
        }
      }

      function handleViewerLike(data) {
        var d = data || {};
        var nowMs = Date.now();
        var count = Math.min(25, Math.max(1, Number(d.likeCount || d.count || 1)));
        var v = spawnOrUpdateVillager(d, { isDemo: false });
        v.jumpVel = -90;
        spawnParticles(v.x, v.y - 12, '❤️', Math.min(4, Math.max(1, Math.ceil(count / 5))));
        awardVillagerPoints(v, Math.min(5, Math.ceil(count / 5)), '');

        // TAP-TAP DEFENSE SHIELD + COUNTERATTACK WAVE against Kuntilanak & Runaway Livestock!
        if (state.combatEnabled) {
          v.defendUntilMs = Math.max(v.defendUntilMs || 0, nowMs + 4500);
          var nearest = findNearestThreat(v.x, v.y, nowMs);
          if (nearest) {
            var tapDmg = Math.round((state.combatRules.tapDmg || 12) * (1 + Math.min(1.5, (count - 1) * 0.08)));
            var ang = Math.atan2(nearest.y - (v.y - 20), nearest.x - v.x);
            state.projectiles.push({
              x: v.x,
              y: v.y - 22,
              vx: Math.cos(ang) * 260,
              vy: Math.sin(ang) * 260,
              dmg: tapDmg,
              ownerUid: v.uid,
              targetRef: nearest.ref,
              targetType: nearest.type,
              color: '#38bdf8',
              glow: '#bae6fd',
              delay: 0,
              life: 2.0
            });
            spawnParticles(v.x, v.y - 26, '🛡️', 2);
          }
        }

        if (!state.likeFollowEnabled) return;
        state.likeProgress += count;
        if (getCurrentMission().id === 'panen') {
          advanceMission('panen', count >= 10 ? 2 : 1);
        }
        if (state.likeProgress >= state.likeGoal) {
          state.likeProgress = state.likeProgress % state.likeGoal;
          triggerLikeCelebration(nowMs);
        }
        updateInteractiveHud(nowMs, true);
      }

      function handleViewerFollow(data) {
        var v = spawnOrUpdateVillager(data, { isDemo: false, isFollower: true });
        v.isFollower = true;
        awardVillagerPoints(v, 15, '');
        spawnParticles(v.x, v.y - 14, '🌟', 6);
        if (state.likeFollowEnabled) {
          showCloudBubble(v, 'Resmi jadi warga desa! Lapor KTP ke Pak RT dulu 🪪🛵', 6500);
          showVillageBanner('🌟 Selamat Datang Warga Resmi Baru: ' + v.name + '!', { silent: true });
          assignNewActivity(v, ACTIVITIES[7], { forceVehicle: 'motor' });
        } else {
          showCloudBubble(v, 'Terima kasih sudah follow! 🏡', 5500);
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
        } else if (type === 'follow' || type === 'social') {
          handleViewerFollow(data);
        }
      }

      // Native Android WebView bridge hook (used by FloatingChatService.pushSocketEvent)
      window.triggerSocketEvent = function (type, rawData) {
        try {
          var parsed = (typeof rawData === 'string') ? JSON.parse(rawData) : rawData;
          handleIncomingLiveEvent(type, parsed);
        } catch (err) {}
      };

      // Socket.IO connection
      var socket = null;
      var currentRoom = '';
      var socketRetryTimer = null;
      var socketFallbackInjected = false;

      function getQueryParam(name) {
        try {
          return new URLSearchParams(window.location.search).get(name) || '';
        } catch (e) {
          return '';
        }
      }

      function getServerHost() {
        var s = getQueryParam('server').trim();
        return s || atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=');
      }

      function connectSocket(roomName, retryAttempt) {
        var attempt = retryAttempt || 0;
        clearTimeout(socketRetryTimer);
        currentRoom = String(roomName || '').replace(/^@/, '').trim();
        var connDot = document.getElementById('connDot');
        var statusEl = document.getElementById('connStatusText');
        if (socket) {
          try { socket.disconnect(); } catch (e) {}
          socket = null;
        }
        if (connDot) connDot.classList.remove('online');
        if (!currentRoom) {
          if (statusEl) statusEl.textContent = 'Siap menerima event live dari aplikasi OBS TikTok.';
          return;
        }

        var SERVER_HOST = getServerHost();
        if (typeof io !== 'function') {
          if (!socketFallbackInjected && attempt >= 2 && document && document.head) {
            socketFallbackInjected = true;
            try {
              var sEl = document.createElement('script');
              sEl.src = SERVER_HOST.replace(/\/+$/, '') + '/socket.io/socket.io.js';
              sEl.async = true;
              document.head.appendChild(sEl);
            } catch (e) {}
          }
          if (attempt < 20) {
            socketRetryTimer = setTimeout(function () {
              connectSocket(currentRoom, attempt + 1);
            }, 450);
          }
          return;
        }

        try {
          if (statusEl) statusEl.textContent = 'Menghubungkan ke @' + currentRoom + '...';
          socket = io(SERVER_HOST, {
            query: { room: currentRoom },
            transports: ['websocket', 'polling'],
            reconnection: true
          });
          window.socket = socket;

          socket.on('connect', function () {
            if (connDot) connDot.classList.add('online');
            if (statusEl) statusEl.textContent = 'Terhubung ke Live @' + currentRoom;
            socket.emit('connect-tiktok', { username: currentRoom, room: currentRoom });
          });
          socket.on('disconnect', function () {
            if (connDot) connDot.classList.remove('online');
            if (statusEl) statusEl.textContent = 'Terputus, mencoba menyambung ulang...';
          });
          socket.on('viewer-join', function (d) { handleIncomingLiveEvent('viewer-join', d); });
          socket.on('member', function (d) { handleIncomingLiveEvent('member', d); });
          socket.on('join', function (d) { handleIncomingLiveEvent('join', d); });
          socket.on('chat', function (d) { handleIncomingLiveEvent('chat', d); });
          socket.on('like', function (d) { handleIncomingLiveEvent('like', d); });
          socket.on('gift', function (d) { handleIncomingLiveEvent('gift', d); });
          socket.on('follow', function (d) { handleIncomingLiveEvent('follow', d); });
        } catch (err) {}
      }

      // ================================================================
      // 7. TIME-OF-DAY ATMOSPHERE PALETTE
      // ================================================================
      function getAtmosphere() {
        var mode = state.timeMode;
        if (mode === 'auto') {
          var p = state.cyclePhase;
          if (p < 0.30) mode = 'morning';
          else if (p < 0.58) mode = 'afternoon';
          else if (p < 0.78) mode = 'sunset';
          else mode = 'night';
        }
        if (mode === 'afternoon') {
          return {
            mode: 'afternoon',
            skyTop: '#38bdf8', skyBot: '#bae6fd',
            mtnFar: '#60a5fa', mtnNear: '#34d399',
            grassTop: '#65a30d', grassBot: '#4d7c0f',
            tint: 'rgba(255, 250, 220, 0.04)',
            isNight: false, lanternGlow: 0.0
          };
        }
        if (mode === 'sunset') {
          return {
            mode: 'sunset',
            skyTop: '#7c2d12', skyBot: '#fb923c',
            mtnFar: '#9a3412', mtnNear: '#3f6212',
            grassTop: '#65a30d', grassBot: '#3f6212',
            tint: 'rgba(251, 146, 60, 0.17)',
            isNight: false, lanternGlow: 0.75
          };
        }
        if (mode === 'night') {
          return {
            mode: 'night',
            skyTop: '#0f172a', skyBot: '#1e3a5f',
            mtnFar: '#1e293b', mtnNear: '#14532d',
            grassTop: '#365314', grassBot: '#1a2e05',
            tint: 'rgba(15, 23, 42, 0.38)',
            isNight: true, lanternGlow: 1.0
          };
        }
        // Default: Pagi Cerah
        return {
          mode: 'morning',
          skyTop: '#0ea5e9', skyBot: '#e0f2fe',
          mtnFar: '#5b8fb9', mtnNear: '#2f855a',
          grassTop: '#74b83e', grassBot: '#569930',
          tint: 'rgba(254, 249, 195, 0.05)',
          isNight: false, lanternGlow: 0.15
        };
      }

      // ================================================================
      // 8. CANVAS RENDERING HELPERS (Painterly Indonesian Village)
      // ================================================================
      function drawRoundedRect(x, y, w, h, r) {
        var rad = Math.min(r, w * 0.5, h * 0.5);
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.lineTo(x + w - rad, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
        ctx.lineTo(x + w, y + h - rad);
        ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
        ctx.lineTo(x + rad, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
        ctx.lineTo(x, y + rad);
        ctx.quadraticCurveTo(x, y, x + rad, y);
        ctx.closePath();
      }

      function drawSkyAndMountains(atmo, t) {
        var skyGrad = ctx.createLinearGradient(0, 0, 0, 128);
        skyGrad.addColorStop(0, atmo.skyTop);
        skyGrad.addColorStop(1, atmo.skyBot);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, WORLD_W, 132);

        // Sun or Moon
        if (atmo.isNight) {
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(462, 42, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = atmo.skyTop;
          ctx.beginPath();
          ctx.arc(469, 38, 14, 0, Math.PI * 2);
          ctx.fill();
          // Twinkling stars
          ctx.fillStyle = '#fef08a';
          for (var s = 0; s < 16; s++) {
            var sx = (s * 73 + 21) % WORLD_W;
            var sy = 12 + (s * 29) % 62;
            var alpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + s));
            ctx.globalAlpha = alpha;
            ctx.fillRect(sx, sy, 2, 2);
          }
          ctx.globalAlpha = 1;
        } else {
          var sunX = atmo.mode === 'sunset' ? 420 : 458;
          var sunY = atmo.mode === 'sunset' ? 76 : 42;
          var sunGlow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 46);
          sunGlow.addColorStop(0, atmo.mode === 'sunset' ? '#fde047' : '#fffbeb');
          sunGlow.addColorStop(0.4, atmo.mode === 'sunset' ? 'rgba(251, 146, 60, 0.55)' : 'rgba(254, 240, 138, 0.45)');
          sunGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = sunGlow;
          ctx.beginPath();
          ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(sunX, sunY, 15, 0, Math.PI * 2);
          ctx.fill();
        }

        // Drifting fluffy clouds
        for (var i = 0; i < state.clouds.length; i++) {
          var c = state.clouds[i];
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.scale(c.scale, c.scale);
          ctx.fillStyle = atmo.isNight ? 'rgba(148, 163, 184, 0.22)' : (atmo.mode === 'sunset' ? 'rgba(254, 215, 170, 0.85)' : 'rgba(255, 255, 255, 0.86)');
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.arc(16, -4, 17, 0, Math.PI * 2);
          ctx.arc(34, 0, 13, 0, Math.PI * 2);
          ctx.arc(17, 5, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Far mountain range (Pegunungan Nusantara)
        ctx.fillStyle = atmo.mtnFar;
        ctx.beginPath();
        ctx.moveTo(0, 120);
        ctx.lineTo(86, 56);
        ctx.lineTo(180, 102);
        ctx.lineTo(290, 44);
        ctx.lineTo(395, 96);
        ctx.lineTo(486, 62);
        ctx.lineTo(WORLD_W, 98);
        ctx.lineTo(WORLD_W, 130);
        ctx.lineTo(0, 130);
        ctx.closePath();
        ctx.fill();

        // Near green foothills
        ctx.fillStyle = atmo.mtnNear;
        ctx.beginPath();
        ctx.moveTo(0, 126);
        ctx.quadraticCurveTo(95, 82, 195, 114);
        ctx.quadraticCurveTo(320, 78, 430, 112);
        ctx.quadraticCurveTo(492, 92, WORLD_W, 114);
        ctx.lineTo(WORLD_W, 136);
        ctx.lineTo(0, 136);
        ctx.closePath();
        ctx.fill();

        // Soaring tiny birds in daytime
        if (!atmo.isNight) {
          ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
          ctx.lineWidth = 1.4;
          for (var b = 0; b < state.birds.length; b++) {
            var bd = state.birds[b];
            var wing = Math.sin(t * 7 + bd.phase) * 3.5;
            ctx.beginPath();
            ctx.moveTo(bd.x - 5, bd.y + wing);
            ctx.quadraticCurveTo(bd.x - 2, bd.y - 2, bd.x, bd.y);
            ctx.quadraticCurveTo(bd.x + 2, bd.y - 2, bd.x + 5, bd.y + wing);
            ctx.stroke();
          }
        }
      }

      function drawMeadowBase(atmo) {
        var grassGrad = ctx.createLinearGradient(0, 112, 0, WORLD_H);
        grassGrad.addColorStop(0, atmo.grassTop);
        grassGrad.addColorStop(0.55, '#68ad3a');
        grassGrad.addColorStop(1, atmo.grassBot);
        ctx.fillStyle = grassGrad;
        ctx.fillRect(0, 112, WORLD_W, WORLD_H - 112);

        // Soft rolling hill contour patches for painterly depth
        ctx.fillStyle = 'rgba(163, 230, 53, 0.14)';
        ctx.beginPath();
        ctx.ellipse(120, 390, 130, 74, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(430, 430, 120, 68, 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(390, 770, 150, 95, -0.08, 0, Math.PI * 2);
        ctx.fill();
      }

      function drawFootpaths() {
        // Crisp 90-degree orthogonal village jalan setapak (no diagonal or tangled paths)
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Outer earthy shadow
        ctx.strokeStyle = '#927248';
        ctx.lineWidth = 24;
        drawFootpathNetworkPath();
        ctx.stroke();

        // Main warm ochre dirt path (Jalan Setapak)
        ctx.strokeStyle = '#e6c896';
        ctx.lineWidth = 18;
        drawFootpathNetworkPath();
        ctx.stroke();

        // Lighter sunny centerline
        ctx.strokeStyle = '#f3dfb8';
        ctx.lineWidth = 8;
        drawFootpathNetworkPath();
        ctx.stroke();

        // Neat stepping pebbles aligned strictly along orthogonal roads
        ctx.fillStyle = '#c4a474';
        var pebbles = [
          [152, 198], [216, 198], [326, 198], [386, 198],
          [214, 316], [308, 316],
          [164, 352], [164, 460], [164, 548],
          [128, 598], [208, 598], [300, 598],
          [342, 356], [342, 460], [342, 562], [342, 646], [342, 768],
          [198, 720], [254, 720]
        ];
        for (var i = 0; i < pebbles.length; i++) {
          ctx.beginPath();
          ctx.ellipse(pebbles[i][0], pebbles[i][1], 4.0, 2.4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      function drawFootpathNetworkPath() {
        ctx.beginPath();
        for (var i = 0; i < EDGES.length; i++) {
          var a = NODES[EDGES[i][0]];
          var b = NODES[EDGES[i][1]];
          // Skip drawing dirt directly across the river bridge water
          if ((EDGES[i][0] === 'bridge_north' && EDGES[i][1] === 'bridge_center') ||
              (EDGES[i][0] === 'bridge_center' && EDGES[i][1] === 'bridge_south')) {
            continue;
          }
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
        }
      }

      function drawRiverBoat(atmo, t, nowMs) {
        var b = state.boat;
        if (!b) return;
        var bob = Math.sin(t * 3.4) * 1.6;
        var tilt = Math.sin(t * 2.2) * 0.035;
        var bx = b.x;
        var by = b.y + bob;

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(tilt);

        // Trailing V-wake ripples behind moving boat
        if (b.phase !== 'docked') {
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
          ctx.lineWidth = 1.6;
          for (var w = 0; w < 2; w++) {
            var spread = 5 + w * 4 + Math.sin(t * 8 + w) * 1.5;
            ctx.beginPath();
            ctx.moveTo(-22 * b.dir, 1);
            ctx.lineTo((-36 - w * 7) * b.dir, -spread);
            ctx.moveTo(-22 * b.dir, 1);
            ctx.lineTo((-36 - w * 7) * b.dir, spread);
            ctx.stroke();
          }
        } else {
          // Gentle docked water ring
          var dr = (t * 0.7) % 1;
          ctx.strokeStyle = 'rgba(224, 242, 254, ' + (0.45 * (1 - dr)).toFixed(2) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(0, 4, 22 + dr * 10, 7 + dr * 3, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Boat water reflection shadow
        ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
        ctx.beginPath();
        ctx.ellipse(0, 7, 25, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.scale(b.dir, 1);

        // Outer wooden boat hull (Perahu Kayu Nusantara)
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.moveTo(-24, -2);
        ctx.quadraticCurveTo(-18, 9, 0, 9);
        ctx.quadraticCurveTo(19, 9, 27, -3);
        ctx.lineTo(22, -6);
        ctx.lineTo(-20, -6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Decorative painted Nusantara hull trim stripe (Red & Gold)
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(-20, 0);
        ctx.quadraticCurveTo(0, 4.5, 23, -1);
        ctx.stroke();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(-18, 2.5);
        ctx.quadraticCurveTo(0, 6.2, 20, 1.5);
        ctx.stroke();

        // Inner wooden deck & benches
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.ellipse(1, -4, 19, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#92400e';
        ctx.fillRect(-12, -6, 5, 4);
        ctx.fillRect(-2, -6, 5, 4);
        ctx.fillRect(8, -6, 5, 4);

        // Tiny bow mast & waving red-white pennant
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(22, -5);
        ctx.lineTo(22, -20);
        ctx.stroke();
        var fw = Math.sin(t * 7) * 1.5;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(22, -20);
        ctx.lineTo(13, -17.5 + fw);
        ctx.lineTo(22, -15);
        ctx.closePath();
        ctx.fill();

        // Animated rowing wooden oar on side when moving
        if (b.phase !== 'docked') {
          var oarAng = Math.sin(t * 6.5) * 0.45;
          ctx.save();
          ctx.translate(-8, -2);
          ctx.rotate(oarAng);
          ctx.strokeStyle = '#eab308';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(0, -4);
          ctx.lineTo(-4, 10);
          ctx.stroke();
          ctx.restore();
        }

        // Warm bow lantern at sunset/night
        if (atmo && atmo.lanternGlow > 0.25) {
          var blg = ctx.createRadialGradient(22, -14, 1, 22, -14, 22);
          blg.addColorStop(0, 'rgba(253, 224, 71, ' + (0.72 * atmo.lanternGlow).toFixed(2) + ')');
          blg.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = blg;
          ctx.beginPath();
          ctx.arc(22, -14, 22, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Draw Seated Villager Passengers inside the Boat!
        var seatXs = [-11, 1, 12];
        for (var p = 0; p < b.passengers.length; p++) {
          var pv = findVillager(b.passengers[p]);
          if (!pv) continue;
          var sx = seatXs[p % seatXs.length];
          var sc = Math.min(1.05, Math.max(0.75, state.charScale * 0.85));
          ctx.save();
          ctx.translate(sx, -5);
          ctx.scale(sc, sc);
          // Seated upper torso
          ctx.fillStyle = pv.shirtColor;
          drawRoundedRect(-5.8, -11, 11.6, 9, 4);
          ctx.fill();
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
          ctx.lineWidth = 0.9;
          ctx.stroke();
          // Circular profile photo head
          var avR = 9.5;
          var avY = -20;
          var img = getCachedAvatarImg(pv.avatarUrl);
          ctx.fillStyle = pv.isVip ? '#facc15' : '#ffffff';
          ctx.beginPath();
          ctx.arc(0, avY, avR + 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.save();
          ctx.beginPath();
          ctx.arc(0, avY, avR, 0, Math.PI * 2);
          ctx.clip();
          if (img) {
            ctx.drawImage(img, -avR, avY - avR, avR * 2, avR * 2);
          } else {
            ctx.fillStyle = pv.badgeBg;
            ctx.fillRect(-avR, avY - avR, avR * 2, avR * 2);
            ctx.fillStyle = '#ffffff';
            ctx.font = '800 9px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(pv.name || 'W').slice(0, 2).toUpperCase(), 0, avY + 0.5);
          }
          ctx.restore();
          // Compact passenger nameplate
          var pName = pv.name.length > 9 ? (pv.name.slice(0, 8) + '…') : pv.name;
          ctx.font = '800 7.5px "Segoe UI", sans-serif';
          var nw = ctx.measureText(pName).width + 8;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          drawRoundedRect(-nw * 0.5, avY - avR - 13, nw, 11, 5.5);
          ctx.fill();
          ctx.fillStyle = '#fef9c3';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pName, 0, avY - avR - 7.3);
          ctx.restore();
        }

        ctx.restore();
      }

      function drawRiverDermaga(atmo, t) {
        var dx = DERMAGA_X;
        var waterY = DERMAGA_WATER_Y;
        var pierTop = waterY + 5;
        var pierBot = 296;
        ctx.save();

        // Pier shadow on river water
        ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
        ctx.fillRect(dx - 16, pierTop + 2, 32, pierBot - pierTop);

        // Wooden pilings anchored into riverbed
        ctx.fillStyle = '#451a03';
        ctx.fillRect(dx - 15, pierTop - 2, 4.5, 26);
        ctx.fillRect(dx + 10.5, pierTop - 2, 4.5, 26);

        // Weathered wooden deck planks
        ctx.fillStyle = '#92400e';
        drawRoundedRect(dx - 16, pierTop, 32, pierBot - pierTop, 3);
        ctx.fill();
        for (var py = pierTop + 2; py < pierBot - 2; py += 5) {
          ctx.fillStyle = (Math.floor(py) % 2 === 0) ? '#b45309' : '#a16207';
          ctx.fillRect(dx - 14.5, py, 29, 3.6);
        }

        // Mooring bollards & coiled rope on left/right corners
        ctx.fillStyle = '#78350f';
        ctx.fillRect(dx - 17, pierTop - 4, 5, 7);
        ctx.fillRect(dx + 12, pierTop - 4, 5, 7);
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(dx - 17, pierTop - 1);
        ctx.lineTo(dx - 12, pierTop - 1);
        ctx.stroke();

        // Mooring rope tied to boat when docked!
        if (state.boat && state.boat.phase === 'docked') {
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(dx - 14, pierTop - 1);
          ctx.quadraticCurveTo(dx - 18, pierTop - 6, state.boat.x - 16, state.boat.y + 1);
          ctx.stroke();
        }

        // Lantern post on right side of dermaga
        ctx.fillStyle = '#5c2d0c';
        ctx.fillRect(dx + 13, pierTop - 16, 2.8, 17);
        if (atmo && atmo.lanternGlow > 0.2) {
          var dg = ctx.createRadialGradient(dx + 14.5, pierTop - 16, 1, dx + 14.5, pierTop - 16, 26);
          dg.addColorStop(0, 'rgba(253, 224, 71, ' + (0.72 * atmo.lanternGlow).toFixed(2) + ')');
          dg.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = dg;
          ctx.beginPath();
          ctx.arc(dx + 14.5, pierTop - 16, 26, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = (atmo && atmo.lanternGlow > 0.25) ? '#fef08a' : '#e2e8f0';
        ctx.beginPath();
        ctx.arc(dx + 14.5, pierTop - 16, 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        if (state.showLabels) {
          drawLandmarkLabel(dx - 44, pierBot - 4, '⚓ Dermaga');
        }
      }

      function drawRiverAndBridge(t, atmo, nowMs) {
        // Sandy riverbank
        ctx.beginPath();
        for (var x = -10; x <= WORLD_W + 10; x += 12) {
          var y = getRiverY(x);
          if (x === -10) ctx.moveTo(x, y - 24);
          else ctx.lineTo(x, y - 24);
        }
        for (var xr = WORLD_W + 10; xr >= -10; xr -= 12) {
          ctx.lineTo(xr, getRiverY(xr) + 25);
        }
        ctx.closePath();
        ctx.fillStyle = '#c8b282';
        ctx.fill();

        // Sparkling turquoise river water
        ctx.beginPath();
        for (var x2 = -10; x2 <= WORLD_W + 10; x2 += 12) {
          var y2 = getRiverY(x2);
          if (x2 === -10) ctx.moveTo(x2, y2 - 19);
          else ctx.lineTo(x2, y2 - 19);
        }
        for (var xr2 = WORLD_W + 10; xr2 >= -10; xr2 -= 12) {
          ctx.lineTo(xr2, getRiverY(xr2) + 20);
        }
        ctx.closePath();
        var riverGrad = ctx.createLinearGradient(0, 210, 0, 290);
        riverGrad.addColorStop(0, '#0284c7');
        riverGrad.addColorStop(0.5, '#38bdf8');
        riverGrad.addColorStop(1, '#0369a1');
        ctx.fillStyle = riverGrad;
        ctx.fill();

        // Animated flowing water shimmer streaks
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.58)';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        for (var w = 0; w < 14; w++) {
          var wx = ((w * 46 + t * 28) % (WORLD_W + 60)) - 30;
          var lane = (w % 3 - 1) * 8;
          var wy = getRiverY(wx) + lane;
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + 18, getRiverY(wx + 18) + lane);
          ctx.stroke();
        }

        // River rocks & riverbank reeds
        var rocks = [36, 118, 212, 344, 424, 496];
        for (var r = 0; r < rocks.length; r++) {
          var rx = rocks[r];
          var ry = getRiverY(rx) + (r % 2 === 0 ? -21 : 21);
          ctx.fillStyle = '#64748b';
          ctx.beginPath();
          ctx.ellipse(rx, ry, 7, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.ellipse(rx - 1.5, ry - 1.2, 4, 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw Small Wooden Pier (Dermaga Kecil) & Village Boat riding along the river!
        drawRiverDermaga(atmo, t);
        drawRiverBoat(atmo, t, nowMs);

        // Arched Wooden Bridge (Jembatan Kayu) at BRIDGE_X, BRIDGE_Y (boat sails right underneath!)
        var bx = BRIDGE_X;
        var by = BRIDGE_Y;
        ctx.save();
        // Bridge shadow on water
        ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
        ctx.fillRect(bx - 21, by - 22, 44, 54);

        // Wooden planks
        ctx.fillStyle = '#92400e';
        drawRoundedRect(bx - 20, by - 29, 40, 62, 5);
        ctx.fill();
        for (var py = by - 25; py <= by + 27; py += 7) {
          ctx.fillStyle = (Math.floor(py) % 2 === 0) ? '#b45309' : '#a16207';
          ctx.fillRect(bx - 17, py, 34, 5);
        }

        // Left & Right wooden railings + posts
        ctx.fillStyle = '#78350f';
        ctx.fillRect(bx - 21, by - 31, 4, 65);
        ctx.fillRect(bx + 17, by - 31, 4, 65);
        ctx.fillStyle = '#d97706';
        var postYs = [by - 31, by - 10, by + 11, by + 30];
        for (var p = 0; p < postYs.length; p++) {
          ctx.fillRect(bx - 22.5, postYs[p] - 2, 7, 5);
          ctx.fillRect(bx + 15.5, postYs[p] - 2, 7, 5);
        }
        ctx.restore();

        if (state.showLabels) {
          drawLandmarkLabel(76, getRiverY(76) - 22, '🌊 Sungai');
        }
      }

      // ================================================================
      // 8A. AREA KUBURAN WARGA (TPU DESA — TEPAT DI BAWAH POS RONDA)
      // ================================================================
      var CEMETERY_BOX = { x: 24, y: 626, w: 232, h: 74 };

      function getGraveSlotPos(slotIndex) {
        var cols = 7;
        var rows = 2;
        var idx = slotIndex % (cols * rows);
        var col = idx % cols;
        var row = Math.floor(idx / cols);
        return {
          x: CEMETERY_BOX.x + 20 + col * 32,
          y: CEMETERY_BOX.y + 30 + row * 30
        };
      }

      function drawKuburanWarga(atmo, t) {
        var gx = CEMETERY_BOX.x, gy = CEMETERY_BOX.y, gw = CEMETERY_BOX.w, gh = CEMETERY_BOX.h;
        var gateX = 96; // aligned straight below Pos Ronda (pos_ronda x=96, y=598 -> kuburan_gate x=96, y=622)
        ctx.save();

        // Peaceful solemn cemetery lawn (darker mossy green + soft dirt trim)
        ctx.fillStyle = '#3f6212';
        drawRoundedRect(gx - 3, gy - 3, gw + 6, gh + 6, 10);
        ctx.fill();
        ctx.fillStyle = '#4d7c0f';
        drawRoundedRect(gx, gy, gw, gh, 8);
        ctx.fill();

        // Subtle stone footpath leading straight from top gate below Pos Ronda
        ctx.fillStyle = 'rgba(203, 213, 225, 0.38)';
        ctx.fillRect(gateX - 10, gy - 3, 20, 16);

        // Low white-stone village cemetery perimeter wall with TOP entrance gap at x = 96
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        // Top wall split around gateX = 96
        ctx.moveTo(gx, gy);
        ctx.lineTo(gateX - 12, gy);
        ctx.moveTo(gateX + 12, gy);
        ctx.lineTo(gx + gw, gy);
        // Left, bottom, right walls
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx, gy + gh);
        ctx.lineTo(gx + gw, gy + gh);
        ctx.lineTo(gx + gw, gy);
        ctx.stroke();

        // Stone fence pillars along wall
        ctx.fillStyle = '#94a3b8';
        for (var px = gx; px <= gx + gw; px += 46) {
          if (Math.abs(px - gateX) > 16) ctx.fillRect(px - 2.5, gy - 3.5, 5, 7);
          ctx.fillRect(px - 2.5, gy + gh - 3.5, 5, 7);
        }
        // Entrance archway pillars framing gateX = 96
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(gateX - 16, gy - 4.5, 6, 9);
        ctx.fillRect(gateX + 10, gy - 4.5, 6, 9);

        // Kamboja (Frangipani) Grave Tree on top-right corner with white-yellow blossoms
        var kx = gx + gw - 10, ky = gy + 6;
        ctx.fillStyle = '#78350f';
        ctx.fillRect(kx - 2, ky - 8, 4, 12);
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(kx, ky - 11, 10, 0, Math.PI * 2);
        ctx.arc(kx - 7, ky - 8, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef9c3';
        var blossoms = [[kx + 2, ky - 13], [kx - 4, ky - 11], [kx - 1, ky - 7], [kx - 8, ky - 8]];
        for (var bl = 0; bl < blossoms.length; bl++) {
          ctx.beginPath();
          ctx.arc(blossoms[bl][0], blossoms[bl][1], 1.7, 0, Math.PI * 2);
          ctx.fill();
        }

        // Default 2 ancient anonymous old stones if cemetery has no fallen villagers yet
        if (state.graves.length === 0) {
          var sampleSlots = [getGraveSlotPos(0), getGraveSlotPos(1)];
          for (var sg = 0; sg < sampleSlots.length; sg++) {
            var sp = sampleSlots[sg];
            ctx.fillStyle = 'rgba(92, 64, 51, 0.55)';
            ctx.beginPath();
            ctx.ellipse(sp.x, sp.y + 3, 9, 4.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#94a3b8';
            drawRoundedRect(sp.x - 4.5, sp.y - 8, 9, 10, 4);
            ctx.fill();
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(sp.x - 2.5, sp.y - 5, 5, 1.5);
          }
        } else {
          // Render every Fallen Villager's Batu Nisan (Headstone + Name + Mini RIP Flower)!
          for (var g = 0; g < state.graves.length; g++) {
            var gr = state.graves[g];
            ctx.fillStyle = '#6b4f35';
            ctx.beginPath();
            ctx.ellipse(gr.x, gr.y + 3.2, 11.5, 4.8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef9c3';
            ctx.fillRect(gr.x - 5, gr.y + 2, 2, 1.4);
            ctx.fillRect(gr.x + 2, gr.y + 3, 2, 1.4);
            ctx.fillStyle = '#fb7185';
            ctx.fillRect(gr.x - 1, gr.y + 1.5, 2, 1.4);

            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath();
            ctx.moveTo(gr.x - 6, gr.y + 2);
            ctx.lineTo(gr.x - 6, gr.y - 8);
            ctx.quadraticCurveTo(gr.x, gr.y - 14.5, gr.x + 6, gr.y - 8);
            ctx.lineTo(gr.x + 6, gr.y + 2);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 1.0;
            ctx.stroke();

            var gImg = getCachedAvatarImg(gr.avatarUrl);
            if (gImg) {
              ctx.save();
              ctx.globalAlpha = 0.72;
              ctx.beginPath();
              ctx.arc(gr.x, gr.y - 5.2, 3.8, 0, Math.PI * 2);
              ctx.clip();
              ctx.drawImage(gImg, gr.x - 3.8, gr.y - 9.0, 7.6, 7.6);
              ctx.restore();
            } else {
              ctx.fillStyle = '#334155';
              ctx.font = '800 5.5px sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('RIP', gr.x, gr.y - 5.2);
            }

            var gn = String(gr.name || 'Warga');
            if (gn.length > 8) gn = gn.slice(0, 7) + '…';
            ctx.font = '800 6.8px "Segoe UI", sans-serif';
            var gnw = ctx.measureText(gn).width + 6;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
            drawRoundedRect(gr.x - gnw * 0.5, gr.y - 21.5, gnw, 9.5, 4);
            ctx.fill();
            ctx.fillStyle = '#e2e8f0';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(gn, gr.x, gr.y - 16.5);
          }
        }

        // Eerie faint mist wisps floating over TPU Desa at night
        if (atmo && atmo.isNight) {
          for (var mw = 0; mw < 3; mw++) {
            var mx = gx + 42 + mw * 74 + Math.sin(t * 0.9 + mw * 2) * 14;
            var my = gy + 36 + Math.cos(t * 1.1 + mw) * 8;
            ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
            ctx.beginPath();
            ctx.ellipse(mx, my, 24, 6.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();

        if (state.showLabels) {
          drawLandmarkLabel(gx + gw * 0.65, gy - 4, '🪦 Kuburan Warga (' + state.graves.length + ')');
        }
      }

      function drawSawah(t) {
        // Neat 4-plot terraced rice paddies strictly below the y = 720 footpath road!
        var plots = [
          { x: 24,  y: 738, w: 112, h: 56, color: '#a3e635', ripe: true  },
          { x: 144, y: 738, w: 112, h: 56, color: '#65a30d', ripe: false },
          { x: 24,  y: 800, w: 112, h: 54, color: '#84cc16', ripe: false },
          { x: 144, y: 800, w: 112, h: 54, color: '#4d7c0f', ripe: true  }
        ];

        // Single clean earthen bund framing the 4 lower paddy plots
        ctx.fillStyle = '#854d0e';
        drawRoundedRect(18, 732, 244, 128, 12);
        ctx.fill();

        ctx.fillStyle = '#a16207';
        drawRoundedRect(21, 735, 238, 122, 10);
        ctx.fill();

        // Water sheen & swaying rice rows in each paddy plot
        for (var i = 0; i < plots.length; i++) {
          var p = plots[i];
          ctx.fillStyle = p.color;
          drawRoundedRect(p.x, p.y, p.w, p.h, 6);
          ctx.fill();

          ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
          ctx.fillRect(p.x + 3, p.y + 3, p.w - 6, 8);

          ctx.strokeStyle = p.ripe ? '#fde047' : '#bef264';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (var ry = p.y + 12; ry < p.y + p.h - 4; ry += 10) {
            for (var rx = p.x + 8; rx < p.x + p.w - 6; rx += 11) {
              var sway = Math.sin(t * 2.3 + rx * 0.05 + ry * 0.04) * 3.0;
              ctx.moveTo(rx, ry + 5);
              ctx.lineTo(rx + sway, ry - 4);
            }
          }
          ctx.stroke();
        }

        // Cute Scarecrow (Orang-orangan Sawah) standing cleanly on south terrace bund
        var sx = 140, sy = 774;
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(sx, sy + 12);
        ctx.lineTo(sx, sy - 14);
        ctx.moveTo(sx - 11, sy - 5);
        ctx.lineTo(sx + 11, sy - 5);
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(sx - 5, sy - 7, 10, 10);
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.moveTo(sx - 9, sy - 11);
        ctx.lineTo(sx, sy - 20);
        ctx.lineTo(sx + 9, sy - 11);
        ctx.closePath();
        ctx.fill();

        // Bamboo Saung Gazebo standing neatly beside the 4 lower paddy plots
        drawSaung(294, 756);

        if (state.showLabels) {
          drawLandmarkLabel(140, 872, '🌾 Sawah');
        }
      }

      function drawSaung(cx, cy) {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 16, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        // Raised bamboo floor
        ctx.fillStyle = '#a16207';
        ctx.fillRect(cx - 20, cy + 4, 40, 10);
        // Bamboo pillars
        ctx.fillStyle = '#78350f';
        ctx.fillRect(cx - 18, cy - 14, 3, 24);
        ctx.fillRect(cx + 15, cy - 14, 3, 24);
        // Thatched straw roof
        ctx.fillStyle = '#ca8a04';
        ctx.beginPath();
        ctx.moveTo(cx - 26, cy - 10);
        ctx.lineTo(cx, cy - 30);
        ctx.lineTo(cx + 26, cy - 10);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#854d0e';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }

      function drawKolamIkan(t) {
        var cx = POND.cx, cy = POND.cy, rx = POND.rx, ry = POND.ry;
        // Stone rim
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx + 7, ry + 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Decorative border stones
        for (var a = 0; a < 18; a++) {
          var ang = (a / 18) * Math.PI * 2;
          ctx.fillStyle = a % 2 === 0 ? '#94a3b8' : '#cbd5e1';
          ctx.beginPath();
          ctx.ellipse(cx + Math.cos(ang) * (rx + 4), cy + Math.sin(ang) * (ry + 3), 7, 4.5, ang, 0, Math.PI * 2);
          ctx.fill();
        }

        // Clear turquoise pond water
        var pGrad = ctx.createRadialGradient(cx - 14, cy - 10, 8, cx, cy, rx);
        pGrad.addColorStop(0, '#2dd4bf');
        pGrad.addColorStop(0.6, '#0d9488');
        pGrad.addColorStop(1, '#115e59');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // Swimming Koi fish inside pond
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx - 4, ry - 4, 0, 0, Math.PI * 2);
        ctx.clip();

        for (var k = 0; k < state.kois.length; k++) {
          var koi = state.kois[k];
          var kx = cx + Math.cos(koi.angle) * koi.rx;
          var ky = cy + Math.sin(koi.angle) * koi.ry;
          var dx = -Math.sin(koi.angle) * koi.rx * koi.speed;
          var dy = Math.cos(koi.angle) * koi.ry * koi.speed;
          var heading = Math.atan2(dy, dx);
          var tailWag = Math.sin(t * 10 + k * 2) * 2.2;

          ctx.save();
          ctx.translate(kx, ky);
          ctx.rotate(heading);
          ctx.fillStyle = koi.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, koi.size, koi.size * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-koi.size + 1, 0);
          ctx.lineTo(-koi.size - 4.5, -3 + tailWag);
          ctx.lineTo(-koi.size - 4.5, 3 + tailWag);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Gentle expanding water ripples
        var rip = (t * 0.65) % 1;
        ctx.strokeStyle = 'rgba(204, 251, 241, ' + (0.55 * (1 - rip)).toFixed(2) + ')';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(cx + 12, cy - 6, 6 + rip * 22, 4 + rip * 14, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Floating lotus lily pads & pink flower
        var pads = [[cx + 28, cy + 16, 10], [cx + 42, cy + 4, 8], [cx - 20, cy - 22, 9]];
        for (var lp = 0; lp < pads.length; lp++) {
          ctx.fillStyle = '#16a34a';
          ctx.beginPath();
          ctx.arc(pads[lp][0], pads[lp][1], pads[lp][2], 0.3, Math.PI * 2 - 0.25);
          ctx.lineTo(pads[lp][0], pads[lp][1]);
          ctx.closePath();
          ctx.fill();
        }
        // Pink lotus blossom
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.arc(cx + 28, cy + 15, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(cx + 28, cy + 15, 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Wooden Fishing Pier (Dermaga Kayu) on left rim of pond
        ctx.fillStyle = '#78350f';
        ctx.fillRect(cx - rx - 10, cy - 9, 24, 18);
        ctx.fillStyle = '#b45309';
        for (var px = cx - rx - 8; px < cx - rx + 12; px += 5) {
          ctx.fillRect(px, cy - 8, 4, 16);
        }

        if (state.showLabels) {
          drawLandmarkLabel(cx, cy + ry + 18, '🐟 Kolam Ikan');
        }
      }

      function drawSchool(atmo, t) {
        var cx = 100, cy = 144;
        ctx.save();
        // Courtyard shadow
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        drawRoundedRect(cx - 50, cy + 14, 104, 18, 6);
        ctx.fill();

        // Main cream walls
        ctx.fillStyle = '#fefce8';
        ctx.fillRect(cx - 46, cy - 12, 92, 34);
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(cx - 46, cy - 12, 92, 34);

        // Windows (warm glow at sunset/night)
        var winColor = atmo.lanternGlow > 0.4 ? '#fde047' : '#7dd3fc';
        ctx.fillStyle = winColor;
        var winXs = [cx - 38, cx - 22, cx + 12, cx + 28];
        for (var i = 0; i < winXs.length; i++) {
          ctx.fillRect(winXs[i], cy - 4, 10, 12);
          ctx.strokeStyle = '#78350f';
          ctx.strokeRect(winXs[i], cy - 4, 10, 12);
        }

        // Front entrance door
        ctx.fillStyle = '#92400e';
        ctx.fillRect(cx - 6, cy - 2, 12, 24);

        // Red terracotta pitched roof
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(cx - 54, cy - 10);
        ctx.lineTo(cx - 40, cy - 32);
        ctx.lineTo(cx + 40, cy - 32);
        ctx.lineTo(cx + 54, cy - 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(cx - 40, cy - 34, 80, 4);

        // School nameplate sign
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(cx - 24, cy - 20, 48, 10);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 6.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SD DESA', cx, cy - 13);

        // Flagpole + Fluttering Bendera Merah Putih
        var fx = cx + 52, fy = cy + 20;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx, fy - 46);
        ctx.stroke();

        var wave = Math.sin(t * 5) * 2.2;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(fx, fy - 45);
        ctx.quadraticCurveTo(fx + 9, fy - 47 + wave, fx + 18, fy - 44 - wave);
        ctx.lineTo(fx + 18, fy - 38 - wave);
        ctx.quadraticCurveTo(fx + 9, fy - 41 + wave, fx, fy - 39);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(fx, fy - 39);
        ctx.quadraticCurveTo(fx + 9, fy - 41 + wave, fx + 18, fy - 38 - wave);
        ctx.lineTo(fx + 18, fy - 32 - wave);
        ctx.quadraticCurveTo(fx + 9, fy - 35 + wave, fx, fy - 33);
        ctx.closePath();
        ctx.fill();

        ctx.restore();

        if (state.showLabels) {
          drawLandmarkLabel(cx, cy + 34, '🏫 Sekolah');
        }
      }

      function drawMushola(atmo, t, nowMs) {
        var cx = 254, cy = 518;
        var timeSec = typeof t === 'number' ? t : (Date.now() * 0.001);
        var curMs = typeof nowMs === 'number' ? nowMs : Date.now();
        var sheltered = [];
        for (var sv = 0; sv < state.villagers.length; sv++) {
          if (isVillagerInMusholla(state.villagers[sv], curMs)) sheltered.push(state.villagers[sv]);
        }
        var hasShelter = sheltered.length > 0;

        ctx.save();
        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        drawRoundedRect(cx - 42, cy + 16, 86, 16, 6);
        ctx.fill();

        // Sacred glowing protection ring around Musholla when villagers are sheltering inside!
        if (hasShelter) {
          var pulse = 1 + Math.sin(timeSec * 4.5) * 0.06;
          var sg = ctx.createRadialGradient(cx, cy + 8, 12, cx, cy + 8, 66 * pulse);
          sg.addColorStop(0, 'rgba(253, 224, 71, 0.34)');
          sg.addColorStop(0.65, 'rgba(16, 185, 129, 0.22)');
          sg.addColorStop(1, 'rgba(16, 185, 129, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(cx, cy + 8, 66 * pulse, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(110, 231, 183, 0.85)';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.ellipse(cx, cy + 18, 52 * pulse, 20 * pulse, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Walls (clean white-mint)
        ctx.fillStyle = '#f0fdf4';
        ctx.fillRect(cx - 36, cy - 10, 72, 34);
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(cx - 36, cy - 10, 72, 34);

        if (hasShelter) {
          // Open cutaway sanctuary interior showing warm illuminated prayer room & emerald sajadah carpet!
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(cx - 32, cy - 8, 64, 30);
          // Warm interior gradient
          var ig = ctx.createLinearGradient(cx, cy - 8, cx, cy + 22);
          ig.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
          ig.addColorStop(1, 'rgba(254, 243, 199, 0.92)');
          ctx.fillStyle = ig;
          ctx.fillRect(cx - 32, cy - 8, 64, 30);
          // Green prayer carpet (Sajadah) on interior floor
          ctx.fillStyle = '#059669';
          ctx.fillRect(cx - 30, cy + 12, 60, 10);
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 0.8;
          ctx.strokeRect(cx - 29, cy + 13, 58, 8);
          // Inner mihrab arch silhouette on back wall
          ctx.fillStyle = 'rgba(6, 95, 70, 0.22)';
          ctx.beginPath();
          ctx.arc(cx, cy + 2, 11, Math.PI, 0);
          ctx.lineTo(cx + 11, cy + 14);
          ctx.lineTo(cx - 11, cy + 14);
          ctx.closePath();
          ctx.fill();

          // Render sheltered villagers CLEARLY INSIDE the Musholla walls!
          var showMax = Math.min(sheltered.length, 5);
          for (var si = 0; si < showMax; si++) {
            var svl = sheltered[si];
            var sx = svl.x;
            var sy = Math.min(cy + 19, Math.max(cy + 10, svl.y - 4));
            var breath = Math.sin(timeSec * 3.0 + (svl.walkPhase || 0)) * 0.7;
            // Mini seated/standing torso inside Musholla
            ctx.fillStyle = svl.shirtColor || '#2563eb';
            drawRoundedRect(sx - 5.2, sy - 8 + breath, 10.4, 9, 3.5);
            ctx.fill();
            // Circular profile avatar inside Musholla
            var rAv = 7.2 * Math.min(1.1, Math.max(0.82, state.charScale * 0.85));
            var aImg = getCachedAvatarImg(svl.avatarUrl);
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(sx, sy - 14 + breath, rAv + 1.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.save();
            ctx.beginPath();
            ctx.arc(sx, sy - 14 + breath, rAv, 0, Math.PI * 2);
            ctx.clip();
            if (aImg) {
              ctx.drawImage(aImg, sx - rAv, sy - 14 + breath - rAv, rAv * 2, rAv * 2);
            } else {
              ctx.fillStyle = svl.badgeBg || '#047857';
              ctx.fillRect(sx - rAv, sy - 14 + breath - rAv, rAv * 2, rAv * 2);
              ctx.fillStyle = '#ffffff';
              ctx.font = '800 6.5px "Segoe UI", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(String(svl.name || 'W').trim().slice(0, 2).toUpperCase(), sx, sy - 13.7 + breath);
            }
            ctx.restore();
          }

          // Front white pillars framing the open Musholla pavilion so villagers are unmistakably INSIDE
          ctx.fillStyle = '#f0fdf4';
          ctx.fillRect(cx - 36, cy - 10, 5, 34);
          ctx.fillRect(cx + 31, cy - 10, 5, 34);
          ctx.strokeStyle = '#15803d';
          ctx.lineWidth = 1.1;
          ctx.strokeRect(cx - 36, cy - 10, 5, 34);
          ctx.strokeRect(cx + 31, cy - 10, 5, 34);
        } else {
          // Arched entrance (normal closed/ambient view)
          ctx.fillStyle = atmo.lanternGlow > 0.4 ? '#fde047' : '#065f46';
          ctx.beginPath();
          ctx.arc(cx, cy + 8, 9, Math.PI, 0);
          ctx.lineTo(cx + 9, cy + 24);
          ctx.lineTo(cx - 9, cy + 24);
          ctx.closePath();
          ctx.fill();

          // Side arched windows
          ctx.fillStyle = atmo.lanternGlow > 0.4 ? '#fef08a' : '#6ee7b7';
          ctx.fillRect(cx - 27, cy, 10, 12);
          ctx.fillRect(cx + 17, cy, 10, 12);
        }

        // Lower tier emerald Javanese tajug roof (drawn cleanly OVER the interior & sheltered villagers!)
        ctx.fillStyle = '#047857';
        ctx.beginPath();
        ctx.moveTo(cx - 44, cy - 8);
        ctx.lineTo(cx - 26, cy - 24);
        ctx.lineTo(cx + 26, cy - 24);
        ctx.lineTo(cx + 44, cy - 8);
        ctx.closePath();
        ctx.fill();

        // Upper green dome
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(cx, cy - 22, 18, Math.PI, 0);
        ctx.closePath();
        ctx.fill();

        // Golden finial & crescent
        ctx.fillStyle = '#facc15';
        ctx.fillRect(cx - 1.2, cy - 48, 2.4, 10);
        ctx.beginPath();
        ctx.arc(cx, cy - 50, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Bedug drum shelter on left side
        ctx.fillStyle = '#78350f';
        ctx.fillRect(cx - 49, cy + 6, 11, 14);
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.ellipse(cx - 43.5, cy + 12, 4, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Warm glowing lantern at sunset/night
        if (atmo.lanternGlow > 0.2) {
          var lg = ctx.createRadialGradient(cx, cy + 10, 4, cx, cy + 10, 44);
          lg.addColorStop(0, 'rgba(253, 224, 71, ' + (0.55 * atmo.lanternGlow).toFixed(2) + ')');
          lg.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(cx, cy + 10, 44, 0, Math.PI * 2);
          ctx.fill();
        }

        // Live Sanctuary Status Pill above dome when villagers are inside Musholla!
        if (hasShelter) {
          var maxRem = 0;
          for (var mi = 0; mi < sheltered.length; mi++) {
            var rm = Math.max(0, Math.ceil((sheltered[mi].mushollaUntilMs - curMs) / 1000));
            if (rm > maxRem) maxRem = rm;
          }
          var sTag = '🛡️ Di Dalam Musholla (' + sheltered.length + ') • ' + maxRem + 'd';
          ctx.font = '800 8px "Segoe UI", sans-serif';
          var tw = ctx.measureText(sTag).width + 12;
          ctx.fillStyle = 'rgba(6, 78, 59, 0.94)';
          drawRoundedRect(cx - tw * 0.5, cy - 66, tw, 14, 7);
          ctx.fill();
          ctx.strokeStyle = '#6ee7b7';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(sTag, cx, cy - 58.8);
        }

        ctx.restore();

        if (state.showLabels) {
          drawLandmarkLabel(cx, cy + 36, '🕌 Mushola');
        }
      }

      function drawVillageHouse(h, atmo) {
        var cx = h.x, cy = h.y, hw = h.w * 0.5, hh = h.h * 0.5;
        ctx.save();
        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        drawRoundedRect(cx - hw - 4, cy + hh - 8, h.w + 10, 16, 6);
        ctx.fill();

        // House walls
        ctx.fillStyle = h.wall;
        ctx.fillRect(cx - hw + 4, cy - 6, h.w - 8, hh + 6);
        ctx.strokeStyle = 'rgba(120, 53, 15, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - hw + 4, cy - 6, h.w - 8, hh + 6);

        // Wooden door
        ctx.fillStyle = h.door;
        ctx.fillRect(cx - 5, cy + 2, 10, hh - 2);

        // Glowing or sky-reflected windows
        var winFill = atmo.lanternGlow > 0.35 ? '#fde047' : '#93c5fd';
        ctx.fillStyle = winFill;
        ctx.fillRect(cx - hw + 10, cy + 1, 10, 9);
        ctx.fillRect(cx + hw - 20, cy + 1, 10, 9);
        ctx.strokeStyle = '#78350f';
        ctx.strokeRect(cx - hw + 10, cy + 1, 10, 9);
        ctx.strokeRect(cx + hw - 20, cy + 1, 10, 9);

        // Warm night lamp halo
        if (atmo.lanternGlow > 0.3) {
          var halo = ctx.createRadialGradient(cx, cy + 8, 2, cx, cy + 8, 30);
          halo.addColorStop(0, 'rgba(253, 224, 71, ' + (0.42 * atmo.lanternGlow).toFixed(2) + ')');
          halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(cx, cy + 8, 30, 0, Math.PI * 2);
          ctx.fill();
        }

        // Pitched Nusantara terracotta roof
        ctx.fillStyle = h.roof;
        ctx.beginPath();
        ctx.moveTo(cx - hw - 5, cy - 4);
        ctx.lineTo(cx - hw + 10, cy - hh - 8);
        ctx.lineTo(cx + hw - 10, cy - hh - 8);
        ctx.lineTo(cx + hw + 5, cy - 4);
        ctx.closePath();
        ctx.fill();

        // Roof ridge highlight
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - hw + 11, cy - hh - 7);
        ctx.lineTo(cx + hw - 11, cy - hh - 7);
        ctx.stroke();

        ctx.restore();
      }

      // ================================================================
      // 8B. WARUNG DESA, KOPERASI DESA MERAH PUTIH & KANDANG TERNAK
      // ================================================================
      function drawWarungDesa(atmo, t) {
        var cx = 452, cy = 358;
        ctx.save();

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
        drawRoundedRect(cx - 46, cy + 16, 94, 18, 6);
        ctx.fill();

        // Wooden porch floor
        ctx.fillStyle = '#a16207';
        drawRoundedRect(cx - 42, cy + 14, 84, 14, 4);
        ctx.fill();

        // Warm cream walls + lower wooden planks
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(cx - 40, cy - 10, 80, 28);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(cx - 40, cy + 9, 80, 9);
        ctx.strokeStyle = 'rgba(120, 53, 15, 0.5)';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - 40, cy - 10, 80, 28);

        // Open Warung counter window (dark cozy interior or warm yellow glow)
        ctx.fillStyle = atmo.lanternGlow > 0.3 ? '#fef08a' : '#451a03';
        ctx.fillRect(cx - 33, cy - 4, 44, 16);

        // Glass Display Case (Etalase Kaca) with colorful snacks & gorengan
        ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
        ctx.fillRect(cx - 31, cy + 1, 24, 11);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - 31, cy + 1, 24, 11);
        // Snacks & bottles inside etalase
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(cx - 28, cy + 7, 5, 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(cx - 21, cy + 5, 4, 6);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(cx - 15, cy + 6, 4, 5);
        // Coffee thermos & jars on counter
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(cx - 3, cy + 3, 5, 8);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(cx + 4, cy + 5, 5, 6);

        // Doorway on right side
        ctx.fillStyle = '#78350f';
        ctx.fillRect(cx + 16, cy - 4, 16, 22);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(cx + 19, cy + 7, 1.4, 0, Math.PI * 2);
        ctx.fill();

        // Hanging snack sachets (Jajanan Rentengan) gently swaying
        var sachetColors = ['#ef4444', '#facc15', '#38bdf8', '#22c55e', '#f97316'];
        for (var s = 0; s < 5; s++) {
          var sx = cx - 30 + s * 7.5;
          var sway = Math.sin(t * 2.6 + s * 0.9) * 0.9;
          ctx.fillStyle = sachetColors[s];
          ctx.fillRect(sx + sway, cy - 5, 4.2, 5.5);
        }

        // Striped Warung Canopy Awning (Kanopi Hijau-Putih)
        var stripes = 8;
        var awX = cx - 44, awW = 88, sw = awW / stripes;
        for (var st = 0; st < stripes; st++) {
          ctx.fillStyle = st % 2 === 0 ? '#16a34a' : '#fef9c3';
          ctx.beginPath();
          ctx.moveTo(awX + st * sw, cy - 11);
          ctx.lineTo(awX + (st + 1) * sw, cy - 11);
          ctx.lineTo(awX + (st + 1) * sw + 1, cy - 3);
          ctx.lineTo(awX + st * sw - 1, cy - 3);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(20, 83, 45, 0.5)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(awX, cy - 11, awW, 8);

        // Warm hanging lightbulb under awning at dusk/night
        if (atmo.lanternGlow > 0.25) {
          var bulbGlow = ctx.createRadialGradient(cx - 10, cy + 2, 2, cx - 10, cy + 2, 34);
          bulbGlow.addColorStop(0, 'rgba(254, 240, 138, ' + (0.65 * atmo.lanternGlow).toFixed(2) + ')');
          bulbGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = bulbGlow;
          ctx.beginPath();
          ctx.arc(cx - 10, cy + 2, 34, 0, Math.PI * 2);
          ctx.fill();
        }

        // Pitched terracotta roof
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.moveTo(cx - 47, cy - 10);
        ctx.lineTo(cx - 34, cy - 30);
        ctx.lineTo(cx + 34, cy - 30);
        ctx.lineTo(cx + 47, cy - 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#d97706';
        ctx.fillRect(cx - 34, cy - 32, 68, 3.5);

        // Warung signboard on roof fascia
        ctx.fillStyle = '#15803d';
        drawRoundedRect(cx - 30, cy - 23, 60, 11, 3);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 6.8px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('WARUNG DESA', cx, cy - 17.3);

        // Wooden long bench (Bangku Panjang) in front of the warung
        ctx.fillStyle = '#78350f';
        ctx.fillRect(cx - 34, cy + 22, 38, 4.5);
        ctx.fillRect(cx - 31, cy + 26, 3, 4);
        ctx.fillRect(cx - 2, cy + 26, 3, 4);

        ctx.restore();

        if (state.showLabels) {
          drawLandmarkLabel(cx, cy + 39, '🏪 Warung Desa');
        }
      }

      function drawKoperasiMerahPutih(atmo, t) {
        var cx = 434, cy = 148;
        ctx.save();

        if (kopdesImgReady && kopdesImg.naturalWidth > 0) {
          var kRatio = kopdesImg.naturalWidth / Math.max(1, kopdesImg.naturalHeight);
          var kw = 152;
          var kh = kw / kRatio;
          var kBottom = cy + 31;

          // Ground shadow under building terrace
          ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
          ctx.beginPath();
          ctx.ellipse(cx - 2, kBottom - 3, kw * 0.45, 9, 0, 0, Math.PI * 2);
          ctx.fill();

          // Warm night interior/spotlight glow behind storefront
          if (atmo.lanternGlow > 0.25) {
            var kNightHalo = ctx.createRadialGradient(cx, cy + 4, 8, cx, cy + 4, 66);
            kNightHalo.addColorStop(0, 'rgba(254, 240, 138, ' + (0.48 * atmo.lanternGlow).toFixed(2) + ')');
            kNightHalo.addColorStop(1, 'rgba(254, 240, 138, 0)');
            ctx.fillStyle = kNightHalo;
            ctx.beginPath();
            ctx.arc(cx, cy + 4, 66, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.drawImage(kopdesImg, cx - kw * 0.5, kBottom - kh, kw, kh);
          ctx.restore();
          if (state.showLabels) {
            drawLandmarkLabel(cx, cy + 40, '🏛️ Kopdes Merah Putih');
          }
          return;
        }

        // Fallback vector Koperasi Merah Putih while kopdes.png loads
        // Ground shadow & paved front concrete terrace
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
        drawRoundedRect(cx - 58, cy + 18, 118, 18, 6);
        ctx.fill();

        ctx.fillStyle = '#cbd5e1';
        drawRoundedRect(cx - 54, cy + 16, 108, 14, 4);
        ctx.fill();
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(cx - 20, cy + 24, 40, 6); // Front entrance steps

        // Crisp White Modern Building Walls
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 52, cy - 14, 104, 34);
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(cx - 52, cy - 14, 104, 34);

        // Bold Red Architectural Pillars (Left, Inner, Right)
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(cx - 52, cy - 14, 6, 34);
        ctx.fillRect(cx + 46, cy - 14, 6, 34);
        ctx.fillRect(cx - 18, cy - 8, 4, 28);
        ctx.fillRect(cx + 14, cy - 8, 4, 28);

        // Lower Crimson Wainscoting Trim
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(cx - 52, cy + 14, 104, 6);

        // Glass Storefront Display Windows (left & right wings) with cooperative shelves
        var winBg = atmo.lanternGlow > 0.35 ? '#fef08a' : '#bae6fd';
        var wings = [cx - 43, cx + 21];
        for (var w = 0; w < wings.length; w++) {
          var wx = wings[w];
          ctx.fillStyle = winBg;
          ctx.fillRect(wx, cy - 4, 22, 16);
          ctx.strokeStyle = '#991b1b';
          ctx.lineWidth = 1;
          ctx.strokeRect(wx, cy - 4, 22, 16);
          // Cooperative goods display shelves inside
          ctx.fillStyle = 'rgba(220, 38, 38, 0.55)';
          ctx.fillRect(wx + 2, cy + 3, 18, 2);
          ctx.fillRect(wx + 2, cy + 8, 18, 2);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(wx + 4, cy + 0.5, 4, 2.5);
          ctx.fillStyle = '#16a34a';
          ctx.fillRect(wx + 11, cy + 0.5, 5, 2.5);
        }

        // Double Glass Sliding Entrance Doors in Center
        ctx.fillStyle = atmo.lanternGlow > 0.35 ? '#fde047' : '#7dd3fc';
        ctx.fillRect(cx - 12, cy - 4, 24, 24);
        ctx.strokeStyle = '#b91c1c';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(cx - 12, cy - 4, 24, 24);
        ctx.beginPath();
        ctx.moveTo(cx, cy - 4);
        ctx.lineTo(cx, cy + 20);
        ctx.stroke();
        // Door handles
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 3, cy + 6, 1.5, 6);
        ctx.fillRect(cx + 1.5, cy + 6, 1.5, 6);

        // Red-and-White Striped Entrance Awning above doors
        for (var a = 0; a < 6; a++) {
          ctx.fillStyle = a % 2 === 0 ? '#dc2626' : '#ffffff';
          ctx.fillRect(cx - 15 + a * 5, cy - 8, 5, 4.5);
        }

        // Pitched Official Red Roof
        ctx.fillStyle = '#991b1b';
        ctx.beginPath();
        ctx.moveTo(cx - 58, cy - 26);
        ctx.lineTo(cx - 42, cy - 42);
        ctx.lineTo(cx + 42, cy - 42);
        ctx.lineTo(cx + 58, cy - 26);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(cx - 42, cy - 44, 84, 3.5);

        // Iconic Crimson-Red Fascia Signboard: "KOPERASI DESA MERAH PUTIH"
        ctx.fillStyle = '#dc2626';
        drawRoundedRect(cx - 55, cy - 28, 110, 17, 3);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Thin white accent stripe along bottom of red banner (Merah-Putih identity)
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 54, cy - 13, 108, 2);

        // Golden Garuda / Koperasi Crest Badge on left of fascia
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(cx - 44, cy - 20, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.arc(cx - 44, cy - 20, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(cx - 44, cy - 20, 1.2, 0, Math.PI * 2);
        ctx.fill();

        // Crisp Official Two-Line Lettering
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '900 6.8px "Segoe UI", Roboto, sans-serif';
        ctx.fillText('KOPERASI DESA', cx + 4, cy - 23.2);
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 7.2px "Segoe UI", Roboto, sans-serif';
        ctx.fillText('MERAH PUTIH', cx + 4, cy - 16.0);

        // Warm Night Interior & Sign Halo
        if (atmo.lanternGlow > 0.25) {
          var khalo = ctx.createRadialGradient(cx, cy + 4, 6, cx, cy + 4, 52);
          khalo.addColorStop(0, 'rgba(254, 240, 138, ' + (0.48 * atmo.lanternGlow).toFixed(2) + ')');
          khalo.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = khalo;
          ctx.beginPath();
          ctx.arc(cx, cy + 4, 52, 0, Math.PI * 2);
          ctx.fill();
        }

        // Fluttering Bendera Merah Putih beside Koperasi
        var fx = cx + 56, fy = cy + 20;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx, fy - 42);
        ctx.stroke();

        var wave = Math.sin(t * 5.2 + 1.1) * 2.0;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(fx, fy - 41);
        ctx.quadraticCurveTo(fx + 8, fy - 43 + wave, fx + 16, fy - 40 - wave);
        ctx.lineTo(fx + 16, fy - 35 - wave);
        ctx.quadraticCurveTo(fx + 8, fy - 38 + wave, fx, fy - 36);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(fx, fy - 36);
        ctx.quadraticCurveTo(fx + 8, fy - 38 + wave, fx + 16, fy - 35 - wave);
        ctx.lineTo(fx + 16, fy - 30 - wave);
        ctx.quadraticCurveTo(fx + 8, fy - 33 + wave, fx, fy - 31);
        ctx.closePath();
        ctx.fill();

        ctx.restore();

        if (state.showLabels) {
          drawLandmarkLabel(cx, cy + 40, '🏛️ Kopdes Merah Putih');
        }
      }

      // Kandang Ternak (Pasture + Back Fence + Barn + Sapi & Kambing + Front Fence)
      function drawKandangPastureAndBackFence() {
        var px = 374, py = 762, pw = 142, ph = 94;
        ctx.save();

        // Lush pasture floor with earthy trampling patch near barn
        ctx.fillStyle = '#5c942b';
        drawRoundedRect(px - 4, py - 4, pw + 8, ph + 8, 12);
        ctx.fill();
        ctx.fillStyle = '#74ad38';
        drawRoundedRect(px, py, pw, ph, 10);
        ctx.fill();
        // Warm dirt patch under feeding area
        ctx.fillStyle = 'rgba(161, 98, 7, 0.36)';
        ctx.beginPath();
        ctx.ellipse(466, 792, 42, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(412, 824, 28, 14, -0.1, 0, Math.PI * 2);
        ctx.fill();

        // Little grass tufts inside paddock
        ctx.strokeStyle = '#3f6212';
        ctx.lineWidth = 1.4;
        var tufts = [[392, 800], [434, 832], [486, 822], [408, 844], [462, 842]];
        for (var i = 0; i < tufts.length; i++) {
          var gx = tufts[i][0], gy = tufts[i][1];
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx - 3, gy - 5);
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx + 1, gy - 6);
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx + 4, gy - 4);
          ctx.stroke();
        }

        // Back & Side wooden fence rails (pagar kayu belakang & samping)
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        // Top rail
        ctx.moveTo(px, py + 4);
        ctx.lineTo(px + pw, py + 4);
        ctx.moveTo(px, py + 11);
        ctx.lineTo(px + pw, py + 11);
        // Right rail
        ctx.moveTo(px + pw, py + 4);
        ctx.lineTo(px + pw, py + ph);
        // Left rail with gate gap facing kandang_yard (364, 814) at y=800..826
        ctx.moveTo(px, py + 4);
        ctx.lineTo(px, py + 38);
        ctx.moveTo(px, py + 64);
        ctx.lineTo(px, py + ph);
        ctx.stroke();

        // Back fence wooden posts
        ctx.fillStyle = '#78350f';
        for (var fx = px; fx <= px + pw; fx += 24) {
          ctx.fillRect(fx - 2.2, py - 4, 4.4, 18);
        }
        // Right side fence posts
        for (var fy = py + 24; fy <= py + ph; fy += 24) {
          ctx.fillRect(px + pw - 2.2, fy - 6, 4.4, 16);
        }
        // Left gate posts
        ctx.fillRect(px - 2.4, py + 32, 4.8, 16);
        ctx.fillRect(px - 2.4, py + 60, 4.8, 16);

        ctx.restore();
      }

      function drawKandangBarn(atmo, t) {
        var bx = 474, by = 760;
        ctx.save();

        // Barn shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
        drawRoundedRect(bx - 42, by + 12, 84, 14, 5);
        ctx.fill();

        // Back timber wall & interior dark stall
        ctx.fillStyle = '#451a03';
        ctx.fillRect(bx - 36, by - 12, 72, 28);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(bx - 36, by - 12, 72, 6);

        // Golden Haystack (Tumpukan Jerami) inside barn
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.ellipse(bx - 16, by + 12, 16, 10, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(bx - 18, by + 9, 10, 6, 0, Math.PI, 0);
        ctx.fill();

        // Wooden Grass Feeding Trough (Palung Rumput Segar)
        ctx.fillStyle = '#92400e';
        ctx.fillRect(bx + 2, by + 7, 30, 10);
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(bx + 17, by + 7, 13, 4.5, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#86efac';
        ctx.beginPath();
        ctx.ellipse(bx + 15, by + 6, 8, 2.5, 0, Math.PI, 0);
        ctx.fill();

        // Sturdy Wooden Support Posts
        ctx.fillStyle = '#92400e';
        ctx.fillRect(bx - 36, by - 14, 4.5, 32);
        ctx.fillRect(bx - 2, by - 14, 4, 32);
        ctx.fillRect(bx + 31.5, by - 14, 4.5, 32);

        // Warm hanging barn lantern at dusk/night
        if (atmo.lanternGlow > 0.25) {
          var bglow = ctx.createRadialGradient(bx, by + 2, 2, bx, by + 2, 34);
          bglow.addColorStop(0, 'rgba(253, 224, 71, ' + (0.58 * atmo.lanternGlow).toFixed(2) + ')');
          bglow.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = bglow;
          ctx.beginPath();
          ctx.arc(bx, by + 2, 34, 0, Math.PI * 2);
          ctx.fill();
        }

        // Pitched Rustic Wooden/Thatched Kandang Roof
        ctx.fillStyle = '#a16207';
        ctx.beginPath();
        ctx.moveTo(bx - 44, by - 10);
        ctx.lineTo(bx - 30, by - 28);
        ctx.lineTo(bx + 30, by - 28);
        ctx.lineTo(bx + 44, by - 10);
        ctx.closePath();
        ctx.fill();
        // Corrugated / thatch rib lines
        ctx.strokeStyle = 'rgba(69, 26, 3, 0.35)';
        ctx.lineWidth = 1;
        for (var rx = bx - 26; rx <= bx + 26; rx += 9) {
          ctx.beginPath();
          ctx.moveTo(rx, by - 27);
          ctx.lineTo(rx * 1.0 + (rx - bx) * 0.28, by - 10);
          ctx.stroke();
        }
        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(bx - 30, by - 30, 60, 3);

        ctx.restore();
      }

      function drawLivestockAnimal(a, t, nowMs) {
        var nowT = nowMs || Date.now();
        var isStriking = !!(a.isDonated && nowT < (a.strikeAnimUntilMs || 0));
        var isGuarding = !!(a.isDonated && (a.guarding || isStriking));
        var isCow = (a.kind === 'cow');
        var isLion = (a.kind === 'lion');
        var dir4 = a.dir4 || (a.dir >= 0 ? 'right' : 'left');
        var isVert = (dir4 === 'up' || dir4 === 'down');
        var stepRate = isGuarding ? 14.0 : 6.5;
        var walkBob = a.graze ? 0 : Math.abs(Math.sin(t * stepRate + a.phase)) * (isGuarding ? 2.0 : 0.8);
        var legSwing = a.graze ? 0 : Math.sin(t * stepRate + a.phase) * (isGuarding ? 3.8 : 2.5);
        var tailSwish = Math.sin(t * 4.5 + a.phase) * 3.0;
        var headDrop = a.graze ? (3.5 + Math.sin(t * 3.8 + a.phase) * 1.2) : 0;

        var animalScale = isLion ? (state.lionScale || 1.0) : (isCow ? (state.cowScale || 1.0) : (state.goatScale || 1.0));

        // GPU-lightweight pounce / lunge kinematics during strike (pure math, zero gradients/blur)
        var pounceP = 0;
        var lungeX = 0;
        var lungeY = 0;
        var pounceHop = 0;
        var pounceScaleX = 1.0;
        var pounceScaleY = 1.0;
        var pounceTilt = 0;
        var sdx = (typeof a.strikeDirX === 'number') ? a.strikeDirX : (a.dir >= 0 ? 1 : -1);
        var sdy = (typeof a.strikeDirY === 'number') ? a.strikeDirY : 0;
        if (isStriking) {
          var sDur = Math.max(180, a.strikeDurationMs || 460);
          var sStart = a.strikeStartMs || ((a.strikeAnimUntilMs || nowT) - sDur);
          pounceP = Math.max(0, Math.min(1, (nowT - sStart) / sDur));
          var maxLunge = isLion ? 18 : (isCow ? 14 : 13);
          var maxHop = isLion ? 16 : (isCow ? 10 : 12);
          if (pounceP < 0.18) {
            // Brief crouch / wind-up
            var wp = pounceP / 0.18;
            lungeX = -sdx * 3.5 * wp;
            lungeY = -sdy * 2.5 * wp;
            pounceScaleX = 1.0 + 0.08 * wp;
            pounceScaleY = 1.0 - 0.12 * wp;
          } else if (pounceP < 0.62) {
            // Explosive forward pounce arc toward target
            var lp = (pounceP - 0.18) / 0.44;
            var arc = Math.sin(lp * Math.PI);
            var thrust = Math.sin(Math.min(1, lp * 1.25) * (Math.PI * 0.5));
            lungeX = sdx * maxLunge * thrust;
            lungeY = sdy * (maxLunge * 0.72) * thrust;
            pounceHop = arc * maxHop;
            pounceScaleX = 1.0 + 0.14 * arc;
            pounceScaleY = 1.0 - 0.08 * arc;
            pounceTilt = (sdx >= 0 ? 1 : -1) * (isLion ? 0.15 : 0.11) * arc;
          } else {
            // Smooth landing & settle
            var sp = (pounceP - 0.62) / 0.38;
            var easeBack = 1.0 - sp;
            lungeX = sdx * maxLunge * easeBack * 0.65;
            lungeY = sdy * (maxLunge * 0.72) * easeBack * 0.65;
            var settleSq = Math.sin(sp * Math.PI) * 0.07;
            pounceScaleX = 1.0 + settleSq;
            pounceScaleY = 1.0 - settleSq;
          }
        }

        // Guardian aura ring beneath donated protector livestock
        if (a.isDonated) {
          ctx.save();
          var auraPulse = 0.5 + 0.5 * Math.sin(t * (isGuarding ? 10 : 3.2) + a.phase);
          var baseRx = isLion ? 20.0 : (isCow ? 18.0 : 14.0);
          var baseRy = isLion ? 7.4 : (isCow ? 6.8 : 5.2);
          var auraRx = (baseRx + (isStriking ? (4.0 + pounceP * 8.0) : auraPulse * 2.0)) * animalScale;
          var auraRy = (baseRy + (isStriking ? (1.8 + pounceP * 3.0) : auraPulse * 0.9)) * animalScale;
          ctx.strokeStyle = isStriking
            ? (isLion ? 'rgba(251, 191, 36, 0.92)' : 'rgba(52, 211, 153, 0.90)')
            : (isGuarding ? (isLion ? 'rgba(245, 158, 11, 0.85)' : 'rgba(52, 211, 153, 0.72)') : (isLion ? 'rgba(251, 191, 36, 0.55)' : 'rgba(250, 204, 21, 0.36)'));
          ctx.lineWidth = isStriking ? 2.2 : (isGuarding ? 1.9 : (isLion ? 1.4 : 1.1));
          ctx.beginPath();
          ctx.ellipse(a.x + lungeX * 0.55, a.y + 2 + lungeY * 0.55, auraRx, auraRy, 0, 0, Math.PI * 2);
          ctx.stroke();
          if (isStriking && pounceP < 0.75) {
            ctx.fillStyle = isLion ? 'rgba(251, 191, 36, 0.20)' : 'rgba(52, 211, 153, 0.18)';
            ctx.fill();
          }
          ctx.restore();
        }

        // Render animated 4-directional GIF asset using monotonic animClockMs (prevents GIF frame jumps)
        var animMs = (typeof a.animClockMs === 'number')
          ? a.animClockMs
          : ((t * 1000 * (a.graze ? 0.28 : (isGuarding ? 1.75 : 1.0))) + (a.phase || 0) * 420);
        var gifInfo = getTernakGifDrawInfo(a.kind || 'goat', dir4, animMs);
        var labelTopY = a.y - 29 * animalScale;

        if (gifInfo) {
          var baseH = isLion ? (isVert ? 42 : 38) : (isCow ? (isVert ? 38 : 35) : (isVert ? 31 : 29));
          var targetH = baseH * animalScale;
          var drawW = targetH * (gifInfo.w / Math.max(1, gifInfo.h));
          var drawH = targetH;
          labelTopY = a.y - drawH - 7;

          ctx.save();
          // Ground shadow stays anchored on ground & tightens slightly while airborne during pounce
          var airScale = Math.max(0.68, 1.0 - pounceHop * 0.018);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
          ctx.beginPath();
          ctx.ellipse(
            a.x + lungeX,
            a.y + 2 + lungeY,
            Math.max(6, drawW * 0.36 * airScale),
            (isLion ? 5.4 : (isCow ? 5.0 : 3.8)) * animalScale * airScale,
            0, 0, Math.PI * 2
          );
          ctx.fill();

          ctx.translate(a.x + lungeX, a.y + 2 + lungeY - pounceHop - (isGuarding && !isStriking ? walkBob : 0));
          if (pounceTilt !== 0) ctx.rotate(pounceTilt);
          ctx.scale((gifInfo.flipX ? -1 : 1) * pounceScaleX, pounceScaleY);
          ctx.drawImage(gifInfo.img, -drawW * 0.5, -drawH, drawW, drawH);
          ctx.restore();

          // GPU-lightweight claw slash / impact burst strokes when pouncing on a runaway/threat
          if (isStriking && pounceP >= 0.20 && pounceP <= 0.78) {
            var fxP = (pounceP - 0.20) / 0.58;
            var fxAlpha = Math.max(0, 1.0 - fxP * fxP);
            var hitX = (typeof a.strikeHitX === 'number') ? a.strikeHitX : (a.x + sdx * 22);
            var hitY = ((typeof a.strikeHitY === 'number') ? a.strikeHitY : (a.y + sdy * 16)) - 14 * animalScale;
            var slashR = (isLion ? 18 : 13) * animalScale;

            ctx.save();
            ctx.globalAlpha = fxAlpha;
            ctx.lineCap = 'round';
            if (isLion) {
              // 3 crisp golden lion claw slash arcs (super fast 3-stroke path)
              var slashSweep = Math.min(1, fxP * 2.1);
              var flipS = sdx >= 0 ? 1 : -1;
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = Math.max(1.8, 2.6 * animalScale * (1 - fxP * 0.45));
              for (var cl = -1; cl <= 1; cl++) {
                var offY = cl * 5.2 * animalScale;
                var x0 = hitX - flipS * slashR * 0.65;
                var y0 = hitY - slashR * 0.45 + offY;
                var x1 = hitX + flipS * slashR * (0.75 * slashSweep - 0.15);
                var y1 = hitY + slashR * (0.55 * slashSweep - 0.05) + offY;
                var cx = hitX + flipS * slashR * 0.12;
                var cy = hitY - slashR * 0.18 + offY;
                ctx.beginPath();
                ctx.moveTo(x0, y0);
                ctx.quadraticCurveTo(cx, cy, x1, y1);
                ctx.stroke();
              }
              // Expanding thin amber impact ring
              ctx.strokeStyle = '#f59e0b';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(hitX, hitY, slashR * (0.45 + fxP * 0.85), 0, Math.PI * 2);
              ctx.stroke();
            } else {
              // Crisp emerald/gold headbutt shockwave crescent + 4 radial impact speed-lines
              var angle = Math.atan2(sdy, sdx);
              ctx.strokeStyle = '#6ee7b7';
              ctx.lineWidth = Math.max(1.8, 2.4 * animalScale * (1 - fxP * 0.4));
              ctx.beginPath();
              ctx.arc(hitX, hitY, slashR * (0.55 + fxP * 0.65), angle - 0.95, angle + 0.95);
              ctx.stroke();

              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 1.5;
              var innerR = slashR * (0.40 + fxP * 0.45);
              var outerR = slashR * (0.85 + fxP * 0.70);
              for (var spk = 0; spk < 4; spk++) {
                var sa = angle + (spk - 1.5) * 0.55;
                ctx.beginPath();
                ctx.moveTo(hitX + Math.cos(sa) * innerR, hitY + Math.sin(sa) * innerR);
                ctx.lineTo(hitX + Math.cos(sa) * outerR, hitY + Math.sin(sa) * outerR);
                ctx.stroke();
              }
            }
            ctx.restore();
          }
          return;
        }

        ctx.save();
        ctx.translate(a.x, a.y - walkBob);
        ctx.scale(a.dir * animalScale, animalScale);

        if (a.kind === 'cow') {
          // Ground shadow
          ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
          ctx.beginPath();
          ctx.ellipse(0, 3 + walkBob, 14, 4.8, 0, 0, Math.PI * 2);
          ctx.fill();

          // Swishing tail
          ctx.strokeStyle = a.coat === '#ffffff' ? '#cbd5e1' : '#78350f';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-11, -9);
          ctx.quadraticCurveTo(-15, -6, -14 + tailSwish * 0.5, -1);
          ctx.stroke();
          ctx.fillStyle = a.spot;
          ctx.beginPath();
          ctx.arc(-14 + tailSwish * 0.5, -0.5, 2, 0, Math.PI * 2);
          ctx.fill();

          // 4 Legs + dark hooves
          ctx.strokeStyle = a.coat;
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-7, -5); ctx.lineTo(-7 - legSwing, 2);
          ctx.moveTo(-3, -5); ctx.lineTo(-3 + legSwing, 2);
          ctx.moveTo(4, -5);  ctx.lineTo(4 - legSwing, 2);
          ctx.moveTo(8, -5);  ctx.lineTo(8 + legSwing, 2);
          ctx.stroke();
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(-8.5 - legSwing, 1, 3, 2);
          ctx.fillRect(-4.5 + legSwing, 1, 3, 2);
          ctx.fillRect(2.5 - legSwing, 1, 3, 2);
          ctx.fillRect(6.5 + legSwing, 1, 3, 2);

          // Plump Cow Body
          ctx.fillStyle = a.coat;
          ctx.beginPath();
          ctx.ellipse(0, -10, 12.5, 7.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
          ctx.lineWidth = 0.9;
          ctx.stroke();

          // Organic Cow Spots
          ctx.fillStyle = a.spot;
          ctx.beginPath();
          ctx.ellipse(-4, -12, 4.5, 3.2, 0.3, 0, Math.PI * 2);
          ctx.ellipse(4.5, -8, 3.6, 2.8, -0.4, 0, Math.PI * 2);
          ctx.fill();

          // Cow Head + Horns + Ears + Pink Snout
          var hx = 12, hy = -13 + headDrop;
          // Horns
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(hx - 2, hy - 4); ctx.lineTo(hx - 4, hy - 8);
          ctx.moveTo(hx + 1, hy - 4); ctx.lineTo(hx + 2, hy - 8);
          ctx.stroke();
          // Head oval
          ctx.fillStyle = a.coat;
          ctx.beginPath();
          ctx.ellipse(hx, hy, 5.5, 4.6, 0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
          // Pink muzzle
          ctx.fillStyle = '#fda4af';
          ctx.beginPath();
          ctx.ellipse(hx + 3.5, hy + 1.5, 3.0, 2.3, 0, 0, Math.PI * 2);
          ctx.fill();
          // Eye & Ear
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(hx + 1.5, hy - 1.2, 1.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = a.spot;
          ctx.beginPath();
          ctx.ellipse(hx - 3.5, hy - 1.5, 2.8, 1.4, -0.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Kambing (Cute Village Goat)
          ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
          ctx.beginPath();
          ctx.ellipse(0, 2.5 + walkBob, 9, 3.4, 0, 0, Math.PI * 2);
          ctx.fill();

          // Short wagging goat tail
          ctx.strokeStyle = a.coat;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-7.5, -7);
          ctx.lineTo(-10, -9.5 + tailSwish * 0.25);
          ctx.stroke();

          // 4 Nimble Goat Legs
          ctx.strokeStyle = a.spot;
          ctx.lineWidth = 1.9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-5, -4); ctx.lineTo(-5 - legSwing * 0.8, 2);
          ctx.moveTo(-2, -4); ctx.lineTo(-2 + legSwing * 0.8, 2);
          ctx.moveTo(3, -4);  ctx.lineTo(3 - legSwing * 0.8, 2);
          ctx.moveTo(5.5, -4);ctx.lineTo(5.5 + legSwing * 0.8, 2);
          ctx.stroke();

          // Goat Body
          ctx.fillStyle = a.coat;
          ctx.beginPath();
          ctx.ellipse(0, -7.5, 8.2, 4.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
          ctx.lineWidth = 0.8;
          ctx.stroke();

          // Subtle coat patch
          ctx.fillStyle = a.spot;
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.ellipse(-2, -8, 3.4, 2.4, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;

          // Goat Head + Little Horns + Floppy Ear + Beard
          var gx = 8.2, gy = -10.5 + headDrop * 0.8;
          ctx.strokeStyle = '#a16207';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(gx - 1, gy - 3); ctx.lineTo(gx - 3, gy - 6.5);
          ctx.moveTo(gx + 1, gy - 3); ctx.lineTo(gx, gy - 6.5);
          ctx.stroke();
          ctx.fillStyle = a.coat;
          ctx.beginPath();
          ctx.ellipse(gx, gy, 4.0, 3.2, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
          ctx.lineWidth = 0.7;
          ctx.stroke();
          // Little beard
          ctx.fillStyle = a.spot;
          ctx.beginPath();
          ctx.moveTo(gx + 1.5, gy + 2.5);
          ctx.lineTo(gx + 3.2, gy + 5.2);
          ctx.lineTo(gx + 0.5, gy + 3.5);
          ctx.closePath();
          ctx.fill();
          // Eye & floppy ear
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(gx + 1.3, gy - 0.6, 0.85, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = a.spot;
          ctx.beginPath();
          ctx.ellipse(gx - 2.6, gy + 0.4, 2.2, 1.1, 0.6, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      function drawKandangFrontFence() {
        var px = 374, py = 762, pw = 142, ph = 94;
        ctx.save();
        // Front wooden fence rails
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(px, py + ph - 8);
        ctx.lineTo(px + pw, py + ph - 8);
        ctx.moveTo(px, py + ph - 1);
        ctx.lineTo(px + pw, py + ph - 1);
        ctx.stroke();

        // Front posts
        ctx.fillStyle = '#78350f';
        for (var fx = px; fx <= px + pw; fx += 24) {
          ctx.fillRect(fx - 2.4, py + ph - 14, 4.8, 17);
        }
        ctx.restore();

        if (state.showLabels) {
          drawLandmarkLabel(px + pw * 0.5, py + ph + 15, '🐄 Kandang Ternak');
        }
      }

      // ================================================================
      // 8C. POHON BERINGIN BESAR (TENGAH DESA) & POS RONDA DESA
      // ================================================================
      function drawBigBanyanTree(atmo, t) {
        var cx = 254, cy = 386;
        var sway = Math.sin(t * 1.35) * 2.2;
        ctx.save();

        // Circular village stone sitting plaza (Bale Batu Alun-Alun)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
        ctx.beginPath();
        ctx.ellipse(cx + 2, cy + 20, 56, 25, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 16, 40, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 13.5, 36, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4d7c0f';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 13, 25, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // Thick ancient gnarled Banyan trunk & wide buttress roots
        ctx.fillStyle = '#5c3a1e';
        ctx.beginPath();
        ctx.moveTo(cx - 21, cy + 18);
        ctx.quadraticCurveTo(cx - 14, cy + 4, cx - 12, cy - 16);
        ctx.lineTo(cx + 12, cy - 16);
        ctx.quadraticCurveTo(cx + 14, cy + 4, cx + 22, cy + 18);
        ctx.quadraticCurveTo(cx + 8, cy + 12, cx + 4, cy + 20);
        ctx.quadraticCurveTo(cx, cy + 13, cx - 6, cy + 20);
        ctx.quadraticCurveTo(cx - 12, cy + 13, cx - 21, cy + 18);
        ctx.closePath();
        ctx.fill();

        // Bark highlight ridges
        ctx.strokeStyle = '#855830';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 5, cy + 13);
        ctx.quadraticCurveTo(cx - 4, cy - 2, cx - 6, cy - 15);
        ctx.moveTo(cx + 4, cy + 14);
        ctx.quadraticCurveTo(cx + 5, cy - 1, cx + 7, cy - 14);
        ctx.stroke();

        // Swaying hanging aerial roots (Akar Gantung Beringin)
        ctx.strokeStyle = '#6b4226';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        var aerialRoots = [
          { x: cx - 34, topY: cy - 18, len: 28 },
          { x: cx - 24, topY: cy - 16, len: 31 },
          { x: cx - 16, topY: cy - 14, len: 22 },
          { x: cx + 17, topY: cy - 15, len: 24 },
          { x: cx + 26, topY: cy - 17, len: 30 },
          { x: cx + 36, topY: cy - 19, len: 26 }
        ];
        for (var r = 0; r < aerialRoots.length; r++) {
          var ar = aerialRoots[r];
          var rSway = Math.sin(t * 1.9 + r * 1.1) * 2.4;
          ctx.beginPath();
          ctx.moveTo(ar.x + sway * 0.4, ar.topY);
          ctx.quadraticCurveTo(ar.x + rSway * 0.6, ar.topY + ar.len * 0.55, ar.x + rSway, ar.topY + ar.len);
          ctx.stroke();
        }

        // Warm hanging village lanterns under the boughs at sunset/night
        if (atmo.lanternGlow > 0.2) {
          var lanternXs = [cx - 28, cx + 28];
          for (var l = 0; l < lanternXs.length; l++) {
            var lx = lanternXs[l] + sway * 0.35;
            var ly = cy - 4;
            var lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 24);
            lg.addColorStop(0, 'rgba(253, 224, 71, ' + (0.7 * atmo.lanternGlow).toFixed(2) + ')');
            lg.addColorStop(1, 'rgba(253, 224, 71, 0)');
            ctx.fillStyle = lg;
            ctx.beginPath();
            ctx.arc(lx, ly, 24, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Grand multi-tiered Banyan Canopy (Back deep emerald -> Mid rich green -> Top sunlit crown)
        var backClusters = [
          [cx - 36, cy - 22, 20], [cx + 36, cy - 22, 20],
          [cx - 20, cy - 36, 23], [cx + 20, cy - 36, 23],
          [cx, cy - 44, 24]
        ];
        ctx.fillStyle = '#14532d';
        for (var b1 = 0; b1 < backClusters.length; b1++) {
          ctx.beginPath();
          ctx.arc(backClusters[b1][0] + sway * 0.6, backClusters[b1][1], backClusters[b1][2], 0, Math.PI * 2);
          ctx.fill();
        }

        var midClusters = [
          [cx - 32, cy - 25, 18], [cx - 12, cy - 24, 20],
          [cx + 12, cy - 24, 20], [cx + 32, cy - 25, 18],
          [cx - 18, cy - 39, 19], [cx + 18, cy - 39, 19],
          [cx, cy - 47, 21]
        ];
        ctx.fillStyle = '#15803d';
        for (var m1 = 0; m1 < midClusters.length; m1++) {
          ctx.beginPath();
          ctx.arc(midClusters[m1][0] + sway * 0.85, midClusters[m1][1], midClusters[m1][2], 0, Math.PI * 2);
          ctx.fill();
        }

        var hiClusters = [
          [cx - 24, cy - 32, 13], [cx, cy - 34, 15],
          [cx + 24, cy - 32, 13], [cx - 10, cy - 46, 13],
          [cx + 10, cy - 46, 12], [cx, cy - 53, 12]
        ];
        ctx.fillStyle = '#22c55e';
        for (var h1 = 0; h1 < hiClusters.length; h1++) {
          ctx.beginPath();
          ctx.arc(hiClusters[h1][0] + sway, hiClusters[h1][1], hiClusters[h1][2], 0, Math.PI * 2);
          ctx.fill();
        }

        // Sunlit top leaf highlights
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(cx - 12 + sway, cy - 49, 7, 0, Math.PI * 2);
        ctx.arc(cx + 8 + sway, cy - 52, 6.5, 0, Math.PI * 2);
        ctx.arc(cx - 26 + sway, cy - 34, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        if (state.showLabels) {
          drawLandmarkLabel(cx, cy + 43, '🌳 Pohon Beringin');
        }
      }

      function drawPosRonda(atmo, t) {
        var cx = 82, cy = 554;
        ctx.save();

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
        drawRoundedRect(cx - 38, cy + 16, 76, 14, 5);
        ctx.fill();

        // Stilt support legs
        ctx.fillStyle = '#451a03';
        ctx.fillRect(cx - 30, cy + 12, 4, 11);
        ctx.fillRect(cx + 26, cy + 12, 4, 11);
        ctx.fillRect(cx - 12, cy + 14, 3.5, 9);
        ctx.fillRect(cx + 8.5, cy + 14, 3.5, 9);

        // Raised bamboo & wood stilt platform (Balai Pos Ronda)
        ctx.fillStyle = '#78350f';
        drawRoundedRect(cx - 34, cy + 6, 68, 10, 3);
        ctx.fill();
        ctx.fillStyle = '#b45309';
        ctx.fillRect(cx - 32, cy + 7, 64, 5);

        // Front wooden step
        ctx.fillStyle = '#92400e';
        ctx.fillRect(cx - 11, cy + 15, 22, 5);

        // Back railing & cozy wooden bench inside
        ctx.fillStyle = '#78350f';
        ctx.fillRect(cx - 30, cy - 2, 60, 3);
        ctx.fillRect(cx - 30, cy + 2, 60, 2.5);
        ctx.fillStyle = '#a16207';
        ctx.fillRect(cx - 24, cy + 1, 48, 5);

        // 4 sturdy wooden pavilion pillars
        ctx.fillStyle = '#5c2d0c';
        ctx.fillRect(cx - 31, cy - 16, 4.2, 26);
        ctx.fillRect(cx + 26.8, cy - 16, 4.2, 26);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(cx - 26, cy - 15, 3, 21);
        ctx.fillRect(cx + 23, cy - 15, 3, 21);

        // Swaying Bamboo Kentongan hanging from the right post!
        var kentSway = Math.sin(t * 2.2) * 0.08;
        ctx.save();
        ctx.translate(cx + 21, cy - 13);
        ctx.rotate(kentSway);
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 4);
        ctx.stroke();
        ctx.fillStyle = '#ca8a04';
        drawRoundedRect(-2.6, 4, 5.2, 12, 2);
        ctx.fill();
        ctx.fillStyle = '#451a03';
        ctx.fillRect(-0.8, 6.5, 1.6, 7);
        ctx.restore();

        // Warm night-watch patrol lantern glowing inside Pos Ronda
        var lampX = cx - 2, lampY = cy - 9;
        if (atmo.lanternGlow > 0.2) {
          var rg = ctx.createRadialGradient(lampX, lampY, 2, lampX, lampY, 36);
          rg.addColorStop(0, 'rgba(253, 224, 71, ' + (0.72 * atmo.lanternGlow).toFixed(2) + ')');
          rg.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(lampX, lampY, 36, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = atmo.lanternGlow > 0.25 ? '#fef08a' : '#e2e8f0';
        ctx.beginPath();
        ctx.arc(lampX, lampY, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Festive mini red-white village bunting under eaves
        for (var bf = 0; bf < 7; bf++) {
          var bfx = cx - 28 + bf * 8.5;
          ctx.fillStyle = bf % 2 === 0 ? '#ef4444' : '#ffffff';
          ctx.beginPath();
          ctx.moveTo(bfx, cy - 14);
          ctx.lineTo(bfx + 7, cy - 14);
          ctx.lineTo(bfx + 3.5, cy - 9.5);
          ctx.closePath();
          ctx.fill();
        }

        // Traditional Javanese pitched tiled roof (Atap Genteng)
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.moveTo(cx - 40, cy - 13);
        ctx.lineTo(cx - 24, cy - 31);
        ctx.lineTo(cx + 24, cy - 31);
        ctx.lineTo(cx + 40, cy - 13);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(cx - 24, cy - 33, 48, 3.5);

        // "POS RONDA" Signboard
        ctx.fillStyle = '#1e293b';
        drawRoundedRect(cx - 25, cy - 25, 50, 10.5, 3);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 6.5px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('POS RONDA', cx, cy - 19.6);

        ctx.restore();

        if (state.showLabels) {
          drawLandmarkLabel(cx, cy + 36, '🏮 Pos Ronda');
        }
      }

      function drawTree(tr, t) {
        var sway = Math.sin(t * 1.6 + tr.x * 0.04) * 1.8;
        ctx.save();
        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.beginPath();
        ctx.ellipse(tr.x + 2, tr.y + 12, tr.r * 0.85, tr.r * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();

        if (tr.kind === 'palm') {
          // Coconut palm trunk
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tr.x, tr.y + 12);
          ctx.quadraticCurveTo(tr.x + 4, tr.y - 4, tr.x + sway, tr.y - 20);
          ctx.stroke();
          // Palm fronds
          var px = tr.x + sway, py = tr.y - 20;
          ctx.strokeStyle = '#15803d';
          ctx.lineWidth = 3.2;
          for (var a = 0; a < 6; a++) {
            var ang = (a / 6) * Math.PI * 2 + 0.2;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.quadraticCurveTo(
              px + Math.cos(ang) * tr.r * 0.7,
              py + Math.sin(ang) * tr.r * 0.5 - 5,
              px + Math.cos(ang) * tr.r * 1.1,
              py + Math.sin(ang) * tr.r * 0.85 + 3
            );
            ctx.stroke();
          }
          // Coconuts
          ctx.fillStyle = '#713f12';
          ctx.beginPath();
          ctx.arc(px - 2, py + 2, 2.5, 0, Math.PI * 2);
          ctx.arc(px + 2.5, py + 2.5, 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Lush tropical shade tree (Pohon Beringin / Mangga)
          ctx.fillStyle = '#78350f';
          ctx.fillRect(tr.x - 4, tr.y - 6, 8, 18);
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(tr.x + sway - 7, tr.y - 10, tr.r * 0.68, 0, Math.PI * 2);
          ctx.arc(tr.x + sway + 7, tr.y - 9, tr.r * 0.65, 0, Math.PI * 2);
          ctx.arc(tr.x + sway, tr.y - 18, tr.r * 0.74, 0, Math.PI * 2);
          ctx.fill();
          // Sunlit leaf highlight
          ctx.fillStyle = '#4ade80';
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.arc(tr.x + sway - 4, tr.y - 21, tr.r * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      function drawFlowersAndDucks(t) {
        // Wildflowers
        for (var i = 0; i < FLOWERS.length; i++) {
          var fl = FLOWERS[i];
          ctx.fillStyle = '#15803d';
          ctx.fillRect(fl.x - 0.8, fl.y, 1.6, 4);
          ctx.fillStyle = fl.color;
          ctx.beginPath();
          ctx.arc(fl.x, fl.y, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Cute wandering village ducks near pond
        for (var d = 0; d < state.ducks.length; d++) {
          var dk = state.ducks[d];
          var bob = Math.abs(Math.sin(t * 4 + dk.phase)) * 1.5;
          ctx.save();
          ctx.translate(dk.x, dk.y - bob);
          ctx.scale(dk.dir, 1);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(0, 0, 5.5, 3.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(4.2, -3.5, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f97316';
          ctx.fillRect(6.5, -4.2, 3, 1.8);
          ctx.restore();
        }
      }

      function drawLandmarkLabel(x, y, text) {
        ctx.save();
        ctx.font = '800 9.5px "Segoe UI", Roboto, sans-serif';
        var tw = ctx.measureText(text).width;
        var pw = tw + 12;
        var ph = 16;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        drawRoundedRect(x - pw * 0.5, y - ph * 0.5, pw, ph, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(134, 239, 172, 0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#f0fdf4';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x, y + 0.5);
        ctx.restore();
      }

      // ================================================================
      // 9. VILLAGER RENDERING (Body + Profile Photo + Name + Cloud Bubble)
      // ================================================================
      // Classic Indonesian Village Bicycle — Side View (Left / Right)
      function drawVillageBicycleSide(color, wheelAngle, facing, atmo) {
        ctx.save();
        ctx.scale(facing, 1);

        var rearX = -11, frontX = 11.5, wheelY = -5.5, r = 6.2;

        // Spinning Spoked Rear & Front Wheels
        var wxList = [rearX, frontX];
        for (var w = 0; w < 2; w++) {
          var wx = wxList[w];
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 2.3;
          ctx.beginPath();
          ctx.arc(wx, wheelY, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.arc(wx, wheelY, r - 1.4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
          ctx.lineWidth = 0.7;
          for (var s = 0; s < 4; s++) {
            var ang = wheelAngle + (s * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(wx - Math.cos(ang) * (r - 1.5), wheelY - Math.sin(ang) * (r - 1.5));
            ctx.lineTo(wx + Math.cos(ang) * (r - 1.5), wheelY + Math.sin(ang) * (r - 1.5));
            ctx.stroke();
          }
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.arc(wx, wheelY, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Rear luggage rack (Boncengan) & red tail reflector
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(rearX - 4, wheelY - 7.5);
        ctx.lineTo(rearX + 4, wheelY - 7.5);
        ctx.moveTo(rearX, wheelY);
        ctx.lineTo(rearX - 2, wheelY - 7.5);
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(rearX - 5.2, wheelY - 8.3, 1.8, 2.2);

        // Classic Bicycle Frame
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.1;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(rearX, wheelY);
        ctx.lineTo(-1, -6);
        ctx.lineTo(-4.5, -14.5);
        ctx.lineTo(rearX, wheelY);
        ctx.moveTo(-1, -6);
        ctx.lineTo(8, -14.5);
        ctx.lineTo(-4.5, -14.5);
        ctx.moveTo(frontX, wheelY);
        ctx.lineTo(7.5, -17.5);
        ctx.stroke();

        // Saddle
        ctx.fillStyle = '#451a03';
        drawRoundedRect(-7.5, -16.5, 6.5, 2.6, 1.2);
        ctx.fill();

        // Silver Stem & Curved Handlebars
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(7.5, -17.5);
        ctx.lineTo(7.2, -20.5);
        ctx.lineTo(4.2, -20.2);
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(4.2, -20.2, 1.4, 0, Math.PI * 2);
        ctx.fill();

        // Cute Woven Front Basket (Keranjang Depan)
        ctx.fillStyle = '#b45309';
        drawRoundedRect(8.5, -18.5, 6.2, 5.2, 1.2);
        ctx.fill();
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 0.7;
        ctx.stroke();

        // Subtle bicycle headlight beam at dusk/night
        if (atmo && atmo.lanternGlow > 0.35) {
          ctx.fillStyle = 'rgba(254, 240, 138, ' + (0.32 * atmo.lanternGlow).toFixed(2) + ')';
          ctx.beginPath();
          ctx.moveTo(14.5, -14.5);
          ctx.lineTo(34, -20);
          ctx.lineTo(34, -8);
          ctx.closePath();
          ctx.fill();
        }

        // Crank & Spinning Pedal
        var px = -1 + Math.cos(wheelAngle) * 3.0;
        var py = -6 + Math.sin(wheelAngle) * 3.0;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-1, -6);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(px - 1.8, py - 0.8, 3.6, 1.6);

        ctx.restore();
      }

      // Helper for vertical wheel seen head-on (front/back view) with rolling tread marks
      function drawVerticalWheel(x, y, rx, ry, wheelAngle, scrollDir) {
        // Tire body
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        // Metallic rim highlight
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(x, y, rx * 0.52, ry * 0.78, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Animated rolling tire treads moving up or down
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
        ctx.lineWidth = 0.85;
        var phase = ((wheelAngle * scrollDir) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        for (var i = 0; i < 3; i++) {
          var frac = ((phase / (Math.PI * 2)) + i / 3) % 1;
          var ty = y - ry * 0.72 + frac * (ry * 1.44);
          ctx.beginPath();
          ctx.moveTo(x - rx * 0.65, ty);
          ctx.lineTo(x + rx * 0.65, ty);
          ctx.stroke();
        }
      }

      // Reusable helper: Circular Profile Photo + Crown/Caping + Nickname Pill + Survival HP/Point Bar
      function drawVillagerAvatarBadge(v, avX, avY, avR, isWalking, nowMs, extraRole) {
        var img = getCachedAvatarImg(v.avatarUrl);
        var isHurt = nowMs < (v.hurtFlashUntilMs || 0);
        var isDefending = nowMs < (v.defendUntilMs || 0);

        // Outer ring (Red flash on hit, Cyan on Tap-Tap shield, Gold for VIP, White default)
        ctx.fillStyle = isHurt ? '#ef4444' : (isDefending ? '#38bdf8' : (v.isVip ? '#facc15' : '#ffffff'));
        ctx.beginPath();
        ctx.arc(avX, avY, avR + 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.arc(avX, avY, avR, 0, Math.PI * 2);
        ctx.clip();
        if (img) {
          ctx.drawImage(img, avX - avR, avY - avR, avR * 2, avR * 2);
        } else {
          ctx.fillStyle = v.badgeBg;
          ctx.fillRect(avX - avR, avY - avR, avR * 2, avR * 2);
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 ' + Math.round(avR * 0.88) + 'px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          var initials = String(v.name || 'W').trim().slice(0, 2).toUpperCase();
          ctx.fillText(initials, avX, avY + 0.5);
        }
        if (isHurt) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.42)';
          ctx.fillRect(avX - avR, avY - avR, avR * 2, avR * 2);
        }
        ctx.restore();

        // Conical Caping hat when farming at Sawah OR VIP crown
        if (!isWalking && v.activity && v.activity.id === 'sawah') {
          ctx.fillStyle = '#eab308';
          ctx.beginPath();
          ctx.moveTo(avX - 14, avY - 8);
          ctx.lineTo(avX, avY - 20);
          ctx.lineTo(avX + 14, avY - 8);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#854d0e';
          ctx.lineWidth = 1;
          ctx.stroke();
        } else if (v.isVip) {
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.moveTo(avX - 6, avY - avR - 0.5);
          ctx.lineTo(avX - 7, avY - avR - 7);
          ctx.lineTo(avX - 2, avY - avR - 3.5);
          ctx.lineTo(avX, avY - avR - 9);
          ctx.lineTo(avX + 2, avY - avR - 3.5);
          ctx.lineTo(avX + 7, avY - avR - 7);
          ctx.lineTo(avX + 6, avY - avR - 0.5);
          ctx.closePath();
          ctx.fill();
        }

        // Viewer Nickname Pill right above Profile Photo
        var displayName = v.name.length > 12 ? (v.name.slice(0, 11) + '…') : v.name;
        var titleBadge = extraRole || getVillagerTitleBadge(v);
        var labelText = (titleBadge ? (titleBadge + ' ') : '') + displayName;
        var isKadesPill = !!((state.kadesUid && v.uid === state.kadesUid) || (state.ketuaRtUid && v.uid === state.ketuaRtUid));
        ctx.font = '800 8.8px "Segoe UI", Roboto, sans-serif';
        var nw = ctx.measureText(labelText).width + 10;
        var nh = 13.5;
        var ny = avY - avR - (state.combatEnabled ? 21 : 16.5);

        ctx.fillStyle = isKadesPill
          ? 'rgba(180, 83, 9, 0.96)'
          : (v.isVip ? 'rgba(180, 83, 9, 0.92)' : (v.isFollower ? 'rgba(6, 95, 70, 0.90)' : 'rgba(15, 23, 42, 0.84)'));
        drawRoundedRect(avX - nw * 0.5, ny, nw, nh, 6.8);
        ctx.fill();
        ctx.strokeStyle = (v.isVip || isKadesPill) ? '#fde047' : (v.isFollower ? '#6ee7b7' : 'rgba(56, 189, 248, 0.72)');
        ctx.lineWidth = isKadesPill ? 1.5 : 1;
        ctx.stroke();

        ctx.fillStyle = (v.isVip || isKadesPill) ? '#fef9c3' : '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(labelText, avX, ny + nh * 0.5 + 0.4);

        // Compact Survival Point / HP Bar right under Nickname Pill
        if (state.combatEnabled) {
          var maxP = Math.max(100, state.combatRules.startPoints || 100);
          var curP = Math.max(0, Math.round(v.points || 0));
          var ratio = Math.min(1, curP / maxP);
          var bw = 30, bh = 3.8;
          var bx = avX - bw * 0.5;
          var by = ny + nh + 1.8;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          drawRoundedRect(bx - 0.8, by - 0.8, bw + 1.6, bh + 1.6, 2.5);
          ctx.fill();
          ctx.fillStyle = ratio > 0.5 ? '#22c55e' : (ratio > 0.25 ? '#f59e0b' : '#ef4444');
          if (ratio > 0) {
            drawRoundedRect(bx, by, Math.max(2, bw * ratio), bh, 2);
            ctx.fill();
          }
          // Numeric point readout when damaged or boosted
          if (curP < maxP || isHurt) {
            ctx.font = '900 6.5px "Segoe UI", sans-serif';
            ctx.fillStyle = curP <= 30 ? '#fca5a5' : '#fef08a';
            ctx.textAlign = 'left';
            ctx.fillText(String(curP), bx + bw + 2.5, by + 2.2);
          }
        }
      }

      // Realistic 4-Directional Village Motorcycle (Sepeda Motor Desa — Left/Right, Down, Up)
      function drawMotor4Dir(v, dir4, wAng, walkBob, atmo) {
        var col = v.motorColor || '#0284c7';
        if (dir4 === 'down') {
          // ===== MOTOR DOWN (FRONT VIEW — Coming toward camera) =====
          // Rear tire peeking slightly behind
          drawVerticalWheel(0, -14, 3.0, 4.8, wAng, 1);
          // Rider legs tucked behind front shield
          ctx.strokeStyle = v.pantsColor;
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-4.8, -14 - walkBob); ctx.lineTo(-6.2, -5.5);
          ctx.moveTo(4.8, -14 - walkBob); ctx.lineTo(6.2, -5.5);
          ctx.stroke();
          // Rider front torso
          ctx.fillStyle = v.shirtColor;
          drawRoundedRect(-7.4, -27 - walkBob, 14.8, 13, 5);
          ctx.fill();
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();
          // Wide motorcycle handlebars + side mirrors (spion)
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-11.5, -20.5); ctx.lineTo(11.5, -20.5);
          ctx.stroke();
          // Side mirrors
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-8.5, -21); ctx.lineTo(-10.5, -25.5);
          ctx.moveTo(8.5, -21); ctx.lineTo(10.5, -25.5);
          ctx.stroke();
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.ellipse(-11.2, -26, 2.4, 1.5, -0.2, 0, Math.PI * 2);
          ctx.ellipse(11.2, -26, 2.4, 1.5, 0.2, 0, Math.PI * 2);
          ctx.fill();
          // Rider arms gripping handlebars
          ctx.strokeStyle = v.skinTone;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-7.2, -23.5 - walkBob); ctx.lineTo(-10.2, -20.5);
          ctx.moveTo(7.2, -23.5 - walkBob); ctx.lineTo(10.2, -20.5);
          ctx.stroke();
          // Sculpted front motorcycle fairing / leg shield (tameng depan)
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(-7.8, -19.5);
          ctx.lineTo(7.8, -19.5);
          ctx.lineTo(6.4, -8.5);
          ctx.lineTo(-6.4, -8.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();
          // Front fender & chunky vertical front tire
          drawVerticalWheel(0, -3.5, 3.6, 6.5, wAng, 1);
          ctx.fillStyle = col;
          drawRoundedRect(-3.6, -11.2, 7.2, 3.4, 1.6);
          ctx.fill();
          // Bright round motorcycle headlight + turn signals
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(-6.8, -17.5, 2.2, 2.4);
          ctx.fillRect(4.6, -17.5, 2.2, 2.4);
          ctx.fillStyle = (atmo && atmo.lanternGlow > 0.25) ? '#fef08a' : '#f8fafc';
          ctx.beginPath();
          ctx.arc(0, -16.2, 3.0, 0, Math.PI * 2);
          ctx.fill();
          if (atmo && atmo.lanternGlow > 0.3) {
            ctx.fillStyle = 'rgba(254, 240, 138, ' + (0.42 * atmo.lanternGlow).toFixed(2) + ')';
            ctx.beginPath();
            ctx.moveTo(-3, -14.5);
            ctx.lineTo(-12, 14);
            ctx.lineTo(12, 14);
            ctx.lineTo(3, -14.5);
            ctx.closePath();
            ctx.fill();
          }
        } else if (dir4 === 'up') {
          // ===== MOTOR UP (BACK VIEW — Going away northward) =====
          // Front fairing & handlebars ahead
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-11, -20.5); ctx.lineTo(11, -20.5);
          ctx.stroke();
          // Mirrors sticking out
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(-8.5, -21); ctx.lineTo(-10.5, -25.5);
          ctx.moveTo(8.5, -21); ctx.lineTo(10.5, -25.5);
          ctx.stroke();
          // Arms reaching forward
          ctx.strokeStyle = v.skinTone;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-7, -23.5 - walkBob); ctx.lineTo(-10, -20.5);
          ctx.moveTo(7, -23.5 - walkBob); ctx.lineTo(10, -20.5);
          ctx.stroke();
          // Rider legs on footpegs
          ctx.strokeStyle = v.pantsColor;
          ctx.lineWidth = 3.1;
          ctx.beginPath();
          ctx.moveTo(-4.8, -14.5 - walkBob); ctx.lineTo(-6.2, -6.5);
          ctx.moveTo(4.8, -14.5 - walkBob); ctx.lineTo(6.2, -6.5);
          ctx.stroke();
          // Rider back torso
          ctx.fillStyle = v.shirtColor;
          drawRoundedRect(-7.4, -27 - walkBob, 14.8, 13, 5);
          ctx.fill();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
          drawRoundedRect(-7.4, -20.5 - walkBob, 14.8, 6.5, 3);
          ctx.fill();
          // Rear motorcycle body cowl, saddle & chrome exhaust on right
          ctx.fillStyle = '#64748b';
          drawRoundedRect(4.5, -9.5, 3.2, 7.5, 1.5);
          ctx.fill();
          ctx.fillStyle = col;
          drawRoundedRect(-6.8, -15.5, 13.6, 6.5, 3);
          ctx.fill();
          // Black rear seat top
          ctx.fillStyle = '#0f172a';
          drawRoundedRect(-5.0, -16.8, 10.0, 3.2, 1.5);
          ctx.fill();
          // Chunky rear vertical tire rolling upward
          drawVerticalWheel(0, -3.5, 3.8, 6.5, wAng, -1);
          // Glowing red brake taillight + mini white license plate
          ctx.fillStyle = '#ef4444';
          drawRoundedRect(-3.6, -13.6, 7.2, 2.8, 1.2);
          ctx.fill();
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(-3.2, -10.2, 6.4, 3.0);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(-2.4, -9.3, 4.8, 1.2);
        } else {
          // ===== MOTOR LEFT / RIGHT (SIDE VIEW) =====
          var f = (dir4 === 'left') ? -1 : 1;
          ctx.save();
          ctx.scale(f, 1);

          // Chunky front & rear motorcycle wheels (alloy rims)
          var rearX = -12.5, frontX = 12.5, wy = -6.0, wr = 6.2;
          var wxs = [rearX, frontX];
          for (var wi = 0; wi < 2; wi++) {
            var cx = wxs[wi];
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(cx, wy, wr, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.arc(cx, wy, wr - 2.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1.2;
            for (var sp = 0; sp < 3; sp++) {
              var a = wAng + (sp * Math.PI) / 3;
              ctx.beginPath();
              ctx.moveTo(cx - Math.cos(a) * 3.6, wy - Math.sin(a) * 3.6);
              ctx.lineTo(cx + Math.cos(a) * 3.6, wy + Math.sin(a) * 3.6);
              ctx.stroke();
            }
          }

          // Chrome Exhaust Muffler (Knalpot) angled up at back
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-2, -5.5);
          ctx.lineTo(-16, -9.5);
          ctx.stroke();
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.arc(-16.5, -9.6, 1.3, 0, Math.PI * 2);
          ctx.fill();

          // Engine block & rear shock
          ctx.fillStyle = '#475569';
          drawRoundedRect(-5, -10, 9, 5.5, 2);
          ctx.fill();

          // Sculpted Scooter / Motor Body Fairing
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(-15, -13);
          ctx.lineTo(-3, -13.5);
          ctx.lineTo(4, -9.5);
          ctx.lineTo(10, -18.5);
          ctx.lineTo(13.5, -17);
          ctx.lineTo(12, -9.5);
          ctx.lineTo(-12, -9.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.4)';
          ctx.lineWidth = 0.9;
          ctx.stroke();

          // Front fork & fender
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(frontX, wy);
          ctx.lineTo(9.5, -19.5);
          ctx.stroke();

          // Long comfortable black motorcycle seat
          ctx.fillStyle = '#0f172a';
          drawRoundedRect(-14.5, -16.2, 13.5, 3.6, 1.8);
          ctx.fill();

          // Handlebars, headlamp & night headlight cone
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(9.5, -19.5);
          ctx.lineTo(6.2, -21.2);
          ctx.stroke();
          ctx.fillStyle = (atmo && atmo.lanternGlow > 0.25) ? '#fef08a' : '#f8fafc';
          ctx.beginPath();
          ctx.arc(13.0, -17.0, 2.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-15.8, -14.2, 2.2, 2.6);

          if (atmo && atmo.lanternGlow > 0.3) {
            ctx.fillStyle = 'rgba(254, 240, 138, ' + (0.40 * atmo.lanternGlow).toFixed(2) + ')';
            ctx.beginPath();
            ctx.moveTo(14.5, -17.0);
            ctx.lineTo(42, -24);
            ctx.lineTo(42, -8);
            ctx.closePath();
            ctx.fill();
          }

          // Rider seated cleanly on motor (legs bent onto footpeg, arms gripping handlebars)
          ctx.strokeStyle = v.pantsColor;
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-6, -15.5 - walkBob);
          ctx.lineTo(1.5, -11.5);
          ctx.lineTo(2.5, -6.5);
          ctx.stroke();
          ctx.fillStyle = v.shirtColor;
          drawRoundedRect(-11.5, -27 - walkBob, 12.6, 12.5, 5);
          ctx.fill();
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.strokeStyle = v.skinTone;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-4, -23.5 - walkBob);
          ctx.lineTo(6.5, -21.0);
          ctx.stroke();

          ctx.restore();
        }
      }

      // Realistic 4-Directional Indonesian Becak (Driver pedaling behind + Optional Real Villager Passenger in front cab!)
      function drawBecak4Dir(driver, passenger, dir4, wAng, walkBob, t, nowMs, atmo) {
        var col = driver.becakColor || '#dc2626';
        var trim = '#fde047';

        if (dir4 === 'down') {
          // ===== BECAK DOWN (FRONT VIEW — Coming toward camera: Cab + Passenger in front, Driver peeking behind) =====
          // Driver slightly higher behind canopy
          ctx.save();
          ctx.translate(0, -7);
          ctx.fillStyle = driver.shirtColor;
          drawRoundedRect(-6.5, -28 - walkBob, 13, 11, 4.5);
          ctx.fill();
          drawVillagerAvatarBadge(driver, 0, -37 - walkBob, 10.5, true, nowMs, '🛺');
          ctx.restore();

          // Twin wide front vertical wheels (left & right of cab)
          drawVerticalWheel(-14.5, -4.0, 2.8, 6.2, wAng, 1);
          drawVerticalWheel(14.5, -4.0, 2.8, 6.2, wAng, 1);
          // Front axle bar
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-14.5, -4.0); ctx.lineTo(14.5, -4.0);
          ctx.stroke();

          // Colorful front passenger cab apron & cushion
          ctx.fillStyle = col;
          drawRoundedRect(-13, -17, 26, 13.5, 4);
          ctx.fill();
          ctx.strokeStyle = trim;
          ctx.lineWidth = 1.3;
          ctx.stroke();
          // Decorative front wave stripe & twin little lamps
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(-9.5, -13, 2.0, 0, Math.PI * 2);
          ctx.arc(9.5, -13, 2.0, 0, Math.PI * 2);
          ctx.fill();
          // Footrest step
          ctx.fillStyle = '#451a03';
          ctx.fillRect(-10, -4.5, 20, 2.6);

          // Passenger seated in front cab!
          if (passenger) {
            ctx.fillStyle = passenger.shirtColor;
            drawRoundedRect(-6.5, -24 - walkBob * 0.5, 13, 9.5, 4);
            ctx.fill();
            drawVillagerAvatarBadge(passenger, 0, -32 - walkBob * 0.5, 10.5, true, nowMs, '');
          }

          // Arched striped Becak canopy framing passenger
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-12.5, -16); ctx.lineTo(-13, -36);
          ctx.moveTo(12.5, -16); ctx.lineTo(13, -36);
          ctx.stroke();
          ctx.fillStyle = col;
          drawRoundedRect(-14.5, -41, 29, 6.5, 3);
          ctx.fill();
          ctx.fillStyle = trim;
          ctx.fillRect(-9.5, -41, 5.5, 6.5);
          ctx.fillRect(4.0, -41, 5.5, 6.5);
        } else if (dir4 === 'up') {
          // ===== BECAK UP (BACK VIEW — Going away: Cab + Canopy ahead, Driver pedaling closest in foreground) =====
          // Twin front wheels ahead of driver
          drawVerticalWheel(-13.5, -12, 2.4, 5.0, wAng, -1);
          drawVerticalWheel(13.5, -12, 2.4, 5.0, wAng, -1);
          // Back of cab & canopy ahead
          ctx.fillStyle = col;
          drawRoundedRect(-13.5, -26, 27, 15, 4);
          ctx.fill();
          ctx.fillStyle = trim;
          ctx.fillRect(-11, -24, 22, 2.5);
          // Passenger head peeking slightly above front of cab
          if (passenger) {
            drawVillagerAvatarBadge(passenger, 0, -40 - walkBob * 0.4, 9.8, true, nowMs, '');
          }
          // Canopy roof top
          ctx.fillStyle = col;
          drawRoundedRect(-14.5, -34, 29, 7, 3);
          ctx.fill();
          ctx.fillStyle = trim;
          ctx.fillRect(-9, -34, 5, 7);
          ctx.fillRect(4, -34, 5, 7);

          // Driver's wide handlebars, pedaling legs & back torso in foreground!
          var pedL = Math.sin(wAng) * 3.0;
          ctx.strokeStyle = driver.pantsColor;
          ctx.lineWidth = 3.1;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-4, -14 - walkBob); ctx.lineTo(-5.5, -6 + pedL);
          ctx.moveTo(4, -14 - walkBob); ctx.lineTo(5.5, -6 - pedL);
          ctx.stroke();
          ctx.fillStyle = driver.shirtColor;
          drawRoundedRect(-7.2, -26 - walkBob, 14.4, 12.5, 5);
          ctx.fill();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
          drawRoundedRect(-7.2, -19.5 - walkBob, 14.4, 6, 3);
          ctx.fill();
          // Rear single drive wheel closest to viewer
          drawVerticalWheel(0, -3.5, 2.9, 6.2, wAng, -1);
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(0, -9.2, 1.7, 0, Math.PI * 2);
          ctx.fill();
          // Driver avatar head
          drawVillagerAvatarBadge(driver, 0, -36 - walkBob, 11.2, true, nowMs, '🛺');
        } else {
          // ===== BECAK LEFT / RIGHT (SIDE PROFILE — Front Passenger Cab + Rear Driver Saddle!) =====
          var f = (dir4 === 'left') ? -1 : 1;
          ctx.save();
          ctx.scale(f, 1);

          // Rear drive wheel (-14) & Front cab wheel (+12)
          var rwx = -14, fwx = 12, wy = -6.0, wr = 6.2;
          var ws = [rwx, fwx];
          for (var wi = 0; wi < 2; wi++) {
            var cx = ws[wi];
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(cx, wy, wr, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 0.8;
            for (var sp = 0; sp < 4; sp++) {
              var a = wAng + (sp * Math.PI) / 4;
              ctx.beginPath();
              ctx.moveTo(cx - Math.cos(a) * 4.8, wy - Math.sin(a) * 4.8);
              ctx.lineTo(cx + Math.cos(a) * 4.8, wy + Math.sin(a) * 4.8);
              ctx.stroke();
            }
          }

          // Steel chassis bar connecting rear bike frame to front cab
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(rwx, wy);
          ctx.lineTo(-4, -6);
          ctx.lineTo(fwx, wy);
          ctx.moveTo(-4, -6);
          ctx.lineTo(-9, -17.5);
          ctx.lineTo(rwx, wy);
          ctx.stroke();

          // Front Passenger Cabin Box (facing forward!)
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(1, -18);
          ctx.lineTo(15, -18);
          ctx.quadraticCurveTo(21, -12, 19, -6);
          ctx.lineTo(4, -6);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = trim;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          // Cushion seat inside cab
          ctx.fillStyle = '#451a03';
          drawRoundedRect(2, -16, 11, 3.2, 1.2);
          ctx.fill();

          // Passenger torso seated inside cab (before canopy struts)
          if (passenger) {
            ctx.fillStyle = passenger.shirtColor;
            drawRoundedRect(3.5, -26 - walkBob * 0.5, 11.5, 11, 4.5);
            ctx.fill();
          }

          // Folding Striped Becak Canopy overhead of passenger cab
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(1.5, -17); ctx.lineTo(0.5, -36);
          ctx.moveTo(15, -16); ctx.lineTo(17, -33);
          ctx.stroke();
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(-1, -36);
          ctx.quadraticCurveTo(10, -40, 20, -33);
          ctx.lineTo(18, -29.5);
          ctx.quadraticCurveTo(9, -35, -1, -32.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = trim;
          ctx.lineWidth = 1.1;
          ctx.stroke();

          // Driver pedaling on elevated rear saddle (-10)
          var pX = -4 + Math.cos(wAng) * 3.0;
          var pY = -6 + Math.sin(wAng) * 3.0;
          ctx.strokeStyle = driver.pantsColor;
          ctx.lineWidth = 3.0;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-9.5, -17 - walkBob); ctx.lineTo(pX, pY);
          ctx.moveTo(-8.0, -17 - walkBob); ctx.lineTo(-4 - Math.cos(wAng) * 3, -6 - Math.sin(wAng) * 3);
          ctx.stroke();
          // Saddle
          ctx.fillStyle = '#451a03';
          drawRoundedRect(-13.5, -19, 7, 2.8, 1.2);
          ctx.fill();
          // Driver torso & arms holding handlebars behind cab
          ctx.fillStyle = driver.shirtColor;
          drawRoundedRect(-15, -29.5 - walkBob, 12.5, 12.5, 5);
          ctx.fill();
          ctx.strokeStyle = driver.skinTone;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-8, -25.5 - walkBob);
          ctx.lineTo(0, -21.5);
          ctx.stroke();

          // Front cab lamp beam at night
          if (atmo && atmo.lanternGlow > 0.3) {
            ctx.fillStyle = 'rgba(254, 240, 138, ' + (0.35 * atmo.lanternGlow).toFixed(2) + ')';
            ctx.beginPath();
            ctx.moveTo(19, -12);
            ctx.lineTo(40, -18);
            ctx.lineTo(40, -5);
            ctx.closePath();
            ctx.fill();
          }

          ctx.restore();

          // Unflipped crisp Profile Photo Avatars & Nameplates for Driver + Passenger!
          drawVillagerAvatarBadge(driver, -9.5 * f, -39 - walkBob, 11.2, true, nowMs, '🛺');
          if (passenger) {
            drawVillagerAvatarBadge(passenger, 10.5 * f, -36 - walkBob * 0.5, 10.5, true, nowMs, '');
          }
        }
      }

      function drawVillagerBodyAndAvatar(v, t, nowMs, atmo) {
        // Passengers on the river boat, inside a Becak, or sheltering inside Musholla are rendered by their container!
        if (v.onBoat) return;
        if (isVillagerInMusholla(v, nowMs)) return;
        if (v.vehicleType === 'becak_passenger' && v.driverUid && findVillager(v.driverUid)) return;

        var sc = state.charScale;
        var spawnProgress = Math.min(1, (nowMs - v.spawnAnimMs) / 360);
        var popScale = spawnProgress < 1 ? (0.4 + 0.6 * Math.sin(spawnProgress * Math.PI * 0.5)) : 1;
        var effScale = sc * popScale;

        var isWalking = v.state === 'walking';
        var activeVeh = (v.specialVehicle && nowMs < v.specialVehicleUntilMs) ? v.specialVehicle : '';
        var vehMode = '';
        if (isWalking) {
          if (v.vehicleType === 'becak_driver' || activeVeh === 'becak') vehMode = 'becak';
          else if (v.vehicleType === 'motor' || activeVeh === 'vespa' || activeVeh === 'motor') vehMode = 'motor';
          else if (v.onBike || v.vehicleType === 'bike' || activeVeh === 'golden_bike') vehMode = 'bike';
        }
        var isVehicle = !!vehMode;
        var dir4 = isWalking ? (v.dir4 || 'down') : 'down';
        var isVertical = (dir4 === 'up' || dir4 === 'down');
        var walkBob = isVehicle
          ? Math.abs(Math.sin(v.wheelAngle || 0)) * (vehMode === 'motor' ? 0.85 : 1.15)
          : (isWalking ? Math.abs(Math.sin(v.walkPhase)) * 2.6 : Math.sin(t * 2.4 + v.walkPhase) * 0.8);
        var seatLift = isVehicle ? (vehMode === 'motor' ? 8 : 7) : 0;

        var x = v.x;
        var y = v.y + v.jumpOffset;

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(effScale, effScale);

        // Ground shadow adapts cleanly to 4-directional vehicles & walking
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath();
        if (vehMode === 'becak') {
          ctx.ellipse(0, 1 - v.jumpOffset * 0.5, isVertical ? 16 : 22, isVertical ? 11 : 5.8, 0, 0, Math.PI * 2);
        } else if (vehMode === 'motor') {
          ctx.ellipse(0, 1 - v.jumpOffset * 0.5, isVertical ? 10 : 19, isVertical ? 11 : 5.2, 0, 0, Math.PI * 2);
        } else if (vehMode === 'bike' && isVertical) {
          ctx.ellipse(0, 0 - v.jumpOffset * 0.5, 8.8, 10.5, 0, 0, Math.PI * 2);
        } else if (vehMode === 'bike') {
          ctx.ellipse(0, 2 - v.jumpOffset * 0.5, 16.5, 5.0, 0, 0, Math.PI * 2);
        } else {
          ctx.ellipse(0, 2 - v.jumpOffset * 0.5, isVertical ? 10.5 : 10, 4.4, 0, 0, Math.PI * 2);
        }
        ctx.fill();

        // VIP / Ketua RT / Pak Kades golden ground aura
        var isKades = !!((state.kadesUid && v.uid === state.kadesUid) || (state.ketuaRtUid && v.uid === state.ketuaRtUid));
        if (v.isVip || isKades) {
          var pulse = 1 + Math.sin(t * 5) * 0.12;
          ctx.strokeStyle = isKades ? 'rgba(253, 224, 71, 0.98)' : 'rgba(250, 204, 21, 0.85)';
          ctx.lineWidth = isKades ? 2.6 : 2;
          ctx.beginPath();
          ctx.ellipse(0, 2, (isVehicle && !isVertical ? 21 : 14.5) * pulse, (isVehicle && isVertical ? 11.5 : 6.5) * pulse, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Tap-Tap Defense Shield Aura (glowing cyan protective dome!)
        if (nowMs < (v.defendUntilMs || 0)) {
          var sp = 1 + Math.sin(t * 10) * 0.08;
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
          ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(0, -18, 22 * sp, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Gift Shooter Power Aura (glowing crimson-gold combat energy!)
        if (nowMs < (v.shooterUntilMs || 0)) {
          var gp = 1 + Math.sin(t * 12) * 0.1;
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.92)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(0, 2, 16 * gp, 7.5 * gp, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        var wAng = v.wheelAngle || 0;
        var handledAvatarInside = false;

        if (vehMode === 'becak') {
          var pax = v.passengerUid ? findVillager(v.passengerUid) : null;
          drawBecak4Dir(v, pax, dir4, wAng, walkBob, t, nowMs, atmo);
          handledAvatarInside = true;
        } else if (vehMode === 'motor') {
          drawMotor4Dir(v, dir4, wAng, walkBob, atmo);
        } else if (vehMode === 'bike') {
          var bikeCol = activeVeh === 'golden_bike' ? '#facc15' : (v.bikeColor || '#dc2626');
          if (activeVeh === 'golden_bike') {
            ctx.fillStyle = 'rgba(253, 224, 71, 0.32)';
            ctx.beginPath();
            ctx.ellipse(0, -10, 18, 9, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          if (dir4 === 'down') {
            // ===== CYCLING DOWN (FRONT VIEW) =====
            drawVerticalWheel(0, -14.5, 2.3, 4.6, wAng, 1);
            ctx.fillStyle = '#451a03';
            drawRoundedRect(-3.6, -16, 7.2, 3.0, 1.2);
            ctx.fill();
            var pedL = Math.sin(wAng) * 3.1;
            var pedR = -pedL;
            ctx.strokeStyle = v.pantsColor;
            ctx.lineWidth = 3.1;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-4.0, -14 - walkBob); ctx.lineTo(-5.8, -6.5 + pedL);
            ctx.moveTo(4.0, -14 - walkBob); ctx.lineTo(5.8, -6.5 + pedR);
            ctx.stroke();
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(-7.8, -6.8 + pedL, 3.8, 1.7);
            ctx.fillRect(4.0, -6.8 + pedR, 3.8, 1.7);
            ctx.fillStyle = v.shirtColor;
            drawRoundedRect(-7.4, -26 - walkBob, 14.8, 12.8, 5);
            ctx.fill();
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
            ctx.beginPath();
            ctx.moveTo(-2.8, -26 - walkBob); ctx.lineTo(0, -22.5 - walkBob); ctx.lineTo(2.8, -26 - walkBob);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-10.5, -19.2); ctx.quadraticCurveTo(0, -21.2, 10.5, -19.2);
            ctx.stroke();
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(-11.8, -20.2, 3.2, 2.2);
            ctx.fillRect(8.6, -20.2, 3.2, 2.2);
            ctx.strokeStyle = v.skinTone;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(-7.0, -23.0 - walkBob); ctx.lineTo(-9.5, -19.2);
            ctx.moveTo(7.0, -23.0 - walkBob); ctx.lineTo(9.5, -19.2);
            ctx.stroke();
            ctx.strokeStyle = bikeCol;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(0, -19.5); ctx.lineTo(0, -11.5);
            ctx.moveTo(-2.6, -11.5); ctx.lineTo(-2.6, -3.5);
            ctx.moveTo(2.6, -11.5); ctx.lineTo(2.6, -3.5);
            ctx.stroke();
            drawVerticalWheel(0, -3.5, 2.9, 6.4, wAng, 1);
            ctx.fillStyle = bikeCol;
            drawRoundedRect(-2.6, -11.2, 5.2, 3.2, 1.5);
            ctx.fill();
            ctx.fillStyle = '#b45309';
            drawRoundedRect(-5.2, -18.2, 10.4, 5.8, 1.4);
            ctx.fill();
            ctx.strokeStyle = '#fef3c7';
            ctx.lineWidth = 0.8;
            ctx.stroke();
            ctx.fillStyle = (atmo && atmo.lanternGlow > 0.3) ? '#fef08a' : '#e2e8f0';
            ctx.beginPath();
            ctx.arc(0, -11.8, 1.8, 0, Math.PI * 2);
            ctx.fill();
            if (atmo && atmo.lanternGlow > 0.35) {
              ctx.fillStyle = 'rgba(254, 240, 138, ' + (0.34 * atmo.lanternGlow).toFixed(2) + ')';
              ctx.beginPath();
              ctx.moveTo(-2, -11); ctx.lineTo(-9, 10); ctx.lineTo(9, 10); ctx.lineTo(2, -11);
              ctx.closePath();
              ctx.fill();
            }
          } else if (dir4 === 'up') {
            // ===== CYCLING UP (BACK VIEW) =====
            drawVerticalWheel(0, -16.5, 2.2, 4.4, wAng, -1);
            ctx.fillStyle = '#b45309';
            drawRoundedRect(-4.6, -21.2, 9.2, 4.2, 1.2);
            ctx.fill();
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-10.5, -19.2); ctx.quadraticCurveTo(0, -21.2, 10.5, -19.2);
            ctx.stroke();
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(-11.8, -20.2, 3.2, 2.2);
            ctx.fillRect(8.6, -20.2, 3.2, 2.2);
            ctx.strokeStyle = v.skinTone;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(-6.8, -23.0 - walkBob); ctx.lineTo(-9.5, -19.2);
            ctx.moveTo(6.8, -23.0 - walkBob); ctx.lineTo(9.5, -19.2);
            ctx.stroke();
            var pedUL = Math.sin(wAng) * 3.1;
            var pedUR = -pedUL;
            ctx.strokeStyle = v.pantsColor;
            ctx.lineWidth = 3.1;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-4.0, -14 - walkBob); ctx.lineTo(-5.8, -6.5 + pedUL);
            ctx.moveTo(4.0, -14 - walkBob); ctx.lineTo(5.8, -6.5 + pedUR);
            ctx.stroke();
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(-7.8, -6.8 + pedUL, 3.8, 1.7);
            ctx.fillRect(4.0, -6.8 + pedUR, 3.8, 1.7);
            ctx.fillStyle = v.shirtColor;
            drawRoundedRect(-7.4, -26 - walkBob, 14.8, 12.8, 5);
            ctx.fill();
            ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
            drawRoundedRect(-7.4, -20 - walkBob, 14.8, 6.8, 3);
            ctx.fill();
            ctx.fillStyle = '#451a03';
            drawRoundedRect(-3.8, -15.2, 7.6, 3.2, 1.4);
            ctx.fill();
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-4.6, -11.5); ctx.lineTo(4.6, -11.5);
            ctx.moveTo(-3.8, -11.5); ctx.lineTo(-2.6, -3.5);
            ctx.moveTo(3.8, -11.5); ctx.lineTo(2.6, -3.5);
            ctx.stroke();
            drawVerticalWheel(0, -3.5, 2.9, 6.4, wAng, -1);
            ctx.fillStyle = bikeCol;
            drawRoundedRect(-2.6, -11.0, 5.2, 3.4, 1.4);
            ctx.fill();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(0, -8.8, 1.6, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // ===== CYCLING LEFT / RIGHT (SIDE VIEW) =====
            var f = dir4 === 'left' ? -1 : 1;
            drawVillageBicycleSide(bikeCol, wAng, f, atmo);
            var pedalX = (-1 + Math.cos(wAng) * 3.0) * f;
            var pedalY = -6 + Math.sin(wAng) * 3.0;
            var pedalX2 = (-1 - Math.cos(wAng) * 3.0) * f;
            var pedalY2 = -6 - Math.sin(wAng) * 3.0;
            ctx.strokeStyle = v.pantsColor;
            ctx.lineWidth = 3.0;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-3.5 * f, -14.5 - walkBob); ctx.lineTo(pedalX, pedalY);
            ctx.moveTo(-2.0 * f, -14.5 - walkBob); ctx.lineTo(pedalX2, pedalY2);
            ctx.stroke();
            ctx.fillStyle = v.shirtColor;
            drawRoundedRect(-6.8 - 1.8 * f, -26 - walkBob, 13.6, 12.5, 5);
            ctx.fill();
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.strokeStyle = v.skinTone;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(-1 * f, -22.5 - walkBob); ctx.lineTo(4.5 * f, -20.2);
            ctx.stroke();
          }
        } else {
          // ===== WALKING / IDLE (4-DIRECTIONAL: DOWN / UP / LEFT / RIGHT) =====
          if (isVertical || !isWalking) {
            var stepL = isWalking ? Math.max(0, Math.sin(v.walkPhase)) * 4.2 : 0;
            var stepR = isWalking ? Math.max(0, -Math.sin(v.walkPhase)) * 4.2 : 0;
            var armPump = isWalking ? Math.sin(v.walkPhase) * 2.8 : 0;
            var bodySway = isWalking ? Math.sin(v.walkPhase) * 0.9 : 0;

            ctx.strokeStyle = v.pantsColor;
            ctx.lineWidth = 3.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-3.4 + bodySway * 0.4, -7.5 - walkBob); ctx.lineTo(-3.4, -stepL);
            ctx.moveTo(3.4 + bodySway * 0.4, -7.5 - walkBob); ctx.lineTo(3.4, -stepR);
            ctx.stroke();

            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.ellipse(-3.4, 0.4 - stepL, 2.3, 1.3, 0, 0, Math.PI * 2);
            ctx.ellipse(3.4, 0.4 - stepR, 2.3, 1.3, 0, 0, Math.PI * 2);
            ctx.fill();

            if (isWalking && dir4 === 'up') {
              ctx.strokeStyle = v.skinTone;
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.moveTo(-7.2 + bodySway, -16 - walkBob); ctx.lineTo(-9.4 + bodySway, -10.5 - walkBob - armPump);
              ctx.moveTo(7.2 + bodySway, -16 - walkBob); ctx.lineTo(9.4 + bodySway, -10.5 - walkBob + armPump);
              ctx.stroke();
            }

            ctx.fillStyle = v.shirtColor;
            drawRoundedRect(-7.5 + bodySway, -19 - walkBob, 15, 13, 5);
            ctx.fill();
            if (isWalking && dir4 === 'up') {
              ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
              drawRoundedRect(-7.5 + bodySway, -13 - walkBob, 15, 7, 3);
              ctx.fill();
            } else {
              ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
              ctx.beginPath();
              ctx.moveTo(-2.6 + bodySway, -19 - walkBob);
              ctx.lineTo(bodySway, -15.8 - walkBob);
              ctx.lineTo(2.6 + bodySway, -19 - walkBob);
              ctx.closePath();
              ctx.fill();
            }
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
            ctx.lineWidth = 1;
            drawRoundedRect(-7.5 + bodySway, -19 - walkBob, 15, 13, 5);
            ctx.stroke();

            if (!(isWalking && dir4 === 'up')) {
              ctx.strokeStyle = v.skinTone;
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.moveTo(-7.5 + bodySway, -16 - walkBob); ctx.lineTo(-9.8 + bodySway, -10 - walkBob + armPump);
              ctx.moveTo(7.5 + bodySway, -16 - walkBob); ctx.lineTo(9.8 + bodySway, -10 - walkBob - armPump);
              ctx.stroke();
            }

            // Activity prop when idle at a landmark!
            if (!isWalking && v.activity) {
              if (v.activity.id === 'kolam') {
                var fs = v.fishState || 'casting';
                var ft = v.caughtAnimT || 0;
                var handX = 8, handY = -13 - walkBob;

                if (fs === 'casting') {
                  var tipX = 27, tipY = -23 - walkBob + Math.sin(t * 2.4 + v.walkPhase) * 0.9;
                  var bobY = -2 + Math.sin(t * 4.2 + v.walkPhase) * 1.4;
                  ctx.strokeStyle = '#ca8a04';
                  ctx.lineWidth = 1.8;
                  ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(tipX, tipY); ctx.stroke();
                  ctx.strokeStyle = 'rgba(255,255,255,0.82)';
                  ctx.lineWidth = 0.85;
                  ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(34, bobY); ctx.stroke();
                  var rProg = (t * 0.9 + v.walkPhase) % 1;
                  ctx.strokeStyle = 'rgba(204, 251, 241, ' + (0.65 * (1 - rProg)).toFixed(2) + ')';
                  ctx.lineWidth = 1;
                  ctx.beginPath(); ctx.ellipse(34, bobY + 1, 3 + rProg * 7, 1.5 + rProg * 3.5, 0, 0, Math.PI * 2); ctx.stroke();
                  ctx.fillStyle = '#ef4444';
                  ctx.beginPath(); ctx.arc(34, bobY - 1.2, 2.2, Math.PI, 0); ctx.fill();
                  ctx.fillStyle = '#ffffff';
                  ctx.beginPath(); ctx.arc(34, bobY - 1.2, 2.2, 0, Math.PI); ctx.fill();
                } else if (fs === 'bite') {
                  var vib = Math.sin(t * 38) * 2.8;
                  var bTipX = 30 + vib * 0.5, bTipY = -16 - walkBob + Math.abs(vib) * 0.6;
                  ctx.strokeStyle = '#eab308';
                  ctx.lineWidth = 2.0;
                  ctx.beginPath(); ctx.moveTo(handX, handY); ctx.quadraticCurveTo(21, -28 - walkBob, bTipX, bTipY); ctx.stroke();
                  ctx.strokeStyle = '#ffffff';
                  ctx.lineWidth = 1.0;
                  ctx.beginPath(); ctx.moveTo(bTipX, bTipY); ctx.lineTo(35 + vib * 0.7, 0); ctx.stroke();
                  ctx.strokeStyle = 'rgba(224, 242, 254, 0.92)';
                  ctx.lineWidth = 1.5;
                  ctx.beginPath(); ctx.ellipse(35, 1, 6 + Math.abs(vib) * 2, 3 + Math.abs(vib), 0, 0, Math.PI * 2); ctx.stroke();
                  ctx.fillStyle = '#bae6fd';
                  for (var sp = 0; sp < 4; sp++) {
                    var sAng = -Math.PI * (0.18 + sp * 0.22);
                    var sRad = 5 + ((t * 28 + sp * 3) % 7);
                    ctx.beginPath(); ctx.arc(35 + Math.cos(sAng) * sRad, Math.sin(sAng) * sRad, 1.5, 0, Math.PI * 2); ctx.fill();
                  }
                  var spPulse = 1 + Math.sin(t * 24) * 0.08;
                  ctx.save();
                  ctx.translate(32, -31 - walkBob);
                  ctx.scale(spPulse, spPulse);
                  ctx.fillStyle = '#dc2626';
                  drawRoundedRect(-24, -7.5, 48, 15, 7.5);
                  ctx.fill();
                  ctx.strokeStyle = '#fde047';
                  ctx.lineWidth = 1.3;
                  ctx.stroke();
                  ctx.fillStyle = '#fef9c3';
                  ctx.font = '900 7.5px "Segoe UI", sans-serif';
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillText('⚡ STRIKE!', 0, 0.4);
                  ctx.restore();
                } else if (fs === 'caught') {
                  var liftProg = Math.min(1, ft / 0.35);
                  var wiggle = Math.sin(t * 22) * 3.2;
                  var cTipX = 22, cTipY = -36 - walkBob;
                  var fishX = 33 - liftProg * 7 + wiggle * 0.35;
                  var fishY = -3 - liftProg * 19 + Math.sin(t * 14) * 1.6;
                  ctx.strokeStyle = '#ca8a04';
                  ctx.lineWidth = 1.9;
                  ctx.beginPath(); ctx.moveTo(handX, handY); ctx.quadraticCurveTo(14, -27 - walkBob, cTipX, cTipY); ctx.stroke();
                  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
                  ctx.lineWidth = 0.9;
                  ctx.beginPath(); ctx.moveTo(cTipX, cTipY); ctx.lineTo(fishX, fishY - 4); ctx.stroke();
                  ctx.save();
                  ctx.translate(fishX, fishY);
                  ctx.rotate(Math.sin(t * 20) * 0.25 - 0.15);
                  var fCol = v.caughtFishColor || '#f97316';
                  ctx.fillStyle = fCol;
                  ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(10, -4 + wiggle * 0.4); ctx.lineTo(10, 4 + wiggle * 0.4); ctx.closePath(); ctx.fill();
                  ctx.beginPath(); ctx.ellipse(0, 0, 6.8, 3.8, 0, 0, Math.PI * 2); ctx.fill();
                  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)'; ctx.lineWidth = 0.7; ctx.stroke();
                  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
                  ctx.beginPath(); ctx.ellipse(-1, 1.3, 4, 1.4, 0, 0, Math.PI * 2); ctx.fill();
                  ctx.fillStyle = '#0f172a';
                  ctx.beginPath(); ctx.arc(-3.6, -0.8, 1.1, 0, Math.PI * 2); ctx.fill();
                  ctx.restore();
                  ctx.fillStyle = '#bae6fd';
                  ctx.beginPath();
                  ctx.arc(fishX - 3, fishY + 6 + ((t * 18) % 6), 1.3, 0, Math.PI * 2);
                  ctx.arc(fishX + 3, fishY + 5 + ((t * 22 + 3) % 6), 1.2, 0, Math.PI * 2);
                  ctx.fill();
                  var catchLbl = '🐟 ' + (v.caughtFishName || 'Dapat Ikan!');
                  ctx.font = '800 7.2px "Segoe UI", sans-serif';
                  var cw = ctx.measureText(catchLbl).width + 10;
                  ctx.fillStyle = 'rgba(6, 95, 70, 0.94)';
                  drawRoundedRect(fishX - cw * 0.5, fishY - 19, cw, 13, 6.5);
                  ctx.fill();
                  ctx.strokeStyle = '#6ee7b7'; ctx.lineWidth = 1; ctx.stroke();
                  ctx.fillStyle = '#ecfdf5';
                  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                  ctx.fillText(catchLbl, fishX, fishY - 12.2);
                }
              } else if (v.activity.id === 'sekolah') {
                ctx.fillStyle = '#fef9c3';
                ctx.fillRect(6, -15 - walkBob, 8, 6);
                ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 0.8; ctx.strokeRect(6, -15 - walkBob, 8, 6);
              } else if (v.activity.id === 'warung') {
                ctx.fillStyle = '#ffffff'; ctx.fillRect(8, -14 - walkBob, 5.5, 5.5);
                ctx.fillStyle = '#78350f'; ctx.fillRect(8.8, -13.5 - walkBob, 3.8, 2);
              } else if (v.activity.id === 'koperasi') {
                ctx.fillStyle = '#dc2626'; ctx.fillRect(8, -13 - walkBob, 7, 8);
                ctx.fillStyle = '#ffffff'; ctx.fillRect(8, -9 - walkBob, 7, 2);
              } else if (v.activity.id === 'kandang') {
                ctx.fillStyle = '#22c55e';
                ctx.beginPath(); ctx.ellipse(11, -11 - walkBob, 5.5, 3.2, -0.3, 0, Math.PI * 2); ctx.fill();
              } else if (v.activity.id === 'ronda') {
                ctx.fillStyle = '#1e293b'; ctx.fillRect(8, -13 - walkBob, 7, 3.2);
                ctx.fillStyle = '#fde047'; ctx.fillRect(14.5, -13.5 - walkBob, 2.2, 4.2);
              } else if (v.activity.id === 'beringin') {
                ctx.fillStyle = '#eab308';
                ctx.beginPath(); ctx.ellipse(11, -13 - walkBob + Math.sin(t * 6) * 1.2, 4.2, 3.2, -0.3, 0, Math.PI * 2); ctx.fill();
              }
            }
          } else {
            // ===== SIDE-PROFILE WALKING (LEFT / RIGHT) =====
            var sf = dir4 === 'left' ? -1 : 1;
            var stride = Math.sin(v.walkPhase) * 4.4;
            var liftA = Math.max(0, Math.cos(v.walkPhase)) * 2.2;
            var liftB = Math.max(0, -Math.cos(v.walkPhase)) * 2.2;

            ctx.strokeStyle = v.skinTone; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(0, -16 - walkBob); ctx.lineTo(-stride * 0.9 * sf, -10 - walkBob); ctx.stroke();

            ctx.strokeStyle = v.pantsColor; ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(-1.0 * sf, -7 - walkBob); ctx.lineTo(-stride * sf, -liftA);
            ctx.moveTo(1.0 * sf, -7 - walkBob); ctx.lineTo(stride * sf, -liftB);
            ctx.stroke();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.ellipse(-stride * sf + 0.8 * sf, 0.3 - liftA, 2.4, 1.2, 0, 0, Math.PI * 2);
            ctx.ellipse(stride * sf + 0.8 * sf, 0.3 - liftB, 2.4, 1.2, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = v.shirtColor;
            drawRoundedRect(-6.2, -19 - walkBob, 12.4, 13, 5);
            ctx.fill();
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)'; ctx.lineWidth = 1; ctx.stroke();

            ctx.strokeStyle = v.skinTone; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(0.8 * sf, -16 - walkBob); ctx.lineTo(stride * 0.95 * sf, -10 - walkBob); ctx.stroke();
          }
        }

        // Draw Circular Profile Photo + Name Pill + Survival HP Bar (unless already drawn inside Becak)
        if (!handledAvatarInside) {
          var avX = (vehMode === 'motor' && !isVertical)
            ? (-4.5 * (dir4 === 'left' ? -1 : 1))
            : ((vehMode === 'bike' && !isVertical) ? (-1.5 * (dir4 === 'left' ? -1 : 1)) : 0);
          var avY = -31 - walkBob - seatLift;
          var extraIcon = (vehMode === 'motor') ? '🛵' : '';
          drawVillagerAvatarBadge(v, avX, avY, 12.2, isWalking, nowMs, extraIcon);
        }

        // Subtle activity tag below feet when idle and not speaking
        if (!isWalking && v.activity && !v.bubbleText) {
          ctx.font = '700 7.5px "Segoe UI", sans-serif';
          ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.lineWidth = 2.4;
          ctx.strokeText(v.activity.label, 0, 11);
          ctx.fillText(v.activity.label, 0, 11);
        }

        ctx.restore();
      }

      // Wrap comment text cleanly for the fluffy cloud bubble
      function wrapCloudText(text, maxWidthPx) {
        var words = String(text || '').split(' ');
        var lines = [];
        var line = '';
        for (var i = 0; i < words.length; i++) {
          var word = words[i];
          var test = line ? (line + ' ' + word) : word;
          if (ctx.measureText(test).width > maxWidthPx && line) {
            lines.push(line);
            line = word;
            if (lines.length >= 2) {
              var rest = words.slice(i).join(' ');
              if (ctx.measureText(rest).width > maxWidthPx) {
                while (rest.length > 3 && ctx.measureText(rest + '…').width > maxWidthPx) {
                  rest = rest.slice(0, -1);
                }
                rest += '…';
              }
              lines.push(rest);
              return lines;
            }
          } else {
            line = test;
          }
        }
        if (line) lines.push(line);
        return lines;
      }

      // Sleek Pill / Capsule Speech Bubble ("Bubble Kapsul") drawn cleanly on top of villagers!
      function drawCapsuleSpeechBubble(v, t, nowMs) {
        if (!v.bubbleText || nowMs >= v.bubbleExpiresMs) {
          v.bubbleText = '';
          return;
        }
        var ageMs = nowMs - v.bubbleCreatedMs;
        var remainMs = v.bubbleExpiresMs - nowMs;

        // Spring pop-in & smooth fade-out
        var scaleIn = ageMs < 220 ? (0.45 + 0.58 * Math.sin((ageMs / 220) * Math.PI * 0.62)) : 1.0;
        var alphaOut = remainMs < 420 ? Math.max(0, remainMs / 420) : 1.0;
        var floatY = Math.sin(t * 3.2 + v.walkPhase) * 1.6;

        ctx.save();
        ctx.font = '700 10px "Segoe UI", Roboto, sans-serif';
        var lines = wrapCloudText(v.bubbleText, 134);
        var maxLineW = 42;
        for (var i = 0; i < lines.length; i++) {
          var lw = ctx.measureText(lines[i]).width;
          if (lw > maxLineW) maxLineW = lw;
        }

        var lineH = 12.8;
        var boxW = Math.min(160, maxLineW + 24);
        var boxH = lines.length * lineH + 12;
        var halfW = boxW * 0.5;
        var halfH = boxH * 0.5;
        var radius = Math.min(halfH, 16);

        var sc = state.charScale;
        var bikeLift = (v.state === 'walking' && v.onBike) ? 7 : 0;
        var headTopY = v.y + v.jumpOffset - ((62 + bikeLift) * sc);
        // Clamp X so capsule never clips outside world bounds
        var anchorX = v.x;
        var cx = Math.max(halfW + 12, Math.min(WORLD_W - halfW - 12, anchorX));
        var cy = Math.max(halfH + 52, headTopY - halfH - 12) + floatY;
        var tailShiftX = Math.max(-halfW + 16, Math.min(halfW - 16, anchorX - cx));

        ctx.globalAlpha = alphaOut;
        ctx.translate(cx, cy);
        ctx.scale(scaleIn, scaleIn);

        // Soft drop shadow
        ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
        drawRoundedRect(-halfW + 1.5, -halfH + 3, boxW, boxH, radius);
        ctx.fill();

        // Main capsule pill body + border
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = v.isVip ? '#f59e0b' : '#38bdf8';
        ctx.lineWidth = 1.8;
        drawRoundedRect(-halfW, -halfH, boxW, boxH, radius);
        ctx.fill();
        ctx.stroke();

        // Clean downward pointer triangle toward villager head
        ctx.beginPath();
        ctx.moveTo(tailShiftX - 5.5, halfH - 0.8);
        ctx.lineTo(tailShiftX, halfH + 7.2);
        ctx.lineTo(tailShiftX + 5.5, halfH - 0.8);
        ctx.closePath();
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = v.isVip ? '#f59e0b' : '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(tailShiftX - 5.5, halfH - 0.4);
        ctx.lineTo(tailShiftX, halfH + 7.2);
        ctx.lineTo(tailShiftX + 5.5, halfH - 0.4);
        ctx.stroke();
        // Mask top seam of pointer triangle cleanly with white fill
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(tailShiftX - 4.6, halfH - 2.2, 9.2, 3.0);

        // Crisp readable dark slate comment text inside capsule
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        var startY = -((lines.length - 1) * lineH) * 0.5;
        for (var li = 0; li < lines.length; li++) {
          ctx.fillText(lines[li], 0, startY + li * lineH + 0.3);
        }

        ctx.restore();
      }

      // ================================================================
      // 9B. HORROR MALAM KUNTILANAK, EVENT DARURAT & DEKORASI PESTA DESA
      // ================================================================
      function drawNightKuntilanaks(atmo, t, nowMs) {
        if (!state.horrorNightEnabled || state.kuntilanaks.length === 0) return;

        var kh = 62 * state.charScale;
        var ratio = (kuntiImgReady && kuntiImg.naturalHeight > 0)
          ? (kuntiImg.naturalWidth / kuntiImg.naturalHeight)
          : 0.40;
        var kw = kh * ratio;

        for (var idx = 0; idx < state.kuntilanaks.length; idx++) {
          var kt = state.kuntilanaks[idx];
          if (kt.hp <= 0 || nowMs < (kt.repelUntilMs || 0)) continue;

          var ph = kt.orbitPhase || 0;
          var floatLift = 13 + Math.sin(t * 2.3 + ph) * 6.5;
          var eerieTilt = Math.sin(t * 1.55 + ph) * 0.06;
          var isHurt = nowMs < (kt.hurtFlashUntilMs || 0);
          var flicker = isHurt ? 1.0 : ((Math.sin(t * 13.7 + ph) > 0.92) ? 0.50 : (0.82 + Math.sin(t * 2.3 + ph) * 0.14));

          var kx = kt.x;
          var ky = kt.y - floatLift;

          ctx.save();
          ctx.fillStyle = 'rgba(148, 235, 245, 0.18)';
          ctx.beginPath();
          ctx.ellipse(kx, kt.y + 8, 16 * state.charScale, 5.5 * state.charScale, 0, 0, Math.PI * 2);
          ctx.fill();

          var aura = ctx.createRadialGradient(kx, ky - kh * 0.46, 4, kx, ky - kh * 0.46, kh * 0.72);
          aura.addColorStop(0, isHurt ? 'rgba(251, 113, 133, 0.55)' : ('rgba(186, 230, 253, ' + (0.40 * flicker).toFixed(2) + ')'));
          aura.addColorStop(0.55, isHurt ? 'rgba(239, 68, 68, 0.22)' : ('rgba(56, 189, 248, ' + (0.14 * flicker).toFixed(2) + ')'));
          aura.addColorStop(1, 'rgba(15, 23, 42, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(kx, ky - kh * 0.46, kh * 0.72, 0, Math.PI * 2);
          ctx.fill();

          for (var w = 0; w < 4; w++) {
            var wx = kx + Math.sin(t * 1.9 + w * 1.7 + ph) * (14 * state.charScale);
            var wy = ky - 4 + Math.cos(t * 2.2 + w * 1.4 + ph) * 5;
            ctx.fillStyle = 'rgba(224, 242, 254, ' + (0.24 * flicker).toFixed(2) + ')';
            ctx.beginPath();
            ctx.ellipse(wx, wy, 7 + w * 1.5, 3.2, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.translate(kx, ky);
          ctx.rotate(eerieTilt);
          ctx.scale(kt.facing < 0 ? -1 : 1, 1);
          ctx.globalAlpha = flicker;
          if (kuntiImgReady) {
            ctx.drawImage(kuntiImg, -kw * 0.5, -kh, kw, kh);
          } else {
            ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
            ctx.beginPath();
            ctx.ellipse(0, -kh * 0.48, kw * 0.42, kh * 0.45, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Enemy HP Bar above Kuntilanak
          var hpPct = Math.max(0, Math.min(1, kt.hp / Math.max(1, kt.maxHp)));
          var barW = 36, barH = 4.6;
          var barY = ky - kh - 8;
          ctx.save();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
          drawRoundedRect(kx - barW * 0.5 - 1, barY - 1, barW + 2, barH + 2, 3);
          ctx.fill();
          ctx.fillStyle = '#a855f7';
          drawRoundedRect(kx - barW * 0.5, barY, barW * hpPct, barH, 2.2);
          ctx.fill();
          ctx.fillStyle = '#f3e8ff';
          ctx.font = '800 6.5px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('👻 ' + Math.round(kt.hp) + ' HP', kx, barY - 4);
          ctx.restore();

          if (kt.whisperText && nowMs < kt.whisperUntilMs) {
            ctx.save();
            ctx.font = 'italic 800 8.2px "Segoe UI", sans-serif';
            var ww = ctx.measureText(kt.whisperText).width + 14;
            var wyTop = barY - 19;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            drawRoundedRect(kx - ww * 0.5, wyTop - 7.5, ww, 15, 7.5);
            ctx.fill();
            ctx.strokeStyle = 'rgba(165, 243, 252, 0.75)';
            ctx.lineWidth = 1.1;
            ctx.stroke();
            ctx.fillStyle = '#cffafe';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(kt.whisperText, kx, wyTop + 0.3);
            ctx.restore();
          }
        }
      }

      function drawRunawayAnimal(ra, t, nowMs) {
        if (!ra || ra.hp <= 0) return;
        var isHurt = nowMs < (ra.hurtFlashUntilMs || 0);
        var isFleeing = nowMs < (ra.fleeUntilMs || 0);
        var phase = ra.chargePhase || 0;
        var bounce = Math.abs(Math.sin(t * 16 + phase)) * 2.8;
        var dir4 = ra.dir4 || (ra.dir >= 0 ? 'right' : 'left');
        var isVert = (dir4 === 'up' || dir4 === 'down');
        var rKind = (ra.kind === 'goat') ? 'goat' : 'cow';

        var scR = (rKind === 'goat') ? (state.goatScale || 1.0) : (state.cowScale || 1.0);

        // Fast-paced 4-directional GIF sprite for runaway livestock
        var raGif = getTernakGifDrawInfo(rKind, dir4, t * 2100 + phase * 380);
        if (raGif) {
          var rTargetH = (rKind === 'cow' ? (isVert ? 45 : 42) : (isVert ? 34 : 32)) * scR;
          var rDrawW = rTargetH * (raGif.w / Math.max(1, raGif.h));
          var rDrawH = rTargetH;

          ctx.save();
          ctx.translate(ra.x, ra.y - bounce);

          // Ground shadow
          ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
          ctx.beginPath();
          ctx.ellipse(0, 3 + bounce, Math.max(8, rDrawW * 0.38), (isVert ? 5.8 : 5.2) * scR, 0, 0, Math.PI * 2);
          ctx.fill();

          // Angry charging red aura ring (or emerald startled ring when fleeing Musholla)
          ctx.strokeStyle = isHurt ? 'rgba(253, 224, 71, 0.95)' : (isFleeing ? 'rgba(110, 231, 183, 0.8)' : 'rgba(239, 68, 68, 0.65)');
          ctx.lineWidth = isHurt ? 2.5 : 1.7;
          ctx.beginPath();
          ctx.ellipse(0, 1 + bounce, Math.max(10, rDrawW * 0.46), (isVert ? 7.0 : 6.6) * scR, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.save();
          if (raGif.flipX) ctx.scale(-1, 1);
          if (isHurt) ctx.globalAlpha = 0.78;
          ctx.drawImage(raGif.img, -rDrawW * 0.5, 2 - rDrawH, rDrawW, rDrawH);
          ctx.restore();

          if (isHurt) {
            ctx.fillStyle = 'rgba(254, 202, 202, 0.32)';
            ctx.beginPath();
            ctx.ellipse(0, -rDrawH * 0.45, rDrawW * 0.4, rDrawH * 0.38, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          // HP Bar & Rampage Tag above runaway animal
          var hpPctG = Math.max(0, Math.min(1, ra.hp / Math.max(1, ra.maxHp)));
          var barWG = 36, barHG = 4.6;
          var barYG = -rDrawH - 7;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
          drawRoundedRect(-barWG * 0.5 - 1, barYG - 1, barWG + 2, barHG + 2, 3);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          drawRoundedRect(-barWG * 0.5, barYG, barWG * hpPctG, barHG, 2.2);
          ctx.fill();

          ctx.fillStyle = isFleeing ? '#047857' : '#dc2626';
          drawRoundedRect(-30, barYG - 13.5, 60, 11.5, 5.5);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.font = '900 6.8px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          var iconLbl = (rKind === 'goat') ? '🐐' : '🐄';
          var nameLbl = (rKind === 'goat') ? 'KAMBING ' : 'SAPI ';
          ctx.fillText(isFleeing ? (iconLbl + ' MENJAUH!') : (iconLbl + ' ' + nameLbl + Math.round(ra.hp)), 0, barYG - 7.6);
          ctx.restore();
          return;
        }

        ctx.save();
        ctx.translate(ra.x, ra.y - bounce);
        ctx.scale(scR, scR);

        // Ground shadow (adapts width to side vs front/back view)
        ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
        ctx.beginPath();
        ctx.ellipse(0, 3 + bounce, isVert ? 12.0 : 16.5, isVert ? 5.6 : 5.0, 0, 0, Math.PI * 2);
        ctx.fill();

        // Angry charging red aura ring (or cyan startled ring when fleeing Musholla)
        ctx.strokeStyle = isHurt ? 'rgba(253, 224, 71, 0.95)' : (isFleeing ? 'rgba(110, 231, 183, 0.8)' : 'rgba(239, 68, 68, 0.58)');
        ctx.lineWidth = isHurt ? 2.4 : 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 1 + bounce, isVert ? 15.0 : 19.5, isVert ? 6.8 : 6.4, 0, 0, Math.PI * 2);
        ctx.stroke();

        var legOsc = Math.sin(t * 20 + phase);
        var tailWag = Math.sin(t * 14 + phase) * 3.4;

        if (dir4 === 'down') {
          // ===== FRONT VIEW (Running Down / Toward Camera) =====
          var swayX = Math.sin(t * 14 + phase) * 0.9;
          var fLegL = legOsc * 3.8;
          var fLegR = -legOsc * 3.8;

          // Peeking tail behind right/left hip
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.0;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(7.5, -14);
          ctx.quadraticCurveTo(11.5 + tailWag * 0.4, -12, 12.2 + tailWag * 0.6, -7);
          ctx.stroke();
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.ellipse(12.4 + tailWag * 0.6, -6.4, 2.0, 1.5, 0.2, 0, Math.PI * 2);
          ctx.fill();

          // Rear legs (wider stance behind torso)
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          ctx.moveTo(-6.8, -7.5); ctx.lineTo(-7.6, 0.4 + Math.max(0, -fLegL * 0.6));
          ctx.moveTo(6.8, -7.5); ctx.lineTo(7.6, 0.4 + Math.max(0, -fLegR * 0.6));
          ctx.stroke();
          ctx.fillStyle = '#111827';
          ctx.fillRect(-9.0, -0.3 + Math.max(0, -fLegL * 0.6), 2.9, 2.1);
          ctx.fillRect(6.1, -0.3 + Math.max(0, -fLegR * 0.6), 2.9, 2.1);

          // Front-facing White Holstein Cow Body (barrel chest)
          ctx.fillStyle = isHurt ? '#fecaca' : '#ffffff';
          ctx.beginPath();
          ctx.ellipse(swayX, -13.2, 10.6, 8.8, 0, 0, Math.PI * 2);
          ctx.fill();

          // Clipped black spots on shoulders & upper back
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(swayX, -13.2, 10.3, 8.5, 0, 0, Math.PI * 2);
          ctx.clip();
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.ellipse(swayX - 5.8, -16.2, 5.0, 4.4, -0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(swayX + 6.4, -12.6, 4.4, 4.6, 0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(swayX - 2.0, -20.0, 4.6, 3.0, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.ellipse(swayX, -13.2, 10.6, 8.8, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Front pumping legs + hooves
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3.4;
          ctx.beginPath();
          ctx.moveTo(-4.4, -6.5); ctx.lineTo(-4.6, 1.8 + fLegL * 0.55);
          ctx.moveTo(4.4, -6.5); ctx.lineTo(4.6, 1.8 + fLegR * 0.55);
          ctx.stroke();
          ctx.fillStyle = '#111827';
          ctx.fillRect(-6.2, 1.1 + fLegL * 0.55, 3.2, 2.3);
          ctx.fillRect(3.0, 1.1 + fLegR * 0.55, 3.2, 2.3);

          // Front-facing Head (charging forward slightly lower)
          var fhx = swayX * 1.2;
          var fhy = -11.4 + Math.abs(legOsc) * 0.8;

          // Symmetrical Black Ears
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.ellipse(fhx - 7.8, fhy - 2.6, 3.3, 1.7, -0.35, 0, Math.PI * 2);
          ctx.ellipse(fhx + 7.8, fhy - 2.6, 3.3, 1.7, 0.35, 0, Math.PI * 2);
          ctx.fill();

          // Curved Ivory Horns (left & right outward & upward)
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.moveTo(fhx - 4.2, fhy - 4.8);
          ctx.quadraticCurveTo(fhx - 8.8, fhy - 8.4, fhx - 6.8, fhy - 11.4);
          ctx.moveTo(fhx + 4.2, fhy - 4.8);
          ctx.quadraticCurveTo(fhx + 8.8, fhy - 8.4, fhx + 6.8, fhy - 11.4);
          ctx.stroke();

          // Main White Face
          ctx.fillStyle = isHurt ? '#fecaca' : '#ffffff';
          ctx.beginPath();
          ctx.ellipse(fhx, fhy, 6.8, 5.9, 0, 0, Math.PI * 2);
          ctx.fill();

          // Black crown / eye spot on face
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(fhx, fhy, 6.6, 5.7, 0, 0, Math.PI * 2);
          ctx.clip();
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.ellipse(fhx - 3.6, fhy - 2.6, 4.0, 3.5, -0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(fhx + 4.2, fhy - 3.8, 3.0, 2.6, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.ellipse(fhx, fhy, 6.8, 5.9, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Wide Pink Cow Snout / Muzzle with 2 Nostrils
          ctx.fillStyle = '#fda4af';
          ctx.beginPath();
          ctx.ellipse(fhx, fhy + 3.4, 5.2, 3.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#be185d';
          ctx.lineWidth = 0.75;
          ctx.stroke();
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.ellipse(fhx - 2.1, fhy + 3.2, 0.9, 0.7, -0.2, 0, Math.PI * 2);
          ctx.ellipse(fhx + 2.1, fhy + 3.2, 0.9, 0.7, 0.2, 0, Math.PI * 2);
          ctx.fill();

          // Two Glowing Angry Red Eyes + V-shaped Furrowed Brows
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.arc(fhx - 2.9, fhy - 0.8, 1.35, 0, Math.PI * 2);
          ctx.arc(fhx + 2.9, fhy - 0.8, 1.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#111827';
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(fhx - 4.7, fhy - 2.6); ctx.lineTo(fhx - 1.2, fhy - 1.6);
          ctx.moveTo(fhx + 4.7, fhy - 2.6); ctx.lineTo(fhx + 1.2, fhy - 1.6);
          ctx.stroke();
        } else if (dir4 === 'up') {
          // ===== BACK VIEW (Running Up / Northward Away From Camera) =====
          var swayUp = Math.sin(t * 14 + phase) * 0.9;
          var bLegL = legOsc * 3.8;
          var bLegR = -legOsc * 3.8;

          // Peeking Horns & Ears at top of shoulders
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 2.0;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(swayUp - 3.6, -20.5);
          ctx.quadraticCurveTo(swayUp - 7.8, -23.5, swayUp - 6.2, -26.2);
          ctx.moveTo(swayUp + 3.6, -20.5);
          ctx.quadraticCurveTo(swayUp + 7.8, -23.5, swayUp + 6.2, -26.2);
          ctx.stroke();

          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.ellipse(swayUp - 7.4, -19.2, 3.0, 1.6, 0.3, 0, Math.PI * 2);
          ctx.ellipse(swayUp + 7.4, -19.2, 3.0, 1.6, -0.3, 0, Math.PI * 2);
          ctx.fill();

          // Upper crown of head peeking above back
          ctx.fillStyle = isHurt ? '#fecaca' : '#ffffff';
          ctx.beginPath();
          ctx.ellipse(swayUp, -19.2, 5.6, 3.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1.0;
          ctx.stroke();

          // Front legs slightly visible underneath sides
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2.9;
          ctx.beginPath();
          ctx.moveTo(-6.6, -7.5); ctx.lineTo(-7.2, 0.2 + Math.max(0, -bLegL * 0.55));
          ctx.moveTo(6.6, -7.5); ctx.lineTo(7.2, 0.2 + Math.max(0, -bLegR * 0.55));
          ctx.stroke();

          // Rear pumping legs + dark hooves
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(-4.5, -6.2); ctx.lineTo(-4.8, 1.9 + bLegL * 0.55);
          ctx.moveTo(4.5, -6.2); ctx.lineTo(4.8, 1.9 + bLegR * 0.55);
          ctx.stroke();
          ctx.fillStyle = '#111827';
          ctx.fillRect(-6.4, 1.1 + bLegL * 0.55, 3.2, 2.4);
          ctx.fillRect(3.2, 1.1 + bLegR * 0.55, 3.2, 2.4);

          // Broad White Rump / Back Body
          ctx.fillStyle = isHurt ? '#fecaca' : '#ffffff';
          ctx.beginPath();
          ctx.ellipse(swayUp, -12.4, 10.8, 8.8, 0, 0, Math.PI * 2);
          ctx.fill();

          // Clipped Holstein Black Spots across back & rump
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(swayUp, -12.4, 10.5, 8.5, 0, 0, Math.PI * 2);
          ctx.clip();
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.ellipse(swayUp - 5.2, -15.5, 5.5, 4.6, -0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(swayUp + 5.6, -10.5, 5.2, 5.0, 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(swayUp - 2.4, -7.5, 3.8, 3.0, 0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.ellipse(swayUp, -12.4, 10.8, 8.8, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Prominent Swaying White Tail with Black Tuft hanging down rump center
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(swayUp, -12.2);
          ctx.quadraticCurveTo(swayUp + tailWag * 0.65, -7.2, swayUp + tailWag, -2.5);
          ctx.stroke();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 0.7;
          ctx.stroke();
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.ellipse(swayUp + tailWag, -1.7, 2.2, 2.7, tailWag * 0.08, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // ===== SIDE VIEW (Running Left / Right) =====
          ctx.save();
          ctx.scale(dir4 === 'left' ? -1 : 1, 1);

          var legSwing = legOsc * 4.6;
          // Swishing white tail with black tuft
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.0;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-12.5, -12);
          ctx.quadraticCurveTo(-18, -10 + tailWag * 0.5, -19.5, -5 + tailWag);
          ctx.stroke();
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.ellipse(-20, -4.5 + tailWag, 2.4, 1.8, 0.3, 0, Math.PI * 2);
          ctx.fill();

          // White legs (back & front pair) with dark black hooves
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#f1f5f9';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(-8.5, -5.5); ctx.lineTo(-9 - legSwing * 0.7, 1.5);
          ctx.moveTo(5.5, -5.5); ctx.lineTo(6 + legSwing * 0.7, 1.5);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3.4;
          ctx.beginPath();
          ctx.moveTo(-5.5, -5.5); ctx.lineTo(-5.5 + legSwing, 2.2);
          ctx.moveTo(8.0, -5.5); ctx.lineTo(8.5 - legSwing, 2.2);
          ctx.stroke();

          // Black cow hooves
          ctx.fillStyle = '#111827';
          ctx.fillRect(-10.5 - legSwing * 0.7, 0.6, 3.0, 2.2);
          ctx.fillRect(4.5 + legSwing * 0.7, 0.6, 3.0, 2.2);
          ctx.fillRect(-7.0 + legSwing, 1.2, 3.2, 2.4);
          ctx.fillRect(7.0 - legSwing, 1.2, 3.2, 2.4);

          // Pure White Holstein Cow Body (Sapi Putih)
          ctx.fillStyle = isHurt ? '#fecaca' : '#ffffff';
          ctx.beginPath();
          ctx.ellipse(0, -11.5, 14.5, 8.2, 0, 0, Math.PI * 2);
          ctx.fill();

          // Crisp Black Holstein Cow Spots (Corak Hitam) clipped cleanly inside the body!
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(0, -11.5, 14.2, 7.9, 0, 0, Math.PI * 2);
          ctx.clip();
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.ellipse(-2.5, -15.8, 6.2, 4.4, -0.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(-11.2, -10.0, 4.6, 4.8, 0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(4.8, -8.2, 3.6, 2.7, -0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(9.5, -14.8, 3.2, 2.6, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Clean body outline
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.ellipse(0, -11.5, 14.5, 8.2, 0, 0, Math.PI * 2);
          ctx.stroke();

          // White Cow Head with Black Ear & Forehead Spot + Pink Snout
          var hx = 14.2;
          var hy = -13.2;
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.ellipse(hx - 3.6, hy - 3.6, 3.2, 1.8, -0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = isHurt ? '#fecaca' : '#ffffff';
          ctx.beginPath();
          ctx.ellipse(hx, hy, 6.6, 5.1, 0.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(hx, hy, 6.4, 4.9, 0.18, 0, Math.PI * 2);
          ctx.clip();
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.ellipse(hx - 2.2, hy - 2.4, 3.8, 3.0, 0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.ellipse(hx, hy, 6.6, 5.1, 0.18, 0, Math.PI * 2);
          ctx.stroke();

          // Cute pink cow snout / muzzle with nostrils
          ctx.fillStyle = '#fda4af';
          ctx.beginPath();
          ctx.ellipse(hx + 4.4, hy + 1.4, 3.3, 2.6, 0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#be185d';
          ctx.lineWidth = 0.7;
          ctx.stroke();
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.arc(hx + 3.8, hy + 1.1, 0.75, 0, Math.PI * 2);
          ctx.arc(hx + 5.5, hy + 1.4, 0.75, 0, Math.PI * 2);
          ctx.fill();

          // Curved cream/ivory charging horns
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(hx - 1.5, hy - 4.0); ctx.quadraticCurveTo(hx + 1.5, hy - 8.5, hx + 4.5, hy - 7.6);
          ctx.moveTo(hx + 0.6, hy - 3.6); ctx.quadraticCurveTo(hx + 3.5, hy - 7.5, hx + 6.4, hy - 6.0);
          ctx.stroke();

          // Glowing angry red eye with furrowed brow
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.arc(hx + 1.6, hy - 1.0, 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#111827';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(hx - 0.2, hy - 2.6);
          ctx.lineTo(hx + 3.1, hy - 1.7);
          ctx.stroke();

          ctx.restore();
        }

        // HP Bar & Rampage Tag above white-black spotted cow
        var hpPct = Math.max(0, Math.min(1, ra.hp / Math.max(1, ra.maxHp)));
        var barW = 36, barH = 4.6;
        var barY = isVert ? -33 : -31;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        drawRoundedRect(-barW * 0.5 - 1, barY - 1, barW + 2, barH + 2, 3);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        drawRoundedRect(-barW * 0.5, barY, barW * hpPct, barH, 2.2);
        ctx.fill();

        ctx.fillStyle = isFleeing ? '#047857' : '#dc2626';
        drawRoundedRect(-30, barY - 13.5, 60, 11.5, 5.5);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 6.8px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isFleeing ? '🐄 MENJAUH!' : ('🐄 SAPI ' + Math.round(ra.hp)), 0, barY - 7.6);
        ctx.restore();
      }

      function drawCombatWeaponFx(t, nowMs) {
        // 1. Projectiles (Bullets from Mawar / Tap-Tap counterattack bolts)
        if (state.projectiles.length > 0) {
          ctx.save();
          for (var i = 0; i < state.projectiles.length; i++) {
            var pr = state.projectiles[i];
            if (pr.delay > 0) continue;
            var ang = Math.atan2(pr.vy, pr.vx);
            ctx.save();
            ctx.translate(pr.x, pr.y);
            ctx.rotate(ang);
            ctx.strokeStyle = pr.glow || '#fde047';
            ctx.lineWidth = 4.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-10, 0);
            ctx.lineTo(4, 0);
            ctx.stroke();
            ctx.fillStyle = pr.color || '#f43f5e';
            ctx.beginPath();
            ctx.arc(3, 0, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        }

        // 2. Homing Rockets (Finger Heart: launch up to sky -> dive onto target!)
        if (state.rockets.length > 0) {
          ctx.save();
          for (var r = 0; r < state.rockets.length; r++) {
            var rk = state.rockets[r];
            // Target lock crosshair on enemy when diving
            if (rk.phase === 'dive' && rk.targetRef && rk.targetRef.hp > 0) {
              var tx = rk.targetRef.x;
              var ty = rk.targetType === 'kuntilanak' ? (rk.targetRef.y - 26) : (rk.targetRef.y - 12);
              ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.arc(tx, ty, 11 + Math.sin(t * 18) * 2, 0, Math.PI * 2);
              ctx.stroke();
            }
            // Smoke trail
            for (var tr = 0; tr < rk.trail.length; tr++) {
              var tp = rk.trail[tr];
              var tf = (tr + 1) / rk.trail.length;
              ctx.fillStyle = 'rgba(241, 245, 249, ' + (tf * 0.55).toFixed(2) + ')';
              ctx.beginPath();
              ctx.arc(tp.x, tp.y, 1.8 + tf * 3.4, 0, Math.PI * 2);
              ctx.fill();
            }
            // Rocket body oriented along velocity vector
            var rAng = Math.atan2(rk.vy, rk.vx);
            ctx.save();
            ctx.translate(rk.x, rk.y);
            ctx.rotate(rAng);
            // Fiery exhaust flame
            ctx.fillStyle = '#fb923c';
            ctx.beginPath();
            ctx.moveTo(-8, -3.2);
            ctx.lineTo(-17 - Math.random() * 6, 0);
            ctx.lineTo(-8, 3.2);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.moveTo(-8, -1.6);
            ctx.lineTo(-13, 0);
            ctx.lineTo(-8, 1.6);
            ctx.closePath();
            ctx.fill();
            // White fuselage + Red nosecone + Red fins
            ctx.fillStyle = '#ffffff';
            drawRoundedRect(-8, -3.6, 15, 7.2, 3);
            ctx.fill();
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 0.8;
            ctx.stroke();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.moveTo(6, -3.6);
            ctx.lineTo(13, 0);
            ctx.lineTo(6, 3.6);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-8, -3.6); ctx.lineTo(-11, -7.2); ctx.lineTo(-4, -3.6);
            ctx.moveTo(-8, 3.6); ctx.lineTo(-11, 7.2); ctx.lineTo(-4, 3.6);
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        }

        // 3. Petir Dahsyat (Donat Gift: Jagged multi-layer sky-to-target lightning bolts!)
        if (state.lightnings.length > 0) {
          ctx.save();
          for (var l = 0; l < state.lightnings.length; l++) {
            var lt = state.lightnings[l];
            if (lt.delay > 0 || !lt.triggered || !lt.points || lt.points.length < 2) continue;
            var alpha = Math.max(0, lt.life);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            // Outer electric cyan glow
            ctx.strokeStyle = 'rgba(56, 189, 248, ' + (alpha * 0.72).toFixed(2) + ')';
            ctx.lineWidth = 10 * alpha + 2;
            ctx.beginPath();
            for (var p = 0; p < lt.points.length; p++) {
              if (p === 0) ctx.moveTo(lt.points[p].x, lt.points[p].y);
              else ctx.lineTo(lt.points[p].x, lt.points[p].y);
            }
            ctx.stroke();
            // Bright white-gold core bolt
            ctx.strokeStyle = 'rgba(255, 255, 255, ' + alpha.toFixed(2) + ')';
            ctx.lineWidth = 3.6 * alpha + 1;
            ctx.stroke();
            // Impact ground shock ring
            ctx.strokeStyle = 'rgba(125, 211, 252, ' + (alpha * 0.9).toFixed(2) + ')';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.ellipse(lt.tx, lt.ty + 6, 14 + (1 - alpha) * 34, 6 + (1 - alpha) * 12, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 4. Explosions
        if (state.explosions.length > 0) {
          ctx.save();
          for (var e = 0; e < state.explosions.length; e++) {
            var ex = state.explosions[e];
            var prog = 1 - ex.life;
            var rad = ex.r + prog * ex.maxR;
            ctx.globalAlpha = Math.max(0, ex.life * 0.85);
            var eg = ctx.createRadialGradient(ex.x, ex.y, 2, ex.x, ex.y, rad);
            eg.addColorStop(0, '#fef08a');
            eg.addColorStop(0.5, ex.color || '#fb923c');
            eg.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = eg;
            ctx.beginPath();
            ctx.arc(ex.x, ex.y, rad, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // 5. Floating Damage / Defense Texts
        if (state.damageTexts.length > 0) {
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '900 11px "Segoe UI", sans-serif';
          for (var dtIdx = 0; dtIdx < state.damageTexts.length; dtIdx++) {
            var dtxt = state.damageTexts[dtIdx];
            ctx.globalAlpha = Math.max(0, dtxt.life);
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
            ctx.lineWidth = 3;
            ctx.strokeText(dtxt.text, dtxt.x, dtxt.y);
            ctx.fillStyle = dtxt.color;
            ctx.fillText(dtxt.text, dtxt.x, dtxt.y);
          }
          ctx.restore();
        }

        // 6. Brief Sky Thunder Flash Overlay
        if (state.skyFlashAlpha > 0.01) {
          ctx.save();
          ctx.fillStyle = 'rgba(224, 242, 254, ' + Math.min(0.65, state.skyFlashAlpha).toFixed(2) + ')';
          ctx.fillRect(0, 0, WORLD_W, WORLD_H);
          ctx.restore();
        }
      }

      function drawEmergencyEntity(t, nowMs) {
        var em = state.emergency;
        if (!em.active) return;

        ctx.save();
        if (em.type === 'runaway_goat') {
          // Frantic sprinting runaway goat using 4-directional kambing GIF!
          var bounce = Math.abs(Math.sin(t * 16)) * 3.0;
          var emDir4 = em.dir4 || (em.dir >= 0 ? 'right' : 'left');
          var emGif = getTernakGifDrawInfo('goat', emDir4, t * 2100);
          ctx.translate(em.x, em.y - bounce);
          var gSc = state.goatScale || 1.0;
          var badgeY = -32 * gSc;
          if (emGif) {
            var egH = ((emDir4 === 'up' || emDir4 === 'down') ? 34 : 32) * gSc;
            var egW = egH * (emGif.w / Math.max(1, emGif.h));
            badgeY = -egH - 13;
            ctx.fillStyle = 'rgba(0,0,0,0.25)';
            ctx.beginPath();
            ctx.ellipse(0, 3 + bounce, Math.max(7, egW * 0.4), 4.2 * gSc, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.save();
            if (emGif.flipX) ctx.scale(-1, 1);
            ctx.drawImage(emGif.img, -egW * 0.5, 2 - egH, egW, egH);
            ctx.restore();
          } else {
            ctx.save();
            ctx.scale(em.dir * gSc, gSc);
            ctx.fillStyle = 'rgba(0,0,0,0.25)';
            ctx.beginPath();
            ctx.ellipse(0, 3 + bounce, 11, 4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.ellipse(0, -8, 10, 5.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            var ls = Math.sin(t * 18) * 4;
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(-5, -4); ctx.lineTo(-5 - ls, 2);
            ctx.moveTo(5, -4); ctx.lineTo(5 + ls, 2);
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.ellipse(10, -12, 4.5, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Red alert badge
          ctx.fillStyle = '#dc2626';
          drawRoundedRect(-26, badgeY, 52, 13, 6.5);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.font = '900 7.5px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🐐 KABUR!', 0, badgeY + 6.7);
        } else if (em.type === 'chicken_thief') {
          // Sneaky shadowy Maling Ayam near Kandang!
          var sneak = Math.sin(t * 8) * 1.5;
          ctx.translate(em.x, em.y + sneak);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
          ctx.beginPath();
          ctx.ellipse(0, 2, 11, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
          // Dark cloak & sneaky hat
          ctx.fillStyle = '#0f172a';
          drawRoundedRect(-8, -22, 16, 20, 6);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, -27, 7.5, 0, Math.PI * 2);
          ctx.fill();
          // Glowing shifty eyes
          ctx.fillStyle = '#fde047';
          ctx.fillRect(-3.5, -28.5, 2.2, 1.8);
          ctx.fillRect(1.5, -28.5, 2.2, 1.8);
          // Loot sack on back
          ctx.fillStyle = '#a16207';
          ctx.beginPath();
          ctx.arc(-8 * em.dir, -14, 5.5, 0, Math.PI * 2);
          ctx.fill();

          // Alert pill
          ctx.fillStyle = '#dc2626';
          drawRoundedRect(-30, -48, 60, 13, 6.5);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.font = '900 7.2px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🚨 MALING!', 0, -41.3);
        }
        ctx.restore();

        // Kentongan sound-wave rings from Pos Ronda (82, 544) when viewers type 'ronda'!
        if (em.kentonganRingT > 0) {
          var p = 1 - em.kentonganRingT;
          ctx.save();
          ctx.strokeStyle = 'rgba(253, 224, 71, ' + (em.kentonganRingT * 0.9).toFixed(2) + ')';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(82, 544, 14 + p * 54, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.font = '900 9px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🔔 TONG! TONG!', 82, 514 - p * 14);
          ctx.restore();
        }
      }

      function drawVillageLevelDecor(atmo, t, nowMs) {
        var isPasarMalam = nowMs < state.pasarMalamUntilMs;
        if (state.desaLevel < 2 && !isPasarMalam) return;

        var colors = ['#ef4444', '#facc15', '#38bdf8', '#4ade80', '#f472b6', '#fb923c'];
        ctx.save();
        // Festive bridge lampion string (unlocked at Desa Lv.2+)
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(234, 214);
        ctx.quadraticCurveTo(270, 224, 306, 214);
        ctx.stroke();
        for (var i = 0; i < 6; i++) {
          var frac = (i + 0.5) / 6;
          var lx = 234 + frac * 72;
          var ly = 214 + Math.sin(frac * Math.PI) * 7;
          var col = colors[(i + Math.floor(t * 2)) % colors.length];
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(lx, ly + 2.5, isPasarMalam ? 3.8 : 2.9, 0, Math.PI * 2);
          ctx.fill();
        }

        // Extra radiant Pasar Malam rainbow light strings around Pohon Beringin!
        if (isPasarMalam || state.desaLevel >= 3) {
          var anchors = [[164, 316], [342, 316], [164, 424], [342, 424]];
          for (var a = 0; a < anchors.length; a++) {
            var ax = anchors[a][0], ay = anchors[a][1];
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(254, 358);
            ctx.lineTo(ax, ay - 8);
            ctx.stroke();
            for (var b = 1; b <= 5; b++) {
              var bf = b / 6;
              var bx = 254 + (ax - 254) * bf;
              var by = 358 + (ay - 8 - 358) * bf + Math.sin(bf * Math.PI) * 8;
              var bcol = colors[(b + a + Math.floor(t * 4)) % colors.length];
              ctx.fillStyle = bcol;
              ctx.beginPath();
              ctx.arc(bx, by, isPasarMalam ? 3.4 : 2.3, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        ctx.restore();
      }

      function drawFestiveSkyAndWeatherFx(t, nowMs) {
        // 1. Fireworks bursts
        if (state.fireworks.length > 0) {
          ctx.save();
          for (var i = 0; i < state.fireworks.length; i++) {
            var fw = state.fireworks[i];
            ctx.globalAlpha = Math.max(0, fw.life);
            ctx.fillStyle = fw.color;
            ctx.beginPath();
            ctx.arc(fw.x, fw.y, 2.4 * fw.life + 0.6, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // 2. Hujan Berkah (Shimmering golden-cyan blessing raindrops)
        if (state.rainDrops.length > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.58)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          for (var r = 0; r < state.rainDrops.length; r++) {
            var rd = state.rainDrops[r];
            ctx.moveTo(rd.x, rd.y);
            ctx.lineTo(rd.x - 3, rd.y + 11);
          }
          ctx.stroke();
          ctx.restore();
        }

        // 3. Hujan Koin Sultan (Falling sparkling gold coins)
        if (state.fallingCoins.length > 0) {
          ctx.save();
          for (var c = 0; c < state.fallingCoins.length; c++) {
            var fc = state.fallingCoins[c];
            var rx = Math.max(1.2, Math.abs(Math.cos(fc.spin)) * 5.2);
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.ellipse(fc.x, fc.y, rx, 5.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#b45309';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // ================================================================
      // 10. SIMULATION TICK & MAIN RENDER LOOP
      // ================================================================
      var lastFrameMs = performance.now();
      var nextFireworkBurstMs = 0;

      function updateSimulation(dt, nowMs) {
        if (state.timeMode === 'auto') {
          state.cyclePhase = (state.cyclePhase + dt * 0.008) % 1;
        }
        var atmo = getAtmosphere();
        var tSec = nowMs / 1000;

        // Clouds & Birds & Koi & Ducks
        for (var c = 0; c < state.clouds.length; c++) {
          state.clouds[c].x += state.clouds[c].speed * dt;
          if (state.clouds[c].x > WORLD_W + 70) state.clouds[c].x = -70;
        }
        for (var b = 0; b < state.birds.length; b++) {
          state.birds[b].x += state.birds[b].speed * dt;
          if (state.birds[b].x > WORLD_W + 30) state.birds[b].x = -30;
        }
        for (var k = 0; k < state.kois.length; k++) {
          state.kois[k].angle += state.kois[k].speed * dt;
        }
        for (var d = 0; d < state.ducks.length; d++) {
          var dk = state.ducks[d];
          var targetX = dk.homeX + Math.sin(nowMs * 0.0005 + dk.phase) * 14;
          dk.dir = targetX >= dk.x ? 1 : -1;
          dk.x = targetX;
        }

        // Livestock (Sapi & Kambing): pen/meadow grazing + donated guardian livestock roaming pemukiman & protecting villagers!
        var activeThreatsForLivestock = state.combatEnabled ? getAllActiveThreats(nowMs) : [];
        for (var ls = 0; ls < state.livestock.length; ls++) {
          var ani = state.livestock[ls];
          // Advance monotonic GIF animation clock smoothly so state transitions never cause frame jumps
          var aniStrikingNow = !!(ani.isDonated && nowMs < (ani.strikeAnimUntilMs || 0));
          var aniAnimMult = aniStrikingNow ? 2.1 : (ani.guarding ? 1.75 : (ani.graze ? 0.28 : 1.0));
          ani.animClockMs = (typeof ani.animClockMs === 'number' ? ani.animClockMs : ((ani.phase || 0) * 420)) + dt * 1000 * aniAnimMult;

          if (ani.isDonated) {
            var ownerV = ani.ownerUid ? findVillager(ani.ownerUid) : null;
            var protectOwnerOnly = (state.giftRules.guardianProtectMode === 'owner');
            var ownerExposed = !!(ownerV && !ownerV.onBoat && !isVillagerInMusholla(ownerV, nowMs));

            // 1. Detect active threats (Hewan Kabur / Kuntilanak) based on guardianProtectMode:
            //    - 'all': protect ALL villagers across the village
            //    - 'owner': ONLY engage threats actively attacking/threatening the owner; ignore attacks on other villagers!
            var guardTarget = null;
            if (activeThreatsForLivestock.length > 0 && (!protectOwnerOnly || ownerExposed)) {
              var bestScore = Infinity;
              for (var ti = 0; ti < activeThreatsForLivestock.length; ti++) {
                var th = activeThreatsForLivestock[ti];
                if (!th || !th.ref || th.ref.hp <= 0) continue;

                if (protectOwnerOnly) {
                  var distThToOwner = Math.hypot(th.x - ownerV.x, th.y - ownerV.y);
                  var targetingOwner = (th.ref.targetUid === ownerV.uid);
                  // Ignore any runaway/ghost chasing another villager unless it directly targets or closes in on the owner
                  if (!targetingOwner && distThToOwner > 58) continue;
                }

                var dAni = Math.hypot(th.x - ani.x, th.y - ani.y);
                var score = dAni;
                // Prioritize runaway animals (Hewan Kabur) & threats near/targeting the owner
                if (th.type === 'runaway') score -= 80;
                if (ownerExposed) {
                  var dOwner = Math.hypot(th.x - ownerV.x, th.y - ownerV.y);
                  if (th.ref.targetUid === ownerV.uid || dOwner < 140) score -= 240;
                }
                if (!protectOwnerOnly) {
                  // Prioritize threats close to any villager
                  for (var vi = 0; vi < state.villagers.length; vi++) {
                    var vv = state.villagers[vi];
                    if (vv.onBoat || isVillagerInMusholla(vv, nowMs)) continue;
                    if (Math.hypot(th.x - vv.x, th.y - vv.y) < 130) {
                      score -= 110;
                      break;
                    }
                  }
                }
                if (score < bestScore) {
                  bestScore = score;
                  guardTarget = th;
                }
              }
            }

            // Also intercept emergency runaway_goat (Hewan Kabur) only when protecting all villagers
            var chasingEmergencyGoat = false;
            if (!protectOwnerOnly && !guardTarget && state.emergency && state.emergency.active && state.emergency.type === 'runaway_goat') {
              chasingEmergencyGoat = true;
            }

            // Helper: movement target & speed
            var moveTargetX = ani.tx;
            var moveTargetY = ani.ty;
            var moveSpeed = ani.speed;
            var followingOwner = false;

            if (guardTarget) {
              ani.guarding = true;
              ani.graze = false;
              ani.pauseUntil = 0;
              moveTargetX = guardTarget.ref.x;
              moveTargetY = guardTarget.ref.y;
              moveSpeed = ani.guardSpeed || (ani.kind === 'lion' ? 132 : (ani.kind === 'cow' ? 112 : 120));

              var thDist = Math.hypot(guardTarget.ref.x - ani.x, guardTarget.ref.y - ani.y);
              var strikeRange = guardTarget.type === 'kuntilanak' ? 36 : 34;
              if (thDist <= strikeRange) {
                var atkDx = guardTarget.ref.x - ani.x;
                var atkDy = guardTarget.ref.y - ani.y;
                updateLivestockDir4(ani, atkDx, atkDy, nowMs, true);
                if (nowMs >= (ani.attackCooldownMs || 0)) {
                  var atkNorm = Math.hypot(atkDx, atkDy) || 1;
                  ani.attackCooldownMs = nowMs + (ani.kind === 'lion' ? 1050 : 1250);
                  ani.strikeStartMs = nowMs;
                  ani.strikeDurationMs = 460;
                  ani.strikeAnimUntilMs = nowMs + 460;
                  ani.strikeDirX = atkDx / atkNorm;
                  ani.strikeDirY = atkDy / atkNorm;
                  ani.strikeHitX = guardTarget.ref.x;
                  ani.strikeHitY = guardTarget.ref.y;
                  var gDmg = ani.kind === 'lion' ? 34 : (ani.kind === 'cow' ? 22 : 18);
                  var gCol = ani.kind === 'lion' ? '#fbbf24' : '#34d399';
                  var defeated = damageThreat(guardTarget.ref, guardTarget.type, gDmg, ownerV, gCol);
                  var gTxt = guardTarget.type === 'kuntilanak'
                    ? (ani.kind === 'lion' ? '🦁 RAUNGAN USIR!' : '🛡️ USIR HANTU!')
                    : (ani.kind === 'lion' ? '🦁 TERKAM!' : '🛡️ SERUDUK!');
                  spawnDamageText(ani.x, ani.y - 36, gTxt, gCol);
                  spawnParticles(guardTarget.ref.x, guardTarget.ref.y - 18, ani.kind === 'lion' ? '🦁' : '🛡️', 2);
                  spawnParticles(guardTarget.ref.x, guardTarget.ref.y - 16, '💥', 2);
                  if (!defeated && guardTarget.ref.hp > 0) {
                    // Knockback & briefly stagger the threat so it backs off from villagers
                    var kdx = guardTarget.ref.x - ani.x;
                    var kdy = guardTarget.ref.y - ani.y;
                    var kd = Math.hypot(kdx, kdy) || 1;
                    var kbDist = ani.kind === 'lion' ? 26 : 20;
                    guardTarget.ref.x = Math.max(36, Math.min(WORLD_W - 36, guardTarget.ref.x + (kdx / kd) * kbDist));
                    guardTarget.ref.y = Math.max(150, Math.min(WORLD_H - 46, guardTarget.ref.y + (kdy / kd) * (kbDist - 2)));
                    guardTarget.ref.attackCooldownMs = Math.max(guardTarget.ref.attackCooldownMs || 0, nowMs + 1200);
                  }
                }
                continue;
              }
            } else if (chasingEmergencyGoat) {
              ani.guarding = true;
              ani.graze = false;
              ani.pauseUntil = 0;
              moveTargetX = state.emergency.x;
              moveTargetY = state.emergency.y;
              moveSpeed = ani.guardSpeed || 116;
              var egDx = state.emergency.x - ani.x;
              var egDy = state.emergency.y - ani.y;
              if (Math.hypot(egDx, egDy) <= 30 && nowMs >= (ani.attackCooldownMs || 0)) {
                var egNorm = Math.hypot(egDx, egDy) || 1;
                updateLivestockDir4(ani, egDx, egDy, nowMs, true);
                ani.attackCooldownMs = nowMs + 1200;
                ani.strikeStartMs = nowMs;
                ani.strikeDurationMs = 460;
                ani.strikeAnimUntilMs = nowMs + 460;
                ani.strikeDirX = egDx / egNorm;
                ani.strikeDirY = egDy / egNorm;
                ani.strikeHitX = state.emergency.x;
                ani.strikeHitY = state.emergency.y;
                state.emergency.active = false;
                state.emergency.nextAutoMs = nowMs + 75000;
                spawnDamageText(ani.x, ani.y - 36, ani.kind === 'lion' ? '🦁 TERKAM!' : '🛡️ TERTANGKAP!', ani.kind === 'lion' ? '#fbbf24' : '#34d399');
                spawnParticles(state.emergency.x, state.emergency.y - 14, ani.kind === 'lion' ? '🦁' : '🛡️', 4);
                var guardOwner = ani.ownerName || 'Warga';
                showVillageBanner(
                  '🛡️ Ternak penjaga ' + guardOwner + ' berhasil menghalau Kambing Kabur!',
                  { priority: true, speech: 'Keren! Ternak penjaga milik ' + guardOwner + ' berhasil menghalau Kambing Kabur!' }
                );
                if (ownerV) awardVillagerPoints(ownerV, 25, 'ronda');
                continue;
              }
            } else if (ownerV) {
              // Default behavior: faithfully follow the gift-giver (pemberi hadiah) everywhere!
              ani.guarding = false;
              ani.pauseUntil = 0;
              followingOwner = true;
              var fAngle = typeof ani.followAngle === 'number' ? ani.followAngle : (Math.PI * 0.78);
              var followX, followY;

              if (ownerV.onBoat) {
                // Wait patiently at Dermaga Sungai while owner rides the river boat
                followX = DERMAGA_X + Math.cos(fAngle) * 22;
                followY = 298;
              } else if (isVillagerInMusholla(ownerV, nowMs)) {
                // Stand guard right outside Musholla yard while owner shelters inside
                followX = MUSHOLLA_POS.cx + Math.cos(fAngle) * 32;
                followY = MUSHOLLA_POS.cy + 34;
              } else {
                var ownerRiverY = getRiverY(ownerV.x);
                if (Math.abs(ownerV.x - BRIDGE_X) < 22 && Math.abs(ownerV.y - ownerRiverY) < 32) {
                  // Crossing the wooden bridge right behind the owner
                  followX = BRIDGE_X;
                  followY = ownerV.y + 12;
                } else {
                  followX = Math.max(36, Math.min(WORLD_W - 36, ownerV.x + Math.cos(fAngle) * 32));
                  followY = Math.max(162, Math.min(WORLD_H - 44, ownerV.y + Math.sin(fAngle) * 22));
                  // Keep off river water channel unless on bridge
                  var fRivY = getRiverY(followX);
                  if (Math.abs(followY - fRivY) < 24 && Math.abs(followX - BRIDGE_X) > 18) {
                    followY = ownerV.y >= ownerRiverY ? (fRivY + 26) : (fRivY - 26);
                  }
                }
              }

              // Keep out of Kolam Ikan water
              if (isPointInPond(followX, followY, 12)) {
                var fpdx = followX - POND.cx, fpdy = followY - POND.cy, fpd = Math.hypot(fpdx, fpdy) || 1;
                followX = POND.cx + (fpdx / fpd) * (POND.rx + 14);
                followY = POND.cy + (fpdy / fpd) * (POND.ry + 14);
              }

              ani.tx = followX;
              ani.ty = followY;
              moveTargetX = followX;
              moveTargetY = followY;

              // Hysteresis deadzone (stop <= 11px, resume > 24px) + smooth speed ramp eliminates near-owner stuttering
              var distToOwnerSpot = Math.hypot(followX - ani.x, followY - ani.y);
              var stopRadius = 11;
              var resumeRadius = 24;
              if (ani.graze ? (distToOwnerSpot <= resumeRadius) : (distToOwnerSpot <= stopRadius)) {
                ani.graze = true;
                ani.curSpeed = 0;
                continue;
              }
              ani.graze = false;
              var desiredFollowSpeed = Math.min(98, Math.max(26, distToOwnerSpot * 1.15));
              var prevSpd = (typeof ani.curSpeed === 'number' && ani.curSpeed > 0) ? ani.curSpeed : desiredFollowSpeed;
              ani.curSpeed = prevSpd + (desiredFollowSpeed - prevSpd) * Math.min(1, dt * 8.0);
              moveSpeed = ani.curSpeed;
            } else {
              // Fallback if owner left/died: roam residential settlement (pemukiman warga)
              ani.guarding = false;
              if (ani.y > 630) {
                ani.pauseUntil = 0;
                ani.graze = false;
                if (ani.ty > 616) {
                  var backPt = pickResidentialLivestockPoint('');
                  ani.tx = backPt.x;
                  ani.ty = backPt.y;
                }
                moveTargetX = ani.tx;
                moveTargetY = ani.ty;
                moveSpeed = Math.max(46, ani.speed * 2.1);
              } else if (nowMs < ani.pauseUntil) {
                continue;
              }
            }

            // Route safely over the bridge when crossing river between north & south banks
            var aniRiverY = getRiverY(ani.x);
            var tgtRiverY = getRiverY(moveTargetX);
            var aniSouth = ani.y > aniRiverY + 12;
            var tgtSouth = moveTargetY > tgtRiverY + 12;
            var aniNorth = ani.y < aniRiverY - 12;
            var tgtNorth = moveTargetY < tgtRiverY - 12;
            if ((aniSouth && tgtNorth) || (aniNorth && tgtSouth)) {
              if (Math.abs(ani.x - BRIDGE_X) > 15) {
                moveTargetX = BRIDGE_X;
                moveTargetY = aniSouth ? 294 : 216;
              } else {
                moveTargetX = BRIDGE_X;
                moveTargetY = aniSouth ? 210 : 300;
              }
            }

            var gdxL = moveTargetX - ani.x;
            var gdyL = moveTargetY - ani.y;
            var gdistL = Math.hypot(gdxL, gdyL);
            var gstepL = moveSpeed * dt;
            var finalDistL = Math.hypot(ani.tx - ani.x, ani.ty - ani.y);
            if (!guardTarget && !chasingEmergencyGoat && !followingOwner && finalDistL <= gstepL + 2.5) {
              ani.x = ani.tx;
              ani.y = ani.ty;
              ani.graze = Math.random() < 0.48;
              ani.pauseUntil = nowMs + 1100 + Math.random() * 2000;
              var nextResPt = pickResidentialLivestockPoint('');
              ani.tx = nextResPt.x;
              ani.ty = nextResPt.y;
            } else if (gdistL > 0.5) {
              ani.graze = false;
              var nx = ani.x + (gdxL / gdistL) * Math.min(gstepL, gdistL);
              var ny = ani.y + (gdyL / gdistL) * Math.min(gstepL, gdistL);
              // Keep donated livestock out of Kolam Ikan water
              if (isPointInPond(nx, ny, 10)) {
                var pdx = nx - POND.cx;
                var pdy = ny - POND.cy;
                var pd = Math.hypot(pdx, pdy) || 1;
                nx = POND.cx + (pdx / pd) * (POND.rx + 12);
                ny = POND.cy + (pdy / pd) * (POND.ry + 12);
              }
              ani.x = Math.max(32, Math.min(WORLD_W - 32, nx));
              ani.y = Math.max(158, Math.min(WORLD_H - 42, ny));
              updateLivestockDir4(ani, gdxL, gdyL, nowMs, !!(guardTarget || chasingEmergencyGoat));
              if (ani.guarding && Math.random() < 0.25) {
                state.dustPuffs.push({ x: ani.x - ani.dir * 8, y: ani.y + 2, r: 1.8, life: 0.42 });
              }
            }
            continue;
          }

          if (nowMs < ani.pauseUntil) continue;
          var ldx = ani.tx - ani.x;
          var ldy = ani.ty - ani.y;
          var ldist = Math.hypot(ldx, ldy);
          var lstep = ani.speed * dt;
          if (ldist <= lstep + 1.2) {
            ani.x = ani.tx;
            ani.y = ani.ty;
            ani.graze = Math.random() < 0.76;
            ani.pauseUntil = nowMs + 2200 + Math.random() * 4000;
            var bnd = ani.bounds || { minX: 386, maxX: 504, minY: 792, maxY: 846 };
            ani.tx = bnd.minX + Math.random() * (bnd.maxX - bnd.minX);
            ani.ty = bnd.minY + Math.random() * (bnd.maxY - bnd.minY);
          } else {
            ani.graze = false;
            ani.x += (ldx / ldist) * lstep;
            ani.y += (ldy / ldist) * lstep;
            updateLivestockDir4(ani, ldx, ldy, nowMs, false);
          }
        }

        // Timed Fireworks, Blessing Rain & Falling Coins FX
        if (nowMs < state.fireworksUntilMs && nowMs >= nextFireworkBurstMs) {
          nextFireworkBurstMs = nowMs + 680 + Math.random() * 520;
          launchFireworkBurst(70 + Math.random() * (WORLD_W - 140), 42 + Math.random() * 75);
        }
        for (var fw = state.fireworks.length - 1; fw >= 0; fw--) {
          var fp = state.fireworks[fw];
          fp.x += fp.vx * dt;
          fp.y += fp.vy * dt;
          fp.vy += 45 * dt;
          fp.life -= fp.decay * dt;
          if (fp.life <= 0) state.fireworks.splice(fw, 1);
        }

        if (nowMs < state.blessingRainUntilMs) {
          while (state.rainDrops.length < 48) {
            state.rainDrops.push({ x: Math.random() * (WORLD_W + 40), y: Math.random() * WORLD_H, vy: 280 + Math.random() * 140 });
          }
          for (var rd = 0; rd < state.rainDrops.length; rd++) {
            state.rainDrops[rd].x -= 48 * dt;
            state.rainDrops[rd].y += state.rainDrops[rd].vy * dt;
            if (state.rainDrops[rd].y > WORLD_H) {
              state.rainDrops[rd].y = -15;
              state.rainDrops[rd].x = Math.random() * (WORLD_W + 40);
            }
          }
        } else if (state.rainDrops.length > 0) {
          state.rainDrops = [];
        }

        if (nowMs < state.coinRainUntilMs && state.fallingCoins.length < 24 && Math.random() < 0.35) {
          state.fallingCoins.push({ x: 24 + Math.random() * (WORLD_W - 48), y: -12, vy: 90 + Math.random() * 65, spin: Math.random() * 6, life: 1 });
        }
        for (var fc = state.fallingCoins.length - 1; fc >= 0; fc--) {
          var coin = state.fallingCoins[fc];
          coin.y += coin.vy * dt;
          coin.spin += 7 * dt;
          if (coin.y > WORLD_H + 14) state.fallingCoins.splice(fc, 1);
        }

        // Mode Schedulers: Fishing Competition & Emergency Events
        if (state.fishingComp.active) {
          if (nowMs >= state.fishingComp.endMs) finishFishingCompetition(nowMs);
        } else if (!state.emergency.active && (state.gameMode === 'lomba_mancing' || state.gameMode === 'all') && nowMs >= state.fishingComp.nextAutoMs) {
          startFishingCompetition(nowMs);
        }

        var em = state.emergency;
        if (em.kentonganRingT > 0) em.kentonganRingT = Math.max(0, em.kentonganRingT - dt * 1.4);
        if (em.active) {
          if (nowMs >= em.endMs) {
            em.active = false;
            em.nextAutoMs = nowMs + 70000;
            showVillageBanner(em.type === 'chicken_thief' ? '🌙 Maling ayam menghilang ke kegelapan...' : '🐐 Kambing akhirnya pulang sendiri ke kandang!');
          } else {
            var edx = em.tx - em.x, edy = em.ty - em.y, edist = Math.hypot(edx, edy);
            var espd = em.type === 'runaway_goat' ? 104 : 24;
            if (edist < 5) {
              if (em.type === 'runaway_goat') {
                var runPts = [[164, 598], [342, 598], [342, 396], [164, 382], [254, 598]];
                var nxt = runPts[Math.floor(Math.random() * runPts.length)];
                em.tx = nxt[0]; em.ty = nxt[1];
              } else {
                em.tx = 350 + Math.random() * 75;
                em.ty = 768 + Math.random() * 56;
              }
            } else {
              em.x += (edx / edist) * espd * dt;
              em.y += (edy / edist) * espd * dt;
              updateLivestockDir4(em, edx, edy);
            }
          }
        } else if (!state.fishingComp.active && (state.gameMode === 'ronda_horor' || state.gameMode === 'all') && nowMs >= em.nextAutoMs) {
          startEmergencyEvent('', nowMs);
        }

        // ---- RIVER DERMAGA BOAT AI (Boards up to 3 villagers, cruises river under bridge, disembarks) ----
        var bt = state.boat;
        bt.passengers = bt.passengers.filter(function (uid) {
          var pv = findVillager(uid);
          return !!(pv && pv.onBoat);
        });
        if (bt.phase === 'docked') {
          bt.x = DERMAGA_X;
          bt.y = getRiverY(bt.x) + 1;
          bt.dir = 1;
          // Auto-board idle villagers waiting at Dermaga
          for (var bp = 0; bp < state.villagers.length && bt.passengers.length < 3; bp++) {
            var bv = state.villagers[bp];
            if (!bv.onBoat && bv.state === 'idle' && bv.activity && bv.activity.id === 'dermaga' && Math.hypot(bv.x - DERMAGA_X, bv.y - 294) < 34) {
              detachBecakPair(bv);
              bv.onBoat = true;
              bv.onBike = false;
              bv.vehicleType = '';
              bv.state = 'on_boat';
              bv.path = [];
              bt.passengers.push(bv.uid);
              showCloudBubble(bv, 'Asyik naik kapal menyusuri sungai desa! ⛵', 4200);
            }
          }
          if (bt.passengers.length > 0 && nowMs >= bt.waitUntilMs) {
            bt.phase = 'sailing_west';
          } else if (bt.passengers.length === 0) {
            bt.waitUntilMs = nowMs + 2800;
          }
        } else {
          var boatSpd = 38;
          if (bt.phase === 'sailing_west') {
            bt.dir = -1;
            bt.x -= boatSpd * dt;
            if (bt.x <= 54) { bt.x = 54; bt.phase = 'sailing_east'; }
          } else if (bt.phase === 'sailing_east') {
            bt.dir = 1;
            bt.x += boatSpd * dt;
            if (bt.x >= 486) { bt.x = 486; bt.phase = 'returning'; }
          } else if (bt.phase === 'returning') {
            bt.dir = -1;
            bt.x -= boatSpd * dt;
            if (bt.x <= DERMAGA_X) {
              bt.x = DERMAGA_X;
              bt.phase = 'docked';
              bt.waitUntilMs = nowMs + 4200;
              // Disembark passengers onto Dermaga with +10 bonus points!
              var disembarkList = bt.passengers.slice();
              bt.passengers = [];
              for (var di = 0; di < disembarkList.length; di++) {
                var dv = findVillager(disembarkList[di]);
                if (!dv) continue;
                dv.onBoat = false;
                dv.x = DERMAGA_X + (di - 1) * 10;
                dv.y = 296;
                dv.currentNode = 'river_dermaga';
                dv.state = 'idle';
                dv.idleUntilMs = nowMs + 1800;
                awardVillagerPoints(dv, 10, '');
                assignNewActivity(dv, ACTIVITIES[6]); // Walk back toward village center
              }
            }
          }
          bt.y = getRiverY(bt.x) + 1;
          for (var sp = 0; sp < bt.passengers.length; sp++) {
            var spv = findVillager(bt.passengers[sp]);
            if (spv) {
              spv.x = bt.x + (sp - 1) * 10;
              spv.y = bt.y - 4;
            }
          }
        }

        // ---- MULTI-KUNTILANAK NIGHT AI (Spawns up to maxGhosts, chases villagers & flees away from Musholla!) ----
        var anyInMusholla = hasAnyVillagerInMusholla(nowMs);
        if (state.horrorNightEnabled && atmo.isNight) {
          if (state.kuntilanaks.length < (state.combatRules.maxGhosts || 2) && nowMs >= state.nextGhostSpawnMs) {
            spawnKuntilanak(nowMs, false);
            state.nextGhostSpawnMs = nowMs + 9500 + Math.random() * 5500;
          }
        }
        for (var ki = state.kuntilanaks.length - 1; ki >= 0; ki--) {
          var kt = state.kuntilanaks[ki];
          if (kt.hp <= 0) { state.kuntilanaks.splice(ki, 1); continue; }
          if (nowMs < (kt.repelUntilMs || 0)) continue;

          if (nowMs >= kt.nextWhisperMs) {
            var whispers = ['Hihihihi...', 'Sini ikut aku...', 'Jangan lari...', 'Hehehehe... 👻'];
            kt.whisperText = whispers[Math.floor(Math.random() * whispers.length)];
            kt.whisperUntilMs = nowMs + 3000;
            kt.nextWhisperMs = nowMs + 8500 + Math.random() * 5000;
          }

          // Repel Kuntilanak away if approaching Musholla while villagers are sheltering inside!
          if (anyInMusholla && nowMs >= (kt.fleeUntilMs || 0) && Math.hypot(kt.x - MUSHOLLA_POS.cx, kt.y - MUSHOLLA_POS.insideY) < 112) {
            var kAway = pickFarPointFromMusholla(kt.x, kt.y, true);
            kt.targetUid = '';
            kt.fleeX = kAway.x;
            kt.fleeY = kAway.y;
            kt.fleeUntilMs = nowMs + 3200;
          }

          if (nowMs < (kt.fleeUntilMs || 0)) {
            var fdx = (kt.fleeX || 80) - kt.x;
            var fdy = (kt.fleeY || 200) - kt.y;
            var fdist = Math.hypot(fdx, fdy) || 1;
            if (fdist < 14) {
              kt.fleeUntilMs = 0;
            } else {
              kt.x += (fdx / fdist) * (kt.speed * 1.7) * dt;
              kt.y += (fdy / fdist) * (kt.speed * 1.7) * dt;
              kt.facing = fdx >= 0 ? 1 : -1;
            }
            continue;
          }

          // Pick or maintain a living land villager target who is NOT sheltering inside Musholla
          var gTarget = kt.targetUid ? findVillager(kt.targetUid) : null;
          if (gTarget && isVillagerInMusholla(gTarget, nowMs)) {
            // Target escaped into Musholla — drop target & flee away from Musholla!
            kt.targetUid = '';
            var kf = pickFarPointFromMusholla(kt.x, kt.y, true);
            kt.fleeX = kf.x; kt.fleeY = kf.y; kt.fleeUntilMs = nowMs + 3800;
            continue;
          }
          if (!gTarget || gTarget.onBoat || isVillagerInMusholla(gTarget, nowMs)) {
            var landVillagers = state.villagers.filter(function (lv) { return !lv.onBoat && !isVillagerInMusholla(lv, nowMs); });
            gTarget = landVillagers.length > 0 ? landVillagers[Math.floor(Math.random() * landVillagers.length)] : null;
            kt.targetUid = gTarget ? gTarget.uid : '';
          }

          if (gTarget && state.combatEnabled) {
            var gdx = gTarget.x - kt.x;
            var gdy = gTarget.y - kt.y;
            var gdist = Math.hypot(gdx, gdy) || 1;
            if (gdist > 18) {
              kt.x += (gdx / gdist) * kt.speed * dt;
              kt.y += (gdy / gdist) * kt.speed * dt;
              kt.facing = gdx >= 0 ? 1 : -1;
            }
            if (gdist <= 26 && nowMs >= kt.attackCooldownMs) {
              kt.attackCooldownMs = nowMs + 2200;
              var died = damageVillager(gTarget, state.combatRules.ghostDmg || 20, 'Serangan Kuntilanak 👻', kt.x, kt.y);
              if (died) kt.targetUid = '';
            }
          } else {
            var prevKx = kt.x;
            kt.x = 254 + Math.sin(tSec * 0.55 + (kt.orbitPhase || 0)) * 56;
            kt.y = 376 + Math.cos(tSec * 0.95 + (kt.orbitPhase || 0)) * 18;
            if (Math.abs(kt.x - prevKx) > 0.01) kt.facing = kt.x >= prevKx ? 1 : -1;
          }
        }

        // Helper: determine 4-directional cow sprite facing (up/down/left/right) from movement delta
        function updateCowFacing(ra, dx, dy) {
          if (Math.abs(dy) > Math.abs(dx) * 1.08) {
            ra.dir4 = dy > 0 ? 'down' : 'up';
          } else if (Math.abs(dx) > 0.05) {
            ra.dir4 = dx >= 0 ? 'right' : 'left';
            ra.dir = dx >= 0 ? 1 : -1;
          }
        }

        // ---- MULTI-RUNAWAY WHITE-BLACK SPOTTED COW AI (Charges villagers, flees Musholla, & wanders randomly when no targets!) ----
        if (state.combatEnabled && (state.gameMode === 'all' || state.gameMode === 'ronda_horor') && state.runaways.length < (state.combatRules.maxRunaways || 2) && nowMs >= state.nextRunawayAutoMs) {
          spawnRunawayAnimal('cow', nowMs, false);
          state.nextRunawayAutoMs = nowMs + 42000 + Math.random() * 20000;
        }
        for (var ri = state.runaways.length - 1; ri >= 0; ri--) {
          var ra = state.runaways[ri];
          if (ra.hp <= 0) { state.runaways.splice(ri, 1); continue; }

          // Keep runaway cow away from Musholla while villagers are sheltering inside!
          if (anyInMusholla && nowMs >= (ra.fleeUntilMs || 0) && Math.hypot(ra.x - MUSHOLLA_POS.cx, ra.y - MUSHOLLA_POS.insideY) < 112) {
            var rAway = pickFarPointFromMusholla(ra.x, ra.y, false);
            ra.targetUid = '';
            ra.fleeX = rAway.x;
            ra.fleeY = rAway.y;
            ra.fleeUntilMs = nowMs + 3200;
          }

          if (nowMs < (ra.fleeUntilMs || 0)) {
            var rfx = (ra.fleeX || 440) - ra.x;
            var rfy = (ra.fleeY || 780) - ra.y;
            var rfdist = Math.hypot(rfx, rfy) || 1;
            if (rfdist < 14) {
              ra.fleeUntilMs = 0;
              var nextWp = pickCowWanderPoint();
              ra.wanderX = nextWp.x;
              ra.wanderY = nextWp.y;
            } else {
              ra.x += (rfx / rfdist) * (ra.speed * 1.45) * dt;
              ra.y += (rfy / rfdist) * (ra.speed * 1.45) * dt;
              updateCowFacing(ra, rfx, rfy);
              if (Math.random() < 0.25) {
                state.dustPuffs.push({ x: ra.x - (rfx / rfdist) * 10, y: ra.y + 2, r: 2.0, life: 0.5 });
              }
            }
            continue;
          }

          var rTarget = ra.targetUid ? findVillager(ra.targetUid) : null;
          if (rTarget && isVillagerInMusholla(rTarget, nowMs)) {
            // Target entered Musholla — flee away from Musholla!
            ra.targetUid = '';
            var rf = pickFarPointFromMusholla(ra.x, ra.y, false);
            ra.fleeX = rf.x; ra.fleeY = rf.y; ra.fleeUntilMs = nowMs + 3600;
            continue;
          }
          if (!rTarget || rTarget.onBoat || isVillagerInMusholla(rTarget, nowMs)) {
            var lv2 = state.villagers.filter(function (x) { return !x.onBoat && !isVillagerInMusholla(x, nowMs); });
            rTarget = lv2.length > 0 ? lv2[Math.floor(Math.random() * lv2.length)] : null;
            ra.targetUid = rTarget ? rTarget.uid : '';
          }

          if (rTarget) {
            var rdx = rTarget.x - ra.x;
            var rdy = rTarget.y - ra.y;
            var rdist = Math.hypot(rdx, rdy) || 1;
            if (rdist > 14) {
              ra.x += (rdx / rdist) * ra.speed * dt;
              ra.y += (rdy / rdist) * ra.speed * dt;
              updateCowFacing(ra, rdx, rdy);
              if (Math.random() < 0.25) {
                state.dustPuffs.push({ x: ra.x - (rdx / rdist) * 10, y: ra.y + 2, r: 2.0, life: 0.5 });
              }
            }
            if (rdist <= 22 && nowMs >= ra.attackCooldownMs) {
              ra.attackCooldownMs = nowMs + 1900;
              var dead = damageVillager(rTarget, state.combatRules.animalDmg || 18, 'Serudukan Sapi Kabur 🐄', ra.x, ra.y);
              if (dead) ra.targetUid = '';
            }
          } else {
            // No targetable villagers: keep roaming/wandering randomly around the village — NEVER stand still!
            if (typeof ra.wanderX !== 'number' || typeof ra.wanderY !== 'number') {
              var initWp = pickCowWanderPoint();
              ra.wanderX = initWp.x;
              ra.wanderY = initWp.y;
            }
            var wdx = ra.wanderX - ra.x;
            var wdy = ra.wanderY - ra.y;
            var wdist = Math.hypot(wdx, wdy);
            if (wdist < 14) {
              var newWp = pickCowWanderPoint();
              ra.wanderX = newWp.x;
              ra.wanderY = newWp.y;
            } else {
              var wanderSpd = ra.speed * 0.85;
              ra.x += (wdx / wdist) * wanderSpd * dt;
              ra.y += (wdy / wdist) * wanderSpd * dt;
              updateCowFacing(ra, wdx, wdy);
              if (Math.random() < 0.14) {
                state.dustPuffs.push({ x: ra.x - (wdx / wdist) * 10, y: ra.y + 2, r: 1.8, life: 0.45 });
              }
            }
          }
        }

        // ---- COMBAT PROJECTILES, HOMING ROCKETS, LIGHTNINGS, EXPLOSIONS & TEXTS ----
        for (var pi = state.projectiles.length - 1; pi >= 0; pi--) {
          var pr = state.projectiles[pi];
          if (pr.delay > 0) { pr.delay -= dt; continue; }
          pr.life -= dt;
          if (pr.life <= 0) { state.projectiles.splice(pi, 1); continue; }
          if (pr.targetRef && pr.targetRef.hp > 0) {
            var ptx = pr.targetRef.x;
            var pty = pr.targetType === 'kuntilanak' ? (pr.targetRef.y - 26) : (pr.targetRef.y - 12);
            var pdx = ptx - pr.x, pdy = pty - pr.y;
            var pdist = Math.hypot(pdx, pdy) || 1;
            pr.vx = (pdx / pdist) * 300;
            pr.vy = (pdy / pdist) * 300;
          }
          pr.x += pr.vx * dt;
          pr.y += pr.vy * dt;

          var hitDone = false;
          var allTh = getAllActiveThreats(nowMs);
          for (var ti = 0; ti < allTh.length; ti++) {
            var th = allTh[ti];
            if (Math.hypot(th.x - pr.x, th.y - pr.y) < 22) {
              var shooter = findVillager(pr.ownerUid);
              damageThreat(th.ref, th.type, pr.dmg, shooter, pr.glow || '#fde047');
              spawnExplosion(pr.x, pr.y, 16, pr.color || '#f43f5e');
              hitDone = true;
              break;
            }
          }
          if (hitDone || pr.x < -30 || pr.x > WORLD_W + 30 || pr.y < -30 || pr.y > WORLD_H + 30) {
            state.projectiles.splice(pi, 1);
          }
        }

        for (var rki = state.rockets.length - 1; rki >= 0; rki--) {
          var rk = state.rockets[rki];
          rk.life -= dt;
          if (rk.life <= 0) { state.rockets.splice(rki, 1); continue; }
          rk.trail.push({ x: rk.x, y: rk.y });
          if (rk.trail.length > 14) rk.trail.shift();

          if (rk.phase === 'ascent') {
            rk.x += rk.vx * dt;
            rk.y += rk.vy * dt;
            rk.vy *= (1 - 0.15 * dt);
            if (rk.y <= rk.apexY) {
              rk.phase = 'dive';
              // Re-lock onto live threat if original target died during ascent
              if (!rk.targetRef || rk.targetRef.hp <= 0) {
                var nt = findNearestThreat(rk.x, rk.y, nowMs);
                if (nt) { rk.targetRef = nt.ref; rk.targetType = nt.type; }
              }
            }
          } else {
            var rtx = rk.fallbackX, rty = rk.fallbackY;
            if (rk.targetRef && rk.targetRef.hp > 0) {
              rtx = rk.targetRef.x;
              rty = rk.targetType === 'kuntilanak' ? (rk.targetRef.y - 26) : (rk.targetRef.y - 12);
            }
            var rdx2 = rtx - rk.x, rdy2 = rty - rk.y;
            var rdist2 = Math.hypot(rdx2, rdy2) || 1;
            var desiredVx = (rdx2 / rdist2) * 350;
            var desiredVy = (rdy2 / rdist2) * 350;
            rk.vx += (desiredVx - rk.vx) * Math.min(1, dt * 8.5);
            rk.vy += (desiredVy - rk.vy) * Math.min(1, dt * 8.5);
            rk.x += rk.vx * dt;
            rk.y += rk.vy * dt;

            if (rdist2 < 24) {
              var owner = findVillager(rk.ownerUid);
              state.shakeMag = Math.max(state.shakeMag, 5.5);
              spawnExplosion(rk.x, rk.y, 44, '#fb923c');
              spawnParticles(rk.x, rk.y, '💥', 4);
              // Splash damage hits target & any threat within 48px!
              var nearTh = getAllActiveThreats(nowMs);
              for (var ntIdx = 0; ntIdx < nearTh.length; ntIdx++) {
                if (Math.hypot(nearTh[ntIdx].x - rk.x, nearTh[ntIdx].y - rk.y) < 52) {
                  damageThreat(nearTh[ntIdx].ref, nearTh[ntIdx].type, rk.dmg, owner, '#fb923c');
                }
              }
              state.rockets.splice(rki, 1);
            }
          }
        }

        for (var li2 = state.lightnings.length - 1; li2 >= 0; li2--) {
          var ltItem = state.lightnings[li2];
          if (ltItem.delay > 0) {
            ltItem.delay -= dt;
            if (ltItem.delay <= 0 && !ltItem.triggered) {
              executeLightningStrike(ltItem, nowMs);
            }
            continue;
          }
          if (!ltItem.triggered) {
            executeLightningStrike(ltItem, nowMs);
          }
          ltItem.life -= ltItem.decay * dt;
          if (ltItem.life <= 0) state.lightnings.splice(li2, 1);
        }
        for (var ei = state.explosions.length - 1; ei >= 0; ei--) {
          state.explosions[ei].life -= state.explosions[ei].decay * dt;
          if (state.explosions[ei].life <= 0) state.explosions.splice(ei, 1);
        }
        for (var dti = state.damageTexts.length - 1; dti >= 0; dti--) {
          var dtx = state.damageTexts[dti];
          dtx.y += dtx.vy * dt;
          dtx.life -= dtx.decay * dt;
          if (dtx.life <= 0) state.damageTexts.splice(dti, 1);
        }
        if (state.skyFlashAlpha > 0) state.skyFlashAlpha = Math.max(0, state.skyFlashAlpha - dt * 2.4);
        if (state.shakeMag > 0) state.shakeMag = Math.max(0, state.shakeMag - dt * 18);

        // Fish catch variety table for Kolam Ikan Strike animation
        var FISH_SPECIES = [
          { name: 'Ikan Koi!', color: '#f97316' },
          { name: 'Ikan Mas!', color: '#facc15' },
          { name: 'Ikan Gurame!', color: '#38bdf8' },
          { name: 'Ikan Nila!', color: '#fb7185' },
          { name: 'Ikan Patin!', color: '#a78bfa' }
        ];

        // Villagers movement along footpaths (walking / bike / motor / becak+passenger / boat) + auto-shoot + fishing
        for (var i = 0; i < state.villagers.length; i++) {
          var v = state.villagers[i];

          // Auto-shoot periodic bolts while Mawar shooter buff is active!
          if (state.combatEnabled && !v.onBoat && nowMs < (v.shooterUntilMs || 0) && nowMs >= (v.nextAutoShotMs || 0)) {
            var autoTgt = findNearestThreat(v.x, v.y, nowMs);
            if (autoTgt) {
              v.nextAutoShotMs = nowMs + 1050;
              var sang = Math.atan2(autoTgt.y - (v.y - 20), autoTgt.x - v.x);
              state.projectiles.push({
                x: v.x, y: v.y - 22,
                vx: Math.cos(sang) * 290, vy: Math.sin(sang) * 290,
                dmg: Math.round((state.giftRules.shootDmg || 28) * 0.75),
                ownerUid: v.uid,
                targetRef: autoTgt.ref,
                targetType: autoTgt.type,
                color: '#f43f5e',
                glow: '#fde047',
                delay: 0,
                life: 2.0
              });
            }
          }

          if (v.jumpOffset < 0 || v.jumpVel !== 0) {
            v.jumpOffset += v.jumpVel * dt;
            v.jumpVel += 340 * dt;
            if (v.jumpOffset >= 0) {
              v.jumpOffset = 0;
              v.jumpVel = 0;
            }
          }

          if (v.onBoat) continue;

          // Villager safely sheltering INSIDE the Musholla building (default 10s)!
          if (v.state === 'in_musholla' || v.inMusholla) {
            if (nowMs >= (v.mushollaUntilMs || 0)) {
              v.inMusholla = false;
              v.rushingMusholla = false;
              v.mushollaUntilMs = 0;
              v.defendUntilMs = Math.max(v.defendUntilMs || 0, nowMs + 1800);
              v.x = MUSHOLLA_POS.doorX;
              v.y = MUSHOLLA_POS.doorY + 4;
              v.currentNode = 'mushola_yard';
              assignNewActivity(v, null);
              // Ensure smooth step-out down from Musholla door to the footpath
              v.path.unshift({ node: 'mushola_yard', x: NODES.mushola_yard.x, y: NODES.mushola_yard.y });
              showCloudBubble(v, '🕌 Keluar dari Musholla, lanjut beraktivitas!', 3400);
            }
            continue;
          }

          // Becak Passenger follows their Becak Driver smoothly!
          if (v.vehicleType === 'becak_passenger') {
            var drv = v.driverUid ? findVillager(v.driverUid) : null;
            if (!drv || drv.state !== 'walking' || drv.passengerUid !== v.uid) {
              v.vehicleType = '';
              v.driverUid = '';
              v.state = 'idle';
              v.idleUntilMs = nowMs + 2200;
            } else {
              v.x = drv.x;
              v.y = drv.y;
              v.dir4 = drv.dir4;
              v.facing = drv.facing;
              v.currentNode = drv.currentNode;
            }
            continue;
          }

          if (v.state === 'walking' && v.path.length > 0) {
            if (v.specialVehicle && nowMs < v.specialVehicleUntilMs && !v.rushingMusholla) v.onBike = true;
            v.fishState = 'casting';
            var wp = v.path[0];
            var dx = wp.x - v.x;
            var dy = wp.y - v.y;
            var dist = Math.hypot(dx, dy);
            var vehBoost = 1.0;
            if (v.rushingMusholla) vehBoost = 2.45;
            else if (v.vehicleType === 'motor' || (v.specialVehicle === 'vespa' && nowMs < v.specialVehicleUntilMs)) vehBoost = 2.15;
            else if (v.vehicleType === 'becak_driver' || (v.specialVehicle === 'becak' && nowMs < v.specialVehicleUntilMs)) vehBoost = 1.48;
            else if (v.onBike || v.vehicleType === 'bike') vehBoost = 1.68;
            var effSpeed = v.walkSpeed * vehBoost;
            var step = effSpeed * dt;
            if (dist <= step + 1.5) {
              v.x = wp.x;
              v.y = wp.y;
              if (wp.node) v.currentNode = wp.node;
              var enteredMusholla = !!wp.enterMusholla;
              v.path.shift();
              if (enteredMusholla) {
                var sSec = Math.max(5, state.mushollaShelterSec || 10);
                v.inMusholla = true;
                v.rushingMusholla = false;
                v.mushollaUntilMs = nowMs + sSec * 1000;
                v.state = 'in_musholla';
                v.path = [];
                v.onBike = false;
                v.vehicleType = '';
                v.dir4 = 'down';
                v.activity = ACTIVITIES[1];
                spawnParticles(MUSHOLLA_POS.cx, MUSHOLLA_POS.cy, '✨', 6);
                spawnParticles(MUSHOLLA_POS.cx, MUSHOLLA_POS.cy - 6, '🕌', 2);
                showCloudBubble(v, '🕌 Masuk ke dalam Musholla! Aman ' + sSec + ' detik! ✨', 4200);
                var repelled = repelThreatsFromMusholla(nowMs, v.uid);
                if (repelled) {
                  showVillageBanner('🕌 ' + v.name + ' masuk Musholla! Hantu & Sapi langsung menjauh!');
                }
              } else if (v.path.length === 0) {
                var hadPassenger = v.passengerUid ? findVillager(v.passengerUid) : null;
                detachBecakPair(v);
                if (hadPassenger) {
                  awardVillagerPoints(v, 8, '');
                  showCloudBubble(hadPassenger, 'Makasih bang becaknya! 🛺✨', 3200);
                }
                v.state = 'idle';
                v.onBike = false;
                v.vehicleType = '';
                v.dir4 = 'down';
                v.activity = v.targetActivity || v.activity;
                v.idleUntilMs = nowMs + 5500 + Math.random() * 6500;
                if (v.activity && v.activity.id === 'kolam') {
                  v.fishState = 'casting';
                  v.fishTimer = (nowMs < state.blessingRainUntilMs) ? 1.1 : (2.2 + Math.random() * 2.2);
                  v.caughtAnimT = 0;
                  v.idleUntilMs = Math.max(v.idleUntilMs, nowMs + 9500);
                } else if (v.activity && v.activity.id === 'dermaga') {
                  v.idleUntilMs = Math.max(v.idleUntilMs, nowMs + 14000);
                }
              }
            } else {
              var nx = dx / dist;
              var ny = dy / dist;
              v.x += nx * step;
              v.y += ny * step;
              v.moveX = nx;
              v.moveY = ny;
              if (Math.abs(dy) > Math.abs(dx) * 1.12) {
                v.dir4 = dy > 0 ? 'down' : 'up';
              } else {
                v.dir4 = dx >= 0 ? 'right' : 'left';
                v.facing = dx >= 0 ? 1 : -1;
              }
              v.walkPhase += dt * (v.rushingMusholla ? 14.5 : (v.onBike ? 11.5 : 9.5));
              if (v.rushingMusholla && Math.random() < 0.2) {
                state.dustPuffs.push({ x: v.x - nx * 8, y: v.y + 1, r: 1.8, life: 0.45 });
              }
              if (v.onBike || v.vehicleType) {
                var wRate = v.vehicleType === 'motor' ? 16.5 : 11.5;
                v.wheelAngle = (v.wheelAngle || 0) + dt * wRate;
                v.bikeDustTimer = (v.bikeDustTimer || 0) + dt;
                if (v.bikeDustTimer >= (v.vehicleType === 'motor' ? 0.16 : 0.24)) {
                  v.bikeDustTimer = 0;
                  state.dustPuffs.push({
                    x: v.x - nx * 12,
                    y: v.y - ny * 8 + 1,
                    r: (v.vehicleType === 'motor' ? 2.8 : 2.1) + Math.random() * 1.5,
                    life: 0.65
                  });
                }
              }
            }
          } else if (v.state === 'idle') {
            if (v.activity && v.activity.id === 'kolam') {
              var biteSpeed = (nowMs < state.blessingRainUntilMs || state.fishingComp.active) ? 1.45 : 1.0;
              v.fishTimer = (typeof v.fishTimer === 'number' ? v.fishTimer : 2.6) - dt * biteSpeed;
              v.caughtAnimT = (v.caughtAnimT || 0) + dt;
              if (v.fishState === 'casting' && v.fishTimer <= 0) {
                var pickedFish = FISH_SPECIES[Math.floor(Math.random() * FISH_SPECIES.length)];
                v.fishState = 'bite';
                v.fishTimer = 1.15;
                v.caughtAnimT = 0;
                v.caughtFishColor = pickedFish.color;
                v.caughtFishName = pickedFish.name;
                v.jumpVel = -92;
                spawnParticles(v.x + 30, v.y - 4, '💦', 2);
                v.idleUntilMs = Math.max(v.idleUntilMs, nowMs + 4800);
              } else if (v.fishState === 'bite' && v.fishTimer <= 0) {
                v.fishState = 'caught';
                v.fishTimer = 2.6;
                v.caughtAnimT = 0;
                v.jumpVel = -126;
                spawnParticles(v.x + 22, v.y - 26, '🐟', 1);
                spawnParticles(v.x + 14, v.y - 34, '✨', 2);
                recordFishingCatch(v, v.caughtFishName, 1.2 + Math.random() * 5.8);
              } else if (v.fishState === 'caught' && v.fishTimer <= 0) {
                v.fishState = 'casting';
                v.fishTimer = 2.8 + Math.random() * 2.5;
                v.caughtAnimT = 0;
              }
            }
            if (nowMs >= v.idleUntilMs) {
              assignNewActivity(v, null);
            }
          }
        }

        // Road dust puffs
        for (var dp = state.dustPuffs.length - 1; dp >= 0; dp--) {
          var puff = state.dustPuffs[dp];
          puff.y -= 5 * dt;
          puff.r += 4.5 * dt;
          puff.life -= 1.35 * dt;
          if (puff.life <= 0) state.dustPuffs.splice(dp, 1);
        }

        // Particles
        for (var p = state.particles.length - 1; p >= 0; p--) {
          var pt = state.particles[p];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= pt.decay * dt;
          if (pt.life <= 0) state.particles.splice(p, 1);
        }

        updateInteractiveHud(nowMs, false);
      }

      // Offscreen cache for static village terrain (meadow + footpaths + kandang back fence)
      // Cuts ~70% of background GPU path/gradient work every frame for smooth TikTok Live streaming!
      var terrainCacheCanvas = null;
      var terrainCacheKey = '';
      function ensureTerrainCache(atmo) {
        var cacheScale = state.liveLiteMode ? 1.25 : 1.5;
        var key = atmo.mode + '|' + cacheScale;
        if (terrainCacheCanvas && terrainCacheKey === key) return terrainCacheCanvas;
        if (!terrainCacheCanvas) {
          terrainCacheCanvas = document.createElement('canvas');
        }
        var cw = Math.round(WORLD_W * cacheScale);
        var ch = Math.round(WORLD_H * cacheScale);
        if (terrainCacheCanvas.width !== cw || terrainCacheCanvas.height !== ch) {
          terrainCacheCanvas.width = cw;
          terrainCacheCanvas.height = ch;
        }
        var tCtx = terrainCacheCanvas.getContext('2d');
        if (!tCtx) return null;
        tCtx.setTransform(cacheScale, 0, 0, cacheScale, 0, 0);
        tCtx.clearRect(0, 0, WORLD_W, WORLD_H);
        var prevCtx = ctx;
        ctx = tCtx;
        try {
          drawMeadowBase(atmo);
          drawFootpaths();
          drawKandangPastureAndBackFence();
        } finally {
          ctx = prevCtx;
        }
        terrainCacheKey = key;
        return terrainCacheCanvas;
      }

      // Reusable depth-sorted draw queue (zero closure allocation per frame = zero GC stutter)
      var drawQueue = [];
      var drawQueueCount = 0;
      function pushDrawable(y, type, ref) {
        if (drawQueueCount < drawQueue.length) {
          var slot = drawQueue[drawQueueCount];
          slot.y = y;
          slot.type = type;
          slot.ref = ref;
        } else {
          drawQueue.push({ y: y, type: type, ref: ref });
        }
        drawQueueCount++;
      }

      var lastRenderPerfMs = 0;

      function renderScene(nowPerfMs) {
        requestAnimationFrame(renderScene);

        // Skip rendering while hidden to avoid background GPU contention
        if (document.hidden) {
          lastFrameMs = nowPerfMs;
          lastRenderPerfMs = nowPerfMs;
          return;
        }

        // Drift-free FPS pacing: 30 FPS exact in Live Lite Mode (1:1 aligned with TikTok Live capture),
        // or 60 FPS cap in Full Mode (prevents wasting 90/120Hz GPU bandwidth).
        var targetIntervalMs = state.liveLiteMode ? (1000 / 30) : (1000 / 60);
        if (lastRenderPerfMs > 0) {
          var elapsedRenderMs = nowPerfMs - lastRenderPerfMs;
          if (elapsedRenderMs < targetIntervalMs - 1.5) {
            return;
          }
          // Advance anchor by exact frame step to eliminate 60Hz/90Hz/120Hz beat-frequency judder
          lastRenderPerfMs = (elapsedRenderMs > targetIntervalMs * 2.5)
            ? nowPerfMs
            : (lastRenderPerfMs + targetIntervalMs);
        } else {
          lastRenderPerfMs = nowPerfMs;
        }

        var nowMs = Date.now();
        var dt = Math.min(0.065, Math.max(0.001, (nowPerfMs - lastFrameMs) / 1000));
        lastFrameMs = nowPerfMs;
        var t = nowPerfMs / 1000;

        updateSimulation(dt, nowMs);

        var atmo = getAtmosphere();

        ctx.save();
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        ctx.fillStyle = '#1b4332';
        ctx.fillRect(0, 0, state.viewW, state.viewH);

        // Apply fit-to-9:16 + user zoom/pan + impact shake camera transform
        var shkX = state.shakeMag > 0.1 ? (Math.random() - 0.5) * state.shakeMag * 2 : 0;
        var shkY = state.shakeMag > 0.1 ? (Math.random() - 0.5) * state.shakeMag * 2 : 0;
        ctx.translate(state.viewW * 0.5 + state.panX + shkX, state.viewH * 0.5 + state.panY + shkY);
        ctx.scale(state.coverScale * state.zoom, state.coverScale * state.zoom);
        ctx.translate(-WORLD_W * 0.5, -WORLD_H * 0.5);

        // 1. Background sky + cached static village terrain + dynamic ground features
        drawSkyAndMountains(atmo, t);
        var tCache = ensureTerrainCache(atmo);
        if (tCache) {
          ctx.drawImage(tCache, 0, 0, WORLD_W, WORLD_H);
        } else {
          drawMeadowBase(atmo);
          drawFootpaths();
          drawKandangPastureAndBackFence();
        }
        drawSawah(t);
        drawKuburanWarga(atmo, t);
        drawRiverAndBridge(t, atmo, nowMs);
        drawKolamIkan(t);
        drawFlowersAndDucks(t);

        // Subtle road dust puffs behind moving vehicles & charging livestock
        for (var dp = 0; dp < state.dustPuffs.length; dp++) {
          var pf = state.dustPuffs[dp];
          ctx.fillStyle = 'rgba(241, 224, 189, ' + Math.max(0, pf.life * 0.55).toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(pf.x, pf.y, pf.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // 2. Depth-sorted buildings, trees, livestock, runaway animals & villagers by Y coordinate
        drawQueueCount = 0;
        pushDrawable(166, 1, null); // School
        pushDrawable(170, 2, null); // Koperasi
        pushDrawable(388, 3, null); // Warung
        pushDrawable(408, 4, null); // Banyan
        pushDrawable(548, 5, null); // Mushola
        pushDrawable(574, 6, null); // Pos Ronda
        pushDrawable(778, 7, null); // Kandang Barn
        pushDrawable(858, 8, null); // Kandang Front Fence

        if (state.emergency.active) {
          pushDrawable(state.emergency.y, 9, null);
        }

        for (var h = 0; h < HOUSES.length; h++) {
          var house = HOUSES[h];
          pushDrawable(house.y + house.h * 0.5, 10, house);
        }
        for (var tr = 0; tr < TREES.length; tr++) {
          var tree = TREES[tr];
          pushDrawable(tree.y + 10, 11, tree);
        }
        for (var li = 0; li < state.livestock.length; li++) {
          var animal = state.livestock[li];
          pushDrawable(animal.y, 12, animal);
        }
        for (var rai = 0; rai < state.runaways.length; rai++) {
          var runaway = state.runaways[rai];
          pushDrawable(runaway.y, 13, runaway);
        }
        for (var vi = 0; vi < state.villagers.length; vi++) {
          var villager = state.villagers[vi];
          pushDrawable(villager.y, 14, villager);
        }

        // In-place insertion sort on active slice (near O(N) on nearly-sorted frame-to-frame Y order!)
        for (var si = 1; si < drawQueueCount; si++) {
          var cur = drawQueue[si];
          var sj = si - 1;
          while (sj >= 0 && drawQueue[sj].y > cur.y) {
            drawQueue[sj + 1] = drawQueue[sj];
            sj--;
          }
          drawQueue[sj + 1] = cur;
        }

        for (var di = 0; di < drawQueueCount; di++) {
          var item = drawQueue[di];
          switch (item.type) {
            case 1: drawSchool(atmo, t); break;
            case 2: drawKoperasiMerahPutih(atmo, t); break;
            case 3: drawWarungDesa(atmo, t); break;
            case 4: drawBigBanyanTree(atmo, t); break;
            case 5: drawMushola(atmo, t, nowMs); break;
            case 6: drawPosRonda(atmo, t); break;
            case 7: drawKandangBarn(atmo, t); break;
            case 8: drawKandangFrontFence(); break;
            case 9: drawEmergencyEntity(t, nowMs); break;
            case 10: drawVillageHouse(item.ref, atmo); break;
            case 11: drawTree(item.ref, t); break;
            case 12: drawLivestockAnimal(item.ref, t, nowMs); break;
            case 13: drawRunawayAnimal(item.ref, t, nowMs); break;
            case 14: drawVillagerBodyAndAvatar(item.ref, t, nowMs, atmo); break;
          }
        }

        // 3. Atmosphere color tint + fireflies + festive lampions + Multi-Kuntilanak + Weapon FX!
        ctx.fillStyle = atmo.tint;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        drawVillageLevelDecor(atmo, t, nowMs);

        // Multi-Kuntilanak hovering & chasing villagers!
        drawNightKuntilanaks(atmo, t, nowMs);

        if (atmo.lanternGlow >= 0.6) {
          for (var f = 0; f < state.fireflies.length; f++) {
            var ff = state.fireflies[f];
            var fx = ff.x + Math.sin(t * ff.speed + ff.phase) * 14;
            var fy = ff.y + Math.cos(t * ff.speed * 0.8 + ff.phase) * 10;
            var glow = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.5 + ff.phase));
            ctx.fillStyle = 'rgba(254, 240, 138, ' + (glow * atmo.lanternGlow).toFixed(2) + ')';
            ctx.beginPath();
            ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 3B. Fireworks, Hujan Berkah, Hujan Koin & Combat Superpower Weapon FX
        drawFestiveSkyAndWeatherFx(t, nowMs);
        drawCombatWeaponFx(t, nowMs);

        // 4. Floating reaction particles (hearts, stars, gifts)
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (var p = 0; p < state.particles.length; p++) {
          var pt = state.particles[p];
          ctx.globalAlpha = Math.max(0, pt.life);
          ctx.font = Math.round(pt.size) + 'px sans-serif';
          ctx.fillText(pt.emoji, pt.x, pt.y);
        }
        ctx.globalAlpha = 1;

        // 5. Sleek Capsule Speech Bubbles ALWAYS drawn cleanly on top of everything!
        for (var bi = 0; bi < state.villagers.length; bi++) {
          drawCapsuleSpeechBubble(state.villagers[bi], t, nowMs);
        }

        ctx.restore();
      }

      // ================================================================
      // 11. VIEWPORT SIZING, PAN/ZOOM & UI BINDINGS
      // ================================================================
      function resizeCanvas() {
        var rect = stageEl.getBoundingClientRect();
        var w = Math.max(180, rect.width || 390);
        var h = Math.max(320, rect.height || 693.33);
        var maxDpr = state.liveLiteMode ? 1.35 : 2.0;
        var dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
        state.viewW = w;
        state.viewH = h;
        state.dpr = dpr;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        if (ctx && typeof ctx.imageSmoothingQuality === 'string') {
          ctx.imageSmoothingQuality = state.liveLiteMode ? 'medium' : 'high';
        }
        state.coverScale = Math.max(w / WORLD_W, h / WORLD_H);
        clampPan();
      }

      function clampPan() {
        var maxPanX = Math.max(0, (WORLD_W * state.coverScale * state.zoom - state.viewW) * 0.5 + 20);
        var maxPanY = Math.max(0, (WORLD_H * state.coverScale * state.zoom - state.viewH) * 0.5 + 20);
        state.panX = Math.max(-maxPanX, Math.min(maxPanX, state.panX));
        state.panY = Math.max(-maxPanY, Math.min(maxPanY, state.panY));
      }

      function setZoom(nextZoom, focalClientX, focalClientY) {
        var oldZoom = state.zoom || 1.0;
        var clamped = Math.max(1.0, Math.min(2.6, Math.round(nextZoom * 100) / 100));
        if (typeof focalClientX === 'number' && typeof focalClientY === 'number' && oldZoom > 0) {
          var rect = canvas.getBoundingClientRect();
          var fx = focalClientX - rect.left - state.viewW * 0.5;
          var fy = focalClientY - rect.top - state.viewH * 0.5;
          var ratio = clamped / oldZoom;
          state.panX = fx - (fx - state.panX) * ratio;
          state.panY = fy - (fy - state.panY) * ratio;
        }
        state.zoom = clamped;
        if (state.zoom <= 1.01) {
          state.panX = 0;
          state.panY = 0;
        }
        clampPan();
      }

      // Pinch-to-zoom (cubit layar 2 jari) + 2-finger pan + 1-finger drag-to-pan + mouse wheel zoom
      var activePointers = new Map();
      var dragging = false;
      var dragStartX = 0, dragStartY = 0, panStartX = 0, panStartY = 0;
      var pinchActive = false;
      var pinchStartDist = 1, pinchStartZoom = 1, pinchStartMidX = 0, pinchStartMidY = 0, pinchStartPanX = 0, pinchStartPanY = 0;

      function startPinchFromPointers() {
        var pts = Array.from(activePointers.values());
        if (pts.length < 2) return;
        var p0 = pts[0], p1 = pts[1];
        pinchActive = true;
        dragging = false;
        pinchStartDist = Math.max(10, Math.hypot(p1.x - p0.x, p1.y - p0.y));
        pinchStartZoom = state.zoom;
        pinchStartMidX = (p0.x + p1.x) * 0.5;
        pinchStartMidY = (p0.y + p1.y) * 0.5;
        pinchStartPanX = state.panX;
        pinchStartPanY = state.panY;
      }

      canvas.addEventListener('pointerdown', function (e) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (canvas.setPointerCapture) {
          try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        }
        if (activePointers.size >= 2) {
          startPinchFromPointers();
        } else {
          pinchActive = false;
          dragging = true;
          dragStartX = e.clientX;
          dragStartY = e.clientY;
          panStartX = state.panX;
          panStartY = state.panY;
        }
      });

      window.addEventListener('pointermove', function (e) {
        if (!activePointers.has(e.pointerId)) return;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (activePointers.size >= 2) {
          if (!pinchActive) startPinchFromPointers();
          var pts = Array.from(activePointers.values());
          var p0 = pts[0], p1 = pts[1];
          var currDist = Math.max(10, Math.hypot(p1.x - p0.x, p1.y - p0.y));
          var currMidX = (p0.x + p1.x) * 0.5;
          var currMidY = (p0.y + p1.y) * 0.5;
          var nextZoom = Math.max(1.0, Math.min(2.6, pinchStartZoom * (currDist / pinchStartDist)));

          var rect = canvas.getBoundingClientRect();
          var fx0 = pinchStartMidX - rect.left - state.viewW * 0.5;
          var fy0 = pinchStartMidY - rect.top - state.viewH * 0.5;
          var fx = currMidX - rect.left - state.viewW * 0.5;
          var fy = currMidY - rect.top - state.viewH * 0.5;
          var worldX = (fx0 - pinchStartPanX) / Math.max(0.1, pinchStartZoom);
          var worldY = (fy0 - pinchStartPanY) / Math.max(0.1, pinchStartZoom);

          state.zoom = Math.round(nextZoom * 100) / 100;
          if (state.zoom <= 1.01) {
            state.panX = 0;
            state.panY = 0;
          } else {
            state.panX = fx - worldX * state.zoom;
            state.panY = fy - worldY * state.zoom;
          }
          clampPan();
          return;
        }

        if (dragging && !pinchActive && state.zoom > 1.01) {
          state.panX = panStartX + (e.clientX - dragStartX);
          state.panY = panStartY + (e.clientY - dragStartY);
          clampPan();
        }
      });

      function onPointerEnd(e) {
        activePointers.delete(e.pointerId);
        if (activePointers.size >= 2) {
          startPinchFromPointers();
        } else if (activePointers.size === 1) {
          pinchActive = false;
          dragging = true;
          var rem = Array.from(activePointers.values())[0];
          dragStartX = rem.x;
          dragStartY = rem.y;
          panStartX = state.panX;
          panStartY = state.panY;
        } else {
          pinchActive = false;
          dragging = false;
        }
      }
      window.addEventListener('pointerup', onPointerEnd);
      window.addEventListener('pointercancel', onPointerEnd);

      // Prevent Android WebView from intercepting 2-finger pinch gestures on canvas
      canvas.addEventListener('touchstart', function (e) {
        if (e.touches && e.touches.length >= 2) e.preventDefault();
      }, { passive: false });
      canvas.addEventListener('touchmove', function (e) {
        if (e.touches && (e.touches.length >= 2 || state.zoom > 1.01)) e.preventDefault();
      }, { passive: false });

      // Mouse wheel zoom support for desktop/emulator
      canvas.addEventListener('wheel', function (e) {
        e.preventDefault();
        var delta = e.deltaY < 0 ? 0.15 : -0.15;
        setZoom(state.zoom + delta, e.clientX, e.clientY);
      }, { passive: false });

      // Drawer & Controls
      var drawer = document.getElementById('settingsDrawer');
      var backdrop = document.getElementById('drawerBackdrop');
      function openDrawer(open) {
        drawer.classList.toggle('open', open);
        backdrop.classList.toggle('open', open);
      }

      document.getElementById('btnSettings').addEventListener('click', function () { openDrawer(true); });
      document.getElementById('btnCloseDrawer').addEventListener('click', function () { openDrawer(false); });
      backdrop.addEventListener('click', function () { openDrawer(false); });

      document.getElementById('btnHideHud').addEventListener('click', function () {
        stageEl.classList.add('hud-hidden');
      });
      document.getElementById('btnRestoreHud').addEventListener('click', function () {
        stageEl.classList.remove('hud-hidden');
      });

      var TIME_ORDER = ['morning', 'afternoon', 'sunset', 'night', 'auto'];
      var TIME_ICONS = { morning: '☀️', afternoon: '🌤️', sunset: '🌅', night: '🌙', auto: '🔄' };
      function applyTimeMode(mode) {
        state.timeMode = mode;
        var btn = document.getElementById('btnCycleTime');
        var sel = document.getElementById('selTimeOfDay');
        if (btn) btn.textContent = TIME_ICONS[mode] || '☀️';
        if (sel) sel.value = mode;
      }
      document.getElementById('btnCycleTime').addEventListener('click', function () {
        var idx = (TIME_ORDER.indexOf(state.timeMode) + 1) % TIME_ORDER.length;
        applyTimeMode(TIME_ORDER[idx]);
      });
      document.getElementById('selTimeOfDay').addEventListener('change', function (e) {
        applyTimeMode(e.target.value);
      });

      // Interactive Modes & Horror Settings Bindings
      function applyGameMode(mode) {
        state.gameMode = mode;
        var nowMs = Date.now();
        if (mode === 'lomba_mancing') {
          state.emergency.active = false;
          startFishingCompetition(nowMs);
        } else if (mode === 'ronda_horor') {
          state.fishingComp.active = false;
          state.horrorNightEnabled = true;
          var chkH = document.getElementById('chkHorrorNight');
          if (chkH) chkH.checked = true;
          applyTimeMode('night');
          startEmergencyEvent('chicken_thief', nowMs);
        } else if (mode === 'gotong_royong') {
          state.fishingComp.active = false;
          state.emergency.active = false;
          showVillageBanner('🌾 Mode Misi Gotong Royong Aktif!', { silent: true });
        } else if (mode === 'santai') {
          state.fishingComp.active = false;
          state.emergency.active = false;
          showVillageBanner('🏡 Mode Santai Aktif — Nikmati suasana desa!', { silent: true });
        } else {
          showVillageBanner('🌟 Mode Lengkap Aktif — Semua misi & event siap!', { silent: true });
        }
        updateInteractiveHud(nowMs, true);
      }

      document.getElementById('selGameMode').addEventListener('change', function (e) {
        applyGameMode(e.target.value);
      });
      document.getElementById('chkLikeFollowTrigger').addEventListener('change', function (e) {
        state.likeFollowEnabled = !!e.target.checked;
        updateInteractiveHud(Date.now(), true);
      });
      document.getElementById('chkGiftSpecial').addEventListener('change', function (e) {
        state.giftSpecialEnabled = !!e.target.checked;
      });
      document.getElementById('chkHorrorNight').addEventListener('change', function (e) {
        state.horrorNightEnabled = !!e.target.checked;
      });
      document.getElementById('chkShowMissionBar').addEventListener('change', function (e) {
        state.showMissionBar = !!e.target.checked;
        updateInteractiveHud(Date.now(), true);
      });
      document.getElementById('chkShowLeaderboard').addEventListener('change', function (e) {
        state.showLeaderboard = !!e.target.checked;
        updateInteractiveHud(Date.now(), true);
      });
      // Combat, Survival & Visual Gift Icon Picker + Tactile − / + Steppers
      document.getElementById('chkCombatEnabled').addEventListener('change', function (e) {
        state.combatEnabled = !!e.target.checked;
        updateInteractiveHud(Date.now(), true);
      });

      var STEPPER_CONFIGS = {
        likeGoal: {
          min: 20, max: 500, step: 10, lblId: 'lblLikeGoal',
          get: function () { return state.likeGoal; },
          set: function (v) { state.likeGoal = v; updateInteractiveHud(Date.now(), true); },
          fmt: function (v) { return v + ' ❤️'; }
        },
        startPoints: {
          min: 50, max: 200, step: 10, lblId: 'lblStartPoints',
          get: function () { return state.combatRules.startPoints; },
          set: function (v) { state.combatRules.startPoints = v; },
          fmt: function (v) { return v + ' pt'; }
        },
        maxGhosts: {
          min: 1, max: 5, step: 1, lblId: 'lblMaxGhosts',
          get: function () { return state.combatRules.maxGhosts; },
          set: function (v) { state.combatRules.maxGhosts = v; },
          fmt: function (v) { return v + ' 👻'; }
        },
        maxRunaways: {
          min: 1, max: 5, step: 1, lblId: 'lblMaxRunaways',
          get: function () { return state.combatRules.maxRunaways; },
          set: function (v) { state.combatRules.maxRunaways = v; },
          fmt: function (v) { return v + ' 🐄'; }
        },
        mushollaSec: {
          min: 5, max: 30, step: 1, lblId: 'lblMushollaSec',
          get: function () { return state.mushollaShelterSec; },
          set: function (v) { state.mushollaShelterSec = v; },
          fmt: function (v) { return v + ' dtk'; }
        },
        tapDmg: {
          min: 4, max: 50, step: 2, lblId: 'lblTapDmg',
          get: function () { return state.combatRules.tapDmg; },
          set: function (v) { state.combatRules.tapDmg = v; },
          fmt: function (v) { return v + ' DMG'; }
        },
        shootDmg: {
          min: 5, max: 150, step: 5, lblId: 'lblShootDmg',
          get: function () { return state.giftRules.shootDmg; },
          set: function (v) { state.giftRules.shootDmg = v; },
          fmt: function (v) { return v + ' DMG'; }
        },
        shootShots: {
          min: 1, max: 20, step: 1, lblId: 'lblShootCount',
          get: function () { return state.giftRules.shootShots; },
          set: function (v) { state.giftRules.shootShots = v; },
          fmt: function (v) { return v + 'x'; }
        },
        rocketDmg: {
          min: 10, max: 200, step: 5, lblId: 'lblRocketDmg',
          get: function () { return state.giftRules.rocketDmg; },
          set: function (v) { state.giftRules.rocketDmg = v; },
          fmt: function (v) { return v + ' DMG'; }
        },
        rocketCount: {
          min: 1, max: 10, step: 1, lblId: 'lblRocketCount',
          get: function () { return state.giftRules.rocketCount; },
          set: function (v) { state.giftRules.rocketCount = v; },
          fmt: function (v) { return v + 'x'; }
        },
        lightningDmg: {
          min: 15, max: 300, step: 5, lblId: 'lblLightningDmg',
          get: function () { return state.giftRules.lightningDmg; },
          set: function (v) { state.giftRules.lightningDmg = v; },
          fmt: function (v) { return v + ' DMG'; }
        },
        lightningCount: {
          min: 1, max: 10, step: 1, lblId: 'lblLightningCount',
          get: function () { return state.giftRules.lightningCount; },
          set: function (v) { state.giftRules.lightningCount = v; },
          fmt: function (v) { return v + 'x'; }
        },
        maxVillagers: {
          min: 10, max: 60, step: 5, lblId: 'lblMaxVillagers',
          get: function () { return state.maxVillagers; },
          set: function (v) { state.maxVillagers = v; },
          fmt: function (v) { return String(v); }
        },
        charScale: {
          min: 0.7, max: 1.45, step: 0.05, decimals: 2, lblId: 'lblCharScale',
          get: function () { return state.charScale; },
          set: function (v) { state.charScale = v; },
          fmt: function (v) { return Number(v).toFixed(2) + 'x'; }
        },
        cowScale: {
          min: 0.5, max: 2.0, step: 0.05, decimals: 2, lblId: 'lblCowScale',
          get: function () { return state.cowScale; },
          set: function (v) { state.cowScale = v; },
          fmt: function (v) { return Number(v).toFixed(2) + 'x'; }
        },
        goatScale: {
          min: 0.5, max: 2.0, step: 0.05, decimals: 2, lblId: 'lblGoatScale',
          get: function () { return state.goatScale; },
          set: function (v) { state.goatScale = v; },
          fmt: function (v) { return Number(v).toFixed(2) + 'x'; }
        },
        lionScale: {
          min: 0.5, max: 2.0, step: 0.05, decimals: 2, lblId: 'lblLionScale',
          get: function () { return state.lionScale; },
          set: function (v) { state.lionScale = v; },
          fmt: function (v) { return Number(v).toFixed(2) + 'x'; }
        },
        bubbleSec: {
          min: 3, max: 15, step: 1, lblId: 'lblBubbleSec',
          get: function () { return state.bubbleSec; },
          set: function (v) { state.bubbleSec = v; },
          fmt: function (v) { return v + ' dtk'; }
        }
      };

      function bindHoldableButton(btn, onStep) {
        if (!btn) return;
        var delayTimer = null;
        var repeatTimer = null;
        var stopHold = function () {
          if (delayTimer) { clearTimeout(delayTimer); delayTimer = null; }
          if (repeatTimer) { clearInterval(repeatTimer); repeatTimer = null; }
        };
        btn.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          onStep();
          stopHold();
          delayTimer = setTimeout(function () {
            repeatTimer = setInterval(onStep, 90);
          }, 360);
        });
        btn.addEventListener('pointerup', stopHold);
        btn.addEventListener('pointerleave', stopHold);
        btn.addEventListener('pointercancel', stopHold);
      }

      function applyStepperDelta(key, dir) {
        var cfg = STEPPER_CONFIGS[key];
        if (!cfg) return;
        var curr = Number(cfg.get());
        if (!isFinite(curr)) curr = cfg.min;
        var raw = curr + dir * cfg.step;
        var clamped = Math.max(cfg.min, Math.min(cfg.max, raw));
        var mult = cfg.decimals ? Math.pow(10, cfg.decimals) : 1;
        var rounded = Math.round(clamped * mult) / mult;
        cfg.set(rounded);
        var lbl = document.getElementById(cfg.lblId);
        if (lbl) lbl.textContent = cfg.fmt(rounded);
      }

      (function initAllSteppers() {
        var ctrls = document.querySelectorAll('.stepper-ctrl[data-stepper]');
        for (var i = 0; i < ctrls.length; i++) {
          (function (ctrl) {
            var key = ctrl.getAttribute('data-stepper');
            var btns = ctrl.querySelectorAll('.stepper-btn');
            for (var b = 0; b < btns.length; b++) {
              (function (btn) {
                var dir = Number(btn.getAttribute('data-delta')) || 1;
                bindHoldableButton(btn, function () { applyStepperDelta(key, dir); });
              })(btns[b]);
            }
          })(ctrls[i]);
        }

        // Guardian coin − / + steppers (step 5 coins; input still allows typing exact numbers)
        var stepGuardianCoin = function (coinKey, giftKey, defaultVal, delta) {
          var curr = Number(state.giftRules[coinKey]) || defaultVal;
          var next = Math.max(1, Math.min(100000, Math.round(curr + delta)));
          state.giftRules[coinKey] = next;
          state.giftRules[giftKey] = 'coin';
          syncGuardianRuleUI();
        };
        bindHoldableButton(document.getElementById('btnStepGoatCoinMinus'), function () {
          stepGuardianCoin('guardianGoatCoin', 'guardianGoatGiftId', 10, -5);
        });
        bindHoldableButton(document.getElementById('btnStepGoatCoinPlus'), function () {
          stepGuardianCoin('guardianGoatCoin', 'guardianGoatGiftId', 10, 5);
        });
        bindHoldableButton(document.getElementById('btnStepCowCoinMinus'), function () {
          stepGuardianCoin('guardianCowCoin', 'guardianCowGiftId', 30, -5);
        });
        bindHoldableButton(document.getElementById('btnStepCowCoinPlus'), function () {
          stepGuardianCoin('guardianCowCoin', 'guardianCowGiftId', 30, 5);
        });
        bindHoldableButton(document.getElementById('btnStepLionCoinMinus'), function () {
          stepGuardianCoin('guardianLionCoin', 'guardianLionGiftId', 100, -10);
        });
        bindHoldableButton(document.getElementById('btnStepLionCoinPlus'), function () {
          stepGuardianCoin('guardianLionCoin', 'guardianLionGiftId', 100, 10);
        });
      })();

      var GIFT_PICKER_SLOTS = [
        { key: 'shootGiftId',     btnId: 'btnPickGiftShoot',     imgId: 'imgGiftShoot',     txtId: 'txtGiftShoot',     gridId: 'pickerGridShoot',     testBtnId: 'btnTestGiftShoot',     testTag: 'Tembak' },
        { key: 'rocketGiftId',    btnId: 'btnPickGiftRocket',    imgId: 'imgGiftRocket',    txtId: 'txtGiftRocket',    gridId: 'pickerGridRocket',    testBtnId: 'btnTestGiftRocket',    testTag: 'Roket'  },
        { key: 'lightningGiftId', btnId: 'btnPickGiftLightning', imgId: 'imgGiftLightning', txtId: 'txtGiftLightning', gridId: 'pickerGridLightning', testBtnId: 'btnTestGiftLightning', testTag: 'Petir'  }
      ];

      var GUARDIAN_PICKER_SLOTS = [
        {
          kind: 'goat',
          giftKey: 'guardianGoatGiftId',
          coinKey: 'guardianGoatCoin',
          defaultCoin: 10,
          inpId: 'inpGuardianGoatCoin',
          summaryId: 'lblGuardianGoatSummary',
          btnId: 'btnPickGiftGuardianGoat',
          badgeId: 'badgeGiftGuardianGoat',
          imgId: 'imgGiftGuardianGoat',
          txtId: 'txtGiftGuardianGoat',
          gridId: 'pickerGridGuardianGoat',
          testBtnId: 'btnTestGuardianGoat',
          emoji: '🐐',
          label: 'Kambing'
        },
        {
          kind: 'cow',
          giftKey: 'guardianCowGiftId',
          coinKey: 'guardianCowCoin',
          defaultCoin: 30,
          inpId: 'inpGuardianCowCoin',
          summaryId: 'lblGuardianCowSummary',
          btnId: 'btnPickGiftGuardianCow',
          badgeId: 'badgeGiftGuardianCow',
          imgId: 'imgGiftGuardianCow',
          txtId: 'txtGiftGuardianCow',
          gridId: 'pickerGridGuardianCow',
          testBtnId: 'btnTestGuardianCow',
          emoji: '🐄',
          label: 'Sapi'
        },
        {
          kind: 'lion',
          giftKey: 'guardianLionGiftId',
          coinKey: 'guardianLionCoin',
          defaultCoin: 100,
          inpId: 'inpGuardianLionCoin',
          summaryId: 'lblGuardianLionSummary',
          btnId: 'btnPickGiftGuardianLion',
          badgeId: 'badgeGiftGuardianLion',
          imgId: 'imgGiftGuardianLion',
          txtId: 'txtGiftGuardianLion',
          gridId: 'pickerGridGuardianLion',
          testBtnId: 'btnTestGuardianLion',
          emoji: '🦁',
          label: 'Singa'
        }
      ];

      function closeAllGiftPickerGrids() {
        GIFT_PICKER_SLOTS.forEach(function (other) {
          var og = document.getElementById(other.gridId);
          if (og) og.classList.remove('open');
        });
        GUARDIAN_PICKER_SLOTS.forEach(function (other) {
          var og = document.getElementById(other.gridId);
          if (og) og.classList.remove('open');
        });
      }

      function syncGuardianRuleUI() {
        var chkEn = document.getElementById('chkGuardianGiftEnabled');
        if (chkEn) chkEn.checked = !!state.giftRules.guardianGiftEnabled;
        var selMode = document.getElementById('selGuardianProtectMode');
        if (selMode) selMode.value = (state.giftRules.guardianProtectMode === 'owner') ? 'owner' : 'all';
        GUARDIAN_PICKER_SLOTS.forEach(function (slot) {
          var giftId = state.giftRules[slot.giftKey] || 'coin';
          var coinVal = Math.max(1, Number(state.giftRules[slot.coinKey]) || slot.defaultCoin);
          var inpEl = document.getElementById(slot.inpId);
          var sumEl = document.getElementById(slot.summaryId);
          var badgeEl = document.getElementById(slot.badgeId);
          var imgEl = document.getElementById(slot.imgId);
          var txtEl = document.getElementById(slot.txtId);
          var testBtn = document.getElementById(slot.testBtnId);

          if (inpEl && document.activeElement !== inpEl) inpEl.value = String(coinVal);

          if (giftId === 'coin') {
            if (sumEl) sumEl.textContent = '≥ ' + coinVal + ' Koin';
            if (badgeEl) badgeEl.style.display = 'inline-flex';
            if (imgEl) imgEl.style.display = 'none';
            if (txtEl) txtEl.textContent = 'Semua Gift (≥ ' + coinVal + ' 🪙)';
            if (testBtn) testBtn.textContent = slot.emoji + ' Test ' + slot.label + ' (' + coinVal + '🪙)';
          } else {
            var preset = getGiftPresetById(giftId);
            if (sumEl) sumEl.textContent = preset.label + ' (' + preset.coin + '🪙)';
            if (badgeEl) badgeEl.style.display = 'none';
            if (imgEl) { imgEl.src = preset.asset; imgEl.alt = preset.label; imgEl.style.display = 'inline-block'; }
            if (txtEl) txtEl.textContent = preset.label + ' (' + preset.coin + ' 🪙)';
            if (testBtn) testBtn.innerHTML = '<img class="btn-gift-icon" src="' + preset.asset + '" alt="" />Test ' + slot.label;
          }

          var grid = document.getElementById(slot.gridId);
          if (grid) {
            var items = grid.querySelectorAll('.gift-pick-item');
            for (var i = 0; i < items.length; i++) {
              items[i].classList.toggle('selected', items[i].getAttribute('data-gid') === giftId);
            }
          }
        });
      }

      function syncGiftRuleUI() {
        GIFT_PICKER_SLOTS.forEach(function (slot) {
          var preset = getGiftPresetById(state.giftRules[slot.key]);
          var imgEl = document.getElementById(slot.imgId);
          var txtEl = document.getElementById(slot.txtId);
          var testBtn = document.getElementById(slot.testBtnId);
          if (imgEl) { imgEl.src = preset.asset; imgEl.alt = preset.label; }
          if (txtEl) { txtEl.textContent = preset.label + ' (' + preset.coin + ' 🪙)'; }
          if (testBtn) {
            testBtn.innerHTML = '<img class="btn-gift-icon" src="' + preset.asset + '" alt="" />' + preset.label + ' (' + slot.testTag + ')';
          }
          var grid = document.getElementById(slot.gridId);
          if (grid) {
            var items = grid.querySelectorAll('.gift-pick-item');
            for (var i = 0; i < items.length; i++) {
              items[i].classList.toggle('selected', items[i].getAttribute('data-gid') === preset.id);
            }
          }
        });
        syncGuardianRuleUI();
      }

      GIFT_PICKER_SLOTS.forEach(function (slot) {
        var btn = document.getElementById(slot.btnId);
        var grid = document.getElementById(slot.gridId);
        if (grid) {
          grid.innerHTML = '';
          DESA_GIFT_CATALOG.forEach(function (g) {
            var item = document.createElement('button');
            item.type = 'button';
            item.className = 'gift-pick-item';
            item.setAttribute('data-gid', g.id);
            item.innerHTML = '<img src="' + g.asset + '" alt="' + g.label + '" /><span>' + g.label + '</span>';
            item.addEventListener('click', function () {
              state.giftRules[slot.key] = g.id;
              grid.classList.remove('open');
              syncGiftRuleUI();
            });
            grid.appendChild(item);
          });
        }
        if (btn && grid) {
          btn.addEventListener('click', function () {
            var wasOpen = grid.classList.contains('open');
            closeAllGiftPickerGrids();
            if (!wasOpen) grid.classList.add('open');
          });
        }
      });

      document.getElementById('chkGuardianGiftEnabled').addEventListener('change', function (e) {
        state.giftRules.guardianGiftEnabled = !!e.target.checked;
      });
      var selGuardianModeEl = document.getElementById('selGuardianProtectMode');
      if (selGuardianModeEl) {
        selGuardianModeEl.addEventListener('change', function (e) {
          state.giftRules.guardianProtectMode = (e.target.value === 'owner') ? 'owner' : 'all';
          showVillageBanner(state.giftRules.guardianProtectMode === 'owner'
            ? '👤 Ternak Penjaga fokus melindungi Pemilik / Pemberi Hadiah saja!'
            : '🛡️ Ternak Penjaga siap melindungi Semua Warga desa!', { silent: true });
        });
      }

      GUARDIAN_PICKER_SLOTS.forEach(function (slot) {
        var inp = document.getElementById(slot.inpId);
        var btn = document.getElementById(slot.btnId);
        var grid = document.getElementById(slot.gridId);

        if (inp) {
          inp.addEventListener('input', function (e) {
            var parsed = Math.max(1, Math.min(100000, Math.round(Number(e.target.value) || slot.defaultCoin)));
            state.giftRules[slot.coinKey] = parsed;
            state.giftRules[slot.giftKey] = 'coin';
            syncGuardianRuleUI();
          });
        }

        if (grid) {
          grid.innerHTML = '';
          // First item: Coin-threshold mode (default)
          var coinItem = document.createElement('button');
          coinItem.type = 'button';
          coinItem.className = 'gift-pick-item';
          coinItem.setAttribute('data-gid', 'coin');
          coinItem.innerHTML = '<span style="font-size:20px;line-height:26px;">🪙</span><span>Sesuai Koin</span>';
          coinItem.addEventListener('click', function () {
            state.giftRules[slot.giftKey] = 'coin';
            grid.classList.remove('open');
            syncGuardianRuleUI();
          });
          grid.appendChild(coinItem);

          DESA_GIFT_CATALOG.forEach(function (g) {
            var item = document.createElement('button');
            item.type = 'button';
            item.className = 'gift-pick-item';
            item.setAttribute('data-gid', g.id);
            item.innerHTML = '<img src="' + g.asset + '" alt="' + g.label + '" /><span>' + g.label + '</span>';
            item.addEventListener('click', function () {
              state.giftRules[slot.giftKey] = g.id;
              state.giftRules[slot.coinKey] = g.coin;
              grid.classList.remove('open');
              syncGuardianRuleUI();
            });
            grid.appendChild(item);
          });
        }

        if (btn && grid) {
          btn.addEventListener('click', function () {
            var wasOpen = grid.classList.contains('open');
            closeAllGiftPickerGrids();
            if (!wasOpen) grid.classList.add('open');
          });
        }
      });

      syncGiftRuleUI();

      document.getElementById('chkShowLabels').addEventListener('change', function (e) {
        state.showLabels = !!e.target.checked;
      });
      document.getElementById('chkDemoVillagers').addEventListener('change', function (e) {
        state.demoEnabled = !!e.target.checked;
        if (state.demoEnabled && state.villagers.length === 0) {
          seedDemoVillagers();
        } else if (!state.demoEnabled) {
          state.villagers.forEach(function (v) { if (v.isDemo) { detachFromBoat(v); detachBecakPair(v); } });
          state.villagers = state.villagers.filter(function (v) { return !v.isDemo; });
          updateHudCount();
        }
        updateInteractiveHud(Date.now(), true);
      });
      var chkLiveLiteEl = document.getElementById('chkLiveLiteMode');
      if (chkLiveLiteEl) {
        chkLiveLiteEl.addEventListener('change', function (e) {
          state.liveLiteMode = !!e.target.checked;
          terrainCacheKey = '';
          lastRenderPerfMs = 0;
          resizeCanvas();
          showVillageBanner(state.liveLiteMode
            ? '⚡ Mode Ringan Live AKTIF (30 FPS stabil & hemat GPU)'
            : '✨ Mode Ultra 60 FPS aktif', { silent: true });
        });
      }

      document.getElementById('btnConnectRoom').addEventListener('click', function () {
        var room = document.getElementById('inpRoom').value;
        connectSocket(room, 0);
      });

      // Test simulation buttons
      var SAMPLE_NAMES = ['Rizky Pratama', 'Aisyah Putri', 'Kang Asep', 'Dewi Lestari', 'Bagas Saputra', 'Nabila Zahra', 'Mas Joko', 'Siti Rahma', 'Fajar Nugroho', 'Intan Permata'];
      var SAMPLE_CHATS = [
        'Naik kapal yuk di Dermaga Sungai! ⛵',
        'Tarik becak keliling desa cari penumpang! 🛺',
        'Ngebut santai naik motor matic di jalan desa! 🛵',
        'Nongkrong adem di bawah Pohon Beringin! 🌳',
        'Jaga malam bareng di Pos Ronda yuk 🏮',
        'Mantap mancing strike dapat ikan di kolam! 🎣',
        'Belanja dulu di Koperasi Desa Merah Putih! 🏛️',
        'Ngopi dan makan gorengan di Warung Desa ☕',
        'Gowes sepeda keliling jalan desa rapi! 🚲',
        'Aku mau ke sawah lihat padi ah 🌾',
        'Mampir mushola doa bareng yuk 🕌'
      ];
      var sampleCounter = 1;

      function pickOrCreateTestVillager() {
        if (state.villagers.length === 0) {
          var nm = SAMPLE_NAMES[(sampleCounter++) % SAMPLE_NAMES.length];
          return spawnOrUpdateVillager({ uniqueId: 'test_' + sampleCounter, nickname: nm }, { isDemo: false });
        }
        return state.villagers[Math.floor(Math.random() * state.villagers.length)];
      }

      document.getElementById('btnTestJoin').addEventListener('click', function () {
        var name = SAMPLE_NAMES[(sampleCounter++) % SAMPLE_NAMES.length];
        handleViewerJoin({ uniqueId: 'test_' + sampleCounter, nickname: name });
      });

      document.getElementById('btnTestChat').addEventListener('click', function () {
        var target = pickOrCreateTestVillager();
        var msg = SAMPLE_CHATS[Math.floor(Math.random() * SAMPLE_CHATS.length)];
        handleViewerChat({ uniqueId: target.uid, nickname: target.name, comment: msg });
      });

      document.getElementById('btnTestLike').addEventListener('click', function () {
        var target = pickOrCreateTestVillager();
        handleViewerLike({ uniqueId: target.uid, nickname: target.name, likeCount: 20 });
      });

      document.getElementById('btnTestFollow').addEventListener('click', function () {
        var name = SAMPLE_NAMES[(sampleCounter++) % SAMPLE_NAMES.length];
        handleViewerFollow({ uniqueId: 'flw_' + sampleCounter, nickname: name });
      });

      document.getElementById('btnTestGiftShoot').addEventListener('click', function () {
        var target = pickOrCreateTestVillager();
        var preset = getGiftPresetById(state.giftRules.shootGiftId);
        handleViewerGift({ uniqueId: target.uid, nickname: target.name, giftName: preset.label, diamondCount: preset.coin, forceWeapon: 'shoot' });
        openDrawer(false);
      });

      document.getElementById('btnTestGiftRocket').addEventListener('click', function () {
        var target = pickOrCreateTestVillager();
        var preset = getGiftPresetById(state.giftRules.rocketGiftId);
        handleViewerGift({ uniqueId: target.uid, nickname: target.name, giftName: preset.label, diamondCount: preset.coin, forceWeapon: 'rocket' });
        openDrawer(false);
      });

      document.getElementById('btnTestGiftLightning').addEventListener('click', function () {
        var target = pickOrCreateTestVillager();
        var preset = getGiftPresetById(state.giftRules.lightningGiftId);
        handleViewerGift({ uniqueId: target.uid, nickname: target.name, giftName: preset.label, diamondCount: preset.coin, forceWeapon: 'lightning' });
        openDrawer(false);
      });

      document.getElementById('btnTestGift').addEventListener('click', function () {
        var target = pickOrCreateTestVillager();
        handleViewerGift({ uniqueId: target.uid, nickname: target.name, giftName: 'Mahkota Sultan', diamondCount: 500, tier: 'big' });
        openDrawer(false);
      });

      document.getElementById('btnTestGuardianGoat').addEventListener('click', function () {
        var target = pickOrCreateTestVillager();
        var gId = state.giftRules.guardianGoatGiftId || 'coin';
        if (gId !== 'coin') {
          var preset = getGiftPresetById(gId);
          handleViewerGift({ uniqueId: target.uid, nickname: target.name, giftName: preset.label, diamondCount: preset.coin });
        } else {
          var coinVal = Math.max(1, Number(state.giftRules.guardianGoatCoin) || 10);
          handleViewerGift({ uniqueId: target.uid, nickname: target.name, giftName: 'Gift ' + coinVal + ' Koin', diamondCount: coinVal });
        }
        openDrawer(false);
      });

      document.getElementById('btnTestGuardianCow').addEventListener('click', function () {
        var target = pickOrCreateTestVillager();
        var cId = state.giftRules.guardianCowGiftId || 'coin';
        if (cId !== 'coin') {
          var preset = getGiftPresetById(cId);
          handleViewerGift({ uniqueId: target.uid, nickname: target.name, giftName: preset.label, diamondCount: preset.coin });
        } else {
          var coinVal = Math.max(1, Number(state.giftRules.guardianCowCoin) || 30);
          handleViewerGift({ uniqueId: target.uid, nickname: target.name, giftName: 'Gift ' + coinVal + ' Koin', diamondCount: coinVal });
        }
        openDrawer(false);
      });

      document.getElementById('btnTestGuardianLion').addEventListener('click', function () {
        var target = pickOrCreateTestVillager();
        var lId = state.giftRules.guardianLionGiftId || 'coin';
        if (lId !== 'coin') {
          var preset = getGiftPresetById(lId);
          handleViewerGift({ uniqueId: target.uid, nickname: target.name, giftName: preset.label, diamondCount: preset.coin });
        } else {
          var coinVal = Math.max(1, Number(state.giftRules.guardianLionCoin) || 100);
          handleViewerGift({ uniqueId: target.uid, nickname: target.name, giftName: 'Gift ' + coinVal + ' Koin', diamondCount: coinVal });
        }
        openDrawer(false);
      });

      document.getElementById('btnTestRunaway').addEventListener('click', function () {
        spawnRunawayAnimal('', Date.now(), true);
        openDrawer(false);
      });

      document.getElementById('btnTestHorror').addEventListener('click', function () {
        state.horrorNightEnabled = true;
        var chkH = document.getElementById('chkHorrorNight');
        if (chkH) chkH.checked = true;
        applyTimeMode('night');
        spawnKuntilanak(Date.now(), true);
        showVillageBanner(
          '👻 Hantu Kuntilanak muncul (' + state.kuntilanaks.length + ' aktif)! Tap-Tap / Gift buat lawan!',
          { priority: true, speech: 'Seram! Hantu Kuntilanak muncul di desa! Tap tap atau kirim gift untuk melawannya!' }
        );
        openDrawer(false);
      });

      document.getElementById('btnTestMusholla').addEventListener('click', function () {
        var target = pickOrCreateTestVillager();
        handleViewerChat({ uniqueId: target.uid, nickname: target.name, comment: 'Musholla' });
        openDrawer(false);
      });

      document.getElementById('btnTestBecak').addEventListener('click', function () {
        var driver = pickOrCreateTestVillager();
        var pax = findAvailableBecakPassenger(driver);
        pairBecakRide(driver, pax, null);
        showCloudBubble(driver, pax ? ('Ayo ' + pax.name + ' naik becak! 🛺') : 'Narik becak keliling desa! 🛺', 5500);
        openDrawer(false);
      });

      document.getElementById('btnTestMotor').addEventListener('click', function () {
        var target = pickOrCreateTestVillager();
        handleViewerChat({ uniqueId: target.uid, nickname: target.name, comment: 'Keliling desa naik motor matic! 🛵' });
        openDrawer(false);
      });

      document.getElementById('btnTestBoat').addEventListener('click', function () {
        var target = pickOrCreateTestVillager();
        detachFromBoat(target);
        detachBecakPair(target);
        target.x = DERMAGA_X;
        target.y = 294;
        target.currentNode = 'river_dermaga';
        target.path = [];
        target.state = 'idle';
        target.onBike = false;
        target.vehicleType = '';
        target.activity = ACTIVITIES[15];
        target.targetActivity = ACTIVITIES[15];
        target.idleUntilMs = Date.now() + 14000;
        if (state.boat.phase === 'docked') state.boat.waitUntilMs = Date.now() + 1200;
        showCloudBubble(target, 'Siap naik kapal di Dermaga Sungai! ⛵', 4500);
        openDrawer(false);
      });

      document.getElementById('btnTestBike').addEventListener('click', function () {
        var target = pickOrCreateTestVillager();
        handleViewerChat({ uniqueId: target.uid, nickname: target.name, comment: 'Gowes naik sepeda keliling desa! 🚲' });
        openDrawer(false);
      });

      document.getElementById('btnTestFishing').addEventListener('click', function () {
        startFishingCompetition(Date.now());
        openDrawer(false);
      });

      document.getElementById('btnResetVillage').addEventListener('click', function () {
        state.villagers = [];
        state.kuntilanaks = [];
        state.runaways = [];
        state.graves = [];
        state.projectiles = [];
        state.rockets = [];
        state.lightnings = [];
        state.explosions = [];
        state.damageTexts = [];
        state.skyFlashAlpha = 0;
        state.shakeMag = 0;
        state.boat.passengers = [];
        state.boat.phase = 'docked';
        state.boat.x = DERMAGA_X;
        state.particles = [];
        state.dustPuffs = [];
        state.fireworks = [];
        state.rainDrops = [];
        state.fallingCoins = [];
        state.likeProgress = 0;
        state.desaLevel = 1;
        state.missionIdx = 0;
        state.missionProgress = 0;
        state.kadesUid = '';
        state.kadesName = '';
        state.ketuaRtUid = '';
        state.fishingComp.active = false;
        state.emergency.active = false;
        state.hasLiveViewer = false;
        updateHudCount();
        updateInteractiveHud(Date.now(), true);
        showVillageBanner('🧹 Desa berhasil dibersihkan', { silent: true });
      });

      // ---- PERSISTENT SETTINGS SAVE & LOAD (localStorage) ----
      var SETTINGS_STORAGE_KEY = 'simulasi_desa_settings_v1';

      function syncAllSettingsToUI() {
        var setVal = function (id, val) { var el = document.getElementById(id); if (el) el.value = String(val); };
        var setChk = function (id, val) { var el = document.getElementById(id); if (el) el.checked = !!val; };
        var setTxt = function (id, txt) { var el = document.getElementById(id); if (el) el.textContent = txt; };

        setVal('selGameMode', state.gameMode);
        setChk('chkLikeFollowTrigger', state.likeFollowEnabled);
        setChk('chkGiftSpecial', state.giftSpecialEnabled);
        setChk('chkHorrorNight', state.horrorNightEnabled);
        setChk('chkShowMissionBar', state.showMissionBar);
        setChk('chkShowLeaderboard', state.showLeaderboard);
        setChk('chkCombatEnabled', state.combatEnabled);

        Object.keys(STEPPER_CONFIGS).forEach(function (key) {
          var cfg = STEPPER_CONFIGS[key];
          setTxt(cfg.lblId, cfg.fmt(cfg.get()));
        });

        applyTimeMode(state.timeMode);
        setChk('chkShowLabels', state.showLabels);
        setChk('chkDemoVillagers', state.demoEnabled);
        setChk('chkLiveLiteMode', state.liveLiteMode);

        syncGiftRuleUI();
      }

      function saveDesaSettings() {
        var roomEl = document.getElementById('inpRoom');
        var payload = {
          room: roomEl ? String(roomEl.value || '').trim() : '',
          gameMode: state.gameMode,
          likeFollowEnabled: !!state.likeFollowEnabled,
          giftSpecialEnabled: !!state.giftSpecialEnabled,
          horrorNightEnabled: !!state.horrorNightEnabled,
          showMissionBar: !!state.showMissionBar,
          showLeaderboard: !!state.showLeaderboard,
          likeGoal: Number(state.likeGoal) || 100,
          combatEnabled: !!state.combatEnabled,
          mushollaShelterSec: Number(state.mushollaShelterSec) || 10,
          combatRules: {
            startPoints: Number(state.combatRules.startPoints) || 100,
            maxGhosts: Number(state.combatRules.maxGhosts) || 2,
            maxRunaways: Number(state.combatRules.maxRunaways) || 2,
            tapDmg: Number(state.combatRules.tapDmg) || 12
          },
          giftRules: {
            shootGiftId: state.giftRules.shootGiftId || 'mawar',
            shootDmg: Number(state.giftRules.shootDmg) || 28,
            shootShots: Math.max(1, Number(state.giftRules.shootShots) || 5),
            rocketGiftId: state.giftRules.rocketGiftId || 'fingerheart',
            rocketDmg: Number(state.giftRules.rocketDmg) || 55,
            rocketCount: Math.max(1, Number(state.giftRules.rocketCount) || 2),
            lightningGiftId: state.giftRules.lightningGiftId || 'donat',
            lightningDmg: Number(state.giftRules.lightningDmg) || 85,
            lightningCount: Math.max(1, Number(state.giftRules.lightningCount) || 2),
            guardianGiftEnabled: !!state.giftRules.guardianGiftEnabled,
            guardianProtectMode: (state.giftRules.guardianProtectMode === 'owner') ? 'owner' : 'all',
            guardianGoatCoin: Math.max(1, Number(state.giftRules.guardianGoatCoin) || 10),
            guardianGoatGiftId: state.giftRules.guardianGoatGiftId || 'coin',
            guardianCowCoin: Math.max(1, Number(state.giftRules.guardianCowCoin) || 30),
            guardianCowGiftId: state.giftRules.guardianCowGiftId || 'coin',
            guardianLionCoin: Math.max(1, Number(state.giftRules.guardianLionCoin) || 100),
            guardianLionGiftId: state.giftRules.guardianLionGiftId || 'coin'
          },
          timeMode: state.timeMode || 'morning',
          showLabels: !!state.showLabels,
          demoEnabled: !!state.demoEnabled,
          liveLiteMode: !!state.liveLiteMode,
          maxVillagers: Number(state.maxVillagers) || 35,
          charScale: Number(state.charScale) || 1.0,
          cowScale: Number(state.cowScale) || 1.0,
          goatScale: Number(state.goatScale) || 1.0,
          lionScale: Number(state.lionScale) || 1.0,
          bubbleSec: Number(state.bubbleSec) || 7,
          savedAt: Date.now()
        };
        try {
          window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
          return true;
        } catch (err) {
          return false;
        }
      }

      function loadDesaSettings() {
        try {
          var raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
          if (!raw) { syncAllSettingsToUI(); return false; }
          var d = JSON.parse(raw);
          if (!d || typeof d !== 'object') { syncAllSettingsToUI(); return false; }

          if (typeof d.room === 'string' && d.room.trim()) {
            var roomEl = document.getElementById('inpRoom');
            if (roomEl && !roomEl.value) roomEl.value = d.room.trim();
          }
          if (typeof d.gameMode === 'string') state.gameMode = d.gameMode;
          if (typeof d.likeFollowEnabled === 'boolean') state.likeFollowEnabled = d.likeFollowEnabled;
          if (typeof d.giftSpecialEnabled === 'boolean') state.giftSpecialEnabled = d.giftSpecialEnabled;
          if (typeof d.horrorNightEnabled === 'boolean') state.horrorNightEnabled = d.horrorNightEnabled;
          if (typeof d.showMissionBar === 'boolean') state.showMissionBar = d.showMissionBar;
          if (typeof d.showLeaderboard === 'boolean') state.showLeaderboard = d.showLeaderboard;
          if (typeof d.likeGoal === 'number' && isFinite(d.likeGoal)) state.likeGoal = d.likeGoal;
          if (typeof d.combatEnabled === 'boolean') state.combatEnabled = d.combatEnabled;
          if (typeof d.mushollaShelterSec === 'number' && isFinite(d.mushollaShelterSec)) state.mushollaShelterSec = d.mushollaShelterSec;

          if (d.combatRules && typeof d.combatRules === 'object') {
            if (typeof d.combatRules.startPoints === 'number') state.combatRules.startPoints = d.combatRules.startPoints;
            if (typeof d.combatRules.maxGhosts === 'number') state.combatRules.maxGhosts = d.combatRules.maxGhosts;
            if (typeof d.combatRules.maxRunaways === 'number') state.combatRules.maxRunaways = d.combatRules.maxRunaways;
            if (typeof d.combatRules.tapDmg === 'number') state.combatRules.tapDmg = d.combatRules.tapDmg;
          }
          if (d.giftRules && typeof d.giftRules === 'object') {
            if (typeof d.giftRules.shootGiftId === 'string') state.giftRules.shootGiftId = d.giftRules.shootGiftId;
            if (typeof d.giftRules.shootDmg === 'number') state.giftRules.shootDmg = d.giftRules.shootDmg;
            if (typeof d.giftRules.shootShots === 'number') state.giftRules.shootShots = Math.max(1, d.giftRules.shootShots);
            if (typeof d.giftRules.rocketGiftId === 'string') state.giftRules.rocketGiftId = d.giftRules.rocketGiftId;
            if (typeof d.giftRules.rocketDmg === 'number') state.giftRules.rocketDmg = d.giftRules.rocketDmg;
            if (typeof d.giftRules.rocketCount === 'number') state.giftRules.rocketCount = Math.max(1, d.giftRules.rocketCount);
            if (typeof d.giftRules.lightningGiftId === 'string') state.giftRules.lightningGiftId = d.giftRules.lightningGiftId;
            if (typeof d.giftRules.lightningDmg === 'number') state.giftRules.lightningDmg = d.giftRules.lightningDmg;
            if (typeof d.giftRules.lightningCount === 'number') state.giftRules.lightningCount = Math.max(1, d.giftRules.lightningCount);
            if (typeof d.giftRules.guardianGiftEnabled === 'boolean') state.giftRules.guardianGiftEnabled = d.giftRules.guardianGiftEnabled;
            if (d.giftRules.guardianProtectMode === 'owner' || d.giftRules.guardianProtectMode === 'all') {
              state.giftRules.guardianProtectMode = d.giftRules.guardianProtectMode;
            }
            if (typeof d.giftRules.guardianGoatCoin === 'number' && isFinite(d.giftRules.guardianGoatCoin)) state.giftRules.guardianGoatCoin = Math.max(1, Math.round(d.giftRules.guardianGoatCoin));
            if (typeof d.giftRules.guardianGoatGiftId === 'string') state.giftRules.guardianGoatGiftId = d.giftRules.guardianGoatGiftId;
            if (typeof d.giftRules.guardianCowCoin === 'number' && isFinite(d.giftRules.guardianCowCoin)) state.giftRules.guardianCowCoin = Math.max(1, Math.round(d.giftRules.guardianCowCoin));
            if (typeof d.giftRules.guardianCowGiftId === 'string') state.giftRules.guardianCowGiftId = d.giftRules.guardianCowGiftId;
            if (typeof d.giftRules.guardianLionCoin === 'number' && isFinite(d.giftRules.guardianLionCoin)) state.giftRules.guardianLionCoin = Math.max(1, Math.round(d.giftRules.guardianLionCoin));
            if (typeof d.giftRules.guardianLionGiftId === 'string') state.giftRules.guardianLionGiftId = d.giftRules.guardianLionGiftId;
          }

          if (typeof d.timeMode === 'string') state.timeMode = d.timeMode;
          if (typeof d.showLabels === 'boolean') state.showLabels = d.showLabels;
          if (typeof d.demoEnabled === 'boolean') state.demoEnabled = d.demoEnabled;
          if (typeof d.liveLiteMode === 'boolean') state.liveLiteMode = d.liveLiteMode;
          if (typeof d.maxVillagers === 'number' && isFinite(d.maxVillagers)) state.maxVillagers = d.maxVillagers;
          if (typeof d.charScale === 'number' && isFinite(d.charScale)) state.charScale = d.charScale;
          if (typeof d.cowScale === 'number' && isFinite(d.cowScale)) state.cowScale = Math.max(0.5, Math.min(2.0, d.cowScale));
          if (typeof d.goatScale === 'number' && isFinite(d.goatScale)) state.goatScale = Math.max(0.5, Math.min(2.0, d.goatScale));
          if (typeof d.lionScale === 'number' && isFinite(d.lionScale)) state.lionScale = Math.max(0.5, Math.min(2.0, d.lionScale));
          if (typeof d.bubbleSec === 'number' && isFinite(d.bubbleSec)) state.bubbleSec = d.bubbleSec;

          terrainCacheKey = '';
          resizeCanvas();
          syncAllSettingsToUI();
          var stEl = document.getElementById('saveStatusText');
          if (stEl) stEl.textContent = '✅ Pengaturan tersimpan otomatis dimuat';
          return true;
        } catch (err) {
          syncAllSettingsToUI();
          return false;
        }
      }

      var saveBtnEl = document.getElementById('btnSaveSettings');
      if (saveBtnEl) {
        saveBtnEl.addEventListener('click', function () {
          var ok = saveDesaSettings();
          var stEl = document.getElementById('saveStatusText');
          if (ok) {
            saveBtnEl.textContent = '✅ Pengaturan Tersimpan!';
            if (stEl) stEl.textContent = '✅ Tersimpan permanen — tidak perlu atur ulang lain waktu!';
            showVillageBanner('💾 Pengaturan Simulasi Desa berhasil disimpan!', { silent: true });
            setTimeout(function () {
              saveBtnEl.textContent = '💾 Simpan Pengaturan';
            }, 2200);
          } else {
            if (stEl) stEl.textContent = '⚠️ Penyimpanan tidak tersedia di browser ini';
            showVillageBanner('⚠️ Gagal menyimpan pengaturan', { silent: true });
          }
        });
      }

      // Boot sequence
      window.addEventListener('resize', resizeCanvas);
      resizeCanvas();
      loadDesaSettings();
      if (state.demoEnabled) {
        seedDemoVillagers();
      }
      updateInteractiveHud(Date.now(), true);

      var initialRoom = getQueryParam('room');
      if (initialRoom) {
        document.getElementById('inpRoom').value = initialRoom;
        connectSocket(initialRoom, 0);
      }

      requestAnimationFrame(renderScene);
    })();

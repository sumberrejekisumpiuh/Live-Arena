(function () {
      'use strict';

      /* =====================================================================
         1. CONFIG & PERSISTENCE (ANDROID SHAREDPREFERENCES + LOCALSTORAGE)
         ===================================================================== */
      const STORAGE_KEY_V2 = 'stringart_live_settings_v2';
      const STORAGE_KEY_V1 = 'stringart_live_settings_v1';
      const urlParams = new URLSearchParams(window.location.search);
      const SERVER_HOST = (urlParams.get('server') || atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=')).replace(/\/+$/, '');
      let currentRoom = (urlParams.get('room') || '').replace(/^@/, '').trim();

      function createDefaultRules() {
        return [
          {
            id: 'rule_gift_color_large',
            enabled: true,
            triggerType: 'gift',
            giftName: 'Doughnut, Hat and Mustache, Perfume, Rosa, Heart Me, Galaxy',
            minCoins: 30,
            minLikes: 1,
            chatKeyword: '',
            lines: 3500,
            pinCount: 200,
            colorStyle: 'color',
            canvasSize: 'large'
          },
          {
            id: 'rule_gift_mono_large',
            enabled: true,
            triggerType: 'gift',
            giftName: '',
            minCoins: 1,
            minLikes: 1,
            chatKeyword: '',
            lines: 2000,
            pinCount: 200,
            colorStyle: 'mono',
            canvasSize: 'large'
          },
          {
            id: 'rule_chat_request_mono',
            enabled: true,
            triggerType: 'chat',
            giftName: '',
            minCoins: 1,
            minLikes: 1,
            chatKeyword: 'hadir, ikutan, mau, antre, string, foto',
            lines: 1800,
            pinCount: 120,
            colorStyle: 'mono',
            canvasSize: 'small'
          },
          {
            id: 'rule_join_mono_small',
            enabled: true,
            triggerType: 'join',
            giftName: '',
            minCoins: 1,
            minLikes: 1,
            chatKeyword: '',
            lines: 1800,
            pinCount: 120,
            colorStyle: 'mono',
            canvasSize: 'small'
          }
        ];
      }

      const STORAGE_KEY_QUIZ_BANK = 'stringart_quiz_bank_v1';
      const STORAGE_KEY_QUIZ_SCORES = 'stringart_quiz_scores_v1';

      const DEFAULT_CONFIG = {
        colorMode: 'cmyk', // 'cmyk' or 'cmy'
        pinCount: 200,
        smallPinCount: 120,
        lineWeight: 12,
        linesPerFrame: 80,
        queueDelaySec: 0,
        showcaseSec: 3,
        showHandAnim: true,
        speedBoostV3: true,
        chatRequestV4: true,
        hostTtsEnabled: true,
        hostTtsQueueCallouts: true,
        hostTtsColorUpsell: true,
        priorityVip: true,
        transparentBg: false,
        showChannelFilter: true,
        soundEnabled: true,
        loopReplay: false,
        savedRoom: '',
        // Mode Tebak Gambar String Art defaults
        quizModeEnabled: false,
        quizLines: 5000,
        quizPins: 200,
        quizSpeed: 10,
        quizDurationSec: 45,
        quizMaxPoints: 1000,
        quizMinPoints: 100,
        quizRevealSec: 12,
        quizFullColor: true,
        quizAutoNext: true,
        quizShuffle: false,
        quizRewardLabel: 'gambar String Art Full Color ukuran besar dari foto profil kamu',
        triggerRules: createDefaultRules()
      };

      const config = {
        ...DEFAULT_CONFIG,
        triggerRules: createDefaultRules()
      };

      let quizItems = [];
      let quizLeaderboard = {}; // uid -> { uid, username, avatarUrl, points, wins }
      let quizRoundNumber = 0;
      let quizCursorIndex = -1;
      let quizRoundStartPerfMs = 0;
      let quizLastFramePerfMs = 0;
      let quizWeaveAccumulator = 0;
      let quizLastHudTickMs = 0;
      let quizRevealUntilMs = 0;
      let quizRoundWinners = []; // [{ uid, username, answerTimeSec, progressPct, points, rank }]
      let quizMidSpoken = false;
      let quizTwistSpoken = false;
      let quizCountdownSpoken = false;
      let quizLastWrongGuess = '';
      let quizRecentGuesses = [];
      let editingQuizItemId = null;
      let draftQuizPhotoDataUrl = '';

      function getDefaultPinForSize(canvasSize) {
        return canvasSize === 'small'
          ? Math.max(40, Math.min(360, parseInt(config.smallPinCount, 10) || 120))
          : Math.max(40, Math.min(360, parseInt(config.pinCount, 10) || 200));
      }

      function sanitizeRule(raw, fallbackIdx) {
        const validTypes = ['join', 'follow', 'gift', 'share', 'like', 'chat'];
        const triggerType = validTypes.includes(raw && raw.triggerType) ? raw.triggerType : 'gift';
        const linesVal = Math.max(400, Math.min(8000, parseInt(raw && raw.lines, 10) || 2000));
        const canvasSize = (raw && raw.canvasSize === 'small') ? 'small' : 'large';
        const fallbackPin = getDefaultPinForSize(canvasSize);
        const pinCountVal = Math.max(40, Math.min(360, parseInt(raw && raw.pinCount, 10) || fallbackPin));
        return {
          id: String((raw && raw.id) || `rule_${Date.now()}_${fallbackIdx || 0}`),
          enabled: raw && typeof raw.enabled === 'boolean' ? raw.enabled : true,
          triggerType,
          giftName: String((raw && raw.giftName) || '').trim(),
          minCoins: Math.max(1, parseInt(raw && raw.minCoins, 10) || 1),
          minLikes: Math.max(1, parseInt(raw && raw.minLikes, 10) || 10),
          chatKeyword: String((raw && raw.chatKeyword) || '').trim(),
          lines: linesVal,
          pinCount: pinCountVal,
          colorStyle: (raw && raw.colorStyle === 'color') ? 'color' : 'mono',
          canvasSize
        };
      }

      function safeReadStorage(key) {
        // 1. Primary durable native Android SharedPreferences bridge
        try {
          if (window.AndroidGameSettings && typeof window.AndroidGameSettings.loadSettings === 'function') {
            const nativeVal = window.AndroidGameSettings.loadSettings(key);
            if (nativeVal && String(nativeVal).trim().length > 0) {
              return String(nativeVal);
            }
          }
        } catch (e) {}
        // 2. Fallback / Browser localStorage
        try {
          return window.localStorage ? window.localStorage.getItem(key) : null;
        } catch (e) {
          return null;
        }
      }

      function safeWriteStorage(key, val) {
        let savedNative = false;
        try {
          if (window.AndroidGameSettings && typeof window.AndroidGameSettings.saveSettings === 'function') {
            savedNative = !!window.AndroidGameSettings.saveSettings(key, val);
          }
        } catch (e) {}
        try {
          if (window.localStorage) window.localStorage.setItem(key, val);
        } catch (e) {}
        return savedNative;
      }

      function loadSettings() {
        try {
          const rawV2 = safeReadStorage(STORAGE_KEY_V2);
          if (rawV2) {
            const parsed = JSON.parse(rawV2);
            Object.assign(config, DEFAULT_CONFIG, parsed);
            // One-time upgrade for untouched legacy default speed (24 -> 80) so 5000+ lines weave much faster
            if (!parsed.speedBoostV3 && (parseInt(config.linesPerFrame, 10) || 24) <= 24) {
              config.linesPerFrame = 80;
              config.speedBoostV3 = true;
            }
            if (typeof parsed.showHandAnim !== 'boolean') {
              config.showHandAnim = true;
            }
            if (typeof parsed.hostTtsEnabled !== 'boolean') {
              config.hostTtsEnabled = true;
            }
            if (typeof parsed.hostTtsQueueCallouts !== 'boolean') {
              config.hostTtsQueueCallouts = true;
            }
            if (typeof parsed.hostTtsColorUpsell !== 'boolean') {
              config.hostTtsColorUpsell = true;
            }
            if (Array.isArray(parsed.triggerRules)) {
              config.triggerRules = parsed.triggerRules.map((r, i) => sanitizeRule(r, i));
            } else {
              config.triggerRules = createDefaultRules();
            }
            // One-time non-destructive addition of the interactive comment queue rule for existing saved setups
            if (!parsed.chatRequestV4) {
              const hasChatRule = config.triggerRules.some((r) => r.triggerType === 'chat');
              if (!hasChatRule) {
                config.triggerRules.push(sanitizeRule({
                  id: 'rule_chat_request_mono',
                  enabled: true,
                  triggerType: 'chat',
                  giftName: '',
                  minCoins: 1,
                  minLikes: 1,
                  chatKeyword: 'hadir, ikutan, mau, antre, string, foto',
                  lines: 1800,
                  pinCount: 120,
                  colorStyle: 'mono',
                  canvasSize: 'small'
                }, config.triggerRules.length));
              }
              config.chatRequestV4 = true;
            }
            if (!currentRoom && config.savedRoom) {
              currentRoom = String(config.savedRoom).replace(/^@/, '').trim();
            }
            return;
          }

          // Smooth one-time migration from v1 settings if present
          const rawV1 = safeReadStorage(STORAGE_KEY_V1);
          if (rawV1) {
            const v1 = JSON.parse(rawV1);
            config.colorMode = v1.colorMode === 'cmy' ? 'cmy' : 'cmyk';
            config.pinCount = parseInt(v1.pinCount, 10) || 200;
            config.lineWeight = parseInt(v1.lineWeight, 10) || 12;
            config.linesPerFrame = parseInt(v1.linesPerFrame, 10) || 24;
            config.showcaseSec = parseInt(v1.showcaseSec, 10) || 6;
            config.priorityVip = typeof v1.priorityVip === 'boolean' ? v1.priorityVip : true;
            config.transparentBg = !!v1.transparentBg;
            config.showChannelFilter = typeof v1.showChannelFilter === 'boolean' ? v1.showChannelFilter : true;
            config.soundEnabled = typeof v1.soundEnabled === 'boolean' ? v1.soundEnabled : true;
            const migrated = createDefaultRules();
            migrated[0].enabled = typeof v1.colorEnabled === 'boolean' ? v1.colorEnabled : true;
            migrated[0].giftName = String(v1.colorGifts || migrated[0].giftName);
            migrated[0].minCoins = Math.max(1, parseInt(v1.colorMinCoins, 10) || 30);
            migrated[0].lines = Math.max(400, Math.min(8000, parseInt(v1.colorLines, 10) || 2800));
            migrated[1].enabled = typeof v1.monoEnabled === 'boolean' ? v1.monoEnabled : true;
            migrated[1].giftName = String(v1.monoGifts || '');
            migrated[1].minCoins = Math.max(1, parseInt(v1.monoMinCoins, 10) || 1);
            migrated[1].lines = Math.max(400, Math.min(8000, parseInt(v1.monoLines, 10) || 1800));
            config.triggerRules = migrated;
            safeWriteStorage(STORAGE_KEY_V2, JSON.stringify(config));
          }
        } catch (e) {}
      }

      function saveSettings(showFeedback, customToastMsg) {
        config.savedRoom = currentRoom || config.savedRoom || '';
        config.loopReplay = !!loopReplay;
        safeWriteStorage(STORAGE_KEY_V2, JSON.stringify(config));
        applyVisualConfig();
        updateTriggerLegend();
        if (showFeedback) {
          showToast(customToastMsg || '💾 Pengaturan & aturan trigger tersimpan permanen!');
        }
      }

      /* =====================================================================
         2. DOM REFERENCES
         ===================================================================== */
      const stageRoot = document.getElementById('stageRoot');
      const connDot = document.getElementById('connDot');
      const roomLabel = document.getElementById('roomLabel');
      const queueBadge = document.getElementById('queueBadge');
      const donorBanner = document.getElementById('donorBanner');
      const donorAvatar = document.getElementById('donorAvatar');
      const donorName = document.getElementById('donorName');
      const donorGift = document.getElementById('donorGift');
      const modeBadge = document.getElementById('modeBadge');
      const boardShell = document.getElementById('boardShell');
      const canvas = document.getElementById('stringArtCanvas');
      const ctx = canvas.getContext('2d');
      const handOverlayCanvas = document.getElementById('handOverlayCanvas');
      const handCtx = handOverlayCanvas.getContext('2d');
      const idleCta = document.getElementById('idleCta');
      const idleRulesList = document.getElementById('idleRulesList');
      const refPreviewChip = document.getElementById('refPreviewChip');
      const refPreviewImg = document.getElementById('refPreviewImg');
      const channelBar = document.getElementById('channelBar');
      const statusText = document.getElementById('statusText');
      const lineCounter = document.getElementById('lineCounter');
      const progressFill = document.getElementById('progressFill');
      const btnPlayReplay = document.getElementById('btnPlayReplay');
      const replayScrubber = document.getElementById('replayScrubber');
      const btnLoopReplay = document.getElementById('btnLoopReplay');
      const triggerLegend = document.getElementById('triggerLegend');
      const galleryRow = document.getElementById('galleryRow');
      const toastEl = document.getElementById('toast');
      const settingsModal = document.getElementById('settingsModal');
      const quizHudBar = document.getElementById('quizHudBar');
      const quizRoundTag = document.getElementById('quizRoundTag');
      const quizHintTag = document.getElementById('quizHintTag');
      const quizTimerVal = document.getElementById('quizTimerVal');
      const quizLivePtsVal = document.getElementById('quizLivePtsVal');
      const quizHitStrip = document.getElementById('quizHitStrip');
      const quizRevealOverlay = document.getElementById('quizRevealOverlay');
      const quizRevealPhoto = document.getElementById('quizRevealPhoto');
      const quizRevealAnswer = document.getElementById('quizRevealAnswer');
      const quizRevealWinners = document.getElementById('quizRevealWinners');
      const quizRevealCountdown = document.getElementById('quizRevealCountdown');
      const quizLeaderboardBar = document.getElementById('quizLeaderboardBar');

      const QUIZ_MYSTERY_SVG = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
        '<defs><linearGradient id="qg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#6366f1"/></linearGradient></defs>' +
        '<rect width="120" height="120" rx="60" fill="url(#qg)"/>' +
        '<text x="60" y="80" text-anchor="middle" font-size="68" font-weight="900" fill="#ffffff" font-family="sans-serif">?</text></svg>'
      );

      const DEFAULT_AVATAR_SVG = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
        '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0ea5e9"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs>' +
        '<rect width="120" height="120" fill="url(#g)"/>' +
        '<circle cx="60" cy="44" r="22" fill="#f8fafc"/>' +
        '<path d="M22 108c4-24 22-36 38-36s34 12 38 36z" fill="#f8fafc"/></svg>'
      );
      donorAvatar.src = DEFAULT_AVATAR_SVG;

      let toastTimer = null;
      function showToast(msg) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
      }

      /* =====================================================================
         3. SUBTLE WEBAUDIO WEAVING & CELEBRATION SOUND
         ===================================================================== */
      let audioCtx = null;
      let lastTickAt = 0;

      function ensureAudio() {
        if (!config.soundEnabled) return null;
        try {
          if (!audioCtx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) audioCtx = new AC();
          }
          if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
          }
          return audioCtx;
        } catch (e) {
          return null;
        }
      }

      function playWeaveTick(isColor) {
        if (!config.soundEnabled) return;
        const now = performance.now();
        if (now - lastTickAt < 95) return;
        lastTickAt = now;
        const ac = ensureAudio();
        if (!ac) return;
        try {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          const baseFreq = isColor ? 560 + Math.random() * 260 : 380 + Math.random() * 140;
          osc.frequency.setValueAtTime(baseFreq, ac.currentTime);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, ac.currentTime + 0.035);
          gain.gain.setValueAtTime(0.024, ac.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.0008, ac.currentTime + 0.038);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start();
          osc.stop(ac.currentTime + 0.04);
        } catch (e) {}
      }

      function playCompleteChime(isColor) {
        if (!config.soundEnabled) return;
        const ac = ensureAudio();
        if (!ac) return;
        try {
          const notes = isColor ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
          notes.forEach((freq, idx) => {
            const t = ac.currentTime + idx * 0.09;
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.06, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.start(t);
            osc.stop(t + 0.34);
          });
        } catch (e) {}
      }

      /* =====================================================================
         3B. INTERACTIVE HOST TALKING (TTS) BRIDGE FOR STRING ART
         ===================================================================== */
      const HOST_OPENING_PARTS = [
        'Halo semuanya, stop scroll dulu sebentar!',
        'Selamat datang di live String Art interaktif, tempat kamu ikut main langsung.',
        'Buat yang baru gabung, String Art itu seni menyusun gambar dari lilitan benang di antara titik-titik paku.',
        'Kabar baik buat yang baru masuk, ada bonus bikin String Art dari foto profil kamu.',
        'Kalau mau hasil String Art versi warna, tinggal kasih support buat Host dulu ya.',
        'Yuk absen di kolom komentar, siapa yang siap cobain?'
      ];

      const HOST_RULES_PARTS = [
        'Cara ikutannya gampang, cukup aktif komen dan tunggu giliran antrean kamu dipanggil.',
        'Ingat ya, bonus bikin String Art dari foto profil ini khusus buat yang baru gabung.',
        'Kalau pengen hasil foto profilnya dibikin versi warna, kasih support ke Host dulu ya.',
        'Sambil nunggu giliran, boleh banget bantu tebak arah gambar atau kasih saran warna.',
        'Pastikan antre dengan sabar ya, karena setiap lilitan benang diproses satu per satu.'
      ];

      let midProgressSpokenForJob = false;

      function cleanSpokenName(raw) {
        const s = String(raw || '').replace(/^@+/, '').replace(/[_\.]+/g, ' ').replace(/\s+/g, ' ').trim();
        return s || 'sahabat baru';
      }

      function fallbackWebSpeakSequence(parts, interrupt) {
        try {
          if (!('speechSynthesis' in window) || !parts || !parts.length) return;
          if (interrupt) window.speechSynthesis.cancel();
          parts.forEach((line) => {
            const u = new SpeechSynthesisUtterance(line);
            u.lang = 'id-ID';
            u.rate = 1.02;
            window.speechSynthesis.speak(u);
          });
        } catch (e) {}
      }

      function isHostTtsBusy() {
        try {
          if (window.AndroidTts && typeof window.AndroidTts.isSpeaking === 'function') {
            return !!window.AndroidTts.isSpeaking();
          }
          if ('speechSynthesis' in window) {
            return !!window.speechSynthesis.speaking;
          }
        } catch (e) {}
        return false;
      }

      const QUIZ_HOST_OPENING_PARTS = [
        'Halo semuanya yang baru masuk! Stop scroll dulu sebentar!',
        'Lihat di depan aku ini ada papan paku dan benang, hari ini kita main game interaktif String Art!',
        'Serunya, kalian yang nentuin jalannya permainan di kolom komentar.',
        'Ada yang udah pernah lihat string art dibikin secara live kayak gini belum?',
        'Coba absen dulu di komen, dari kota mana aja nih?'
      ];

      function buildQuizHostRulesParts() {
        const reward = String(config.quizRewardLabel || '').trim() || 'gambar String Art Full Color ukuran besar dari foto profil kamu';
        return [
          'Gampang banget cara mainnya!',
          'Di papan ini bakal aku tarik benang dari paku ke paku sampai pelan-pelan kebentuk sebuah gambar atau tulisan.',
          'Nah, tugas kalian, tebak gambarnya apa sebelum benangnya selesai!',
          `Siapa yang tebakannya paling cepat dan pas bakal dapat poin tertinggi, dan bagi yang mengumpulkan poin terbanyak bakal dibuatkan ${reward}!`
        ];
      }

      function syncHostQuizModeToNative() {
        try {
          if (window.AndroidTts && typeof window.AndroidTts.setStringArtQuizMode === 'function') {
            window.AndroidTts.setStringArtQuizMode(!!config.quizModeEnabled, String(config.quizRewardLabel || ''));
          }
        } catch (e) {}
      }

      function speakHostOpeningScript() {
        syncHostQuizModeToNative();
        try {
          if (window.AndroidTts && typeof window.AndroidTts.speakStringArtOpening === 'function') {
            window.AndroidTts.speakStringArtOpening();
            return;
          }
          if (window.AndroidTts && typeof window.AndroidTts.speakSequence === 'function') {
            const parts = config.quizModeEnabled ? QUIZ_HOST_OPENING_PARTS : HOST_OPENING_PARTS;
            window.AndroidTts.speakSequence(JSON.stringify(parts), 400, true);
            return;
          }
        } catch (e) {}
        fallbackWebSpeakSequence(config.quizModeEnabled ? QUIZ_HOST_OPENING_PARTS : HOST_OPENING_PARTS, true);
      }

      function speakHostRulesScript() {
        syncHostQuizModeToNative();
        try {
          if (window.AndroidTts && typeof window.AndroidTts.speakStringArtRules === 'function') {
            window.AndroidTts.speakStringArtRules();
            return;
          }
          if (window.AndroidTts && typeof window.AndroidTts.speakSequence === 'function') {
            const parts = config.quizModeEnabled ? buildQuizHostRulesParts() : HOST_RULES_PARTS;
            window.AndroidTts.speakSequence(JSON.stringify(parts), 400, true);
            return;
          }
        } catch (e) {}
        fallbackWebSpeakSequence(config.quizModeEnabled ? buildQuizHostRulesParts() : HOST_RULES_PARTS, true);
      }

      function stopHostTts() {
        try {
          if (window.AndroidTts && typeof window.AndroidTts.stop === 'function') {
            window.AndroidTts.stop();
          }
        } catch (e) {}
        try {
          if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        } catch (e) {}
      }

      window.stopAllTts = stopHostTts;

      function notifyHostStringArtLifecycle(eventType, job) {
        const hasNext = jobQueue.length > 0;
        const uname = job ? String(job.username || '') : '';
        const isColor = !!(job && job.isFullColor);
        const includeUpsell = !!config.hostTtsColorUpsell;

        if (eventType === 'idle') {
          try {
            if (window.AndroidTts && typeof window.AndroidTts.onStringArtLifecycle === 'function') {
              window.AndroidTts.onStringArtLifecycle('idle', '', false, false, false);
            }
          } catch (e) {}
          return;
        }

        if (!config.hostTtsEnabled || !config.hostTtsQueueCallouts) return;

        try {
          if (window.AndroidTts && typeof window.AndroidTts.onStringArtLifecycle === 'function') {
            window.AndroidTts.onStringArtLifecycle(eventType, uname, isColor, hasNext, includeUpsell);
            return;
          }
        } catch (e) {}

        // Browser fallback when previewed outside Android WebView
        const nm = cleanSpokenName(uname);
        if (eventType === 'start') {
          const seq = [`Giliran berikutnya, foto profil milik ${nm}, siap-siap kita mulai ya!`];
          if (isColor) {
            seq.push(`Mantap! Terima kasih support-nya ${nm}, foto profil kamu kita buatkan versi warna spesial, perhatikan polanya ya.`);
          } else {
            seq.push(`Oke, foto profil ${nm} kita buatkan versi standar dulu, perhatikan polanya ya.`);
            if (includeUpsell) {
              seq.push(`Buat ${nm}, kalau mau langsung naik ke versi warna, tinggal kasih support ke Host.`);
            }
          }
          fallbackWebSpeakSequence(seq, false);
        } else if (eventType === 'progress' && !isHostTtsBusy()) {
          fallbackWebSpeakSequence([`Lilitan benang untuk foto profil ${nm} sedang berjalan, kelihatan nggak nih?`], false);
        } else if (eventType === 'complete') {
          const seq = [`Selesai! Ini hasil String Art dari foto profil ${nm}, gimana menurut kalian?`];
          if (hasNext) {
            seq.push('Keren ya hasilnya, sekarang kita lanjut ke antrean foto profil berikutnya!');
          }
          fallbackWebSpeakSequence(seq, false);
        }
      }

      function notifyHostQuizTts(eventType, primaryText, secondaryText, numA, numB) {
        if (!config.hostTtsEnabled) return;
        try {
          if (window.AndroidTts && typeof window.AndroidTts.onStringArtQuizEvent === 'function') {
            window.AndroidTts.onStringArtQuizEvent(
              String(eventType || ''),
              String(primaryText || ''),
              String(secondaryText || ''),
              Math.round(Number(numA) || 0),
              Math.round(Number(numB) || 0)
            );
            return;
          }
        } catch (e) {}

        // Browser preview fallback matching the 5-stage TikTok Live Host script
        if (eventType === 'quiz_start') {
          const parts = [`Oke, ronde ${numA}, kita mulai tarik benang pertama ya... sret, sret... Nah, mulai kelihatan nih lengkungannya.`];
          if (primaryText) parts.push(`Petunjuk kategori kali ini adalah ${primaryText}.`);
          parts.push('Menurut kalian, ini arahnya ke mana? Yuk langsung ketik tebakan kalian di kolom komentar!');
          fallbackWebSpeakSequence(parts, true);
        } else if (eventType === 'quiz_mid' && !isHostTtsBusy()) {
          const pair = String(secondaryText || '').split('|').map((s) => s.trim()).filter(Boolean);
          const parts = [];
          if (pair.length >= 2) {
            parts.push(`Ada yang bilang ${pair[0]}, ada yang bilang ${pair[1]}... hmm, belum tentu lho! Jangan terburu-buru!`);
          } else if (pair.length === 1) {
            parts.push(`Ada yang bilang ${pair[0]}... hmm, belum tentu lho! Jangan terburu-buru!`);
          }
          parts.push('Eh, bentar! Hayo gambar wajah siapa ini?');
          parts.push('Wah, makin terlihat jelas nih! Coba tebak sekarang, kira-kira tinggal berapa persen lagi biar kelihatan jelas? Ketik tebakan kalian di bawah!');
          fallbackWebSpeakSequence(parts, false);
        } else if (eventType === 'quiz_twist' && !isHostTtsBusy()) {
          const wrongLine = primaryText
            ? `Yang tadi nebak ${primaryText}, masih sempat ganti tebakan sebelum aku tutup lilitan terakhirnya!`
            : 'Yang tadi sempat ragu, masih sempat ganti tebakan sebelum aku tutup lilitan terakhirnya!';
          fallbackWebSpeakSequence([
            'Tunggu dulu... kayaknya tadi ada yang ketipu sama pola awalnya ya? Haha!',
            'Lihat deh pas benang lapis keduanya masuk, bentuk aslinya mulai nongol!',
            wrongLine
          ], false);
        } else if (eventType === 'quiz_countdown') {
          fallbackWebSpeakSequence(['Hitung mundur ya...', 'lima, empat, tiga, dua, satu...', 'tap! Selesai!'], true);
        } else if (eventType === 'quiz_hit' && !isHostTtsBusy()) {
          fallbackWebSpeakSequence([`Mantap! ${cleanSpokenName(primaryText)} sudah jawab benar dan dapat ${numA} poin!`], false);
        } else if (eventType === 'quiz_reveal') {
          const parts = [`Jreng-jreng! Hasilnya adalah ${primaryText}! Keren banget ya padahal cuma dari lilitan benang!`];
          if (secondaryText && numB > 0) {
            parts.push(`Selamat buat ${cleanSpokenName(secondaryText)} yang jawabannya paling pas dan tercepat, dapat ${numA} poin!`);
          }
          parts.push('Buat yang belum sempat nebak, tenang aja, kita lanjut ronde berikutnya!');
          parts.push('Ingat ya, pengumpul poin terbanyak bakal dibuatkan gambar String Art Full Color ukuran besar dari foto profilnya! Tap-tap layarnya dulu yuk biar makin rame!');
          fallbackWebSpeakSequence(parts, true);
        } else if (eventType === 'quiz_champion') {
          fallbackWebSpeakSequence([
            `Selamat untuk ${cleanSpokenName(primaryText)} sebagai pengumpul poin terbanyak dengan total ${numA} poin!`,
            `Sesuai janji, sekarang foto profil milik ${cleanSpokenName(primaryText)} kita buatkan gambar String Art Full Color ukuran besar! Perhatikan polanya ya!`
          ], true);
        }
      }

      /* =====================================================================
         4. STRING ART ENGINE (256x256 CIRCULAR SPACE FROM StringArtCanvas.tsx)
         ===================================================================== */
      const GRID_SIZE = 256;
      const MIN_PIN_DIST = 16;

      // Offscreen high-DPI thread buffer so 60 FPS weaving never redraws all previous lines
      const threadBuffer = document.createElement('canvas');
      const tbCtx = threadBuffer.getContext('2d');

      let canvasLogicalSize = 360;
      let canvasDpr = Math.min(1.5, window.devicePixelRatio || 1);

      let pins = [];
      let lineCachePinCount = -1;
      const chordTablesByPinCount = new Map(); // pinCount -> flat Array(pinCount * pinCount) of Int32Array chords
      let activeChordTable = null;

      // Active job & generation state
      let status = 'idle'; // 'idle' | 'loading' | 'generating' | 'paused_gen' | 'completed' | 'replaying' | 'paused_replay'
      let activeJob = null;
      let activeColorMode = 'black'; // 'black' | 'cmy' | 'cmyk'
      let activeCanvasSize = 'large'; // 'small' (50% Gift size) | 'large' (100% Gift size)
      let activeTargetLines = 2000;
      let activeLineWeight = 12;
      let activePreviewUrl = '';
      let colorChannelFilter = 'all'; // 'all' | 'cyan' | 'magenta' | 'yellow' | 'black'

      let lines = []; // Array of { from, to, color }
      let visibleLineLimit = -1; // -1 = render all lines; >= 0 = replay/scrub count
      let drawnLineCount = 0;
      let currentPinId = 0;
      let loopReplay = false;
      let boardSizeResizeTimer = null;
      let uiThrottleCounter = 0;

      // Per-channel error maps & state
      let channels = []; // [{ name, err: Float32Array, currentPin: number, recentStamp: Int32Array, stepSeq: number }]
      let channelCursor = 0;
      let queueNextAtMs = 0;
      let showcaseUntilMs = 0;

      // Realistic hand-holding-knitting-needle sprite cache & smooth animation state per color channel
      const handSpriteCache = {};
      const handAnimState = {};
      const HAND_COLOR_PALETTES = {
        black: {
          thread: '#0f172a',
          cuff: '#1e293b',
          cuffDark: '#0f172a',
          cuffTrim: '#fbbf24',
          bead: '#334155',
          beadHi: '#94a3b8'
        },
        cyan: {
          thread: '#06b6d4',
          cuff: '#0e7490',
          cuffDark: '#164e63',
          cuffTrim: '#67e8f9',
          bead: '#06b6d4',
          beadHi: '#cffafe'
        },
        magenta: {
          thread: '#ec4899',
          cuff: '#9d174d',
          cuffDark: '#701a45',
          cuffTrim: '#f9a8d4',
          bead: '#ec4899',
          beadHi: '#fce7f3'
        },
        yellow: {
          thread: '#eab308',
          cuff: '#a16207',
          cuffDark: '#713f12',
          cuffTrim: '#fef08a',
          bead: '#facc15',
          beadHi: '#fef9c3'
        }
      };

      function getHandNeedleSprite(colorName) {
        const key = HAND_COLOR_PALETTES[colorName] ? colorName : 'black';
        if (handSpriteCache[key]) return handSpriteCache[key];

        const pal = HAND_COLOR_PALETTES[key];
        const scale = 2; // Crisp 2x high-DPI sprite
        const sprW = 156;
        const sprH = 100;
        const off = document.createElement('canvas');
        off.width = sprW * scale;
        off.height = sprH * scale;
        const g = off.getContext('2d');
        g.scale(scale, scale);

        // Anchor point: needle tip is at (10, 50), pointing left (-X), hand extends right (+X)
        g.save();

        // 1. Soft drop shadow underneath hand & needle
        g.shadowColor = 'rgba(2, 6, 23, 0.34)';
        g.shadowBlur = 7;
        g.shadowOffsetX = 2;
        g.shadowOffsetY = 4;

        // 2. Trailing colored yarn ribbon emerging from needle eye (24, 50)
        g.save();
        g.beginPath();
        g.moveTo(24, 50);
        g.bezierCurveTo(32, 66, 56, 76, 86, 68);
        g.strokeStyle = pal.thread;
        g.lineWidth = 2.6;
        g.lineCap = 'round';
        g.stroke();
        g.restore();

        // 3. Back curled fingers (middle, ring, pinky) tucked behind the needle shaft
        const backFingerGrad = g.createLinearGradient(52, 48, 96, 82);
        backFingerGrad.addColorStop(0, '#eab28a');
        backFingerGrad.addColorStop(0.55, '#d49065');
        backFingerGrad.addColorStop(1, '#b67048');

        const drawCurledFinger = (cx, cy, rx, ry, rot) => {
          g.save();
          g.translate(cx, cy);
          g.rotate(rot);
          g.beginPath();
          g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          g.fillStyle = backFingerGrad;
          g.fill();
          g.strokeStyle = 'rgba(120, 62, 32, 0.38)';
          g.lineWidth = 1;
          g.stroke();
          g.restore();
        };
        drawCurledFinger(66, 61, 14, 7.2, 0.24);
        drawCurledFinger(74, 69, 13, 6.8, 0.32);
        drawCurledFinger(82, 76, 11.5, 6.0, 0.38);

        // 4. Polished metallic knitting needle shaft (jarum rajut)
        g.save();
        const needleGrad = g.createLinearGradient(0, 46, 0, 54);
        needleGrad.addColorStop(0, '#ffffff');
        needleGrad.addColorStop(0.35, '#e2e8f0');
        needleGrad.addColorStop(0.7, '#94a3b8');
        needleGrad.addColorStop(1, '#475569');

        g.beginPath();
        g.moveTo(10, 50);       // Sharp needle tip
        g.lineTo(26, 47.4);
        g.lineTo(132, 46.8);
        g.lineTo(132, 53.2);
        g.lineTo(26, 52.6);
        g.closePath();
        g.fillStyle = needleGrad;
        g.fill();
        g.strokeStyle = 'rgba(30, 41, 59, 0.55)';
        g.lineWidth = 0.8;
        g.stroke();

        // Specular highlight along top edge of needle
        g.beginPath();
        g.moveTo(15, 49.4);
        g.lineTo(126, 48.2);
        g.strokeStyle = 'rgba(255, 255, 255, 0.88)';
        g.lineWidth = 1.1;
        g.stroke();

        // Needle eye hole near tip with colored yarn dot
        g.beginPath();
        g.ellipse(23.5, 50, 3.2, 1.35, 0, 0, Math.PI * 2);
        g.fillStyle = pal.thread;
        g.fill();

        // Colored ergonomic knitting-needle stopper bead at rear end
        const beadGrad = g.createRadialGradient(133, 47.5, 1.2, 135, 50, 7.5);
        beadGrad.addColorStop(0, pal.beadHi);
        beadGrad.addColorStop(0.55, pal.bead);
        beadGrad.addColorStop(1, pal.cuffDark);
        g.beginPath();
        g.arc(135, 50, 6.2, 0, Math.PI * 2);
        g.fillStyle = beadGrad;
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.45)';
        g.lineWidth = 0.9;
        g.stroke();
        g.restore();

        // 5. Palm, back of hand & sculpted index finger resting above the needle
        const skinGrad = g.createLinearGradient(44, 24, 120, 74);
        skinGrad.addColorStop(0, '#fbd6b9');
        skinGrad.addColorStop(0.45, '#f0ba93');
        skinGrad.addColorStop(0.85, '#db9b72');
        skinGrad.addColorStop(1, '#c48158');

        g.save();
        g.beginPath();
        // Start at wrist top -> knuckles -> index finger tip -> underside of index -> palm base -> wrist bottom
        g.moveTo(122, 34);
        g.quadraticCurveTo(96, 26, 74, 30);
        g.quadraticCurveTo(56, 33, 41, 39);
        g.quadraticCurveTo(33, 42.5, 36.5, 47.5); // Index fingertip near needle
        g.quadraticCurveTo(43, 50.5, 56, 47.5);
        g.quadraticCurveTo(68, 46, 76, 52);
        g.quadraticCurveTo(86, 67, 102, 70);
        g.quadraticCurveTo(116, 71, 124, 65);
        g.closePath();
        g.fillStyle = skinGrad;
        g.fill();
        g.strokeStyle = 'rgba(130, 68, 36, 0.36)';
        g.lineWidth = 1.1;
        g.stroke();

        // Index fingernail highlight
        g.beginPath();
        g.ellipse(40.2, 42.2, 4.4, 2.4, -0.25, 0, Math.PI * 2);
        g.fillStyle = '#fff1e6';
        g.fill();
        g.strokeStyle = 'rgba(180, 118, 86, 0.45)';
        g.lineWidth = 0.7;
        g.stroke();

        // Knuckle crease lines for realism
        g.strokeStyle = 'rgba(155, 86, 52, 0.32)';
        g.lineWidth = 1;
        g.beginPath();
        g.arc(62, 37.5, 4.5, -0.6, 0.7);
        g.stroke();
        g.beginPath();
        g.arc(82, 36.5, 5.5, -0.7, 0.8);
        g.stroke();
        g.restore();

        // 6. Thumb pinching firmly OVER the front of the needle shaft
        const thumbGrad = g.createLinearGradient(46, 44, 92, 68);
        thumbGrad.addColorStop(0, '#fce0c9');
        thumbGrad.addColorStop(0.55, '#edb58c');
        thumbGrad.addColorStop(1, '#cf8e64');

        g.save();
        g.beginPath();
        g.moveTo(96, 62);
        g.quadraticCurveTo(78, 66, 62, 60);
        g.quadraticCurveTo(46, 55, 45.5, 49.5); // Thumb pad gripping needle
        g.quadraticCurveTo(46, 44.5, 56, 45.5);
        g.quadraticCurveTo(72, 47.5, 92, 50);
        g.closePath();
        g.fillStyle = thumbGrad;
        g.fill();
        g.strokeStyle = 'rgba(130, 68, 36, 0.42)';
        g.lineWidth = 1.1;
        g.stroke();

        // Thumbnail
        g.beginPath();
        g.ellipse(50.5, 49.4, 4.2, 2.7, 0.14, 0, Math.PI * 2);
        g.fillStyle = '#fff3ea';
        g.fill();
        g.strokeStyle = 'rgba(180, 118, 86, 0.45)';
        g.lineWidth = 0.7;
        g.stroke();
        g.restore();

        // 7. Color-coded artisan sleeve cuff at wrist (identifies Cyan / Magenta / Yellow / Black hand)
        g.save();
        g.shadowBlur = 0;
        const cuffGrad = g.createLinearGradient(116, 30, 148, 70);
        cuffGrad.addColorStop(0, pal.cuff);
        cuffGrad.addColorStop(1, pal.cuffDark);
        g.beginPath();
        g.moveTo(118, 31);
        g.lineTo(148, 28);
        g.quadraticCurveTo(153, 50, 148, 72);
        g.lineTo(119, 68);
        g.quadraticCurveTo(114, 50, 118, 31);
        g.closePath();
        g.fillStyle = cuffGrad;
        g.fill();
        g.strokeStyle = pal.cuffTrim;
        g.lineWidth = 1.8;
        g.stroke();

        // Accent color band on cuff
        g.beginPath();
        g.moveTo(123, 32.5);
        g.quadraticCurveTo(119.5, 50, 123.5, 66.5);
        g.strokeStyle = pal.cuffTrim;
        g.lineWidth = 3.2;
        g.lineCap = 'round';
        g.stroke();
        g.restore();

        g.restore();

        const spriteInfo = { canvas: off, w: sprW, h: sprH, tipX: 10, tipY: 50 };
        handSpriteCache[key] = spriteInfo;
        return spriteInfo;
      }

      function clearHandOverlay() {
        if (!handCtx || !handOverlayCanvas) return;
        handCtx.setTransform(1, 0, 0, 1, 0, 0);
        handCtx.clearRect(0, 0, handOverlayCanvas.width, handOverlayCanvas.height);
      }

      function resetHandAnimStates() {
        for (const k in handAnimState) {
          delete handAnimState[k];
        }
        clearHandOverlay();
      }

      function resizeHandOverlayCanvas() {
        if (!handOverlayCanvas) return;
        const rect = handOverlayCanvas.getBoundingClientRect();
        const lw = Math.max(120, Math.round(rect.width));
        const lh = Math.max(120, Math.round(rect.height));
        const pw = Math.round(lw * canvasDpr);
        const ph = Math.round(lh * canvasDpr);
        if (handOverlayCanvas.width !== pw || handOverlayCanvas.height !== ph) {
          handOverlayCanvas.width = pw;
          handOverlayCanvas.height = ph;
        }
      }

      function renderHandOverlay(activeLines, showActiveWeave) {
        if (!handCtx || !handOverlayCanvas) return;
        if (!config.showHandAnim || !showActiveWeave || !activeLines || activeLines.length === 0) {
          clearHandOverlay();
          return;
        }

        const w = canvasLogicalSize;
        const h = canvasLogicalSize;
        if (w <= 0 || h <= 0) return;

        resizeHandOverlayCanvas();
        const handRect = handOverlayCanvas.getBoundingClientRect();
        const boardRect = canvas.getBoundingClientRect();
        if (handRect.width <= 0 || boardRect.width <= 0) return;

        const offsetX = boardRect.left - handRect.left;
        const offsetY = boardRect.top - handRect.top;
        const scaleX = boardRect.width / w;
        const scaleY = boardRect.height / h;

        handCtx.setTransform(1, 0, 0, 1, 0, 0);
        handCtx.clearRect(0, 0, handOverlayCanvas.width, handOverlayCanvas.height);
        handCtx.scale(canvasDpr, canvasDpr);

        // Deduplicate so there is 1 hand per active color channel:
        // Mono = 1 hand, CMY = 3 hands, CMYK = 4 hands (or 1 when channel filter is active)
        const latestByColor = new Map();
        for (let i = 0; i < activeLines.length; i++) {
          const al = activeLines[i];
          const cName = al.color || 'black';
          latestByColor.set(cName, al);
        }

        // Proportionally scale hand + knitting needle to canvas diameter (Small 50% vs Large 100%)
        const handScale = Math.max(0.30, (boardRect.width / 410) * (activeCanvasSize === 'small' ? 0.86 : 1.0));
        const now = performance.now();
        const centerX = offsetX + boardRect.width * 0.5;
        const centerY = offsetY + boardRect.height * 0.5;

        let chIndex = 0;
        latestByColor.forEach((al, cName) => {
          const pB = pins[al.to];
          if (!pB) return;
          const cB = getCanvasCoords(pB, w, h);
          const targetX = offsetX + cB.x * scaleX;
          const targetY = offsetY + cB.y * scaleY;
          const targetAngle = Math.atan2(targetY - centerY, targetX - centerX);

          let st = handAnimState[cName];
          if (!st) {
            st = { x: targetX, y: targetY, angle: targetAngle };
            handAnimState[cName] = st;
          } else {
            // Smooth fluid glide between pins so hand motion looks realistic & artisan-like
            st.x += (targetX - st.x) * 0.42;
            st.y += (targetY - st.y) * 0.42;
            let diff = targetAngle - st.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            st.angle += diff * 0.35;
          }

          // Subtle live stitching poke & wrist pivot
          const phase = now * 0.026 + chIndex * 1.65;
          const pokePx = Math.sin(phase) * (3.2 * handScale);
          const wristRock = Math.cos(phase) * 0.055;
          const drawAngle = st.angle + wristRock;
          const flipY = Math.cos(drawAngle) < 0 ? -1 : 1;

          const spr = getHandNeedleSprite(cName);
          const pal = HAND_COLOR_PALETTES[cName] || HAND_COLOR_PALETTES.black;

          handCtx.save();
          handCtx.translate(st.x, st.y);
          handCtx.rotate(drawAngle);
          handCtx.translate(pokePx, 0);
          handCtx.scale(handScale, handScale * flipY);

          // Tiny glowing thread tension ring right at needle tip
          handCtx.beginPath();
          handCtx.arc(0, 0, 4.2, 0, Math.PI * 2);
          handCtx.fillStyle = pal.thread;
          handCtx.globalAlpha = 0.28;
          handCtx.fill();
          handCtx.globalAlpha = 1;

          handCtx.drawImage(
            spr.canvas,
            0, 0, spr.canvas.width, spr.canvas.height,
            -spr.tipX, -spr.tipY, spr.w, spr.h
          );
          handCtx.restore();

          chIndex++;
        });
      }

      const jobQueue = [];
      const galleryHistory = [];
      let customTestPhotoDataUrl = '';

      function buildCircularPins(count) {
        const result = [];
        const cx = 128;
        const cy = 128;
        const r = 122; // Maps cleanly into 6..250 inside 256x256 space (matching StringArtCanvas_078578de.tsx)
        for (let i = 0; i < count; i++) {
          const angle = (2 * Math.PI * i) / count - Math.PI / 2;
          result.push({
            id: i,
            x: cx + r * Math.cos(angle),
            y: cy + r * Math.sin(angle)
          });
        }
        return result;
      }

      function ensurePinsReady(pinCount) {
        if (lineCachePinCount !== pinCount || pins.length !== pinCount) {
          pins = buildCircularPins(pinCount);
          lineCachePinCount = pinCount;
          let tbl = chordTablesByPinCount.get(pinCount);
          if (!tbl) {
            if (chordTablesByPinCount.size >= 4) {
              const oldestKey = chordTablesByPinCount.keys().next().value;
              chordTablesByPinCount.delete(oldestKey);
            }
            tbl = new Array(pinCount * pinCount);
            chordTablesByPinCount.set(pinCount, tbl);
          }
          activeChordTable = tbl;
        }
      }

      // Bresenham pixel indices along chord between pin a and pin b in 256x256 grid (O(1) flat array lookup)
      function getChordPixels(a, b) {
        const lo = a < b ? a : b;
        const hi = a < b ? b : a;
        const idx = lo * lineCachePinCount + hi;
        let cached = activeChordTable[idx];
        if (cached) return cached;

        const p1 = pins[lo];
        const p2 = pins[hi];
        let x0 = Math.round(p1.x);
        let y0 = Math.round(p1.y);
        const x1 = Math.round(p2.x);
        const y1 = Math.round(p2.y);

        const dx = Math.abs(x1 - x0);
        const dy = Math.abs(y1 - y0);
        const sx = x0 < x1 ? 1 : -1;
        const sy = y0 < y1 ? 1 : -1;
        let err = dx - dy;

        const maxLen = Math.max(dx, dy) + 2;
        const tmp = new Int32Array(maxLen);
        let count = 0;

        while (true) {
          if (x0 >= 0 && x0 < GRID_SIZE && y0 >= 0 && y0 < GRID_SIZE) {
            tmp[count++] = (y0 << 8) + x0;
          }
          if (x0 === x1 && y0 === y1) break;
          const e2 = err << 1;
          if (e2 > -dy) { err -= dy; x0 += sx; }
          if (e2 < dx) { err += dx; y0 += sy; }
        }

        cached = tmp.subarray(0, count);
        activeChordTable[idx] = cached;
        return cached;
      }

      function getCanvasCoords(pin, width, height) {
        const scaleX = (width - 16) / 244;
        const scaleY = (height - 16) / 244;
        return {
          x: 8 + (pin.x - 6) * scaleX,
          y: 8 + (pin.y - 6) * scaleY
        };
      }

      function getThreadStyleMap(width) {
        const sizeScale = width / 500;
        const renderLineWidth = Math.max(0.35, activeLineWeight * 0.024 * sizeScale);
        const numCh = activeColorMode === 'cmyk' ? 4 : activeColorMode === 'cmy' ? 3 : 1;
        const linesPerCh = Math.max(400, activeTargetLines / numCh);
        // Smoothly balance thread opacity when weaving high line counts (3000 - 8000) so portrait stays crisp
        const densityComp = Math.min(1.0, Math.sqrt(1800 / Math.max(1800, linesPerCh)));
        const opacityScale = Math.min(1.0, 0.4 + (activeLineWeight / 20)) * densityComp;
        return {
          renderLineWidth,
          styles: {
            black: `rgba(15, 23, 42, ${(0.12 * opacityScale).toFixed(4)})`,
            cyan: `rgba(0, 168, 224, ${(0.20 * opacityScale).toFixed(4)})`,
            magenta: `rgba(227, 0, 126, ${(0.20 * opacityScale).toFixed(4)})`,
            yellow: `rgba(255, 215, 0, ${(0.22 * opacityScale).toFixed(4)})`
          }
        };
      }

      function clearThreadBuffer() {
        const w = canvasLogicalSize;
        const h = canvasLogicalSize;
        tbCtx.setTransform(1, 0, 0, 1, 0, 0);
        tbCtx.clearRect(0, 0, threadBuffer.width, threadBuffer.height);
        tbCtx.scale(canvasDpr, canvasDpr);

        // Warm white wooden board face (matching StringArtCanvas_078578de.tsx)
        tbCtx.fillStyle = '#f8f6f2';
        tbCtx.fillRect(0, 0, w, h);

        tbCtx.save();
        tbCtx.shadowColor = 'rgba(0, 0, 0, 0.06)';
        tbCtx.shadowBlur = 15;
        tbCtx.shadowOffsetX = 0;
        tbCtx.shadowOffsetY = 4;
        tbCtx.fillStyle = '#ffffff';
        tbCtx.beginPath();
        tbCtx.arc(w / 2, h / 2, w / 2 - 8, 0, Math.PI * 2);
        tbCtx.fill();
        tbCtx.restore();

        drawnLineCount = 0;
      }

      function drawLinesRangeToBuffer(startIdx, endIdx) {
        if (endIdx <= startIdx) return;
        const w = canvasLogicalSize;
        const h = canvasLogicalSize;
        const isColor = activeColorMode === 'cmy' || activeColorMode === 'cmyk';
        const { renderLineWidth, styles } = getThreadStyleMap(w);

        tbCtx.save();
        tbCtx.lineJoin = 'round';
        tbCtx.lineCap = 'round';
        if (isColor) {
          tbCtx.globalCompositeOperation = 'multiply';
        } else {
          tbCtx.globalCompositeOperation = 'source-over';
        }

        for (let i = startIdx; i < endIdx; i++) {
          const line = lines[i];
          const colName = line.color || 'black';
          if (colorChannelFilter !== 'all' && colName !== colorChannelFilter) continue;
          const pA = pins[line.from];
          const pB = pins[line.to];
          if (!pA || !pB) continue;

          const cA = getCanvasCoords(pA, w, h);
          const cB = getCanvasCoords(pB, w, h);

          tbCtx.strokeStyle = styles[colName] || styles.black;
          tbCtx.lineWidth = colName === 'black' ? renderLineWidth : renderLineWidth * 0.9;
          tbCtx.beginPath();
          tbCtx.moveTo(cA.x, cA.y);
          tbCtx.lineTo(cB.x, cB.y);
          tbCtx.stroke();
        }

        tbCtx.globalCompositeOperation = 'source-over';
        tbCtx.restore();
        drawnLineCount = endIdx;
      }

      function getDisplayedLineCount() {
        if (visibleLineLimit >= 0) {
          return Math.min(visibleLineLimit, lines.length);
        }
        return lines.length;
      }

      function rebuildFullThreadBuffer() {
        clearThreadBuffer();
        const targetCount = getDisplayedLineCount();
        if (targetCount > 0) {
          drawLinesRangeToBuffer(0, targetCount);
        }
      }

      function renderCompositeFrame() {
        const w = canvasLogicalSize;
        const h = canvasLogicalSize;
        if (w <= 0 || h <= 0) return;

        const targetCount = getDisplayedLineCount();

        // If scrubbed backwards or reset to 0, cleanly rebuild up to targetCount;
        // otherwise incrementally draw only the newly revealed lines at 60 FPS!
        if (targetCount < drawnLineCount) {
          clearThreadBuffer();
          if (targetCount > 0) {
            drawLinesRangeToBuffer(0, targetCount);
          }
        } else if (drawnLineCount < targetCount) {
          drawLinesRangeToBuffer(drawnLineCount, targetCount);
        }

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(threadBuffer, 0, 0);

        ctx.scale(canvasDpr, canvasDpr);
        const sizeScale = w / 500;
        const showActiveWeave = (status === 'generating' || status === 'replaying' || status === 'paused_gen' || status === 'paused_replay') && targetCount > 0;

        // 2. Active weaving indicator lines (matching StringArtCanvas_078578de.tsx)
        let activeLines = [];
        if (showActiveWeave) {
          const numChannels = activeColorMode === 'cmyk' ? 4 : activeColorMode === 'cmy' ? 3 : 1;
          activeLines = lines.slice(Math.max(0, targetCount - numChannels), targetCount);
          if (colorChannelFilter !== 'all') {
            activeLines = activeLines.filter(al => (al.color || 'black') === colorChannelFilter);
          }

          activeLines.forEach((al) => {
            const pA = pins[al.from];
            const pB = pins[al.to];
            if (!pA || !pB) return;
            const cA = getCanvasCoords(pA, w, h);
            const cB = getCanvasCoords(pB, w, h);

            let strokeStyle = '#0f172a';
            if (al.color === 'cyan') strokeStyle = '#06b6d4';
            else if (al.color === 'magenta') strokeStyle = '#ec4899';
            else if (al.color === 'yellow') strokeStyle = '#eab308';

            ctx.save();
            ctx.beginPath();
            ctx.strokeStyle = strokeStyle;
            ctx.lineWidth = Math.max(2.0, 3.2 * sizeScale);
            ctx.lineCap = 'round';
            ctx.moveTo(cA.x, cA.y);
            ctx.lineTo(cB.x, cB.y);
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(cB.x, cB.y, Math.max(2.8, 4.5 * sizeScale), 0, Math.PI * 2);
            ctx.fillStyle = strokeStyle;
            ctx.fill();
            ctx.restore();
          });
        }

        const highlightedPin = (showActiveWeave && targetCount > 0) ? lines[targetCount - 1].to : currentPinId;

        // 3. Physical metallic 3D pins + active glowing red pin (scaled smoothly for Small 50% & Large 100%)
        const pinScale = Math.max(0.55, Math.min(1, w / 260));
        for (let i = 0; i < pins.length; i++) {
          const coords = getCanvasCoords(pins[i], w, h);
          const isActive = i === highlightedPin && showActiveWeave;

          if (isActive) {
            ctx.beginPath();
            ctx.arc(coords.x, coords.y, 4.8 * Math.max(0.6, sizeScale), 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(239, 68, 68, 0.32)';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(coords.x, coords.y, 2.2 * Math.max(0.6, sizeScale), 0, Math.PI * 2);
            ctx.fillStyle = '#ef4444';
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(coords.x, coords.y, 1.25 * pinScale, 0, Math.PI * 2);
            ctx.fillStyle = '#64748b';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(coords.x + 0.25 * pinScale, coords.y - 0.25 * pinScale, 0.5 * pinScale, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
          }
        }

        // 4. Realistic hand(s) holding knitting needle(s) over the hoop rim (1 for Mono, 3 for CMY, 4 for CMYK)
        renderHandOverlay(activeLines, showActiveWeave);
      }

      function applyBoardSize(size) {
        const normalized = size === 'small' ? 'small' : 'large';
        activeCanvasSize = normalized;
        boardShell.classList.toggle('canvas-small', normalized === 'small');
        resizeCanvas();
        clearTimeout(boardSizeResizeTimer);
        boardSizeResizeTimer = setTimeout(() => resizeCanvas(), 360);
      }

      function resizeCanvas() {
        const rect = canvas.parentElement.getBoundingClientRect();
        const size = Math.max(80, Math.floor(Math.min(rect.width, rect.height)));
        if (size <= 0) return;
        resizeHandOverlayCanvas();
        if (size === canvasLogicalSize && canvas.width === Math.round(size * canvasDpr)) {
          return;
        }
        canvasLogicalSize = size;
        canvasDpr = Math.min(1.5, window.devicePixelRatio || 1);

        canvas.width = Math.round(size * canvasDpr);
        canvas.height = Math.round(size * canvasDpr);
        threadBuffer.width = canvas.width;
        threadBuffer.height = canvas.height;
        resizeHandOverlayCanvas();

        rebuildFullThreadBuffer();
        renderCompositeFrame();
      }

      /* =====================================================================
         5. IMAGE LOADING (CORS-SAFE PROXY + ARTISTIC FALLBACK PORTRAIT)
         ===================================================================== */
      function loadImageElement(src, timeoutMs) {
        return new Promise((resolve) => {
          if (!src) { resolve(null); return; }
          const img = new Image();
          if (!src.startsWith('data:')) {
            img.crossOrigin = 'anonymous';
          }
          let settled = false;
          const finish = (v) => {
            if (settled) return;
            settled = true;
            resolve(v);
          };
          const t = setTimeout(() => finish(null), timeoutMs || 4500);
          img.onload = () => { clearTimeout(t); finish(img); };
          img.onerror = () => { clearTimeout(t); finish(null); };
          img.src = src;
        });
      }

      function createArtisticFallbackPortrait(username, isColor) {
        const off = document.createElement('canvas');
        off.width = GRID_SIZE;
        off.height = GRID_SIZE;
        const g = off.getContext('2d');

        // Clean high-contrast background
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, GRID_SIZE, GRID_SIZE);

        // Seeded accent colors from username
        let h = 2166136261;
        const str = String(username || 'Viewer');
        for (let i = 0; i < str.length; i++) {
          h ^= str.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        const hue1 = Math.abs(h) % 360;
        const hue2 = (hue1 + 145) % 360;

        // Soft circular portrait halo
        const grad = g.createRadialGradient(128, 128, 28, 128, 128, 124);
        if (isColor) {
          grad.addColorStop(0, `hsl(${hue1}, 82%, 62%)`);
          grad.addColorStop(0.65, `hsl(${hue2}, 78%, 48%)`);
          grad.addColorStop(1, '#ffffff');
        } else {
          grad.addColorStop(0, '#475569');
          grad.addColorStop(0.7, '#1e293b');
          grad.addColorStop(1, '#ffffff');
        }
        g.fillStyle = grad;
        g.beginPath();
        g.arc(128, 128, 112, 0, Math.PI * 2);
        g.fill();

        // Bold crisp stylized face silhouette + crown/star accent (looks awesome in String Art!)
        g.fillStyle = isColor ? '#0f172a' : '#020617';
        g.beginPath();
        g.arc(128, 102, 38, 0, Math.PI * 2);
        g.fill();

        g.beginPath();
        g.ellipse(128, 198, 66, 46, 0, Math.PI, Math.PI * 2);
        g.fill();

        // Bright eyes / glasses highlight for crisp facial contrast
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.arc(114, 98, 7, 0, Math.PI * 2);
        g.arc(142, 98, 7, 0, Math.PI * 2);
        g.fill();

        // Smile arc
        g.strokeStyle = '#ffffff';
        g.lineWidth = 5;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(128, 108, 16, 0.18 * Math.PI, 0.82 * Math.PI);
        g.stroke();

        // Crown on top
        g.fillStyle = isColor ? '#facc15' : '#0f172a';
        g.beginPath();
        g.moveTo(96, 62);
        g.lineTo(104, 34);
        g.lineTo(118, 52);
        g.lineTo(128, 28);
        g.lineTo(138, 52);
        g.lineTo(152, 34);
        g.lineTo(160, 62);
        g.closePath();
        g.fill();

        return off;
      }

      async function resolveSafeSourceImageRaw(job) {
        // 1. Custom uploaded data URL (for testing)
        if (job.avatarUrl && job.avatarUrl.startsWith('data:')) {
          const img = await loadImageElement(job.avatarUrl, 2000);
          if (img) return { source: img, previewUrl: job.avatarUrl };
        }

        // 2. Proxy via server /api/proxy-image first so canvas getImageData is NEVER CORS-tainted
        if (job.avatarUrl && /^https?:\/\//i.test(job.avatarUrl)) {
          const proxiedUrl = `${SERVER_HOST}/api/proxy-image?url=${encodeURIComponent(job.avatarUrl)}`;
          const proxiedImg = await loadImageElement(proxiedUrl, 2200);
          if (proxiedImg) return { source: proxiedImg, previewUrl: proxiedUrl };

          // Fallback direct load if CDN sends CORS headers
          const directImg = await loadImageElement(job.avatarUrl, 1800);
          if (directImg) return { source: directImg, previewUrl: job.avatarUrl };
        }

        // 3. Fallback artistic portrait generated locally
        const fallbackCanvas = createArtisticFallbackPortrait(job.username, job.isFullColor);
        return { source: fallbackCanvas, previewUrl: fallbackCanvas.toDataURL('image/png') };
      }

      function resolveSafeSourceImage(job) {
        if (!job._resolvedImagePromise) {
          job._resolvedImagePromise = resolveSafeSourceImageRaw(job);
        }
        return job._resolvedImagePromise;
      }

      function prefetchQueuedJobs() {
        // Pre-load avatars for the next 2 queued jobs so transitions start weaving immediately (0ms network wait)
        const count = Math.min(2, jobQueue.length);
        for (let i = 0; i < count; i++) {
          const qJob = jobQueue[i];
          if (qJob && !qJob._resolvedImagePromise) {
            qJob._resolvedImagePromise = resolveSafeSourceImageRaw(qJob);
          }
        }
      }

      function extractChannelErrorMaps(sourceEl, colorMode, targetTotalLines) {
        const off = document.createElement('canvas');
        off.width = GRID_SIZE;
        off.height = GRID_SIZE;
        const g = off.getContext('2d', { willReadFrequently: true });

        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, GRID_SIZE, GRID_SIZE);

        // Center-crop square to fill circular board cleanly
        const sw = sourceEl.naturalWidth || sourceEl.width || GRID_SIZE;
        const sh = sourceEl.naturalHeight || sourceEl.height || GRID_SIZE;
        const side = Math.min(sw, sh);
        const sx = (sw - side) * 0.5;
        const sy = (sh - side) * 0.5;

        // Clip to circle with soft edge fade so threads focus on the face
        g.save();
        g.beginPath();
        g.arc(128, 128, 121, 0, Math.PI * 2);
        g.clip();
        g.drawImage(sourceEl, sx, sy, side, side, 7, 7, 242, 242);
        g.restore();

        let imgData;
        try {
          imgData = g.getImageData(0, 0, GRID_SIZE, GRID_SIZE).data;
        } catch (e) {
          // Safety fallback if canvas somehow got tainted
          const fb = createArtisticFallbackPortrait(activeJob?.username || 'Viewer', colorMode !== 'black');
          imgData = fb.getContext('2d').getImageData(0, 0, GRID_SIZE, GRID_SIZE).data;
        }

        const totalPx = GRID_SIZE * GRID_SIZE;
        const cx = 128;
        const cy = 128;
        const maxR = 121;

        function buildChannel(name) {
          return {
            name,
            err: new Float32Array(totalPx),
            currentPin: Math.floor(Math.random() * pins.length),
            recentStamp: new Int32Array(pins.length),
            stepSeq: 12,
            subtractAmt: 10
          };
        }

        const channelNames = colorMode === 'cmyk'
          ? ['cyan', 'magenta', 'yellow', 'black']
          : colorMode === 'cmy'
          ? ['cyan', 'magenta', 'yellow']
          : ['black'];

        const chMap = {};
        const chList = channelNames.map((n) => {
          const obj = buildChannel(n);
          chMap[n] = obj;
          return obj;
        });

        // Apply gentle S-curve contrast boost + circular vignette so portraits pop vividly
        for (let y = 0; y < GRID_SIZE; y++) {
          const dy = y - cy;
          for (let x = 0; x < GRID_SIZE; x++) {
            const dx = x - cx;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const idx = (y << 8) + x;
            if (dist >= maxR) continue;

            // Smooth outer vignette (last 10% fades to white)
            const edgeFade = dist > maxR * 0.88
              ? Math.max(0, 1 - (dist - maxR * 0.88) / (maxR * 0.12))
              : 1;

            const p = idx * 4;
            const r = imgData[p];
            const gr = imgData[p + 1];
            const b = imgData[p + 2];

            if (colorMode === 'black') {
              let lum = 0.299 * r + 0.587 * gr + 0.114 * b;
              // Contrast boost for crisp facial shading
              lum = Math.max(0, Math.min(255, (lum - 128) * 1.18 + 128));
              chMap.black.err[idx] = (255 - lum) * edgeFade;
            } else {
              // Subtractive CMY / CMYK decomposition
              let c = 255 - r;
              let m = 255 - gr;
              let yl = 255 - b;

              if (colorMode === 'cmyk') {
                const kRaw = Math.min(c, m, yl);
                const k = kRaw * 0.68;
                c = Math.max(0, c - k * 0.58) * 1.08;
                m = Math.max(0, m - k * 0.58) * 1.08;
                yl = Math.max(0, yl - k * 0.58) * 1.12;
                chMap.cyan.err[idx] = Math.min(255, c) * edgeFade;
                chMap.magenta.err[idx] = Math.min(255, m) * edgeFade;
                chMap.yellow.err[idx] = Math.min(255, yl) * edgeFade;
                chMap.black.err[idx] = Math.min(255, k * 1.15) * edgeFade;
              } else {
                chMap.cyan.err[idx] = Math.min(255, c * 1.06) * edgeFade;
                chMap.magenta.err[idx] = Math.min(255, m * 1.06) * edgeFade;
                chMap.yellow.err[idx] = Math.min(255, yl * 1.10) * edgeFade;
              }
            }
          }
        }

        // Compute adaptive per-channel subtraction matched to requested line count (up to 8000 lines)
        // so the portrait always weaves full-detail all the way to 100% of activeTargetLines.
        const linesPerChannel = Math.max(100, Math.ceil((targetTotalLines || 1800) / chList.length));
        const weightFactor = 0.72 + (activeLineWeight / 12) * 0.28;
        const avgChordPx = 168;
        chList.forEach((ch) => {
          let totalDarkness = 0;
          const arr = ch.err;
          for (let i = 0; i < arr.length; i++) {
            totalDarkness += arr[i];
          }
          const energyPerLine = totalDarkness / (avgChordPx * linesPerChannel);
          ch.subtractAmt = Math.max(1.1, Math.min(24, energyPerLine * 1.25 * weightFactor));
        });

        return chList;
      }

      // Compute one optimal greedy string step for a given color channel (high-speed strided search + exact subtraction)
      function stepGreedyChannel(ch) {
        const pinCount = pins.length;
        const fromPin = ch.currentPin;
        const errArr = ch.err;
        const recentStamp = ch.recentStamp;
        const minAllowedSeq = ch.stepSeq - 12;
        // Adapt minimum pin chord spacing proportionally so small pin counts (40-120) weave cleanly
        const minPinDist = Math.max(4, Math.min(20, Math.round(pinCount * 0.08)));

        let bestPin = -1;
        let bestScore = -1e9;
        let bestPixels = null;

        const maxOffset = pinCount - minPinDist;
        for (let offset = minPinDist; offset <= maxOffset; offset++) {
          let toPin = fromPin + offset;
          if (toPin >= pinCount) toPin -= pinCount;

          // O(1) check to avoid oscillating back to recently visited pins
          if (recentStamp[toPin] > minAllowedSeq) continue;

          const pix = getChordPixels(fromPin, toPin);
          const len = pix.length;
          if (len < 6) continue;

          // 2x strided evaluation delivers ~2x faster candidate scoring with full visual fidelity
          let sum = 0;
          for (let k = 0; k < len; k += 2) {
            sum += errArr[pix[k]];
          }
          const avgScore = sum / ((len + 1) >> 1);
          if (avgScore > bestScore) {
            bestScore = avgScore;
            bestPin = toPin;
            bestPixels = pix;
          }
        }

        if (bestPin < 0 || !bestPixels) {
          return false;
        }

        // Subtract adaptive thread ink along every pixel of the chosen chord
        const subtractAmt = ch.subtractAmt || 8;
        const bestLen = bestPixels.length;
        for (let k = 0; k < bestLen; k++) {
          const pIdx = bestPixels[k];
          const next = errArr[pIdx] - subtractAmt;
          errArr[pIdx] = next > -24 ? next : -24;
        }

        ch.stepSeq++;
        recentStamp[fromPin] = ch.stepSeq;
        ch.currentPin = bestPin;
        currentPinId = bestPin;

        lines.push({
          from: fromPin,
          to: bestPin,
          color: ch.name
        });
        return true;
      }

      /* =====================================================================
         6. JOB LIFECYCLE, QUEUE & GALLERY
         ===================================================================== */
      function updateQueueUi() {
        if (config.quizModeEnabled) {
          const curNum = quizItems.length > 0 && quizCursorIndex >= 0 ? (quizCursorIndex + 1) : 0;
          queueBadge.textContent = `🧩 Soal: ${curNum}/${quizItems.length}`;
        } else {
          queueBadge.textContent = `Antrean: ${jobQueue.length}`;
        }
      }

      function updatePlayBarUi() {
        const hasArtwork = lines.length > 0;
        const isPlaying = status === 'generating' || status === 'replaying';
        const isColor = activeColorMode !== 'black';

        btnPlayReplay.disabled = !hasArtwork;
        btnPlayReplay.textContent = isPlaying ? '⏸' : '▶';
        btnPlayReplay.classList.toggle('color', isColor);
        replayScrubber.classList.toggle('color', isColor);

        const canScrub = hasArtwork && status !== 'generating' && status !== 'loading';
        replayScrubber.disabled = !canScrub;
        replayScrubber.max = String(Math.max(1, activeTargetLines, lines.length));
        replayScrubber.value = String(getDisplayedLineCount());
        btnLoopReplay.classList.toggle('active', loopReplay);
      }

      function updateProgressUi(lightweight) {
        const count = getDisplayedLineCount();
        const target = Math.max(1, (status === 'replaying' || status === 'paused_replay' || status === 'completed') ? lines.length : activeTargetLines);
        const pct = Math.min(100, Math.round((count / target) * 100));
        const suffix = status === 'completed' ? ' • SELESAI' : status === 'replaying' ? ' • REP' : (status === 'paused_gen' || status === 'paused_replay') ? ' • JEDA' : ` (${pct}%)`;
        lineCounter.textContent = `${count} / ${target} garis${suffix}`;
        progressFill.style.width = `${pct}%`;
        if (!lightweight || (uiThrottleCounter++ % 5 === 0)) {
          updatePlayBarUi();
        }
      }

      function setChannelFilter(ch) {
        colorChannelFilter = ch;
        document.querySelectorAll('.ch-btn').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.ch === ch);
        });
        rebuildFullThreadBuffer();
        renderCompositeFrame();
      }

      function startReplayDisplay(fromStart) {
        if (lines.length === 0 || !activeJob) {
          showToast('ℹ️ Belum ada karya String Art di display untuk diputar');
          return;
        }
        if (fromStart || visibleLineLimit < 0 || visibleLineLimit >= lines.length) {
          visibleLineLimit = 0;
          clearThreadBuffer();
          resetHandAnimStates();
        }
        status = 'replaying';
        statusText.textContent = `▶️ Melukis Foto ${activeJob.username}...`;
        updateProgressUi();
        renderCompositeFrame();
      }

      function loadGalleryItemToDisplay(item) {
        if (!item || !item.lines || item.lines.length === 0) return;
        if (status === 'generating' || status === 'loading') {
          showToast('⏳ Tunggu rajutan live selesai dulu');
          return;
        }
        const itemSize = item.canvasSize === 'small' ? 'small' : 'large';
        activeJob = {
          username: item.username,
          giftLabel: item.giftLabel || (item.isFullColor ? '🌈 Galeri Full Color' : '⚫ Galeri Hitam-Putih'),
          isFullColor: item.isFullColor,
          canvasSize: itemSize
        };
        activeColorMode = item.colorMode || (item.isFullColor ? 'cmyk' : 'black');
        activeLineWeight = item.lineWeight || config.lineWeight;
        activeTargetLines = item.lines.length;
        activePreviewUrl = item.previewUrl || DEFAULT_AVATAR_SVG;
        const itemPins = Math.max(40, Math.min(360, parseInt(item.pinCount, 10) || getDefaultPinForSize(itemSize)));
        ensurePinsReady(itemPins);
        applyBoardSize(itemSize, true, itemPins);

        lines = item.lines.slice();
        channels = [];
        colorChannelFilter = 'all';
        document.querySelectorAll('.ch-btn').forEach((b) => b.classList.toggle('active', b.dataset.ch === 'all'));

        idleCta.classList.add('hidden');
        donorBanner.classList.remove('mode-mono', 'mode-color');
        donorBanner.classList.add(item.isFullColor ? 'mode-color' : 'mode-mono');
        donorName.textContent = item.username;
        donorGift.textContent = activeJob.giftLabel;
        donorAvatar.src = activePreviewUrl;
        refPreviewImg.src = activePreviewUrl;
        refPreviewChip.classList.add('visible');
        const sizeLabel = itemSize === 'small' ? '50%' : '100%';
        modeBadge.className = 'mode-badge ' + (item.isFullColor ? 'color' : 'mono');
        modeBadge.textContent = item.isFullColor
          ? `🌈 ${activeColorMode.toUpperCase()} • ${sizeLabel}`
          : `⚫ MONO • ${sizeLabel}`;
        progressFill.classList.toggle('color', item.isFullColor);
        channelBar.classList.toggle('visible', item.isFullColor && config.showChannelFilter);

        startReplayDisplay(true);
      }

      async function startJob(job) {
        activeJob = job;
        // Set 'loading' and clear previous channels BEFORE async image load
        // so animationLoop never steps stale channels and aborts early at 0 lines.
        status = 'loading';
        channels = [];
        lines = [];
        visibleLineLimit = -1;
        channelCursor = 0;
        colorChannelFilter = 'all';
        document.querySelectorAll('.ch-btn').forEach((b) => b.classList.toggle('active', b.dataset.ch === 'all'));

        const jobSize = job.canvasSize === 'small' ? 'small' : 'large';
        const jobPins = Math.max(40, Math.min(360, parseInt(job.pinCount, 10) || getDefaultPinForSize(jobSize)));
        activeColorMode = job.isFullColor ? (config.colorMode === 'cmy' ? 'cmy' : 'cmyk') : 'black';
        activeTargetLines = Math.max(400, Math.min(8000, parseInt(job.targetLines, 10) || (job.isFullColor ? 3000 : 2000)));
        activeLineWeight = config.lineWeight;

        ensurePinsReady(jobPins);
        applyBoardSize(jobSize, true, jobPins);
        clearThreadBuffer();
        resetHandAnimStates();

        // Update UI Banner
        idleCta.classList.add('hidden');
        quizRevealOverlay.classList.remove('visible');
        donorBanner.classList.remove('mode-mono', 'mode-color');
        donorBanner.classList.add(job.isFullColor ? 'mode-color' : 'mode-mono');
        donorName.textContent = job.isQuiz ? `🧩 TEBAK GAMBAR • RONDE #${job.quizRound || 1}` : job.username;
        donorGift.textContent = job.isQuiz
          ? (job.quizHint ? `Petunjuk: ${job.quizHint} • Ketik jawaban di komentar!` : 'Tebak gambar ini di komentar! Makin cepat = poin makin besar!')
          : job.giftLabel;
        const sizeLabel = jobSize === 'small' ? '50%' : '100%';
        modeBadge.className = 'mode-badge ' + (job.isFullColor ? 'color' : 'mono');
        modeBadge.textContent = job.isQuiz
          ? `🧩 KUIS • ${job.isFullColor ? 'COLOR' : 'MONO'}`
          : (job.isFullColor ? `🌈 ${activeColorMode.toUpperCase()} • ${sizeLabel}` : `⚫ MONO • ${sizeLabel}`);
        progressFill.classList.toggle('color', job.isFullColor);
        channelBar.classList.toggle('visible', !job.isQuiz && job.isFullColor && config.showChannelFilter);
        statusText.textContent = job.isQuiz ? '⏳ Menyiapkan soal Tebak Gambar...' : '⏳ Memuat foto & menyiapkan benang...';
        if (job.isQuiz) {
          donorAvatar.src = QUIZ_MYSTERY_SVG;
          refPreviewChip.classList.remove('visible');
          quizRoundWinners = [];
          renderQuizHitStrip();
          updateQuizStageHud(true);
        }
        updateProgressUi();
        renderCompositeFrame();

        const { source, previewUrl } = await resolveSafeSourceImage(job);
        if (activeJob !== job) return; // Superseded by a newer job

        activePreviewUrl = previewUrl || DEFAULT_AVATAR_SVG;
        if (job.isQuiz) {
          // Anti-spoiler: keep original photo completely hidden until 100% weave finishes!
          donorAvatar.src = QUIZ_MYSTERY_SVG;
          refPreviewChip.classList.remove('visible');
        } else {
          donorAvatar.src = activePreviewUrl;
          refPreviewImg.src = activePreviewUrl;
          refPreviewChip.classList.add('visible');
        }

        channels = extractChannelErrorMaps(source, activeColorMode, activeTargetLines);
        midProgressSpokenForJob = false;
        status = 'generating';
        if (job.isQuiz) {
          const perfNow = performance.now();
          quizRoundStartPerfMs = perfNow;
          quizLastFramePerfMs = perfNow;
          quizWeaveAccumulator = 0;
          quizLastHudTickMs = 0;
          quizRevealUntilMs = 0;
          quizMidSpoken = false;
          quizTwistSpoken = false;
          quizCountdownSpoken = false;
          quizLastWrongGuess = '';
          quizRecentGuesses = [];
          const durSec = Math.max(0, parseInt(config.quizDurationSec, 10) || 0);
          statusText.textContent = durSec > 0
            ? `🧩 Tebak sekarang! (${durSec} dtk • ${activeTargetLines} garis)`
            : `🧩 Tebak sekarang! (Kecepatan ${config.quizSpeed || 10} • ${activeTargetLines} garis)`;
          updateQuizStageHud(true);
          notifyHostQuizTts('quiz_start', job.quizHint || '', '', job.quizRound || 1, durSec);
        } else {
          const sizeDesc = jobSize === 'small' ? 'Kecil 50%' : 'Besar 100%';
          statusText.textContent = job.isFullColor
            ? `🌈 Merajut Full Color (${sizeDesc})...`
            : `🧵 Merajut Hitam-Putih (${sizeDesc})...`;
        }
        updateProgressUi();
        renderCompositeFrame();
        prefetchQueuedJobs();
        if (!job.isQuiz && !job.isChampionReward) {
          notifyHostStringArtLifecycle('start', job);
        }
      }

      function finishActiveJob(isFromReplay) {
        if (!activeJob) return;
        status = 'completed';
        visibleLineLimit = -1;
        const nowMs = performance.now();
        const qDelaySec = Math.max(0, Number.isFinite(Number(config.queueDelaySec)) ? Number(config.queueDelaySec) : 0);
        const sDelaySec = Math.max(0, Number.isFinite(Number(config.showcaseSec)) ? Number(config.showcaseSec) : 3);
        queueNextAtMs = nowMs + qDelaySec * 1000;
        showcaseUntilMs = nowMs + sDelaySec * 1000;

        boardShell.classList.remove('completed-pulse');
        void boardShell.offsetWidth;
        boardShell.classList.add('completed-pulse');

        renderCompositeFrame();
        updateProgressUi();
        playCompleteChime(activeJob.isFullColor);

        if (activeJob.isQuiz && !isFromReplay) {
          const answerText = activeJob.quizAnswer || 'Misteri';
          statusText.textContent = `🎉 JAWABAN: ${answerText}`;
          donorAvatar.src = activePreviewUrl || QUIZ_MYSTERY_SVG;
          refPreviewImg.src = activePreviewUrl || QUIZ_MYSTERY_SVG;
          refPreviewChip.classList.add('visible');
          showQuizRevealCard(activeJob, nowMs);
          renderQuizLeaderboardViews();
          const topW = quizRoundWinners[0] || null;
          notifyHostQuizTts(
            'quiz_reveal',
            answerText,
            topW ? topW.username : '',
            topW ? topW.points : 0,
            quizRoundWinners.length
          );
          return;
        }

        statusText.textContent = `✨ Selesai! Karya String Art untuk ${activeJob.username}`;
        if (!isFromReplay) {
          saveToGallery(activeJob);
          notifyHostStringArtLifecycle('complete', activeJob);
        }
        prefetchQueuedJobs();
      }

      function saveToGallery(job) {
        try {
          const thumbDataUrl = canvas.toDataURL('image/jpeg', 0.72);
          galleryHistory.unshift({
            username: job.username,
            giftLabel: job.giftLabel,
            isFullColor: job.isFullColor,
            colorMode: activeColorMode,
            canvasSize: activeCanvasSize,
            lineWeight: activeLineWeight,
            pinCount: pins.length,
            previewUrl: activePreviewUrl || DEFAULT_AVATAR_SVG,
            thumb: thumbDataUrl,
            linesCount: lines.length,
            lines: lines.slice()
          });
          if (galleryHistory.length > 6) galleryHistory.pop();
          renderGallery();
        } catch (e) {}
      }

      function renderGallery() {
        galleryRow.innerHTML = '';
        galleryHistory.forEach((item) => {
          const chip = document.createElement('div');
          chip.className = 'gallery-chip' + (item.isFullColor ? ' color' : '');
          const szTag = item.canvasSize === 'small' ? '50%' : '100%';
          chip.title = `Putar ulang karya ${item.username} (${szTag})`;
          chip.innerHTML = `<img class="gallery-thumb" src="${item.thumb}" alt=""><span class="gallery-name">▶ ${escapeHtml(item.username)}</span>`;
          chip.addEventListener('click', () => {
            ensureAudio();
            loadGalleryItemToDisplay(item);
          });
          galleryRow.appendChild(chip);
        });
      }

      function escapeHtml(str) {
        return String(str || '').replace(/[&<>"']/g, (m) => ({
          '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[m]);
      }

      function computeJobPriority(job) {
        let score = 0;
        if (job.triggerType === 'gift') score += 300 + Math.min(500, job.totalCoins || 1);
        else if (job.triggerType === 'follow') score += 160;
        else if (job.triggerType === 'share') score += 150;
        else if (job.triggerType === 'like') score += 120;
        else if (job.triggerType === 'chat') score += 110;
        else score += 60; // join
        if (job.canvasSize === 'large') score += 80;
        if (job.isFullColor) score += 50;
        return score;
      }

      function enqueueJob(job) {
        job.priorityScore = computeJobPriority(job);
        if (jobQueue.length >= 30) jobQueue.pop();
        if (config.priorityVip) {
          const idx = jobQueue.findIndex((j) => (j.priorityScore || 0) < job.priorityScore);
          if (idx >= 0) jobQueue.splice(idx, 0, job);
          else jobQueue.push(job);
        } else {
          jobQueue.push(job);
        }
        updateQueueUi();

        // Incoming live trigger immediately preempts idle, replay, or finished showcase
        const canStartNow = status === 'idle' ||
          status === 'replaying' ||
          status === 'paused_replay' ||
          (status === 'completed' && performance.now() >= queueNextAtMs);
        if (canStartNow) {
          const next = jobQueue.shift();
          updateQueueUi();
          if (next) startJob(next);
        } else {
          prefetchQueuedJobs();
          const szDesc = job.canvasSize === 'small' ? 'Kecil 50%' : 'Besar';
          showToast(job.isFullColor
            ? `🌈 Antrean Full Color (${szDesc}): ${job.username}`
            : `🧵 Antrean (#${jobQueue.length} • ${szDesc}): ${job.username}`);
        }
      }

      function clearBoardToIdle() {
        activeJob = null;
        status = 'idle';
        lines = [];
        visibleLineLimit = -1;
        channels = [];
        jobQueue.length = 0;
        updateQueueUi();
        ensurePinsReady(config.pinCount);
        applyBoardSize('large', false);
        clearThreadBuffer();
        resetHandAnimStates();
        renderCompositeFrame();
        idleCta.classList.remove('hidden');
        refPreviewChip.classList.remove('visible');
        channelBar.classList.remove('visible');
        donorBanner.classList.remove('mode-mono', 'mode-color');
        donorName.textContent = 'Menunggu Interaksi Penonton...';
        donorGift.textContent = 'Komen (hadir / ikutan / mau) untuk antre, atau kirim Gift untuk versi Warna!';
        donorAvatar.src = DEFAULT_AVATAR_SVG;
        modeBadge.className = 'mode-badge idle';
        modeBadge.textContent = 'SIAP';
        statusText.textContent = 'Siap merajut String Art lingkaran';
        const firstEnabled = config.triggerRules.find((r) => r.enabled);
        lineCounter.textContent = `0 / ${firstEnabled ? firstEnabled.lines : 2000} garis`;
        progressFill.style.width = '0%';
        updatePlayBarUi();
        notifyHostStringArtLifecycle('idle', null);
      }

      /* =====================================================================
         7. MAIN 60 FPS ANIMATION LOOP (INCLUDING TEBAK GAMBAR TIME PACING)
         ===================================================================== */
      let stringArtLastRenderMs = 0;
      const STRING_ART_LIVE_INTERVAL_MS = 1000 / 30;

      function animationLoop(now) {
        requestAnimationFrame(animationLoop);
        if (document.hidden) {
          stringArtLastRenderMs = now;
          return;
        }
        if (stringArtLastRenderMs > 0 && (now - stringArtLastRenderMs) < (STRING_ART_LIVE_INTERVAL_MS - 1.5)) {
          return;
        }
        stringArtLastRenderMs = (stringArtLastRenderMs > 0 && (now - stringArtLastRenderMs) <= STRING_ART_LIVE_INTERVAL_MS * 2.5)
          ? (stringArtLastRenderMs + STRING_ART_LIVE_INTERVAL_MS)
          : now;

        if (status === 'generating' && channels.length > 0) {
          let stepsTarget = 0;
          let frameBudgetMs = 20;

          if (activeJob && activeJob.isQuiz) {
            const durSec = Math.max(0, parseInt(config.quizDurationSec, 10) || 0);
            const dtMs = Math.max(4, Math.min(80, now - (quizLastFramePerfMs || now)));
            quizLastFramePerfMs = now;

            if (durSec > 0) {
              // Pace-locked weaving: finishes 5000 lines smoothly in exactly durSec seconds across 60Hz/90Hz/120Hz displays
              const elapsedMs = Math.max(0, now - quizRoundStartPerfMs);
              const totalMs = durSec * 1000;
              const desiredLines = elapsedMs >= totalMs
                ? activeTargetLines
                : Math.min(activeTargetLines, Math.floor((elapsedMs / totalMs) * activeTargetLines));
              stepsTarget = Math.min(80, Math.max(0, desiredLines - lines.length));
              frameBudgetMs = 22;
            } else {
              // Pure speed mode normalized to 60 FPS (default quizSpeed = 10 lines/frame -> ~8.3–14s for 5000 lines)
              const qSpeed = Math.max(1, Math.min(150, parseInt(config.quizSpeed, 10) || 10));
              quizWeaveAccumulator += qSpeed * (dtMs / 16.667);
              stepsTarget = Math.min(100, Math.floor(quizWeaveAccumulator));
              quizWeaveAccumulator -= stepsTarget;
              frameBudgetMs = qSpeed >= 60 ? 26 : 20;
            }
          } else {
            // 2x steps per 30 FPS tick preserves exact 60 FPS completion speed at half the GPU renders
            stepsTarget = Math.max(20, (parseInt(config.linesPerFrame, 10) || 80) * 2);
            frameBudgetMs = stepsTarget >= 240 ? 28 : stepsTarget >= 120 ? 24 : 20;
          }

          const budgetStart = performance.now();
          let anyProgress = false;
          let channelExhausted = false;

          for (let s = 0; s < stepsTarget; s++) {
            if (lines.length >= activeTargetLines) break;
            const ch = channels[channelCursor % channels.length];
            channelCursor++;
            if (stepGreedyChannel(ch)) {
              anyProgress = true;
            } else {
              channelExhausted = true;
            }
            if ((s & 3) === 3 && (performance.now() - budgetStart > frameBudgetMs)) break;
          }

          if (anyProgress) {
            playWeaveTick(activeColorMode !== 'black');
            updateProgressUi(true);
            renderCompositeFrame();
            if (!midProgressSpokenForJob && activeJob && !activeJob.isQuiz && lines.length >= activeTargetLines * 0.48 && lines.length < activeTargetLines * 0.85) {
              midProgressSpokenForJob = true;
              notifyHostStringArtLifecycle('progress', activeJob);
            }
          }

          if (activeJob && activeJob.isQuiz && (now - quizLastHudTickMs >= 95)) {
            quizLastHudTickMs = now;
            updateQuizStageHud(false);

            // Live 5-stage Host narration milestones during Tebak Gambar weaving
            const qProg = activeTargetLines > 0 ? (lines.length / activeTargetLines) : 0;
            const qDur = Math.max(0, parseInt(config.quizDurationSec, 10) || 0);
            const qElapsed = quizRoundStartPerfMs > 0 ? Math.max(0, (now - quizRoundStartPerfMs) / 1000) : 0;
            const qRemain = qDur > 0 ? Math.max(0, qDur - qElapsed) : -1;

            if (!quizMidSpoken && qProg >= 0.40 && qProg < 0.65) {
              quizMidSpoken = true;
              const g1 = quizRecentGuesses[0] || '';
              const g2 = quizRecentGuesses[1] || '';
              const guessPair = g1 ? (g2 ? `${g1}|${g2}` : g1) : '';
              notifyHostQuizTts('quiz_mid', activeJob.quizHint || '', guessPair, 0, 0);
            } else if (!quizTwistSpoken && qProg >= 0.70 && qProg < 0.87) {
              quizTwistSpoken = true;
              notifyHostQuizTts('quiz_twist', quizLastWrongGuess || '', '', 0, 0);
            } else if (!quizCountdownSpoken && ((qRemain >= 0 && qRemain <= 5.2 && qRemain > 0.8) || (qRemain < 0 && qProg >= 0.88 && qProg < 0.98))) {
              quizCountdownSpoken = true;
              notifyHostQuizTts('quiz_countdown', '', '', 0, 0);
            }
          }

          const finishedByCount = lines.length >= activeTargetLines;
          const finishedByExhaustion = stepsTarget > 0 && !anyProgress && channelExhausted;
          if (finishedByCount || finishedByExhaustion) {
            finishActiveJob(false);
          }
        } else if (status === 'replaying' && lines.length > 0) {
          // Instant zero-compute 30 FPS live-paced replay of saved String Art lines (2x stepCount keeps identical speed)
          const stepCount = Math.max(16, (parseInt(config.linesPerFrame, 10) || 80) * 2);
          visibleLineLimit = Math.min(lines.length, Math.max(0, visibleLineLimit) + stepCount);
          playWeaveTick(activeColorMode !== 'black');
          updateProgressUi(true);
          renderCompositeFrame();

          if (visibleLineLimit >= lines.length) {
            finishActiveJob(true);
          }
        } else if (status === 'completed') {
          if (activeJob && activeJob.isQuiz && config.quizModeEnabled) {
            if (quizRevealUntilMs > 0) {
              const remainMs = Math.max(0, quizRevealUntilMs - now);
              const remainSec = Math.ceil(remainMs / 1000);
              if (config.quizAutoNext && quizItems.length > 0) {
                quizRevealCountdown.textContent = remainSec > 0
                  ? `Soal berikutnya dalam ${remainSec} dtk...`
                  : 'Memulai soal berikutnya...';
                if (remainMs <= 0) {
                  quizRevealUntilMs = 0;
                  startNextQuizRound();
                }
              } else {
                quizRevealCountdown.textContent = 'Klik Lanjut untuk soal berikutnya';
              }
            }
          } else if (jobQueue.length > 0 && now >= queueNextAtMs) {
            const next = jobQueue.shift();
            updateQueueUi();
            if (next) startJob(next);
          } else if (loopReplay && jobQueue.length === 0 && lines.length > 0 && now >= showcaseUntilMs) {
            // Auto-loop latest artwork smoothly while waiting for new viewer gifts
            startReplayDisplay(true);
          }
        }
      }

      /* =====================================================================
         8. TIKTOK CUSTOM TRIGGER RULE MATCHING & SOCKET.IO
         ===================================================================== */
      const TRIGGER_META = {
        gift: { icon: '🎁', label: 'GIFT', desc: 'Kirim Gift' },
        join: { icon: '👋', label: 'JOIN', desc: 'Masuk Room' },
        follow: { icon: '⭐', label: 'FOLLOW', desc: 'Follow Akun' },
        share: { icon: '🚀', label: 'SHARE', desc: 'Share Live' },
        like: { icon: '❤️', label: 'LIKE', desc: 'Tap-Tap Like' },
        chat: { icon: '💬', label: 'CHAT', desc: 'Komentar' }
      };

      const recentEvents = new Map();

      function isDuplicateEvent(sig, windowMs) {
        const now = Date.now();
        const ttl = windowMs || 3500;
        const prev = recentEvents.get(sig);
        if (prev && (now - prev) < ttl) return true;
        recentEvents.set(sig, now);
        if (recentEvents.size > 120) {
          for (const [k, ts] of recentEvents.entries()) {
            if (now - ts > 12000) recentEvents.delete(k);
          }
        }
        return false;
      }

      function parseKeywordList(raw) {
        return String(raw || '')
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
      }

      function matchesAnyKeyword(value, list) {
        if (!list.length) return false;
        const lower = String(value || '').trim().toLowerCase();
        return list.some((item) => lower === item || lower.includes(item));
      }

      function normalizeEventType(rawType) {
        const t = String(rawType || '').trim().toLowerCase();
        if (t === 'gift') return 'gift';
        if (t === 'join' || t === 'member' || t === 'viewer-join') return 'join';
        if (t === 'follow') return 'follow';
        if (t === 'share' || t === 'copylink') return 'share';
        if (t === 'like') return 'like';
        if (t === 'chat' || t === 'comment') return 'chat';
        return '';
      }

      function evaluateTriggerRule(eventType, info) {
        const candidates = [];
        config.triggerRules.forEach((rule, index) => {
          if (!rule.enabled || rule.triggerType !== eventType) return;
          let matched = false;
          let specificity = 0;

          if (eventType === 'gift') {
            const giftList = parseKeywordList(rule.giftName);
            const minC = Math.max(1, Number(rule.minCoins) || 1);
            if (giftList.length > 0) {
              const nameHit = matchesAnyKeyword(info.giftName, giftList);
              const coinHit = info.totalCoins >= minC;
              // Match specific gift name (or if minCoins > 1, allow either named gift OR >= minCoins threshold)
              if (nameHit) {
                matched = true;
                specificity = 1000 + minC;
              } else if (minC > 1 && coinHit) {
                matched = true;
                specificity = 500 + minC;
              }
            } else if (info.totalCoins >= minC) {
              matched = true;
              specificity = 200 + minC;
            }
          } else if (eventType === 'like') {
            const minL = Math.max(1, Number(rule.minLikes) || 1);
            if (info.likeCount >= minL) {
              matched = true;
              specificity = 100 + minL;
            }
          } else if (eventType === 'chat') {
            const kwList = parseKeywordList(rule.chatKeyword);
            if (kwList.length > 0) {
              if (matchesAnyKeyword(info.comment, kwList)) {
                matched = true;
                specificity = 500;
              }
            } else {
              matched = true;
              specificity = 100;
            }
          } else {
            // join, follow, share
            matched = true;
            specificity = 100;
          }

          if (matched) {
            if (rule.colorStyle === 'color') specificity += 20;
            if (rule.canvasSize === 'large') specificity += 10;
            candidates.push({ rule, specificity, index });
          }
        });

        if (!candidates.length) return null;
        candidates.sort((a, b) => (b.specificity - a.specificity) || (a.index - b.index));
        return candidates[0].rule;
      }

      function handleIncomingEvent(rawType, data) {
        if (!data || typeof data !== 'object') return;
        const eventType = normalizeEventType(rawType);
        if (!eventType) return;

        const name = data.nickname || data.uniqueId || data.username || data.nickName || 'Penonton';
        const uid = data.uniqueId || data.userId || name;
        const avatar = data.profilePic || data.profilePictureUrl || data.profilePicUrl || data.avatarUrl || '';
        const msgId = data.msgId || '';

        const info = {
          giftName: data.giftName || 'Gift',
          totalCoins: Math.max(1, parseInt(data.diamondCount || data.coinCount || data.coins, 10) || 1) *
            Math.max(1, parseInt(data.repeatCount || data.count, 10) || 1),
          repeatCount: Math.max(1, parseInt(data.repeatCount || data.count, 10) || 1),
          likeCount: Math.max(1, parseInt(data.likeCount || data.count, 10) || 1),
          comment: String(data.comment || data.message || '').trim()
        };

        // Dedupe overlapping server/native broadcasts (e.g. viewer-join + member + join)
        let dedupeSig = '';
        let dedupeMs = 3500;
        if (eventType === 'gift') {
          dedupeSig = `gift|${msgId}|${uid}|${info.giftName}|${info.totalCoins}`;
          dedupeMs = 3500;
        } else if (eventType === 'join') {
          dedupeSig = `join|${uid}`;
          dedupeMs = 8000;
        } else if (eventType === 'follow') {
          dedupeSig = `follow|${uid}`;
          dedupeMs = 8000;
        } else if (eventType === 'share') {
          dedupeSig = `share|${uid}`;
          dedupeMs = 5000;
        } else if (eventType === 'like') {
          dedupeSig = `like|${uid}|${info.likeCount}`;
          dedupeMs = 2500;
        } else if (eventType === 'chat') {
          dedupeSig = `chat|${msgId || uid}|${info.comment}`;
          dedupeMs = 2500;
        }
        if (isDuplicateEvent(dedupeSig, dedupeMs)) return;

        // MODE TEBAK GAMBAR INTERCEPT: Evaluate viewer chat comments as quiz guesses!
        if (config.quizModeEnabled) {
          if (eventType === 'chat' && activeJob && activeJob.isQuiz && status === 'generating') {
            evaluateQuizGuess(uid, name, avatar, info.comment);
          }
          // While Mode Tebak Gambar is active, prevent regular triggers from hijacking the quiz canvas
          return;
        }

        const matchedRule = evaluateTriggerRule(eventType, info);
        if (!matchedRule) return;

        const szText = matchedRule.canvasSize === 'small' ? 'Kecil 50%' : 'Besar 100%';
        let actionLabel = '';
        if (eventType === 'gift') {
          actionLabel = `🎁 ${info.giftName} x${info.repeatCount} (${info.totalCoins} koin) • ${szText}`;
        } else if (eventType === 'join') {
          actionLabel = `👋 Bergabung ke Live • Kanvas ${szText}`;
        } else if (eventType === 'follow') {
          actionLabel = `⭐ Follow Host! • Kanvas ${szText}`;
        } else if (eventType === 'share') {
          actionLabel = `🚀 Share Live! • Kanvas ${szText}`;
        } else if (eventType === 'like') {
          actionLabel = `❤️ Tap-Tap ${info.likeCount} Like • Kanvas ${szText}`;
        } else if (eventType === 'chat') {
          const shortMsg = info.comment.length > 26 ? info.comment.slice(0, 26) + '…' : info.comment;
          actionLabel = `💬 "${shortMsg}" • Kanvas ${szText}`;
        }

        enqueueJob({
          triggerType: eventType,
          username: name,
          avatarUrl: avatar,
          giftName: info.giftName,
          totalCoins: eventType === 'gift' ? info.totalCoins : 0,
          giftLabel: actionLabel,
          isFullColor: matchedRule.colorStyle === 'color',
          targetLines: matchedRule.lines,
          pinCount: matchedRule.pinCount || getDefaultPinForSize(matchedRule.canvasSize),
          canvasSize: matchedRule.canvasSize
        });
      }

      // Native WebView injection hook (matching other mini-games in this app)
      window.triggerSocketEvent = function (type, rawData) {
        try {
          const parsed = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
          handleIncomingEvent(type, parsed);
        } catch (e) {}
      };

      let socket = null;
      function connectRoom(roomName) {
        currentRoom = String(roomName || '').replace(/^@/, '').trim();
        document.getElementById('inpRoomName').value = currentRoom;
        if (socket) {
          try { socket.disconnect(); } catch (e) {}
          socket = null;
        }
        if (!currentRoom) {
          roomLabel.textContent = 'Mode Demo (Belum isi room)';
          connDot.classList.remove('online');
          return;
        }
        roomLabel.textContent = `Menghubungkan @${currentRoom}...`;
        if (typeof io !== 'function') return;

        try {
          socket = io(SERVER_HOST, {
            query: { room: currentRoom },
            transports: ['websocket', 'polling'],
            reconnection: true
          });
          socket.on('connect', () => {
            connDot.classList.add('online');
            roomLabel.textContent = `LIVE @${currentRoom}`;
            showToast(`✅ Terhubung ke @${currentRoom}`);
          });
          socket.on('disconnect', () => {
            connDot.classList.remove('online');
            roomLabel.textContent = `Terputus (@${currentRoom})`;
          });
          socket.on('gift', (d) => handleIncomingEvent('gift', d));
          socket.on('viewer-join', (d) => handleIncomingEvent('viewer-join', d));
          socket.on('member', (d) => handleIncomingEvent('member', d));
          socket.on('join', (d) => handleIncomingEvent('join', d));
          socket.on('follow', (d) => handleIncomingEvent('follow', d));
          socket.on('share', (d) => handleIncomingEvent('share', d));
          socket.on('copylink', (d) => handleIncomingEvent('copylink', d));
          socket.on('like', (d) => handleIncomingEvent('like', d));
          socket.on('chat', (d) => handleIncomingEvent('chat', d));
        } catch (e) {}
      }

      /* =====================================================================
         9. SETTINGS UI & CUSTOM TRIGGER RULES CRUD
         ===================================================================== */
      let editingRuleId = null;

      function formatRuleConditionSummary(rule) {
        if (rule.triggerType === 'gift') {
          const list = parseKeywordList(rule.giftName);
          if (list.length > 0) {
            const shown = list.slice(0, 2).join(', ') + (list.length > 2 ? '…' : '');
            return rule.minCoins > 1 ? `${shown} / ≥${rule.minCoins} koin` : shown;
          }
          return `Semua Gift ≥ ${rule.minCoins} Koin`;
        }
        if (rule.triggerType === 'like') return `Tap ≥ ${rule.minLikes} Like`;
        if (rule.triggerType === 'chat') {
          return rule.chatKeyword ? `Kata: "${rule.chatKeyword}"` : 'Semua Komentar';
        }
        if (rule.triggerType === 'join') return 'Penonton Masuk Live';
        if (rule.triggerType === 'follow') return 'Penonton Follow Host';
        if (rule.triggerType === 'share') return 'Penonton Share Live';
        return '';
      }

      function formatRuleLegendShort(rule) {
        const meta = TRIGGER_META[rule.triggerType] || TRIGGER_META.gift;
        const colIcon = rule.colorStyle === 'color' ? '🌈' : '⚫';
        const szTxt = rule.canvasSize === 'small' ? '50%' : '100%';
        if (rule.triggerType === 'gift') {
          const list = parseKeywordList(rule.giftName);
          const cond = list.length > 0 ? list[0] : `≥${rule.minCoins}k`;
          return `${meta.icon} ${cond} → ${colIcon} ${szTxt}`;
        }
        if (rule.triggerType === 'like') return `${meta.icon} ≥${rule.minLikes} → ${colIcon} ${szTxt}`;
        if (rule.triggerType === 'chat' && rule.chatKeyword) return `${meta.icon} "${rule.chatKeyword}" → ${colIcon} ${szTxt}`;
        return `${meta.icon} ${meta.label} → ${colIcon} ${szTxt}`;
      }

      function applyVisualConfig() {
        stageRoot.classList.toggle('transparent-bg', !!config.transparentBg);
        channelBar.classList.toggle('visible', activeColorMode !== 'black' && status !== 'idle' && !!config.showChannelFilter);
        if (!config.showHandAnim) {
          clearHandOverlay();
        } else if (lines.length > 0) {
          renderCompositeFrame();
        }
      }

      function updateTriggerLegend() {
        const activeRules = config.triggerRules.filter((r) => r.enabled);
        triggerLegend.innerHTML = '';
        idleRulesList.innerHTML = '';

        if (!activeRules.length) {
          triggerLegend.innerHTML = '<div class="legend-pill"><span>⚠️ Belum ada aturan trigger aktif (buka ⚙️)</span></div>';
          idleRulesList.innerHTML = '<div class="idle-rule-pill">Buka ⚙️ untuk mengaktifkan aturan trigger</div>';
          return;
        }

        activeRules.forEach((rule) => {
          const pill = document.createElement('div');
          pill.className = 'legend-pill' +
            (rule.colorStyle === 'color' ? ' color' : '') +
            (rule.canvasSize === 'small' ? ' small-tag' : '');
          pill.innerHTML = `<span>${escapeHtml(formatRuleLegendShort(rule))}</span>`;
          triggerLegend.appendChild(pill);
        });

        activeRules.slice(0, 4).forEach((rule) => {
          const meta = TRIGGER_META[rule.triggerType] || TRIGGER_META.gift;
          const colLabel = rule.colorStyle === 'color' ? 'Full Color' : 'Hitam-Putih';
          const szLabel = rule.canvasSize === 'small' ? 'Kecil 50%' : 'Besar';
          const pinVal = rule.pinCount || getDefaultPinForSize(rule.canvasSize);
          const row = document.createElement('div');
          row.className = 'idle-rule-pill' + (rule.colorStyle === 'color' ? ' vip' : '');
          row.textContent = `${meta.icon} ${meta.label}: ${colLabel} • ${szLabel} (${rule.lines}g / ${pinVal} pin)`;
          idleRulesList.appendChild(row);
        });
      }

      function updateRuleEditorConditionVisibility() {
        const t = document.getElementById('edRuleType').value;
        document.getElementById('edCondGift').style.display = t === 'gift' ? 'grid' : 'none';
        document.getElementById('edCondLike').style.display = t === 'like' ? 'flex' : 'none';
        document.getElementById('edCondChat').style.display = t === 'chat' ? 'flex' : 'none';
        const instantHint = document.getElementById('edCondInstant');
        if (t === 'join') {
          instantHint.style.display = 'block';
          instantHint.textContent = '👋 Aktif otomatis saat penonton Join / masuk ke Live.';
        } else if (t === 'follow') {
          instantHint.style.display = 'block';
          instantHint.textContent = '⭐ Aktif otomatis saat penonton Follow akun Host.';
        } else if (t === 'share') {
          instantHint.style.display = 'block';
          instantHint.textContent = '🚀 Aktif otomatis saat penonton Share / salin link Live.';
        } else {
          instantHint.style.display = 'none';
        }
      }

      function setEditorPinUi(pinVal) {
        const clamped = Math.max(40, Math.min(360, parseInt(pinVal, 10) || 120));
        document.getElementById('edRulePins').value = String(clamped);
        document.getElementById('edRulePinsLbl').textContent = `${clamped} pin`;
      }

      function resetRuleEditor() {
        editingRuleId = null;
        document.getElementById('ruleEditorBox').classList.remove('editing');
        document.getElementById('ruleEditorTitle').textContent = '➕ TAMBAH ATURAN TRIGGER BARU';
        document.getElementById('btnSaveRule').textContent = '➕ TAMBAH ATURAN';
        document.getElementById('btnCancelEditRule').style.display = 'none';
        document.getElementById('edRuleType').value = 'join';
        document.getElementById('edGiftName').value = '';
        document.getElementById('edMinCoins').value = '1';
        document.getElementById('edMinLikes').value = '10';
        document.getElementById('edChatKeyword').value = '';
        document.getElementById('edRuleLines').value = '3000';
        document.getElementById('edRuleLinesLbl').textContent = '3000 garis';
        document.getElementById('edRuleColor').value = 'mono';
        document.getElementById('edRuleSize').value = 'small';
        setEditorPinUi(getDefaultPinForSize('small'));
        updateRuleEditorConditionVisibility();
      }

      function openRuleForEdit(ruleId) {
        const rule = config.triggerRules.find((r) => r.id === ruleId);
        if (!rule) return;
        editingRuleId = rule.id;
        document.getElementById('ruleEditorBox').classList.add('editing');
        document.getElementById('ruleEditorTitle').textContent = '✏️ EDIT ATURAN TRIGGER';
        document.getElementById('btnSaveRule').textContent = '✅ SIMPAN PERUBAHAN ATURAN';
        document.getElementById('btnCancelEditRule').style.display = 'flex';

        document.getElementById('edRuleType').value = rule.triggerType;
        document.getElementById('edGiftName').value = rule.giftName || '';
        document.getElementById('edMinCoins').value = String(rule.minCoins || 1);
        document.getElementById('edMinLikes').value = String(rule.minLikes || 10);
        document.getElementById('edChatKeyword').value = rule.chatKeyword || '';
        document.getElementById('edRuleLines').value = String(rule.lines);
        document.getElementById('edRuleLinesLbl').textContent = `${rule.lines} garis`;
        document.getElementById('edRuleColor').value = rule.colorStyle;
        document.getElementById('edRuleSize').value = rule.canvasSize;
        setEditorPinUi(rule.pinCount || getDefaultPinForSize(rule.canvasSize));
        updateRuleEditorConditionVisibility();
        document.getElementById('ruleEditorBox').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }

      function testRuleNow(rule) {
        ensureAudio();
        readFormIntoConfig();
        saveSettings(false);
        settingsModal.classList.remove('open');
        const meta = TRIGGER_META[rule.triggerType] || TRIGGER_META.gift;
        const demoNames = ['Andi_Art', 'Siti_Live', 'Sultan_VIP', 'Nadia_Glow', 'Budi_Pro'];
        const chosen = demoNames[Math.floor(Math.random() * demoNames.length)];
        const szDesc = rule.canvasSize === 'small' ? 'Kecil 50%' : 'Besar 100%';
        const colDesc = rule.colorStyle === 'color' ? 'Full Color' : 'Hitam-Putih';
        const pinVal = rule.pinCount || getDefaultPinForSize(rule.canvasSize);
        startJob({
          triggerType: rule.triggerType,
          username: chosen,
          avatarUrl: customTestPhotoDataUrl,
          giftName: rule.giftName || 'Gift',
          totalCoins: rule.minCoins || 1,
          giftLabel: `${meta.icon} Tes ${meta.label} • ${colDesc} • ${szDesc} (${pinVal} pin)`,
          isFullColor: rule.colorStyle === 'color',
          targetLines: rule.lines,
          pinCount: pinVal,
          canvasSize: rule.canvasSize
        });
      }

      function renderTriggerRulesList() {
        const listEl = document.getElementById('triggerRulesList');
        const countEl = document.getElementById('ruleCountLbl');
        countEl.textContent = String(config.triggerRules.length);
        listEl.innerHTML = '';

        if (!config.triggerRules.length) {
          listEl.innerHTML = '<div class="rule-empty">Belum ada aturan trigger. Tambahkan aturan baru di bawah ini.</div>';
          return;
        }

        config.triggerRules.forEach((rule) => {
          const meta = TRIGGER_META[rule.triggerType] || TRIGGER_META.gift;
          const isColor = rule.colorStyle === 'color';
          const isSmall = rule.canvasSize === 'small';
          const pinVal = rule.pinCount || getDefaultPinForSize(rule.canvasSize);
          const card = document.createElement('div');
          card.className = 'rule-card' + (isColor ? ' is-color' : '') + (rule.enabled ? '' : ' disabled');

          card.innerHTML =
            `<div class="rule-card-top">` +
              `<div class="rule-title-group">` +
                `<span class="rule-type-badge ${rule.triggerType}">${meta.icon} ${meta.label}</span>` +
                `<span class="rule-cond-text">${escapeHtml(formatRuleConditionSummary(rule))}</span>` +
              `</div>` +
              `<input type="checkbox" class="rule-toggle-chk" ${rule.enabled ? 'checked' : ''} title="Aktif / Nonaktif">` +
            `</div>` +
            `<div class="rule-chips">` +
              `<span class="rule-chip ${isColor ? 'color' : 'mono'}">${isColor ? '🌈 Full Color' : '⚫ Hitam-Putih'}</span>` +
              `<span class="rule-chip ${isSmall ? 'small' : 'large'}">${isSmall ? '📐 Kecil (50%)' : '🖼️ Besar (100%)'}</span>` +
              `<span class="rule-chip">📌 ${pinVal} pin</span>` +
              `<span class="rule-chip">🧵 ${rule.lines} garis</span>` +
            `</div>` +
            `<div class="rule-actions">` +
              `<span class="hint-text" style="font-size:9px;">${rule.enabled ? 'Aktif saat Live' : 'Nonaktif'}</span>` +
              `<div class="rule-btns">` +
                `<button type="button" class="rule-mini-btn test">▶ Tes</button>` +
                `<button type="button" class="rule-mini-btn edit">✏️ Edit</button>` +
                `<button type="button" class="rule-mini-btn del">🗑️</button>` +
              `</div>` +
            `</div>`;

          card.querySelector('.rule-toggle-chk').addEventListener('change', (e) => {
            rule.enabled = e.target.checked;
            renderTriggerRulesList();
            saveSettings(true, rule.enabled ? `✅ Aturan ${meta.label} diaktifkan` : `⏸️ Aturan ${meta.label} dinonaktifkan`);
          });
          card.querySelector('.rule-mini-btn.test').addEventListener('click', () => testRuleNow(rule));
          card.querySelector('.rule-mini-btn.edit').addEventListener('click', () => openRuleForEdit(rule.id));
          card.querySelector('.rule-mini-btn.del').addEventListener('click', () => {
            config.triggerRules = config.triggerRules.filter((r) => r.id !== rule.id);
            if (editingRuleId === rule.id) resetRuleEditor();
            renderTriggerRulesList();
            saveSettings(true, `🗑️ Aturan ${meta.label} dihapus & tersimpan`);
          });

          listEl.appendChild(card);
        });
      }

      function saveRuleFromEditor() {
        const rawLines = parseInt(document.getElementById('edRuleLines').value, 10) || 2000;
        const clampedLines = Math.max(400, Math.min(8000, rawLines));
        const chosenSize = document.getElementById('edRuleSize').value === 'small' ? 'small' : 'large';
        const rawPins = parseInt(document.getElementById('edRulePins').value, 10) ||
          getDefaultPinForSize(chosenSize);
        const clampedPins = Math.max(40, Math.min(360, rawPins));
        const newRuleData = sanitizeRule({
          id: editingRuleId || `rule_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          enabled: true,
          triggerType: document.getElementById('edRuleType').value,
          giftName: document.getElementById('edGiftName').value.trim(),
          minCoins: parseInt(document.getElementById('edMinCoins').value, 10) || 1,
          minLikes: parseInt(document.getElementById('edMinLikes').value, 10) || 10,
          chatKeyword: document.getElementById('edChatKeyword').value.trim(),
          lines: clampedLines,
          pinCount: clampedPins,
          colorStyle: document.getElementById('edRuleColor').value,
          canvasSize: chosenSize
        });

        const meta = TRIGGER_META[newRuleData.triggerType] || TRIGGER_META.gift;
        if (editingRuleId) {
          const idx = config.triggerRules.findIndex((r) => r.id === editingRuleId);
          if (idx >= 0) {
            newRuleData.enabled = config.triggerRules[idx].enabled;
            config.triggerRules[idx] = newRuleData;
          } else {
            config.triggerRules.push(newRuleData);
          }
          resetRuleEditor();
          renderTriggerRulesList();
          saveSettings(true, `✅ Aturan ${meta.label} diperbarui & tersimpan!`);
        } else {
          config.triggerRules.push(newRuleData);
          resetRuleEditor();
          renderTriggerRulesList();
          saveSettings(true, `➕ Aturan ${meta.label} ditambahkan & tersimpan!`);
        }
      }

      function syncFormFromConfig() {
        document.getElementById('selColorMode').value = config.colorMode || 'cmyk';

        document.getElementById('rngPinCount').value = config.pinCount;
        document.getElementById('lblPinCount').textContent = `${config.pinCount} pin`;
        document.getElementById('rngSmallPinCount').value = config.smallPinCount || 120;
        document.getElementById('lblSmallPinCount').textContent = `${config.smallPinCount || 120} pin`;
        document.getElementById('rngLineWeight').value = config.lineWeight;
        document.getElementById('lblLineWeight').textContent = String(config.lineWeight);
        const speedVal = Math.max(10, Math.min(300, parseInt(config.linesPerFrame, 10) || 80));
        document.getElementById('rngSpeed').value = speedVal;
        document.getElementById('lblSpeed').textContent = `${speedVal} garis/frame`;
        const qDelayVal = Number.isFinite(Number(config.queueDelaySec)) ? Math.max(0, Number(config.queueDelaySec)) : 0;
        document.getElementById('rngQueueDelaySec').value = qDelayVal;
        document.getElementById('lblQueueDelaySec').textContent = qDelayVal <= 0 ? 'Langsung (0 dtk)' : `${qDelayVal} detik`;
        const sDelayVal = Number.isFinite(Number(config.showcaseSec)) ? Math.max(0, Number(config.showcaseSec)) : 3;
        document.getElementById('rngShowcaseSec').value = sDelayVal;
        document.getElementById('lblShowcaseSec').textContent = sDelayVal <= 0 ? 'Langsung (0 dtk)' : `${sDelayVal} detik`;

        document.getElementById('chkShowHandAnim').checked = config.showHandAnim !== false;
        document.getElementById('chkHostTtsEnabled').checked = config.hostTtsEnabled !== false;
        document.getElementById('chkHostTtsQueue').checked = config.hostTtsQueueCallouts !== false;
        document.getElementById('chkHostTtsUpsell').checked = config.hostTtsColorUpsell !== false;
        document.getElementById('chkPriorityVip').checked = !!config.priorityVip;
        document.getElementById('chkTransparentBg').checked = !!config.transparentBg;
        document.getElementById('chkShowChannelFilter').checked = !!config.showChannelFilter;
        document.getElementById('chkSound').checked = !!config.soundEnabled;
        document.getElementById('inpRoomName').value = currentRoom;

        // Mode Tebak Gambar form sync
        document.getElementById('chkQuizMode').checked = !!config.quizModeEnabled;
        const qDur = Math.max(0, Math.min(120, parseInt(config.quizDurationSec, 10) || 0));
        document.getElementById('rngQuizDurationSec').value = qDur;
        document.getElementById('lblQuizDurationSec').textContent = qDur <= 0 ? 'Murni (Ikut Kecepatan)' : `${qDur} detik`;
        const qSpd = Math.max(1, Math.min(150, parseInt(config.quizSpeed, 10) || 10));
        document.getElementById('rngQuizSpeed').value = qSpd;
        document.getElementById('lblQuizSpeed').textContent = `${qSpd} g/f`;
        const qLines = Math.max(1000, Math.min(8000, parseInt(config.quizLines, 10) || 5000));
        document.getElementById('rngQuizLines').value = qLines;
        document.getElementById('lblQuizLines').textContent = String(qLines);
        const qPins = Math.max(60, Math.min(360, parseInt(config.quizPins, 10) || 200));
        document.getElementById('rngQuizPins').value = qPins;
        document.getElementById('lblQuizPins').textContent = `${qPins} pin`;
        const qRev = Math.max(3, Math.min(25, parseInt(config.quizRevealSec, 10) || 8));
        document.getElementById('rngQuizRevealSec').value = qRev;
        document.getElementById('lblQuizRevealSec').textContent = `${qRev} dtk`;
        const qMaxP = Math.max(200, Math.min(5000, parseInt(config.quizMaxPoints, 10) || 1000));
        document.getElementById('rngQuizMaxPts').value = qMaxP;
        document.getElementById('lblQuizMaxPts').textContent = String(qMaxP);
        const qMinP = Math.max(10, Math.min(1000, parseInt(config.quizMinPoints, 10) || 100));
        document.getElementById('rngQuizMinPts').value = qMinP;
        document.getElementById('lblQuizMinPts').textContent = String(qMinP);
        document.getElementById('chkQuizFullColor').checked = config.quizFullColor !== false;
        document.getElementById('chkQuizAutoNext').checked = config.quizAutoNext !== false;
        document.getElementById('chkQuizShuffle').checked = !!config.quizShuffle;
        document.getElementById('inpQuizReward').value = config.quizRewardLabel || 'gambar String Art Full Color ukuran besar dari foto profil kamu';
        updateQuizTimingSummary();
        renderQuizBankList();
        renderQuizLeaderboardViews();

        renderTriggerRulesList();
      }

      function readFormIntoConfig() {
        config.colorMode = document.getElementById('selColorMode').value === 'cmy' ? 'cmy' : 'cmyk';
        config.pinCount = Math.max(60, Math.min(360, parseInt(document.getElementById('rngPinCount').value, 10) || 200));
        config.smallPinCount = Math.max(40, Math.min(280, parseInt(document.getElementById('rngSmallPinCount').value, 10) || 120));
        config.lineWeight = parseInt(document.getElementById('rngLineWeight').value, 10) || 12;
        config.linesPerFrame = Math.max(10, Math.min(300, parseInt(document.getElementById('rngSpeed').value, 10) || 80));
        config.speedBoostV3 = true;
        const parsedQDelay = parseFloat(document.getElementById('rngQueueDelaySec').value);
        config.queueDelaySec = Number.isFinite(parsedQDelay) ? Math.max(0, Math.min(5, parsedQDelay)) : 0;
        const parsedSDelay = parseFloat(document.getElementById('rngShowcaseSec').value);
        config.showcaseSec = Number.isFinite(parsedSDelay) ? Math.max(0, Math.min(15, parsedSDelay)) : 3;

        config.showHandAnim = document.getElementById('chkShowHandAnim').checked;
        config.hostTtsEnabled = document.getElementById('chkHostTtsEnabled').checked;
        config.hostTtsQueueCallouts = document.getElementById('chkHostTtsQueue').checked;
        config.hostTtsColorUpsell = document.getElementById('chkHostTtsUpsell').checked;
        config.priorityVip = document.getElementById('chkPriorityVip').checked;
        config.transparentBg = document.getElementById('chkTransparentBg').checked;
        config.showChannelFilter = document.getElementById('chkShowChannelFilter').checked;
        config.soundEnabled = document.getElementById('chkSound').checked;

        // Mode Tebak Gambar read
        config.quizModeEnabled = document.getElementById('chkQuizMode').checked;
        const rawDur = parseInt(document.getElementById('rngQuizDurationSec').value, 10);
        config.quizDurationSec = Number.isFinite(rawDur) ? Math.max(0, Math.min(120, rawDur)) : 45;
        config.quizSpeed = Math.max(1, Math.min(150, parseInt(document.getElementById('rngQuizSpeed').value, 10) || 10));
        config.quizLines = Math.max(1000, Math.min(8000, parseInt(document.getElementById('rngQuizLines').value, 10) || 5000));
        config.quizPins = Math.max(60, Math.min(360, parseInt(document.getElementById('rngQuizPins').value, 10) || 200));
        config.quizRevealSec = Math.max(3, Math.min(25, parseInt(document.getElementById('rngQuizRevealSec').value, 10) || 12));
        config.quizMaxPoints = Math.max(200, Math.min(5000, parseInt(document.getElementById('rngQuizMaxPts').value, 10) || 1000));
        config.quizMinPoints = Math.max(10, Math.min(config.quizMaxPoints, parseInt(document.getElementById('rngQuizMinPts').value, 10) || 100));
        config.quizFullColor = document.getElementById('chkQuizFullColor').checked;
        config.quizAutoNext = document.getElementById('chkQuizAutoNext').checked;
        config.quizShuffle = document.getElementById('chkQuizShuffle').checked;
        config.quizRewardLabel = document.getElementById('inpQuizReward').value.trim() || 'gambar String Art Full Color ukuran besar dari foto profil kamu';
        applyQuizModeStageChrome();
      }

      // Modal open/close
      document.getElementById('btnSettings').addEventListener('click', () => {
        ensureAudio();
        syncFormFromConfig();
        resetRuleEditor();
        settingsModal.classList.add('open');
      });

      document.getElementById('btnCloseModal').addEventListener('click', () => {
        readFormIntoConfig();
        saveSettings(false);
        settingsModal.classList.remove('open');
      });

      settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) {
          readFormIntoConfig();
          saveSettings(false);
          settingsModal.classList.remove('open');
        }
      });

      // Rule editor bindings
      document.getElementById('edRuleType').addEventListener('change', (e) => {
        const t = e.target.value;
        updateRuleEditorConditionVisibility();
        // Helpful smart default size & pin count when switching trigger type while adding a new rule
        if (!editingRuleId) {
          const suggestedSize = t === 'gift' ? 'large' : 'small';
          document.getElementById('edRuleSize').value = suggestedSize;
          setEditorPinUi(getDefaultPinForSize(suggestedSize));
        }
      });

      document.getElementById('edRuleSize').addEventListener('change', (e) => {
        // Auto-suggest matching default pin count when toggling canvas size in the rule editor
        setEditorPinUi(getDefaultPinForSize(e.target.value));
      });

      // Scroll-safe Stepper [-] [Angka] [+] label sync, clamping & hold-to-repeat
      function updateStepperLabel(inputEl) {
        if (!inputEl) return;
        const id = inputEl.id;
        const raw = parseFloat(inputEl.value);
        const min = parseFloat(inputEl.min);
        const max = parseFloat(inputEl.max);
        const val = Number.isFinite(raw) ? Math.max(min, Math.min(max, raw)) : min;
        if (id === 'edRuleLines') {
          document.getElementById('edRuleLinesLbl').textContent = `${Math.round(val)} garis`;
        } else if (id === 'edRulePins') {
          document.getElementById('edRulePinsLbl').textContent = `${Math.round(val)} pin`;
        } else if (id === 'rngPinCount') {
          document.getElementById('lblPinCount').textContent = `${Math.round(val)} pin`;
        } else if (id === 'rngSmallPinCount') {
          document.getElementById('lblSmallPinCount').textContent = `${Math.round(val)} pin`;
        } else if (id === 'rngLineWeight') {
          document.getElementById('lblLineWeight').textContent = String(Math.round(val));
        } else if (id === 'rngSpeed') {
          document.getElementById('lblSpeed').textContent = `${Math.round(val)} garis/frame`;
        } else if (id === 'rngQueueDelaySec') {
          const d = Math.round(val * 10) / 10;
          document.getElementById('lblQueueDelaySec').textContent = d <= 0 ? 'Langsung (0 dtk)' : `${d} detik`;
        } else if (id === 'rngShowcaseSec') {
          const d = Math.round(val * 10) / 10;
          document.getElementById('lblShowcaseSec').textContent = d <= 0 ? 'Langsung (0 dtk)' : `${d} detik`;
        } else if (id === 'rngQuizDurationSec') {
          const d = Math.round(val);
          document.getElementById('lblQuizDurationSec').textContent = d <= 0 ? 'Murni (Ikut Kecepatan)' : `${d} detik`;
          updateQuizTimingSummary();
        } else if (id === 'rngQuizSpeed') {
          document.getElementById('lblQuizSpeed').textContent = `${Math.round(val)} g/f`;
          updateQuizTimingSummary();
        } else if (id === 'rngQuizLines') {
          document.getElementById('lblQuizLines').textContent = String(Math.round(val));
          updateQuizTimingSummary();
        } else if (id === 'rngQuizPins') {
          document.getElementById('lblQuizPins').textContent = `${Math.round(val)} pin`;
          updateQuizTimingSummary();
        } else if (id === 'rngQuizRevealSec') {
          document.getElementById('lblQuizRevealSec').textContent = `${Math.round(val)} dtk`;
        } else if (id === 'rngQuizMaxPts') {
          document.getElementById('lblQuizMaxPts').textContent = String(Math.round(val));
          updateQuizTimingSummary();
        } else if (id === 'rngQuizMinPts') {
          document.getElementById('lblQuizMinPts').textContent = String(Math.round(val));
          updateQuizTimingSummary();
        }
      }

      function applyStepperDelta(inputEl, delta) {
        if (!inputEl) return;
        const min = parseFloat(inputEl.min);
        const max = parseFloat(inputEl.max);
        const cur = parseFloat(inputEl.value);
        const base = Number.isFinite(cur) ? cur : min;
        const isFloat = Math.abs(delta % 1) > 0.001;
        let next = Math.max(min, Math.min(max, base + delta));
        next = isFloat ? Math.round(next * 10) / 10 : Math.round(next);
        inputEl.value = String(next);
        updateStepperLabel(inputEl);
      }

      document.querySelectorAll('.step-input').forEach((inp) => {
        inp.addEventListener('input', () => updateStepperLabel(inp));
        inp.addEventListener('change', () => {
          const min = parseFloat(inp.min);
          const max = parseFloat(inp.max);
          const step = parseFloat(inp.step) || 1;
          const raw = parseFloat(inp.value);
          const clamped = Number.isFinite(raw) ? Math.max(min, Math.min(max, raw)) : min;
          const formatted = Math.abs(step % 1) > 0.001 ? Math.round(clamped * 10) / 10 : Math.round(clamped);
          inp.value = String(formatted);
          updateStepperLabel(inp);
        });
      });

      document.querySelectorAll('.step-btn').forEach((btn) => {
        let holdDelayTimer = null;
        let repeatTimer = null;
        let didHoldRepeat = false;
        let startX = 0;
        let startY = 0;

        const clearHold = () => {
          clearTimeout(holdDelayTimer);
          clearInterval(repeatTimer);
          holdDelayTimer = null;
          repeatTimer = null;
        };

        const stepOnce = () => {
          const target = document.getElementById(btn.dataset.stepTarget);
          const delta = parseFloat(btn.dataset.stepDelta) || 0;
          applyStepperDelta(target, delta);
        };

        btn.addEventListener('pointerdown', (e) => {
          didHoldRepeat = false;
          startX = e.clientX;
          startY = e.clientY;
          clearHold();
          holdDelayTimer = setTimeout(() => {
            didHoldRepeat = true;
            stepOnce();
            repeatTimer = setInterval(stepOnce, 85);
          }, 380);
        });

        btn.addEventListener('pointermove', (e) => {
          if (Math.abs(e.clientX - startX) > 8 || Math.abs(e.clientY - startY) > 8) {
            clearHold();
          }
        });

        btn.addEventListener('pointerup', clearHold);
        btn.addEventListener('pointercancel', clearHold);
        btn.addEventListener('pointerleave', clearHold);

        btn.addEventListener('click', (e) => {
          e.preventDefault();
          if (didHoldRepeat) {
            didHoldRepeat = false;
            return;
          }
          stepOnce();
        });
      });

      const modalBodyEl = document.querySelector('.modal-body');
      if (modalBodyEl) {
        modalBodyEl.addEventListener('scroll', () => {
          // Dismiss any accidental focus when scrolling smoothly
        }, { passive: true });
      }

      document.getElementById('btnSaveRule').addEventListener('click', () => {
        ensureAudio();
        saveRuleFromEditor();
      });

      document.getElementById('btnCancelEditRule').addEventListener('click', () => {
        resetRuleEditor();
      });

      document.getElementById('btnResetDefaultRules').addEventListener('click', () => {
        config.triggerRules = createDefaultRules();
        resetRuleEditor();
        renderTriggerRulesList();
        saveSettings(true, '↺ Aturan trigger dikembalikan ke bawaan & tersimpan');
      });

      document.getElementById('btnSaveSettings').addEventListener('click', () => {
        readFormIntoConfig();
        saveSettings(true);
        settingsModal.classList.remove('open');
      });

      document.getElementById('btnConnectRoom').addEventListener('click', () => {
        const room = document.getElementById('inpRoomName').value.replace(/^@/, '').trim();
        connectRoom(room);
        saveSettings(false);
        settingsModal.classList.remove('open');
      });

      // Play Bar: Play/Pause Replay, Draggable Scrubber, and Loop Toggle
      btnPlayReplay.addEventListener('click', () => {
        ensureAudio();
        if (lines.length === 0) {
          showToast('ℹ️ Belum ada karya String Art untuk diputar');
          return;
        }
        if (status === 'generating') {
          status = 'paused_gen';
          if (activeJob && activeJob.isQuiz) {
            activeJob._quizPausedAtPerfMs = performance.now();
          }
          statusText.textContent = `⏸️ Rajutan dijeda (${lines.length} garis)`;
          updateProgressUi();
          renderCompositeFrame();
        } else if (status === 'paused_gen') {
          status = 'generating';
          if (activeJob && activeJob.isQuiz && activeJob._quizPausedAtPerfMs) {
            const pausedDur = Math.max(0, performance.now() - activeJob._quizPausedAtPerfMs);
            quizRoundStartPerfMs += pausedDur;
            quizLastFramePerfMs = performance.now();
            activeJob._quizPausedAtPerfMs = 0;
          }
          statusText.textContent = activeJob && activeJob.isFullColor
            ? `🌈 Melanjutkan Full Color (${activeColorMode.toUpperCase()})...`
            : '🧵 Melanjutkan rajutan String Art...';
          updateProgressUi();
          renderCompositeFrame();
        } else if (status === 'replaying') {
          status = 'paused_replay';
          statusText.textContent = `⏸️ Putar ulang dijeda (${getDisplayedLineCount()} / ${lines.length} garis)`;
          updateProgressUi();
          renderCompositeFrame();
        } else if (status === 'paused_replay') {
          startReplayDisplay(false);
        } else if (status === 'completed') {
          startReplayDisplay(true);
        }
      });

      replayScrubber.addEventListener('input', (e) => {
        if (lines.length === 0 || status === 'generating' || status === 'loading') return;
        const val = Math.max(0, Math.min(lines.length, parseInt(e.target.value, 10) || 0));
        visibleLineLimit = val;
        if (status === 'completed' || status === 'replaying') {
          status = 'paused_replay';
        }
        statusText.textContent = `🎞️ Tinjau garis ke-${val} (${activeJob ? activeJob.username : ''})`;
        updateProgressUi();
        renderCompositeFrame();
      });

      btnLoopReplay.addEventListener('click', () => {
        ensureAudio();
        loopReplay = !loopReplay;
        btnLoopReplay.classList.toggle('active', loopReplay);
        saveSettings(false);
        showToast(loopReplay
          ? '🔁 Auto-Loop aktif saat tidak ada antrean'
          : '🔁 Auto-Loop dimatikan');
        if (loopReplay && status === 'completed' && jobQueue.length === 0 && lines.length > 0) {
          startReplayDisplay(true);
        }
      });

      // Fast skip / finish button
      document.getElementById('btnSkipFast').addEventListener('click', () => {
        ensureAudio();
        if ((status === 'generating' || status === 'paused_gen') && channels.length > 0) {
          status = 'generating';
          const remaining = Math.min(8000, activeTargetLines - lines.length);
          for (let i = 0; i < remaining; i++) {
            const ch = channels[channelCursor % channels.length];
            channelCursor++;
            if (!stepGreedyChannel(ch)) break;
          }
          finishActiveJob(false);
          showToast(activeJob && activeJob.isQuiz ? '🎉 Rajutan dipercepat — Jawaban dibuka!' : '⚡ Rajutan dipercepat hingga selesai!');
        } else if (config.quizModeEnabled && quizItems.length > 0 && (status === 'completed' || status === 'idle')) {
          startNextQuizRound();
        } else if (status === 'replaying' || status === 'paused_replay') {
          finishActiveJob(true);
          showToast('⚡ Putar ulang selesai!');
        } else if (status === 'completed' && jobQueue.length > 0) {
          const next = jobQueue.shift();
          updateQueueUi();
          if (next) startJob(next);
        } else {
          showToast('ℹ️ Belum ada antrean berikutnya');
        }
      });

      // Channel filter buttons
      document.querySelectorAll('.ch-btn').forEach((btn) => {
        btn.addEventListener('click', () => setChannelFilter(btn.dataset.ch));
      });

      // Demo & Custom Photo test buttons
      const testPhotoInput = document.getElementById('testPhotoInput');
      document.getElementById('btnUploadTestPhoto').addEventListener('click', () => {
        testPhotoInput.click();
      });
      testPhotoInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          customTestPhotoDataUrl = String(reader.result || '');
          document.getElementById('customPhotoHint').textContent = `✅ Foto tes siap: ${file.name}. Klik tombol Test atau ▶ Tes pada aturan!`;
          showToast('📷 Foto tes berhasil dimuat!');
        };
        reader.readAsDataURL(file);
      });

      function findRuleSpec(type, colorStyle, fallbackLines, fallbackSize) {
        const found = config.triggerRules.find((r) => r.triggerType === type && r.colorStyle === colorStyle);
        const sz = found ? found.canvasSize : fallbackSize;
        return {
          lines: found ? found.lines : fallbackLines,
          pinCount: found ? (found.pinCount || getDefaultPinForSize(sz)) : getDefaultPinForSize(sz),
          canvasSize: sz
        };
      }

      document.getElementById('btnTestMono').addEventListener('click', () => {
        ensureAudio();
        readFormIntoConfig();
        saveSettings(false);
        settingsModal.classList.remove('open');
        const demoNames = ['Andi_Art', 'Siti_Live', 'Budi_Pro', 'Rina_Star'];
        const chosen = demoNames[Math.floor(Math.random() * demoNames.length)];
        const spec = findRuleSpec('gift', 'mono', 2000, 'large');
        startJob({
          triggerType: 'gift',
          username: chosen,
          avatarUrl: customTestPhotoDataUrl,
          giftName: 'Rose',
          totalCoins: 1,
          giftLabel: `🎁 Rose • Hitam-Putih • Besar (${spec.pinCount} pin)`,
          isFullColor: false,
          targetLines: spec.lines,
          pinCount: spec.pinCount,
          canvasSize: 'large'
        });
      });

      document.getElementById('btnTestColor').addEventListener('click', () => {
        ensureAudio();
        readFormIntoConfig();
        saveSettings(false);
        settingsModal.classList.remove('open');
        const demoNames = ['Sultan_VIP', 'Dewi_Color', 'Raja_Gift', 'Nadia_Glow'];
        const chosen = demoNames[Math.floor(Math.random() * demoNames.length)];
        const spec = findRuleSpec('gift', 'color', 3500, 'large');
        startJob({
          triggerType: 'gift',
          username: chosen,
          avatarUrl: customTestPhotoDataUrl,
          giftName: 'Doughnut',
          totalCoins: 30,
          giftLabel: `🎁 Doughnut • FULL COLOR • Besar (${spec.pinCount} pin)`,
          isFullColor: true,
          targetLines: spec.lines,
          pinCount: spec.pinCount,
          canvasSize: 'large'
        });
      });

      document.getElementById('btnTestChatQueue').addEventListener('click', () => {
        ensureAudio();
        readFormIntoConfig();
        saveSettings(false);
        settingsModal.classList.remove('open');
        const demoNames = ['Raka_Komen', 'Vina_Hadir', 'Fajar_Art', 'Nadia_Antre'];
        const chosen = demoNames[Math.floor(Math.random() * demoNames.length)];
        const spec = findRuleSpec('chat', 'mono', 1800, 'small');
        enqueueJob({
          triggerType: 'chat',
          username: chosen,
          avatarUrl: customTestPhotoDataUrl,
          giftName: '',
          totalCoins: 0,
          giftLabel: `💬 "hadir kak!" • Standar • Kecil 50% (${spec.pinCount} pin)`,
          isFullColor: false,
          targetLines: spec.lines,
          pinCount: spec.pinCount,
          canvasSize: spec.canvasSize
        });
      });

      document.getElementById('btnTestJoinSmall').addEventListener('click', () => {
        ensureAudio();
        readFormIntoConfig();
        saveSettings(false);
        settingsModal.classList.remove('open');
        const demoNames = ['Dika_Join', 'Lina_New', 'Fajar_Viewer', 'Tia_Live'];
        const chosen = demoNames[Math.floor(Math.random() * demoNames.length)];
        const spec = findRuleSpec('join', 'mono', 1800, 'small');
        startJob({
          triggerType: 'join',
          username: chosen,
          avatarUrl: customTestPhotoDataUrl,
          giftName: '',
          totalCoins: 0,
          giftLabel: `👋 Join Live • Hitam-Putih • Kecil 50% (${spec.pinCount} pin)`,
          isFullColor: false,
          targetLines: spec.lines,
          pinCount: spec.pinCount,
          canvasSize: 'small'
        });
      });

      document.getElementById('btnSpeakOpening').addEventListener('click', () => {
        ensureAudio();
        readFormIntoConfig();
        saveSettings(false);
        speakHostOpeningScript();
        showToast('🎬 Host membacakan Pembukaan & Hook (6 bagian)...');
      });

      document.getElementById('btnSpeakRules').addEventListener('click', () => {
        ensureAudio();
        readFormIntoConfig();
        saveSettings(false);
        speakHostRulesScript();
        showToast('📜 Host membacakan Aturan Main (5 bagian)...');
      });

      document.getElementById('btnStopHostTts').addEventListener('click', () => {
        stopHostTts();
        showToast('⏹ Suara Host dihentikan');
      });

      document.getElementById('btnClearBoard').addEventListener('click', () => {
        quizRevealOverlay.classList.remove('visible');
        quizRevealUntilMs = 0;
        clearBoardToIdle();
        settingsModal.classList.remove('open');
        showToast('🗑️ Papan String Art dibersihkan');
      });

      /* =====================================================================
         9B. MODE TEBAK GAMBAR STRING ART ENGINE & SETTINGS CONTROLLER
         ===================================================================== */
      function loadQuizStorage() {
        try {
          const rawBank = safeReadStorage(STORAGE_KEY_QUIZ_BANK);
          if (rawBank) {
            const parsed = JSON.parse(rawBank);
            if (Array.isArray(parsed)) {
              quizItems = parsed.filter((it) => it && it.photoDataUrl && it.answer);
            }
          }
        } catch (e) {
          quizItems = [];
        }
        try {
          const rawScores = safeReadStorage(STORAGE_KEY_QUIZ_SCORES);
          if (rawScores) {
            const parsedScores = JSON.parse(rawScores);
            if (parsedScores && typeof parsedScores === 'object') {
              quizLeaderboard = parsedScores;
            }
          }
        } catch (e) {
          quizLeaderboard = {};
        }
      }

      function saveQuizBank() {
        safeWriteStorage(STORAGE_KEY_QUIZ_BANK, JSON.stringify(quizItems));
      }

      function saveQuizScores() {
        safeWriteStorage(STORAGE_KEY_QUIZ_SCORES, JSON.stringify(quizLeaderboard));
      }

      function compressQuizImageFile(file) {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
          reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error('Format gambar tidak didukung'));
            img.onload = () => {
              const targetSize = 320;
              const off = document.createElement('canvas');
              off.width = targetSize;
              off.height = targetSize;
              const octx = off.getContext('2d');
              octx.fillStyle = '#ffffff';
              octx.fillRect(0, 0, targetSize, targetSize);
              const side = Math.min(img.width, img.height);
              const sx = (img.width - side) / 2;
              const sy = (img.height - side) / 2;
              octx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);
              resolve(off.toDataURL('image/jpeg', 0.74));
            };
            img.src = String(reader.result || '');
          };
          reader.readAsDataURL(file);
        });
      }

      function createSampleQuizDataUrl(kind) {
        const off = document.createElement('canvas');
        off.width = 256;
        off.height = 256;
        const c = off.getContext('2d');
        c.fillStyle = '#ffffff';
        c.fillRect(0, 0, 256, 256);
        if (kind === 'kucing') {
          c.fillStyle = '#f59e0b';
          c.beginPath(); c.arc(128, 140, 74, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.moveTo(64, 108); c.lineTo(54, 38); c.lineTo(106, 78); c.closePath(); c.fill();
          c.beginPath(); c.moveTo(192, 108); c.lineTo(202, 38); c.lineTo(150, 78); c.closePath(); c.fill();
          c.fillStyle = '#1e293b';
          c.beginPath(); c.arc(100, 128, 11, 0, Math.PI * 2); c.arc(156, 128, 11, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#ef4444';
          c.beginPath(); c.moveTo(128, 152); c.lineTo(116, 140); c.lineTo(140, 140); c.closePath(); c.fill();
          c.strokeStyle = '#1e293b'; c.lineWidth = 5;
          c.beginPath(); c.moveTo(46, 142); c.lineTo(86, 148); c.moveTo(46, 160); c.lineTo(86, 158);
          c.moveTo(210, 142); c.lineTo(170, 148); c.moveTo(210, 160); c.lineTo(170, 158); c.stroke();
        } else if (kind === 'apel') {
          c.fillStyle = '#dc2626';
          c.beginPath(); c.arc(104, 144, 58, 0, Math.PI * 2); c.arc(152, 144, 58, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#78350f'; c.fillRect(122, 48, 12, 42);
          c.fillStyle = '#16a34a';
          c.beginPath(); c.ellipse(160, 68, 30, 14, -0.4, 0, Math.PI * 2); c.fill();
          c.fillStyle = 'rgba(255,255,255,0.45)';
          c.beginPath(); c.ellipse(86, 124, 14, 28, -0.3, 0, Math.PI * 2); c.fill();
        } else {
          c.fillStyle = '#d97706';
          c.beginPath(); c.arc(128, 174, 56, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(128, 118, 38, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#451a03';
          c.fillRect(118, 22, 20, 112);
          c.beginPath(); c.arc(128, 156, 20, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#fde047';
          c.fillRect(108, 192, 40, 10);
        }
        return off.toDataURL('image/jpeg', 0.85);
      }

      function normalizeGuessText(raw) {
        return String(raw || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9\s]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
      }

      function isGuessMatchingItem(comment, answer, aliases) {
        const cleanComment = normalizeGuessText(comment);
        if (!cleanComment) return false;
        const candidates = [answer]
          .concat(String(aliases || '').split(','))
          .map((s) => normalizeGuessText(s))
          .filter(Boolean);
        const paddedComment = ` ${cleanComment} `;
        return candidates.some((cand) => {
          if (cleanComment === cand) return true;
          if (cand.length >= 3 && paddedComment.includes(` ${cand} `)) return true;
          if (cand.length >= 4 && cleanComment.includes(cand)) return true;
          return false;
        });
      }

      function computeQuizPotentialPoints(progressRatio) {
        const maxPts = Math.max(200, parseInt(config.quizMaxPoints, 10) || 1000);
        const minPts = Math.max(10, Math.min(maxPts, parseInt(config.quizMinPoints, 10) || 100));
        const p = Math.max(0, Math.min(1, Number(progressRatio) || 0));
        const remainingCurve = Math.pow(1 - p, 1.1);
        return Math.max(minPts, Math.round(minPts + (maxPts - minPts) * remainingCurve));
      }

      function updateQuizTimingSummary() {
        const el = document.getElementById('quizTimingSummary');
        if (!el) return;
        const dur = Math.max(0, parseInt(document.getElementById('rngQuizDurationSec').value, 10) || 0);
        const spd = Math.max(1, parseInt(document.getElementById('rngQuizSpeed').value, 10) || 10);
        const lns = Math.max(1000, parseInt(document.getElementById('rngQuizLines').value, 10) || 5000);
        const pns = Math.max(60, parseInt(document.getElementById('rngQuizPins').value, 10) || 200);
        const maxP = Math.max(200, parseInt(document.getElementById('rngQuizMaxPts').value, 10) || 1000);
        const minP = Math.max(10, parseInt(document.getElementById('rngQuizMinPts').value, 10) || 100);
        if (dur > 0) {
          const lps = Math.round(lns / dur);
          el.textContent = `⏱️ Mode Waktu Terukur: ${dur} detik untuk ${lns} garis (${pns} pin • ~${lps} garis/dtk). Poin otomatis turun dari ${maxP} → ${minP} sesuai kecepatan menjawab!`;
        } else {
          const fastSec = (lns / (spd * 60)).toFixed(1);
          const slowSec = (lns / (spd * 35)).toFixed(1);
          el.textContent = `⚡ Mode Kecepatan Murni (${spd} garis/frame): ${lns} garis (${pns} pin) selesai sekitar ${fastSec}–${slowSec} detik. Poin ${maxP} → ${minP} sesuai progres rajutan!`;
        }
      }

      function applyQuizModeStageChrome() {
        const isQuiz = !!config.quizModeEnabled;
        syncHostQuizModeToNative();
        quizHudBar.classList.toggle('visible', isQuiz);
        quizLeaderboardBar.classList.toggle('visible', isQuiz);
        triggerLegend.style.display = isQuiz ? 'none' : '';
        galleryRow.style.display = isQuiz ? 'none' : '';
        if (!isQuiz) {
          quizHitStrip.classList.remove('visible');
          quizRevealOverlay.classList.remove('visible');
        }
        updateQueueUi();
        if (isQuiz) {
          updateQuizStageHud(true);
          renderQuizLeaderboardViews();
          if (status === 'idle') {
            donorName.textContent = '🧩 MODE TEBAK GAMBAR SIAP';
            donorGift.textContent = quizItems.length > 0
              ? `${quizItems.length} soal siap • Klik ⏭️ atau buka ⚙️ untuk mulai!`
              : 'Buka ⚙️ Pengaturan → Tambah Foto + Jawaban Tebak Gambar!';
            donorAvatar.src = QUIZ_MYSTERY_SVG;
            modeBadge.className = 'mode-badge color';
            modeBadge.textContent = '🧩 TEBAK GAMBAR';
          }
        }
      }

      function updateQuizStageHud(force) {
        if (!config.quizModeEnabled) return;
        const roundIdx = Math.max(1, quizRoundNumber || 1);
        quizRoundTag.textContent = `🧩 RONDE #${roundIdx}`;
        if (activeJob && activeJob.isQuiz) {
          quizHintTag.textContent = activeJob.quizHint
            ? `Petunjuk: ${activeJob.quizHint}`
            : 'Ketik jawabanmu di komentar!';
          const progress = activeTargetLines > 0 ? Math.min(1, lines.length / activeTargetLines) : 0;
          const potPts = computeQuizPotentialPoints(progress);
          quizLivePtsVal.textContent = `🏆 +${potPts}`;

          const durSec = Math.max(0, parseInt(config.quizDurationSec, 10) || 0);
          const elapsedSec = status === 'generating' && quizRoundStartPerfMs > 0
            ? Math.max(0, (performance.now() - quizRoundStartPerfMs) / 1000)
            : 0;
          if (durSec > 0) {
            const remain = status === 'completed' ? 0 : Math.max(0, durSec - elapsedSec);
            quizTimerVal.textContent = `⏱️ ${remain.toFixed(1)}s`;
            quizTimerVal.classList.toggle('urgent', status === 'generating' && remain <= 10);
          } else {
            quizTimerVal.textContent = `⏱️ ${elapsedSec.toFixed(1)}s`;
            quizTimerVal.classList.toggle('urgent', status === 'generating' && progress >= 0.8);
          }
        } else if (force) {
          quizHintTag.textContent = quizItems.length > 0
            ? `${quizItems.length} soal tersedia • Klik ⏭️ untuk mulai`
            : 'Tambah Foto + Jawaban di ⚙️';
          const durSec = Math.max(0, parseInt(config.quizDurationSec, 10) || 0);
          quizTimerVal.textContent = durSec > 0 ? `⏱️ ${durSec}.0s` : `⚡ Spd ${config.quizSpeed || 10}`;
          quizTimerVal.classList.remove('urgent');
          quizLivePtsVal.textContent = `🏆 +${config.quizMaxPoints || 1000}`;
        }
      }

      function renderQuizHitStrip() {
        quizHitStrip.innerHTML = '';
        if (!config.quizModeEnabled || !quizRoundWinners.length) {
          quizHitStrip.classList.remove('visible');
          return;
        }
        quizHitStrip.classList.add('visible');
        quizRoundWinners.slice(0, 8).forEach((w, idx) => {
          const pill = document.createElement('div');
          pill.className = 'quiz-hit-pill';
          const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '✅';
          pill.textContent = `${medal} ${w.username} +${w.points} (${w.answerTimeSec.toFixed(1)}s)`;
          quizHitStrip.appendChild(pill);
        });
      }

      function showQuizRevealCard(job, nowMs) {
        quizRevealPhoto.src = activePreviewUrl || QUIZ_MYSTERY_SVG;
        quizRevealAnswer.textContent = job.quizAnswer || '-';
        quizRevealWinners.innerHTML = '';
        if (!quizRoundWinners.length) {
          quizRevealWinners.innerHTML = '<div class="quiz-winner-row"><span>😅 Belum ada yang menebak benar</span><span>0 pts</span></div>';
        } else {
          quizRoundWinners.slice(0, 4).forEach((w, idx) => {
            const row = document.createElement('div');
            row.className = 'quiz-winner-row' + (idx === 0 ? ' top1' : '');
            const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
            row.innerHTML = `<span>${medal} ${escapeHtml(w.username)} (${w.answerTimeSec.toFixed(1)} dtk)</span><span>+${w.points} pts</span>`;
            quizRevealWinners.appendChild(row);
          });
        }
        const revealSec = Math.max(3, parseInt(config.quizRevealSec, 10) || 8);
        quizRevealUntilMs = nowMs + revealSec * 1000;
        quizRevealCountdown.textContent = config.quizAutoNext
          ? `Soal berikutnya dalam ${revealSec} dtk...`
          : 'Klik Lanjut untuk soal berikutnya';
        quizRevealOverlay.classList.add('visible');
      }

      function evaluateQuizGuess(uid, username, avatarUrl, comment) {
        if (!activeJob || !activeJob.isQuiz || status !== 'generating') return false;
        const cleanUid = String(uid || username || '').trim().toLowerCase();
        if (!cleanUid) return false;
        if (quizRoundWinners.some((w) => w.uid === cleanUid)) return false;

        if (!isGuessMatchingItem(comment, activeJob.quizAnswer, activeJob.quizAliases)) {
          const cleanWrong = String(comment || '').replace(/[^\p{L}\p{N}\s\-]/gu, ' ').replace(/\s+/g, ' ').trim();
          if (cleanWrong.length >= 2 && cleanWrong.length <= 24) {
            quizLastWrongGuess = cleanWrong;
            const lowerW = cleanWrong.toLowerCase();
            if (!quizRecentGuesses.some((g) => g.toLowerCase() === lowerW)) {
              quizRecentGuesses.unshift(cleanWrong);
              if (quizRecentGuesses.length > 6) quizRecentGuesses.pop();
            }
          }
          return false;
        }

        const elapsedSec = Math.max(0.2, (performance.now() - quizRoundStartPerfMs) / 1000);
        const progress = activeTargetLines > 0 ? Math.min(1, lines.length / activeTargetLines) : 0;
        const points = computeQuizPotentialPoints(progress);
        const rank = quizRoundWinners.length + 1;

        const winnerEntry = {
          uid: cleanUid,
          username: username || 'Penonton',
          answerTimeSec: elapsedSec,
          progressPct: Math.round(progress * 100),
          points,
          rank
        };
        quizRoundWinners.push(winnerEntry);

        // Update cumulative session leaderboard (including profile photo for #1 Champion Full Color reward)
        const existing = quizLeaderboard[cleanUid] || { uid: cleanUid, username: winnerEntry.username, avatarUrl: '', points: 0, wins: 0 };
        existing.username = winnerEntry.username;
        if (avatarUrl) existing.avatarUrl = avatarUrl;
        existing.points += points;
        existing.wins += 1;
        quizLeaderboard[cleanUid] = existing;
        saveQuizScores();

        renderQuizHitStrip();
        renderQuizLeaderboardViews();
        playCompleteChime(false);
        showToast(`🎯 ${winnerEntry.username} BENAR! +${points} pts (${elapsedSec.toFixed(1)} dtk) — Jawaban rahasia s/d selesai!`);
        if (rank <= 2) {
          notifyHostQuizTts('quiz_hit', winnerEntry.username, '', points, rank);
        }
        return true;
      }

      function awardTopQuizChampion() {
        const sorted = Object.values(quizLeaderboard)
          .sort((a, b) => (b.points - a.points) || (b.wins - a.wins));
        const champ = sorted[0];
        if (!champ) {
          showToast('⚠️ Belum ada penonton di klasemen poin Tebak Gambar!');
          return;
        }
        quizRevealOverlay.classList.remove('visible');
        quizRevealUntilMs = 0;
        const linesVal = Math.max(3000, Math.min(8000, parseInt(config.quizLines, 10) || 5000));
        const pinsVal = Math.max(160, Math.min(360, parseInt(config.quizPins, 10) || 200));
        settingsModal.classList.remove('open');
        notifyHostQuizTts('quiz_champion', champ.username, '', champ.points, champ.wins);
        startJob({
          isQuiz: false,
          isChampionReward: true,
          triggerType: 'gift',
          username: `👑 ${champ.username}`,
          avatarUrl: champ.avatarUrl || customTestPhotoDataUrl || '',
          giftName: 'Juara #1 Tebak Gambar',
          totalCoins: champ.points,
          giftLabel: `🏆 Hadiah Poin Terbanyak (${champ.points} pts) • FULL COLOR BESAR`,
          isFullColor: true,
          targetLines: linesVal,
          pinCount: pinsVal,
          canvasSize: 'large'
        });
        showToast(`👑 Merajut hadiah Full Color Besar untuk Juara #1: ${champ.username} (${champ.points} pts)!`);
      }

      function renderQuizLeaderboardViews() {
        const sorted = Object.values(quizLeaderboard)
          .sort((a, b) => (b.points - a.points) || (b.wins - a.wins));

        // On-stage compact top strip
        quizLeaderboardBar.innerHTML = '';
        if (!sorted.length) {
          quizLeaderboardBar.innerHTML = '<div class="quiz-lb-chip">🏆 Poin terbanyak = Hadiah String Art Full Color Besar foto profilmu!</div>';
        } else {
          const rewardChip = document.createElement('button');
          rewardChip.type = 'button';
          rewardChip.className = 'quiz-lb-chip rank1';
          rewardChip.style.cursor = 'pointer';
          rewardChip.title = 'Rajut foto profil Juara #1 Full Color ukuran Besar';
          rewardChip.textContent = `🎨 Rajut Juara #1`;
          rewardChip.addEventListener('click', () => {
            ensureAudio();
            awardTopQuizChampion();
          });
          quizLeaderboardBar.appendChild(rewardChip);

          sorted.slice(0, 5).forEach((p, idx) => {
            const chip = document.createElement('div');
            chip.className = 'quiz-lb-chip' + (idx === 0 ? ' rank1' : '');
            const medal = idx === 0 ? '👑' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
            chip.textContent = `${medal} ${p.username} • ${p.points} pts`;
            quizLeaderboardBar.appendChild(chip);
          });
        }

        // Settings panel leaderboard list
        const panel = document.getElementById('quizLeaderboardPanel');
        if (!panel) return;
        panel.innerHTML = '';
        if (!sorted.length) {
          panel.innerHTML = '<div class="rule-empty">Belum ada skor penonton di sesi ini.</div>';
          return;
        }
        sorted.slice(0, 15).forEach((p, idx) => {
          const row = document.createElement('div');
          row.className = 'quiz-winner-row' + (idx === 0 ? ' top1' : '');
          const medal = idx === 0 ? '👑' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
          row.innerHTML = `<span>${medal} ${escapeHtml(p.username)} (${p.wins}x benar)</span><span>${p.points} pts</span>`;
          panel.appendChild(row);
        });
      }

      function startQuizItem(item) {
        if (!item) return;
        config.quizModeEnabled = true;
        document.getElementById('chkQuizMode').checked = true;
        applyQuizModeStageChrome();
        quizRoundNumber += 1;
        const linesVal = Math.max(1000, Math.min(8000, parseInt(config.quizLines, 10) || 5000));
        const pinsVal = Math.max(60, Math.min(360, parseInt(config.quizPins, 10) || 200));
        const isColor = config.quizFullColor !== false;
        jobQueue.length = 0;
        startJob({
          isQuiz: true,
          quizItemId: item.id,
          quizRound: quizRoundNumber,
          quizAnswer: item.answer,
          quizAliases: item.aliases || '',
          quizHint: item.hint || '',
          triggerType: 'quiz',
          username: `Tebak Gambar #${quizRoundNumber}`,
          avatarUrl: item.photoDataUrl,
          giftName: '',
          totalCoins: 0,
          giftLabel: item.hint ? `Petunjuk: ${item.hint}` : 'Ketik jawabanmu di komentar!',
          isFullColor: isColor,
          targetLines: linesVal,
          pinCount: pinsVal,
          canvasSize: 'large'
        });
        renderQuizBankList();
        updateQueueUi();
      }

      function startNextQuizRound() {
        if (!quizItems.length) {
          showToast('⚠️ Daftar soal kosong! Tambahkan Foto + Jawaban di Pengaturan.');
          return;
        }
        let nextIdx = 0;
        if (config.quizShuffle && quizItems.length > 1) {
          do {
            nextIdx = Math.floor(Math.random() * quizItems.length);
          } while (nextIdx === quizCursorIndex);
        } else {
          nextIdx = (quizCursorIndex + 1) % quizItems.length;
        }
        quizCursorIndex = nextIdx;
        startQuizItem(quizItems[nextIdx]);
      }

      function resetQuizEditor() {
        editingQuizItemId = null;
        draftQuizPhotoDataUrl = '';
        document.getElementById('quizEditorBox').classList.remove('editing');
        document.getElementById('quizEditorTitle').textContent = '➕ TAMBAH FOTO + JAWABAN TEBAK GAMBAR';
        document.getElementById('btnQuizSaveItem').textContent = '➕ SIMPAN KE DAFTAR TEBAK GAMBAR';
        document.getElementById('btnQuizCancelEdit').style.display = 'none';
        document.getElementById('quizDraftThumb').src = QUIZ_MYSTERY_SVG;
        document.getElementById('quizDraftFileName').textContent = 'Belum ada foto dipilih';
        document.getElementById('inpQuizAnswer').value = '';
        document.getElementById('inpQuizAliases').value = '';
        document.getElementById('inpQuizHint').value = '';
        document.getElementById('quizPhotoInput').value = '';
      }

      function renderQuizBankList() {
        const listEl = document.getElementById('quizItemsList');
        const countEl = document.getElementById('quizCountLbl');
        if (!listEl || !countEl) return;
        countEl.textContent = String(quizItems.length);
        listEl.innerHTML = '';

        if (!quizItems.length) {
          listEl.innerHTML = '<div class="rule-empty">Belum ada Foto + Jawaban. Pilih foto di bawah atau klik "✨ 3 Contoh" untuk langsung mencoba!</div>';
          return;
        }

        quizItems.forEach((item, idx) => {
          const card = document.createElement('div');
          const isActiveNow = activeJob && activeJob.isQuiz && activeJob.quizItemId === item.id;
          card.className = 'quiz-item-card' + (isActiveNow ? ' active-round' : '');
          const aliasTxt = item.aliases ? ` • Alt: ${item.aliases}` : '';
          const hintTxt = item.hint ? `Petunjuk: ${item.hint}` : 'Tanpa petunjuk';
          card.innerHTML = `
            <img class="quiz-item-thumb" src="${item.photoDataUrl}" alt="">
            <div class="quiz-item-info">
              <div class="quiz-item-ans">#${idx + 1} ${escapeHtml(item.answer)}</div>
              <div class="quiz-item-meta">${escapeHtml(hintTxt + aliasTxt)}</div>
            </div>
            <div class="rule-btns">
              <button type="button" class="rule-mini-btn test" data-qact="play" title="Mainkan soal ini">▶</button>
              <button type="button" class="rule-mini-btn" data-qact="edit" title="Edit soal">✏️</button>
              <button type="button" class="rule-mini-btn del" data-qact="del" title="Hapus soal">🗑️</button>
            </div>
          `;
          card.querySelector('[data-qact="play"]').addEventListener('click', () => {
            ensureAudio();
            readFormIntoConfig();
            saveSettings(false);
            quizCursorIndex = idx;
            settingsModal.classList.remove('open');
            startQuizItem(item);
          });
          card.querySelector('[data-qact="edit"]').addEventListener('click', () => {
            editingQuizItemId = item.id;
            draftQuizPhotoDataUrl = item.photoDataUrl;
            document.getElementById('quizEditorBox').classList.add('editing');
            document.getElementById('quizEditorTitle').textContent = `✏️ EDIT SOAL #${idx + 1}`;
            document.getElementById('btnQuizSaveItem').textContent = '💾 PERBARUI SOAL';
            document.getElementById('btnQuizCancelEdit').style.display = 'block';
            document.getElementById('quizDraftThumb').src = item.photoDataUrl;
            document.getElementById('quizDraftFileName').textContent = 'Foto tersimpan (klik tombol untuk ganti)';
            document.getElementById('inpQuizAnswer').value = item.answer || '';
            document.getElementById('inpQuizAliases').value = item.aliases || '';
            document.getElementById('inpQuizHint').value = item.hint || '';
            document.getElementById('quizEditorBox').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          });
          card.querySelector('[data-qact="del"]').addEventListener('click', () => {
            quizItems.splice(idx, 1);
            saveQuizBank();
            if (editingQuizItemId === item.id) resetQuizEditor();
            renderQuizBankList();
            showToast('🗑️ Soal Tebak Gambar dihapus');
          });
          listEl.appendChild(card);
        });
      }

      // Bind Quiz Panel Controls
      const quizPhotoInputEl = document.getElementById('quizPhotoInput');
      document.getElementById('btnQuizPickPhoto').addEventListener('click', () => {
        quizPhotoInputEl.click();
      });
      quizPhotoInputEl.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          draftQuizPhotoDataUrl = await compressQuizImageFile(file);
          document.getElementById('quizDraftThumb').src = draftQuizPhotoDataUrl;
          document.getElementById('quizDraftFileName').textContent = `✅ ${file.name}`;
          const ansInp = document.getElementById('inpQuizAnswer');
          if (!ansInp.value.trim()) {
            // Helpful prefill from filename without extension
            const base = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
            if (base && !/^(img|dsc|pxl|screenshot|photo|wa)\b/i.test(base)) {
              ansInp.value = base;
            }
          }
        } catch (err) {
          showToast('⚠️ Gagal memuat foto soal');
        }
      });

      document.getElementById('btnQuizSaveItem').addEventListener('click', () => {
        const answer = document.getElementById('inpQuizAnswer').value.trim();
        const aliases = document.getElementById('inpQuizAliases').value.trim();
        const hint = document.getElementById('inpQuizHint').value.trim();
        if (!draftQuizPhotoDataUrl) {
          showToast('⚠️ Pilih foto soal terlebih dahulu!');
          return;
        }
        if (!answer) {
          showToast('⚠️ Masukkan Jawaban Benar terlebih dahulu!');
          return;
        }
        if (editingQuizItemId) {
          const idx = quizItems.findIndex((it) => it.id === editingQuizItemId);
          if (idx >= 0) {
            quizItems[idx] = { ...quizItems[idx], photoDataUrl: draftQuizPhotoDataUrl, answer, aliases, hint };
          }
          showToast(`✅ Soal "${answer}" diperbarui!`);
        } else {
          quizItems.push({
            id: `quiz_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            photoDataUrl: draftQuizPhotoDataUrl,
            answer,
            aliases,
            hint
          });
          showToast(`➕ Soal "${answer}" ditambahkan!`);
        }
        saveQuizBank();
        resetQuizEditor();
        renderQuizBankList();
      });

      document.getElementById('btnQuizCancelEdit').addEventListener('click', () => {
        resetQuizEditor();
      });

      document.getElementById('btnQuizAddSamples').addEventListener('click', () => {
        const samples = [
          { answer: 'Kucing', aliases: 'cat, meong, kucing oren', hint: 'Hewan', kind: 'kucing' },
          { answer: 'Apel', aliases: 'apple, buah apel, apel merah', hint: 'Buah', kind: 'apel' },
          { answer: 'Gitar', aliases: 'guitar, gitar akustik', hint: 'Alat Musik', kind: 'gitar' }
        ];
        samples.forEach((s, i) => {
          quizItems.push({
            id: `quiz_sample_${Date.now()}_${i}`,
            photoDataUrl: createSampleQuizDataUrl(s.kind),
            answer: s.answer,
            aliases: s.aliases,
            hint: s.hint
          });
        });
        saveQuizBank();
        renderQuizBankList();
        showToast('✨ 3 Soal Contoh (Kucing, Apel, Gitar) ditambahkan!');
      });

      document.getElementById('chkQuizMode').addEventListener('change', (e) => {
        config.quizModeEnabled = e.target.checked;
        saveSettings(false);
        applyQuizModeStageChrome();
      });

      document.getElementById('btnQuizStartNext').addEventListener('click', () => {
        ensureAudio();
        readFormIntoConfig();
        config.quizModeEnabled = true;
        document.getElementById('chkQuizMode').checked = true;
        saveSettings(false);
        if (!quizItems.length) {
          showToast('⚠️ Tambahkan Foto + Jawaban dulu di bawah (atau klik ✨ 3 Contoh)!');
          return;
        }
        settingsModal.classList.remove('open');
        startNextQuizRound();
      });

      document.getElementById('btnQuizStopRound').addEventListener('click', () => {
        quizRevealOverlay.classList.remove('visible');
        quizRevealUntilMs = 0;
        clearBoardToIdle();
        applyQuizModeStageChrome();
        settingsModal.classList.remove('open');
        showToast('⏹ Ronde Tebak Gambar dihentikan');
      });

      document.getElementById('btnQuizSimGuess').addEventListener('click', () => {
        ensureAudio();
        if (!activeJob || !activeJob.isQuiz || status !== 'generating') {
          showToast('ℹ️ Mulai ronde Tebak Gambar dulu sebelum simulasi tebak chat!');
          return;
        }
        const simUsers = ['Raka_Cepat', 'Siti_Jitu', 'Budi_Tebak', 'Nadia_Pro', 'Dika_Live'];
        const chosen = simUsers[Math.floor(Math.random() * simUsers.length)];
        const uid = `${chosen.toLowerCase()}_${Math.floor(Math.random() * 99)}`;
        settingsModal.classList.remove('open');
        evaluateQuizGuess(uid, chosen, '', activeJob.quizAnswer);
      });

      document.getElementById('btnQuizRevealNext').addEventListener('click', () => {
        ensureAudio();
        quizRevealUntilMs = 0;
        startNextQuizRound();
      });

      document.getElementById('btnQuizAwardChampion').addEventListener('click', () => {
        ensureAudio();
        awardTopQuizChampion();
      });

      document.getElementById('btnQuizResetScores').addEventListener('click', () => {
        quizLeaderboard = {};
        saveQuizScores();
        renderQuizLeaderboardViews();
        showToast('🗑️ Klasemen poin Tebak Gambar direset');
      });

      /* =====================================================================
         10. BOOT
         ===================================================================== */
      loadSettings();
      loadQuizStorage();
      loopReplay = !!config.loopReplay;
      syncFormFromConfig();
      resetRuleEditor();
      resetQuizEditor();
      applyVisualConfig();
      applyQuizModeStageChrome();
      updateTriggerLegend();
      updatePlayBarUi();
      ensurePinsReady(config.pinCount);
      resizeCanvas();

      window.addEventListener('resize', resizeCanvas);
      if (typeof ResizeObserver === 'function') {
        try {
          new ResizeObserver(() => resizeCanvas()).observe(canvas.parentElement);
        } catch (e) {}
      }

      connectRoom(currentRoom);
      requestAnimationFrame(animationLoop);
    })();

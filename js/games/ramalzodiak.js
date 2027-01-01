const SETTINGS_KEY = 'ramalzodiak_settings_v1';
    const ZODIACS = [
      { id: 'Aries', symbol: '♈', aliases: ['aries'] },
      { id: 'Taurus', symbol: '♉', aliases: ['taurus', 'taurus'] },
      { id: 'Gemini', symbol: '♊', aliases: ['gemini'] },
      { id: 'Cancer', symbol: '♋', aliases: ['cancer', 'kanser'] },
      { id: 'Leo', symbol: '♌', aliases: ['leo'] },
      { id: 'Virgo', symbol: '♍', aliases: ['virgo'] },
      { id: 'Libra', symbol: '♎', aliases: ['libra'] },
      { id: 'Scorpio', symbol: '♏', aliases: ['scorpio', 'skorpio', 'scorpius'] },
      { id: 'Sagitarius', symbol: '♐', aliases: ['sagitarius', 'sagittarius', 'sagi'] },
      { id: 'Capricorn', symbol: '♑', aliases: ['capricorn', 'kaprikorn', 'capricon'] },
      { id: 'Aquarius', symbol: '♒', aliases: ['aquarius', 'akuarius'] },
      { id: 'Pisces', symbol: '♓', aliases: ['pisces', 'pises'] }
    ];

    const ZODIAC_THEME = {
      Aries:      { accent: '#fb7185', accent2: '#facc15', glow: 'rgba(251, 113, 133, 0.72)' },
      Taurus:     { accent: '#4ade80', accent2: '#fde047', glow: 'rgba(74, 222, 128, 0.70)' },
      Gemini:     { accent: '#fde047', accent2: '#38bdf8', glow: 'rgba(253, 224, 71, 0.72)' },
      Cancer:     { accent: '#7dd3fc', accent2: '#c084fc', glow: 'rgba(125, 211, 252, 0.72)' },
      Leo:        { accent: '#f59e0b', accent2: '#fef08a', glow: 'rgba(245, 158, 11, 0.80)' },
      Virgo:      { accent: '#86efac', accent2: '#f5d0fe', glow: 'rgba(134, 239, 172, 0.68)' },
      Libra:      { accent: '#f9a8d4', accent2: '#7dd3fc', glow: 'rgba(249, 168, 212, 0.72)' },
      Scorpio:    { accent: '#f43f5e', accent2: '#9333ea', glow: 'rgba(244, 63, 94, 0.75)' },
      Sagitarius: { accent: '#c084fc', accent2: '#facc15', glow: 'rgba(192, 132, 252, 0.74)' },
      Capricorn:  { accent: '#cbd5e1', accent2: '#fde047', glow: 'rgba(203, 213, 225, 0.68)' },
      Aquarius:   { accent: '#22d3ee', accent2: '#a855f7', glow: 'rgba(34, 211, 238, 0.78)' },
      Pisces:     { accent: '#67e8f9', accent2: '#f472b6', glow: 'rgba(103, 232, 249, 0.74)' }
    };

    const state = {
      config: {
        title: '🔮 Ramal Zodiak',
        minVipCoins: 1,
        speakTts: true,
        autoRun: true,
        kodamMode: 'template',
        showCardsAll: true,
        showCardLove: true,
        showCardMoney: true,
        showCardHealth: true,
        showCardKodam: true,
        dockCollapsed: false
      },
      vipQueue: [],
      commentQueue: [],
      current: null,
      isReading: false,
      viewerZodiacMap: {},
      pendingVipGiftUsers: {},
      activeRequestId: null
    };

    const appEl = document.getElementById('appContainer');

    function loadSettings() {
      try {
        let raw = '';
        if (window.AndroidGameSettings && typeof window.AndroidGameSettings.loadSettings === 'function') {
          raw = window.AndroidGameSettings.loadSettings(SETTINGS_KEY) || '';
        }
        if (!raw) raw = localStorage.getItem(SETTINGS_KEY) || '';
        if (raw) {
          const parsed = JSON.parse(raw);
          state.config = Object.assign(state.config, parsed);
        }
      } catch (_) {}
      applyConfigToUi();
    }

    function persistSettings() {
      try {
        const json = JSON.stringify(state.config);
        localStorage.setItem(SETTINGS_KEY, json);
        if (window.AndroidGameSettings && typeof window.AndroidGameSettings.saveSettings === 'function') {
          window.AndroidGameSettings.saveSettings(SETTINGS_KEY, json);
        }
      } catch (_) {}
    }

    function applyConfigToUi() {
      document.getElementById('brandTitle').textContent = state.config.title || '🔮 Ramal Zodiak';
      document.getElementById('vipHintText').textContent = state.config.minVipCoins > 1
        ? `🎁 ${state.config.minVipCoins}+ KOIN = LANGSUNG`
        : '🎁 GIFT = LANGSUNG';
      const btnRun = document.getElementById('btnToggleRun');
      btnRun.textContent = state.config.autoRun ? '⏸' : '▶';
      btnRun.title = state.config.autoRun ? 'Jeda' : 'Mulai';
      document.getElementById('btnVoice').textContent = state.config.speakTts ? '🔊' : '🔇';
      document.getElementById('cfgTitle').value = state.config.title || '🔮 Ramal Zodiak';
      document.getElementById('cfgMinCoins').value = state.config.minVipCoins || 1;
      document.getElementById('cfgKodamMode').value = state.config.kodamMode === 'ai' ? 'ai' : 'template';
      document.getElementById('cfgSpeakTts').checked = state.config.speakTts !== false;
      document.getElementById('cfgAutoRun').checked = state.config.autoRun !== false;

      const showAll = state.config.showCardsAll !== false;
      const showLove = showAll && state.config.showCardLove !== false;
      const showMoney = showAll && state.config.showCardMoney !== false;
      const showHealth = showAll && state.config.showCardHealth !== false;
      const showKodam = showAll && state.config.showCardKodam !== false;

      document.getElementById('cfgShowCardsAll').checked = showAll;
      document.getElementById('cfgCardLove').checked = state.config.showCardLove !== false;
      document.getElementById('cfgCardMoney').checked = state.config.showCardMoney !== false;
      document.getElementById('cfgCardHealth').checked = state.config.showCardHealth !== false;
      document.getElementById('cfgCardKodam').checked = state.config.showCardKodam !== false;
      syncMasterCardToggle();

      const visibleCount = [showLove, showMoney, showHealth, showKodam].filter(Boolean).length;
      const readingSection = document.getElementById('readingSection');
      const cardsGrid = document.getElementById('cardsGrid');
      if (readingSection) {
        readingSection.classList.toggle('cards-hidden', visibleCount === 0);
      }
      if (cardsGrid) {
        cardsGrid.classList.toggle('single-col', visibleCount === 1);
      }
      document.getElementById('cardLove').classList.toggle('is-hidden', !showLove);
      document.getElementById('cardMoney').classList.toggle('is-hidden', !showMoney);
      document.getElementById('cardHealth').classList.toggle('is-hidden', !showHealth);
      document.getElementById('cardKodam').classList.toggle('is-hidden', !showKodam);

      const bottomDock = document.getElementById('bottomDock');
      const dockToggle = document.getElementById('btnDockToggle');
      const collapsed = !!state.config.dockCollapsed;
      if (bottomDock) bottomDock.classList.toggle('is-collapsed', collapsed);
      if (dockToggle) {
        dockToggle.textContent = collapsed ? '^' : 'v';
        dockToggle.title = collapsed ? 'Tampilkan Kontrol' : 'Sembunyikan Kontrol';
      }

      const chip = document.getElementById('kodamModeChip');
      if (chip) {
        chip.textContent = state.config.kodamMode === 'ai' ? 'ROBOT AI' : 'TEMPLATE 15';
      }
    }

    function syncMasterCardToggle() {
      const enabled = !!document.getElementById('cfgShowCardsAll')?.checked;
      const grid = document.getElementById('cardChecksGrid');
      if (grid) {
        grid.style.opacity = enabled ? '1' : '0.45';
        grid.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.disabled = !enabled; });
      }
    }

    function toggleDockCollapse() {
      state.config.dockCollapsed = !state.config.dockCollapsed;
      persistSettings();
      applyConfigToUi();
    }

    function toggleKodamModeQuick() {
      state.config.kodamMode = state.config.kodamMode === 'ai' ? 'template' : 'ai';
      persistSettings();
      applyConfigToUi();
    }

    function initZodiacSelect() {
      const sel = document.getElementById('testZodiac');
      sel.innerHTML = ZODIACS.map(z => `<option value="${z.id}">${z.symbol} ${z.id}</option>`).join('');
    }

    function findZodiac(rawText) {
      const lower = String(rawText || '').toLowerCase();
      for (const z of ZODIACS) {
        for (const alias of z.aliases) {
          const re = new RegExp(`\\b${alias}\\b`, 'i');
          if (re.test(lower)) return z;
        }
      }
      return null;
    }

    function extractViewerNameAndZodiac(comment, fallbackSender) {
      const text = String(comment || '').trim();
      const zodiac = findZodiac(text);
      if (!zodiac) return null;

      let cleaned = text;
      for (const alias of zodiac.aliases) {
        cleaned = cleaned.replace(new RegExp(`\\b${alias}\\b`, 'ig'), ' ');
      }
      cleaned = cleaned
        .replace(/\b(ramal|ramalin|zodiak|bintang|cek|kodam|khodam|dong|kak|min|bang|halo|hai|tolong|saya|aku|nama|namaku|ya|nih)\b/ig, ' ')
        .replace(/[,:\-|/!?.@#]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      const finalName = (cleaned.length >= 2 ? cleaned : (fallbackSender || 'Sahabat')).slice(0, 26);
      return { name: finalName, zodiac };
    }

    function enqueueEntry(entry) {
      const userKey = (entry.userKey || entry.name || '').toLowerCase().trim();
      if (entry.isVip) {
        // Remove duplicate from regular queue when promoted to VIP
        state.commentQueue = state.commentQueue.filter(item => item.userKey !== userKey);
        state.vipQueue.push(entry);
        if (state.vipQueue.length > 20) state.vipQueue.shift();
      } else {
        // Avoid spamming regular queue with exact same user
        if (state.commentQueue.some(item => item.userKey === userKey) || state.vipQueue.some(item => item.userKey === userKey)) {
          renderQueues();
          return;
        }
        state.commentQueue.push(entry);
        if (state.commentQueue.length > 30) state.commentQueue.shift();
      }
      renderQueues();
      maybeProcessNext();
    }

    function renderQueues() {
      document.getElementById('vipCountBadge').textContent = `👑 ${state.vipQueue.length}`;
      document.getElementById('regCountBadge').textContent = `💬 ${state.commentQueue.length}`;

      const strip = document.getElementById('queueStrip');
      const items = [
        ...state.vipQueue.map(x => `<span class="q-chip vip">👑 ${escapeHtml(x.name)} • ${x.zodiac.symbol} ${x.zodiac.id}</span>`),
        ...state.commentQueue.map((x, idx) => `<span class="q-chip">#${idx + 1} ${escapeHtml(x.name)} • ${x.zodiac.symbol} ${x.zodiac.id}</span>`)
      ];
      strip.innerHTML = items.length > 0
        ? items.join('')
        : '<span class="q-empty">Antrean kosong • Kirim "Nama Zodiak" atau Gift untuk jalur langsung!</span>';
    }

    function maybeProcessNext() {
      if (!state.config.autoRun || state.isReading) return;
      const next = state.vipQueue.length > 0
        ? state.vipQueue.shift()
        : (state.commentQueue.length > 0 ? state.commentQueue.shift() : null);
      if (!next) return;
      renderQueues();
      startReading(next);
    }

    function startReading(entry) {
      state.current = entry;
      state.isReading = true;
      const reqId = `zodiac_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      state.activeRequestId = reqId;

      appEl.classList.add('is-thinking', 'has-viewer');
      appEl.classList.remove('is-speaking');
      appEl.classList.toggle('is-vip', Boolean(entry.isVip));

      // Update circular Zodiac viewer profile photo frame (shown on the LEFT of cenayang for EVERY reading)
      const haloEl = document.getElementById('vipZodiacHalo');
      if (haloEl) {
        const zTheme = ZODIAC_THEME[entry.zodiac.id] || ZODIAC_THEME.Aries;
        haloEl.style.setProperty('--zodiac-accent', zTheme.accent);
        haloEl.style.setProperty('--zodiac-accent2', zTheme.accent2);
        haloEl.style.setProperty('--zodiac-glow', zTheme.glow);
        document.getElementById('vipZodiacCrest').textContent = entry.zodiac.symbol;
        const vipInner = document.getElementById('vipPhotoInner');
        if (entry.avatar) {
          vipInner.innerHTML = `<img src="${escapeHtml(entry.avatar)}" alt="">`;
        } else {
          vipInner.textContent = (entry.name || (entry.isVip ? '👑' : entry.zodiac.symbol)).charAt(0).toUpperCase();
        }
        document.getElementById('vipPhotoRibbon').textContent = entry.isVip
          ? `👑 ${entry.name}`
          : `${entry.zodiac.symbol} ${entry.name}`;
      }

      document.getElementById('orbSymbol').textContent = entry.zodiac.symbol;
      document.getElementById('orbZodiacName').textContent = entry.zodiac.id;

      const avatarEl = document.getElementById('viewerAvatar');
      if (entry.avatar) {
        avatarEl.innerHTML = `<img src="${escapeHtml(entry.avatar)}" alt="">`;
      } else {
        avatarEl.textContent = (entry.name || '✨').charAt(0).toUpperCase();
      }
      document.getElementById('viewerName').textContent = entry.name;
      document.getElementById('viewerSub').textContent = entry.isVip
        ? `${entry.zodiac.symbol} ${entry.zodiac.id} • Gift: ${entry.giftLabel || 'VIP'}`
        : `${entry.zodiac.symbol} ${entry.zodiac.id} • Jalur Antrian`;

      const pill = document.getElementById('laneStatusPill');
      pill.className = entry.isVip ? 'lane-pill vip' : 'lane-pill reg';
      pill.textContent = entry.isVip ? '👑 MEMBACA VIP' : '🔮 MEMBACA…';

      const useMode = state.config.kodamMode === 'ai' ? 'ai' : 'template';
      document.getElementById('textAsmara').textContent = 'Menerawang energi bola kristal…';
      document.getElementById('textRezeki').textContent = 'Menghubungkan bintang rezeki…';
      document.getElementById('textKesehatan').textContent = 'Membaca aura semangat hari ini…';
      document.getElementById('textKodam').textContent = useMode === 'ai'
        ? 'Robot AI meracik Kodam pendamping unik…'
        : 'Mengundi dari 15 Kodam Template…';

      if (window.AndroidAiFortune && typeof window.AndroidAiFortune.requestZodiacReadingWithMode === 'function') {
        window.AndroidAiFortune.requestZodiacReadingWithMode(
          reqId,
          entry.name,
          entry.zodiac.id,
          Boolean(entry.isVip),
          entry.giftLabel || '',
          Boolean(state.config.speakTts),
          useMode
        );
      } else if (window.AndroidAiFortune && typeof window.AndroidAiFortune.requestZodiacReading === 'function') {
        window.AndroidAiFortune.requestZodiacReading(
          reqId,
          entry.name,
          entry.zodiac.id,
          Boolean(entry.isVip),
          entry.giftLabel || '',
          Boolean(state.config.speakTts)
        );
      } else {
        // Transparent message when opened outside Android bridge
        appEl.classList.remove('is-thinking');
        pill.className = 'lane-pill err';
        pill.textContent = 'BUTUH ANDROID AI';
        document.getElementById('textAsmara').textContent = 'Buka game ini dari aplikasi OBS TikTok Android agar terhubung ke Template Firebase AI Logic.';
        document.getElementById('textRezeki').textContent = '-';
        document.getElementById('textKesehatan').textContent = '-';
        document.getElementById('textKodam').textContent = '-';
        setTimeout(() => {
          if (state.activeRequestId === reqId) {
            state.isReading = false;
            maybeProcessNext();
          }
        }, 4000);
      }
    }

    window.__onAiFortuneResult = function(res) {
      if (!res || (state.activeRequestId && res.requestId !== state.activeRequestId)) return;
      appEl.classList.remove('is-thinking');

      const pill = document.getElementById('laneStatusPill');
      if (res.error) {
        appEl.classList.remove('is-speaking');
        pill.className = 'lane-pill err';
        pill.textContent = 'ERROR AI';
        document.getElementById('textAsmara').textContent = res.error;
        document.getElementById('textRezeki').textContent = 'Periksa koneksi internet & template Firebase AI Logic.';
        document.getElementById('textKesehatan').textContent = '-';
        document.getElementById('textKodam').textContent = '-';
        state.isReading = false;
        state.activeRequestId = null;
        return;
      }

      appEl.classList.add('is-speaking', 'has-viewer');
      pill.className = res.isVipGift ? 'lane-pill vip' : 'lane-pill reg';
      pill.textContent = res.isVipGift ? '👑 VIP LANGSUNG' : '🔮 RAMAL SELESAI';

      document.getElementById('textAsmara').textContent = res.asmara || '-';
      document.getElementById('textRezeki').textContent = res.rezeki || '-';
      document.getElementById('textKesehatan').textContent = res.kesehatan || '-';
      document.getElementById('textKodam').textContent = res.kodam || '-';
    };

    window.__onAiFortuneSpeechDone = function(reqId) {
      if (state.activeRequestId && reqId !== state.activeRequestId) return;
      appEl.classList.remove('is-thinking', 'is-speaking');
      state.isReading = false;
      state.activeRequestId = null;
      setTimeout(maybeProcessNext, 650);
    };

    function toggleAutoRun() {
      state.config.autoRun = !state.config.autoRun;
      persistSettings();
      applyConfigToUi();
      if (state.config.autoRun) maybeProcessNext();
    }

    function toggleVoice() {
      state.config.speakTts = !state.config.speakTts;
      persistSettings();
      applyConfigToUi();
    }

    function skipOrNext() {
      if (window.AndroidAiFortune && typeof window.AndroidAiFortune.stopReading === 'function') {
        window.AndroidAiFortune.stopReading();
      }
      appEl.classList.remove('is-thinking', 'is-speaking', 'is-vip', 'has-viewer');
      state.isReading = false;
      state.activeRequestId = null;
      const next = state.vipQueue.length > 0
        ? state.vipQueue.shift()
        : (state.commentQueue.length > 0 ? state.commentQueue.shift() : null);
      renderQueues();
      if (next) startReading(next);
    }

    function clearQueues() {
      state.vipQueue = [];
      state.commentQueue = [];
      renderQueues();
      closeModal('settingsModal');
    }

    function saveSettingsFromModal() {
      state.config.title = (document.getElementById('cfgTitle').value || '').trim() || '🔮 Ramal Zodiak';
      state.config.minVipCoins = Math.max(1, parseInt(document.getElementById('cfgMinCoins').value, 10) || 1);
      state.config.kodamMode = document.getElementById('cfgKodamMode').value === 'ai' ? 'ai' : 'template';
      state.config.showCardsAll = document.getElementById('cfgShowCardsAll').checked;
      state.config.showCardLove = document.getElementById('cfgCardLove').checked;
      state.config.showCardMoney = document.getElementById('cfgCardMoney').checked;
      state.config.showCardHealth = document.getElementById('cfgCardHealth').checked;
      state.config.showCardKodam = document.getElementById('cfgCardKodam').checked;
      state.config.speakTts = document.getElementById('cfgSpeakTts').checked;
      state.config.autoRun = document.getElementById('cfgAutoRun').checked;
      persistSettings();
      applyConfigToUi();
      closeModal('settingsModal');
      if (state.config.autoRun) maybeProcessNext();
    }

    function openModal(id) { document.getElementById(id).classList.add('open'); }
    function closeModal(id) { document.getElementById(id).classList.remove('open'); }

    function simulateEntry(isVip) {
      const name = (document.getElementById('testName').value || 'Budi').trim();
      const zodiacId = document.getElementById('testZodiac').value;
      const zodiac = ZODIACS.find(z => z.id === zodiacId) || ZODIACS[0];
      closeModal('testModal');
      enqueueEntry({
        userKey: `${name.toLowerCase()}_${Date.now()}`,
        name,
        zodiac,
        isVip,
        giftLabel: isVip ? 'Rose (Tes VIP)' : '',
        avatar: ''
      });
    }

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    /* Live TikTok Socket.IO & Android Bridge Events */
    const _zodiakAvatarCache = {};
    const _zodiakRecentEvents = new Map();

    function extractZodiakAvatar(data, userKey) {
      const direct = (data && (data.profilePic || data.profilePictureUrl || data.userAvatar || data.avatar || data.avatarUrl || (data.user && (data.user.profilePictureUrl || data.user.profilePic)))) || '';
      if (direct && userKey) _zodiakAvatarCache[userKey] = direct;
      return direct || (userKey ? (_zodiakAvatarCache[userKey] || '') : '');
    }

    function isZodiakDuplicate(key, windowMs) {
      const now = Date.now();
      const prev = _zodiakRecentEvents.get(key);
      if (prev && (now - prev) < windowMs) return true;
      _zodiakRecentEvents.set(key, now);
      if (_zodiakRecentEvents.size > 150) {
        const oldest = _zodiakRecentEvents.keys().next().value;
        _zodiakRecentEvents.delete(oldest);
      }
      return false;
    }

    function handleViewerJoinEvent(data) {
      if (!data) return;
      const sender = data.nickname || data.uniqueId || data.user || '';
      const userKey = String(data.uniqueId || sender).toLowerCase().trim();
      if (!userKey) return;
      extractZodiakAvatar(data, userKey);
    }

    function handleChatEvent(data) {
      if (!data) return;
      const sender = data.nickname || data.uniqueId || data.user || 'Penonton';
      const userKey = String(data.uniqueId || sender).toLowerCase().trim();
      const comment = String(data.comment || data.message || data.text || '').trim();
      if (isZodiakDuplicate(`chat:${userKey}:${comment}`, 1500)) return;
      const avatar = extractZodiakAvatar(data, userKey);

      const parsed = extractViewerNameAndZodiac(comment, sender);
      if (!parsed) return;

      state.viewerZodiacMap[userKey] = {
        name: parsed.name,
        zodiac: parsed.zodiac,
        avatar
      };

      const pendingVip = state.pendingVipGiftUsers[userKey];
      if (pendingVip) {
        delete state.pendingVipGiftUsers[userKey];
        enqueueEntry({
          userKey,
          name: parsed.name,
          zodiac: parsed.zodiac,
          isVip: true,
          giftLabel: pendingVip.giftLabel,
          avatar
        });
      } else {
        enqueueEntry({
          userKey,
          name: parsed.name,
          zodiac: parsed.zodiac,
          isVip: false,
          avatar
        });
      }
    }

    function handleGiftEvent(data) {
      if (!data) return;
      if (data.giftType === 1 && data.repeatEnd === false) return;
      const sender = data.nickname || data.uniqueId || data.user || 'Penonton';
      const userKey = String(data.uniqueId || sender).toLowerCase().trim();
      const repeatCount = parseInt(data.repeatCount || data.giftCount || 1, 10) || 1;
      const unitCoins = parseInt(data.diamondCount ?? data.coinCount ?? data.coins ?? 1, 10) || 1;
      const totalCoins = unitCoins * repeatCount;
      const giftName = data.giftName || 'Gift';
      if (isZodiakDuplicate(`gift:${userKey}:${giftName}:${repeatCount}`, 1500)) return;
      const avatar = extractZodiakAvatar(data, userKey);

      if (totalCoins < (state.config.minVipCoins || 1)) return;

      const known = state.viewerZodiacMap[userKey];
      if (known) {
        enqueueEntry({
          userKey,
          name: known.name,
          zodiac: known.zodiac,
          isVip: true,
          giftLabel: `${repeatCount}x ${giftName} (${totalCoins} koin)`,
          avatar: avatar || known.avatar
        });
      } else {
        // Save VIP pass so their next zodiac comment jumps straight into VIP direct lane
        state.pendingVipGiftUsers[userKey] = {
          giftLabel: `${repeatCount}x ${giftName} (${totalCoins} koin)`,
          at: Date.now()
        };
      }
    }

    // Native Android WebView Event Bridge (FloatingChatService)
    window.triggerSocketEvent = function(type, rawData) {
      try {
        const data = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
        const dot = document.getElementById('connDot');
        if (dot) dot.classList.add('online');
        if (type === 'chat' || type === 'comment') handleChatEvent(data);
        else if (type === 'gift') handleGiftEvent(data);
        else if (type === 'viewer-join' || type === 'member' || type === 'join') handleViewerJoinEvent(data);
      } catch (err) {
        console.warn('[RamalZodiak] triggerSocketEvent error:', err);
      }
    };

    function connectSocket() {
      if (typeof io !== 'function') return;
      const params = new URLSearchParams(window.location.search);
      const room = (params.get('room') || '').replace('@', '').trim();
      const server = (params.get('server') || atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=')).replace(/\/+$/, '');
      if (!room) return;

      try {
        const socket = io(server, {
          query: { room },
          transports: ['websocket', 'polling'],
          reconnection: true,
          reconnectionDelay: 2500
        });
        socket.on('connect', () => {
          document.getElementById('connDot').classList.add('online');
          if (typeof socket.emit === 'function') {
            socket.emit('join-room', { room });
            socket.emit('connect-tiktok', { username: room, room });
          }
        });
        socket.on('disconnect', () => {
          document.getElementById('connDot').classList.remove('online');
        });
        socket.on('viewer-join', handleViewerJoinEvent);
        socket.on('member', handleViewerJoinEvent);
        socket.on('join', handleViewerJoinEvent);
        socket.on('chat', handleChatEvent);
        socket.on('comment', handleChatEvent);
        socket.on('gift', handleGiftEvent);
      } catch (_) {}
    }

    /* Ambient floating stardust canvas */
    function startSparkles() {
      const canvas = document.getElementById('sparkleCanvas');
      const ctx = canvas.getContext('2d');
      let particles = [];

      function resize() {
        canvas.width = appEl.clientWidth || 360;
        canvas.height = appEl.clientHeight || 640;
      }
      resize();
      window.addEventListener('resize', resize);

      for (let i = 0; i < 36; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          r: Math.random() * 2.1 + 0.6,
          vy: -(Math.random() * 0.35 + 0.12),
          vx: (Math.random() - 0.5) * 0.2,
          phase: Math.random() * Math.PI * 2,
          color: i % 3 === 0 ? '#fde68a' : (i % 3 === 1 ? '#67e8f9' : '#e879f9')
        });
      }

      function tick() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const speedBoost = appEl.classList.contains('is-thinking') ? 2.8 : 1;
        for (const p of particles) {
          p.y += p.vy * speedBoost;
          p.x += p.vx;
          p.phase += 0.04;
          if (p.y < -8) {
            p.y = canvas.height + 8;
            p.x = Math.random() * canvas.width;
          }
          const alpha = 0.28 + 0.58 * (0.5 + 0.5 * Math.sin(p.phase));
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }

    /* Direct SVG Face Animation Loop (lip-sync mouth + natural eye blinks + expressive brows)
       Drives attributes directly so animation stays 100% smooth in Android WebView even when reading cards are hidden. */
    function startCenayangFaceAnimation() {
      const mouthIdle = document.getElementById('cenayangMouthIdle');
      const mouthOpen = document.getElementById('cenayangMouthOpen');
      const eyeLeft = document.getElementById('eyeLeftBall');
      const eyeRight = document.getElementById('eyeRightBall');
      const sparkLeft = document.getElementById('eyeLeftSpark');
      const sparkRight = document.getElementById('eyeRightSpark');
      const glowLeft = document.getElementById('eyeLeftGlow');
      const glowRight = document.getElementById('eyeRightGlow');
      const browLeft = document.getElementById('browLeft');
      const browRight = document.getElementById('browRight');
      if (!mouthIdle || !mouthOpen || !eyeLeft || !eyeRight) return;

      let nextBlinkAt = performance.now() + 2000;
      let blinkStart = 0;

      function tickFace(now) {
        const isSpeaking = appEl.classList.contains('is-speaking');
        const isThinking = appEl.classList.contains('is-thinking');

        // Natural blinking (faster & more expressive when speaking/thinking)
        if (now >= nextBlinkAt && blinkStart === 0) {
          blinkStart = now;
        }
        let eyeRy = 6;
        if (blinkStart > 0) {
          const dt = now - blinkStart;
          if (dt < 75) {
            eyeRy = 6 * (1 - dt / 75);
          } else if (dt < 165) {
            eyeRy = 6 * ((dt - 75) / 90);
          } else {
            blinkStart = 0;
            eyeRy = 6;
            const gap = isSpeaking ? (1400 + Math.random() * 1400) : (2600 + Math.random() * 1800);
            nextBlinkAt = now + gap;
          }
        }
        const safeRy = Math.max(0.4, eyeRy).toFixed(2);
        eyeLeft.setAttribute('ry', safeRy);
        eyeRight.setAttribute('ry', safeRy);
        if (sparkLeft && sparkRight) {
          const sparkOp = eyeRy > 2.2 ? '1' : '0';
          const lookOffsetX = isSpeaking ? Math.sin(now * 0.0024) * 1.1 : (isThinking ? Math.sin(now * 0.004) * 1.5 : 0);
          sparkLeft.setAttribute('opacity', sparkOp);
          sparkRight.setAttribute('opacity', sparkOp);
          sparkLeft.setAttribute('cx', (87 + lookOffsetX).toFixed(2));
          sparkRight.setAttribute('cx', (117 + lookOffsetX).toFixed(2));
        }
        if (glowLeft && glowRight) {
          const gOp = isThinking
            ? (0.65 + 0.35 * Math.sin(now * 0.01))
            : (isSpeaking ? (0.38 + 0.32 * Math.sin(now * 0.009)) : 0.16);
          glowLeft.setAttribute('opacity', gOp.toFixed(2));
          glowRight.setAttribute('opacity', gOp.toFixed(2));
        }

        // Subtle brow lift when speaking/thinking
        if (browLeft && browRight) {
          const lift = isSpeaking ? (Math.sin(now * 0.007) * 1.8 + 1.2) : (isThinking ? 1.5 : 0);
          const blY = (69 - lift).toFixed(2);
          const blTip = (65 - lift * 1.2).toFixed(2);
          browLeft.setAttribute('d', `M77 ${blY} Q85 ${blTip} 92 ${blY}`);
          browRight.setAttribute('d', `M108 ${blY} Q115 ${blTip} 123 ${blY}`);
        }

        // Lively syllable-style lip-sync mouth movement during speaking
        if (isSpeaking) {
          const wave = Math.abs(Math.sin(now * 0.014)) * 0.65 + Math.abs(Math.sin(now * 0.029)) * 0.35;
          const mRy = (1.6 + wave * 5.2).toFixed(2);
          const mRx = (4.6 + (1 - wave) * 2.8).toFixed(2);
          mouthIdle.setAttribute('opacity', '0');
          mouthOpen.setAttribute('opacity', '1');
          mouthOpen.setAttribute('ry', mRy);
          mouthOpen.setAttribute('rx', mRx);
        } else {
          mouthIdle.setAttribute('opacity', '1');
          mouthOpen.setAttribute('opacity', '0');
          mouthOpen.setAttribute('ry', '0.2');
        }

        requestAnimationFrame(tickFace);
      }
      requestAnimationFrame(tickFace);
    }

    initZodiacSelect();
    loadSettings();
    renderQueues();
    startSparkles();
    startCenayangFaceAnimation();
    connectSocket();

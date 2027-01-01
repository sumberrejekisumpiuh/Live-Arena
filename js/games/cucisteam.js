(() => {
    'use strict';

    // =========================================================================
    // 1. CONFIG, URL PARAMS & DEFAULT QUOTES
    // =========================================================================
    const STAGE_W = 540;
    const STAGE_H = 960;

    const urlParams = new URLSearchParams(window.location.search);
    const ROOM = (urlParams.get('room') || '').replace(/^@+/, '').trim();
    const IS_ANDROID_LOCAL = window.location.protocol === 'file:' || window.location.hostname === 'appassets.androidplatform.net';
    const SERVER_HOST = (urlParams.get('server') || atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=')).replace(/\/+$/, '');

    const DEFAULT_QUOTES = [
      "NGGAK PAPA\nAKU KUAT KOK.",
      "MASIH TERINGAT\nDIRIMU",
      "PULANG MALU\nTAK PULANG RINDU",
      "REJEKI GAK AKAN\nTERTUKAR BOSS!",
      "SEMANGAT CARI\nCUAN HALAL",
      "BIAR LAMBAT\nASAL SELAMAT",
      "DOA IBU SEPANJANG\nJALAN PANTURA",
      "JANGAN LUPA\nBAHAGIA HARI INI",
      "KERJA KERAS\nDEMI MASA DEPAN",
      "GANTENG DOANG\nJEMPUT CEWEK DEPAN GANG"
    ];

    // Bundled TikTok Gift Catalog (img/tiktokgift/)
    const GIFT_ICON_CATALOG = [
      { id: 'any',         asset: 'img/tiktokgift/mawar.png',           label: 'Semua Gift (Sesuai Koin)', coin: 1,    keywords: [] },
      { id: 'mawar',       asset: 'img/tiktokgift/mawar.png',           label: 'Mawar / Rose',             coin: 1,    keywords: ['mawar', 'rose', 'bunga'] },
      { id: 'tiktok',      asset: 'img/tiktokgift/tiktok.png',          label: 'TikTok',                   coin: 1,    keywords: ['tiktok', 'tik tok'] },
      { id: 'kopi',        asset: 'img/tiktokgift/kopi.png',            label: 'Kopi / Coffee',            coin: 1,    keywords: ['kopi', 'coffee'] },
      { id: 'eskrim',      asset: 'img/tiktokgift/kerucuteskrim.png',   label: 'Es Krim',                  coin: 1,    keywords: ['es krim', 'ice cream', 'kerucut'] },
      { id: 'kecup',       asset: 'img/tiktokgift/kecupjauh.png',       label: 'Kecup Jauh',               coin: 1,    keywords: ['kecup', 'kiss', 'blow kiss'] },
      { id: 'ketupat',     asset: 'img/tiktokgift/ketupat.png',         label: 'Ketupat',                  coin: 1,    keywords: ['ketupat'] },
      { id: 'sayapperi',   asset: 'img/tiktokgift/Sayapperi.png',       label: 'Sayap Peri',               coin: 1,    keywords: ['sayap peri', 'fairy', 'sayap'] },
      { id: 'headphone',   asset: 'img/tiktokgift/headphone.png',       label: 'Headphone',                coin: 1,    keywords: ['headphone', 'musik'] },
      { id: 'powerhug',    asset: 'img/tiktokgift/powerhug.png',        label: 'Power Hug',                coin: 1,    keywords: ['power hug', 'peluk', 'hug'] },
      { id: 'fingerheart', asset: 'img/tiktokgift/fingerheart.png',     label: 'Finger Heart',             coin: 5,    keywords: ['finger heart', 'fingerheart', 'jari hati', 'hati jari'] },
      { id: 'ronatipis',   asset: 'img/tiktokgift/Ronatipis.png',       label: 'Rona Tipis',               coin: 5,    keywords: ['rona tipis', 'peach', 'blush'] },
      { id: 'rose',        asset: 'img/tiktokgift/rose.png',            label: 'Rosa',                     coin: 10,   keywords: ['rosa', 'rose gold', 'mawar emas'] },
      { id: 'tiket',       asset: 'img/tiktokgift/TiketPerjalanan.png', label: 'Tiket Perjalanan',         coin: 10,   keywords: ['tiket', 'ticket', 'perjalanan'] },
      { id: 'slowmo',      asset: 'img/tiktokgift/Slowmotion.png',      label: 'Slow Motion',              coin: 10,   keywords: ['slowmo', 'slow motion', 'siput'] },
      { id: 'bravo',       asset: 'img/tiktokgift/Barvo.png',           label: 'Bravo',                    coin: 15,   keywords: ['bravo', 'barvo'] },
      { id: 'apresiasi',   asset: 'img/tiktokgift/Apresiasi.png',       label: 'Apresiasi',                coin: 20,   keywords: ['apresiasi', 'gitar', 'guitar'] },
      { id: 'murka',       asset: 'img/tiktokgift/ModeMurka.png',       label: 'Mode Murka',               coin: 20,   keywords: ['mode murka', 'murka', 'cabai', 'chili'] },
      { id: 'lol',         asset: 'img/tiktokgift/LOL.png',             label: 'LOL',                      coin: 20,   keywords: ['lol', 'ketawa'] },
      { id: 'donat',       asset: 'img/tiktokgift/donat.png',           label: 'Donat',                    coin: 30,   keywords: ['donat', 'donut', 'doughnut'] },
      { id: 'crane',       asset: 'img/tiktokgift/PaperCrane.png',      label: 'Paper Crane',              coin: 99,   keywords: ['paper crane', 'crane', 'bangau'] },
      { id: 'jamur',       asset: 'img/tiktokgift/JamurBernyanyi.png',  label: 'Jamur Bernyanyi',          coin: 99,   keywords: ['jamur', 'mushroom'] },
      { id: 'confetti',    asset: 'img/tiktokgift/Confetti.png',        label: 'Confetti',                 coin: 100,  keywords: ['confetti', 'konfeti'] },
      { id: 'bouquet',     asset: 'img/tiktokgift/Bouquet.png',         label: 'Bouquet',                  coin: 100,  keywords: ['bouquet', 'buket'] },
      { id: 'chicken',     asset: 'img/tiktokgift/Chickenandcola.png',  label: 'Chicken & Cola',           coin: 100,  keywords: ['chicken', 'ayam', 'cola'] },
      { id: 'kacamata',    asset: 'img/tiktokgift/KacamataCinta.png',   label: 'Kacamata Cinta',           coin: 149,  keywords: ['kacamata', 'sunglasses', 'glasses'] },
      { id: 'hearts',      asset: 'img/tiktokgift/Hearts.png',          label: 'Hearts',                   coin: 199,  keywords: ['hearts', 'love hearts', 'cinta'] },
      { id: 'naughty',     asset: 'img/tiktokgift/NaughtyCicken.png',   label: 'Naughty Chick',            coin: 299,  keywords: ['naughty', 'anak ayam', 'chick'] },
      { id: 'whale',       asset: 'img/tiktokgift/WhaleDiving.png',     label: 'Whale Diving',             coin: 2150, keywords: ['whale', 'paus', 'diving'] }
    ];

    function findGiftCatalogItem(id) {
      return GIFT_ICON_CATALOG.find(g => g.id === id) || GIFT_ICON_CATALOG[0];
    }

    function createDefaultGiftRules() {
      return [
        { enabled: true, giftId: 'mawar',       matchMode: 'both', minCoins: 1,   vehicleType: 'auto',      washBoost: 'normal', allowChatText: false, customQuote: '' },
        { enabled: true, giftId: 'fingerheart', matchMode: 'both', minCoins: 5,   vehicleType: 'truck_bak', washBoost: 'turbo',  allowChatText: false, customQuote: '' },
        { enabled: true, giftId: 'donat',       matchMode: 'both', minCoins: 30,  vehicleType: 'bus',       washBoost: 'turbo',  allowChatText: true,  customQuote: '' }
      ];
    }

    function sanitizeGiftRules(list) {
      if (!Array.isArray(list) || list.length === 0) return createDefaultGiftRules();
      return list.slice(0, 12).map(r => {
        const cat = findGiftCatalogItem(r && r.giftId ? String(r.giftId) : 'mawar');
        const mm = (r && (r.matchMode === 'icon' || r.matchMode === 'coin' || r.matchMode === 'both')) ? r.matchMode : 'both';
        const vt = (r && (r.vehicleType === 'truck_bak' || r.vehicleType === 'truck' || r.vehicleType === 'bus' || r.vehicleType === 'auto')) ? r.vehicleType : 'auto';
        const wb = (r && r.washBoost === 'turbo') ? 'turbo' : 'normal';
        const mc = Math.max(1, parseInt(r && r.minCoins, 10) || cat.coin || 1);
        const allowChat = (r && typeof r.allowChatText === 'boolean')
          ? r.allowChatText
          : (cat.id === 'donat' || mc >= 30);
        return {
          enabled: r ? r.enabled !== false : true,
          giftId: cat.id,
          matchMode: mm,
          minCoins: mc,
          vehicleType: vt,
          washBoost: wb,
          allowChatText: allowChat,
          customQuote: r && typeof r.customQuote === 'string' ? r.customQuote.slice(0, 48) : ''
        };
      });
    }

    // 8 Gorgeous Offline Fonts for Vehicle Kata-Kata (bundled in app/src/main/assets/fonts/)
    const QUOTE_FONTS = [
      {
        id: 'lobster',
        label: 'Kaligrafi',
        sample: 'Indah',
        family: '"CS_Lobster", Georgia, serif',
        weight: '400',
        caseStyle: 'title',
        scale: 1.12,
        strokeRatio: 0.17,
        glow: 'rgba(250, 204, 21, 0.55)',
        grad1: ['#fffbeb', '#fde047', '#f59e0b'],
        grad2: ['#fff1f2', '#fda4af', '#f43f5e']
      },
      {
        id: 'pacifico',
        label: 'Estetik',
        sample: 'Cantik',
        family: '"CS_Pacifico", cursive',
        weight: '400',
        caseStyle: 'title',
        scale: 1.02,
        strokeRatio: 0.17,
        glow: 'rgba(244, 114, 182, 0.6)',
        grad1: ['#ffffff', '#fbcfe8', '#ec4899'],
        grad2: ['#ecfeff', '#67e8f9', '#38bdf8']
      },
      {
        id: 'bangers',
        label: 'Racing',
        sample: 'GASPOL',
        family: '"CS_Bangers", Impact, sans-serif',
        weight: '400',
        caseStyle: 'upper',
        scale: 1.24,
        strokeRatio: 0.20,
        glow: 'rgba(249, 115, 22, 0.6)',
        grad1: ['#fef9c3', '#facc15', '#ea580c'],
        grad2: ['#ffffff', '#bae6fd', '#0284c7']
      },
      {
        id: 'fredoka',
        label: 'Pop Bulat',
        sample: 'Gemoy',
        family: '"CS_Fredoka", "Segoe UI", sans-serif',
        weight: '700',
        caseStyle: 'title',
        scale: 1.04,
        strokeRatio: 0.20,
        glow: 'rgba(56, 189, 248, 0.58)',
        grad1: ['#e0f2fe', '#7dd3fc', '#0284c7'],
        grad2: ['#fef08a', '#facc15', '#f97316']
      },
      {
        id: 'caveat',
        label: 'Kuas Seni',
        sample: 'Santuy',
        family: '"CS_CaveatBrush", cursive',
        weight: '400',
        caseStyle: 'title',
        scale: 1.18,
        strokeRatio: 0.17,
        glow: 'rgba(52, 211, 153, 0.55)',
        grad1: ['#ecfdf5', '#6ee7b7', '#10b981'],
        grad2: ['#fef9c3', '#fde047', '#f59e0b']
      },
      {
        id: 'marker',
        label: 'Grafiti',
        sample: 'OLENG!',
        family: '"CS_Marker", Impact, sans-serif',
        weight: '400',
        caseStyle: 'upper',
        scale: 0.96,
        strokeRatio: 0.19,
        glow: 'rgba(163, 230, 53, 0.55)',
        grad1: ['#f7fee7', '#bef264', '#65a30d'],
        grad2: ['#ffffff', '#f9a8d4', '#db2777']
      },
      {
        id: 'anton',
        label: 'Pantura',
        sample: 'TEGAS',
        family: '"CS_Anton", Impact, sans-serif',
        weight: '400',
        caseStyle: 'upper',
        scale: 1.14,
        strokeRatio: 0.20,
        glow: 'rgba(250, 204, 21, 0.52)',
        grad1: ['#fef08a', '#facc15', '#f97316'],
        grad2: ['#ffffff', '#f472b6', '#ec4899']
      },
      {
        id: 'patua',
        label: 'Retro',
        sample: 'Klasik',
        family: '"CS_PatuaOne", Georgia, serif',
        weight: '400',
        caseStyle: 'title',
        scale: 1.02,
        strokeRatio: 0.19,
        glow: 'rgba(251, 146, 60, 0.55)',
        grad1: ['#ffedd5', '#fdba74', '#ea580c'],
        grad2: ['#f0f9ff', '#93c5fd', '#3b82f6']
      }
    ];

    let quoteFontCycleIdx = 0;
    function getQuoteFontSpec(fontId) {
      return QUOTE_FONTS.find(f => f.id === fontId) || QUOTE_FONTS[0];
    }

    function pickQuoteFontId() {
      if (settings.quoteFont && settings.quoteFont !== 'random') {
        return getQuoteFontSpec(settings.quoteFont).id;
      }
      const chosen = QUOTE_FONTS[quoteFontCycleIdx % QUOTE_FONTS.length];
      quoteFontCycleIdx++;
      return chosen.id;
    }

    function formatQuoteLineForFont(rawLine, caseStyle) {
      const s = String(rawLine || '').trim();
      if (!s) return '';
      if (caseStyle === 'upper') return s.toUpperCase();
      // Convert ALL-CAPS phrases smoothly into readable Title Case for cursive/script fonts
      return s.toLowerCase().replace(/(^|[\s\-\/.,!?])([a-z])/g, (m, sep, ch) => sep + ch.toUpperCase());
    }

    // Preload all bundled custom fonts so Canvas 2D renders them immediately on first VIP vehicle
    if (document.fonts && typeof document.fonts.load === 'function') {
      QUOTE_FONTS.forEach(f => {
        try { document.fonts.load(`${f.weight} 24px ${f.family}`); } catch (_) {}
      });
    }

    const SETTINGS_KEY_V1 = 'cucisteam_settings_v1';
    const SETTINGS_KEY_V2 = 'cucisteam_settings_v2';
    const SETTINGS_KEY = 'cucisteam_settings_v3';
    const settings = {
      joinVehicleMode: 'motor', // motor (Default: Sepeda Motor + Pengendara penuh lumpur) | slots (Truk 3 / Bus 4 foto bulat)
      vehicleMode: 'alternate', // alternate (Truk Bak, Truk Box, Bus) | truck_bak | truck | bus
      washSpeed: 'normal',      // normal | fast | turbo
      joinFillsSlot: true,      // Aktifkan trigger penonton masuk
      sfxEnabled: true,
      hideMenuBtn: false,       // Sembunyikan tombol roda gigi pojok kiri bawah (tap sudut kiri bawah untuk buka lagi)
      giftTriggerMode: 'all',   // all | rules
      giftMinCoins: 1,
      giftPreemptJoin: true,    // Gift langsung skip penonton masuk & ganti kendaraan VIP
      chatWaitSeconds: 12,      // Waktu tunggu komentar penonton setelah kirim Gift ber-teks chat (misal Donat)
      quoteFont: 'random',      // random | lobster | pacifico | bangers | fredoka | caveat | marker | anton | patua
      giftRules: createDefaultGiftRules(),
      quotes: DEFAULT_QUOTES.slice()
    };

    function readRawSettings(key) {
      let raw = null;
      try {
        if (window.AndroidGameSettings && typeof window.AndroidGameSettings.loadSettings === 'function') {
          raw = window.AndroidGameSettings.loadSettings(key);
        }
      } catch (_) {}
      if (!raw) {
        try { raw = localStorage.getItem(key); } catch (_) {}
      }
      return raw;
    }

    function loadSettings() {
      try {
        let raw = readRawSettings(SETTINGS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.joinVehicleMode === 'motor' || parsed.joinVehicleMode === 'slots') settings.joinVehicleMode = parsed.joinVehicleMode;
          if (parsed.vehicleMode) settings.vehicleMode = parsed.vehicleMode;
          if (parsed.washSpeed) settings.washSpeed = parsed.washSpeed;
          if (typeof parsed.joinFillsSlot === 'boolean') settings.joinFillsSlot = parsed.joinFillsSlot;
          if (typeof parsed.sfxEnabled === 'boolean') settings.sfxEnabled = parsed.sfxEnabled;
          if (typeof parsed.hideMenuBtn === 'boolean') settings.hideMenuBtn = parsed.hideMenuBtn;
          if (parsed.giftTriggerMode === 'all' || parsed.giftTriggerMode === 'rules') settings.giftTriggerMode = parsed.giftTriggerMode;
          if (parsed.giftMinCoins != null) settings.giftMinCoins = Math.max(1, parseInt(parsed.giftMinCoins, 10) || 1);
          if (typeof parsed.giftPreemptJoin === 'boolean') settings.giftPreemptJoin = parsed.giftPreemptJoin;
          if (parsed.chatWaitSeconds != null) settings.chatWaitSeconds = clamp(parseInt(parsed.chatWaitSeconds, 10) || 12, 5, 30);
          if (typeof parsed.quoteFont === 'string') {
            settings.quoteFont = (parsed.quoteFont === 'random' || QUOTE_FONTS.some(f => f.id === parsed.quoteFont))
              ? parsed.quoteFont
              : 'random';
          }
          if (Array.isArray(parsed.giftRules)) settings.giftRules = sanitizeGiftRules(parsed.giftRules);
          if (Array.isArray(parsed.quotes) && parsed.quotes.length > 0) settings.quotes = parsed.quotes;
        } else {
          // Migrate user preferences from v2/v1 while activating new default Motorcycle Join trigger!
          const rawPrev = readRawSettings(SETTINGS_KEY_V2) || readRawSettings(SETTINGS_KEY_V1);
          if (rawPrev) {
            const pPrev = JSON.parse(rawPrev);
            if (pPrev.vehicleMode) settings.vehicleMode = pPrev.vehicleMode;
            if (pPrev.washSpeed) settings.washSpeed = pPrev.washSpeed;
            if (typeof pPrev.sfxEnabled === 'boolean') settings.sfxEnabled = pPrev.sfxEnabled;
            if (pPrev.giftTriggerMode === 'all' || pPrev.giftTriggerMode === 'rules') settings.giftTriggerMode = pPrev.giftTriggerMode;
            if (pPrev.giftMinCoins != null) settings.giftMinCoins = Math.max(1, parseInt(pPrev.giftMinCoins, 10) || 1);
            if (typeof pPrev.giftPreemptJoin === 'boolean') settings.giftPreemptJoin = pPrev.giftPreemptJoin;
            if (pPrev.chatWaitSeconds != null) settings.chatWaitSeconds = clamp(parseInt(pPrev.chatWaitSeconds, 10) || 12, 5, 30);
            if (typeof pPrev.quoteFont === 'string' && (pPrev.quoteFont === 'random' || QUOTE_FONTS.some(f => f.id === pPrev.quoteFont))) {
              settings.quoteFont = pPrev.quoteFont;
            }
            if (Array.isArray(pPrev.giftRules)) settings.giftRules = sanitizeGiftRules(pPrev.giftRules);
            if (Array.isArray(pPrev.quotes) && pPrev.quotes.length > 0) settings.quotes = pPrev.quotes;
          }
        }
      } catch (_) {}
      syncSettingsUI();
    }

    function persistSettings() {
      const payload = JSON.stringify(settings);
      try { localStorage.setItem(SETTINGS_KEY, payload); } catch (_) {}
      try {
        if (window.AndroidGameSettings && typeof window.AndroidGameSettings.saveSettings === 'function') {
          window.AndroidGameSettings.saveSettings(SETTINGS_KEY, payload);
        }
      } catch (_) {}
    }

    function matchGiftTriggerRule(giftName, totalCoins) {
      const normName = String(giftName || '').toLowerCase().trim();
      const coins = Math.max(1, Number(totalCoins) || 1);
      const activeRules = (settings.giftRules || []).filter(r => r && r.enabled);

      // 1) Exact / keyword gift name match first (highest minCoins rule wins if multiple match)
      let bestIconRule = null;
      for (const rule of activeRules) {
        if (rule.giftId === 'any') continue;
        if (rule.matchMode !== 'icon' && rule.matchMode !== 'both') continue;
        const cat = findGiftCatalogItem(rule.giftId);
        const kws = (cat.keywords || []).concat([cat.label.toLowerCase(), cat.id.toLowerCase()]);
        const nameHit = kws.some(k => k && normName.includes(k));
        if (nameHit && (!bestIconRule || rule.minCoins > bestIconRule.minCoins)) {
          bestIconRule = rule;
        }
      }
      if (bestIconRule) {
        return { matched: true, rule: bestIconRule };
      }

      // 2) Coin threshold match across enabled rules (highest eligible minCoins wins)
      let bestCoinRule = null;
      for (const rule of activeRules) {
        const allowCoin = (rule.giftId === 'any') || rule.matchMode === 'coin' || rule.matchMode === 'both';
        if (allowCoin && coins >= rule.minCoins) {
          if (!bestCoinRule || rule.minCoins > bestCoinRule.minCoins) {
            bestCoinRule = rule;
          }
        }
      }
      if (bestCoinRule) {
        return { matched: true, rule: bestCoinRule };
      }

      // 3) Fallback for 'all' mode using global giftMinCoins
      if (settings.giftTriggerMode === 'all') {
        const minC = Math.max(1, Number(settings.giftMinCoins) || 1);
        if (coins >= minC) {
          return { matched: true, rule: null };
        }
      }
      return { matched: false, rule: null };
    }

    function escapeHtmlAttr(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }

    function renderGiftRulesUI() {
      const box = document.getElementById('giftRulesList');
      if (!box) return;
      const rules = settings.giftRules || [];
      if (rules.length === 0) {
        box.innerHTML = '<div class="hint-txt">Belum ada aturan gift. Klik "+ Tambah Aturan Gift".</div>';
        return;
      }
      box.innerHTML = rules.map((rule, idx) => {
        const cat = findGiftCatalogItem(rule.giftId);
        const giftOptions = GIFT_ICON_CATALOG.map(g =>
          `<option value="${g.id}" ${g.id === rule.giftId ? 'selected' : ''}>${g.label}${g.id !== 'any' ? ` (${g.coin}🪙)` : ''}</option>`
        ).join('');
        return `
          <div class="gift-rule-card ${rule.enabled ? '' : 'disabled'}">
            <div class="gr-top">
              <input type="checkbox" ${rule.enabled ? 'checked' : ''} onchange="updateGiftRuleField(${idx}, 'enabled', this.checked)" />
              <img class="gr-icon" src="${cat.asset}" alt="${escapeHtmlAttr(cat.label)}" onerror="this.style.visibility='hidden'" />
              <select class="gr-select" onchange="updateGiftRuleField(${idx}, 'giftId', this.value)">
                ${giftOptions}
              </select>
            </div>
            <div class="gr-grid">
              <div class="gr-field">
                <label>Minimal Koin 🪙</label>
                <input type="number" min="1" max="99999" value="${rule.minCoins}" onchange="updateGiftRuleField(${idx}, 'minCoins', this.value)" />
              </div>
              <div class="gr-field">
                <label>Cocokkan Berdasarkan</label>
                <select onchange="updateGiftRuleField(${idx}, 'matchMode', this.value)">
                  <option value="both" ${rule.matchMode === 'both' ? 'selected' : ''}>Nama Gift / Koin</option>
                  <option value="icon" ${rule.matchMode === 'icon' ? 'selected' : ''}>Khusus Nama Gift</option>
                  <option value="coin" ${rule.matchMode === 'coin' ? 'selected' : ''}>Minimal Koin Saja</option>
                </select>
              </div>
              <div class="gr-field">
                <label>Kendaraan VIP</label>
                <select onchange="updateGiftRuleField(${idx}, 'vehicleType', this.value)">
                  <option value="auto" ${rule.vehicleType === 'auto' ? 'selected' : ''}>Bergantian</option>
                  <option value="truck_bak" ${rule.vehicleType === 'truck_bak' ? 'selected' : ''}>Khusus Truk Bak Kayu</option>
                  <option value="truck" ${rule.vehicleType === 'truck' ? 'selected' : ''}>Khusus Truk Box</option>
                  <option value="bus" ${rule.vehicleType === 'bus' ? 'selected' : ''}>Khusus Bus Airbrush</option>
                </select>
              </div>
              <div class="gr-field">
                <label>Kecepatan Semprot</label>
                <select onchange="updateGiftRuleField(${idx}, 'washBoost', this.value)">
                  <option value="normal" ${rule.washBoost === 'normal' ? 'selected' : ''}>Normal</option>
                  <option value="turbo" ${rule.washBoost === 'turbo' ? 'selected' : ''}>Turbo ⚡ 2X</option>
                </select>
              </div>
            </div>
            <div class="gr-field">
              <label>Teks Bodi dari Komentar Chat Penonton</label>
              <select onchange="updateGiftRuleField(${idx}, 'allowChatText', this.value === 'true')">
                <option value="false" ${!rule.allowChatText ? 'selected' : ''}>Kata-Kata Default / Acak</option>
                <option value="true" ${rule.allowChatText ? 'selected' : ''}>💬 Tunggu &amp; Pakai Komentar Chat Penonton</option>
              </select>
            </div>
            <div class="gr-field">
              <label>Kata-Kata Cadangan (Jika tidak ketik komentar)</label>
              <input type="text" maxlength="48" placeholder="Contoh: SULTAN PANTURA LEWAT!" value="${escapeHtmlAttr(rule.customQuote)}" onchange="updateGiftRuleField(${idx}, 'customQuote', this.value)" />
            </div>
            <div class="gr-actions">
              <button class="gr-mini-btn test" type="button" onclick="testGiftRule(${idx})">▶ Tes Gift Ini</button>
              <button class="gr-mini-btn del" type="button" onclick="removeGiftRule(${idx})">✕ Hapus</button>
            </div>
          </div>
        `;
      }).join('');
    }

    window.updateGiftRuleField = function(idx, field, val) {
      const rule = settings.giftRules && settings.giftRules[idx];
      if (!rule) return;
      if (field === 'enabled') {
        rule.enabled = !!val;
      } else if (field === 'giftId') {
        const cat = findGiftCatalogItem(String(val));
        rule.giftId = cat.id;
        if (cat.id !== 'any') rule.minCoins = Math.max(1, cat.coin || 1);
      } else if (field === 'minCoins') {
        rule.minCoins = Math.max(1, parseInt(val, 10) || 1);
      } else if (field === 'matchMode') {
        rule.matchMode = (val === 'icon' || val === 'coin' || val === 'both') ? val : 'both';
      } else if (field === 'vehicleType') {
        rule.vehicleType = (val === 'truck_bak' || val === 'truck' || val === 'bus' || val === 'auto') ? val : 'auto';
      } else if (field === 'washBoost') {
        rule.washBoost = (val === 'turbo') ? 'turbo' : 'normal';
      } else if (field === 'allowChatText') {
        rule.allowChatText = !!val;
      } else if (field === 'customQuote') {
        rule.customQuote = String(val || '').trim().slice(0, 48);
      }
      persistSettings();
      renderGiftRulesUI();
    };

    window.addGiftRule = function() {
      if (!Array.isArray(settings.giftRules)) settings.giftRules = [];
      if (settings.giftRules.length >= 12) return;
      settings.giftRules.push({
        enabled: true,
        giftId: 'confetti',
        matchMode: 'both',
        minCoins: 100,
        vehicleType: 'bus',
        washBoost: 'turbo',
        allowChatText: true,
        customQuote: ''
      });
      persistSettings();
      renderGiftRulesUI();
    };

    window.removeGiftRule = function(idx) {
      if (!Array.isArray(settings.giftRules)) return;
      settings.giftRules.splice(idx, 1);
      persistSettings();
      renderGiftRulesUI();
    };

    window.resetGiftRules = function() {
      settings.giftRules = createDefaultGiftRules();
      settings.giftTriggerMode = 'all';
      settings.giftMinCoins = 1;
      settings.giftPreemptJoin = true;
      settings.chatWaitSeconds = 12;
      persistSettings();
      syncSettingsUI();
    };

    window.testGiftRule = function(idx) {
      const rule = settings.giftRules && settings.giftRules[idx];
      if (!rule) return;
      const cat = findGiftCatalogItem(rule.giftId);
      const name = pickFreshDemoName();
      const giftLabel = cat.id === 'any' ? `Gift ${rule.minCoins} Koin` : cat.label;
      enqueueGiftFullBody(name, name, '', giftLabel, 1, Math.max(1, rule.minCoins), true, rule);
      window.toggleHostDrawer(false);
    };

    function renderFontPickerUI() {
      const grid = document.getElementById('fontPickerGrid');
      const prevBox = document.getElementById('fontPreviewBox');
      if (grid) {
        const cur = settings.quoteFont || 'random';
        const randomChip = `
          <button type="button" class="font-chip ${cur === 'random' ? 'active' : ''}" onclick="selectQuoteFont('random')">
            <span class="font-chip-sample" style="font-family:${QUOTE_FONTS[0].family};">🎲 Acak</span>
            <span class="font-chip-label">Ganti Otomatis</span>
          </button>
        `;
        const fontChips = QUOTE_FONTS.map(f => `
          <button type="button" class="font-chip ${cur === f.id ? 'active' : ''}" onclick="selectQuoteFont('${f.id}')">
            <span class="font-chip-sample" style="font-family:${f.family};font-weight:${f.weight};">${f.sample}</span>
            <span class="font-chip-label">${f.label}</span>
          </button>
        `).join('');
        grid.innerHTML = randomChip + fontChips;
      }
      if (prevBox) {
        const activeSpec = settings.quoteFont === 'random' ? QUOTE_FONTS[0] : getQuoteFontSpec(settings.quoteFont);
        prevBox.style.fontFamily = activeSpec.family;
        prevBox.style.fontWeight = activeSpec.weight;
        prevBox.style.color = activeSpec.grad1[1];
        prevBox.style.textShadow = `0 2px 0 #090d16, 0 0 12px ${activeSpec.glow}`;
        prevBox.textContent = settings.quoteFont === 'random'
          ? 'Acak Cantik — Beda Tiap Kendaraan!'
          : formatQuoteLineForFont('Nggak Papa Aku Kuat Kok.', activeSpec.caseStyle);
      }
    }

    window.selectQuoteFont = function(fontId) {
      settings.quoteFont = (fontId === 'random' || QUOTE_FONTS.some(f => f.id === fontId)) ? fontId : 'random';
      // Live preview directly on current VIP vehicle if one is on stage!
      if (vehicle && vehicle.mode === 'vip_gift' && vehicle.vipJob) {
        vehicle.vipJob.fontId = pickQuoteFontId();
      }
      persistSettings();
      renderFontPickerUI();
    };

    function applyMenuBtnVisibility() {
      const btn = document.getElementById('btnHostMenu');
      const chkH = document.getElementById('chkHideMenuBtn');
      const hdrBtn = document.getElementById('btnToggleHideGear');
      const hidden = !!settings.hideMenuBtn;
      if (btn) btn.classList.toggle('hidden-minimal', hidden);
      if (chkH) chkH.checked = hidden;
      if (hdrBtn) {
        hdrBtn.classList.toggle('active', hidden);
        hdrBtn.textContent = hidden ? '👁️ Tampilkan' : '👁️ Sembunyikan';
      }
    }

    window.toggleHideMenuBtn = function() {
      settings.hideMenuBtn = !settings.hideMenuBtn;
      persistSettings();
      applyMenuBtnVisibility();
      if (settings.hideMenuBtn) {
        window.toggleHostDrawer(false);
      }
    };

    function syncSettingsUI() {
      const selJM = document.getElementById('selJoinVehicleMode');
      const selV = document.getElementById('selVehicleMode');
      const selS = document.getElementById('selWashSpeed');
      const chkJ = document.getElementById('chkJoinSlot');
      const chkA = document.getElementById('chkSfx');
      const selGM = document.getElementById('selGiftTriggerMode');
      const inpMC = document.getElementById('inpGiftMinCoins');
      const rowMC = document.getElementById('rowGlobalMinCoins');
      const chkGP = document.getElementById('chkGiftPreempt');
      const inpCW = document.getElementById('inpChatWaitSec');
      const txtQ = document.getElementById('quotesInput');
      if (selJM) selJM.value = settings.joinVehicleMode || 'motor';
      if (selV) selV.value = settings.vehicleMode;
      if (selS) selS.value = settings.washSpeed;
      if (chkJ) chkJ.checked = !!settings.joinFillsSlot;
      if (chkA) chkA.checked = !!settings.sfxEnabled;
      if (selGM) selGM.value = settings.giftTriggerMode;
      if (inpMC) inpMC.value = String(settings.giftMinCoins || 1);
      if (rowMC) rowMC.style.display = settings.giftTriggerMode === 'all' ? 'flex' : 'none';
      if (chkGP) chkGP.checked = !!settings.giftPreemptJoin;
      if (inpCW) inpCW.value = String(settings.chatWaitSeconds || 12);
      if (txtQ) txtQ.value = settings.quotes.map(q => q.replace(/\n/g, ' / ')).join('\n');
      applyMenuBtnVisibility();
      renderGiftRulesUI();
      renderFontPickerUI();
    }

    window.saveSettings = function() {
      const selJM = document.getElementById('selJoinVehicleMode');
      const selV = document.getElementById('selVehicleMode');
      const selS = document.getElementById('selWashSpeed');
      const chkJ = document.getElementById('chkJoinSlot');
      const chkA = document.getElementById('chkSfx');
      const chkH = document.getElementById('chkHideMenuBtn');
      const selGM = document.getElementById('selGiftTriggerMode');
      const inpMC = document.getElementById('inpGiftMinCoins');
      const rowMC = document.getElementById('rowGlobalMinCoins');
      const chkGP = document.getElementById('chkGiftPreempt');
      const inpCW = document.getElementById('inpChatWaitSec');
      if (selJM) settings.joinVehicleMode = (selJM.value === 'slots') ? 'slots' : 'motor';
      if (selV) settings.vehicleMode = selV.value;
      if (selS) settings.washSpeed = selS.value;
      if (chkJ) settings.joinFillsSlot = !!chkJ.checked;
      if (chkA) settings.sfxEnabled = !!chkA.checked;
      if (chkH) settings.hideMenuBtn = !!chkH.checked;
      if (selGM) settings.giftTriggerMode = selGM.value === 'rules' ? 'rules' : 'all';
      if (inpMC) settings.giftMinCoins = Math.max(1, parseInt(inpMC.value, 10) || 1);
      if (rowMC) rowMC.style.display = settings.giftTriggerMode === 'all' ? 'flex' : 'none';
      if (chkGP) settings.giftPreemptJoin = !!chkGP.checked;
      if (inpCW) settings.chatWaitSeconds = clamp(parseInt(inpCW.value, 10) || 12, 5, 30);
      applyMenuBtnVisibility();
      persistSettings();
    };

    window.saveQuotesAndClose = function() {
      window.saveSettings();
      const txtQ = document.getElementById('quotesInput');
      if (txtQ) {
        const lines = txtQ.value
          .split('\n')
          .map(s => s.trim())
          .filter(Boolean)
          .map(s => s.replace(/\s*\/\s*/g, '\n'));
        if (lines.length > 0) settings.quotes = lines;
      }
      persistSettings();
      window.toggleHostDrawer(false);
    };

    window.toggleHostDrawer = function(forceOpen) {
      const d = document.getElementById('hostDrawer');
      if (!d) return;
      if (typeof forceOpen === 'boolean') {
        d.classList.toggle('open', forceOpen);
      } else {
        d.classList.toggle('open');
      }
    };

    // =========================================================================
    // 2. CANVAS SETUP & PHOTOGRAPHIC ASSETS LOADING
    // =========================================================================
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Fill 100% of the exact 9:16 #stageRoot managed by responsive_916_stage.js
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.width = Math.round(STAGE_W * dpr);
      canvas.height = Math.round(STAGE_H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.updateCanvasSize = resizeCanvas;
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    // Load bundled photographic game sprites from assets/cucisteam/
    const ASSETS = {
      bg: new Image(),
      truck: new Image(),
      truck_bak: new Image(),
      bus: new Image(),
      motor: new Image(),
      worker: new Image()
    };
    const ASSET_READY = { bg: false, truck: false, truck_bak: false, bus: false, motor: false, worker: false };

    function loadLocalAsset(key, relPath) {
      const img = ASSETS[key];
      img.onload = () => {
        ASSET_READY[key] = true;
        if ((key === 'truck' || key === 'truck_bak' || key === 'bus' || key === 'motor') && vehicle && vehicle.type === key) {
          rebuildMudMask();
        }
        if (key === 'worker') {
          buildWorkerRig(img);
        }
      };
      img.onerror = () => {
        console.warn('[CuciSteam] Failed to load asset:', relPath);
      };
      img.src = relPath;
    }

    loadLocalAsset('bg', 'cucisteam/bg_washbay.jpg');
    loadLocalAsset('truck', 'cucisteam/truck_canter.png');
    loadLocalAsset('truck_bak', 'cucisteam/truck_bak.png');
    loadLocalAsset('bus', 'cucisteam/bus_basuri.png');
    loadLocalAsset('motor', 'cucisteam/motor_rider.png');
    loadLocalAsset('worker', 'cucisteam/worker_washer.png');

    // =========================================================================
    // 3. CORS-SAFE VIEWER AVATAR LOADER (NO BLOCKING crossOrigin!)
    // =========================================================================
    const avatarCache = new Map();
    const viewerLastComment = new Map();

    function makeInitialAvatarDataUrl(name) {
      const clean = String(name || 'U').replace(/^@+/, '').trim();
      const ch = (clean.slice(0, 2) || 'TT').toUpperCase();
      const palette = ['#0ea5e9', '#ec4899', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444'];
      let h = 0;
      for (let i = 0; i < clean.length; i++) h = (h * 31 + clean.charCodeAt(i)) | 0;
      const bg = palette[Math.abs(h) % palette.length];
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="18" fill="${bg}"/><circle cx="64" cy="48" r="22" fill="rgba(255,255,255,0.28)"/><text x="64" y="76" text-anchor="middle" fill="#ffffff" font-family="Arial,sans-serif" font-weight="900" font-size="44">${ch}</text></svg>`;
      return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
    }

    function getAvatarImage(url, fallbackName) {
      const cleanUrl = (typeof url === 'string') ? url.trim() : '';
      if (!cleanUrl) {
        const fbKey = 'fb:' + (fallbackName || 'user');
        if (avatarCache.has(fbKey)) return avatarCache.get(fbKey);
        const img = new Image();
        img._isFallback = true;
        img.src = makeInitialAvatarDataUrl(fallbackName);
        avatarCache.set(fbKey, img);
        return img;
      }
      if (avatarCache.has(cleanUrl)) return avatarCache.get(cleanUrl);

      const img = new Image();
      img._isFallback = false;
      let triedProxy = cleanUrl.includes('/api/proxy-image');
      // Do NOT set crossOrigin='anonymous' on direct 2D canvas drawImage: TikTok CDN omits CORS headers!
      img.onerror = function() {
        if (!triedProxy && /^https?:\/\//i.test(cleanUrl)) {
          triedProxy = true;
          this.src = `${SERVER_HOST}/api/proxy-image?url=${encodeURIComponent(cleanUrl)}`;
          return;
        }
        this.onerror = null;
        this._isFallback = true;
        this.src = makeInitialAvatarDataUrl(fallbackName);
      };
      img.src = cleanUrl;
      avatarCache.set(cleanUrl, img);

      if (avatarCache.size > 120) {
        const firstKey = avatarCache.keys().next().value;
        avatarCache.delete(firstKey);
      }
      return img;
    }

    // =========================================================================
    // 4. WEB AUDIO SYNTHESIZER (HIGH-PRESSURE WATER JET + BASURI TELOLET HORN)
    // =========================================================================
    let audioCtx = null;
    let sprayNoiseNode = null;
    let sprayGain = null;

    function ensureAudio() {
      if (!settings.sfxEnabled) return null;
      try {
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          audioCtx = new AC();
        }
        if (audioCtx.state === 'suspended') {
          audioCtx.resume().catch(() => {});
        }
        return audioCtx;
      } catch (_) {
        return null;
      }
    }

    function updateSprayAudio(intensity) {
      if (!settings.sfxEnabled || intensity <= 0.02) {
        if (sprayGain && audioCtx) {
          sprayGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.06);
        }
        return;
      }
      const ac = ensureAudio();
      if (!ac) return;
      if (!sprayNoiseNode) {
        try {
          const bufLen = ac.sampleRate * 2;
          const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
          const ch = buf.getChannelData(0);
          for (let i = 0; i < bufLen; i++) ch[i] = (Math.random() * 2 - 1) * 0.45;
          const src = ac.createBufferSource();
          src.buffer = buf;
          src.loop = true;

          const bp = ac.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1850;
          bp.Q.value = 0.7;

          const gain = ac.createGain();
          gain.gain.value = 0;
          src.connect(bp);
          bp.connect(gain);
          gain.connect(ac.destination);
          src.start();
          sprayNoiseNode = src;
          sprayGain = gain;
        } catch (_) {}
      }
      if (sprayGain) {
        sprayGain.gain.setTargetAtTime(Math.min(0.11, intensity * 0.09), ac.currentTime, 0.05);
      }
    }

    function playHornTelolet(vehicleTypeOrIsBus, mode = 'done') {
      if (!settings.sfxEnabled) return;
      const ac = ensureAudio();
      if (!ac) return;
      const isMotor = vehicleTypeOrIsBus === 'motor';
      const isBus = vehicleTypeOrIsBus === true || vehicleTypeOrIsBus === 'bus';
      const now = ac.currentTime;
      let notes;
      let dur;
      let gap;
      if (isMotor) {
        // Authentic Indonesian motorbike crisp "TIN-TIN!" horn
        notes = mode === 'arrive' ? [784.0, 987.77] : [880.0, 1046.5];
        dur = 0.085;
        gap = 0.045;
      } else if (mode === 'arrive') {
        // Friendly crisp arrival horn (klakson masuk)
        notes = isBus ? [523.25, 659.25, 783.99] : [349.23, 349.23];
        dur = isBus ? 0.11 : 0.14;
        gap = 0.05;
      } else if (mode === 'leave') {
        // Joyful departure Basuri / Canter horn (klakson pergi)
        notes = isBus
          ? [659.25, 783.99, 1046.5, 783.99, 1046.5]
          : [392.0, 523.25, 392.0];
        dur = isBus ? 0.12 : 0.15;
        gap = 0.03;
      } else {
        notes = isBus
          ? [523.25, 659.25, 783.99, 659.25, 783.99, 1046.5]
          : [392.0, 493.88, 587.33, 493.88];
        dur = isBus ? 0.13 : 0.15;
        gap = 0.02;
      }
      notes.forEach((freq, idx) => {
        const startAt = now + idx * (dur + gap);
        const osc = ac.createOscillator();
        const osc2 = ac.createOscillator();
        const g = ac.createGain();
        osc.type = isMotor ? 'square' : 'sawtooth';
        osc2.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startAt);
        osc2.frequency.setValueAtTime(freq * (isMotor ? 1.003 : 1.006), startAt);
        const lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = isMotor ? 2400 : 1850;
        g.gain.setValueAtTime(0.001, startAt);
        g.gain.linearRampToValueAtTime(isMotor ? 0.055 : 0.075, startAt + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, startAt + dur);
        osc.connect(lp);
        osc2.connect(lp);
        lp.connect(g);
        g.connect(ac.destination);
        osc.start(startAt);
        osc2.start(startAt);
        osc.stop(startAt + dur + 0.02);
        osc2.stop(startAt + dur + 0.02);
      });
    }

    function playPopSfx(isGift) {
      if (!settings.sfxEnabled) return;
      const ac = ensureAudio();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = isGift ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isGift ? 660 : 520, now);
      osc.frequency.exponentialRampToValueAtTime(isGift ? 1180 : 880, now + 0.12);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    }

    // Unlock audio on first tap
    window.addEventListener('pointerdown', () => ensureAudio(), { once: true });

    // =========================================================================
    // 5. VEHICLE & WASHING ENGINE STATE
    // =========================================================================
    // Vehicle specs matching our generated cutouts (side view facing LEFT, tires aligned on y = 609)
    const VEHICLE_SPECS = {
      truck_bak: {
        labelPrefix: 'TRUK BAK PANTURA',
        drawW: 448,
        drawH: 202,
        restY: 407,
        // Full-height wooden cargo bak up to top rail (batas bak atas) — open slat holes stay hollow!
        panel: { x: 0.410, y: 0.025, w: 0.580, h: 0.605 },
        wheels: [
          { rx: 0.292, ry: 0.840, r: 0.145 },
          { rx: 0.768, ry: 0.835, r: 0.145 }
        ],
        turnSignals: [
          { rx: 0.155, ry: 0.675, r: 8.5, castFloor: true },
          { rx: 0.114, ry: 0.762, r: 6.8, castFloor: true },
          { rx: 0.440, ry: 0.648, r: 5.5, castFloor: false },
          { rx: 0.962, ry: 0.648, r: 7.5, castFloor: true }
        ]
      },
      truck: {
        labelPrefix: 'TRUK BOX CANTER',
        drawW: 416,
        drawH: 216,
        restY: 393,
        // Cargo box airbrush canvas area (normalized inside truck sprite)
        panel: { x: 0.342, y: 0.048, w: 0.625, h: 0.618 },
        wheels: [
          { rx: 0.205, ry: 0.858, r: 0.135 },
          { rx: 0.728, ry: 0.858, r: 0.135 }
        ],
        // Exact amber turn-signal lamp positions (lampu sein depan, samping & belakang)
        turnSignals: [
          { rx: 0.048, ry: 0.652, r: 9.0, castFloor: true },
          { rx: 0.255, ry: 0.665, r: 6.2, castFloor: false },
          { rx: 0.317, ry: 0.056, r: 5.2, castFloor: false },
          { rx: 0.962, ry: 0.752, r: 8.2, castFloor: true }
        ]
      },
      bus: {
        labelPrefix: 'BUS BASURI',
        drawW: 536,
        drawH: 204,
        restY: 405,
        // Side body decal rectangle (used for circular slots; VIP Gift uses full seamless airbrush flank!)
        panel: { x: 0.165, y: 0.395, w: 0.705, h: 0.455 },
        // Expanded seamless airbrush mural zone covering maximal painted bus flank
        airbrushPanel: { x: 0.145, y: 0.372, w: 0.742, h: 0.495 },
        wheels: [
          { rx: 0.255, ry: 0.855, r: 0.138 },
          { rx: 0.728, ry: 0.855, r: 0.138 }
        ],
        // Exact amber turn-signal lamp positions (lampu sein depan, atas, samping & belakang)
        turnSignals: [
          { rx: 0.042, ry: 0.768, r: 9.0, castFloor: true },
          { rx: 0.255, ry: 0.148, r: 7.5, castFloor: false },
          { rx: 0.206, ry: 0.708, r: 6.5, castFloor: false },
          { rx: 0.777, ry: 0.708, r: 6.5, castFloor: false },
          { rx: 0.978, ry: 0.675, r: 8.5, castFloor: true }
        ]
      },
      motor: {
        labelPrefix: 'MOTOR PENONTON',
        // Realistic scale relative to foreground standing washer (210px at y=724) & distant vehicle bay (tires at y=609)
        drawW: 152,
        drawH: 130,
        restY: 479,
        // Motorcycle + rider body area (photo & name float directly ABOVE rider!)
        panel: { x: 0.12, y: 0.05, w: 0.76, h: 0.88 },
        wheels: [
          { rx: 0.145, ry: 0.835, r: 0.165 },
          { rx: 0.815, ry: 0.825, r: 0.175 }
        ],
        turnSignals: [
          { rx: 0.205, ry: 0.618, r: 5.5, castFloor: true },
          { rx: 0.895, ry: 0.525, r: 5.0, castFloor: false }
        ]
      }
    };

    const TRUCK_BUS_ROTATION = ['truck_bak', 'bus', 'truck'];
    let vehicleCounter = 220;
    let vehicleRotateIdx = 0;

    // Offscreen mud canvas matching vehicle dimensions (erased dynamically via destination-out!)
    const mudCanvas = document.createElement('canvas');
    const mudCtx = mudCanvas.getContext('2d');

    // Offscreen wet-floor mirror reflection canvas (flipped + soft vertical fade-out)
    const reflectCanvas = document.createElement('canvas');
    const reflectCtx = reflectCanvas.getContext('2d');

    // Offscreen canvases for seamless Bus Airbrush Mural compositing (feathered portrait + paint blend!)
    const airbrushCanvas = document.createElement('canvas');
    const airbrushCtx = airbrushCanvas.getContext('2d');
    const portraitFeatherCanvas = document.createElement('canvas');
    const portraitFeatherCtx = portraitFeatherCanvas.getContext('2d');

    // Offscreen dirty concrete floor layer (host cleans by cursor/touch OR worker auto-cleans after each vehicle!)
    const FLOOR_MUD_Y = 588;
    const FLOOR_MUD_H = 296;
    const floorMudCanvas = document.createElement('canvas');
    floorMudCanvas.width = STAGE_W;
    floorMudCanvas.height = FLOOR_MUD_H;
    const floorMudCtx = floorMudCanvas.getContext('2d');

    const FLOOR_COLS = 16;
    const FLOOR_ROWS = 5;
    const floorGrid = new Uint8Array(FLOOR_COLS * FLOOR_ROWS);
    let activeFloorCell = null;

    const hostFloorAim = {
      active: false,
      isDragging: false,
      x: 270,
      y: 720,
      lastMoveTs: 0
    };

    function markFloorGridArea(wx, wy, rx, ry) {
      const ly = wy - FLOOR_MUD_Y;
      const cellW = STAGE_W / FLOOR_COLS;
      const cellH = FLOOR_MUD_H / FLOOR_ROWS;
      const minC = Math.max(0, Math.floor((wx - rx * 0.75) / cellW));
      const maxC = Math.min(FLOOR_COLS - 1, Math.floor((wx + rx * 0.75) / cellW));
      const minR = Math.max(0, Math.floor((ly - ry * 0.85) / cellH));
      const maxR = Math.min(FLOOR_ROWS - 1, Math.floor((ly + ry * 0.85) / cellH));
      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          floorGrid[r * FLOOR_COLS + c] = 1;
        }
      }
    }

    function getFloorDirtyCount() {
      let n = 0;
      for (let i = 0; i < floorGrid.length; i++) if (floorGrid[i] === 1) n++;
      return n;
    }

    function pickNextDirtyFloorTarget() {
      const cellW = STAGE_W / FLOOR_COLS;
      const cellH = FLOOR_MUD_H / FLOOR_ROWS;
      if (activeFloorCell) {
        const { r, c } = activeFloorCell;
        if (floorGrid[r * FLOOR_COLS + c] === 1) {
          return { x: (c + 0.5) * cellW, y: FLOOR_MUD_Y + (r + 0.5) * cellH };
        }
      }
      for (let r = 0; r < FLOOR_ROWS; r++) {
        const ltr = (r % 2 === 0);
        if (ltr) {
          for (let c = 0; c < FLOOR_COLS; c++) {
            if (floorGrid[r * FLOOR_COLS + c] === 1) {
              activeFloorCell = { r, c };
              return { x: (c + 0.5) * cellW, y: FLOOR_MUD_Y + (r + 0.5) * cellH };
            }
          }
        } else {
          for (let c = FLOOR_COLS - 1; c >= 0; c--) {
            if (floorGrid[r * FLOOR_COLS + c] === 1) {
              activeFloorCell = { r, c };
              return { x: (c + 0.5) * cellW, y: FLOOR_MUD_Y + (r + 0.5) * cellH };
            }
          }
        }
      }
      return null;
    }

    function addFloorMudPuddle(wx, wy, rx, ry, alphaScale = 1) {
      const ly = wy - FLOOR_MUD_Y;
      if (ly < 8 || ly > FLOOR_MUD_H - 12) return;
      floorMudCtx.save();
      const grad = floorMudCtx.createRadialGradient(wx, ly, rx * 0.12, wx, ly, rx);
      grad.addColorStop(0, `rgba(68, 40, 16, ${0.72 * alphaScale})`);
      grad.addColorStop(0.55, `rgba(92, 56, 24, ${0.56 * alphaScale})`);
      grad.addColorStop(0.85, `rgba(54, 32, 12, ${0.28 * alphaScale})`);
      grad.addColorStop(1, 'rgba(54, 32, 12, 0)');
      floorMudCtx.fillStyle = grad;
      floorMudCtx.beginPath();
      floorMudCtx.ellipse(wx, ly, rx, ry, (Math.random() - 0.5) * 0.35, 0, Math.PI * 2);
      floorMudCtx.fill();
      floorMudCtx.restore();
      markFloorGridArea(wx, wy, rx, ry);
    }

    function addFloorSoapSuds(wx, wy, rx, ry, alphaScale = 0.7) {
      const ly = wy - FLOOR_MUD_Y;
      if (ly < 8 || ly > FLOOR_MUD_H - 10) return;
      floorMudCtx.save();
      const grad = floorMudCtx.createRadialGradient(wx, ly, rx * 0.1, wx, ly, rx);
      grad.addColorStop(0, `rgba(255, 255, 255, ${0.72 * alphaScale})`);
      grad.addColorStop(0.55, `rgba(241, 245, 249, ${0.50 * alphaScale})`);
      grad.addColorStop(1, 'rgba(224, 242, 254, 0)');
      floorMudCtx.fillStyle = grad;
      floorMudCtx.beginPath();
      floorMudCtx.ellipse(wx, ly, rx, ry, (Math.random() - 0.5) * 0.3, 0, Math.PI * 2);
      floorMudCtx.fill();
      // Tiny crisp white soap bubbles clustered inside the floor foam patch
      for (let b = 0; b < 5; b++) {
        const bx = wx + (Math.random() - 0.5) * rx * 1.1;
        const by = ly + (Math.random() - 0.5) * ry * 1.1;
        const br = 1.6 + Math.random() * 2.8;
        floorMudCtx.fillStyle = `rgba(255, 255, 255, ${0.78 * alphaScale})`;
        floorMudCtx.beginPath();
        floorMudCtx.arc(bx, by, br, 0, Math.PI * 2);
        floorMudCtx.fill();
      }
      floorMudCtx.restore();
      markFloorGridArea(wx, wy, rx, ry);
    }

    function seedFloorMud(intensity = 0.85) {
      const count = Math.round(18 * intensity);
      for (let i = 0; i < count; i++) {
        const wx = 28 + Math.random() * (STAGE_W - 56);
        const wy = FLOOR_MUD_Y + 24 + Math.random() * (FLOOR_MUD_H - 60);
        const rx = 20 + Math.random() * 34;
        const ry = 8 + Math.random() * 14;
        addFloorMudPuddle(wx, wy, rx, ry, 0.42 + Math.random() * 0.30);
      }
      // Realistic scattered white soapy wash-foam suds resting on the clean wet concrete floor
      const foamCount = Math.round(14 * intensity);
      for (let i = 0; i < foamCount; i++) {
        const wx = 32 + Math.random() * (STAGE_W - 64);
        const wy = FLOOR_MUD_Y + 28 + Math.random() * (FLOOR_MUD_H - 64);
        const rx = 18 + Math.random() * 32;
        const ry = 6 + Math.random() * 11;
        addFloorSoapSuds(wx, wy, rx, ry, 0.55 + Math.random() * 0.35);
      }
    }

    // Wide flat broom-fan floor erase ("mode ujung sapu lantai")
    function blastFloorMudAt(wx, wy, fanHalfW) {
      const ly = wy - FLOOR_MUD_Y;
      const halfW = Math.max(24, fanHalfW || 34);
      const halfH = 18;
      if (ly < -halfH * 2 || ly > FLOOR_MUD_H + halfH * 2) return;

      floorMudCtx.save();
      floorMudCtx.globalCompositeOperation = 'destination-out';
      floorMudCtx.lineCap = 'round';
      floorMudCtx.strokeStyle = 'rgba(0,0,0,0.96)';
      floorMudCtx.lineWidth = halfH * 1.9;
      floorMudCtx.beginPath();
      floorMudCtx.moveTo(wx - halfW * 0.88, ly);
      floorMudCtx.lineTo(wx + halfW * 0.88, ly);
      floorMudCtx.stroke();
      floorMudCtx.restore();

      // Clear covered floor grid cells
      const cellW = STAGE_W / FLOOR_COLS;
      const cellH = FLOOR_MUD_H / FLOOR_ROWS;
      const minC = Math.max(0, Math.floor((wx - halfW) / cellW));
      const maxC = Math.min(FLOOR_COLS - 1, Math.floor((wx + halfW) / cellW));
      const minR = Math.max(0, Math.floor((ly - halfH * 1.25) / cellH));
      const maxR = Math.min(FLOOR_ROWS - 1, Math.floor((ly + halfH * 1.25) / cellH));
      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          floorGrid[r * FLOOR_COLS + c] = 0;
        }
      }

      // Wide fan floor splash droplets & soapy foam along the broom bar
      for (let i = 0; i < 4; i++) {
        const ang = -Math.PI * (0.15 + Math.random() * 0.7);
        const spd = 45 + Math.random() * 95;
        droplets.push({
          x: wx + (Math.random() - 0.5) * halfW * 1.7,
          y: wy + (Math.random() - 0.5) * 8,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 22,
          r: 1.4 + Math.random() * 2.2,
          life: 0.28 + Math.random() * 0.28,
          alpha: 0.84
        });
      }
      if (Math.random() < 0.5) {
        foams.push({
          x: wx + (Math.random() - 0.5) * halfW * 1.6,
          y: wy + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 26,
          vy: (Math.random() - 0.5) * 8,
          r: 3 + Math.random() * 4.5,
          life: 0.45 + Math.random() * 0.45
        });
      }
      if (droplets.length > 140) droplets.splice(0, droplets.length - 140);
      if (foams.length > 70) foams.splice(0, foams.length - 70);
    }

    // Offscreen dirty texture stamp (procedural rich brown mud splatters)
    let mudCellsCols = 24;
    let mudCellsRows = 12;
    let mudGrid = new Uint8Array(mudCellsCols * mudCellsRows);
    let mudTotalSolidCells = 1;
    let mudCleanedCells = 0;

    // Game State
    const sultanMap = new Map(); // uid -> { uid, name, avatarUrl, coins }
    const giftQueue = [];        // queued full-body VIP gift jobs
    const pendingJoinQueue = []; // overflow join/like viewers waiting for next regular vehicle
    const tickerQueue = [];
    let activeTickerText = '>>> CUCI STEAM TRUK & BUS • TAP-TAP LAYAR & KIRIM GIFT FULL BODY <<<';
    let tickerX = 360;
    let rightMonitorTab = 'sultan'; // 'sultan' | 'queue'
    let rightMonitorTimer = 0;

    let vehicle = null;
    let comboCount = 0;
    let comboDecayTimer = 0;
    let turboTimer = 0;

    // Worker state (balanced distance closer to vehicle without blocking cargo panel)
    const WORKER_SRC_W = 381;
    const WORKER_SRC_H = 560;
    const WORKER_SCALE = 0.375; // 142.9 x 210 px — realistic human scale at medium-close foreground
    const WORKER_SPRITE_W = WORKER_SRC_W * WORKER_SCALE;
    const WORKER_SPRITE_H = WORKER_SRC_H * WORKER_SCALE;
    const WORKER_PIVOT_SRC_X = 108; // Pelvis/body horizontal center in source PNG
    const WORKER_GUN_PIVOT_X = 148; // Exact brass coupling where steel lance exits trigger gun
    const WORKER_GUN_PIVOT_Y = 138;
    const WORKER_NOZZLE_SRC_X = 379;
    const WORKER_NOZZLE_SRC_Y = 37;
    const WORKER_LANCE_DX = WORKER_NOZZLE_SRC_X - WORKER_GUN_PIVOT_X;
    const WORKER_LANCE_DY = WORKER_NOZZLE_SRC_Y - WORKER_GUN_PIVOT_Y;
    const NATIVE_LANCE_ANGLE = Math.atan2(WORKER_LANCE_DY, WORKER_LANCE_DX); // -0.4122 rad (-23.6 deg)
    const LANCE_WORLD_LEN = Math.hypot(WORKER_LANCE_DX, WORKER_LANCE_DY) * WORKER_SCALE;

    // Articulated photorealistic body-part canvases sliced from worker_washer.png
    let workerRig = null;

    function createOffscreenPart(w, h) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return { canvas: c, ctx: c.getContext('2d') };
    }

    function buildWorkerRig(img) {
      try {
        const w = WORKER_SRC_W;
        const h = WORKER_SRC_H;

        // 1) Back thigh (hip pivot 74, 318 -> knee pivot 42, 434)
        const backThigh = createOffscreenPart(w, h);
        backThigh.ctx.save();
        backThigh.ctx.beginPath();
        backThigh.ctx.moveTo(36, 290);
        backThigh.ctx.lineTo(107, 290);
        backThigh.ctx.lineTo(106, 358);
        backThigh.ctx.lineTo(86, 444);
        backThigh.ctx.quadraticCurveTo(42, 456, 2, 442);
        backThigh.ctx.lineTo(2, 320);
        backThigh.ctx.closePath();
        backThigh.ctx.clip();
        backThigh.ctx.drawImage(img, 0, 0, w, h);
        backThigh.ctx.restore();

        // 2) Back black rubber boot (knee pivot 42, 434)
        const backBoot = createOffscreenPart(w, h);
        backBoot.ctx.save();
        backBoot.ctx.beginPath();
        backBoot.ctx.moveTo(0, 432);
        backBoot.ctx.quadraticCurveTo(42, 418, 92, 434);
        backBoot.ctx.lineTo(96, h);
        backBoot.ctx.lineTo(0, h);
        backBoot.ctx.closePath();
        backBoot.ctx.clip();
        backBoot.ctx.drawImage(img, 0, 0, w, h);
        backBoot.ctx.restore();

        // 3) Front thigh (hip pivot 134, 318 -> knee pivot 168, 430)
        const frontThigh = createOffscreenPart(w, h);
        frontThigh.ctx.save();
        frontThigh.ctx.beginPath();
        frontThigh.ctx.moveTo(105, 290);
        frontThigh.ctx.lineTo(192, 290);
        frontThigh.ctx.lineTo(208, 436);
        frontThigh.ctx.quadraticCurveTo(166, 450, 128, 438);
        frontThigh.ctx.lineTo(106, 358);
        frontThigh.ctx.closePath();
        frontThigh.ctx.clip();
        frontThigh.ctx.drawImage(img, 0, 0, w, h);
        frontThigh.ctx.restore();

        // 4) Front black rubber boot (knee pivot 168, 430)
        const frontBoot = createOffscreenPart(w, h);
        frontBoot.ctx.save();
        frontBoot.ctx.beginPath();
        frontBoot.ctx.moveTo(126, 428);
        frontBoot.ctx.quadraticCurveTo(168, 414, 214, 428);
        frontBoot.ctx.lineTo(256, h);
        frontBoot.ctx.lineTo(118, h);
        frontBoot.ctx.closePath();
        frontBoot.ctx.clip();
        frontBoot.ctx.drawImage(img, 0, 0, w, h);
        frontBoot.ctx.restore();

        // 5) Articulated left arm + stainless steel spray lance (pivoted at gun breech 148, 138)
        const aimArmLance = createOffscreenPart(w, h);
        // Subtle blue jumpsuit shoulder bridge behind torso edge so rotating ±30° never opens a gap
        aimArmLance.ctx.save();
        aimArmLance.ctx.fillStyle = '#12469e';
        aimArmLance.ctx.beginPath();
        aimArmLance.ctx.arc(154, 148, 18, 0, Math.PI * 2);
        aimArmLance.ctx.fill();
        // Metallic steel connector breech bridging straight into trigger gun
        aimArmLance.ctx.strokeStyle = '#9ca3af';
        aimArmLance.ctx.lineWidth = 6.5;
        aimArmLance.ctx.lineCap = 'round';
        aimArmLance.ctx.beginPath();
        aimArmLance.ctx.moveTo(142, 140);
        aimArmLance.ctx.lineTo(164, 131);
        aimArmLance.ctx.stroke();
        aimArmLance.ctx.restore();

        aimArmLance.ctx.save();
        aimArmLance.ctx.beginPath();
        aimArmLance.ctx.moveTo(175, 0);
        aimArmLance.ctx.lineTo(w, 0);
        aimArmLance.ctx.lineTo(w, 206);
        aimArmLance.ctx.lineTo(151, 206);
        aimArmLance.ctx.lineTo(147, 140);
        aimArmLance.ctx.lineTo(153, 124);
        aimArmLance.ctx.lineTo(175, 90);
        aimArmLance.ctx.closePath();
        aimArmLance.ctx.clip();
        aimArmLance.ctx.drawImage(img, 0, 0, w, h);
        aimArmLance.ctx.restore();

        // 6) Upper torso, head, blue cap, right arm, trigger gun & curved pelvis cap
        const torso = createOffscreenPart(w, h);
        torso.ctx.drawImage(img, 0, 0, w, h);
        torso.ctx.globalCompositeOperation = 'destination-out';
        // Erase legs below rounded pelvis hemline (preserves seamless overlap over both hip joints)
        torso.ctx.beginPath();
        torso.ctx.moveTo(0, 332);
        torso.ctx.quadraticCurveTo(44, 338, 106, 350);
        torso.ctx.quadraticCurveTo(160, 338, 220, 330);
        torso.ctx.lineTo(w, 330);
        torso.ctx.lineTo(w, h);
        torso.ctx.lineTo(0, h);
        torso.ctx.closePath();
        torso.ctx.fill();
        // Erase left arm & metal spray lance (preserving cap brim <=159 and trigger gun <=151)
        torso.ctx.beginPath();
        torso.ctx.moveTo(175, 0);
        torso.ctx.lineTo(w, 0);
        torso.ctx.lineTo(w, 206);
        torso.ctx.lineTo(153, 206);
        torso.ctx.lineTo(151, 142);
        torso.ctx.lineTo(156, 126);
        torso.ctx.lineTo(175, 90);
        torso.ctx.closePath();
        torso.ctx.fill();
        torso.ctx.globalCompositeOperation = 'source-over';

        workerRig = {
          backThigh: backThigh.canvas,
          backBoot: backBoot.canvas,
          frontThigh: frontThigh.canvas,
          frontBoot: frontBoot.canvas,
          aimArmLance: aimArmLance.canvas,
          torso: torso.canvas
        };
      } catch (e) {
        console.warn('[CuciSteam] Failed to build worker rig:', e);
        workerRig = null;
      }
    }

    const worker = {
      x: 42,
      y: 724,
      targetX: 42,
      stanceSide: 'left', // 'left' (faces right) | 'right' (faces left) with hysteresis
      sprayX: 280,
      sprayY: 465,
      targetSprayX: 280,
      targetSprayY: 465,
      aimAngle: NATIVE_LANCE_ANGLE,
      nozzleX: 190,
      nozzleY: 560,
      jetEndX: 280,
      jetEndY: 465,
      jetDirX: Math.cos(NATIVE_LANCE_ANGLE),
      jetDirY: Math.sin(NATIVE_LANCE_ANGLE),
      stridePhase: 0,
      walkBlend: 0,
      facing: 1, // 1 = right (native sprite), -1 = left (flipped to spray front cab cleanly)
      spraying: false,
      sprayPower: 0,
      sweepTime: 0,
      pendingWork: 0 // remaining burst seconds from likes/gifts
    };

    // Visual particles
    const droplets = [];
    const foams = [];
    const mudDrips = [];
    const sparkles = [];

    function pickNextVehicleType() {
      if (settings.vehicleMode === 'truck_bak') return 'truck_bak';
      if (settings.vehicleMode === 'truck') return 'truck';
      if (settings.vehicleMode === 'bus') return 'bus';
      const chosen = TRUCK_BUS_ROTATION[vehicleRotateIdx % TRUCK_BUS_ROTATION.length];
      vehicleRotateIdx++;
      return chosen;
    }

    function pickQuoteForUser(uid, fallbackIdx) {
      const list = settings.quotes.length > 0 ? settings.quotes : DEFAULT_QUOTES;
      const idx = (typeof fallbackIdx === 'number') ? (fallbackIdx % list.length) : Math.floor(Math.random() * list.length);
      return list[idx];
    }

    function formatQuoteLines(raw) {
      const clean = String(raw || '').trim().slice(0, 42);
      if (clean.includes('\n')) return clean;
      const words = clean.split(/\s+/);
      if (words.length <= 2) return clean;
      const mid = Math.ceil(words.length / 2);
      return words.slice(0, mid).join(' ') + '\n' + words.slice(mid).join(' ');
    }

    function getVehicleMaxSlots(type) {
      if (type === 'motor') return 1;
      if (type === 'truck' || type === 'truck_bak') return 3;
      return 4;
    }

    function getFilledSlotCount(v) {
      if (!v) return 0;
      if (v.mode === 'motor_join') return v.motorViewer ? 1 : 0;
      if (!Array.isArray(v.likeSlots)) return 0;
      let count = 0;
      for (let i = 0; i < v.likeSlots.length; i++) {
        if (v.likeSlots[i]) count++;
      }
      return count;
    }

    function isVehicleReadyToFinish(v) {
      if (!v) return false;
      if (v.mode === 'vip_gift') return true;
      if (v.mode === 'motor_join') return !!v.motorViewer;
      return getFilledSlotCount(v) >= (v.maxSlots || getVehicleMaxSlots(v.type));
    }

    function spawnNewVehicle(vipJob, forceType = null, prefillMotorViewer = null) {
      vehicleCounter++;
      let type;
      let mode;
      if (vipJob) {
        type = (vipJob.vehicleType === 'truck_bak' || vipJob.vehicleType === 'truck' || vipJob.vehicleType === 'bus')
          ? vipJob.vehicleType
          : pickNextVehicleType();
        mode = 'vip_gift';
      } else if (forceType && VEHICLE_SPECS[forceType]) {
        type = forceType;
        mode = (type === 'motor') ? 'motor_join' : 'like_slots';
      } else if (settings.joinVehicleMode === 'motor') {
        type = 'motor';
        mode = 'motor_join';
      } else {
        type = pickNextVehicleType();
        mode = 'like_slots';
      }

      const spec = VEHICLE_SPECS[type];
      const maxSlots = getVehicleMaxSlots(type);
      const restX = (STAGE_W - spec.drawW) * 0.5;

      vehicle = {
        id: vehicleCounter,
        type,
        spec,
        maxSlots,
        name: `${spec.labelPrefix} #${vehicleCounter}`,
        x: STAGE_W + 40,
        y: spec.restY,
        restX,
        wheelAngle: 0,
        phase: 'entering', // entering | washing | shine | leaving | floor_clean
        phaseTimer: 0,
        progress: 0,
        shineX: -120,
        skippedForGift: false,
        // Mode: 'motor_join' (default join motor+rider) | 'like_slots' (Truck=3, Bus=4 circles) | 'vip_gift' (Full Body!)
        mode,
        vipJob: vipJob || null,
        motorViewer: prefillMotorViewer || null, // { uid, name, avatarImg, source, stampAnim }
        likeSlots: new Array(maxSlots).fill(null),
        prioritySlots: [],
        slotCursor: 0,
        autoSweepDir: 1,
        autoSweepPos: 0.12
      };

      rebuildMudMask();
      if (vipJob) {
        turboTimer = Math.max(turboTimer, vipJob.washBoost === 'turbo' ? 18 : 10);
        worker.pendingWork = Math.max(worker.pendingWork, 14);
        pushTicker(`>> 🎁 MAKASIH ${vipJob.giftName.toUpperCase()} @${vipJob.name.toUpperCase()}! SPESIAL FULL BODY <<`);
      } else if (mode === 'motor_join') {
        if (prefillMotorViewer) {
          worker.pendingWork = Math.max(worker.pendingWork, 12);
          pushTicker(`>> 🏍️ @${prefillMotorViewer.name.toUpperCase()} MASUK CUCI MOTOR & PENGENDARA PENUH LUMPUR! <<`);
        } else {
          pushTicker(`>> 🏍️ MOTOR STEAM SIAP! PENONTON MASUK LANGSUNG NAIK MOTOR PENUH LUMPUR <<`);
        }
      } else {
        pushTicker(`>> ${vehicle.name} MASUK STEAM! BUTUH ${maxSlots} FOTO PENONTON MASUK / LIKE <<`);
      }
    }

    function rebuildMudMask() {
      if (!vehicle) return;
      const { spec, type } = vehicle;
      const w = spec.drawW;
      const h = spec.drawH;
      const isMotor = (type === 'motor');
      mudCanvas.width = w;
      mudCanvas.height = h;
      mudCtx.clearRect(0, 0, w, h);

      const sprite = ASSETS[type];
      // Paint all 4 realistic mud layers in full fidelity with source-over,
      // then clip strictly to the exact vehicle (+ rider) alpha silhouette at the end via destination-in!
      // This keeps thin mud genuinely translucent while preserving crisp thick clumps & wet drips everywhere.
      mudCtx.globalCompositeOperation = 'source-over';

      // LAYER 1: Thin Translucent Dusty Mud Film ("lumpur tipis — tidak terlalu pekat")
      const thinFilmGrad = mudCtx.createLinearGradient(0, 0, 0, h);
      if (isMotor) {
        // Motorcycle + rider: light muddy film on helmet/jacket, medium on jeans/seat, heavier near tires/lower fairing
        thinFilmGrad.addColorStop(0.00, 'rgba(124, 84, 44, 0.22)');
        thinFilmGrad.addColorStop(0.32, 'rgba(110, 70, 32, 0.34)');
        thinFilmGrad.addColorStop(0.64, 'rgba(88, 52, 22, 0.50)');
        thinFilmGrad.addColorStop(1.00, 'rgba(58, 32, 12, 0.70)');
      } else {
        // Truck / Bus: translucent dusty mud glaze on upper half so windows/roof/details stay visible, thicker near wheels
        thinFilmGrad.addColorStop(0.00, 'rgba(126, 86, 46, 0.22)');
        thinFilmGrad.addColorStop(0.42, 'rgba(104, 66, 30, 0.38)');
        thinFilmGrad.addColorStop(0.74, 'rgba(76, 44, 17, 0.58)');
        thinFilmGrad.addColorStop(1.00, 'rgba(48, 26, 9, 0.78)');
      }
      mudCtx.fillStyle = thinFilmGrad;
      mudCtx.fillRect(0, 0, w, h);

      // LAYER 2: Thin & Medium Translucent Mottled Road-Spray Splashes (feathered radial gradients)
      const sprayCount = isMotor ? 95 : 155;
      for (let i = 0; i < sprayCount; i++) {
        const mx = Math.random() * w;
        // Bias slightly toward mid-lower splash zones while still hitting upper clothes/body
        const my = Math.pow(Math.random(), 0.72) * h;
        const r = (isMotor ? 7 : 10) + Math.random() * (isMotor ? 18 : 28);
        const alpha = 0.20 + (my / h) * 0.28 + Math.random() * 0.16;
        const tone = (i % 3 === 0) ? '132, 88, 44' : (i % 3 === 1 ? '98, 60, 26' : '78, 46, 18');
        const g = mudCtx.createRadialGradient(mx, my, r * 0.12, mx, my, r);
        g.addColorStop(0, `rgba(${tone}, ${Math.min(0.68, alpha)})`);
        g.addColorStop(0.58, `rgba(${tone}, ${alpha * 0.52})`);
        g.addColorStop(1, `rgba(${tone}, 0)`);
        mudCtx.fillStyle = g;
        mudCtx.beginPath();
        mudCtx.ellipse(mx, my, r * (0.85 + Math.random() * 0.5), r * (0.55 + Math.random() * 0.45), Math.random() * Math.PI, 0, Math.PI * 2);
        mudCtx.fill();
      }

      // LAYER 3: Thick Encrusted Heavy Mud Clumps ("lumpur yang tebal") — wheel wells, lower skirts, clothes & splashes
      const thickCount = isMotor ? 68 : 115;
      const thickTones = [
        'rgba(62, 34, 13, 0.84)',
        'rgba(48, 25, 9, 0.88)',
        'rgba(78, 45, 18, 0.80)',
        'rgba(38, 20, 7, 0.90)'
      ];
      for (let i = 0; i < thickCount; i++) {
        // Concentrate 65% of thick mud around lower body/tires/mudguards & 35% scattered across upper body/rider clothes
        const lowerBias = i < thickCount * 0.65;
        const mx = Math.random() * w;
        const my = lowerBias ? (h * (0.50 + Math.random() * 0.48)) : (h * (0.14 + Math.random() * 0.58));
        const rx = (isMotor ? 4.5 : 6) + Math.random() * (lowerBias ? 16 : 11);
        const ry = rx * (0.55 + Math.random() * 0.55);

        mudCtx.fillStyle = thickTones[i % thickTones.length];
        mudCtx.beginPath();
        // Multi-lobed organic mud blob (never a sterile perfect oval!)
        const lobes = 3 + (i % 3);
        for (let lb = 0; lb < lobes; lb++) {
          const ang = (lb / lobes) * Math.PI * 2 + Math.random() * 0.8;
          const ox = Math.cos(ang) * rx * 0.38;
          const oy = Math.sin(ang) * ry * 0.38;
          mudCtx.moveTo(mx + ox + rx * 0.62, my + oy);
          mudCtx.ellipse(mx + ox, my + oy, rx * (0.52 + Math.random() * 0.32), ry * (0.48 + Math.random() * 0.34), ang, 0, Math.PI * 2);
        }
        mudCtx.fill();

        // Subtle wet mud specular highlight on thick clumps for realistic moist clay look
        if (i % 3 === 0) {
          mudCtx.fillStyle = 'rgba(166, 120, 74, 0.30)';
          mudCtx.beginPath();
          mudCtx.ellipse(mx - rx * 0.18, my - ry * 0.18, rx * 0.34, ry * 0.22, -0.35, 0, Math.PI * 2);
          mudCtx.fill();
        }
      }

      // Fine organic splatter speckles (road grit flung from tires)
      const speckCount = isMotor ? 110 : 180;
      for (let i = 0; i < speckCount; i++) {
        const sx = Math.random() * w;
        const sy = Math.random() * h;
        const sr = 1.0 + Math.random() * 2.8;
        mudCtx.fillStyle = (i % 2 === 0) ? 'rgba(52, 28, 10, 0.72)' : 'rgba(116, 74, 34, 0.56)';
        mudCtx.beginPath();
        mudCtx.arc(sx, sy, sr, 0, Math.PI * 2);
        mudCtx.fill();
      }

      // LAYER 4: Realistic Organic Dripping Mud Trails ("ada seperti lumpur yang menetes juga")
      const dripCount = isMotor ? 38 : 68;
      for (let i = 0; i < dripCount; i++) {
        const dx = (0.04 + Math.random() * 0.92) * w;
        const dy = (0.08 + Math.random() * 0.66) * h;
        const len = (isMotor ? 16 : 20) + Math.random() * (isMotor ? 38 : 56);
        const wobble = (Math.random() - 0.5) * 4.5;
        const dripAlpha = 0.42 + Math.random() * 0.38;
        const baseW = 1.8 + Math.random() * 2.4;

        // Tapered translucent mud rivulet trail
        const dGrad = mudCtx.createLinearGradient(dx, dy, dx, dy + len);
        dGrad.addColorStop(0, `rgba(68, 38, 14, ${dripAlpha * 0.48})`);
        dGrad.addColorStop(0.55, `rgba(56, 30, 11, ${dripAlpha * 0.85})`);
        dGrad.addColorStop(1, `rgba(42, 22, 8, ${Math.min(0.92, dripAlpha * 1.08)})`);

        mudCtx.strokeStyle = dGrad;
        mudCtx.lineWidth = baseW;
        mudCtx.lineCap = 'round';
        mudCtx.beginPath();
        mudCtx.moveTo(dx, dy);
        mudCtx.quadraticCurveTo(dx + wobble, dy + len * 0.52, dx + wobble * 0.4, dy + len);
        mudCtx.stroke();

        // Bulbous wet mud droplet bead hanging at the bottom tip of each drip!
        const tipX = dx + wobble * 0.4;
        const tipY = dy + len;
        const tipR = baseW * 0.88 + 0.6;
        mudCtx.fillStyle = `rgba(44, 23, 8, ${Math.min(0.94, dripAlpha + 0.14)})`;
        mudCtx.beginPath();
        mudCtx.ellipse(tipX, tipY + tipR * 0.3, tipR * 0.88, tipR * 1.25, 0, 0, Math.PI * 2);
        mudCtx.fill();
        // Tiny glossy specular pinpoint on hanging drop
        mudCtx.fillStyle = `rgba(214, 178, 134, ${dripAlpha * 0.42})`;
        mudCtx.beginPath();
        mudCtx.arc(tipX - tipR * 0.25, tipY, Math.max(0.6, tipR * 0.28), 0, Math.PI * 2);
        mudCtx.fill();
      }

      // Clip all 4 realistic mud layers cleanly to the exact transparent sprite silhouette!
      if (ASSET_READY[type] && sprite.naturalWidth > 0) {
        mudCtx.globalCompositeOperation = 'destination-in';
        mudCtx.drawImage(sprite, 0, 0, w, h);
      }
      mudCtx.globalCompositeOperation = 'source-over';

      // Reset mud cleanliness grid — mark ONLY opaque/semi-opaque vehicle silhouette cells (alpha > 20 detects thin mud too!)
      mudGrid = new Uint8Array(mudCellsCols * mudCellsRows);
      mudTotalSolidCells = 0;
      mudCleanedCells = 0;
      const cellW = w / mudCellsCols;
      const cellH = h / mudCellsRows;
      let usedAlphaMask = false;
      try {
        const imgData = mudCtx.getImageData(0, 0, w, h).data;
        for (let r = 0; r < mudCellsRows; r++) {
          for (let c = 0; c < mudCellsCols; c++) {
            const sx = Math.min(w - 1, Math.floor((c + 0.5) * cellW));
            const sy = Math.min(h - 1, Math.floor((r + 0.5) * cellH));
            const alpha = imgData[(sy * w + sx) * 4 + 3];
            if (alpha > 20) {
              mudGrid[r * mudCellsCols + c] = 1;
              mudTotalSolidCells++;
            }
          }
        }
        usedAlphaMask = mudTotalSolidCells > 10;
      } catch (_) {}

      if (!usedAlphaMask) {
        mudGrid.fill(1);
        mudTotalSolidCells = mudCellsCols * mudCellsRows;
      }
      vehicle.activeDirtyCell = null;
      vehicle.progress = 0;
    }

    // Helper: find next dirty cell inside a world rectangle (serpentine top-to-bottom)
    function findDirtyCellInRect(rect) {
      if (!vehicle || !rect) return null;
      const { drawW, drawH } = vehicle.spec;
      const cellW = drawW / mudCellsCols;
      const cellH = drawH / mudCellsRows;
      const minC = Math.max(0, Math.floor((rect.x - vehicle.x) / cellW));
      const maxC = Math.min(mudCellsCols - 1, Math.floor((rect.x + rect.w - vehicle.x) / cellW));
      const minR = Math.max(0, Math.floor((rect.y - vehicle.y) / cellH));
      const maxR = Math.min(mudCellsRows - 1, Math.floor((rect.y + rect.h - vehicle.y) / cellH));
      for (let r = minR; r <= maxR; r++) {
        const ltr = ((r - minR) % 2 === 0);
        if (ltr) {
          for (let c = minC; c <= maxC; c++) {
            if (mudGrid[r * mudCellsCols + c] === 1) {
              return { r, c, x: vehicle.x + (c + 0.5) * cellW, y: vehicle.y + (r + 0.5) * cellH };
            }
          }
        } else {
          for (let c = maxC; c >= minC; c--) {
            if (mudGrid[r * mudCellsCols + c] === 1) {
              return { r, c, x: vehicle.x + (c + 0.5) * cellW, y: vehicle.y + (r + 0.5) * cellH };
            }
          }
        }
      }
      return null;
    }

    // Priority target finder:
    // 1) Wash viewer profile photo area FIRST when someone joins/likes/gifts!
    // 2) Then wash the rest of the vehicle body evenly top-to-bottom!
    function pickNextDirtyCellTarget() {
      if (!vehicle) return null;
      const { drawW, drawH } = vehicle.spec;
      const cellW = drawW / mudCellsCols;
      const cellH = drawH / mudCellsRows;

      // PRIORITY 1A: VIP Gift full-body -> focus on viewer profile photo / airbrush portrait first, then kata-kata
      if (vehicle.mode === 'vip_gift') {
        const pr = (vehicle.type === 'bus' && vehicle.spec.airbrushPanel)
          ? {
              x: vehicle.x + drawW * vehicle.spec.airbrushPanel.x,
              y: vehicle.y + drawH * vehicle.spec.airbrushPanel.y,
              w: drawW * vehicle.spec.airbrushPanel.w,
              h: drawH * vehicle.spec.airbrushPanel.h
            }
          : getPanelRect(vehicle);
        const photoRect = { x: pr.x, y: pr.y, w: pr.w * 0.46, h: pr.h };
        const pHit = findDirtyCellInRect(photoRect);
        if (pHit) {
          vehicle.activeDirtyCell = { r: pHit.r, c: pHit.c };
          return { x: pHit.x, y: pHit.y };
        }
        const qHit = findDirtyCellInRect(pr);
        if (qHit) {
          vehicle.activeDirtyCell = { r: qHit.r, c: qHit.c };
          return { x: qHit.x, y: qHit.y };
        }
      }

      // PRIORITY 1M: Motorcycle + Rider Join mode -> wash rider's muddy clothes first, then motorcycle body!
      if (vehicle.mode === 'motor_join') {
        if (!vehicle.motorViewer) {
          vehicle.activeDirtyCell = null;
          return null;
        }
        const riderRect = {
          x: vehicle.x + drawW * 0.25,
          y: vehicle.y + drawH * 0.04,
          w: drawW * 0.55,
          h: drawH * 0.56
        };
        const rHit = findDirtyCellInRect(riderRect);
        if (rHit) {
          vehicle.activeDirtyCell = { r: rHit.r, c: rHit.c };
          return { x: rHit.x, y: rHit.y };
        }
      }

      // PRIORITY 1B: Regular viewer circular photo slots (WAIT until Truck=3 / Bus=4 are ALL filled before washing!)
      if (vehicle.mode === 'like_slots') {
        const slotCount = vehicle.maxSlots || getVehicleMaxSlots(vehicle.type);
        if (getFilledSlotCount(vehicle) < slotCount) {
          vehicle.activeDirtyCell = null;
          return null;
        }
        if (!vehicle.prioritySlots) vehicle.prioritySlots = [];
        // Wash all circular viewer photo slots left-to-right FIRST before rest of body
        while (vehicle.prioritySlots.length > 0) {
          const sIdx = vehicle.prioritySlots[0];
          if (sIdx < 0 || sIdx >= slotCount) {
            vehicle.prioritySlots.shift();
            continue;
          }
          const sr = getLikeSlotRect(vehicle, sIdx);
          const hit = findDirtyCellInRect(sr);
          if (hit) {
            vehicle.activeDirtyCell = { r: hit.r, c: hit.c };
            return { x: hit.x, y: hit.y };
          }
          vehicle.prioritySlots.shift();
        }
        // Ensure every occupied circular photo slot is spotless before sweeping the rest of the body
        for (let i = 0; i < slotCount; i++) {
          if (vehicle.likeSlots[i]) {
            const hit = findDirtyCellInRect(getLikeSlotRect(vehicle, i));
            if (hit) {
              vehicle.activeDirtyCell = { r: hit.r, c: hit.c };
              return { x: hit.x, y: hit.y };
            }
          }
        }
      }

      // Keep heading toward current target cell until it's actually cleaned
      if (vehicle.activeDirtyCell) {
        const { r, c } = vehicle.activeDirtyCell;
        if (mudGrid[r * mudCellsCols + c] === 1) {
          return {
            x: vehicle.x + (c + 0.5) * cellW,
            y: vehicle.y + (r + 0.5) * cellH
          };
        }
      }

      // PRIORITY 2: Systematic serpentine wash across the entire remaining vehicle body
      const bandSize = 3;
      const totalBands = Math.ceil(mudCellsRows / bandSize);
      for (let band = 0; band < totalBands; band++) {
        const rStart = band * bandSize;
        const rEnd = Math.min(mudCellsRows - 1, rStart + bandSize - 1);
        const leftToRight = (band % 2 === 0);

        if (leftToRight) {
          for (let c = 0; c < mudCellsCols; c++) {
            for (let r = rStart; r <= rEnd; r++) {
              if (mudGrid[r * mudCellsCols + c] === 1) {
                vehicle.activeDirtyCell = { r, c };
                return {
                  x: vehicle.x + (c + 0.5) * cellW,
                  y: vehicle.y + (r + 0.5) * cellH
                };
              }
            }
          }
        } else {
          for (let c = mudCellsCols - 1; c >= 0; c--) {
            for (let r = rStart; r <= rEnd; r++) {
              if (mudGrid[r * mudCellsCols + c] === 1) {
                vehicle.activeDirtyCell = { r, c };
                return {
                  x: vehicle.x + (c + 0.5) * cellW,
                  y: vehicle.y + (r + 0.5) * cellH
                };
              }
            }
          }
        }
      }
      return null;
    }

    // Erase mud in real time with wide flat broom-fan nozzle bar ("mode ujung sapu lantai")
    function blastMudAt(wx, wy, fanHalfW) {
      if (!vehicle || vehicle.phase !== 'washing') return;
      const lx = wx - vehicle.x;
      const ly = wy - vehicle.y;
      const w = vehicle.spec.drawW;
      const h = vehicle.spec.drawH;

      // Flat fan-broom bar oriented perpendicular to the straight water stream
      const halfSpan = Math.max(20, fanHalfW || 28);
      const barThick = Math.max(18, halfSpan * 0.64);
      const bx = -worker.jetDirY;
      const by = worker.jetDirX;
      const x1 = lx - bx * halfSpan;
      const y1 = ly - by * halfSpan;
      const x2 = lx + bx * halfSpan;
      const y2 = ly + by * halfSpan;

      mudCtx.save();
      mudCtx.globalCompositeOperation = 'destination-out';
      mudCtx.lineCap = 'round';
      // Wide crisp broom-fan core wipe
      mudCtx.strokeStyle = 'rgba(0,0,0,0.96)';
      mudCtx.lineWidth = barThick;
      mudCtx.beginPath();
      mudCtx.moveTo(x1, y1);
      mudCtx.lineTo(x2, y2);
      mudCtx.stroke();
      // Soft feathered outer edge for natural water wash transition
      mudCtx.strokeStyle = 'rgba(0,0,0,0.42)';
      mudCtx.lineWidth = barThick * 1.45;
      mudCtx.beginPath();
      mudCtx.moveTo(x1, y1);
      mudCtx.lineTo(x2, y2);
      mudCtx.stroke();
      mudCtx.restore();

      // Update grid coverage tracker along the flat broom-fan capsule
      const cellW = w / mudCellsCols;
      const cellH = h / mudCellsRows;
      const boundR = halfSpan + barThick * 0.6;
      const minC = Math.max(0, Math.floor((lx - boundR) / cellW));
      const maxC = Math.min(mudCellsCols - 1, Math.floor((lx + boundR) / cellW));
      const minR = Math.max(0, Math.floor((ly - boundR) / cellH));
      const maxR = Math.min(mudCellsRows - 1, Math.floor((ly + boundR) / cellH));

      let cleanedAny = false;
      const segDx = x2 - x1;
      const segDy = y2 - y1;
      const segLenSq = Math.max(1, segDx * segDx + segDy * segDy);
      const hitDist = barThick * 0.56;

      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          const cx = (c + 0.5) * cellW;
          const cy = (r + 0.5) * cellH;
          const t = clamp(((cx - x1) * segDx + (cy - y1) * segDy) / segLenSq, 0, 1);
          const px = x1 + segDx * t;
          const py = y1 + segDy * t;
          if (Math.hypot(cx - px, cy - py) <= hitDist) {
            const idx = r * mudCellsCols + c;
            if (mudGrid[idx] === 1) {
              mudGrid[idx] = 0;
              mudCleanedCells++;
              cleanedAny = true;
            }
          }
        }
      }

      const rawPct = (mudCleanedCells / Math.max(1, mudTotalSolidCells)) * 100;
      vehicle.progress = Math.min(100, Math.round(rawPct));

      // Muddy water + soapy wash foam dripping down onto the wet wash-bay floor underneath
      if (cleanedAny && Math.random() < 0.24) {
        addFloorMudPuddle(
          clamp(wx + (Math.random() - 0.5) * 44, 24, STAGE_W - 24),
          FLOOR_MUD_Y + 24 + Math.random() * 160,
          18 + Math.random() * 22,
          7 + Math.random() * 10,
          0.38
        );
      }
      if (Math.random() < 0.30) {
        addFloorSoapSuds(
          clamp(wx + (Math.random() - 0.5) * 52, 26, STAGE_W - 26),
          FLOOR_MUD_Y + 22 + Math.random() * 150,
          16 + Math.random() * 24,
          6 + Math.random() * 9,
          0.62
        );
      }

      // Spawn water splashes, rich body soap foam clusters & mud drips across the broom fan width
      spawnWashParticles(wx, wy, turboTimer > 0, bx, by, halfSpan);

      if (vehicle.progress >= 97 && isVehicleReadyToFinish(vehicle)) {
        finishVehicleWash();
      }
    }

    function finishVehicleWash() {
      if (!vehicle || vehicle.phase !== 'washing') return;
      vehicle.progress = 100;
      vehicle.phase = 'shine';
      vehicle.phaseTimer = 0;
      vehicle.shineX = -100;
      mudCtx.clearRect(0, 0, mudCanvas.width, mudCanvas.height);
      updateSprayAudio(0);
      playHornTelolet(vehicle.type, 'done');

      // Burst sparkles across the clean vehicle
      for (let i = 0; i < 24; i++) {
        sparkles.push({
          x: vehicle.x + Math.random() * vehicle.spec.drawW,
          y: vehicle.y + Math.random() * vehicle.spec.drawH * 0.85,
          size: 6 + Math.random() * 10,
          life: 0.7 + Math.random() * 0.8,
          maxLife: 1.5
        });
      }
      // Always leave fresh soapy runoff & wash residue on the bay floor so SOP floor cleaning runs visibly after every wash!
      if (getFloorDirtyCount() < 8) {
        seedFloorMud(vehicle.type === 'motor' ? 0.32 : 0.48);
      }
      pushTicker(`>> ✨ ${vehicle.name} BERSIH KINYIS-KINYIS 100%! SOP: LANJUT BERSIHKAN LANTAI <<`);
    }

    function spawnWashParticles(wx, wy, isTurbo, bx = 0, by = 1, fanHalfW = 24) {
      const dropCount = isTurbo ? 5 : 3;
      for (let i = 0; i < dropCount; i++) {
        const offset = (Math.random() - 0.5) * fanHalfW * 1.5;
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * (isTurbo ? 165 : 115);
        droplets.push({
          x: wx + bx * offset + (Math.random() - 0.5) * 8,
          y: wy + by * offset + (Math.random() - 0.5) * 8,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 30,
          r: 1.3 + Math.random() * 2.2,
          life: 0.32 + Math.random() * 0.32,
          alpha: 0.82
        });
      }

      // Rich frothy white soap foam suds clinging & sliding down the vehicle body!
      const foamCount = isTurbo ? 4 : 3;
      for (let i = 0; i < foamCount; i++) {
        if (Math.random() < 0.82) {
          const offset = (Math.random() - 0.5) * fanHalfW * 1.65;
          const baseR = 3.2 + Math.random() * (isTurbo ? 6.2 : 4.8);
          foams.push({
            x: wx + bx * offset + (Math.random() - 0.5) * 10,
            y: wy + by * offset + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 14,
            vy: 10 + Math.random() * 24,
            r: baseR,
            life: 0.85 + Math.random() * 0.75,
            maxLife: 1.6,
            isBodyFoam: true
          });
        }
      }

      if (Math.random() < 0.30) {
        mudDrips.push({
          x: wx + (Math.random() - 0.5) * 20,
          y: wy + 8,
          vy: 58 + Math.random() * 68,
          len: 8 + Math.random() * 14,
          life: 0.55 + Math.random() * 0.35
        });
      }
      if (droplets.length > 140) droplets.splice(0, droplets.length - 140);
      if (foams.length > 130) foams.splice(0, foams.length - 130);
      if (mudDrips.length > 50) mudDrips.splice(0, mudDrips.length - 50);
    }

    // =========================================================================
    // 6. JOIN (DEFAULT MOTORCYCLE + RIDER OR CIRCULAR SLOTS) & VIP GIFT PREEMPTION
    // =========================================================================
    function addLikeSlotViewer(uid, nickname, avatarUrl, likeCount, source = 'like') {
      if (!vehicle) spawnNewVehicle(null);
      const isLike = source === 'like';
      if (isLike) {
        comboCount += Math.max(1, likeCount || 1);
        comboDecayTimer = 5.5;
      }

      const cleanName = String(nickname || uid || 'Penonton').replace(/^@+/, '').trim();
      const normUid = String(uid || cleanName).toLowerCase();
      const avatarImg = getAvatarImage(avatarUrl, cleanName);

      // DEFAULT MOTORCYCLE JOIN MODE:
      // Each joining viewer rides a muddy Motorcycle + Rider with their circular photo & name floating above!
      if (vehicle.mode === 'motor_join') {
        if (vehicle.phase === 'leaving' || vehicle.phase === 'shine' || vehicle.phase === 'floor_clean') {
          if (!pendingJoinQueue.some(q => q.uid === normUid)) {
            pendingJoinQueue.push({ uid: normUid, name: cleanName, avatarUrl: avatarUrl || '', likeCount: isLike ? Math.max(1, likeCount || 1) : 0, source });
            if (pendingJoinQueue.length > 10) pendingJoinQueue.shift();
          }
          return;
        }
        if (!vehicle.motorViewer) {
          vehicle.motorViewer = {
            uid: normUid,
            name: cleanName,
            avatarImg,
            source,
            hasLike: isLike,
            stampAnim: 1.0
          };
          worker.pendingWork = Math.max(worker.pendingWork, 14);
          vehicle.activeDirtyCell = null;
          worker.targetSprayX = vehicle.x + vehicle.spec.drawW * 0.52;
          worker.targetSprayY = vehicle.y + vehicle.spec.drawH * 0.34;
          updateWorkerStanceForTarget(worker.targetSprayX);
          playPopSfx(false);
          pushTicker(`>> 🏍️ @${cleanName.toUpperCase()} MASUK STEAM! CUCI MOTOR & BAJU PENUH LUMPUR <<`);
        } else if (vehicle.motorViewer.uid === normUid) {
          vehicle.motorViewer.stampAnim = 1.0;
          if (isLike) vehicle.motorViewer.hasLike = true;
          worker.pendingWork = Math.max(worker.pendingWork, 6);
          playPopSfx(false);
        } else if (source === 'join') {
          // Another viewer joined while current motorcycle is being washed -> queue their motorcycle next!
          if (!pendingJoinQueue.some(q => q.uid === normUid)) {
            pendingJoinQueue.push({ uid: normUid, name: cleanName, avatarUrl: avatarUrl || '', likeCount: 0, source: 'join' });
            if (pendingJoinQueue.length > 10) pendingJoinQueue.shift();
          }
          worker.pendingWork = Math.max(worker.pendingWork, 5);
        } else {
          // Extra Likes while a motorcycle is being washed speed up the spray!
          worker.pendingWork = Math.max(worker.pendingWork, 6);
          playPopSfx(false);
        }
        return;
      }

      // If current vehicle is VIP Gift or already leaving/cleaning floor, queue viewer for next regular vehicle
      if (vehicle.mode !== 'like_slots' || vehicle.phase === 'leaving' || vehicle.phase === 'shine' || vehicle.phase === 'floor_clean') {
        if (!pendingJoinQueue.some(q => q.uid === normUid)) {
          pendingJoinQueue.push({ uid: normUid, name: cleanName, avatarUrl: avatarUrl || '', likeCount: isLike ? Math.max(1, likeCount || 1) : 0, source });
          if (pendingJoinQueue.length > 8) pendingJoinQueue.shift();
        }
        return;
      }

      const maxSlots = vehicle.maxSlots || getVehicleMaxSlots(vehicle.type);
      // Check if viewer already occupies a slot on this vehicle
      let slotIdx = vehicle.likeSlots.findIndex(s => s && s.uid === normUid);
      if (slotIdx === -1) {
        const emptyIdx = vehicle.likeSlots.findIndex(s => !s);
        if (emptyIdx === -1) {
          // Current vehicle already has all 3 (Truck) or 4 (Bus) viewers — queue for next regular vehicle!
          if (!pendingJoinQueue.some(q => q.uid === normUid)) {
            pendingJoinQueue.push({ uid: normUid, name: cleanName, avatarUrl: avatarUrl || '', likeCount: isLike ? Math.max(1, likeCount || 1) : 0, source });
            if (pendingJoinQueue.length > 8) pendingJoinQueue.shift();
          }
          worker.pendingWork = Math.max(worker.pendingWork, 4.0);
          return;
        }
        slotIdx = emptyIdx;
        vehicle.slotCursor = (slotIdx + 1) % maxSlots;
        vehicle.likeSlots[slotIdx] = {
          uid: normUid,
          name: cleanName,
          avatarImg,
          likes: isLike ? Math.max(1, likeCount || 1) : 0,
          hasLike: isLike,
          source,
          stampAnim: 1.0
        };
      } else {
        const existing = vehicle.likeSlots[slotIdx];
        if (isLike) {
          existing.likes += Math.max(1, likeCount || 1);
          existing.hasLike = true;
        }
        existing.stampAnim = 1.0;
        if (avatarUrl && existing.avatarImg && existing.avatarImg._isFallback) {
          existing.avatarImg = avatarImg;
        }
      }

      const filledNow = getFilledSlotCount(vehicle);
      if (filledNow >= maxSlots) {
        // ALL SLOTS FULL (Truck=3, Bus=4)! Execute continuous full wash starting across all circular photos!
        worker.pendingWork = Math.max(worker.pendingWork, 18);
        vehicle.prioritySlots = [];
        for (let i = 0; i < maxSlots; i++) vehicle.prioritySlots.push(i);
        vehicle.activeDirtyCell = null;
        const firstRect = getLikeSlotRect(vehicle, 0);
        worker.targetSprayX = firstRect.x + firstRect.w * 0.5;
        worker.targetSprayY = firstRect.y + firstRect.h * 0.42;
        updateWorkerStanceForTarget(worker.targetSprayX);
        pushTicker(`>> 💦 SLOT ${vehicle.type === 'bus' ? 'BUS' : 'TRUK'} PENUH (${filledNow}/${maxSlots})! MULAI CUCI FULL BODY! <<`);
      } else {
        // Still waiting for remaining viewers before starting the wash
        pushTicker(`>> ⏳ @${cleanName.toUpperCase()} MASUK (${filledNow}/${maxSlots}) — TUNGGU ${maxSlots - filledNow} PENONTON LAGI UNTUK MULAI CUCI! <<`);
      }
      playPopSfx(false);
    }

    function enqueueGiftFullBody(uid, nickname, avatarUrl, giftName, repeatCount, coins, bypassRules = false, forcedRule = null) {
      const cleanName = String(nickname || uid || 'Sultan').replace(/^@+/, '').trim();
      const totalCoins = Math.max(1, Number(coins) || 1);
      const rep = Math.max(1, Number(repeatCount) || 1);
      const gLabel = String(giftName || 'Gift');

      // Check Gift Trigger Rules from Pengaturan (unless triggered directly via rule Test button)
      let matchedRule = forcedRule || null;
      if (!bypassRules) {
        const check = matchGiftTriggerRule(gLabel, totalCoins);
        if (!check.matched) {
          pushTicker(`>> 🎁 @${cleanName.toUpperCase()} (${gLabel} ${totalCoins}🪙) — belum memenuhi aturan trigger <<`);
          return;
        }
        matchedRule = check.rule;
      }

      // Update Top 3 Sultan Leaderboard
      const key = String(uid || cleanName).toLowerCase();
      const prev = sultanMap.get(key) || { uid: key, name: cleanName, avatarUrl: avatarUrl || '', coins: 0 };
      prev.coins += totalCoins;
      if (avatarUrl) prev.avatarUrl = avatarUrl;
      sultanMap.set(key, prev);

      // Only Gift Rules with allowChatText=true (e.g. Donat) display viewer's typed chat text!
      const allowChatText = !!(matchedRule && matchedRule.allowChatText);
      const fallbackQuote = (matchedRule && matchedRule.customQuote)
        ? formatQuoteLines(matchedRule.customQuote.toUpperCase())
        : pickQuoteForUser(key);

      const recentChat = viewerLastComment.get(key) || viewerLastComment.get(cleanName.toLowerCase());
      let finalQuote = fallbackQuote;
      let waitingForChat = false;
      let hasCustomChatText = false;

      if (allowChatText) {
        // If viewer already commented right before gifting (within 25s), apply immediately;
        // otherwise wait for them to type their comment in live chat!
        if (recentChat && recentChat.text && (Date.now() - recentChat.ts) < 25000) {
          finalQuote = formatQuoteLines(recentChat.text.toUpperCase());
          hasCustomChatText = true;
          waitingForChat = false;
        } else {
          waitingForChat = true;
        }
      }

      const job = {
        uid: key,
        name: cleanName,
        avatarUrl: avatarUrl || prev.avatarUrl || '',
        avatarImg: getAvatarImage(avatarUrl || prev.avatarUrl, cleanName),
        giftName: gLabel,
        repeatCount: rep,
        coins: totalCoins,
        vehicleType: matchedRule ? matchedRule.vehicleType : 'auto',
        washBoost: matchedRule ? matchedRule.washBoost : 'turbo',
        allowChatText,
        waitingForChat,
        chatWaitLeft: waitingForChat ? clamp(settings.chatWaitSeconds || 12, 5, 30) : 0,
        hasCustomChatText,
        fontId: pickQuoteFontId(),
        quote: finalQuote
      };

      // Show gift alert banner
      showGiftBanner(job);
      playPopSfx(true);

      // PRIORITY PREEMPTION:
      // If a regular join vehicle (motor_join OR like_slots) is currently active,
      // IMMEDIATELY skip the join viewers, send it away, and roll in the VIP Gift Truck/Bus!
      if (settings.giftPreemptJoin && vehicle && (vehicle.mode === 'like_slots' || vehicle.mode === 'motor_join')) {
        pendingJoinQueue.length = 0; // Skip waiting join viewers in favor of VIP Gift
        giftQueue.push(job);
        rightMonitorTab = 'queue';
        rightMonitorTimer = 0;

        if (vehicle.phase === 'floor_clean') {
          // SOP: Biarkan pencuci menuntaskan pembersihan lantai terlebih dahulu; kendaraan VIP langsung masuk tepat setelah lantai kinclong!
          pushTicker(`>> 🎁 GIFT @${job.name.toUpperCase()} ANTRE #${giftQueue.length}! SELESAIKAN SOP LANTAI DULU <<`);
          return;
        }

        if (vehicle.phase === 'entering' && vehicle.x > STAGE_W - 70) {
          floorMudCtx.clearRect(0, 0, STAGE_W, FLOOR_MUD_H);
          floorGrid.fill(0);
          const nextVip = giftQueue.shift();
          spawnNewVehicle(nextVip);
          return;
        }

        if (vehicle.phase !== 'leaving') {
          vehicle.skippedForGift = true;
          vehicle.phase = 'leaving';
          vehicle.phaseTimer = 0;
          vehicle.prioritySlots = [];
          worker.spraying = false;
          worker.pendingWork = 0;
          updateSprayAudio(0);
          playHornTelolet(vehicle.type, 'leave');
        } else {
          vehicle.skippedForGift = true;
        }
        pushTicker(`>> 🎁 PRIORITAS GIFT! @${job.name.toUpperCase()} (${job.giftName}) — SKIP PENONTON MASUK, GANTI KENDARAAN VIP! <<`);
        return;
      }

      if (!vehicle) {
        spawnNewVehicle(job);
        return;
      }

      if (vehicle.phase === 'floor_clean') {
        giftQueue.push(job);
        rightMonitorTab = 'queue';
        rightMonitorTimer = 0;
        pushTicker(`>> 🎁 GIFT @${job.name.toUpperCase()} SIAP MASUK BEGITU SOP LANTAI SELESAI! <<`);
        return;
      }

      // Current vehicle is already a VIP Gift — queue behind it cleanly & speed up wash!
      giftQueue.push(job);
      rightMonitorTab = 'queue';
      rightMonitorTimer = 0;
      turboTimer = Math.max(turboTimer, 10);
      worker.pendingWork = Math.max(worker.pendingWork, 10);
      pushTicker(`>> 🎁 ANTREAN GIFT #${giftQueue.length}: @${job.name.toUpperCase()} (${job.giftName} x${job.repeatCount}) <<`);
    }

    let giftBannerTimeout = null;
    function showGiftBanner(job) {
      const box = document.getElementById('giftBanner');
      const av = document.getElementById('giftBannerAvatar');
      const t = document.getElementById('giftBannerTitle');
      const s = document.getElementById('giftBannerSub');
      if (!box) return;
      av.src = job.avatarUrl || makeInitialAvatarDataUrl(job.name);
      av.onerror = () => { av.onerror = null; av.src = makeInitialAvatarDataUrl(job.name); };
      t.textContent = `🎁 ${job.name}`;
      s.textContent = `${job.giftName} x${job.repeatCount} (${job.coins}🪙) • Full Body!`;
      box.classList.add('show');
      if (giftBannerTimeout) clearTimeout(giftBannerTimeout);
      giftBannerTimeout = setTimeout(() => box.classList.remove('show'), 3600);
    }

    function pushTicker(text) {
      tickerQueue.push(text);
      if (tickerQueue.length > 8) tickerQueue.shift();
      activeTickerText = text;
    }

    // =========================================================================
    // 7. PANEL GEOMETRY HELPERS (TRUCK=3 CIRCLES, BUS=4 CIRCLES & VIP FULL BODY)
    // =========================================================================
    function getPanelRect(v) {
      const p = v.spec.panel;
      return {
        x: v.x + v.spec.drawW * p.x,
        y: v.y + v.spec.drawH * p.y,
        w: v.spec.drawW * p.w,
        h: v.spec.drawH * p.h
      };
    }

    function getLikeSlotRect(v, slotIdx) {
      const pr = getPanelRect(v);
      const count = (v && v.maxSlots) ? v.maxSlots : getVehicleMaxSlots(v ? v.type : 'bus');
      const gap = count === 3 ? 8 : 6;
      const padX = count === 3 ? 8 : 6;
      const padY = 5;
      const slotW = (pr.w - padX * 2 - gap * (count - 1)) / count;
      const slotH = pr.h - padY * 2;
      return {
        x: pr.x + padX + slotIdx * (slotW + gap),
        y: pr.y + padY,
        w: slotW,
        h: slotH
      };
    }

    function clamp(val, min, max) {
      return Math.max(min, Math.min(max, val));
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

    function drawImageCover(c, img, x, y, w, h) {
      if (!img || !img.complete || img.naturalWidth <= 0) return;
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const scale = Math.max(w / iw, h / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      c.drawImage(img, x + (w - dw) * 0.5, y + (h - dh) * 0.5, dw, dh);
    }

    // Draw crisp Heart icon ❤️ at corner of Like profile photo
    function drawCornerHeartBadge(c, cx, cy, size, pulse) {
      c.save();
      c.translate(cx, cy);
      const s = size * (1 + pulse * 0.16);
      // Glowing circular dark backing pill so heart pops clearly on any photo
      c.fillStyle = 'rgba(15, 23, 42, 0.85)';
      c.beginPath();
      c.arc(0, 0, s * 0.82, 0, Math.PI * 2);
      c.fill();
      c.lineWidth = 1.6;
      c.strokeStyle = '#fda4af';
      c.stroke();

      // Drawn vector heart shape (crisper than emoji across Android WebView fonts)
      const hs = s * 0.52;
      c.fillStyle = '#ff2a5f';
      c.beginPath();
      c.moveTo(0, hs * 0.82);
      c.bezierCurveTo(-hs * 1.15, hs * 0.08, -hs * 1.05, -hs * 0.92, 0, -hs * 0.32);
      c.bezierCurveTo(hs * 1.05, -hs * 0.92, hs * 1.15, hs * 0.08, 0, hs * 0.82);
      c.closePath();
      c.fill();

      // Glossy highlight dot on heart
      c.fillStyle = 'rgba(255, 255, 255, 0.65)';
      c.beginPath();
      c.ellipse(-hs * 0.34, -hs * 0.25, hs * 0.22, hs * 0.13, -0.5, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // =========================================================================
    // 8. RENDERING VEHICLE ARTWORK (BUS AIRBRUSH MURAL, TRUCK VIP & MOTOR BADGE)
    // =========================================================================
    // Seamless Bus Mania Airbrush Mural painted directly onto the metallic bus body (NOT a pasted sticker!)
    function drawBusAirbrushArtwork(v, job) {
      const { drawW, drawH } = v.spec;
      if (airbrushCanvas.width !== drawW || airbrushCanvas.height !== drawH) {
        airbrushCanvas.width = drawW;
        airbrushCanvas.height = drawH;
      }
      const ac = airbrushCtx;
      ac.clearRect(0, 0, drawW, drawH);

      // Expanded painted bus flank region (starts behind front door sweep, runs to rear louver, full body height)
      const flX = drawW * 0.140;
      const flY = drawH * 0.368;
      const flW = drawW * 0.748;
      const flH = drawH * 0.502;

      ac.save();
      // 1) Organic Bus Side-Flank Clip Path following real bus body contour (curving cleanly around front door!)
      ac.beginPath();
      ac.moveTo(drawW * 0.188, flY);
      ac.lineTo(drawW * 0.875, flY);
      ac.quadraticCurveTo(drawW * 0.892, flY + flH * 0.12, drawW * 0.888, flY + flH * 0.88);
      ac.lineTo(drawW * 0.872, flY + flH);
      ac.lineTo(drawW * 0.135, flY + flH);
      ac.quadraticCurveTo(drawW * 0.148, flY + flH * 0.42, drawW * 0.188, flY);
      ac.closePath();
      ac.clip();

      // 2) Translucent Airbrush Base Paint Shading blended organically over the turquoise/emerald bus paint
      const baseAir = ac.createLinearGradient(flX, flY, flX + flW, flY + flH);
      baseAir.addColorStop(0.00, 'rgba(6, 36, 48, 0.72)');
      baseAir.addColorStop(0.32, 'rgba(8, 72, 84, 0.58)');
      baseAir.addColorStop(0.68, 'rgba(12, 46, 68, 0.68)');
      baseAir.addColorStop(1.00, 'rgba(6, 30, 44, 0.74)');
      ac.fillStyle = baseAir;
      ac.fillRect(flX - 10, flY - 10, flW + 20, flH + 20);

      // 3) Sweeping Aerodynamic Pantura Airbrush Ribbons & Paint Mist Flares
      ac.save();
      // Glowing gold/amber airbrush sweep curving from front nose to rear tail
      const sw1 = ac.createLinearGradient(flX, flY + flH, flX + flW, flY);
      sw1.addColorStop(0, 'rgba(250, 204, 21, 0.04)');
      sw1.addColorStop(0.35, 'rgba(250, 204, 21, 0.34)');
      sw1.addColorStop(0.75, 'rgba(249, 115, 22, 0.28)');
      sw1.addColorStop(1, 'rgba(236, 72, 153, 0.12)');
      ac.fillStyle = sw1;
      ac.beginPath();
      ac.moveTo(flX, flY + flH * 0.88);
      ac.bezierCurveTo(flX + flW * 0.28, flY + flH * 0.18, flX + flW * 0.64, flY + flH * 0.72, flX + flW, flY + flH * 0.10);
      ac.lineTo(flX + flW, flY + flH * 0.36);
      ac.bezierCurveTo(flX + flW * 0.66, flY + flH * 0.92, flX + flW * 0.32, flY + flH * 0.44, flX, flY + flH);
      ac.closePath();
      ac.fill();

      // Cool electric-cyan & magenta airbrush mist clouds behind portrait & lettering
      const mist1 = ac.createRadialGradient(flX + flW * 0.26, flY + flH * 0.48, 8, flX + flW * 0.26, flY + flH * 0.48, flH * 0.85);
      mist1.addColorStop(0, 'rgba(56, 189, 248, 0.48)');
      mist1.addColorStop(0.55, 'rgba(20, 184, 166, 0.24)');
      mist1.addColorStop(1, 'rgba(20, 184, 166, 0)');
      ac.fillStyle = mist1;
      ac.fillRect(flX, flY, flW, flH);

      const mist2 = ac.createRadialGradient(flX + flW * 0.72, flY + flH * 0.50, 10, flX + flW * 0.72, flY + flH * 0.50, flH * 0.88);
      mist2.addColorStop(0, 'rgba(236, 72, 153, 0.34)');
      mist2.addColorStop(0.55, 'rgba(250, 204, 21, 0.18)');
      mist2.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ac.fillStyle = mist2;
      ac.fillRect(flX, flY, flW, flH);

      // Sharp glowing airbrush speed-swoosh accent strokes
      ac.strokeStyle = 'rgba(125, 211, 252, 0.46)';
      ac.lineWidth = 2.6;
      ac.beginPath();
      ac.moveTo(flX + flW * 0.04, flY + flH * 0.14);
      ac.quadraticCurveTo(flX + flW * 0.45, flY + flH * 0.02, flX + flW * 0.96, flY + flH * 0.20);
      ac.stroke();

      ac.strokeStyle = 'rgba(253, 224, 71, 0.48)';
      ac.lineWidth = 2.2;
      ac.beginPath();
      ac.moveTo(flX + flW * 0.08, flY + flH * 0.88);
      ac.quadraticCurveTo(flX + flW * 0.52, flY + flH * 0.98, flX + flW * 0.95, flY + flH * 0.78);
      ac.stroke();
      ac.restore();

      // 4) MAXIMAL FEATHERED AIRBRUSH VIEWER PORTRAIT (fills maximal height of the painted bus body!)
      const pW = Math.round(flW * 0.46); // Huge maximal portrait width across left-center bus flank
      const pH = Math.round(flH * 1.14); // Maximized to full side-body height!
      if (portraitFeatherCanvas.width !== pW || portraitFeatherCanvas.height !== pH) {
        portraitFeatherCanvas.width = pW;
        portraitFeatherCanvas.height = pH;
      }
      const pc = portraitFeatherCtx;
      pc.clearRect(0, 0, pW, pH);

      // Draw viewer photo filling maximal portrait area
      pc.save();
      pc.fillStyle = '#0f293a';
      pc.fillRect(0, 0, pW, pH);
      drawImageCover(pc, job.avatarImg, 0, 0, pW, pH);

      // Subtle artistic painted-airbrush saturation/warmth glaze over portrait
      const paintGlaze = pc.createLinearGradient(0, 0, pW, pH);
      paintGlaze.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
      paintGlaze.addColorStop(0.5, 'rgba(255, 255, 255, 0.04)');
      paintGlaze.addColorStop(1, 'rgba(250, 204, 21, 0.18)');
      pc.fillStyle = paintGlaze;
      pc.fillRect(0, 0, pW, pH);

      // Soft radial-elliptical AIRBRUSH FEATHER MASK (edges dissolve like real spray-gun mist — ZERO hard sticker edges!)
      pc.globalCompositeOperation = 'destination-in';
      pc.save();
      pc.translate(pW * 0.5, pH * 0.48);
      pc.scale(1.0, pH / Math.max(1, pW));
      const featherR = pW * 0.50;
      const fMask = pc.createRadialGradient(0, 0, featherR * 0.34, 0, 0, featherR);
      fMask.addColorStop(0.00, 'rgba(0, 0, 0, 1.00)');
      fMask.addColorStop(0.56, 'rgba(0, 0, 0, 0.96)');
      fMask.addColorStop(0.75, 'rgba(0, 0, 0, 0.68)');
      fMask.addColorStop(0.89, 'rgba(0, 0, 0, 0.22)');
      fMask.addColorStop(1.00, 'rgba(0, 0, 0, 0.00)');
      pc.fillStyle = fMask;
      pc.fillRect(-pW, -pW, pW * 2, pW * 2);
      pc.restore();
      pc.restore();

      // Composite feathered airbrush portrait onto bus side flank (spanning left-center between front wheel & mid-body)
      const portX = flX + flW * 0.03;
      const portY = flY - flH * 0.06;
      ac.save();
      ac.globalAlpha = 0.94;
      ac.drawImage(portraitFeatherCanvas, portX, portY, pW, pH);
      ac.restore();

      // Soft painted airbrush aura wisps & star sparkles around portrait edge
      ac.save();
      ac.strokeStyle = 'rgba(253, 224, 71, 0.42)';
      ac.lineWidth = 2.0;
      ac.beginPath();
      ac.arc(portX + pW * 0.5, portY + pH * 0.48, Math.min(pW, pH) * 0.43, -2.5, -0.3);
      ac.stroke();
      ac.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ac.beginPath();
      ac.arc(portX + pW * 0.5, portY + pH * 0.48, Math.min(pW, pH) * 0.45, 0.4, 2.3);
      ac.stroke();
      // Subtle painted airbrush star-glints
      const starPts = [
        [portX + pW * 0.14, flY + flH * 0.18, 5.5],
        [portX + pW * 0.86, flY + flH * 0.22, 6.2],
        [flX + flW * 0.92, flY + flH * 0.16, 5.0],
        [flX + flW * 0.52, flY + flH * 0.84, 4.8]
      ];
      ac.fillStyle = 'rgba(255, 251, 235, 0.80)';
      for (const [sx, sy, ss] of starPts) {
        ac.beginPath();
        ac.moveTo(sx, sy - ss);
        ac.lineTo(sx + ss * 0.22, sy - ss * 0.22);
        ac.lineTo(sx + ss, sy);
        ac.lineTo(sx + ss * 0.22, sy + ss * 0.22);
        ac.lineTo(sx, sy + ss);
        ac.lineTo(sx - ss * 0.22, sy + ss * 0.22);
        ac.lineTo(sx - ss, sy);
        ac.lineTo(sx - ss * 0.22, sy - ss * 0.22);
        ac.closePath();
        ac.fill();
      }
      ac.restore();

      // 5) RIGHT HALF: STYLISH AIRBRUSH KATA-KATA + PAINTED @USERNAME SIGNATURE
      const textAreaX = portX + pW * 0.84;
      const textAreaW = (flX + flW) - textAreaX - 10;
      const textCenterX = textAreaX + textAreaW * 0.5;
      const textCenterY = flY + flH * 0.47;

      const fontSpec = getQuoteFontSpec(job.fontId || (settings.quoteFont === 'random' ? 'lobster' : settings.quoteFont));
      const rawLines = String(job.quote || DEFAULT_QUOTES[0]).split('\n').slice(0, 3);
      const lines = rawLines.map(l => formatQuoteLineForFont(l, fontSpec.caseStyle));
      const rawBaseSize = Math.min(23, Math.max(14, flH * 0.235));
      const baseFontSize = rawBaseSize * (fontSpec.scale || 1.0);
      const lineHeight = baseFontSize * (fontSpec.caseStyle === 'title' ? 1.18 : 1.14);
      const startY = textCenterY - ((lines.length - 1) * lineHeight) * 0.5;

      // Painted airbrush top gift tag
      ac.save();
      ac.font = '900 8.2px "Segoe UI", Arial, sans-serif';
      ac.textAlign = 'center';
      ac.textBaseline = 'middle';
      ac.lineWidth = 2.6;
      ac.strokeStyle = 'rgba(4, 18, 28, 0.85)';
      const topLbl = `★ AIRBRUSH VIP • ${job.giftName.toUpperCase().slice(0, 12)} x${job.repeatCount} ★`;
      ac.strokeText(topLbl, textCenterX, flY + 12);
      ac.fillStyle = '#7dd3fc';
      ac.fillText(topLbl, textCenterX, flY + 12);

      lines.forEach((line, idx) => {
        if (!line) return;
        const ly = startY + idx * lineHeight;
        let fs = baseFontSize;
        ac.font = `${fontSpec.weight} ${fs}px ${fontSpec.family}`;
        while (ac.measureText(line).width > textAreaW - 4 && fs > 10) {
          fs -= 1;
          ac.font = `${fontSpec.weight} ${fs}px ${fontSpec.family}`;
        }
        ac.save();
        ac.lineJoin = 'round';
        ac.miterLimit = 2;
        ac.shadowColor = fontSpec.glow || 'rgba(250, 204, 21, 0.55)';
        ac.shadowBlur = 10;
        ac.lineWidth = Math.max(3.6, fs * (fontSpec.strokeRatio || 0.19));
        ac.strokeStyle = '#07111c';
        ac.strokeText(line, textCenterX + 1.8, ly + 2.2);
        ac.shadowBlur = 0;
        ac.strokeText(line, textCenterX, ly);
        ac.lineWidth = Math.max(1.2, fs * 0.055);
        ac.strokeStyle = 'rgba(255, 255, 255, 0.44)';
        ac.strokeText(line, textCenterX, ly - 0.5);
        const pal = (idx % 2 === 0) ? fontSpec.grad1 : fontSpec.grad2;
        const txtGrad = ac.createLinearGradient(0, ly - fs * 0.62, 0, ly + fs * 0.62);
        txtGrad.addColorStop(0, pal[0]);
        txtGrad.addColorStop(0.52, pal[1]);
        txtGrad.addColorStop(1, pal[2]);
        ac.fillStyle = txtGrad;
        ac.fillText(line, textCenterX, ly);
        ac.restore();
      });

      // Painted metallic @username signature smoothly integrated at bottom of airbrush mural
      const sigTxt = `@${job.name.slice(0, 16)}` + (job.hasCustomChatText ? '  •  💬 CHAT VIP' : '');
      ac.font = '900 9.5px "Segoe UI", Arial, sans-serif';
      ac.lineWidth = 3;
      ac.strokeStyle = 'rgba(4, 15, 24, 0.9)';
      ac.strokeText(sigTxt, textCenterX, flY + flH - 11);
      ac.fillStyle = '#fef08a';
      ac.fillText(sigTxt, textCenterX, flY + flH - 11);
      ac.restore();

      // 6) SHEET-METAL INTEGRATION PASS (drawn OVER the airbrush painting so it truly looks painted on the bus!)
      // a) Subtle vertical luggage compartment door seams matching real bus_basuri.png hatches
      const seamXs = [0.314, 0.425, 0.536, 0.665, 0.795];
      ac.save();
      for (const rx of seamXs) {
        const sx = drawW * rx;
        ac.strokeStyle = 'rgba(4, 18, 22, 0.34)';
        ac.lineWidth = 1.2;
        ac.beginPath();
        ac.moveTo(sx, flY + flH * 0.42);
        ac.lineTo(sx, flY + flH);
        ac.stroke();
        ac.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ac.lineWidth = 0.8;
        ac.beginPath();
        ac.moveTo(sx + 1.2, flY + flH * 0.42);
        ac.lineTo(sx + 1.2, flY + flH);
        ac.stroke();
      }
      // Subtle horizontal luggage beltline crease
      const beltY = flY + flH * 0.42;
      ac.strokeStyle = 'rgba(4, 24, 26, 0.28)';
      ac.lineWidth = 1.1;
      ac.beginPath();
      ac.moveTo(flX, beltY);
      ac.lineTo(flX + flW, beltY);
      ac.stroke();

      // b) Glossy automotive clear-coat overhead light reflection curving along upper painted flank!
      const glossGrad = ac.createLinearGradient(0, flY, 0, flY + flH * 0.46);
      glossGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.20)');
      glossGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.08)');
      glossGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      ac.fillStyle = glossGrad;
      ac.fillRect(flX, flY, flW, flH * 0.46);

      // c) Subtle bottom rocker panel ambient curvature shadow
      const botShade = ac.createLinearGradient(0, flY + flH * 0.72, 0, flY + flH);
      botShade.addColorStop(0, 'rgba(0, 0, 0, 0)');
      botShade.addColorStop(1, 'rgba(2, 12, 18, 0.34)');
      ac.fillStyle = botShade;
      ac.fillRect(flX, flY + flH * 0.72, flW, flH * 0.28);
      ac.restore();

      // 7) Cut out both rubber wheel arches cleanly so airbrush paint NEVER overlaps tires/rims!
      ac.globalCompositeOperation = 'destination-out';
      ac.fillStyle = '#000000';
      for (const wh of v.spec.wheels) {
        const wx = drawW * wh.rx;
        const wy = drawH * wh.ry;
        const wr = drawH * (wh.r + 0.055);
        ac.beginPath();
        ac.arc(wx, wy, wr, 0, Math.PI * 2);
        ac.fill();
      }

      // 8) Feather outer airbrush perimeter softly so zero hard cutout line exists on the bus metal
      ac.globalCompositeOperation = 'destination-in';
      const horizFade = ac.createLinearGradient(flX, 0, flX + flW, 0);
      horizFade.addColorStop(0.00, 'rgba(0,0,0,0)');
      horizFade.addColorStop(0.06, 'rgba(0,0,0,0.94)');
      horizFade.addColorStop(0.94, 'rgba(0,0,0,0.94)');
      horizFade.addColorStop(1.00, 'rgba(0,0,0,0)');
      ac.fillStyle = horizFade;
      ac.fillRect(flX - 10, flY - 10, flW + 20, flH + 20);
      ac.restore();

      // Draw completed seamless airbrush mural directly onto the bus body!
      ctx.drawImage(airbrushCanvas, v.x, v.y, drawW, drawH);
    }

    // Shared helper: render viewer photo with authentic spray-gun feathered airbrush edges (ZERO hard sticker border!)
    function buildFeatheredAirbrushPortrait(img, pW, pH, isCircle = false) {
      const w = Math.max(16, Math.round(pW));
      const h = Math.max(16, Math.round(pH));
      if (portraitFeatherCanvas.width !== w || portraitFeatherCanvas.height !== h) {
        portraitFeatherCanvas.width = w;
        portraitFeatherCanvas.height = h;
      }
      const pc = portraitFeatherCtx;
      pc.clearRect(0, 0, w, h);
      pc.save();
      pc.fillStyle = '#0f293a';
      pc.fillRect(0, 0, w, h);
      drawImageCover(pc, img, 0, 0, w, h);

      // Subtle painted airbrush warmth/cyan glaze over portrait so it blends into vehicle lacquer
      const paintGlaze = pc.createLinearGradient(0, 0, w, h);
      paintGlaze.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
      paintGlaze.addColorStop(0.5, 'rgba(255, 255, 255, 0.03)');
      paintGlaze.addColorStop(1, 'rgba(250, 204, 21, 0.18)');
      pc.fillStyle = paintGlaze;
      pc.fillRect(0, 0, w, h);

      // Spray-gun radial/elliptical feather mask (edges dissolve into mist!)
      pc.globalCompositeOperation = 'destination-in';
      pc.save();
      pc.translate(w * 0.5, h * (isCircle ? 0.50 : 0.48));
      pc.scale(1.0, h / Math.max(1, w));
      const featherR = w * 0.50;
      const fMask = pc.createRadialGradient(0, 0, featherR * (isCircle ? 0.46 : 0.34), 0, 0, featherR);
      fMask.addColorStop(0.00, 'rgba(0, 0, 0, 1.00)');
      fMask.addColorStop(isCircle ? 0.62 : 0.56, 'rgba(0, 0, 0, 0.96)');
      fMask.addColorStop(isCircle ? 0.80 : 0.75, 'rgba(0, 0, 0, 0.66)');
      fMask.addColorStop(0.91, 'rgba(0, 0, 0, 0.20)');
      fMask.addColorStop(1.00, 'rgba(0, 0, 0, 0.00)');
      pc.fillStyle = fMask;
      pc.fillRect(-w, -w, w * 2, w * 2);
      pc.restore();
      pc.restore();
      return portraitFeatherCanvas;
    }

    // Exact Truk Bak Kayu perspective geometry (measured from truck_bak.png 960x433)
    const TRUCK_BAK_X0 = 0.409;
    const TRUCK_BAK_X1 = 0.991;
    const TRUCK_BAK_BAYS = [
      [0.422, 0.504],
      [0.520, 0.602],
      [0.618, 0.699],
      [0.715, 0.818],
      [0.834, 0.871],
      [0.888, 0.928],
      [0.944, 0.978]
    ];
    const TRUCK_BAK_STAKES = [0.415, 0.512, 0.610, 0.707, 0.826, 0.880, 0.935, 0.985];

    function truckBakYAt(rx, yFront, yRear) {
      const t = clamp((rx - TRUCK_BAK_X0) / (TRUCK_BAK_X1 - TRUCK_BAK_X0), 0, 1);
      return yFront + (yRear - yFront) * t;
    }

    function clipTruckBakFullPath(ac, drawW, drawH) {
      // Full wooden cargo bed contour from bottom plank ALL THE WAY UP to top wooden rail (batas bak atas)!
      ac.beginPath();
      ac.moveTo(drawW * TRUCK_BAK_X0, drawH * 0.025);
      ac.lineTo(drawW * TRUCK_BAK_X1, drawH * 0.066);
      ac.lineTo(drawW * TRUCK_BAK_X1, drawH * 0.629);
      ac.lineTo(drawW * TRUCK_BAK_X0, drawH * 0.629);
      ac.closePath();
      ac.clip();
    }

    function applyTruckBakWoodAndSlatCutouts(ac, drawW, drawH) {
      // 1) Realistic wooden plank horizontal seams + vertical metal/wood stake shading + chrome guard bar sheen
      ac.save();
      clipTruckBakFullPath(ac, drawW, drawH);
      const plankYs = [0.338, 0.420, 0.502, 0.574];
      for (const py of plankYs) {
        ac.strokeStyle = 'rgba(8, 16, 28, 0.30)';
        ac.lineWidth = 1.1;
        ac.beginPath();
        ac.moveTo(drawW * TRUCK_BAK_X0, drawH * py);
        ac.lineTo(drawW * TRUCK_BAK_X1, drawH * (py + 0.008));
        ac.stroke();
        ac.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ac.lineWidth = 0.7;
        ac.beginPath();
        ac.moveTo(drawW * TRUCK_BAK_X0, drawH * py + 1.1);
        ac.lineTo(drawW * TRUCK_BAK_X1, drawH * (py + 0.008) + 1.1);
        ac.stroke();
      }

      // Vertical wooden/steel stakes relief shadows & edge glints running top-to-bottom across the airbrush art
      for (const sx of TRUCK_BAK_STAKES) {
        const x = drawW * sx;
        const yTop = drawH * truckBakYAt(sx, 0.025, 0.066);
        const yBot = drawH * 0.629;
        ac.strokeStyle = 'rgba(4, 12, 24, 0.36)';
        ac.lineWidth = 1.4;
        ac.beginPath();
        ac.moveTo(x - 2.2, yTop);
        ac.lineTo(x - 2.2, yBot);
        ac.stroke();
        ac.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ac.lineWidth = 1.0;
        ac.beginPath();
        ac.moveTo(x + 1.8, yTop);
        ac.lineTo(x + 1.8, yBot);
        ac.stroke();
      }

      // Subtle chrome horizontal guard rail reflection along mid-body
      const railY0 = drawH * 0.391;
      const railY1 = drawH * 0.402;
      ac.strokeStyle = 'rgba(226, 232, 240, 0.36)';
      ac.lineWidth = 2.0;
      ac.beginPath();
      ac.moveTo(drawW * TRUCK_BAK_X0, railY0);
      ac.lineTo(drawW * TRUCK_BAK_X1, railY1);
      ac.stroke();

      // Overhead clear-coat paint sheen across upper rails & top planks
      const gloss = ac.createLinearGradient(0, drawH * 0.025, 0, drawH * 0.44);
      gloss.addColorStop(0.0, 'rgba(255, 255, 255, 0.22)');
      gloss.addColorStop(0.45, 'rgba(255, 255, 255, 0.06)');
      gloss.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      ac.fillStyle = gloss;
      ac.fillRect(drawW * TRUCK_BAK_X0, drawH * 0.02, drawW * (TRUCK_BAK_X1 - TRUCK_BAK_X0), drawH * 0.42);
      ac.restore();

      // 2) CUT OUT ALL 14 OPEN SLAT WINDOWS ("lubang atas bak tetap bolong, di atas lubang ada lanjutan gambar airbrush!")
      ac.save();
      ac.globalCompositeOperation = 'destination-out';
      ac.fillStyle = '#000000';
      for (const [bx0, bx1] of TRUCK_BAK_BAYS) {
        const xL = drawW * bx0;
        const xR = drawW * bx1;

        // Upper Row 1 open slat gap (between top wooden rail & middle wooden rail)
        const g1TL = drawH * truckBakYAt(bx0, 0.080, 0.120);
        const g1TR = drawH * truckBakYAt(bx1, 0.080, 0.120);
        const g1BL = drawH * truckBakYAt(bx0, 0.111, 0.145);
        const g1BR = drawH * truckBakYAt(bx1, 0.111, 0.145);
        ac.beginPath();
        ac.moveTo(xL, g1TL);
        ac.lineTo(xR, g1TR);
        ac.lineTo(xR, g1BR);
        ac.lineTo(xL, g1BL);
        ac.closePath();
        ac.fill();

        // Upper Row 2 open slat gap (between middle wooden rail & solid wooden side wall)
        const g2TL = drawH * truckBakYAt(bx0, 0.149, 0.183);
        const g2TR = drawH * truckBakYAt(bx1, 0.149, 0.183);
        const g2BL = drawH * truckBakYAt(bx0, 0.254, 0.280);
        const g2BR = drawH * truckBakYAt(bx1, 0.254, 0.280);
        ac.beginPath();
        ac.moveTo(xL, g2TL);
        ac.lineTo(xR, g2TR);
        ac.lineTo(xR, g2BR);
        ac.lineTo(xL, g2BL);
        ac.closePath();
        ac.fill();
      }
      ac.restore();

      // 3) Clip strictly to exact truck_bak.png sprite alpha silhouette so zero paint leaks outside edges
      if (ASSET_READY.truck_bak && ASSETS.truck_bak.naturalWidth > 0) {
        ac.save();
        ac.globalCompositeOperation = 'destination-in';
        ac.drawImage(ASSETS.truck_bak, 0, 0, drawW, drawH);
        ac.restore();
      }
    }

    function drawAirbrushSparkles(ac, pts) {
      ac.save();
      ac.fillStyle = 'rgba(255, 251, 235, 0.82)';
      for (const [sx, sy, ss] of pts) {
        ac.beginPath();
        ac.moveTo(sx, sy - ss);
        ac.lineTo(sx + ss * 0.22, sy - ss * 0.22);
        ac.lineTo(sx + ss, sy);
        ac.lineTo(sx + ss * 0.22, sy + ss * 0.22);
        ac.lineTo(sx, sy + ss);
        ac.lineTo(sx - ss * 0.22, sy + ss * 0.22);
        ac.lineTo(sx - ss, sy);
        ac.lineTo(sx - ss * 0.22, sy - ss * 0.22);
        ac.closePath();
        ac.fill();
      }
      ac.restore();
    }

    function drawAirbrushKataKataBlock(ac, job, textCenterX, textCenterY, textAreaW, topTagY, botSigY, maxFontSize) {
      const fontSpec = getQuoteFontSpec(job.fontId || (settings.quoteFont === 'random' ? 'lobster' : settings.quoteFont));
      const rawLines = String(job.quote || DEFAULT_QUOTES[0]).split('\n').slice(0, 3);
      const lines = rawLines.map(l => formatQuoteLineForFont(l, fontSpec.caseStyle));
      const baseFontSize = maxFontSize * (fontSpec.scale || 1.0);
      const lineHeight = baseFontSize * (fontSpec.caseStyle === 'title' ? 1.18 : 1.14);
      const startY = textCenterY - ((lines.length - 1) * lineHeight) * 0.5;

      ac.save();
      ac.font = '900 7.6px "Segoe UI", Arial, sans-serif';
      ac.textAlign = 'center';
      ac.textBaseline = 'middle';
      ac.lineWidth = 2.5;
      ac.strokeStyle = 'rgba(4, 15, 24, 0.88)';
      const topLbl = `★ AIRBRUSH VIP • ${job.giftName.toUpperCase().slice(0, 11)} x${job.repeatCount} ★`;
      ac.strokeText(topLbl, textCenterX, topTagY);
      ac.fillStyle = '#7dd3fc';
      ac.fillText(topLbl, textCenterX, topTagY);

      lines.forEach((line, idx) => {
        if (!line) return;
        const ly = startY + idx * lineHeight;
        let fs = baseFontSize;
        ac.font = `${fontSpec.weight} ${fs}px ${fontSpec.family}`;
        while (ac.measureText(line).width > textAreaW - 4 && fs > 9.5) {
          fs -= 1;
          ac.font = `${fontSpec.weight} ${fs}px ${fontSpec.family}`;
        }
        ac.save();
        ac.lineJoin = 'round';
        ac.miterLimit = 2;
        ac.shadowColor = fontSpec.glow || 'rgba(250, 204, 21, 0.55)';
        ac.shadowBlur = 9;
        ac.lineWidth = Math.max(3.4, fs * (fontSpec.strokeRatio || 0.19));
        ac.strokeStyle = '#07111c';
        ac.strokeText(line, textCenterX + 1.6, ly + 2.0);
        ac.shadowBlur = 0;
        ac.strokeText(line, textCenterX, ly);
        ac.lineWidth = Math.max(1.1, fs * 0.055);
        ac.strokeStyle = 'rgba(255, 255, 255, 0.44)';
        ac.strokeText(line, textCenterX, ly - 0.5);
        const pal = (idx % 2 === 0) ? fontSpec.grad1 : fontSpec.grad2;
        const txtGrad = ac.createLinearGradient(0, ly - fs * 0.62, 0, ly + fs * 0.62);
        txtGrad.addColorStop(0, pal[0]);
        txtGrad.addColorStop(0.52, pal[1]);
        txtGrad.addColorStop(1, pal[2]);
        ac.fillStyle = txtGrad;
        ac.fillText(line, textCenterX, ly);
        ac.restore();
      });

      const sigTxt = `@${job.name.slice(0, 15)}` + (job.hasCustomChatText ? ' • 💬 VIP' : '');
      ac.font = '900 8.8px "Segoe UI", Arial, sans-serif';
      ac.lineWidth = 2.8;
      ac.strokeStyle = 'rgba(4, 15, 24, 0.92)';
      ac.strokeText(sigTxt, textCenterX, botSigY);
      ac.fillStyle = '#fef08a';
      ac.fillText(sigTxt, textCenterX, botSigY);
      ac.restore();
    }

    // Full-Height Truk Bak Kayu Airbrush Mural (reaches ALL THE WAY to batas bak atas, open slat holes stay hollow!)
    function drawTruckBakAirbrushArtwork(v, job) {
      const { drawW, drawH } = v.spec;
      if (airbrushCanvas.width !== drawW || airbrushCanvas.height !== drawH) {
        airbrushCanvas.width = drawW;
        airbrushCanvas.height = drawH;
      }
      const ac = airbrushCtx;
      ac.clearRect(0, 0, drawW, drawH);

      const flX = drawW * TRUCK_BAK_X0;
      const flY = drawH * 0.025;
      const flW = drawW * (TRUCK_BAK_X1 - TRUCK_BAK_X0);
      const flH = drawH * (0.629 - 0.025);

      ac.save();
      clipTruckBakFullPath(ac, drawW, drawH);

      // 1) Translucent Pantura airbrush paint base blended right over the blue & yellow wooden bak
      const baseAir = ac.createLinearGradient(flX, flY, flX + flW, flY + flH);
      baseAir.addColorStop(0.00, 'rgba(9, 26, 62, 0.78)');
      baseAir.addColorStop(0.45, 'rgba(18, 62, 146, 0.68)');
      baseAir.addColorStop(0.82, 'rgba(76, 29, 149, 0.74)');
      baseAir.addColorStop(1.00, 'rgba(15, 23, 42, 0.80)');
      ac.fillStyle = baseAir;
      ac.fillRect(flX - 4, flY - 4, flW + 8, flH + 8);

      // 2) Sweeping Pantura Airbrush Ribbons & Glow Mist (spanning full height onto the upper rails too!)
      const sw1 = ac.createLinearGradient(flX, flY + flH, flX + flW, flY);
      sw1.addColorStop(0, 'rgba(250, 204, 21, 0.06)');
      sw1.addColorStop(0.38, 'rgba(250, 204, 21, 0.36)');
      sw1.addColorStop(0.75, 'rgba(249, 115, 22, 0.30)');
      sw1.addColorStop(1, 'rgba(236, 72, 153, 0.16)');
      ac.fillStyle = sw1;
      ac.beginPath();
      ac.moveTo(flX, flY + flH * 0.90);
      ac.bezierCurveTo(flX + flW * 0.30, flY + flH * 0.14, flX + flW * 0.62, flY + flH * 0.74, flX + flW, flY + flH * 0.05);
      ac.lineTo(flX + flW, flY + flH * 0.34);
      ac.bezierCurveTo(flX + flW * 0.66, flY + flH * 0.95, flX + flW * 0.34, flY + flH * 0.44, flX, flY + flH);
      ac.closePath();
      ac.fill();

      const mistL = ac.createRadialGradient(flX + flW * 0.25, flY + flH * 0.48, 8, flX + flW * 0.25, flY + flH * 0.48, flH * 0.76);
      mistL.addColorStop(0, 'rgba(56, 189, 248, 0.48)');
      mistL.addColorStop(0.6, 'rgba(59, 130, 246, 0.22)');
      mistL.addColorStop(1, 'rgba(59, 130, 246, 0)');
      ac.fillStyle = mistL;
      ac.fillRect(flX, flY, flW, flH);

      const mistR = ac.createRadialGradient(flX + flW * 0.76, flY + flH * 0.62, 8, flX + flW * 0.76, flY + flH * 0.62, flH * 0.68);
      mistR.addColorStop(0, 'rgba(236, 72, 153, 0.36)');
      mistR.addColorStop(0.6, 'rgba(250, 204, 21, 0.18)');
      mistR.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ac.fillStyle = mistR;
      ac.fillRect(flX, flY, flW, flH);

      // 3) MAXIMAL FULL-HEIGHT FEATHERED AIRBRUSH VIEWER PORTRAIT (spans bottom plank ALL THE WAY UP to batas bak atas!)
      const pW = Math.round(flW * 0.50);
      const pH = Math.round(flH * 1.06); // Full height right onto the top wooden rail!
      const portCanvas = buildFeatheredAirbrushPortrait(job.avatarImg, pW, pH, false);
      const portX = flX + flW * 0.01;
      const portY = flY - flH * 0.02;
      ac.save();
      ac.globalAlpha = 0.96;
      ac.drawImage(portCanvas, portX, portY, pW, pH);
      ac.restore();

      // Airbrush speed-swoosh accent arcs & glints
      ac.strokeStyle = 'rgba(253, 224, 71, 0.48)';
      ac.lineWidth = 2.0;
      ac.beginPath();
      ac.arc(portX + pW * 0.5, portY + pH * 0.52, Math.min(pW, pH) * 0.44, -2.4, -0.35);
      ac.stroke();
      ac.strokeStyle = 'rgba(56, 189, 248, 0.48)';
      ac.beginPath();
      ac.arc(portX + pW * 0.5, portY + pH * 0.52, Math.min(pW, pH) * 0.46, 0.35, 2.25);
      ac.stroke();

      drawAirbrushSparkles(ac, [
        [portX + pW * 0.15, flY + flH * 0.10, 4.8],
        [portX + pW * 0.85, flY + flH * 0.14, 5.4],
        [flX + flW * 0.92, flY + flH * 0.46, 4.8],
        [flX + flW * 0.52, flY + flH * 0.88, 4.5]
      ]);

      // 4) Right Half: Stylish Airbrush Kata-Kata positioned cleanly on the solid wooden wall below upper slats
      const textAreaX = portX + pW * 0.86;
      const textAreaW = (flX + flW) - textAreaX - 6;
      const textCenterX = textAreaX + textAreaW * 0.5;
      const solidTopY = drawH * 0.282;
      const solidBotY = drawH * 0.622;
      const textCenterY = (solidTopY + solidBotY) * 0.51;
      drawAirbrushKataKataBlock(ac, job, textCenterX, textCenterY, textAreaW, solidTopY + 7, solidBotY - 8, 17);

      ac.restore();

      // 5) Wood plank seams, stake shadows, chrome rail gloss & EXACT hollow slat cutouts (lubang tetap bolong!)
      applyTruckBakWoodAndSlatCutouts(ac, drawW, drawH);

      ctx.drawImage(airbrushCanvas, v.x, v.y, drawW, drawH);
    }

    // Seamless Truk Box Canter Airbrush Mural (painted organically onto the white aluminum box — NO hard sticker frame!)
    function drawTruckBoxAirbrushArtwork(v, job) {
      const { drawW, drawH } = v.spec;
      if (airbrushCanvas.width !== drawW || airbrushCanvas.height !== drawH) {
        airbrushCanvas.width = drawW;
        airbrushCanvas.height = drawH;
      }
      const ac = airbrushCtx;
      ac.clearRect(0, 0, drawW, drawH);

      const flX = drawW * 0.340;
      const flY = drawH * 0.044;
      const flW = drawW * 0.630;
      const flH = drawH * 0.624;

      ac.save();
      drawRoundRectPath(ac, flX, flY, flW, flH, 5);
      ac.clip();

      // 1) Rich translucent Pantura airbrush paint base fading softly near aluminum box moldings
      const baseAir = ac.createLinearGradient(flX, flY, flX + flW, flY + flH);
      baseAir.addColorStop(0.00, 'rgba(10, 22, 52, 0.86)');
      baseAir.addColorStop(0.45, 'rgba(24, 68, 168, 0.78)');
      baseAir.addColorStop(0.82, 'rgba(88, 28, 135, 0.82)');
      baseAir.addColorStop(1.00, 'rgba(15, 23, 42, 0.88)');
      ac.fillStyle = baseAir;
      ac.fillRect(flX, flY, flW, flH);

      // 2) Sweeping Pantura Airbrush Ribbons & Paint Mist Flares
      const sw1 = ac.createLinearGradient(flX, flY + flH, flX + flW, flY);
      sw1.addColorStop(0, 'rgba(250, 204, 21, 0.05)');
      sw1.addColorStop(0.36, 'rgba(250, 204, 21, 0.35)');
      sw1.addColorStop(0.74, 'rgba(249, 115, 22, 0.28)');
      sw1.addColorStop(1, 'rgba(236, 72, 153, 0.14)');
      ac.fillStyle = sw1;
      ac.beginPath();
      ac.moveTo(flX, flY + flH * 0.88);
      ac.bezierCurveTo(flX + flW * 0.28, flY + flH * 0.16, flX + flW * 0.64, flY + flH * 0.74, flX + flW, flY + flH * 0.08);
      ac.lineTo(flX + flW, flY + flH * 0.36);
      ac.bezierCurveTo(flX + flW * 0.66, flY + flH * 0.94, flX + flW * 0.32, flY + flH * 0.44, flX, flY + flH);
      ac.closePath();
      ac.fill();

      const mist1 = ac.createRadialGradient(flX + flW * 0.26, flY + flH * 0.48, 8, flX + flW * 0.26, flY + flH * 0.48, flH * 0.78);
      mist1.addColorStop(0, 'rgba(56, 189, 248, 0.48)');
      mist1.addColorStop(0.55, 'rgba(37, 99, 235, 0.22)');
      mist1.addColorStop(1, 'rgba(37, 99, 235, 0)');
      ac.fillStyle = mist1;
      ac.fillRect(flX, flY, flW, flH);

      const mist2 = ac.createRadialGradient(flX + flW * 0.74, flY + flH * 0.50, 10, flX + flW * 0.74, flY + flH * 0.50, flH * 0.78);
      mist2.addColorStop(0, 'rgba(236, 72, 153, 0.34)');
      mist2.addColorStop(0.55, 'rgba(250, 204, 21, 0.18)');
      mist2.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ac.fillStyle = mist2;
      ac.fillRect(flX, flY, flW, flH);

      // 3) MAXIMAL FEATHERED AIRBRUSH VIEWER PORTRAIT
      const pW = Math.round(flW * 0.50);
      const pH = Math.round(flH * 1.04);
      const portCanvas = buildFeatheredAirbrushPortrait(job.avatarImg, pW, pH, false);
      const portX = flX + flW * 0.02;
      const portY = flY - flH * 0.02;
      ac.save();
      ac.globalAlpha = 0.96;
      ac.drawImage(portCanvas, portX, portY, pW, pH);
      ac.restore();

      ac.strokeStyle = 'rgba(253, 224, 71, 0.44)';
      ac.lineWidth = 2.0;
      ac.beginPath();
      ac.arc(portX + pW * 0.5, portY + pH * 0.49, Math.min(pW, pH) * 0.43, -2.5, -0.35);
      ac.stroke();
      ac.strokeStyle = 'rgba(56, 189, 248, 0.46)';
      ac.beginPath();
      ac.arc(portX + pW * 0.5, portY + pH * 0.49, Math.min(pW, pH) * 0.45, 0.4, 2.3);
      ac.stroke();

      drawAirbrushSparkles(ac, [
        [portX + pW * 0.14, flY + flH * 0.16, 5.2],
        [portX + pW * 0.86, flY + flH * 0.20, 5.8],
        [flX + flW * 0.92, flY + flH * 0.16, 4.8],
        [flX + flW * 0.54, flY + flH * 0.86, 4.6]
      ]);

      // 4) Right Half: Stylish Airbrush Kata-Kata + @username signature
      const textAreaX = portX + pW * 0.84;
      const textAreaW = (flX + flW) - textAreaX - 8;
      const textCenterX = textAreaX + textAreaW * 0.5;
      drawAirbrushKataKataBlock(ac, job, textCenterX, flY + flH * 0.50, textAreaW, flY + 13, flY + flH - 12, 22);

      // 5) Aluminum Box Panel Ribs & Automotive Clear-Coat Reflection drawn OVER the airbrush paint
      for (let i = 1; i <= 3; i++) {
        const sx = flX + (flW * i) / 4;
        ac.strokeStyle = 'rgba(4, 14, 24, 0.22)';
        ac.lineWidth = 1.0;
        ac.beginPath();
        ac.moveTo(sx, flY);
        ac.lineTo(sx, flY + flH);
        ac.stroke();
        ac.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ac.lineWidth = 0.8;
        ac.beginPath();
        ac.moveTo(sx + 1.1, flY);
        ac.lineTo(sx + 1.1, flY + flH);
        ac.stroke();
      }
      const gloss = ac.createLinearGradient(0, flY, 0, flY + flH * 0.44);
      gloss.addColorStop(0.0, 'rgba(255, 255, 255, 0.20)');
      gloss.addColorStop(0.45, 'rgba(255, 255, 255, 0.06)');
      gloss.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      ac.fillStyle = gloss;
      ac.fillRect(flX, flY, flW, flH * 0.44);

      // Soft outer spray fade so edges dissolve smoothly into the metallic box frame
      ac.globalCompositeOperation = 'destination-in';
      const hFade = ac.createLinearGradient(flX, 0, flX + flW, 0);
      hFade.addColorStop(0.00, 'rgba(0,0,0,0.0)');
      hFade.addColorStop(0.04, 'rgba(0,0,0,0.96)');
      hFade.addColorStop(0.96, 'rgba(0,0,0,0.96)');
      hFade.addColorStop(1.00, 'rgba(0,0,0,0.0)');
      ac.fillStyle = hFade;
      ac.fillRect(flX, flY, flW, flH);
      ac.restore();

      ctx.drawImage(airbrushCanvas, v.x, v.y, drawW, drawH);
    }

    // Airbrush-Style Circular Slots Artwork (3-slot Truck / 4-slot Bus — unified Pantura Airbrush aesthetic!)
    function drawAirbrushLikeSlotsArtwork(v, timeSec) {
      const { drawW, drawH } = v.spec;
      if (airbrushCanvas.width !== drawW || airbrushCanvas.height !== drawH) {
        airbrushCanvas.width = drawW;
        airbrushCanvas.height = drawH;
      }
      const ac = airbrushCtx;
      ac.clearRect(0, 0, drawW, drawH);

      const isBus = (v.type === 'bus');
      const isBak = (v.type === 'truck_bak');
      const p = v.spec.panel;
      const flX = drawW * p.x;
      const flY = drawH * p.y;
      const flW = drawW * p.w;
      const flH = drawH * p.h;

      ac.save();
      if (isBak) {
        clipTruckBakFullPath(ac, drawW, drawH);
      } else if (isBus) {
        const bY = drawH * 0.372;
        const bH = drawH * 0.495;
        ac.beginPath();
        ac.moveTo(drawW * 0.184, bY);
        ac.lineTo(drawW * 0.875, bY);
        ac.quadraticCurveTo(drawW * 0.892, bY + bH * 0.12, drawW * 0.888, bY + bH * 0.88);
        ac.lineTo(drawW * 0.872, bY + bH);
        ac.lineTo(drawW * 0.138, bY + bH);
        ac.quadraticCurveTo(drawW * 0.150, bY + bH * 0.42, drawW * 0.184, bY);
        ac.closePath();
        ac.clip();
      } else {
        drawRoundRectPath(ac, flX, flY, flW, flH, 5);
        ac.clip();
      }

      // Translucent Pantura airbrush paint wash & sweeping ribbons blended directly onto vehicle paint
      const bgAir = ac.createLinearGradient(flX, flY, flX + flW, flY + flH);
      if (isBus) {
        bgAir.addColorStop(0.0, 'rgba(6, 46, 58, 0.54)');
        bgAir.addColorStop(0.5, 'rgba(13, 84, 96, 0.44)');
        bgAir.addColorStop(1.0, 'rgba(6, 36, 48, 0.56)');
      } else if (isBak) {
        bgAir.addColorStop(0.0, 'rgba(10, 30, 74, 0.62)');
        bgAir.addColorStop(0.5, 'rgba(24, 72, 162, 0.50)');
        bgAir.addColorStop(1.0, 'rgba(46, 16, 101, 0.62)');
      } else {
        bgAir.addColorStop(0.0, 'rgba(15, 23, 42, 0.72)');
        bgAir.addColorStop(0.5, 'rgba(30, 64, 175, 0.58)');
        bgAir.addColorStop(1.0, 'rgba(76, 29, 149, 0.70)');
      }
      ac.fillStyle = bgAir;
      ac.fillRect(flX - 10, flY - 10, flW + 20, flH + 20);

      // Sweeping golden-cyan airbrush speed ribbon behind the portraits
      const ribGrad = ac.createLinearGradient(flX, flY + flH, flX + flW, flY);
      ribGrad.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
      ribGrad.addColorStop(0.42, 'rgba(250, 204, 21, 0.26)');
      ribGrad.addColorStop(0.80, 'rgba(236, 72, 153, 0.22)');
      ribGrad.addColorStop(1, 'rgba(56, 189, 248, 0.08)');
      ac.fillStyle = ribGrad;
      ac.beginPath();
      ac.moveTo(flX, flY + flH * 0.84);
      ac.bezierCurveTo(flX + flW * 0.34, flY + flH * 0.20, flX + flW * 0.68, flY + flH * 0.76, flX + flW, flY + flH * 0.14);
      ac.lineTo(flX + flW, flY + flH * 0.40);
      ac.bezierCurveTo(flX + flW * 0.66, flY + flH * 0.96, flX + flW * 0.32, flY + flH * 0.48, flX, flY + flH);
      ac.closePath();
      ac.fill();

      const maxSlots = v.maxSlots || getVehicleMaxSlots(v.type);
      for (let i = 0; i < maxSlots; i++) {
        // Compute local slot rectangle relative to vehicle sprite (0..drawW, 0..drawH)
        const srW = getLikeSlotRect(v, i);
        const sr = { x: srW.x - v.x, y: srW.y - v.y, w: srW.w, h: srW.h };
        const slot = v.likeSlots[i];
        const labelH = 15;
        const availH = Math.max(26, sr.h - labelH - 2);
        // Maximized airbrush circular portrait diameter (on Truk Bak reaches all the way toward top rail!)
        const diam = isBak
          ? Math.min(sr.w * 1.06, availH * 1.02)
          : Math.min(sr.w * 1.02, availH * 1.04);
        const radius = diam * 0.5;
        const cx = sr.x + sr.w * 0.5;
        const cy = sr.y + availH * 0.5;

        if (slot) {
          const isLiked = !!slot.hasLike;
          const popScale = 1 + Math.max(0, slot.stampAnim) * 0.08;
          const auraR = radius * 1.24;

          // Soft airbrush paint mist halo behind portrait
          const halo = ac.createRadialGradient(cx, cy, radius * 0.25, cx, cy, auraR);
          halo.addColorStop(0, isLiked ? 'rgba(244, 63, 94, 0.58)' : 'rgba(56, 189, 248, 0.58)');
          halo.addColorStop(0.65, isLiked ? 'rgba(251, 146, 60, 0.24)' : 'rgba(250, 204, 21, 0.22)');
          halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ac.fillStyle = halo;
          ac.beginPath();
          ac.arc(cx, cy, auraR, 0, Math.PI * 2);
          ac.fill();

          // Feathered Airbrush Circular Portrait (zero hard white sticker ring!)
          const port = buildFeatheredAirbrushPortrait(slot.avatarImg, diam, diam, true);
          ac.save();
          ac.translate(cx, cy);
          ac.scale(popScale, popScale);
          ac.globalAlpha = 0.96;
          ac.drawImage(port, -radius, -radius, diam, diam);
          // Delicate painted airbrush energy arcs embracing portrait mist
          ac.strokeStyle = isLiked ? 'rgba(253, 164, 175, 0.65)' : 'rgba(125, 211, 252, 0.65)';
          ac.lineWidth = 1.6;
          ac.beginPath();
          ac.arc(0, 0, radius * 0.90, -2.4, -0.35);
          ac.stroke();
          ac.strokeStyle = 'rgba(253, 224, 71, 0.55)';
          ac.beginPath();
          ac.arc(0, 0, radius * 0.92, 0.45, 2.25);
          ac.stroke();
          ac.restore();

          // Painted airbrush @username signature directly underneath portrait
          const lbl = '@' + slot.name.slice(0, 10);
          const lblY = Math.min(flY + flH - 7, cy + radius * 0.92 + 6);
          ac.save();
          ac.font = '900 8.2px "Segoe UI", Arial, sans-serif';
          ac.textAlign = 'center';
          ac.textBaseline = 'middle';
          ac.lineWidth = 2.8;
          ac.strokeStyle = 'rgba(4, 12, 22, 0.92)';
          ac.strokeText(lbl, cx, lblY);
          ac.fillStyle = '#fef08a';
          ac.fillText(lbl, cx, lblY);
          ac.restore();

          // Corner airbrush badge (❤️ Heart for Like, glowing star for Join)
          const badgeX = cx + radius * 0.68;
          const badgeY = cy - radius * 0.68;
          const pulse = Math.max(0, slot.stampAnim) + Math.sin(timeSec * 6 + i) * 0.08;
          if (isLiked) {
            drawCornerHeartBadge(ac, badgeX, badgeY, 9.2, pulse);
          } else {
            drawAirbrushSparkles(ac, [[badgeX, badgeY, 7.2 * (1 + pulse * 0.14)]]);
          }
        } else {
          // Subtle spray-stencil placeholder ring while waiting for viewer
          ac.save();
          const pR = Math.max(10, radius * 0.72);
          ac.beginPath();
          ac.arc(cx, cy, pR, 0, Math.PI * 2);
          ac.fillStyle = 'rgba(8, 18, 32, 0.24)';
          ac.fill();
          ac.setLineDash([4, 3]);
          ac.lineWidth = 1.3;
          ac.strokeStyle = 'rgba(186, 230, 253, 0.48)';
          ac.stroke();
          ac.setLineDash([]);
          ac.fillStyle = 'rgba(240, 249, 255, 0.80)';
          ac.font = '900 8.5px "Segoe UI", Arial, sans-serif';
          ac.textAlign = 'center';
          ac.textBaseline = 'middle';
          ac.fillText(`${i + 1}/${maxSlots}`, cx, cy - 4);
          ac.font = '700 6.5px "Segoe UI", Arial, sans-serif';
          ac.fillText('AIRBRUSH', cx, cy + 7);
          ac.restore();
        }
      }

      // Glossy clear-coat highlight over slot portraits
      const gl = ac.createLinearGradient(0, flY, 0, flY + flH * 0.42);
      gl.addColorStop(0.0, 'rgba(255, 255, 255, 0.18)');
      gl.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      ac.fillStyle = gl;
      ac.fillRect(flX, flY, flW, flH * 0.42);

      if (isBus) {
        // Cut out wheel arches cleanly on Bus
        ac.globalCompositeOperation = 'destination-out';
        ac.fillStyle = '#000000';
        for (const wh of v.spec.wheels) {
          ac.beginPath();
          ac.arc(drawW * wh.rx, drawH * wh.ry, drawH * (wh.r + 0.055), 0, Math.PI * 2);
          ac.fill();
        }
      }

      if (!isBak) {
        ac.globalCompositeOperation = 'destination-in';
        const hFade = ac.createLinearGradient(flX, 0, flX + flW, 0);
        hFade.addColorStop(0.00, 'rgba(0,0,0,0)');
        hFade.addColorStop(0.05, 'rgba(0,0,0,0.95)');
        hFade.addColorStop(0.95, 'rgba(0,0,0,0.95)');
        hFade.addColorStop(1.00, 'rgba(0,0,0,0)');
        ac.fillStyle = hFade;
        ac.fillRect(flX - 10, flY - 10, flW + 20, flH + 20);
      }
      ac.restore();

      if (isBak) {
        applyTruckBakWoodAndSlatCutouts(ac, drawW, drawH);
      }

      ctx.drawImage(airbrushCanvas, v.x, v.y, drawW, drawH);
    }

    // Floating circular viewer profile photo + @name badge directly ABOVE the Motorcycle + Rider
    function drawMotorViewerBadge(v, vy, timeSec) {
      if (!v || v.type !== 'motor') return;
      const mv = v.motorViewer;
      const cx = v.x + v.spec.drawW * 0.56;
      const headTopY = vy + 2;

      if (!mv) {
        // Subtle floating waiting pill above idle motorcycle
        if (v.phase !== 'washing') return;
        const pillW = 200;
        const pillH = 26;
        const px = clamp(cx - pillW * 0.5, 16, STAGE_W - pillW - 16);
        const py = Math.max(258, headTopY - 34);
        ctx.save();
        drawRoundRectPath(ctx, px, py, pillW, pillH, 13);
        ctx.fillStyle = 'rgba(7, 12, 24, 0.84)';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.font = '900 9px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🏍️ TUNGGU PENONTON MASUK...', px + pillW * 0.5, py + pillH * 0.5);
        ctx.restore();
        return;
      }

      const floatBob = Math.sin(timeSec * 4.2) * 2.0;
      const pop = 1 + Math.max(0, mv.stampAnim || 0) * 0.14;
      const avR = 20.5;
      const avY = Math.max(286, headTopY - 46) + floatBob;
      const clampedCx = clamp(cx, 50, STAGE_W - 50);

      ctx.save();
      // Subtle downward connector triangle pointing to the rider
      const namePillY = avY + avR + 3.5;
      const namePillH = 18;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.9)';
      ctx.beginPath();
      ctx.moveTo(clampedCx - 5.5, namePillY + namePillH - 1);
      ctx.lineTo(clampedCx + 5.5, namePillY + namePillH - 1);
      ctx.lineTo(clampedCx, namePillY + namePillH + 6);
      ctx.closePath();
      ctx.fill();

      // Glowing circular avatar ring
      ctx.save();
      ctx.translate(clampedCx, avY);
      ctx.scale(pop, pop);
      ctx.shadowColor = mv.hasLike ? 'rgba(244, 63, 94, 0.72)' : 'rgba(56, 189, 248, 0.75)';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, avR + 2.6, 0, Math.PI * 2);
      ctx.fillStyle = mv.hasLike ? '#f43f5e' : '#0ea5e9';
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.beginPath();
      ctx.arc(0, 0, avR + 0.8, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, avR - 1.3, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-avR, -avR, avR * 2, avR * 2);
      drawImageCover(ctx, mv.avatarImg, -avR, -avR, avR * 2, avR * 2);
      ctx.restore();

      // Small corner badge on avatar rim
      if (mv.hasLike) {
        drawCornerHeartBadge(ctx, clampedCx + avR * 0.74, avY - avR * 0.72, 9.2, Math.sin(timeSec * 6) * 0.12);
      } else {
        ctx.save();
        ctx.translate(clampedCx + avR * 0.74, avY - avR * 0.72);
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#e0f2fe';
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 7.8px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', 0, 0.5);
        ctx.restore();
      }

      // Crisp @username pill directly beneath the floating avatar (above the rider!)
      const lbl = '@' + mv.name.slice(0, 15);
      ctx.font = '900 9.5px "Segoe UI", Arial, sans-serif';
      const pillW = clamp(ctx.measureText(lbl).width + 18, 70, 148);
      const pillX = clampedCx - pillW * 0.5;
      drawRoundRectPath(ctx, pillX, namePillY, pillW, namePillH, 9);
      ctx.fillStyle = 'rgba(7, 12, 24, 0.90)';
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = mv.hasLike ? '#fb7185' : '#38bdf8';
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, clampedCx, namePillY + namePillH * 0.52);
      ctx.restore();
    }

    function drawVehicleDecalArtwork(v, timeSec) {
      // Motorcycle uses floating avatar + name badge ABOVE the rider (drawn after mud so always clear!)
      if (v.type === 'motor' || v.mode === 'motor_join') return;

      // ALL VEHICLES NOW USE AUTHENTIC PANTURA AIRBRUSH MURAL STYLE!
      if (v.mode === 'vip_gift' && v.vipJob) {
        if (v.type === 'bus') {
          drawBusAirbrushArtwork(v, v.vipJob);
        } else if (v.type === 'truck_bak') {
          drawTruckBakAirbrushArtwork(v, v.vipJob);
        } else {
          drawTruckBoxAirbrushArtwork(v, v.vipJob);
        }
        return;
      }

      // Regular / Join & Like circular slots also rendered in unified Airbrush style!
      drawAirbrushLikeSlotsArtwork(v, timeSec);
    }

    // =========================================================================
    // 9. RENDERING TOP HANGING LED MONITOR BOARD (EXACT VIDEO LAYOUT!)
    // =========================================================================
    function drawTopLedMonitor(timeSec) {
      const bx = 42;
      const by = 18;
      const bw = STAGE_W - 84;
      const bh = 228;

      ctx.save();

      // Ceiling steel mounting brackets
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx + 36, 0, 10, by + 4);
      ctx.fillRect(bx + bw - 46, 0, 10, by + 4);

      // Outer LED Cabinet Frame
      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = 18;
      drawRoundRectPath(ctx, bx, by, bw, bh, 12);
      ctx.fillStyle = '#070c16';
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#334155';
      ctx.stroke();

      // Inner dark glass screen
      drawRoundRectPath(ctx, bx + 5, by + 5, bw - 10, bh - 10, 8);
      const scrGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
      scrGrad.addColorStop(0, '#0a1222');
      scrGrad.addColorStop(1, '#050912');
      ctx.fillStyle = scrGrad;
      ctx.fill();

      // Subtle LED scanline grid texture
      ctx.fillStyle = 'rgba(56, 189, 248, 0.03)';
      for (let sy = by + 8; sy < by + bh - 8; sy += 4) {
        ctx.fillRect(bx + 7, sy, bw - 14, 1);
      }

      // Vertical divider between Left & Right columns
      const midX = bx + bw * 0.51;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(midX, by + 12);
      ctx.lineTo(midX, by + bh - 34);
      ctx.stroke();

      // --- LEFT COLUMN: LIVE MONITOR & PROGRESS ---
      const lx = bx + 16;
      const lw = midX - lx - 12;

      // Green pulsing LIVE MONITOR indicator
      const livePulse = 0.65 + 0.35 * Math.sin(timeSec * 5);
      ctx.fillStyle = `rgba(34, 197, 94, ${livePulse})`;
      ctx.beginPath();
      ctx.arc(lx + 5, by + 22, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.font = '800 9.5px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('LIVE MONITOR', lx + 14, by + 22);

      // Bold Main Title
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 19px "Arial Black", "Segoe UI", sans-serif';
      ctx.fillText('CUCI STEAM', lx, by + 50);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('TRUK & BUS', lx, by + 72);

      // Current Vehicle Name
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '800 10.5px "Segoe UI", Arial, sans-serif';
      ctx.fillText(vehicle ? vehicle.name : 'STEAM SIAP', lx, by + 100);

      // Status / Combo / Turbo row
      const pct = vehicle ? Math.round(vehicle.progress) : 0;
      let statusLabel = 'STEAM SIAP';
      let statusColor = '#94a3b8';
      if (turboTimer > 0) {
        statusLabel = `⚡ TURBO 2X ${Math.ceil(turboTimer)}s`;
        statusColor = '#facc15';
      } else if (comboCount > 0) {
        statusLabel = `❤️ COMBO ${comboCount}`;
        statusColor = '#fb7185';
      }
      ctx.fillStyle = statusColor;
      ctx.font = '800 10px "Segoe UI", Arial, sans-serif';
      ctx.fillText(statusLabel, lx, by + 125);

      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'right';
      ctx.fillText(`${pct}%`, lx + lw, by + 125);

      // Progress Bar Track
      const barY = by + 138;
      const barH = 9;
      drawRoundRectPath(ctx, lx, barY, lw, barH, 4.5);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
      ctx.fill();

      // Progress Bar Fill
      const fillW = Math.max(0, (lw * pct) / 100);
      if (fillW > 2) {
        drawRoundRectPath(ctx, lx, barY, fillW, barH, 4.5);
        const pGrad = ctx.createLinearGradient(lx, 0, lx + lw, 0);
        if (turboTimer > 0) {
          pGrad.addColorStop(0, '#f59e0b');
          pGrad.addColorStop(1, '#fde047');
        } else {
          pGrad.addColorStop(0, '#0284c7');
          pGrad.addColorStop(1, '#38bdf8');
        }
        ctx.fillStyle = pGrad;
        ctx.fill();
      }

      // Slot counter / Mode pill under bar
      const maxSlots = vehicle ? (vehicle.maxSlots || getVehicleMaxSlots(vehicle.type)) : 4;
      const filledSlots = getFilledSlotCount(vehicle);
      ctx.textAlign = 'left';
      ctx.fillStyle = vehicle && vehicle.mode === 'vip_gift' ? '#fde047' : (vehicle && vehicle.mode === 'motor_join' ? '#7dd3fc' : '#94a3b8');
      ctx.font = '700 9.5px "Segoe UI", Arial, sans-serif';
      const modeCaption = (vehicle && vehicle.phase === 'floor_clean')
        ? '🧹 SOP: MEMBERSIHKAN LANTAI'
        : (vehicle && vehicle.mode === 'vip_gift')
          ? '🎨 MODE: AIRBRUSH VIP FULL'
          : (vehicle && vehicle.mode === 'motor_join')
            ? (vehicle.motorViewer ? `🏍️ @${vehicle.motorViewer.name.slice(0, 14)}` : '🏍️ MOTOR PENONTON MASUK')
            : `🎨 SLOT AIRBRUSH: ${filledSlots}/${maxSlots}`;
      ctx.fillText(modeCaption, lx, by + 165);

      // --- RIGHT COLUMN: TOP 3 SULTAN / ANTREAN GIFT ---
      const rx = midX + 12;
      const rw = (bx + bw - 14) - rx;
      const showQueue = rightMonitorTab === 'queue' || (giftQueue.length > 0 && rightMonitorTimer > 3.5);

      ctx.fillStyle = showQueue ? '#38bdf8' : '#facc15';
      ctx.font = '900 10.5px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(showQueue ? `🎁 ANTREAN GIFT (${giftQueue.length})` : '🏆 TOP 3 SULTAN', rx, by + 22);

      const rankColors = ['#facc15', '#cbd5e1', '#fb923c'];
      if (showQueue) {
        for (let i = 0; i < 3; i++) {
          const ry = by + 44 + i * 44;
          const qItem = giftQueue[i];
          drawRoundRectPath(ctx, rx, ry, rw, 36, 7);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.fill();
          ctx.strokeStyle = qItem ? 'rgba(56, 189, 248, 0.45)' : 'rgba(51, 65, 85, 0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Number badge
          ctx.fillStyle = rankColors[i];
          ctx.font = '900 10px "Segoe UI", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(String(i + 1), rx + 11, ry + 18);

          if (qItem) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(rx + 30, ry + 18, 12, 0, Math.PI * 2);
            ctx.clip();
            drawImageCover(ctx, qItem.avatarImg, rx + 18, ry + 6, 24, 24);
            ctx.restore();

            ctx.fillStyle = '#f8fafc';
            ctx.font = '800 9.5px "Segoe UI", Arial, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText('@' + qItem.name.slice(0, 12), rx + 47, ry + 13);
            ctx.fillStyle = '#fde047';
            ctx.font = '700 8.5px "Segoe UI", Arial, sans-serif';
            ctx.fillText(`${qItem.giftName.slice(0, 12)} x${qItem.repeatCount}`, rx + 47, ry + 26);
          } else {
            ctx.fillStyle = '#475569';
            ctx.font = '700 9.5px "Segoe UI", Arial, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText('— Kosong (Kirim Gift)', rx + 26, ry + 18);
          }
        }
      } else {
        const top3 = Array.from(sultanMap.values())
          .sort((a, b) => b.coins - a.coins)
          .slice(0, 3);
        for (let i = 0; i < 3; i++) {
          const ry = by + 44 + i * 44;
          const s = top3[i];
          drawRoundRectPath(ctx, rx, ry, rw, 36, 7);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.fill();
          ctx.strokeStyle = s ? 'rgba(250, 204, 21, 0.4)' : 'rgba(51, 65, 85, 0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = rankColors[i];
          ctx.font = '900 10px "Segoe UI", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(String(i + 1), rx + 11, ry + 18);

          if (s) {
            const avImg = getAvatarImage(s.avatarUrl, s.name);
            ctx.save();
            ctx.beginPath();
            ctx.arc(rx + 30, ry + 18, 12, 0, Math.PI * 2);
            ctx.clip();
            drawImageCover(ctx, avImg, rx + 18, ry + 6, 24, 24);
            ctx.restore();

            ctx.fillStyle = '#f8fafc';
            ctx.font = '800 9.5px "Segoe UI", Arial, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText('@' + s.name.slice(0, 12), rx + 47, ry + 18);

            ctx.fillStyle = '#fde047';
            ctx.textAlign = 'right';
            ctx.font = '900 10px "Segoe UI", Arial, sans-serif';
            ctx.fillText(String(s.coins), rx + rw - 8, ry + 18);
          } else {
            ctx.fillStyle = '#475569';
            ctx.font = '700 9.5px "Segoe UI", Arial, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText('— Belum ada Sultan', rx + 26, ry + 18);
          }
        }
      }

      // --- BOTTOM LED SCROLLING TICKER ---
      const ty = by + bh - 28;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.96)';
      ctx.fillRect(bx + 7, ty, bw - 14, 21);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx + 7, ty);
      ctx.lineTo(bx + bw - 7, ty);
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.rect(bx + 10, ty, bw - 20, 21);
      ctx.clip();
      ctx.fillStyle = '#fde047';
      ctx.font = '900 11px "Courier New", Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeTickerText, bx + 10 + tickerX, ty + 11);
      ctx.restore();

      ctx.restore();
    }

    // =========================================================================
    // 10. RENDERING ARTICULATED WORKER, LIVE HOSE & STRAIGHT HIGH-PRESSURE JET
    // =========================================================================
    // Position worker at ideal stand-off distance with hysteresis so he walks smoothly without twitching
    function updateWorkerStanceForTarget(targetX) {
      const isMotor = (vehicle && vehicle.type === 'motor');
      if (isMotor) {
        if (worker.stanceSide === 'left' && targetX < 215) {
          worker.stanceSide = 'right';
        } else if (worker.stanceSide === 'right' && targetX > 285) {
          worker.stanceSide = 'left';
        }
        if (worker.stanceSide === 'right') {
          worker.targetX = clamp(targetX + 124, 245, STAGE_W - 135);
        } else {
          worker.targetX = clamp(targetX - 188, 18, STAGE_W - 220);
        }
      } else {
        if (worker.stanceSide === 'left' && targetX < 185) {
          worker.stanceSide = 'right';
        } else if (worker.stanceSide === 'right' && targetX > 255) {
          worker.stanceSide = 'left';
        }
        if (worker.stanceSide === 'right') {
          // Front cab / left side of vehicle: medium-close distance right of target
          worker.targetX = clamp(targetX + 162, 200, STAGE_W - 138);
        } else {
          // Center & rear cargo body: medium-close distance left of target
          worker.targetX = clamp(targetX - 242, 10, STAGE_W - 190);
        }
      }
      const bodyCenterX = worker.x + WORKER_PIVOT_SRC_X * WORKER_SCALE;
      worker.facing = (targetX >= bodyCenterX) ? 1 : -1;
    }

    // Position worker at ideal stand-off distance when spraying the floor with cursor/touch or auto-clean
    function updateWorkerStanceForFloor(targetX) {
      if (worker.stanceSide === 'left' && targetX < 210) {
        worker.stanceSide = 'right';
      } else if (worker.stanceSide === 'right' && targetX > 310) {
        worker.stanceSide = 'left';
      }
      if (worker.stanceSide === 'right') {
        worker.targetX = clamp(targetX + 145, 205, STAGE_W - 135);
      } else {
        worker.targetX = clamp(targetX - 215, 10, STAGE_W - 185);
      }
      const bodyCenterX = worker.x + WORKER_PIVOT_SRC_X * WORKER_SCALE;
      worker.facing = (targetX >= bodyCenterX) ? 1 : -1;
    }

    // Computes exact torso anchor, articulated lance angle, brass nozzle tip & 100% straight jet impact
    function updateWorkerAimGeometry(dt, timeSec) {
      const bodyCenterX = worker.x + WORKER_PIVOT_SRC_X * WORKER_SCALE;
      if (worker.spraying) {
        worker.facing = (worker.sprayX >= bodyCenterX) ? 1 : -1;
      }
      const facing = worker.facing;

      const s = Math.sin(worker.stridePhase);
      const walkBobY = -Math.abs(s) * 4.5 * worker.walkBlend;
      const idleBobY = Math.sin(timeSec * 2.2) * 0.9 * (1 - worker.walkBlend);
      const bobY = walkBobY + idleBobY;

      const anchorX = bodyCenterX;
      const anchorY = worker.y + bobY;

      // Gun breech pivot in world space
      const gunLocalX = (WORKER_GUN_PIVOT_X - WORKER_PIVOT_SRC_X) * WORKER_SCALE * facing;
      const gunLocalY = (WORKER_GUN_PIVOT_Y - WORKER_SRC_H) * WORKER_SCALE;
      const gunPivotX = anchorX + gunLocalX;
      const gunPivotY = anchorY + gunLocalY;

      let desiredAngle = NATIVE_LANCE_ANGLE;
      if (worker.spraying) {
        const rawDx = (worker.sprayX - gunPivotX) * facing;
        const rawDy = worker.sprayY - gunPivotY;
        const targetAngle = Math.atan2(rawDy, Math.max(28, rawDx));
        // Natural human arm elevation range (-62 deg up to +68 deg down when spraying floor per SOP)
        const maxDown = worker.isFloorWashing ? 1.18 : 0.34;
        desiredAngle = clamp(targetAngle, -1.08, maxDown);
      }

      // Smooth responsive arm aiming slew
      const slew = Math.min(1, dt * 18);
      worker.aimAngle += (desiredAngle - worker.aimAngle) * slew;

      // Exact unit direction vector of the physical stainless steel lance
      const dirX = facing * Math.cos(worker.aimAngle);
      const dirY = Math.sin(worker.aimAngle);

      // Exact brass nozzle world position (100% collinear with gunPivot -> nozzle)
      const nozzleX = gunPivotX + dirX * LANCE_WORLD_LEN;
      const nozzleY = gunPivotY + dirY * LANCE_WORLD_LEN;

      // Project target distance strictly along the exact lance ray -> ZERO bend ever!
      const toTargetX = worker.sprayX - nozzleX;
      const toTargetY = worker.sprayY - nozzleY;
      const projDist = toTargetX * dirX + toTargetY * dirY;
      const jetDist = Math.max(24, projDist);

      worker.gunPivotX = gunPivotX;
      worker.gunPivotY = gunPivotY;
      worker.anchorX = anchorX;
      worker.anchorY = anchorY;
      worker.nozzleX = nozzleX;
      worker.nozzleY = nozzleY;
      worker.jetDirX = dirX;
      worker.jetDirY = dirY;
      worker.jetEndX = nozzleX + dirX * jetDist;
      worker.jetEndY = nozzleY + dirY * jetDist;
    }

    function drawWorkerAndHoseAndSpray(timeSec) {
      const facing = worker.facing;
      const sc = WORKER_SCALE;
      const anchorX = worker.anchorX ?? (worker.x + WORKER_PIVOT_SRC_X * sc);
      const anchorY = worker.anchorY ?? worker.y;
      const gunPivotX = worker.gunPivotX ?? (anchorX + (WORKER_GUN_PIVOT_X - WORKER_PIVOT_SRC_X) * sc * facing);
      const gunPivotY = worker.gunPivotY ?? (anchorY + (WORKER_GUN_PIVOT_Y - WORKER_SRC_H) * sc);
      const nozzleX = worker.nozzleX;
      const nozzleY = worker.nozzleY;

      // Hose inlet at bottom brass fitting of trigger gun (121, 192 in source PNG)
      const hoseGunX = anchorX + (121 - WORKER_PIVOT_SRC_X) * sc * facing;
      const hoseGunY = anchorY + (192 - WORKER_SRC_H) * sc;

      // Realistic 2-bone walking leg angles (hip + knee) driven by ground-locked stridePhase
      const wb = worker.walkBlend;
      const s = Math.sin(worker.stridePhase);
      const c = Math.cos(worker.stridePhase);

      // Symmetrical ±19.5° thigh swing around vertical when walking, blending back to 0° photo stance when stopped
      const backThighRot = wb * (-0.25 + s * 0.34);
      const frontThighRot = wb * (0.27 - s * 0.34);
      // Natural knee bend during forward swing phase (lifts boot cleanly off wet concrete, straightens on heel-strike!)
      const backKneeRot = wb * Math.max(0, -c) * 0.42;
      const frontKneeRot = wb * Math.max(0, c) * 0.42;

      // Helper to compute exact world position of each boot sole for grounded contact shadows
      function computeFootWorld(hipX, hipY, kneeX, kneeY, footX, footY, thighRot, kneeRot) {
        const hx = anchorX + (hipX - WORKER_PIVOT_SRC_X) * sc * facing;
        const hy = anchorY + (hipY - WORKER_SRC_H) * sc;
        const kdx = (kneeX - hipX) * sc;
        const kdy = (kneeY - hipY) * sc;
        const ct = Math.cos(thighRot), st = Math.sin(thighRot);
        const kx = hx + (kdx * ct - kdy * st) * facing;
        const ky = hy + (kdx * st + kdy * ct);
        const fdx = (footX - kneeX) * sc;
        const fdy = (footY - kneeY) * sc;
        const total = thighRot + kneeRot;
        const cf = Math.cos(total), sf = Math.sin(total);
        return {
          x: kx + (fdx * cf - fdy * sf) * facing,
          y: ky + (fdx * sf + fdy * cf)
        };
      }

      const backFoot = computeFootWorld(74, 318, 42, 434, 24, 550, backThighRot, backKneeRot);
      const frontFoot = computeFootWorld(134, 318, 168, 430, 186, 536, frontThighRot, frontKneeRot);

      // Ground contact shadows dynamically tracking both moving boots!
      ctx.save();
      const backLift = Math.max(0, worker.y - backFoot.y);
      const frontLift = Math.max(0, worker.y - frontFoot.y);
      ctx.fillStyle = `rgba(0, 0, 0, ${clamp(0.46 - backLift * 0.012, 0.16, 0.46)})`;
      ctx.beginPath();
      ctx.ellipse(backFoot.x, worker.y - 2, clamp(19 - backLift * 0.25, 11, 20), 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(0, 0, 0, ${clamp(0.48 - frontLift * 0.012, 0.16, 0.48)})`;
      ctx.beginPath();
      ctx.ellipse(frontFoot.x, worker.y - 2, clamp(21 - frontLift * 0.25, 12, 22), 5.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Machine brass hose outlet in bottom-right of clean bg_washbay.jpg
      const pumpX = STAGE_W * 0.79;
      const pumpY = STAGE_H * 0.72;

      // 1) Draw live high-pressure black rubber hose curling across the wet floor
      ctx.save();
      const ctrl1X = (hoseGunX + pumpX) * 0.42;
      const ctrl1Y = Math.max(worker.y + 18, pumpY + 42);
      const ctrl2X = (hoseGunX + pumpX) * 0.76;
      const ctrl2Y = pumpY + 34;

      // Hose shadow on wet concrete
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hoseGunX, hoseGunY + 10);
      ctx.bezierCurveTo(ctrl1X, ctrl1Y + 7, ctrl2X, ctrl2Y + 7, pumpX, pumpY + 5);
      ctx.stroke();

      // Main dark rubber hose body
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 4.8;
      ctx.beginPath();
      ctx.moveTo(hoseGunX, hoseGunY);
      ctx.bezierCurveTo(ctrl1X, ctrl1Y, ctrl2X, ctrl2Y, pumpX, pumpY);
      ctx.stroke();

      // Specular wet sheen along top of rubber hose
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.36)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(hoseGunX, hoseGunY - 1.2);
      ctx.bezierCurveTo(ctrl1X, ctrl1Y - 1.2, ctrl2X, ctrl2Y - 1.2, pumpX, pumpY - 1.2);
      ctx.stroke();
      ctx.restore();

      // 2) Draw SOFT, REALISTIC FLAT FAN-BROOM WATER MIST SPRAY (subtle, translucent — no harsh white line!)
      if (worker.spraying && worker.sprayPower > 0.05) {
        const isTurbo = turboTimer > 0;
        const tx = worker.jetEndX;
        const ty = worker.jetEndY;
        const pwr = worker.sprayPower;

        ctx.save();
        // Flat broom-fan axis: horizontal across floor when washing floor, perpendicular to stream on vehicle body
        const barX = worker.isFloorWashing ? 1 : -worker.jetDirY;
        const barY = worker.isFloorWashing ? 0 : worker.jetDirX;
        const fanHalfW = worker.isFloorWashing ? 34 : (isTurbo ? 32 : 25);

        const pLeftX = tx - barX * fanHalfW;
        const pLeftY = ty - barY * fanHalfW;
        const pRightX = tx + barX * fanHalfW;
        const pRightY = ty + barY * fanHalfW;

        // Soft translucent mist curtain flaring straight from brass nozzle
        const coneGrad = ctx.createLinearGradient(nozzleX, nozzleY, tx, ty);
        coneGrad.addColorStop(0, `rgba(255, 255, 255, ${0.52 * pwr})`);
        coneGrad.addColorStop(0.45, isTurbo ? `rgba(186, 230, 253, ${0.28 * pwr})` : `rgba(241, 245, 249, ${0.23 * pwr})`);
        coneGrad.addColorStop(1, `rgba(255, 255, 255, ${0.09 * pwr})`);

        const nx = -worker.jetDirY;
        const ny = worker.jetDirX;
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(nozzleX + nx * 1.4, nozzleY + ny * 1.4);
        ctx.lineTo(pRightX, pRightY);
        ctx.lineTo(pLeftX, pLeftY);
        ctx.lineTo(nozzleX - nx * 1.4, nozzleY - ny * 1.4);
        ctx.closePath();
        ctx.fill();

        // Delicate, semi-transparent pressurized mist filaments (soft shimmer, never harsh lines!)
        const filamentCount = 7;
        for (let i = 0; i < filamentCount; i++) {
          const frac = -1 + (2 * i) / (filamentCount - 1);
          const shimmer = Math.sin(timeSec * 52 + i * 2.3) * 0.09;
          const fx = tx + barX * (frac + shimmer) * fanHalfW;
          const fy = ty + barY * (frac + shimmer) * fanHalfW;
          const distCenter = Math.abs(frac);
          const alpha = (0.28 - distCenter * 0.12) * pwr;
          ctx.strokeStyle = `rgba(255, 255, 255, ${Math.max(0.08, alpha)})`;
          ctx.lineWidth = (i === 3) ? 1.3 : 0.9;
          ctx.beginPath();
          ctx.moveTo(nozzleX, nozzleY);
          ctx.lineTo(fx, fy);
          ctx.stroke();
        }

        // Subtle nozzle exit mist puff
        const tipGrad = ctx.createRadialGradient(nozzleX, nozzleY, 0.5, nozzleX, nozzleY, 6);
        tipGrad.addColorStop(0, `rgba(255,255,255,${0.55 * pwr})`);
        tipGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = tipGrad;
        ctx.beginPath();
        ctx.arc(nozzleX, nozzleY, 6, 0, Math.PI * 2);
        ctx.fill();

        // Soft misty spray impact clouds along the wide broom contact edge (natural diffuse mist, no sharp bar!)
        const puffCount = 5;
        for (let i = 0; i < puffCount; i++) {
          const frac = -0.82 + (1.64 * i) / (puffCount - 1);
          const px = tx + barX * frac * fanHalfW;
          const py = ty + barY * frac * fanHalfW;
          const puffR = (isTurbo ? 14 : 11) + Math.sin(timeSec * 38 + i * 1.9) * 2.2;
          const puffGrad = ctx.createRadialGradient(px, py, 1, px, py, puffR);
          puffGrad.addColorStop(0, `rgba(255, 255, 255, ${0.36 * pwr})`);
          puffGrad.addColorStop(0.55, isTurbo ? `rgba(186, 230, 253, ${0.20 * pwr})` : `rgba(241, 245, 249, ${0.18 * pwr})`);
          puffGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = puffGrad;
          ctx.beginPath();
          ctx.arc(px, py, puffR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 3) Draw articulated photorealistic worker rig (2-bone walking legs + aiming lance + torso)
      if (workerRig) {
        ctx.save();
        ctx.translate(anchorX, anchorY);
        ctx.scale(facing * sc, sc);
        ctx.translate(-WORKER_PIVOT_SRC_X, -WORKER_SRC_H);

        // Helper: render one 2-bone leg (thigh rotated at hip -> boot rotated at knee)
        function drawArticulatedLeg(thighImg, bootImg, hipX, hipY, kneeX, kneeY, thighRot, kneeRot) {
          ctx.save();
          ctx.translate(hipX, hipY);
          ctx.rotate(thighRot);
          ctx.drawImage(thighImg, -hipX, -hipY);
          ctx.translate(kneeX - hipX, kneeY - hipY);
          ctx.rotate(kneeRot);
          ctx.drawImage(bootImg, -kneeX, -kneeY);
          ctx.restore();
        }

        // a) Back Leg (hip 74,318 -> knee 42,434)
        drawArticulatedLeg(workerRig.backThigh, workerRig.backBoot, 74, 318, 42, 434, backThighRot, backKneeRot);

        // b) Front Leg (hip 134,318 -> knee 168,430)
        drawArticulatedLeg(workerRig.frontThigh, workerRig.frontBoot, 134, 318, 168, 430, frontThighRot, frontKneeRot);

        // c) Articulated Left Arm + Stainless Steel Spray Lance (pivoted at gun breech 148,138)
        const armRot = worker.aimAngle - NATIVE_LANCE_ANGLE;
        ctx.save();
        ctx.translate(WORKER_GUN_PIVOT_X, WORKER_GUN_PIVOT_Y);
        ctx.rotate(armRot);
        ctx.drawImage(workerRig.aimArmLance, -WORKER_GUN_PIVOT_X, -WORKER_GUN_PIVOT_Y);
        ctx.restore();

        // d) Upper Torso, Head, Blue Cap, Right Arm, Trigger Gun & Pelvis Cap
        ctx.drawImage(workerRig.torso, 0, 0);

        ctx.restore();
      } else if (ASSET_READY.worker) {
        ctx.save();
        ctx.translate(anchorX, anchorY);
        ctx.scale(facing * sc, sc);
        ctx.drawImage(ASSETS.worker, -WORKER_PIVOT_SRC_X, -WORKER_SRC_H);
        ctx.restore();
      } else {
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(anchorX - 20, anchorY - 140, 40, 120);
      }
    }

    // =========================================================================
    // 11. MAIN SIMULATION UPDATE & RENDER LOOP (60 FPS)
    // =========================================================================
    let lastTs = performance.now();

    function getSpeedMultiplier() {
      let mult = 1.0;
      if (settings.washSpeed === 'fast') mult = 1.55;
      else if (settings.washSpeed === 'turbo') mult = 2.25;
      if (turboTimer > 0) mult *= 1.85;
      return mult;
    }

    function update(dt, timeSec) {
      // LED ticker scroll
      tickerX -= 58 * dt;
      ctx.font = '900 11px "Courier New", Consolas, monospace';
      const tw = ctx.measureText(activeTickerText).width;
      if (tickerX < -tw - 40) {
        tickerX = STAGE_W - 84;
      }

      // Right monitor auto-cycle between Top 3 Sultan & Antrean Gift
      rightMonitorTimer += dt;
      if (rightMonitorTimer > 6.5) {
        rightMonitorTimer = 0;
        rightMonitorTab = (rightMonitorTab === 'sultan') ? 'queue' : 'sultan';
      }

      // Combo & Turbo decay
      if (comboDecayTimer > 0) {
        comboDecayTimer -= dt;
        if (comboDecayTimer <= 0) comboCount = 0;
      }
      if (turboTimer > 0) {
        turboTimer = Math.max(0, turboTimer - dt);
      }

      // Spawn initial vehicle if none
      if (!vehicle) {
        const nextVip = giftQueue.length > 0 ? giftQueue.shift() : null;
        spawnNewVehicle(nextVip);
      }

      // Decay like/join slot & motor badge stamp animations
      if (vehicle && vehicle.motorViewer && vehicle.motorViewer.stampAnim > 0) {
        vehicle.motorViewer.stampAnim = Math.max(0, vehicle.motorViewer.stampAnim - dt * 2.5);
      }
      if (vehicle && vehicle.likeSlots) {
        for (let i = 0; i < vehicle.likeSlots.length; i++) {
          if (vehicle.likeSlots[i] && vehicle.likeSlots[i].stampAnim > 0) {
            vehicle.likeSlots[i].stampAnim = Math.max(0, vehicle.likeSlots[i].stampAnim - dt * 2.5);
          }
        }
      }

      // Ambient live dripping mud drops while vehicle is muddy (entering or washing < 85%)
      if (vehicle && (vehicle.phase === 'entering' || vehicle.phase === 'washing') && vehicle.progress < 85) {
        const dripChance = dt * (vehicle.type === 'motor' ? 3.2 : 5.5);
        if (Math.random() < dripChance && mudDrips.length < 55) {
          const rx = 0.08 + Math.random() * 0.84;
          const ry = 0.25 + Math.random() * 0.58;
          mudDrips.push({
            x: vehicle.x + vehicle.spec.drawW * rx,
            y: vehicle.y + vehicle.spec.drawH * ry,
            vy: 38 + Math.random() * 52,
            len: 5 + Math.random() * 10,
            life: 0.55 + Math.random() * 0.45
          });
        }
      }

      let shouldBlastMud = false;
      let shouldBlastFloor = false;
      let blastBrushRadius = 32;
      worker.isFloorWashing = false;

      // Vehicle state machine
      if (vehicle.phase === 'entering') {
        if (!vehicle.arrivalHornPlayed && vehicle.x < STAGE_W + 10) {
          vehicle.arrivalHornPlayed = true;
          playHornTelolet(vehicle.type, 'arrive');
        }
        const speed = (vehicle.type === 'motor' ? 380 : 340) * dt;
        vehicle.x -= speed;
        vehicle.wheelAngle -= speed * 0.03;
        worker.spraying = false;
        worker.sprayPower = Math.max(0, worker.sprayPower - dt * 5);
        worker.stanceSide = 'left';
        worker.facing = 1;
        worker.targetX = 42;
        if (vehicle.x <= vehicle.restX) {
          vehicle.x = vehicle.restX;
          vehicle.phase = 'washing';
          vehicle.phaseTimer = 0;
          seedFloorMud(vehicle.type === 'motor' ? 0.30 : 0.45);
          // Populate waiting viewer(s) from pendingJoinQueue onto this new regular vehicle
          if (vehicle.mode === 'motor_join' && !vehicle.motorViewer && pendingJoinQueue.length > 0) {
            const item = pendingJoinQueue.shift();
            if (item) {
              addLikeSlotViewer(item.uid, item.name, item.avatarUrl, item.likeCount, item.source);
            }
          } else if (vehicle.mode === 'like_slots' && pendingJoinQueue.length > 0) {
            const take = Math.min(vehicle.maxSlots, pendingJoinQueue.length);
            for (let q = 0; q < take; q++) {
              const item = pendingJoinQueue.shift();
              if (item) {
                addLikeSlotViewer(item.uid, item.name, item.avatarUrl, item.likeCount, item.source);
              }
            }
          }
        }
      } else if (vehicle.phase === 'washing') {
        vehicle.phaseTimer += dt;
        const speedMult = getSpeedMultiplier();

        // If VIP Gift rule (e.g. Donat) is waiting for the gifter to type their custom comment in live chat:
        const vipWaitingChat = (vehicle.mode === 'vip_gift' && vehicle.vipJob && vehicle.vipJob.waitingForChat);
        if (vipWaitingChat) {
          vehicle.vipJob.chatWaitLeft = Math.max(0, (vehicle.vipJob.chatWaitLeft || 0) - dt);
          worker.pendingWork = 0;
          worker.spraying = false;
          worker.sprayPower = Math.max(0, worker.sprayPower - dt * 5);
          worker.stanceSide = 'left';
          worker.facing = 1;
          worker.targetX = 42;
          updateSprayAudio(0);
          if (vehicle.vipJob.chatWaitLeft <= 0) {
            vehicle.vipJob.waitingForChat = false;
            worker.pendingWork = Math.max(worker.pendingWork, 16);
            pushTicker(`>> 💦 MULAI CUCI VIP @${vehicle.vipJob.name.toUpperCase()} (${vehicle.vipJob.giftName.toUpperCase()})! <<`);
          }
        } else {
          // Execute continuous wash ONLY when VIP Gift OR Motor Join viewer present OR all required Truck/Bus slots filled!
          const readyToComplete = isVehicleReadyToFinish(vehicle);
          if (readyToComplete) {
            if (worker.pendingWork < 2.2) {
              worker.pendingWork = 2.6;
            }
            const dirtyPt = pickNextDirtyCellTarget();
            if (dirtyPt) {
              worker.pendingWork = Math.max(0, worker.pendingWork - dt);
              worker.spraying = true;
              worker.sprayPower = Math.min(1, worker.sprayPower + dt * 5);
              worker.sweepTime += dt * speedMult;
              worker.targetSprayX = dirtyPt.x;
              worker.targetSprayY = dirtyPt.y;
              updateWorkerStanceForTarget(worker.targetSprayX);

              // Move spray target smoothly along the dirty surface
              const motorBoost = (vehicle.type === 'motor') ? 1.18 : 1.0;
              const moveSpeed = (220 + (turboTimer > 0 ? 110 : 0)) * speedMult * motorBoost;
              const sdx = worker.targetSprayX - worker.sprayX;
              const sdy = worker.targetSprayY - worker.sprayY;
              const sdist = Math.hypot(sdx, sdy);
              if (sdist > 1) {
                const stepS = Math.min(sdist, moveSpeed * dt);
                worker.sprayX += (sdx / sdist) * stepS;
                worker.sprayY += (sdy / sdist) * stepS;
              }

              shouldBlastMud = true;
              blastBrushRadius = (turboTimer > 0 ? 34 : 26) * Math.sqrt(Math.min(1.5, speedMult));
              updateSprayAudio(worker.sprayPower * (turboTimer > 0 ? 1.0 : 0.7));
            } else {
              finishVehicleWash();
            }
          } else {
            // Waiting for join viewer (Motor) or 3/4 viewers (Truck/Bus) before starting the wash
            worker.pendingWork = 0;
            worker.spraying = false;
            worker.sprayPower = Math.max(0, worker.sprayPower - dt * 5);
            worker.stanceSide = 'left';
            worker.facing = 1;
            worker.targetX = 42;
            updateSprayAudio(0);
          }
        }
      } else if (vehicle.phase === 'shine') {
        vehicle.phaseTimer += dt;
        worker.spraying = false;
        worker.sprayPower = Math.max(0, worker.sprayPower - dt * 5);
        worker.stanceSide = 'left';
        worker.facing = 1;
        worker.targetX = 42;
        const holdTime = vehicle.mode === 'vip_gift' ? 2.2 : (vehicle.type === 'motor' ? 1.05 : 1.3);
        if (vehicle.phaseTimer >= holdTime) {
          vehicle.phase = 'leaving';
          vehicle.phaseTimer = 0;
          playHornTelolet(vehicle.type, 'leave');
        }
      } else if (vehicle.phase === 'leaving') {
        const speed = (vehicle.skippedForGift ? 580 : (vehicle.type === 'motor' ? 420 : 380)) * dt;
        vehicle.x -= speed;
        vehicle.wheelAngle -= speed * 0.032;
        if (vehicle.x + vehicle.spec.drawW < -40) {
          if (vehicle.skippedForGift && giftQueue.length > 0) {
            // Kendaraan belum sempat dicuci karena di-skip Gift -> langsung masukkan kendaraan VIP
            floorMudCtx.clearRect(0, 0, STAGE_W, FLOOR_MUD_H);
            floorGrid.fill(0);
            spawnNewVehicle(giftQueue.shift());
          } else {
            // WAJIB SOP: setiap selesai merampungkan cuci kendaraan, lantai harus dibersihkan sampai bersih kinclong!
            if (getFloorDirtyCount() === 0) {
              seedFloorMud(vehicle.type === 'motor' ? 0.32 : 0.45);
            }
            vehicle.phase = 'floor_clean';
            vehicle.phaseTimer = 0;
            vehicle.floorStartDirty = Math.max(1, getFloorDirtyCount());
            activeFloorCell = null;
            pushTicker('>> 🧹 SOP: MEMBERSIHKAN LANTAI WASH BAY SAMPAI KINCLONG... <<');
          }
        }
      } else if (vehicle.phase === 'floor_clean') {
        // Mandatory SOP: auto-clean every dirty floor cell until spotless before next vehicle enters!
        vehicle.phaseTimer += dt;
        const floorTarget = pickNextDirtyFloorTarget();
        if (floorTarget && vehicle.phaseTimer < 14.0) {
          shouldBlastFloor = true;
          worker.isFloorWashing = true;
          worker.spraying = true;
          worker.sprayPower = Math.min(1, worker.sprayPower + dt * 6);
          worker.targetSprayX = floorTarget.x;
          worker.targetSprayY = floorTarget.y;
          updateWorkerStanceForFloor(floorTarget.x);

          const totalF = Math.max(1, vehicle.floorStartDirty || 1);
          const remF = getFloorDirtyCount();
          vehicle.progress = clamp(Math.round(((totalF - remF) / totalF) * 100), 0, 99);

          const floorSweepSpeed = (giftQueue.length > 0 || pendingJoinQueue.length > 0) ? 440 : 350;
          const fdx = worker.targetSprayX - worker.sprayX;
          const fdy = worker.targetSprayY - worker.sprayY;
          const fdist = Math.hypot(fdx, fdy);
          if (fdist > 1) {
            const stepF = Math.min(fdist, floorSweepSpeed * dt);
            worker.sprayX += (fdx / fdist) * stepF;
            worker.sprayY += (fdy / fdist) * stepF;
          }
          updateSprayAudio(worker.sprayPower * 0.65);
        } else {
          // Floor is 100% sparkling clean — clear any faint residue, sparkle & bring next vehicle!
          floorMudCtx.clearRect(0, 0, STAGE_W, FLOOR_MUD_H);
          floorGrid.fill(0);
          activeFloorCell = null;
          vehicle.progress = 100;
          worker.spraying = false;
          worker.sprayPower = Math.max(0, worker.sprayPower - dt * 6);
          updateSprayAudio(0);
          if (!vehicle.floorSparkled) {
            vehicle.floorSparkled = true;
            vehicle.floorDoneTimer = 0;
            for (let i = 0; i < 16; i++) {
              sparkles.push({
                x: 40 + Math.random() * (STAGE_W - 80),
                y: FLOOR_MUD_Y + 25 + Math.random() * (FLOOR_MUD_H - 65),
                size: 5 + Math.random() * 8,
                life: 0.6 + Math.random() * 0.5,
                maxLife: 1.1
              });
            }
            pushTicker('>> ✨ LANTAI BERSIH KINCLONG! KENDARAAN BERIKUTNYA MASUK <<');
          }
          vehicle.floorDoneTimer = (vehicle.floorDoneTimer || 0) + dt;
          if (vehicle.floorDoneTimer >= 0.55) {
            const nextVip = giftQueue.length > 0 ? giftQueue.shift() : null;
            spawnNewVehicle(nextVip);
          }
        }
      }

      // Host Floor-Cleaning Mode: when visitors are quiet (or host actively drags on floor), aiming cursor at floor sprays & cleans it!
      const hostFloorReady = hostFloorAim.active && (
        hostFloorAim.isDragging || (performance.now() - hostFloorAim.lastMoveTs < 4500)
      );
      if (hostFloorReady && (!shouldBlastMud || hostFloorAim.isDragging) && vehicle.phase !== 'floor_clean') {
        shouldBlastMud = false;
        shouldBlastFloor = true;
        worker.isFloorWashing = true;
        worker.spraying = true;
        worker.sprayPower = Math.min(1, worker.sprayPower + dt * 6);
        worker.targetSprayX = hostFloorAim.x;
        worker.targetSprayY = hostFloorAim.y;
        updateWorkerStanceForFloor(hostFloorAim.x);

        worker.sprayX += (worker.targetSprayX - worker.sprayX) * Math.min(1, dt * 16);
        worker.sprayY += (worker.targetSprayY - worker.sprayY) * Math.min(1, dt * 16);
        updateSprayAudio(worker.sprayPower * 0.65);
      }

      // Smooth ground-locked worker walking (advances leg stride in sync with actual movement!)
      const dxW = worker.targetX - worker.x;
      if (Math.abs(dxW) > 1.5) {
        const step = Math.sign(dxW) * Math.min(Math.abs(dxW), 185 * dt);
        worker.x += step;
        const dirSign = (step * worker.facing >= 0) ? 1 : -1;
        worker.stridePhase += dirSign * Math.abs(step) * 0.0522;
        worker.walkBlend = Math.min(1, worker.walkBlend + dt * 6.5);
      } else {
        worker.walkBlend = Math.max(0, worker.walkBlend - dt * 5.5);
      }

      // Single-pass exact straight lance, nozzle & jet impact update
      updateWorkerAimGeometry(dt, timeSec);
      if (shouldBlastMud) {
        blastMudAt(worker.jetEndX, worker.jetEndY, blastBrushRadius);
      } else if (shouldBlastFloor) {
        blastFloorMudAt(worker.jetEndX, worker.jetEndY, 34);
      }

      // Update particles
      for (let i = droplets.length - 1; i >= 0; i--) {
        const p = droplets[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 420 * dt;
        p.life -= dt;
        if (p.life <= 0) droplets.splice(i, 1);
      }
      for (let i = foams.length - 1; i >= 0; i--) {
        const f = foams[i];
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.r += 3 * dt;
        f.life -= dt;
        if (f.life <= 0) foams.splice(i, 1);
      }
      for (let i = mudDrips.length - 1; i >= 0; i--) {
        const d = mudDrips[i];
        d.y += d.vy * dt;
        d.life -= dt;
        if (d.life <= 0) mudDrips.splice(i, 1);
      }
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const s = sparkles[i];
        s.life -= dt;
        if (s.life <= 0) sparkles.splice(i, 1);
      }
    }

    function render(timeSec) {
      ctx.clearRect(0, 0, STAGE_W, STAGE_H);

      // 1) Wash Bay Background
      if (ASSET_READY.bg) {
        drawImageCover(ctx, ASSETS.bg, 0, 0, STAGE_W, STAGE_H);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, STAGE_H);
        g.addColorStop(0, '#0f172a');
        g.addColorStop(1, '#1e293b');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      }

      // 1b) Interactive Muddy Wash-Bay Floor Layer (cleaned directly when host aims cursor/touch at floor!)
      ctx.drawImage(floorMudCanvas, 0, FLOOR_MUD_Y);

      // 2) Top Hanging LED Monitor Board
      drawTopLedMonitor(timeSec);

      // 2b) Subtle SOP Floor Cleaning Status Pill while washer cleans the concrete floor
      if (vehicle && vehicle.phase === 'floor_clean') {
        const cleanPct = Math.round(clamp(vehicle.progress || 0, 0, 100));
        const pillW = 266;
        const pillH = 34;
        const px = (STAGE_W - pillW) * 0.5;
        const py = 268;
        ctx.save();
        drawRoundRectPath(ctx, px, py, pillW, pillH, 17);
        ctx.fillStyle = 'rgba(7, 12, 24, 0.86)';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = cleanPct >= 100 ? '#34d399' : '#38bdf8';
        ctx.stroke();
        ctx.fillStyle = cleanPct >= 100 ? '#6ee7b7' : '#fef08a';
        ctx.font = '900 10.5px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          cleanPct >= 100 ? '✨ SOP SELESAI — LANTAI KINCLONG!' : `🧹 SOP CUCI LANTAI: ${cleanPct}%`,
          STAGE_W * 0.5,
          py + pillH * 0.52
        );
        ctx.restore();
      }

      // 3) Vehicle (Clean Sprite + Custom Decal Panel + Wet Reflection + Mud Mask)
      if (vehicle && vehicle.phase !== 'floor_clean') {
        const v = vehicle;
        const { drawW, drawH } = v.spec;
        const idleBounce = (v.phase === 'entering' || v.phase === 'leaving')
          ? Math.sin(timeSec * 28) * 1.4
          : Math.sin(timeSec * 8) * 0.45;
        const vy = v.y + idleBounce;

        // Glossy wet-floor mirror reflection directly underneath the vehicle tires (no black oval shadow)
        if (ASSET_READY[v.type]) {
          const refScaleY = 0.42;
          const refH = Math.ceil(drawH * refScaleY);
          if (reflectCanvas.width !== drawW || reflectCanvas.height !== refH) {
            reflectCanvas.width = drawW;
            reflectCanvas.height = refH;
          }
          reflectCtx.clearRect(0, 0, drawW, refH);
          reflectCtx.save();
          // Exact mirror pivot: y_src = drawH (tires) maps to y_dst = 0 (top edge, kissing real tires!)
          reflectCtx.translate(0, drawH * refScaleY);
          reflectCtx.scale(1, -refScaleY);
          reflectCtx.drawImage(ASSETS[v.type], 0, 0, drawW, drawH);
          if (v.phase === 'entering' || v.phase === 'washing') {
            reflectCtx.drawImage(mudCanvas, 0, 0, drawW, drawH);
          }
          reflectCtx.restore();

          // Smooth wet-floor vertical fade-out so the mirror reflection blends naturally into the glossy floor
          reflectCtx.save();
          reflectCtx.globalCompositeOperation = 'destination-in';
          const fadeGrad = reflectCtx.createLinearGradient(0, 0, 0, refH);
          fadeGrad.addColorStop(0.0, 'rgba(0, 0, 0, 0.42)');
          fadeGrad.addColorStop(0.28, 'rgba(0, 0, 0, 0.28)');
          fadeGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.10)');
          fadeGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
          reflectCtx.fillStyle = fadeGrad;
          reflectCtx.fillRect(0, 0, drawW, refH);
          reflectCtx.restore();

          ctx.drawImage(reflectCanvas, v.x, vy + drawH - 2, drawW, refH);
        }

        // Draw clean vehicle sprite
        if (ASSET_READY[v.type]) {
          ctx.drawImage(ASSETS[v.type], v.x, vy, drawW, drawH);
        }

        // Draw viewer decals (4-slot Like Photo+Heart OR Full-Body Gift Photo+Kata-Kata)
        ctx.save();
        ctx.translate(0, idleBounce);
        drawVehicleDecalArtwork(v, timeSec);
        ctx.restore();

        // Draw remaining real-time mud mask layered directly on top (covers both bike & rider's clothes on motor!)
        if (v.phase === 'entering' || v.phase === 'washing') {
          ctx.drawImage(mudCanvas, v.x, vy, drawW, drawH);
        }

        // Draw floating viewer profile photo + @name right ABOVE the Motorcycle + Rider
        if (v.type === 'motor') {
          drawMotorViewerBadge(v, vy, timeSec);
        }

        // Compact waiting badge above the roof while waiting for 3 viewers (Truck) or 4 viewers (Bus) before washing!
        if (v.mode === 'like_slots' && v.phase === 'washing' && !isVehicleReadyToFinish(v)) {
          const maxSlots = v.maxSlots || getVehicleMaxSlots(v.type);
          const filled = getFilledSlotCount(v);
          const pillW = maxSlots === 4 ? 268 : 244;
          const pillH = 34;
          const pillX = clamp(v.x + drawW * 0.5 - pillW * 0.5, 14, STAGE_W - pillW - 14);
          const pillY = Math.max(256, vy - 40);

          ctx.save();
          drawRoundRectPath(ctx, pillX, pillY, pillW, pillH, 17);
          ctx.fillStyle = 'rgba(7, 12, 24, 0.84)';
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
          ctx.stroke();

          ctx.fillStyle = '#fde047';
          ctx.font = '900 10px "Segoe UI", Arial, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(`⏳ TUNGGU PENONTON ${filled}/${maxSlots}`, pillX + 12, pillY + pillH * 0.5);

          // Mini circular avatar previews for already-joined viewers + dashed slots for remaining
          const dotR = 10.5;
          const dotGap = 24;
          const dotsStartX = pillX + pillW - 16 - (maxSlots - 1) * dotGap;
          const dotY = pillY + pillH * 0.5;
          for (let i = 0; i < maxSlots; i++) {
            const dx = dotsStartX + i * dotGap;
            const sl = v.likeSlots[i];
            if (sl) {
              ctx.save();
              ctx.beginPath();
              ctx.arc(dx, dotY, dotR, 0, Math.PI * 2);
              ctx.fillStyle = sl.hasLike ? '#ef4444' : '#38bdf8';
              ctx.fill();
              ctx.beginPath();
              ctx.arc(dx, dotY, dotR - 1.6, 0, Math.PI * 2);
              ctx.clip();
              drawImageCover(ctx, sl.avatarImg, dx - dotR, dotY - dotR, dotR * 2, dotR * 2);
              ctx.restore();
            } else {
              ctx.save();
              ctx.beginPath();
              ctx.arc(dx, dotY, dotR - 1, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(30, 41, 59, 0.8)';
              ctx.fill();
              ctx.setLineDash([3, 2]);
              ctx.lineWidth = 1.2;
              ctx.strokeStyle = 'rgba(148, 163, 184, 0.7)';
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.fillStyle = '#94a3b8';
              ctx.font = '800 8px "Segoe UI", Arial, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(String(i + 1), dx, dotY + 0.5);
              ctx.restore();
            }
          }
          ctx.restore();
        }

        // Glowing prompt pill above the vehicle when a Gift-Chat VIP (e.g. Donat) is waiting for the gifter to type their comment!
        if (v.mode === 'vip_gift' && v.vipJob && v.vipJob.waitingForChat && v.phase === 'washing') {
          const job = v.vipJob;
          const secLeft = Math.max(1, Math.ceil(job.chatWaitLeft || 1));
          const pillW = 334;
          const pillH = 38;
          const pillX = clamp(v.x + drawW * 0.5 - pillW * 0.5, 14, STAGE_W - pillW - 14);
          const pillY = Math.max(254, vy - 44);

          ctx.save();
          ctx.shadowColor = 'rgba(250, 204, 21, 0.45)';
          ctx.shadowBlur = 12;
          drawRoundRectPath(ctx, pillX, pillY, pillW, pillH, 19);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = '#facc15';
          ctx.stroke();

          // Sender mini circular avatar
          const avR = 12.5;
          const avX = pillX + 20;
          const avY = pillY + pillH * 0.5;
          ctx.save();
          ctx.beginPath();
          ctx.arc(avX, avY, avR, 0, Math.PI * 2);
          ctx.fillStyle = '#facc15';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(avX, avY, avR - 1.5, 0, Math.PI * 2);
          ctx.clip();
          drawImageCover(ctx, job.avatarImg, avX - avR, avY - avR, avR * 2, avR * 2);
          ctx.restore();

          // Prompt text
          ctx.fillStyle = '#fef08a';
          ctx.font = '900 10px "Segoe UI", Arial, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(`💬 @${job.name.slice(0, 12)} KETIK KOMENTAR DI CHAT!`, pillX + 38, pillY + pillH * 0.38);
          ctx.fillStyle = '#94a3b8';
          ctx.font = '700 8.5px "Segoe UI", Arial, sans-serif';
          ctx.fillText(`Gift ${job.giftName} — teks akan tampil di bodi kendaraan`, pillX + 38, pillY + pillH * 0.72);

          // Countdown pill on right
          const cdX = pillX + pillW - 36;
          const cdY = pillY + 7;
          drawRoundRectPath(ctx, cdX, cdY, 28, 24, 10);
          ctx.fillStyle = '#f59e0b';
          ctx.fill();
          ctx.fillStyle = '#090d16';
          ctx.font = '900 11px "Segoe UI", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${secLeft}d`, cdX + 14, cdY + 12.5);
          ctx.restore();
        }

        // Blinking amber turn signals ("lampu sein") when truck or bus is arriving OR departing!
        if ((v.phase === 'entering' || v.phase === 'leaving') && v.spec.turnSignals) {
          const blinkOn = (Math.floor(timeSec * 3.0) % 2) === 0;
          if (blinkOn) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (const sig of v.spec.turnSignals) {
              const lx = v.x + drawW * sig.rx;
              const ly = vy + drawH * sig.ry;
              const outerR = sig.r * 2.7;
              // Soft volumetric amber halo
              const halo = ctx.createRadialGradient(lx, ly, sig.r * 0.2, lx, ly, outerR);
              halo.addColorStop(0, 'rgba(254, 240, 138, 0.96)');
              halo.addColorStop(0.32, 'rgba(251, 146, 60, 0.84)');
              halo.addColorStop(0.7, 'rgba(234, 88, 12, 0.34)');
              halo.addColorStop(1, 'rgba(234, 88, 12, 0)');
              ctx.fillStyle = halo;
              ctx.beginPath();
              ctx.arc(lx, ly, outerR, 0, Math.PI * 2);
              ctx.fill();

              // Bright incandescent amber lamp core
              ctx.fillStyle = '#fef9c3';
              ctx.beginPath();
              ctx.arc(lx, ly, sig.r * 0.45, 0, Math.PI * 2);
              ctx.fill();

              // Wet concrete amber reflection under front & rear corner turn signals
              if (sig.castFloor) {
                const floorY = v.y + drawH + 10;
                const flGrad = ctx.createRadialGradient(lx, floorY, 2, lx, floorY, 28);
                flGrad.addColorStop(0, 'rgba(251, 146, 60, 0.34)');
                flGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
                ctx.fillStyle = flGrad;
                ctx.beginPath();
                ctx.ellipse(lx, floorY, 28, 9, 0, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            ctx.restore();
          }
        }
      }

      // 4) Mud drips, rich 3D soap foam suds & water splashes
      ctx.save();
      for (const d of mudDrips) {
        ctx.strokeStyle = `rgba(74, 42, 16, ${Math.min(0.75, d.life)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x, d.y + d.len);
        ctx.stroke();
      }
      for (const f of foams) {
        const alpha = Math.min(0.92, f.life * 1.15);
        // Frothy white soap bubble body with soft cyan underside shadow & crisp specular glint
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.88})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();

        if (f.isBodyFoam) {
          ctx.strokeStyle = `rgba(186, 230, 253, ${alpha * 0.65})`;
          ctx.lineWidth = 0.9;
          ctx.stroke();
          // Tiny secondary clinging bubble beside main sud
          ctx.fillStyle = `rgba(248, 250, 252, ${alpha * 0.78})`;
          ctx.beginPath();
          ctx.arc(f.x + f.r * 0.68, f.y + f.r * 0.35, f.r * 0.56, 0, Math.PI * 2);
          ctx.fill();
          // Glossy specular bubble highlight dot
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
          ctx.beginPath();
          ctx.arc(f.x - f.r * 0.28, f.y - f.r * 0.28, Math.max(0.8, f.r * 0.28), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (const p of droplets) {
        ctx.fillStyle = `rgba(224, 242, 254, ${Math.min(0.9, p.life * 1.6)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Sparkle stars on clean reveal
      for (const s of sparkles) {
        const a = Math.sin((s.life / s.maxLife) * Math.PI);
        ctx.fillStyle = `rgba(254, 249, 195, ${Math.max(0, a)})`;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y - s.size);
        ctx.lineTo(s.x + s.size * 0.25, s.y - s.size * 0.25);
        ctx.lineTo(s.x + s.size, s.y);
        ctx.lineTo(s.x + s.size * 0.25, s.y + s.size * 0.25);
        ctx.lineTo(s.x, s.y + s.size);
        ctx.lineTo(s.x - s.size * 0.25, s.y + s.size * 0.25);
        ctx.lineTo(s.x - s.size, s.y);
        ctx.lineTo(s.x - s.size * 0.25, s.y - s.size * 0.25);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 5) Worker + Live Rubber Hose + High-Pressure Spray Jet (Foreground!)
      drawWorkerAndHoseAndSpray(timeSec);
    }

    function loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const timeSec = now * 0.001;
      update(dt, timeSec);
      render(timeSec);
      requestAnimationFrame(loop);
    }

    // =========================================================================
    // 12. UNIFIED LIVE EVENT HANDLERS (ANDROID BRIDGE + SOCKET.IO + DEDUPE)
    // =========================================================================
    const recentEventMap = new Map();
    function isDuplicateEvent(key, windowMs) {
      const now = Date.now();
      const prev = recentEventMap.get(key);
      if (prev && (now - prev) < windowMs) return true;
      recentEventMap.set(key, now);
      if (recentEventMap.size > 220) {
        const oldest = recentEventMap.keys().next().value;
        recentEventMap.delete(oldest);
      }
      return false;
    }

    function extractUid(d) {
      return String((d && (d.uniqueId || d.username || d.nickname || d.userId)) || '').replace(/^@+/, '').trim();
    }

    function extractNick(d) {
      return String((d && (d.nickname || d.uniqueId || d.username)) || 'Penonton').replace(/^@+/, '').trim();
    }

    function extractAvatar(d) {
      if (!d) return '';
      return d.profilePic || d.profilePictureUrl || d.userAvatar || d.avatarUrl || d.avatar || (d.user && (d.user.profilePictureUrl || d.user.profilePic)) || '';
    }

    function setOnlineIndicator(online) {
      const dot = document.getElementById('liveDot');
      if (dot) dot.classList.toggle('online', !!online);
    }

    function handleIncomingLiveEvent(type, rawPayload) {
      let data = rawPayload;
      if (typeof rawPayload === 'string') {
        try { data = JSON.parse(rawPayload); } catch (_) { return; }
      }
      if (!data) return;

      const uid = extractUid(data);
      const nick = extractNick(data);
      const avatar = extractAvatar(data);

      if (type === 'viewer-join' || type === 'member' || type === 'join') {
        if (!uid) return;
        if (isDuplicateEvent(`join:${uid}`, 8000)) return;
        pushTicker(`>> 👋 SELAMAT DATANG @${nick.toUpperCase()} DI CUCI STEAM TRUK & BUS <<`);
        if (settings.joinFillsSlot) {
          addLikeSlotViewer(uid, nick, avatar, 0, 'join');
        }
        return;
      }

      if (type === 'like') {
        if (!uid) return;
        const cnt = Math.max(1, Number(data.likeCount || data.count || 1) || 1);
        if (isDuplicateEvent(`like:${uid}:${cnt}`, 600)) return;
        addLikeSlotViewer(uid, nick, avatar, cnt, 'like');
        return;
      }

      if (type === 'chat' || type === 'comment') {
        if (!uid) return;
        const txt = String(data.comment || data.message || data.text || '').trim();
        if (!txt) return;
        if (isDuplicateEvent(`chat:${uid}:${txt}`, 1400)) return;
        const uidKey = uid.toLowerCase();
        const nickKey = String(nick || '').toLowerCase();
        const now = Date.now();
        viewerLastComment.set(uidKey, { text: txt, ts: now });
        if (nickKey) viewerLastComment.set(nickKey, { text: txt, ts: now });

        // Check if this viewer currently has an active or queued VIP Gift with allowChatText=true (e.g. Donat)!
        let appliedToVip = false;
        const matchesJob = (j) => {
          if (!j || !j.allowChatText) return false;
          const jUid = String(j.uid || '').toLowerCase();
          const jName = String(j.name || '').toLowerCase();
          return (jUid && (jUid === uidKey || jUid === nickKey)) || (jName && (jName === uidKey || jName === nickKey));
        };

        if (vehicle && vehicle.mode === 'vip_gift' && matchesJob(vehicle.vipJob)) {
          vehicle.vipJob.quote = formatQuoteLines(txt.toUpperCase());
          vehicle.vipJob.hasCustomChatText = true;
          if (vehicle.vipJob.waitingForChat) {
            vehicle.vipJob.waitingForChat = false;
            worker.pendingWork = Math.max(worker.pendingWork, 16);
          }
          playPopSfx(true);
          pushTicker(`>> 💬 KOMENTAR @${nick.toUpperCase()} TAMPIL DI BODI: "${txt.toUpperCase().slice(0, 34)}" <<`);
          appliedToVip = true;
        }

        for (let i = 0; i < giftQueue.length; i++) {
          const qj = giftQueue[i];
          if (matchesJob(qj)) {
            qj.quote = formatQuoteLines(txt.toUpperCase());
            qj.hasCustomChatText = true;
            qj.waitingForChat = false;
            if (!appliedToVip) {
              pushTicker(`>> 💬 KOMENTAR ANTREAN GIFT @${nick.toUpperCase()} TERSIMPAN! <<`);
              appliedToVip = true;
            }
          }
        }

        if (!appliedToVip) {
          pushTicker(`>> 💬 @${nick.toUpperCase()}: ${txt.toUpperCase().slice(0, 40)} <<`);
        }
        return;
      }

      if (type === 'gift') {
        if (data.giftType === 1 && data.repeatEnd === false) return;
        const gName = String(data.giftName || data.name || 'Gift');
        const rep = Math.max(1, Number(data.repeatCount || data.giftCount || 1) || 1);
        const unitCoins = Math.max(1, Number(data.diamondCount ?? data.coinCount ?? data.coins ?? 1) || 1);
        const totalCoins = unitCoins * rep;
        if (isDuplicateEvent(`gift:${uid}:${gName}:${rep}:${totalCoins}`, 1200)) return;
        enqueueGiftFullBody(uid || nick, nick, avatar, gName, rep, totalCoins);
      }
    }

    // Native Android WebView Event Bridge (FloatingChatService)
    window.triggerSocketEvent = function(type, rawData) {
      setOnlineIndicator(true);
      handleIncomingLiveEvent(type, rawData);
    };

    // Socket.IO connection (if available)
    if (typeof io === 'function' && SERVER_HOST) {
      try {
        const socket = io(SERVER_HOST, {
          query: { room: ROOM },
          transports: ['websocket', 'polling'],
          reconnection: true
        });
        socket.on('connect', () => {
          setOnlineIndicator(true);
          if (ROOM) socket.emit('join-room', { room: ROOM });
        });
        socket.on('disconnect', () => setOnlineIndicator(false));
        ['viewer-join', 'member', 'join', 'like', 'chat', 'comment', 'gift'].forEach(ev => {
          socket.on(ev, (d) => handleIncomingLiveEvent(ev, d));
        });
      } catch (_) {}
    }

    // =========================================================================
    // 13. HOST SIMULATOR & DEMO MODE CONTROLS
    // =========================================================================
    const DEMO_NAMES = [
      'sativaindc', 'rudisetiyawan', 'jokoadipraja', 'mencarICinta',
      'sanggarage', 'putracokro', 'dexwan_id', 'boss_pantura', 'mbak_yanti', 'kang_oleng'
    ];
    const DEMO_GIFTS = [
      { name: 'Rose', coins: 1 },
      { name: 'Kopi', coins: 1 },
      { name: 'Jari Hati', coins: 5 },
      { name: 'Donat', coins: 30 },
      { name: 'Corgi', coins: 299 }
    ];

    let demoViewerCursor = 0;
    function pickFreshDemoName() {
      const name = DEMO_NAMES[demoViewerCursor % DEMO_NAMES.length];
      demoViewerCursor++;
      return name;
    }

    window.simLike = function() {
      const name = pickFreshDemoName();
      addLikeSlotViewer(name, name, '', 5 + Math.floor(Math.random() * 15), 'like');
    };

    window.simGift = function() {
      const name = pickFreshDemoName();
      const g = DEMO_GIFTS[Math.floor(Math.random() * DEMO_GIFTS.length)];
      enqueueGiftFullBody(name, name, '', g.name, 1, g.coins);
    };

    window.simGiftVehicle = function(vType) {
      const name = pickFreshDemoName();
      const isBus = vType === 'bus';
      const giftLabel = isBus ? 'Donat' : (vType === 'truck_bak' ? 'Finger Heart' : 'Rose');
      const coins = isBus ? 30 : (vType === 'truck_bak' ? 5 : 1);
      const forcedRule = {
        enabled: true,
        giftId: isBus ? 'donat' : 'fingerheart',
        matchMode: 'both',
        minCoins: coins,
        vehicleType: vType,
        washBoost: 'turbo',
        allowChatText: false,
        customQuote: ''
      };
      enqueueGiftFullBody(name, name, '', giftLabel, 1, coins, true, forcedRule);
      window.toggleHostDrawer(false);
    };

    window.simJoin = function() {
      const name = pickFreshDemoName();
      if (settings.joinFillsSlot) {
        addLikeSlotViewer(name, name, '', 0, 'join');
      } else {
        handleIncomingLiveEvent('viewer-join', { uniqueId: name, nickname: name, profilePic: '' });
      }
      window.toggleHostDrawer(false);
    };

    window.simChat = function() {
      const inp = document.getElementById('simChatInput');
      const rawTxt = inp ? inp.value.trim() : '';
      const txt = rawTxt || 'SALAM PANTURA GASPOLL BOSS!';
      // Target currently waiting Gift-Chat sender if active, else last demo viewer
      let targetName = DEMO_NAMES[(Math.max(0, demoViewerCursor - 1)) % DEMO_NAMES.length];
      if (vehicle && vehicle.mode === 'vip_gift' && vehicle.vipJob && vehicle.vipJob.allowChatText) {
        targetName = vehicle.vipJob.name;
      } else if (giftQueue.length > 0 && giftQueue[0].allowChatText) {
        targetName = giftQueue[0].name;
      }
      handleIncomingLiveEvent('chat', { uniqueId: targetName, nickname: targetName, comment: txt });
      if (inp) inp.value = '';
      window.toggleHostDrawer(false);
    };

    const CYCLE_ALL_VEHICLES = ['motor', 'truck_bak', 'bus', 'truck'];
    let manualCycleIdx = 0;
    window.forceNextVehicle = function() {
      if (giftQueue.length > 0) {
        spawnNewVehicle(giftQueue.shift());
      } else {
        manualCycleIdx = (manualCycleIdx + 1) % CYCLE_ALL_VEHICLES.length;
        spawnNewVehicle(null, CYCLE_ALL_VEHICLES[manualCycleIdx]);
      }
      window.toggleHostDrawer(false);
    };

    window.resetLeaderboard = function() {
      sultanMap.clear();
      giftQueue.length = 0;
      pendingJoinQueue.length = 0;
    };

    let demoRunning = false;
    let demoTimer = null;

    window.toggleDemoMode = function() {
      demoRunning = !demoRunning;
      const btn = document.getElementById('btnDemoToggle');
      if (btn) {
        btn.textContent = demoRunning ? '🛑 Hentikan Mode Demo' : '🎮 Mulai Mode Demo Otomatis';
        btn.className = demoRunning ? 'act-btn red full' : 'act-btn green full';
      }
      if (demoRunning) {
        window.simJoin();
        demoTimer = setInterval(() => {
          if (!demoRunning) return;
          const r = Math.random();
          if (r < 0.50) window.simJoin();
          else if (r < 0.82) window.simLike();
          else window.simGift();
        }, 2100);
      } else if (demoTimer) {
        clearInterval(demoTimer);
        demoTimer = null;
      }
    };

    function getStageCoords(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        sx: ((e.clientX - rect.left) / rect.width) * STAGE_W,
        sy: ((e.clientY - rect.top) / rect.height) * STAGE_H
      };
    }

    // Host interactive spray: point cursor/touch on floor to wash dirty floor, or tap vehicle to test wash
    canvas.addEventListener('pointerdown', (e) => {
      ensureAudio();
      const drawer = document.getElementById('hostDrawer');
      if (drawer && drawer.classList.contains('open')) {
        drawer.classList.remove('open');
        return;
      }
      const { sx, sy } = getStageCoords(e);
      if (sy >= FLOOR_MUD_Y && sy <= FLOOR_MUD_Y + FLOOR_MUD_H) {
        hostFloorAim.active = true;
        hostFloorAim.isDragging = true;
        hostFloorAim.x = sx;
        hostFloorAim.y = sy;
        hostFloorAim.lastMoveTs = performance.now();
        return;
      }
      if (!vehicle || vehicle.phase !== 'washing') return;
      if (sy > 240 && sy < FLOOR_MUD_Y) {
        hostFloorAim.active = false;
        hostFloorAim.isDragging = false;
        worker.pendingWork = Math.max(worker.pendingWork, 2.2);
        worker.targetSprayX = sx;
        worker.targetSprayY = sy;
        worker.sprayX = sx;
        worker.sprayY = sy;
        updateWorkerStanceForTarget(sx);
        blastMudAt(sx, sy, 36);
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      const drawer = document.getElementById('hostDrawer');
      if (drawer && drawer.classList.contains('open')) return;
      const { sx, sy } = getStageCoords(e);
      const isFloorZone = (sy >= FLOOR_MUD_Y && sy <= FLOOR_MUD_Y + FLOOR_MUD_H);
      if (e.pointerType === 'mouse' || hostFloorAim.isDragging) {
        if (isFloorZone) {
          hostFloorAim.active = true;
          hostFloorAim.x = sx;
          hostFloorAim.y = sy;
          hostFloorAim.lastMoveTs = performance.now();
        } else {
          hostFloorAim.active = false;
        }
      }
    });

    function stopHostFloorDrag(e) {
      hostFloorAim.isDragging = false;
      if (e && e.pointerType !== 'mouse') {
        hostFloorAim.active = false;
      }
    }
    canvas.addEventListener('pointerup', stopHostFloorDrag);
    canvas.addEventListener('pointercancel', stopHostFloorDrag);
    canvas.addEventListener('pointerleave', () => {
      hostFloorAim.active = false;
      hostFloorAim.isDragging = false;
    });

    // Boot
    loadSettings();
    seedFloorMud(0.95);
    spawnNewVehicle(null);
    requestAnimationFrame(loop);
  })();

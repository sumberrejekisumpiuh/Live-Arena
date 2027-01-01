(function () {
  if (
    window.location.protocol === 'file:' ||
    window.location.hostname === 'appassets.androidplatform.net'
  ) {
    return;
  }

  var AUTH_KEY = 'live_arena_web_auth';
  var FIRESTORE_BASE =
    'https://firestore.googleapis.com/v1/projects/gametiktok-2d9f1/databases/(default)/documents';
  var BACKEND_URL = atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=');

  var GAME_PERM_MAP = {
    'gangsing.html': ['gangsing'],
    'gearwars.html': ['gearwars'],
    'voting.html': ['voting'],
    'buble2.html': ['buble2'],
    'royalebattle.html': ['royalebattle'],
    'fpsgraffiti.html': ['fpsgraffiti'],
    'fpsbullet.html': ['fpsbullet'],
    'printerthermal.html': ['printer', 'printerthermal'],
    'printercnc.html': ['printercnc'],
    'printercanon.html': ['printercanon'],
    'simulasihaji.html': ['simulasihaji'],
    'simulasidesa.html': ['simulasidesa'],
    'stringart.html': ['stringart'],
    'adulayang.html': ['adulayang'],
    'ramalzodiak.html': ['ramalzodiak'],
    'taliekstrem.html': ['taliekstrem'],
    'balapmotor.html': ['balapmotor'],
    'cucisteam.html': ['cucisteam']
  };

  var pathLower = String(window.location.pathname || '').toLowerCase();
  var fileName = pathLower.split('/').pop() || '';
  var requiredPerms = GAME_PERM_MAP[fileName] || null;
  var isNestedPrinter = pathLower.indexOf('/printer/') !== -1;
  var loginHref = isNestedPrinter ? '../index.html' : './index.html';

  var urlParams = new URLSearchParams(window.location.search);
  var obsKeyParam = String(urlParams.get('obs_key') || '').trim();

  function getStoredAuth() {
    try {
      window.localStorage.removeItem(AUTH_KEY);
    } catch (e) {}

    var raw = null;
    try {
      raw = window.sessionStorage.getItem(AUTH_KEY);
    } catch (e) {}

    if (!raw) return null;
    try {
      var parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed.pin === 'string' &&
        parsed.pin.trim().length > 0 &&
        (!parsed.expiresAt || Number(parsed.expiresAt) > Date.now())
      ) {
        return { pin: parsed.pin.trim(), expiresAt: Number(parsed.expiresAt || 0) };
      }
    } catch (e) {}
    return null;
  }

  function clearStoredAuth() {
    try {
      window.sessionStorage.removeItem(AUTH_KEY);
      window.sessionStorage.removeItem('live_arena_session_host');
    } catch (e) {}
    try {
      window.localStorage.removeItem(AUTH_KEY);
    } catch (e) {}
  }

  var accessSettled = false;
  var overlayStateToken = 0;
  var pendingMountFn = null;

  function clearPendingMount() {
    if (pendingMountFn) {
      try {
        document.removeEventListener('DOMContentLoaded', pendingMountFn);
      } catch (e) {}
      pendingMountFn = null;
    }
  }

  function ensureVeilStyle() {
    if (document.getElementById('__web_guard_veil_style__')) return;
    var style = document.createElement('style');
    style.id = '__web_guard_veil_style__';
    style.textContent =
      'html, body { overflow: hidden !important; background: #070a11 !important; }' +
      'body > *:not(#__web_access_guard__) { display: none !important; visibility: hidden !important; pointer-events: none !important; }';
    (document.head || document.documentElement).appendChild(style);
  }

  function renderOverlay(mode, title, message, showLoginBtn) {
    if (mode === 'checking' && accessSettled) return;
    overlayStateToken += 1;
    var token = overlayStateToken;
    clearPendingMount();
    ensureVeilStyle();

    var mount = function () {
      if (token !== overlayStateToken) return;
      if (mode === 'checking' && accessSettled) return;

      var parent = document.body || document.documentElement;
      if (!parent) return;

      var existing = document.getElementById('__web_access_guard__');
      if (!existing) {
        existing = document.createElement('div');
        existing.id = '__web_access_guard__';
        parent.appendChild(existing);
      }
      existing.setAttribute(
        'style',
        'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;' +
          'padding:24px;background:radial-gradient(circle at 20% 20%,rgba(56,189,248,0.12),transparent 42%),' +
          'radial-gradient(circle at 80% 80%,rgba(255,44,85,0.14),transparent 42%),#070a11;' +
          'color:#f8fafc;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;text-align:center;'
      );

      var iconHtml =
        mode === 'checking'
          ? '<div style="width:44px;height:44px;margin:0 auto 14px;border-radius:50%;border:3px solid rgba(56,189,248,0.25);border-top-color:#38bdf8;animation:__wgSpin 0.9s linear infinite;"></div>'
          : '<div style="width:58px;height:58px;margin:0 auto 14px;border-radius:16px;display:grid;place-items:center;font-size:28px;background:rgba(255,44,85,0.16);border:1px solid rgba(255,44,85,0.45);">🔒</div>';

      var btnHtml = showLoginBtn
        ? '<a href="' +
          loginHref +
          '" target="_top" style="display:inline-flex;align-items:center;justify-content:center;gap:8px;margin-top:16px;padding:11px 20px;border-radius:11px;background:linear-gradient(135deg,#0ea5e9,#2563eb);color:#fff;font-weight:700;font-size:13.5px;text-decoration:none;box-shadow:0 10px 24px rgba(14,165,233,0.35);">Masuk / Login Sekarang</a>'
        : '';

      existing.innerHTML =
        '<style>@keyframes __wgSpin{to{transform:rotate(360deg);}}</style>' +
        '<div style="width:100%;max-width:420px;background:rgba(14,20,34,0.95);border:1px solid rgba(148,163,184,0.22);border-radius:18px;padding:28px 22px;box-shadow:0 24px 70px rgba(0,0,0,0.75);">' +
        iconHtml +
        '<h2 style="margin:0 0 8px;font-size:18px;font-weight:800;color:#fff;">' +
        title +
        '</h2>' +
        '<p style="margin:0;font-size:13px;line-height:1.55;color:#94a3b8;">' +
        message +
        '</p>' +
        btnHtml +
        '</div>';
    };

    if (document.body) {
      mount();
    } else {
      pendingMountFn = function () {
        pendingMountFn = null;
        mount();
      };
      document.addEventListener('DOMContentLoaded', pendingMountFn, { once: true });
    }
  }

  function disableGameRuntime() {
    var dummySocket = {
      connected: false,
      on: function () { return dummySocket; },
      once: function () { return dummySocket; },
      off: function () { return dummySocket; },
      emit: function () { return dummySocket; },
      connect: function () { return dummySocket; },
      disconnect: function () { return dummySocket; },
      removeAllListeners: function () { return dummySocket; }
    };
    try {
      if (window.socket && typeof window.socket.disconnect === 'function') {
        window.socket.disconnect();
      }
    } catch (e) {}
    try {
      Object.defineProperty(window, 'io', {
        value: function () { return dummySocket; },
        writable: false,
        configurable: false
      });
    } catch (e) {
      window.io = function () { return dummySocket; };
    }
    try {
      var media = document.querySelectorAll('audio, video');
      for (var i = 0; i < media.length; i++) {
        media[i].pause();
        media[i].muted = true;
      }
    } catch (e) {}
  }

  function blockAccess(reason, dropAuth) {
    accessSettled = true;
    if (dropAuth) clearStoredAuth();
    disableGameRuntime();
    try {
      window.requestAnimationFrame = function () { return 0; };
    } catch (e) {}
    renderOverlay('denied', 'Akses Ditolak', reason, true);
    var sweep = function () {
      try {
        var children = document.body ? document.body.children : [];
        for (var i = children.length - 1; i >= 0; i--) {
          if (children[i].id !== '__web_access_guard__') {
            children[i].remove();
          }
        }
      } catch (e) {}
    };
    if (document.body) sweep();
    document.addEventListener('DOMContentLoaded', sweep, { once: true });
    if (typeof MutationObserver === 'function') {
      try {
        var obs = new MutationObserver(sweep);
        obs.observe(document.documentElement, { childList: true, subtree: true });
      } catch (e) {}
    }
  }

  function allowAccess() {
    accessSettled = true;
    overlayStateToken += 1;
    clearPendingMount();
    var notifyLayout = function () {
      try {
        if (typeof window.__applyResponsive916Stage === 'function') {
          window.__applyResponsive916Stage();
        }
      } catch (e) {}
      try {
        if (typeof window.updateCanvasSize === 'function') {
          window.updateCanvasSize();
        }
      } catch (e) {}
      try {
        window.dispatchEvent(new Event('resize'));
      } catch (e) {}
    };
    var cleanup = function () {
      var style = document.getElementById('__web_guard_veil_style__');
      if (style) style.remove();
      var overlay = document.getElementById('__web_access_guard__');
      if (overlay) overlay.remove();
      notifyLayout();
    };
    cleanup();
    setTimeout(cleanup, 0);
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(notifyLayout);
    }
  }

  function decodeFirestoreValue(val) {
    if (!val || typeof val !== 'object') return undefined;
    if ('stringValue' in val) return val.stringValue;
    if ('booleanValue' in val) return Boolean(val.booleanValue);
    if ('integerValue' in val) return Number(val.integerValue);
    if ('doubleValue' in val) return Number(val.doubleValue);
    if ('nullValue' in val) return null;
    if ('mapValue' in val) {
      var out = {};
      var fields = (val.mapValue && val.mapValue.fields) || {};
      var keys = Object.keys(fields);
      for (var i = 0; i < keys.length; i++) {
        out[keys[i]] = decodeFirestoreValue(fields[keys[i]]);
      }
      return out;
    }
    if ('arrayValue' in val) {
      var arr = (val.arrayValue && val.arrayValue.values) || [];
      return arr.map(decodeFirestoreValue);
    }
    return undefined;
  }

  function decodeFirestoreDoc(docJson) {
    var out = {};
    var fields = (docJson && docJson.fields) || {};
    var keys = Object.keys(fields);
    for (var i = 0; i < keys.length; i++) {
      out[keys[i]] = decodeFirestoreValue(fields[keys[i]]);
    }
    if (!out.pin && docJson && docJson.name) {
      out.pin = String(docJson.name).split('/').pop() || '';
    }
    return out;
  }

  function isDateExpired(expireDate) {
    if (!expireDate) return false;
    var parts = String(expireDate).trim().split('-');
    if (parts.length !== 3) return false;
    var y = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    var d = parseInt(parts[2], 10);
    if (isNaN(y) || isNaN(m) || isNaN(d)) return false;
    var expiry = new Date(y, m - 1, d, 23, 59, 59, 999);
    return expiry.getTime() < Date.now();
  }

  function normalizeUser(u) {
    return String(u || '').replace(/@/g, '').trim().toLowerCase();
  }

  async function fetchWithTimeout(url, options, timeoutMs) {
    var ms = timeoutMs || 12000;
    if (typeof AbortController === 'function') {
      var controller = new AbortController();
      var timer = setTimeout(function () {
        try { controller.abort(); } catch (e) {}
      }, ms);
      var merged = Object.assign({}, options || {}, { signal: controller.signal });
      try {
        return await fetch(url, merged);
      } finally {
        clearTimeout(timer);
      }
    }
    return await Promise.race([
      fetch(url, options || {}),
      new Promise(function (_, reject) {
        setTimeout(function () {
          reject(new Error('Request timeout'));
        }, ms);
      })
    ]);
  }

  async function enrichLiveConfigUsername(pin, docData) {
    if (!docData || docData.username || docData.room) return docData;
    try {
      var cfgRes = await fetchWithTimeout(
        FIRESTORE_BASE +
          '/hosts/' +
          encodeURIComponent(pin) +
          '/settings/live_config',
        { cache: 'no-store' },
        8000
      );
      if (cfgRes.ok) {
        var cfgData = decodeFirestoreDoc(await cfgRes.json());
        if (cfgData.tiktokUsername) {
          docData.username = cfgData.tiktokUsername;
        }
      }
    } catch (e) {}
    return docData;
  }

  async function fetchHostByObsKey(obsKey) {
    try {
      var res = await fetchWithTimeout(
        FIRESTORE_BASE + ':runQuery',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify({
            structuredQuery: {
              from: [{ collectionId: 'hosts' }],
              where: {
                fieldFilter: {
                  field: { fieldPath: 'obsKey' },
                  op: 'EQUAL',
                  value: { stringValue: obsKey }
                }
              },
              limit: 1
            }
          })
        },
        12000
      );
      if (!res.ok) return null;
      var rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0 || !rows[0].document) {
        return { notFound: true };
      }
      var docData = decodeFirestoreDoc(rows[0].document);
      if (String(docData.obsKey || '').trim() !== obsKey) {
        return { notFound: true };
      }
      docData = await enrichLiveConfigUsername(docData.pin, docData);
      return { host: docData };
    } catch (e) {
      return null;
    }
  }

  async function fetchHostFromFirestore(pin) {
    try {
      var res = await fetchWithTimeout(
        FIRESTORE_BASE + '/hosts/' + encodeURIComponent(pin),
        { cache: 'no-store' },
        10000
      );
      if (res.status === 404) {
        return { notFound: true };
      }
      if (!res.ok) return null;
      var docData = decodeFirestoreDoc(await res.json());
      docData = await enrichLiveConfigUsername(pin, docData);
      return { host: docData };
    } catch (e) {
      return null;
    }
  }

  async function fetchHostFromBackend(pin) {
    try {
      var res = await fetchWithTimeout(
        BACKEND_URL + '/api/login?source=web',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin: pin, isAndroid: false, source: 'web' })
        },
        12000
      );
      if (res.status === 401 || res.status === 403) {
        return { notFound: true };
      }
      if (!res.ok) return null;
      var data = await res.json();
      if (!data || !data.success) return { notFound: true };
      return {
        host: {
          pin: pin,
          name: data.hostName || 'Host',
          username: data.room || data.username || '',
          expireDate: data.expireDate || '',
          status: data.status || 'active',
          role: data.role || 'user',
          permissions: data.permissions || {}
        }
      };
    } catch (e) {
      return null;
    }
  }

  // 1. Require either active session login OR obs_key token in URL
  var auth = getStoredAuth();
  if (!auth && !obsKeyParam) {
    blockAccess(
      'Anda harus login menggunakan PIN Host terlebih dahulu atau membuka melalui URL resmi OBS.',
      true
    );
    return;
  }

  // 2. Show verification curtain and check live Host + permission in Firebase
  renderOverlay(
    'checking',
    obsKeyParam ? 'Memverifikasi Token OBS...' : 'Memverifikasi Hak Akses...',
    'Mengecek status akun Host dan izin mini-game Anda.',
    false
  );

  (async function verifyHost() {
    var result = null;
    var pin = auth ? auth.pin : '';

    if (obsKeyParam) {
      result = await fetchHostByObsKey(obsKeyParam);
      if (!result) {
        blockAccess(
          'Gagal memverifikasi Token OBS ke server database. Coba refresh Browser Source.',
          false
        );
        return;
      }
      if (result.notFound || !result.host) {
        blockAccess(
          'Token OBS tidak valid atau sudah direset. Silakan login di web lalu klik "Salin URL OBS" terbaru.',
          false
        );
        return;
      }
      pin = String(result.host.pin || '').trim();
    } else {
      result = await fetchHostFromFirestore(pin);
      if (!result) {
        result = await fetchHostFromBackend(pin);
      }
      if (!result) {
        blockAccess(
          'Gagal memverifikasi hak akses ke server database. Silakan login ulang.',
          false
        );
        return;
      }
      if (result.notFound || !result.host) {
        blockAccess('PIN Host tidak ditemukan atau sudah dihapus.', true);
        return;
      }
    }

    var host = result.host;
    var role = String(host.role || 'user').toLowerCase();
    var isAdmin = role === 'admin';

    if (!isAdmin) {
      var status = String(host.status || 'active').toLowerCase();
      if (status !== 'active') {
        blockAccess(
          'Akun Host Anda sedang dinonaktifkan oleh Admin.',
          !obsKeyParam
        );
        return;
      }

      if (isDateExpired(host.expireDate)) {
        blockAccess(
          'Masa aktif akun Host Anda sudah habis (' + host.expireDate + ').',
          !obsKeyParam
        );
        return;
      }

      if (requiredPerms && requiredPerms.length > 0) {
        var perms =
          host.permissions && typeof host.permissions === 'object'
            ? host.permissions
            : {};
        var hasPerm = requiredPerms.some(function (k) {
          return perms[k] === true || String(perms[k]) === 'true';
        });
        if (!hasPerm) {
          blockAccess(
            'Akun ini belum memiliki hak akses untuk memainkan mini-game ini. Hubungi Admin.',
            false
          );
          return;
        }
      }

      var urlRoom = normalizeUser(urlParams.get('room'));
      var hostRoom = normalizeUser(host.username || host.room);

      if (hostRoom) {
        if (!urlRoom) {
          urlParams.set('room', hostRoom);
          window.location.replace(
            window.location.pathname +
              '?' +
              urlParams.toString() +
              window.location.hash
          );
          return;
        }
        if (urlRoom !== hostRoom) {
          blockAccess(
            'Room @' +
              urlRoom +
              ' tidak sesuai dengan pemilik akun Host (@' +
              hostRoom +
              ').',
            false
          );
          return;
        }
      } else if (urlRoom && urlRoom !== 'demo_' + pin.toLowerCase()) {
        blockAccess(
          'Username TikTok Host belum diatur untuk room @' + urlRoom + '.',
          false
        );
        return;
      }
    }

    allowAccess();
  })().catch(function () {
    blockAccess(
      'Terjadi gangguan saat memverifikasi akses. Silakan muat ulang halaman.',
      false
    );
  });
})();

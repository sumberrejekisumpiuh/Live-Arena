const urlParams = new URLSearchParams(window.location.search);
  const ROOM = (urlParams.get('room') || '').replace(/^@+/, '').trim();
  const SERVER_HOST = urlParams.get('server') || atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=');
  console.log('ROOM:', ROOM, 'SERVER:', SERVER_HOST);

/* =======================================================
   1. INITIALIZE SOCKET & GLOBAL VARIABLES
======================================================= */
const socket = (typeof io === 'function')
  ? io(SERVER_HOST, {
      query: { room: ROOM },
      transports: ['websocket','polling'],
      reconnection: true
    })
  : { connected: false, on: () => {}, emit: () => {} };

function proxyImg(url) {
  if (!url || url.trim() === "") return '';
  if (url.includes('placehold.co') || url.includes('picsum.photos') || url.startsWith('data:')) {
    return url;
  }
  if (url.includes('tiktokcdn.com') || url.includes('tiktok.com')) {
    return url; // Buka langsung dari CDN TikTok di HP tanpa lewat Render
  }
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return `${SERVER_HOST}/api/proxy-image?url=${encodeURIComponent(url)}`;
  }
  return url;
}

const userMap = new Map();
const floatingBubbles = [];
const bubbleTextures = {};
let autoLikeInterval = null;

const BUBLE_TRIGGER_META = {
  big_square: {
    label: "🖼️ Foto Besar (Kotak)",
    defaultDurationSec: 5
  },
  floral_frame: {
    label: "🌸 Foto + Frame Bunga",
    defaultDurationSec: 10
  },
  floral_vip: {
    label: "👑 Frame Bunga + VIP",
    defaultDurationSec: 15
  }
};

const defaultGiftRules = [
  { id: "mawar", emoji: "🌹", label: "Mawar", keyword: "mawar, rose, kopi, tiktok, kerucut es krim, kecup jauh, headphone, peluk erat, hug", coins: 1, trigger: "big_square", durationSec: 5 },
  { id: "finger_heart", emoji: "🫰", label: "Finger Heart", keyword: "finger heart, finger_heart, love sign, bola berputar", coins: 5, trigger: "floral_frame", durationSec: 10 },
  { id: "rosa", emoji: "🥀", label: "Rosa", keyword: "rosa", coins: 10, trigger: "floral_vip", durationSec: 15 }
];

let giftRules = [];

const BUBLE_GIFT_RULES_KEY = 'buble_gift_rules_v3';
const BUBLE_PANEL_SETTINGS_KEY = 'buble_panel_settings_v1';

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

function normalizeBubleGiftRules(list) {
  if (!Array.isArray(list) || list.length === 0) {
    return defaultGiftRules.map(r => ({ ...r }));
  }
  return list.map((r, idx) => {
    const triggerKey = BUBLE_TRIGGER_META[r && r.trigger] ? r.trigger : 'big_square';
    const meta = BUBLE_TRIGGER_META[triggerKey];
    const coins = Math.max(1, parseInt(r && r.coins, 10) || 1);
    const dur = Math.max(1, Math.min(180, parseInt(r && r.durationSec, 10) || meta.defaultDurationSec));
    const kw = String((r && (r.keyword || r.label)) || `Gift ${coins}`).trim();
    const label = String((r && r.label) || kw.split(',')[0].trim() || `Gift ${coins}`).trim();
    return {
      id: (r && r.id) ? String(r.id) : `gift_${idx}_${Date.now()}`,
      emoji: String((r && r.emoji) || '🎁'),
      label,
      keyword: kw,
      coins,
      trigger: triggerKey,
      durationSec: dur
    };
  });
}

function persistBubleGiftRules() {
  writePersistentRaw(BUBLE_GIFT_RULES_KEY, JSON.stringify(giftRules));
}

function loadGiftRules() {
  const saved = readPersistentRaw(BUBLE_GIFT_RULES_KEY);
  let loaded = null;
  if (saved) {
    try {
      loaded = JSON.parse(saved);
    } catch (e) {
      loaded = null;
    }
  }
  giftRules = normalizeBubleGiftRules(loaded);
  renderGiftRulesUI();
}

function renderGiftRulesUI() {
  const listEl = document.getElementById('bubleGiftRulesList');
  if (!listEl) return;
  listEl.innerHTML = '';

  giftRules.forEach((rule, idx) => {
    const card = document.createElement('div');
    card.className = 'gift-rule-card';

    const topRow = document.createElement('div');
    topRow.className = 'gift-rule-row';

    const inpLabel = document.createElement('input');
    inpLabel.className = 'gift-rule-input';
    inpLabel.type = 'text';
    inpLabel.placeholder = 'Nama / Keyword Gift (mis. Mawar)';
    inpLabel.value = rule.keyword || rule.label || '';
    inpLabel.title = 'Nama atau kata kunci gift (pisahkan koma)';
    const syncLabel = () => {
      const val = inpLabel.value.trim();
      giftRules[idx].keyword = val;
      giftRules[idx].label = val.split(',')[0].trim() || `Gift ${giftRules[idx].coins} Coin`;
      persistBubleGiftRules();
    };
    inpLabel.oninput = syncLabel;
    inpLabel.onchange = syncLabel;

    const inpCoins = document.createElement('input');
    inpCoins.className = 'gift-rule-num';
    inpCoins.type = 'number';
    inpCoins.min = '1';
    inpCoins.value = String(rule.coins || 1);
    inpCoins.title = 'Jumlah Coin Gift';
    inpCoins.oninput = () => {
      const parsed = parseInt(inpCoins.value, 10);
      if (!isNaN(parsed) && parsed >= 1) {
        giftRules[idx].coins = parsed;
        persistBubleGiftRules();
      }
    };
    inpCoins.onchange = () => {
      giftRules[idx].coins = Math.max(1, parseInt(inpCoins.value, 10) || 1);
      inpCoins.value = String(giftRules[idx].coins);
      persistBubleGiftRules();
    };

    const coinTag = document.createElement('span');
    coinTag.className = 'gift-rule-tag';
    coinTag.textContent = '🪙';

    topRow.appendChild(inpLabel);
    topRow.appendChild(inpCoins);
    topRow.appendChild(coinTag);

    const botRow = document.createElement('div');
    botRow.className = 'gift-rule-row';

    const sel = document.createElement('select');
    sel.className = 'gift-rule-select';
    Object.keys(BUBLE_TRIGGER_META).forEach((key) => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = BUBLE_TRIGGER_META[key].label;
      if (rule.trigger === key) opt.selected = true;
      sel.appendChild(opt);
    });

    const durTag = document.createElement('span');
    durTag.className = 'gift-rule-tag';
    durTag.textContent = '⏱️';

    const inpDur = document.createElement('input');
    inpDur.className = 'gift-rule-dur';
    inpDur.type = 'number';
    inpDur.min = '1';
    inpDur.max = '180';
    inpDur.value = String(rule.durationSec || 5);
    inpDur.title = 'Durasi foto melayang (detik)';
    inpDur.oninput = () => {
      const parsed = parseInt(inpDur.value, 10);
      if (!isNaN(parsed) && parsed >= 1) {
        giftRules[idx].durationSec = Math.min(180, parsed);
        persistBubleGiftRules();
      }
    };
    inpDur.onchange = () => {
      const val = Math.max(1, Math.min(180, parseInt(inpDur.value, 10) || 5));
      giftRules[idx].durationSec = val;
      inpDur.value = String(val);
      persistBubleGiftRules();
    };

    const secTag = document.createElement('span');
    secTag.className = 'gift-rule-tag';
    secTag.textContent = 'dtk';

    sel.onchange = () => {
      const prevMeta = BUBLE_TRIGGER_META[giftRules[idx].trigger] || BUBLE_TRIGGER_META.big_square;
      const nextKey = sel.value;
      const nextMeta = BUBLE_TRIGGER_META[nextKey] || BUBLE_TRIGGER_META.big_square;
      giftRules[idx].trigger = nextKey;
      if (giftRules[idx].durationSec === prevMeta.defaultDurationSec) {
        giftRules[idx].durationSec = nextMeta.defaultDurationSec;
        inpDur.value = String(nextMeta.defaultDurationSec);
      }
      persistBubleGiftRules();
    };

    const btnTest = document.createElement('button');
    btnTest.className = 'gift-rule-mini-btn';
    btnTest.style.background = '#16a34a';
    btnTest.textContent = '▶';
    btnTest.title = 'Test aturan gift ini';
    btnTest.onclick = () => {
      testBubleGiftRule(giftRules[idx]);
    };

    const btnDel = document.createElement('button');
    btnDel.className = 'gift-rule-mini-btn';
    btnDel.style.background = '#dc2626';
    btnDel.textContent = '✕';
    btnDel.title = 'Hapus aturan gift';
    btnDel.onclick = () => {
      if (giftRules.length <= 1) return;
      giftRules.splice(idx, 1);
      persistBubleGiftRules();
      renderGiftRulesUI();
    };

    botRow.appendChild(sel);
    botRow.appendChild(durTag);
    botRow.appendChild(inpDur);
    botRow.appendChild(secTag);
    botRow.appendChild(btnTest);
    botRow.appendChild(btnDel);

    card.appendChild(topRow);
    card.appendChild(botRow);
    listEl.appendChild(card);
  });
}

function addBubleGiftRule() {
  giftRules.push({
    id: `gift_${Date.now()}`,
    emoji: "🎁",
    label: "Gift Baru",
    keyword: "gift baru",
    coins: 20,
    trigger: "floral_vip",
    durationSec: 15
  });
  persistBubleGiftRules();
  renderGiftRulesUI();
}

function resetGiftRules() {
  giftRules = defaultGiftRules.map(r => ({ ...r }));
  persistBubleGiftRules();
  renderGiftRulesUI();
}

loadGiftRules();
window.addEventListener('DOMContentLoaded', loadGiftRules);
window.addEventListener('load', loadGiftRules);

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const gameFrame = document.getElementById('mainGameFrame');

let width = canvas.width = gameFrame.clientWidth || window.innerWidth;
let height = canvas.height = gameFrame.clientHeight || window.innerHeight;

function getBubbleScale() {
  const dim = Math.min(width, height);
  return Math.max(0.35, Math.min(dim / 360, 1.5));
}

function getCrowdBubbleFactor() {
  let smallFloatCount = 0;
  for (let i = 0; i < floatingBubbles.length; i++) {
    if (!floatingBubbles[i].square) smallFloatCount++;
  }
  const crowdCount = userMap.size + smallFloatCount * 0.25;
  if (crowdCount <= 5) return 1.0;
  const factor = 1.0 / (1.0 + Math.pow((crowdCount - 5) / 22, 0.85));
  return Math.max(0.42, Math.min(1.0, factor));
}

let isCameraFloating = false;
let camFloatX = null;
let camFloatY = null;
let camFloatVx = 0;
let camFloatVy = 0;
let camFloatPhase = Math.random() * Math.PI * 2;

function applyCameraFloatUi() {
  const btn = document.getElementById('btnToggleCameraFloat');
  if (!btn) return;
  btn.textContent = isCameraFloating ? '🫧 Melayang: ON' : '🫧 Melayang: OFF';
  btn.style.background = isCameraFloating ? '#0ea5e9' : '#475569';
}

function syncCameraFloatPositionFromDom(resetVelocity = false) {
  const camEl = document.getElementById('cameraWrapper');
  if (!camEl || !gameFrame || fullCameraMode || camEl.classList.contains('hidden')) return;
  const frameRect = gameFrame.getBoundingClientRect();
  const camRect = camEl.getBoundingClientRect();
  const scaleX = frameRect.width > 0 ? (gameFrame.clientWidth / frameRect.width) : 1;
  const scaleY = frameRect.height > 0 ? (gameFrame.clientHeight / frameRect.height) : 1;
  const rawLeft = (camRect.left - frameRect.left) * scaleX;
  const rawTop = (camRect.top - frameRect.top) * scaleY;
  const clamped = typeof clampCameraPosition === 'function'
    ? clampCameraPosition(rawLeft, rawTop)
    : { left: Math.max(0, rawLeft), top: Math.max(0, rawTop) };
  camFloatX = clamped.left;
  camFloatY = clamped.top;
  camEl.style.transform = 'none';
  camEl.style.transition = 'none';
  camEl.style.left = `${camFloatX}px`;
  camEl.style.top = `${camFloatY}px`;
  if (resetVelocity || Math.hypot(camFloatVx, camFloatVy) < 0.25) {
    const moveScale = Math.max(0.82, Math.min(getBubbleScale(), 1.35));
    const speed = (2.1 + Math.random() * 0.6) * moveScale;
    const baseAngles = [0.55, 0.95, 2.2, 2.6, 3.7, 4.1, 5.3, 5.7];
    const angle = baseAngles[Math.floor(Math.random() * baseAngles.length)] + (Math.random() - 0.5) * 0.25;
    camFloatVx = Math.cos(angle) * speed;
    camFloatVy = Math.sin(angle) * speed;
  }
}

function toggleCameraFloat() {
  isCameraFloating = !isCameraFloating;
  applyCameraFloatUi();
  const camEl = document.getElementById('cameraWrapper');
  if (isCameraFloating) {
    if (camEl && !fullCameraMode && !camEl.classList.contains('hidden')) {
      syncCameraFloatPositionFromDom(true);
    }
  } else {
    if (camEl && !fullCameraMode) {
      camEl.style.transition = 'box-shadow 0.2s ease';
    }
  }
  if (typeof savePanelSettings === 'function') {
    savePanelSettings(false);
  }
}
window.toggleCameraFloat = toggleCameraFloat;

function updateFloatingCamera(now, moveScale) {
  if (!isCameraFloating || fullCameraMode || isDragging) return;
  const camEl = document.getElementById('cameraWrapper');
  if (!camEl || !gameFrame || camEl.classList.contains('hidden')) return;

  const frameW = gameFrame.clientWidth || width;
  const frameH = gameFrame.clientHeight || height;
  const camW = camEl.offsetWidth || parseFloat(camEl.style.width) || 110;
  const camH = camEl.offsetHeight || parseFloat(camEl.style.height) || 110;
  if (frameW <= camW + 2 || frameH <= camH + 2) return;

  if (camFloatX === null || camFloatY === null) {
    syncCameraFloatPositionFromDom(true);
  }

  // Belokan organik halus agar kamera melayang natural seperti bubble
  const steer = Math.sin(now * 0.002 + camFloatPhase) * 0.022;
  const cosS = Math.cos(steer);
  const sinS = Math.sin(steer);
  const nvx = camFloatVx * cosS - camFloatVy * sinS;
  const nvy = camFloatVx * sinS + camFloatVy * cosS;
  camFloatVx = nvx;
  camFloatVy = nvy;

  const minCamSpd = 1.6 * moveScale;
  const maxCamSpd = 3.1 * moveScale;
  const spd = Math.hypot(camFloatVx, camFloatVy);
  if (spd < 0.01) {
    const a = 0.6 + Math.random() * 0.8;
    camFloatVx = Math.cos(a) * (2.2 * moveScale);
    camFloatVy = Math.sin(a) * (2.2 * moveScale);
  } else if (spd < minCamSpd) {
    const k = (minCamSpd + 0.2) / spd;
    camFloatVx *= k;
    camFloatVy *= k;
  } else if (spd > maxCamSpd) {
    const k = maxCamSpd / spd;
    camFloatVx *= k;
    camFloatVy *= k;
  }

  camFloatX += camFloatVx;
  camFloatY += camFloatVy;

  const minX = 6;
  const maxX = Math.max(minX, frameW - camW - 6);
  const minY = 10;
  const maxY = Math.max(minY, frameH - camH - 16);
  let bounced = false;

  if (camFloatX < minX) {
    camFloatX = minX;
    camFloatVx = Math.abs(camFloatVx);
    camFloatVy += (Math.random() - 0.5) * 0.45;
    bounced = true;
  } else if (camFloatX > maxX) {
    camFloatX = maxX;
    camFloatVx = -Math.abs(camFloatVx);
    camFloatVy += (Math.random() - 0.5) * 0.45;
    bounced = true;
  }
  if (camFloatY < minY) {
    camFloatY = minY;
    camFloatVy = Math.abs(camFloatVy);
    camFloatVx += (Math.random() - 0.5) * 0.45;
    bounced = true;
  } else if (camFloatY > maxY) {
    camFloatY = maxY;
    camFloatVy = -Math.abs(camFloatVy);
    camFloatVx += (Math.random() - 0.5) * 0.45;
    bounced = true;
  }

  camEl.style.transform = 'none';
  camEl.style.transition = 'none';
  camEl.style.left = `${camFloatX}px`;
  camEl.style.top = `${camFloatY}px`;

  if (bounced && typeof spawnSoapMicroBurst === 'function' && Math.random() < 0.45) {
    const cxCanvas = (camFloatX + camW * 0.5) * (width / Math.max(1, frameW));
    const cyCanvas = (camFloatY + camH * 0.5) * (height / Math.max(1, frameH));
    spawnSoapMicroBurst(cxCanvas, cyCanvas, 1);
  }
}

function getActiveCameraCircleCollider() {
  const camEl = document.getElementById('cameraWrapper');
  if (!camEl || fullCameraMode || camEl.classList.contains('hidden')) {
    return null;
  }
  const frameRect = gameFrame ? gameFrame.getBoundingClientRect() : null;
  const camRect = camEl.getBoundingClientRect();
  if (!frameRect || frameRect.width < 10 || frameRect.height < 10 || camRect.width < 10 || camRect.height < 10) {
    return null;
  }
  const sx = width / frameRect.width;
  const sy = height / frameRect.height;
  const cx = (camRect.left + camRect.width * 0.5 - frameRect.left) * sx;
  const cy = (camRect.top + camRect.height * 0.5 - frameRect.top) * sy;
  const r = Math.max(camRect.width * sx, camRect.height * sy) * 0.5 + 3;
  return { cx, cy, r };
}

function resolveCameraCircleBounce(b, cam, isSquare = false, allowBurst = true) {
  if (!cam) return false;
  let dx = b.x - cam.cx;
  let dy = b.y - cam.cy;
  let dist = Math.hypot(dx, dy);
  const minDist = cam.r + b.radius + (isSquare ? 4 : 2);
  if (dist >= minDist) return false;

  let nx, ny;
  if (dist < 0.001) {
    const fallbackAngle = (b.wobblePhase || Math.random() * Math.PI * 2);
    nx = Math.cos(fallbackAngle);
    ny = Math.sin(fallbackAngle);
  } else {
    nx = dx / dist;
    ny = dy / dist;
  }

  // Dorong keluar lingkaran kamera agar tidak pernah menembus frame kamera
  b.x = cam.cx + nx * (minDist + 1.0);
  b.y = cam.cy + ny * (minDist + 1.0);

  const vn = b.vx * nx + b.vy * ny;
  const curSpd = Math.hypot(b.vx, b.vy);
  const minBounceSpd = Math.max(2.6, curSpd);

  if (vn < 0) {
    // Pantulan elastis sempurna + sedikit sudut pantul agar terasa hidup
    b.vx = b.vx - 2.02 * vn * nx;
    b.vy = b.vy - 2.02 * vn * ny;
    if (!isSquare) {
      const jitter = (Math.random() - 0.5) * 0.55;
      b.vx += -ny * jitter;
      b.vy += nx * jitter;
    }
  } else {
    // Jika kamera digeser menabrak bubble, dorong bubble menjauh dari kamera
    b.vx += nx * Math.max(1.8, minBounceSpd * 0.55);
    b.vy += ny * Math.max(1.8, minBounceSpd * 0.55);
  }

  if (isSquare) {
    b.targetAngle = Math.atan2(b.vy, b.vx);
  }
  b.bouncePulse = 1.0;
  b.bounceAxisX = Math.abs(nx) >= Math.abs(ny) ? -1 : 1;

  if (isCameraFloating && !fullCameraMode && !isDragging && allowBurst) {
    // Reaksi dorongan halus saat bubble menyenggol kamera melayang
    camFloatVx -= nx * 0.25;
    camFloatVy -= ny * 0.25;
  }

  if (allowBurst && Math.random() < 0.4) {
    spawnSoapMicroBurst(cam.cx + nx * cam.r, cam.cy + ny * cam.r, 1);
  }
  return true;
}

function updateCanvasSize() {
  width = canvas.width = gameFrame.clientWidth || window.innerWidth;
  height = canvas.height = gameFrame.clientHeight || window.innerHeight;
  const scale = getBubbleScale();
  const crowdFactor = getCrowdBubbleFactor();
  userMap.forEach(b => {
    const baseR = b.baseRadius || 38;
    b.radius = baseR * scale * crowdFactor;
  });
  floatingBubbles.forEach(b => {
    const baseR = b.baseRadius || (b.square ? 90 : 20);
    const f = b.square ? (0.72 + 0.28 * crowdFactor) : (0.55 + 0.45 * crowdFactor);
    b.radius = baseR * scale * f;
  });
}
window.addEventListener('resize', updateCanvasSize);

let isSpeaking = false;
let ttsQueue = [];
let isBubleTtsMuted = false;
let activeTtsAudio = null;

function stopAllBubleTts() {
    ttsQueue = [];
    isSpeaking = false;
    if (activeTtsAudio) {
        try {
            activeTtsAudio.onended = null;
            activeTtsAudio.onerror = null;
            activeTtsAudio.pause();
            activeTtsAudio.currentTime = 0;
        } catch (e) {}
        activeTtsAudio = null;
    }
    try {
        if (window.AndroidTts && typeof window.AndroidTts.stop === 'function') {
            window.AndroidTts.stop();
        }
    } catch (e) {}
    try {
        if (window.speechSynthesis && typeof window.speechSynthesis.cancel === 'function') {
            window.speechSynthesis.cancel();
        }
    } catch (e) {}
}
window.stopAllTts = stopAllBubleTts;

function applyBubleTtsUi() {
    const btn = document.getElementById('btnToggleBubleTts');
    if (!btn) return;
    btn.textContent = isBubleTtsMuted ? '🔇 Suara TTS: OFF' : '🔊 Suara TTS: ON';
    btn.style.background = isBubleTtsMuted ? '#dc2626' : '#0f766e';
}

function toggleBubleTts() {
    isBubleTtsMuted = !isBubleTtsMuted;
    if (isBubleTtsMuted) {
        stopAllBubleTts();
    }
    applyBubleTtsUi();
    if (typeof savePanelSettings === 'function') {
        savePanelSettings(false);
    }
}
window.toggleBubleTts = toggleBubleTts;

async function speakText(text) {
    if (isBubleTtsMuted) return;
    if (!text) return;
    text = String(text).trim();
    if (text === '') return;
    ttsQueue.push(text);
    processTtsQueue();
}

async function processTtsQueue() {
    if (isBubleTtsMuted) {
        stopAllBubleTts();
        return;
    }
    if (isSpeaking) return;
    if (ttsQueue.length === 0) return;

    isSpeaking = true;
    const text = ttsQueue.shift();

    try {
        console.log("REQUEST TTS:", text);
        const response = await fetch(`${SERVER_HOST}/tts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: text })
        });

        const raw = await response.text();
        if (isBubleTtsMuted) {
            isSpeaking = false;
            ttsQueue = [];
            return;
        }

        let data;
        try {
            data = JSON.parse(raw);
        } catch (jsonErr) {
            isSpeaking = false;
            processTtsQueue();
            return;
        }

        if (data.success && data.audioUrl && !isBubleTtsMuted) {
            const fullAudioUrl = data.audioUrl.startsWith('http') ? data.audioUrl : `${SERVER_HOST}${data.audioUrl}`;
            const audio = new Audio(fullAudioUrl);
            activeTtsAudio = audio;
            audio.volume = 1;
            audio.onended = () => {
                if (activeTtsAudio === audio) activeTtsAudio = null;
                isSpeaking = false;
                processTtsQueue();
            };
            audio.onerror = () => {
                if (activeTtsAudio === audio) activeTtsAudio = null;
                isSpeaking = false;
                processTtsQueue();
            };
            await audio.play();
        } else {
            isSpeaking = false;
            processTtsQueue();
        }
    } catch (err) {
        activeTtsAudio = null;
        isSpeaking = false;
        processTtsQueue();
    }
}

// --- OPTIMIZATION: IMAGE CACHE ---
const imageCache = new Map();
const fallbackAvatar = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'><rect width='100' height='100' fill='%232c3e50'/><circle cx='50' cy='45' r='20' fill='%23bdc3c7'/><path d='M20 90 C20 70, 80 70, 80 90' fill='%23bdc3c7'/></svg>";
const fallbackImageObj = new Image();
fallbackImageObj.src = fallbackAvatar;

function getCachedImage(url) {
  if (!url || typeof url !== 'string' || url.trim() === '') return null;
  const cleanUrl = url.trim();
  const finalUrl = typeof proxyImg === 'function' ? proxyImg(cleanUrl) : cleanUrl;
  if (imageCache.has(finalUrl)) return imageCache.get(finalUrl);

  const img = new Image();
  img._isFallback = false;
  let triedProxy = finalUrl.includes('/api/proxy-image');
  // Do NOT set crossOrigin='anonymous' on direct 2D canvas drawImage: TikTok CDN omits CORS headers and would fail!
  img.onerror = function() {
    if (!triedProxy && /^https?:\/\//i.test(cleanUrl)) {
      triedProxy = true;
      this.src = `${SERVER_HOST}/api/proxy-image?url=${encodeURIComponent(cleanUrl)}`;
      return;
    }
    this.onerror = null;
    this._isFallback = true;
    this.src = fallbackAvatar;
  };
  img.src = finalUrl;
  imageCache.set(finalUrl, img);

  if (imageCache.size > 100) {
    const firstKey = imageCache.keys().next().value;
    imageCache.delete(firstKey);
  }
  return img;
}

const ambientSoapBubbles = [];
const floralBurstPetals = [];

function createSoapBubbleParticle(x, y, baseR, vyScale = 1, lifeMs = 0) {
  const scale = getBubbleScale();
  const angle = Math.random() * Math.PI * 2;
  const spd = (1.6 + Math.random() * 1.9) * vyScale * Math.max(0.75, scale);
  return {
    x: x !== undefined ? x : Math.random() * width,
    y: y !== undefined ? y : Math.random() * height,
    baseRadius: baseR,
    radius: baseR * scale,
    vx: Math.cos(angle) * spd,
    vy: Math.sin(angle) * spd,
    swayAmp: 0.16 + Math.random() * 0.32,
    swaySpeed: 0.0028 + Math.random() * 0.0032,
    phase: Math.random() * Math.PI * 2,
    hueShift: Math.random() * 360,
    alpha: 0.50 + Math.random() * 0.34,
    created: Date.now(),
    life: lifeMs
  };
}

function ensureAmbientSoapBubbles() {
  const targetCount = 18;
  while (ambientSoapBubbles.length < targetCount) {
    const b = createSoapBubbleParticle(
      Math.random() * Math.max(120, width),
      Math.random() * Math.max(200, height),
      5 + Math.random() * 15,
      1,
      0
    );
    ambientSoapBubbles.push(b);
  }
}

function spawnSoapMicroBurst(x, y, count = 4) {
  for (let i = 0; i < count; i++) {
    if (ambientSoapBubbles.length > 52) {
      const idx = ambientSoapBubbles.findIndex(b => b.life > 0);
      if (idx >= 0) ambientSoapBubbles.splice(idx, 1);
      else ambientSoapBubbles.shift();
    }
    const b = createSoapBubbleParticle(
      x + (Math.random() - 0.5) * 24,
      y + (Math.random() - 0.5) * 24,
      4 + Math.random() * 8,
      1.6,
      2000 + Math.random() * 1800
    );
    ambientSoapBubbles.push(b);
  }
}

function spawnFloralPetalBurst(x, y, count = 20, isVip = false) {
  const scale = getBubbleScale();
  const palette = isVip
    ? ["#fde047", "#f472b6", "#fb7185", "#fef08a", "#f9a8d4", "#ff6b9d", "#ffffff"]
    : ["#ff7eb6", "#fbcfe8", "#fb7185", "#f9a8d4", "#fda4af", "#fff1f2", "#fde68a"];
  for (let i = 0; i < count; i++) {
    if (floralBurstPetals.length > 90) floralBurstPetals.shift();
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
    const speed = (2.0 + Math.random() * 3.8) * Math.max(0.75, scale);
    floralBurstPetals.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.6,
      size: (6 + Math.random() * 7) * scale,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.16,
      flutterPhase: Math.random() * Math.PI * 2,
      color: palette[Math.floor(Math.random() * palette.length)],
      created: Date.now(),
      life: 2600 + Math.random() * 2000
    });
  }
}

function spawnBubble(uniqueId, profilePic) {
  if (userMap.has(uniqueId)) {
    const existing = userMap.get(uniqueId);
    if (existing && profilePic && (!existing.img || existing.img === fallbackImageObj || existing.img._isFallback)) {
      const upgraded = getCachedImage(profilePic);
      if (upgraded) existing.img = upgraded;
    }
    return;
  }
  
  // Limiting total users in memory to prevent OOM
  if (userMap.size > 120) {
    const firstKey = userMap.keys().next().value;
    userMap.delete(firstKey);
  }

  const img = getCachedImage(profilePic) || fallbackImageObj;

  const scale = getBubbleScale();
  const crowdFactor = getCrowdBubbleFactor();
  const moveScale = Math.max(0.82, Math.min(scale, 1.35));
  const baseR = 38;
  const r = baseR * scale * crowdFactor;
  let sx = Math.random() * Math.max(20, width - r * 2) + r;
  let sy = Math.random() * Math.max(60, height - r * 2 - 80) + r + 54;
  const activeCam = getActiveCameraCircleCollider();
  if (activeCam) {
    const cdx = sx - activeCam.cx;
    const cdy = sy - activeCam.cy;
    const cdist = Math.hypot(cdx, cdy);
    const minClear = activeCam.r + r + 8;
    if (cdist < minClear) {
      const ang = cdist > 0.01 ? Math.atan2(cdy, cdx) : Math.random() * Math.PI * 2;
      sx = Math.max(r + 6, Math.min(width - r - 6, activeCam.cx + Math.cos(ang) * minClear));
      sy = Math.max(r + 12, Math.min(height - r - 30, activeCam.cy + Math.sin(ang) * minClear));
    }
  }
  // Pilih sudut diagonal lincah agar langsung memantul bebas
  const angle = Math.random() * Math.PI * 2;
  const initSpeed = (3.4 + Math.random() * 1.8) * moveScale;
  const bubble = {
    id: uniqueId,
    img,
    x: sx,
    y: sy,
    baseRadius: baseR,
    radius: r,
    vx: Math.cos(angle) * initSpeed,
    vy: Math.sin(angle) * initSpeed,
    cruiseSpeed: initSpeed,
    wobblePhase: Math.random() * Math.PI * 2,
    wobbleSpeed: 0.0055 + Math.random() * 0.003,
    bouncePulse: 0,
    bounceAxisX: 1,
    hueOffset: Math.random() * 360,
    likes: 0,
    isMain: true,
    created: Date.now()
  };
  
  userMap.set(uniqueId, bubble);
  spawnSoapMicroBurst(sx, sy, 5);
  updateLeaderboard();
}

function spawnLikeBubble(uniqueId, profilePic) {
  // Limiting total particles
  if (floatingBubbles.length > 100) {
    floatingBubbles.shift(); 
  }

  const img = getCachedImage(profilePic) || fallbackImageObj;

  const scale = getBubbleScale();
  const crowdFactor = getCrowdBubbleFactor();
  const moveScale = Math.max(0.82, Math.min(scale, 1.35));
  const baseR = 18 + Math.random() * 12;
  const main = userMap.get(uniqueId);
  const sx = main ? main.x : Math.random() * width;
  const sy = main ? main.y : Math.random() * height;
  const angle = Math.random() * Math.PI * 2;
  const initSpeed = (4.0 + Math.random() * 2.4) * moveScale;
  const bubble = {
    id: uniqueId + "_" + Date.now() + "_" + Math.floor(Math.random() * 100),
    img,
    x: sx,
    y: sy,
    baseRadius: baseR,
    radius: baseR * scale * (0.55 + 0.45 * crowdFactor),
    vx: Math.cos(angle) * initSpeed,
    vy: Math.sin(angle) * initSpeed,
    cruiseSpeed: initSpeed,
    wobblePhase: Math.random() * Math.PI * 2,
    wobbleSpeed: 0.0065 + Math.random() * 0.004,
    bouncePulse: 0,
    bounceAxisX: 1,
    hueOffset: Math.random() * 360,
    likes: 0,
    isMain: false,
    created: Date.now(),
    life: 24000
  };
  floatingBubbles.push(bubble);
  spawnSoapMicroBurst(sx, sy, 2);
}

function spawnBubbleClone(user) {
  spawnLikeBubble(user.id, user.img.src);
}

function resolveBubleGiftRule(coinCount = 1, giftName = "") {
  const cleanGift = String(giftName || "").toLowerCase().trim();
  const coins = Math.max(1, Number(coinCount) || 1);

  const matchesKeyword = (rule) => {
    if (!cleanGift) return false;
    const kwList = String(rule.keyword || rule.label || "")
      .toLowerCase()
      .split(",")
      .map(s => s.trim())
      .filter(Boolean);
    return kwList.some(kw => cleanGift === kw || cleanGift.includes(kw));
  };

  // 1. Cocok koin + nama gift persis
  let matched = giftRules.find(r => Number(r.coins) === coins && matchesKeyword(r));
  // 2. Cocok berdasarkan jumlah koin
  if (!matched) {
    matched = giftRules.find(r => Number(r.coins) === coins);
  }
  // 3. Cocok berdasarkan nama/keyword gift
  if (!matched && cleanGift) {
    matched = giftRules.find(r => matchesKeyword(r));
  }
  // 4. Fallback ke aturan koin terdekat di bawahnya
  if (!matched && giftRules.length > 0) {
    const sorted = [...giftRules].sort((a, b) => Number(b.coins) - Number(a.coins));
    matched = sorted.find(r => coins >= Number(r.coins)) || sorted[sorted.length - 1];
  }

  return matched || {
    id: "fallback",
    emoji: "🎁",
    label: giftName || "Gift",
    coins,
    trigger: coins >= 10 ? "floral_vip" : (coins >= 5 ? "floral_frame" : "big_square"),
    durationSec: coins >= 10 ? 15 : (coins >= 5 ? 10 : 5)
  };
}

function createGiftExplosion(uniqueId, profilePic, coinCount = 1, giftName = "", forcedRule = null) {
  const scale = getBubbleScale();
  const rule = forcedRule || resolveBubleGiftRule(coinCount, giftName);
  const triggerStyle = BUBLE_TRIGGER_META[rule.trigger] ? rule.trigger : "big_square";
  const durationSec = Math.max(1, Number(rule.durationSec) || 5);
  const durationMs = durationSec * 1000;

  const baseR = triggerStyle === "floral_vip" ? 96 : (triggerStyle === "floral_frame" ? 92 : 88);
  const r = baseR * scale;
  const startX = Math.max(r + 12, Math.min(width - r - 12, width * (0.25 + Math.random() * 0.5)));
  const startY = Math.max(r + 70, Math.min(height - r - 20, height * (0.28 + Math.random() * 0.44)));

  const bigImg = getCachedImage(profilePic) || fallbackImageObj;

  const moveScale = Math.max(0.82, Math.min(scale, 1.35));
  const randomAngle = Math.random() * 2 * Math.PI;
  const speed = (triggerStyle === "floral_vip" ? 4.4 : (triggerStyle === "floral_frame" ? 4.1 : 3.8)) * moveScale;

  const bigBubble = {
    id: "gift_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
    senderId: uniqueId || "Gift",
    img: bigImg,
    x: startX,
    y: startY,
    baseRadius: baseR,
    radius: r,
    vx: Math.cos(randomAngle) * speed,
    vy: Math.sin(randomAngle) * speed,
    targetAngle: randomAngle,
    speed: speed,
    nextWanderAt: Date.now() + 900,
    bouncePulse: 0,
    bounceAxisX: 1,
    square: true,
    triggerStyle: triggerStyle,
    created: Date.now(),
    life: durationMs,
    isMain: false
  };

  floatingBubbles.push(bigBubble);

  // Partikel aksen singkat saat gift masuk (tanpa pengurangan like)
  const totalParticles = 12;
  for (let i = 0; i < totalParticles; i++) {
    const angle = (i / totalParticles) * 2 * Math.PI;
    const pSpeed = (4.2 + Math.random() * 4.2) * moveScale;
    const baseParticleR = 14 + Math.random() * 8;

    floatingBubbles.push({
      id: (uniqueId || "gift") + "_part_" + i + "_" + Date.now(),
      senderId: uniqueId,
      img: bigImg,
      x: startX,
      y: startY,
      baseRadius: baseParticleR,
      radius: baseParticleR * scale,
      vx: Math.cos(angle) * pSpeed,
      vy: Math.sin(angle) * pSpeed,
      cruiseSpeed: pSpeed * 0.85,
      wobblePhase: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.007,
      bouncePulse: 0,
      bounceAxisX: 1,
      square: false,
      likes: 0,
      isMain: false,
      created: Date.now(),
      life: Math.min(durationMs, 3800)
    });
  }
  // Gelembung sabun kecil & taburan kelopak bunga saat gift floral masuk
  spawnSoapMicroBurst(startX, startY, 8);
  if (triggerStyle === "floral_frame" || triggerStyle === "floral_vip") {
    spawnFloralPetalBurst(startX, startY, triggerStyle === "floral_vip" ? 28 : 20, triggerStyle === "floral_vip");
  }
}

function updateBubbles() {
  const now = Date.now();
  const scale = getBubbleScale();
  const crowdFactor = getCrowdBubbleFactor();
  const moveScale = Math.max(0.82, Math.min(scale, 1.35));
  updateFloatingCamera(now, moveScale);
  const camCollider = getActiveCameraCircleCollider();
  ensureAmbientSoapBubbles();

  // 1. Gelembung sabun ambient lincah & memantul di dinding arena + lingkaran kamera
  for (let i = ambientSoapBubbles.length - 1; i >= 0; i--) {
    const sb = ambientSoapBubbles[i];
    sb.radius = sb.baseRadius * scale;
    sb.x += sb.vx + Math.sin(now * sb.swaySpeed + sb.phase) * sb.swayAmp;
    sb.y += sb.vy + Math.cos(now * sb.swaySpeed * 0.9 + sb.phase) * sb.swayAmp * 0.6;

    if (sb.life > 0 && now - sb.created > sb.life) {
      ambientSoapBubbles.splice(i, 1);
      continue;
    }

    if (camCollider) {
      resolveCameraCircleBounce(sb, camCollider, false, false);
    }

    const pad = sb.radius + 2;
    if (sb.x < pad) { sb.x = pad; sb.vx = Math.abs(sb.vx); }
    else if (sb.x > width - pad) { sb.x = width - pad; sb.vx = -Math.abs(sb.vx); }
    if (sb.y < pad) { sb.y = pad; sb.vy = Math.abs(sb.vy); }
    else if (sb.y > height - pad) { sb.y = height - pad; sb.vy = -Math.abs(sb.vy); }
  }

  // 1b. Kelopak bunga yang berterbangan saat gift bunga muncul
  for (let i = floralBurstPetals.length - 1; i >= 0; i--) {
    const p = floralBurstPetals[i];
    p.vx *= 0.985;
    p.vy = p.vy * 0.985 + 0.035;
    p.x += p.vx + Math.sin(now * 0.006 + p.flutterPhase) * 0.8;
    p.y += p.vy;
    p.rot += p.vRot;
    if (now - p.created > p.life) {
      floralBurstPetals.splice(i, 1);
    }
  }

  // 2. Bubble utama pemain — ukuran dinamis adaptif (mengecil otomatis saat ramai) + pantulan kamera lingkaran
  const mainList = Array.from(userMap.values());
  const minMainSpd = 2.9 * moveScale;
  const maxMainSpd = 5.4 * moveScale;

  for (let idx = 0; idx < mainList.length; idx++) {
    const b = mainList[idx];
    // Transisi halus ukuran bubble menyesuaikan keramaian penonton
    const targetMainR = (b.baseRadius || 38) * scale * crowdFactor;
    b.radius += (targetMainR - b.radius) * 0.08;

    // Belokan organik halus agar gerakan terasa hidup & lincah
    const steer = Math.sin(now * 0.0024 + (b.wobblePhase || 0)) * 0.045;
    const cosS = Math.cos(steer);
    const sinS = Math.sin(steer);
    const nvx = b.vx * cosS - b.vy * sinS;
    const nvy = b.vx * sinS + b.vy * cosS;
    b.vx = nvx;
    b.vy = nvy;

    // Jaga kecepatan agar tidak pernah melambat / berhenti
    let spd = Math.hypot(b.vx, b.vy);
    const targetSpd = Math.max(minMainSpd, Math.min(maxMainSpd, b.cruiseSpeed || (3.8 * moveScale)));
    if (spd < 0.01) {
      const a = Math.random() * Math.PI * 2;
      b.vx = Math.cos(a) * targetSpd;
      b.vy = Math.sin(a) * targetSpd;
    } else if (spd < minMainSpd) {
      const boost = (minMainSpd + (targetSpd - minMainSpd) * 0.25) / spd;
      b.vx *= boost;
      b.vy *= boost;
    } else if (spd > maxMainSpd) {
      const clamp = maxMainSpd / spd;
      b.vx *= clamp;
      b.vy *= clamp;
    }

    b.x += b.vx;
    b.y += b.vy;
    b.bouncePulse = (b.bouncePulse || 0) * 0.86;

    // Pantulan pada lingkaran kamera jika kamera aktif (mode lingkaran)
    if (camCollider) {
      resolveCameraCircleBounce(b, camCollider, false, true);
    }

    const padX = b.radius + 4;
    const padTop = b.radius + 10;
    const padBot = b.radius + Math.max(14, 28 * crowdFactor);
    let bounced = false;
    if (b.x < padX) {
      b.x = padX;
      b.vx = Math.abs(b.vx);
      b.vy += (Math.random() - 0.5) * 0.85;
      b.bouncePulse = 1.0;
      b.bounceAxisX = -1;
      bounced = true;
    } else if (b.x > width - padX) {
      b.x = width - padX;
      b.vx = -Math.abs(b.vx);
      b.vy += (Math.random() - 0.5) * 0.85;
      b.bouncePulse = 1.0;
      b.bounceAxisX = -1;
      bounced = true;
    }
    if (b.y < padTop) {
      b.y = padTop;
      b.vy = Math.abs(b.vy);
      b.vx += (Math.random() - 0.5) * 0.85;
      b.bouncePulse = 1.0;
      b.bounceAxisX = 1;
      bounced = true;
    } else if (b.y > height - padBot) {
      b.y = height - padBot;
      b.vy = -Math.abs(b.vy);
      b.vx += (Math.random() - 0.5) * 0.85;
      b.bouncePulse = 1.0;
      b.bounceAxisX = 1;
      bounced = true;
    }
    if (bounced && Math.random() < 0.45) {
      spawnSoapMicroBurst(b.x, b.y, 1);
    }
  }

  // Pantulan elastis lembut antar bubble pemain agar menyebar lincah di arena
  for (let i = 0; i < mainList.length; i++) {
    for (let j = i + 1; j < mainList.length; j++) {
      const a = mainList[i];
      const b = mainList[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minDist = a.radius + b.radius;
      const distSq = dx * dx + dy * dy;
      if (distSq > 0.01 && distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minDist - dist) * 0.5;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;
        const relVn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (relVn < 0) {
          const impulse = -relVn * 0.92;
          a.vx -= nx * impulse;
          a.vy -= ny * impulse;
          b.vx += nx * impulse;
          b.vy += ny * impulse;
          a.bouncePulse = Math.max(a.bouncePulse || 0, 0.72);
          b.bouncePulse = Math.max(b.bouncePulse || 0, 0.72);
        }
      }
    }
  }

  // Pastikan setelah pantulan antar bubble tidak ada yang masuk ke lingkaran kamera
  if (camCollider) {
    for (let idx = 0; idx < mainList.length; idx++) {
      resolveCameraCircleBounce(mainList[idx], camCollider, false, false);
    }
  }

  // 3. Bubble like & bubble gift melayang lincah & memantul di semua batas arena + lingkaran kamera
  const minFloatSpd = 3.4 * moveScale;
  const maxFloatSpd = 6.6 * moveScale;

  for (let i = floatingBubbles.length - 1; i >= 0; i--) {
    const b = floatingBubbles[i];
    const fScale = b.square ? (0.72 + 0.28 * crowdFactor) : (0.55 + 0.45 * crowdFactor);
    const targetFloatR = (b.baseRadius || (b.square ? 90 : 20)) * scale * fScale;
    b.radius += (targetFloatR - b.radius) * 0.08;
    b.bouncePulse = (b.bouncePulse || 0) * 0.86;

    if (b.square) {
      if (now >= (b.nextWanderAt || 0)) {
        b.targetAngle = (b.targetAngle || 0) + (Math.random() - 0.5) * 1.4;
        b.nextWanderAt = now + 850 + Math.random() * 1100;
      }
      const sp = b.speed || (4.1 * moveScale);
      const tvx = Math.cos(b.targetAngle || 0) * sp;
      const tvy = Math.sin(b.targetAngle || 0) * sp;
      b.vx += (tvx - b.vx) * 0.07;
      b.vy += (tvy - b.vy) * 0.07;
      // Pastikan kecepatan frame gift selalu lincah
      const gSpd = Math.hypot(b.vx, b.vy);
      if (gSpd < sp * 0.78 && gSpd > 0.01) {
        const k = (sp * 0.92) / gSpd;
        b.vx *= k;
        b.vy *= k;
      }
    } else {
      // Gerakan melayang lincah & energik seperti gelembung memantul
      const steer = Math.sin(now * 0.0038 + (b.wobblePhase || 0)) * 0.055;
      const cosS = Math.cos(steer);
      const sinS = Math.sin(steer);
      const nvx = b.vx * cosS - b.vy * sinS;
      const nvy = b.vx * sinS + b.vy * cosS;
      b.vx = nvx;
      b.vy = nvy;

      let spd = Math.hypot(b.vx, b.vy);
      const targetSpd = Math.max(minFloatSpd, Math.min(maxFloatSpd, b.cruiseSpeed || (4.6 * moveScale)));
      if (spd < 0.01) {
        const a = Math.random() * Math.PI * 2;
        b.vx = Math.cos(a) * targetSpd;
        b.vy = Math.sin(a) * targetSpd;
      } else if (spd < minFloatSpd) {
        const boost = (minFloatSpd + (targetSpd - minFloatSpd) * 0.3) / spd;
        b.vx *= boost;
        b.vy *= boost;
      } else if (spd > maxFloatSpd) {
        const clamp = maxFloatSpd / spd;
        b.vx *= clamp;
        b.vy *= clamp;
      }
    }

    b.x += b.vx;
    b.y += b.vy;

    let bounced = false;
    if (camCollider && resolveCameraCircleBounce(b, camCollider, !!b.square, true)) {
      bounced = true;
    }

    const padX = b.square ? b.radius + 12 : b.radius + 3;
    const padTop = b.square ? b.radius + 14 : b.radius + 6;
    const padBot = b.square ? b.radius + 14 : b.radius + 8;
    if (b.x < padX) {
      b.x = padX;
      b.vx = Math.abs(b.vx);
      if (!b.square) b.vy += (Math.random() - 0.5) * 0.9;
      if (b.square) b.targetAngle = Math.atan2(b.vy, b.vx);
      b.bouncePulse = 1.0;
      b.bounceAxisX = -1;
      bounced = true;
    } else if (b.x > width - padX) {
      b.x = width - padX;
      b.vx = -Math.abs(b.vx);
      if (!b.square) b.vy += (Math.random() - 0.5) * 0.9;
      if (b.square) b.targetAngle = Math.atan2(b.vy, b.vx);
      b.bouncePulse = 1.0;
      b.bounceAxisX = -1;
      bounced = true;
    }
    if (b.y < padTop) {
      b.y = padTop;
      b.vy = Math.abs(b.vy);
      if (!b.square) b.vx += (Math.random() - 0.5) * 0.9;
      if (b.square) b.targetAngle = Math.atan2(b.vy, b.vx);
      b.bouncePulse = 1.0;
      b.bounceAxisX = 1;
      bounced = true;
    } else if (b.y > height - padBot) {
      b.y = height - padBot;
      b.vy = -Math.abs(b.vy);
      if (!b.square) b.vx += (Math.random() - 0.5) * 0.9;
      if (b.square) b.targetAngle = Math.atan2(b.vy, b.vx);
      b.bouncePulse = 1.0;
      b.bounceAxisX = 1;
      bounced = true;
    }

    if (bounced && b.square && (b.triggerStyle === "floral_frame" || b.triggerStyle === "floral_vip")) {
      spawnFloralPetalBurst(b.x, b.y, 4, b.triggerStyle === "floral_vip");
    }

    if (now - b.created > b.life) {
      floatingBubbles.splice(i, 1);
    }
  }
}

// ==========================================================
// LUSH BOTANICAL FLORAL FRAME RENDERERS (ROSE, SAKURA, LEAVES, SPARKLES)
// ==========================================================
function drawLeafSpray(cx, cy, len, angle, color1, color2) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  const leafGrad = ctx.createLinearGradient(0, 0, len, 0);
  leafGrad.addColorStop(0, color1);
  leafGrad.addColorStop(1, color2);
  ctx.fillStyle = leafGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.48, -len * 0.36, len, 0);
  ctx.quadraticCurveTo(len * 0.48, len * 0.36, 0, 0);
  ctx.closePath();
  ctx.fill();
  // Tulang daun halus
  ctx.strokeStyle = "rgba(255,255,255,0.38)";
  ctx.lineWidth = Math.max(0.7, len * 0.06);
  ctx.beginPath();
  ctx.moveTo(len * 0.12, 0);
  ctx.lineTo(len * 0.82, 0);
  ctx.stroke();
  ctx.restore();
}

function drawRoseFlower(cx, cy, size, outerColor, midColor, innerColor, rot) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  // Daun rimbun di belakang mawar
  drawLeafSpray(0, 0, size * 1.45, 0.35, "#15803d", "#4ade80");
  drawLeafSpray(0, 0, size * 1.45, Math.PI + 0.42, "#166534", "#22c55e");
  drawLeafSpray(0, 0, size * 1.15, -0.85, "#15803d", "#86efac");

  // Layer 1: 6 kelopak luar lebar (tanpa shadowBlur demi GPU ringan saat Live)
  ctx.shadowBlur = 0;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    const g = ctx.createRadialGradient(size * 0.35, 0, size * 0.05, size * 0.42, 0, size * 0.56);
    g.addColorStop(0, midColor);
    g.addColorStop(0.75, outerColor);
    g.addColorStop(1, "rgba(255,255,255,0.92)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(size * 0.44, 0, size * 0.46, size * 0.37, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Layer 2: 5 kelopak tengah bertumpuk
  ctx.shadowBlur = 0;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.36;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = midColor;
    ctx.beginPath();
    ctx.ellipse(size * 0.28, 0, size * 0.33, size * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = Math.max(0.6, size * 0.04);
    ctx.stroke();
    ctx.restore();
  }

  // Layer 3: Inti mawar spiral + highlight mutiara
  ctx.shadowBlur = 0;
  const coreGrad = ctx.createRadialGradient(-size * 0.06, -size * 0.06, size * 0.03, 0, 0, size * 0.28);
  coreGrad.addColorStop(0, "#fffbeb");
  coreGrad.addColorStop(0.45, innerColor);
  coreGrad.addColorStop(1, outerColor);
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.26, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = Math.max(0.8, size * 0.055);
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.15, 0.2, Math.PI * 1.45);
  ctx.stroke();

  ctx.restore();
}

function drawSakuraFlower(cx, cy, size, petalOuter, petalInner, centerColor, rot) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  // Sepasang daun segar
  drawLeafSpray(0, 0, size * 1.15, 0.55, "#16a34a", "#86efac");
  drawLeafSpray(0, 0, size * 1.05, Math.PI + 0.55, "#15803d", "#4ade80");

  ctx.shadowBlur = 0;

  // 5 kelopak sakura berlekuk hati
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    const g = ctx.createLinearGradient(0, 0, size * 0.92, 0);
    g.addColorStop(0, petalInner);
    g.addColorStop(0.65, petalOuter);
    g.addColorStop(1, "#ffffff");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(size * 0.25, -size * 0.36, size * 0.78, -size * 0.40, size * 0.90, -size * 0.11);
    ctx.lineTo(size * 0.72, 0);
    ctx.lineTo(size * 0.90, size * 0.11);
    ctx.bezierCurveTo(size * 0.78, size * 0.40, size * 0.25, size * 0.36, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Benang sari & putik bercahaya
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = Math.max(0.7, size * 0.045);
  for (let s = 0; s < 6; s++) {
    const sa = (s / 6) * Math.PI * 2 + 0.25;
    const sx = Math.cos(sa) * size * 0.30;
    const sy = Math.sin(sa) * size * 0.30;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(sx, sy);
    ctx.stroke();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1, size * 0.065), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = centerColor;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSmallBlossom(cx, cy, size, petalColor, centerColor, rot) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.fillStyle = petalColor;
  ctx.shadowBlur = 0;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(a) * size * 0.42,
      Math.sin(a) * size * 0.42,
      size * 0.34,
      size * 0.22,
      a,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = centerColor;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.20, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSparkleStar(cx, cy, size, color, alpha) {
  if (alpha <= 0.03) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.16, -size * 0.16, size, 0);
  ctx.quadraticCurveTo(size * 0.16, size * 0.16, 0, size);
  ctx.quadraticCurveTo(-size * 0.16, size * 0.16, -size, 0);
  ctx.quadraticCurveTo(-size * 0.16, -size * 0.16, 0, -size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFloatingPetal(cx, cy, size, rot, color, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.65);
  ctx.bezierCurveTo(size * 0.58, -size * 0.35, size * 0.52, size * 0.45, 0, size * 0.65);
  ctx.bezierCurveTo(-size * 0.52, size * 0.45, -size * 0.58, -size * 0.35, 0, -size * 0.65);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSquareFloralFrame(x, y, r, scale, isVip, nowMs = Date.now()) {
  const left = x - r;
  const top = y - r;
  const size = r * 2;
  const cornerRadius = 20 * scale;
  const t = nowMs * 0.001;

  // 1. Halo cahaya luar berdenyut lembut
  ctx.save();
  const haloPulse = 0.72 + Math.sin(t * 3.1) * 0.28;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(left - 2 * scale, top - 2 * scale, size + 4 * scale, size + 4 * scale, cornerRadius + 2 * scale);
  } else {
    ctx.rect(left - 2 * scale, top - 2 * scale, size + 4 * scale, size + 4 * scale);
  }
  ctx.lineWidth = Math.max(5, 8.5 * scale);
  ctx.strokeStyle = isVip
    ? `rgba(250, 204, 21, ${0.34 * haloPulse})`
    : `rgba(244, 114, 182, ${0.34 * haloPulse})`;
  ctx.shadowBlur = 0;
  ctx.stroke();

  // 2. Bingkai utama gradasi berkilau bergerak
  const shift = Math.sin(t * 1.8) * r * 0.55;
  const grad = ctx.createLinearGradient(left + shift, top, left + size - shift, top + size);
  if (isVip) {
    grad.addColorStop(0, "#fef08a");
    grad.addColorStop(0.28, "#f59e0b");
    grad.addColorStop(0.55, "#f472b6");
    grad.addColorStop(0.8, "#fde047");
    grad.addColorStop(1, "#fb7185");
    ctx.lineWidth = Math.max(4.5, 6.4 * scale);
    ctx.shadowBlur = 0;
  } else {
    grad.addColorStop(0, "#fbcfe8");
    grad.addColorStop(0.3, "#f472b6");
    grad.addColorStop(0.55, "#fde68a");
    grad.addColorStop(0.8, "#fb7185");
    grad.addColorStop(1, "#f9a8d4");
    ctx.lineWidth = Math.max(3.5, 5.2 * scale);
    ctx.shadowBlur = 0;
  }
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(left, top, size, size, cornerRadius);
  } else {
    ctx.rect(left, top, size, size);
  }
  ctx.strokeStyle = grad;
  ctx.stroke();

  // 3. Garis dalam emas/mutiara tipis elegan (filigree inner trim)
  ctx.shadowBlur = 0;
  const inset = 5.5 * scale;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(left + inset, top + inset, size - inset * 2, size - inset * 2, Math.max(6, cornerRadius - inset));
  } else {
    ctx.rect(left + inset, top + inset, size - inset * 2, size - inset * 2);
  }
  ctx.lineWidth = Math.max(1, 1.4 * scale);
  ctx.strokeStyle = isVip ? "rgba(254, 240, 138, 0.85)" : "rgba(255, 255, 255, 0.72)";
  ctx.stroke();
  ctx.restore();

  // 4. Rangkaian dedaunan hijau segar melingkari ke-4 sisi bingkai
  const leafLen = (isVip ? 17 : 15) * scale;
  const leafPositions = [
    // Sisi atas
    { lx: left + size * 0.22, ly: top - 1 * scale, a: -0.45 },
    { lx: left + size * 0.38, ly: top - 2 * scale, a: -2.6 },
    { lx: left + size * 0.62, ly: top - 2 * scale, a: -0.5 },
    { lx: left + size * 0.78, ly: top - 1 * scale, a: -2.7 },
    // Sisi bawah
    { lx: left + size * 0.22, ly: top + size + 1 * scale, a: 0.45 },
    { lx: left + size * 0.38, ly: top + size + 2 * scale, a: 2.6 },
    { lx: left + size * 0.62, ly: top + size + 2 * scale, a: 0.5 },
    { lx: left + size * 0.78, ly: top + size + 1 * scale, a: 2.7 },
    // Sisi kiri
    { lx: left - 1 * scale, ly: top + size * 0.25, a: -2.1 },
    { lx: left - 2 * scale, ly: top + size * 0.45, a: 2.2 },
    { lx: left - 2 * scale, ly: top + size * 0.65, a: -2.2 },
    { lx: left - 1 * scale, ly: top + size * 0.80, a: 2.1 },
    // Sisi kanan
    { lx: left + size + 1 * scale, ly: top + size * 0.25, a: -0.95 },
    { lx: left + size + 2 * scale, ly: top + size * 0.45, a: 0.95 },
    { lx: left + size + 2 * scale, ly: top + size * 0.65, a: -0.95 },
    { lx: left + size + 1 * scale, ly: top + size * 0.80, a: 0.95 }
  ];
  leafPositions.forEach((lf, idx) => {
    const sway = Math.sin(t * 2.2 + idx * 0.7) * 0.14;
    drawLeafSpray(lf.lx, lf.ly, leafLen, lf.a + sway, "#15803d", idx % 2 === 0 ? "#4ade80" : "#86efac");
  });

  const baseS = (isVip ? 15.8 : 14.5) * scale;

  // 5. Bunga-bunga melimpah di sepanjang 4 sisi (Sakura + Blossom Kecil = 16 bunga sisi)
  const edgeSakura = [
    // Sisi Atas (3 bunga mekar)
    { fx: left + size * 0.26, fy: top - 1 * scale, s: baseS * 0.88, o: "#ff85c0", i: "#fff1f2", c: "#f43f5e", ph: 0.2 },
    { fx: x, fy: top - 4 * scale, s: baseS * 1.12, o: isVip ? "#fde047" : "#fb7185", i: "#fffbeb", c: "#e11d48", ph: 0.9 },
    { fx: left + size * 0.74, fy: top - 1 * scale, s: baseS * 0.88, o: "#f472b6", i: "#fdf2f8", c: "#fde047", ph: 1.6 },
    // Sisi Bawah (3 bunga mekar)
    { fx: left + size * 0.26, fy: top + size + 1 * scale, s: baseS * 0.90, o: "#f9a8d4", i: "#fff1f2", c: "#fbbf24", ph: 2.1 },
    { fx: x, fy: top + size + 4 * scale, s: baseS * 1.12, o: "#fb7185", i: "#ffe4e6", c: "#fde047", ph: 2.8 },
    { fx: left + size * 0.74, fy: top + size + 1 * scale, s: baseS * 0.90, o: isVip ? "#facc15" : "#ff7eb6", i: "#fffbeb", c: "#f43f5e", ph: 3.4 },
    // Sisi Kiri (3 bunga mekar)
    { fx: left - 1 * scale, ly: 0, fy: top + size * 0.28, s: baseS * 0.86, o: "#fda4af", i: "#fff1f2", c: "#facc15", ph: 1.2 },
    { fx: left - 4 * scale, fy: y, s: baseS * 1.05, o: "#f472b6", i: "#fce7f3", c: "#fde047", ph: 2.4 },
    { fx: left - 1 * scale, fy: top + size * 0.72, s: baseS * 0.86, o: "#fbcfe8", i: "#ffffff", c: "#f43f5e", ph: 3.8 },
    // Sisi Kanan (3 bunga mekar)
    { fx: left + size + 1 * scale, fy: top + size * 0.28, s: baseS * 0.86, o: isVip ? "#fde047" : "#f9a8d4", i: "#fffbeb", c: "#e11d48", ph: 0.6 },
    { fx: left + size + 4 * scale, fy: y, s: baseS * 1.05, o: "#fb7185", i: "#ffe4e6", c: "#fef08a", ph: 1.9 },
    { fx: left + size + 1 * scale, fy: top + size * 0.72, s: baseS * 0.86, o: "#ff7eb6", i: "#fff1f2", c: "#fde047", ph: 3.1 }
  ];
  edgeSakura.forEach((f, idx) => {
    const breathe = 1 + Math.sin(t * 2.7 + f.ph) * 0.085;
    const rot = f.ph + Math.sin(t * 1.5 + idx) * 0.14;
    drawSakuraFlower(f.fx, f.fy, f.s * breathe, f.o, f.i, f.c, rot);
  });

  // 6. Kuntum kecil & bunga mutiara (baby's breath) pengisi sela agar bingkai super rimbun (12 kuntum)
  const microBlossoms = [
    { fx: left + size * 0.15, fy: top + 1 * scale, c: "#fff7ed", ctr: "#f59e0b" },
    { fx: left + size * 0.38, fy: top - 3 * scale, c: "#fef08a", ctr: "#fb7185" },
    { fx: left + size * 0.62, fy: top - 3 * scale, c: "#e0e7ff", ctr: "#ec4899" },
    { fx: left + size * 0.85, fy: top + 1 * scale, c: "#fce7f3", ctr: "#f59e0b" },
    { fx: left + size * 0.15, fy: top + size - 1 * scale, c: "#fef08a", ctr: "#e11d48" },
    { fx: left + size * 0.38, fy: top + size + 3 * scale, c: "#ffffff", ctr: "#f472b6" },
    { fx: left + size * 0.62, fy: top + size + 3 * scale, c: "#fde68a", ctr: "#ec4899" },
    { fx: left + size * 0.85, fy: top + size - 1 * scale, c: "#fff1f2", ctr: "#f59e0b" },
    { fx: left - 3 * scale, fy: top + size * 0.40, c: "#fef9c3", ctr: "#ec4899" },
    { fx: left - 3 * scale, fy: top + size * 0.60, c: "#ffffff", ctr: "#fb7185" },
    { fx: left + size + 3 * scale, fy: top + size * 0.40, c: "#fce7f3", ctr: "#eab308" },
    { fx: left + size + 3 * scale, fy: top + size * 0.60, c: "#fef08a", ctr: "#f43f5e" }
  ];
  microBlossoms.forEach((mb, idx) => {
    const pulse = 1 + Math.sin(t * 3.4 + idx * 0.85) * 0.10;
    drawSmallBlossom(mb.fx, mb.fy, baseS * 0.56 * pulse, mb.c, mb.ctr, t * 0.35 + idx);
  });

  // 7. Buket Mawar Mewah di 4 Sudut (masing-masing 1 Mawar Besar + 2 Sakura pengapit = 12 bunga sudut!)
  const cornerConfigs = [
    { cx: left + 5 * scale, cy: top + 5 * scale, dx1: 18 * scale, dy1: -5 * scale, dx2: -5 * scale, dy2: 18 * scale, o: "#e11d48", m: "#fb7185", i: "#fecdd3", ph: 0.0 },
    { cx: left + size - 5 * scale, cy: top + 5 * scale, dx1: -18 * scale, dy1: -5 * scale, dx2: 5 * scale, dy2: 18 * scale, o: isVip ? "#d97706" : "#db2777", m: isVip ? "#facc15" : "#f472b6", i: "#fef08a", ph: 1.5 },
    { cx: left + 5 * scale, cy: top + size - 5 * scale, dx1: 18 * scale, dy1: 5 * scale, dx2: -5 * scale, dy2: -18 * scale, o: "#be185d", m: "#f472b6", i: "#fbcfe8", ph: 3.0 },
    { cx: left + size - 5 * scale, cy: top + size - 5 * scale, dx1: -18 * scale, dy1: 5 * scale, dx2: 5 * scale, dy2: -18 * scale, o: isVip ? "#e11d48" : "#ec4899", m: isVip ? "#fb7185" : "#f9a8d4", i: "#fde68a", ph: 4.5 }
  ];
  cornerConfigs.forEach((cc, idx) => {
    const sway1 = Math.sin(t * 2.5 + cc.ph) * 0.12;
    const bloom = 1 + Math.sin(t * 2.3 + cc.ph) * 0.08;
    // 2 sakura pengapit buket sudut
    drawSakuraFlower(cc.cx + cc.dx1, cc.cy + cc.dy1, baseS * 0.80 * bloom, "#f9a8d4", "#fff1f2", "#facc15", cc.ph + sway1);
    drawSakuraFlower(cc.cx + cc.dx2, cc.cy + cc.dy2, baseS * 0.78 * bloom, isVip ? "#fde047" : "#fda4af", "#fffbeb", "#f43f5e", cc.ph - sway1 + 0.8);
    // Mawar besar utama di sudut
    drawRoseFlower(cc.cx, cc.cy, baseS * 1.32 * bloom, cc.o, cc.m, cc.i, idx * 0.7 + sway1);
  });

  // 8. Kelopak bunga halus melayang & berputar lembut mengelilingi frame
  const orbitCount = isVip ? 14 : 10;
  const petalPalette = isVip
    ? ["#fde047", "#f472b6", "#fb7185", "#fef08a", "#ffffff"]
    : ["#fbcfe8", "#f472b6", "#fda4af", "#fff1f2", "#fde68a"];
  for (let i = 0; i < orbitCount; i++) {
    const a = t * (isVip ? 0.95 : 0.75) + (i / orbitCount) * Math.PI * 2;
    const orbitR = r * (1.13 + Math.sin(t * 2.2 + i * 1.3) * 0.09);
    const px = x + Math.cos(a) * orbitR;
    const py = y + Math.sin(a) * orbitR;
    const pAlpha = 0.55 + 0.4 * Math.sin(t * 3.1 + i * 1.7);
    drawFloatingPetal(px, py, (6.2 + (i % 3) * 1.8) * scale, a * 2.1 + t * 2.4, petalPalette[i % petalPalette.length], pAlpha);
  }

  // 9. Kilau bintang diamond berkedip cantik di sepanjang bingkai
  const sparkleCount = isVip ? 14 : 10;
  for (let i = 0; i < sparkleCount; i++) {
    const progress = ((i / sparkleCount) + t * 0.08) % 1;
    const side = Math.floor(progress * 4);
    const seg = (progress * 4) % 1;
    let sx = left, sy = top;
    if (side === 0) { sx = left + seg * size; sy = top - 3 * scale; }
    else if (side === 1) { sx = left + size + 3 * scale; sy = top + seg * size; }
    else if (side === 2) { sx = left + size - seg * size; sy = top + size + 3 * scale; }
    else { sx = left - 3 * scale; sy = top + size - seg * size; }
    const twinkle = Math.max(0, Math.sin(t * 5.2 + i * 2.1));
    const sColor = (isVip || i % 2 === 0) ? "#fef08a" : "#ffffff";
    drawSparkleStar(sx, sy, (5.5 + twinkle * 4.5) * scale, sColor, twinkle);
  }
}

function drawVipStamp(x, y, r, scale) {
  const stampX = x + r * 0.54;
  const stampY = y - r * 0.62;
  const bw = 70 * scale;
  const bh = 28 * scale;
  const pulse = 1 + Math.sin(Date.now() * 0.006) * 0.045;

  ctx.save();
  ctx.translate(stampX, stampY);
  ctx.rotate(0.20);
  ctx.scale(pulse, pulse);

  // Stempel VIP bergaya lencana emas & merah tua
  ctx.shadowBlur = 0;

  const badgeGrad = ctx.createLinearGradient(-bw / 2, -bh / 2, bw / 2, bh / 2);
  badgeGrad.addColorStop(0, "#7f1d1d");
  badgeGrad.addColorStop(0.5, "#dc2626");
  badgeGrad.addColorStop(1, "#7f1d1d");

  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 8 * scale);
  } else {
    ctx.rect(-bw / 2, -bh / 2, bw, bh);
  }
  ctx.fillStyle = badgeGrad;
  ctx.fill();

  ctx.lineWidth = Math.max(2, 2.6 * scale);
  ctx.strokeStyle = "#fde047";
  ctx.stroke();

  // Garis bingkai stempel bagian dalam
  ctx.shadowBlur = 0;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(-bw / 2 + 3 * scale, -bh / 2 + 3 * scale, bw - 6 * scale, bh - 6 * scale, 5 * scale);
  } else {
    ctx.rect(-bw / 2 + 3 * scale, -bh / 2 + 3 * scale, bw - 6 * scale, bh - 6 * scale);
  }
  ctx.lineWidth = Math.max(1, 1.2 * scale);
  ctx.strokeStyle = "rgba(254, 240, 138, 0.78)";
  ctx.stroke();

  ctx.fillStyle = "#fef08a";
  ctx.font = `900 ${Math.max(10, Math.floor(13 * scale))}px Arial`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("👑 VIP", 0, 1 * scale);

  ctx.restore();
}

function drawSoapBubbleShell(x, y, rx, ry, rot, hueShift, alphaScale = 1, isHollow = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  const avgR = (rx + ry) * 0.5;
  const h1 = Math.floor(hueShift % 360);
  const h2 = Math.floor((hueShift + 115) % 360);
  const h3 = Math.floor((hueShift + 235) % 360);

  // 1. Refleksi dalam bola kaca / sabun (kedalaman 3D)
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  const innerGrad = ctx.createRadialGradient(-rx * 0.28, -ry * 0.28, avgR * 0.08, 0, 0, avgR);
  if (isHollow) {
    innerGrad.addColorStop(0, `rgba(255, 255, 255, ${0.14 * alphaScale})`);
    innerGrad.addColorStop(0.55, `rgba(186, 230, 253, ${0.06 * alphaScale})`);
    innerGrad.addColorStop(0.84, `hsla(${h1}, 95%, 72%, ${0.22 * alphaScale})`);
    innerGrad.addColorStop(1, `hsla(${h2}, 95%, 75%, ${0.52 * alphaScale})`);
  } else {
    innerGrad.addColorStop(0, "rgba(255, 255, 255, 0.04)");
    innerGrad.addColorStop(0.62, "rgba(255, 255, 255, 0.02)");
    innerGrad.addColorStop(0.86, `hsla(${h1}, 90%, 72%, ${0.22 * alphaScale})`);
    innerGrad.addColorStop(1, `hsla(${h2}, 95%, 76%, ${0.55 * alphaScale})`);
  }
  ctx.fillStyle = innerGrad;
  ctx.fill();

  // 2. Bingkai tipis warna-warni (iridescent soap film)
  const rimGrad = ctx.createLinearGradient(-rx, -ry, rx, ry);
  rimGrad.addColorStop(0, `hsla(${h1}, 100%, 82%, ${0.88 * alphaScale})`);
  rimGrad.addColorStop(0.38, `hsla(${h2}, 100%, 76%, ${0.72 * alphaScale})`);
  rimGrad.addColorStop(0.72, `hsla(${h3}, 100%, 78%, ${0.78 * alphaScale})`);
  rimGrad.addColorStop(1, `rgba(255, 255, 255, ${0.92 * alphaScale})`);

  ctx.lineWidth = Math.max(1.2, avgR * 0.055);
  ctx.strokeStyle = rimGrad;
  ctx.shadowBlur = 0;
  ctx.stroke();

  // 3. Lengkungan pantulan cahaya bagian bawah kanan
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.84, ry * 0.84, 0, 0.22 * Math.PI, 0.68 * Math.PI);
  ctx.lineWidth = Math.max(1, avgR * 0.045);
  ctx.strokeStyle = `rgba(186, 230, 253, ${0.52 * alphaScale})`;
  ctx.lineCap = "round";
  ctx.stroke();

  // 4. Kilau lampu utama (specular highlight melengkung di kiri atas)
  ctx.save();
  ctx.translate(-rx * 0.36, -ry * 0.36);
  ctx.rotate(-0.68);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.28, ry * 0.12, 0, 0, Math.PI * 2);
  const specGrad = ctx.createLinearGradient(0, -ry * 0.12, 0, ry * 0.12);
  specGrad.addColorStop(0, `rgba(255, 255, 255, ${0.92 * alphaScale})`);
  specGrad.addColorStop(1, `rgba(255, 255, 255, ${0.20 * alphaScale})`);
  ctx.fillStyle = specGrad;
  ctx.fill();
  ctx.restore();

  // 5. Titik kilau kedua (micro sparkle)
  ctx.beginPath();
  ctx.arc(-rx * 0.12, -ry * 0.56, Math.max(1.2, avgR * 0.065), 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255, 255, 255, ${0.85 * alphaScale})`;
  ctx.fill();

  ctx.restore();
}

function drawBubble(b) {
  if (!b.img) return;
  const now = Date.now();
  const scale = getBubbleScale();
  const age = now - (b.created || 0);
  const popScale = b.square && age < 280 ? (0.45 + 0.55 * (age / 280)) : 1;
  const drawR = b.radius * popScale;

  if (b.square) {
    const bounceScale = 1 + (b.bouncePulse || 0) * 0.055;
    const drawRSq = drawR * bounceScale;
    ctx.save();
    const cornerR = 20 * scale;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(b.x - drawRSq, b.y - drawRSq, drawRSq * 2, drawRSq * 2, cornerR);
    } else {
      ctx.rect(b.x - drawRSq, b.y - drawRSq, drawRSq * 2, drawRSq * 2);
    }
    ctx.shadowBlur = 0;
    ctx.clip();

    let imageDrawn = false;
    if (b.img.complete && b.img.naturalWidth > 0) {
      try {
        ctx.drawImage(b.img, b.x - drawRSq, b.y - drawRSq, drawRSq * 2, drawRSq * 2);
        imageDrawn = true;
      } catch (e) {
        imageDrawn = false;
      }
    }

    if (!imageDrawn) {
      let gradient = ctx.createLinearGradient(b.x - drawRSq, b.y - drawRSq, b.x + drawRSq, b.y + drawRSq);
      gradient.addColorStop(0, "#fe2c55");
      gradient.addColorStop(1, "#8e051d");
      ctx.fillStyle = gradient;
      ctx.fillRect(b.x - drawRSq, b.y - drawRSq, drawRSq * 2, drawRSq * 2);

      let initialText = "🎁";
      let targetName = b.senderId || b.id;
      if (targetName && !targetName.startsWith("gift_")) {
        initialText = targetName.charAt(0).toUpperCase();
      }
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold " + Math.floor(drawRSq * 0.9) + "px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(initialText, b.x, b.y);
    }
    ctx.restore();

    if (b.triggerStyle === "floral_frame") {
      drawSquareFloralFrame(b.x, b.y, drawRSq, scale, false, now);
    } else if (b.triggerStyle === "floral_vip") {
      drawSquareFloralFrame(b.x, b.y, drawRSq, scale, true, now);
      drawVipStamp(b.x, b.y, drawRSq, scale);
    } else {
      ctx.save();
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(b.x - drawRSq, b.y - drawRSq, drawRSq * 2, drawRSq * 2, 18 * scale);
      } else {
        ctx.rect(b.x - drawRSq, b.y - drawRSq, drawRSq * 2, drawRSq * 2);
      }
      ctx.lineWidth = Math.max(2.5, 3.5 * scale);
      ctx.strokeStyle = "#38bdf8";
      ctx.shadowBlur = 0;
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  // Gelembung foto bulat realistis dengan efek lentur (wobble + bounce squash) & lapisan sabun 3D
  const wobble = Math.sin(now * (b.wobbleSpeed || 0.0055) + (b.wobblePhase || 0)) * 0.042;
  const bounceSquash = (b.bouncePulse || 0) * 0.13 * (b.bounceAxisX || 1);
  const rx = drawR * (1 + wobble + bounceSquash);
  const ry = drawR * (1 - wobble - bounceSquash);
  const rot = Math.sin(now * 0.0022 + (b.wobblePhase || 0)) * 0.18;
  const hue = (b.hueOffset || 195) + now * 0.035;

  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();

  ctx.globalAlpha = b.isMain ? 0.90 : 0.80;
  let imageDrawn = false;
  if (b.img.complete && b.img.naturalWidth > 0) {
    try {
      ctx.drawImage(b.img, -rx, -ry, rx * 2, ry * 2);
      imageDrawn = true;
    } catch (e) {
      imageDrawn = false;
    }
  }

  if (!imageDrawn) {
    const gradient = ctx.createLinearGradient(-rx, -ry, rx, ry);
    gradient.addColorStop(0, "#25f4ee");
    gradient.addColorStop(1, "#0284c7");
    ctx.fillStyle = gradient;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);

    let initialText = "🫧";
    const targetName = b.senderId || b.id;
    if (targetName && !targetName.startsWith("gift_")) {
      initialText = targetName.charAt(0).toUpperCase();
    }
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold " + Math.floor(drawR * 0.85) + "px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initialText, 0, 0);
  }
  ctx.restore();

  drawSoapBubbleShell(b.x, b.y, rx, ry, rot, hue, b.isMain ? 1 : 0.88, false);

  if (b.isMain) {
    const labelScale = Math.max(0.55, b.radius / 38);
    const fontSize = Math.max(8, Math.floor(12 * labelScale));
    const offset1 = Math.max(10, Math.floor(14 * labelScale));
    const offset2 = Math.max(19, Math.floor(26 * labelScale));

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.85)";
    ctx.shadowBlur = 4;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold " + fontSize + "px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(b.id, b.x, b.y + b.radius + offset1);

    ctx.fillStyle = "#00eaff";
    ctx.font = "bold " + fontSize + "px Arial";
    ctx.fillText("❤ " + b.likes, b.x, b.y + b.radius + offset2);
    ctx.restore();
  }
}

function drawBubbles() {
  const now = Date.now();
  // Lapisan gelembung sabun transparan melayang
  for (let i = 0; i < ambientSoapBubbles.length; i++) {
    const sb = ambientSoapBubbles[i];
    const lifeFade = sb.life > 0 ? Math.max(0, 1 - (now - sb.created) / sb.life) : 1;
    const wob = Math.sin(now * 0.004 + sb.phase) * 0.05;
    drawSoapBubbleShell(
      sb.x,
      sb.y,
      sb.radius * (1 + wob),
      sb.radius * (1 - wob),
      0.2,
      sb.hueShift + now * 0.04,
      sb.alpha * lifeFade,
      true
    );
  }

  userMap.forEach(b => drawBubble(b));
  floatingBubbles.forEach(b => drawBubble(b));

  // Taburan kelopak bunga terbang saat gift frame bunga muncul / memantul
  for (let i = 0; i < floralBurstPetals.length; i++) {
    const p = floralBurstPetals[i];
    const lifeAlpha = Math.max(0, 1 - (now - p.created) / p.life);
    drawFloatingPetal(p.x, p.y, p.size, p.rot, p.color, lifeAlpha * 0.92);
  }
}

function updateLeaderboard() {
  const rankListEl = document.getElementById('rankList');
  if (!rankListEl) return;

  const sortedPlayers = Array.from(userMap.values())
    .sort((a, b) => b.likes - a.likes)
    .slice(0, 10);

  if (sortedPlayers.length === 0) {
    rankListEl.innerHTML = '<div class="rank-item"><span>Menunggu...</span><span></span></div>';
    return;
  }

  rankListEl.innerHTML = sortedPlayers.map((player, index) => `
    <div class="rank-item">
      <span class="rank-name">${index + 1}. ${player.id}</span>
      <span class="rank-score">${player.likes}</span>
    </div>
  `).join('');
}

function updateTotalLikes(amount) {
  const el = document.getElementById('totalLikeTxt');
  if(el) {
    let current = parseInt(el.innerText) || 0;
    el.innerText = current + amount;
  }
}

function markBubbleConnected(label) {
  const dot = document.getElementById('statusDot');
  const txt = document.getElementById('statusTxt');
  if (dot) dot.classList.add('connected');
  if (txt) txt.innerText = label || '🟢 Connected';
}

socket.on('connect', () => {
  if (ROOM && typeof socket.emit === 'function') {
    socket.emit('join-room', { room: ROOM });
  }
  markBubbleConnected('🟢 Connected');
});

socket.on('disconnect', () => {
  const dot = document.getElementById('statusDot');
  const txt = document.getElementById('statusTxt');
  if (dot) dot.classList.remove('connected');
  if (txt) txt.innerText = '🔴 Disconnected';
});

function extractBubbleAvatar(data) {
  if (!data) return "";
  return data.profilePic || data.profilePictureUrl || data.userAvatar || data.profilePicUrl || data.avatarUrl || (data.extendedUser && data.extendedUser.profilePictureUrl) || (data.user && (data.user.profilePictureUrl || data.user.profilePic)) || "";
}

const recentJoins = new Map();
function handleViewerJoinEvent(data) {
  if (!data) return;
  const uniqueId = String(data.uniqueId || data.username || data.nickname || "").trim();
  const nickname = String(data.nickname || uniqueId || "Teman").trim();
  if (!uniqueId) return;

  const avatarUrl = extractBubbleAvatar(data);
  const now = Date.now();
  if (recentJoins.has(uniqueId) && now - recentJoins.get(uniqueId) < 10000) {
    // Tetap upgrade foto profil jika sebelumnya belum tersedia
    if (avatarUrl) spawnBubble(uniqueId, avatarUrl);
    return;
  }
  recentJoins.set(uniqueId, now);
  setTimeout(() => { recentJoins.delete(uniqueId); }, 12000);

  spawnBubble(uniqueId, avatarUrl);
  speakText(`Halo ${nickname}, selamat datang, bantuin tap tap layar ya?`);
}

const recentChats = new Map();
async function handleChatEvent(data) {
  if (!data) return;
  const uniqueId = String(data.uniqueId || data.username || data.nickname || "").trim();
  const avatarUrl = extractBubbleAvatar(data);
  if (uniqueId) {
    spawnBubble(uniqueId, avatarUrl);
  }

  let namaPanggilan = data.nickname || data.uniqueId || "User";
  if (!namaPanggilan || namaPanggilan.toLowerCase().includes("unknown")) return;

  let komentar = String(data.comment || data.text || "").trim();
  if (!komentar) return;
  if (komentar.length > 120) return;

  const userKey = `${namaPanggilan}_${komentar}`;
  const now = Date.now();
  if (recentChats.has(userKey) && now - recentChats.get(userKey) < 5000) {
    return;
  }
  recentChats.set(userKey, now);
  setTimeout(() => { recentChats.delete(userKey); }, 6000);

  let teksYangDiucapkan = `${namaPanggilan}, ${komentar}`;
  try {
    speakText(teksYangDiucapkan);
  } catch (err) {
    console.error("Gagal generate TTS:", err);
  }
}

const recentLikes = new Map();
function handleLikeEvent(data) {
  if (!data) return;
  const uniqueId = String(data.uniqueId || data.username || data.nickname || "").trim();
  if (!uniqueId) return;
  const likeCount = Math.max(1, Number(data.likeCount || data.count || 1) || 1);
  const dedupeKey = `${uniqueId}_${likeCount}`;
  const now = Date.now();
  if (recentLikes.has(dedupeKey) && now - recentLikes.get(dedupeKey) < 700) {
    return;
  }
  recentLikes.set(dedupeKey, now);
  if (recentLikes.size > 120) {
    const firstKey = recentLikes.keys().next().value;
    recentLikes.delete(firstKey);
  }

  const avatarUrl = extractBubbleAvatar(data);
  spawnBubble(uniqueId, avatarUrl);
  spawnLikeBubble(uniqueId, avatarUrl);

  const player = userMap.get(uniqueId);
  if (player) {
    player.likes += likeCount;
  }
  updateTotalLikes(likeCount);
  updateLeaderboard();
}

const recentGifts = new Map();
async function handleGiftEvent(data) {
  if (!data) return;
  if (data.giftType === 1 && data.repeatEnd === false) return;
  const uniqueId = String(data.uniqueId || data.username || data.nickname || "Sultan").trim();
  const giftName = String(data.giftName || data.name || "Gift");
  const repeatCount = Math.max(1, Number(data.repeatCount || data.giftCount || 1) || 1);
  const coinVal = Number(data.coinCount || data.diamondCount || 1) || 1;

  const giftKey = `${uniqueId}_${giftName}_${repeatCount}_${coinVal}`;
  const now = Date.now();
  if (recentGifts.has(giftKey) && now - recentGifts.get(giftKey) < 1200) {
    return;
  }
  recentGifts.set(giftKey, now);
  if (recentGifts.size > 100) {
    const firstKey = recentGifts.keys().next().value;
    recentGifts.delete(firstKey);
  }

  const avatarUrl = extractBubbleAvatar(data);
  spawnBubble(uniqueId, avatarUrl);
  createGiftExplosion(uniqueId, avatarUrl, coinVal, giftName);

  try {
    const namaGift = data.nickname || uniqueId || "teman";
    const teksGift = `Makasih banget ya ${namaGift} atas gift ${giftName}`;
    speakText(teksGift);
  } catch (err) {
    console.error("Gagal generate TTS gift:", err);
  }

  if (typeof notifBox !== 'undefined' && notifBox) {
    const row = document.createElement('div');
    const isSultan = (data.coinCount && data.coinCount >= 10) || (data.diamondCount && data.diamondCount >= 10);
    row.className = isSultan ? 'notif-row gift sultan-gift' : 'notif-row gift';

    const boxAvatar = avatarUrl && avatarUrl.trim() !== "" ? proxyImg(avatarUrl) : fallbackAvatar;
    row.innerHTML = `
      <img src="${boxAvatar}" class="gift-avatar" onerror="this.onerror=null;this.src=fallbackAvatar;">
      <div class="gift-info">
        <div class="gift-user">@${uniqueId} ${isSultan ? '<span class="gift-badge">Sultan VIP</span>' : ''}</div>
        <div class="gift-detail">Mengirim <b>${giftName}</b></div>
      </div>
      <div class="gift-count">x${repeatCount}</div>
    `;

    notifBox.appendChild(row);
    if (notifBox.children.length > 3) {
      notifBox.removeChild(notifBox.firstChild);
    }

    setTimeout(() => {
      row.style.opacity = '0';
      row.style.transform = 'translateX(-50px) scale(0.9)';
      setTimeout(() => { if (row.parentElement) { row.remove(); } }, 300);
    }, 4000);
  }
}

socket.on('viewer-join', handleViewerJoinEvent);
socket.on('member', handleViewerJoinEvent);
socket.on('join', handleViewerJoinEvent);
socket.on('chat', handleChatEvent);
socket.on('comment', handleChatEvent);
socket.on('like', handleLikeEvent);
socket.on('gift', handleGiftEvent);

// Native Android WebView Event Bridge (FloatingChatService)
window.triggerSocketEvent = function(type, rawData) {
  try {
    const parsed = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
    markBubbleConnected('🟢 Live Bridge');
    if (type === 'viewer-join' || type === 'member' || type === 'join') {
      handleViewerJoinEvent(parsed);
    } else if (type === 'chat' || type === 'comment') {
      handleChatEvent(parsed);
    } else if (type === 'like') {
      handleLikeEvent(parsed);
    } else if (type === 'gift') {
      handleGiftEvent(parsed);
    }
  } catch (err) {
    console.warn('[Buble2] triggerSocketEvent error:', err);
  }
};

function toggleDebugPanel(){
  const panel = document.getElementById('simPanel');
  if(!panel) return;
  panel.classList.toggle('hidden');
  if (!fullCameraMode && cameraWrapper) {
    cameraWrapper.style.zIndex = '25';
  }
}

document.addEventListener('pointerdown', (e) => {
  const panel = document.getElementById('simPanel');
  if (!panel || panel.classList.contains('hidden')) return;
  const toggleBtn = document.getElementById('togglePanelBtn');
  if (panel.contains(e.target)) return;
  if (toggleBtn && toggleBtn.contains(e.target)) return;
  if (cameraWrapper && cameraWrapper.contains(e.target)) return;
  panel.classList.add('hidden');
});

function toggleRankPanel() {
  const board = document.getElementById('rankingBoard');
  if(board) board.classList.toggle('hidden');
}

function toggleBottomControlsBar() {
  const bar = document.getElementById('bottomControlsBar');
  const btn = document.getElementById('toggleControlsBtn');
  if (!bar) return;
  bar.classList.toggle('hidden');
  if (btn) {
    if (bar.classList.contains('hidden')) {
      btn.innerText = '👁️ Show';
    } else {
      btn.innerText = '👁️ Menu';
    }
  }
}

function startBotLike(){
  if(autoLikeInterval) return;
  autoLikeInterval = setInterval(() => {
    const users = Array.from(userMap.keys());
    if(users.length === 0) return;
    const randomId = users[Math.floor(Math.random() * users.length)];
    const user = userMap.get(randomId);
    if(!user) return;

    spawnBubbleClone(user);
    user.likes += 1;
    updateTotalLikes(1);
    updateLeaderboard();
  }, 200);
}

function stopBotLike(){
  clearInterval(autoLikeInterval);
  autoLikeInterval = null;
}

function toggleAutoLike() {
  if(autoLikeInterval) stopBotLike();
  else startBotLike();
}

function testAutoJoinSimulation() {
  const randomNames = ["Slayer", "GamerX", "Zack", "Rian", "Luffy", "Naruto", "Boba", "Alice", "Ken", "Rini"];
  const randomId = randomNames[Math.floor(Math.random() * randomNames.length)] + "_" + Math.floor(Math.random() * 100);
  spawnBubble(randomId, null);
}

function simulateChat() {
    const data = {
        uniqueId: "user_simulasi",
        nickname: "Bang Robot",
        comment: "Halo semuanya bantu tap tap ya",
        profilePic: "https://placehold.co/100"
    };
    speakText(data.comment);
}

function testBubleGiftRule(rule) {
  const activeRule = rule || giftRules[0] || defaultGiftRules[0];
  const label = (activeRule.label || activeRule.keyword || "Gift").split(',')[0].trim();
  const fakeGift = {
    uniqueId: "sultan_gaming",
    nickname: "Sultan Gaming",
    profilePic: "https://placehold.co/100",
    giftName: `${activeRule.emoji || '🎁'} ${label}`,
    diamondCount: activeRule.coins || 1,
    coinCount: activeRule.coins || 1
  };
  createGiftExplosion(fakeGift.uniqueId, fakeGift.profilePic, fakeGift.coinCount, fakeGift.giftName, activeRule);
  speakText(`Terima kasih ${fakeGift.nickname} atas gift ${label}`);
}

function simulateGift() {
  const randomRule = giftRules[Math.floor(Math.random() * giftRules.length)] || defaultGiftRules[0];
  testBubleGiftRule(randomRule);
}

function simulateLike() {
  const users = Array.from(userMap.keys());
  if(users.length === 0) {
    testAutoJoinSimulation();
  }
  const keys = Array.from(userMap.keys());
  const randomId = keys[Math.floor(Math.random() * keys.length)];
  const user = userMap.get(randomId);
  if (user) {
    spawnLikeBubble(user.id, null);
    user.likes += 1;
    updateTotalLikes(1);
    updateLeaderboard();
  }
}

let cameraStream = null;
let fullCameraMode = false;
let cameraFacing = "user";

async function toggleCamera() {
  const wrapper = document.getElementById('cameraWrapper');
  const video = document.getElementById('cameraVideo');

  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
    video.srcObject = null;
    fullCameraMode = false;
    wrapper.classList.remove('fullscreen-camera');
    gameFrame.classList.remove('cam-bg');
    wrapper.classList.add('hidden');
    camFloatX = null;
    camFloatY = null;
    return;
  }
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cameraFacing }, audio: false });
    video.srcObject = cameraStream;
    video.style.transform = cameraFacing === "user" ? "scaleX(-1)" : "scaleX(1)";
    wrapper.classList.remove('hidden');
    camFloatX = null;
    camFloatY = null;
    if (isCameraFloating && !fullCameraMode) {
      syncCameraFloatPositionFromDom(true);
    }
  } catch (err) { alert('Kamera tidak ditemukan'); }
}

async function switchCamera(){
  cameraFacing = cameraFacing === "user" ? "environment" : "user";
  if(!cameraStream) return;
  try {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cameraFacing }, audio: false });
    const video = document.getElementById("cameraVideo");
    video.srcObject = cameraStream;
    video.style.transform = cameraFacing === "user" ? "scaleX(-1)" : "scaleX(1)";
  } catch(err) {}
}

function toggleFullCamera() {
  if (!cameraStream) return alert('Aktifkan kamera dulu');
  const wrapper = document.getElementById('cameraWrapper');
  const slider = document.getElementById('camSizeSlider');
  
  fullCameraMode = !fullCameraMode;
  
  if (fullCameraMode) {
    wrapper.classList.add('fullscreen-camera');
    gameFrame.classList.add('cam-bg'); 
    wrapper.style.left = '0px'; 
    wrapper.style.top = '0px';
    wrapper.style.width = '100%';
    wrapper.style.height = '100%';
  } else {
    wrapper.classList.remove('fullscreen-camera');
    gameFrame.classList.remove('cam-bg');
    wrapper.style.zIndex = '25';
    const currentSliderSize = slider ? slider.value : 110;
    wrapper.style.width = `${currentSliderSize}px`;
    wrapper.style.height = `${currentSliderSize}px`;
    wrapper.style.transform = 'none';
    const frameW = gameFrame ? gameFrame.clientWidth : width;
    const resetLeft = Math.max(0, (frameW - parseFloat(currentSliderSize)) * 0.5);
    const resetTop = 155;
    wrapper.style.left = `${resetLeft}px`;
    wrapper.style.top = `${resetTop}px`;
    camFloatX = resetLeft;
    camFloatY = resetTop;
    if (isCameraFloating) {
      syncCameraFloatPositionFromDom(true);
    }
  }
}

const cameraWrapper = document.getElementById('cameraWrapper');
let isDragging = false;
let startX = 0, startY = 0, initialLeft = 0, initialTop = 0;

if (cameraWrapper) {
  cameraWrapper.style.zIndex = '25';
  cameraWrapper.addEventListener('mousedown', startDrag);
  cameraWrapper.addEventListener('touchstart', startDrag, { passive: false });
}

function clampCameraPosition(leftPx, topPx) {
  if (!cameraWrapper || !gameFrame) return { left: leftPx, top: topPx };
  const maxLeft = Math.max(0, gameFrame.clientWidth - cameraWrapper.offsetWidth);
  const maxTop = Math.max(0, gameFrame.clientHeight - cameraWrapper.offsetHeight);
  return {
    left: Math.max(0, Math.min(maxLeft, leftPx)),
    top: Math.max(0, Math.min(maxTop, topPx))
  };
}

function startDrag(e) {
  if (!cameraWrapper || fullCameraMode || cameraWrapper.classList.contains('hidden')) return;
  if (e.cancelable) e.preventDefault();
  e.stopPropagation();

  const frameRect = gameFrame.getBoundingClientRect();
  const camRect = cameraWrapper.getBoundingClientRect();
  const scaleX = frameRect.width > 0 ? (gameFrame.clientWidth / frameRect.width) : 1;
  const scaleY = frameRect.height > 0 ? (gameFrame.clientHeight / frameRect.height) : 1;

  initialLeft = (camRect.left - frameRect.left) * scaleX;
  initialTop = (camRect.top - frameRect.top) * scaleY;

  cameraWrapper.style.transform = 'none';
  cameraWrapper.style.transition = 'none';
  cameraWrapper.style.left = `${initialLeft}px`;
  cameraWrapper.style.top = `${initialTop}px`;
  cameraWrapper.classList.add('dragging');
  isDragging = true;

  if (e.touches && e.touches.length > 0) {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
  } else {
    startX = e.clientX;
    startY = e.clientY;
  }
}

document.addEventListener('mousemove', dragMove);
document.addEventListener('touchmove', dragMove, { passive: false });

function dragMove(e) {
  if (!isDragging || fullCameraMode || !cameraWrapper) return;
  if (e.cancelable) e.preventDefault();
  let clientX = e.touches && e.touches.length > 0 ? e.touches[0].clientX : e.clientX;
  let clientY = e.touches && e.touches.length > 0 ? e.touches[0].clientY : e.clientY;

  const frameRect = gameFrame.getBoundingClientRect();
  const scaleX = frameRect.width > 0 ? (gameFrame.clientWidth / frameRect.width) : 1;
  const scaleY = frameRect.height > 0 ? (gameFrame.clientHeight / frameRect.height) : 1;
  const dx = (clientX - startX) * scaleX;
  const dy = (clientY - startY) * scaleY;

  const clamped = clampCameraPosition(initialLeft + dx, initialTop + dy);
  cameraWrapper.style.left = `${clamped.left}px`;
  cameraWrapper.style.top = `${clamped.top}px`;
  camFloatX = clamped.left;
  camFloatY = clamped.top;
}

document.addEventListener('mouseup', stopDrag);
document.addEventListener('touchend', stopDrag);
document.addEventListener('touchcancel', stopDrag);

function stopDrag() {
  if (!isDragging) return;
  isDragging = false;
  if (cameraWrapper) {
    cameraWrapper.classList.remove('dragging');
    cameraWrapper.style.transition = isCameraFloating ? 'none' : 'box-shadow 0.2s ease';
  }
}

let bubleLastPerfMs = 0;
let bublePhysAccumMs = 0;
let bubleLastRenderMs = 0;
const BUBLE_PHYS_STEP_MS = 1000 / 60;
const BUBLE_RENDER_INTERVAL_MS = 1000 / 30;

function drawFrame(nowPerfMs) {
  requestAnimationFrame(drawFrame);
  const now = typeof nowPerfMs === 'number' ? nowPerfMs : performance.now();
  if (document.hidden) {
    bubleLastPerfMs = now;
    bubleLastRenderMs = now;
    bublePhysAccumMs = 0;
    return;
  }
  if (!bubleLastPerfMs) bubleLastPerfMs = now;
  const elapsed = Math.min(80, Math.max(0, now - bubleLastPerfMs));
  bubleLastPerfMs = now;
  bublePhysAccumMs += elapsed;

  let steps = 0;
  while (bublePhysAccumMs >= BUBLE_PHYS_STEP_MS && steps < 3) {
    updateBubbles();
    bublePhysAccumMs -= BUBLE_PHYS_STEP_MS;
    steps++;
  }
  if (bublePhysAccumMs > BUBLE_PHYS_STEP_MS * 3) bublePhysAccumMs = 0;

  if (bubleLastRenderMs > 0 && (now - bubleLastRenderMs) < (BUBLE_RENDER_INTERVAL_MS - 1.5)) {
    return;
  }
  bubleLastRenderMs = (bubleLastRenderMs > 0 && (now - bubleLastRenderMs) <= BUBLE_RENDER_INTERVAL_MS * 2.5)
    ? (bubleLastRenderMs + BUBLE_RENDER_INTERVAL_MS)
    : now;

  ctx.clearRect(0, 0, width, height);
  drawBubbles();
}

updateCanvasSize();

const DEFAULT_BUBLE_BG = "";
let isCustomBgImage = false;
const bgVideo = document.getElementById("bgVideo");
const videoPicker = document.getElementById("videoPicker");
const bgImage = document.getElementById("bgImage");
const imgPicker = document.getElementById("imgPicker");

function restoreDefaultBackgroundImg() {
    if (bgImage) {
        isCustomBgImage = false;
        bgImage.removeAttribute("src");
        bgImage.style.display = "none";
    }
}

function selectBackgroundVideo() {
    if(videoPicker) videoPicker.click();
}

if(videoPicker) {
    videoPicker.addEventListener("change", function(e){
        const file = e.target.files[0];
        if(!file) return;
        if (bgImage) bgImage.style.display = "none";
        const url = URL.createObjectURL(file);
        bgVideo.src = url;
        bgVideo.style.display = "block";
        bgVideo.play();
    });
}

function removeBackgroundVideo(){
    if(bgVideo) {
        bgVideo.pause();
        bgVideo.removeAttribute("src");
        bgVideo.load();
        bgVideo.style.display = "none";
        if (!isCustomBgImage) {
            restoreDefaultBackgroundImg();
        }
    }
}

function selectBackgroundImg() {
    if(imgPicker) imgPicker.click();
}

if(imgPicker) {
    imgPicker.addEventListener("change", function(e){
        const file = e.target.files[0];
        if(!file) return;
        if(bgVideo) {
            bgVideo.pause();
            bgVideo.removeAttribute("src");
            bgVideo.load();
            bgVideo.style.display = "none";
        }
        const url = URL.createObjectURL(file);
        isCustomBgImage = true;
        bgImage.src = url;
        bgImage.style.display = "block";
    });
}

function removeBackgroundImg(){
    restoreDefaultBackgroundImg();
}

const camSizeSlider = document.getElementById('camSizeSlider');
let bublePanelSaveTimer = null;

function applyBubleCameraSize(newSize) {
  const sizeVal = Math.max(70, Math.min(250, parseInt(newSize, 10) || 110));
  if (camSizeSlider) camSizeSlider.value = String(sizeVal);
  if (!fullCameraMode && cameraWrapper) {
    cameraWrapper.style.width = `${sizeVal}px`;
    cameraWrapper.style.height = `${sizeVal}px`;
    cameraWrapper.style.borderRadius = "50%";
    if (camFloatX !== null && camFloatY !== null) {
      const clamped = clampCameraPosition(camFloatX, camFloatY);
      camFloatX = clamped.left;
      camFloatY = clamped.top;
      cameraWrapper.style.left = `${camFloatX}px`;
      cameraWrapper.style.top = `${camFloatY}px`;
    }
  }
}

function savePanelSettings(showFeedback = false) {
  const camSize = camSizeSlider ? (parseInt(camSizeSlider.value, 10) || 110) : 110;
  persistBubleGiftRules();
  writePersistentRaw(BUBLE_PANEL_SETTINGS_KEY, JSON.stringify({
    camSize,
    isTtsMuted: isBubleTtsMuted,
    isCameraFloating,
    savedAt: Date.now()
  }));
  if (showFeedback) {
    const btn = document.getElementById('btnSavePanelSettings');
    if (btn) {
      btn.textContent = '✅ Tersimpan!';
      clearTimeout(bublePanelSaveTimer);
      bublePanelSaveTimer = setTimeout(() => {
        btn.textContent = '💾 Simpan Pengaturan';
      }, 2000);
    }
  }
}

function loadPanelSettings() {
  try {
    const raw = readPersistentRaw(BUBLE_PANEL_SETTINGS_KEY);
    if (!raw) {
      applyBubleTtsUi();
      applyCameraFloatUi();
      return;
    }
    const s = JSON.parse(raw);
    if (s && s.camSize) applyBubleCameraSize(s.camSize);
    if (s && typeof s.isTtsMuted === 'boolean') {
      isBubleTtsMuted = s.isTtsMuted;
      if (isBubleTtsMuted) stopAllBubleTts();
    }
    if (s && typeof s.isCameraFloating === 'boolean') {
      isCameraFloating = s.isCameraFloating;
    }
  } catch (e) {}
  applyBubleTtsUi();
  applyCameraFloatUi();
}

if (camSizeSlider) {
  camSizeSlider.addEventListener('input', function(e) {
    applyBubleCameraSize(e.target.value);
    savePanelSettings(false);
  });
}
loadPanelSettings();

function toggleFullscreen() {
  const doc = window.document;
  const docEl = doc.documentElement;
  const requestFullScreen = docEl.requestFullscreen || docEl.mozRequestFullScreen || docEl.webkitRequestFullScreen || docEl.msRequestFullscreen;
  const cancelFullScreen = doc.exitFullscreen || doc.mozCancelFullScreen || doc.webkitExitFullscreen || doc.msExitFullscreen;
  const isFullScreen = doc.fullscreenElement || doc.mozFullScreenElement || doc.webkitFullscreenElement || doc.msFullscreenElement;

  if (!isFullScreen) {
    if (requestFullScreen) {
      requestFullScreen.call(docEl).catch(err => {});
    }
  } else {
    if (cancelFullScreen) {
      cancelFullScreen.call(doc);
    }
  }
}

drawFrame();

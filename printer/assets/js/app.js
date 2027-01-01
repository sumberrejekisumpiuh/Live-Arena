// DATA
let connection = null;
if (typeof window !== 'undefined' && !window._disableDefaultConnection && typeof TikTokIOConnection !== 'undefined') {
    try {
        connection = new TikTokIOConnection(undefined);
    } catch (e) {
        console.warn("TikTokIOConnection init skipped:", e);
    }
}
let gameWords = [];
let gameSelectedWord = null;
let gameTimer = null;
let gameStatus = true; // Auto enabled by default

// Config - default all TRUE so printing works immediately
let confComment = true;
let confLike = true;
let confShare = true;
let confJoin = true;

// START
$(document).ready(() => {
    console.log("App.js Loaded and Ready");

    // Dynamic Responsive Resize
    function resizeContainer() {
        let height = window.innerHeight;
        let availableWidth = window.innerWidth;
        // Gunakan availableWidth secara penuh jika dalam container overlay, atau pertahankan rasio 9:16 jika tinggi lebih dominan
        let width = Math.min(availableWidth, Math.round((9 / 16) * height));
        if (width <= 0) width = availableWidth;

        $("#gameSize").html(width + 'x' + height);
        $(".container").css({ 'width': '100%', 'height': '100%' });
        $(".printer").css({ 'width': '100%', 'height': '100%' });

        // Safe Paper Height yang proporsional dengan tinggi container
        let containerH = $("#paperContainer").outerHeight() || Math.round(height * 0.65);
        let paperHeight = Math.max(Math.round(containerH * 0.85), 180);

        $("#paper").css({
            'height': paperHeight + 'px',
            'min-height': '180px'
        });
    }
    resizeContainer();
    $(window).resize(function() {
        resizeContainer();
    });
    setTimeout(resizeContainer, 300);
    setTimeout(resizeContainer, 1000);

    // Restore saved settings from localStorage before loading
    restoreSavedSetting();

    // Auto initialize game & settings immediately on load!
    loadSetting();
    loadGame();
    gameStatus = true;

    // Tambahkan struk pembuka printer siap (monokrom thermal)
    setTimeout(() => {
        addContent("<div class='tp-sys-note'>=== THERMAL PRINTER SIAP ===<br><span style='font-weight:normal; font-size:9.5px;'>Tebak kata di bawah untuk cetak fotomu!</span></div>");
    }, 500);

    // Connect Button
    $("#targetConnect").click(function(e) {
        let targetLive = $("#targetUsername").val();
        connect(targetLive);
    });

    // Start / Restart Game Button
    $("#btnPrepare").click(function(e) {
        console.log("START / RESTART GAME Button Clicked");
        playSound(1);
        playSound(2);
        playSound(3);
        playSound(4);
        speakTTS(MSG_TEST);

        // Bersihkan isi lama jika terlalu penuh
        if ($('#paper .item').length > 50) {
            $('#paper').empty();
        }

        // Tampilkan struk konfirmasi game mulai (monokrom thermal)
        addContent("<div class='tp-sys-note'>=== GAME DIMULAI! ===<br><span style='font-weight:normal; font-size:9.5px;'>Silakan tebak kata atau kirim gift!</span></div>");

        // Load fresh game word
        loadGame();
        loadSetting();
        gameStatus = true;
    });

    // Save config -> persist + auto-close modal
    $("#btnSave").click(function(e) {
        e.preventDefault();
        loadSetting();
        persistSetting();
        addContent("<div class='tp-sys-note'>[ Pengaturan Disimpan ]</div>");
        if (typeof window.onPrinterSettingsSaved === 'function') {
            window.onPrinterSettingsSaved();
        } else if (typeof window.closePrinterSettings === 'function') {
            setTimeout(window.closePrinterSettings, 320);
        }
    });
});

/*
* GAME PLAY
*/

function speakTTS(msg) {
    if (typeof speak === 'function') {
        speak(msg, {
            amplitude: 100,
            pitch: 100,
            speed: 150,
            wordgap: 5
        });
    } else {
        console.log("[TTS Dummy]:", msg);
    }
}

function censor(word) {
    if (!word) return '***';
    let censored = [];
    let length = word.length;
    let target = Math.ceil(length / 2);

    let range_start = 2;
    let range_end = target;

    for (let i = 0; i < length; i++) {
        let c = word.charAt(i);
        if (i >= range_start && i <= range_end) {
            censored.push("*");
        } else {
            censored.push(c);
        }
    }

    return censored.join("");
}

function copyArray(a) {
    let b = [];
    for (let i = 0; i < a.length; i++) {
        b[i] = a[i];
    }
    return b;
}

function shuffle(a) {
    let j, x, i;
    for (i = a.length - 1; i > 0; i--) {
        j = Math.floor(Math.random() * (i + 1));
        x = a[i];
        a[i] = a[j];
        a[j] = x;
    }
    return copyArray(a);
}

function countDown() {
    let timeleft = 60 * 5; // 5 Mins

    if (gameTimer != null) {
        clearInterval(gameTimer);
    }

    gameTimer = setInterval(function() {
        if (timeleft <= 0){
            clearInterval(gameTimer);
            loadGame();
        }

        $("#gameTimeout").html(timeleft.toLocaleString() + "s");
        timeleft -= 1;
    }, 1000);
}

let gameCurrentActualWord = null;

function loadGame() {
    console.log("loadGame() start");
    try {
        if (typeof WORDS === 'undefined' || !Array.isArray(WORDS) || WORDS.length === 0) {
            console.warn("WORDS is not defined or empty, using defaults");
            WORDS = [
                "hewan|gajah", "hewan|harimau", "hewan|singa", "hewan|kucing", "hewan|kelinci",
                "buah|apel", "buah|mangga", "buah|pisang", "buah|semangka", "buah|jeruk",
                "benda|meja", "benda|kursi", "benda|laptop", "benda|sepatu", "benda|dompet"
            ];
        }

        if (gameWords.length < 1) {
            gameWords = shuffle(WORDS);
        }

        let rawWord = gameWords.pop();
        gameSelectedWord = rawWord;
        console.log("Selected Raw Word:", rawWord);

        $("#gameWords").html(gameWords.length);

        if (typeof rawWord === 'string') {
            let splittedWord = rawWord.split("|");
            let category = splittedWord[0] || 'KATA';
            let actualWord = splittedWord[1] || rawWord;
            
            gameCurrentActualWord = actualWord;
            console.log("Actual Word to guess:", actualWord);

            $("#textGuess").html("<div style='font-size:70%;padding-bottom:5px;letter-spacing:1px;'>" + category.toUpperCase() + "</div>" + censor(actualWord));

            // Kirim kata aktif baru ke server agar diteruskan ke Printer Agent lokal & Demo Mode
            if (typeof socket !== 'undefined' && socket && socket.connected) {
                const activeRoom = (typeof ROOM !== 'undefined' && ROOM) ? ROOM : '';
                if (activeRoom) {
                    socket.emit("sync-word", { word: actualWord, room: activeRoom });
                }
            }

            countDown();
        } else {
            console.warn("gameSelectedWord is not a string, retrying...");
            loadGame();
        }
    } catch (err) {
        console.error("Error in loadGame():", err);
    }
}

function checkWinner(data, msg) {
    if (!gameCurrentActualWord || typeof msg !== 'string') return;
    
    const cleanWord = gameCurrentActualWord.trim().toLowerCase();
    const cleanMsg = msg.trim().toLowerCase();

    if (cleanWord === cleanMsg || cleanMsg.includes(cleanWord)) {
        console.log("🏆 WINNER DETECTED:", cleanMsg);

        // Ekstraksi Nama
        let userName = 'Unknown';
        if (data.nickname) userName = data.nickname;
        else if (data.uniqueId) userName = data.uniqueId;
        else if (data.user && data.user.nickname) userName = data.user.nickname;
        else if (data.user && data.user.uniqueId) userName = data.user.uniqueId;

        // Print Photo & Struk Pemenang di UI Struk (monokrom bingkai keren)
        addPhoto(data, "winner", gameCurrentActualWord);

        // Sound kemenangan
        playSound(4);

        // Play TTS
        let tssMsg = (typeof MSG_WINNER === 'string') ? MSG_WINNER.replace("|username|", userName) : `Selamat kepada ${userName} berhasil menebak kata!`;
        speakTTS(tssMsg);

        // Ambil URL foto profil dari data TikTok
        let photoUrl = '';
        if (data.profilePic) photoUrl = data.profilePic;
        else if (data.userAvatar) photoUrl = data.userAvatar;
        else if (data.user && data.user.profilePictureUrl) photoUrl = data.user.profilePictureUrl;

        // Cetak langsung ke Printer Thermal Bluetooth Android (jika aktif)
        if (window.AndroidPrinter && typeof window.AndroidPrinter.printWinner === 'function') {
            try {
                window.AndroidPrinter.printWinner(userName, gameCurrentActualWord || '', photoUrl || '');
                if (typeof syncAndroidPrinterStatus === 'function') setTimeout(syncAndroidPrinterStatus, 400);
            } catch (e) {
                console.warn("AndroidPrinter.printWinner failed:", e);
            }
        }

        // Perintahkan Printer Agent Lokal (jika masih dipakai via server)
        if (typeof socket !== 'undefined' && socket && socket.connected) {
            socket.emit("trigger-print-winner", {
                username: userName,
                word: gameCurrentActualWord,
                avatarUrl: photoUrl
            });
        }

        // Tunda sebentar lalu muat kata baru berikutnya
        setTimeout(() => {
            loadGame();
        }, 3500);
    }
}

const TP_SETTINGS_STORAGE_KEY = 'tp_printer_settings_v1';

function restoreSavedSetting() {
    try {
        const raw = localStorage.getItem(TP_SETTINGS_STORAGE_KEY);
        if (!raw) return;
        const saved = JSON.parse(raw);
        if (typeof saved.confComment === 'boolean' && $("#confComment").length) $("#confComment").prop('checked', saved.confComment);
        if (typeof saved.confLike === 'boolean' && $("#confLike").length) $("#confLike").prop('checked', saved.confLike);
        if (typeof saved.confShare === 'boolean' && $("#confShare").length) $("#confShare").prop('checked', saved.confShare);
        if (typeof saved.confJoin === 'boolean' && $("#confJoin").length) $("#confJoin").prop('checked', saved.confJoin);
    } catch (e) {
        console.warn("restoreSavedSetting failed:", e);
    }
}

function persistSetting() {
    try {
        localStorage.setItem(TP_SETTINGS_STORAGE_KEY, JSON.stringify({
            confComment,
            confLike,
            confShare,
            confJoin
        }));
    } catch (e) {
        console.warn("persistSetting failed:", e);
    }
}

function loadSetting() {
    confComment = $("#confComment").length ? $("#confComment").prop('checked') : true;
    confLike = $("#confLike").length ? $("#confLike").prop('checked') : true;
    confShare = $("#confShare").length ? $("#confShare").prop('checked') : true;
    confJoin = $("#confJoin").length ? $("#confJoin").prop('checked') : true;
    console.log("Settings Loaded:", { confComment, confLike, confShare, confJoin });
}

/*
* LIVE TIKTOK
*/

function connect(targetLive) {
    if (targetLive && targetLive.trim() !== '') {
        const cleanName = targetLive.replace('@', '').trim();
        $('#stateText').text('Connecting...');
        $("#usernameTarget").html("@" + cleanName);
        if (typeof socket !== 'undefined' && socket && socket.connected) {
            socket.emit('connect-tiktok', { username: cleanName, room: cleanName });
            $('#stateText').text(`Connecting to @${cleanName}...`);
        } else if (connection && typeof connection.connect === 'function') {
            connection.connect(cleanName, {
                enableExtendedGiftInfo: true
            }).then(state => {
                $('#stateText').text(`Connected ${state.roomId || ''}`);
            }).catch(errorMessage => {
                $('#stateText').text(errorMessage);
            });
        }
    } else {
        alert('Enter username first!');
    }
}

function sanitize(text) {
    if (typeof text !== 'string') return '';
    return text.replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function isPendingStreak(data) {
    return data.giftType === 1 && !data.repeatEnd;
}

function playSound(mode) {
    let el = document.getElementById("sfx" + mode);
    if (el) {
        el.currentTime = 0;
        el.play().catch(e => console.log("SFX Play Blocked:", e));
    }
}

function addContent(payload) {
    let content = $('#paper');
    if (!content.length) return;

    // Pastikan container paper punya tinggi yang terlihat
    if (content.height() < 180) {
        content.css('height', '260px');
    }

    content.append("<div class='item'>" + payload + "</div>");

    // Limiting DOM nodes to prevent OOM crash in long sessions
    const items = content.find('.item');
    if (items.length > 60) {
        items.slice(0, items.length - 60).remove();
    }

    // Scroll otomatis ke bawah agar struk terbaru langsung muncul
    const el = content.get(0);
    if (el) {
        content.stop().animate({ scrollTop: el.scrollHeight + 100 }, 300);
    }
}

function extractUserName(data) {
    if (!data) return 'Penonton';
    if (data.nickname) return String(data.nickname);
    if (data.uniqueId) return String(data.uniqueId);
    if (data.user && data.user.nickname) return String(data.user.nickname);
    if (data.user && data.user.uniqueId) return String(data.user.uniqueId);
    return 'Penonton';
}

function extractRawAvatarUrl(data) {
    if (!data) return '';
    return data.profilePic || data.userAvatar || data.avatarUrl || data.profilePictureUrl || (data.user && (data.user.profilePictureUrl || data.user.profilePic)) || '';
}

function buildMonoFallbackAvatar(userName) {
    const clean = String(userName || 'U').replace(/[^a-zA-Z0-9\s]/g, '').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    const initials = parts.length >= 2
        ? (parts[0][0] + parts[1][0]).toUpperCase()
        : (clean.slice(0, 2) || 'TT').toUpperCase();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" fill="#181818"/><rect x="4" y="4" width="88" height="88" fill="none" stroke="#ffffff" stroke-width="2" stroke-dasharray="4 3"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Courier New, monospace" font-weight="bold" font-size="36">${initials}</text></svg>`;
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

function formatReceiptTime() {
    try {
        const d = new Date();
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        const ss = String(d.getSeconds()).padStart(2, '0');
        return `${hh}:${mm}:${ss}`;
    } catch (e) {
        return '';
    }
}

function renderThermalActivityRow(tag, userName, rawPhotoUrl, messageHtml) {
    const safeUser = sanitize(userName);
    const fallbackSrc = buildMonoFallbackAvatar(userName);
    const imgSrc = (rawPhotoUrl && /^https?:\/\//i.test(rawPhotoUrl)) ? rawPhotoUrl : fallbackSrc;
    return `
        <div class="tp-act-row">
            <div class="tp-act-avatar-wrap">
                <img class="tp-act-avatar" src="${imgSrc}" onerror="this.onerror=null;this.src='${fallbackSrc}';" alt="${safeUser}" />
            </div>
            <div class="tp-act-body">
                <div class="tp-act-head">
                    <span class="tp-act-user">${safeUser}</span>
                    <span class="tp-act-tag">${sanitize(tag)}</span>
                </div>
                <div class="tp-act-msg">${messageHtml}</div>
            </div>
        </div>
    `;
}

function forwardActivityToAndroidPrinter(type, userName, messageText, rawPhotoUrl) {
    if (window.AndroidPrinter && typeof window.AndroidPrinter.printActivity === 'function') {
        try {
            window.AndroidPrinter.printActivity(type, userName, messageText, rawPhotoUrl || '');
            if (typeof syncAndroidPrinterStatus === 'function') setTimeout(syncAndroidPrinterStatus, 400);
        } catch (e) {
            console.warn("AndroidPrinter.printActivity failed:", e);
        }
    }
}

// Cache deduplikasi dan agregasi chat
let lastChatMessageHash = '';
let lastChatMessageTime = 0;
function addMessage(data, msg) {
    if (!data || msg === undefined || msg === null) return;

    const userName = extractUserName(data);
    const rawPhotoUrl = extractRawAvatarUrl(data);
    const rawText = String(msg).trim();
    const message = sanitize(rawText);
    if (!message) return;

    // Filter duplikasi chat yang sama dari user yang sama dalam 1.5 detik
    const now = Date.now();
    const msgHash = `${userName}:${message}`;
    if (msgHash === lastChatMessageHash && (now - lastChatMessageTime < 1500)) {
        return;
    }
    lastChatMessageHash = msgHash;
    lastChatMessageTime = now;

    // Check for voice command
    let command = message.split(" ")[0];
    if (command == "/say" || command == "/ngomong") {
        let cleanText = message.replace("/say", "").replace("/ngomong", "").trim();
        speakTTS(cleanText);
    } else {
        loadSetting();
        if (confComment) {
            addContent(renderThermalActivityRow("CHAT", userName, rawPhotoUrl, message));
            playSound(1);
            forwardActivityToAndroidPrinter("CHAT", userName, rawText, rawPhotoUrl);
        }
    }
}

let lastGiftHash = '';
let lastGiftTime = 0;
function addGift(data) {
    if (!data) return;

    if (isPendingStreak(data)) {
        return;
    }

    const userName = extractUserName(data);
    const rawPhotoUrl = extractRawAvatarUrl(data);

    let giftName = 'Gift';
    if (data.giftName) giftName = data.giftName;
    else if (data.name) giftName = data.name;
    else if (data.gift && data.gift.name) giftName = data.gift.name;

    let repeatCount = 1;
    if (data.repeatCount) repeatCount = data.repeatCount;
    else if (data.giftCount) repeatCount = data.giftCount;
    else if (data.diamondCount) repeatCount = data.diamondCount;

    const now = Date.now();
    const giftHash = `${userName}:${giftName}:${repeatCount}`;
    if (giftHash === lastGiftHash && (now - lastGiftTime < 1500)) {
        return;
    }
    lastGiftHash = giftHash;
    lastGiftTime = now;

    const fallbackSrc = buildMonoFallbackAvatar(userName);
    const imgSrc = (rawPhotoUrl && /^https?:\/\//i.test(rawPhotoUrl)) ? rawPhotoUrl : fallbackSrc;
    const safeUser = sanitize(userName);
    const safeGift = sanitize(String(giftName));

    // Struk Gift Monokrom Thermal dengan Foto Profil Besar + Bingkai VIP Keren
    addContent(`
        <div class="tp-hero-card tp-hero-gift">
            <div class="tp-hero-banner">&#10022; TERIMA KASIH GIFT &#10022;</div>
            <div class="tp-hero-crest">&#9670; &#10022; &#9670;</div>
            <div class="tp-ornate-frame tp-frame-gift">
                <span class="tp-corner tp-c-tl"></span>
                <span class="tp-corner tp-c-tr"></span>
                <span class="tp-corner tp-c-bl"></span>
                <span class="tp-corner tp-c-br"></span>
                <img class="tp-hero-avatar" src="${imgSrc}" onerror="this.onerror=null;this.src='${fallbackSrc}';" alt="${safeUser}" />
                <span class="tp-frame-ribbon">&#10022; VIP GIFT &#10022;</span>
            </div>
            <div class="tp-hero-name">@${safeUser}</div>
            <div class="tp-hero-pill">${safeGift} x${repeatCount}</div>
            <div class="tp-hero-sub">TERIMA KASIH DUKUNGANNYA!</div>
            <div class="tp-hero-time">${formatReceiptTime()}</div>
        </div>
    `);

    playSound(2);

    // Cetak langsung ke Printer Thermal Bluetooth Android (format visual sama persis)
    if (window.AndroidPrinter && typeof window.AndroidPrinter.printGift === 'function') {
        try {
            window.AndroidPrinter.printGift(userName, giftName, Number(repeatCount) || 1, rawPhotoUrl || '');
            if (typeof syncAndroidPrinterStatus === 'function') setTimeout(syncAndroidPrinterStatus, 400);
        } catch (e) {
            console.warn("AndroidPrinter.printGift failed:", e);
        }
    }

    if (typeof socket !== 'undefined' && socket && socket.connected) {
        socket.emit("trigger-print-gift", {
            username: userName,
            giftName: giftName,
            count: repeatCount,
            avatarUrl: rawPhotoUrl || ''
        });
    }
}

function addPhoto(data, reason, guessedWord) {
    const userName = extractUserName(data);
    const rawPhotoUrl = extractRawAvatarUrl(data);
    const fallbackSrc = buildMonoFallbackAvatar(userName);
    const imgSrc = (rawPhotoUrl && /^https?:\/\//i.test(rawPhotoUrl)) ? rawPhotoUrl : fallbackSrc;
    const safeUser = sanitize(userName);
    const wordDisplay = sanitize(String(guessedWord || gameCurrentActualWord || '')).toUpperCase();

    if (reason === 'winner') {
        addContent(`
            <div class="tp-hero-card tp-hero-winner">
                <div class="tp-hero-banner">&#9733; PEMENANG TEBAK KATA &#9733;</div>
                <div class="tp-hero-crest">&#10022; &#9733; &#10022;</div>
                <div class="tp-ornate-frame tp-frame-winner">
                    <span class="tp-corner tp-c-tl"></span>
                    <span class="tp-corner tp-c-tr"></span>
                    <span class="tp-corner tp-c-bl"></span>
                    <span class="tp-corner tp-c-br"></span>
                    <img class="tp-hero-avatar" src="${imgSrc}" onerror="this.onerror=null;this.src='${fallbackSrc}';" alt="${safeUser}" />
                    <span class="tp-frame-ribbon">&#9733; WINNER &#9733;</span>
                </div>
                <div class="tp-hero-name">@${safeUser}</div>
                ${wordDisplay ? `<div class="tp-hero-pill">KATA: ${wordDisplay}</div>` : ''}
                <div class="tp-hero-sub">JAWABAN KAMU BENAR!</div>
                <div class="tp-hero-time">${formatReceiptTime()}</div>
            </div>
        `);
    } else {
        addContent(renderThermalActivityRow("FOTO", userName, rawPhotoUrl, "Foto dicetak"));
    }
}

// Agregasi like per user agar tap beruntun saat live digabung jadi 1 struk rapi tanpa spam
const likeAccumulators = new Map();
function addLike(data) {
    loadSetting();
    if (!confLike || !data) return;
    const userName = extractUserName(data);
    const userId = data.uniqueId || data.userId || userName;
    const likeCount = data.likeCount || data.count || 1;
    const rawPhotoUrl = extractRawAvatarUrl(data);

    if (!likeAccumulators.has(userId)) {
        likeAccumulators.set(userId, {
            name: userName,
            photo: rawPhotoUrl,
            count: 0,
            timer: null
        });
    }
    let acc = likeAccumulators.get(userId);
    acc.name = userName;
    if (rawPhotoUrl) acc.photo = rawPhotoUrl;
    acc.count += likeCount;

    if (acc.timer) clearTimeout(acc.timer);
    acc.timer = setTimeout(() => {
        const finalCount = acc.count;
        const finalName = acc.name;
        const finalPhoto = acc.photo;
        likeAccumulators.delete(userId);
        const likeText = `Menyukai live (${finalCount}x)`;
        addContent(renderThermalActivityRow("LIKE", finalName, finalPhoto, `&#9829; ${sanitize(likeText)}`));
        playSound(1);
        forwardActivityToAndroidPrinter("LIKE", finalName, likeText, finalPhoto);
    }, 2000);
}

// Viewer join
const recentJoins = new Map();
function addJoin(data) {
    loadSetting();
    if (!confJoin || !data) return;
    const userName = extractUserName(data);
    const userId = data.uniqueId || data.userId || userName;
    const rawPhotoUrl = extractRawAvatarUrl(data);
    const now = Date.now();

    if (recentJoins.has(userId) && (now - recentJoins.get(userId) < 30000)) {
        return;
    }
    recentJoins.set(userId, now);

    if (recentJoins.size > 200) {
        const expiry = now - 60000;
        for (const [key, time] of recentJoins.entries()) {
            if (time < expiry) recentJoins.delete(key);
        }
    }

    const joinText = "Bergabung ke live";
    addContent(renderThermalActivityRow("JOIN", userName, rawPhotoUrl, `&#187; ${joinText}`));
    playSound(1);
    forwardActivityToAndroidPrinter("JOIN", userName, joinText, rawPhotoUrl);
}

// Share
const recentShares = new Map();
function addShare(data) {
    loadSetting();
    if (!confShare || !data) return;
    const userName = extractUserName(data);
    const userId = data.uniqueId || data.userId || userName;
    const rawPhotoUrl = extractRawAvatarUrl(data);
    const now = Date.now();

    if (recentShares.has(userId) && (now - recentShares.get(userId) < 10000)) {
        return;
    }
    recentShares.set(userId, now);

    const shareText = "Membagikan live";
    addContent(renderThermalActivityRow("SHARE", userName, rawPhotoUrl, `&#10148; ${shareText}`));
    playSound(1);
    forwardActivityToAndroidPrinter("SHARE", userName, shareText, rawPhotoUrl);
}

// Follow
const recentFollows = new Map();
function addFollow(data) {
    loadSetting();
    if (!confShare || !data) return;
    const userName = extractUserName(data);
    const userId = data.uniqueId || data.userId || userName;
    const rawPhotoUrl = extractRawAvatarUrl(data);
    const now = Date.now();

    if (recentFollows.has(userId) && (now - recentFollows.get(userId) < 15000)) {
        return;
    }
    recentFollows.set(userId, now);

    const followText = "Mengikuti host";
    addContent(renderThermalActivityRow("FOLLOW", userName, rawPhotoUrl, `&#9733; ${followText}`));
    playSound(1);
    forwardActivityToAndroidPrinter("FOLLOW", userName, followText, rawPhotoUrl);
}

function syncAndroidPrinterStatus() {
    const statusEl = document.getElementById('btPrinterStatusText');
    const autoCheck = document.getElementById('confBtAutoPrint');
    const panel = document.getElementById('btPrinterSection');
    if (!window.AndroidPrinter || typeof window.AndroidPrinter.getPrinterStatusJson !== 'function') {
        if (panel) panel.style.display = 'none';
        return;
    }
    if (panel) panel.style.display = 'block';
    try {
        const info = JSON.parse(window.AndroidPrinter.getPrinterStatusJson());
        if (autoCheck) autoCheck.checked = !!info.autoPrint;
        if (statusEl) {
            const dev = info.deviceName ? `${info.deviceName} (${info.paperWidthMm || 58}mm)` : 'Belum dipilih';
            const q = info.queued > 0 ? ` • Antrean: ${info.queued}` : '';
            statusEl.innerText = `${info.statusText || dev}${q}`;
            statusEl.style.color = info.error ? '#ef4444' : (info.ready ? '#10b981' : '#f59e0b');
        }
    } catch (e) {
        if (statusEl) {
            statusEl.innerText = 'Status printer tidak terbaca';
            statusEl.style.color = '#ef4444';
        }
    }
}

// Expose functions globally for direct Android Bridge & test triggers
window.addMessage = addMessage;
window.checkWinner = checkWinner;
window.addGift = addGift;
window.addLike = addLike;
window.addJoin = addJoin;
window.addShare = addShare;
window.addFollow = addFollow;
window.loadGame = loadGame;
window.loadSetting = loadSetting;
window.syncAndroidPrinterStatus = syncAndroidPrinterStatus;

/* =======================================================
		   GLOBAL STATE & INITIALIZATION
		   ======================================================== */
		const _votingUrlParams = new URLSearchParams(window.location.search);
		let currentRoom = (_votingUrlParams.get('room') || '').replace(/^@+/, '').trim();
		let SERVER_HOST = _votingUrlParams.get('server') || '';
		if (!SERVER_HOST || SERVER_HOST.startsWith('file:') || !SERVER_HOST.includes('http')) {
			SERVER_HOST = atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=');
		}
		SERVER_HOST = SERVER_HOST.replace(/\/$/, '');

		function resolveRemoteAsset(path) {
			if (!path) return '';
			if (path.startsWith('data:') || path.startsWith('blob:') || path.startsWith('http://') || path.startsWith('https://')) {
				return path;
			}
			if (path.startsWith('/')) return SERVER_HOST + path;
			return SERVER_HOST + '/' + path;
		}

		function getEmojiSvgFallback(emoji) {
			return 'data:image/svg+xml;utf8,' + encodeURIComponent(
				`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#1e1b4b"/><text x="32" y="42" text-anchor="middle" font-size="32">${emoji}</text></svg>`
			);
		}

		let isMutedTTS = false;
		let autoSimInterval = null;
		let sessionCountdownInterval = null;
		let remainingSeconds = 180;
		let isSessionRunning = false;
		let sessionTimerState = 'idle'; // 'idle' | 'running' | 'paused' | 'finished'
		let webcamStream = null;

		const CANDIDATE_ACCENTS = [
			{ border: '#ef4444', glow: 'rgba(239, 68, 68, 0.50)', bg1: '#7f1d1d', bg2: '#dc2626', accent: '#fde047' },
			{ border: '#facc15', glow: 'rgba(250, 204, 21, 0.50)', bg1: '#713f12', bg2: '#eab308', accent: '#16a34a' },
			{ border: '#f43f5e', glow: 'rgba(244, 63, 94, 0.50)', bg1: '#4c0519', bg2: '#e11d48', accent: '#ffffff' },
			{ border: '#3b82f6', glow: 'rgba(59, 130, 246, 0.52)', bg1: '#172554', bg2: '#2563eb', accent: '#ef4444' },
			{ border: '#f97316', glow: 'rgba(249, 115, 22, 0.52)', bg1: '#7c2d12', bg2: '#ea580c', accent: '#fef08a' },
			{ border: '#6366f1', glow: 'rgba(99, 102, 241, 0.52)', bg1: '#1e1b4b', bg2: '#4f46e5', accent: '#facc15' },
			{ border: '#f59e0b', glow: 'rgba(245, 158, 11, 0.50)', bg1: '#18181b', bg2: '#d97706', accent: '#fef9c3' },
			{ border: '#22c55e', glow: 'rgba(34, 197, 94, 0.52)', bg1: '#052e16', bg2: '#16a34a', accent: '#fef08a' },
			{ border: '#dc2626', glow: 'rgba(220, 38, 38, 0.54)', bg1: '#450a0a', bg2: '#b91c1c', accent: '#f8fafc' },
			{ border: '#a855f7', glow: 'rgba(168, 85, 247, 0.52)', bg1: '#3b0764', bg2: '#9333ea', accent: '#22d3ee' },
			{ border: '#06b6d4', glow: 'rgba(6, 182, 212, 0.52)', bg1: '#083344', bg2: '#0891b2', accent: '#fde047' },
			{ border: '#ec4899', glow: 'rgba(236, 72, 153, 0.52)', bg1: '#500724', bg2: '#db2777', accent: '#fef08a' }
		];

		function getCandidateAccent(idx) {
			return CANDIDATE_ACCENTS[Math.abs(parseInt(idx, 10) || 0) % CANDIDATE_ACCENTS.length];
		}

		function buildCandidateEmblemSvg(idx) {
			const c = getCandidateAccent(idx);
			const slot = Math.abs(parseInt(idx, 10) || 0) % 12;
			const glyphs = [
				// 0: Stylized Winged Eagle Crest (Crimson/Gold)
				`<path d="M50 22 L60 36 L82 32 L68 48 L76 62 L58 58 L50 78 L42 58 L24 62 L32 48 L18 32 L40 36 Z" fill="${c.accent}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><circle cx="50" cy="48" r="7" fill="${c.bg1}"/>`,
				// 1: Stylized Golden Canopy Tree Shield (Gold/Green)
				`<circle cx="50" cy="41" r="19" fill="${c.accent}" stroke="#fef9c3" stroke-width="2"/><circle cx="36" cy="46" r="10" fill="${c.accent}"/><circle cx="64" cy="46" r="10" fill="${c.accent}"/><rect x="45" y="54" width="10" height="20" rx="3" fill="#451a03"/><path d="M36 74 Q50 67 64 74" stroke="#fef9c3" stroke-width="3" fill="none" stroke-linecap="round"/>`,
				// 2: Bold Star Rose Emblem (Crimson/White)
				`<path d="M50 18 L59 38 L81 39 L64 53 L70 75 L50 62 L30 75 L36 53 L19 39 L41 38 Z" fill="${c.accent}" stroke="#fecdd3" stroke-width="2"/><circle cx="50" cy="50" r="11" fill="${c.bg2}" stroke="#fff" stroke-width="2"/><circle cx="50" cy="50" r="4.5" fill="#fde047"/>`,
				// 3: Diamond Star Crest (Royal Blue/Red)
				`<polygon points="50,15 85,50 50,85 15,50" fill="${c.accent}" stroke="#fff" stroke-width="3"/><polygon points="50,24 76,50 50,76 24,50" fill="#1d4ed8" stroke="#fff" stroke-width="2"/><path d="M50 32 L54.5 45 L68 45 L57 53 L61 66 L50 58 L39 66 L43 53 L32 45 L45.5 45 Z" fill="#fff"/>`,
				// 4: Flame Phoenix Crest (Orange/Gold)
				`<path d="M50 18 C62 32 76 42 74 59 C72 72 62 80 50 82 C38 80 28 72 26 59 C24 42 38 32 50 18 Z" fill="${c.accent}" stroke="#fff" stroke-width="2"/><path d="M50 33 C57 42 64 49 62 60 C60 68 56 73 50 75 C44 73 40 68 38 60 C36 49 43 42 50 33 Z" fill="${c.bg2}"/><path d="M50 47 C54 53 56 58 55 64 C54 68 52 70 50 71 C48 70 46 68 45 64 C44 58 46 53 50 47 Z" fill="#fff"/>`,
				// 5: Rising Wave Orbit Crest (Indigo/Gold)
				`<circle cx="50" cy="50" r="27" fill="none" stroke="${c.accent}" stroke-width="6"/><path d="M24 58 Q37 40 50 54 T76 46 L76 70 Q50 86 24 70 Z" fill="${c.accent}" opacity="0.9"/><circle cx="62" cy="36" r="7" fill="#fff"/>`,
				// 6: Golden Torch Crest (Dark/Amber)
				`<path d="M50 18 C58 28 62 36 58 45 C55 50 45 50 42 45 C38 36 42 28 50 18 Z" fill="#fde047" stroke="#fff" stroke-width="1.5"/><path d="M36 48 L64 48 L58 60 L42 60 Z" fill="${c.accent}"/><rect x="45" y="60" width="10" height="20" rx="3" fill="${c.accent}"/><path d="M28 54 C28 38 35 28 40 24 M72 54 C72 38 65 28 60 24" stroke="${c.accent}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
				// 7: Crescent & Star Crest (Emerald/Gold)
				`<path d="M59 24 A26 26 0 1 0 59 76 A20 20 0 1 1 59 24 Z" fill="#ffffff" stroke="${c.accent}" stroke-width="1.5"/><path d="M62 38 L65.5 46 L74 46.5 L67.5 52 L69.5 60 L62 55.5 L54.5 60 L56.5 52 L50 46.5 L58.5 46 Z" fill="${c.accent}"/>`,
				// 8: Horned Champion Shield (Scarlet/White)
				`<path d="M22 30 Q30 48 50 46 Q70 48 78 30 Q79 49 67 58 L60 76 L50 81 L40 76 L33 58 Q21 49 22 30 Z" fill="${c.accent}" stroke="#fde047" stroke-width="2"/><circle cx="50" cy="60" r="8" fill="${c.bg1}"/><circle cx="42" cy="57" r="2.6" fill="#fde047"/><circle cx="58" cy="57" r="2.6" fill="#fde047"/>`,
				// 9: Lightning Bolt Crest (Purple/Cyan)
				`<polygon points="56,16 28,54 49,54 43,84 73,44 52,44" fill="${c.accent}" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>`,
				// 10: Radiant Sun Crest (Cyan/Gold)
				`<circle cx="50" cy="50" r="17" fill="${c.accent}" stroke="#fff" stroke-width="2.5"/><path d="M50 14 L50 26 M50 74 L50 86 M14 50 L26 50 M74 50 L86 50 M24 24 L33 33 M67 67 L76 76 M76 24 L67 33 M33 67 L24 76" stroke="${c.accent}" stroke-width="5" stroke-linecap="round"/>`,
				// 11: Royal Crown Crest (Pink/Gold)
				`<path d="M20 66 L24 34 L39 48 L50 24 L61 48 L76 34 L80 66 Z" fill="${c.accent}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><rect x="20" y="68" width="60" height="9" rx="4" fill="#fff"/>`
			];
			const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="rg${slot}" cx="50%" cy="32%" r="72%"><stop offset="0%" stop-color="${c.bg2}"/><stop offset="100%" stop-color="${c.bg1}"/></radialGradient></defs><circle cx="50" cy="50" r="50" fill="url(#rg${slot})"/><circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2"/>${glyphs[slot]}</svg>`;
			return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
		}

		const PARTAI_ASSET_PRESETS = [
			{ key: 'demokrat', name: 'DEMOKRAT', label: 'DEMOKRAT (demokrat.png)', path: 'img/partai/demokrat.png' },
			{ key: 'gerindra', name: 'GERINDRA', label: 'GERINDRA (gerindra.png)', path: 'img/partai/gerindra.png' },
			{ key: 'golkar',   name: 'GOLKAR',   label: 'GOLKAR (golkar.png)',     path: 'img/partai/golkar.png' },
			{ key: 'nasdem',   name: 'NASDEM',   label: 'NASDEM (nasdem.png)',     path: 'img/partai/nasdem.png' },
			{ key: 'pan',      name: 'PAN',      label: 'PAN (pan.png)',           path: 'img/partai/pan.png' },
			{ key: 'pbb',      name: 'PBB',      label: 'PBB (pbb.png)',           path: 'img/partai/pbb.png' },
			{ key: 'pdip',     name: 'PDIP',     label: 'PDIP (pdip.png)',         path: 'img/partai/pdip.png' },
			{ key: 'pkb',      name: 'PKB',      label: 'PKB (pkb.png)',           path: 'img/partai/pkb.png' },
			{ key: 'pks',      name: 'PKS',      label: 'PKS (pks.png)',           path: 'img/partai/pks.png' },
			{ key: 'psi',      name: 'PSI',      label: 'PSI (psi.png)',           path: 'img/partai/psi.png' }
		];

		const FALLBACK_EMBLEMS = Array.from({ length: 12 }, (_, i) => buildCandidateEmblemSvg(i));
		const PRESET_IMAGES = [
			...PARTAI_ASSET_PRESETS.map(p => p.path),
			FALLBACK_EMBLEMS[10],
			FALLBACK_EMBLEMS[11]
		];

		const PRESET_GIFTS = [
			{ value: 'Mawar', label: 'Mawar', icon: '/assets/img/mawar.png', emoji: '🌹', aliases: ['mawar', 'rose'] },
			{ value: 'Donut', label: 'Donut', icon: '/assets/img/donat.png', emoji: '🍩', aliases: ['donut', 'donat', 'doughnut'] },
			{ value: 'Finger Heart', label: 'Finger Heart', icon: '/assets/img/fingerheart.png', emoji: '🫰', aliases: ['finger heart', 'fingerheart', 'heart'] },
			{ value: 'Headphone', label: 'Headphone', icon: '/assets/img/headphone.png', emoji: '🎧', aliases: ['headphone', 'headphones'] },
			{ value: 'Kecup Jauh', label: 'Kecup Jauh', icon: '/assets/img/kecupjauh.png', emoji: '😘', aliases: ['kecup jauh', 'kecupjauh', 'blow a kiss'] },
			{ value: 'Kerucut Es Krim', label: 'Kerucut Es Krim', icon: '/assets/img/kerucuteskrim.png', emoji: '🍦', aliases: ['kerucut es krim', 'kerucuteskrim', 'ice cream cone', 'ice cream'] },
			{ value: 'Kopi', label: 'Kopi', icon: '/assets/img/kopi.png', emoji: '☕', aliases: ['kopi', 'coffee'] },
			{ value: 'Power Hug', label: 'Power Hug', icon: '/assets/img/powerhug.png', emoji: '🫂', aliases: ['power hug', 'powerhug'] },
			{ value: 'Rose', label: 'Rose', icon: '/assets/img/rose.png', emoji: '🌹', aliases: ['rose', 'mawar'] },
			{ value: 'Rosa', label: 'Rosa', icon: '/assets/img/rose.png', emoji: '🥀', aliases: ['rosa'] },
			{ value: 'Tiktok', label: 'Tiktok', icon: '/assets/img/tiktok.png', emoji: '🎵', aliases: ['tiktok'] }
		];

		function getGiftPreset(giftName) {
			const clean = String(giftName || '').trim().toLowerCase();
			if (!clean) return PRESET_GIFTS[0];
			// Exact match first (membedakan Mawar dan Rose jika keduanya dipakai)
			const exact = PRESET_GIFTS.find(g => g.value.toLowerCase() === clean || g.label.toLowerCase() === clean);
			if (exact) return exact;
			// Alias match
			const byAlias = PRESET_GIFTS.find(g => g.aliases.some(a => clean === a || clean.includes(a)));
			return byAlias || PRESET_GIFTS[0];
		}

		function getGiftIconPath(giftName) {
			return resolveRemoteAsset(getGiftPreset(giftName).icon);
		}

		function getGiftFallbackPath(giftName) {
			return getEmojiSvgFallback(getGiftPreset(giftName).emoji || '🎁');
		}

		const DEFAULT_NINE_OPTIONS = [
			{ id: 0, num: "1",  name: "DEMOKRAT", win: 0, votes: 0, targetGift: "Mawar",           multiplier: 10, command: "1",  image: PARTAI_ASSET_PRESETS[0].path },
			{ id: 1, num: "2",  name: "GERINDRA", win: 0, votes: 0, targetGift: "Donut",           multiplier: 10, command: "2",  image: PARTAI_ASSET_PRESETS[1].path },
			{ id: 2, num: "3",  name: "GOLKAR",   win: 0, votes: 0, targetGift: "Rose",            multiplier: 10, command: "3",  image: PARTAI_ASSET_PRESETS[2].path },
			{ id: 3, num: "4",  name: "NASDEM",   win: 0, votes: 0, targetGift: "Finger Heart",    multiplier: 10, command: "4",  image: PARTAI_ASSET_PRESETS[3].path },
			{ id: 4, num: "5",  name: "PAN",      win: 0, votes: 0, targetGift: "Kopi",            multiplier: 10, command: "5",  image: PARTAI_ASSET_PRESETS[4].path },
			{ id: 5, num: "6",  name: "PBB",      win: 0, votes: 0, targetGift: "Headphone",       multiplier: 10, command: "6",  image: PARTAI_ASSET_PRESETS[5].path },
			{ id: 6, num: "7",  name: "PDIP",     win: 0, votes: 0, targetGift: "Kerucut Es Krim", multiplier: 10, command: "7",  image: PARTAI_ASSET_PRESETS[6].path },
			{ id: 7, num: "8",  name: "PKB",      win: 0, votes: 0, targetGift: "Power Hug",       multiplier: 10, command: "8",  image: PARTAI_ASSET_PRESETS[7].path },
			{ id: 8, num: "9",  name: "PKS",      win: 0, votes: 0, targetGift: "Tiktok",          multiplier: 10, command: "9",  image: PARTAI_ASSET_PRESETS[8].path },
			{ id: 9, num: "10", name: "PSI",      win: 0, votes: 0, targetGift: "Kecup Jauh",      multiplier: 10, command: "10", image: PARTAI_ASSET_PRESETS[9].path }
		];

		let voteConfig = {
			defaultsV7: true,
			defaultsV8: true,
			defaultsV9: true,
			defaultsV10: true,
			defaultsV11: true,
			sessionName: "SESI 01 • LIVE SIMULASI",
			questionTitle: "POLLING KANDIDAT",
			instructionText: "KOMEN ANGKA = +1 SUARA",
			actionHintText: "GIFT = KOIN ×10",
			sessionMinutes: 3,
			hostName: "VOTING LIVE",
			hostAvatar: resolveRemoteAsset("/assets/img/bahlil-win.png"),
			bgImage: "",
			bgDarkness: 0,
			cardOpacity: 72,
			optionsCount: 10,
			autoRankSort: true,
			horizontalSpin: true,
			showGifter: true,
			showLiker: true,
			showJoinNotif: true,
			showGiftNotif: true,
			showGiftAnim: true,
			giftOrbitTurns: 1,
			giftOrbitDuration: 1.5,
			bottomBarMinimized: false,
			showCamera: false,
			camShape: 'border',
			camFacing: 'user',
			camMirror: false,
			camWidth: 150,
			camHeight: 150,
			camZoom: 1,
			chatVoteMode: 'multiple',
			sessionVotedUsers: {},
			userVotes: {},
			pendingGiftVotes: {},
			options: DEFAULT_NINE_OPTIONS.map(o => ({ ...o })),
			gifters: {},
			likers: {}
		};

		// Tracks latest gifters who landed inside each candidate card (ephemeral per session)
		const optionRecentGifters = {};
		const prevRankByOptionId = {};
		const prevVotesByOptionId = {};

		const STORAGE_KEY = 'tiktok_voting_pro_config_v6';
		const IDB_NAME = 'VotingProLocalDB';
		const IDB_STORE = 'configs';

		function openConfigDB() {
			return new Promise((resolve, reject) => {
				if (!('indexedDB' in window)) return reject(new Error('IndexedDB unsupported'));
				const req = indexedDB.open(IDB_NAME, 1);
				req.onupgradeneeded = (e) => {
					const db = e.target.result;
					if (!db.objectStoreNames.contains(IDB_STORE)) {
						db.createObjectStore(IDB_STORE);
					}
				};
				req.onsuccess = (e) => resolve(e.target.result);
				req.onerror = () => reject(req.error);
			});
		}

		async function saveConfigToIndexedDB(configObj) {
			try {
				const db = await openConfigDB();
				await new Promise((resolve, reject) => {
					const tx = db.transaction(IDB_STORE, 'readwrite');
					tx.objectStore(IDB_STORE).put(configObj, STORAGE_KEY);
					tx.oncomplete = () => resolve(true);
					tx.onerror = () => reject(tx.error);
				});
			} catch (e) {
				// IndexedDB fallback silent fail
			}
		}

		async function loadConfigFromIndexedDB() {
			try {
				const db = await openConfigDB();
				return await new Promise((resolve) => {
					const tx = db.transaction(IDB_STORE, 'readonly');
					const req = tx.objectStore(IDB_STORE).get(STORAGE_KEY);
					req.onsuccess = () => resolve(req.result || null);
					req.onerror = () => resolve(null);
				});
			} catch (e) {
				return null;
			}
		}

		function compressImageFile(file, maxWidth = 420, quality = 0.80) {
			const drawAndCompress = (img, fallbackDataUrl) => {
				try {
					let width = img.naturalWidth || img.width || 0;
					let height = img.naturalHeight || img.height || 0;
					if (width <= 0 || height <= 0) {
						return fallbackDataUrl || '';
					}
					if (width > maxWidth) {
						height = Math.round((height * maxWidth) / width);
						width = maxWidth;
					}
					if (height > maxWidth * 2) {
						width = Math.round((width * (maxWidth * 2)) / height);
						height = maxWidth * 2;
					}
					const canvas = document.createElement('canvas');
					canvas.width = Math.max(1, width);
					canvas.height = Math.max(1, height);
					const ctx = canvas.getContext('2d');
					ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
					const mime = (file.type === 'image/png' && file.size < 180000) ? 'image/png' : 'image/jpeg';
					return canvas.toDataURL(mime, quality);
				} catch (err) {
					console.warn("Canvas compress failed, using raw fallback:", err);
					return fallbackDataUrl || '';
				}
			};

			const readViaFileReader = () => new Promise((resolve) => {
				try {
					const reader = new FileReader();
					reader.onload = (e) => {
						const dataUrl = e && e.target ? e.target.result : '';
						if (!dataUrl) {
							resolve('');
							return;
						}
						const img = new Image();
						img.onload = () => resolve(drawAndCompress(img, dataUrl));
						img.onerror = () => resolve(dataUrl);
						img.src = dataUrl;
					};
					reader.onerror = () => resolve('');
					reader.onabort = () => resolve('');
					reader.readAsDataURL(file);
				} catch (err) {
					resolve('');
				}
			});

			const readViaObjectUrl = () => new Promise((resolve) => {
				try {
					if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
						resolve('');
						return;
					}
					const objUrl = URL.createObjectURL(file);
					const img = new Image();
					img.onload = () => {
						const compressed = drawAndCompress(img, '');
						try { URL.revokeObjectURL(objUrl); } catch (_) {}
						resolve(compressed);
					};
					img.onerror = () => {
						try { URL.revokeObjectURL(objUrl); } catch (_) {}
						resolve('');
					};
					img.src = objUrl;
				} catch (err) {
					resolve('');
				}
			});

			return (async () => {
				const fromReader = await readViaFileReader();
				if (fromReader) return fromReader;
				const fromObjectUrl = await readViaObjectUrl();
				return fromObjectUrl || '';
			})();
		}

		function normalizeConfigOnBoot(cfg) {
			if (!cfg || typeof cfg !== 'object') return voteConfig;
			const isUntouchedLegacyDefaults = !cfg.defaultsV7
				&& Array.isArray(cfg.options)
				&& cfg.options.length === 6
				&& cfg.options[0] && cfg.options[0].name === 'SHERLY' && cfg.options[0].win === 85 && cfg.options[0].votes === 1250
				&& cfg.options[1] && cfg.options[1].name === 'PRABOWO' && cfg.options[1].win === 14 && cfg.options[1].votes === 940;

			const isUntouchedThreeDefaults = !cfg.defaultsV10
				&& Array.isArray(cfg.options)
				&& cfg.options.length === 3
				&& cfg.options[0] && cfg.options[0].name === 'SHERLY'
				&& cfg.options[1] && cfg.options[1].name === 'PRABOWO'
				&& cfg.options[2] && cfg.options[2].name === 'GANJAR'
				&& String(cfg.options[0].image || '').startsWith('https://images.unsplash.com/');

			const isUntouchedSvgOrPlaceholderDefaults = !cfg.defaultsV11
				&& Array.isArray(cfg.options)
				&& cfg.options.length > 0
				&& cfg.options.every(o => !o || !o.image || String(o.image).startsWith('data:image/svg+xml') || String(o.image).startsWith('https://images.unsplash.com/'));

			if (isUntouchedLegacyDefaults || isUntouchedThreeDefaults || isUntouchedSvgOrPlaceholderDefaults || !Array.isArray(cfg.options) || cfg.options.length === 0) {
				cfg.optionsCount = DEFAULT_NINE_OPTIONS.length;
				cfg.options = DEFAULT_NINE_OPTIONS.map(o => ({ ...o }));
				cfg.questionTitle = cfg.questionTitle && cfg.questionTitle !== 'SIAPA PILIHANMU?' ? cfg.questionTitle : 'POLLING KANDIDAT';
				cfg.sessionName = cfg.sessionName && cfg.sessionName !== 'SESI 1' ? cfg.sessionName : 'SESI 01 • LIVE SIMULASI';
			}

			const isPreV8 = !cfg.defaultsV8;
			const isPreV9 = !cfg.defaultsV9;
			const isPreV10 = !cfg.defaultsV10;
			cfg.defaultsV7 = true;
			cfg.defaultsV8 = true;
			cfg.defaultsV9 = true;
			cfg.defaultsV10 = true;
			cfg.defaultsV11 = true;
			cfg.giftVoteMode = 'coins';
			if (!cfg.giftVoteMultiplier || isNaN(parseInt(cfg.giftVoteMultiplier, 10)) || isPreV9) {
				cfg.giftVoteMultiplier = 10;
			}
			if (isPreV10 || cfg.bgDarkness === undefined || isNaN(parseInt(cfg.bgDarkness, 10))) {
				cfg.bgDarkness = 0;
			} else {
				cfg.bgDarkness = Math.max(0, Math.min(100, parseInt(cfg.bgDarkness, 10)));
			}
			if (cfg.cardOpacity === undefined || isNaN(parseInt(cfg.cardOpacity, 10))) {
				cfg.cardOpacity = 72;
			} else {
				cfg.cardOpacity = Math.max(0, Math.min(100, parseInt(cfg.cardOpacity, 10)));
			}
			cfg.optionsCount = cfg.options.length;
			cfg.options = cfg.options.map((opt, idx) => {
				let mult = parseInt(opt.multiplier, 10);
				if (isNaN(mult) || mult <= 0 || isPreV9) {
					mult = 10;
				}
				return {
					...opt,
					id: opt.id !== undefined ? opt.id : idx,
					multiplier: mult,
					votes: 0,
					win: 0
				};
			});
			if (isPreV8 || isPreV9) {
				if (!cfg.instructionText || cfg.instructionText === 'KETIK ANGKA TERLEBIH DAHULU') {
					cfg.instructionText = 'KOMEN ANGKA = +1 SUARA';
				}
				if (!cfg.actionHintText || cfg.actionHintText === 'JALUR CEPAT X10') {
					cfg.actionHintText = 'GIFT = KOIN ×10';
				}
			}
			cfg.sessionVotedUsers = {};
			cfg.userVotes = {};
			cfg.pendingGiftVotes = {};
			cfg.gifters = {};
			cfg.likers = {};
			if (cfg.autoRankSort === undefined) cfg.autoRankSort = true;
			if (cfg.horizontalSpin === undefined) cfg.horizontalSpin = true;
			if (cfg.showJoinNotif === undefined) cfg.showJoinNotif = true;
			if (cfg.showGiftNotif === undefined) cfg.showGiftNotif = true;
			if (cfg.showGiftAnim === undefined) cfg.showGiftAnim = true;
			const parsedOrbitTurns = parseFloat(cfg.giftOrbitTurns);
			cfg.giftOrbitTurns = (!isNaN(parsedOrbitTurns) && parsedOrbitTurns >= 0.5 && parsedOrbitTurns <= 5) ? parsedOrbitTurns : 1;
			const parsedOrbitDur = parseFloat(cfg.giftOrbitDuration);
			cfg.giftOrbitDuration = (!isNaN(parsedOrbitDur) && parsedOrbitDur >= 0.6 && parsedOrbitDur <= 4.0) ? parsedOrbitDur : 1.5;
			return cfg;
		}

		function readNativeVotingSettings(key) {
			try {
				if (window.AndroidGameSettings && typeof window.AndroidGameSettings.loadSettings === 'function') {
					const val = window.AndroidGameSettings.loadSettings(key);
					if (typeof val === 'string' && val.trim().length > 0) return val;
				}
			} catch(e) {}
			return null;
		}

		function writeNativeVotingSettings(key, value) {
			try {
				if (window.AndroidGameSettings && typeof window.AndroidGameSettings.saveSettings === 'function') {
					return !!window.AndroidGameSettings.saveSettings(key, value);
				}
			} catch(e) {}
			return false;
		}

		function loadSavedConfig() {
			try {
				const saved = readNativeVotingSettings(STORAGE_KEY) || localStorage.getItem(STORAGE_KEY);
				if (saved) {
					const parsed = JSON.parse(saved);
					voteConfig = normalizeConfigOnBoot({ ...voteConfig, ...parsed });
				} else {
					voteConfig = normalizeConfigOnBoot(voteConfig);
				}
			} catch(e) {
				console.error("Error loading config:", e);
				voteConfig = normalizeConfigOnBoot(voteConfig);
			}
		}

		function saveConfig() {
			let localOk = false;
			const serialized = JSON.stringify(voteConfig);
			if (writeNativeVotingSettings(STORAGE_KEY, serialized)) {
				localOk = true;
			}
			try {
				localStorage.setItem(STORAGE_KEY, serialized);
				localOk = true;
			} catch(e) {
				console.warn("localStorage quota exceeded, saving to IndexedDB:", e);
			}
			saveConfigToIndexedDB(JSON.parse(serialized));
			return localOk;
		}

		function syncInputsToVoteConfig() {
			const val = (id) => {
				const el = document.getElementById(id);
				return el ? el.value : undefined;
			};
			const chk = (id) => {
				const el = document.getElementById(id);
				return el ? el.checked : undefined;
			};

			if (val('inputSessionName') !== undefined) voteConfig.sessionName = val('inputSessionName');
			if (val('inputQuestionTitle') !== undefined) voteConfig.questionTitle = val('inputQuestionTitle');
			if (val('inputInstructionText') !== undefined) voteConfig.instructionText = val('inputInstructionText');
			if (val('inputActionHintText') !== undefined) voteConfig.actionHintText = val('inputActionHintText');
			if (val('inputSessionMinutes') !== undefined) voteConfig.sessionMinutes = parseInt(val('inputSessionMinutes')) || 3;
			if (val('chatVoteModeSelect') !== undefined) voteConfig.chatVoteMode = val('chatVoteModeSelect');
			if (val('inputHostName') !== undefined) voteConfig.hostName = val('inputHostName');
			if (val('inputBgDarkness') !== undefined) voteConfig.bgDarkness = Math.max(0, Math.min(100, parseInt(val('inputBgDarkness'), 10) || 0));
			if (val('inputCardOpacity') !== undefined) voteConfig.cardOpacity = Math.max(0, Math.min(100, parseInt(val('inputCardOpacity'), 10) ?? 72));
			if (val('selectGiftOrbitTurns') !== undefined) voteConfig.giftOrbitTurns = Math.max(0.5, Math.min(5, parseFloat(val('selectGiftOrbitTurns')) || 1));
			if (val('inputGiftOrbitDuration') !== undefined) voteConfig.giftOrbitDuration = Math.max(0.6, Math.min(4.0, parseFloat(val('inputGiftOrbitDuration')) || 1.5));

			if (chk('checkAutoRankSort') !== undefined) voteConfig.autoRankSort = chk('checkAutoRankSort');
			if (chk('checkHorizontalSpin') !== undefined) voteConfig.horizontalSpin = chk('checkHorizontalSpin');
			if (chk('checkShowGifter') !== undefined) voteConfig.showGifter = chk('checkShowGifter');
			if (chk('checkShowLiker') !== undefined) voteConfig.showLiker = chk('checkShowLiker');
			if (chk('checkShowJoinNotif') !== undefined) voteConfig.showJoinNotif = chk('checkShowJoinNotif');
			if (chk('checkShowGiftNotif') !== undefined) voteConfig.showGiftNotif = chk('checkShowGiftNotif');
			if (chk('checkShowGiftAnim') !== undefined) voteConfig.showGiftAnim = chk('checkShowGiftAnim');
			if (chk('checkShowCamera') !== undefined) voteConfig.showCamera = chk('checkShowCamera');
			if (chk('checkCamMirror') !== undefined) voteConfig.camMirror = chk('checkCamMirror');

			if (val('camShapeSelect') !== undefined) voteConfig.camShape = val('camShapeSelect');
			if (val('camFacingSelect') !== undefined) voteConfig.camFacing = val('camFacingSelect');
			if (val('camWidthInput') !== undefined) voteConfig.camWidth = parseInt(val('camWidthInput')) || 150;
			if (val('camHeightInput') !== undefined) voteConfig.camHeight = parseInt(val('camHeightInput')) || 150;
			if (val('camZoomPanelInput') !== undefined) voteConfig.camZoom = parseFloat(val('camZoomPanelInput')) || 1;
			const optCountRaw = val('inputOptionsCountNum');
			if (optCountRaw !== undefined && optCountRaw !== '') {
				const parsedCount = parseInt(optCountRaw, 10);
				if (!isNaN(parsedCount)) {
					applyOptionsCount(parsedCount, false);
				}
			}
		}

		function updateSavedStatusLabel() {
			const statusEl = document.getElementById('saveSettingsStatus');
			if (!statusEl) return;
			if (voteConfig.savedAt) {
				const t = new Date(voteConfig.savedAt);
				const timeStr = t.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
				statusEl.textContent = `✅ Pengaturan tersimpan di HP (${timeStr})`;
				statusEl.style.color = '#86efac';
			} else {
				statusEl.textContent = 'Pengaturan tersimpan otomatis & manual di memori HP';
				statusEl.style.color = '#94a3b8';
			}
		}

		function manualSaveSettings() {
			syncInputsToVoteConfig();
			voteConfig.savedAt = Date.now();
			saveConfig();
			applyConfigToUI();
			updateSavedStatusLabel();

			const btn = document.getElementById('btnSaveAllSettings');
			if (btn) {
				btn.classList.add('saved');
				btn.innerHTML = '✅ Tersimpan di HP!';
				setTimeout(() => {
					btn.classList.remove('saved');
					btn.innerHTML = '💾 Simpan Setting';
				}, 2000);
			}
			const headerBtn = document.getElementById('btnSaveHeaderSettings');
			if (headerBtn) {
				headerBtn.classList.add('saved');
				headerBtn.innerHTML = '✅ Tersimpan!';
				setTimeout(() => {
					headerBtn.classList.remove('saved');
					headerBtn.innerHTML = '💾 Simpan';
				}, 2000);
			}
			showLiveToast('Sistem', voteConfig.hostAvatar, '💾 Setting voting berhasil disimpan di HP!');
		}

		document.addEventListener('DOMContentLoaded', async () => {
			loadSavedConfig();
			initRoomConnection();
			applyConfigToUI();
			setupDraggableBoxes();
			initMobileKeyboardAutoScroll();

			// Restore dari IndexedDB jika data IndexedDB lebih baru atau localStorage kosong/terpotong
			const idbConfig = await loadConfigFromIndexedDB();
			if (idbConfig && (!localStorage.getItem(STORAGE_KEY) || (idbConfig.savedAt && idbConfig.savedAt > (voteConfig.savedAt || 0)))) {
				voteConfig = normalizeConfigOnBoot({ ...voteConfig, ...idbConfig });
				applyConfigToUI();
			}
			updateSavedStatusLabel();

			document.getElementById('inputSessionName').addEventListener('input', (e) => {
				voteConfig.sessionName = e.target.value;
				document.getElementById('displaySessionName').textContent = e.target.value;
				saveConfig();
			});
			document.getElementById('inputQuestionTitle').addEventListener('input', (e) => {
				voteConfig.questionTitle = e.target.value;
				document.getElementById('displayQuestionTitle').textContent = e.target.value;
				saveConfig();
			});
			document.getElementById('inputInstructionText').addEventListener('input', (e) => {
				voteConfig.instructionText = e.target.value;
				document.getElementById('displayInstructionText').textContent = e.target.value;
				saveConfig();
			});
			const actionHintInp = document.getElementById('inputActionHintText');
			if (actionHintInp) {
				actionHintInp.addEventListener('input', (e) => {
					voteConfig.actionHintText = e.target.value;
					const badge = document.getElementById('displayActionHintText');
					if (badge) badge.textContent = e.target.value;
					saveConfig();
				});
			}

			window.addEventListener('resize', fitCandidateNamesToCards);
		});

		/* =======================================================
		   MOBILE KEYBOARD & AUTO SCROLL-INTO-VIEW HANDLERS
		   ======================================================== */
		function syncDrawerWithVisualViewport() {
			const drawer = document.getElementById('settingsDrawer');
			const appContainer = document.getElementById('appContainer');
			if (!drawer) return;

			if (!drawer.classList.contains('open')) {
				drawer.style.top = '';
				drawer.style.bottom = '';
				drawer.style.height = '';
				return;
			}

			// Cegah window/appContainer ikut ter-scroll keluar saat keyboard muncul
			if (window.scrollY !== 0 || window.scrollX !== 0) {
				window.scrollTo(0, 0);
			}
			if (appContainer && appContainer.scrollTop !== 0) {
				appContainer.scrollTop = 0;
			}

			if (window.visualViewport && appContainer) {
				const vp = window.visualViewport;
				const appRect = appContainer.getBoundingClientRect();
				const drawerBody = drawer.querySelector('.drawer-body');
				const isKeyboardLikelyOpen = (window.innerHeight - vp.height > 100) || (drawerBody && drawerBody.classList.contains('keyboard-open'));

				if (isKeyboardLikelyOpen) {
					const topOffset = Math.max(0, vp.offsetTop - appRect.top);
					const availableHeight = Math.max(240, Math.min(appRect.height - topOffset, vp.height));
					drawer.style.top = topOffset + 'px';
					drawer.style.bottom = 'auto';
					drawer.style.height = availableHeight + 'px';
				} else {
					drawer.style.top = '';
					drawer.style.bottom = '';
					drawer.style.height = '';
				}
			}
		}

		function initMobileKeyboardAutoScroll() {
			const drawerBody = document.querySelector('.drawer-body');

			function scrollInputIntoVisibleArea(inputEl) {
				if (!inputEl) return;

				syncDrawerWithVisualViewport();
				
				// Identify card, setting group, or row container
				const containerToScroll = inputEl.closest('.option-editor-card') 
					|| inputEl.closest('.setting-group') 
					|| inputEl.closest('.input-row') 
					|| inputEl;

				if (drawerBody && drawerBody.contains(inputEl)) {
					drawerBody.classList.add('keyboard-open');
					syncDrawerWithVisualViewport();

					const drawerRect = drawerBody.getBoundingClientRect();
					const itemRect = containerToScroll.getBoundingClientRect();
					// Position the card safely inside drawerBody above footer & keyboard
					const targetScrollTop = (itemRect.top - drawerRect.top) + drawerBody.scrollTop - 16;

					drawerBody.scrollTo({
						top: Math.max(0, targetScrollTop),
						behavior: 'smooth'
					});
				} else {
					try {
						containerToScroll.scrollIntoView({ behavior: 'smooth', block: 'center' });
					} catch(e) {
						inputEl.scrollIntoView(true);
					}
				}
			}

			// Capture focus on any input, textarea, or select
			document.addEventListener('focusin', (e) => {
				const target = e.target;
				if (!target || !['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;

				if (drawerBody && drawerBody.contains(target)) {
					drawerBody.classList.add('keyboard-open');
					syncDrawerWithVisualViewport();
				}

				// Scroll in stages: immediately, mid-keyboard animation, and post-keyboard animation
				setTimeout(() => scrollInputIntoVisibleArea(target), 50);
				setTimeout(() => scrollInputIntoVisibleArea(target), 260);
				setTimeout(() => scrollInputIntoVisibleArea(target), 460);
			});

			document.addEventListener('focusout', () => {
				if (drawerBody) {
					setTimeout(() => {
						const active = document.activeElement;
						if (!active || !['INPUT', 'SELECT', 'TEXTAREA'].includes(active.tagName) || !drawerBody.contains(active)) {
							drawerBody.classList.remove('keyboard-open');
							syncDrawerWithVisualViewport();
						}
					}, 250);
				}
			});

			// React dynamically to virtual keyboard resize & viewport scroll
			if (window.visualViewport) {
				window.visualViewport.addEventListener('resize', () => {
					syncDrawerWithVisualViewport();
					const active = document.activeElement;
					if (active && ['INPUT', 'SELECT', 'TEXTAREA'].includes(active.tagName)) {
						setTimeout(() => scrollInputIntoVisibleArea(active), 100);
					}
				});
				window.visualViewport.addEventListener('scroll', () => {
					syncDrawerWithVisualViewport();
				});
			}
		}

		// Cross-source deduplication so events from both Socket.IO and Android Bridge don't double count
		const _recentCrossEvents = new Map();
		function dispatchLiveEvent(source, event, data) {
			if (!data) return;
			const uid = data.uniqueId || data.userId || data.nickname || '';
			const sigDetail = data.comment || data.giftName || data.likeCount || data.actionType || '';
			const sig = `${event}|${uid}|${sigDetail}`;
			const now = Date.now();
			const prev = _recentCrossEvents.get(sig);
			if (prev && prev.source !== source && (now - prev.ts) < 1200) {
				return;
			}
			_recentCrossEvents.set(sig, { source, ts: now });
			if (_recentCrossEvents.size > 120) {
				const oldestKey = _recentCrossEvents.keys().next().value;
				_recentCrossEvents.delete(oldestKey);
			}

			if (event === 'chat') {
				handleChatVote(data);
			} else if (event === 'gift') {
				handleGiftEvent(data);
			} else if (event === 'like') {
				handleLikeEvent(data);
			} else if (event === 'member' || event === 'viewer-join' || event === 'join') {
				handleMemberEvent(data);
			} else if (event === 'social') {
				handleSocialEvent(data);
			} else if (event === 'follow') {
				handleSocialEvent({ ...data, actionType: 'follow' });
			} else if (event === 'share') {
				handleSocialEvent({ ...data, actionType: 'share' });
			} else if (event === 'room-stats') {
				if (data.totalLikes !== undefined) {
					const likesEl = document.getElementById('liveLikesLabel');
					if (likesEl) likesEl.textContent = `❤️ ${data.totalLikes} Likes`;
				}
			}
		}

		// Global Event Dispatcher from Android Bridge (FloatingChatService)
		window.triggerSocketEvent = function(event, dataStr) {
			try {
				const data = (typeof dataStr === 'string') ? JSON.parse(dataStr) : dataStr;
				dispatchLiveEvent('bridge', event, data);
			} catch (e) {
				console.error('[Bridge] Error triggering socket event:', e);
			}
		};

		function initRoomConnection() {
			if (typeof io === 'undefined') {
				console.log('[Voting] socket.io CDN unavailable, using Native WebSocket EIO4 fallback...');
				window.io = function(rawUrl, options) {
					const handlers = {};
					let ws = null;
					const cleanRoom = (options && options.query && options.query.room) ? options.query.room : currentRoom;
					function connectWs() {
						try {
							let wsUrl = String(rawUrl || SERVER_HOST)
								.replace('https://', 'wss://')
								.replace('http://', 'ws://')
								.replace(/\/$/, '');
							if (!wsUrl.includes('/socket.io/')) wsUrl += '/socket.io/?EIO=4&transport=websocket';
							if (cleanRoom && !wsUrl.includes('room=')) wsUrl += '&room=' + encodeURIComponent(cleanRoom);
							ws = new WebSocket(wsUrl);
							ws.onmessage = function(e) {
								const msg = String(e.data);
								if (msg === '2' || msg.startsWith('2')) { ws.send('3'); return; }
								if (msg.startsWith('0{')) { ws.send('40'); return; }
								if (msg.startsWith('40')) {
									if (handlers['connect']) handlers['connect'].forEach(cb => cb());
									if (cleanRoom) {
										ws.send('42' + JSON.stringify(['connect-tiktok', { username: cleanRoom, room: cleanRoom }]));
									}
									return;
								}
								if (msg.startsWith('42[')) {
									try {
										const parsed = JSON.parse(msg.substring(2));
										const ev = parsed[0];
										const d = parsed[1];
										if (handlers[ev]) handlers[ev].forEach(cb => cb(d));
									} catch (err) {}
								}
							};
							ws.onclose = function() { setTimeout(connectWs, 4000); };
						} catch (e) { setTimeout(connectWs, 5000); }
					}
					connectWs();
					return {
						on: function(ev, cb) {
							if (!handlers[ev]) handlers[ev] = [];
							handlers[ev].push(cb);
						},
						emit: function(ev, data) {
							if (ws && ws.readyState === WebSocket.OPEN) {
								ws.send('42' + JSON.stringify([ev, data]));
							}
						}
					};
				};
			}

			const socket = io(SERVER_HOST, {
				query: { room: currentRoom },
				transports: ['websocket', 'polling'],
				reconnection: true,
				reconnectionDelay: 2000
			});
			window.socket = socket;

			socket.on('connect', () => {
				console.log('✅ Voting Connected to server:', SERVER_HOST, 'Room:', currentRoom);
				if (currentRoom && typeof socket.emit === 'function') {
					socket.emit('connect-tiktok', { username: currentRoom, room: currentRoom });
				}
			});

			socket.on('chat', (data) => dispatchLiveEvent('socket', 'chat', data));
			socket.on('gift', (data) => dispatchLiveEvent('socket', 'gift', data));
			socket.on('like', (data) => dispatchLiveEvent('socket', 'like', data));
			socket.on('member', (data) => dispatchLiveEvent('socket', 'member', data));
			socket.on('viewer-join', (data) => dispatchLiveEvent('socket', 'viewer-join', data));
			socket.on('social', (data) => dispatchLiveEvent('socket', 'social', data));
			socket.on('follow', (data) => dispatchLiveEvent('socket', 'follow', data));
			socket.on('share', (data) => dispatchLiveEvent('socket', 'share', data));
			socket.on('room-stats', (data) => dispatchLiveEvent('socket', 'room-stats', data));
		}

		/* =======================================================
		   DRAGGABLE PANELS & CAMERA LOGIC
		   ======================================================== */
		function setupDraggableBoxes() {
			makeDraggable('floatingGifterBox');
			makeDraggable('floatingLikerBox');
			makeDraggable('liveCameraWidget');
			setupCameraResize();
		}

		function setupCameraResize() {
			const widget = document.getElementById('liveCameraWidget');
			const handle = document.getElementById('cameraResizeHandle');
			if (!widget || !handle) return;

			let isResizing = false;
			let startX = 0, startY = 0, startW = 0, startH = 0;

			handle.addEventListener('mousedown', (e) => {
				isResizing = true;
				startX = e.clientX;
				startY = e.clientY;
				startW = widget.offsetWidth;
				startH = widget.offsetHeight;
				e.stopPropagation();
				e.preventDefault();
			});

			document.addEventListener('mousemove', (e) => {
				if (!isResizing) return;
				const stageScale = window.__responsive916Scale || 1;
				const w = Math.max(80, Math.min(400, Math.round(startW + (e.clientX - startX) / stageScale)));
				const h = Math.max(80, Math.min(400, Math.round(startH + (e.clientY - startY) / stageScale)));
				widget.style.width = w + 'px';
				widget.style.height = h + 'px';
				const wInp = document.getElementById('camWidthInput');
				const hInp = document.getElementById('camHeightInput');
				if (wInp) wInp.value = w;
				if (hInp) hInp.value = h;
				voteConfig.camWidth = w;
				voteConfig.camHeight = h;
				saveConfig();
			});

			document.addEventListener('mouseup', () => { isResizing = false; });

			handle.addEventListener('touchstart', (e) => {
				isResizing = true;
				const t = e.touches[0];
				startX = t.clientX;
				startY = t.clientY;
				startW = widget.offsetWidth;
				startH = widget.offsetHeight;
				e.stopPropagation();
			});

			document.addEventListener('touchmove', (e) => {
				if (!isResizing) return;
				const t = e.touches[0];
				const stageScale = window.__responsive916Scale || 1;
				const w = Math.max(80, Math.min(400, Math.round(startW + (t.clientX - startX) / stageScale)));
				const h = Math.max(80, Math.min(400, Math.round(startH + (t.clientY - startY) / stageScale)));
				widget.style.width = w + 'px';
				widget.style.height = h + 'px';
				const wInp = document.getElementById('camWidthInput');
				const hInp = document.getElementById('camHeightInput');
				if (wInp) wInp.value = w;
				if (hInp) hInp.value = h;
				voteConfig.camWidth = w;
				voteConfig.camHeight = h;
				saveConfig();
			});

			document.addEventListener('touchend', () => { isResizing = false; });
		}

		function updateCameraSizeByInput() {
			const w = parseInt(document.getElementById('camWidthInput').value) || 150;
			const h = parseInt(document.getElementById('camHeightInput').value) || 150;
			const widget = document.getElementById('liveCameraWidget');
			if (widget) {
				widget.style.width = w + 'px';
				widget.style.height = h + 'px';
			}
			voteConfig.camWidth = w;
			voteConfig.camHeight = h;
			saveConfig();
		}

		function updateCameraMirror(isMirror) {
			voteConfig.camMirror = isMirror;
			const chk = document.getElementById('checkCamMirror');
			if (chk) chk.checked = isMirror;
			const videoEl = document.getElementById('liveWebcamVideo');
			if (videoEl) {
				const zoom = voteConfig.camZoom || 1;
				videoEl.style.transform = isMirror ? `scaleX(-1) scale(${zoom})` : `scaleX(1) scale(${zoom})`;
			}
			saveConfig();
		}

		function updateChatVoteMode(mode) {
			voteConfig.chatVoteMode = mode;
			saveConfig();
		}

		function makeDraggable(elementId) {
			const el = document.getElementById(elementId);
			if (!el) return;
			let isDragging = false;
			let startX = 0, startY = 0, initialX = 0, initialY = 0;

			el.addEventListener('mousedown', (e) => {
				if (e.target.closest('.minimize-box-btn')) return;
				isDragging = true;
				startX = e.clientX;
				startY = e.clientY;
				initialX = el.offsetLeft;
				initialY = el.offsetTop;
				e.stopPropagation();
			});

			document.addEventListener('mousemove', (e) => {
				if (!isDragging) return;
				const stageScale = window.__responsive916Scale || 1;
				const dx = (e.clientX - startX) / stageScale;
				const dy = (e.clientY - startY) / stageScale;
				el.style.left = (initialX + dx) + 'px';
				el.style.top = (initialY + dy) + 'px';
				el.style.right = 'auto';
				el.style.bottom = 'auto';
			});

			document.addEventListener('mouseup', () => { isDragging = false; });

			el.addEventListener('touchstart', (e) => {
				if (e.target.closest('.minimize-box-btn')) return;
				isDragging = true;
				const t = e.touches[0];
				startX = t.clientX;
				startY = t.clientY;
				initialX = el.offsetLeft;
				initialY = el.offsetTop;
			});

			document.addEventListener('touchmove', (e) => {
				if (!isDragging) return;
				const t = e.touches[0];
				const stageScale = window.__responsive916Scale || 1;
				const dx = (t.clientX - startX) / stageScale;
				const dy = (t.clientY - startY) / stageScale;
				el.style.left = (initialX + dx) + 'px';
				el.style.top = (initialY + dy) + 'px';
				el.style.right = 'auto';
				el.style.bottom = 'auto';
			});

			document.addEventListener('touchend', () => { isDragging = false; });
		}

		function toggleMinimizeBox(e, boxId, bodyId, btnEl) {
			if (e) {
				e.stopPropagation();
				e.preventDefault();
			}
			const box = document.getElementById(boxId);
			const body = document.getElementById(bodyId);
			if (!box || !body) return;

			const isMinimized = box.classList.contains('box-minimized') || body.style.display === 'none';
			if (isMinimized) {
				body.style.display = 'flex';
				box.classList.remove('box-minimized');
				if (btnEl) btnEl.textContent = '−';
			} else {
				body.style.display = 'none';
				box.classList.add('box-minimized');
				if (btnEl) btnEl.textContent = '+';
			}
		}

		function togglePanelVisibility(elementId, isVisible) {
			const el = document.getElementById(elementId);
			if (!el) return;
			el.style.display = isVisible ? 'flex' : 'none';
			if (elementId === 'floatingGifterBox') voteConfig.showGifter = isVisible;
			if (elementId === 'floatingLikerBox') voteConfig.showLiker = isVisible;
			saveConfig();
		}

		function applyNotifVisibilityUI() {
			const showJoin = voteConfig.showJoinNotif !== false;
			const showGiftNotif = voteConfig.showGiftNotif !== false;
			const showGiftAnim = voteConfig.showGiftAnim !== false;
			const toastBox = document.getElementById('liveToastsContainer');
			if (toastBox) {
				if (!showJoin) {
					toastBox.querySelectorAll('.live-toast-item.toast-join, .live-toast-item.toast-like, .live-toast-item.toast-social').forEach(n => n.remove());
				}
				if (!showGiftNotif) {
					toastBox.querySelectorAll('.live-toast-item.toast-gift').forEach(n => n.remove());
				}
				toastBox.style.display = (showJoin || showGiftNotif) ? 'flex' : 'none';
			}

			const banner = document.getElementById('giftCelebrationBanner');
			if (banner && !showGiftNotif) {
				banner.classList.remove('show');
			}

			const stage = document.getElementById('giftFireworkStage');
			if (stage) {
				stage.style.display = showGiftAnim ? 'block' : 'none';
				if (!showGiftAnim) {
					const layer = document.getElementById('giftFloatingAvatarsLayer');
					if (layer) layer.innerHTML = '';
					giftFireworkState.emitters = [];
					giftFireworkState.particles = [];
					giftFireworkState.rockets = [];
					giftFireworkState.shockwaves = [];
					giftFireworkState.bubbles = [];
					giftFireworkState.heroPopups = [];
				}
			}
		}

		function toggleJoinNotifVisibility(isVisible) {
			voteConfig.showJoinNotif = !!isVisible;
			applyNotifVisibilityUI();
			saveConfig();
		}

		function toggleGiftNotifVisibility(isVisible) {
			voteConfig.showGiftNotif = !!isVisible;
			applyNotifVisibilityUI();
			saveConfig();
		}

		function toggleGiftAnimVisibility(isVisible) {
			voteConfig.showGiftAnim = !!isVisible;
			applyNotifVisibilityUI();
			saveConfig();
		}

		function toggleAutoRankSort(isEnabled) {
			voteConfig.autoRankSort = !!isEnabled;
			saveConfig();
			renderArena();
		}

		function toggleHorizontalSpin(isEnabled) {
			voteConfig.horizontalSpin = !!isEnabled;
			saveConfig();
			const grid = document.getElementById('arenaGridLayout');
			if (grid) {
				grid.classList.toggle('arena-no-spin', voteConfig.horizontalSpin === false);
			}
		}

		let isStartingWebcam = false;

		function toggleCameraWidget(isVisible) {
			voteConfig.showCamera = isVisible;
			const chk = document.getElementById('checkShowCamera');
			if (chk) chk.checked = isVisible;
			const camEl = document.getElementById('liveCameraWidget');
			if (isVisible) {
				camEl.style.display = 'flex';
				startWebcam(false);
			} else {
				camEl.style.display = 'none';
				stopWebcam();
			}
			saveConfig();
		}

		function updateCameraFacing(facing) {
			voteConfig.camFacing = (facing === 'environment') ? 'environment' : 'user';
			saveConfig();
			if (voteConfig.showCamera) {
				startWebcam(true);
			}
		}

		function switchVotingCameraFacing(evt) {
			if (evt) evt.stopPropagation();
			const nextFacing = (voteConfig.camFacing === 'environment') ? 'user' : 'environment';
			const sel = document.getElementById('camFacingSelect');
			if (sel) sel.value = nextFacing;
			updateCameraFacing(nextFacing);
		}

		async function startWebcam(forceRestart = false) {
			const videoEl = document.getElementById('liveWebcamVideo');
			if (!videoEl) return;

			if (!forceRestart && webcamStream) {
				const liveTracks = webcamStream.getVideoTracks().filter(t => t.readyState === 'live');
				if (liveTracks.length > 0) {
					if (videoEl.srcObject !== webcamStream) {
						videoEl.srcObject = webcamStream;
					}
					videoEl.play().catch(() => {});
					updateCameraMirror(voteConfig.camMirror === true);
					return;
				}
			}

			if (isStartingWebcam) return;
			isStartingWebcam = true;

			try {
				if (forceRestart) {
					stopWebcam();
				}
				if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
					showLiveToast('Kamera', '', '⚠️ Browser/WebView tidak mendukung akses kamera.');
					return;
				}

				const facing = voteConfig.camFacing === 'environment' ? 'environment' : 'user';
				let stream = null;
				try {
					stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: false });
				} catch (facingErr) {
					stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
				}

				if (!voteConfig.showCamera) {
					stream.getTracks().forEach(t => t.stop());
					return;
				}

				webcamStream = stream;
				videoEl.muted = true;
				videoEl.setAttribute('playsinline', '');
				videoEl.srcObject = stream;
				await videoEl.play().catch(() => {});
				updateCameraMirror(voteConfig.camMirror === true);
			} catch (err) {
				console.warn("Webcam access denied or unavailable:", err);
				showLiveToast('Kamera', '', '⚠️ Kamera tidak bisa dibuka. Pastikan izin kamera diizinkan & tidak dipakai overlay lain.');
			} finally {
				isStartingWebcam = false;
			}
		}

		function stopWebcam() {
			if (webcamStream) {
				try {
					webcamStream.getTracks().forEach(track => track.stop());
				} catch (_) {}
				webcamStream = null;
			}
			const videoEl = document.getElementById('liveWebcamVideo');
			if (videoEl) {
				videoEl.srcObject = null;
			}
		}

		function updateCameraZoom(val) {
			const zoom = parseFloat(val) || 1;
			voteConfig.camZoom = zoom;
			const lbl = document.getElementById('camZoomValLabel');
			if (lbl) lbl.textContent = `${zoom.toFixed(1)}x`;
			const inp = document.getElementById('camZoomPanelInput');
			if (inp && parseFloat(inp.value) !== zoom) inp.value = zoom;
			const videoEl = document.getElementById('liveWebcamVideo');
			if (videoEl) {
				const isMirror = voteConfig.camMirror === true;
				videoEl.style.transform = isMirror ? `scaleX(-1) scale(${zoom})` : `scaleX(1) scale(${zoom})`;
			}
			saveConfig();
		}

		function updateCameraShape(shape) {
			voteConfig.camShape = shape;
			const camEl = document.getElementById('liveCameraWidget');
			camEl.className = '';
			if (shape === 'circle') {
				camEl.classList.add('cam-shape-circle');
			} else if (shape === 'square') {
				camEl.classList.add('cam-shape-square');
			} else {
				camEl.classList.add('cam-shape-border-box');
			}
			saveConfig();
		}

		/* =======================================================
		   TTS ROBUST SPEECH SYNTHESIS FIX
		   ======================================================== */
		function speakTts(text, interrupt = false) {
			if (isMutedTTS || !text) return;
			const cleanText = String(text).trim();
			if (!cleanText) return;
			try {
				if (window.AndroidTts && typeof window.AndroidTts.speak === 'function') {
					window.AndroidTts.speak(cleanText, !!interrupt);
					return;
				}
				if ('speechSynthesis' in window) {
					if (interrupt) window.speechSynthesis.cancel();
					const utterance = new SpeechSynthesisUtterance(cleanText);
					utterance.lang = 'id-ID';
					utterance.rate = 1.05;
					utterance.pitch = 1.0;
					window.speechSynthesis.speak(utterance);
				} else if (typeof speak === 'function') {
					speak(cleanText);
				}
			} catch(e) {
				console.error("TTS error:", e);
			}
		}

		/* =======================================================
		   TIMER LOGIC & VICTORY ANIMATION
		   ======================================================== */
		function updateTopStartButtonState() {
			const btn = document.getElementById('topStartVoteBtn');
			if (!btn) return;
			if (isSessionRunning) {
				btn.classList.remove('ready-glow');
				btn.classList.add('is-running');
				btn.textContent = '🔄 START';
				btn.title = 'Mulai Ulang Voting Baru (Reset Suara & Prosentase ke 0)';
			} else {
				btn.classList.remove('is-running');
				btn.classList.add('ready-glow');
				btn.textContent = '▶ START';
				btn.title = 'Mulai Voting Baru (Reset Suara & Prosentase ke 0)';
			}
		}

		function syncTimerBadgeVisuals() {
			const badge = document.getElementById('sessionTimerBadge') || document.querySelector('.session-timer-badge');
			const labelEl = document.getElementById('timerStatusLabel');
			const timerEl = document.getElementById('displayTimer');
			if (badge) {
				badge.classList.remove('is-running', 'is-paused', 'is-finished');
			}
			if (sessionTimerState === 'running') {
				if (badge) {
					badge.classList.add('is-running');
					badge.title = 'Klik untuk Jeda Waktu';
				}
				if (labelEl) labelEl.textContent = 'WAKTU';
				updateTimerDisplay();
			} else if (sessionTimerState === 'paused') {
				if (badge) {
					badge.classList.add('is-paused');
					badge.title = 'Klik untuk Lanjutkan Waktu';
				}
				if (labelEl) labelEl.textContent = 'JEDA';
				updateTimerDisplay();
			} else if (sessionTimerState === 'finished') {
				if (badge) {
					badge.classList.add('is-finished');
					badge.title = 'Klik untuk Siapkan Waktu Sesi Baru';
				}
				if (labelEl) labelEl.textContent = 'STATUS';
				if (timerEl) timerEl.textContent = 'SELESAI';
			} else {
				if (badge) {
					badge.title = 'Klik untuk Mulai Voting (Reset Vote ke 0)';
				}
				if (labelEl) labelEl.textContent = 'WAKTU';
				updateTimerDisplay();
			}
		}

		function handleTimerBadgeClick() {
			if (sessionTimerState === 'idle') {
				startFreshVotingSession();
			} else if (sessionTimerState === 'running') {
				pauseSessionTimer();
			} else if (sessionTimerState === 'paused') {
				resumeSessionTimer();
			} else if (sessionTimerState === 'finished') {
				prepareNextVotingSessionIdle();
			}
		}

		function pauseSessionTimer() {
			if (sessionCountdownInterval) {
				clearInterval(sessionCountdownInterval);
				sessionCountdownInterval = null;
			}
			isSessionRunning = false;
			sessionTimerState = 'paused';
			syncTimerBadgeVisuals();
			updateTopStartButtonState();
		}

		function resumeSessionTimer() {
			if (sessionCountdownInterval) clearInterval(sessionCountdownInterval);
			if (remainingSeconds <= 0) {
				startFreshVotingSession();
				return;
			}
			isSessionRunning = true;
			sessionTimerState = 'running';
			syncTimerBadgeVisuals();
			updateTopStartButtonState();
			runSessionCountdownInterval();
		}

		function prepareNextVotingSessionIdle() {
			if (sessionCountdownInterval) {
				clearInterval(sessionCountdownInterval);
				sessionCountdownInterval = null;
			}
			const overlay = document.getElementById('victoryOverlay');
			if (overlay) overlay.classList.remove('show');
			stopVictoryFireworks();
			isSessionRunning = false;
			sessionTimerState = 'idle';
			remainingSeconds = (voteConfig.sessionMinutes || 3) * 60;
			syncTimerBadgeVisuals();
			updateTopStartButtonState();
		}

		function runSessionCountdownInterval() {
			if (sessionCountdownInterval) clearInterval(sessionCountdownInterval);
			sessionCountdownInterval = setInterval(() => {
				if (remainingSeconds > 0) {
					remainingSeconds--;
					updateTimerDisplay();
				} else {
					clearInterval(sessionCountdownInterval);
					sessionCountdownInterval = null;
					isSessionRunning = false;
					updateTopStartButtonState();
					endSessionAndDeclareWinner();
				}
			}, 1000);
		}

		function startFreshVotingSession() {
			const overlay = document.getElementById('victoryOverlay');
			if (overlay) overlay.classList.remove('show');
			stopVictoryFireworks();
			voteConfig.sessionVotedUsers = {};
			voteConfig.userVotes = {};
			voteConfig.pendingGiftVotes = {};
			Object.keys(optionRecentGifters).forEach(k => delete optionRecentGifters[k]);
			Object.keys(prevRankByOptionId).forEach(k => delete prevRankByOptionId[k]);
			Object.keys(prevVotesByOptionId).forEach(k => delete prevVotesByOptionId[k]);
			if (Array.isArray(voteConfig.options)) {
				voteConfig.options.forEach(opt => {
					opt.votes = 0;
				});
			}
			saveConfig();
			renderArena();
			renderLeaderboards();
			startSessionTimer();
			showLiveToast('Sistem', '', '▶ Voting sesi baru dimulai! Semua suara direset ke 0');
		}

		function startSessionTimer() {
			if (sessionCountdownInterval) clearInterval(sessionCountdownInterval);
			remainingSeconds = (voteConfig.sessionMinutes || 3) * 60;
			isSessionRunning = true;
			sessionTimerState = 'running';
			voteConfig.sessionVotedUsers = {};
			saveConfig();
			syncTimerBadgeVisuals();
			updateTopStartButtonState();
			runSessionCountdownInterval();
		}

		function updateTimerDisplay() {
			const m = Math.floor(Math.max(0, remainingSeconds) / 60);
			const s = Math.max(0, remainingSeconds) % 60;
			const timerEl = document.getElementById('displayTimer');
			if (timerEl) {
				timerEl.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
			}
		}

		function updateSessionTimerSetting(val) {
			voteConfig.sessionMinutes = parseInt(val) || 3;
			saveConfig();
			prepareNextVotingSessionIdle();
		}

		function endSessionAndDeclareWinner() {
			if (!voteConfig.options || voteConfig.options.length === 0) return;
			if (sessionCountdownInterval) {
				clearInterval(sessionCountdownInterval);
				sessionCountdownInterval = null;
			}
			isSessionRunning = false;
			sessionTimerState = 'finished';

			let winner = voteConfig.options[0];
			let totalVotes = getTotalVotes();
			voteConfig.options.forEach(opt => {
				if ((opt.votes || 0) > (winner.votes || 0)) {
					winner = opt;
				}
			});

			// Increment win
			winner.win = (winner.win || 0) + 1;
			saveConfig();
			applyConfigToUI();

			syncTimerBadgeVisuals();
			updateTopStartButtonState();

			// Show Victory Floating Animation Overlay
			const pct = totalVotes > 0 ? ((winner.votes / totalVotes) * 100).toFixed(1) : '0.0';
			document.getElementById('victoryWinnerImg').src = winner.image || PRESET_IMAGES[0];
			document.getElementById('victoryWinnerName').textContent = winner.name;
			document.getElementById('victoryWinnerStats').textContent = `${formatNumber(winner.votes)} Suara (${pct}%) • Total Menang: ${winner.win}X`;

			// Populate Top 5 Gifters of this round
			const topBox = document.getElementById('victoryTopGiftersBox');
			const topList = document.getElementById('victoryTopGiftersList');
			if (topBox && topList) {
				const sortedGifters = Object.values(voteConfig.gifters || {})
					.filter(g => g && (g.diamonds || 0) > 0)
					.sort((a, b) => (b.diamonds || 0) - (a.diamonds || 0))
					.slice(0, 5);
				if (sortedGifters.length > 0) {
					topList.innerHTML = sortedGifters.map((g, i) => `
						<div class="victory-gifter-row">
							<span class="victory-gifter-name">${i + 1}. ${escapeHtml(g.name || 'Donatur')}</span>
							<span class="victory-gifter-score">💎 ${formatNumber(g.diamonds || 0)}</span>
						</div>
					`).join('');
					topBox.style.display = 'flex';
				} else {
					topList.innerHTML = '';
					topBox.style.display = 'none';
				}
			}

			const overlay = document.getElementById('victoryOverlay');
			overlay.classList.add('show');
			startVictoryFireworks();

			const announcement = `Waktu habis! Pemenang sesi ini adalah ${winner.name} dengan ${winner.votes} suara!`;
			speakTts(announcement, true);
		}

		const victoryFireworkState = {
			particles: [],
			rafId: null,
			burstTimer: null,
			lastTs: 0,
			active: false
		};

		function resizeVictoryFireworkCanvas() {
			const canvas = document.getElementById('victoryFireworkCanvas');
			const overlay = document.getElementById('victoryOverlay');
			if (!canvas || !overlay) return null;
			const rect = overlay.getBoundingClientRect();
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			const w = Math.max(1, Math.floor(rect.width));
			const h = Math.max(1, Math.floor(rect.height));
			if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
				canvas.width = Math.floor(w * dpr);
				canvas.height = Math.floor(h * dpr);
			}
			const ctx = canvas.getContext('2d');
			if (ctx) {
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			}
			return { canvas, ctx, width: w, height: h };
		}

		function spawnVictoryBurst(x, y, count = 42) {
			const primaryColor = GIFT_FIREWORK_COLORS[Math.floor(Math.random() * GIFT_FIREWORK_COLORS.length)];
			for (let i = 0; i < count; i++) {
				const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
				const speed = 2.0 + Math.random() * 5.2;
				const color = Math.random() < 0.5
					? primaryColor
					: GIFT_FIREWORK_COLORS[Math.floor(Math.random() * GIFT_FIREWORK_COLORS.length)];
				victoryFireworkState.particles.push({
					x,
					y,
					prevX: x,
					prevY: y,
					vx: Math.cos(angle) * speed,
					vy: Math.sin(angle) * speed - 0.6,
					alpha: 1,
					decay: 0.013 + Math.random() * 0.014,
					size: 2.0 + Math.random() * 2.5,
					color,
					twinkle: Math.random() * Math.PI * 2
				});
			}
		}

		function startVictoryFireworks() {
			stopVictoryFireworks();
			victoryFireworkState.active = true;
			victoryFireworkState.lastTs = performance.now();

			const info = resizeVictoryFireworkCanvas();
			if (info) {
				spawnVictoryBurst(info.width * 0.25, info.height * 0.28, 44);
				spawnVictoryBurst(info.width * 0.75, info.height * 0.28, 44);
				spawnVictoryBurst(info.width * 0.5, info.height * 0.18, 48);
			}

			victoryFireworkState.burstTimer = setInterval(() => {
				if (!victoryFireworkState.active) return;
				const cInfo = resizeVictoryFireworkCanvas();
				if (!cInfo) return;
				const rx = cInfo.width * (0.14 + Math.random() * 0.72);
				const ry = cInfo.height * (0.14 + Math.random() * 0.66);
				spawnVictoryBurst(rx, ry, 34 + Math.floor(Math.random() * 18));
			}, 480);

			const tick = (now) => {
				if (!victoryFireworkState.active) {
					victoryFireworkState.rafId = null;
					return;
				}
				const dtFactor = Math.min(2, Math.max(0.5, (now - victoryFireworkState.lastTs) / 16.67));
				victoryFireworkState.lastTs = now;

				const cInfo = resizeVictoryFireworkCanvas();
				if (!cInfo || !cInfo.ctx) {
					victoryFireworkState.rafId = null;
					return;
				}
				const { ctx, width, height } = cInfo;
				ctx.clearRect(0, 0, width, height);

				ctx.save();
				ctx.globalCompositeOperation = 'lighter';
				for (let i = victoryFireworkState.particles.length - 1; i >= 0; i--) {
					const p = victoryFireworkState.particles[i];
					p.prevX = p.x;
					p.prevY = p.y;
					p.x += p.vx * dtFactor;
					p.y += p.vy * dtFactor;
					p.vx *= Math.pow(0.965, dtFactor);
					p.vy = p.vy * Math.pow(0.965, dtFactor) + 0.055 * dtFactor;
					p.alpha -= p.decay * dtFactor;
					p.twinkle += 0.35 * dtFactor;

					if (p.alpha <= 0.02) {
						victoryFireworkState.particles.splice(i, 1);
						continue;
					}

					const sparkleAlpha = p.alpha * (0.72 + 0.28 * Math.sin(p.twinkle));
					ctx.strokeStyle = p.color;
					ctx.globalAlpha = Math.max(0, Math.min(1, sparkleAlpha));
					ctx.lineWidth = p.size;
					ctx.lineCap = 'round';
					ctx.beginPath();
					ctx.moveTo(p.prevX, p.prevY);
					ctx.lineTo(p.x, p.y);
					ctx.stroke();

					ctx.fillStyle = '#ffffff';
					ctx.globalAlpha = Math.max(0, Math.min(1, sparkleAlpha * 0.92));
					ctx.beginPath();
					ctx.arc(p.x, p.y, p.size * 0.58, 0, Math.PI * 2);
					ctx.fill();
				}
				ctx.restore();

				victoryFireworkState.rafId = requestAnimationFrame(tick);
			};

			victoryFireworkState.rafId = requestAnimationFrame(tick);
		}

		function stopVictoryFireworks() {
			victoryFireworkState.active = false;
			victoryFireworkState.particles = [];
			if (victoryFireworkState.burstTimer) {
				clearInterval(victoryFireworkState.burstTimer);
				victoryFireworkState.burstTimer = null;
			}
			if (victoryFireworkState.rafId !== null) {
				cancelAnimationFrame(victoryFireworkState.rafId);
				victoryFireworkState.rafId = null;
			}
			const canvas = document.getElementById('victoryFireworkCanvas');
			if (canvas) {
				const ctx = canvas.getContext('2d');
				if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
			}
		}

		function closeVictoryOverlay() {
			document.getElementById('victoryOverlay').classList.remove('show');
			stopVictoryFireworks();
			updateTopStartButtonState();
		}

		/* =======================================================
		   RENDER & UI UPDATE
		   ======================================================== */
		function applyBgDarknessUI() {
			const val = Math.max(0, Math.min(100, parseInt(voteConfig.bgDarkness, 10) || 0));
			const alpha = (val / 100).toFixed(2);
			document.documentElement.style.setProperty('--bg-darkness', alpha);
			const overlay = document.getElementById('studioWallOverlay');
			if (overlay) {
				overlay.style.backgroundColor = `rgba(5, 8, 18, ${alpha})`;
				overlay.classList.toggle('has-grid', val >= 30);
			}
			const slider = document.getElementById('inputBgDarkness');
			if (slider && parseInt(slider.value, 10) !== val) slider.value = String(val);
			const label = document.getElementById('bgDarknessLabel');
			if (label) {
				label.textContent = val === 0 ? '0% — Transparan' : (val >= 95 ? `${val}% — Gelap Penuh` : `${val}%`);
			}
		}

		function updateBgDarkness(rawVal) {
			voteConfig.bgDarkness = Math.max(0, Math.min(100, parseInt(rawVal, 10) || 0));
			applyBgDarknessUI();
			saveConfig();
		}

		function applyCardOpacityUI() {
			const parsed = parseInt(voteConfig.cardOpacity, 10);
			const val = Number.isNaN(parsed) ? 72 : Math.max(0, Math.min(100, parsed));
			const alpha = (val / 100).toFixed(2);
			const topAlpha = (val * 0.72 / 100).toFixed(2);
			document.documentElement.style.setProperty('--card-bg-outer', `rgba(10, 14, 26, ${alpha})`);
			document.documentElement.style.setProperty('--card-bg-inner-top', `rgba(16, 22, 40, ${topAlpha})`);
			document.documentElement.style.setProperty('--card-bg-inner-bot', `rgba(8, 10, 20, ${alpha})`);
			document.documentElement.style.setProperty('--card-backdrop', val <= 5 ? 'none' : `blur(${Math.min(6, Math.max(1, Math.round(val / 16)))}px)`);
			const slider = document.getElementById('inputCardOpacity');
			if (slider && parseInt(slider.value, 10) !== val) slider.value = String(val);
			const label = document.getElementById('cardOpacityLabel');
			if (label) {
				label.textContent = val === 0 ? '0% — Transparan Penuh' : (val >= 95 ? `${val}% — Gelap Pekat` : `${val}%`);
			}
		}

		function updateCardOpacity(rawVal) {
			const parsed = parseInt(rawVal, 10);
			voteConfig.cardOpacity = Number.isNaN(parsed) ? 72 : Math.max(0, Math.min(100, parsed));
			applyCardOpacityUI();
			saveConfig();
		}

		function applyArcadePresetNine() {
			voteConfig.optionsCount = DEFAULT_NINE_OPTIONS.length;
			voteConfig.options = DEFAULT_NINE_OPTIONS.map(o => ({ ...o }));
			voteConfig.questionTitle = 'POLLING KANDIDAT';
			voteConfig.sessionName = 'SESI 01 • LIVE SIMULASI';
			voteConfig.savedAt = Date.now();
			saveConfig();
			applyConfigToUI();
			updateSavedStatusLabel();
			showLiveToast('Sistem', '', '✨ Preset 10 Partai siap dipakai!');
		}

		function resetPresetEmblems() {
			if (!Array.isArray(voteConfig.options)) return;
			voteConfig.options.forEach((opt, idx) => {
				const preset = PARTAI_ASSET_PRESETS[idx % PARTAI_ASSET_PRESETS.length];
				opt.image = preset.path;
				opt.name = preset.name;
			});
			voteConfig.savedAt = Date.now();
			saveConfig();
			applyConfigToUI();
			updateSavedStatusLabel();
			showLiveToast('Sistem', '', '🖼️ Semua gambar & nama direset ke aset partai!');
		}

		function triggerCardVoteFlip(optionId) {
			if (optionId === undefined || optionId === null) return;
			const grid = document.getElementById('arenaGridLayout');
			const card = grid ? grid.querySelector(`.vote-card[data-option-id="${String(optionId)}"]`) : null;
			if (!card) return;

			// Border glow pulse on vote
			card.classList.remove('vote-hit-glow');
			void card.offsetWidth;
			card.classList.add('vote-hit-glow');
			const glowGen = (card._glowGen || 0) + 1;
			card._glowGen = glowGen;
			setTimeout(() => {
				if (card._glowGen === glowGen) card.classList.remove('vote-hit-glow');
			}, 680);

			// One-shot horizontal 3D flip ONLY on the voted candidate's photo
			if (voteConfig.horizontalSpin === false) return;
			const disc = card.querySelector('.card-spin-disc');
			if (!disc) return;
			const nextGen = (disc._flipGen || 0) + 1;
			disc._flipGen = nextGen;
			disc._flipUntil = Date.now() + 1100;
			disc.classList.remove('vote-flip-once');
			void disc.offsetWidth;
			disc.classList.add('vote-flip-once');
			disc.onanimationend = (e) => {
				if (e && e.animationName && e.animationName !== 'cardVoteFlipOnce') return;
				if (disc._flipGen === nextGen) {
					disc._flipUntil = 0;
					disc.classList.remove('vote-flip-once');
				}
			};
			setTimeout(() => {
				if (disc._flipGen === nextGen) {
					disc._flipUntil = 0;
					disc.classList.remove('vote-flip-once');
				}
			}, 1150);
		}

		function applyGiftOrbitSettingsUI() {
			const turns = Math.max(0.5, Math.min(5, parseFloat(voteConfig.giftOrbitTurns) || 1));
			const dur = Math.max(0.6, Math.min(4.0, parseFloat(voteConfig.giftOrbitDuration) || 1.5));
			const sel = document.getElementById('selectGiftOrbitTurns');
			if (sel) sel.value = String(turns);
			const slider = document.getElementById('inputGiftOrbitDuration');
			if (slider) slider.value = String(dur);
			const label = document.getElementById('giftOrbitDurationLabel');
			if (label) label.textContent = `${dur.toFixed(1)} detik`;
		}

		function updateGiftOrbitTurns(rawVal) {
			voteConfig.giftOrbitTurns = Math.max(0.5, Math.min(5, parseFloat(rawVal) || 1));
			applyGiftOrbitSettingsUI();
			saveConfig();
		}

		function updateGiftOrbitDuration(rawVal) {
			voteConfig.giftOrbitDuration = Math.max(0.6, Math.min(4.0, parseFloat(rawVal) || 1.5));
			applyGiftOrbitSettingsUI();
			saveConfig();
		}

		function applyConfigToUI() {
			const bgLayer = document.getElementById('customBgLayer');
			if (voteConfig.bgImage) {
				bgLayer.style.backgroundImage = `url("${voteConfig.bgImage}")`;
			} else {
				bgLayer.style.backgroundImage = 'none';
			}
			applyBgDarknessUI();
			applyCardOpacityUI();
			applyGiftOrbitSettingsUI();

			document.getElementById('displaySessionName').textContent = voteConfig.sessionName || "SESI 01 • LIVE SIMULASI";
			document.getElementById('displayQuestionTitle').textContent = voteConfig.questionTitle || "POLLING KANDIDAT";
			document.getElementById('displayInstructionText').textContent = voteConfig.instructionText || "KOMEN ANGKA = +1 SUARA";
			document.getElementById('displayActionHintText').textContent = voteConfig.actionHintText || "GIFT = KOIN ×10";

			document.getElementById('inputSessionName').value = voteConfig.sessionName || "SESI 1";
			document.getElementById('inputQuestionTitle').value = voteConfig.questionTitle || "SIAPA PILIHANMU?";
			document.getElementById('inputInstructionText').value = voteConfig.instructionText || "KOMEN ANGKA = +1 SUARA";
			const inputActionHintEl = document.getElementById('inputActionHintText');
			if (inputActionHintEl) inputActionHintEl.value = voteConfig.actionHintText || "GIFT = KOIN ×10";

			document.getElementById('inputSessionMinutes').value = voteConfig.sessionMinutes || 3;
			if (sessionTimerState === 'idle') {
				remainingSeconds = (voteConfig.sessionMinutes || 3) * 60;
			}
			syncTimerBadgeVisuals();
			updateTopStartButtonState();
			const optCountEl = document.getElementById('inputOptionsCountNum');
			if (optCountEl && document.activeElement !== optCountEl) {
				optCountEl.value = voteConfig.options.length;
			}
			const voteModeSel = document.getElementById('chatVoteModeSelect');
			if (voteModeSel) voteModeSel.value = voteConfig.chatVoteMode || 'multiple';
			const camShapeSel = document.getElementById('camShapeSelect');
			if (camShapeSel) camShapeSel.value = voteConfig.camShape || 'border';
			const checkCamMir = document.getElementById('checkCamMirror');
			if (checkCamMir) checkCamMir.checked = voteConfig.camMirror === true;
			const camWInp = document.getElementById('camWidthInput');
			if (camWInp) camWInp.value = voteConfig.camWidth || 150;
			const camHInp = document.getElementById('camHeightInput');
			if (camHInp) camHInp.value = voteConfig.camHeight || 150;

			const hostNameEl = document.getElementById('hostNameLabel');
			if (hostNameEl) hostNameEl.textContent = voteConfig.hostName || "VOTING LIVE";
			const inputHostNameEl = document.getElementById('inputHostName');
			if (inputHostNameEl) inputHostNameEl.value = voteConfig.hostName || "VOTING LIVE";
			const hostAvatarUrl = resolveRemoteAsset(voteConfig.hostAvatar || "/assets/img/bahlil-win.png");
			const hostAvatarEl = document.getElementById('hostAvatarImg');
			if (hostAvatarEl) hostAvatarEl.src = hostAvatarUrl;
			const drawerHostImg = document.getElementById('hostAvatarPreviewDrawer');
			if (drawerHostImg) {
				drawerHostImg.onerror = function() { this.src = getEmojiSvgFallback('🎙️'); };
				drawerHostImg.src = hostAvatarUrl;
			}

			const chkAutoRank = document.getElementById('checkAutoRankSort');
			if (chkAutoRank) chkAutoRank.checked = voteConfig.autoRankSort !== false;
			const chkHorizSpin = document.getElementById('checkHorizontalSpin');
			if (chkHorizSpin) chkHorizSpin.checked = voteConfig.horizontalSpin !== false;
			document.getElementById('checkShowGifter').checked = voteConfig.showGifter !== false;
			document.getElementById('checkShowLiker').checked = voteConfig.showLiker !== false;
			const chkJoinNotif = document.getElementById('checkShowJoinNotif');
			if (chkJoinNotif) chkJoinNotif.checked = voteConfig.showJoinNotif !== false;
			const chkGiftNotif = document.getElementById('checkShowGiftNotif');
			if (chkGiftNotif) chkGiftNotif.checked = voteConfig.showGiftNotif !== false;
			const chkGiftAnim = document.getElementById('checkShowGiftAnim');
			if (chkGiftAnim) chkGiftAnim.checked = voteConfig.showGiftAnim !== false;
			document.getElementById('checkShowCamera').checked = voteConfig.showCamera === true;
			document.getElementById('checkCamMirror').checked = voteConfig.camMirror === true;
			document.getElementById('chatVoteModeSelect').value = voteConfig.chatVoteMode || 'multiple';
			document.getElementById('camWidthInput').value = voteConfig.camWidth || 150;
			document.getElementById('camHeightInput').value = voteConfig.camHeight || 150;
			document.getElementById('camShapeSelect').value = voteConfig.camShape || 'border';
			const camFacingSel = document.getElementById('camFacingSelect');
			if (camFacingSel) camFacingSel.value = voteConfig.camFacing || 'user';

			const camZoomInp = document.getElementById('camZoomPanelInput');
			if (camZoomInp) camZoomInp.value = voteConfig.camZoom || 1;
			const camZoomLbl = document.getElementById('camZoomValLabel');
			if (camZoomLbl) camZoomLbl.textContent = `${(voteConfig.camZoom || 1).toFixed(1)}x`;

			const camEl = document.getElementById('liveCameraWidget');
			if (voteConfig.camWidth && voteConfig.camHeight) {
				camEl.style.width = voteConfig.camWidth + 'px';
				camEl.style.height = voteConfig.camHeight + 'px';
			}
			updateCameraMirror(voteConfig.camMirror === true);

			togglePanelVisibility('floatingGifterBox', voteConfig.showGifter !== false);
			togglePanelVisibility('floatingLikerBox', voteConfig.showLiker !== false);
			applyBottomBarMinimizeUI();
			applyNotifVisibilityUI();
			toggleCameraWidget(voteConfig.showCamera === true);
			updateCameraShape(voteConfig.camShape || 'border');

			renderArena();
			renderEditorList();
			renderGiftEditorsList();
			renderSimButtons();
			renderLeaderboards();
		}

		const optionDraftPool = {};

		function applyOptionsCount(rawNum, shouldPersistAndRefresh = true) {
			let num = parseInt(rawNum, 10);
			if (isNaN(num)) return false;
			if (num < 1) num = 1;
			if (num > 12) num = 12;

			voteConfig.options.forEach((opt, idx) => {
				optionDraftPool[idx] = opt;
			});

			voteConfig.optionsCount = num;
			const current = voteConfig.options;

			if (num > current.length) {
				for (let i = current.length; i < num; i++) {
					if (optionDraftPool[i]) {
						current.push(optionDraftPool[i]);
					} else {
						const preset = PARTAI_ASSET_PRESETS[i];
						current.push({
							id: i,
							num: `${i+1}`,
							name: preset ? preset.name : `KANDIDAT ${i+1}`,
							win: 0,
							votes: 0,
							targetGift: PRESET_GIFTS[i % PRESET_GIFTS.length].value,
							multiplier: 10,
							command: `${i+1}`,
							image: preset ? preset.path : PRESET_IMAGES[i % PRESET_IMAGES.length]
						});
					}
				}
			} else if (num < current.length) {
				voteConfig.options = current.slice(0, num);
			}

			if (shouldPersistAndRefresh) {
				voteConfig.savedAt = Date.now();
				saveConfig();
				applyConfigToUI();
				updateSavedStatusLabel();
			}
			return true;
		}

		function handleOptionsCountTyping(val) {
			if (val === '' || val === null || val === undefined) return;
			const parsed = parseInt(val, 10);
			if (isNaN(parsed)) return;
			const clamped = Math.max(1, Math.min(12, parsed));
			applyOptionsCount(clamped, true);
		}

		function stepOptionsCount(delta) {
			const next = Math.max(1, Math.min(12, (voteConfig.options.length || 3) + delta));
			const optCountEl = document.getElementById('inputOptionsCountNum');
			if (optCountEl) optCountEl.value = next;
			applyOptionsCount(next, true);
		}

		function changeOptionsCountInput(val) {
			const parsed = parseInt(val, 10);
			if (isNaN(parsed)) {
				const optCountEl = document.getElementById('inputOptionsCountNum');
				if (optCountEl) optCountEl.value = voteConfig.options.length;
				return;
			}
			const clamped = Math.max(1, Math.min(12, parsed));
			const optCountEl = document.getElementById('inputOptionsCountNum');
			if (optCountEl) optCountEl.value = clamped;
			applyOptionsCount(clamped, true);
		}

		function getTotalVotes() {
			return voteConfig.options.reduce((sum, opt) => sum + (opt.votes || 0), 0);
		}

		function fitCandidateNamesToCards() {
			const count = voteConfig.options.length;
			const nameEls = document.querySelectorAll('#arenaGridLayout .card-option-name');
			nameEls.forEach((el) => {
				const textLen = (el.textContent || '').trim().length;
				let targetFont = 10.5;
				if (count === 2) {
					targetFont = textLen <= 10 ? 15 : (textLen <= 18 ? 13 : 11.5);
				} else if (count <= 9) {
					targetFont = textLen <= 9 ? 10.5 : (textLen <= 16 ? 9.2 : 8.2);
				} else {
					targetFont = textLen <= 9 ? 8.5 : 7.5;
				}
				el.style.whiteSpace = 'normal';
				el.style.overflow = 'visible';
				el.style.textOverflow = 'clip';
				el.style.overflowWrap = 'break-word';
				el.style.wordBreak = 'break-word';
				el.style.textAlign = 'center';
				el.style.lineHeight = count === 2 ? '1.15' : '1.08';
				el.style.fontSize = `${targetFont}px`;
			});
		}

		function getRecentGiftersHtml(optionId) {
			const list = optionRecentGifters[String(optionId)] || [];
			if (list.length === 0) return '';
			const main = list[0];
			const mainFallback = buildMonogramAvatarSvg(main.name || 'G', 'gift');
			const mainPic = main.profilePic || mainFallback;
			const secondaries = list.slice(1, 3).map(g => {
				const fb = buildMonogramAvatarSvg(g.name || 'G', 'gift');
				return `<img class="card-mini-gifter is-secondary" src="${g.profilePic || fb}" alt="${escapeHtml(g.name || 'Gifter')}" onerror="this.onerror=null;this.src='${fb}'">`;
			}).join('');
			return `<div class="card-voter-main-wrap"><img class="card-mini-gifter" src="${mainPic}" alt="${escapeHtml(main.name || 'Gifter')}" title="${escapeHtml(main.name || 'Gifter')}" onerror="this.onerror=null;this.src='${mainFallback}'"></div>${secondaries}`;
		}

		function appendRecentGifterToCard(optionId, nickname, profilePic, addVotes) {
			if (optionId === undefined || optionId === null) return;
			const key = String(optionId);
			if (!optionRecentGifters[key]) optionRecentGifters[key] = [];
			const cleanName = String(nickname || 'Donatur').trim();
			const existingIdx = optionRecentGifters[key].findIndex(g => g.name.toLowerCase() === cleanName.toLowerCase());
			if (existingIdx !== -1) {
				optionRecentGifters[key].splice(existingIdx, 1);
			}
			optionRecentGifters[key].unshift({
				name: cleanName,
				profilePic: profilePic || buildMonogramAvatarSvg(cleanName, 'gift'),
				lastVotes: addVotes || 0
			});
			if (optionRecentGifters[key].length > 3) {
				optionRecentGifters[key] = optionRecentGifters[key].slice(0, 3);
			}

			const grid = document.getElementById('arenaGridLayout');
			const card = grid ? grid.querySelector(`.vote-card[data-option-id="${key}"]`) : null;
			if (!card) return;

			const tray = card.querySelector('.card-recent-gifters');
			if (tray) {
				tray.innerHTML = getRecentGiftersHtml(optionId);
			}

			// Trigger horizontal 3D flip + border glow pulse strictly when gift lands on card
			triggerCardVoteFlip(optionId);

			// Floating +X delta text inside card
			if (addVotes && addVotes > 0) {
				const inner = card.querySelector('.vote-card-inner');
				if (inner) {
					const delta = document.createElement('div');
					delta.className = 'card-delta-float';
					delta.textContent = `+${formatNumber(addVotes)}`;
					inner.appendChild(delta);
					setTimeout(() => { if (delta.parentNode) delta.remove(); }, 1180);
				}
			}

			// Mini spark burst centered on target card
			const stage = document.getElementById('giftFireworkStage');
			if (stage && voteConfig.showGiftAnim !== false) {
				const stageRect = stage.getBoundingClientRect();
				const cardRect = card.getBoundingClientRect();
				const cx = cardRect.left + cardRect.width / 2 - stageRect.left;
				const cy = cardRect.top + cardRect.height / 2 - stageRect.top;
				spawnFireworkBurstAt(cx, cy, 20);
				ensureGiftFireworkLoop();
			}
		}

		function getSortedOptionsForArena() {
			const list = voteConfig.options.map((opt, origIdx) => ({ opt, origIdx }));
			if (voteConfig.autoRankSort !== false) {
				list.sort((a, b) => {
					const voteDiff = (b.opt.votes || 0) - (a.opt.votes || 0);
					if (voteDiff !== 0) return voteDiff;
					const winDiff = (b.opt.win || 0) - (a.opt.win || 0);
					if (winDiff !== 0) return winDiff;
					const idA = a.opt.id !== undefined ? a.opt.id : a.origIdx;
					const idB = b.opt.id !== undefined ? b.opt.id : b.origIdx;
					return idA - idB;
				});
			}
			return list;
		}

		function renderArena() {
			const grid = document.getElementById('arenaGridLayout');
			if (!grid) return;

			const count = voteConfig.options.length;
			const isCompact12 = count >= 10;

			// 1. Capture current card bounding rects for smooth FLIP slide animation
			const existingCards = {};
			const firstRects = {};
			grid.querySelectorAll('.vote-card[data-option-id]').forEach(el => {
				const idKey = el.getAttribute('data-option-id');
				existingCards[idKey] = el;
				firstRects[idKey] = el.getBoundingClientRect();
			});

			// 2. Apply fixed 9-card (3x3) proportional sizing across all candidate counts (1-9)
			//    so 1-8 candidates match 9-card proportions cleanly with zero image stretching.
			const arenaEl = document.querySelector('.voting-arena');
			if (arenaEl) {
				arenaEl.classList.toggle('arena-dense-9', count >= 7 && count <= 9);
				arenaEl.classList.toggle('arena-dense-12', isCompact12);
			}
			const arenaRect = arenaEl ? arenaEl.getBoundingClientRect() : null;
			const availW = (arenaRect && arenaRect.width > 120) ? arenaRect.width : Math.max(280, window.innerWidth - 16);
			const availH = (arenaRect && arenaRect.height > 120) ? arenaRect.height : Math.max(360, window.innerHeight - 160);
			const baseGap = isCompact12 ? 4 : 6;
			let cardW, cardH, discSize;
			if (count === 2) {
				// Larger balanced VS duel cards with strict 1:1 circular photo & full name room
				const vsGap = Math.max(24, Math.min(36, Math.floor(availW * 0.095)));
				cardW = Math.max(120, Math.floor((availW - vsGap - 6) / 2));
				cardH = Math.max(190, Math.min(Math.floor(availH * 0.56), Math.round(cardW * 1.46)));
				discSize = Math.max(66, Math.min(cardW - 28, Math.round(cardH * 0.44)));
				const vsTop = 18;
				grid.style.setProperty('--vs-top-offset', `${vsTop}px`);
				grid.style.paddingTop = `${vsTop}px`;
				grid.style.gap = `${baseGap}px ${vsGap}px`;
				grid.style.maxWidth = '100%';
			} else {
				cardW = Math.max(76, Math.floor((availW - baseGap * 2) / 3));
				const refCardH = Math.max(108, Math.min(Math.floor((availH - 6 * 2) / 3), Math.round(cardW * 1.52)));
				cardH = isCompact12
					? Math.max(92, Math.min(refCardH, Math.floor((availH - baseGap * 3) / 4)))
					: refCardH;
				discSize = Math.max(36, Math.min(cardW - 18, Math.round(cardH * (isCompact12 ? 0.37 : 0.40))));
				if (count === 4) {
					// Clean symmetrical 2x2 layout instead of 3 + 1
					grid.style.paddingTop = '8px';
					grid.style.gap = `${baseGap}px`;
					grid.style.maxWidth = `${cardW * 2 + baseGap * 2}px`;
				} else if (count === 1 || count === 3) {
					grid.style.paddingTop = '12px';
					grid.style.gap = `${baseGap}px`;
					grid.style.maxWidth = '100%';
				} else {
					grid.style.paddingTop = '0px';
					grid.style.gap = `${baseGap}px`;
					grid.style.maxWidth = '100%';
				}
			}

			grid.classList.toggle('arena-compact', isCompact12);
			grid.classList.toggle('arena-grid-3col', !isCompact12 && count !== 2);
			grid.classList.toggle('arena-vs-2', count === 2);
			grid.classList.toggle('arena-no-spin', voteConfig.horizontalSpin === false);
			grid.style.setProperty('--fixed-card-w', `${cardW}px`);
			grid.style.setProperty('--fixed-card-h', `${cardH}px`);
			grid.style.setProperty('--fixed-disc-size', `${discSize}px`);
			grid.style.margin = '0 auto';
			grid.style.minHeight = '0';
			grid.style.height = 'auto';
			grid.style.alignSelf = 'flex-start';

			const totalVotes = getTotalVotes();
			const sortedEntries = getSortedOptionsForArena();
			const activeKeys = new Set();

			sortedEntries.forEach((entry, rankIdx) => {
				const { opt, origIdx } = entry;
				const optId = opt.id !== undefined ? opt.id : origIdx;
				const idKey = String(optId);
				activeKeys.add(idKey);

				const votes = opt.votes || 0;
				const pct = totalVotes > 0 ? ((votes / totalVotes) * 100).toFixed(1) : '0.0';
				const rankNum = rankIdx + 1;
				const rankClass = (rankNum === 1 && votes > 0) ? 'rank-1' : '';
				const imgSrc = opt.image || PRESET_IMAGES[origIdx % PRESET_IMAGES.length];
				const giftName = opt.targetGift || 'Mawar';
				const coinMult = parseInt(opt.multiplier, 10) || parseInt(voteConfig.giftVoteMultiplier, 10) || 10;
				const accent = getCandidateAccent(origIdx);
				const candidateNumLabel = String(opt.command || opt.num || (origIdx + 1)).trim();
				const winChipHtml = (opt.win || 0) > 0 ? `<span class="card-win-chip">🏆 ${opt.win}W</span>` : '';

				let card = existingCards[idKey];
				if (!card) {
					card = document.createElement('div');
					card.className = 'vote-card';
					card.setAttribute('data-option-id', idKey);
					card.dataset.accent = accent.border;
					card.style.setProperty('--card-accent', accent.border);
					card.style.setProperty('--card-accent-glow', accent.glow);
					card.innerHTML = `
						<div class="vote-card-inner">
							<div class="card-top-badges">
								<div class="badge-number">${escapeHtml(candidateNumLabel)}</div>
								<div class="card-win-slot">${winChipHtml}</div>
								<div class="badge-gift-corner">
									<img class="card-gift-icon-img" data-gift-name="${escapeHtml(giftName)}" src="${getGiftIconPath(giftName)}" onerror="this.onerror=null;this.src='${getGiftFallbackPath(giftName)}'" alt="${escapeHtml(giftName)}">
								</div>
							</div>
							<div class="card-img-container">
								<div class="card-spin-disc">
									<img src="${imgSrc}" alt="${escapeHtml(opt.name)}" onerror="this.onerror=null;this.src='${FALLBACK_EMBLEMS[origIdx % FALLBACK_EMBLEMS.length]}'">
								</div>
							</div>
							<div class="card-top-info-overlay">
								<div class="card-name-slot">
									<div class="card-option-name">${escapeHtml(opt.name)}</div>
								</div>
								<div class="card-recent-gifters">${getRecentGiftersHtml(optId)}</div>
								<div class="card-votes-stats">
									<span class="card-votes-count">${formatNumber(votes)}</span>
								</div>
							</div>
							<div class="card-progress-bar-wrap">
								<div class="card-progress-fill" style="width:${pct}%;"></div>
							</div>
						</div>
					`;
				} else {
					// Update dynamic fields in-place so non-voted cards never flicker or re-animate
					if (card.dataset.accent !== accent.border) {
						card.dataset.accent = accent.border;
						card.style.setProperty('--card-accent', accent.border);
						card.style.setProperty('--card-accent-glow', accent.glow);
					}
					const badgeEl = card.querySelector('.badge-number');
					if (badgeEl && badgeEl.textContent !== candidateNumLabel) badgeEl.textContent = candidateNumLabel;
					const winSlot = card.querySelector('.card-win-slot');
					if (winSlot) {
						const oldChip = winSlot.querySelector('.card-win-chip');
						if ((opt.win || 0) > 0) {
							const winText = `🏆 ${opt.win}W`;
							if (oldChip) {
								if (oldChip.textContent !== winText) oldChip.textContent = winText;
							} else {
								winSlot.innerHTML = winChipHtml;
							}
						} else if (oldChip) {
							oldChip.remove();
						}
					}
					const giftImgEl = card.querySelector('.card-gift-icon-img');
					const newGiftPath = getGiftIconPath(giftName);
					if (giftImgEl && giftImgEl.getAttribute('data-gift-name') !== giftName) {
						giftImgEl.setAttribute('data-gift-name', giftName);
						giftImgEl.onerror = function() { this.onerror = null; this.src = getGiftFallbackPath(giftName); };
						giftImgEl.src = newGiftPath;
						giftImgEl.alt = giftName;
					}
					const imgEl = card.querySelector('.card-spin-disc img');
					if (imgEl && imgEl.getAttribute('src') !== imgSrc) {
						imgEl.setAttribute('src', imgSrc);
					}
					if (imgEl && imgEl.alt !== (opt.name || '')) imgEl.alt = opt.name || '';
					const nameEl = card.querySelector('.card-option-name');
					if (nameEl && nameEl.textContent !== (opt.name || '')) nameEl.textContent = opt.name || '';
					const votesStr = formatNumber(votes);
					const votesEl = card.querySelector('.card-votes-count');
					if (votesEl && votesEl.textContent !== votesStr) votesEl.textContent = votesStr;
					const pctStr = `${pct}%`;
					const fillEl = card.querySelector('.card-progress-fill');
					if (fillEl && fillEl.style.width !== pctStr) fillEl.style.width = pctStr;
				}

				// Update rank classes only when changed
				const shouldBeRank1 = (rankClass === 'rank-1');
				if (card.classList.contains('rank-1') !== shouldBeRank1) {
					card.classList.toggle('rank-1', shouldBeRank1);
				}

				// Only move DOM node when rank order actually changed (prevents ALL cards from re-triggering CSS animations/blink!)
				const currentChildAtRank = grid.children[rankIdx];
				if (currentChildAtRank !== card) {
					const disc = card.querySelector('.card-spin-disc');
					if (disc && !(disc._flipUntil && disc._flipUntil > Date.now())) {
						disc.classList.remove('vote-flip-once');
					}
					if (!(card._glowGen && card.classList.contains('vote-hit-glow'))) {
						card.classList.remove('vote-hit-glow');
					}
					grid.insertBefore(card, currentChildAtRank || null);
				}

				prevRankByOptionId[idKey] = rankNum;
				prevVotesByOptionId[idKey] = votes;
			});

			// Remove deleted option cards
			Object.keys(existingCards).forEach(k => {
				if (!activeKeys.has(k)) {
					existingCards[k].remove();
					delete prevRankByOptionId[k];
					delete prevVotesByOptionId[k];
				}
			});

			// 3. Play FLIP slide transition for cards that changed grid cell
			const movedCards = [];
			sortedEntries.forEach((entry) => {
				const optId = entry.opt.id !== undefined ? entry.opt.id : entry.origIdx;
				const idKey = String(optId);
				const first = firstRects[idKey];
				const card = grid.querySelector(`.vote-card[data-option-id="${idKey}"]`);
				if (!first || !card) return;
				const last = card.getBoundingClientRect();
				const dx = first.left - last.left;
				const dy = first.top - last.top;
				if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
					card.style.transition = 'none';
					card.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
					movedCards.push(card);
				}
			});

			if (movedCards.length > 0) {
				requestAnimationFrame(() => {
					movedCards.forEach(card => {
						// Force layout read so browser registers starting transform
						void card.offsetWidth;
						card.style.transition = 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1)';
						card.style.transform = 'translate3d(0, 0, 0)';
					});
					setTimeout(() => {
						movedCards.forEach(card => {
							card.style.transition = '';
							card.style.transform = '';
						});
					}, 590);
				});
			}

			fitCandidateNamesToCards();
			requestAnimationFrame(fitCandidateNamesToCards);
		}

		/* =======================================================
		   LIVE TOAST & NOTIFICATION HELPERS
		   ======================================================== */
		function buildMonogramAvatarSvg(nickname, seedType = 'join') {
			const clean = String(nickname || 'U').trim();
			const initial = escapeHtml((clean.charAt(0) || 'U').toUpperCase());
			const palette = {
				join: ['#0284c7', '#22d3ee'],
				gift: ['#9333ea', '#f43f5e'],
				like: ['#e11d48', '#fb7185'],
				social: ['#059669', '#10b981'],
				system: ['#4f46e5', '#7c3aed']
			}[seedType] || ['#334155', '#64748b'];
			return 'data:image/svg+xml;utf8,' + encodeURIComponent(
				`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${palette[0]}"/><stop offset="100%" stop-color="${palette[1]}"/></linearGradient></defs><rect width="100" height="100" fill="url(#g)"/><text x="50" y="63" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-weight="900" font-size="46">${initial}</text></svg>`
			);
		}

		function getEventProfilePic(data) {
			if (!data) return '';
			return data.profilePic || data.profilePictureUrl || data.userAvatar || data.avatarUrl || data.avatar || '';
		}

		function showLiveToast(nickname, profilePic, actionDesc, type = 'system') {
			const isGiftType = (type === 'gift');
			const isViewerEvent = (type === 'join' || type === 'like' || type === 'social');
			if (isViewerEvent && voteConfig.showJoinNotif === false) return;
			if (isGiftType && voteConfig.showGiftNotif === false) return;

			const container = document.getElementById('liveToastsContainer');
			if (!container) return;
			container.style.display = 'flex';

			const fallbackAvatar = buildMonogramAvatarSvg(nickname, type);
			const safePic = profilePic || fallbackAvatar;

			const metaMap = {
				join: { cls: 'toast-join', badge: '👋', tag: 'BARU GABUNG' },
				gift: { cls: 'toast-gift', badge: '🎁', tag: 'KIRIM GIFT' },
				like: { cls: 'toast-like', badge: '❤️', tag: 'TAP LIKE' },
				social: { cls: 'toast-social', badge: '⭐', tag: 'INTERAKSI' },
				system: { cls: 'toast-system', badge: '⚙️', tag: 'SISTEM' }
			};
			const meta = metaMap[type] || metaMap.system;

			const toast = document.createElement('div');
			toast.className = `live-toast-item ${meta.cls}`;
			toast.innerHTML = `
				<div class="toast-avatar-wrap">
					<img src="${safePic}" class="toast-avatar" alt="${escapeHtml(nickname || 'User')}">
					<span class="toast-avatar-badge">${meta.badge}</span>
				</div>
				<div class="toast-info">
					<div class="toast-header-row">
						<span class="toast-username">${escapeHtml(nickname || 'Penonton')}</span>
						<span class="toast-tag-pill">${meta.tag}</span>
					</div>
					<span class="toast-desc">${escapeHtml(actionDesc || '')}</span>
				</div>
			`;

			const imgEl = toast.querySelector('.toast-avatar');
			if (imgEl) {
				imgEl.onerror = function() {
					this.onerror = null;
					this.src = fallbackAvatar;
				};
			}

			container.appendChild(toast);
			if (container.children.length > 4) {
				container.removeChild(container.firstChild);
			}

			setTimeout(() => {
				toast.style.opacity = '0';
				toast.style.transform = 'translateY(-8px) scale(0.88)';
				toast.style.transition = 'all 0.28s ease';
				setTimeout(() => { toast.remove(); }, 300);
			}, 3600);
		}

		let giftBannerHideTimer = null;

		function showGiftCelebrationBanner(nickname, profilePic, giftName, totalDiamonds, repeatCount, targetLabel) {
			if (voteConfig.showGiftNotif === false) return;
			const banner = document.getElementById('giftCelebrationBanner');
			if (!banner) return;

			const fallbackAvatar = buildMonogramAvatarSvg(nickname, 'gift');
			const safePic = profilePic || fallbackAvatar;

			const avatarEl = document.getElementById('giftBannerAvatar');
			if (avatarEl) {
				avatarEl.onerror = function() {
					this.onerror = null;
					this.src = fallbackAvatar;
				};
				avatarEl.src = safePic;
			}

			const titleEl = document.getElementById('giftBannerTitle');
			if (titleEl) titleEl.textContent = '✨ GIFT SPESIAL!';

			const senderEl = document.getElementById('giftBannerSender');
			if (senderEl) senderEl.textContent = nickname || 'Donatur';

			const descEl = document.getElementById('giftBannerDesc');
			if (descEl) descEl.textContent = `Kirim ${giftName || 'Gift'} ×${repeatCount || 1} (${formatNumber(totalDiamonds || 1)} 💎)`;

			const targetEl = document.getElementById('giftBannerTarget');
			if (targetEl) {
				targetEl.textContent = targetLabel || '';
				targetEl.style.display = targetLabel ? 'block' : 'none';
			}

			const giftImgEl = document.getElementById('giftBannerGiftImg');
			if (giftImgEl) {
				giftImgEl.onerror = function() {
					this.onerror = null;
					this.src = getGiftFallbackPath(giftName);
				};
				giftImgEl.src = getGiftIconPath(giftName);
			}

			if (giftBannerHideTimer) {
				clearTimeout(giftBannerHideTimer);
				giftBannerHideTimer = null;
			}

			banner.classList.add('show');
			giftBannerHideTimer = setTimeout(() => {
				banner.classList.remove('show');
				giftBannerHideTimer = null;
			}, 3400);
		}

		/* =======================================================
		   3-STAGE FIREWORK ROCKET -> BURST BUBBLES -> FLY INTO CANDIDATE
		   ======================================================== */
		const giftFireworkState = {
			particles: [],
			emitters: [],
			rockets: [],
			shockwaves: [],
			bubbles: [],
			heroPopups: [],
			rafId: null,
			lastTs: 0
		};
		const GIFT_FIREWORK_COLORS = ['#facc15', '#f43f5e', '#38bdf8', '#a855f7', '#4ade80', '#fb923c', '#ffffff'];

		function resizeGiftFireworkCanvas() {
			const canvas = document.getElementById('giftFireworkCanvas');
			const stage = document.getElementById('giftFireworkStage');
			if (!canvas || !stage) return null;
			const rect = stage.getBoundingClientRect();
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			const w = Math.max(1, Math.floor(rect.width));
			const h = Math.max(1, Math.floor(rect.height));
			if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
				canvas.width = Math.floor(w * dpr);
				canvas.height = Math.floor(h * dpr);
			}
			const ctx = canvas.getContext('2d');
			if (ctx) {
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			}
			return { canvas, ctx, width: w, height: h, rect };
		}

		function spawnFireworkBurstAt(x, y, count = 34) {
			const baseHueColor = GIFT_FIREWORK_COLORS[Math.floor(Math.random() * GIFT_FIREWORK_COLORS.length)];
			for (let i = 0; i < count; i++) {
				const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
				const speed = 1.8 + Math.random() * 4.8;
				const color = Math.random() < 0.45
					? baseHueColor
					: GIFT_FIREWORK_COLORS[Math.floor(Math.random() * GIFT_FIREWORK_COLORS.length)];
				giftFireworkState.particles.push({
					x,
					y,
					prevX: x,
					prevY: y,
					vx: Math.cos(angle) * speed,
					vy: Math.sin(angle) * speed - 0.6,
					alpha: 1,
					decay: 0.015 + Math.random() * 0.014,
					size: 1.9 + Math.random() * 2.5,
					color,
					twinkle: Math.random() * Math.PI * 2
				});
			}
		}

		function spawnGiftBubbleExplosion(rocket, width, height) {
			const layer = document.getElementById('giftFloatingAvatarsLayer');
			const burstX = rocket.targetX;
			const burstY = rocket.targetY;
			const safePic = rocket.profilePic || buildMonogramAvatarSvg(rocket.nickname, 'gift');
			const fallbackPic = buildMonogramAvatarSvg(rocket.nickname, 'gift');

			// Remove rising rocket avatar right as firework bursts
			if (rocket.rocketEl && rocket.rocketEl.parentNode) {
				rocket.rocketEl.remove();
				rocket.rocketEl = null;
			}

			// Expanding shockwave ring + additive firework sparks
			giftFireworkState.shockwaves.push({
				x: burstX,
				y: burstY,
				radius: 12,
				maxRadius: 112 + Math.min(48, (rocket.totalDiamonds || 1) * 1.4),
				alpha: 0.96,
				color: rocket.accentColor || '#facc15'
			});
			spawnFireworkBurstAt(burstX, burstY, 48);

			if (!layer) return;

			// Cap concurrent DOM overlays so WebView stays smooth
			while (layer.children.length > 48) {
				layer.removeChild(layer.firstChild);
			}

			const now = performance.now();
			const orbitCount = 5; // Exact 5 smaller sender profile photos orbiting the big center photo
			const orbitRadius = Math.min(68, Math.max(54, width * 0.175));
			const orbitStartAngle = -Math.PI / 2;
			const orbitTurns = Math.max(0.5, Math.min(5, parseFloat(voteConfig.giftOrbitTurns) || 1));
			const orbitDurationMs = Math.max(600, Math.min(4000, Math.round((parseFloat(voteConfig.giftOrbitDuration) || 1.5) * 1000)));
			const holdEndAt = now + orbitDurationMs;
			const flyEndAt = holdEndAt + 600;

			// Stage 2 -> Stage 3: 5 Orbiting Mini Sender Profile Photos -> curved swoop into target card
			for (let i = 0; i < orbitCount; i++) {
				const baseAngle = orbitStartAngle + (Math.PI * 2 * i) / orbitCount;

				const el = document.createElement('div');
				el.className = 'gift-burst-bubble is-avatar is-orbit';
				el.style.width = '28px';
				el.style.height = '28px';

				const img = document.createElement('img');
				img.src = safePic;
				img.alt = '';
				img.onerror = function() {
					this.onerror = null;
					this.src = fallbackPic;
				};
				el.appendChild(img);
				layer.appendChild(el);

				giftFireworkState.bubbles.push({
					el,
					startX: burstX,
					startY: burstY,
					orbitBaseAngle: baseAngle,
					orbitRadius,
					orbitSpinSpeed: Math.PI * 2 * orbitTurns, // Exact configured number of full orbit revolutions
					spawnAt: now,
					hoverEndAt: holdEndAt,
					flyEndAt: flyEndAt + i * 35,
					targetOptionId: rocket.targetOptionId,
					isLandingCarrier: (i === 0),
					nickname: rocket.nickname,
					profilePic: safePic,
					addVotes: rocket.addVotes,
					ctrlOffsetX: (Math.cos(baseAngle) * 58),
					ctrlOffsetY: -36 + (Math.sin(baseAngle) * 28),
					landed: false
				});
			}

			// Stage 2 -> Stage 3: Enlarged Hero Center Sender Profile Photo
			const heroEl = document.createElement('div');
			heroEl.className = 'gift-hero-pop';
			const bonusText = rocket.targetOptionId !== null && rocket.targetOptionId !== undefined
				? `+${formatNumber(rocket.addVotes || 0)} VOTE`
				: 'Ketik angka dulu!';
			heroEl.innerHTML = `
				<div class="gift-hero-ring">
					<img src="${safePic}" alt="${escapeHtml(rocket.nickname)}" onerror="this.onerror=null;this.src='${fallbackPic}'">
				</div>
				<div class="gift-hero-label">${escapeHtml(rocket.nickname || 'Donatur')}</div>
				<div class="gift-hero-bonus">${escapeHtml(bonusText)}</div>
			`;
			layer.appendChild(heroEl);

			giftFireworkState.heroPopups.push({
				el: heroEl,
				startX: burstX,
				startY: burstY,
				spawnAt: now,
				holdEndAt: holdEndAt + 40,
				endAt: flyEndAt + 80,
				targetOptionId: rocket.targetOptionId,
				nickname: rocket.nickname,
				profilePic: safePic,
				addVotes: rocket.addVotes,
				landed: false
			});
		}

		function getTargetCardCenterInStage(optionId, stageRect) {
			if (optionId === null || optionId === undefined) return null;
			const grid = document.getElementById('arenaGridLayout');
			const card = grid ? grid.querySelector(`.vote-card[data-option-id="${optionId}"]`) : null;
			if (!card) return null;
			const r = card.getBoundingClientRect();
			return {
				x: r.left + r.width / 2 - stageRect.left,
				y: r.top + r.height / 2 - stageRect.top
			};
		}

		function ensureGiftFireworkLoop() {
			if (giftFireworkState.rafId !== null) return;
			giftFireworkState.lastTs = performance.now();

			const step = (now) => {
				const dtFactor = Math.min(2, Math.max(0.5, (now - giftFireworkState.lastTs) / 16.67));
				giftFireworkState.lastTs = now;

				const canvasInfo = resizeGiftFireworkCanvas();
				if (!canvasInfo || !canvasInfo.ctx) {
					giftFireworkState.rafId = null;
					return;
				}
				const { ctx, width, height, rect: stageRect } = canvasInfo;
				ctx.clearRect(0, 0, width, height);

				// Stage 1: Ascending firework comet + rising sender mini avatar
				for (let i = giftFireworkState.rockets.length - 1; i >= 0; i--) {
					const rk = giftFireworkState.rockets[i];
					const t = Math.min(1, Math.max(0, (now - rk.startAt) / rk.duration));
					const easeOut = 1 - Math.pow(1 - t, 2.35);
					const x = rk.startX + (rk.targetX - rk.startX) * easeOut + Math.sin(t * Math.PI * 2.5) * rk.wobble;
					const y = rk.startY + (rk.targetY - rk.startY) * easeOut;

					if (rk.rocketEl) {
						const rScale = 0.72 + t * 0.65;
						rk.rocketEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${rScale.toFixed(2)})`;
					}

					// Sparkling firework comet tail
					if (Math.random() < 0.95) {
						giftFireworkState.particles.push({
							x,
							y,
							prevX: rk.lastX,
							prevY: rk.lastY,
							vx: (Math.random() - 0.5) * 1.9,
							vy: 1.5 + Math.random() * 2.6,
							alpha: 0.95,
							decay: 0.052,
							size: 2.2 + Math.random() * 1.8,
							color: rk.accentColor || '#facc15',
							twinkle: Math.random() * Math.PI * 2
						});
					}

					// Glowing streak
					ctx.save();
					ctx.globalCompositeOperation = 'lighter';
					ctx.strokeStyle = rk.accentColor || '#facc15';
					ctx.lineWidth = 4.5;
					ctx.lineCap = 'round';
					ctx.beginPath();
					ctx.moveTo(rk.lastX, rk.lastY);
					ctx.lineTo(x, y);
					ctx.stroke();

					ctx.fillStyle = '#ffffff';
					ctx.beginPath();
					ctx.arc(x, y, 5, 0, Math.PI * 2);
					ctx.fill();
					ctx.restore();

					rk.lastX = x;
					rk.lastY = y;

					if (t >= 1) {
						giftFireworkState.rockets.splice(i, 1);
						spawnGiftBubbleExplosion(rk, width, height);
					}
				}

				// Expanding shockwave rings
				for (let i = giftFireworkState.shockwaves.length - 1; i >= 0; i--) {
					const sw = giftFireworkState.shockwaves[i];
					sw.radius += (sw.maxRadius - sw.radius) * 0.14 * dtFactor;
					sw.alpha -= 0.038 * dtFactor;
					if (sw.alpha <= 0.02) {
						giftFireworkState.shockwaves.splice(i, 1);
						continue;
					}
					ctx.save();
					ctx.globalCompositeOperation = 'lighter';
					ctx.strokeStyle = sw.color || '#facc15';
					ctx.globalAlpha = Math.max(0, sw.alpha);
					ctx.lineWidth = 3;
					ctx.beginPath();
					ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
					ctx.stroke();
					ctx.restore();
				}

				// Stage 2 & 3: 5 Mini Sender Avatars orbiting the big center photo -> curved swoop into target card
				for (let i = giftFireworkState.bubbles.length - 1; i >= 0; i--) {
					const b = giftFireworkState.bubbles[i];
					if (now <= b.hoverEndAt) {
						const p = Math.min(1, Math.max(0, (now - b.spawnAt) / Math.max(1, b.hoverEndAt - b.spawnAt)));
						const popEase = 1 - Math.pow(1 - Math.min(1, p * 2.5), 3);
						const currentAngle = b.orbitBaseAngle + p * b.orbitSpinSpeed;
						const currentRadius = b.orbitRadius * popEase;
						const cx = b.startX + Math.cos(currentAngle) * currentRadius;
						const cy = b.startY + Math.sin(currentAngle) * currentRadius * 0.96;
						const scale = 0.25 + popEase * 0.85;
						b.lastOrbitX = cx;
						b.lastOrbitY = cy;
						b.el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(2)})`;
						b.el.style.opacity = '1';
					} else if (now <= b.flyEndAt) {
						const f = Math.min(1, Math.max(0, (now - b.hoverEndAt) / Math.max(1, b.flyEndAt - b.hoverEndAt)));
						const easeInOut = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
						const sx = b.lastOrbitX !== undefined ? b.lastOrbitX : b.startX;
						const sy = b.lastOrbitY !== undefined ? b.lastOrbitY : b.startY;
						const target = getTargetCardCenterInStage(b.targetOptionId, stageRect);
						if (target) {
							const ctrlX = (sx + target.x) * 0.5 + b.ctrlOffsetX;
							const ctrlY = Math.min(sy, target.y) + b.ctrlOffsetY;
							const inv = 1 - easeInOut;
							const cx = inv * inv * sx + 2 * inv * easeInOut * ctrlX + easeInOut * easeInOut * target.x;
							const cy = inv * inv * sy + 2 * inv * easeInOut * ctrlY + easeInOut * easeInOut * target.y;
							const scale = 1.05 - easeInOut * 0.55;
							b.el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(2)})`;
							b.el.style.opacity = String(1 - Math.max(0, (f - 0.8) / 0.2));
						} else {
							const cx = sx + b.ctrlOffsetX * 0.45 * f;
							const cy = sy - 75 * easeInOut;
							const scale = 1.0 - easeInOut * 0.45;
							b.el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(2)})`;
							b.el.style.opacity = String(1 - easeInOut);
						}
					} else {
						if (!b.landed && b.isLandingCarrier && b.targetOptionId !== null && b.targetOptionId !== undefined) {
							b.landed = true;
							appendRecentGifterToCard(b.targetOptionId, b.nickname, b.profilePic, b.addVotes);
						}
						if (b.el && b.el.parentNode) b.el.remove();
						giftFireworkState.bubbles.splice(i, 1);
					}
				}

				// Hero enlarged center avatar -> swoops into target candidate card
				for (let i = giftFireworkState.heroPopups.length - 1; i >= 0; i--) {
					const h = giftFireworkState.heroPopups[i];
					if (now <= h.holdEndAt) {
						const p = Math.min(1, Math.max(0, (now - h.spawnAt) / 300));
						const bounce = p < 1 ? (0.35 + Math.sin(p * Math.PI * 0.65) * 0.88) : 1.08;
						h.el.style.transform = `translate3d(${h.startX.toFixed(1)}px, ${h.startY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${bounce.toFixed(2)})`;
						h.el.style.opacity = '1';
					} else if (now <= h.endAt) {
						const f = Math.min(1, Math.max(0, (now - h.holdEndAt) / Math.max(1, h.endAt - h.holdEndAt)));
						const ease = f * f;
						const target = getTargetCardCenterInStage(h.targetOptionId, stageRect);
						if (target) {
							const cx = h.startX + (target.x - h.startX) * ease;
							const cy = h.startY + (target.y - h.startY) * ease - Math.sin(f * Math.PI) * 34;
							const scale = 1.08 - ease * 0.78;
							h.el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(2)})`;
							h.el.style.opacity = String(1 - Math.max(0, (f - 0.7) / 0.3));
						} else {
							const cy = h.startY - 72 * ease;
							h.el.style.transform = `translate3d(${h.startX.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${(1.08 - ease * 0.4).toFixed(2)})`;
							h.el.style.opacity = String(1 - ease);
						}
					} else {
						if (h.el && h.el.parentNode) h.el.remove();
						giftFireworkState.heroPopups.splice(i, 1);
					}
				}

				// Update & render additive firework sparks
				ctx.save();
				ctx.globalCompositeOperation = 'lighter';
				for (let i = giftFireworkState.particles.length - 1; i >= 0; i--) {
					const p = giftFireworkState.particles[i];
					p.prevX = p.x;
					p.prevY = p.y;
					p.x += p.vx * dtFactor;
					p.y += p.vy * dtFactor;
					p.vx *= Math.pow(0.962, dtFactor);
					p.vy = p.vy * Math.pow(0.962, dtFactor) + 0.055 * dtFactor;
					p.alpha -= p.decay * dtFactor;
					p.twinkle += 0.35 * dtFactor;

					if (p.alpha <= 0.02) {
						giftFireworkState.particles.splice(i, 1);
						continue;
					}

					const sparkleAlpha = p.alpha * (0.72 + 0.28 * Math.sin(p.twinkle));
					ctx.strokeStyle = p.color;
					ctx.globalAlpha = Math.max(0, Math.min(1, sparkleAlpha));
					ctx.lineWidth = p.size * 0.9;
					ctx.lineCap = 'round';
					ctx.beginPath();
					ctx.moveTo(p.prevX, p.prevY);
					ctx.lineTo(p.x, p.y);
					ctx.stroke();

					ctx.fillStyle = '#ffffff';
					ctx.globalAlpha = Math.max(0, Math.min(1, sparkleAlpha * 0.9));
					ctx.beginPath();
					ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
					ctx.fill();
				}
				ctx.restore();

				const hasActive = giftFireworkState.particles.length > 0
					|| giftFireworkState.rockets.length > 0
					|| giftFireworkState.shockwaves.length > 0
					|| giftFireworkState.bubbles.length > 0
					|| giftFireworkState.heroPopups.length > 0;

				if (hasActive) {
					giftFireworkState.rafId = requestAnimationFrame(step);
				} else {
					ctx.clearRect(0, 0, width, height);
					giftFireworkState.rafId = null;
				}
			};

			giftFireworkState.rafId = requestAnimationFrame(step);
		}

		function spawnGiftSquareFirework(nickname, profilePic, giftName, totalDiamonds, targetOptionId = null, addVotes = 0) {
			if (voteConfig.showGiftAnim === false) {
				if (targetOptionId !== null && targetOptionId !== undefined) {
					appendRecentGifterToCard(targetOptionId, nickname, profilePic, addVotes);
				}
				return;
			}
			const canvasInfo = resizeGiftFireworkCanvas();
			if (!canvasInfo) return;
			const { width, height } = canvasInfo;

			const startX = width * 0.5;
			const startY = height - 20;
			const targetX = width * 0.5;
			const targetY = height * 0.5;
			const accentColor = GIFT_FIREWORK_COLORS[Math.floor(Math.random() * 5)];
			const safePic = profilePic || buildMonogramAvatarSvg(nickname, 'gift');
			const fallbackPic = buildMonogramAvatarSvg(nickname, 'gift');

			let rocketEl = null;
			const layer = document.getElementById('giftFloatingAvatarsLayer');
			if (layer) {
				rocketEl = document.createElement('div');
				rocketEl.className = 'gift-rocket-avatar';
				rocketEl.innerHTML = `<img src="${safePic}" alt="" onerror="this.onerror=null;this.src='${fallbackPic}'">`;
				rocketEl.style.transform = `translate3d(${startX.toFixed(1)}px, ${startY.toFixed(1)}px, 0) translate(-50%, -50%) scale(0.75)`;
				layer.appendChild(rocketEl);
			}

			giftFireworkState.rockets.push({
				startX,
				startY,
				lastX: startX,
				lastY: startY,
				targetX,
				targetY,
				startAt: performance.now(),
				duration: 520,
				wobble: (Math.random() - 0.5) * 18,
				accentColor,
				rocketEl,
				nickname,
				profilePic: safePic,
				giftName,
				totalDiamonds: totalDiamonds || 1,
				targetOptionId,
				addVotes: addVotes || 0
			});
			ensureGiftFireworkLoop();
		}

		/* =======================================================
		   VOTE, GIFT & EVENT PARSING LOGIC
		   ======================================================== */
		function getUserVoteKey(userId) {
			return String(userId || '').trim().toLowerCase();
		}

		function findOptionFromSavedChoice(savedChoice) {
			if (!savedChoice || !Array.isArray(voteConfig.options)) return null;
			const byId = voteConfig.options.find(o => o.id === savedChoice.optionId);
			if (byId) return byId;
			if (savedChoice.optionName) {
				const byName = voteConfig.options.find(o => o.name === savedChoice.optionName);
				if (byName) return byName;
			}
			return null;
		}

		function syncLeaderboardVotedOption(userId, optionName) {
			if (!userId || !optionName) return;
			const voteKey = getUserVoteKey(userId);
			if (voteConfig.gifters) {
				Object.keys(voteConfig.gifters).forEach(k => {
					if (getUserVoteKey(k) === voteKey) {
						voteConfig.gifters[k].votedOption = optionName;
					}
				});
			}
			if (voteConfig.likers) {
				Object.keys(voteConfig.likers).forEach(k => {
					if (getUserVoteKey(k) === voteKey) {
						voteConfig.likers[k].votedOption = optionName;
					}
				});
			}
		}

		/**
		 * Locks the user's FIRST comment vote choice for this session.
		 * Later comments from the same user will NOT overwrite their locked gift target.
		 */
		function recordUserFirstCommentVote(userId, opt) {
			if (!userId || !opt) return null;
			const voteKey = getUserVoteKey(userId);
			if (!voteKey) return null;
			if (!voteConfig.userVotes) voteConfig.userVotes = {};

			const existing = findUserVotedOption(voteKey);
			if (existing) {
				// Already locked to their first comment vote — keep it unchanged
				syncLeaderboardVotedOption(voteKey, existing.name);
				return existing;
			}

			voteConfig.userVotes[voteKey] = {
				optionId: opt.id,
				optionName: opt.name,
				lockedAt: Date.now(),
				source: 'comment'
			};
			syncLeaderboardVotedOption(voteKey, opt.name);
			return opt;
		}

		function findUserVotedOption(userId) {
			const voteKey = getUserVoteKey(userId);
			if (!voteKey || !Array.isArray(voteConfig.options)) return null;

			if (voteConfig.userVotes) {
				// Check normalized key first, then fallback to any legacy mixed-case key
				const direct = findOptionFromSavedChoice(voteConfig.userVotes[voteKey]);
				if (direct) return direct;
				for (const rawKey of Object.keys(voteConfig.userVotes)) {
					if (getUserVoteKey(rawKey) === voteKey) {
						const legacyOpt = findOptionFromSavedChoice(voteConfig.userVotes[rawKey]);
						if (legacyOpt) return legacyOpt;
					}
				}
			}
			if (voteConfig.sessionVotedUsers) {
				const sessionChoice = voteConfig.sessionVotedUsers[voteKey] || voteConfig.sessionVotedUsers[userId];
				if (sessionChoice) {
					const bySession = voteConfig.options.find(o => o.name === sessionChoice);
					if (bySession) return bySession;
				}
			}
			return null;
		}

		function handleChatVote(data) {
			if (!data || !data.comment) return;
			const comment = data.comment.trim().toLowerCase();
			const userId = data.uniqueId || data.userId || data.nickname;
			const voteKey = getUserVoteKey(userId);
			const nickname = data.nickname || userId || 'Penonton';

			if (voteConfig.chatVoteMode === 'single') {
				if (!voteConfig.sessionVotedUsers) voteConfig.sessionVotedUsers = {};
				if (voteKey && voteConfig.sessionVotedUsers[voteKey]) {
					return;
				}
			}

			const matchedOption = voteConfig.options.find(opt => {
				const cmd = String(opt.command).trim().toLowerCase();
				return comment === cmd || comment === `#${cmd}` || comment === `no ${cmd}` || comment === `nomor ${cmd}`;
			});

			if (matchedOption) {
				matchedOption.votes = (matchedOption.votes || 0) + 1;

				if (voteConfig.chatVoteMode === 'single' && voteKey) {
					voteConfig.sessionVotedUsers[voteKey] = matchedOption.name;
				}

				if (voteKey) {
					// Lock gift target strictly to the user's FIRST comment vote
					const lockedOption = recordUserFirstCommentVote(voteKey, matchedOption) || matchedOption;

					// Release any held gift votes into the user's locked first comment vote
					if (voteConfig.pendingGiftVotes) {
						let pendingKey = voteConfig.pendingGiftVotes[voteKey] ? voteKey : null;
						if (!pendingKey) {
							pendingKey = Object.keys(voteConfig.pendingGiftVotes).find(k => getUserVoteKey(k) === voteKey) || null;
						}
						if (pendingKey && voteConfig.pendingGiftVotes[pendingKey]) {
							const pending = voteConfig.pendingGiftVotes[pendingKey];
							const pendingDiamonds = pending.totalDiamonds || pending.repeatCount || 0;
							if (pendingDiamonds > 0) {
								const multiplier = parseInt(lockedOption.multiplier, 10) || parseInt(voteConfig.giftVoteMultiplier, 10) || 10;
								const releasedVotes = pendingDiamonds * multiplier;
								lockedOption.votes = (lockedOption.votes || 0) + releasedVotes;
								syncLeaderboardVotedOption(voteKey, lockedOption.name);
								const pendingPic = pending.profilePic || getEventProfilePic(data);
								showLiveToast(pending.nickname || nickname, pendingPic, `Gift tertahan ${pending.giftNames || 'Gift'} (${pendingDiamonds} Koin ×${multiplier} = +${formatNumber(releasedVotes)} vote) → ${lockedOption.name}`, 'gift');
								speakTts(`${nickname} memilih ${lockedOption.name}, gift tertahan masuk ${releasedVotes} suara!`);
								spawnGiftSquareFirework(pending.nickname || nickname, pendingPic, pending.giftNames || 'Gift', pendingDiamonds, lockedOption.id, releasedVotes);
							}
							delete voteConfig.pendingGiftVotes[pendingKey];
						}
					}
				}

				saveConfig();
				renderArena();
				triggerCardVoteFlip(matchedOption.id);
				renderLeaderboards();
			}
		}

		function handleGiftEvent(data) {
			if (!data) return;
			const rawGiftName = data.giftName || 'Gift';
			const rawCoins = Number(data.diamondCount ?? data.coinCount ?? data.coins ?? 1);
			const coinValue = (!isNaN(rawCoins) && rawCoins > 0) ? Math.floor(rawCoins) : 1;
			const repeatCount = Math.max(1, parseInt(data.repeatCount ?? data.count ?? 1, 10) || 1);
			const totalDiamonds = coinValue * repeatCount;
			const avatarUrl = getEventProfilePic(data);

			const userId = data.uniqueId || data.userId || data.nickname;
			const voteKey = getUserVoteKey(userId);
			const nickname = data.nickname || userId || 'Donatur';

			// ALWAYS route gift votes strictly to the user's FIRST comment vote (Mode Koin: koin × 10 vote).
			// If they haven't commented a candidate number yet, hold the gift votes until they do.
			const matchedOption = voteKey ? findUserVotedOption(voteKey) : null;

			let associatedOption = '-';
			let addVotes = 0;
			if (matchedOption) {
				const multiplier = parseInt(matchedOption.multiplier, 10) || parseInt(voteConfig.giftVoteMultiplier, 10) || 10;
				addVotes = totalDiamonds * multiplier;
				matchedOption.votes = (matchedOption.votes || 0) + addVotes;
				associatedOption = matchedOption.name;
				speakTts(`${nickname} kirim ${rawGiftName} ${totalDiamonds} koin, ${matchedOption.name} dapat ${addVotes} suara!`);
			} else {
				if (voteKey) {
					if (!voteConfig.pendingGiftVotes) voteConfig.pendingGiftVotes = {};
					const existing = voteConfig.pendingGiftVotes[voteKey];
					voteConfig.pendingGiftVotes[voteKey] = {
						repeatCount: (existing ? existing.repeatCount : 0) + repeatCount,
						totalDiamonds: (existing ? (existing.totalDiamonds || 0) : 0) + totalDiamonds,
						giftNames: existing && !existing.giftNames.includes(rawGiftName)
							? `${existing.giftNames}, ${rawGiftName}`
							: rawGiftName,
						nickname,
						profilePic: avatarUrl || (existing ? existing.profilePic : '')
					};
				}
				speakTts(`${nickname} kirim ${rawGiftName}, suara ditahan! Ketik angka pilihan di komentar dulu ya.`);
			}

			if (userId) {
				if (!voteConfig.gifters) voteConfig.gifters = {};
				const gifterKey = Object.keys(voteConfig.gifters).find(k => getUserVoteKey(k) === voteKey) || userId;
				if (!voteConfig.gifters[gifterKey]) {
					voteConfig.gifters[gifterKey] = {
						name: nickname,
						uniqueId: data.uniqueId || userId,
						profilePic: avatarUrl || '',
						diamonds: 0,
						votedOption: associatedOption
					};
				}
				voteConfig.gifters[gifterKey].diamonds += totalDiamonds;
				if (associatedOption !== '-') {
					voteConfig.gifters[gifterKey].votedOption = associatedOption;
				}
				if (avatarUrl) voteConfig.gifters[gifterKey].profilePic = avatarUrl;
				saveConfig();
				renderLeaderboards();
			}

			const toastTarget = associatedOption !== '-'
				? `${associatedOption} (+${formatNumber(addVotes)} suara)`
				: 'Ditahan — komentar angka vote dulu!';
			const bannerTarget = associatedOption !== '-'
				? `🎯 Dukung ${associatedOption} • +${formatNumber(addVotes)} suara`
				: '💬 Suara ditahan — ketik angka kandidat di komentar';

			const targetOptId = matchedOption ? matchedOption.id : null;
			showLiveToast(nickname, avatarUrl, `Kirim ${rawGiftName} ×${repeatCount} (${totalDiamonds} Koin) • ${toastTarget}`, 'gift');
			showGiftCelebrationBanner(nickname, avatarUrl, rawGiftName, totalDiamonds, repeatCount, bannerTarget);

			renderArena();
			spawnGiftSquareFirework(nickname, avatarUrl, rawGiftName, totalDiamonds, targetOptId, addVotes);
		}

		let totalLikesCount = 0;
		function handleLikeEvent(data) {
			if (!data) return;
			const userId = data.uniqueId || data.userId || data.nickname;
			const nickname = data.nickname || userId || 'Viewer';
			const likeCount = data.likeCount || data.count || 1;
			const avatarUrl = getEventProfilePic(data);

			totalLikesCount += likeCount;
			const likesEl = document.getElementById('liveLikesLabel');
			if (likesEl) likesEl.textContent = `❤️ ${formatNumber(totalLikesCount)} Likes`;

			if (likeCount >= 20) {
				showLiveToast(nickname, avatarUrl, `Mengirim ${formatNumber(likeCount)} Likes!`, 'like');
			}

			if (userId) {
				if (!voteConfig.likers) voteConfig.likers = {};
				const knownChoice = findUserVotedOption(userId)?.name || '-';
				if (!voteConfig.likers[userId]) {
					voteConfig.likers[userId] = {
						name: nickname,
						uniqueId: data.uniqueId || userId,
						profilePic: avatarUrl || '',
						likes: 0,
						votedOption: knownChoice
					};
				} else if ((!voteConfig.likers[userId].votedOption || voteConfig.likers[userId].votedOption === '-') && knownChoice !== '-') {
					voteConfig.likers[userId].votedOption = knownChoice;
				}
				voteConfig.likers[userId].likes += likeCount;
				if (avatarUrl) voteConfig.likers[userId].profilePic = avatarUrl;
				saveConfig();
				renderLeaderboards();
			}
		}

		function updateHostName(name) {
			voteConfig.hostName = name;
			const hostNameEl = document.getElementById('hostNameLabel');
			if (hostNameEl) hostNameEl.textContent = name || "VOTING LIVE";
			saveConfig();
		}

		function updateHostAvatar(url) {
			const resolved = resolveRemoteAsset(url || "/assets/img/bahlil-win.png");
			voteConfig.hostAvatar = resolved;
			const hostAvatarEl = document.getElementById('hostAvatarImg');
			if (hostAvatarEl) hostAvatarEl.src = resolved;
			const drawerPreview = document.getElementById('hostAvatarPreviewDrawer');
			if (drawerPreview) drawerPreview.src = resolved;
			saveConfig();
		}

		async function handleHostAvatarUpload(event) {
			const file = event && event.target && event.target.files ? event.target.files[0] : null;
			if (!file) return;
			const compressedDataUrl = await compressImageFile(file, 320, 0.82);
			if (!compressedDataUrl) {
				showLiveToast('Sistem', '', '⚠️ Gagal membaca file foto dari HP');
				return;
			}
			voteConfig.hostAvatar = compressedDataUrl;
			voteConfig.savedAt = Date.now();
			const hostAvatarEl = document.getElementById('hostAvatarImg');
			if (hostAvatarEl) hostAvatarEl.src = compressedDataUrl;
			const drawerPreview = document.getElementById('hostAvatarPreviewDrawer');
			if (drawerPreview) drawerPreview.src = compressedDataUrl;
			saveConfig();
			updateSavedStatusLabel();
			showLiveToast('Sistem', compressedDataUrl, '✅ Foto host diperbarui!');
		}

		function resetDefaultHostAvatar() {
			const defAvatar = resolveRemoteAsset("/assets/img/bahlil-win.png");
			voteConfig.hostAvatar = defAvatar;
			const hostAvatarEl = document.getElementById('hostAvatarImg');
			if (hostAvatarEl) hostAvatarEl.src = defAvatar;
			const drawerPreview = document.getElementById('hostAvatarPreviewDrawer');
			if (drawerPreview) drawerPreview.src = defAvatar;
			const fileInp = document.getElementById('hostAvatarFileInput');
			if (fileInp) fileInp.value = '';
			saveConfig();
		}

		function handleMemberEvent(data) {
			if (!data) return;
			const nickname = data.nickname || data.uniqueId || 'Penonton Baru';
			showLiveToast(nickname, getEventProfilePic(data), 'Bergabung menonton Live!', 'join');
		}

		function handleSocialEvent(data) {
			if (!data) return;
			const nickname = data.nickname || data.uniqueId || 'Penonton';
			const action = data.actionType === 'share' ? 'Membagikan siaran Live!' : 'Mengikuti (Follow) Host!';
			showLiveToast(nickname, getEventProfilePic(data), action, 'social');
		}

		/* =======================================================
		   LEADERBOARDS & FLOATING BOXES RENDER
		   ======================================================== */
		function openGifterModal() { document.getElementById('gifterModal').classList.add('open'); renderLeaderboards(); }
		function closeGifterModal() { document.getElementById('gifterModal').classList.remove('open'); }
		function openLikerModal() { document.getElementById('likerModal').classList.add('open'); renderLeaderboards(); }
		function closeLikerModal() { document.getElementById('likerModal').classList.remove('open'); }

		function renderLeaderboards() {
			const floatingGifter = document.getElementById('floatingGifterBody');
			floatingGifter.innerHTML = '';
			const giftersArr = Object.values(voteConfig.gifters || {}).sort((a, b) => b.diamonds - a.diamonds).slice(0, 5);

			if (giftersArr.length === 0) {
				floatingGifter.innerHTML = `<div style="text-align:center; color:#888; padding:8px;">Belum ada gifter</div>`;
			} else {
				giftersArr.forEach(g => {
					const row = document.createElement('div');
					row.className = 'floating-item-row';
					row.innerHTML = `
						<span class="floating-item-name" title="${escapeHtml(g.name)}">${escapeHtml(g.name)}</span>
						<span class="floating-item-voted">[${escapeHtml(g.votedOption || '-')}]</span>
						<span class="floating-item-score">${g.diamonds}💎</span>
					`;
					floatingGifter.appendChild(row);
				});
			}

			const floatingLiker = document.getElementById('floatingLikerBody');
			floatingLiker.innerHTML = '';
			const likersArr = Object.values(voteConfig.likers || {}).sort((a, b) => b.likes - a.likes).slice(0, 5);

			if (likersArr.length === 0) {
				floatingLiker.innerHTML = `<div style="text-align:center; color:#888; padding:8px;">Belum ada liker</div>`;
			} else {
				likersArr.forEach(l => {
					const row = document.createElement('div');
					row.className = 'floating-item-row';
					row.innerHTML = `
						<span class="floating-item-name" title="${escapeHtml(l.name)}">${escapeHtml(l.name)}</span>
						<span class="floating-item-voted">[${escapeHtml(l.votedOption || '-')}]</span>
						<span class="floating-item-score" style="color:#f43f5e;">❤️${formatNumber(l.likes)}</span>
					`;
					floatingLiker.appendChild(row);
				});
			}

			const modalGifterList = document.getElementById('gifterModalList');
			modalGifterList.innerHTML = '';
			const giftersTop10 = Object.values(voteConfig.gifters || {}).sort((a, b) => b.diamonds - a.diamonds).slice(0, 10);
			if (giftersTop10.length === 0) {
				modalGifterList.innerHTML = `<div style="text-align:center; color:#888; padding:30px;">Belum ada gifter.</div>`;
			} else {
				giftersTop10.forEach((g, idx) => {
					const safePic = g.profilePic || 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23333%22 width=%22100%22 height=%22100%22/><text x=%2250%22 y=%2255%22 text-anchor=%22middle%22 fill=%22%23fff%22 font-size=%2240%22>👤</text></svg>';
					const row = document.createElement('div');
					row.className = 'modal-row-item';
					row.innerHTML = `
						<div class="modal-rank-badge">${idx + 1}</div>
						<img src="${safePic}" class="modal-avatar-img" alt="">
						<div class="modal-info-col">
							<div class="modal-name-text">${escapeHtml(g.name)} <span style="color:#38bdf8; font-size:10px;">(Vote: ${escapeHtml(g.votedOption || '-')})</span></div>
							<div class="modal-sub-text">@${escapeHtml(g.uniqueId || '')}</div>
						</div>
						<div class="modal-score-text">${g.diamonds} 💎</div>
					`;
					modalGifterList.appendChild(row);
				});
			}

			const modalLikerList = document.getElementById('likerModalList');
			modalLikerList.innerHTML = '';
			const likersTop10 = Object.values(voteConfig.likers || {}).sort((a, b) => b.likes - a.likes).slice(0, 10);
			if (likersTop10.length === 0) {
				modalLikerList.innerHTML = `<div style="text-align:center; color:#888; padding:30px;">Belum ada liker.</div>`;
			} else {
				likersTop10.forEach((l, idx) => {
					const safePic = l.profilePic || 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23333%22 width=%22100%22 height=%22100%22/><text x=%2250%22 y=%2255%22 text-anchor=%22middle%22 fill=%22%23fff%22 font-size=%2240%22>👤</text></svg>';
					const row = document.createElement('div');
					row.className = 'modal-row-item';
					row.innerHTML = `
						<div class="modal-rank-badge">${idx + 1}</div>
						<img src="${safePic}" class="modal-avatar-img" alt="">
						<div class="modal-info-col">
							<div class="modal-name-text">${escapeHtml(l.name)} <span style="color:#38bdf8; font-size:10px;">(Vote: ${escapeHtml(l.votedOption || '-')})</span></div>
							<div class="modal-sub-text">@${escapeHtml(l.uniqueId || '')}</div>
						</div>
						<div class="modal-score-text" style="color:#f43f5e;">❤️ ${formatNumber(l.likes)}</div>
					`;
					modalLikerList.appendChild(row);
				});
			}
		}

		/* =======================================================
		   SETTINGS & DRAWER EDITORS
		   ======================================================== */
		function openSettings() {
			const drawer = document.getElementById('settingsDrawer');
			if (drawer) {
				drawer.classList.add('open');
				syncDrawerWithVisualViewport();
			}
		}
		function closeSettings() {
			const drawer = document.getElementById('settingsDrawer');
			const drawerBody = drawer ? drawer.querySelector('.drawer-body') : null;
			if (drawerBody) drawerBody.classList.remove('keyboard-open');
			if (drawer) {
				drawer.classList.remove('open');
				drawer.style.top = '';
				drawer.style.bottom = '';
				drawer.style.height = '';
			}
		}

		function switchDrawerTab(tabName, evt) {
			const e = evt || window.event;
			document.querySelectorAll('.drawer-tab-btn').forEach(btn => btn.classList.remove('active'));
			document.querySelectorAll('.tab-page').forEach(page => page.style.display = 'none');
			const targetBtn = (e && e.currentTarget) ? e.currentTarget : (window.event ? window.event.currentTarget : null);
			if (targetBtn && targetBtn.classList) {
				targetBtn.classList.add('active');
			}
			const page = document.getElementById(`tabContent-${tabName}`);
			if (page) page.style.display = 'block';
		}

		function renderEditorList() {
			const container = document.getElementById('optionsEditorList');
			container.innerHTML = '';

			voteConfig.options.forEach((opt, idx) => {
				const currentImg = String(opt.image || '');
				const matchedAsset = PARTAI_ASSET_PRESETS.find(p => p.path === currentImg);
				const assetOptionsHtml = [
					`<option value="" ${!matchedAsset ? 'selected' : ''}>-- Gambar Custom / Upload --</option>`,
					...PARTAI_ASSET_PRESETS.map(p =>
						`<option value="${escapeHtml(p.path)}" ${matchedAsset && matchedAsset.path === p.path ? 'selected' : ''}>${escapeHtml(p.label)}</option>`
					)
				].join('');
				const card = document.createElement('div');
				card.className = 'option-editor-card';
				card.innerHTML = `
					<div class="option-editor-head">
						<span>Opsi #${idx + 1} (${opt.num})</span>
						<button class="btn-danger" onclick="resetOptionData(${idx})">Reset (0)</button>
					</div>
					<div style="display:flex; gap:8px; align-items:center;">
						<img src="${opt.image || PRESET_IMAGES[idx % PRESET_IMAGES.length]}" id="optPreviewImg-${idx}" onerror="this.onerror=null;this.src='${FALLBACK_EMBLEMS[idx % FALLBACK_EMBLEMS.length]}'" class="img-preview-thumb">
						<div style="flex:1; display:flex; flex-direction:column; gap:4px;">
							<div style="display:flex; gap:6px;">
								<div class="input-row" style="flex:1;">
									<label>Badge:</label>
									<input type="text" class="text-input" value="${escapeHtml(opt.num)}" oninput="updateOptField(${idx}, 'num', this.value)" onchange="updateOptField(${idx}, 'num', this.value)">
								</div>
								<div class="input-row" style="flex:2;">
									<label>Nama:</label>
									<input type="text" id="optNameInput-${idx}" class="text-input" value="${escapeHtml(opt.name)}" oninput="updateOptField(${idx}, 'name', this.value)" onchange="updateOptField(${idx}, 'name', this.value)">
								</div>
							</div>
							<div style="display:flex; gap:6px;">
								<div class="input-row" style="flex:1;">
									<label>Win (X):</label>
									<input type="number" class="text-input" value="${opt.win || 0}" oninput="updateOptField(${idx}, 'win', parseInt(this.value)||0)" onchange="updateOptField(${idx}, 'win', parseInt(this.value)||0)">
								</div>
								<div class="input-row" style="flex:1;">
									<label>Command:</label>
									<input type="text" class="text-input" value="${escapeHtml(opt.command)}" oninput="updateOptField(${idx}, 'command', this.value)" onchange="updateOptField(${idx}, 'command', this.value)">
								</div>
							</div>
						</div>
					</div>
					<div class="input-row">
						<label>Pilih Gambar Dari Assets Partai:</label>
						<select class="text-input" onchange="applyOptionPartaiAsset(${idx}, this.value)">
							${assetOptionsHtml}
						</select>
					</div>
					<div class="input-row">
						<label>Atau Upload Gambar Dari HP/Device:</label>
						<input type="file" accept="image/*" class="text-input" onchange="handleOptionImgUpload(${idx}, event)">
					</div>
				`;
				container.appendChild(card);
			});
		}

		function applyOptionPartaiAsset(idx, assetPath) {
			if (!assetPath || !voteConfig.options[idx]) return;
			const preset = PARTAI_ASSET_PRESETS.find(p => p.path === assetPath);
			if (!preset) return;
			voteConfig.options[idx].image = preset.path;
			voteConfig.options[idx].name = preset.name;
			const preview = document.getElementById(`optPreviewImg-${idx}`);
			if (preview) preview.src = preset.path;
			const nameInp = document.getElementById(`optNameInput-${idx}`);
			if (nameInp) nameInp.value = preset.name;
			voteConfig.savedAt = Date.now();
			saveConfig();
			renderArena();
			renderLeaderboards();
			updateSavedStatusLabel();
			showLiveToast('Sistem', preset.path, `🖼️ Opsi #${idx + 1} diubah ke ${preset.name}!`);
		}

		function renderGiftEditorsList() {
			const container = document.getElementById('giftEditorsList');
			container.innerHTML = '';

			voteConfig.options.forEach((opt, idx) => {
				const currentPreset = getGiftPreset(opt.targetGift);
				const optionsHtml = PRESET_GIFTS.map(g =>
					`<option value="${escapeHtml(g.value)}" ${g.value === currentPreset.value ? 'selected' : ''}>${escapeHtml(g.label)}</option>`
				).join('');

				const card = document.createElement('div');
				card.className = 'option-editor-card';
				card.innerHTML = `
					<div class="option-editor-head">
						<span>Opsi #${idx + 1}: ${escapeHtml(opt.name)}</span>
					</div>
					<div style="display:flex; gap:8px; align-items:flex-end;">
						<img src="${resolveRemoteAsset(currentPreset.icon)}" onerror="this.onerror=null;this.src='${getEmojiSvgFallback(currentPreset.emoji || '🎁')}'" id="giftPreviewIcon-${idx}" alt="${escapeHtml(currentPreset.label)}" style="width:32px; height:32px; object-fit:contain; background:rgba(0,0,0,0.45); border:1px solid rgba(255,255,255,0.14); border-radius:8px; padding:3px; flex-shrink:0;">
						<div class="input-row" style="flex:2;">
							<label>Pilih Gift:</label>
							<select class="text-input" onchange="updateOptGift(${idx}, this.value)">
								${optionsHtml}
							</select>
						</div>
						<div class="input-row" style="flex:1;">
							<label>Pengali Koin (Default ×10):</label>
							<input type="number" class="text-input" value="${opt.multiplier || 10}" min="1" oninput="updateOptField(${idx}, 'multiplier', parseInt(this.value)||10)" onchange="updateOptField(${idx}, 'multiplier', parseInt(this.value)||10)">
						</div>
					</div>
				`;
				container.appendChild(card);
			});
		}

		function updateOptGift(idx, giftVal) {
			const preview = document.getElementById(`giftPreviewIcon-${idx}`);
			if (preview) {
				preview.onerror = function() { this.onerror = null; this.src = getGiftFallbackPath(giftVal); };
				preview.src = getGiftIconPath(giftVal);
				preview.alt = giftVal;
			}
			updateOptField(idx, 'targetGift', giftVal);
		}

		function updateOptField(idx, field, val) {
			if (voteConfig.options[idx]) {
				voteConfig.options[idx][field] = val;
				saveConfig();
				renderArena();
			}
		}

		async function handleOptionImgUpload(idx, event) {
			const file = event && event.target && event.target.files ? event.target.files[0] : null;
			if (!file || !voteConfig.options[idx]) return;

			const compressedDataUrl = await compressImageFile(file, 420, 0.80);
			if (!compressedDataUrl) {
				showLiveToast('Sistem', '', '⚠️ Gagal membaca file gambar kandidat');
				return;
			}
			voteConfig.options[idx].image = compressedDataUrl;
			voteConfig.savedAt = Date.now();
			saveConfig();
			applyConfigToUI();
			updateSavedStatusLabel();
			showLiveToast('Sistem', compressedDataUrl, `✅ Foto ${voteConfig.options[idx].name} diperbarui!`);
		}

		function resetOptionData(idx) {
			if (voteConfig.options[idx]) {
				voteConfig.options[idx].votes = 0;
				saveConfig();
				renderArena();
			}
		}

		function resetAllVotes() {
			if (confirm("Reset semua suara dan statistik win menjadi 0?")) {
				voteConfig.options.forEach(opt => {
					opt.votes = 0;
					opt.win = 0;
				});
				voteConfig.sessionVotedUsers = {};
				voteConfig.userVotes = {};
				voteConfig.pendingGiftVotes = {};
				voteConfig.gifters = {};
				voteConfig.likers = {};
				Object.keys(optionRecentGifters).forEach(k => delete optionRecentGifters[k]);
				Object.keys(prevRankByOptionId).forEach(k => delete prevRankByOptionId[k]);
				Object.keys(prevVotesByOptionId).forEach(k => delete prevVotesByOptionId[k]);
				saveConfig();
				applyConfigToUI();
			}
		}

		/* =======================================================
		   BACKGROUND UPLOAD
		   ======================================================== */
		async function handleBgUpload(event) {
			const file = event && event.target && event.target.files ? event.target.files[0] : null;
			if (!file) return;

			const compressedDataUrl = await compressImageFile(file, 800, 0.78);
			if (!compressedDataUrl) {
				showLiveToast('Sistem', '', '⚠️ Gagal membaca file background');
				return;
			}
			voteConfig.bgImage = compressedDataUrl;
			voteConfig.savedAt = Date.now();
			saveConfig();
			applyConfigToUI();
			updateSavedStatusLabel();
			showLiveToast('Sistem', '', '✅ Background layar diperbarui!');
		}

		function resetDefaultBg() {
			voteConfig.bgImage = "";
			voteConfig.bgDarkness = 0;
			saveConfig();
			applyConfigToUI();
		}

		/* =======================================================
		   DEMO BOT SIMULATOR
		   ======================================================== */
		function renderSimButtons() {
			const container = document.getElementById('simButtonsContainer');
			container.innerHTML = '';

			voteConfig.options.forEach((opt, idx) => {
				const btn = document.createElement('button');
				btn.className = 'btn-sim-chip';
				btn.textContent = `+1 ${opt.name}`;
				btn.onclick = () => simulateVote(idx);
				container.appendChild(btn);
			});

			const giftBtn = document.createElement('button');
			giftBtn.className = 'btn-sim-chip';
			giftBtn.style.color = '#facc15';
			giftBtn.style.borderColor = 'rgba(250, 204, 21, 0.35)';
			giftBtn.textContent = `🎆 Gift Kembang Api`;
			giftBtn.onclick = () => simulateGift();
			container.appendChild(giftBtn);

			const likeBtn = document.createElement('button');
			likeBtn.className = 'btn-sim-chip';
			likeBtn.style.color = '#f87171';
			likeBtn.style.borderColor = 'rgba(248, 113, 113, 0.35)';
			likeBtn.textContent = `❤️ +50 Likes`;
			likeBtn.onclick = () => simulateLike();
			container.appendChild(likeBtn);

			const joinBtn = document.createElement('button');
			joinBtn.className = 'btn-sim-chip';
			joinBtn.style.color = '#60a5fa';
			joinBtn.style.borderColor = 'rgba(96, 165, 250, 0.35)';
			joinBtn.textContent = `👋 Join Live`;
			joinBtn.onclick = () => simulateMember();
			container.appendChild(joinBtn);

			const shareBtn = document.createElement('button');
			shareBtn.className = 'btn-sim-chip';
			shareBtn.style.color = '#4ade80';
			shareBtn.style.borderColor = 'rgba(74, 222, 128, 0.35)';
			shareBtn.textContent = `🔗 Share/Follow`;
			shareBtn.onclick = () => simulateShare();
			container.appendChild(shareBtn);

			const endSessionBtn = document.createElement('button');
			endSessionBtn.className = 'btn-sim-chip';
			endSessionBtn.style.color = '#c084fc';
			endSessionBtn.style.borderColor = 'rgba(192, 132, 252, 0.35)';
			endSessionBtn.textContent = `🏆 Tes Menang`;
			endSessionBtn.onclick = () => { closeSettings(); endSessionAndDeclareWinner(); };
			container.appendChild(endSessionBtn);
		}

		function simulateVote(idx, autoClose = true) {
			if (autoClose) closeSettings();
			const opt = voteConfig.options[idx];
			if (!opt) return;
			handleChatVote({ comment: opt.command, nickname: 'PenontonDemo', uniqueId: 'demouser' });
		}

		function simulateGift() {
			closeSettings();
			const fakeGifters = [
				{ name: 'Didi', pic: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&q=80' },
				{ name: 'Kl-Foodi', pic: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&q=80' },
				{ name: 'Siti Rahma', pic: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80' },
				{ name: 'Budi Santoso', pic: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80' },
				{ name: 'Agus Setiawan', pic: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=100&q=80' }
			];
			const gifter = fakeGifters[Math.floor(Math.random() * fakeGifters.length)];
			const uniqueId = gifter.name.toLowerCase().replace(/\s/g, '');
			const randomOpt = voteConfig.options[Math.floor(Math.random() * voteConfig.options.length)];
			if (randomOpt && !findUserVotedOption(uniqueId)) {
				recordUserFirstCommentVote(uniqueId, randomOpt);
			}
			const giftName = (randomOpt && randomOpt.targetGift) ? randomOpt.targetGift : 'Mawar';
			const coinChoices = [1, 5, 10, 30];
			const coins = coinChoices[Math.floor(Math.random() * coinChoices.length)];
			handleGiftEvent({
				nickname: gifter.name,
				uniqueId,
				profilePic: gifter.pic,
				giftName,
				diamondCount: coins,
				repeatCount: 1
			});
		}

		function simulateLike() {
			closeSettings();
			const fakeLikers = ['Rizky', 'Andi', 'Fajar', 'Putri'];
			const randomName = fakeLikers[Math.floor(Math.random() * fakeLikers.length)];
			handleLikeEvent({
				nickname: randomName,
				uniqueId: randomName.toLowerCase().replace(/\s/g,''),
				profilePic: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80',
				likeCount: 50
			});
		}

		function simulateMember() {
			closeSettings();
			const fakeUsers = ['Joko Widodo', 'Rina Nose', 'Deddy Corbuzier'];
			const randomName = fakeUsers[Math.floor(Math.random() * fakeUsers.length)];
			handleMemberEvent({
				nickname: randomName,
				uniqueId: randomName.toLowerCase().replace(/\s/g,''),
				profilePic: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&q=80'
			});
		}

		function simulateShare() {
			closeSettings();
			const fakeUsers = ['Ayu Tingting', 'Raffi Ahmad', 'Nagita Slavina'];
			const randomName = fakeUsers[Math.floor(Math.random() * fakeUsers.length)];
			handleSocialEvent({
				nickname: randomName,
				uniqueId: randomName.toLowerCase().replace(/\s/g,''),
				profilePic: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80',
				actionType: Math.random() > 0.5 ? 'share' : 'follow'
			});
		}

		function toggleAutoSimulate() {
			const btn = document.getElementById('autoSimBtn');
			if (autoSimInterval) {
				clearInterval(autoSimInterval);
				autoSimInterval = null;
				btn.textContent = "⚡ Auto Spam Vote Bot (On/Off)";
				btn.style.background = "#f43f5e";
			} else {
				closeSettings();
				autoSimInterval = setInterval(() => {
					const randomIdx = Math.floor(Math.random() * voteConfig.options.length);
					simulateVote(randomIdx, false);
				}, 1000);
				btn.textContent = "⏹️ Hentikan Auto Spam Bot";
				btn.style.background = "#ef4444";
			}
		}

		/* =======================================================
		   UTILITY FUNCTIONS
		   ======================================================== */
		function applyBottomBarMinimizeUI() {
			const bar = document.getElementById('bottomActionsBar');
			const btn = document.getElementById('bottomBarMinBtn');
			const minimized = voteConfig.bottomBarMinimized === true;
			if (bar) bar.classList.toggle('is-minimized', minimized);
			if (btn) {
				btn.textContent = minimized ? '▲' : '−';
				btn.title = minimized ? 'Tampilkan Pengaturan' : 'Minimize Panel';
				btn.setAttribute('aria-label', btn.title);
			}
		}

		function toggleBottomBarMinimize() {
			voteConfig.bottomBarMinimized = !(voteConfig.bottomBarMinimized === true);
			applyBottomBarMinimizeUI();
			saveConfig();
		}

		function toggleMuteTTS() {
			isMutedTTS = !isMutedTTS;
			const muteBtn = document.getElementById('muteTtsBtn');
			if (muteBtn) muteBtn.textContent = isMutedTTS ? '🔇' : '🔊';
			try {
				if (isMutedTTS) {
					if (window.AndroidTts && typeof window.AndroidTts.stop === 'function') {
						window.AndroidTts.stop();
					}
					if ('speechSynthesis' in window) {
						window.speechSynthesis.cancel();
					}
				} else {
					speakTts('Suara aktif', true);
				}
			} catch (e) {}
		}

		function toggleFullscreen() {
			if (!document.fullscreenElement) {
				document.documentElement.requestFullscreen().catch(() => {});
			} else {
				document.exitFullscreen().catch(() => {});
			}
		}

		function formatNumber(num) {
			return new Intl.NumberFormat('id-ID').format(num);
		}

		function escapeHtml(text) {
			if (!text) return '';
			return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
		}

		window.addEventListener('resize', () => {
			clearTimeout(window._arenaResizeTimer);
			window._arenaResizeTimer = setTimeout(() => {
				renderArena();
			}, 120);
		});

// INTERAKSI PANEL PENGATURAN (KOMPAK, KLIK LUAR TUTUP, SIMPAN OTOMATIS TUTUP)
			(function() {
				let isTriggerHidden = false;
				let autoCloseTimer = null;

				function getBackdrop() { return document.getElementById('settingsBackdrop'); }
				function getPanel() { return document.getElementById('panelPengaturanGame'); }
				function getTrigger() { return document.getElementById('triggerButtonContainer'); }
				function getSaveBtn() { return document.getElementById('btnSave'); }

				function isSettingsOpen() {
					const bd = getBackdrop();
					return !!(bd && bd.classList.contains('is-open'));
				}

				function openSettings() {
					const bd = getBackdrop();
					const trigger = getTrigger();
					const saveBtn = getSaveBtn();
					if (autoCloseTimer) {
						clearTimeout(autoCloseTimer);
						autoCloseTimer = null;
					}
					if (saveBtn) {
						saveBtn.textContent = '💾 Simpan Pengaturan';
						saveBtn.classList.remove('is-saved');
					}
					if (bd) {
						bd.classList.add('is-open');
						bd.style.display = 'flex';
					}
					if (trigger) trigger.style.display = 'none';
					if (typeof syncAndroidPrinterStatus === 'function') syncAndroidPrinterStatus();
				}

				function closeSettings() {
					const bd = getBackdrop();
					const trigger = getTrigger();
					if (autoCloseTimer) {
						clearTimeout(autoCloseTimer);
						autoCloseTimer = null;
					}
					if (bd) {
						bd.classList.remove('is-open');
						bd.style.display = 'none';
					}
					if (trigger && !isTriggerHidden) {
						trigger.style.display = 'inline-flex';
					}
				}

				function handleSettingsSaved() {
					const saveBtn = getSaveBtn();
					if (saveBtn) {
						saveBtn.textContent = '✅ Tersimpan!';
						saveBtn.classList.add('is-saved');
					}
					if (autoCloseTimer) clearTimeout(autoCloseTimer);
					autoCloseTimer = setTimeout(function() {
						closeSettings();
					}, 320);
				}

				window.openPrinterSettings = openSettings;
				window.closePrinterSettings = closeSettings;
				window.onPrinterSettingsSaved = handleSettingsSaved;

				function initSettingsModal() {
					const bd = getBackdrop();
					const panel = getPanel();
					const btnOpen = document.getElementById('btnToggleSetting');
					const btnClose = document.getElementById('btnClosePanel');
					const btnHide = document.getElementById('btnHideTrigger');
					const revealArea = document.getElementById('secretRevealArea');
					const trigger = getTrigger();

					if (btnOpen) {
						btnOpen.addEventListener('click', function(e) {
							e.preventDefault();
							e.stopPropagation();
							openSettings();
						});
					}

					if (btnClose) {
						btnClose.addEventListener('click', function(e) {
							e.preventDefault();
							e.stopPropagation();
							closeSettings();
						});
					}

					// Klik di luar panel (backdrop) langsung menutup panel
					let pointerDownOutside = false;
					if (bd && panel) {
						bd.addEventListener('pointerdown', function(e) {
							pointerDownOutside = !panel.contains(e.target);
						});
						bd.addEventListener('click', function(e) {
							if (!panel.contains(e.target) && (pointerDownOutside || e.target === bd)) {
								e.preventDefault();
								closeSettings();
							}
							pointerDownOutside = false;
						});
					}

					// Fallback: klik di luar panel pada dokumen saat panel terbuka
					document.addEventListener('click', function(e) {
						if (!isSettingsOpen()) return;
						if (panel && panel.contains(e.target)) return;
						if (btnOpen && btnOpen.contains(e.target)) return;
						closeSettings();
					});

					// Tekan Escape menutup panel
					document.addEventListener('keydown', function(e) {
						if (e.key === 'Escape' && isSettingsOpen()) {
							closeSettings();
						}
					});

					// Sembunyikan Tombol Trigger Utama
					if (btnHide && trigger) {
						btnHide.addEventListener('click', function(e) {
							e.preventDefault();
							e.stopPropagation();
							isTriggerHidden = true;
							trigger.style.display = 'none';
							if (revealArea) {
								revealArea.style.color = 'rgba(255,255,255,0.8)';
								revealArea.style.background = 'rgba(15,23,42,0.65)';
							}
						});
					}

					// Munculkan kembali tombol lewat area rahasia
					if (revealArea && trigger) {
						revealArea.addEventListener('click', function(e) {
							e.stopPropagation();
							isTriggerHidden = false;
							if (!isSettingsOpen()) {
								trigger.style.display = 'inline-flex';
							}
							revealArea.style.color = 'rgba(255,255,255,0.55)';
							revealArea.style.background = 'rgba(15,23,42,0.35)';
						});
					}
				}

				if (document.readyState === 'loading') {
					document.addEventListener('DOMContentLoaded', initSettingsModal);
				} else {
					initSettingsModal();
				}
			})();

			$(document).ready(function() {

				// Tombol Tes Cepat
				$("#btnTestChat").click(function(e) {
					e.preventDefault();
					if (typeof addMessage === 'function') {
						addMessage({
							nickname: "ViewerDemo",
							uniqueId: "viewerdemo",
							profilePic: "https://ui-avatars.com/api/?name=Viewer+Demo&background=222222&color=ffffff&bold=true"
						}, "Halo, printer thermal hitam-putih lancar!");
					}
				});

				$("#btnTestGift").click(function(e) {
					e.preventDefault();
					if (typeof addGift === 'function') {
						addGift({
							nickname: "SultanTikTok",
							uniqueId: "sultantiktok",
							giftName: "Doughnut",
							repeatCount: 5,
							diamondCount: 30,
							profilePic: "https://ui-avatars.com/api/?name=Sultan+TikTok&background=222222&color=ffffff&bold=true"
						});
					}
				});

				$("#btnTestWinner").click(function(e) {
					e.preventDefault();
					if (typeof gameCurrentActualWord === 'string' && typeof checkWinner === 'function') {
						checkWinner({
							nickname: "PenebakCerdas",
							uniqueId: "penebakcerdas",
							profilePic: "https://ui-avatars.com/api/?name=Penebak+Cerdas&background=222222&color=ffffff&bold=true"
						}, gameCurrentActualWord);
					} else {
						if (typeof addMessage === 'function') {
							addMessage({ nickname: "Admin" }, "Game sedang dimuat, coba lagi.");
						}
					}
				});

				let demoRunning = false;
				$("#btnToggleServerDemo").click(function(e) {
					e.preventDefault();
					if (typeof socket !== 'undefined' && socket && socket.connected) {
						demoRunning = !demoRunning;
						if (demoRunning) {
							socket.emit('start-demo', { room: ROOM });
							$(this).text("🛑 Stop Demo").css('background', '#ef4444');
							if (typeof addContent === 'function') {
								addContent("<div class='tp-sys-note'>=== DEMO MODE DIMULAI ===</div>");
							}
						} else {
							socket.emit('stop-demo', { room: ROOM });
							$(this).text("🎮 Demo").css('background', '#8b5cf6');
							if (typeof addContent === 'function') {
								addContent("<div class='tp-sys-note'>=== DEMO MODE DIHENTIKAN ===</div>");
							}
						}
					} else {
						alert("Belum terhubung ke server Socket.IO");
					}
				});

				// Kontrol Bluetooth Thermal Printer Android
				if (typeof syncAndroidPrinterStatus === 'function') {
					syncAndroidPrinterStatus();
				}
				$("#btnRefreshBtStatus").click(function(e) {
					e.preventDefault();
					if (typeof syncAndroidPrinterStatus === 'function') syncAndroidPrinterStatus();
				});
				$("#confBtAutoPrint").change(function() {
					const enabled = $(this).prop('checked');
					if (window.AndroidPrinter && typeof window.AndroidPrinter.setAutoPrint === 'function') {
						window.AndroidPrinter.setAutoPrint(enabled);
					}
					if (typeof syncAndroidPrinterStatus === 'function') syncAndroidPrinterStatus();
				});
				$("#btnTestBtPrint").click(function(e) {
					e.preventDefault();
					if (window.AndroidPrinter && typeof window.AndroidPrinter.printTest === 'function') {
						window.AndroidPrinter.printTest();
						if (typeof syncAndroidPrinterStatus === 'function') setTimeout(syncAndroidPrinterStatus, 400);
					}
				});
			});

			// ==========================================
			// SOCKET.IO REAL-TIME CONNECTION
			// ==========================================
			const urlParams = new URLSearchParams(window.location.search);
			let ROOM = (urlParams.get('room') || '').replace(/^@+/, '').trim();
			let SERVER_HOST = urlParams.get('server') || '';
			if (!SERVER_HOST || SERVER_HOST.startsWith('file:') || !SERVER_HOST.includes('http')) {
				SERVER_HOST = atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=');
			}

			console.log('Koneksi Printer Room:', ROOM, 'Server Host:', SERVER_HOST);

			// Tampilkan room di badge & status awal & kunci form username login
			const badgeRoom = document.getElementById('badgeRoom');
			if (badgeRoom) badgeRoom.innerText = ROOM ? ('@' + ROOM) : '@host';
			const targetInput = document.getElementById('targetUsername');
			if (targetInput) {
				targetInput.value = ROOM;
				targetInput.readOnly = true;
			}
			const stateTextInitial = document.getElementById('stateText');
			if (stateTextInitial) {
				stateTextInitial.innerText = ROOM ? ('Connected (@' + ROOM + ')') : 'Menunggu Host';
				stateTextInitial.style.color = ROOM ? '#4CAF50' : '#ff9800';
			}

			// Inisialisasi Socket.io sesuai dengan rute backend dashboard
			const socket = io(SERVER_HOST, {
				query: { room: ROOM },
				transports: ['websocket', 'polling'],
				reconnection: true,
				reconnectionDelay: 2000
			});
			window.socket = socket;

			// Status log ke UI bawaan game
			socket.on('connect', () => {
				console.log('✅ Connected to dashboard server:', SERVER_HOST, 'Room:', ROOM);
				const stateText = document.getElementById('stateText');
				if (stateText) {
					stateText.innerText = ROOM ? ('Connected (@' + ROOM + ')') : 'Menunggu Host';
					stateText.style.color = ROOM ? '#4CAF50' : '#ff9800';
				}
				// Emit join/sync jika server butuh
				if (ROOM && typeof socket.emit === 'function') {
					socket.emit('connect-tiktok', { username: ROOM, room: ROOM });
					if (typeof gameCurrentActualWord === 'string') {
						socket.emit("sync-word", { word: gameCurrentActualWord, room: ROOM });
					}
				}
			});

			socket.on('disconnect', () => {
				console.log('❌ Disconnected from dashboard');
				const stateText = document.getElementById('stateText');
				if (stateText) {
					stateText.innerText = 'Disconnected (Reconnecting...)';
					stateText.style.color = '#ff9800';
				}
			});

			socket.on('tiktokConnected', (data) => {
				console.log('✅ TikTok Live Connected:', data);
				const stateText = document.getElementById('stateText');
				if (stateText) {
					const activeRoom = (data && data.uniqueId) ? data.uniqueId : ROOM;
					stateText.innerText = 'Live Connected (@' + activeRoom + ')';
					stateText.style.color = '#4CAF50';
				}
			});

			socket.on('tiktokDisconnected', (errMsg) => {
				console.log('❌ TikTok Live Disconnected:', errMsg);
				const stateText = document.getElementById('stateText');
				if (stateText) {
					stateText.innerText = errMsg || 'Disconnected';
					stateText.style.color = '#ff3333';
				}
			});

			// TTS Engine
			let isSpeaking = false;
			let ttsQueue = [];

			async function speakText(text) {
				if (!text) return;
				text = String(text).trim();
				if (text === '') return;

                const useLocalTTS = window.location.protocol === 'file:' || !window.location.origin.includes('onrender.com');
                if (useLocalTTS && typeof speak === 'function') {
                    speak(text, { amplitude: 100, pitch: 100, speed: 150 });
                    return;
                }

				ttsQueue.push(text);
				processTtsQueue();
			}

			async function processTtsQueue() {
				if (isSpeaking) return;
				if (ttsQueue.length === 0) return;

				isSpeaking = true;
				const text = ttsQueue.shift();

				try {
					const response = await fetch(`${SERVER_HOST}/tts`, {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ text: text })
					});

					const data = await response.json();
					if (data.success && data.audioUrl) {
						const fullAudioUrl = data.audioUrl.startsWith('http') ? data.audioUrl : `${SERVER_HOST}${data.audioUrl}`;
						const audio = new Audio(fullAudioUrl);
						audio.volume = 1;
						audio.onended = () => {
							isSpeaking = false;
							processTtsQueue();
						};
						audio.onerror = () => {
							isSpeaking = false;
							processTtsQueue();
						};
						await audio.play();
					} else {
						isSpeaking = false;
						processTtsQueue();
					}
				} catch (err) {
					isSpeaking = false;
					processTtsQueue();
				}
			}

			// Event Listener TikTok Live dari Dashboard / Render Demo
			const recentTtsGreetings = new Map();
			const handleThermalJoin = (data) => {
				if (!data) return;
				const nickname = data.nickname || data.uniqueId || "User";
				const userId = data.uniqueId || data.userId || nickname;
				const now = Date.now();

				if (!recentTtsGreetings.has(userId) || (now - recentTtsGreetings.get(userId) > 30000)) {
					recentTtsGreetings.set(userId, now);
					speakText(`Selamat Bergabung ${nickname}, coba Tebak kata yuk`);
				}

				if (typeof addJoin === 'function') {
					addJoin(data);
				}
			};
			socket.on('viewer-join', handleThermalJoin);
			socket.on('member', handleThermalJoin);
			socket.on('join', handleThermalJoin);

			socket.on('chat', (data) => {
				if (!data) return;
				const commentText = data.comment || data.text || "";
				console.log(`[Chat] ${data.nickname || data.uniqueId}: ${commentText}`);

				if (typeof addMessage === 'function') {
					addMessage(data, commentText);
				}
				if (typeof checkWinner === 'function') {
					checkWinner(data, commentText);
				}
			});

			socket.on('like', (data) => {
				if (!data) return;
				if (typeof addLike === 'function') {
					addLike(data);
				}
			});

			socket.on('gift', (data) => {
				if (!data) return;
				if (typeof addGift === 'function') {
					addGift(data);
				}
			});

			socket.on('share', (data) => {
				if (!data) return;
				if (typeof addShare === 'function') {
					addShare(data);
				}
			});

			socket.on('follow', (data) => {
				if (!data) return;
				if (typeof addFollow === 'function') {
					addFollow(data);
				}
			});

			socket.on('social', (data) => {
				if (!data) return;
				const displayType = (data.displayType || '').toLowerCase();
				const label = (data.label || '').toLowerCase();
				if (displayType.includes('share') || label.includes('share') || label.includes('membagikan')) {
					if (typeof addShare === 'function') addShare(data);
				} else if (displayType.includes('follow') || label.includes('follow') || label.includes('mengikuti')) {
					if (typeof addFollow === 'function') addFollow(data);
				}
			});

			socket.on('playTTS', (data) => {
				if (!data.audio) return;
				const audio = new Audio(data.audio);
				audio.volume = 1;
				audio.play().catch(err => console.log(err));
			});

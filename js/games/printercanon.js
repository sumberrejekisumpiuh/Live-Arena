// ==========================================
		// 1. GAME STATE & VARIABLES
		// ==========================================
		let totalPrintedCount = 149614;
		let printQueue = [];
		let isPrinting = false;
		let wallPhotos = [];
		const MAX_WALL_PHOTOS = 8;
		const WALL_DURATION_MS = 2 * 60 * 1000;

		let gameWords = [];
		let gameSelectedWord = null;
		let gameTimer = null;
		let gameStatus = false;

		// ==========================================
		// TABLET / WIDESCREEN DISPLAY MODE LOGIC
		// ==========================================
		let isTabletMode = false;
		function toggleTabletMode() {
			isTabletMode = !isTabletMode;
			const appContainer = document.getElementById('appContainer');
			const btn = document.getElementById('btnTabletModeToggle');
			if (appContainer) {
				if (isTabletMode) {
					appContainer.classList.add('tablet-display-mode');
					if (btn) btn.innerHTML = '📱 Ubah ke Mode HP (Standar 9:16)';
					showGameToast("🖥️ Mode Tablet / Layar Lebar Aktif");
				} else {
					appContainer.classList.remove('tablet-display-mode');
					if (btn) btn.innerHTML = '🖥️ Ubah ke Mode Tablet (Layar Lebar)';
					showGameToast("📱 Mode HP Standar 9:16 Aktif");
				}
				try {
					localStorage.setItem('canon_tablet_mode', isTabletMode ? '1' : '0');
				} catch (e) {}
			}
		}

		// Initialize tablet mode from localStorage on load
		$(document).ready(function() {
			try {
				if (localStorage.getItem('canon_tablet_mode') === '1') {
					toggleTabletMode();
				}
			} catch (e) {}
		});

		// ==========================================
		// BACKGROUND IMAGE CUSTOMIZER LOGIC
		// ==========================================
		function handleBgImageUpload(event) {
			const file = event.target.files[0];
			if (!file) return;
			const reader = new FileReader();
			reader.onload = function(e) {
				const dataUrl = e.target.result;
				applyCustomBackground(dataUrl);
				try {
					localStorage.setItem('canon_custom_bg', dataUrl);
				} catch (err) {
					console.log('Storage err:', err);
				}
				showGameToast('🖼️ Background game berhasil diganti!');
			};
			reader.readAsDataURL(file);
		}

		function applyCustomBackground(url) {
			const container = document.getElementById('appContainer');
			const wallBg = document.querySelector('.studio-wall-bg');
			if (container) {
				if (url) {
					container.style.background = `url('${url}') center/cover no-repeat`;
					if (wallBg) wallBg.style.opacity = '0.25';
				} else {
					container.style.background = 'radial-gradient(circle at 50% 25%, #231c2b 0%, #110e17 70%, #07060a 100%)';
					if (wallBg) wallBg.style.opacity = '1';
				}
			}
		}

		function resetCustomBackground() {
			try {
				localStorage.removeItem('canon_custom_bg');
			} catch (e) {}
			applyCustomBackground(null);
			const input = document.getElementById('bgImageInput');
			if (input) input.value = '';
			showGameToast('🔄 Background dikembalikan ke default');
		}

		// ==========================================
		// HOST AVATAR CUSTOMIZER LOGIC
		// ==========================================
		function handleHostAvatarUpload(event) {
			const file = event?.target?.files?.[0];
			if (!file) return;
			const reader = new FileReader();
			reader.onload = function(e) {
				const dataUrl = e.target.result;
				applyHostAvatar(dataUrl);
				try {
					localStorage.setItem('canon_host_avatar', dataUrl);
					localStorage.setItem('hostAvatar', dataUrl);
				} catch (err) {
					console.log('Storage err:', err);
				}
				showGameToast('👤 Avatar Host berhasil diperbarui!');
			};
			reader.readAsDataURL(file);
		}

		const _printerUrlParams = new URLSearchParams(window.location.search);
		const IS_ANDROID_LOCAL = window.location.protocol === 'file:';
		const SERVER_HOST = _printerUrlParams.get('server') || atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20=');

		function applyHostAvatar(url) {
			const avatarEl = document.getElementById('hostAvatar');
			if (avatarEl) {
				delete avatarEl.dataset.fb;
				avatarEl.src = url || window.DEFAULT_AVATAR_URL;
			}
		}

		function resetHostAvatar() {
			try {
				localStorage.removeItem('canon_host_avatar');
				localStorage.removeItem('hostAvatar');
			} catch (e) {}
			applyHostAvatar(window.DEFAULT_AVATAR_URL);
			const input = document.getElementById('avatarImageInput');
			if (input) input.value = '';
			showGameToast('🔄 Avatar Host dikembalikan ke default');
		}

		// ==========================================
		// WORDS SYNC LOGIC (API)
		// ==========================================
		async function fetchWords() {
			try {
				const res = await fetch(`${SERVER_HOST}/api/printer/words`);
				if (res.ok) {
					const data = await res.json();
					if (Array.isArray(data.words) && data.words.length > 0) {
						gameWords = [...data.words];
						console.log(`Loaded ${gameWords.length} words from API`);
					}
				}
			} catch (e) {
				console.log('Words API note:', e);
			}
		}

		function playSound(type) {
			try {
				const el = document.getElementById("sfx" + type);
				if (el) {
					el.currentTime = 0;
					el.play().catch(e => console.log("SFX play:", e));
				}
			} catch (err) {
				console.log(err);
			}
		}

		function beepPrinter() {
			playSound(1);
			updateLcdText("Beep!", "Siap");
		}

		function updateLcdText(row1, row3) {
			const r1 = document.getElementById('lcdStatusText');
			const r3 = document.getElementById('lcdProgressBar');
			const printedEl = document.getElementById('lcdPrintedCount');
			const queueEl = document.getElementById('lcdQueueCount');

			if (r1 && row1) r1.textContent = row1;
			if (r3 && row3) r3.textContent = row3;
			if (printedEl) printedEl.textContent = totalPrintedCount.toLocaleString();
			if (queueEl) queueEl.textContent = printQueue.length;
		}

		// ==========================================
		// 2. REALISTIC CANON A4 GIFT PRINTING & WALL MOUNT
		// ==========================================
		let activePrintJobToken = 0;
		let printFeedTimer = null;
		let printHoldTimer = null;
		let printFlyTimer = null;
		let printProgressInterval = null;
		const PRINT_FEED_DURATION_MS = 4600;
		const PRINT_SHOWCASE_HOLD_MS = 600;
		const PRINT_FLY_DURATION_MS = 1750;

		function clearPrintTimers() {
			if (printFeedTimer) { clearTimeout(printFeedTimer); printFeedTimer = null; }
			if (printHoldTimer) { clearTimeout(printHoldTimer); printHoldTimer = null; }
			if (printFlyTimer) { clearTimeout(printFlyTimer); printFlyTimer = null; }
			if (printProgressInterval) { clearInterval(printProgressInterval); printProgressInterval = null; }
		}

		function preloadAvatarBeforePrint(imgEl, url, maxWaitMs = 350) {
			return new Promise((resolve) => {
				if (!imgEl) return resolve();
				let done = false;
				const cleanup = () => {
					imgEl.removeEventListener('load', onLoad);
					imgEl.removeEventListener('error', onError);
					clearTimeout(fallbackTimer);
				};
				const finish = () => {
					if (done) return;
					done = true;
					cleanup();
					resolve();
				};
				const onLoad = () => {
					if (typeof imgEl.decode === 'function') {
						imgEl.decode().catch(() => {}).finally(finish);
					} else {
						finish();
					}
				};
				const onError = () => {
					if (!imgEl.dataset.fb) {
						imgEl.dataset.fb = '1';
						imgEl.src = window.DEFAULT_AVATAR_SVG;
					}
					finish();
				};
				const fallbackTimer = setTimeout(finish, maxWaitMs);
				delete imgEl.dataset.fb;
				imgEl.addEventListener('load', onLoad, { once: true });
				imgEl.addEventListener('error', onError, { once: true });
				imgEl.src = url || window.DEFAULT_AVATAR_URL;
				if (imgEl.complete && imgEl.naturalWidth > 0) {
					onLoad();
				}
			});
		}

		function formatLcdPrintProgress(pct) {
			const clamped = Math.max(0, Math.min(100, Math.round(pct)));
			const totalSlots = 10;
			const filled = Math.round((clamped / 100) * totalSlots);
			const bar = '='.repeat(filled) + (filled < totalSlots ? '>' : '') + ' '.repeat(Math.max(0, totalSlots - filled - 1));
			return `[${bar}] ${clamped}% CETAK`;
		}

		function queueGiftPrint(giftData) {
			printQueue.push(giftData);
			updateLcdText(null, `Antrean: ${printQueue.length}`);
			processPrintQueue();
		}

		function processPrintQueue() {
			if (isPrinting || printQueue.length === 0) return;

			isPrinting = true;
			clearPrintTimers();
			const jobToken = ++activePrintJobToken;
			const currentGift = printQueue.shift();
			totalPrintedCount++;

			const led = document.getElementById('printerLed');
			if (led) led.classList.add('busy');

			const stage = document.querySelector('.printer-stage');
			const chamber = document.getElementById('printerRollerChamber');
			const photoSheet = document.getElementById('a4PhotoSheet');
			const a4UserName = document.getElementById('a4UserName');
			const a4UserImg = document.getElementById('a4UserImg');
			const a4GiftDetail = document.getElementById('a4GiftDetail');
			const a4QueueNum = document.getElementById('a4QueueNum');
			const a4TotalPrinted = document.getElementById('a4TotalPrinted');

			// Reset chamber & sheet cleanly to hidden inside printer slot before populating new photo
			if (stage) stage.classList.remove('has-flying-photo');
			if (chamber) chamber.classList.remove('active', 'is-printing', 'fly-to-wall');
			if (photoSheet) photoSheet.classList.remove('rolling-out', 'print-complete', 'spin-and-fly');

			if (a4UserName) a4UserName.textContent = currentGift.username;
			if (a4GiftDetail) a4GiftDetail.textContent = `${currentGift.giftName} x${currentGift.count || 1}`;
			if (a4QueueNum) a4QueueNum.textContent = printQueue.length;
			if (a4TotalPrinted) a4TotalPrinted.textContent = totalPrintedCount.toLocaleString();

			updateLcdText(`Mencetak: ${currentGift.username}`, formatLcdPrintProgress(0));

			if (window.AndroidPrinter && typeof window.AndroidPrinter.printGift === 'function') {
				try {
					window.AndroidPrinter.printGift(
						currentGift.username || 'Donatur',
						currentGift.giftName || 'Gift',
						Number(currentGift.count || 1),
						currentGift.avatarUrl || ''
					);
				} catch (e) {}
			}

			if (typeof socket !== 'undefined' && socket.connected) {
				socket.emit("trigger-print-gift", {
					username: currentGift.username,
					giftName: currentGift.giftName,
					count: currentGift.count || 1,
					avatarUrl: currentGift.avatarUrl
				});
			}

			// Preload & decode avatar so photo never pops in mid-print, then start smooth GPU feed
			preloadAvatarBeforePrint(a4UserImg, currentGift.avatarUrl || window.DEFAULT_AVATAR_URL, 350).then(() => {
				if (jobToken !== activePrintJobToken || _pageUnloaded) return;

				playSound(2);
				speakText(`Terima kasih ${currentGift.username} atas gift ${currentGift.giftName} nya!`);

				if (chamber) chamber.classList.add('active', 'is-printing');

				// Commit initial hidden GPU layer cleanly across two frames before launching smooth glide
				requestAnimationFrame(() => {
					if (jobToken !== activePrintJobToken || _pageUnloaded) return;
					if (photoSheet) void photoSheet.offsetWidth;
					requestAnimationFrame(() => {
						if (jobToken !== activePrintJobToken || _pageUnloaded) return;

						let feedCompleted = false;
						const onFeedComplete = () => {
							if (feedCompleted || jobToken !== activePrintJobToken || _pageUnloaded) return;
							feedCompleted = true;
							if (photoSheet) photoSheet.removeEventListener('animationend', onAnimEnd);
							if (printFeedTimer) {
								clearTimeout(printFeedTimer);
								printFeedTimer = null;
							}
							if (printProgressInterval) {
								clearInterval(printProgressInterval);
								printProgressInterval = null;
							}
							if (chamber) chamber.classList.remove('is-printing');
							if (photoSheet) {
								photoSheet.classList.add('print-complete');
								photoSheet.classList.remove('rolling-out');
							}
							updateLcdText(`Selesai: ${currentGift.username}`, "[==========] 100% SELESAI");

							// Brief showcase hold with glossy finish sweep before flying to Wall of Fame
							printHoldTimer = setTimeout(() => {
								if (jobToken !== activePrintJobToken || _pageUnloaded) return;
								playSound(4);

								const leftCol = document.getElementById('wallColLeft');
								const rightCol = document.getElementById('wallColRight');
								const leftCount = leftCol ? leftCol.children.length : 0;
								const rightCount = rightCol ? rightCol.children.length : 0;
								const targetCol = (leftCount <= rightCount) ? leftCol : rightCol;
								const isLeft = (targetCol === leftCol);

								let targetWallX = isLeft ? -110 : 110;
								let targetWallY = -250;
								try {
									if (targetCol && chamber) {
										const chamberRect = chamber.getBoundingClientRect();
										const targetRect = targetCol.getBoundingClientRect();
										const slotYOffset = Math.min(targetCol.children.length, 3) * 62;
										const calcX = (targetRect.left + targetRect.width / 2) - (chamberRect.left + chamberRect.width / 2);
										const calcY = (targetRect.top + slotYOffset + 35) - (chamberRect.top + chamberRect.height / 2);
										if (isFinite(calcX) && calcX !== 0) targetWallX = Math.round(calcX);
										if (isFinite(calcY) && calcY !== 0) targetWallY = Math.round(calcY);
									}
								} catch (e) {
									console.log("Wall target calc:", e);
								}

								const targetRot = isLeft ? -7 : 7;
								const liftRot = isLeft ? -3 : 3;

								if (chamber) {
									chamber.style.setProperty('--target-wall-x', `${targetWallX}px`);
									chamber.style.setProperty('--target-wall-y', `${targetWallY}px`);
									chamber.style.setProperty('--target-rot', `${targetRot}deg`);
									chamber.style.setProperty('--lift-rot', `${liftRot}deg`);
								}

								if (stage) stage.classList.add('has-flying-photo');
								if (chamber) chamber.classList.add('fly-to-wall');
								if (photoSheet) {
									photoSheet.classList.add('spin-and-fly');
									photoSheet.classList.remove('print-complete');
								}

								printFlyTimer = setTimeout(() => {
									if (jobToken !== activePrintJobToken || _pageUnloaded) return;
									mountPhotoToWall(currentGift);
									if (chamber) chamber.classList.remove('active', 'is-printing', 'fly-to-wall');
									if (photoSheet) photoSheet.classList.remove('rolling-out', 'print-complete', 'spin-and-fly');
									if (stage) stage.classList.remove('has-flying-photo');
									if (led) led.classList.remove('busy');
									updateLcdText("Mencetak: Siap Cetak", "[===========] READY");
									isPrinting = false;
									processPrintQueue();
								}, PRINT_FLY_DURATION_MS);
							}, PRINT_SHOWCASE_HOLD_MS);
						};

						const onAnimEnd = (ev) => {
							if (ev.target === photoSheet && ev.animationName === 'paperFeedGlideSmooth') {
								onFeedComplete();
							}
						};

						if (photoSheet) {
							photoSheet.addEventListener('animationend', onAnimEnd);
							photoSheet.classList.add('rolling-out');
						}

						const feedStartTime = performance.now();
						printProgressInterval = setInterval(() => {
							if (jobToken !== activePrintJobToken || _pageUnloaded) {
								clearInterval(printProgressInterval);
								printProgressInterval = null;
								return;
							}
							const elapsed = performance.now() - feedStartTime;
							const pct = Math.min(99, (elapsed / PRINT_FEED_DURATION_MS) * 100);
							updateLcdText(null, formatLcdPrintProgress(pct));
						}, 220);

						// Fallback timer in case animationend is skipped (e.g. backgrounded tab)
						printFeedTimer = setTimeout(onFeedComplete, PRINT_FEED_DURATION_MS + 180);
					});
				});
			});
		}

		function cancelCurrentPrint() {
			if (isPrinting || printQueue.length > 0) {
				activePrintJobToken++;
				clearPrintTimers();
				printQueue = [];
				const chamber = document.getElementById('printerRollerChamber');
				const photoSheet = document.getElementById('a4PhotoSheet');
				const stage = document.querySelector('.printer-stage');
				if (chamber) chamber.classList.remove('active', 'is-printing', 'fly-to-wall');
				if (photoSheet) photoSheet.classList.remove('rolling-out', 'print-complete', 'spin-and-fly');
				if (stage) stage.classList.remove('has-flying-photo');
				isPrinting = false;
				const led = document.getElementById('printerLed');
				if (led) led.classList.remove('busy');
				updateLcdText("Dibatalkan (Cancel)", "[===========] READY");
				playSound(1);
			}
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

		function savePrinterSettings() {
			const camWrapper = document.getElementById('cameraWrapper');
			const camSlider = document.getElementById('camSizeSlider');
			const usernameVal = (document.getElementById('targetUsername')?.value || '').replace(/^@/, '').trim();
			const settings = {
				minGiftCount: document.getElementById('minGiftInput')?.value || 1,
				filterGiftEnable: document.getElementById('filterGiftEnable')?.checked ?? true,
				// Gift
				wallGift: document.getElementById('wallGift')?.checked ?? true,
				giftDuration1: document.getElementById('giftDuration1')?.value || 2,
				giftDuration2: document.getElementById('giftDuration2')?.value || 4,
				giftDuration5: document.getElementById('giftDuration5')?.value || 10,
				// Comment
				wallComment: document.getElementById('wallComment')?.checked ?? false,
				wallDurationComment: document.getElementById('wallDurationComment')?.value || 1,
				// Like
				wallLike: document.getElementById('wallLike')?.checked ?? false,
				wallDurationLike: document.getElementById('wallDurationLike')?.value || 1,
				// Share
				wallShare: document.getElementById('wallShare')?.checked ?? false,
				wallDurationShare: document.getElementById('wallDurationShare')?.value || 1,
				// Follow
				wallFollow: document.getElementById('wallFollow')?.checked ?? false,
				wallDurationFollow: document.getElementById('wallDurationFollow')?.value || 1,
				// Join
				wallJoin: document.getElementById('wallJoin')?.checked ?? false,
				wallDurationJoin: document.getElementById('wallDurationJoin')?.value || 1,
				// Slip Settings
				confComment: document.getElementById('confComment')?.checked ?? true,
				confLike: document.getElementById('confLike')?.checked ?? true,
				confShare: document.getElementById('confShare')?.checked ?? true,
				confFollow: document.getElementById('confFollow')?.checked ?? true,
				confJoin: document.getElementById('confJoin')?.checked ?? false,
				// Camera & Host
				camSize: camSlider ? (parseInt(camSlider.value, 10) || 105) : 105,
				camIsSquare: camWrapper ? camWrapper.classList.contains('square') : false,
				targetUsername: usernameVal
			};
			try {
				writePersistentRaw('canon_printer_settings', JSON.stringify(settings));
				if (usernameVal) {
					writePersistentRaw('canon_host_username', usernameVal);
				}
			} catch (e) {
				console.error("Save settings error:", e);
			}
		}

		let canonSaveBtnTimer = null;
		function manualSavePrinterSettings() {
			savePrinterSettings();
			const btn = document.getElementById('btnSaveCanonSettings');
			if (btn) {
				btn.textContent = '✅ PENGATURAN TERSIMPAN!';
				clearTimeout(canonSaveBtnTimer);
				canonSaveBtnTimer = setTimeout(() => {
					btn.textContent = '💾 SIMPAN PENGATURAN';
				}, 2000);
			}
			showGameToast('💾 Pengaturan Printer Canon tersimpan di HP!');
		}

		function loadPrinterSettings() {
			try {
				const raw = readPersistentRaw('canon_printer_settings');
				if (!raw) return;
				const s = JSON.parse(raw);
				
				// Apply settings to DOM
				if (s.minGiftCount !== undefined && document.getElementById('minGiftInput')) document.getElementById('minGiftInput').value = s.minGiftCount;
				if (s.filterGiftEnable !== undefined && document.getElementById('filterGiftEnable')) document.getElementById('filterGiftEnable').checked = s.filterGiftEnable;
				
				// Gift
				if (s.wallGift !== undefined && document.getElementById('wallGift')) document.getElementById('wallGift').checked = s.wallGift;
				if (s.giftDuration1 !== undefined && document.getElementById('giftDuration1')) document.getElementById('giftDuration1').value = s.giftDuration1;
				if (s.giftDuration2 !== undefined && document.getElementById('giftDuration2')) document.getElementById('giftDuration2').value = s.giftDuration2;
				if (s.giftDuration5 !== undefined && document.getElementById('giftDuration5')) document.getElementById('giftDuration5').value = s.giftDuration5;
				// Comment
				if (s.wallComment !== undefined && document.getElementById('wallComment')) document.getElementById('wallComment').checked = s.wallComment;
				if (s.wallDurationComment !== undefined && document.getElementById('wallDurationComment')) document.getElementById('wallDurationComment').value = s.wallDurationComment;
				// Like
				if (s.wallLike !== undefined && document.getElementById('wallLike')) document.getElementById('wallLike').checked = s.wallLike;
				if (s.wallDurationLike !== undefined && document.getElementById('wallDurationLike')) document.getElementById('wallDurationLike').value = s.wallDurationLike;
				// Share
				if (s.wallShare !== undefined && document.getElementById('wallShare')) document.getElementById('wallShare').checked = s.wallShare;
				if (s.wallDurationShare !== undefined && document.getElementById('wallDurationShare')) document.getElementById('wallDurationShare').value = s.wallDurationShare;
				// Follow
				if (s.wallFollow !== undefined && document.getElementById('wallFollow')) document.getElementById('wallFollow').checked = s.wallFollow;
				if (s.wallDurationFollow !== undefined && document.getElementById('wallDurationFollow')) document.getElementById('wallDurationFollow').value = s.wallDurationFollow;
				// Join
				if (s.wallJoin !== undefined && document.getElementById('wallJoin')) document.getElementById('wallJoin').checked = s.wallJoin;
				if (s.wallDurationJoin !== undefined && document.getElementById('wallDurationJoin')) document.getElementById('wallDurationJoin').value = s.wallDurationJoin;
				
				// Slip
				if (s.confComment !== undefined && document.getElementById('confComment')) document.getElementById('confComment').checked = s.confComment;
				if (s.confLike !== undefined && document.getElementById('confLike')) document.getElementById('confLike').checked = s.confLike;
				if (s.confShare !== undefined && document.getElementById('confShare')) document.getElementById('confShare').checked = s.confShare;
				if (s.confFollow !== undefined && document.getElementById('confFollow')) document.getElementById('confFollow').checked = s.confFollow;
				if (s.confJoin !== undefined && document.getElementById('confJoin')) document.getElementById('confJoin').checked = s.confJoin;

				// Camera & Host
				if (s.camSize !== undefined) {
					const slider = document.getElementById('camSizeSlider');
					if (slider) slider.value = String(s.camSize);
					updateCamSize(s.camSize);
				}
				if (typeof s.camIsSquare === 'boolean') {
					const camWrapper = document.getElementById('cameraWrapper');
					if (camWrapper) camWrapper.classList.toggle('square', s.camIsSquare);
				}
			} catch (e) {
				console.error("Load settings error:", e);
			}
		}

		function mountPhotoToWall(giftData) {
			const leftCol = document.getElementById('wallColLeft');
			const rightCol = document.getElementById('wallColRight');
			if (!leftCol || !rightCol) return;

			if (wallPhotos.length >= MAX_WALL_PHOTOS) {
				// Find photo with shortest remaining duration
				let shortestIdx = 0;
				let minRemaining = wallPhotos[0].expireAt - Date.now();
				
				for (let i = 1; i < wallPhotos.length; i++) {
					const remaining = wallPhotos[i].expireAt - Date.now();
					if (remaining < minRemaining) {
						minRemaining = remaining;
						shortestIdx = i;
					}
				}

				const shortest = wallPhotos.splice(shortestIdx, 1)[0];
				if (shortest && shortest.wallElement) {
					clearInterval(shortest.timerInterval);
					shortest.wallElement.remove();
				}
			}

			const targetCol = (leftCol.children.length <= rightCol.children.length) ? leftCol : rightCol;
			const variants = ['gold', 'silver', 'crystal'];
			const variant = variants[wallPhotos.length % variants.length];

			const frame = document.createElement('div');
			frame.className = `wall-frame-item ${variant}`;

			// Get dynamic duration
			let wallDuration = 2; // Default minutes for gifts
			let isSeconds = false;

			if (giftData.type === 'gift') {
				const count = giftData.count || 1;
				if (count >= 5) wallDuration = parseFloat(document.getElementById('giftDuration5')?.value) || 10;
				else if (count >= 2) wallDuration = parseFloat(document.getElementById('giftDuration2')?.value) || 4;
				else wallDuration = parseFloat(document.getElementById('giftDuration1')?.value) || 2;
				// wallDuration is in minutes for gifts
			} else if (giftData.type) {
				wallDuration = parseFloat(document.getElementById(`wallDuration${giftData.type.charAt(0).toUpperCase() + giftData.type.slice(1)}`)?.value) || 30;
				isSeconds = true; // Other interactions use seconds
			}

			const durationMs = Math.max(10000, isSeconds ? (wallDuration * 1000) : (wallDuration * 60 * 1000));
			const expireAt = Date.now() + durationMs;
			const uniqueId = 'wall_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);

			const initialTotalSecs = Math.ceil(durationMs / 1000);
			const initialMins = Math.floor(initialTotalSecs / 60);
			const initialSecs = initialTotalSecs % 60;
			const initialFormatted = `${String(initialMins).padStart(2, '0')}:${String(initialSecs).padStart(2, '0')}`;

			frame.innerHTML = `
				<div class="frame-corner corner-tl"></div>
				<div class="frame-corner corner-tr"></div>
				<div class="frame-corner corner-bl"></div>
				<div class="frame-corner corner-br"></div>
				<div class="frame-avatar-wrap">
					<img src="${giftData.avatarUrl || window.DEFAULT_AVATAR_URL}" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src=window.DEFAULT_AVATAR_SVG;}" class="frame-avatar" alt="${giftData.username}">
					<div class="frame-badge-icon">${giftData.badgeIcon || '🎁'}</div>
				</div>
				<div class="frame-username">${giftData.username}</div>
				<div class="frame-gift-label">${giftData.giftName} ${giftData.count ? 'x' + giftData.count : ''}</div>
				<div class="frame-countdown" id="timer_${uniqueId}">
					<span>⏱️</span> <span class="time-text">${initialFormatted}</span>
				</div>
			`;

			targetCol.prepend(frame);

			const timerInterval = setInterval(() => {
				const remainingMs = expireAt - Date.now();
				const timeEl = frame.querySelector('.time-text');
				const countdownBox = frame.querySelector('.frame-countdown');

				if (remainingMs <= 0) {
					clearInterval(timerInterval);
					frame.classList.add('expired');
					setTimeout(() => {
						frame.remove();
						wallPhotos = wallPhotos.filter(p => p.id !== uniqueId);
					}, 600);
					return;
				}

				const totalSeconds = Math.ceil(remainingMs / 1000);
				const mins = Math.floor(totalSeconds / 60);
				const secs = totalSeconds % 60;
				const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

				if (timeEl) timeEl.textContent = formatted;

				if (totalSeconds <= 20) {
					frame.classList.add('expiring');
					if (countdownBox) countdownBox.classList.add('urgent');
				}
			}, 1000);

			wallPhotos.push({
				id: uniqueId,
				username: giftData.username,
				photoUrl: giftData.avatarUrl,
				giftName: giftData.giftName,
				count: giftData.count || 1,
				expireAt: expireAt,
				wallElement: frame,
				timerInterval: timerInterval
			});
		}

		function clearPhotoWall() {
			wallPhotos.forEach(p => {
				clearInterval(p.timerInterval);
				if (p.wallElement) p.wallElement.remove();
			});
			wallPhotos = [];
		}

		// ==========================================
		// 4. FRONT EJECT SLIP PRINTER
		// ==========================================
		let slipTimeout = null;

		function printFrontSlip(iconTitle, name, textDetail, avatarUrl, badgeType = 'chat') {
			const card = document.getElementById('slipCard');
			const titleEl = document.getElementById('slipTitle');
			const nameEl = document.getElementById('slipName');
			const tagEl = document.getElementById('slipTag');
			const avatarEl = document.getElementById('slipAvatar');
			const avatarBadge = document.getElementById('slipAvatarBadge');
			const pillEl = document.getElementById('slipPill');

			if (!card) return;

			if (titleEl) titleEl.textContent = iconTitle || "MENCETAK";
			if (nameEl) nameEl.textContent = name || "Viewer";
			if (tagEl) tagEl.textContent = textDetail || "";
			if (avatarEl) {
				delete avatarEl.dataset.fb;
				avatarEl.src = avatarUrl || window.DEFAULT_AVATAR_URL;
			}

			if (badgeType === 'like') {
				if (avatarBadge) avatarBadge.textContent = '❤️';
				if (pillEl) { pillEl.textContent = 'LIKE'; pillEl.style.background = '#ffe4e6'; pillEl.style.color = '#e11d48'; }
				if (titleEl) titleEl.style.color = '#e11d48';
			} else if (badgeType === 'share') {
				if (avatarBadge) avatarBadge.textContent = '↗️';
				if (pillEl) { pillEl.textContent = 'SHARE'; pillEl.style.background = '#f3e8ff'; pillEl.style.color = '#7e22ce'; }
				if (titleEl) titleEl.style.color = '#7e22ce';
			} else if (badgeType === 'follow') {
				if (avatarBadge) avatarBadge.textContent = '⭐';
				if (pillEl) { pillEl.textContent = 'FOLLOW'; pillEl.style.background = '#fef3c7'; pillEl.style.color = '#b45309'; }
				if (titleEl) titleEl.style.color = '#b45309';
			} else if (badgeType === 'join') {
				if (avatarBadge) avatarBadge.textContent = '👋';
				if (pillEl) { pillEl.textContent = 'JOIN'; pillEl.style.background = '#dcfce7'; pillEl.style.color = '#15803d'; }
				if (titleEl) titleEl.style.color = '#15803d';
			} else {
				if (avatarBadge) avatarBadge.textContent = '💬';
				if (pillEl) { pillEl.textContent = 'CHAT'; pillEl.style.background = '#dbeafe'; pillEl.style.color = '#1d4ed8'; }
				if (titleEl) titleEl.style.color = '#2563eb';
			}

			card.style.display = 'none';
			void card.offsetWidth;
			card.style.display = 'flex';

			totalPrintedCount++;
			updateLcdText(`Cetak: ${name}`, "[==========] SLIP");
			playSound(1);

			if (slipTimeout) clearTimeout(slipTimeout);
			slipTimeout = setTimeout(() => {
				card.style.display = 'none';
				if (!isPrinting) updateLcdText("Mencetak: Siap Cetak", "[===========] READY");
			}, 3600);
		}

		// ==========================================
		// 5. DRAGGABLE HOST CAMERA
		// ==========================================
		let cameraStream = null;
		let cameraFacing = "user";
		let isCamDragging = false;
		let camStartX = 0, camStartY = 0, camInitLeft = 0, camInitTop = 0;

		function showGameToast(msg, duration = 2600) {
			const toast = document.getElementById('gameToast');
			if (!toast) return;
			toast.textContent = msg;
			toast.classList.add('show');
			clearTimeout(toast._timer);
			toast._timer = setTimeout(() => {
				toast.classList.remove('show');
			}, duration);
		}

		function toggleSettingsPanel(forceState) {
			const panel = document.getElementById('panelPengaturanGame');
			if (!panel) return;
			if (typeof forceState === 'boolean') {
				panel.style.display = forceState ? 'block' : 'none';
			} else {
				panel.style.display = (panel.style.display === 'block') ? 'none' : 'block';
			}
		}

		async function toggleCamera() {
			const wrapper = document.getElementById('cameraWrapper');
			const video = document.getElementById('cameraVideo');
			const btnDrawer = document.getElementById('btnToggleCamDrawer');

			if (cameraStream) {
				cameraStream.getTracks().forEach(track => track.stop());
				cameraStream = null;
				if (video) video.srcObject = null;
				if (wrapper) wrapper.style.display = 'none';
				if (btnDrawer) btnDrawer.textContent = '🎥 On/Off Kamera';
				showGameToast('🛑 Kamera Host Dimatikan');
				return;
			}

			try {
				if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
					showGameToast('⚠️ Peramban tidak mendukung akses kamera langsung');
					return;
				}
				try {
					cameraStream = await navigator.mediaDevices.getUserMedia({
						video: { facingMode: cameraFacing, width: { ideal: 480 }, height: { ideal: 480 } },
						audio: false
					});
				} catch (facingErr) {
					cameraStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
				}
				if (video) {
					video.srcObject = cameraStream;
					video.style.transform = (cameraFacing === "user") ? "scaleX(-1)" : "scaleX(1)";
					await video.play().catch(e => console.log('Video play catch:', e));
				}
				if (wrapper) wrapper.style.display = 'block';
				if (btnDrawer) btnDrawer.textContent = '🔴 Matikan Kamera';
				showGameToast('🎥 Kamera Host Aktif! Bisa diseret ke mana saja.');
			} catch (err) {
				console.error("Camera access error:", err);
				showGameToast('⚠️ Izin kamera ditolak atau kamera tidak terdeteksi');
			}
		}

		async function switchCamera() {
			cameraFacing = (cameraFacing === "user") ? "environment" : "user";
			if (!cameraStream) {
				showGameToast(`Mode kamera diubah ke: ${cameraFacing}`);
				return;
			}
			try {
				cameraStream.getTracks().forEach(track => track.stop());
				try {
					cameraStream = await navigator.mediaDevices.getUserMedia({
						video: { facingMode: cameraFacing },
						audio: false
					});
				} catch (facingErr) {
					cameraStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
				}
				const video = document.getElementById('cameraVideo');
				if (video) {
					video.srcObject = cameraStream;
					video.style.transform = (cameraFacing === "user") ? "scaleX(-1)" : "scaleX(1)";
					await video.play().catch(e => console.log(e));
				}
				showGameToast(`🔄 Kamera dibalik (${cameraFacing})`);
			} catch (err) {
				showGameToast("⚠️ Gagal membalik kamera");
			}
		}

		function toggleCameraShape() {
			const wrapper = document.getElementById('cameraWrapper');
			if (wrapper) {
				const isSquare = wrapper.classList.toggle('square');
				savePrinterSettings();
				showGameToast(isSquare ? '🔘 Bentuk Kamera: Kotak' : '🔘 Bentuk Kamera: Bulat');
			}
		}

		function updateCamSize(val) {
			const wrapper = document.getElementById('cameraWrapper');
			if (wrapper) {
				wrapper.style.width = `${val}px`;
				wrapper.style.height = `${val}px`;
			}
			savePrinterSettings();
		}

		function resetCameraPosition() {
			const wrapper = document.getElementById('cameraWrapper');
			if (wrapper) {
				wrapper.style.top = '75px';
				wrapper.style.right = '15px';
				wrapper.style.left = 'auto';
				showGameToast('📍 Posisi kamera direset');
			}
		}

		function initCameraDrag() {
			const cameraWrapper = document.getElementById('cameraWrapper');
			const container = document.getElementById('appContainer');
			if (!cameraWrapper || !container) return;

			function startCamDrag(e) {
				isCamDragging = true;
				cameraWrapper.style.transition = 'none';

				const rect = cameraWrapper.getBoundingClientRect();
				const parentRect = container.getBoundingClientRect();
				const stageScale = window.__responsive916Scale || 1;

				camInitLeft = (rect.left - parentRect.left) / stageScale;
				camInitTop = (rect.top - parentRect.top) / stageScale;

				if (e.touches && e.touches.length > 0) {
					camStartX = e.touches[0].clientX;
					camStartY = e.touches[0].clientY;
				} else {
					camStartX = e.clientX;
					camStartY = e.clientY;
				}
			}

			function moveCamDrag(e) {
				if (!isCamDragging) return;
				if (e.cancelable) e.preventDefault();

				const clientX = e.touches ? e.touches[0].clientX : e.clientX;
				const clientY = e.touches ? e.touches[0].clientY : e.clientY;
				const stageScale = window.__responsive916Scale || 1;

				const dx = (clientX - camStartX) / stageScale;
				const dy = (clientY - camStartY) / stageScale;

				const parentW = container.clientWidth || 390;
				const parentH = container.clientHeight || 693;
				const camWidth = cameraWrapper.offsetWidth;
				const camHeight = cameraWrapper.offsetHeight;

				let nextLeft = camInitLeft + dx;
				let nextTop = camInitTop + dy;

				nextLeft = Math.max(5, Math.min(parentW - camWidth - 5, nextLeft));
				nextTop = Math.max(5, Math.min(parentH - camHeight - 5, nextTop));

				cameraWrapper.style.left = `${nextLeft}px`;
				cameraWrapper.style.top = `${nextTop}px`;
				cameraWrapper.style.right = 'auto';
			}

			function endCamDrag() {
				if (!isCamDragging) return;
				isCamDragging = false;
				cameraWrapper.style.transition = 'all 0.2s ease';
			}

			cameraWrapper.addEventListener('mousedown', startCamDrag);
			cameraWrapper.addEventListener('touchstart', startCamDrag, { passive: false });
			document.addEventListener('mousemove', moveCamDrag);
			document.addEventListener('touchmove', moveCamDrag, { passive: false });
			document.addEventListener('mouseup', endCamDrag);
			document.addEventListener('touchend', endCamDrag);
		}

		// ==========================================
		// 6. TEBAK KATA
		// ==========================================
		const DEFAULT_WORDS = [
			"HEWAN|KUCING", "HEWAN|KELINCI", "HEWAN|HARIMAU", "HEWAN|LUMBA-LUMBA", "HEWAN|JERAPAH",
			"BUAH|MANGGA", "BUAH|ALPUKAT", "BUAH|SEMANGKA", "BUAH|DURIAN", "BUAH|STRAWBERRY",
			"BENDA|PRINTER", "BENDA|LAPTOP", "BENDA|KAMERA", "BENDA|TELEVISI", "BENDA|KACAMATA",
			"KOTA|JAKARTA", "KOTA|SURABAYA", "KOTA|BANDUNG", "KOTA|YOGYAKARTA", "KOTA|MEDAN"
		];

		function censorWord(word) {
			const chars = word.split("");
			const len = chars.length;
			const half = Math.ceil(len / 2);
			return chars.map((c, i) => {
				if (c === " " || c === "-") return c;
				if (i >= 1 && i <= half) return "*";
				return c;
			}).join("");
		}

		function startWordGame() {
			gameStatus = true;
			const sourceWords = (typeof WORDS !== 'undefined' && WORDS.length > 0) ? WORDS : DEFAULT_WORDS;
			gameWords = [...sourceWords].sort(() => 0.5 - Math.random());
			loadNextWord();
		}

		function loadNextWord() {
			if (gameWords.length === 0) {
				const sourceWords = (typeof WORDS !== 'undefined' && WORDS.length > 0) ? WORDS : DEFAULT_WORDS;
				gameWords = [...sourceWords].sort(() => 0.5 - Math.random());
			}
			const raw = gameWords.pop();
			const parts = raw.split("|");
			const category = parts[0] || "TEBAK KATA";
			gameSelectedWord = parts[1] || parts[0];

			const clueEl = document.getElementById('guessClueCat');
			const wordEl = document.getElementById('textGuess');
			if (clueEl) clueEl.textContent = `PETUNJUK: ${category}`;
			if (wordEl) wordEl.textContent = censorWord(gameSelectedWord);

			if (typeof socket !== 'undefined' && socket.connected) {
				socket.emit("sync-word", { word: gameSelectedWord });
			}
		}

		function checkAnswer(userData, text) {
			if (!gameStatus || !gameSelectedWord || !text) return;
			if (text.trim().toLowerCase() === gameSelectedWord.trim().toLowerCase()) {
				const name = userData.nickname || userData.uniqueId || (userData.user && userData.user.nickname) || "Pemenang";
				const avatar = userData.profilePic || (userData.user && userData.user.profilePictureUrl) || window.DEFAULT_AVATAR_URL;

				playSound(4);
				speakText(`Selamat kepada ${name}! Jawabannya benar: ${gameSelectedWord}`);
				
				queueGiftPrint({
					username: name,
					avatarUrl: avatar,
					giftName: `🏆 TEBAK BENAR: ${gameSelectedWord}`,
					count: 1
				});

				setTimeout(() => {
					loadNextWord();
				}, 4800);
			}
		}

		// ==========================================
		// 7. TTS
		// ==========================================
		let isSpeaking = false;
		let ttsQueue = [];
		const _recentTtsSpoken = new Map();
		let _pageUnloaded = false;

		function stopAllTts() {
			ttsQueue = [];
			isSpeaking = false;
			_recentTtsSpoken.clear();
			if (window.AndroidTts && typeof window.AndroidTts.stop === 'function') {
				try { window.AndroidTts.stop(); } catch (e) {}
			}
			if ('speechSynthesis' in window) {
				try { window.speechSynthesis.cancel(); } catch (e) {}
			}
		}
		window.stopAllTts = stopAllTts;

		async function speakText(text) {
			if (!text || _pageUnloaded) return;
			text = String(text).trim();
			if (text === '') return;

			const key = text.toLowerCase();
			const now = Date.now();
			const lastTs = _recentTtsSpoken.get(key) || 0;
			if (now - lastTs < 2500) return;
			if (ttsQueue.length > 0 && ttsQueue[ttsQueue.length - 1] === text) return;
			_recentTtsSpoken.set(key, now);
			if (_recentTtsSpoken.size > 30) {
				for (const [k, ts] of _recentTtsSpoken.entries()) {
					if (now - ts > 5000) _recentTtsSpoken.delete(k);
				}
			}

			if (ttsQueue.length >= 4) {
				ttsQueue.shift();
			}
			ttsQueue.push(text);
			processTtsQueue();
		}

		async function processTtsQueue() {
			if (_pageUnloaded || isSpeaking || ttsQueue.length === 0) return;
			isSpeaking = true;
			const text = ttsQueue.shift();

			try {
				if (window.AndroidTts && typeof window.AndroidTts.speak === 'function') {
					window.AndroidTts.speak(text, false);
					setTimeout(() => { isSpeaking = false; processTtsQueue(); }, 450);
					return;
				}
				if (!IS_ANDROID_LOCAL) {
					const response = await fetch(`${SERVER_HOST}/tts`, {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ text: text })
					});
					const data = await response.json();
					if (data.success && data.audioUrl) {
						const audio = new Audio(data.audioUrl);
						audio.volume = 1;
						audio.onended = () => { isSpeaking = false; processTtsQueue(); };
						audio.onerror = () => { isSpeaking = false; processTtsQueue(); };
						await audio.play();
						return;
					}
				}
				browserSpeakFallback(text);
			} catch (err) {
				browserSpeakFallback(text);
			}
		}

		function browserSpeakFallback(text) {
			if (_pageUnloaded) {
				isSpeaking = false;
				return;
			}
			if ('speechSynthesis' in window) {
				const utter = new SpeechSynthesisUtterance(text);
				utter.lang = 'id-ID';
				utter.onend = () => { isSpeaking = false; processTtsQueue(); };
				utter.onerror = () => { isSpeaking = false; processTtsQueue(); };
				window.speechSynthesis.speak(utter);
			} else {
				isSpeaking = false;
				processTtsQueue();
			}
		}

		// ==========================================
		// 8. TIKTOK LIVE SOCKET & STATS LOGIC
		// ==========================================
		let totalLikesCount = 0;
		let currentViewerCount = 0;

		function formatNumber(num) {
			const n = parseInt(num) || 0;
			if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
			if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
			return n.toString();
		}

		function updateLikesDisplay(count) {
			totalLikesCount = Math.max(0, parseInt(count) || 0);
			const formatted = formatNumber(totalLikesCount);
			const elCount = document.getElementById('totalLikesCount');
			if (elCount) {
				elCount.textContent = formatted;
			}
			const elLabel = document.getElementById('liveLikesLabel');
			if (elLabel && !elCount) {
				elLabel.textContent = `❤️ ${formatted} Likes`;
			}
		}

		function updateViewersDisplay(count) {
			currentViewerCount = Math.max(0, parseInt(count) || 0);
			const el = document.getElementById('viewerCountDisplay');
			if (el) {
				el.textContent = formatNumber(currentViewerCount);
			}
		}

		function handleLikeEvent(data) {
			if (!data) return;
			const count = data.likeCount || data.count || 1;
			if (data.totalLikes !== undefined && data.totalLikes > 0) {
				updateLikesDisplay(data.totalLikes);
			} else {
				updateLikesDisplay(totalLikesCount + count);
			}
		}

		const urlParams = _printerUrlParams;
		const ROOM = (urlParams.get('room') || '').replace(/^@+/, '').trim();
		const socket = (typeof io === 'function')
			? io(SERVER_HOST, {
				query: { room: ROOM },
				transports: ['websocket', 'polling'],
				reconnection: true
			})
			: { connected: false, on: () => {}, emit: () => {} };

		// Reuse single socket connection; create TikTokIOConnection lazily on manual connect only
		let connection = null;
		function getOrCreateDirectConnection() {
			if (!connection && typeof TikTokIOConnection !== 'undefined') {
				try {
					connection = new TikTokIOConnection(SERVER_HOST);
					connection.on('room-stats', (data) => {
						if (!data) return;
						if (data.viewerCount !== undefined) updateViewersDisplay(data.viewerCount);
						if (data.totalLikes !== undefined && data.totalLikes > 0) updateLikesDisplay(data.totalLikes);
					});
					connection.on('roomUser', (data) => {
						if (data && data.viewerCount !== undefined) updateViewersDisplay(data.viewerCount);
					});
					connection.on('like', (data) => {
						handleLikeEvent(data);
					});
				} catch (e) {
					console.log('TikTokIOConnection note:', e);
				}
			}
			return connection;
		}

		function setCanonStatus(text, color) {
			const st = document.getElementById('stateText');
			if (st) {
				st.textContent = text;
				st.style.color = color;
			}
		}

		socket.on('connect', () => {
			if (ROOM && typeof socket.emit === 'function') {
				socket.emit('join-room', { room: ROOM });
			}
			setCanonStatus('Connected', '#4ade80');
		});

		socket.on('disconnect', () => {
			setCanonStatus('Disconnected', '#f87171');
		});

		// 1) ROOM STATS: Terhubung langsung ke room-stats yang dipancarkan server.js
		socket.on('room-stats', (data) => {
			if (!data) return;
			if (data.viewerCount !== undefined) {
				updateViewersDisplay(data.viewerCount);
			}
			if (data.totalLikes !== undefined && data.totalLikes > 0) {
				updateLikesDisplay(data.totalLikes);
			}
		});

		// 2) VIEWER LIST: Sinkronisasi awal ketika baru terhubung ke server
		socket.on('viewer-list', (list) => {
			if (Array.isArray(list) && list.length > 0) {
				if (currentViewerCount === 0 || currentViewerCount < list.length) {
					updateViewersDisplay(list.length);
				}
			}
		});

		function extractCanonAvatar(data) {
			if (!data) return window.DEFAULT_AVATAR_URL;
			return data.profilePic || data.profilePictureUrl || data.userAvatar || data.avatarUrl || (data.user && (data.user.profilePictureUrl || data.user.profilePic)) || window.DEFAULT_AVATAR_URL;
		}

		const _canonRecentEvents = new Map();
		function isCanonDuplicate(key, windowMs) {
			const now = Date.now();
			const prev = _canonRecentEvents.get(key);
			if (prev && (now - prev) < windowMs) return true;
			_canonRecentEvents.set(key, now);
			if (_canonRecentEvents.size > 200) {
				const oldest = _canonRecentEvents.keys().next().value;
				_canonRecentEvents.delete(oldest);
			}
			return false;
		}

		function processCanonChat(data) {
			if (!data) return;
			const comment = String(data.comment || data.text || "").trim();
			const name = data.nickname || data.uniqueId || (data.user && data.user.nickname) || "User";
			if (isCanonDuplicate(`chat:${name}:${comment}`, 1500)) return;
			const avatar = extractCanonAvatar(data);

			checkAnswer(data, comment);

			const confComment = document.getElementById('confComment')?.checked;
			if (confComment) {
				printFrontSlip("💬 KOMENTAR", name, comment.substring(0, 32), avatar, 'chat');
			}

			const wallComment = document.getElementById('wallComment')?.checked;
			if (wallComment) {
				queueGiftPrint({
					username: name,
					giftName: `💬 ${comment.substring(0, 24)}`,
					count: 1,
					avatarUrl: avatar,
					badgeIcon: '💬',
					type: 'comment'
				});
			}
		}

		function processCanonGift(data) {
			if (!data) return;
			if (data.giftType === 1 && data.repeatEnd === false) return;
			const name = data.nickname || data.uniqueId || (data.user && data.user.nickname) || "Donor";
			const gift = data.giftName || (data.gift && data.gift.name) || "Gift";
			const count = data.repeatCount || data.diamondCount || 1;
			if (isCanonDuplicate(`gift:${name}:${gift}:${count}`, 1500)) return;
			const avatar = extractCanonAvatar(data);

			const isWallGift = document.getElementById('wallGift')?.checked ?? true;
			const filterEnabled = document.getElementById('filterGiftEnable')?.checked ?? true;
			const minCount = parseInt(document.getElementById('minGiftInput')?.value) || 1;

			if (isWallGift) {
				if (!filterEnabled || count >= minCount) {
					queueGiftPrint({
						username: name,
						giftName: gift,
						count: count,
						avatarUrl: avatar,
						badgeIcon: '🎁',
						type: 'gift'
					});
				}
			}
		}

		function processCanonLike(data) {
			if (!data) return;
			const name = data.nickname || data.uniqueId || (data.user && data.user.nickname) || "User";
			const count = data.likeCount || data.count || 1;
			if (isCanonDuplicate(`like:${name}:${count}`, 900)) return;
			const avatar = extractCanonAvatar(data);

			handleLikeEvent(data);

			const confLike = document.getElementById('confLike')?.checked;
			if (confLike) {
				printFrontSlip("❤️ MENYUKAI", name, `Menyukai siaran ${count}x`, avatar, 'like');
			}

			const wallLike = document.getElementById('wallLike')?.checked;
			if (wallLike) {
				queueGiftPrint({
					username: name,
					giftName: `❤️ Menyukai Live (${count}x)`,
					count: count,
					avatarUrl: avatar,
					badgeIcon: '❤️',
					type: 'like'
				});
			}
		}

		function processCanonFollow(data) {
			if (!data) return;
			const name = data.nickname || data.uniqueId || (data.user && data.user.nickname) || "User";
			if (isCanonDuplicate(`follow:${name}`, 5000)) return;
			const avatar = extractCanonAvatar(data);

			const confFollow = document.getElementById('confFollow')?.checked;
			if (confFollow) {
				printFrontSlip("➕ FOLLOW", name, "Mulai mengikuti siaran!", avatar, 'follow');
			}

			const wallFollow = document.getElementById('wallFollow')?.checked;
			if (wallFollow) {
				queueGiftPrint({
					username: name,
					giftName: "⭐ Follower Baru",
					count: 1,
					avatarUrl: avatar,
					badgeIcon: '⭐',
					type: 'follow'
				});
			}
		}

		function processCanonShare(data) {
			if (!data) return;
			const name = data.nickname || data.uniqueId || (data.user && data.user.nickname) || "User";
			if (isCanonDuplicate(`share:${name}`, 4000)) return;
			const avatar = extractCanonAvatar(data);

			const confShare = document.getElementById('confShare')?.checked;
			if (confShare) {
				printFrontSlip("↗️ SHARE", name, "Membagikan siaran langsung!", avatar, 'share');
			}

			const wallShare = document.getElementById('wallShare')?.checked;
			if (wallShare) {
				queueGiftPrint({
					username: name,
					giftName: "↗️ Membagikan Live",
					count: 1,
					avatarUrl: avatar,
					badgeIcon: '↗️',
					type: 'share'
				});
			}
		}

		function processCanonJoin(data) {
			if (!data) return;
			const uid = String(data.uniqueId || data.nickname || data.username || "").trim();
			const name = data.nickname || data.uniqueId || (data.user && data.user.nickname) || "User";
			if (isCanonDuplicate(`join:${uid || name}`, 8000)) return;
			const avatar = extractCanonAvatar(data);

			updateViewersDisplay(currentViewerCount + 1);

			const confJoin = document.getElementById('confJoin')?.checked;
			if (confJoin) {
				printFrontSlip("👋 BERGABUNG", name, "Masuk ke ruang siaran", avatar, 'join');
			}

			const wallJoin = document.getElementById('wallJoin')?.checked;
			if (wallJoin) {
				queueGiftPrint({
					username: name,
					giftName: "👋 User Bergabung",
					count: 1,
					avatarUrl: avatar,
					badgeIcon: '👋',
					type: 'join'
				});
			}
		}

		socket.on('chat', processCanonChat);
		socket.on('comment', processCanonChat);
		socket.on('gift', processCanonGift);
		socket.on('like', processCanonLike);
		socket.on('follow', processCanonFollow);
		socket.on('share', processCanonShare);
		socket.on('viewer-join', processCanonJoin);
		socket.on('member', processCanonJoin);
		socket.on('join', processCanonJoin);

		// Native Android WebView Event Bridge (FloatingChatService)
		window.triggerSocketEvent = function(type, rawData) {
			try {
				const data = (typeof rawData === 'string') ? JSON.parse(rawData) : rawData;
				setCanonStatus('Connected (Bridge)', '#4ade80');
				if (type === 'viewer-join' || type === 'member' || type === 'join') processCanonJoin(data);
				else if (type === 'chat' || type === 'comment') processCanonChat(data);
				else if (type === 'gift') processCanonGift(data);
				else if (type === 'like') processCanonLike(data);
				else if (type === 'follow') processCanonFollow(data);
				else if (type === 'share') processCanonShare(data);
			} catch (err) {
				console.warn('[PrinterCanon] triggerSocketEvent error:', err);
			}
		};

		// ==========================================
		// 9. SIMULATOR & DEMO MODE
		// ==========================================
		let isDemoRunning = false;
		let demoTimer = null;

		const DUMMY_USERS = [
			{ name: "Maheee", avatar: window.DEFAULT_AVATAR_URL, gift: "Galaxy Motor Sport", count: 1 },
			{ name: "jeparakarya", avatar: window.DEFAULT_AVATAR_URL, gift: "Rose", count: 50 },
			{ name: "Kao Kitsada", avatar: window.DEFAULT_AVATAR_URL, gift: "Paus Biru", count: 1 },
			{ name: "Andre Putra", avatar: window.DEFAULT_AVATAR_URL, gift: "Corgi", count: 10 },
			{ name: "kayla", avatar: window.DEFAULT_AVATAR_URL, gift: "Mahkota Raja", count: 1 },
			{ name: "Ahmad.sh", avatar: window.DEFAULT_AVATAR_URL, gift: "Kembang Api", count: 5 }
		];

		function toggleLocalDemo() {
			isDemoRunning = !isDemoRunning;
			const drawerDemoBtn = document.getElementById('btnDrawerDemo');

			if (isDemoRunning) {
				if (drawerDemoBtn) drawerDemoBtn.textContent = '🛑 Hentikan Demo Mode';
				showGameToast('🎮 Demo Mode AKTIF!');
				if (typeof socket !== 'undefined' && socket.connected) {
					stopDemoSimulationLoop();
					socket.emit('start-demo', { room: ROOM });
				} else {
					startDemoSimulationLoop();
				}
			} else {
				if (drawerDemoBtn) drawerDemoBtn.textContent = '🎮 Mulai Demo Mode';
				showGameToast('🛑 Demo Mode Dihentikan');
				if (typeof socket !== 'undefined' && socket.connected) {
					socket.emit('stop-demo', { room: ROOM });
				}
				stopDemoSimulationLoop();
				printQueue = [];
				stopAllTts();
			}
		}

		function startDemoSimulationLoop() {
			stopDemoSimulationLoop();
			runRandomDemoAction();
			function scheduleNext() {
				if (!isDemoRunning) return;
				const delay = 2800 + Math.random() * 2500;
				demoTimer = setTimeout(() => {
					if (!isDemoRunning) return;
					runRandomDemoAction();
					scheduleNext();
				}, delay);
			}
			scheduleNext();
		}

		function stopDemoSimulationLoop() {
			if (demoTimer) {
				clearTimeout(demoTimer);
				demoTimer = null;
			}
		}

		function runRandomDemoAction() {
			const roll = Math.random();
			if (roll < 0.35) {
				triggerTestGift();
			} else if (roll < 0.52) {
				triggerTestWinner();
			} else if (roll < 0.72) {
				triggerTestComment();
			} else if (roll < 0.86) {
				triggerTestLike();
			} else if (roll < 0.93) {
				triggerTestShare();
			} else {
				triggerTestFollow();
			}
		}

		function triggerTestGift() {
			const dummy = DUMMY_USERS[Math.floor(Math.random() * DUMMY_USERS.length)];
			queueGiftPrint({
				username: dummy.name,
				avatarUrl: dummy.avatar,
				giftName: dummy.gift,
				count: dummy.count
			});
		}

		function triggerTestWinner() {
			const dummy = DUMMY_USERS[Math.floor(Math.random() * DUMMY_USERS.length)];
			if (!gameSelectedWord) startWordGame();
			checkAnswer({ nickname: dummy.name, profilePic: dummy.avatar }, gameSelectedWord);
		}

		function triggerTestComment() {
			const dummy = DUMMY_USERS[Math.floor(Math.random() * DUMMY_USERS.length)];
			if (document.getElementById('confComment')?.checked) {
				printFrontSlip("💬 KOMENTAR", dummy.name, "Keren banget bang printnya! 🔥", dummy.avatar, 'chat');
			}
			if (document.getElementById('wallComment')?.checked) {
				queueGiftPrint({ username: dummy.name, giftName: "💬 Keren banget bang!", count: 1, avatarUrl: dummy.avatar, badgeIcon: '💬' });
			}
		}

		function triggerTestLike() {
			const dummy = DUMMY_USERS[Math.floor(Math.random() * DUMMY_USERS.length)];
			const count = Math.floor(Math.random() * 50) + 1;
			updateLikesDisplay(totalLikesCount + count);
			if (document.getElementById('confLike')?.checked) {
				printFrontSlip("❤️ MENYUKAI", dummy.name, `Menyukai siaran ${count}x`, dummy.avatar, 'like');
			}
			if (document.getElementById('wallLike')?.checked) {
				queueGiftPrint({ username: dummy.name, giftName: `❤️ Menyukai Live (${count}x)`, count: count, avatarUrl: dummy.avatar, badgeIcon: '❤️' });
			}
		}

		function triggerTestFollow() {
			const dummy = DUMMY_USERS[Math.floor(Math.random() * DUMMY_USERS.length)];
			if (document.getElementById('confFollow')?.checked) {
				printFrontSlip("➕ FOLLOW", dummy.name, "Mulai mengikuti host!", dummy.avatar, 'follow');
			}
			if (document.getElementById('wallFollow')?.checked) {
				queueGiftPrint({ username: dummy.name, giftName: "⭐ Follower Baru", count: 1, avatarUrl: dummy.avatar, badgeIcon: '⭐' });
			}
		}

		function triggerTestShare() {
			const dummy = DUMMY_USERS[Math.floor(Math.random() * DUMMY_USERS.length)];
			if (document.getElementById('confShare')?.checked) {
				printFrontSlip("↗️ SHARE", dummy.name, "Membagikan live stream!", dummy.avatar, 'share');
			}
			if (document.getElementById('wallShare')?.checked) {
				queueGiftPrint({ username: dummy.name, giftName: "↗️ Membagikan Live", count: 1, avatarUrl: dummy.avatar, badgeIcon: '↗️' });
			}
		}

		document.getElementById('targetConnect')?.addEventListener('click', () => {
			const username = document.getElementById('targetUsername')?.value.trim();
			if (!username) return showGameToast("⚠️ Masukkan username TikTok Live!");
			
			const st = document.getElementById('stateText');
			if (st) st.textContent = `Connecting @${username}...`;

			const directConn = getOrCreateDirectConnection();
			if (directConn) {
				directConn.connect(username, { enableExtendedGiftInfo: true })
					.then(state => {
						if (st) st.textContent = `Connected (Room ${state.roomId || ''})`;
						showGameToast(`✅ Terhubung ke @${username}`);
					})
					.catch(err => {
						if (st) st.textContent = 'Gagal Konek';
						showGameToast("⚠️ Gagal konek ke TikTok Live: " + err);
					});
			} else {
				showGameToast(`📡 Terhubung melalui server room: @${username}`);
			}
		});

		function cleanupPrinterPage() {
			_pageUnloaded = true;
			activePrintJobToken++;
			clearPrintTimers();
			isDemoRunning = false;
			stopDemoSimulationLoop();
			printQueue = [];
			clearPhotoWall();
			stopAllTts();
			if (cameraStream) {
				try { cameraStream.getTracks().forEach(t => t.stop()); } catch (e) {}
				cameraStream = null;
			}
			if (typeof socket !== 'undefined' && socket) {
				try {
					if (socket.connected) socket.emit('stop-demo', { room: ROOM });
					socket.disconnect();
				} catch (e) {}
			}
			if (connection && connection.socket) {
				try { connection.socket.disconnect(); } catch (e) {}
			}
		}
		window.addEventListener('pagehide', cleanupPrinterPage);
		window.addEventListener('beforeunload', cleanupPrinterPage);

		window.addEventListener('DOMContentLoaded', () => {
			loadPrinterSettings();
			startWordGame();
			initCameraDrag();
			fetchWords();

			// Load saved Host Avatar if present
			try {
				const savedAvatar = localStorage.getItem('canon_host_avatar') || localStorage.getItem('hostAvatar');
				if (savedAvatar) {
					applyHostAvatar(savedAvatar);
				}
			} catch (e) {}

			const storedHost = ROOM || localStorage.getItem('canon_host_username') || 'canon_live';
			const usernameInput = document.getElementById('targetUsername');
			if (usernameInput) usernameInput.value = storedHost;

			const streamerNameEl = document.querySelector('.streamer-name');
			if (streamerNameEl && storedHost) {
				streamerNameEl.textContent = `@${storedHost}`.toUpperCase();
			}

			// Load saved custom background if present
			try {
				const savedBg = localStorage.getItem('canon_custom_bg');
				if (savedBg) {
					applyCustomBackground(savedBg);
				}
			} catch (e) {}

			mountPhotoToWall({ username: "jeparakarya", avatarUrl: window.DEFAULT_AVATAR_URL, giftName: "Kantor", count: 1 });
			mountPhotoToWall({ username: "yocutoved05", avatarUrl: window.DEFAULT_AVATAR_URL, giftName: "Rose", count: 10 });
			mountPhotoToWall({ username: "Andre Putra", avatarUrl: window.DEFAULT_AVATAR_URL, giftName: "Donut", count: 5 });
		});

// Global Event Dispatcher from Android Bridge
            const socketBridgeHandlers = {};
            window.triggerSocketEvent = function(event, dataStr) {
                console.log("[Bridge] Incoming Event:", event);
                try {
                    const data = (typeof dataStr === 'string') ? JSON.parse(dataStr) : dataStr;
                    console.log("[Bridge] Parsed Data:", data);

                    // 1. Direct function execution for instant printing
                    if (event === 'chat') {
                        const commentText = data.comment || data.text || "";
                        if (typeof addMessage === 'function') addMessage(data, commentText);
                        if (typeof checkWinner === 'function') checkWinner(data, commentText);
                    } else if (event === 'gift') {
                        if (typeof addGift === 'function') addGift(data);
                    } else if (event === 'like') {
                        if (typeof addLike === 'function') addLike(data);
                    } else if (event === 'viewer-join' || event === 'member' || event === 'join') {
                        if (typeof addJoin === 'function') addJoin(data);
                    } else if (event === 'share') {
                        if (typeof addShare === 'function') addShare(data);
                    } else if (event === 'follow') {
                        if (typeof addFollow === 'function') addFollow(data);
                    }

                    // 2. Also dispatch to any registered socket.on callbacks
                    if (socketBridgeHandlers[event]) {
                        socketBridgeHandlers[event].forEach(cb => {
                            try { cb(data); } catch(e) { console.error("[Bridge] Error in callback for " + event, e); }
                        });
                    }

                    // Update UI status
                    const stateText = document.getElementById('stateText');
                    if (stateText) {
                        stateText.innerText = 'Connected (Bridge)';
                        stateText.style.color = '#4CAF50';
                    }
                } catch (e) {
                    console.error("[Bridge] Error triggering socket event", e, "Raw Data:", dataStr);
                }
            };

			// Robust Native WebSocket Engine.IO v4 Fallback if CDN is unreachable
			if (typeof io === 'undefined') {
                console.log("[Bridge] socket.io CDN not available, initializing Native WebSocket EIO4 client...");
                
				window.io = function(rawUrl, options) {
                    console.log("[Bridge] Native WebSocket EIO4 Connecting to:", rawUrl, options);
                    const handlers = {};
                    let ws = null;
                    let pingInterval = null;
                    const cleanRoom = (options && options.query && options.query.room) ? String(options.query.room).replace(/^@+/, '').trim() : '';

                    function connectWs() {
                        try {
                            let wsUrl = String(rawUrl || atob('aHR0cHM6Ly9nYW1lLXRpa3Rvay5vbnJlbmRlci5jb20='))
                                .replace('https://', 'wss://')
                                .replace('http://', 'ws://')
                                .replace(/\/$/, '');
                            
                            if (!wsUrl.includes('/socket.io/')) {
                                wsUrl += '/socket.io/?EIO=4&transport=websocket';
                            }
                            if (cleanRoom && !wsUrl.includes('room=')) {
                                wsUrl += '&room=' + encodeURIComponent(cleanRoom);
                            }

                            console.log("[Native WS] Opening:", wsUrl);
                            ws = new WebSocket(wsUrl);

                            ws.onopen = function() {
                                console.log("[Native WS] Connected!");
                            };

                            ws.onmessage = function(e) {
                                const msg = String(e.data);
                                // Ping
                                if (msg === '2' || msg.startsWith('2')) {
                                    ws.send('3');
                                    return;
                                }
                                // Handshake
                                if (msg.startsWith('0{')) {
                                    ws.send('40'); // connect namespace
                                    return;
                                }
                                // Namespace connected
                                if (msg.startsWith('40')) {
                                    console.log("[Native WS] Socket.IO Connected!");
                                    if (handlers['connect']) handlers['connect'].forEach(cb => cb());
                                    // Send connect-tiktok
                                    if (cleanRoom) {
                                        ws.send('42' + JSON.stringify(['connect-tiktok', { username: cleanRoom, room: cleanRoom }]));
                                    }
                                    return;
                                }
                                // Events
                                if (msg.startsWith('42[')) {
                                    try {
                                        const parsed = JSON.parse(msg.substring(2));
                                        const eventName = parsed[0];
                                        const eventData = parsed[1];
                                        console.log("[Native WS Event]:", eventName, eventData);
                                        if (handlers[eventName]) {
                                            handlers[eventName].forEach(cb => cb(eventData));
                                        }
                                        if (socketBridgeHandlers[eventName]) {
                                            socketBridgeHandlers[eventName].forEach(cb => cb(eventData));
                                        }
                                    } catch (err) {
                                        console.warn("[Native WS] Parse error:", err);
                                    }
                                }
                            };

                            ws.onclose = function() {
                                console.log("[Native WS] Closed. Reconnecting in 4s...");
                                if (handlers['disconnect']) handlers['disconnect'].forEach(cb => cb());
                                setTimeout(connectWs, 4000);
                            };

                            ws.onerror = function(err) {
                                console.warn("[Native WS] Error:", err);
                            };
                        } catch (e) {
                            console.error("[Native WS] Exception:", e);
                            setTimeout(connectWs, 5000);
                        }
                    }

                    connectWs();

					const socketMock = {
						on: function(event, callback) {
                            if (!handlers[event]) handlers[event] = [];
                            handlers[event].push(callback);
                            if (!socketBridgeHandlers[event]) socketBridgeHandlers[event] = [];
                            socketBridgeHandlers[event].push(callback);
                        },
						emit: function(event, data) {
                            console.log("[Native WS] Emit:", event, data);
                            if (ws && ws.readyState === WebSocket.OPEN) {
                                ws.send('42' + JSON.stringify([event, data]));
                            }
                        },
						connected: true
					};
                    return socketMock;
				};
			}
			window._disableDefaultConnection = true;

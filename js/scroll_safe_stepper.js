/**
 * Scroll-Safe Stepper ([-] [Angka] [+]) Auto-Upgrader
 * Replaces all settings <input type="range"> controls with scroll-safe stepper widgets
 * so scrolling vertically never accidentally shifts slider values.
 *
 * Add data-keep-slider="true" on any <input type="range"> (e.g. media playback scrubbers)
 * that should remain a native range slider.
 */
(function () {
  'use strict';

  const STYLE_ID = 'scroll-safe-stepper-style';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .sss-stepper {
        display: inline-flex;
        align-items: stretch;
        width: 100%;
        min-width: 132px;
        height: 38px;
        border-radius: 10px;
        overflow: hidden;
        border: 1px solid rgba(148, 163, 184, 0.35);
        background: rgba(15, 23, 42, 0.9);
        box-sizing: border-box;
        touch-action: pan-y;
        user-select: none;
        -webkit-user-select: none;
        vertical-align: middle;
      }
      .sss-stepper.sss-flex {
        flex: 1 1 0%;
        width: auto;
      }
      .sss-btn {
        flex: 0 0 40px;
        display: flex;
        align-items: center;
        justify-content: center;
        border: none;
        margin: 0;
        padding: 0;
        background: rgba(30, 41, 59, 0.95);
        color: #f8fafc;
        font-size: 18px;
        font-weight: 900;
        line-height: 1;
        cursor: pointer;
        touch-action: pan-y;
        -webkit-tap-highlight-color: transparent;
        transition: background-color 0.12s ease, opacity 0.12s ease;
      }
      .sss-btn:active {
        filter: brightness(1.22);
      }
      .sss-btn.sss-btn-plus {
        background: var(--sss-accent-bg, rgba(34, 211, 238, 0.22));
        color: var(--sss-accent, #22d3ee);
      }
      .sss-btn:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }
      .sss-input {
        flex: 1 1 auto;
        min-width: 46px;
        width: 100%;
        border: none;
        border-left: 1px solid rgba(148, 163, 184, 0.22);
        border-right: 1px solid rgba(148, 163, 184, 0.22);
        background: transparent;
        color: #f8fafc;
        font-size: 13px;
        font-weight: 800;
        text-align: center;
        font-variant-numeric: tabular-nums;
        padding: 0 4px;
        margin: 0;
        outline: none;
        box-sizing: border-box;
        -moz-appearance: textfield;
      }
      .sss-input::-webkit-inner-spin-button,
      .sss-input::-webkit-outer-spin-button {
        -webkit-appearance: none;
        margin: 0;
      }
      .sss-input:focus {
        background: rgba(34, 211, 238, 0.12);
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function countDecimals(num) {
    if (!isFinite(num)) return 0;
    const str = String(num);
    const dot = str.indexOf('.');
    return dot === -1 ? 0 : str.length - dot - 1;
  }

  function getRangeMeta(rangeEl) {
    const min = rangeEl.min !== '' && !isNaN(parseFloat(rangeEl.min)) ? parseFloat(rangeEl.min) : 0;
    const max = rangeEl.max !== '' && !isNaN(parseFloat(rangeEl.max)) ? parseFloat(rangeEl.max) : 100;
    let step = rangeEl.step && rangeEl.step !== 'any' && !isNaN(parseFloat(rangeEl.step))
      ? parseFloat(rangeEl.step)
      : 1;
    if (!(step > 0)) step = 1;
    // If step is 1 on a wide range like 70..250 (camSizeSlider), use step 5 for faster tapping
    if (!rangeEl.hasAttribute('step') && (max - min) >= 80) {
      step = 5;
    }
    const decimals = Math.max(countDecimals(step), countDecimals(min));
    return { min, max, step, decimals };
  }

  function formatVal(val, decimals) {
    if (!isFinite(val)) return '0';
    return decimals > 0 ? Number(val).toFixed(decimals) : String(Math.round(val));
  }

  function upgradeRangeInput(rangeEl) {
    if (!rangeEl || rangeEl.dataset.sssUpgraded === '1') return;
    if (rangeEl.getAttribute('data-keep-slider') === 'true') return;
    if (rangeEl.type !== 'range') return;

    rangeEl.dataset.sssUpgraded = '1';

    const protoDesc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    const getRawValue = () => (protoDesc && protoDesc.get ? protoDesc.get.call(rangeEl) : rangeEl.value);
    const setRawValue = (v) => {
      if (protoDesc && protoDesc.set) {
        protoDesc.set.call(rangeEl, v);
      } else {
        rangeEl.value = v;
      }
    };

    const wrap = document.createElement('div');
    wrap.className = 'sss-stepper';
    wrap.setAttribute('role', 'group');

    // Detect if parent is flex row and range had flex: 1
    try {
      const cs = window.getComputedStyle(rangeEl);
      if (cs.flexGrow && parseFloat(cs.flexGrow) > 0) {
        wrap.classList.add('sss-flex');
      }
      const accent = rangeEl.style.accentColor || cs.accentColor;
      if (accent && accent !== 'auto' && accent !== 'rgb(0, 0, 0)') {
        wrap.style.setProperty('--sss-accent', accent);
      }
    } catch (_) {
      // ignore computed style issues
    }

    const btnMinus = document.createElement('button');
    btnMinus.type = 'button';
    btnMinus.className = 'sss-btn sss-btn-minus';
    btnMinus.textContent = '−';
    btnMinus.setAttribute('aria-label', 'Kurangi nilai');

    const numInput = document.createElement('input');
    numInput.type = 'number';
    numInput.inputMode = 'decimal';
    numInput.className = 'sss-input';
    numInput.setAttribute('aria-label', rangeEl.id || 'Nilai pengaturan');

    const btnPlus = document.createElement('button');
    btnPlus.type = 'button';
    btnPlus.className = 'sss-btn sss-btn-plus';
    btnPlus.textContent = '+';
    btnPlus.setAttribute('aria-label', 'Tambah nilai');

    wrap.appendChild(btnMinus);
    wrap.appendChild(numInput);
    wrap.appendChild(btnPlus);

    rangeEl.style.display = 'none';
    rangeEl.insertAdjacentElement('afterend', wrap);

    function syncDisplayFromRange() {
      const meta = getRangeMeta(rangeEl);
      const cur = parseFloat(getRawValue());
      const safe = isFinite(cur) ? Math.min(meta.max, Math.max(meta.min, cur)) : meta.min;
      const formatted = formatVal(safe, meta.decimals);
      if (document.activeElement !== numInput) {
        numInput.value = formatted;
      }
      numInput.min = String(meta.min);
      numInput.max = String(meta.max);
      numInput.step = String(meta.step);
      btnMinus.disabled = rangeEl.disabled || safe <= meta.min + 1e-6;
      btnPlus.disabled = rangeEl.disabled || safe >= meta.max - 1e-6;
    }

    function commitValue(nextVal) {
      if (rangeEl.disabled) return;
      const meta = getRangeMeta(rangeEl);
      const clamped = Math.min(meta.max, Math.max(meta.min, nextVal));
      const factor = Math.pow(10, meta.decimals);
      const rounded = Math.round(clamped * factor) / factor;
      const formatted = formatVal(rounded, meta.decimals);
      setRawValue(formatted);
      numInput.value = formatted;
      btnMinus.disabled = rounded <= meta.min + 1e-6;
      btnPlus.disabled = rounded >= meta.max - 1e-6;
      rangeEl.dispatchEvent(new Event('input', { bubbles: true }));
      rangeEl.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function stepBy(direction) {
      const meta = getRangeMeta(rangeEl);
      const cur = parseFloat(getRawValue());
      const base = isFinite(cur) ? cur : meta.min;
      commitValue(base + direction * meta.step);
    }

    function bindScrollSafeButton(btn, direction) {
      let holdTimeout = null;
      let repeatInterval = null;
      let startX = 0;
      let startY = 0;
      let cancelled = false;
      let repeated = false;
      let activePointer = null;

      function clearTimers() {
        if (holdTimeout !== null) {
          clearTimeout(holdTimeout);
          holdTimeout = null;
        }
        if (repeatInterval !== null) {
          clearInterval(repeatInterval);
          repeatInterval = null;
        }
      }

      btn.addEventListener('pointerdown', (e) => {
        if (btn.disabled) return;
        if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
        activePointer = e.pointerId;
        startX = e.clientX;
        startY = e.clientY;
        cancelled = false;
        repeated = false;
        clearTimers();
        holdTimeout = setTimeout(() => {
          if (cancelled) return;
          repeated = true;
          stepBy(direction);
          repeatInterval = setInterval(() => {
            if (cancelled || btn.disabled) {
              clearTimers();
              return;
            }
            stepBy(direction);
          }, 85);
        }, 380);
      });

      btn.addEventListener('pointermove', (e) => {
        if (activePointer === null || e.pointerId !== activePointer) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (Math.hypot(dx, dy) > 8) {
          cancelled = true;
          clearTimers();
        }
      });

      btn.addEventListener('pointercancel', () => {
        cancelled = true;
        activePointer = null;
        clearTimers();
      });

      btn.addEventListener('pointerup', (e) => {
        if (activePointer !== null && e.pointerId !== activePointer) return;
        activePointer = null;
        clearTimers();
        if (!cancelled && !repeated) {
          stepBy(direction);
        }
      });

      btn.addEventListener('pointerleave', () => {
        if (repeated) {
          cancelled = true;
          clearTimers();
        }
      });

      // Keyboard accessibility support
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          stepBy(direction);
        }
      });
    }

    bindScrollSafeButton(btnMinus, -1);
    bindScrollSafeButton(btnPlus, 1);

    numInput.addEventListener('change', () => {
      const parsed = parseFloat(numInput.value);
      if (isFinite(parsed)) {
        commitValue(parsed);
      } else {
        syncDisplayFromRange();
      }
    });

    numInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        numInput.blur();
      }
    });

    numInput.addEventListener('blur', () => {
      const parsed = parseFloat(numInput.value);
      if (isFinite(parsed)) {
        commitValue(parsed);
      } else {
        syncDisplayFromRange();
      }
    });

    // Keep stepper synced when game scripts programmatically assign rangeEl.value = ...
    if (protoDesc && protoDesc.get && protoDesc.set) {
      try {
        Object.defineProperty(rangeEl, 'value', {
          configurable: true,
          get() {
            return protoDesc.get.call(this);
          },
          set(v) {
            protoDesc.set.call(this, v);
            syncDisplayFromRange();
          }
        });
      } catch (_) {
        // Fallback: listeners below still keep it synced
      }
    }

    rangeEl.addEventListener('input', syncDisplayFromRange);
    rangeEl.addEventListener('change', syncDisplayFromRange);

    syncDisplayFromRange();
  }

  function upgradeAll(root) {
    injectStyles();
    const container = root || document;
    const ranges = container.querySelectorAll('input[type="range"]');
    for (let i = 0; i < ranges.length; i++) {
      upgradeRangeInput(ranges[i]);
    }
  }

  function init() {
    upgradeAll(document);
    // Secondary sync after inline scripts finish loading saved preferences
    setTimeout(() => upgradeAll(document), 200);
    setTimeout(() => upgradeAll(document), 700);

    if (typeof MutationObserver !== 'undefined' && document.body) {
      const observer = new MutationObserver((mutations) => {
        for (let i = 0; i < mutations.length; i++) {
          const added = mutations[i].addedNodes;
          for (let j = 0; j < added.length; j++) {
            const node = added[j];
            if (node && node.nodeType === 1) {
              if (node.matches && node.matches('input[type="range"]')) {
                upgradeRangeInput(node);
              } else if (node.querySelectorAll) {
                const nested = node.querySelectorAll('input[type="range"]');
                for (let k = 0; k < nested.length; k++) {
                  upgradeRangeInput(nested[k]);
                }
              }
            }
          }
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

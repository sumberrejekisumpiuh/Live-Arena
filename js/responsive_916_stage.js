(function () {
  'use strict';

  var BASE_W = 390;
  var BASE_H = 693.3333; // Exact 9:16 portrait stage for TikTok Live

  try {
    document.documentElement.setAttribute('data-self-responsive-stage', 'true');
  } catch (e) {}

  var STAGE_SELECTORS = [
    '#mainGameFrame',
    '#mainFrame',
    '#gameFrame',
    '#appContainer',
    '#stageRoot',
    '#stage',
    '.game-frame',
    '.main'
  ];

  var stageEl = null;
  var styleEl = null;
  var lastScale = 1;
  var lastVw = 0;
  var lastVh = 0;
  var lastTabletMode = false;
  var adoptedSiblings = false;

  function findStageElement() {
    if (stageEl && document.contains(stageEl)) return stageEl;
    for (var i = 0; i < STAGE_SELECTORS.length; i++) {
      var el = document.querySelector(STAGE_SELECTORS[i]);
      if (el) {
        stageEl = el;
        return stageEl;
      }
    }
    return null;
  }

  function ensureStyleElement() {
    if (styleEl && document.contains(styleEl)) return styleEl;
    styleEl = document.getElementById('__responsive916StageStyle');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = '__responsive916StageStyle';
      (document.head || document.documentElement).appendChild(styleEl);
    }
    styleEl.textContent = [
      'html, body {',
      '  width: 100% !important;',
      '  height: 100% !important;',
      '  min-width: 100% !important;',
      '  min-height: 100% !important;',
      '  max-width: 100% !important;',
      '  max-height: 100% !important;',
      '  margin: 0 !important;',
      '  padding: 0 !important;',
      '  overflow: hidden !important;',
      '  display: block !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.responsive-916-stage-root {',
      '  position: fixed !important;',
      '  left: 50% !important;',
      '  top: 50% !important;',
      '  width: var(--stage-ref-w, 390px) !important;',
      '  height: var(--stage-ref-h, 693.3333px) !important;',
      '  min-width: var(--stage-ref-w, 390px) !important;',
      '  max-width: var(--stage-ref-w, 390px) !important;',
      '  min-height: var(--stage-ref-h, 693.3333px) !important;',
      '  max-height: var(--stage-ref-h, 693.3333px) !important;',
      '  aspect-ratio: auto !important;',
      '  margin: 0 !important;',
      '  transform-origin: center center !important;',
      '  transform: translate(-50%, -50%) scale(var(--stage-916-scale, 1)) !important;',
      '  overflow: hidden !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.responsive-916-stage-root .modal-backdrop,',
      '.responsive-916-stage-root #configModal.modal-backdrop,',
      '.responsive-916-stage-root #settingsBackdrop {',
      '  width: 100% !important;',
      '  height: 100% !important;',
      '  max-width: 100% !important;',
      '  max-height: 100% !important;',
      '  inset: 0 !important;',
      '}',
      '.responsive-916-stage-root #configModal .modal-box {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  height: 100% !important;',
      '  max-height: 100% !important;',
      '}',
      '.responsive-916-stage-root #panelPengaturanGame {',
      '  max-height: 80% !important;',
      '}',
      '.responsive-916-stage-root .debug-panel,',
      '.responsive-916-stage-root .debug-drawer {',
      '  max-height: 68% !important;',
      '}',
      '.responsive-916-stage-root .settings-drawer {',
      '  width: min(306px, 88%) !important;',
      '  max-width: 90% !important;',
      '}'
    ].join('\n');
    return styleEl;
  }

  function adoptFloatingSiblings(stage) {
    if (adoptedSiblings || !stage || !document.body) return;
    adoptedSiblings = true;
    var children = Array.prototype.slice.call(document.body.children);
    for (var i = 0; i < children.length; i++) {
      var child = children[i];
      if (!child || child === stage) continue;
      var tag = (child.tagName || '').toUpperCase();
      if (
        tag === 'SCRIPT' ||
        tag === 'STYLE' ||
        tag === 'LINK' ||
        tag === 'META' ||
        tag === 'AUDIO' ||
        tag === 'VIDEO' ||
        tag === 'NOSCRIPT' ||
        tag === 'TEMPLATE' ||
        tag === 'INPUT'
      ) {
        continue;
      }
      var id = (child.id || '').toLowerCase();
      var cls = typeof child.className === 'string' ? child.className.toLowerCase() : '';
      var pos = '';
      try {
        pos = window.getComputedStyle(child).position || '';
      } catch (e) {}
      var looksLikeOverlay =
        pos === 'fixed' ||
        pos === 'absolute' ||
        id.indexOf('modal') !== -1 ||
        id.indexOf('panel') !== -1 ||
        id.indexOf('toast') !== -1 ||
        id.indexOf('backdrop') !== -1 ||
        id.indexOf('drawer') !== -1 ||
        id.indexOf('simcontrols') !== -1 ||
        cls.indexOf('modal') !== -1 ||
        cls.indexOf('toast') !== -1 ||
        cls.indexOf('backdrop') !== -1 ||
        cls.indexOf('drawer') !== -1;

      if (looksLikeOverlay) {
        stage.appendChild(child);
      }
    }
  }

  function applyStageScale(forceDispatch) {
    ensureStyleElement();
    var stage = findStageElement();
    if (!stage) return;

    if (!stage.classList.contains('responsive-916-stage-root')) {
      stage.classList.add('responsive-916-stage-root');
    }

    if (document.readyState !== 'loading') {
      adoptFloatingSiblings(stage);
    }

    var isTablet = !!(document.body && document.body.classList.contains('tablet-display-mode'));
    var refW = isTablet ? 520 : BASE_W;
    var refH = BASE_H;

    var vw = window.innerWidth || document.documentElement.clientWidth || refW;
    var vh = window.innerHeight || document.documentElement.clientHeight || refH;
    var scale = Math.max(0.05, Math.min(vw / refW, vh / refH));

    stage.style.setProperty('--stage-ref-w', refW + 'px');
    stage.style.setProperty('--stage-ref-h', refH + 'px');
    stage.style.setProperty('--stage-916-scale', scale.toFixed(5));
    document.documentElement.style.setProperty('--stage-916-scale', scale.toFixed(5));

    window.__responsive916Scale = scale;
    window.__responsive916RefW = refW;
    window.__responsive916RefH = refH;

    var changed =
      forceDispatch ||
      Math.abs(scale - lastScale) > 0.0005 ||
      vw !== lastVw ||
      vh !== lastVh ||
      isTablet !== lastTabletMode;

    lastScale = scale;
    lastVw = vw;
    lastVh = vh;
    lastTabletMode = isTablet;

    if (changed && typeof window.updateCanvasSize === 'function' && !window.__inResponsive916Update) {
      window.__inResponsive916Update = true;
      try {
        window.updateCanvasSize();
      } catch (e) {}
      window.__inResponsive916Update = false;
    }
  }

  window.__applyResponsive916Stage = function () {
    applyStageScale(true);
  };

  function init() {
    applyStageScale(true);

    window.addEventListener('resize', function () {
      applyStageScale(false);
    });

    if (typeof ResizeObserver === 'function') {
      try {
        var ro = new ResizeObserver(function () {
          applyStageScale(false);
        });
        ro.observe(document.documentElement);
      } catch (e) {}
    }

    if (typeof MutationObserver === 'function' && document.body) {
      try {
        var mo = new MutationObserver(function () {
          applyStageScale(false);
        });
        mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      } catch (e) {}
    }

    // Re-apply after initial paint and layout settle so canvases initialize to crisp 9:16 dimensions
    requestAnimationFrame(function () {
      applyStageScale(true);
      setTimeout(function () {
        applyStageScale(true);
        try {
          window.dispatchEvent(new Event('resize'));
        } catch (e) {}
      }, 120);
    });
  }

  if (document.readyState === 'loading') {
    ensureStyleElement();
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();

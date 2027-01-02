(() => {
  const mmt = window.MMT;
  const { element, button } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    let activeIdx = 0;
    let overlay = null;
    let rafId = null;
    let lastTs = null;
    const deltas = [];

    const readings = element('dl', '', 'readings');
    readings.style.display = 'grid';
    readings.style.gridTemplateColumns = 'repeat(auto-fit, minmax(130px, 1fr))';
    readings.style.gap = '10px';
    readings.style.margin = '0';

    function makeReading(label, initial) {
      const wrap = element('div');
      wrap.style.padding = '10px';
      wrap.style.background = 'var(--surface)';
      wrap.style.border = '1px solid var(--line)';
      wrap.style.borderRadius = '10px';
      const dt = element('dt', label);
      dt.style.fontSize = '0.78rem';
      dt.style.color = 'var(--secondary)';
      const dd = element('dd', initial);
      dd.style.margin = '4px 0 0';
      dd.style.fontSize = '1.1rem';
      dd.style.fontWeight = '700';
      dd.style.fontVariantNumeric = 'tabular-nums';
      wrap.append(dt, dd);
      readings.append(wrap);
      return dd;
    }

    const hzOut = makeReading('Refresh rate', 'Measuring…');
    const screenOut = makeReading('Screen', window.screen.width + '×' + window.screen.height);
    const vpOut = makeReading('Viewport', window.innerWidth + '×' + window.innerHeight);
    const dprOut = makeReading('Pixel ratio', (window.devicePixelRatio || 1).toFixed(2) + '×');

    const swatches = element('div');
    swatches.style.display = 'grid';
    swatches.style.gridTemplateColumns = 'repeat(auto-fit, minmax(95px, 1fr))';
    swatches.style.gap = '8px';

    core.TEST_PATTERNS.forEach((pat, idx) => {
      const btn = element('button', pat.name);
      btn.style.background = pat.hex;
      btn.style.color = (pat.hex === '#000000' || pat.hex === '#0000ff' || pat.hex === '#ff0000') ? '#ffffff' : '#0f172a';
      btn.style.border = '1px solid var(--line)';
      btn.style.borderRadius = '8px';
      btn.style.fontWeight = '600';
      btn.style.minHeight = '52px';
      btn.style.cursor = 'pointer';
      btn.onclick = () => {
        activeIdx = idx;
        openFullscreen();
      };
      swatches.append(btn);
    });

    const actions = element('div', '', 'panel-actions');
    const startBtn = button('Start Fullscreen Test', () => openFullscreen(), true);
    actions.append(startBtn);

    const hint = element('p', 'In fullscreen: click, tap, press Space or Arrow keys to cycle solid colors. Press Escape to exit.');

    function paintOverlay() {
      if (!overlay) return;
      const pat = core.TEST_PATTERNS[activeIdx];
      overlay.style.background = pat.hex;
      overlay.setAttribute('aria-label', 'Screen test color: ' + pat.name + '. Click or press Space for next, Escape to exit.');
    }

    function openFullscreen() {
      if (!overlay) {
        overlay = element('div');
        overlay.setAttribute('role', 'dialog');
        overlay.style.position = 'fixed';
        overlay.style.inset = '0';
        overlay.style.zIndex = '9999';
        overlay.style.cursor = 'pointer';
        overlay.onclick = () => {
          activeIdx = core.nextPatternIndex(activeIdx, 1);
          paintOverlay();
        };
        document.body.append(overlay);
      }
      paintOverlay();
      if (overlay.requestFullscreen) {
        overlay.requestFullscreen().catch(() => {});
      }
      ctx.setNotice('Fullscreen active (' + core.TEST_PATTERNS[activeIdx].name + '). Click or press Space/Arrows to cycle, Escape to exit.');
    }

    function closeFullscreen() {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      if (overlay) {
        overlay.remove();
        overlay = null;
      }
    }

    function onKeyDown(e) {
      if (!overlay) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeFullscreen();
      } else if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        activeIdx = core.nextPatternIndex(activeIdx, 1);
        paintOverlay();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        activeIdx = core.nextPatternIndex(activeIdx, -1);
        paintOverlay();
      }
    }

    function onFullscreenChange() {
      if (!document.fullscreenElement && overlay && document.fullscreenEnabled) {
        // Keep overlay removable cleanly if user exits native fullscreen via Esc
        overlay.remove();
        overlay = null;
      }
    }

    function onResize() {
      screenOut.textContent = window.screen.width + '×' + window.screen.height;
      vpOut.textContent = window.innerWidth + '×' + window.innerHeight;
      dprOut.textContent = (window.devicePixelRatio || 1).toFixed(2) + '×';
    }

    function tick(ts) {
      if (lastTs !== null) {
        const dt = ts - lastTs;
        if (dt >= 1 && dt <= 100) {
          deltas.push(dt);
          if (deltas.length > 60) deltas.shift();
          const hz = core.estimateRefreshRate(deltas);
          if (hz > 0) hzOut.textContent = hz + ' Hz';
        }
      }
      lastTs = ts;
      rafId = requestAnimationFrame(tick);
    }

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('resize', onResize);
    rafId = requestAnimationFrame(tick);

    root.append(readings, actions, swatches, hint);
    ctx.setNotice('Choose any color swatch or start the fullscreen dead-pixel check.');

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('resize', onResize);
      closeFullscreen();
    };
  }

  (mmt.panels ??= {})['screen-test'] = { mount };
})();

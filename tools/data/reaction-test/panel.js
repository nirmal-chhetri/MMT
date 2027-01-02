(() => {
  const mmt = window.MMT;
  const { element, button } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const ROUNDS = 5;
    let mode = 'reaction';
    let phase = 'idle'; // idle | wait | go | result | early | done
    let goTime = 0;
    let timerId = null;
    let times = [];
    let lastClickMs = null;
    let deltas = [];

    const modeBar = element('div', '', 'panel-actions');
    const reactBtn = button('Reaction time (5 rounds)', () => switchMode('reaction'), true);
    const clickBtn = button('Mouse double-click test', () => switchMode('click'), false);
    modeBar.append(reactBtn, clickBtn);

    const pad = element('button', 'Click to start reaction test');
    pad.type = 'button';
    pad.style.width = '100%';
    pad.style.minHeight = '190px';
    pad.style.borderRadius = '14px';
    pad.style.border = '2px solid var(--line)';
    pad.style.background = '#1d4ed8';
    pad.style.color = '#ffffff';
    pad.style.fontSize = '1.25rem';
    pad.style.fontWeight = '700';
    pad.style.cursor = 'pointer';
    pad.style.padding = '20px';

    const readings = element('dl', '', 'readings');
    readings.style.display = 'grid';
    readings.style.gridTemplateColumns = 'repeat(auto-fit, minmax(115px, 1fr))';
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
      dd.style.fontSize = '1.15rem';
      dd.style.fontWeight = '700';
      dd.style.fontVariantNumeric = 'tabular-nums';
      wrap.append(dt, dd);
      readings.append(wrap);
      return dd;
    }

    const r1Label = makeReading('Round / Clicks', '0 / ' + ROUNDS);
    const r2Label = makeReading('Average / Faults', '—');
    const r3Label = makeReading('Best / Fastest gap', '—');
    const r4Label = makeReading('Median / Status', '—');

    const actions = element('div', '', 'panel-actions');
    const resetBtn = button('Reset', () => resetAll());
    actions.append(resetBtn);

    function clearTimer() {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
    }

    function updateReadings() {
      if (mode === 'reaction') {
        const s = core.summarizeTimes(times);
        r1Label.textContent = s.count + ' / ' + ROUNDS;
        r2Label.textContent = s.count ? s.meanMs + ' ms' : '—';
        r3Label.textContent = s.count ? s.bestMs + ' ms' : '—';
        r4Label.textContent = s.count ? s.medianMs + ' ms' : '—';
      } else {
        if (!deltas.length && lastClickMs === null) {
          r1Label.textContent = '0 clicks';
          r2Label.textContent = '0 double-clicks';
          r3Label.textContent = '—';
          r4Label.textContent = 'Ready';
        } else {
          const stats = core.analyzeClickDeltas(deltas, 80);
          r1Label.textContent = stats.totalClicks + ' clicks';
          r2Label.textContent = stats.doubleClicks + ' (<80ms)';
          r3Label.textContent = deltas.length ? stats.minDeltaMs + ' ms' : '—';
          r4Label.textContent = stats.doubleClicks > 0 ? 'Fault detected' : 'OK';
        }
      }
    }

    function paintPad(text, bg) {
      pad.textContent = text;
      pad.style.background = bg;
      pad.style.color = '#ffffff';
    }

    function startWait() {
      clearTimer();
      phase = 'wait';
      paintPad('Wait for green…', '#dc2626');
      const delay = core.pickDelayMs(1500, 4500);
      timerId = setTimeout(() => {
        timerId = null;
        phase = 'go';
        goTime = performance.now();
        paintPad('CLICK NOW!', '#16a34a');
      }, delay);
    }

    function handlePadClick() {
      if (mode === 'reaction') {
        if (phase === 'idle' || phase === 'result' || phase === 'early' || phase === 'done') {
          if (phase === 'done') {
            times = [];
            updateReadings();
          }
          startWait();
        } else if (phase === 'wait') {
          clearTimer();
          phase = 'early';
          paintPad('Too soon! Click to retry round.', '#d97706');
          ctx.setNotice('Wait until the pad turns green before clicking.');
        } else if (phase === 'go') {
          const ms = Math.max(0, Math.round(performance.now() - goTime));
          times.push(ms);
          updateReadings();
          if (times.length >= ROUNDS) {
            phase = 'done';
            const s = core.summarizeTimes(times);
            paintPad('Done! Avg ' + s.meanMs + ' ms — Click to restart', '#1d4ed8');
            ctx.setNotice('Finished 5 rounds. Average: ' + s.meanMs + ' ms, Best: ' + s.bestMs + ' ms.');
          } else {
            phase = 'result';
            paintPad(ms + ' ms! Click for round ' + (times.length + 1) + ' of ' + ROUNDS, '#1d4ed8');
            ctx.setNotice('Round ' + times.length + ': ' + ms + ' ms.');
          }
        }
      } else {
        const now = performance.now();
        if (lastClickMs !== null) {
          const delta = now - lastClickMs;
          deltas.push(delta);
          if (delta < 80) {
            paintPad('Double-click fault! (' + Math.round(delta) + ' ms)', '#dc2626');
          } else {
            paintPad('Normal click (' + Math.round(delta) + ' ms gap) — Keep clicking', '#0d9488');
          }
        } else {
          paintPad('First click recorded — Click rapidly to test switch', '#0d9488');
        }
        lastClickMs = now;
        updateReadings();
      }
    }

    function resetAll() {
      clearTimer();
      phase = 'idle';
      times = [];
      lastClickMs = null;
      deltas = [];
      if (mode === 'reaction') {
        paintPad('Click to start reaction test', '#1d4ed8');
        ctx.setNotice('Click the pad to start a 5-round reaction speed test.');
      } else {
        paintPad('Click rapidly to detect double-clicks (<80 ms)', '#0d9488');
        ctx.setNotice('Unintended clicks under 80 ms indicate possible mouse switch chatter.');
      }
      updateReadings();
    }

    function switchMode(next) {
      mode = next;
      reactBtn.className = mode === 'reaction' ? 'primary' : 'link';
      clickBtn.className = mode === 'click' ? 'primary' : 'link';
      reactBtn.setAttribute('aria-pressed', String(mode === 'reaction'));
      clickBtn.setAttribute('aria-pressed', String(mode === 'click'));
      resetAll();
    }

    pad.onclick = handlePadClick;
    root.append(modeBar, pad, readings, actions);
    switchMode('reaction');

    return () => {
      clearTimer();
    };
  }

  (mmt.panels ??= {})['reaction-test'] = { mount };
})();

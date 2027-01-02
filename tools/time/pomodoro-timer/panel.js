(() => {
  const mmt = window.MMT;
  const { element, field, button } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const LONG_EVERY = 4;
    let phase = 'focus'; // focus | short | long
    let completedFocus = 0;
    let running = false;
    let remainingMs = 25 * 60000;
    let endAt = 0;
    let timerId = null;
    let audioCtx = null;

    const presetsBar = element('div', '', 'panel-actions');
    Object.values(core.PRESETS).forEach(p => {
      presetsBar.append(button(p.label, () => {
        focusIn.value = String(p.focusMin);
        shortIn.value = String(p.shortMin);
        longIn.value = String(p.longMin);
        resetAll();
      }));
    });

    const fields = element('div', '', 'fields');
    const focusIn = field(fields, 'Focus (min)', { type: 'number', min: '1', max: '120', step: '1', value: '25' });
    const shortIn = field(fields, 'Short break (min)', { type: 'number', min: '1', max: '60', step: '1', value: '5' });
    const longIn = field(fields, 'Long break (min)', { type: 'number', min: '1', max: '90', step: '1', value: '15' });

    const soundWrap = element('label', '');
    soundWrap.style.display = 'inline-flex';
    soundWrap.style.alignItems = 'center';
    soundWrap.style.gap = '6px';
    const soundBox = Object.assign(element('input'), { type: 'checkbox', checked: true });
    soundWrap.append(soundBox, document.createTextNode('Chime sound at end of interval'));

    const cycleOut = element('p', 'Focus 1 of ' + LONG_EVERY);
    cycleOut.style.textAlign = 'center';
    cycleOut.style.fontWeight = '700';
    cycleOut.style.margin = '0';

    const clockOut = element('output', '25:00');
    clockOut.setAttribute('role', 'timer');

    const actions = element('div', '', 'panel-actions');
    const startBtn = button('Start', () => toggle(), true);
    const skipBtn = button('Skip phase', () => advancePhase(false));
    const resetBtn = button('Reset', () => resetAll());
    actions.append(startBtn, skipBtn, resetBtn);

    function durationFor(p) {
      const clamp = (val, max) => Math.min(max, Math.max(1, Math.round(Number(val) || 1)));
      if (p === 'short') return clamp(shortIn.valueAsNumber, 60) * 60000;
      if (p === 'long') return clamp(longIn.valueAsNumber, 90) * 60000;
      return clamp(focusIn.valueAsNumber, 120) * 60000;
    }

    function phaseLabel() {
      if (phase === 'short') return 'Short break · Completed focus: ' + completedFocus;
      if (phase === 'long') return 'Long break · Completed focus: ' + completedFocus;
      return 'Focus ' + ((completedFocus % LONG_EVERY) + 1) + ' of ' + LONG_EVERY + ' · Completed: ' + completedFocus;
    }

    function render() {
      clockOut.textContent = core.formatClock(remainingMs);
      cycleOut.textContent = phaseLabel();
    }

    function playChime() {
      if (!soundBox.checked) return;
      try {
        audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
        const now = audioCtx.currentTime;
        [523.25, 659.25, 783.99].forEach((freq, i) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.001, now + i * 0.14);
          gain.gain.linearRampToValueAtTime(0.14, now + i * 0.14 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.35);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now + i * 0.14);
          osc.stop(now + i * 0.14 + 0.38);
        });
      } catch {
        // Ignore restricted audio environments
      }
    }

    function stopInterval() {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
      running = false;
      startBtn.textContent = 'Start';
    }

    function advancePhase(chime) {
      stopInterval();
      if (chime) playChime();
      const next = core.nextPhase(phase, completedFocus, LONG_EVERY);
      phase = next.phase;
      completedFocus = next.completedFocus;
      remainingMs = durationFor(phase);
      render();
      ctx.setNotice('Next up: ' + (phase === 'focus' ? 'Focus session' : phase === 'short' ? 'Short break' : 'Long break') + '. Press Start when ready.');
    }

    function toggle() {
      if (running) {
        remainingMs = Math.max(0, endAt - Date.now());
        stopInterval();
        render();
        ctx.setNotice('Paused with ' + core.formatClock(remainingMs) + ' remaining.');
        return;
      }
      if (remainingMs <= 0) remainingMs = durationFor(phase);
      running = true;
      endAt = Date.now() + remainingMs;
      startBtn.textContent = 'Pause';
      timerId = setInterval(() => {
        remainingMs = Math.max(0, endAt - Date.now());
        render();
        if (remainingMs <= 0) advancePhase(true);
      }, 200);
      ctx.setNotice('Timer running locally with drift-free wall clock.');
    }

    function resetAll() {
      stopInterval();
      phase = 'focus';
      completedFocus = 0;
      remainingMs = durationFor('focus');
      render();
      ctx.setNotice('Ready for a ' + Math.round(remainingMs / 60000) + '-minute focus session.');
    }

    focusIn.oninput = () => { if (!running && phase === 'focus') { remainingMs = durationFor('focus'); render(); } };
    shortIn.oninput = () => { if (!running && phase === 'short') { remainingMs = durationFor('short'); render(); } };
    longIn.oninput = () => { if (!running && phase === 'long') { remainingMs = durationFor('long'); render(); } };

    root.append(presetsBar, fields, soundWrap, cycleOut, clockOut, actions);
    resetAll();

    return () => {
      stopInterval();
      if (audioCtx) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
    };
  }

  (mmt.panels ??= {})['pomodoro-timer'] = { mount };
})();

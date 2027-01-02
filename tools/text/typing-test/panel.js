(() => {
  const mmt = window.MMT;
  const { element, field, button } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    let durationSec = 30;
    let targetText = '';
    let charSpans = [];
    let startedAt = null;
    let finished = false;
    let timerId = null;

    const modeBar = element('div', '', 'panel-actions');
    const modes = [15, 30, 60];
    const modeBtns = new Map();

    const customWrap = element('div', '', 'panel-actions');
    const customSecInput = field(customWrap, 'Custom seconds (10–300)', {
      type: 'number', min: '10', max: '300', step: '5', value: '45'
    });
    const applyCustomBtn = button('Use custom', () => {
      const val = Math.round(customSecInput.valueAsNumber);
      if (!Number.isFinite(val) || val < 10 || val > 300) {
        ctx.setNotice('Enter a custom duration between 10 and 300 seconds.');
        return;
      }
      setDuration(val, 'custom');
    });
    customWrap.append(applyCustomBtn);

    modes.forEach(sec => {
      const b = button(sec + 's', () => setDuration(sec, sec), sec === durationSec);
      b.setAttribute('aria-pressed', String(sec === durationSec));
      modeBtns.set(sec, b);
      modeBar.append(b);
    });
    const customToggle = button('Custom', () => {
      customWrap.hidden = !customWrap.hidden;
    });
    modeBar.append(customToggle);
    customWrap.hidden = true;

    const readings = element('dl', '', 'readings');
    readings.style.display = 'grid';
    readings.style.gridTemplateColumns = 'repeat(auto-fit, minmax(110px, 1fr))';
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
      dd.style.fontSize = '1.25rem';
      dd.style.fontWeight = '700';
      dd.style.fontVariantNumeric = 'tabular-nums';
      wrap.append(dt, dd);
      readings.append(wrap);
      return dd;
    }

    const wpmOut = makeReading('WPM', '0');
    const rawOut = makeReading('Raw WPM', '0');
    const accOut = makeReading('Accuracy', '100%');
    const errOut = makeReading('Errors', '0');
    const timeOut = makeReading('Time left', durationSec + 's');

    const passageBox = element('div');
    passageBox.setAttribute('aria-label', 'Target passage');
    passageBox.style.padding = '16px';
    passageBox.style.background = 'var(--surface)';
    passageBox.style.border = '1px solid var(--line)';
    passageBox.style.borderRadius = '12px';
    passageBox.style.fontSize = '1.15rem';
    passageBox.style.lineHeight = '1.8';
    passageBox.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, monospace';
    passageBox.style.overflowWrap = 'anywhere';
    passageBox.style.maxWidth = '100%';
    passageBox.style.userSelect = 'none';

    const inputWrap = element('div');
    const input = field(inputWrap, 'Type the passage above (starts on first keystroke)', {
      rows: 4,
      spellcheck: false,
      autocomplete: 'off',
      autocapitalize: 'off',
      placeholder: 'Start typing here…'
    }, 'textarea');
    input.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, monospace';
    input.style.fontSize = '1rem';

    const actions = element('div', '', 'panel-actions');
    const restartBtn = button('Restart', () => resetRun(false));
    const newPassageBtn = button('New passage', () => resetRun(true), true);
    actions.append(restartBtn, newPassageBtn);

    function stopTimer() {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function renderPassage() {
      passageBox.replaceChildren();
      charSpans = [];
      for (let i = 0; i < targetText.length; i++) {
        const sp = element('span', targetText[i]);
        sp.style.color = 'var(--secondary)';
        charSpans.push(sp);
        passageBox.append(sp);
      }
      updateHighlights('');
    }

    function updateHighlights(typed) {
      for (let i = 0; i < charSpans.length; i++) {
        const sp = charSpans[i];
        sp.style.textDecoration = 'none';
        sp.style.background = 'transparent';
        if (i < typed.length) {
          if (typed[i] === targetText[i]) {
            sp.style.color = 'var(--text, inherit)';
          } else {
            sp.style.color = '#dc2626';
            sp.style.background = 'rgba(220, 38, 38, 0.14)';
          }
        } else if (i === typed.length && !finished) {
          sp.style.color = 'var(--text, inherit)';
          sp.style.textDecoration = 'underline';
        } else {
          sp.style.color = 'var(--secondary)';
        }
      }
    }

    function updateStats() {
      const elapsed = startedAt === null ? 0 : Math.min(durationSec * 1000, Math.max(0, Date.now() - startedAt));
      const stats = core.computeTypingStats(targetText, input.value, elapsed);
      const remaining = startedAt === null ? durationSec : Math.max(0, Math.ceil((durationSec * 1000 - elapsed) / 1000));
      wpmOut.textContent = String(stats.wpm);
      rawOut.textContent = String(stats.rawWpm);
      accOut.textContent = stats.accuracy + '%';
      errOut.textContent = String(stats.incorrectChars);
      timeOut.textContent = remaining + 's';
      return { stats, elapsed, remaining };
    }

    function finishRun(reason) {
      if (finished) return;
      finished = true;
      stopTimer();
      input.disabled = true;
      const { stats } = updateStats();
      updateHighlights(input.value);
      ctx.setNotice(reason + ' Final result: ' + stats.wpm + ' WPM, ' + stats.accuracy + '% accuracy (' + stats.incorrectChars + ' errors).');
    }

    function setDuration(sec, key) {
      durationSec = sec;
      for (const [k, btn] of modeBtns.entries()) {
        const active = k === key;
        btn.className = active ? 'primary' : 'link';
        btn.setAttribute('aria-pressed', String(active));
      }
      resetRun(true);
    }

    function resetRun(newWords) {
      stopTimer();
      startedAt = null;
      finished = false;
      const wordCount = Math.min(180, Math.max(35, Math.round(durationSec * 1.4)));
      if (newWords || !targetText) {
        targetText = core.generatePassage(wordCount);
      }
      input.value = '';
      input.disabled = false;
      renderPassage();
      updateStats();
      ctx.setNotice('Timer starts automatically on your first keystroke. Runs 100% locally.');
    }

    function onInput() {
      if (finished) return;
      if (startedAt === null && input.value.length > 0) {
        startedAt = Date.now();
        timerId = setInterval(() => {
          const { remaining } = updateStats();
          if (remaining <= 0) {
            finishRun('Time is up!');
          }
        }, 100);
      }
      updateHighlights(input.value);
      const { stats } = updateStats();
      if (stats.finished) {
        finishRun('Passage complete!');
      }
    }

    input.oninput = onInput;
    root.append(modeBar, customWrap, readings, passageBox, inputWrap, actions);
    resetRun(true);

    return () => {
      stopTimer();
    };
  }

  (mmt.panels ??= {})['typing-test'] = { mount };
})();

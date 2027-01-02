(() => {
  const mmt = window.MMT;
  const { element, button } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    let state = core.createKeyState();
    const keyEls = new Map();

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
      dd.style.fontSize = '1.05rem';
      dd.style.fontWeight = '700';
      dd.style.fontVariantNumeric = 'tabular-nums';
      dd.style.overflowWrap = 'anywhere';
      wrap.append(dt, dd);
      readings.append(wrap);
      return dd;
    }

    const lastKeyOut = makeReading('Last key', '—');
    const codeOut = makeReading('Event code', '—');
    const testedOut = makeReading('Tested keys', '0');
    const activeOut = makeReading('Active rollover', '0');
    const maxOut = makeReading('Max rollover', '0');
    const pressOut = makeReading('Total presses', '0');
    const chatterOut = makeReading('Chatter (<25ms)', '0');

    const actions = element('div', '', 'panel-actions');
    const resetBtn = button('Reset keyboard test', () => reset(), true);
    actions.append(resetBtn);

    const scroller = element('div');
    scroller.style.overflowX = 'auto';
    scroller.style.maxWidth = '100%';
    scroller.style.paddingBottom = '6px';

    const board = element('div');
    board.setAttribute('aria-label', 'ANSI keyboard visual tester');
    board.style.display = 'flex';
    board.style.flexDirection = 'column';
    board.style.gap = '6px';
    board.style.minWidth = '640px';
    board.style.padding = '12px';
    board.style.background = 'var(--surface)';
    board.style.border = '1px solid var(--line)';
    board.style.borderRadius = '12px';

    for (const row of core.KEY_ROWS) {
      const rowEl = element('div');
      rowEl.style.display = 'flex';
      rowEl.style.gap = '5px';
      for (const k of row) {
        const keyEl = element('div', k.label);
        keyEl.dataset.code = k.code;
        keyEl.style.flex = String(k.width || 1) + ' 1 0';
        keyEl.style.minWidth = '28px';
        keyEl.style.minHeight = '38px';
        keyEl.style.display = 'grid';
        keyEl.style.placeItems = 'center';
        keyEl.style.fontSize = '0.78rem';
        keyEl.style.fontWeight = '600';
        keyEl.style.borderRadius = '6px';
        keyEl.style.border = '1px solid var(--line)';
        keyEl.style.background = 'transparent';
        keyEl.style.userSelect = 'none';
        keyEls.set(k.code, keyEl);
        rowEl.append(keyEl);
      }
      board.append(rowEl);
    }
    scroller.append(board);

    function paintKey(code) {
      const el = keyEls.get(code);
      if (!el) return;
      if (state.active.has(code)) {
        el.style.background = '#2563eb';
        el.style.color = '#ffffff';
        el.style.borderColor = '#1d4ed8';
      } else if (state.tested.has(code)) {
        el.style.background = 'rgba(13, 148, 136, 0.22)';
        el.style.color = 'inherit';
        el.style.borderColor = '#0d9488';
      } else {
        el.style.background = 'transparent';
        el.style.color = 'inherit';
        el.style.borderColor = 'var(--line)';
      }
    }

    function updateReadouts(keyLabel) {
      if (keyLabel !== undefined) {
        lastKeyOut.textContent = keyLabel === ' ' ? 'Space' : (keyLabel || '—');
      }
      codeOut.textContent = state.lastCode || '—';
      testedOut.textContent = state.tested.size + ' / ' + keyEls.size;
      activeOut.textContent = String(state.active.size);
      maxOut.textContent = String(state.maxRollover);
      pressOut.textContent = String(state.pressCount);
      chatterOut.textContent = String(state.chatterCount);
    }

    function reset() {
      state = core.createKeyState();
      for (const code of keyEls.keys()) paintKey(code);
      lastKeyOut.textContent = '—';
      updateReadouts();
      ctx.setNotice('Press any key on your physical keyboard to test registration, rollover and switch chatter.');
    }

    function onKeyDown(e) {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (!e.ctrlKey && !e.metaKey) {
        e.preventDefault();
      } else if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'MetaLeft' || e.code === 'MetaRight') {
        // Record modifier keys cleanly without blocking browser shortcuts
      }
      core.recordKeyEvent(state, e.code, true, performance.now(), e.repeat);
      paintKey(e.code);
      updateReadouts(e.key);
    }

    function onKeyUp(e) {
      core.recordKeyEvent(state, e.code, false, performance.now(), false);
      paintKey(e.code);
      updateReadouts();
    }

    function onBlur() {
      const activeCopy = [...state.active];
      state.active.clear();
      for (const code of activeCopy) paintKey(code);
      updateReadouts();
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    root.append(readings, actions, scroller);
    reset();

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }

  (mmt.panels ??= {})['keyboard-test'] = { mount };
})();

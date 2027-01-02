(() => {
  const mmt = window.MMT;
  const { element, field, button } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    let rafId = null;
    let selectedIndex = 0;
    let deadzone = 0.08;

    const topRow = element('div', '', 'fields');
    const padSel = field(topRow, 'Connected controller', {}, 'select');
    const dzIn = field(topRow, 'Deadzone (0–0.40)', { type: 'number', min: '0', max: '0.4', step: '0.01', value: '0.08' });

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
      dd.style.fontSize = '0.98rem';
      dd.style.fontWeight = '700';
      dd.style.fontVariantNumeric = 'tabular-nums';
      dd.style.overflowWrap = 'anywhere';
      wrap.append(dt, dd);
      readings.append(wrap);
      return dd;
    }

    const leftOut = makeReading('Left stick', '0, 0');
    const rightOut = makeReading('Right stick', '0, 0');
    const trigOut = makeReading('Triggers (LT / RT)', '0 / 0');
    const pressedOut = makeReading('Active buttons', 'None');

    const stickRow = element('div');
    stickRow.style.display = 'flex';
    stickRow.style.flexWrap = 'wrap';
    stickRow.style.justifyContent = 'center';
    stickRow.style.gap = '18px';

    function makeStickCanvas(label) {
      const wrap = element('div');
      wrap.style.textAlign = 'center';
      const c = element('canvas');
      c.width = 140;
      c.height = 140;
      c.style.width = '140px';
      c.style.height = '140px';
      c.style.border = '1px solid var(--line)';
      c.style.borderRadius = '999px';
      c.style.background = 'var(--surface)';
      c.setAttribute('aria-label', label + ' crosshair');
      c.setAttribute('role', 'img');
      wrap.append(c, element('div', label));
      stickRow.append(wrap);
      return c;
    }

    const leftCanvas = makeStickCanvas('Left Stick');
    const rightCanvas = makeStickCanvas('Right Stick');

    const btnGrid = element('div');
    btnGrid.style.display = 'grid';
    btnGrid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(64px, 1fr))';
    btnGrid.style.gap = '6px';

    const btnEls = core.BUTTON_LABELS.map(lbl => {
      const el = element('div', lbl);
      el.style.padding = '8px 4px';
      el.style.textAlign = 'center';
      el.style.border = '1px solid var(--line)';
      el.style.borderRadius = '8px';
      el.style.fontSize = '0.82rem';
      el.style.fontWeight = '600';
      el.style.background = 'var(--surface)';
      btnGrid.append(el);
      return el;
    });

    const actions = element('div', '', 'panel-actions');
    const vibBtn = button('Test vibration', () => testVibration());
    actions.append(vibBtn);

    function safeGamepads() {
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
          return [...(navigator.getGamepads() || [])].filter(Boolean);
        }
      } catch {
        // Ignore unsupported or restricted contexts
      }
      return [];
    }

    function drawStick(canvas, stick) {
      const pen = canvas.getContext('2d');
      const r = 70;
      pen.clearRect(0, 0, 140, 140);
      pen.strokeStyle = 'rgba(148, 163, 184, 0.5)';
      pen.lineWidth = 1;
      pen.beginPath();
      pen.moveTo(r, 6);
      pen.lineTo(r, 134);
      pen.moveTo(6, r);
      pen.lineTo(134, r);
      pen.stroke();

      pen.beginPath();
      pen.arc(r, r, r * deadzone, 0, Math.PI * 2);
      pen.strokeStyle = 'rgba(234, 179, 8, 0.65)';
      pen.stroke();

      const dx = r + stick.x * (r - 12);
      const dy = r + stick.y * (r - 12);
      pen.beginPath();
      pen.arc(dx, dy, 9, 0, Math.PI * 2);
      pen.fillStyle = stick.driftDetected ? '#dc2626' : '#2563eb';
      pen.fill();
    }

    function refreshList(pads) {
      const prev = padSel.value;
      padSel.replaceChildren();
      if (!pads.length) {
        padSel.add(new Option('No controller detected', '0'));
        selectedIndex = 0;
        return;
      }
      pads.forEach((gp, idx) => {
        padSel.add(new Option((gp.id || 'Gamepad ' + (idx + 1)).slice(0, 48), String(idx)));
      });
      if (Number(prev) < pads.length) padSel.value = prev;
      selectedIndex = Number(padSel.value) || 0;
    }

    function testVibration() {
      const pads = safeGamepads();
      const gp = pads[selectedIndex];
      if (!gp || !gp.vibrationActuator || typeof gp.vibrationActuator.playEffect !== 'function') {
        ctx.setNotice('Vibration actuator is unavailable on this controller or browser.');
        return;
      }
      gp.vibrationActuator.playEffect('dual-rumble', {
        duration: 250,
        strongMagnitude: 0.6,
        weakMagnitude: 0.4
      }).then(() => {
        ctx.setNotice('Sent 250 ms dual-rumble test pulse.');
      }).catch(() => {
        ctx.setNotice('Could not trigger controller vibration.');
      });
    }

    let lastPadCount = -1;
    function poll() {
      const pads = safeGamepads();
      if (pads.length !== lastPadCount) {
        lastPadCount = pads.length;
        refreshList(pads);
      }
      const gp = pads[selectedIndex] || null;
      const s = core.summarizeGamepad(gp, deadzone);
      leftOut.textContent = s.leftStick.x + ', ' + s.leftStick.y + (s.leftStick.driftDetected ? ' (drift?)' : '');
      rightOut.textContent = s.rightStick.x + ', ' + s.rightStick.y + (s.rightStick.driftDetected ? ' (drift?)' : '');
      trigOut.textContent = s.triggers.lt + ' / ' + s.triggers.rt;
      pressedOut.textContent = s.pressedButtons.length ? s.pressedButtons.join(', ') : 'None';
      vibBtn.disabled = !gp;

      drawStick(leftCanvas, s.leftStick);
      drawStick(rightCanvas, s.rightStick);
      btnEls.forEach((el, idx) => {
        const active = s.pressedButtons.includes(core.BUTTON_LABELS[idx]);
        el.style.background = active ? '#2563eb' : 'var(--surface)';
        el.style.color = active ? '#ffffff' : 'inherit';
      });
      rafId = requestAnimationFrame(poll);
    }

    function onConnect() {
      lastPadCount = -1;
      ctx.setNotice('Gamepad connected! Move sticks or press buttons to inspect live inputs.');
    }
    function onDisconnect() {
      lastPadCount = -1;
      ctx.setNotice('Gamepad disconnected.');
    }

    padSel.onchange = () => { selectedIndex = Number(padSel.value) || 0; };
    dzIn.oninput = () => {
      const n = dzIn.valueAsNumber;
      if (Number.isFinite(n)) deadzone = Math.max(0, Math.min(0.4, n));
    };
    window.addEventListener('gamepadconnected', onConnect);
    window.addEventListener('gamepaddisconnected', onDisconnect);

    root.append(topRow, readings, stickRow, btnGrid, actions);
    ctx.setNotice('Connect a USB/Bluetooth controller and press any button to wake it up.');
    rafId = requestAnimationFrame(poll);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      window.removeEventListener('gamepadconnected', onConnect);
      window.removeEventListener('gamepaddisconnected', onDisconnect);
    };
  }

  (mmt.panels ??= {})['gamepad-test'] = { mount };
})();

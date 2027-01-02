(() => {
  const mmt = window.MMT;
  const { element, field, button } = mmt.utilities;
  const PALETTE = ['#2563eb', '#0d9488', '#d97706', '#dc2626', '#7c3aed', '#0891b2', '#65a30d', '#e11d48'];

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const SIZE = 400;
    let entries = [];
    let angle = 0;
    let rafId = null;
    let spinning = false;
    let lastWinnerIdx = -1;
    let audioCtx = null;

    const input = field(root, 'Choices (one per line)', {
      rows: 6,
      spellcheck: false
    }, 'textarea');
    input.value = 'Pizza\nTacos\nSushi\nPasta\nBurgers\nSalad';

    const soundWrap = element('label', '');
    soundWrap.style.display = 'inline-flex';
    soundWrap.style.alignItems = 'center';
    soundWrap.style.gap = '6px';
    const soundBox = Object.assign(element('input'), { type: 'checkbox', checked: false });
    soundWrap.append(soundBox, document.createTextNode('Tick sound'));

    const actions = element('div', '', 'panel-actions');
    const spinBtn = button('Spin', () => spin(), true);
    const shuffleBtn = button('Shuffle', () => shuffle());
    const removeBtn = button('Remove winner', () => removeWinner());
    removeBtn.disabled = true;
    actions.append(spinBtn, shuffleBtn, removeBtn);

    const canvas = element('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    canvas.setAttribute('aria-label', 'Random choice wheel');
    canvas.setAttribute('role', 'img');
    canvas.style.maxWidth = '100%';
    canvas.style.width = '320px';
    canvas.style.height = 'auto';
    canvas.style.display = 'block';
    canvas.style.marginInline = 'auto';
    canvas.style.cursor = 'pointer';

    const winnerBanner = element('p', '', 'pdf-status');
    winnerBanner.setAttribute('role', 'status');
    winnerBanner.style.fontWeight = '700';
    winnerBanner.style.fontSize = '1.1rem';
    winnerBanner.style.textAlign = 'center';

    function drawWheel() {
      const pen = canvas.getContext('2d');
      pen.clearRect(0, 0, SIZE, SIZE);
      const cx = SIZE / 2;
      const cy = SIZE / 2;
      const r = SIZE / 2 - 18;
      if (!entries.length) return;
      const arc = (Math.PI * 2) / entries.length;
      for (let i = 0; i < entries.length; i++) {
        const start = angle + i * arc;
        const end = start + arc;
        pen.beginPath();
        pen.moveTo(cx, cy);
        pen.arc(cx, cy, r, start, end);
        pen.closePath();
        pen.fillStyle = PALETTE[i % PALETTE.length];
        pen.fill();
        pen.strokeStyle = '#ffffff';
        pen.lineWidth = 2;
        pen.stroke();

        pen.save();
        pen.translate(cx, cy);
        pen.rotate(start + arc / 2);
        pen.textAlign = 'right';
        pen.textBaseline = 'middle';
        pen.fillStyle = '#ffffff';
        const fontSize = entries.length > 24 ? 11 : entries.length > 12 ? 13 : 16;
        pen.font = '600 ' + fontSize + 'px system-ui, sans-serif';
        const label = entries[i].length > 16 ? entries[i].slice(0, 15) + '…' : entries[i];
        pen.fillText(label, r - 14, 0);
        pen.restore();
      }
      // Center hub
      pen.beginPath();
      pen.arc(cx, cy, 18, 0, Math.PI * 2);
      pen.fillStyle = '#ffffff';
      pen.fill();
      pen.strokeStyle = '#0f172a';
      pen.lineWidth = 3;
      pen.stroke();

      // Top pointer arrow
      pen.beginPath();
      pen.moveTo(cx - 12, 4);
      pen.lineTo(cx + 12, 4);
      pen.lineTo(cx, 28);
      pen.closePath();
      pen.fillStyle = '#0f172a';
      pen.fill();
      pen.strokeStyle = '#ffffff';
      pen.lineWidth = 2;
      pen.stroke();
    }

    function playTick() {
      if (!soundBox.checked) return;
      try {
        audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.frequency.value = 620;
        gain.gain.value = 0.04;
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.025);
      } catch {
        // Ignore audio errors on restricted browsers
      }
    }

    function syncEntries() {
      lastWinnerIdx = -1;
      removeBtn.disabled = true;
      try {
        entries = core.parseEntries(input.value);
        spinBtn.disabled = spinning;
        shuffleBtn.disabled = spinning;
        drawWheel();
        ctx.setNotice(entries.length + ' choices loaded locally.');
      } catch (err) {
        entries = [];
        spinBtn.disabled = true;
        shuffleBtn.disabled = true;
        const pen = canvas.getContext('2d');
        pen.clearRect(0, 0, SIZE, SIZE);
        ctx.setNotice(err.message);
      }
    }

    function spin() {
      if (spinning || entries.length < 2) return;
      spinning = true;
      spinBtn.disabled = true;
      shuffleBtn.disabled = true;
      removeBtn.disabled = true;
      winnerBanner.textContent = 'Spinning…';

      const targetIdx = core.pickSlice(entries.length);
      const tau = Math.PI * 2;
      const arc = tau / entries.length;
      const pointer = -Math.PI / 2;
      // Land safely inside slice center
      const sliceOffset = (targetIdx + 0.5) * arc;
      const targetMod = (((pointer - sliceOffset) % tau) + tau) % tau;
      const currMod = ((angle % tau) + tau) % tau;
      let delta = targetMod - currMod;
      if (delta <= 0) delta += tau;
      const totalRot = angle + tau * 5 + delta;
      const startAngle = angle;
      const duration = 2600;
      const t0 = performance.now();
      let prevSlice = core.winnerIndexForAngle(angle, entries.length);

      function frame(now) {
        const p = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        angle = startAngle + (totalRot - startAngle) * eased;
        drawWheel();
        const curSlice = core.winnerIndexForAngle(angle, entries.length);
        if (curSlice !== prevSlice) {
          prevSlice = curSlice;
          playTick();
        }
        if (p < 1) {
          rafId = requestAnimationFrame(frame);
        } else {
          rafId = null;
          spinning = false;
          spinBtn.disabled = false;
          shuffleBtn.disabled = false;
          lastWinnerIdx = core.winnerIndexForAngle(angle, entries.length);
          removeBtn.disabled = false;
          winnerBanner.textContent = 'Winner: ' + entries[lastWinnerIdx];
          ctx.setNotice('Winner picked uniformly: ' + entries[lastWinnerIdx]);
        }
      }
      rafId = requestAnimationFrame(frame);
    }

    function shuffle() {
      if (spinning || entries.length < 2) return;
      const copy = entries.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = core.pickSlice(i + 1);
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      input.value = copy.join('\n');
      winnerBanner.textContent = '';
      syncEntries();
    }

    function removeWinner() {
      if (spinning || lastWinnerIdx < 0 || lastWinnerIdx >= entries.length) return;
      entries.splice(lastWinnerIdx, 1);
      input.value = entries.join('\n');
      winnerBanner.textContent = '';
      syncEntries();
    }

    input.oninput = syncEntries;
    canvas.onclick = spin;

    root.append(soundWrap, actions, winnerBanner, canvas);
    syncEntries();

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      if (audioCtx) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
      canvas.width = canvas.height = 0;
    };
  }

  (mmt.panels ??= {})['spin-wheel'] = { mount };
})();

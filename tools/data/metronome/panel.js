(() => {
  const mmt = window.MMT;
  const { element, field, button } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    let bpm = 120;
    let sig = '4/4';
    let running = false;
    let beatIndex = 0;
    let nextNoteTime = 0;
    let timerId = null;
    let audioCtx = null;
    let taps = [];
    let dotEls = [];

    const bpmOut = element('output', '120 BPM');
    bpmOut.setAttribute('role', 'status');

    const dotsRow = element('div');
    dotsRow.style.display = 'flex';
    dotsRow.style.justifyContent = 'center';
    dotsRow.style.gap = '10px';
    dotsRow.style.flexWrap = 'wrap';

    const sliderWrap = element('label', 'Tempo (30–260 BPM)');
    const slider = Object.assign(element('input'), {
      type: 'range', min: String(core.MIN_BPM), max: String(core.MAX_BPM), step: '1', value: String(bpm)
    });
    slider.style.width = '100%';
    sliderWrap.append(slider);

    const fields = element('div', '', 'fields');
    const bpmInput = field(fields, 'BPM', {
      type: 'number', min: String(core.MIN_BPM), max: String(core.MAX_BPM), step: '1', value: String(bpm)
    });
    const sigSelect = field(fields, 'Time signature', {}, 'select');
    ['2/4', '3/4', '4/4', '6/8'].forEach(s => sigSelect.add(new Option(s, s, s === sig, s === sig)));

    const nudgeRow = element('div', '', 'panel-actions');
    [-5, -1, 1, 5].forEach(delta => {
      const label = delta > 0 ? '+' + delta : String(delta);
      nudgeRow.append(button(label, () => setBpm(bpm + delta)));
    });

    const actions = element('div', '', 'panel-actions');
    const toggleBtn = button('Start', () => toggle(), true);
    const tapBtn = button('Tap tempo', () => handleTap());
    actions.append(toggleBtn, tapBtn);

    function rebuildDots() {
      const pat = core.beatPattern(sig);
      dotsRow.replaceChildren();
      dotEls = [];
      for (let i = 0; i < pat.beats; i++) {
        const dot = element('div', String(i + 1));
        dot.style.width = '40px';
        dot.style.height = '40px';
        dot.style.borderRadius = '999px';
        dot.style.display = 'grid';
        dot.style.placeItems = 'center';
        dot.style.fontWeight = '700';
        dot.style.border = '2px solid var(--line)';
        dot.style.background = 'var(--surface)';
        dot.style.fontVariantNumeric = 'tabular-nums';
        dotEls.push(dot);
        dotsRow.append(dot);
      }
      beatIndex = 0;
    }

    function highlightDot(idx) {
      const pat = core.beatPattern(sig);
      for (let i = 0; i < dotEls.length; i++) {
        const d = dotEls[i];
        if (i === idx) {
          d.style.background = pat.accents[i] >= 2 ? '#dc2626' : '#2563eb';
          d.style.color = '#ffffff';
          d.style.borderColor = 'transparent';
        } else {
          d.style.background = 'var(--surface)';
          d.style.color = 'inherit';
          d.style.borderColor = 'var(--line)';
        }
      }
    }

    function setBpm(next) {
      bpm = core.clampBpm(next);
      bpmOut.textContent = bpm + ' BPM';
      slider.value = String(bpm);
      bpmInput.value = String(bpm);
    }

    function scheduleClick(time, weight) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.frequency.value = weight >= 2 ? 1000 : weight > 1 ? 820 : 700;
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(weight >= 2 ? 0.28 : 0.16, time + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(time);
      osc.stop(time + 0.05);
    }

    function scheduler() {
      if (!running || !audioCtx) return;
      const lookahead = 0.1;
      const pat = core.beatPattern(sig);
      while (nextNoteTime < audioCtx.currentTime + lookahead) {
        const idx = beatIndex % pat.beats;
        const weight = pat.accents[idx];
        scheduleClick(nextNoteTime, weight);
        const delayMs = Math.max(0, (nextNoteTime - audioCtx.currentTime) * 1000);
        setTimeout(() => {
          if (running) highlightDot(idx);
        }, delayMs);
        const stepSec = (60 / bpm) * (sig === '6/8' ? 0.5 : 1);
        nextNoteTime += stepSec;
        beatIndex = (beatIndex + 1) % pat.beats;
      }
    }

    function start() {
      try {
        audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      } catch {
        ctx.setNotice('AudioContext is unavailable in this browser.');
        return;
      }
      running = true;
      beatIndex = 0;
      nextNoteTime = audioCtx.currentTime + 0.05;
      toggleBtn.textContent = 'Stop';
      timerId = setInterval(scheduler, 25);
      ctx.setNotice('Metronome running at ' + bpm + ' BPM (' + sig + ').');
    }

    function stop() {
      running = false;
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
      toggleBtn.textContent = 'Start';
      highlightDot(-1);
      ctx.setNotice('Metronome stopped.');
    }

    function toggle() {
      if (running) stop();
      else start();
    }

    function handleTap() {
      const now = performance.now();
      if (taps.length && now - taps[taps.length - 1] > 2500) {
        taps = [];
      }
      taps.push(now);
      if (taps.length > 6) taps = taps.slice(-6);
      const next = core.computeTapBpm(taps);
      if (next !== null) {
        setBpm(next);
        ctx.setNotice('Tap tempo detected: ' + next + ' BPM.');
      } else {
        ctx.setNotice('Keep tapping to detect tempo…');
      }
    }

    slider.oninput = () => setBpm(slider.valueAsNumber);
    bpmInput.oninput = () => {
      if (Number.isFinite(bpmInput.valueAsNumber)) setBpm(bpmInput.valueAsNumber);
    };
    sigSelect.onchange = () => {
      sig = sigSelect.value;
      rebuildDots();
      ctx.setNotice('Switched time signature to ' + sig + '.');
    };

    root.append(bpmOut, dotsRow, sliderWrap, fields, nudgeRow, actions);
    rebuildDots();
    ctx.setNotice('Set your BPM or tap tempo, then press Start. Uses local Web Audio.');

    return () => {
      stop();
      if (audioCtx) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
    };
  }

  (mmt.panels ??= {})['metronome'] = { mount };
})();

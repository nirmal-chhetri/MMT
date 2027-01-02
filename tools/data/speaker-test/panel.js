(() => {
  const mmt = window.MMT;
  const { element, button } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    let audioCtx = null;
    let activeOsc = null;
    let activeGain = null;
    let rafId = null;
    let stopTimer = null;

    const statusOut = element('output', 'Ready');
    statusOut.setAttribute('role', 'status');

    const volWrap = element('label', 'Safe volume (5%–50% cap)');
    const volIn = Object.assign(element('input'), {
      type: 'range', min: '0.05', max: '0.5', step: '0.01', value: '0.18'
    });
    volIn.style.width = '100%';
    volWrap.append(volIn);

    const chTitle = element('strong', 'Stereo channel check');
    const chRow = element('div', '', 'panel-actions');
    chRow.append(
      button('Left Channel', () => playTone(440, 'left', 1500), true),
      button('Center Stereo', () => playTone(440, 'center', 1500)),
      button('Right Channel', () => playTone(440, 'right', 1500))
    );

    const presetTitle = element('strong', 'Test tones');
    const presetRow = element('div', '', 'panel-actions');
    for (const p of core.TONE_PRESETS) {
      presetRow.append(button(p.label, () => playTone(p.hz, 'center', 3000)));
    }

    const actions = element('div', '', 'panel-actions');
    const sweepBtn = button('20 Hz – 20 kHz Sweep (8s)', () => runSweep(), true);
    const stopBtn = button('Stop all', () => stopAll());
    actions.append(sweepBtn, stopBtn);

    function ensureAudio() {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) {
          ctx.setNotice('Web Audio is unavailable in this browser.');
          return null;
        }
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }

    function stopAll() {
      if (stopTimer !== null) {
        clearTimeout(stopTimer);
        stopTimer = null;
      }
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (activeOsc) {
        try { activeOsc.stop(); } catch {}
        try { activeOsc.disconnect(); } catch {}
        activeOsc = null;
      }
      if (activeGain) {
        try { activeGain.disconnect(); } catch {}
        activeGain = null;
      }
      statusOut.textContent = 'Stopped';
    }

    function connectChain(ac, channel) {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      gain.gain.value = core.clampVolume(volIn.valueAsNumber);
      osc.connect(gain);
      if (typeof ac.createStereoPanner === 'function') {
        const panner = ac.createStereoPanner();
        panner.pan.value = core.panForChannel(channel);
        gain.connect(panner);
        panner.connect(ac.destination);
      } else {
        gain.connect(ac.destination);
      }
      return { osc, gain };
    }

    function playTone(hz, channel, durationMs) {
      stopAll();
      const ac = ensureAudio();
      if (!ac) return;
      const { osc, gain } = connectChain(ac, channel);
      osc.frequency.value = hz;
      osc.start();
      activeOsc = osc;
      activeGain = gain;
      const chLabel = channel === 'left' ? 'Left' : channel === 'right' ? 'Right' : 'Center';
      statusOut.textContent = chLabel + ' · ' + hz + ' Hz';
      ctx.setNotice('Playing ' + hz + ' Hz sine wave on ' + chLabel.toLowerCase() + ' channel.');
      stopTimer = setTimeout(() => {
        stopAll();
        statusOut.textContent = 'Done';
      }, durationMs);
    }

    function runSweep() {
      stopAll();
      const ac = ensureAudio();
      if (!ac) return;
      const durMs = 8000;
      const { osc, gain } = connectChain(ac, 'center');
      const now = ac.currentTime;
      osc.frequency.setValueAtTime(20, now);
      osc.frequency.exponentialRampToValueAtTime(20000, now + durMs / 1000);
      osc.start(now);
      activeOsc = osc;
      activeGain = gain;

      const t0 = performance.now();
      function frame(ts) {
        const p = Math.min(1, (ts - t0) / durMs);
        statusOut.textContent = core.sweepFrequencyAt(p, 20, 20000) + ' Hz';
        if (p < 1 && activeOsc === osc) {
          rafId = requestAnimationFrame(frame);
        } else {
          rafId = null;
        }
      }
      rafId = requestAnimationFrame(frame);
      ctx.setNotice('Running 8-second logarithmic sweep from 20 Hz to 20 kHz.');
      stopTimer = setTimeout(() => {
        stopAll();
        statusOut.textContent = 'Sweep complete';
      }, durMs + 40);
    }

    volIn.oninput = () => {
      if (activeGain) activeGain.gain.value = core.clampVolume(volIn.valueAsNumber);
    };

    root.append(statusOut, volWrap, chTitle, chRow, presetTitle, presetRow, actions);
    ctx.setNotice('Start at low volume. Audio stays 100% local in your browser.');

    return () => {
      stopAll();
      if (audioCtx) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
    };
  }

  (mmt.panels ??= {})['speaker-test'] = { mount };
})();

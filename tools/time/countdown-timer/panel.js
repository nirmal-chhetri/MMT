(() => {
  const mmt = window.MMT;
  const { element, field, button, clock, duration } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const actions = element('div', '', 'panel-actions');
    const pair = element('div', '', 'pair');
    const inputs = ['Hours', 'Minutes', 'Seconds'].map((label, index) => field(pair, label, {
      type: 'number', value: index === 1 ? '5' : '0', min: 0, max: index ? 59 : 99, step: 1
    }));
    const display = element('div');
    display.setAttribute('role', 'timer');
    const watch = clock(Date.now);
    let target, interval, audio;
    const start = button('Start', toggle, true);
    function reset() {
      clearInterval(interval);
      interval = null;
      watch.reset();
      start.textContent = 'Start';
      for (const input of inputs) input.disabled = false;
      const valid = inputs.every(input => input.validity.valid && Number.isInteger(input.valueAsNumber));
      target = valid ? inputs.reduce((sum, input) => sum * 60 + input.valueAsNumber, 0) * 1000 : 0;
      display.textContent = duration(target);
      start.disabled = !target;
      ctx.setNotice(target ? '' : 'Enter 0–99 hours and 0–59 minutes and seconds. Set at least one second.');
    }
    function tick() {
      const left = target - watch.elapsed();
      if (left > 0) {
        display.textContent = duration(left);
        return;
      }
      reset();
      display.textContent = duration(0);
      ctx.setNotice('Time is up.');
      if (audio?.state === 'running') {
        const tone = audio.createOscillator();
        const gain = audio.createGain();
        gain.gain.value = 0.12;
        tone.connect(gain).connect(audio.destination);
        tone.start();
        tone.stop(audio.currentTime + 0.6);
      }
    }
    function toggle() {
      if (interval) {
        watch.pause();
        clearInterval(interval);
        interval = null;
        start.textContent = 'Resume';
        tick();
        return;
      }
      try {
        audio ??= new AudioContext();
        audio.resume().catch(() => {});
      } catch { /* The visual alert works without audio. */ }
      for (const input of inputs) input.disabled = true;
      ctx.setNotice('');
      start.textContent = 'Pause';
      watch.resume();
      interval = setInterval(tick, 100);
      tick();
    }
    pair.oninput = reset;
    actions.append(start, button('Reset', reset));
    root.append(pair, display, actions, element('p', 'Keep this tab open. The alert uses your browser audio and may be delayed in the background.'));
    reset();
    return () => { clearInterval(interval); audio?.close(); };
  }

  (mmt.panels ??= {})['countdown-timer'] = { mount };
})();

(() => {
  const mmt = window.MMT;
  const { element, button, clock, duration } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const actions = element('div', '', 'panel-actions');
    const display = element('div');
    display.setAttribute('role', 'timer');
    const laps = element('ol');
    const watch = clock(() => performance.now());
    let last = 0, interval;
    const show = () => { display.textContent = duration(watch.elapsed(), true); };
    function stop() {
      watch.pause();
      clearInterval(interval);
      interval = null;
      lap.disabled = true;
      show();
    }
    const start = button('Start', () => {
      if (interval) {
        stop();
        start.textContent = 'Resume';
      } else {
        watch.resume();
        interval = setInterval(show, 32);
        start.textContent = 'Pause';
        lap.disabled = false;
      }
    }, true);
    const lap = button('Lap', () => {
      const total = watch.elapsed();
      laps.append(element('li', duration(total - last, true) + ' · Split ' + duration(total, true)));
      last = total;
    });
    lap.disabled = true;
    actions.append(start, lap, button('Reset', () => {
      stop();
      watch.reset();
      last = 0;
      start.textContent = 'Start';
      laps.replaceChildren();
      show();
    }));
    root.append(display, actions, laps);
    show();
    return stop;
  }

  (mmt.panels ??= {})['stopwatch'] = { mount };
})();

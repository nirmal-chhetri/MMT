(() => {
  // Display coordinates grow downwards. Subtract the visible slope from
  // the current correction, in tenths of a degree, regardless of drag direction.
  function correction(tilt, dx, dy) {
    if (Math.hypot(dx, dy) < 24) throw Error('Trace a longer line across the page.');
    const next = tilt - Math.round(Math.atan(dy / dx) * 1800 / Math.PI);
    if (Math.abs(next) > 150) throw Error('Choose a nearly horizontal line within 15°.');
    return next;
  }

  const api = { correction };
  if (typeof module === 'object') module.exports = api;
  else ((window.MMT ??= {}).cores ??= {})['pdf-straighten'] = api;
})();

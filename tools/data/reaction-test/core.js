(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['reaction-test'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function pickDelayMs(minMs = 1500, maxMs = 4500, draw) {
    const lo = Math.max(0, Math.round(minMs));
    const hi = Math.max(lo, Math.round(maxMs));
    const range = hi - lo + 1;
    const next = draw || (() => {
      const arr = new Uint32Array(1);
      crypto.getRandomValues(arr);
      return arr[0];
    });
    const limit = 2 ** 32 - (2 ** 32 % range);
    let val;
    do { val = next(); } while (val >= limit);
    return lo + (val % range);
  }

  function summarizeTimes(timesMs) {
    const valid = Array.isArray(timesMs)
      ? timesMs.filter(n => typeof n === 'number' && Number.isFinite(n) && n >= 0)
      : [];
    if (!valid.length) {
      return { count: 0, meanMs: 0, medianMs: 0, bestMs: 0, worstMs: 0 };
    }
    const sorted = valid.slice().sort((a, b) => a - b);
    const sum = sorted.reduce((a, b) => a + b, 0);
    const mid = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    return {
      count: sorted.length,
      meanMs: Math.round(sum / sorted.length),
      medianMs: Math.round(median),
      bestMs: Math.round(sorted[0]),
      worstMs: Math.round(sorted[sorted.length - 1])
    };
  }

  function analyzeClickDeltas(deltasMs, thresholdMs = 80) {
    const valid = Array.isArray(deltasMs)
      ? deltasMs.filter(n => typeof n === 'number' && Number.isFinite(n) && n >= 0)
      : [];
    let doubleClicks = 0;
    let minDeltaMs = null;
    for (const d of valid) {
      if (d < thresholdMs) doubleClicks++;
      if (minDeltaMs === null || d < minDeltaMs) minDeltaMs = Math.round(d);
    }
    return {
      totalClicks: valid.length + 1,
      doubleClicks,
      minDeltaMs: minDeltaMs === null ? 0 : minDeltaMs
    };
  }

  return {
    pickDelayMs,
    summarizeTimes,
    analyzeClickDeltas
  };
}));

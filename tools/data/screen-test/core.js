(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['screen-test'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const TEST_PATTERNS = [
    { name: 'Black', hex: '#000000' },
    { name: 'White', hex: '#ffffff' },
    { name: 'Red', hex: '#ff0000' },
    { name: 'Green', hex: '#00ff00' },
    { name: 'Blue', hex: '#0000ff' },
    { name: 'Gray 50%', hex: '#808080' },
    { name: 'Yellow', hex: '#ffff00' },
    { name: 'Cyan', hex: '#00ffff' }
  ];

  function nextPatternIndex(index, delta = 1) {
    const len = TEST_PATTERNS.length;
    const base = Number.isInteger(index) ? index : 0;
    const step = Number.isInteger(delta) ? delta : 1;
    return (((base + step) % len) + len) % len;
  }

  function estimateRefreshRate(deltasMs) {
    if (!Array.isArray(deltasMs)) return 0;
    const valid = deltasMs.filter(d => typeof d === 'number' && Number.isFinite(d) && d >= 1 && d <= 100);
    if (!valid.length) return 0;
    valid.sort((a, b) => a - b);
    const mid = Math.floor(valid.length / 2);
    const median = valid.length % 2 === 1 ? valid[mid] : (valid[mid - 1] + valid[mid]) / 2;
    return Math.round(1000 / median);
  }

  return {
    TEST_PATTERNS,
    nextPatternIndex,
    estimateRefreshRate
  };
}));

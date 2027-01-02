(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['spin-wheel'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function parseEntries(text) {
    if (typeof text !== 'string') throw new Error('Enter choices, one per line.');
    const items = text
      .split(/\r?\n/)
      .map(s => s.trim())
      .filter(Boolean)
      .map(s => s.length > 60 ? s.slice(0, 60) : s);
    if (items.length < 2) throw new Error('Enter at least 2 choices (one per line).');
    if (items.length > 100) throw new Error('Use 100 choices or fewer.');
    return items;
  }

  // Slices start at angle 0 (right) moving clockwise. Pointer sits at top (-PI / 2).
  function winnerIndexForAngle(rotationRad, count) {
    if (!Number.isInteger(count) || count < 1) throw new Error('Count must be a positive integer.');
    const tau = Math.PI * 2;
    const pointer = -Math.PI / 2;
    const rel = (((pointer - rotationRad) % tau) + tau) % tau;
    const arc = tau / count;
    return Math.min(count - 1, Math.floor(rel / arc));
  }

  function pickSlice(count, draw) {
    if (!Number.isInteger(count) || count < 1) throw new Error('Count must be a positive integer.');
    const nextUint32 = draw || (() => {
      const arr = new Uint32Array(1);
      crypto.getRandomValues(arr);
      return arr[0];
    });
    const limit = 2 ** 32 - (2 ** 32 % count);
    let val;
    do { val = nextUint32(); } while (val >= limit);
    return val % count;
  }

  return {
    parseEntries,
    winnerIndexForAngle,
    pickSlice
  };
}));

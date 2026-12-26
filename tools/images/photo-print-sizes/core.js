(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["photo-print-sizes"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const ROWS = [["4×6 in","1200 × 1800 px","102 × 152 mm (3:2 standard photo)"],["5×7 in","1500 × 2100 px","127 × 178 mm (5:7 portrait frame)"],["8×10 in","2400 × 3000 px","203 × 254 mm (4:5 classic portrait)"],["8×12 in","2400 × 3600 px","203 × 305 mm (3:2 uncropped DSLR)"],["11×14 in","3300 × 4200 px","279 × 356 mm (gallery print)"],["12×18 in","3600 × 5400 px","305 × 457 mm (3:2 medium poster)"],["16×20 in","4800 × 6000 px","406 × 508 mm (4:5 wall art)"],["24×36 in","7200 × 10800 px","610 × 914 mm (2:3 large poster)"],["A5 (ISO)","1748 × 2480 px","148 × 210 mm (1:√2)"],["A4 (ISO)","2480 × 3508 px","210 × 297 mm (1:√2 standard sheet)"],["A3 (ISO)","3508 × 4961 px","297 × 420 mm (1:√2 large sheet)"]];
  function lookup(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 512 byte limit.');
    const q = query.trim().toLowerCase().replace(/×/g, 'x');
    if (!q) return ROWS;
    const hits = ROWS.filter(r => r.join(' ').toLowerCase().replace(/×/g, 'x').includes(q));
    if (!hits.length) throw new Error(`No entry matches "${query.trim()}".`);
    return hits;
  }
  function run(input, mode = 'Search') {
    const list = mode === 'Show all' ? ROWS : lookup(input);
    if (mode === 'JSON') return JSON.stringify(list, null, 2);
    return ["PRINT SIZE        300 DPI PIXELS      DIMENSIONS (MM) & RATIO", ...list.map(r => r[0].padEnd(16) + '  ' + r[1].padEnd(18) + '  ' + (r[2] || ''))].join('\n');
  }
  return { MAX_INPUT_BYTES, ROWS, lookup, run, panelConfig: {
    sample: "8x10", modes: ['Search', 'Show all', 'JSON'], code: true,
    placeholder: "Search print size (4x6, 8x10, A4, A3, poster)…", limitText: 'Up to 512 bytes · 100% offline', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

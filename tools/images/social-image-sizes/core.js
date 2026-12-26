(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["social-image-sizes"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const ROWS = [["Open Graph (OG)","1200 × 630 px","1.91:1 · Universal link preview card"],["X / Twitter Card","1200 × 628 px","1.91:1 · summary_large_image"],["X / Twitter Banner","1500 × 500 px","3:1 · Profile header"],["YouTube Thumbnail","1280 × 720 px","16:9 · Min 640px wide, < 2 MB"],["YouTube Banner","2560 × 1440 px","16:9 · Safe center area 1546×423"],["Instagram Square","1080 × 1080 px","1:1 · Classic feed square"],["Instagram Portrait","1080 × 1350 px","4:5 · Max vertical feed visibility"],["Instagram Story","1080 × 1920 px","9:16 · Leave 250px top/bottom safe zone"],["LinkedIn Post","1200 × 627 px","1.91:1 · Link/article share"],["LinkedIn Cover","1584 × 396 px","4:1 · Personal profile banner"]];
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
    return ["PLACEMENT         DIMENSIONS          RATIO & NOTES", ...list.map(r => r[0].padEnd(16) + '  ' + r[1].padEnd(18) + '  ' + (r[2] || ''))].join('\n');
  }
  return { MAX_INPUT_BYTES, ROWS, lookup, run, panelConfig: {
    sample: "Open Graph", modes: ['Search', 'Show all', 'JSON'], code: true,
    placeholder: "Search platform (Open Graph, YouTube, LinkedIn, Instagram, X)…", limitText: 'Up to 512 bytes · 100% offline', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

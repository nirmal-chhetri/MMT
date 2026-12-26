(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["aspect-ratio-list"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const ROWS = [["1:1","1.000 · 1080×1080","Square social posts, avatars, album art"],["4:3","1.333 · 1600×1200","Classic photography, iPad, presentations"],["3:2","1.500 · 6000×4000","35mm DSLR / mirrorless full-frame photos"],["16:10","1.600 · 2560×1600","Productivity laptops & studio monitors"],["16:9","1.778 · 1920×1080","HD / 4K UHD (3840×2160) standard widescreen"],["1.85:1","1.850 · 1998×1080","DCI Flat theatrical cinema"],["21:9 (64:27)","2.370 · 3440×1440","Ultrawide desktop monitors"],["2.39:1","2.390 · 2048×858","Anamorphic CinemaScope widescreen"],["4:5","0.800 · 1080×1350","Vertical portrait feed posts"],["9:16","0.563 · 1080×1920","Vertical mobile video (Reels/Shorts/Stories)"]];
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
    return ["RATIO             DECIMAL / EXAMPLE   COMMON USE", ...list.map(r => r[0].padEnd(16) + '  ' + r[1].padEnd(18) + '  ' + (r[2] || ''))].join('\n');
  }
  return { MAX_INPUT_BYTES, ROWS, lookup, run, panelConfig: {
    sample: "16:9", modes: ['Search', 'Show all', 'JSON'], code: true,
    placeholder: "Search ratio or format (16:9, 9:16, 4:3, cinema, 4K, ultrawide)…", limitText: 'Up to 512 bytes · 100% offline', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

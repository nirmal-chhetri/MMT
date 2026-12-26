(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ico-sizes-ref"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const ROWS = [["16×16 px","Browser tab (ICO)","Classic desktop browser tab icon"],["32×32 px","High-DPI tab (ICO)","Retina desktop tab & taskbar fallback"],["48×48 px","Windows / Google","Google search snippet & Windows shortcut"],["180×180 px","Apple Touch Icon","iOS / iPadOS Home Screen icon (PNG)"],["192×192 px","PWA Manifest","Android Home Screen & Chrome install icon"],["512×512 px","PWA Splash/Store","PWA splash screen & maskable icon (safe zone 80%)"],["1024×1024 px","App Store / macOS","macOS .icns & iOS App Store master asset"],["Scalable SVG","Modern Browsers","icon.svg (supports prefers-color-scheme dark mode)"]];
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
    return ["SIZE / FILE       PLATFORM            PURPOSE", ...list.map(r => r[0].padEnd(16) + '  ' + r[1].padEnd(18) + '  ' + (r[2] || ''))].join('\n');
  }
  return { MAX_INPUT_BYTES, ROWS, lookup, run, panelConfig: {
    sample: "PWA", modes: ['Search', 'Show all', 'JSON'], code: true,
    placeholder: "Search platform (ICO, Apple, PWA, Windows, macOS, SVG)…", limitText: 'Up to 512 bytes · 100% offline', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["html-entity-table"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const ROWS = [["&amp;","&  (U+0026)","Ampersand"],["&lt;","<  (U+003C)","Less-than sign"],["&gt;",">  (U+003E)","Greater-than sign"],["&quot;","\"  (U+0022)","Double quotation mark"],["&apos;","'  (U+0027)","Apostrophe / single quote"],["&nbsp;","␣  (U+00A0)","Non-breaking space"],["&copy;","©  (U+00A9)","Copyright sign"],["&reg;","®  (U+00AE)","Registered trademark"],["&trade;","™  (U+2122)","Trademark symbol"],["&ndash;","–  (U+2013)","En dash"],["&mdash;","—  (U+2014)","Em dash"],["&hellip;","…  (U+2026)","Horizontal ellipsis"],["&euro;","€  (U+20AC)","Euro sign"],["&pound;","£  (U+00A3)","Pound sterling"],["&yen;","¥  (U+00A5)","Yen sign"],["&larr;","←  (U+2190)","Leftwards arrow"],["&rarr;","→  (U+2192)","Rightwards arrow"],["&times;","×  (U+00D7)","Multiplication sign"],["&divide;","÷  (U+00F7)","Division sign"],["&plusmn;","±  (U+00B1)","Plus-minus sign"],["&deg;","°  (U+00B0)","Degree sign"]];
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
    return ["ENTITY            CHAR / CODE         DESCRIPTION", ...list.map(r => r[0].padEnd(16) + '  ' + r[1].padEnd(18) + '  ' + (r[2] || ''))].join('\n');
  }
  return { MAX_INPUT_BYTES, ROWS, lookup, run, panelConfig: {
    sample: "dash", modes: ['Search', 'Show all', 'JSON'], code: true,
    placeholder: "Search entity (amp, nbsp, copy, arrow, dash, quote)…", limitText: 'Up to 512 bytes · 100% offline', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

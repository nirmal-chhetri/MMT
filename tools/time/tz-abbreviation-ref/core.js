(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["tz-abbreviation-ref"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const ROWS = [["UTC","UTC+00:00","Coordinated Universal Time"],["GMT","UTC+00:00","Greenwich Mean Time"],["BST","UTC+01:00","British Summer Time (UK DST; also Bangladesh UTC+06:00)"],["CET","UTC+01:00","Central European Time"],["CEST","UTC+02:00","Central European Summer Time"],["EET","UTC+02:00","Eastern European Time"],["EEST","UTC+03:00","Eastern European Summer Time"],["EST","UTC-05:00","Eastern Standard Time (North America)"],["EDT","UTC-04:00","Eastern Daylight Time (North America)"],["CST (US)","UTC-06:00","Central Standard Time (North America; China CST is UTC+08:00)"],["CDT","UTC-05:00","Central Daylight Time (North America)"],["MST","UTC-07:00","Mountain Standard Time"],["MDT","UTC-06:00","Mountain Daylight Time"],["PST","UTC-08:00","Pacific Standard Time"],["PDT","UTC-07:00","Pacific Daylight Time"],["IST (India)","UTC+05:30","India Standard Time (also Irish UTC+01:00, Israel UTC+02:00)"],["SGT","UTC+08:00","Singapore Time"],["JST","UTC+09:00","Japan Standard Time"],["KST","UTC+09:00","Korea Standard Time"],["AEST","UTC+10:00","Australian Eastern Standard Time"],["AEDT","UTC+11:00","Australian Eastern Daylight Time"],["NZST","UTC+12:00","New Zealand Standard Time"]];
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
    return ["ABBR              OFFSET              FULL NAME (DISAMBIGUATED)", ...list.map(r => r[0].padEnd(16) + '  ' + r[1].padEnd(18) + '  ' + (r[2] || ''))].join('\n');
  }
  return { MAX_INPUT_BYTES, ROWS, lookup, run, panelConfig: {
    sample: "IST", modes: ['Search', 'Show all', 'JSON'], code: true,
    placeholder: "Search abbreviation (IST, CST, EST, PDT, CET, JST, AEST)…", limitText: 'Up to 512 bytes · 100% offline', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

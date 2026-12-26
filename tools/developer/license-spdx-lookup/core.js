(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["license-spdx-lookup"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const ROWS = [["MIT","Permissive","Short notice & warranty disclaimer; commercial use allowed"],["Apache-2.0","Permissive","Includes explicit patent grant & trademark clause"],["BSD-2-Clause","Permissive","Simplified 2-clause copyright notice & disclaimer"],["BSD-3-Clause","Permissive","Adds non-endorsement clause for contributor names"],["ISC","Permissive","Functionally equivalent to MIT / BSD-2-Clause"],["Unlicense","Public Domain","Dedicates work to public domain with no warranty"],["CC0-1.0","Public Domain","Creative Commons Zero waiver (often used for data/docs)"],["MPL-2.0","Weak Copyleft","File-level copyleft; compatible with proprietary projects"],["LGPL-3.0-only","Weak Copyleft","Library-level copyleft; dynamic linking permitted"],["GPL-3.0-only","Strong Copyleft","Derivative works must be distributed under GPL-3.0 + patent grant"],["AGPL-3.0-only","Network Copyleft","Triggers source disclosure for network-hosted modifications"]];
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
    return ["SPDX ID           CATEGORY            KEY TERMS", ...list.map(r => r[0].padEnd(16) + '  ' + r[1].padEnd(18) + '  ' + (r[2] || ''))].join('\n');
  }
  return { MAX_INPUT_BYTES, ROWS, lookup, run, panelConfig: {
    sample: "permissive", modes: ['Search', 'Show all', 'JSON'], code: true,
    placeholder: "Search SPDX ID or trait (MIT, Apache, copyleft, permissive, patent)…", limitText: 'Up to 512 bytes · 100% offline', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

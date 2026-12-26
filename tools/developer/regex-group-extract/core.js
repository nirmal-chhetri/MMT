(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["regex-group-extract"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 32768;
  const enc = new TextEncoder();
  function extractGroups(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 32,768 byte limit.');
    const lines = input.split(/\r?\n/);
    if (lines.length < 2) throw new Error('Line 1: /pattern/flags (e.g., /(?<key>\w+)=(?<val>\w+)/g)\nLines 2+: text to scan.');
    const pm = /^\/(.+)\/([dgimsuvy]*)$/.exec(lines[0].trim());
    if (!pm) throw new Error('Line 1 must be a regex literal like /pattern/g.');
    const flags = pm[2].includes('g') ? pm[2] : pm[2] + 'g';
    let re;
    try { re = new RegExp(pm[1], flags); } catch (e) { throw new Error('Invalid RegExp: ' + e.message); }
    const text = lines.slice(1).join('\n');
    const matches = [];
    for (const m of text.matchAll(re)) {
      matches.push({ match: m[0], index: m.index, captures: m.slice(1), groups: m.groups ? { ...m.groups } : null });
      if (matches.length >= 200) break;
    }
    return { pattern: lines[0].trim(), count: matches.length, matches };
  }
  function run(input, mode = 'Summary') {
    const r = extractGroups(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (!r.count) return 'No matches found.';
    return [`Matches: ${r.count}`, '', ...r.matches.map((m, i) => `#${i+1} @${m.index} "${m.match}" → ${m.groups ? JSON.stringify(m.groups) : JSON.stringify(m.captures)}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, extractGroups, run, panelConfig: { sample: '/(?<key>[a-z]+)=(?<val>\\d+)/g\nport=8080 timeout=30 retries=3', modes: ['Summary', 'JSON'], code: true, placeholder: 'Line 1: /(?<name>...)/g\nLines 2+: target text…', limitText: 'Up to 32,768 bytes · max 200 matches', maxInputBytes: MAX_INPUT_BYTES, run } };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["regex-split-tester"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 32768;
  const enc = new TextEncoder();
  function splitWithRegex(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 32,768 byte limit.');
    const lines = input.split(/\r?\n/);
    if (lines.length < 2) throw new Error('Line 1: /delimiter/flags\nLines 2+: text to split.');
    const pm = /^\/(.+)\/([dgimsuvy]*)$/.exec(lines[0].trim());
    if (!pm) throw new Error('Line 1 must be a regex literal like /[,;]\s*/.');
    let re;
    try { re = new RegExp(pm[1], pm[2]); } catch (e) { throw new Error('Invalid RegExp: ' + e.message); }
    const parts = lines.slice(1).join('\n').split(re, 500);
    return { count: parts.length, parts };
  }
  function run(input, mode = 'Indexed list') {
    const r = splitWithRegex(input);
    if (mode === 'JSON') return JSON.stringify(r.parts, null, 2);
    return [`Tokens: ${r.count}`, '', ...r.parts.map((p, i) => `[${i}] ${JSON.stringify(p)}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, splitWithRegex, run, panelConfig: { sample: '/[,;\\s]+/\nalpha, beta; gamma   delta', modes: ['Indexed list', 'JSON'], code: true, placeholder: 'Line 1: /regex/\nLines 2+: text to split…', limitText: 'Up to 32,768 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));

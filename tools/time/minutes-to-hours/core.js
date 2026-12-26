(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["minutes-to-hours"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const FACTOR = 60;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  const fmt = n => norm0(Number(n.toFixed(6)));
  function convertTime(input, mode = 'minutes → hours') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().replace(/,/g, '');
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) throw new Error('Enter a valid finite number.');
    const v = norm0(Number(s));
    if (!Number.isFinite(v) || Math.abs(v) > 1e12) throw new Error('Value must be between -1e12 and 1e12.');
    const rev = mode === 'hours → minutes';
    const out = rev ? v * FACTOR : v / FACTOR;
    return { input: v, from: rev ? 'hours' : 'minutes', to: rev ? 'minutes' : 'hours', result: fmt(out), exactFactor: FACTOR };
  }
  function run(input, mode = 'minutes → hours') {
    const r = convertTime(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return `${r.input} ${r.from} = ${r.result} ${r.to}\nReference: 1 hour = 60 minutes (exact)`;
  }
  return { MAX_INPUT_BYTES, FACTOR, convertTime, run, panelConfig: {
    sample: "150", modes: ['minutes → hours', 'hours → minutes', 'JSON'], code: true,
    placeholder: 'Enter a number (e.g., 150)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

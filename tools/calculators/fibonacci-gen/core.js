(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["fibonacci-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = (n, d = 6) => {
    const c = cz(n);
    if (c === 0) return '0';
    const a = Math.abs(c);
    if (a >= 1e12 || a < 1e-6) return Number(c.toPrecision(8)).toExponential();
    return String(cz(Number(c.toFixed(d))));
  };
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);
  function checkStr(input, emptyMsg) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error(emptyMsg);
    return t;
  }
  function parseNumToken(raw) {
    const s = raw
      .replace(/^[a-zA-Z0-9 _/()-]*[:=]\s*/, '')
      .replace(/^[$€£¥]/, '')
      .replace(/(?:%|years?|yrs?|months?|mo|days?|hrs?|hours?|mins?|secs?|km|cm|mm|ft|in|kg|lb|lbs|kw|hz|khz|mhz|ghz|deg|°|rad|oz|w|m|s|g)$/i, '')
      .replace(/,/g, '')
      .trim();
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) throw new Error('Invalid number: "' + raw + '".');
    const v = Number(s);
    if (!Number.isFinite(v)) throw new Error('Enter finite numbers.');
    return cz(v);
  }
  function parseNums(t, min, max, usage) {
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < min || parts.length > max) throw new Error(usage);
    return parts.map(parseNumToken);
  }

  function calculate(input, mode = 'Sequence F(0)..F(n)') {
    const t = checkStr(input, 'Enter an integer n from 0 to 500 (e.g., 15).');
    const [n] = parseNums(t, 1, 1, 'Enter a single integer n between 0 and 500.');
    if (!Number.isInteger(n) || n < 0 || n > 500) throw new Error('n must be an integer between 0 and 500.');
    const seq = [0n];
    if (n >= 1) seq.push(1n);
    for (let i = 2; i <= n; i++) seq.push(seq[i - 1] + seq[i - 2]);
    const nth = seq[n];
    const prev = n > 0 ? seq[n - 1] : null;
    const sum = seq.reduce((a, b) => a + b, 0n);
    const ratio = prev && prev > 0n ? cz(Number((nth * 10000000000n) / prev) / 1e10) : null;
    return {
      mode, n, nth: nth.toString(), sum: sum.toString(), ratio,
      sequence: seq.map(x => x.toString())
    };
  }
  function format(input, mode = 'Sequence F(0)..F(n)') {
    const r = calculate(input, mode);
    const lines = [
      'F(' + r.n + ')'.padEnd(Math.max(1, 14 - String(r.n).length)) + ' : ' + r.nth,
      'Sum F(0)..F(' + r.n + ')  : ' + r.sum
    ];
    if (r.ratio !== null) lines.push('Ratio F(n)/F(n-1): ' + r.ratio.toFixed(10));
    if (mode !== 'Nth Term F(n) Only') lines.push('', 'Sequence:', r.sequence.join(', '));
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "15",
      modes: ["Sequence F(0)..F(n)","Nth Term F(n) Only"],
      code: true,
      placeholder: "Enter integer n from 0 to 500 (e.g., 15)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

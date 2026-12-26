(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["factorial-calc"] = factory();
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

  function calculate(input, mode = 'Factorial (n!)') {
    const t = checkStr(input, 'Enter a non-negative integer from 0 to 500 (e.g., 20).').replace(/!+$/, '').trim();
    if (!/^[+-]?\d+$/.test(t)) throw new Error('Enter a valid non-negative integer.');
    const n = cz(Number(t));
    if (!Number.isInteger(n) || n < 0 || n > 500) throw new Error('Integer n must be between 0 and 500.');
    const step = mode === 'Double Factorial (n!!)' ? 2 : 1;
    let res = 1n, log10 = 0;
    for (let k = n; k > 1; k -= step) {
      res *= BigInt(k);
      log10 += Math.log10(k);
    }
    const str = res.toString();
    let zeros = 0;
    for (let i = str.length - 1; i >= 0 && str[i] === '0'; i--) zeros++;
    const exp = Math.floor(log10);
    const mantissa = Math.pow(10, log10 - exp);
    return {
      mode, n, exact: str, digits: str.length, trailingZeros: zeros,
      scientific: n <= 1 ? '1.000000e+0' : mantissa.toFixed(6) + 'e+' + exp
    };
  }
  function format(input, mode = 'Factorial (n!)') {
    const r = calculate(input, mode);
    const sym = mode === 'Double Factorial (n!!)' ? '!!' : '!';
    return [
      'Expression       : ' + r.n + sym,
      'Scientific       : ' + r.scientific,
      'Digit count      : ' + r.digits,
      'Trailing zeros   : ' + r.trailingZeros,
      'Exact value      : ' + r.exact
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "20",
      modes: ["Factorial (n!)","Double Factorial (n!!)"],
      code: true,
      placeholder: "Enter an integer from 0 to 500 (e.g., 20)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["permutations-combinations"] = factory();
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

  function nPrBig(n, r) {
    let res = 1n;
    for (let i = 0; i < r; i++) res *= BigInt(n - i);
    return res;
  }
  function nCrBig(n, r) {
    const k = Math.min(r, n - r);
    let res = 1n;
    for (let i = 1; i <= k; i++) res = (res * BigInt(n - k + i)) / BigInt(i);
    return res;
  }
  function calculate(input, mode = 'Without Repetition (nPr & nCr)') {
    const t = checkStr(input, 'Enter "n, r" (e.g., 10, 3).');
    const [n, r] = parseNums(t, 2, 2, 'Enter 2 non-negative integers: "n, r".');
    if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) {
      throw new Error('n and r must be non-negative integers.');
    }
    if (mode === 'With Repetition (n^r & C(n+r-1,r))') {
      if (n === 0 && r > 0) throw new Error('n must be >= 1 when r > 0 with repetition.');
      if (n > 500 || r > 500) throw new Error('n and r must be <= 500.');
      const perm = BigInt(n) ** BigInt(r);
      const comb = r === 0 ? 1n : nCrBig(n + r - 1, r);
      return { mode, n, r, permutations: perm.toString(), combinations: comb.toString() };
    }
    if (n > 500) throw new Error('n must be <= 500.');
    if (r > n) throw new Error('r cannot exceed n without repetition.');
    const perm = nPrBig(n, r);
    const comb = nCrBig(n, r);
    return { mode, n, r, permutations: perm.toString(), combinations: comb.toString() };
  }
  function format(input, mode = 'Without Repetition (nPr & nCr)') {
    const r = calculate(input, mode);
    const pLabel = mode.startsWith('With ') ? 'Permutations n^r ' : 'Permutations nPr ';
    const cLabel = mode.startsWith('With ') ? 'Combinations rep.' : 'Combinations nCr ';
    return [
      'Parameters (n, r): n = ' + r.n + ', r = ' + r.r,
      pLabel + ': ' + r.permutations,
      cLabel + ': ' + r.combinations
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10, 3",
      modes: ["Without Repetition (nPr & nCr)","With Repetition (n^r & C(n+r-1,r))"],
      code: true,
      placeholder: "Enter \"n, r\" (non-negative integers, e.g., 10, 3)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["boyles-law"] = factory();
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

  function calculate(input, mode = 'Solve P2 (P1, V1, V2)') {
    const t = checkStr(input, 'Enter 3 positive values (e.g., 101.325, 2, 4).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 positive values for P1V1 = P2V2.');
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('Pressure and volume values must be > 0.');
    const p1 = a, v1 = b;
    const v2 = mode.startsWith('Solve V2') ? cz((p1 * v1) / c) : c;
    const p2 = mode.startsWith('Solve V2') ? c : cz((p1 * v1) / c);
    return { mode, p1, v1, p2, v2, pvConstant: cz(p1 * v1), compressionRatio: cz(v1 / v2) };
  }
  function format(input, mode = 'Solve P2 (P1, V1, V2)') {
    const r = calculate(input, mode);
    return [
      'Initial (P1, V1) : ' + fmt(r.p1, 6) + ', ' + fmt(r.v1, 6),
      'Final   (P2, V2) : ' + fmt(r.p2, 6) + ', ' + fmt(r.v2, 6),
      'Constant (P×V)   : ' + fmt(r.pvConstant, 6),
      'Ratio V1 / V2    : ' + fmt(r.compressionRatio, 4) + '×'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "101.325, 2, 4",
      modes: ["Solve P2 (P1, V1, V2)","Solve V2 (P1, V1, P2)"],
      code: true,
      placeholder: "Enter \"P1, V1, V2\" to solve P2 (or \"P1, V1, P2\" to solve V2)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

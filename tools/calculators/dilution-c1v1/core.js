(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["dilution-c1v1"] = factory();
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

  function calculate(input, mode = 'Solve Stock V1 (C1, C2, V2)') {
    const t = checkStr(input, 'Enter 3 positive values (e.g., 10, 2, 500).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 positive values for C1V1 = C2V2.');
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('All values must be greater than 0.');
    let c1, v1, c2, v2;
    if (mode.startsWith('Solve Final C2')) { c1 = a; v1 = b; v2 = c; c2 = cz((c1 * v1) / v2); }
    else if (mode.startsWith('Solve Final V2')) { c1 = a; v1 = b; c2 = c; v2 = cz((c1 * v1) / c2); }
    else { c1 = a; c2 = b; v2 = c; v1 = cz((c2 * v2) / c1); }
    const solventToAdd = cz(v2 - v1);
    return { mode, c1, v1, c2, v2, solventToAdd, dilutionFactor: cz(c1 / c2) };
  }
  function format(input, mode = 'Solve Stock V1 (C1, C2, V2)') {
    const r = calculate(input, mode);
    return [
      'Stock (C1, V1)   : ' + fmt(r.c1, 6) + ' × ' + fmt(r.v1, 6),
      'Final (C2, V2)   : ' + fmt(r.c2, 6) + ' × ' + fmt(r.v2, 6),
      'Solvent to add   : ' + fmt(r.solventToAdd, 6),
      'Dilution factor  : ' + fmt(r.dilutionFactor, 4) + '×'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10, 2, 500",
      modes: ["Solve Stock V1 (C1, C2, V2)","Solve Final C2 (C1, V1, V2)","Solve Final V2 (C1, V1, C2)"],
      code: true,
      placeholder: "Enter \"C1, C2, V2\" to find stock volume V1 (e.g., 10, 2, 500)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

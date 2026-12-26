(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["cap-rate"] = factory();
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

  function calculate(input, mode = 'Cap Rate (noi, propertyValue)') {
    const t = checkStr(input, 'Enter "annualNOI, propertyValue" (e.g., 36000, 450000).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 values for the selected Cap Rate mode.');
    if (a <= 0 || b <= 0) throw new Error('Both values must be greater than 0.');
    let noi, value, capRatePct;
    if (mode === 'Property Value (noi, capRate%)') {
      noi = a; capRatePct = b; value = cz(noi / (capRatePct / 100));
    } else if (mode === 'NOI (propertyValue, capRate%)') {
      value = a; capRatePct = b; noi = cz(value * (capRatePct / 100));
    } else {
      noi = a; value = b; capRatePct = cz((noi / value) * 100);
    }
    return { mode, noi, propertyValue: value, capRatePct, multiplier: cz(value / noi) };
  }
  function format(input, mode = 'Cap Rate (noi, propertyValue)') {
    const r = calculate(input, mode);
    return [
      'Annual NOI       : ' + fm(r.noi),
      'Property value   : ' + fm(r.propertyValue),
      'Cap rate         : ' + fmt(r.capRatePct, 4) + '%',
      'NOI multiple     : ' + fmt(r.multiplier, 2) + '×'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "36000, 450000",
      modes: ["Cap Rate (noi, propertyValue)","Property Value (noi, capRate%)","NOI (propertyValue, capRate%)"],
      code: true,
      placeholder: "Enter \"annualNOI, propertyValue\" (e.g., 36000, 450000)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

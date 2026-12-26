(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["present-value"] = factory();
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

  function calculate(input) {
    const t = checkStr(input, 'Enter "futureValue, discountRate%, periods" (e.g., 10000, 5%, 10).');
    const [fv, ratePct, periods, m = 1] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "futureValue, discountRate%, periods" (optional compounding).');
    if (periods < 0 || periods > 1000 || m <= 0 || m > 365 || ratePct <= -100 || ratePct > 1000) {
      throw new Error('Rate must be > -100%, periods in [0, 1000], and compounding in (0, 365].');
    }
    const factor = Math.pow(1 + (ratePct / 100) / m, periods * m);
    const pv = cz(fv / factor);
    return { futureValue: fv, ratePct, periods, compounding: m, presentValue: pv, discountAmount: cz(fv - pv), discountFactor: cz(1 / factor) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Future value     : ' + fm(r.futureValue),
      'Discount rate    : ' + fmt(r.ratePct, 3) + '% over ' + fmt(r.periods, 2) + ' periods (' + r.compounding + '×/per)',
      'Discount factor  : ' + fmt(r.discountFactor, 6),
      'Present value    : ' + fm(r.presentValue),
      'Total discount   : ' + fm(r.discountAmount)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10000, 5%, 10",
      modes: ["Present Value"],
      code: true,
      placeholder: "Enter \"futureValue, discountRate%, periods\" (optional 4th: compoundsPerPeriod)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

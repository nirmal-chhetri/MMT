(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["bernoulli-pressure"] = factory();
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

  const G = 9.80665;
  function calculate(input) {
    const t = checkStr(input, 'Enter "P1_Pa, v1, h1, v2, h2" (optional 6th: density kg/m³), e.g., 200000, 2, 0, 6, 0, 1000.');
    const [p1, v1, h1, v2, h2, rho = 1000] = parseNums(t, 5, 6, 'Enter 5 or 6 values: "P1_Pa, v1, h1, v2, h2" (optional density).');
    if (rho <= 0) throw new Error('Fluid density must be greater than 0.');
    const dyn1 = 0.5 * rho * v1 * v1, dyn2 = 0.5 * rho * v2 * v2;
    const pot1 = rho * G * h1, pot2 = rho * G * h2;
    const totalHeadPa = cz(p1 + dyn1 + pot1);
    const p2 = cz(totalHeadPa - dyn2 - pot2);
    return { p1, p2, p2Kpa: cz(p2 / 1000), deltaP: cz(p2 - p1), totalHeadPa };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Downstream P2    : ' + fmt(r.p2, 2) + ' Pa (' + fmt(r.p2Kpa, 4) + ' kPa)',
      'Pressure change  : ' + (r.deltaP >= 0 ? '+' : '') + fmt(r.deltaP, 2) + ' Pa',
      'Total head (P0)  : ' + fmt(r.totalHeadPa, 2) + ' Pa'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "200000, 2, 0, 6, 0, 1000",
      modes: ["Solve P2 (Pa)"],
      code: true,
      placeholder: "Enter \"P1_Pa, v1_m_s, h1_m, v2_m_s, h2_m\" (optional 6th: density=1000)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

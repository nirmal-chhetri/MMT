(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["capacitor-series-parallel"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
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
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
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

  const CAP_MULT = { pf: 1e-12, nf: 1e-9, uf: 1e-6, 'µf': 1e-6, mf: 1e-3, f: 1, '': 1e-6 };
  function parseCap(raw) {
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(pF|nF|uF|µF|mF|F)?$/i.exec(raw.trim());
    if (!m) throw new Error('Invalid capacitance: "' + raw + '". Use pF, nF, uF, mF, or F.');
    const v = Number(m[1]);
    if (!Number.isFinite(v) || v <= 0) throw new Error('Capacitance values must be > 0.');
    const unit = (m[2] || '').toLowerCase();
    return v * CAP_MULT[unit];
  }
  function fmtCap(farads) {
    if (farads >= 1) return fmt(farads, 6) + ' F';
    if (farads >= 1e-3) return fmt(farads * 1e3, 6) + ' mF';
    if (farads >= 1e-6) return fmt(farads * 1e6, 6) + ' µF';
    if (farads >= 1e-9) return fmt(farads * 1e9, 6) + ' nF';
    return fmt(farads * 1e12, 6) + ' pF';
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter 1 or more capacitances (e.g., 10uF, 22uF, 47uF).');
    const tokens = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (tokens.length < 1 || tokens.length > 200) throw new Error('Enter between 1 and 200 capacitor values.');
    const farads = tokens.map(parseCap);
    const parallelF = cz(farads.reduce((a, b) => a + b, 0));
    const seriesF = cz(1 / farads.reduce((a, b) => a + 1 / b, 0));
    return { count: farads.length, parallelF, seriesF, parallelFormatted: fmtCap(parallelF), seriesFormatted: fmtCap(seriesF) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Capacitors       : ' + r.count,
      'Parallel (C_par) : ' + r.parallelFormatted + ' (' + fmt(r.parallelF, 6) + ' F)',
      'Series (C_ser)   : ' + r.seriesFormatted + ' (' + fmt(r.seriesF, 6) + ' F)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10uF, 22uF, 47uF",
      modes: ["Series & Parallel"],
      code: true,
      placeholder: "Enter capacitances (e.g., 10uF, 22uF, 47uF or 100nF, 0.1uF)…",
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["resistor-series-parallel"] = factory();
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

  const RES_MULT = { 'mω': 1e-3, m: 1e-3, 'ω': 1, ohm: 1, ohms: 1, '': 1, k: 1e3, 'kω': 1e3, kohm: 1e3, M: 1e6, 'Mω': 1e6, mohm: 1e6, G: 1e9, 'Gω': 1e9 };
  function parseRes(raw) {
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(mΩ|Ω|kΩ|MΩ|GΩ|kohm|mohm|ohms?|k|M|G|m)?$/i.exec(raw.trim());
    if (!m) throw new Error('Invalid resistance: "' + raw + '". Use Ω, k, M, or plain ohms.');
    const v = Number(m[1]);
    if (!Number.isFinite(v) || v <= 0) throw new Error('Resistance values must be > 0.');
    const u = m[2] || '';
    const mult = RES_MULT[u] ?? RES_MULT[u.toLowerCase()];
    if (!mult) throw new Error('Unknown resistance unit "' + u + '".');
    return v * mult;
  }
  function fmtRes(ohms) {
    if (ohms >= 1e6) return fmt(ohms / 1e6, 6) + ' MΩ';
    if (ohms >= 1e3) return fmt(ohms / 1e3, 6) + ' kΩ';
    if (ohms >= 1) return fmt(ohms, 6) + ' Ω';
    return fmt(ohms * 1e3, 6) + ' mΩ';
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter 1 or more resistances (e.g., 1k, 2.2k, 4.7k).');
    const tokens = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (tokens.length < 1 || tokens.length > 200) throw new Error('Enter between 1 and 200 resistor values.');
    const ohms = tokens.map(parseRes);
    const seriesOhm = cz(ohms.reduce((a, b) => a + b, 0));
    const parallelOhm = cz(1 / ohms.reduce((a, b) => a + 1 / b, 0));
    return { count: ohms.length, seriesOhm, parallelOhm, seriesFormatted: fmtRes(seriesOhm), parallelFormatted: fmtRes(parallelOhm) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Resistors        : ' + r.count,
      'Series (R_ser)   : ' + r.seriesFormatted + ' (' + fmt(r.seriesOhm, 4) + ' Ω)',
      'Parallel (R_par) : ' + r.parallelFormatted + ' (' + fmt(r.parallelOhm, 4) + ' Ω)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1k, 2.2k, 4.7k",
      modes: ["Series & Parallel"],
      code: true,
      placeholder: "Enter resistances (e.g., 1k, 2.2k, 4.7k or 100, 220, 330)…",
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

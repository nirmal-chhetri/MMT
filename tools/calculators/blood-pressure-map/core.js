(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["blood-pressure-map"] = factory();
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
    const t = checkStr(input, 'Enter "systolic, diastolic" in mmHg (e.g., 120, 80).');
    const [sys, dia] = parseNums(t, 2, 2, 'Enter 2 positive values: "systolic, diastolic".');
    if (sys <= 0 || dia <= 0 || sys <= dia || sys > 300) throw new Error('Require 0 < diastolic < systolic <= 300 mmHg.');
    const pulsePressure = cz(sys - dia);
    const map = cz(dia + pulsePressure / 3);
    const category = sys >= 180 || dia >= 120 ? 'Hypertensive crisis' : sys >= 140 || dia >= 90 ? 'Hypertension Stage 2' : sys >= 130 || dia >= 80 ? 'Hypertension Stage 1' : sys >= 120 ? 'Elevated' : 'Normal (< 120/80)';
    return { systolic: sys, diastolic: dia, pulsePressure, map, category };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Blood pressure   : ' + fmt(r.systolic, 0) + '/' + fmt(r.diastolic, 0) + ' mmHg',
      'MAP              : ' + fmt(r.map, 2) + ' mmHg (normal ~70–100)',
      'Pulse pressure   : ' + fmt(r.pulsePressure, 1) + ' mmHg',
      'AHA category     : ' + r.category
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "120, 80",
      modes: ["Systolic & Diastolic (mmHg)"],
      code: true,
      placeholder: "Enter \"systolic_mmHg, diastolic_mmHg\" (e.g., 120, 80)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

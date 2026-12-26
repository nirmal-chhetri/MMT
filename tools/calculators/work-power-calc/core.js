(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["work-power-calc"] = factory();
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
    const t = checkStr(input, 'Enter "force_N, distance_m, time_s" (optional 4th: angle_deg), e.g., 100, 15, 5.');
    const [force, distance, time, angleDeg = 0] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "force_N, distance_m, time_s" (optional angle_deg).');
    if (time <= 0) throw new Error('Time must be greater than 0.');
    const cosA = Math.abs(Math.cos((angleDeg * Math.PI) / 180)) < 1e-12 ? 0 : Math.cos((angleDeg * Math.PI) / 180);
    const work = cz(force * distance * cosA);
    const power = cz(work / time);
    return { force, distance, time, angleDeg, work, power, horsepower: cz(power / 745.6998715822702) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Work (W=Fd cos θ): ' + fmt(r.work, 6) + ' J (' + fmt(r.work / 1000, 6) + ' kJ)',
      'Power (P=W/t)    : ' + fmt(r.power, 6) + ' W (' + fmt(r.power / 1000, 6) + ' kW)',
      'Horsepower       : ' + fmt(r.horsepower, 6) + ' hp'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "100, 15, 5",
      modes: ["Work & Power"],
      code: true,
      placeholder: "Enter \"force_N, distance_m, time_s\" (optional 4th: angle_deg)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

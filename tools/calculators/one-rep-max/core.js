(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["one-rep-max"] = factory();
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
    const t = checkStr(input, 'Enter "weight, reps" (e.g., 225, 5).');
    const [weight, reps] = parseNums(t, 2, 2, 'Enter 2 values: "weight, reps".');
    if (weight <= 0 || !Number.isInteger(reps) || reps < 1 || reps > 30) {
      throw new Error('Weight must be > 0 and reps an integer between 1 and 30.');
    }
    const epley = reps === 1 ? weight : cz(weight * (1 + reps / 30));
    const brzycki = reps === 1 ? weight : cz((weight * 36) / (37 - reps));
    const lombardi = reps === 1 ? weight : cz(weight * Math.pow(reps, 0.1));
    const average = cz((epley + brzycki + lombardi) / 3);
    const zones = [95, 90, 85, 80, 75, 70].map(pct => ({ pct, weight: cz((average * pct) / 100) }));
    return { weight, reps, epley, brzycki, lombardi, average, zones };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Input lift       : ' + fmt(r.weight, 2) + ' × ' + r.reps + ' reps',
      'Average 1RM      : ' + fmt(r.average, 2),
      'Epley formula    : ' + fmt(r.epley, 2),
      'Brzycki formula  : ' + fmt(r.brzycki, 2),
      'Lombardi formula : ' + fmt(r.lombardi, 2),
      '',
      'Training loads   : ' + r.zones.map(z => z.pct + '%=' + fmt(z.weight, 1)).join(' | ')
    ];
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "225, 5",
      modes: ["Estimate 1RM"],
      code: true,
      placeholder: "Enter \"weight, reps\" (reps 1–30, e.g., 225, 5)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

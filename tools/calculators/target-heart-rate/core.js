(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["target-heart-rate"] = factory();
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

  const ZONE_DEFS = [
    { zone: 1, name: 'Recovery', lo: 0.5, hi: 0.6 },
    { zone: 2, name: 'Fat burn / Base', lo: 0.6, hi: 0.7 },
    { zone: 3, name: 'Aerobic', lo: 0.7, hi: 0.8 },
    { zone: 4, name: 'Threshold', lo: 0.8, hi: 0.9 },
    { zone: 5, name: 'VO2 Max', lo: 0.9, hi: 1.0 }
  ];
  function calculate(input) {
    const t = checkStr(input, 'Enter "age" or "age, restingHR" (e.g., 35, 62).');
    const nums = parseNums(t, 1, 2, 'Enter 1 or 2 values: "age" (optional restingHR in bpm).');
    const age = nums[0], resting = nums[1];
    if (age < 10 || age > 110) throw new Error('Age must be between 10 and 110 years.');
    const maxHr = cz(220 - age);
    const tanakaMax = cz(208 - 0.7 * age);
    if (resting !== undefined && (resting < 30 || resting >= maxHr)) {
      throw new Error('Resting HR must be between 30 bpm and less than Max HR (' + maxHr + ').');
    }
    const method = resting !== undefined ? 'Karvonen (HRR)' : '% of Max HR';
    const hrr = resting !== undefined ? cz(maxHr - resting) : null;
    const zones = ZONE_DEFS.map(z => ({
      zone: z.zone,
      name: z.name,
      minBpm: Math.round(resting !== undefined ? resting + z.lo * hrr : z.lo * maxHr),
      maxBpm: Math.round(resting !== undefined ? resting + z.hi * hrr : z.hi * maxHr)
    }));
    return { age, restingHr: resting ?? null, maxHr, tanakaMax, hrr, method, zones };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Max HR (220-age) : ' + r.maxHr + ' bpm (Tanaka: ' + fmt(r.tanakaMax, 1) + ' bpm)',
      'Method           : ' + r.method + (r.restingHr !== null ? ' (resting ' + r.restingHr + ' bpm, HRR ' + r.hrr + ')' : ''),
      ''
    ];
    for (const z of r.zones) {
      lines.push('Zone ' + z.zone + ' (' + z.name.padEnd(15) + '): ' + z.minBpm + ' – ' + z.maxBpm + ' bpm');
    }
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "35, 62",
      modes: ["Heart Rate Zones"],
      code: true,
      placeholder: "Enter \"age\" or \"age, restingHR\" (e.g., 35, 62)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

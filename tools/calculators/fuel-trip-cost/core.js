(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["fuel-trip-cost"] = factory();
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

  function calculate(input, mode = 'US (miles, MPG, $/gal)') {
    const t = checkStr(input, 'Enter "distance, efficiency, fuelPrice" (e.g., 350, 32, 3.65).');
    const [dist, eff, price, pax = 1] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "distance, efficiency, fuelPrice" (optional passengers).');
    if (dist < 0 || eff <= 0 || price < 0 || !Number.isInteger(pax) || pax < 1) throw new Error('Distance/price must be >= 0, efficiency > 0, passengers integer >= 1.');
    const metric = mode.startsWith('Metric');
    const fuelNeeded = metric ? cz((dist * eff) / 100) : cz(dist / eff);
    const totalCost = cz(fuelNeeded * price);
    const costPerDist = dist > 0 ? cz(totalCost / dist) : 0;
    return { mode, dist, fuelNeeded, unit: metric ? 'L' : 'gal', distUnit: metric ? 'km' : 'mi', totalCost, costPerPerson: cz(totalCost / pax), costPerDist };
  }
  function format(input, mode = 'US (miles, MPG, $/gal)') {
    const r = calculate(input, mode);
    return [
      'Fuel needed      : ' + fmt(r.fuelNeeded, 3) + ' ' + r.unit,
      'Total fuel cost  : ' + fm(r.totalCost),
      'Cost per ' + r.distUnit.padEnd(7) + ' : ' + fm(r.costPerDist) + '/' + r.distUnit,
      'Per passenger    : ' + fm(r.costPerPerson)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "350, 32, 3.65",
      modes: ["US (miles, MPG, $/gal)","Metric (km, L/100km, $/L)"],
      code: true,
      placeholder: "Enter \"distance, efficiency, fuelPrice\" (optional 4th: passengers)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

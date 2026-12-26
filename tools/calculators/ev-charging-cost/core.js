(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ev-charging-cost"] = factory();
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
    const t = checkStr(input, 'Enter "batteryKwh, startSoc%, endSoc%, ratePerKwh" (optional: chargerKw, eff%).');
    const [cap, startSoc, endSoc, rate, kw = 7.2, effPct = 90] = parseNums(t, 4, 6, 'Enter 4 to 6 values: "batteryKwh, startSoc%, endSoc%, ratePerKwh, chargerKw, eff%".');
    if (cap <= 0 || startSoc < 0 || endSoc > 100 || endSoc <= startSoc || rate < 0 || kw <= 0 || effPct <= 0 || effPct > 100) {
      throw new Error('Check ranges: battery/kW > 0, 0 <= start < end <= 100%, efficiency in (0, 100%].');
    }
    const addedKwh = cz(cap * ((endSoc - startSoc) / 100));
    const wallKwh = cz(addedKwh / (effPct / 100));
    const cost = cz(wallKwh * rate);
    const hours = cz(wallKwh / kw);
    return { addedKwh, wallKwh, cost, hours, minutes: cz(hours * 60), effPct, chargerKw: kw };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Energy to battery: ' + fmt(r.addedKwh, 3) + ' kWh',
      'Wall energy drawn: ' + fmt(r.wallKwh, 3) + ' kWh (' + fmt(r.effPct, 1) + '% eff.)',
      'Charging cost    : ' + fm(r.cost),
      'Estimated time   : ' + fmt(r.hours, 2) + ' hrs (' + fmt(r.minutes, 0) + ' min @ ' + fmt(r.chargerKw, 2) + ' kW)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "75, 20%, 80%, 0.15, 7.2",
      modes: ["EV Charge Session"],
      code: true,
      placeholder: "Enter \"batteryKwh, startSoc%, endSoc%, ratePerKwh\" (optional 5th: chargerKw, 6th: eff%)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

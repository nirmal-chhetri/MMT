(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["solar-panel-sizing"] = factory();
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
    const t = checkStr(input, 'Enter "dailyKwh, peakSunHours" (optional: panelWatts, eff%), e.g., 30, 5, 400, 80%.');
    const [dailyKwh, sunHrs, panelW = 400, effPct = 80] = parseNums(t, 2, 4, 'Enter 2 to 4 positive values: "dailyKwh, peakSunHours, panelW, eff%".');
    if (dailyKwh <= 0 || sunHrs <= 0 || sunHrs > 16 || panelW <= 0 || effPct <= 0 || effPct > 100) {
      throw new Error('Daily kWh/panelW must be > 0, peak sun hours in (0, 16], efficiency in (0, 100%].');
    }
    const requiredKw = cz(dailyKwh / (sunHrs * (effPct / 100)));
    const panelCount = Math.ceil((requiredKw * 1000) / panelW);
    const actualKw = cz((panelCount * panelW) / 1000);
    const estAnnualKwh = cz(actualKw * sunHrs * (effPct / 100) * 365);
    return { dailyKwh, sunHrs, panelW, effPct, requiredKw, panelCount, actualKw, estAnnualKwh };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Required DC size : ' + fmt(r.requiredKw, 3) + ' kW',
      'Panels needed    : ' + r.panelCount + ' × ' + fmt(r.panelW, 0) + ' W = ' + fmt(r.actualKw, 2) + ' kW DC',
      'Est. annual yield: ' + fmt(r.estAnnualKwh, 0) + ' kWh/year'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "30, 5, 400, 80%",
      modes: ["Daily kWh → Solar Array"],
      code: true,
      placeholder: "Enter \"dailyKwh, peakSunHours\" (optional: panelWatts=400, systemEff%=80)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

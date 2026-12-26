(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["bread-baker-pct"] = factory();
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
    const t = checkStr(input, 'Enter "flour_g, hydration%, salt%, yeast%" (e.g., 500, 72%, 2%, 20%).');
    const [flour, waterPct, saltPct = 2, yeastPct = 2] = parseNums(t, 2, 4, 'Enter 2 to 4 values: "flour_g, hydration%, salt%, yeastOrStarter%".');
    if (flour <= 0 || waterPct < 0 || saltPct < 0 || yeastPct < 0) throw new Error('Flour must be > 0 and percentages >= 0.');
    const water = cz((flour * waterPct) / 100);
    const salt = cz((flour * saltPct) / 100);
    const yeast = cz((flour * yeastPct) / 100);
    const totalWeight = cz(flour + water + salt + yeast);
    return { flourG: flour, waterG: water, saltG: salt, yeastG: yeast, totalDoughG: totalWeight, totalPct: cz(100 + waterPct + saltPct + yeastPct) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Flour (100%)     : ' + fmt(r.flourG, 1) + ' g',
      'Water            : ' + fmt(r.waterG, 1) + ' g',
      'Salt             : ' + fmt(r.saltG, 1) + ' g',
      'Yeast / Starter  : ' + fmt(r.yeastG, 1) + ' g',
      'Total dough      : ' + fmt(r.totalDoughG, 1) + ' g (' + fmt(r.totalPct, 1) + '%)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "500, 72%, 2%, 20%",
      modes: ["From Flour Weight (flour g, water%, salt%, starter%)"],
      code: true,
      placeholder: "Enter \"flour_g, hydration%, salt%, yeastOrStarter%\" (e.g., 500, 72%, 2%, 20%)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

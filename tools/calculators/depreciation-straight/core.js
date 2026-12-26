(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["depreciation-straight"] = factory();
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
    const t = checkStr(input, 'Enter "assetCost, salvageValue, usefulLifeYears" (e.g., 25000, 5000, 5).');
    const [cost, salvage, life] = parseNums(t, 3, 3, 'Enter 3 values: "assetCost, salvageValue, usefulLifeYears".');
    if (cost <= 0 || salvage < 0 || salvage > cost) throw new Error('Asset cost must be > 0 and 0 <= salvage <= cost.');
    if (!Number.isInteger(life) || life < 1 || life > 100) throw new Error('Useful life must be an integer between 1 and 100 years.');
    const base = cz(cost - salvage);
    const annual = cz(base / life);
    const ratePct = cz((annual / cost) * 100);
    const schedule = [];
    for (let y = 1; y <= life; y++) {
      const accum = cz(annual * y);
      const book = y === life ? cz(salvage) : cz(cost - accum);
      schedule.push({ year: y, depreciation: annual, accumulated: accum, bookValue: book });
    }
    return { cost, salvage, life, depreciableBase: base, annualDepreciation: annual, monthlyDepreciation: cz(annual / 12), ratePct, schedule };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Depreciable base : ' + fm(r.depreciableBase) + ' (cost ' + fm(r.cost) + ' − salvage ' + fm(r.salvage) + ')',
      'Annual expense   : ' + fm(r.annualDepreciation) + ' (' + fmt(r.ratePct, 2) + '%/yr, ' + fm(r.monthlyDepreciation) + '/mo)',
      '',
      'Year | Expense    | Accum.     | Book Value'
    ];
    const shown = r.schedule.length <= 20 ? r.schedule : [...r.schedule.slice(0, 10), null, ...r.schedule.slice(-2)];
    for (const row of shown) {
      if (!row) { lines.push('...  | ...        | ...        | ...'); continue; }
      lines.push(String(row.year).padEnd(4) + ' | ' + fm(row.depreciation).padStart(10) + ' | ' + fm(row.accumulated).padStart(10) + ' | ' + fm(row.bookValue).padStart(10));
    }
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "25000, 5000, 5",
      modes: ["Straight-Line Schedule"],
      code: true,
      placeholder: "Enter \"assetCost, salvageValue, usefulLifeYears\" (e.g., 25000, 5000, 5)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

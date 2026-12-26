(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["depreciation-declining"] = factory();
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

  function calculate(input, mode = 'Double Declining (200%)') {
    const t = checkStr(input, 'Enter "assetCost, salvageValue, usefulLifeYears" (e.g., 25000, 5000, 5).');
    const nums = parseNums(t, 3, 4, 'Enter 3 or 4 values: "assetCost, salvageValue, usefulLifeYears" (optional factor).');
    const [cost, salvage, life] = nums;
    const factor = nums.length === 4 ? nums[3] : (mode === '150% Declining Balance' ? 1.5 : 2);
    if (cost <= 0 || salvage < 0 || salvage > cost) throw new Error('Asset cost must be > 0 and 0 <= salvage <= cost.');
    if (!Number.isInteger(life) || life < 1 || life > 100 || factor <= 0 || factor > 5) {
      throw new Error('Useful life must be an integer 1–100 and factor in (0, 5].');
    }
    const rate = factor / life;
    let book = cost, accum = 0;
    const schedule = [];
    for (let y = 1; y <= life; y++) {
      const maxDep = Math.max(0, book - salvage);
      const dep = cz(Math.min(book * rate, maxDep));
      accum = cz(accum + dep);
      book = cz(book - dep);
      schedule.push({ year: y, depreciation: dep, accumulated: accum, bookValue: book });
    }
    return { mode, cost, salvage, life, factor, ratePct: cz(rate * 100), totalDepreciation: accum, endingBookValue: book, schedule };
  }
  function format(input, mode = 'Double Declining (200%)') {
    const r = calculate(input, mode);
    const lines = [
      'Annual DB rate   : ' + fmt(r.ratePct, 2) + '% (' + r.factor + '× / ' + r.life + ' yrs)',
      'Total depreciated: ' + fm(r.totalDepreciation) + ' (end book: ' + fm(r.endingBookValue) + ')',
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
      modes: ["Double Declining (200%)","150% Declining Balance"],
      code: true,
      placeholder: "Enter \"assetCost, salvageValue, usefulLifeYears\" (optional 4th: factor)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

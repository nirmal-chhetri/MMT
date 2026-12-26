(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["tip-split-tax"] = factory();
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

  function calculate(input, mode = 'Tip on Pre-Tax Subtotal') {
    const t = checkStr(input, 'Enter "subtotal, tax%, tip%, people" (e.g., 120, 8.5%, 20%, 4).');
    const [subtotal, taxPct, tipPct, people = 1] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "subtotal, tax%, tip%" (optional people).');
    if (subtotal < 0 || taxPct < 0 || tipPct < 0 || !Number.isInteger(people) || people < 1 || people > 1000) {
      throw new Error('Subtotal/tax/tip must be >= 0 and people an integer 1–1000.');
    }
    const tax = cz(subtotal * (taxPct / 100));
    const tipBase = mode.includes('Post-Tax') ? subtotal + tax : subtotal;
    const tip = cz(tipBase * (tipPct / 100));
    const grandTotal = cz(subtotal + tax + tip);
    return { mode, subtotal, tax, tip, grandTotal, people, perPerson: cz(grandTotal / people), tipPerPerson: cz(tip / people) };
  }
  function format(input, mode = 'Tip on Pre-Tax Subtotal') {
    const r = calculate(input, mode);
    return [
      'Subtotal         : ' + fm(r.subtotal),
      'Tax              : ' + fm(r.tax),
      'Tip              : ' + fm(r.tip),
      'Grand total      : ' + fm(r.grandTotal),
      'Per person (' + r.people + ')   : ' + fm(r.perPerson) + ' (tip ' + fm(r.tipPerPerson) + '/ea)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "120, 8.5%, 20%, 4",
      modes: ["Tip on Pre-Tax Subtotal","Tip on Post-Tax Total"],
      code: true,
      placeholder: "Enter \"subtotal, tax%, tip%, people\" (e.g., 120, 8.5%, 20%, 4)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

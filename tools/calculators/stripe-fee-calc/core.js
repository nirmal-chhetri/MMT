(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["stripe-fee-calc"] = factory();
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

  function calculate(input, mode = 'Standard US Card (2.9% + 0.30)') {
    const t = checkStr(input, 'Enter transaction amount (e.g., 100 or 100, 2.9%, 0.30).');
    const nums = parseNums(t, 1, 3, 'Enter 1 to 3 values: "amount" (optional rate%, fixedFee).');
    const amount = nums[0];
    const ratePct = nums[1] ?? (mode.startsWith('International') ? 4.4 : 2.9);
    const fixed = nums[2] ?? 0.30;
    if (amount < 0 || ratePct < 0 || ratePct >= 100 || fixed < 0) throw new Error('Amount/fixed must be >= 0 and rate in [0%, 100%).');
    if (mode === 'Target Net → Gross Charge') {
      const gross = amount === 0 ? 0 : cz((amount + fixed) / (1 - ratePct / 100));
      const fee = cz(gross - amount);
      return { mode, gross, fee, net: amount, ratePct, fixed, effectivePct: gross > 0 ? cz((fee / gross) * 100) : 0 };
    }
    const fee = amount === 0 ? 0 : cz(amount * (ratePct / 100) + fixed);
    const net = cz(amount - fee);
    return { mode, gross: amount, fee, net, ratePct, fixed, effectivePct: amount > 0 ? cz((fee / amount) * 100) : 0 };
  }
  function format(input, mode = 'Standard US Card (2.9% + 0.30)') {
    const r = calculate(input, mode);
    return [
      'Gross charge     : ' + fm(r.gross),
      'Stripe fee       : ' + fm(r.fee) + ' (' + fmt(r.ratePct, 2) + '% + ' + fm(r.fixed) + ')',
      'Net received     : ' + fm(r.net),
      'Effective fee    : ' + fmt(r.effectivePct, 3) + '%'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "100",
      modes: ["Standard US Card (2.9% + 0.30)","International (+1.5% = 4.4% + 0.30)","Target Net → Gross Charge"],
      code: true,
      placeholder: "Enter \"amount\" (optional: customRate%, fixedFee), e.g., 100…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

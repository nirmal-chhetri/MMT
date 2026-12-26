(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["bond-yield-calc"] = factory();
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

  function calculate(input, mode = 'Annual Coupon') {
    const t = checkStr(input, 'Enter "faceValue, couponRate%, marketPrice, years" (e.g., 1000, 5%, 950, 10).');
    const [face, couponPct, price, years] = parseNums(t, 4, 4, 'Enter 4 values: "faceValue, couponRate%, marketPrice, years".');
    if (face <= 0 || couponPct < 0 || price <= 0 || years <= 0 || years > 100) throw new Error('Face, price, and years must be > 0 and coupon >= 0%.');
    const annualCoupon = cz(face * couponPct / 100);
    const currentYieldPct = cz((annualCoupon / price) * 100);
    const freq = mode === 'Semiannual Coupon' ? 2 : 1;
    const n = years * freq, c = annualCoupon / freq;
    let lo = -0.5, hi = 2.0;
    const pv = r => { let s = 0; for (let k = 1; k <= n; k++) s += c / Math.pow(1 + r, k); return s + face / Math.pow(1 + r, n); };
    for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (pv(mid) > price) lo = mid; else hi = mid; }
    const ytmPct = cz(((lo + hi) / 2) * freq * 100);
    const approxYtmPct = cz(((annualCoupon + (face - price) / years) / ((face + price) / 2)) * 100);
    return { mode, face, couponPct, price, years, annualCoupon, currentYieldPct, ytmPct, approxYtmPct };
  }
  function format(input, mode = 'Annual Coupon') {
    const r = calculate(input, mode);
    return [
      'Annual coupon    : ' + fm(r.annualCoupon) + ' (' + fmt(r.couponPct, 3) + '%)',
      'Current yield    : ' + fmt(r.currentYieldPct, 4) + '%',
      'Exact YTM        : ' + fmt(r.ytmPct, 4) + '%',
      'Approx YTM       : ' + fmt(r.approxYtmPct, 4) + '%'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1000, 5%, 950, 10",
      modes: ["Annual Coupon","Semiannual Coupon"],
      code: true,
      placeholder: "Enter \"faceValue, couponRate%, marketPrice, yearsToMaturity\"…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

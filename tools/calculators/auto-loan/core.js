(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["auto-loan"] = factory();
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

  function calculate(input, mode = 'Monthly Payment') {
    const t = checkStr(input, 'Enter "price, downPayment, apr%, months" (e.g., 32000, 5000, 6.5%, 60).');
    const nums = parseNums(t, 4, 5, 'Enter 4 or 5 values: "price, downPayment, apr%, months" (optional salesTax%).');
    const [price, down, apr, months, taxPct = 0] = nums;
    if (price <= 0 || down < 0 || taxPct < 0 || taxPct > 50) throw new Error('Price must be > 0, down payment >= 0, and tax 0–50%.');
    if (apr < 0 || apr > 100 || months <= 0 || months > 360) throw new Error('APR must be 0–100% and term 1–360 months.');
    const taxAmount = cz(price * (taxPct / 100));
    const principal = cz(price + taxAmount - down);
    if (principal < 0) throw new Error('Down payment cannot exceed total vehicle cost.');
    const r = apr / 100 / 12;
    const monthly = principal === 0 ? 0 : (r === 0 ? principal / months : principal * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1));
    const totalPaid = cz(monthly * months);
    const totalInterest = cz(totalPaid - principal);
    return {
      mode, price, downPayment: down, taxAmount, principal, apr, months,
      monthlyPayment: cz(monthly), biweeklyPayment: cz(monthly / 2),
      totalPaid, totalInterest, totalCost: cz(totalPaid + down)
    };
  }
  function format(input, mode = 'Monthly Payment') {
    const r = calculate(input, mode);
    const lines = [
      'Loan principal   : ' + fm(r.principal),
      'Term & APR       : ' + r.months + ' months @ ' + fmt(r.apr, 3) + '%',
      'Monthly payment  : ' + fm(r.monthlyPayment)
    ];
    if (mode === 'Biweekly Summary') lines.push('Biweekly (half)  : ' + fm(r.biweeklyPayment));
    lines.push('Total interest   : ' + fm(r.totalInterest), 'Total loan paid  : ' + fm(r.totalPaid), 'Total cost w/down: ' + fm(r.totalCost));
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "32000, 5000, 6.5%, 60",
      modes: ["Monthly Payment","Biweekly Summary"],
      code: true,
      placeholder: "Enter \"price, downPayment, apr%, months\" (optional 5th: salesTax%)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

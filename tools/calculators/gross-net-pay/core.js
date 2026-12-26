(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["gross-net-pay"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);

  function calculate(input, mode = 'Gross → Net') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "amount, taxRate%" (optional 3rd: fixedDeductions), e.g., 5000, 24%.');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 2 || parts.length > 3) throw new Error('Enter 2 or 3 values: "amount, taxRate%" or "amount, taxRate%, deductions".');
    const [amount, rate, ded = 0] = parts.map(x => {
      const s = x.replace(/^[a-zA-Z ]*[:=]\s*/, '').replace(/^[$€£¥]/, '').replace(/%$/, '').replace(/,/g, '').trim();
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) throw new Error('Invalid number: "' + x + '".');
      return Number(s);
    });
    if (amount < 0 || ded < 0) throw new Error('Amount and deductions cannot be negative.');
    if (rate < 0 || rate >= 100) throw new Error('Tax rate must be >= 0% and less than 100%.');

    let gross, tax, net;
    if (mode === 'Net → Gross') {
      net = cz(amount);
      gross = cz((net + ded) / (1 - rate / 100));
      tax = cz(gross * (rate / 100));
    } else {
      gross = cz(amount);
      tax = cz(gross * (rate / 100));
      net = cz(gross - tax - ded);
    }
    const effRate = gross > 0 ? cz(Number((((gross - net) / gross) * 100).toPrecision(12))) : 0;
    return { mode, gross, tax, deductions: cz(ded), net, effectiveRatePct: effRate };
  }

  function format(input, mode = 'Gross → Net') {
    const r = calculate(input, mode);
    return [
      'Gross pay        : ' + fm(r.gross),
      'Tax withheld     : ' + fm(r.tax),
      'Other deductions : ' + fm(r.deductions),
      'Net take-home    : ' + fm(r.net),
      'Effective rate   : ' + Number(r.effectiveRatePct.toFixed(2)) + '%'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '5000, 24%, 200',
      modes: ['Gross → Net', 'Net → Gross'],
      code: true,
      placeholder: 'Enter "amount, taxRate%" or "amount, taxRate%, deductions"…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

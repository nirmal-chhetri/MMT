(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["mortgage"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "loan, rate%, years" (e.g., 350000, 6.5%, 30).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 3 || parts.length > 4) throw new Error('Enter "loan, annualRate%, years" (optional 4th: downPayment).');

    const nums = parts.map(p => {
      const s = p.replace(/^[a-zA-Z ]*[:=]\s*/, '').replace(/^[$€£¥]/, '').replace(/(?:%|years?|yrs?|y)$/i, '').replace(/,/g, '').trim();
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) throw new Error('Invalid numeric value: "' + p + '".');
      return Number(s);
    });
    const [price, apr, years, down = 0] = nums;
    if (price <= 0 || down < 0 || down >= price) throw new Error('Loan amount must be > 0 and down payment < price.');
    if (apr < 0 || apr > 100) throw new Error('Annual interest rate must be between 0% and 100%.');
    if (years <= 0 || years > 100) throw new Error('Loan term must be between 0 and 100 years.');

    const principal = cz(price - down);
    const n = Math.round(years * 12);
    const r = apr / 100 / 12;
    const monthly = r === 0 ? principal / n : principal * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPaid = monthly * n;
    const totalInterest = totalPaid - principal;
    return {
      principal: cz(principal), apr: cz(apr), years, months: n,
      monthlyPayment: cz(Number(monthly.toFixed(2))),
      totalPaid: cz(Number(totalPaid.toFixed(2))),
      totalInterest: cz(Number(totalInterest.toFixed(2)))
    };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Loan principal   : ' + fm(r.principal),
      'Interest rate    : ' + r.apr + '% APR',
      'Term             : ' + r.years + ' years (' + r.months + ' payments)',
      'Monthly P&I      : ' + fm(r.monthlyPayment),
      'Total interest   : ' + fm(r.totalInterest),
      'Total paid       : ' + fm(r.totalPaid)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '350000, 6.5%, 30',
      modes: ['Monthly Payment'],
      code: true,
      placeholder: 'Enter "loan, rate%, years" (e.g., 350000, 6.5%, 30)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["inflation-impact"] = factory();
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
    if (!t) throw new Error('Enter "amount, inflation%, years" (e.g., 1000, 3%, 10).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 3) throw new Error('Enter 3 values: "amount, inflation%, years".');
    const [amount, rate, years] = parts.map(x => {
      const s = x.replace(/^[a-zA-Z ]*[:=]\s*/, '').replace(/^[$€£¥]/, '').replace(/(?:%|years?|yrs?|y)$/i, '').replace(/,/g, '').trim();
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) throw new Error('Invalid number: "' + x + '".');
      return Number(s);
    });
    if (amount < 0 || years < 0 || years > 200) throw new Error('Amount must be >= 0 and years between 0 and 200.');
    if (rate <= -100 || rate > 1000) throw new Error('Inflation rate must be > -100% and <= 1000%.');
    const factor = Math.pow(1 + rate / 100, years);
    const futureCost = cz(amount * factor);
    const purchasingPower = cz(amount / factor);
    const cumulativePct = cz((factor - 1) * 100);
    return { amount: cz(amount), rate: cz(rate), years: cz(years), futureCost, purchasingPower, cumulativeInflationPct: cumulativePct };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Starting amount  : ' + fm(r.amount),
      'Annual inflation : ' + r.rate + '% for ' + r.years + ' years',
      'Cumulative infl. : ' + Number(r.cumulativeInflationPct.toFixed(2)) + '%',
      'Future cost eq.  : ' + fm(r.futureCost),
      'Purchasing power : ' + fm(r.purchasingPower)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '1000, 3%, 10',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "amount, inflation%, years" (e.g., 1000, 3%, 10)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

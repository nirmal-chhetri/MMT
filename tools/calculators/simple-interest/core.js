(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["simple-interest"] = factory();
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
    if (!t) throw new Error('Enter "principal, rate%, years" (e.g., 5000, 4.5%, 3).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 3) throw new Error('Enter 3 values: "principal, rate%, years".');
    const [p, rate, years] = parts.map(x => {
      const s = x.replace(/^[a-zA-Z ]*[:=]\s*/, '').replace(/^[$€£¥]/, '').replace(/(?:%|years?|yrs?|y)$/i, '').replace(/,/g, '').trim();
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) throw new Error('Invalid number: "' + x + '".');
      return Number(s);
    });
    if (p < 0 || rate < 0 || years < 0) throw new Error('Principal, rate, and years cannot be negative.');
    const interest = cz(p * (rate / 100) * years);
    const total = cz(p + interest);
    return { principal: cz(p), rate: cz(rate), years: cz(years), interest, total, perYear: cz(p * (rate / 100)) };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Principal        : ' + fm(r.principal),
      'Annual rate      : ' + r.rate + '%',
      'Time period      : ' + r.years + ' years',
      'Simple interest  : ' + fm(r.interest),
      'Annual interest  : ' + fm(r.perYear),
      'Final total      : ' + fm(r.total)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '5000, 4.5%, 3',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "principal, rate%, years" (e.g., 5000, 4.5%, 3)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

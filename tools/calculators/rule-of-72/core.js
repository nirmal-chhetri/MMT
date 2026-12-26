(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["rule-of-72"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function calculate(input, mode = 'Rate % → Years to Double') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter an annual return rate % (e.g., 8%) or years in reverse mode.');
    const s = t.replace(/(?:%|years?|yrs?|y)$/i, '').replace(/,/g, '').trim();
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) throw new Error('Enter a valid positive number.');
    const val = Number(s);
    if (!Number.isFinite(val) || val <= 0) throw new Error('Value must be greater than 0.');

    if (mode === 'Years → Required Rate %') {
      const rule72Rate = cz(72 / val);
      const exactRate = cz((Math.pow(2, 1 / val) - 1) * 100);
      return { mode, years: val, rule72Rate: Number(rule72Rate.toFixed(4)), exactRate: Number(exactRate.toFixed(4)) };
    }
    const rule72Years = cz(72 / val);
    const rule70Years = cz(70 / val);
    const exactYears = cz(Math.LN2 / Math.log(1 + val / 100));
    return {
      mode, ratePct: val,
      rule72Years: Number(rule72Years.toFixed(4)),
      rule70Years: Number(rule70Years.toFixed(4)),
      exactYears: Number(exactYears.toFixed(4)),
      diffYears: Number((rule72Years - exactYears).toFixed(4))
    };
  }

  function format(input, mode = 'Rate % → Years to Double') {
    const r = calculate(input, mode);
    if (mode === 'Years → Required Rate %') {
      return [
        'Target doubling  : ' + r.years + ' years',
        'Rule of 72 rate  : ' + r.rule72Rate + '%',
        'Exact CAGR rate  : ' + r.exactRate + '%'
      ].join('\n');
    }
    return [
      'Annual rate      : ' + r.ratePct + '%',
      'Rule of 72 est.  : ' + r.rule72Years + ' years',
      'Rule of 70 est.  : ' + r.rule70Years + ' years',
      'Exact doubling   : ' + r.exactYears + ' years',
      'Rule 72 vs exact : ' + (r.diffYears >= 0 ? '+' : '') + r.diffYears + ' years'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '8%',
      modes: ['Rate % → Years to Double', 'Years → Required Rate %'],
      code: true,
      placeholder: 'Enter annual rate % (e.g., 8%) or years (e.g., 10)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

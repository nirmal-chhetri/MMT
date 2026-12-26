(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["cagr-calculator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);

  function calculate(input, mode = 'Calculate CAGR (start, end, years)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "start, end, years" (e.g., 10000, 16105.1, 5).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 3) throw new Error('Enter 3 values: "start, end, years" (or "start, cagr%, years").');
    const [a, b, years] = parts.map(x => {
      const s = x.replace(/^[a-zA-Z ]*[:=]\s*/, '').replace(/^[$€£¥]/, '').replace(/(?:%|years?|yrs?|y)$/i, '').replace(/,/g, '').trim();
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) throw new Error('Invalid number: "' + x + '".');
      return Number(s);
    });
    if (a <= 0 || years <= 0) throw new Error('Start value and years must be greater than 0.');
    if (mode === 'Project End Value (start, cagr%, years)') {
      if (b <= -100) throw new Error('CAGR must be greater than -100%.');
      const endVal = cz(a * Math.pow(1 + b / 100, years));
      const totalGrowthPct = cz(((endVal - a) / a) * 100);
      return { mode, startValue: a, cagrPct: b, years, endValue: endVal, totalGrowthPct };
    }
    if (b < 0) throw new Error('End value cannot be negative.');
    const cagrPct = b === 0 ? -100 : cz((Math.pow(b / a, 1 / years) - 1) * 100);
    const totalGrowthPct = cz(((b - a) / a) * 100);
    return { mode, startValue: a, endValue: b, years, cagrPct, totalGrowthPct, multiple: cz(b / a) };
  }

  function format(input, mode = 'Calculate CAGR (start, end, years)') {
    const r = calculate(input, mode);
    return [
      'Start value      : ' + fm(r.startValue),
      'End value        : ' + fm(r.endValue),
      'Period           : ' + r.years + ' years',
      'CAGR             : ' + Number(r.cagrPct.toFixed(4)) + '%',
      'Total growth     : ' + Number(r.totalGrowthPct.toFixed(2)) + '%'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '10000, 16105.1, 5',
      modes: ['Calculate CAGR (start, end, years)', 'Project End Value (start, cagr%, years)'],
      code: true,
      placeholder: 'Enter "start, end, years" (e.g., 10000, 16105.1, 5)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

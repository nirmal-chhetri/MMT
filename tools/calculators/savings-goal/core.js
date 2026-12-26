(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["savings-goal"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);

  function calculate(input, mode = 'Time to Goal (goal, monthly, apr%)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "goal, monthly, apr%" (e.g., 25000, 500, 4.5%).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 3) throw new Error('Enter 3 values: "goal, monthly, apr%" or "goal, months, apr%".');
    const [goal, second, apr] = parts.map(x => {
      const s = x.replace(/^[a-zA-Z ]*[:=]\s*/, '').replace(/^[$€£¥]/, '').replace(/(?:%|months?|mo)$/i, '').replace(/,/g, '').trim();
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) throw new Error('Invalid number: "' + x + '".');
      return Number(s);
    });
    if (goal <= 0 || second <= 0) throw new Error('Goal and monthly amount/months must be greater than 0.');
    if (apr < 0 || apr > 100) throw new Error('Annual rate must be between 0% and 100%.');
    const r = apr / 100 / 12;

    if (mode === 'Monthly Needed (goal, months, apr%)') {
      const months = second;
      const monthly = r === 0 ? goal / months : (goal * r) / (Math.pow(1 + r, months) - 1);
      const contributed = monthly * months;
      return {
        mode, goal, months, apr,
        monthlyDeposit: cz(Number(monthly.toFixed(2))),
        totalContributed: cz(Number(contributed.toFixed(2))),
        interestEarned: cz(Number((goal - contributed).toFixed(2)))
      };
    }
    const monthly = second;
    const months = r === 0 ? goal / monthly : Math.log(1 + (goal * r) / monthly) / Math.log(1 + r);
    const monthsCeil = Math.ceil(months);
    const contributed = monthly * months;
    return {
      mode, goal, monthlyDeposit: monthly, apr,
      monthsExact: cz(Number(months.toFixed(2))),
      months: monthsCeil,
      years: cz(Number((months / 12).toFixed(2))),
      totalContributed: cz(Number(contributed.toFixed(2))),
      interestEarned: cz(Number((goal - contributed).toFixed(2)))
    };
  }

  function format(input, mode = 'Time to Goal (goal, monthly, apr%)') {
    const r = calculate(input, mode);
    if (mode === 'Monthly Needed (goal, months, apr%)') {
      return [
        'Savings goal     : ' + fm(r.goal),
        'Timeline         : ' + r.months + ' months @ ' + r.apr + '% APR',
        'Monthly deposit  : ' + fm(r.monthlyDeposit),
        'Total deposits   : ' + fm(r.totalContributed),
        'Interest earned  : ' + fm(r.interestEarned)
      ].join('\n');
    }
    return [
      'Savings goal     : ' + fm(r.goal),
      'Monthly deposit  : ' + fm(r.monthlyDeposit) + ' @ ' + r.apr + '% APR',
      'Time to goal     : ' + r.months + ' months (' + r.years + ' years)',
      'Total deposits   : ' + fm(r.totalContributed),
      'Interest earned  : ' + fm(r.interestEarned)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '25000, 500, 4.5%',
      modes: ['Time to Goal (goal, monthly, apr%)', 'Monthly Needed (goal, months, apr%)'],
      code: true,
      placeholder: 'Enter "goal, monthly, apr%" (e.g., 25000, 500, 4.5%)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['fd-rd-calc'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function round2(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  function calculateFD(opts = {}) {
    const principal = Number(opts.principal);
    const annualRate = Number(opts.annualRate);
    const years = Number(opts.years);
    const n = Number(opts.compoundingPerYear || 4);

    if (!Number.isFinite(principal) || principal <= 0) throw new Error('Enter a positive principal amount.');
    if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 50) throw new Error('Rate must be between 0% and 50%.');
    if (!Number.isFinite(years) || years <= 0 || years > 50) throw new Error('Tenure must be between 0 and 50 years.');
    if (![1, 2, 4, 12].includes(n)) throw new Error('Compounding must be 1, 2, 4 or 12 times per year.');

    const r = annualRate / 100;
    const maturity = r === 0 ? principal : principal * Math.pow(1 + r / n, n * years);
    const interest = maturity - principal;
    const effectiveYieldPct = r === 0 ? 0 : (Math.pow(1 + r / n, n) - 1) * 100;

    const schedule = [];
    const totalYears = Math.ceil(years);
    for (let y = 1; y <= totalYears; y++) {
      const t = Math.min(y, years);
      const val = r === 0 ? principal : principal * Math.pow(1 + r / n, n * t);
      schedule.push({
        year: y,
        invested: round2(principal),
        interest: round2(val - principal),
        balance: round2(val)
      });
    }

    return {
      invested: round2(principal),
      interest: round2(interest),
      maturity: round2(maturity),
      effectiveYieldPct: round2(effectiveYieldPct),
      schedule
    };
  }

  function calculateRD(opts = {}) {
    const monthlyDeposit = Number(opts.monthlyDeposit);
    const annualRate = Number(opts.annualRate);
    const months = Math.round(Number(opts.months));

    if (!Number.isFinite(monthlyDeposit) || monthlyDeposit <= 0) throw new Error('Enter a positive monthly deposit.');
    if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 50) throw new Error('Rate must be between 0% and 50%.');
    if (!Number.isInteger(months) || months < 1 || months > 600) throw new Error('Tenure must be between 1 and 600 months.');

    const r = annualRate / 100;
    const balanceAtMonth = totalM => {
      if (r === 0) return monthlyDeposit * totalM;
      let sum = 0;
      for (let i = 0; i < totalM; i++) {
        const remMonths = totalM - i;
        sum += monthlyDeposit * Math.pow(1 + r / 4, (4 * remMonths) / 12);
      }
      return sum;
    };

    const invested = monthlyDeposit * months;
    const maturity = balanceAtMonth(months);
    const interest = maturity - invested;

    const schedule = [];
    for (let m = 12; m < months; m += 12) {
      const b = balanceAtMonth(m);
      const inv = monthlyDeposit * m;
      schedule.push({
        year: m / 12,
        invested: round2(inv),
        interest: round2(b - inv),
        balance: round2(b)
      });
    }
    if (months % 12 !== 0 || !schedule.length) {
      schedule.push({
        year: Math.ceil(months / 12),
        invested: round2(invested),
        interest: round2(interest),
        balance: round2(maturity)
      });
    }

    return {
      invested: round2(invested),
      interest: round2(interest),
      maturity: round2(maturity),
      schedule
    };
  }

  return {
    calculateFD,
    calculateRD
  };
}));

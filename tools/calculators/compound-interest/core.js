(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['compound-interest'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const FREQUENCIES = Object.assign(Object.create(null), {
    daily: 365,
    monthly: 12,
    quarterly: 4,
    annually: 1
  });
  const encoder = new TextEncoder();

  function parseNum(val, label, fallback) {
    if (val === undefined || val === '') {
      if (fallback !== undefined) return fallback;
      throw new Error(`Enter a valid ${label.toLowerCase()}.`);
    }
    if (typeof val === 'string') {
      if (encoder.encode(val).length > MAX_INPUT_BYTES) {
        throw new Error(`${label} exceeds the 1,024 byte limit.`);
      }
      if (!val.trim()) {
        if (fallback !== undefined) return fallback;
        throw new Error(`Enter a valid ${label.toLowerCase()}.`);
      }
      val = Number(val);
    }
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      throw new Error(`Enter a valid ${label.toLowerCase()}.`);
    }
    return val;
  }

  function cleanZero(n) {
    return n === 0 ? 0 : n;
  }

  function calculateCompoundInterest(options = {}) {
    const principal = parseNum(options.principal, 'Initial principal');
    const annualRate = parseNum(options.annualRate, 'Annual interest rate');
    const years = parseNum(options.years, 'Time period (years)');
    const monthlyContribution = parseNum(options.monthlyContribution, 'Monthly contribution', 0);
    const frequency = options.frequency || 'monthly';

    if (!Object.prototype.hasOwnProperty.call(FREQUENCIES, frequency)) {
      throw new Error('Choose daily, monthly, quarterly, or annually compounding.');
    }
    if (principal < 0 || principal > 1e12) {
      throw new Error('Principal must be between 0 and 1 trillion.');
    }
    if (monthlyContribution < 0 || monthlyContribution > 1e10) {
      throw new Error('Monthly contribution must be between 0 and 10 billion.');
    }
    if (annualRate < 0 || annualRate > 100) {
      throw new Error('Annual interest rate must be between 0% and 100%.');
    }
    if (years <= 0 || years > 100) {
      throw new Error('Time period must be greater than 0 and at most 100 years.');
    }

    const n = FREQUENCIES[frequency];
    const r = annualRate / 100;
    const months = years * 12;

    const fvPrincipal = r === 0 ? principal : principal * Math.pow(1 + r / n, n * years);
    let fvContrib = 0;
    if (monthlyContribution > 0) {
      if (r === 0) {
        fvContrib = monthlyContribution * months;
      } else {
        const rMonth = n === 12 ? r / 12 : Math.pow(1 + r / n, n / 12) - 1;
        fvContrib = monthlyContribution * ((Math.pow(1 + rMonth, months) - 1) / rMonth);
      }
    }

    const futureValue = fvPrincipal + fvContrib;
    const totalContributed = principal + monthlyContribution * months;
    const interestEarned = Math.max(0, futureValue - totalContributed);
    const effectiveAnnualRate = r === 0 ? 0 : (Math.pow(1 + r / n, n) - 1) * 100;

    if (!Number.isFinite(futureValue) || !Number.isFinite(totalContributed)) {
      throw new Error('Result overflowed. Try smaller values or a shorter period.');
    }

    return {
      futureValue: cleanZero(futureValue),
      totalContributed: cleanZero(totalContributed),
      interestEarned: cleanZero(interestEarned),
      effectiveAnnualRate: cleanZero(effectiveAnnualRate),
      frequency,
      periodsPerYear: n
    };
  }

  return {
    MAX_INPUT_BYTES,
    FREQUENCIES,
    calculateCompoundInterest
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['loan-emi'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const MAX_PRINCIPAL = 1e12;
  const MAX_MONTHS = 1200;
  const encoder = new TextEncoder();

  function parseNum(val, label) {
    if (typeof val === 'string') {
      if (encoder.encode(val).length > MAX_INPUT_BYTES) {
        throw new Error(`${label} exceeds the 1,024 byte limit.`);
      }
      if (!val.trim()) throw new Error(`Enter a valid ${label.toLowerCase()}.`);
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

  function calculateLoanEmi(options = {}) {
    const principal = parseNum(options.principal, 'Loan amount');
    const annualRate = parseNum(options.annualRate, 'Annual interest rate');
    const tenure = parseNum(options.tenure, 'Loan tenure');
    const tenureUnit = options.tenureUnit || 'years';

    if (principal <= 0 || principal > MAX_PRINCIPAL) {
      throw new Error('Loan amount must be greater than 0 and at most 1 trillion.');
    }
    if (annualRate < 0 || annualRate > 100) {
      throw new Error('Annual interest rate must be between 0% and 100%.');
    }
    if (tenureUnit !== 'years' && tenureUnit !== 'months') {
      throw new Error('Tenure unit must be years or months.');
    }
    if (tenure <= 0) {
      throw new Error('Loan tenure must be greater than 0.');
    }

    const rawMonths = tenureUnit === 'years' ? tenure * 12 : tenure;
    const months = Math.round(rawMonths);
    if (Math.abs(rawMonths - months) > 1e-6 || months < 1 || months > MAX_MONTHS) {
      throw new Error(`Loan tenure must equal a whole number of months between 1 and ${MAX_MONTHS}.`);
    }

    let monthlyEmi;
    let totalPayment;
    let totalInterest;

    if (annualRate === 0) {
      monthlyEmi = principal / months;
      totalPayment = principal;
      totalInterest = 0;
    } else {
      const r = annualRate / 1200;
      const factor = Math.pow(1 + r, months);
      if (!Number.isFinite(factor)) {
        throw new Error('Interest rate and tenure combination is too large.');
      }
      monthlyEmi = (principal * r * factor) / (factor - 1);
      totalPayment = monthlyEmi * months;
      totalInterest = Math.max(0, totalPayment - principal);
    }

    if (!Number.isFinite(monthlyEmi) || !Number.isFinite(totalPayment)) {
      throw new Error('Try smaller loan values.');
    }

    return {
      principal: cleanZero(principal),
      annualRate: cleanZero(annualRate),
      months,
      monthlyEmi: cleanZero(monthlyEmi),
      totalInterest: cleanZero(totalInterest),
      totalPayment: cleanZero(totalPayment)
    };
  }

  return {
    MAX_INPUT_BYTES,
    MAX_MONTHS,
    calculateLoanEmi
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['sip-calc'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 65536;
  const MODES = ['Monthly SIP', 'Step-up SIP', 'Lumpsum investment'];
  const NUM_RE = /^\d+(?:\.\d+)?$/;

  function parseParts(input, expected, example) {
    const parts = input.split(/[,\s]+/).map(s => s.trim()).filter(Boolean);
    if (parts.length !== expected) {
      throw new Error('Enter ' + expected + ' comma-separated numbers (for example: ' + example + ').');
    }
    return parts.map(p => {
      const cleaned = p.replace(/%$/, '');
      if (!NUM_RE.test(cleaned)) throw new Error('Invalid number "' + p + '". Use non-negative numbers.');
      const n = Number(cleaned);
      if (!Number.isFinite(n)) throw new Error('Numbers must be finite.');
      return n;
    });
  }

  function fmt(n) {
    return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function calcMonthlySip(input) {
    const [monthly, annualRate, years] = parseParts(input, 3, '5000, 12, 10');
    if (monthly <= 0) throw new Error('Monthly investment must be greater than 0.');
    if (annualRate > 100) throw new Error('Annual return rate must be between 0 and 100%.');
    if (!Number.isInteger(years) || years < 1 || years > 60) {
      throw new Error('Duration must be a whole number of years between 1 and 60.');
    }
    const months = years * 12;
    const r = annualRate / 1200;
    const invested = monthly * months;
    const futureValue = r === 0
      ? invested
      : monthly * (((Math.pow(1 + r, months) - 1) / r) * (1 + r));
    const returns = futureValue - invested;
    const multiple = futureValue / invested;
    return [
      'Future value: ' + fmt(futureValue),
      'Total invested: ' + fmt(invested),
      'Estimated returns: ' + fmt(returns),
      'Wealth multiple: ' + multiple.toFixed(2) + '×',
      'Inputs: ' + fmt(monthly) + '/mo · ' + annualRate + '% p.a. · ' + years + ' yr (' + months + ' installments)',
      'Note: Estimate assumes constant return and excludes taxes, expense ratios and inflation.'
    ].join('\n');
  }

  function calcStepUpSip(input) {
    const [monthly, annualRate, years, stepUpPct] = parseParts(input, 4, '5000, 12, 10, 10');
    if (monthly <= 0) throw new Error('Starting monthly investment must be greater than 0.');
    if (annualRate > 100) throw new Error('Annual return rate must be between 0 and 100%.');
    if (stepUpPct > 50) throw new Error('Annual step-up must be between 0 and 50%.');
    if (!Number.isInteger(years) || years < 1 || years > 60) {
      throw new Error('Duration must be a whole number of years between 1 and 60.');
    }
    const r = annualRate / 1200;
    let balance = 0;
    let invested = 0;
    let current = monthly;
    for (let y = 0; y < years; y++) {
      for (let m = 0; m < 12; m++) {
        invested += current;
        balance = (balance + current) * (1 + r);
      }
      current *= 1 + stepUpPct / 100;
    }
    const returns = balance - invested;
    return [
      'Future value (step-up SIP): ' + fmt(balance),
      'Total invested: ' + fmt(invested),
      'Estimated returns: ' + fmt(returns),
      'Wealth multiple: ' + (balance / invested).toFixed(2) + '×',
      'Inputs: ' + fmt(monthly) + '/mo start · +' + stepUpPct + '%/yr · ' + annualRate + '% p.a. · ' + years + ' yr',
      'Note: Estimate assumes constant return and excludes taxes, expense ratios and inflation.'
    ].join('\n');
  }

  function calcLumpsum(input) {
    const [principal, annualRate, years] = parseParts(input, 3, '100000, 12, 10');
    if (principal <= 0) throw new Error('Principal amount must be greater than 0.');
    if (annualRate > 100) throw new Error('Annual return rate must be between 0 and 100%.');
    if (!Number.isInteger(years) || years < 1 || years > 60) {
      throw new Error('Duration must be a whole number of years between 1 and 60.');
    }
    const futureValue = principal * Math.pow(1 + annualRate / 100, years);
    const returns = futureValue - principal;
    return [
      'Future value (lumpsum): ' + fmt(futureValue),
      'Principal invested: ' + fmt(principal),
      'Estimated returns: ' + fmt(returns),
      'Wealth multiple: ' + (futureValue / principal).toFixed(2) + '×',
      'Inputs: ' + fmt(principal) + ' · ' + annualRate + '% p.a. · ' + years + ' yr',
      'Note: Estimate assumes constant return and excludes taxes, expense ratios and inflation.'
    ].join('\n');
  }

  function run(input, mode = MODES[0]) {
    if (typeof input !== 'string') throw new Error('Enter investment values.');
    if (new TextEncoder().encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds 65,536 bytes.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter comma-separated values such as 5000, 12, 10.');
    if (mode === MODES[1]) return calcStepUpSip(trimmed);
    if (mode === MODES[2]) return calcLumpsum(trimmed);
    return calcMonthlySip(trimmed);
  }

  const panelConfig = {
    modes: MODES,
    sample: '5000, 12, 10',
    code: false,
    placeholder: '5000, 12, 10',
    limitText: 'monthly, annual rate %, years (step-up adds annual step-up %)',
    maxInputBytes: MAX_INPUT_BYTES,
    run
  };

  return { MODES, run, panelConfig };
}));

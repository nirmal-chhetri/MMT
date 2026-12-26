(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["break-even"] = factory();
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
    if (!t) throw new Error('Enter "fixedCosts, unitPrice, variableCost" (e.g., 20000, 50, 30).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 3) throw new Error('Enter 3 values: "fixedCosts, unitPrice, variableCost".');
    const [fixed, price, variable] = parts.map(x => {
      const s = x.replace(/^[a-zA-Z ]*[:=]\s*/, '').replace(/^[$€£¥]/, '').replace(/,/g, '').trim();
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) throw new Error('Invalid number: "' + x + '".');
      return Number(s);
    });
    if (fixed < 0 || price <= 0 || variable < 0) throw new Error('Costs must be >= 0 and unit price > 0.');
    const margin = cz(price - variable);
    if (margin <= 0) throw new Error('Unit price must exceed variable cost per unit to break even.');
    const unitsExact = cz(fixed / margin);
    const unitsCeil = Math.ceil(unitsExact);
    const revenue = cz(unitsExact * price);
    const marginRatio = cz((margin / price) * 100);
    return { fixedCosts: cz(fixed), unitPrice: cz(price), variableCost: cz(variable), contributionMargin: margin, marginRatioPct: marginRatio, breakEvenUnits: unitsExact, breakEvenUnitsWhole: unitsCeil, breakEvenRevenue: revenue };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Contribution/unit : ' + fm(r.contributionMargin) + ' (' + Number(r.marginRatioPct.toFixed(2)) + '%)',
      'Break-even units  : ' + r.breakEvenUnitsWhole + ' (exact: ' + Number(r.breakEvenUnits.toFixed(2)) + ')',
      'Break-even rev.   : ' + fm(r.breakEvenRevenue)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '20000, 50, 30',
      modes: ['Break-Even'],
      code: true,
      placeholder: 'Enter "fixedCosts, unitPrice, variableCost" (e.g., 20000, 50, 30)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

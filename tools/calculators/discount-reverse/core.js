(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["discount-reverse"] = factory();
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
    if (!t) throw new Error('Enter "salePrice, discount%" (e.g., 80, 20%).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "salePrice, discount%" (e.g., 80, 20%).');
    const [sale, disc] = parts.map(x => {
      const s = x.replace(/^[a-zA-Z ]*[:=]\s*/, '').replace(/^[$€£¥]/, '').replace(/%$/, '').replace(/,/g, '').trim();
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) throw new Error('Invalid number: "' + x + '".');
      return Number(s);
    });
    if (sale < 0) throw new Error('Sale price cannot be negative.');
    if (disc < 0 || disc >= 100) throw new Error('Discount must be >= 0% and less than 100%.');
    const original = cz(sale / (1 - disc / 100));
    const saved = cz(original - sale);
    return { salePrice: cz(sale), discountPct: cz(disc), originalPrice: original, saved };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Sale price       : ' + fm(r.salePrice),
      'Discount         : ' + r.discountPct + '%',
      'Original price   : ' + fm(r.originalPrice),
      'Amount saved     : ' + fm(r.saved)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '80, 20%',
      modes: ['Reverse Discount'],
      code: true,
      placeholder: 'Enter "salePrice, discount%" (e.g., 80, 20%)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

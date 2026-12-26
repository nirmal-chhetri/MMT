(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores.discount = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const maxInputBytes = 1024;
  const encoder = new TextEncoder();

  function parseNumeric(val) {
    if (typeof val === 'string') {
      if (encoder.encode(val).length > maxInputBytes) {
        throw new Error('Input exceeds 1,024 bytes. Enter a shorter number.');
      }
      if (!val.trim()) throw new Error('Enter a number in each field.');
      val = Number(val);
    }
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      throw new Error('Use a positive price and a discount between 0 and 100%.');
    }
    if (encoder.encode(String(val)).length > maxInputBytes) {
      throw new Error('Input exceeds 1,024 bytes. Enter a shorter number.');
    }
    return val;
  }

  function calculateDiscount(price, percent) {
    const p = parseNumeric(price);
    const pct = parseNumeric(percent);
    if (p < 0 || pct < 0 || pct > 100) {
      throw new Error('Use a positive price and a discount between 0 and 100%.');
    }
    if (p > 1e9 || Math.abs(p * 100 - Math.round(p * 100)) > 0.0001) {
      throw new Error('Use a price up to one billion with at most two decimal places.');
    }
    const cents = Math.round(p * 100);
    const saved = Math.round(cents * pct / 100);
    const finalPrice = (cents - saved) / 100;
    const youSave = saved / 100;
    return {
      'Final price': finalPrice === 0 ? 0 : finalPrice,
      'You save': youSave === 0 ? 0 : youSave
    };
  }

  const panelConfig = {
    kind: 'discount',
    maxInputBytes,
    firstLabel: 'Original price',
    secondLabel: 'Discount (%)',
    defaultFirst: '100',
    defaultSecond: '20',
    run: calculateDiscount
  };

  return { calculateDiscount, maxInputBytes, panelConfig };
}));

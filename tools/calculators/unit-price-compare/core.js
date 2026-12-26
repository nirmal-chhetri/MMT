(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["unit-price-compare"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
  const encoder = new TextEncoder();
  const UNIT_INFO = Object.assign(Object.create(null), {
    g: ['mass', 1], kg: ['mass', 1000], oz: ['mass', 28.349523125], lb: ['mass', 453.59237], lbs: ['mass', 453.59237],
    ml: ['vol', 1], l: ['vol', 1000], floz: ['vol', 29.5735295625], gal: ['vol', 3785.411784],
    ea: ['count', 1], ct: ['count', 1], count: ['count', 1], pcs: ['count', 1], pack: ['count', 1], '': ['count', 1]
  });

  function compare(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const lines = input.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) throw new Error('Enter at least 2 items, one per line (e.g., "Brand A: $4.99 / 500g").');

    const items = [];
    let family = null;
    for (let i = 0; i < lines.length; i++) {
      let label = 'Item ' + (i + 1);
      let rest = lines[i];
      const colon = /^([^:]+):\s*(.+)$/.exec(rest);
      if (colon) { label = colon[1].trim() || label; rest = colon[2].trim(); }
      const m = /^[$€£¥]?(\d+(?:\.\d+)?)\s*(?:\/|per|,)\s*(\d+(?:\.\d+)?)\s*([a-zA-Z ]*)$/.exec(rest);
      if (!m) throw new Error('Line ' + (i + 1) + ' must use "price / qty unit" (e.g., $4.99 / 500g).');
      const price = Number(m[1]), qty = Number(m[2]);
      const uKey = m[3].trim().toLowerCase().replace(/\s+/g, '');
      const info = UNIT_INFO[uKey];
      if (!info) throw new Error('Unknown unit "' + m[3].trim() + '" on line ' + (i + 1) + '.');
      if (price < 0 || qty <= 0) throw new Error('Price must be >= 0 and quantity > 0 on line ' + (i + 1) + '.');
      if (family === null) family = info[0];
      else if (family !== info[0]) throw new Error('All compared items must use compatible units (' + family + ').');
      const baseQty = qty * info[1];
      const perDisplay = family === 'count' ? price / baseQty : (price / baseQty) * 100;
      items.push({ label, price, qty, unit: m[3].trim() || 'ea', unitPrice: Number(perDisplay.toFixed(4)) });
    }
    items.sort((a, b) => a.unitPrice - b.unitPrice);
    const best = items[0].unitPrice;
    const worst = items[items.length - 1].unitPrice;
    const savingsPct = worst > 0 ? Number((((worst - best) / worst) * 100).toFixed(2)) : 0;
    const perLabel = family === 'mass' ? '100 g' : family === 'vol' ? '100 mL' : '1 unit';
    return { family, perLabel, best: items[0], savingsPct, ranked: items };
  }

  function format(input) {
    const r = compare(input);
    const lines = [
      'Best value       : ' + r.best.label + ' (' + r.best.unitPrice.toFixed(4) + ' / ' + r.perLabel + ')',
      'Savings vs worst : ' + r.savingsPct + '%',
      '',
      'Ranked (best to worst)'
    ];
    for (let i = 0; i < r.ranked.length; i++) {
      const it = r.ranked[i];
      lines.push((i + 1) + '. ' + it.label.padEnd(14) + ' | ' + it.price.toFixed(2) + ' / ' + it.qty + ' ' + it.unit + ' → ' + it.unitPrice.toFixed(4) + ' per ' + r.perLabel);
    }
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, compare, format,
    panelConfig: {
      sample: 'Small: $4.99 / 500g\nLarge: $7.49 / 1kg\nBulk: $12.99 / 1.5kg',
      modes: ['Compare Prices'],
      code: true,
      placeholder: 'One item per line: "Brand A: $4.99 / 500g"',
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

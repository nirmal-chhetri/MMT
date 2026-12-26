(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores.percent = factory();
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
      throw new Error('Enter a finite number in each field.');
    }
    if (encoder.encode(String(val)).length > maxInputBytes) {
      throw new Error('Input exceeds 1,024 bytes. Enter a shorter number.');
    }
    return val;
  }

  function calculatePercent(percent, total) {
    const p = parseNumeric(percent);
    const t = parseNumeric(total);
    const prod = p * t;
    const result = Number.isFinite(prod) ? prod / 100 : (p / 100) * t;
    if (!Number.isFinite(result)) {
      throw new Error('Try a smaller number.');
    }
    return result === 0 ? 0 : result;
  }

  const panelConfig = {
    kind: 'percent',
    maxInputBytes,
    firstLabel: 'Percentage (%)',
    secondLabel: 'Of this number',
    defaultFirst: '15',
    defaultSecond: '200',
    run: calculatePercent
  };

  return { calculatePercent, maxInputBytes, panelConfig };
}));

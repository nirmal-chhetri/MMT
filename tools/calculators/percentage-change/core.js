(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['percentage-change'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const encoder = new TextEncoder();

  const cleanZero = n => (n === 0 ? 0 : n);
  const fmt = n => String(Number(cleanZero(n).toPrecision(12)));

  function parsePair(input, hint) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 1,024 byte limit.');
    }
    const cleaned = input.trim().replace(/%/g, '');
    const parts = cleaned.split(/\s+to\s+|\s*->\s*|[\r\n,;]+|\s+/i).filter(Boolean);
    if (parts.length !== 2) {
      throw new Error(`Enter two numbers (${hint}).`);
    }
    const vals = parts.map(p => {
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(p)) {
        throw new Error(`Invalid number "${p}".`);
      }
      const n = Number(p);
      if (!Number.isFinite(n)) throw new Error(`Number "${p}" is out of range.`);
      return cleanZero(n);
    });
    return vals;
  }

  function percentageChange(oldVal, newVal) {
    if (!Number.isFinite(oldVal) || !Number.isFinite(newVal)) throw new Error('Values must be finite numbers.');
    if (oldVal === 0) throw new Error('Original value cannot be 0 (percentage change from 0 is undefined).');
    const diff = newVal - oldVal;
    const percent = (diff / Math.abs(oldVal)) * 100;
    const multiplier = newVal / oldVal;
    if (!Number.isFinite(percent) || !Number.isFinite(multiplier)) throw new Error('Result overflowed finite bounds.');
    const direction = diff > 0 ? 'Increase' : diff < 0 ? 'Decrease' : 'No change';
    return {
      oldValue: cleanZero(oldVal),
      newValue: cleanZero(newVal),
      absoluteChange: cleanZero(diff),
      percentChange: cleanZero(percent),
      multiplier: cleanZero(multiplier),
      direction
    };
  }

  function percentageDifference(a, b) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error('Values must be finite numbers.');
    const absDiff = Math.abs(a - b);
    const avgAbs = (Math.abs(a) + Math.abs(b)) / 2;
    if (avgAbs === 0) {
      return { a: 0, b: 0, absoluteDifference: 0, averageMagnitude: 0, percentDifference: 0 };
    }
    const pct = (absDiff / avgAbs) * 100;
    if (!Number.isFinite(pct)) throw new Error('Result overflowed finite bounds.');
    return {
      a: cleanZero(a),
      b: cleanZero(b),
      absoluteDifference: cleanZero(absDiff),
      averageMagnitude: cleanZero(avgAbs),
      percentDifference: cleanZero(pct)
    };
  }

  function reversePercentage(finalVal, changePercent) {
    if (!Number.isFinite(finalVal) || !Number.isFinite(changePercent)) throw new Error('Values must be finite numbers.');
    const factor = 1 + changePercent / 100;
    if (factor === 0) throw new Error('Cannot reverse a -100% change (original value is indeterminate).');
    const original = finalVal / factor;
    const changeAmount = finalVal - original;
    if (!Number.isFinite(original) || !Number.isFinite(changeAmount)) throw new Error('Result overflowed finite bounds.');
    return {
      finalValue: cleanZero(finalVal),
      changePercent: cleanZero(changePercent),
      originalValue: cleanZero(original),
      changeAmount: cleanZero(changeAmount)
    };
  }

  function runPercentageChange(input, mode = 'Percentage change (old, new)') {
    if (mode === 'Percentage difference (a, b)') {
      const [a, b] = parsePair(input, 'e.g., 80, 100');
      const r = percentageDifference(a, b);
      return [
        `Value A              : ${fmt(r.a)}`,
        `Value B              : ${fmt(r.b)}`,
        `Absolute difference  : ${fmt(r.absoluteDifference)}`,
        `Average magnitude    : ${fmt(r.averageMagnitude)}`,
        `Percentage difference: ${fmt(r.percentDifference)}%`
      ].join('\n');
    }

    if (mode === 'Reverse percentage (final, change%)') {
      const [finalVal, pct] = parsePair(input, 'e.g., 120, 20 or 80, -20');
      const r = reversePercentage(finalVal, pct);
      return [
        `Final value   : ${fmt(r.finalValue)}`,
        `Applied change: ${r.changePercent > 0 ? '+' : ''}${fmt(r.changePercent)}%`,
        `Original value: ${fmt(r.originalValue)}`,
        `Change amount : ${r.changeAmount > 0 ? '+' : ''}${fmt(r.changeAmount)}`
      ].join('\n');
    }

    const [oldVal, newVal] = parsePair(input, 'e.g., 80, 100 or 80 -> 100');
    const r = percentageChange(oldVal, newVal);
    return [
      `Original value   : ${fmt(r.oldValue)}`,
      `New value        : ${fmt(r.newValue)}`,
      `Direction        : ${r.direction}`,
      `Percentage change: ${r.percentChange > 0 ? '+' : ''}${fmt(r.percentChange)}%`,
      `Absolute change  : ${r.absoluteChange > 0 ? '+' : ''}${fmt(r.absoluteChange)}`,
      `Multiplier       : ${fmt(r.multiplier)}×`
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    percentageChange,
    percentageDifference,
    reversePercentage,
    runPercentageChange,
    panelConfig: {
      sample: '80, 100',
      modes: [
        'Percentage change (old, new)',
        'Percentage difference (a, b)',
        'Reverse percentage (final, change%)'
      ],
      code: true,
      placeholder: 'Enter two numbers: "80, 100" (old, new) or "120, 20" (final, change%)…',
      limitText: 'Up to 1,024 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: runPercentageChange
    }
  };
}));

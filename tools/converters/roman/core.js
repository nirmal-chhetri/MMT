(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['roman'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const MIN_VALUE = 1;
  const MAX_VALUE = 3999;
  const encoder = new TextEncoder();

  const TABLE = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
  ];
  const VALUES = Object.assign(Object.create(null), {
    I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000
  });
  const CANONICAL_RE = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;

  function assertSize(input) {
    if (typeof input === 'string' && encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 256 byte limit.');
    }
  }

  function toRoman(input) {
    assertSize(input);
    let n;
    if (typeof input === 'number') {
      n = input;
    } else if (typeof input === 'string') {
      const trimmed = input.trim();
      if (!/^\d+$/.test(trimmed)) {
        throw new Error('Enter a whole number between 1 and 3999.');
      }
      n = Number(trimmed);
    } else {
      throw new TypeError('Input must be a number or string.');
    }
    if (!Number.isInteger(n) || n < MIN_VALUE || n > MAX_VALUE) {
      throw new Error('Roman numerals support whole numbers from 1 to 3999.');
    }
    let rem = n;
    let out = '';
    for (const [val, sym] of TABLE) {
      while (rem >= val) {
        out += sym;
        rem -= val;
      }
    }
    return out;
  }

  function fromRoman(input) {
    if (typeof input !== 'string') throw new TypeError('Roman numeral must be a string.');
    assertSize(input);
    const upper = input.trim().toUpperCase();
    if (!upper || !CANONICAL_RE.test(upper)) {
      throw new Error('Enter a valid canonical Roman numeral (I through MMMCMXCIX; forms like IIII, VV, or IC are invalid).');
    }
    let total = 0;
    for (let i = 0; i < upper.length; i++) {
      const curr = VALUES[upper[i]];
      const next = i + 1 < upper.length ? VALUES[upper[i + 1]] : 0;
      total += curr < next ? -curr : curr;
    }
    if (total < MIN_VALUE || total > MAX_VALUE || toRoman(total) !== upper) {
      throw new Error('Enter a valid canonical Roman numeral (I through MMMCMXCIX).');
    }
    return total;
  }

  function convertRoman(input, mode = 'Auto') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    assertSize(input);
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter an integer (1–3999) or a Roman numeral (e.g., MMXXVI).');

    if (mode === 'Number to Roman') return toRoman(trimmed);
    if (mode === 'Roman to Number') return String(fromRoman(trimmed));
    return /^[+-]?\d/.test(trimmed) ? toRoman(trimmed) : String(fromRoman(trimmed));
  }

  return {
    MAX_INPUT_BYTES,
    MIN_VALUE,
    MAX_VALUE,
    toRoman,
    fromRoman,
    convertRoman,
    panelConfig: {
      sample: '2026',
      modes: ['Auto', 'Number to Roman', 'Roman to Number'],
      placeholder: 'Enter 1–3999 or a Roman numeral (e.g., MMXXVI)…',
      limitText: 'Up to 256 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: convertRoman
    }
  };
}));

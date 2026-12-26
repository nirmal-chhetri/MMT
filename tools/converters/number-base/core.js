(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['number-base'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 4096;
  const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';
  const BASE_NAMES = { 2: 'Binary', 8: 'Octal', 10: 'Decimal', 16: 'Hexadecimal' };
  const encoder = new TextEncoder();

  function parseBigIntBase(input, base = 10) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 4,096 byte limit.');
    }
    const radix = Number(base);
    if (!Number.isInteger(radix) || radix < 2 || radix > 36) {
      throw new Error('Base must be an integer between 2 and 36.');
    }

    let cleaned = input.trim().replace(/[\s_]+/g, '');
    if (!cleaned) throw new Error('Enter an integer to convert.');

    let sign = 1n;
    if (cleaned[0] === '-') {
      sign = -1n;
      cleaned = cleaned.slice(1);
    } else if (cleaned[0] === '+') {
      cleaned = cleaned.slice(1);
    }

    const lower = cleaned.toLowerCase();
    if (radix === 2 && lower.startsWith('0b')) cleaned = lower.slice(2);
    else if (radix === 8 && lower.startsWith('0o')) cleaned = lower.slice(2);
    else if (radix === 16 && lower.startsWith('0x')) cleaned = lower.slice(2);
    else cleaned = lower;

    if (!cleaned) {
      throw new Error('Enter at least one digit after the prefix.');
    }

    const bigBase = BigInt(radix);
    let value = 0n;
    for (const ch of cleaned) {
      const digit = DIGITS.indexOf(ch);
      if (digit === -1 || digit >= radix) {
        const label = BASE_NAMES[radix] || `base ${radix}`;
        throw new Error(`Digit "${ch}" is not valid in ${label}.`);
      }
      value = value * bigBase + BigInt(digit);
    }
    return value * sign;
  }

  function convertBase(input, fromBase = 10) {
    const value = parseBigIntBase(input, fromBase);
    const abs = value < 0n ? -value : value;
    const prefix = value < 0n ? '-' : '';
    const bin = abs.toString(2);

    return {
      Binary: prefix + bin,
      Octal: prefix + abs.toString(8),
      Decimal: value.toString(10),
      Hexadecimal: prefix + abs.toString(16).toUpperCase(),
      'Bit length': bin.length === 1 ? '1 bit' : bin.length + ' bits'
    };
  }

  return {
    MAX_INPUT_BYTES,
    parseBigIntBase,
    convertBase
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['barcode-gen'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  // EAN-13 L/G/R bit patterns (7 modules each)
  const EAN_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  const EAN_G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
  const EAN_R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
  const EAN_PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

  // Standard Code 128 bar/space widths (indices 0..106)
  const CODE128_WIDTHS = [
    '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
    '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
    '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
    '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
    '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
    '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
    '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
    '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
    '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
    '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
    '114131', '311141', '411131', '211412', '211214', '211232', '2331112'
  ];

  // Code 39 narrow/wide patterns (9 elements: bar, space, ...)
  const CODE39_PATTERNS = {
    '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn', '4': 'nnnwwnnnw',
    '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw', '8': 'wnnwnnwnn', '9': 'nnwwnnwnn',
    A: 'wnnnnwnnw', B: 'nnwnnwnnw', C: 'wnwnnwnnn', D: 'nnnnwwnnw', E: 'wnnnwwnnn',
    F: 'nnwnwwnnn', G: 'nnnnnwwnw', H: 'wnnnnwwnn', I: 'nnwnnwwnn', J: 'nnnnwwwnn',
    K: 'wnnnnnnww', L: 'nnwnnnnww', M: 'wnwnnnnwn', N: 'nnnnwnnww', O: 'wnnnwnnwn',
    P: 'nnwnwnnwn', Q: 'nnnnnnwww', R: 'wnnnnnwwn', S: 'nnwnnnwwn', T: 'nnnnwnwwn',
    U: 'wwnnnnnnw', V: 'nwwnnnnnw', W: 'wwwnnnnnn', X: 'nwnnwnnnw', Y: 'wwnnwnnnn',
    Z: 'nwwnwnnnn', '-': 'nwnnnnwnw', '.': 'wwnnnnwnn', ' ': 'nwwnnnwnn', '$': 'nwnwnwnnn',
    '/': 'nwnwnnnwn', '+': 'nwnnnwnwn', '%': 'nnnwnwnwn', '*': 'nwnnwnwnn'
  };

  function escapeXml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function widthsToBits(pattern) {
    let bits = '';
    for (let i = 0; i < pattern.length; i++) {
      bits += (i % 2 === 0 ? '1' : '0').repeat(Number(pattern[i]));
    }
    return bits;
  }

  function ean13CheckDigit(digits12) {
    if (typeof digits12 !== 'string' || !/^\d{12}$/.test(digits12)) {
      throw new Error('EAN-13 check digit requires exactly 12 numeric digits.');
    }
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      sum += Number(digits12[i]) * (i % 2 === 0 ? 1 : 3);
    }
    return String((10 - (sum % 10)) % 10);
  }

  function encodeEan13(input) {
    if (typeof input !== 'string') throw new Error('Enter 12 or 13 digits for EAN-13.');
    const clean = input.trim();
    if (!/^\d{12,13}$/.test(clean)) {
      throw new Error('EAN-13 requires 12 digits (auto check digit) or 13 valid digits.');
    }
    const check = ean13CheckDigit(clean.slice(0, 12));
    if (clean.length === 13 && clean[12] !== check) {
      throw new Error('Invalid EAN-13 check digit. Expected ' + check + ' as the 13th digit.');
    }
    const full = clean.slice(0, 12) + check;
    const parity = EAN_PARITY[Number(full[0])];
    let bits = '101';
    for (let i = 0; i < 6; i++) {
      const d = Number(full[i + 1]);
      bits += parity[i] === 'L' ? EAN_L[d] : EAN_G[d];
    }
    bits += '01010';
    for (let i = 7; i < 13; i++) {
      bits += EAN_R[Number(full[i])];
    }
    bits += '101';
    return { format: 'ean13', text: full, bits };
  }

  function encodeCode128B(text) {
    if (typeof text !== 'string' || text.length === 0) {
      throw new Error('Enter text to encode in Code 128.');
    }
    if (text.length > 64) {
      throw new Error('Code 128 input must be 64 characters or fewer.');
    }
    const codes = [104]; // Start Code B
    let checksum = 104;
    for (let i = 0; i < text.length; i++) {
      const cc = text.charCodeAt(i);
      if (cc < 32 || cc > 126) {
        throw new Error('Code 128B supports printable ASCII characters (32–126) only.');
      }
      const val = cc - 32;
      codes.push(val);
      checksum += val * (i + 1);
    }
    codes.push(checksum % 103);
    codes.push(106); // Stop symbol
    const bits = codes.map(c => widthsToBits(CODE128_WIDTHS[c])).join('');
    return { format: 'code128', text, bits };
  }

  function encodeCode39(text) {
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error('Enter text to encode in Code 39.');
    }
    const upper = text.trim().toUpperCase();
    if (upper.length > 48) {
      throw new Error('Code 39 input must be 48 characters or fewer.');
    }
    if (upper.includes('*')) {
      throw new Error('Code 39 reserves * as the start/stop delimiter.');
    }
    const framed = '*' + upper + '*';
    const parts = [];
    for (let i = 0; i < framed.length; i++) {
      const pattern = CODE39_PATTERNS[framed[i]];
      if (!pattern) {
        throw new Error('Unsupported Code 39 character: ' + framed[i]);
      }
      let seg = '';
      for (let j = 0; j < 9; j++) {
        seg += (j % 2 === 0 ? '1' : '0').repeat(pattern[j] === 'w' ? 2 : 1);
      }
      parts.push(seg);
    }
    return { format: 'code39', text: upper, bits: parts.join('0') };
  }

  function encodeBarcode(format, input) {
    if (format === 'ean13') return encodeEan13(input);
    if (format === 'code39') return encodeCode39(input);
    if (format === 'code128') return encodeCode128B(input);
    throw new Error('Unsupported barcode format.');
  }

  function barcodeRuns(bits) {
    const runs = [];
    let i = 0;
    while (i < bits.length) {
      if (bits[i] !== '1') {
        i++;
        continue;
      }
      let j = i;
      while (j < bits.length && bits[j] === '1') j++;
      runs.push([i, j - i]);
      i = j;
    }
    return runs;
  }

  function barcodeToSvg(encoded, opts = {}) {
    if (!encoded || typeof encoded.bits !== 'string' || !/^[01]+$/.test(encoded.bits)) {
      throw new Error('Invalid encoded barcode data.');
    }
    const moduleWidth = Math.max(1, Math.min(8, Math.round(opts.moduleWidth ?? 2)));
    const barHeight = Math.max(24, Math.min(240, Math.round(opts.barHeight ?? 80)));
    const quiet = Math.max(4, Math.min(24, Math.round(opts.quiet ?? 10)));
    const showText = opts.showText !== false;
    const width = (encoded.bits.length + quiet * 2) * moduleWidth;
    const textSpace = showText ? 22 : 0;
    const height = barHeight + quiet * 2 + textSpace;
    const bars = barcodeRuns(encoded.bits)
      .map(([start, len]) => `  <rect x="${(start + quiet) * moduleWidth}" y="${quiet}" width="${len * moduleWidth}" height="${barHeight}" fill="#000"/>`)
      .join('\n');
    const label = showText
      ? `\n  <text x="${Math.round(width / 2)}" y="${quiet + barHeight + 16}" text-anchor="middle" fill="#000" font-family="ui-monospace, monospace" font-size="14">${escapeXml(encoded.text)}</text>`
      : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">\n  <rect width="${width}" height="${height}" fill="#fff"/>\n${bars}${label}\n</svg>\n`;
  }

  return {
    ean13CheckDigit,
    encodeEan13,
    encodeCode128B,
    encodeCode39,
    encodeBarcode,
    barcodeRuns,
    barcodeToSvg
  };
}));

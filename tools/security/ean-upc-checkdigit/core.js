(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ean-upc-checkdigit"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function gs1CheckDigit(payload) {
    let sum = 0;
    for (let i = payload.length - 1, w = 3; i >= 0; i--, w = w === 3 ? 1 : 3) sum += Number(payload[i]) * w;
    return String((10 - (sum % 10)) % 10);
  }
  const FORMATS = { 8: 'EAN-8 / GTIN-8', 12: 'UPC-A / GTIN-12', 13: 'EAN-13 / GTIN-13', 14: 'GTIN-14' };
  function processGtin(input, mode = 'Validate') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const d = input.trim().replace(/[\s-]+/g, '');
    if (mode === 'Calculate check digit') {
      if (!/^(?:\d{7}|\d{11}|\d{12}|\d{13})$/.test(d)) throw new Error('Enter 7, 11, 12, or 13 payload digits to compute GS1 check digit.');
      const cd = gs1CheckDigit(d);
      return { format: FORMATS[d.length + 1], payload: d, checkDigit: cd, completeCode: d + cd };
    }
    if (!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(d)) throw new Error('Enter a complete 8-, 12-, 13-, or 14-digit EAN/UPC/GTIN code.');
    const exp = gs1CheckDigit(d.slice(0, -1)), actual = d.slice(-1);
    return { format: FORMATS[d.length], code: d, valid: actual === exp, actualCheckDigit: actual, expectedCheckDigit: exp };
  }
  function run(input, mode = 'Validate') {
    const r = processGtin(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (mode === 'Calculate check digit') return `Format     : ${r.format}\nCheck digit: ${r.checkDigit}\nComplete   : ${r.completeCode}`;
    return `Format     : ${r.format}\nValid      : ${r.valid ? 'YES' : 'NO'}\nCheck digit: actual ${r.actualCheckDigit} · expected ${r.expectedCheckDigit}`;
  }
  return { MAX_INPUT_BYTES, gs1CheckDigit, processGtin, run, panelConfig: {
    sample: '4006381333931', modes: ['Validate', 'Calculate check digit', 'JSON'], code: true,
    placeholder: 'EAN-8, UPC-A (12), EAN-13, or GTIN-14 digits…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

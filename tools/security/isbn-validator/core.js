(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["isbn-validator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function check10(core9) {
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += (10 - i) * Number(core9[i]);
    const r = (11 - (sum % 11)) % 11;
    return r === 10 ? 'X' : String(r);
  }
  function check13(core12) {
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += (i % 2 === 0 ? 1 : 3) * Number(core12[i]);
    return String((10 - (sum % 10)) % 10);
  }
  function validateIsbn(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const clean = input.trim().replace(/^ISBN(?:-?1[03])?:?\s*/i, '').replace(/[\s-]+/g, '').toUpperCase();
    if (/^\d{9}[0-9X]$/.test(clean)) {
      const exp = check10(clean.slice(0, 9)), valid = clean[9] === exp;
      const core12 = '978' + clean.slice(0, 9);
      return { format: 'ISBN-10', input: clean, valid, expectedCheck: exp, isbn10: clean.slice(0, 9) + exp, isbn13: core12 + check13(core12) };
    }
    if (/^(?:978|979)\d{10}$/.test(clean)) {
      const exp = check13(clean.slice(0, 12)), valid = clean[12] === exp;
      const isbn10 = clean.startsWith('978') ? clean.slice(3, 12) + check10(clean.slice(3, 12)) : null;
      return { format: 'ISBN-13', input: clean, valid, expectedCheck: exp, isbn13: clean.slice(0, 12) + exp, isbn10 };
    }
    throw new Error('Enter a 10-digit ISBN-10 (ending in 0–9 or X) or 13-digit ISBN-13 (starting with 978 or 979).');
  }
  function run(input, mode = 'Validate & convert') {
    const r = validateIsbn(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Format  : ${r.format}`,
      `Valid   : ${r.valid ? 'YES' : 'NO (expected check digit ' + r.expectedCheck + ')'}`,
      `ISBN-13 : ${r.isbn13}`,
      `ISBN-10 : ${r.isbn10 || 'N/A (979 prefix has no ISBN-10)'}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, validateIsbn, run, panelConfig: {
    sample: '978-0-306-40615-7', modes: ['Validate & convert', 'JSON'], code: true,
    placeholder: 'ISBN-10 (0-306-40615-2) or ISBN-13 (978-0-306-40615-7)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

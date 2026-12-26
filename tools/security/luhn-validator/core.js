(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["luhn-validator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function luhnCheckDigit(payload) {
    let sum = 0;
    for (let i = payload.length - 1, dbl = true; i >= 0; i--, dbl = !dbl) {
      let n = payload.charCodeAt(i) - 48;
      if (dbl) { n *= 2; if (n > 9) n -= 9; }
      sum += n;
    }
    return (10 - (sum % 10)) % 10;
  }
  function validateLuhn(input, mode = 'Validate') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const digits = input.trim().replace(/[\s-]+/g, '');
    if (!/^\d{2,32}$/.test(digits)) throw new Error('Enter 2–32 decimal digits (spaces/hyphens allowed).');
    if (mode === 'Calculate check digit') {
      const cd = luhnCheckDigit(digits);
      return { mode, payload: digits, checkDigit: cd, completeNumber: digits + cd, valid: true };
    }
    const payload = digits.slice(0, -1), actual = Number(digits.slice(-1)), expected = luhnCheckDigit(payload);
    return { mode, digits, length: digits.length, valid: actual === expected, actualCheckDigit: actual, expectedCheckDigit: expected };
  }
  function run(input, mode = 'Validate') {
    const r = validateLuhn(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (mode === 'Calculate check digit') return `Payload    : ${r.payload}\nCheck digit: ${r.checkDigit}\nComplete   : ${r.completeNumber}`;
    return `Valid      : ${r.valid ? 'YES (Luhn mod-10 valid)' : 'NO (checksum mismatch)'}\nLength     : ${r.length} digits\nCheck digit: actual ${r.actualCheckDigit} · expected ${r.expectedCheckDigit}`;
  }
  return { MAX_INPUT_BYTES, luhnCheckDigit, validateLuhn, run, panelConfig: {
    sample: '79927398713', modes: ['Validate', 'Calculate check digit', 'JSON'], code: true,
    placeholder: 'Digits to validate (e.g., 79927398713) or payload without check digit…', limitText: 'Up to 256 bytes · 100% local', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

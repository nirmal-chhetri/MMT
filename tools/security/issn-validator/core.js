(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["issn-validator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function validateIssn(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const clean = input.trim().replace(/^ISSN\s*/i, '').replace(/[\s-]+/g, '').toUpperCase();
    if (!/^\d{7}[0-9X]$/.test(clean)) throw new Error('ISSN must be 7 digits followed by a check digit (0–9 or X), e.g., 0317-8471.');
    let sum = 0;
    for (let i = 0; i < 7; i++) sum += (8 - i) * Number(clean[i]);
    const rem = (11 - (sum % 11)) % 11;
    const expected = rem === 10 ? 'X' : String(rem);
    const actual = clean[7];
    const formatted = clean.slice(0, 4) + '-' + clean.slice(4);
    return { issn: formatted, valid: actual === expected, actualCheckDigit: actual, expectedCheckDigit: expected, corrected: clean.slice(0, 4) + '-' + clean.slice(4, 7) + expected };
  }
  function run(input, mode = 'Validate') {
    const r = validateIssn(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `ISSN       : ${r.issn}`,
      `Valid      : ${r.valid ? 'YES (ISO 3297 Mod-11 valid)' : 'NO (expected ' + r.expectedCheckDigit + ', corrected: ' + r.corrected + ')'}`,
      `Check digit: actual ${r.actualCheckDigit} · expected ${r.expectedCheckDigit}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, validateIssn, run, panelConfig: {
    sample: '0317-8471', modes: ['Validate', 'JSON'], code: true,
    placeholder: 'e.g., 0317-8471 or 2434-561X…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

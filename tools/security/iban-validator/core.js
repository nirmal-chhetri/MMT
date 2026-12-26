(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["iban-validator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const LENS = Object.assign(Object.create(null), {
    AL:28,AD:24,AT:20,AZ:28,BH:22,BY:28,BE:16,BA:20,BR:29,BG:22,CR:22,HR:21,CY:28,CZ:24,DK:18,DO:28,
    EE:20,FO:18,FI:18,FR:27,GE:22,DE:22,GI:23,GR:27,GL:18,GT:28,HU:28,IS:26,IQ:23,IE:22,IL:23,IT:27,
    JO:30,KZ:20,XK:20,KW:30,LV:21,LB:28,LI:21,LT:20,LU:20,MT:31,MR:27,MU:30,MD:24,MC:27,ME:22,NL:18,
    MK:19,NO:15,PK:24,PS:29,PL:28,PT:25,QA:29,RO:24,SM:27,SA:24,RS:22,SK:24,SI:19,ES:24,SE:24,CH:21,
    TN:24,TR:26,UA:29,AE:23,GB:22,VG:24
  });
  function mod97(iban) {
    const moved = iban.slice(4) + iban.slice(0, 4);
    let numStr = '';
    for (const ch of moved) numStr += ch >= 'A' && ch <= 'Z' ? String(ch.charCodeAt(0) - 55) : ch;
    return Number(BigInt(numStr) % 97n);
  }
  function validateIban(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const clean = input.trim().replace(/[\s-]+/g, '').toUpperCase();
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(clean)) {
      return { valid: false, iban: clean, reason: 'IBAN must start with 2-letter country code, 2 check digits, and 11–30 alphanumeric BBAN chars.' };
    }
    const cc = clean.slice(0, 2), expectedLen = LENS[cc];
    if (expectedLen && clean.length !== expectedLen) {
      return { valid: false, iban: clean, country: cc, reason: `Country "${cc}" requires ${expectedLen} characters (got ${clean.length}).` };
    }
    const rem = mod97(clean);
    const valid = rem === 1;
    const print = clean.replace(/(.{4})(?=.)/g, '$1 ');
    return { valid, country: cc, checkDigits: clean.slice(2, 4), bban: clean.slice(4), electronic: clean, formatted: print, mod97Remainder: rem, knownCountry: Boolean(expectedLen) };
  }
  function run(input, mode = 'Validate') {
    const r = validateIban(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (!r.valid && r.reason) return `Valid : NO\nInput : ${r.iban}\nReason: ${r.reason}`;
    return [
      `Valid     : ${r.valid ? 'YES (ISO 13616 Mod-97 valid)' : 'NO (Mod-97 remainder ' + r.mod97Remainder + ' ≠ 1)'}`,
      `Country   : ${r.country}${r.knownCountry ? '' : ' (unlisted country length)'}`,
      `Print fmt : ${r.formatted}`,
      `Electronic: ${r.electronic}`,
      `BBAN      : ${r.bban}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, validateIban, run, panelConfig: {
    sample: 'DE89 3704 0044 0532 0130 00', modes: ['Validate', 'JSON'], code: true,
    placeholder: 'Paste synthetic IBAN (e.g., DE89 3704 0044 0532 0130 00)…', limitText: 'Up to 256 bytes · 100% local', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

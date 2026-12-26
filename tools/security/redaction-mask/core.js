(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["redaction-mask"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  function luhnOk(digits) {
    if (digits.length < 13 || digits.length > 19) return false;
    let sum = 0, dbl = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let n = digits.charCodeAt(i) - 48;
      if (dbl) { n *= 2; if (n > 9) n -= 9; }
      sum += n; dbl = !dbl;
    }
    return sum % 10 === 0;
  }
  function isValidIpv4(s) {
    const p = s.split('.');
    return p.length === 4 && p.every(x => !(x.length > 1 && x[0] === '0') && Number(x) <= 255);
  }
  function redactText(input, style = 'Placeholder tags') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const counts = { tokens: 0, emails: 0, cards: 0, ssns: 0, phones: 0, ipv4s: 0 };
    const mask = (tag, raw) => style === 'Asterisk mask'
      ? (raw.length <= 4 ? '*'.repeat(raw.length) : raw.slice(0, 2) + '*'.repeat(Math.min(16, raw.length - 4)) + raw.slice(-2))
      : `[REDACTED_${tag}]`;
    let out = input;
    out = out.replace(/\b(?:sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})\b/g, m => { counts.tokens++; return mask('TOKEN', m); });
    out = out.replace(/\bBearer\s+[A-Za-z0-9._-]{16,}\b/g, m => { counts.tokens++; return 'Bearer ' + mask('TOKEN', m.slice(7)); });
    out = out.replace(/\b[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,253}\.[A-Za-z]{2,24}\b/g, m => { counts.emails++; return mask('EMAIL', m); });
    out = out.replace(/\b(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g, m => { counts.ssns++; return mask('SSN', m); });
    out = out.replace(/\b\d{4}(?:[ -]?\d{4}){2,3}(?:[ -]?\d{1,3})?\b|\b\d{13,19}\b/g, m => {
      const digits = m.replace(/[^0-9]/g, '');
      if (!luhnOk(digits)) return m;
      counts.cards++;
      return style === 'Asterisk mask' ? '****-****-****-' + digits.slice(-4) : '[REDACTED_CARD]';
    });
    out = out.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, m => {
      if (!isValidIpv4(m)) return m;
      counts.ipv4s++;
      return mask('IP', m);
    });
    out = out.replace(/(?:\+?1[-.\s])?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g, m => { counts.phones++; return mask('PHONE', m); });
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    return { text: out, counts, total };
  }
  function run(input, mode = 'Placeholder tags') {
    const r = redactText(input, mode);
    if (mode === 'Report counts') {
      return [`Total matches redacted: ${r.total}`, ...Object.entries(r.counts).map(([k, v]) => `  ${k.padEnd(8)}: ${v}`)].join('\n');
    }
    return r.text;
  }
  return { MAX_INPUT_BYTES, luhnOk, redactText, run, panelConfig: {
    sample: 'Contact alice@example.invalid or 555-014-8920 from 192.0.2.44\nToken: sk-synthetic1234567890abcd\nSSN: 123-45-6789',
    modes: ['Placeholder tags', 'Asterisk mask', 'Report counts'], code: true,
    placeholder: 'Paste logs or text to redact PII locally…', limitText: 'Up to 400,000 bytes · 100% local', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["security-txt-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
  const enc = new TextEncoder();
  function buildSecurityTxt(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const m = Object.create(null);
    for (const ln of input.trim().split(/\r?\n/)) {
      const idx = ln.indexOf('=');
      if (idx === -1) continue;
      m[ln.slice(0, idx).trim().toLowerCase()] = ln.slice(idx + 1).trim();
    }
    const contact = m.contact || 'mailto:security@example.invalid';
    if (!/^(?:mailto:[^\s@]+@[^\s@]+\.[^\s@]+|https:\/\/[^\s]+)$/i.test(contact)) {
      throw new Error('RFC 9116 Contact must be a mailto: address or https:// URL.');
    }
    const expires = m.expires || '2027-01-01T00:00:00.000Z';
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(expires) || Number.isNaN(Date.parse(expires))) {
      throw new Error('RFC 9116 Expires must be a valid UTC ISO-8601 timestamp (e.g., 2027-01-01T00:00:00Z).');
    }
    const lines = [`Contact: ${contact}`, `Expires: ${expires}`];
    const optUrl = (k, label) => {
      if (!m[k]) return;
      if (!/^https:\/\/[^\s]+$/i.test(m[k])) throw new Error(`${label} must be an https:// URL.`);
      lines.push(`${label}: ${m[k]}`);
    };
    optUrl('encryption', 'Encryption');
    optUrl('acknowledgments', 'Acknowledgments');
    if (m.languages) lines.push(`Preferred-Languages: ${m.languages}`);
    optUrl('canonical', 'Canonical');
    optUrl('policy', 'Policy');
    return lines.join('\n') + '\n';
  }
  return { MAX_INPUT_BYTES, buildSecurityTxt, panelConfig: {
    sample: 'contact=mailto:security@example.invalid\nexpires=2027-06-01T00:00:00Z\nlanguages=en\ncanonical=https://example.invalid/.well-known/security.txt\npolicy=https://example.invalid/security-policy',
    modes: ['Generate security.txt'], code: true,
    placeholder: 'contact=mailto:...\nexpires=2027-06-01T00:00:00Z\npolicy=https://…', limitText: 'Up to 2,048 bytes · RFC 9116', maxInputBytes: MAX_INPUT_BYTES, run: buildSecurityTxt
  } };
}));

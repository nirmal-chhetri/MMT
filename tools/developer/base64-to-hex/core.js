(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["base64-to-hex"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  function base64ToHex(input, mode = 'Compact lower') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const s = input.trim().replace(/\s+/g, '');
    if (!s) return '';
    if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(s)) throw new Error('Invalid Base64 / Base64URL characters.');
    let b64 = s.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    let bin;
    try { bin = atob(b64); } catch { throw new Error('Malformed Base64 padding or length.'); }
    const hx = Array.from(bin, c => c.charCodeAt(0).toString(16).padStart(2, '0'));
    if (mode === 'UPPERCASE') return hx.join('').toUpperCase();
    if (mode === 'Spaced') return hx.join(' ');
    return hx.join('');
  }
  return { MAX_INPUT_BYTES, base64ToHex, panelConfig: {
    sample: '3q2+7w==', modes: ['Compact lower', 'UPPERCASE', 'Spaced'], code: true,
    placeholder: 'Paste Base64 or Base64URL bytes…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: base64ToHex
  } };
}));

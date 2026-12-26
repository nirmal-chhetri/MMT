(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["base64url"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function assertText(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
  }
  function encodeBase64Url(text) {
    assertText(text);
    const bytes = enc.encode(text);
    return btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeBase64Url(text) {
    assertText(text);
    const s = text.trim();
    if (!s) return '';
    if (!/^[A-Za-z0-9_-]+={0,2}$/.test(s)) throw new Error('Invalid Base64URL characters (use A–Z, a–z, 0–9, -, _).');
    let b64 = s.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    try {
      const bin = atob(b64);
      return dec.decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
    } catch { throw new Error('Enter valid Base64URL containing UTF-8 text.'); }
  }
  function run(input, mode = 'Encode') { return mode === 'Decode' ? decodeBase64Url(input) : encodeBase64Url(input); }
  return { MAX_INPUT_BYTES, encodeBase64Url, decodeBase64Url, run, panelConfig: {
    sample: '{"sub":"user_42","note":"a+b/c=🔥"}', modes: ['Encode', 'Decode'], code: true,
    placeholder: 'Type text or Base64URL…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

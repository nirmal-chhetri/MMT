(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["url-to-base64"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function assertSize(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
  }
  function urlToBase64(input, urlSafe = false) {
    assertSize(input);
    let plain;
    try { plain = decodeURIComponent(input.trim()); } catch { throw new Error('Malformed percent-encoding (%XX) in input.'); }
    const bytes = enc.encode(plain);
    const b64 = btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
    return urlSafe ? b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : b64;
  }
  function base64ToUrl(input) {
    assertSize(input);
    const s = input.trim();
    if (!s) return '';
    if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(s)) throw new Error('Invalid Base64 / Base64URL characters.');
    let b64 = s.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    try {
      const bin = atob(b64);
      return encodeURIComponent(dec.decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
    } catch { throw new Error('Input is not valid UTF-8 Base64.'); }
  }
  function run(input, mode = 'URL % → Base64') {
    if (mode === 'URL % → Base64URL') return urlToBase64(input, true);
    if (mode === 'Base64 → URL %') return base64ToUrl(input);
    return urlToBase64(input, false);
  }
  return { MAX_INPUT_BYTES, urlToBase64, base64ToUrl, run, panelConfig: {
    sample: 'hello%20world%21%20%F0%9F%9A%80', modes: ['URL % → Base64', 'URL % → Base64URL', 'Base64 → URL %'], code: true,
    placeholder: 'Paste percent-encoded text or Base64…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

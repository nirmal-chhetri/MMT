(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["nginx-csp-snippet"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
  const enc = new TextEncoder();
  function sanitizeOrigin(o) {
    if (o === "'none'" || o === "'self'" || o === 'data:' || o === 'blob:') return o;
    if (!/^https:\/\/[a-z0-9.-]+(?::\d{1,5})?$/i.test(o)) throw new Error(`Invalid CSP source "${o}". Use 'self', 'none', data:, blob:, or https://host.`);
    return o;
  }
  function buildNginxHeaders(input, mode = 'Strict Zero-Network') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const extra = input.trim() ? input.trim().split(/[\s,;]+/).filter(Boolean).map(sanitizeOrigin) : [];
    const connectSrc = mode === 'Strict Zero-Network' ? "'none'" : ["'self'", ...extra].join(' ');
    const imgSrc = ["'self'", 'data:', 'blob:', ...(mode === 'Strict Zero-Network' ? [] : extra)].join(' ');
    const csp = [
      "default-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "script-src 'self'",
      "style-src 'self'",
      `img-src ${imgSrc}`,
      `connect-src ${connectSrc}`
    ].join('; ');
    const hdrName = mode === 'Report-Only Audit' ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy';
    return [
      '# Place inside your nginx server {} block (use "always" so error pages keep headers):',
      `add_header ${hdrName} "${csp}" always;`,
      'add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;',
      'add_header X-Content-Type-Options "nosniff" always;',
      'add_header Referrer-Policy "no-referrer" always;',
      'add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;'
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, buildNginxHeaders, panelConfig: {
    sample: 'https://api.example.invalid', modes: ['Strict Zero-Network', 'Self + Allowed Origins', 'Report-Only Audit'], code: true,
    placeholder: 'Optional extra HTTPS origins (for Self + Allowed Origins mode)…', limitText: 'Up to 2,048 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildNginxHeaders
  } };
}));

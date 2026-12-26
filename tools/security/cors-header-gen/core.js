(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["cors-header-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  function buildCorsHeaders(input, mode = 'Strict Origin') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    const m = Object.create(null);
    for (const ln of input.trim().split(/\r?\n/)) {
      const idx = ln.indexOf('=');
      if (idx === -1) continue;
      m[ln.slice(0, idx).trim().toLowerCase()] = ln.slice(idx + 1).trim();
    }
    const origin = mode === 'Public Read-Only (*)' ? '*' : (m.origin || 'https://app.example.invalid');
    if (origin !== '*' && !/^https?:\/\/[a-z0-9.-]+(?::\d{1,5})?$/i.test(origin)) {
      throw new Error('Origin must be "*" or an exact scheme://host[:port] without path/trailing slash.');
    }
    const methods = (m.methods || 'GET, POST, OPTIONS').toUpperCase();
    const headers = m.headers || 'Content-Type, Authorization';
    const creds = (m.credentials || 'false').toLowerCase() === 'true';
    const maxAge = Number(m.maxage || '600');
    if (!Number.isInteger(maxAge) || maxAge < 0 || maxAge > 86400) throw new Error('maxAge must be 0–86400 seconds.');
    if (origin === '*' && creds) throw new Error('Forbidden by Fetch spec: Access-Control-Allow-Origin: * cannot be combined with Access-Control-Allow-Credentials: true.');
    const out = [
      `Access-Control-Allow-Origin: ${origin}`,
      `Access-Control-Allow-Methods: ${methods}`,
      `Access-Control-Allow-Headers: ${headers}`,
      `Access-Control-Max-Age: ${maxAge}`
    ];
    if (creds) out.push('Access-Control-Allow-Credentials: true');
    if (origin !== '*') out.push('Vary: Origin');
    return out.join('\n');
  }
  return { MAX_INPUT_BYTES, buildCorsHeaders, panelConfig: {
    sample: 'origin=https://app.example.invalid\nmethods=GET, POST, OPTIONS\nheaders=Content-Type, Authorization\ncredentials=true\nmaxAge=600',
    modes: ['Strict Origin', 'Public Read-Only (*)'], code: true,
    placeholder: 'origin=https://...\nmethods=GET, POST\ncredentials=false…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildCorsHeaders
  } };
}));

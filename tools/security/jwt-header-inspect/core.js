(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["jwt-header-inspect"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 32768;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function b64uBytes(seg) {
    if (!/^[A-Za-z0-9_-]+$/.test(seg)) throw new Error('Invalid Base64URL segment.');
    let b64 = seg.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    return Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  }
  function inspectJwtSegments(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 32,768 byte limit.');
    const segs = input.trim().split('.');
    if (segs.length !== 3) throw new Error('JWT must contain 3 dot-separated Base64URL segments.');
    let header, payload;
    try { header = JSON.parse(dec.decode(b64uBytes(segs[0]))); } catch { throw new Error('Invalid JWT header JSON.'); }
    try { payload = JSON.parse(dec.decode(b64uBytes(segs[1]))); } catch { throw new Error('Invalid JWT payload JSON.'); }
    const sigBytes = segs[2] ? b64uBytes(segs[2]).length : 0;
    return { verified: false, header, payloadKeys: Object.keys(payload || {}), signatureBytes: sigBytes };
  }
  function run(input, mode = 'Inspect') {
    const r = inspectJwtSegments(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return ['Notice: Signature NOT verified (local decode only).', `Header     : ${JSON.stringify(r.header)}`, `Claim keys : ${r.payloadKeys.join(', ') || '(none)'}`, `Sig length : ${r.signatureBytes} bytes (${r.signatureBytes * 8} bits)`].join('\n');
  }
  return { MAX_INPUT_BYTES, inspectJwtSegments, run, panelConfig: { sample: 'eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImtleS0yMDI2In0.eyJzdWIiOiJ1c2VyXzEiLCJpc3MiOiJtbXQubG9jYWwifQ.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', modes: ['Inspect', 'JSON'], code: true, placeholder: 'Paste 3-part JWT (header.payload.signature)…', limitText: 'Up to 32,768 bytes · local only', maxInputBytes: MAX_INPUT_BYTES, run } };
}));

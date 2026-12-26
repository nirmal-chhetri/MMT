(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["jwt-claim-times"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 32768;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function decodeB64UrlJson(seg) {
    if (!/^[A-Za-z0-9_-]+$/.test(seg)) throw new Error('Invalid Base64URL characters in JWT segment.');
    let b64 = seg.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    const bin = atob(b64);
    return JSON.parse(dec.decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
  }
  function fmtDelta(sec) {
    const a = Math.abs(Math.round(sec));
    const d = Math.floor(a / 86400), h = Math.floor((a % 86400) / 3600), m = Math.floor((a % 3600) / 60), s = a % 60;
    const parts = [];
    if (d) parts.push(`${d}d`);
    if (h) parts.push(`${h}h`);
    if (m) parts.push(`${m}m`);
    if (s || !parts.length) parts.push(`${s}s`);
    return parts.join(' ');
  }
  function inspectJwtTimes(input, nowMs = Date.now()) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 32,768 byte limit.');
    const lines = input.trim().split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Paste a JWT token or JSON claims object.');
    let refSec = Math.floor(nowMs / 1000);
    if (lines.length >= 2 && /^now=/i.test(lines[1])) {
      const nv = lines[1].slice(4).trim();
      const parsed = /^-?\d+$/.test(nv) ? Number(nv) : Math.floor(Date.parse(nv) / 1000);
      if (!Number.isFinite(parsed)) throw new Error('Invalid reference time in now=… line.');
      refSec = parsed;
    }
    const token = lines[0];
    let payload;
    if (token.startsWith('{')) {
      try { payload = JSON.parse(token); } catch { throw new Error('Invalid JSON claims payload.'); }
    } else {
      const segs = token.split('.');
      if (segs.length !== 3) throw new Error('JWT must have 3 dot-separated segments (header.payload.signature).');
      try { payload = decodeB64UrlJson(segs[1]); } catch { throw new Error('Could not decode JWT payload JSON.'); }
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Claims payload must be a JSON object.');
    const claimKeys = ['iat', 'nbf', 'exp', 'auth_time', 'updated_at'];
    const claims = {};
    for (const k of claimKeys) {
      if (Object.prototype.hasOwnProperty.call(payload, k)) {
        const v = payload[k];
        if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`Claim "${k}" must be a finite Unix timestamp in seconds.`);
        claims[k] = { epoch: v, iso: new Date(v * 1000).toISOString(), deltaSeconds: Math.round(v - refSec) };
      }
    }
    let status = 'No exp/nbf claim present';
    if (claims.nbf && refSec < claims.nbf.epoch) status = `Not yet valid (starts in ${fmtDelta(claims.nbf.epoch - refSec)})`;
    else if (claims.exp && refSec >= claims.exp.epoch) status = `Expired (${fmtDelta(refSec - claims.exp.epoch)} ago)`;
    else if (claims.exp) status = `Active (expires in ${fmtDelta(claims.exp.epoch - refSec)})`;
    const lifetimeSeconds = (claims.iat && claims.exp) ? Math.round(claims.exp.epoch - claims.iat.epoch) : null;
    return { verified: false, referenceIso: new Date(refSec * 1000).toISOString(), status, lifetimeSeconds, claims };
  }
  function run(input, mode = 'Inspect claims') {
    const r = inspectJwtTimes(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const out = ['Notice: Signature NOT verified (local time inspection only).', `Reference: ${r.referenceIso}`, `Status   : ${r.status}`];
    if (r.lifetimeSeconds !== null) out.push(`Lifetime : ${fmtDelta(r.lifetimeSeconds)} (${r.lifetimeSeconds}s)`);
    out.push('');
    const keys = Object.keys(r.claims);
    if (!keys.length) out.push('No standard timestamp claims (iat, nbf, exp, auth_time) found.');
    for (const k of keys) {
      const c = r.claims[k];
      out.push(`${k.padEnd(10)}: ${c.iso}  (${c.epoch})`);
    }
    return out.join('\n');
  }
  return { MAX_INPUT_BYTES, inspectJwtTimes, run, panelConfig: {
    sample: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzEiLCJpYXQiOjE3NzAwMDAwMDAsIm5iZiI6MTc3MDAwMDAwMCwiZXhwIjoxNzcwMDAzNjAwfQ.demo_sig\nnow=1770001800',
    modes: ['Inspect claims', 'JSON'], code: true,
    placeholder: 'Paste JWT or JSON claims (optional line 2: now=2026-06-01T00:00:00Z)…', limitText: 'Up to 32,768 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

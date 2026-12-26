(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["jwt-alg-audit"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 32768;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  const STRONG_ASYM = new Set(['EdDSA','ES256','ES384','ES512','PS256','PS384','PS512','RS256','RS384','RS512']);
  const SYM = new Set(['HS256','HS384','HS512']);
  function decodeHeader(raw) {
    const t = raw.trim();
    if (t.startsWith('{')) return JSON.parse(t);
    const segs = t.split('.');
    if (segs.length !== 3) throw new Error('Provide a 3-part JWT or a JSON JWT header object.');
    if (!/^[A-Za-z0-9_-]+$/.test(segs[0])) throw new Error('Invalid Base64URL characters in JWT header.');
    let b64 = segs[0].replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    return JSON.parse(dec.decode(Uint8Array.from(atob(b64), c => c.charCodeAt(0))));
  }
  function auditJwtHeader(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 32,768 byte limit.');
    let hdr;
    try { hdr = decodeHeader(input); } catch (e) { throw new Error('Could not parse JWT header: ' + e.message); }
    if (!hdr || typeof hdr !== 'object' || Array.isArray(hdr)) throw new Error('JWT header must be a JSON object.');
    const findings = [];
    const alg = String(hdr.alg ?? '');
    if (!alg) findings.push({ severity: 'CRITICAL', issue: 'Missing "alg" header claim.' });
    else if (alg.toLowerCase() === 'none') findings.push({ severity: 'CRITICAL', issue: 'alg="none" disables signature verification — reject unconditionally.' });
    else if (SYM.has(alg)) findings.push({ severity: 'INFO', issue: `Symmetric HMAC (${alg}): ensure verifier pins allowed algorithms so RSA public keys cannot be confused as HMAC secrets.` });
    else if (!STRONG_ASYM.has(alg)) findings.push({ severity: 'WARN', issue: `Unrecognized or legacy algorithm "${alg}".` });
    if ('jku' in hdr) findings.push({ severity: 'HIGH', issue: 'Header contains "jku" (JWK Set URL) — risk of SSRF or attacker-hosted key injection unless strictly allowlisted.' });
    if ('x5u' in hdr) findings.push({ severity: 'HIGH', issue: 'Header contains "x5u" (X.509 URL) — risk of SSRF / untrusted cert fetch.' });
    if ('jwk' in hdr) findings.push({ severity: 'HIGH', issue: 'Header embeds an inline "jwk" public key — never trust self-signed inline keys.' });
    if (typeof hdr.kid === 'string' && /(?:\.\.|\/|\\|'|;|\||\$)/.test(hdr.kid)) {
      findings.push({ severity: 'HIGH', issue: 'Suspicious characters in "kid" header (potential path traversal or injection risk).' });
    }
    const maxSev = findings.some(f => f.severity === 'CRITICAL') ? 'CRITICAL' : findings.some(f => f.severity === 'HIGH') ? 'HIGH' : findings.some(f => f.severity === 'WARN') ? 'WARN' : 'PASS';
    return { verified: false, alg: alg || '(missing)', riskLevel: maxSev, header: hdr, findings };
  }
  function run(input, mode = 'Audit report') {
    const r = auditJwtHeader(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const out = [
      'Notice: Signature NOT verified (header metadata audit only).',
      `Algorithm : ${r.alg}`,
      `Risk level: ${r.riskLevel}`,
      ''
    ];
    if (!r.findings.length) out.push('No high-risk header patterns detected.');
    else r.findings.forEach(f => out.push(`[${f.severity}] ${f.issue}`));
    return out.join('\n');
  }
  return { MAX_INPUT_BYTES, auditJwtHeader, run, panelConfig: {
    sample: '{"alg":"none","typ":"JWT","kid":"../../etc/passwd","jku":"https://untrusted.invalid/jwks.json"}',
    modes: ['Audit report', 'JSON'], code: true,
    placeholder: 'Paste a JWT token or JSON JWT header…', limitText: 'Up to 32,768 bytes · 100% local', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

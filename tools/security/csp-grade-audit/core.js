(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["csp-grade-audit"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 16384;
  const enc = new TextEncoder();
  function auditCsp(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 16,384 byte limit.');
    const raw = input.trim().replace(/^Content-Security-Policy(?:-Report-Only)?:\s*/i, '');
    if (!raw) throw new Error('Paste a Content-Security-Policy header value to audit.');
    const dirs = Object.create(null);
    const findings = [];
    for (const part of raw.split(';')) {
      const tok = part.trim().split(/\s+/).filter(Boolean);
      if (!tok.length) continue;
      const name = tok[0].toLowerCase();
      if (name === '__proto__' || name === 'constructor' || name === 'prototype') continue;
      if (Object.prototype.hasOwnProperty.call(dirs, name)) findings.push({ pts: 5, level: 'WARN', msg: `Duplicate directive "${name}" (browsers ignore duplicates).` });
      else dirs[name] = tok.slice(1);
    }
    const scriptSrc = dirs['script-src'] || dirs['default-src'] || [];
    let score = 100;
    const add = (pts, level, msg) => { score = Math.max(0, score - pts); findings.push({ pts, level, msg }); };
    if (!dirs['default-src']) add(20, 'HIGH', 'Missing default-src fallback directive.');
    if (!dirs['object-src'] && !(dirs['default-src'] && dirs['default-src'].includes("'none'"))) add(15, 'HIGH', "Missing object-src 'none' (allows legacy plugin execution).");
    if (!dirs['base-uri']) add(10, 'MED', "Missing base-uri 'none' or 'self' (risk of base-tag hijacking).");
    if (!dirs['frame-ancestors']) add(10, 'MED', "Missing frame-ancestors (clickjacking protection).");
    if (scriptSrc.includes("'unsafe-inline'") && !scriptSrc.some(s => /^'(?:nonce|sha(?:256|384|512))-/.test(s))) add(30, 'CRITICAL', "script-src allows 'unsafe-inline' without nonces/hashes (XSS bypass).");
    if (scriptSrc.includes("'unsafe-eval'")) add(25, 'HIGH', "script-src allows 'unsafe-eval' (eval/Function code execution).");
    if (scriptSrc.some(s => s === '*' || s === 'http:' || s === 'data:')) add(25, 'CRITICAL', 'script-src permits wildcard (*), http:, or data: scripts.');
    const grade = score >= 95 ? 'A+' : score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : score >= 35 ? 'D' : 'F';
    return { grade, score, directiveCount: Object.keys(dirs).length, directives: { ...dirs }, findings };
  }
  function run(input, mode = 'Audit report') {
    const r = auditCsp(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const out = [`Grade: ${r.grade} (${r.score}/100) · ${r.directiveCount} directive(s)`, ''];
    if (!r.findings.length) out.push('Strong CSP: no common bypasses or missing hardening directives detected.');
    else r.findings.forEach(f => out.push(`[${f.level}] (-${f.pts}) ${f.msg}`));
    return out.join('\n');
  }
  return { MAX_INPUT_BYTES, auditCsp, run, panelConfig: {
    sample: "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self'; img-src 'self' data:",
    modes: ['Audit report', 'JSON'], code: true,
    placeholder: 'Paste a Content-Security-Policy header value…', limitText: 'Up to 16,384 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

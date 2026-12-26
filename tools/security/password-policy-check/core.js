(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["password-policy-check"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  const BLOCKLIST = new Set(['password','12345678','123456789','1234567890','qwerty123','admin123','welcome1','letmein1','iloveyou','password1','passw0rd','changeme','football','monkey12']);
  function checkPolicy(input, mode = 'NIST SP 800-63B (Rev 4)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    if (!input.length) throw new Error('Enter a candidate password to check locally (never stored or echoed).');
    const len = Array.from(input).length;
    const checks = [];
    const add = (ok, label) => checks.push({ pass: ok, rule: label });
    const low = input.toLowerCase().trim();
    if (mode === 'Legacy Enterprise (12+ mixed)') {
      add(len >= 12 && len <= 128, 'Length 12–128 characters');
      add(/[a-z]/.test(input), 'Contains lowercase letter');
      add(/[A-Z]/.test(input), 'Contains uppercase letter');
      add(/[0-9]/.test(input), 'Contains digit');
      add(/[^a-zA-Z0-9\s]/.test(input), 'Contains special symbol');
      add(!BLOCKLIST.has(low), 'Not in common breach blocklist');
    } else {
      add(len >= 15, 'NIST SP 800-63B-4 recommended length >= 15 chars (min 8 if MFA)');
      add(len <= 128, 'Within reasonable max length (<= 128 chars)');
      add(!BLOCKLIST.has(low), 'Not in common breached-password blocklist');
      add(!/^(.)\1+$/.test(input), 'Not a single repeated character');
      add(new Set(Array.from(input)).size >= Math.min(6, len), 'Adequate character diversity');
    }
    const passed = checks.every(c => c.pass);
    return { policy: mode, passed, length: len, checks };
  }
  function run(input, mode = 'NIST SP 800-63B (Rev 4)') {
    const r = checkPolicy(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      'Privacy: Candidate password is never echoed, stored, or sent over the network.',
      `Policy : ${r.policy}`,
      `Result : ${r.passed ? 'COMPLIANT' : 'NON-COMPLIANT'} (length ${r.length})`,
      '',
      ...r.checks.map(c => `  [${c.pass ? 'PASS' : 'FAIL'}] ${c.rule}`)
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, checkPolicy, run, panelConfig: {
    sample: 'correct horse battery staple', modes: ['NIST SP 800-63B (Rev 4)', 'Legacy Enterprise (12+ mixed)', 'JSON'], code: true,
    placeholder: 'Enter a test password or passphrase…', limitText: 'Up to 1,024 bytes · never echoed', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

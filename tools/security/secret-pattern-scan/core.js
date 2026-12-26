(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["secret-pattern-scan"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  const RULES = [
    ['AWS Access Key ID', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g],
    ['GitHub Token', /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{22,})\b/g],
    ['Stripe Secret Key', /\b(?:sk|rk)_(?:live|test)_[0-9A-Za-z]{16,}\b/g],
    ['Slack Token', /\bxox[baprs]-[0-9A-Za-z-]{16,}\b/g],
    ['Google API Key', /\bAIza[0-9A-Za-z_-]{35}\b/g],
    ['PEM Private Key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----/g],
    ['URL Embedded Credentials', /\bhttps?:\/\/[^\s:/@]{1,64}:[^\s@]{1,128}@[^\s/]+/g],
    ['Generic API Key (sk-)', /\bsk-[A-Za-z0-9_-]{20,}\b/g]
  ];
  const maskMatch = s => s.length <= 10 ? '••••' : s.slice(0, 6) + '••••' + s.slice(-4);
  function scanSecrets(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const lines = input.split(/\r?\n/);
    const hits = [];
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      for (const [rule, re] of RULES) {
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(ln)) !== null) {
          hits.push({ line: i + 1, column: m.index + 1, rule, maskedPreview: maskMatch(m[0]) });
        }
      }
    }
    return { clean: hits.length === 0, count: hits.length, findings: hits };
  }
  function run(input, mode = 'Scan report') {
    const r = scanSecrets(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (r.clean) return 'CLEAN: No high-confidence secret patterns detected (100% local scan).';
    return [
      `ALERT: Found ${r.count} potential secret(s) (values masked; scanned 100% locally):`,
      '',
      ...r.findings.map(f => `  Line ${String(f.line).padStart(3)}:${String(f.column).padEnd(3)}  ${f.rule.padEnd(24)}  ${f.maskedPreview}`)
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, RULES, scanSecrets, run, panelConfig: {
    sample: 'AWS_ID=AKIAIOSFODNN7EXAMPLE\nGH=ghp_1234567890abcdef1234567890abcdef\nURL=https://demo:pass123@db.example.invalid/app',
    modes: ['Scan report', 'JSON'], code: true,
    placeholder: 'Paste config, env, or code snippets to scan locally…', limitText: 'Up to 400,000 bytes · 100% local', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

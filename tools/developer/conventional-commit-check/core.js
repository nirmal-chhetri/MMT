(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["conventional-commit-check"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 8192;
  const TYPES = new Set(['feat','fix','docs','style','refactor','perf','test','build','ci','chore','revert']);
  const enc = new TextEncoder();
  function checkCommit(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 8,192 byte limit.');
    const lines = input.trim().split(/\r?\n/);
    const header = lines[0] || '';
    if (!header) throw new Error('Enter a commit message (e.g., feat(auth): add WebAuthn support).');
    const m = /^([a-z]+)(?:\(([a-z0-9._/-]+)\))?(!)?: (.+)$/.exec(header);
    const issues = [];
    if (!m) return { valid: false, header, bump: 'none', issues: ['Header must match "<type>[optional (scope)][!]: <description>".'] };
    const [, type, scope = null, bang, subject] = m;
    if (!TYPES.has(type)) issues.push(`Unknown commit type "${type}". Allowed: ${Array.from(TYPES).join(', ')}.`);
    if (header.length > 72) issues.push(`Header length (${header.length}) exceeds 72-char recommendation.`);
    if (subject.endsWith('.')) issues.push('Subject line should not end with a trailing period.');
    const hasBreakingFooter = lines.slice(1).some(l => /^BREAKING[ -]CHANGE:/i.test(l.trim()));
    const breaking = Boolean(bang) || hasBreakingFooter;
    const bump = breaking ? 'MAJOR' : type === 'feat' ? 'MINOR' : type === 'fix' || type === 'perf' ? 'PATCH' : 'NONE';
    return { valid: issues.length === 0, type, scope, breaking, subject, bump, issues };
  }
  function run(input, mode = 'Lint') {
    const r = checkCommit(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`Status : ${r.valid ? 'VALID' : 'ISSUES FOUND'}`, `Type   : ${r.type || '—'}${r.scope ? '(' + r.scope + ')' : ''}${r.breaking ? ' [BREAKING]' : ''}`, `SemVer : ${r.bump} bump`, ...(r.issues.length ? ['', ...r.issues.map(x => '  - ' + x)] : [])].join('\n');
  }
  return { MAX_INPUT_BYTES, checkCommit, run, panelConfig: { sample: 'feat(crypto)!: switch default KDF to PBKDF2-SHA256', modes: ['Lint', 'JSON'], code: true, placeholder: 'Paste commit message header (and optional body/footers)…', limitText: 'Up to 8,192 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));

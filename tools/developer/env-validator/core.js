(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["env-validator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
  const SECRET_KEY_RE = /(?:SECRET|PASSWORD|PASSWD|PRIVATE_KEY|API_KEY|AUTH_TOKEN|ACCESS_TOKEN)/i;
  const PLACEHOLDER_RE = /^(?:|changeme|example|placeholder|your[_-].*|replace[_-].*|<.*>|xxx+|dummy|test)$/i;
  function validateEnv(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    const lines = input.split(/\r?\n/);
    const entries = Object.create(null);
    const seenAt = Object.create(null);
    const errors = [], warnings = [];
    for (let idx = 0; idx < lines.length; idx++) {
      const ln = idx + 1, raw = lines[idx].trim();
      if (!raw || raw.startsWith('#')) continue;
      const body = raw.startsWith('export ') ? raw.slice(7).trim() : raw;
      const eq = body.indexOf('=');
      if (eq === -1) { errors.push(`Line ${ln}: Missing "=" assignment.`); continue; }
      const key = body.slice(0, eq).trim();
      const rawVal = body.slice(eq + 1).trim();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) || key === '__proto__' || key === 'constructor' || key === 'prototype') {
        errors.push(`Line ${ln}: Invalid variable name "${key}".`);
        continue;
      }
      if (Object.prototype.hasOwnProperty.call(seenAt, key)) {
        warnings.push(`Line ${ln}: Duplicate key "${key}" (first defined on line ${seenAt[key]}).`);
      } else {
        seenAt[key] = ln;
      }
      let val = rawVal;
      if (rawVal.startsWith('"') || rawVal.startsWith("'")) {
        const q = rawVal[0];
        let closed = false, out = '';
        for (let i = 1; i < rawVal.length; i++) {
          if (q === '"' && rawVal[i] === '\\' && i + 1 < rawVal.length) {
            const nxt = rawVal[++i];
            out += nxt === 'n' ? '\n' : nxt === 't' ? '\t' : nxt;
          } else if (rawVal[i] === q) {
            closed = true;
            const trailing = rawVal.slice(i + 1).trim();
            if (trailing && !trailing.startsWith('#')) errors.push(`Line ${ln}: Unexpected text after closing quote for "${key}".`);
            break;
          } else out += rawVal[i];
        }
        if (!closed) { errors.push(`Line ${ln}: Unclosed ${q} quote for "${key}".`); continue; }
        val = out;
      } else {
        const hashIdx = rawVal.indexOf(' #');
        if (hashIdx !== -1) val = rawVal.slice(0, hashIdx).trim();
        if (/\s/.test(val)) warnings.push(`Line ${ln}: Unquoted whitespace in "${key}" — wrap in quotes for portability.`);
      }
      if (!val) warnings.push(`Line ${ln}: Empty value for "${key}".`);
      else if (SECRET_KEY_RE.test(key) && !PLACEHOLDER_RE.test(val)) {
        warnings.push(`Line ${ln}: "${key}" looks like a populated secret — keep real credentials out of version control.`);
      }
      entries[key] = val;
    }
    return { valid: errors.length === 0, count: Object.keys(entries).length, errors, warnings, entries: { ...entries } };
  }
  function run(input, mode = 'Lint report') {
    const r = validateEnv(input);
    if (mode === 'Parsed JSON') return JSON.stringify(r.entries, null, 2);
    const out = [`Status: ${r.valid ? 'VALID' : 'INVALID'} (${r.count} keys, ${r.errors.length} errors, ${r.warnings.length} warnings)`];
    if (r.errors.length) out.push('', 'Errors:', ...r.errors.map(e => '  - ' + e));
    if (r.warnings.length) out.push('', 'Warnings:', ...r.warnings.map(w => '  - ' + w));
    if (!r.errors.length && !r.warnings.length) out.push('', 'No syntax issues or warnings detected.');
    return out.join('\n');
  }
  return { MAX_INPUT_BYTES, validateEnv, run, panelConfig: {
    sample: '# App config\nNODE_ENV=production\nPORT=8080\nAPP_NAME="MMT Local"\nAPI_KEY=changeme',
    modes: ['Lint report', 'Parsed JSON'], code: true,
    placeholder: 'Paste .env contents to lint locally…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

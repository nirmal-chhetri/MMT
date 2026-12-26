(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["password-strength"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  const COMMON = new Set(['password','123456','12345678','123456789','qwerty','admin','letmein','welcome','abc123','iloveyou','monkey','dragon','passw0rd','password1','root','guest','test','changeme','qwertyuiop']);
  const SEQS = ['abcdefghijklmnopqrstuvwxyz','0123456789','qwertyuiop','asdfghjkl','zxcvbnm'];
  function fmtDuration(sec) {
    if (!Number.isFinite(sec) || sec >= 3.15576e16) return '> 1 billion years';
    if (sec < 1) return '< 1 second';
    const units = [[31557600,'years'],[86400,'days'],[3600,'hours'],[60,'minutes'],[1,'seconds']];
    for (const [u, name] of units) if (sec >= u) return `${(sec / u).toFixed(1)} ${name}`;
    return `${sec.toFixed(1)} seconds`;
  }
  function analyzePassword(pw) {
    if (typeof pw !== 'string') throw new TypeError('Password must be a string.');
    const byteLen = enc.encode(pw).length;
    if (byteLen > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    if (!pw.length) throw new Error('Enter a candidate password to evaluate locally.');
    const chars = Array.from(pw);
    const len = chars.length;
    const unique = new Set(chars).size;
    const hasLower = /[a-z]/.test(pw), hasUpper = /[A-Z]/.test(pw), hasDigit = /[0-9]/.test(pw);
    const hasSymbol = /[^a-zA-Z0-9\s]/.test(pw) && /[!-~]/.test(pw.replace(/[a-zA-Z0-9]/g, ''));
    const hasSpace = /\s/.test(pw), hasUnicode = /[^\x00-\x7f]/.test(pw);
    let pool = (hasLower ? 26 : 0) + (hasUpper ? 26 : 0) + (hasDigit ? 10 : 0) + (hasSymbol ? 32 : 0) + (hasSpace ? 1 : 0) + (hasUnicode ? 64 : 0);
    if (pool < 2) pool = 2;
    const rawBits = len * Math.log2(pool);
    const findings = [];
    let penalty = 0;
    const low = pw.toLowerCase();
    if (COMMON.has(low)) { penalty += rawBits * 0.85; findings.push('Matches a top commonly leaked password.'); }
    else if (Array.from(COMMON).some(w => w.length >= 5 && low.includes(w))) { penalty += 18; findings.push('Contains a common dictionary/weak word.'); }
    if (/(.)\1{2,}/.test(pw)) { penalty += 12; findings.push('Contains 3+ repeated consecutive characters.'); }
    if (SEQS.some(seq => { for (let i = 0; i <= seq.length - 4; i++) { const sub = seq.slice(i, i + 4); if (low.includes(sub) || low.includes(sub.split('').reverse().join(''))) return true; } return false; })) {
      penalty += 14; findings.push('Contains a 4+ character keyboard or alphabetical sequence.');
    }
    if (/(?:19\d{2}|20[0-3]\d)/.test(pw)) { penalty += 8; findings.push('Contains a year-like 4-digit number.'); }
    if (len < 12) findings.push('Shorter than 12 characters — prefer 16+ characters or 4+ random words.');
    if (unique / len < 0.5 && len >= 6) { penalty += 10; findings.push('Low character diversity (many repeated characters).'); }
    const effectiveBits = Math.max(0, Number((rawBits - penalty).toFixed(1)));
    const score = effectiveBits < 28 ? 0 : effectiveBits < 45 ? 1 : effectiveBits < 65 ? 2 : effectiveBits < 90 ? 3 : 4;
    const labels = ['Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'];
    const guesses = Math.pow(2, Math.min(effectiveBits, 128));
    return {
      length: len, utf8Bytes: byteLen, uniqueChars: unique, poolSize: pool,
      rawEntropyBits: Number(rawBits.toFixed(1)), effectiveEntropyBits: effectiveBits,
      score, label: labels[score],
      crackFastHash: fmtDuration(guesses / 1e10),
      crackSlowKdf: fmtDuration(guesses / 1e4),
      findings
    };
  }
  function run(input, mode = 'Report') {
    const r = analyzePassword(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const out = [
      'Privacy: Evaluated 100% locally; input is never echoed, stored, or transmitted.',
      `Strength         : ${r.label} (${r.score}/4)`,
      `Length / Unique  : ${r.length} chars (${r.uniqueChars} unique, pool ${r.poolSize})`,
      `Effective entropy: ${r.effectiveEntropyBits} bits (raw ${r.rawEntropyBits} bits)`,
      `Offline fast GPU : ${r.crackFastHash} (at 10B guesses/s)`,
      `Offline slow KDF : ${r.crackSlowKdf} (at 10k guesses/s)`
    ];
    if (r.findings.length) out.push('', 'Notes:', ...r.findings.map(f => '  - ' + f));
    return out.join('\n');
  }
  return { MAX_INPUT_BYTES, analyzePassword, run, panelConfig: {
    sample: 'Tr0ub4dor&3-LocalTest!', modes: ['Report', 'JSON'], code: true,
    placeholder: 'Enter a test password to evaluate locally…', limitText: 'Up to 1,024 bytes · never leaves device', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

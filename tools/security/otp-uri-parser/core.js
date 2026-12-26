(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["otp-uri-parser"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
  const enc = new TextEncoder();
  const maskSecret = s => s.length <= 6 ? '•'.repeat(s.length) : s.slice(0, 4) + '•'.repeat(Math.min(12, s.length - 6)) + s.slice(-2);
  function parseOtpUri(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const raw = input.trim();
    if (!/^otpauth:\/\/(totp|hotp)\//i.test(raw)) throw new Error('URI must start with otpauth://totp/ or otpauth://hotp/.');
    let u;
    try { u = new URL(raw); } catch { throw new Error('Malformed otpauth:// URI.'); }
    const type = u.hostname.toLowerCase();
    const label = decodeURIComponent(u.pathname.replace(/^\//, ''));
    if (!label) throw new Error('Missing account label in otpauth:// path.');
    const colonIdx = label.indexOf(':');
    const labelIssuer = colonIdx !== -1 ? label.slice(0, colonIdx).trim() : null;
    const account = colonIdx !== -1 ? label.slice(colonIdx + 1).trim() : label;
    const secret = (u.searchParams.get('secret') || '').replace(/\s+/g, '').toUpperCase();
    if (!secret || !/^[A-Z2-7]+={0,6}$/.test(secret)) throw new Error('Missing or invalid Base32 "secret" parameter.');
    const issuer = u.searchParams.get('issuer') || labelIssuer || '';
    const algorithm = (u.searchParams.get('algorithm') || 'SHA1').toUpperCase();
    if (!['SHA1', 'SHA256', 'SHA512'].includes(algorithm)) throw new Error(`Unsupported algorithm "${algorithm}".`);
    const digits = Number(u.searchParams.get('digits') || '6');
    if (digits !== 6 && digits !== 8) throw new Error('Digits must be 6 or 8.');
    const period = type === 'totp' ? Number(u.searchParams.get('period') || '30') : null;
    if (type === 'totp' && (!Number.isInteger(period) || period < 1 || period > 300)) throw new Error('TOTP period must be 1–300 seconds.');
    const counter = type === 'hotp' ? Number(u.searchParams.get('counter')) : null;
    if (type === 'hotp' && (!Number.isInteger(counter) || counter < 0)) throw new Error('HOTP requires a non-negative integer counter.');
    const warnings = [];
    if (labelIssuer && u.searchParams.get('issuer') && labelIssuer !== u.searchParams.get('issuer')) {
      warnings.push(`Issuer mismatch: label prefix ("${labelIssuer}") differs from issuer param ("${u.searchParams.get('issuer')}"). `);
    }
    return { type, issuer, account, secret, maskedSecret: maskSecret(secret), algorithm, digits, period, counter, warnings };
  }
  function buildOtpUri(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const m = Object.create(null);
    for (const ln of input.trim().split(/\r?\n/)) {
      const idx = ln.indexOf('=');
      if (idx === -1) continue;
      m[ln.slice(0, idx).trim().toLowerCase()] = ln.slice(idx + 1).trim();
    }
    const type = (m.type || 'totp').toLowerCase();
    if (type !== 'totp' && type !== 'hotp') throw new Error('type must be totp or hotp.');
    const account = m.account || 'user@example.invalid';
    const issuer = m.issuer || '';
    const secret = (m.secret || '').replace(/\s+/g, '').toUpperCase();
    if (!secret || !/^[A-Z2-7]+={0,6}$/.test(secret)) throw new Error('Provide a valid Base32 secret= value.');
    const label = issuer ? `${encodeURIComponent(issuer)}:${encodeURIComponent(account)}` : encodeURIComponent(account);
    const params = new URLSearchParams({ secret });
    if (issuer) params.set('issuer', issuer);
    if (m.algorithm) params.set('algorithm', m.algorithm.toUpperCase());
    if (m.digits) params.set('digits', String(m.digits));
    if (type === 'totp' && m.period) params.set('period', String(m.period));
    if (type === 'hotp') params.set('counter', String(m.counter ?? '0'));
    const uri = `otpauth://${type}/${label}?${params.toString()}`;
    parseOtpUri(uri);
    return uri;
  }
  function run(input, mode = 'Inspect (masked secret)') {
    if (mode === 'Build URI') return buildOtpUri(input);
    const r = parseOtpUri(input);
    if (mode === 'JSON') return JSON.stringify({ ...r, secret: r.maskedSecret }, null, 2);
    const show = mode === 'Inspect (show secret)';
    const lines = [
      `Type      : ${r.type.toUpperCase()}`,
      `Issuer    : ${r.issuer || '(none)'}`,
      `Account   : ${r.account}`,
      `Secret    : ${show ? r.secret : r.maskedSecret}`,
      `Algorithm : ${r.algorithm}`,
      `Digits    : ${r.digits}`,
      r.type === 'totp' ? `Period    : ${r.period}s` : `Counter   : ${r.counter}`
    ];
    if (r.warnings.length) lines.push('', 'Warnings:', ...r.warnings.map(w => '  - ' + w));
    return lines.join('\n');
  }
  return { MAX_INPUT_BYTES, parseOtpUri, buildOtpUri, run, panelConfig: {
    sample: 'otpauth://totp/ExampleApp:alice@example.invalid?secret=JBSWY3DPEHPK3PXP&issuer=ExampleApp&algorithm=SHA1&digits=6&period=30',
    modes: ['Inspect (masked secret)', 'Inspect (show secret)', 'Build URI', 'JSON'], code: true,
    placeholder: 'Paste otpauth:// URI (or key=value lines in Build URI mode)…', limitText: 'Up to 2,048 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ssh-keygen-cmd-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const shQuote = s => "'" + s.replace(/'/g, "'\\''") + "'";
  function buildSshKeygen(input, mode = 'Ed25519 (recommended)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const m = Object.create(null);
    for (const ln of input.trim().split(/\r?\n/)) { const i = ln.indexOf('='); if (i !== -1) m[ln.slice(0,i).trim().toLowerCase()] = ln.slice(i+1).trim(); }
    const comment = m.comment || 'user@workstation-2026';
    const file = m.file || (mode.startsWith('RSA') ? '~/.ssh/id_rsa_4096' : mode.includes('FIDO2') ? '~/.ssh/id_ed25519_sk' : '~/.ssh/id_ed25519');
    if (/[\r\n\0]/.test(comment) || /[\r\n\0]/.test(file)) throw new Error('Control characters are not allowed.');
    const typeFlag = mode.startsWith('RSA') ? '-t rsa -b 4096' : mode.includes('FIDO2') ? '-t ed25519-sk -O resident' : '-t ed25519';
    return [`ssh-keygen ${typeFlag} -a 100 -C ${shQuote(comment)} -f ${shQuote(file)}`, `chmod 600 ${shQuote(file)} && chmod 644 ${shQuote(file + '.pub')}`].join('\n');
  }
  return { MAX_INPUT_BYTES, buildSshKeygen, panelConfig: { sample: 'comment=alice@laptop-2026\nfile=~/.ssh/id_ed25519_work', modes: ['Ed25519 (recommended)', 'FIDO2 Hardware (ed25519-sk)', 'RSA-4096 (legacy)'], code: true, placeholder: 'comment=user@host\nfile=~/.ssh/id_ed25519…', limitText: 'Up to 512 bytes · -a 100 KDF rounds', maxInputBytes: MAX_INPUT_BYTES, run: buildSshKeygen } };
}));

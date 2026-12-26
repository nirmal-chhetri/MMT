(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["shell-quote-escape"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  function escapeShell(input, mode = 'POSIX single-quote') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    if (mode === 'ANSI-C ($\'...\')') {
      return "$'" + input.replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/\n/g,'\\n').replace(/\r/g,'\\r').replace(/\t/g,'\\t') + "'";
    }
    if (input === '') return "''";
    if (/^[a-zA-Z0-9_@%+=:,./-]+$/.test(input)) return input;
    return "'" + input.replace(/'/g, "'\\''") + "'";
  }
  return { MAX_INPUT_BYTES, escapeShell, panelConfig: { sample: "file's $(rm -rf) & $HOME/*.txt", modes: ['POSIX single-quote', "ANSI-C ($'...')"], code: true, placeholder: 'Paste untrusted text to quote safely for Bash/sh…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: escapeShell } };
}));

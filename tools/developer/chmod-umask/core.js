(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["chmod-umask"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const symDigit = d => ((d & 4) ? 'r' : '-') + ((d & 2) ? 'w' : '-') + ((d & 1) ? 'x' : '-');
  const modeToSym = m => symDigit((m >> 6) & 7) + symDigit((m >> 3) & 7) + symDigit(m & 7);
  const oct3 = m => m.toString(8).padStart(3, '0');
  function calculateUmask(input) {
    if (typeof input !== 'string') throw new TypeError('Umask must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^0?([0-7]{3})$/.exec(input.trim());
    if (!m) throw new Error('Enter a 3-digit octal umask between 000 and 777 (e.g., 022 or 027).');
    const mask = parseInt(m[1], 8);
    const fileMode = 0o666 & (~mask & 0o777);
    const dirMode = 0o777 & (~mask & 0o777);
    return {
      umask: oct3(mask),
      fileOctal: oct3(fileMode),
      fileSymbolic: '-' + modeToSym(fileMode),
      dirOctal: oct3(dirMode),
      dirSymbolic: 'd' + modeToSym(dirMode),
      command: `umask 0${oct3(mask)}`
    };
  }
  function run(input, mode = 'Summary') {
    const r = calculateUmask(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Umask                 : 0${r.umask}`,
      `Default file (666 & ~): ${r.fileOctal}  (${r.fileSymbolic})`,
      `Default dir  (777 & ~): ${r.dirOctal}  (${r.dirSymbolic})`,
      `Shell command         : ${r.command}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, calculateUmask, run, panelConfig: {
    sample: '022', modes: ['Summary', 'JSON'], code: true,
    placeholder: 'Enter octal umask (e.g., 022, 027, 077)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

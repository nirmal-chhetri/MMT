(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["powershell-escape"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  function escapePowerShell(input, mode = 'Single-quoted literal') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    if (mode === 'Double-quoted (backtick)') {
      return '"' + input.replace(/`/g,'``').replace(/"/g,'`"').replace(/\$/g,'`$').replace(/\n/g,'`n').replace(/\r/g,'`r').replace(/\t/g,'`t') + '"';
    }
    return "'" + input.replace(/'/g, "''") + "'";
  }
  return { MAX_INPUT_BYTES, escapePowerShell, panelConfig: { sample: "O'Brien's $env:PATH \"test\"", modes: ['Single-quoted literal', 'Double-quoted (backtick)'], code: true, placeholder: 'Paste text to escape for PowerShell…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: escapePowerShell } };
}));

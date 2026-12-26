(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ini-validator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 250000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 250,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

function run(input, mode = 'Validate INI') {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    const errs = [], norm = [], seen = new Set();
    let sec = '', keys = 0, secs = 0;
    lines.forEach((raw, idx) => {
      const ln = idx + 1, t = raw.trim();
      if (!t || t.startsWith(';') || t.startsWith('#')) return;
      if (t.startsWith('[')) {
        if (!/^\[[^\]]+\]$/.test(t)) { errs.push('L' + ln + ': Unclosed or invalid [section].'); return; }
        sec = t.slice(1, -1).trim(); secs++;
        norm.push((norm.length ? '\n' : '') + '[' + sec + ']');
        return;
      }
      const eq = t.indexOf('=');
      if (eq === -1) { errs.push('L' + ln + ': Missing "=" in key=value pair.'); return; }
      const k = t.slice(0, eq).trim(), v = t.slice(eq + 1).trim();
      if (!k) { errs.push('L' + ln + ': Empty key name.'); return; }
      const fk = sec + '::' + k.toLowerCase();
      if (seen.has(fk)) errs.push('L' + ln + ': Duplicate key "' + k + '" in [' + (sec || 'root') + '].');
      seen.add(fk); keys++;
      norm.push(k + '=' + v);
    });
    if (errs.length) return 'INI ISSUES FOUND (' + errs.length + '):\n' + errs.join('\n');
    if (mode.startsWith('Normalized')) return norm.join('\n');
    return 'VALID INI\nSections: ' + secs + ' · Keys: ' + keys + ' · 0 issues found.';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "[server]\nhost = 127.0.0.1\nport = 8080\n; comment line",
      modes: ["Validate INI","Normalized INI output"],
      code: true,
      placeholder: "Paste INI file content to validate…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

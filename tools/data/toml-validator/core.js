(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["toml-validator"] = factory();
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

function run(input) {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    const errs = [], seen = new Set();
    let section = '', keys = 0, tables = 0;
    lines.forEach((raw, idx) => {
      const ln = idx + 1;
      const t = raw.trim();
      if (!t || t.startsWith('#')) return;
      if (t.startsWith('[')) {
        const tm = /^\[\[?\s*([A-Za-z0-9_."'-]+)\s*\]\]?\s*(?:#.*)?$/.exec(t);
        if (!tm) { errs.push('L' + ln + ': Malformed table header.'); return; }
        section = tm[1]; tables++; return;
      }
      const eq = t.indexOf('=');
      if (eq === -1) { errs.push('L' + ln + ': Expected key = value assignment.'); return; }
      const k = t.slice(0, eq).trim(), v = t.slice(eq + 1).trim();
      if (!/^(?:[A-Za-z0-9_-]+(?:.[A-Za-z0-9_-]+)*|"[^"]+"|'[^']+')$/.test(k)) errs.push('L' + ln + ': Invalid key "' + k + '".');
      const full = section + '::' + k;
      if (seen.has(full)) errs.push('L' + ln + ': Duplicate key "' + k + '" in [' + (section || 'root') + '].');
      seen.add(full);
      if (!v) errs.push('L' + ln + ': Missing value for "' + k + '".');
      else if (v.startsWith('"') && !/^"(?:\\.|[^"\\])*"\s*(?:#.*)?$/.test(v)) errs.push('L' + ln + ': Unterminated string value.');
      keys++;
    });
    if (!errs.length) return 'VALID TOML\nTables: ' + tables + ' · Keys: ' + keys + ' · 0 issues found.';
    return 'TOML ISSUES FOUND (' + errs.length + '):\n' + errs.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "title = \"MMT\"\n[limits]\nmax_js = 40960\noffline = true",
      modes: ["Validate TOML"],
      code: true,
      placeholder: "Paste TOML config to validate…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

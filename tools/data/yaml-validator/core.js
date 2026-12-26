(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["yaml-validator"] = factory();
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
    const errs = [], seen = new Map();
    let totalKeys = 0;
    lines.forEach((raw, idx) => {
      const ln = idx + 1;
      if (!raw.trim() || /^\s*#/.test(raw) || /^---$|^\.\.\.$/.test(raw.trim())) return;
      const indM = /^([ \t]*)/.exec(raw)[1];
      if (indM.includes('\t')) errs.push('L' + ln + ': Tab character in indentation (YAML requires spaces).');
      const trimmed = raw.trim();
      const dq = (trimmed.replace(/\\"/g, '').match(/"/g) || []).length;
      if (dq % 2 === 1 && !trimmed.includes('#')) errs.push('L' + ln + ': Unbalanced double quotes.');
      if (!trimmed.startsWith('-')) {
        const km = /^([^:#]+):(?:\s+(.*))?$/.exec(trimmed);
        if (!km && !/^[\[{}\]]/.test(trimmed)) errs.push('L' + ln + ': Expected "key: value" or list item.');
        if (km) {
          totalKeys++;
          const scopeKey = indM.length + ':' + km[1].trim();
          if (indM.length === 0 && seen.has(scopeKey)) errs.push('L' + ln + ': Duplicate top-level key "' + km[1].trim() + '".');
          seen.set(scopeKey, ln);
        }
      }
    });
    if (!errs.length) return 'VALID YAML (heuristic lint)\nLines: ' + lines.length + ' · Keys detected: ' + totalKeys + ' · 0 issues found.';
    return 'YAML ISSUES FOUND (' + errs.length + '):\n' + errs.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "name: mmt\nversion: 6\nlimits:\n  max_js: 40960\n  offline: true",
      modes: ["Lint & report issues"],
      code: true,
      placeholder: "Paste YAML config to check indentation and syntax…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

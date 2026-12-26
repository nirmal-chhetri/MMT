(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["letter-frequency"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

function run(input, mode = 'Letters only (case-insensitive)') {
    assertInput(input);
    const chars = [];
    for (const ch of Array.from(input)) {
      if (mode === 'All non-space characters') {
        if (!/\s/.test(ch)) chars.push(ch);
      } else if (/\p{L}/u.test(ch)) {
        chars.push(ch.toLowerCase());
      }
    }
    if (!chars.length) return 'No characters found.';
    const counts = new Map();
    for (const c of chars) counts.set(c, (counts.get(c) || 0) + 1);
    const rows = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    if (mode === 'CSV (char,count,pct)') {
      const esc = s => /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      return assertOutput(['char,count,percent', ...rows.map(([c, n]) => esc(c) + ',' + n + ',' + ((n / chars.length) * 100).toFixed(2))].join('\n'));
    }
    const maxN = rows[0][1];
    const lines = ['Total analyzed: ' + chars.length + ' · Unique: ' + rows.length, ''];
    for (const [c, n] of rows) {
      const pct = ((n / chars.length) * 100).toFixed(1).padStart(5) + '%';
      const bar = '#'.repeat(Math.max(1, Math.round((n / maxN) * 20)));
      lines.push(c.padEnd(4) + String(n).padStart(5) + '  ' + pct + '  ' + bar);
    }
    return assertOutput(lines.join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Sphinx of black quartz, judge my vow!",
      modes: ["Letters only (case-insensitive)","All non-space characters","CSV (char,count,pct)"],
      code: true,
      placeholder: "Paste text to analyze letter frequencies…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

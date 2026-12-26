(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["word-frequency"] = factory();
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

function run(input, mode = 'Most frequent first') {
    assertInput(input);
    const words = input.toLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || [];
    if (!words.length) return 'No words found.';
    const counts = new Map();
    for (const w of words) counts.set(w, (counts.get(w) || 0) + 1);
    const rows = [...counts.entries()];
    if (mode === 'Alphabetical') rows.sort((a, b) => a[0].localeCompare(b[0]));
    else rows.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    if (mode === 'CSV (word,count,pct)') {
      return assertOutput(['word,count,percent', ...rows.map(([w, c]) => w + ',' + c + ',' + ((c / words.length) * 100).toFixed(2))].join('\n'));
    }
    const maxW = Math.min(24, Math.max(4, ...rows.map(([w]) => w.length)));
    const lines = ['Total words: ' + words.length + ' · Unique: ' + rows.length, ''];
    for (const [w, c] of rows) {
      lines.push(w.padEnd(maxW + 2) + String(c).padStart(5) + '  (' + ((c / words.length) * 100).toFixed(1) + '%)');
    }
    return assertOutput(lines.join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Fast local tools stay fast when tools run local and offline.",
      modes: ["Most frequent first","Alphabetical","CSV (word,count,pct)"],
      code: true,
      placeholder: "Paste text to analyze word frequencies…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

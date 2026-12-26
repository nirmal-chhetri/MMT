(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ngram-extractor"] = factory();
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

function run(input, mode = 'Word bigrams (2-grams)') {
    assertInput(input);
    const counts = new Map();
    if (mode === 'Character 3-grams') {
      const clean = Array.from(input.toLowerCase().replace(/\s+/g, ' ').trim());
      if (clean.length < 3) return 'Need at least 3 characters.';
      for (let i = 0; i <= clean.length - 3; i++) {
        const g = clean.slice(i, i + 3).join('');
        counts.set(g, (counts.get(g) || 0) + 1);
      }
    } else {
      const n = mode.includes('4') ? 4 : mode.includes('3') ? 3 : 2;
      const words = input.toLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || [];
      if (words.length < n) return 'Need at least ' + n + ' words.';
      for (let i = 0; i <= words.length - n; i++) {
        const g = words.slice(i, i + n).join(' ');
        counts.set(g, (counts.get(g) || 0) + 1);
      }
    }
    const rows = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return assertOutput(rows.map(([g, c]) => String(c).padStart(4) + '  ' + g).join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "offline tools stay fast and offline tools keep data private",
      modes: ["Word bigrams (2-grams)","Word trigrams (3-grams)","Word 4-grams","Character 3-grams"],
      code: true,
      placeholder: "Paste text to extract recurring n-grams…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

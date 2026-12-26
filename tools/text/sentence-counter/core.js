(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sentence-counter"] = factory();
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

function run(input, mode = 'Summary') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n').trim();
    if (!norm) return 'Sentences: 0\nParagraphs: 0\nWords: 0';
    const paras = norm.split(/\n\s*\n+/).filter(p => p.trim());
    const sents = [];
    for (const p of paras) {
      for (const s of p.replace(/\n+/g, ' ').split(/(?<=[.!?])\s+/)) {
        const t = s.trim();
        if (t && /[\p{L}\p{N}]/u.test(t)) sents.push(t);
      }
    }
    if (mode === 'List sentences') {
      return sents.map((s, i) => (i + 1) + '. ' + s).join('\n') || 'No sentences found.';
    }
    const counts = sents.map(s => (s.match(/\S+/gu) || []).length);
    const totalW = counts.reduce((a, b) => a + b, 0);
    const avg = counts.length ? (totalW / counts.length).toFixed(1) : '0';
    return [
      'Sentences:            ' + sents.length,
      'Paragraphs:           ' + paras.length,
      'Words:                ' + totalW,
      'Avg words/sentence:   ' + avg,
      'Shortest / Longest:   ' + (counts.length ? Math.min(...counts) + ' / ' + Math.max(...counts) + ' words' : '0 / 0')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Short sentences work well. They make technical writing easy to scan!\n\nDo you check paragraph length too? Yes.",
      modes: ["Summary","List sentences"],
      code: true,
      placeholder: "Paste prose or paragraphs here…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

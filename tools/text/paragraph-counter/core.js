(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["paragraph-counter"] = factory();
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

function run(input, mode = 'Summary stats') {
    assertInput(input);
    const paras = input.replace(/\r\n?/g, '\n').trim().split(/\n\s*\n+/).map(p => p.trim()).filter(Boolean);
    if (!paras.length) return 'Paragraphs: 0\nWords: 0';
    const wCounts = paras.map(p => (p.match(/\S+/gu) || []).length);
    const totalW = wCounts.reduce((a, b) => a + b, 0);
    if (mode === 'Numbered paragraphs') {
      return paras.map((p, i) => '[' + (i + 1) + '] ' + p).join('\n\n');
    }
    if (mode === 'Per-paragraph breakdown') {
      return paras.map((p, i) => {
        const preview = p.replace(/\s+/g, ' ').slice(0, 48);
        return 'P' + (i + 1) + ': ' + wCounts[i] + ' words · ' + Array.from(p).length + ' chars — ' + preview + (p.length > 48 ? '…' : '');
      }).join('\n');
    }
    return [
      'Paragraphs:           ' + paras.length,
      'Total words:          ' + totalW,
      'Avg words/paragraph:  ' + (totalW / paras.length).toFixed(1),
      'Shortest paragraph:   ' + Math.min(...wCounts) + ' words',
      'Longest paragraph:    ' + Math.max(...wCounts) + ' words'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "First paragraph introduces the core idea clearly.\n\nSecond paragraph explains why local tools respect privacy and work offline.\n\nThird closes concisely.",
      modes: ["Summary stats","Per-paragraph breakdown","Numbered paragraphs"],
      code: true,
      placeholder: "Paste multi-paragraph text here…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

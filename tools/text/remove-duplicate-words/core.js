(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["remove-duplicate-words"] = factory();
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

function run(input, mode = 'Remove consecutive repeats') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const norm = input.replace(/\r\n?/g, '\n');
    if (mode === 'Remove consecutive repeats') {
      return norm.replace(/\b([\p{L}\p{N}]+)(?:[ \t]+\1)+\b/giu, '$1').split('\n').join(eol);
    }
    const ci = mode === 'Unique words (case-insensitive)';
    const seen = new Set();
    return norm.split('\n').map(line => {
      const kept = [];
      for (const w of line.split(/\s+/).filter(Boolean)) {
        const k = ci ? w.toLowerCase() : w;
        if (!seen.has(k)) { seen.add(k); kept.push(w); }
      }
      return kept.join(' ');
    }).join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "The the quick brown fox jumps over the lazy fox fox.",
      modes: ["Remove consecutive repeats","Unique words (case-insensitive)","Unique words (case-sensitive)"],
      code: false,
      placeholder: "Paste text with repeated words…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

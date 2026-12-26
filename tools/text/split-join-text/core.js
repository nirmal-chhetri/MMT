(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["split-join-text"] = factory();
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

function run(input, mode = 'Comma to lines') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n').trim();
    if (!norm) return '';
    if (mode === 'Comma to lines') return norm.split(',').map(s => s.trim()).filter(Boolean).join('\n');
    if (mode === 'Semicolon to lines') return norm.split(';').map(s => s.trim()).filter(Boolean).join('\n');
    if (mode === 'Whitespace to lines') return norm.split(/\s+/).filter(Boolean).join('\n');
    const items = norm.split('\n').map(s => s.trim()).filter(Boolean);
    if (mode === 'Lines to pipe (|)') return items.join(' | ');
    if (mode === 'Lines to space') return items.join(' ');
    return items.join(', ');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "alpha, beta, gamma, delta",
      modes: ["Comma to lines","Semicolon to lines","Whitespace to lines","Lines to comma","Lines to pipe (|)","Lines to space"],
      code: true,
      placeholder: "Paste delimited text or one item per line…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

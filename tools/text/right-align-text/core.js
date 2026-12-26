(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["right-align-text"] = factory();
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

function run(input, mode = 'Align to longest line') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const lines = input.replace(/\r\n?/g, '\n').split('\n').map(l => l.trimEnd());
    const longest = Math.max(1, ...lines.map(l => Array.from(l.trimStart()).length));
    const fixed = Number(mode.match(/\d+/)?.[0]) || 0;
    const width = Math.max(longest, fixed);
    return assertOutput(lines.map(l => {
      const t = l.trim();
      if (!t) return '';
      return ' '.repeat(Math.max(0, width - Array.from(t).length)) + t;
    }).join(eol));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "$12.50\n$1,240.00\n$8.99",
      modes: ["Align to longest line","Align to 40 columns","Align to 60 columns","Align to 80 columns"],
      code: true,
      placeholder: "Paste lines or numbers to right-align…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

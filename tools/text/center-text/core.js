(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["center-text"] = factory();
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

function run(input, mode = 'Center to longest line') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const lines = input.replace(/\r\n?/g, '\n').split('\n').map(l => l.trim());
    const longest = Math.max(1, ...lines.map(l => Array.from(l).length));
    const fixed = Number(mode.match(/\d+/)?.[0]) || 0;
    const width = Math.max(longest, fixed);
    return assertOutput(lines.map(l => {
      const len = Array.from(l).length;
      if (!len) return '';
      const left = Math.floor((width - len) / 2);
      return ' '.repeat(left) + l;
    }).join(eol));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "MMT\nOffline Microtools\nZero Network After Load",
      modes: ["Center to longest line","Center in 60 columns","Center in 80 columns","Center in 40 columns"],
      code: true,
      placeholder: "Paste lines to center-align…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

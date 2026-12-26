(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pad-lines"] = factory();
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

function run(input, mode = 'Zero-pad left (longest line)') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    const maxLen = Math.max(1, ...lines.map(l => Array.from(l).length));
    const width = mode.includes('8 chars') ? Math.max(8, maxLen) : maxLen;
    const fill = mode.startsWith('Zero') ? '0' : ' ';
    const right = mode.includes('right');
    return assertOutput(lines.map(l => {
      const len = Array.from(l).length;
      const pad = fill.repeat(Math.max(0, width - len));
      return right ? l + pad : pad + l;
    }).join(eol));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "7\n42\n108\n2026",
      modes: ["Zero-pad left (longest line)","Space-pad left (longest line)","Space-pad right (longest line)","Zero-pad left to 8 chars"],
      code: true,
      placeholder: "Paste one value per line to pad…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

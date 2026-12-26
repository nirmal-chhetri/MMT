(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sort-lines-length"] = factory();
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
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

function run(input, mode = 'Shortest first') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const desc = mode.startsWith('Longest');
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    return lines.sort((a, b) => {
      const d = Array.from(a).length - Array.from(b).length;
      return (desc ? -d : d) || a.localeCompare(b);
    }).join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "banana\nfig\nwatermelon\napple\nkiwi",
      modes: ["Shortest first","Longest first"],
      code: true,
      placeholder: "Paste lines to sort by character length…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

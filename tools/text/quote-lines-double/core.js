(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["quote-lines-double"] = factory();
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

function run(input, mode = '"line" (JSON escaped)') {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n').filter(l => l.length > 0);
    if (mode === 'JSON string array') return assertOutput(JSON.stringify(lines, null, 2));
    const q = lines.map(l => JSON.stringify(l));
    return assertOutput(mode.includes('comma') ? q.join(',\n') : q.join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "alpha\nbeta \"2\"\ngamma",
      modes: ["\"line\" (JSON escaped)","\"line\", (comma list)","JSON string array"],
      code: true,
      placeholder: "Paste one item per line…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

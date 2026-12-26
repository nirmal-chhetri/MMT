(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["unescape-csv-field"] = factory();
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

function unesc(s) {
    const t = s.trim();
    if (t.startsWith('"') && t.endsWith('"') && t.length >= 2) {
      return t.slice(1, -1).replace(/""/g, '"');
    }
    return s;
  }
  function run(input, mode = 'Unescape single CSV cell') {
    assertInput(input);
    if (mode === 'Unescape each line') {
      return input.replace(/\r\n?/g, '\n').split('\n').map(unesc).join('\n');
    }
    return unesc(input);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "\"He said, \"\"Hello, world!\"\"\nSecond line\"",
      modes: ["Unescape single CSV cell","Unescape each line"],
      code: true,
      placeholder: "Paste an escaped CSV cell (\"...\")…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

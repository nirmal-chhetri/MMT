(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["escape-csv-field"] = factory();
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

const esc = (s, force) => (force || /[",\r\n]/.test(s)) ? '"' + s.replace(/"/g, '""') + '"' : s;
  function run(input, mode = 'Escape entire input as 1 CSV cell') {
    assertInput(input);
    if (mode === 'Escape each line as a CSV cell') {
      return input.replace(/\r\n?/g, '\n').split('\n').map(l => esc(l, false)).join('\n');
    }
    return esc(input, mode === 'Always wrap in quotes');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "He said, \"Hello, world!\"\nSecond line",
      modes: ["Escape entire input as 1 CSV cell","Escape each line as a CSV cell","Always wrap in quotes"],
      code: true,
      placeholder: "Paste raw text to escape as a CSV field…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

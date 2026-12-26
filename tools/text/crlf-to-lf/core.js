(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["crlf-to-lf"] = factory();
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

function run(input, mode = 'Convert to LF (\n)') {
    assertInput(input);
    if (mode.startsWith('Inspect')) {
      const crlf = (input.match(/\r\n/g) || []).length;
      const lf = (input.replace(/\r\n/g, '').match(/\n/g) || []).length;
      const cr = (input.replace(/\r\n/g, '').match(/\r/g) || []).length;
      return 'CRLF (\\r\\n): ' + crlf + '\nLF (\\n):     ' + lf + '\nCR (\\r):     ' + cr;
    }
    return input.replace(/\r\n?/g, '\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "line one\r\nline two\r\nline three",
      modes: ["Convert to LF (\\n)","Inspect line ending counts"],
      code: true,
      placeholder: "Paste text to normalize line endings to LF…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

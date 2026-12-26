(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["lf-to-crlf"] = factory();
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

function run(input, mode = 'Convert to CRLF (\r\n)') {
    assertInput(input);
    const out = input.replace(/\r\n?/g, '\n').replace(/\n/g, '\r\n');
    return mode.includes('escaped') ? out.replace(/\r\n/g, '\\r\\n\n') : out;
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "line one\nline two\nline three",
      modes: ["Convert to CRLF (\\r\\n)","Show escaped (\\r\\n visible)"],
      code: true,
      placeholder: "Paste LF text to convert to CRLF…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["trim-trailing-spaces"] = factory();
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

function run(input, mode = 'Trim trailing whitespace') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const fn = mode === 'Trim both ends' ? l => l.trim() : mode === 'Trim leading whitespace' ? l => l.replace(/^[ \t]+/, '') : l => l.replace(/[ \t]+$/, '');
    return input.replace(/\r\n?/g, '\n').split('\n').map(fn).join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "  keep indent   \nclean me\t  \n  both sides  ",
      modes: ["Trim trailing whitespace","Trim both ends","Trim leading whitespace"],
      code: true,
      placeholder: "Paste text or code with extra spaces…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

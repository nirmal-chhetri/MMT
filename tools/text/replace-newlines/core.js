(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["replace-newlines"] = factory();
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

function run(input, mode = 'Single space') {
    assertInput(input);
    const rep = mode === 'Literal \\n escape' ? '\\n' : mode === 'HTML <br>' ? '<br>' : mode.startsWith('Comma') ? ', ' : mode.startsWith('Remove') ? '' : ' ';
    return assertOutput(input.replace(/\r\n?/g, '\n').split('\n').join(rep));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Line one\nLine two\nLine three",
      modes: ["Single space","Literal \\n escape","HTML <br>","Comma + space (, )","Remove completely"],
      code: true,
      placeholder: "Paste multi-line text to flatten…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

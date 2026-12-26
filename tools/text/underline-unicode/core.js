(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["underline-unicode"] = factory();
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
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

function run(input, mode = 'Single underline (U+0332)') {
    assertInput(input);
    if (mode.startsWith('Remove')) return input.replace(/[\u0332\u0333]/g, '');
    const mark = mode.includes('U+0333') ? '\u0333' : '\u0332';
    return Array.from(input).map(c => /\r|\n/.test(c) ? c : c + mark).join('');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Important heading",
      modes: ["Single underline (U+0332)","Double underline (U+0333)","Remove underline"],
      code: false,
      placeholder: "Type text to underline with Unicode combining marks…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

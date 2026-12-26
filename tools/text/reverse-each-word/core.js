(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["reverse-each-word"] = factory();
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

const rev = s => Array.from(s).reverse().join('');
  function run(input, mode = 'Reverse each word (keep punctuation)') {
    assertInput(input);
    if (mode.includes('space-delimited')) return input.replace(/\S+/g, rev);
    return input.replace(/[\p{L}\p{N}]+/gu, rev);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Hello world! Café 🚀test",
      modes: ["Reverse each word (keep punctuation)","Reverse space-delimited tokens"],
      code: false,
      placeholder: "Type text to reverse each word in place…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

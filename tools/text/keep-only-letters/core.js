(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["keep-only-letters"] = factory();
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

function run(input, mode = 'Letters & spaces') {
    assertInput(input);
    if (mode === 'Letters only (no spaces)') return (input.match(/\p{L}+/gu) || []).join('');
    if (mode === 'ASCII A-Z & spaces') return input.replace(/[^A-Za-z\s]+/g, '').replace(/[ \t]{2,}/g, ' ').trim();
    return input.replace(/[^\p{L}\s]+/gu, '').replace(/[ \t]{2,}/g, ' ').trim();
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Order #4821: Café Latte (2x) — $9.50!",
      modes: ["Letters & spaces","Letters only (no spaces)","ASCII A-Z & spaces"],
      code: false,
      placeholder: "Paste mixed text to keep only letters…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

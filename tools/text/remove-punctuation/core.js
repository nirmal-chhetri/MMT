(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["remove-punctuation"] = factory();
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

function run(input, mode = 'Remove all punctuation') {
    assertInput(input);
    if (mode === 'Replace with spaces') {
      return input.replace(/[\p{P}]+/gu, ' ').replace(/[ \t]{2,}/g, ' ').trim();
    }
    if (mode === 'Keep hyphens & apostrophes') {
      return input.replace(/(?![-'’])[\p{P}]/gu, '');
    }
    return input.replace(/[\p{P}]/gu, '');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Hello, world! It’s a well-tested, 100% offline tool (v4).",
      modes: ["Remove all punctuation","Replace with spaces","Keep hyphens & apostrophes"],
      code: false,
      placeholder: "Paste text to strip punctuation from…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["toggle-case"] = factory();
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

function swapChar(ch) {
    const lo = ch.toLowerCase(), up = ch.toUpperCase();
    return ch === lo ? up : lo;
  }
  function run(input, mode = 'Invert all letters') {
    assertInput(input);
    if (mode === 'Invert first letter of each word') {
      return input.replace(/(^|[\s(\[{"'-])([\p{L}])/gu, (_, p, c) => p + swapChar(c));
    }
    return Array.from(input).map(swapChar).join('');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "hELLO wORLD — fIX cAPS lOCK!",
      modes: ["Invert all letters","Invert first letter of each word"],
      code: false,
      placeholder: "Paste text with inverted or Caps-Lock casing…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["alternating-case"] = factory();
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

function run(input, mode = 'Start lowercase (aLtErNaTiNg)') {
    assertInput(input);
    let upper = mode.startsWith('Start uppercase');
    let out = '';
    for (const ch of Array.from(input)) {
      if (/\p{L}/u.test(ch)) {
        out += upper ? ch.toUpperCase() : ch.toLowerCase();
        upper = !upper;
      } else {
        out += ch;
      }
    }
    return out;
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Offline microtools work everywhere!",
      modes: ["Start lowercase (aLtErNaTiNg)","Start uppercase (AlTeRnAtInG)"],
      code: false,
      placeholder: "Type text to alternate letter casing…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

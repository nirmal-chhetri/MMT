(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["normalize-unicode-nfc"] = factory();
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

function run(input, mode = 'Normalize to NFC') {
    assertInput(input);
    if (mode.startsWith('Compare')) {
      const nfc = input.normalize('NFC');
      return 'Input UTF-16 units: ' + input.length + '\nNFC UTF-16 units:   ' + nfc.length + '\nAlready NFC:        ' + (input === nfc ? 'Yes' : 'No') + '\n\n' + nfc;
    }
    return input.normalize(mode.includes('NFKC') ? 'NFKC' : 'NFC');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Café — résumé (ﬁle)",
      modes: ["Normalize to NFC","Normalize to NFKC (compatibility)","Compare NFC vs input"],
      code: true,
      placeholder: "Paste Unicode text to normalize to NFC/NFKC…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

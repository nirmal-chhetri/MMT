(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["keep-only-digits"] = factory();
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

function run(input, mode = 'Digits per line') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    if (mode === 'All digits merged') return input.replace(/\D+/g, '');
    if (mode === 'Digits & decimals') {
      return input.replace(/\r\n?/g, '\n').split('\n').map(l => l.replace(/[^0-9.]+/g, '')).join(eol);
    }
    return input.replace(/\r\n?/g, '\n').split('\n').map(l => l.replace(/\D+/g, '')).join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Phone: +1 (555) 014-8920\nOrder: SKU-2026-0491",
      modes: ["Digits per line","All digits merged","Digits & decimals"],
      code: true,
      placeholder: "Paste text containing numbers, IDs, or phone strings…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

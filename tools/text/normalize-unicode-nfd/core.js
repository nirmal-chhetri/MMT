(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["normalize-unicode-nfd"] = factory();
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

function run(input, mode = 'Normalize to NFD') {
    assertInput(input);
    const form = mode.includes('NFKD') ? 'NFKD' : 'NFD';
    const out = input.normalize(form);
    if (mode.startsWith('Inspect')) {
      return Array.from(out).map(c => c + ' U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' ');
    }
    return out;
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Café résumé naïve",
      modes: ["Normalize to NFD","Normalize to NFKD","Inspect NFD code points"],
      code: true,
      placeholder: "Paste composed Unicode text to decompose to NFD…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

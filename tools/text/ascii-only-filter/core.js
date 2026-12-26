(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ascii-only-filter"] = factory();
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

function run(input, mode = 'Transliterate then keep ASCII') {
    assertInput(input);
    let s = input;
    if (mode.startsWith('Transliterate')) {
      s = s.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/\u2014/g, '--').replace(/\u2013/g, '-').replace(/\u2026/g, '...')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }
    return s.replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '').replace(/[ ]{2,}/g, ' ').trim();
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "“Hello” — Café 🚀 100% local!",
      modes: ["Transliterate then keep ASCII","Strip all non-ASCII strictly"],
      code: true,
      placeholder: "Paste text to filter down to printable ASCII…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

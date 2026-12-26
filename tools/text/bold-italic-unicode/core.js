(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["bold-italic-unicode"] = factory();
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

const OFF = {
    'Sans-Serif Bold': [0x1D5D4, 0x1D5EE, 0x1D7EC],
    'Sans-Serif Bold Italic': [0x1D63C, 0x1D656, 0x1D7EC],
    'Serif Italic': [0x1D434, 0x1D44E, 0],
    'Monospace': [0x1D670, 0x1D68A, 0x1D7F6]
  };
  function run(input, mode = 'Sans-Serif Bold') {
    assertInput(input);
    const [up, lo, dg] = OFF[mode] || OFF['Sans-Serif Bold'];
    return Array.from(input).map(ch => {
      const c = ch.charCodeAt(0);
      if (c >= 65 && c <= 90) return String.fromCodePoint(up + (c - 65));
      if (c >= 97 && c <= 122) {
        if (mode === 'Serif Italic' && c === 104) return '\u210E';
        return String.fromCodePoint(lo + (c - 97));
      }
      if (dg && c >= 48 && c <= 57) return String.fromCodePoint(dg + (c - 48));
      return ch;
    }).join('');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Offline Microtools 2026",
      modes: ["Sans-Serif Bold","Sans-Serif Bold Italic","Serif Italic","Monospace"],
      code: false,
      placeholder: "Type ASCII letters and digits to style…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

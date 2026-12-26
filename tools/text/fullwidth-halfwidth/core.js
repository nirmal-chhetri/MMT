(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["fullwidth-halfwidth"] = factory();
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

function run(input, mode = 'To Fullwidth (ＡＢＣ)') {
    assertInput(input);
    const toHalf = mode.startsWith('To Halfwidth');
    return Array.from(input).map(ch => {
      const cp = ch.codePointAt(0);
      if (toHalf) {
        if (cp === 0x3000) return ' ';
        if (cp >= 0xFF01 && cp <= 0xFF5E) return String.fromCharCode(cp - 0xFEE0);
        return ch;
      }
      if (cp === 0x20) return '\u3000';
      if (cp >= 0x21 && cp <= 0x7E) return String.fromCharCode(cp + 0xFEE0);
      return ch;
    }).join('');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Hello MMT 2026!",
      modes: ["To Fullwidth (ＡＢＣ)","To Halfwidth (ABC)"],
      code: false,
      placeholder: "Type ASCII or fullwidth Unicode text…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

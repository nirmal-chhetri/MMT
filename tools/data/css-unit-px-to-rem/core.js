(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["css-unit-px-to-rem"] = factory();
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

const fmt = n => { const v = normZero(Number(n.toFixed(4))); return String(v); };
  function run(input, mode = 'px -> rem (16px base)') {
    assertInput(input);
    const base = mode.includes('10px') ? 10 : 16;
    if (mode.startsWith('rem -> px')) {
      return input.replace(/(-?(?:\d+\.\d+|\d+|\.\d+))rem\b/gi, (_, n) => fmt(Number(n) * base) + 'px');
    }
    return input.replace(/(-?(?:\d+\.\d+|\d+|\.\d+))px\b/gi, (_, n) => {
      const val = Number(n);
      return val === 0 ? '0' : fmt(val / base) + 'rem';
    });
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: ".card {\n  padding: 24px 16px;\n  font-size: 18px;\n  border-radius: 12px;\n}",
      modes: ["px -> rem (16px base)","rem -> px (16px base)","px -> rem (10px base)"],
      code: true,
      placeholder: "Paste CSS rules or pixel values (e.g. 24px)…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

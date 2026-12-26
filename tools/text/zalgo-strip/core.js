(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["zalgo-strip"] = factory();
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

const COMBINING_RE = /\p{M}/u;
  function run(input, mode = 'Strip all combining marks') {
    assertInput(input);
    if (mode === 'Count combining marks') {
      const n = (input.match(/\p{M}/gu) || []).length;
      const base = Array.from(input).filter(c => !COMBINING_RE.test(c)).length;
      return 'Base characters: ' + base + '\nCombining marks: ' + n + '\nRatio: ' + (base ? (n / base).toFixed(2) : '0.00') + ' marks/char';
    }
    if (mode.startsWith('Cap to 1')) {
      let out = '', runLen = 0;
      for (const ch of Array.from(input.normalize('NFD'))) {
        if (COMBINING_RE.test(ch)) {
          if (runLen < 1) { out += ch; runLen++; }
        } else {
          out += ch; runLen = 0;
        }
      }
      return out.normalize('NFC');
    }
    return input.normalize('NFD').replace(/\p{M}+/gu, '');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "H̸̨̛ȩ̵l̷̢l̶̛o̵̧ ̸̢M̵̛M̷̧T̸̨!",
      modes: ["Strip all combining marks","Cap to 1 combining mark (keep normal accents)","Count combining marks"],
      code: false,
      placeholder: "Paste Zalgo or glitchy Unicode text here…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

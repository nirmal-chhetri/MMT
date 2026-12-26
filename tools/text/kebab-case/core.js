(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["kebab-case"] = factory();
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

function toKebab(s, upper) {
    const out = s
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean)
      .map(w => upper ? w.toUpperCase() : w.toLowerCase())
      .join('-');
    return out;
  }
  function run(input, mode = 'kebab-case (per line)') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const up = mode.startsWith('COBOL');
    return input.replace(/\r\n?/g, '\n').split('\n').map(l => toKebab(l, up)).join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "PrimaryActionButton\nmax_upload_size\nHello World 2026",
      modes: ["kebab-case (per line)","COBOL-CASE (UPPER-KEBAB)"],
      code: true,
      placeholder: "Paste identifiers or titles to convert to kebab-case…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

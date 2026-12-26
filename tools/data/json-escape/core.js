(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-escape"] = factory();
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

function run(input, mode = 'Escape (with quotes)') {
    assertInput(input);
    if (mode === 'Unescape JSON string') {
      const trimmed = input.trim();
      if (!trimmed) return '';
      const candidate = trimmed.startsWith('"') && trimmed.endsWith('"') ? trimmed : '"' + trimmed + '"';
      try {
        const val = JSON.parse(candidate);
        if (typeof val !== 'string') throw new Error();
        return val;
      } catch {
        throw new Error('Invalid escaped JSON string. Check backslashes and quotes.');
      }
    }
    const escaped = JSON.stringify(input);
    return assertOutput(mode === 'Escape (inner only)' ? escaped.slice(1, -1) : escaped);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Line 1\n\"Quoted\" & path\\to\\file\t🚀",
      modes: ["Escape (with quotes)","Escape (inner only)","Unescape JSON string"],
      code: true,
      placeholder: "Paste plain text or an escaped JSON string…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

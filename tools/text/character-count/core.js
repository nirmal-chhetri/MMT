(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["character-count"] = factory();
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

function run(input, mode = 'Detailed breakdown') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n');
    const cp = Array.from(norm);
    const noSpace = cp.filter(c => !/\s/.test(c)).length;
    const bytes = enc.encode(input).length;
    const words = norm.match(/\S+/gu)?.length || 0;
    const lines = norm ? norm.split('\n').length : 0;
    const ascii = cp.filter(c => c.codePointAt(0) < 128).length;
    const nonAscii = cp.length - ascii;
    if (mode === 'Compact summary') {
      return cp.length + ' chars · ' + noSpace + ' no-space · ' + bytes + ' UTF-8 bytes · ' + words + ' words · ' + lines + ' lines';
    }
    return [
      'Characters (code points): ' + cp.length.toLocaleString(),
      'UTF-16 code units:        ' + norm.length.toLocaleString(),
      'Without whitespace:       ' + noSpace.toLocaleString(),
      'UTF-8 bytes:              ' + bytes.toLocaleString(),
      'ASCII / Non-ASCII:        ' + ascii.toLocaleString() + ' / ' + nonAscii.toLocaleString(),
      'Words:                    ' + words.toLocaleString(),
      'Lines:                    ' + lines.toLocaleString()
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Hello, MMT! 🚀\nLine two.",
      modes: ["Detailed breakdown","Compact summary"],
      code: true,
      placeholder: "Type or paste text to inspect character counts…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

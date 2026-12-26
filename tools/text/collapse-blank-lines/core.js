(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["collapse-blank-lines"] = factory();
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

function run(input, mode = 'Max 1 blank line') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const maxB = mode.includes('2') ? 2 : 1;
    const cleaned = input.replace(/\r\n?/g, '\n').replace(/^[ \t]+$/gm, '');
    const re = new RegExp('\\n{' + (maxB + 2) + ',}', 'g');
    return cleaned.replace(re, '\n'.repeat(maxB + 1)).split('\n').join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Paragraph 1\n\n\n\nParagraph 2\n\n   \n\nParagraph 3",
      modes: ["Max 1 blank line","Max 2 blank lines"],
      code: true,
      placeholder: "Paste text with excessive vertical blank spacing…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

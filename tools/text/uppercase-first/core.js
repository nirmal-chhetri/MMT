(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["uppercase-first"] = factory();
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

function run(input, mode = 'First letter of each word') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const norm = input.replace(/\r\n?/g, '\n');
    if (mode === 'First letter of text only') {
      return norm.replace(/[\p{L}]/u, c => c.toUpperCase()).split('\n').join(eol);
    }
    if (mode === 'First letter of each line') {
      return norm.split('\n').map(l => l.replace(/[\p{L}]/u, c => c.toUpperCase())).join(eol);
    }
    return norm.replace(/(^|[\s(\[{"'“‘-])([\p{L}])/gu, (_, p, c) => p + c.toUpperCase()).split('\n').join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "hello world from mMT\nsecond line here",
      modes: ["First letter of each word","First letter of each line","First letter of text only"],
      code: false,
      placeholder: "Type or paste text to capitalize…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

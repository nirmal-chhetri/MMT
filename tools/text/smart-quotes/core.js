(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["smart-quotes"] = factory();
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

function toSmart(s) {
    return s
      .replace(/\.\.\./g, '…')
      .replace(/---/g, '—')
      .replace(/--/g, '–')
      .replace(/(^|[\s(\[{\u2014\u2013])"/g, '$1“')
      .replace(/"/g, '”')
      .replace(/(^|[\s(\[{\u2014\u2013])'/g, '$1‘')
      .replace(/'/g, '’');
  }
  function toStraight(s) {
    return s
      .replace(/[\u201C\u201D\u201E\u00AB\u00BB]/g, '"')
      .replace(/[\u2018\u2019\u201A]/g, "'")
      .replace(/\u2026/g, '...')
      .replace(/\u2014/g, '---')
      .replace(/\u2013/g, '--');
  }
  function run(input, mode = 'Straighten to ASCII') {
    assertInput(input);
    return mode === 'Convert to smart quotes' ? toSmart(input) : toStraight(input);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "\"Wait...\" she said -- \"it's 100% local!\"",
      modes: ["Straighten to ASCII","Convert to smart quotes"],
      code: false,
      placeholder: "Paste text with straight or curly quotes…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["strip-emails"] = factory();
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

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
  function run(input, mode = 'Replace with [email]') {
    assertInput(input);
    if (mode === 'Remove emails completely') {
      return input.replace(EMAIL_RE, '').replace(/[ \t]{2,}/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();
    }
    if (mode === 'Mask local part (***@domain)') {
      return input.replace(EMAIL_RE, m => '***@' + m.split('@')[1]);
    }
    return input.replace(EMAIL_RE, '[email]');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Contact ada@example.invalid or support+desk@sub.example.invalid for synthetic demos.",
      modes: ["Replace with [email]","Remove emails completely","Mask local part (***@domain)"],
      code: false,
      placeholder: "Paste text containing email addresses…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

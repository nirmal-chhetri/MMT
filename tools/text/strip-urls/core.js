(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["strip-urls"] = factory();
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

const URL_RE = /(?:https?:\/\/|www\.)[^\s<>"'()\[\]]*[^\s<>"'()\[\].,;:!?]/gi;
  function run(input, mode = 'Remove URLs') {
    assertInput(input);
    if (mode === 'Replace with [link]') return input.replace(URL_RE, '[link]');
    return input.replace(URL_RE, '').replace(/[ \t]{2,}/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Read the guide at https://example.invalid/docs?v=2 or visit www.example.invalid today.",
      modes: ["Remove URLs","Replace with [link]"],
      code: false,
      placeholder: "Paste text containing URLs…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

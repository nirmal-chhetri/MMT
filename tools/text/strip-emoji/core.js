(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["strip-emoji"] = factory();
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

const EMOJI_RE = /(?:\p{Regional_Indicator}{2}|(?:\p{Extended_Pictographic}|[#*0-9]\uFE0F?\u20E3)(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D(?:\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?))*)/gu;
  function run(input, mode = 'Remove emoji') {
    assertInput(input);
    if (mode === 'Extract emoji only') {
      const m = input.match(EMOJI_RE) || [];
      return m.length ? m.join(' ') + '\n\nCount: ' + m.length : 'No emoji found.';
    }
    return input.replace(EMOJI_RE, '').replace(/[\uFE0F\u200D]/g, '').replace(/[ \t]{2,}/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Ship fast 🚀✨ with zero tracking 🔒👍🏽 today! 🇺🇸",
      modes: ["Remove emoji","Extract emoji only"],
      code: false,
      placeholder: "Paste text containing emoji…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

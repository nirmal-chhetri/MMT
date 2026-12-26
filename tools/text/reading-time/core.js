(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["reading-time"] = factory();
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

function fmtSec(sec) {
    const s = Math.max(0, Math.round(sec));
    const m = Math.floor(s / 60), r = s % 60;
    return m ? (m + ' min ' + r + ' sec') : (r + ' sec');
  }
  function run(input, mode = 'All speeds') {
    assertInput(input);
    const words = input.match(/\S+/gu)?.length || 0;
    if (!words) return 'Words: 0\nReading time: 0 sec';
    if (mode === 'Speaking script') {
      return [
        'Words:               ' + words.toLocaleString(),
        'Slow speech (110w):  ' + fmtSec(words / 110 * 60),
        'Normal speech (130w):' + ' ' + fmtSec(words / 130 * 60),
        'Fast speech (160w):  ' + fmtSec(words / 160 * 60)
      ].join('\n');
    }
    return [
      'Words:                ' + words.toLocaleString(),
      'Slow reading (150w):  ' + fmtSec(words / 150 * 60),
      'Avg reading (200w):   ' + fmtSec(words / 200 * 60),
      'Fast reading (260w):  ' + fmtSec(words / 260 * 60),
      'Speaking (130w):      ' + fmtSec(words / 130 * 60)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Good documentation respects the reader. Clear structure, synthetic examples, and short paragraphs help anyone verify a workflow quickly without guesswork.",
      modes: ["All speeds","Speaking script"],
      code: true,
      placeholder: "Paste an article, blog draft, or speech script…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

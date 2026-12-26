(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pig-latin"] = factory();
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

function convertWord(word, vsuf) {
    const isAllUp = word.length > 1 && word === word.toUpperCase();
    const isCap = /^[A-Z]/.test(word);
    const low = word.toLowerCase();
    let res;
    if (/^[aeiou]/.test(low)) {
      res = low + vsuf;
    } else {
      const m = /^([^aeiou]*qu|[^aeiouy]+|y[^aeiou]*)(.*)$/.exec(low);
      res = m && m[2] ? m[2] + m[1] + 'ay' : low + 'ay';
    }
    if (isAllUp) return res.toUpperCase();
    if (isCap) return res[0].toUpperCase() + res.slice(1);
    return res;
  }
  function run(input, mode = 'Classic (-yay for vowels)') {
    assertInput(input);
    const vsuf = mode.includes('-way') ? 'way' : 'yay';
    return input.replace(/[A-Za-z]+/g, w => convertWord(w, vsuf));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Hello, world! Offline tools are quick and clever.",
      modes: ["Classic (-yay for vowels)","Alternate (-way for vowels)"],
      code: false,
      placeholder: "Type English words or sentences…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

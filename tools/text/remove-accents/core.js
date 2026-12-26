(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["remove-accents"] = factory();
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

const MAP = { ß: 'ss', ẞ: 'SS', æ: 'ae', Æ: 'AE', œ: 'oe', Œ: 'OE', ø: 'o', Ø: 'O', ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ð: 'd', Ð: 'D', þ: 'th', Þ: 'TH', ı: 'i' };
  function run(input, mode = 'Strip accents & ligatures') {
    assertInput(input);
    let s = input;
    if (mode !== 'Strip combining marks only') {
      s = s.replace(/[ßẞæÆœŒøØłŁđĐðÐþÞı]/g, c => MAP[c] || c);
    }
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Café résumé naïve — Straße, Łódź, København, œuvre",
      modes: ["Strip accents & ligatures","Strip combining marks only"],
      code: false,
      placeholder: "Paste accented text here…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

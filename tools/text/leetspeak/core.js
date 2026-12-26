(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["leetspeak"] = factory();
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

const BASIC = { a:'4', e:'3', i:'1', o:'0', s:'5', t:'7' };
  const ADV = { a:'4', b:'8', e:'3', g:'6', i:'1', l:'1', o:'0', s:'5', t:'7', z:'2' };
  const DEC = { '4':'a', '3':'e', '1':'i', '0':'o', '5':'s', '7':'t', '8':'b', '6':'g', '2':'z' };
  function run(input, mode = 'Classic 1337 (readable)') {
    assertInput(input);
    if (mode === 'Decode 1337 to text') {
      return input.replace(/[431057862]/g, c => DEC[c] || c);
    }
    const map = mode === 'Advanced 1337' ? ADV : BASIC;
    return Array.from(input).map(c => map[c.toLowerCase()] || c).join('');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Offline microtools work great!",
      modes: ["Classic 1337 (readable)","Advanced 1337","Decode 1337 to text"],
      code: true,
      placeholder: "Type text to encode or 1337speak to decode…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["dedupe-chars"] = factory();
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

function uniqueChars(s) {
    const seen = new Set(), out = [];
    for (const c of Array.from(s)) {
      if (!seen.has(c)) { seen.add(c); out.push(c); }
    }
    return out.join('');
  }
  function run(input, mode = 'Collapse consecutive repeats') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    if (mode === 'Keep unique characters (per text)') return uniqueChars(input);
    if (mode === 'Keep unique characters (per line)') {
      return input.replace(/\r\n?/g, '\n').split('\n').map(uniqueChars).join(eol);
    }
    const cps = Array.from(input);
    const out = [];
    for (let i = 0; i < cps.length; i++) {
      if (i === 0 || cps[i] !== cps[i - 1]) out.push(cps[i]);
    }
    return out.join('');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Heeeellooo   wooorld!!!",
      modes: ["Collapse consecutive repeats","Keep unique characters (per text)","Keep unique characters (per line)"],
      code: false,
      placeholder: "Paste text with repeated characters…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

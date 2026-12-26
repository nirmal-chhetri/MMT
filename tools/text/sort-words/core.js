(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sort-words"] = factory();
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

const cmp = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare;
  function sortArr(arr, mode) {
    if (mode === 'Z to A') return arr.sort((a, b) => cmp(b, a));
    if (mode === 'Shortest first') return arr.sort((a, b) => Array.from(a).length - Array.from(b).length || cmp(a, b));
    if (mode === 'Longest first') return arr.sort((a, b) => Array.from(b).length - Array.from(a).length || cmp(a, b));
    return arr.sort(cmp);
  }
  function run(input, mode = 'A to Z') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const norm = input.replace(/\r\n?/g, '\n');
    if (mode === 'Sort words per line (A to Z)') {
      return norm.split('\n').map(l => sortArr(l.trim().split(/\s+/).filter(Boolean), 'A to Z').join(' ')).join(eol);
    }
    const words = norm.trim().split(/\s+/).filter(Boolean);
    return sortArr(words, mode).join(' ');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "zebra apple mango fig banana kiwi",
      modes: ["A to Z","Z to A","Shortest first","Longest first","Sort words per line (A to Z)"],
      code: false,
      placeholder: "Paste words separated by spaces or lines…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

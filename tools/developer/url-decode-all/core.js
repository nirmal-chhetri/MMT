(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["url-decode-all"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
  function urlDecodeAll(input, mode = 'Recursive (+ as space)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    let cur = input, passes = 0;
    const plusSpace = mode !== 'Single pass (strict %20)';
    const maxPass = mode === 'Single pass (strict %20)' ? 1 : 10;
    while (passes < maxPass) {
      const prep = plusSpace ? cur.replace(/\+/g, ' ') : cur;
      let next;
      try { next = decodeURIComponent(prep); } catch { if (passes === 0) throw new Error('Malformed %XX escape sequence.'); break; }
      if (next === cur) break;
      cur = next; passes++;
    }
    return { decoded: cur, passes };
  }
  function run(input, mode = 'Recursive (+ as space)') { return urlDecodeAll(input, mode).decoded; }
  return { MAX_INPUT_BYTES, urlDecodeAll, run, panelConfig: { sample: 'hello%2520world%2521%2B%25F0%259F%259A%2580', modes: ['Recursive (+ as space)', 'Single pass (strict %20)'], code: true, placeholder: 'Paste single- or multi-encoded URL string…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));

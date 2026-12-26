(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["regex-escape"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  function assertText(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
  }
  function escapeRegex(text, includeSlash = false) {
    assertText(text);
    const base = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return includeSlash ? base.replace(/\//g, '\\/') : base;
  }
  function unescapeRegex(text) {
    assertText(text);
    return text.replace(/\\([.*+?^${}()|[\]\\/])/g, '$1');
  }
  function run(input, mode = 'RegExp constructor') {
    if (mode === 'Regex literal /…/') return '/' + escapeRegex(input, true) + '/';
    if (mode === 'Unescape') return unescapeRegex(input);
    return escapeRegex(input, false);
  }
  return { MAX_INPUT_BYTES, escapeRegex, unescapeRegex, run, panelConfig: {
    sample: 'price: $19.99 (USD) [a+b]*? /path', modes: ['RegExp constructor', 'Regex literal /…/', 'Unescape'], code: true,
    placeholder: 'Paste literal text to escape for regular expressions…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

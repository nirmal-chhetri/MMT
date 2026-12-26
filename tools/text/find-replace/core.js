(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['find-replace'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function findAndReplace(text, find, replace = '', options = {}) {
    if (typeof text !== 'string' || typeof find !== 'string' || typeof replace !== 'string') {
      throw new TypeError('Text, find, and replace values must be strings.');
    }
    if (enc.encode(text).length > MAX_INPUT_BYTES) {
      throw new Error('Source text exceeds the 400,000 byte limit.');
    }
    if (enc.encode(find).length > 10000 || enc.encode(replace).length > 10000) {
      throw new Error('Find and replace terms must be 10,000 bytes or fewer.');
    }
    if (!find) {
      return { output: text, count: 0 };
    }

    const caseSensitive = Boolean(options.caseSensitive);
    const wholeWord = Boolean(options.wholeWord);
    const escaped = escapeRegex(find);
    const pattern = wholeWord ? `(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])` : escaped;
    const re = new RegExp(pattern, caseSensitive ? 'gu' : 'giu');

    let count = 0;
    let outLen = text.length;
    const delta = replace.length - find.length;
    const output = text.replace(re, () => {
      count++;
      outLen += delta;
      if (outLen > MAX_OUTPUT_CHARS) {
        throw new Error('Result exceeds the 1,000,000 character limit.');
      }
      return replace;
    });

    return { output, count };
  }

  return { MAX_INPUT_BYTES, MAX_OUTPUT_CHARS, findAndReplace };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores.case = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const maxInputBytes = 400000;
  const encoder = new TextEncoder();

  function changeCase(text, mode) {
    if (typeof text !== 'string') {
      throw new Error('Enter text to convert.');
    }
    if (encoder.encode(text).length > maxInputBytes) {
      throw new Error('Input exceeds 400,000 bytes. Shorten the text and try again.');
    }
    if (mode === 'Uppercase') return text.toUpperCase();
    if (mode === 'Lowercase') return text.toLowerCase();
    return text.toLowerCase().replace(/\p{L}[\p{L}\p{M}'’]*/gu, word => {
      const first = String.fromCodePoint(word.codePointAt(0));
      return first.toUpperCase() + word.slice(first.length);
    });
  }

  const panelConfig = {
    sample: 'A hAndful of everyday TOOLS',
    modes: ['Uppercase', 'Lowercase', 'Title case'],
    isStats: false,
    code: false,
    placeholder: 'Type or paste text here…',
    limitText: 'Up to 100,000 characters (400,000 bytes)',
    maxInputBytes,
    run: changeCase
  };

  return { changeCase, maxInputBytes, panelConfig };
}));

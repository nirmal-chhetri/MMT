(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores.words = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const maxInputBytes = 400000;
  const encoder = new TextEncoder();

  function assertByteLimit(text) {
    if (typeof text !== 'string') {
      throw new Error('Enter text to count.');
    }
    if (encoder.encode(text).length > maxInputBytes) {
      throw new Error('Input exceeds 400,000 bytes. Shorten the text and try again.');
    }
  }

  function wordStats(text) {
    assertByteLimit(text);
    const normalized = text.replace(/\r\n?/g, '\n');
    const words = normalized.match(/\S+/gu)?.length || 0;
    return {
      Words: words,
      Characters: Array.from(normalized).length,
      Lines: normalized ? normalized.split('\n').length : 0,
      'Reading time': Math.ceil(words / 200) + ' min'
    };
  }

  const panelConfig = {
    sample: 'A small task can make a big difference.',
    modes: null,
    isStats: true,
    code: false,
    placeholder: 'Type or paste text here…',
    limitText: 'Up to 100,000 characters (400,000 bytes)',
    maxInputBytes,
    run: wordStats
  };

  return { wordStats, maxInputBytes, panelConfig };
}));

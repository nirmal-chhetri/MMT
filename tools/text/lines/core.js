(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores.lines = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const maxInputBytes = 400000;
  const encoder = new TextEncoder();

  function processLines(text, mode) {
    if (typeof text !== 'string') {
      throw new Error('Enter lines to process.');
    }
    if (encoder.encode(text).length > maxInputBytes) {
      throw new Error('Input exceeds 400,000 bytes. Shorten the text and try again.');
    }
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    const normalized = text.replace(/\r\n?/g, '\n');
    const hasEnding = normalized.endsWith('\n');
    const ending = hasEnding ? eol : '';
    const lines = (hasEnding ? normalized.slice(0, -1) : normalized).split('\n');
    if (mode === 'Remove duplicates') return [...new Set(lines)].join(eol) + ending;
    const collator = new Intl.Collator(undefined, { numeric: true });
    lines.sort(collator.compare);
    if (mode === 'Z to A') lines.reverse();
    return lines.join(eol) + ending;
  }

  const panelConfig = {
    sample: 'Pears\nApples\nPears\nBananas',
    modes: ['A to Z', 'Z to A', 'Remove duplicates'],
    isStats: false,
    code: false,
    placeholder: 'Paste lines here…',
    limitText: 'Up to 100,000 characters (400,000 bytes)',
    maxInputBytes,
    run: processLines
  };

  return { processLines, maxInputBytes, panelConfig };
}));

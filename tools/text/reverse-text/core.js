(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['reverse-text'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();

  function reverseText(input, mode = 'Reverse characters') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const norm = input.replace(/\r\n?/g, '\n');

    if (mode === 'Reverse lines') {
      return norm.split('\n').reverse().join(eol);
    }
    if (mode === 'Reverse each line') {
      return norm.split('\n').map(l => Array.from(l).reverse().join('')).join(eol);
    }
    if (mode === 'Reverse words') {
      return norm.split('\n').map(l => {
        const trimmed = l.trim();
        return trimmed ? trimmed.split(/\s+/).reverse().join(' ') : '';
      }).join(eol);
    }
    return Array.from(norm).reverse().join('');
  }

  return {
    MAX_INPUT_BYTES, reverseText,
    panelConfig: {
      sample: 'Hello world 🚀\nSecond line here',
      modes: ['Reverse characters', 'Reverse words', 'Reverse lines', 'Reverse each line'],
      placeholder: 'Type or paste text to reverse…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: reverseText
    }
  };
}));

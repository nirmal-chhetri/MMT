(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['remove-whitespace'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_OUTPUT_CHARS = 1000000;
  const encoder = new TextEncoder();

  function cleanWhitespace(input, mode = 'Trim lines') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }

    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const normalized = input.replace(/\r\n?/g, '\n');
    let out;

    if (mode === 'Single line') {
      out = normalized.replace(/[\s\u00A0\uFEFF]+/g, ' ').trim();
    } else if (mode === 'Collapse spaces') {
      out = normalized
        .split('\n')
        .map(line => line.replace(/[ \t\u00A0\uFEFF]+/g, ' ').trim())
        .join(eol);
    } else if (mode === 'Remove blank lines') {
      out = normalized
        .split('\n')
        .filter(line => line.replace(/[ \t\u00A0\uFEFF]+/g, '').length > 0)
        .join(eol);
    } else if (mode === 'Tabs to 2 spaces') {
      out = normalized.replace(/\t/g, '  ').split('\n').join(eol);
    } else if (mode === 'Tabs to 4 spaces') {
      out = normalized.replace(/\t/g, '    ').split('\n').join(eol);
    } else {
      out = normalized
        .split('\n')
        .map(line => line.replace(/^[ \t\u00A0\uFEFF]+|[ \t\u00A0\uFEFF]+$/g, ''))
        .join(eol);
    }

    if (out.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return out;
  }

  return {
    MAX_INPUT_BYTES,
    MAX_OUTPUT_CHARS,
    cleanWhitespace,
    panelConfig: {
      sample: '  First   line  \n\n\tSecond\t\tline   \n   \n  Third line  ',
      modes: [
        'Trim lines',
        'Collapse spaces',
        'Remove blank lines',
        'Single line',
        'Tabs to 2 spaces',
        'Tabs to 4 spaces'
      ],
      placeholder: 'Paste text with extra whitespace here…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: cleanWhitespace
    }
  };
}));

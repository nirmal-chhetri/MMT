(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['add-line-numbers'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function transformLines(input, mode = 'Add line numbers') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const norm = input.replace(/\r\n?/g, '\n');
    const lines = norm.split('\n');
    let out;

    if (mode === 'Add padded numbers') {
      const w = String(lines.length).length;
      out = lines.map((l, i) => `${String(i + 1).padStart(w, '0')}. ${l}`).join(eol);
    } else if (mode === 'Strip line numbers') {
      out = lines.map(l => l.replace(/^\s*\d+(?:[.):\-]|\s)\s*/, '')).join(eol);
    } else if (mode === 'Double-quoted CSV list') {
      out = lines
        .map(l => l.trim())
        .filter(Boolean)
        .map(l => `"${l.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`)
        .join(', ');
    } else if (mode === 'Single-quoted SQL list') {
      out = lines
        .map(l => l.trim())
        .filter(Boolean)
        .map(l => `'${l.replace(/'/g, "''")}'`)
        .join(', ');
    } else {
      out = lines.map((l, i) => `${i + 1}. ${l}`).join(eol);
    }

    if (out.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return out;
  }

  return {
    MAX_INPUT_BYTES, transformLines,
    panelConfig: {
      sample: 'apples\nbananas\ncherries',
      modes: ['Add line numbers', 'Add padded numbers', 'Strip line numbers', 'Double-quoted CSV list', 'Single-quoted SQL list'],
      placeholder: 'Paste one item per line…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: transformLines
    }
  };
}));

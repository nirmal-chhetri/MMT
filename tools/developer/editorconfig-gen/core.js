(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["editorconfig-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  function generateEditorConfig(input, mode = 'JS / TS (2 spaces)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    let indentStyle = mode === 'Go (tabs)' ? 'tab' : 'space';
    let indentSize = mode === 'Python / Java (4 spaces)' ? 4 : 2;
    let maxLine = 100;
    for (const ln of input.trim().split(/\r?\n/)) {
      const m = /^(indent_size|max_line_length)\s*=\s*(\d+)$/i.exec(ln.trim());
      if (!m) continue;
      if (m[1].toLowerCase() === 'indent_size') { const n = Number(m[2]); if (n >= 1 && n <= 8) indentSize = n; }
      if (m[1].toLowerCase() === 'max_line_length') { const n = Number(m[2]); if (n >= 40 && n <= 200) maxLine = n; }
    }
    return [
      'root = true', '', '[*]', 'charset = utf-8', 'end_of_line = lf',
      `indent_style = ${indentStyle}`, `indent_size = ${indentSize}`,
      `max_line_length = ${maxLine}`, 'insert_final_newline = true', 'trim_trailing_whitespace = true', '',
      '[*.md]', 'trim_trailing_whitespace = false', '',
      '[Makefile]', 'indent_style = tab', ''
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, generateEditorConfig, panelConfig: {
    sample: 'indent_size=2\nmax_line_length=100', modes: ['JS / TS (2 spaces)', 'Python / Java (4 spaces)', 'Go (tabs)'], code: true,
    placeholder: 'Optional overrides: indent_size=2, max_line_length=100…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: generateEditorConfig
  } };
}));

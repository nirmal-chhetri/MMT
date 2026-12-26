(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ansi-escape-strip"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  const ANSI_RE = /(?:\x1b\[[0-9;?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[@-Z\\-_])/g;
  function stripAnsi(input, unescapeLiterals = false) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const src = unescapeLiterals ? input.replace(/\\(?:x1b|033|u001b|e)/gi, '\x1b') : input;
    const removed = [];
    const cleaned = src.replace(ANSI_RE, m => { removed.push(m.replace(/\x1b/g, 'ESC')); return ''; });
    return { cleaned, removedCount: removed.length, sequences: removed };
  }
  function run(input, mode = 'Strip ANSI') {
    const unesc = mode === 'Strip literal \\x1b / \\033';
    const r = stripAnsi(input, unesc || mode === 'Inspect sequences');
    if (mode === 'Inspect sequences') {
      return [`Removed sequences: ${r.removedCount}`, r.sequences.join(', ') || '(none)', '', 'Clean text:', r.cleaned].join('\n');
    }
    return r.cleaned;
  }
  return { MAX_INPUT_BYTES, stripAnsi, run, panelConfig: {
    sample: '\x1b[1;32mPASS\x1b[0m build finished in \x1b[36m420ms\x1b[0m',
    modes: ['Strip ANSI', 'Strip literal \\x1b / \\033', 'Inspect sequences'], code: true,
    placeholder: 'Paste terminal/CI output with ANSI escape codes…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

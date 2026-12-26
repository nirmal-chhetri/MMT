(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["split-lines-n"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

function run(input, mode = 'Split by N characters') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n');
    const sep = norm.indexOf('\n---\n');
    let n = 10, body = norm;
    if (sep !== -1) {
      n = Number(norm.slice(0, sep).trim());
      body = norm.slice(sep + 5);
    }
    if (!Number.isInteger(n) || n < 1 || n > 10000) throw new Error('Chunk size N must be a whole number between 1 and 10,000.');
    if (mode === 'Group into batches of N lines') {
      const lines = body.split('\n');
      const groups = [];
      for (let i = 0; i < lines.length; i += n) groups.push(lines.slice(i, i + n).join('\n'));
      return assertOutput(groups.join('\n\n---\n\n'));
    }
    if (mode === 'Split every N words') {
      const words = body.trim().split(/\s+/).filter(Boolean);
      const out = [];
      for (let i = 0; i < words.length; i += n) out.push(words.slice(i, i + n).join(' '));
      return assertOutput(out.join('\n'));
    }
    const cps = Array.from(body.replace(/\n/g, ''));
    const chunks = [];
    for (let i = 0; i < cps.length; i += n) chunks.push(cps.slice(i, i + n).join(''));
    return assertOutput(chunks.join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "10\n---\nABCDEFGHIJKLMNOPQRSTUVWXYZ",
      modes: ["Split by N characters","Group into batches of N lines","Split every N words"],
      code: true,
      placeholder: "Line 1: chunk size N, Line 2: ---, Lines below: text…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

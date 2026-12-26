(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-array-chunk"] = factory();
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
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function assertSafeKey(k) {
    if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
  }
  function checkSafe(v, d = 0) {
    if (d > 32) throw new Error('Nesting exceeds 32 levels.');
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) { for (const x of v) checkSafe(x, d + 1); return; }
    for (const k of Object.keys(v)) { assertSafeKey(k); checkSafe(v[k], d + 1); }
  }

function run(input, mode = 'Chunk by N items (line 1 + ---)') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n').trim();
    const sep = norm.indexOf('\n---\n');
    let n = mode.includes('10') ? 10 : mode.includes('5') ? 5 : 2;
    let jsonText = norm;
    if (sep !== -1) {
      if (mode.includes('N items')) n = Number(norm.slice(0, sep).trim());
      jsonText = norm.slice(sep + 5);
    }
    if (!Number.isInteger(n) || n < 1 || n > 100000) throw new Error('Chunk size N must be a whole number >= 1.');
    let arr;
    try { arr = JSON.parse(jsonText); } catch { throw new Error('Invalid JSON array.'); }
    if (!Array.isArray(arr)) throw new Error('Root JSON must be an array.');
    checkSafe(arr);
    const chunks = [];
    for (let i = 0; i < arr.length; i += n) chunks.push(arr.slice(i, i + n));
    return assertOutput(JSON.stringify(chunks, null, 2));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "2\n---\n[1, 2, 3, 4, 5]",
      modes: ["Chunk by N items (line 1 + ---)","Chunks of 5","Chunks of 10"],
      code: true,
      placeholder: "Line 1: chunk size N, Line 2: ---, Lines below: JSON array…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

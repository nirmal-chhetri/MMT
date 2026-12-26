(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-sort-keys"] = factory();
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

const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const cmp = new Intl.Collator('en', { numeric: true }).compare;
  function sortNode(val, desc, recursive, depth) {
    if (depth > 32) throw new Error('JSON nesting exceeds the 32-level depth limit.');
    if (val === null || typeof val !== 'object') return val;
    if (Array.isArray(val)) return recursive ? val.map(x => sortNode(x, desc, true, depth + 1)) : val;
    const keys = Object.keys(val);
    for (const k of keys) if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
    keys.sort((a, b) => desc ? cmp(b, a) : cmp(a, b));
    const out = Object.create(null);
    for (const k of keys) {
      Object.defineProperty(out, k, {
        value: recursive ? sortNode(val[k], desc, true, depth + 1) : val[k],
        enumerable: true, writable: true, configurable: true
      });
    }
    return out;
  }
  function run(input, mode = 'Sort A–Z (recursive)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const desc = mode.includes('Z–A');
    const rec = !mode.includes('Top-level');
    const sorted = sortNode(data, desc, rec, 0);
    return assertOutput(JSON.stringify(sorted, null, mode.includes('minified') ? 0 : 2));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"z\":1,\"a\":{\"d\":4,\"b\":2,\"c\":3},\"m\":[3,1,2]}",
      modes: ["Sort A–Z (recursive)","Sort Z–A (recursive)","Top-level A–Z only","Sort A–Z (minified)"],
      code: true,
      placeholder: "Paste JSON here to sort object keys…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

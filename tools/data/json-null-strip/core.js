(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-null-strip"] = factory();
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

function prune(v, deep, d) {
    if (d > 32) throw new Error('Nesting exceeds 32 levels.');
    if (Array.isArray(v)) {
      const a = [];
      for (const x of v) {
        if (x === null || (deep && x === '')) continue;
        const p = prune(x, deep, d + 1);
        if (deep && p && typeof p === 'object' && (Array.isArray(p) ? !p.length : !Object.keys(p).length)) continue;
        a.push(p);
      }
      return a;
    }
    if (v && typeof v === 'object') {
      const o = Object.create(null);
      for (const k of Object.keys(v)) {
        assertSafeKey(k);
        const raw = v[k];
        if (raw === null || (deep && raw === '')) continue;
        const p = prune(raw, deep, d + 1);
        if (deep && p && typeof p === 'object' && (Array.isArray(p) ? !p.length : !Object.keys(p).length)) continue;
        Object.defineProperty(o, k, { value: p, enumerable: true, writable: true, configurable: true });
      }
      return o;
    }
    return v;
  }
  function run(input, mode = 'Strip null values only') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    return assertOutput(JSON.stringify(prune(data, mode.includes('empty'), 0), null, 2));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"name\":\"MMT\",\"note\":null,\"empty\":\"\",\"nested\":{\"a\":1,\"b\":null,\"emptyObj\":{}},\"list\":[1,null,2]}",
      modes: ["Strip null values only","Strip nulls, empty strings & empty containers"],
      code: true,
      placeholder: "Paste JSON to prune nulls or empty fields…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

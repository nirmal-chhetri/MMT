(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-array-dedupe"] = factory();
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

function canon(v, d = 0) {
    if (d > 32) throw new Error('Nesting exceeds 32 levels.');
    if (!v || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(x => canon(x, d + 1)).join(',') + ']';
    const ks = Object.keys(v).sort();
    return '{' + ks.map(k => { assertSafeKey(k); return JSON.stringify(k) + ':' + canon(v[k], d + 1); }).join(',') + '}';
  }
  function run(input, mode = 'Deep-equal deduplication') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n').trim();
    const sep = norm.indexOf('\n---\n');
    const customKey = sep !== -1 ? norm.slice(0, sep).trim() : (mode.includes('"id"') ? 'id' : '');
    if (customKey) assertSafeKey(customKey);
    let arr;
    try { arr = JSON.parse(sep !== -1 ? norm.slice(sep + 5) : norm); } catch { throw new Error('Invalid JSON.'); }
    if (!Array.isArray(arr)) throw new Error('Root JSON must be an array.');
    const seen = new Set(), out = [];
    for (const item of arr) {
      const k = customKey && item && typeof item === 'object' && !Array.isArray(item)
        ? JSON.stringify(item[customKey])
        : canon(item);
      if (!seen.has(k)) { seen.add(k); out.push(item); }
    }
    return assertOutput(JSON.stringify(out, null, 2));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "[{\"id\":1,\"name\":\"Ada\"},{\"id\":2,\"name\":\"Lin\"},{\"id\":1,\"name\":\"Ada\"}]",
      modes: ["Deep-equal deduplication","Dedupe by \"id\" field"],
      code: true,
      placeholder: "Paste a JSON array (optional line 1: keyName + ---)…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-string-to-obj"] = factory();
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

function unwrapDeep(v, d = 0) {
    if (d > 16) throw new Error('Unwrap depth exceeds 16 levels.');
    if (typeof v === 'string') {
      const t = v.trim();
      if ((t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']')) || (t.startsWith('"') && t.endsWith('"'))) {
        try { return unwrapDeep(JSON.parse(t), d + 1); } catch { return v; }
      }
      return v;
    }
    if (Array.isArray(v)) return v.map(x => unwrapDeep(x, d + 1));
    if (v && typeof v === 'object') {
      const o = Object.create(null);
      for (const k of Object.keys(v)) {
        assertSafeKey(k);
        Object.defineProperty(o, k, { value: unwrapDeep(v[k], d + 1), enumerable: true, writable: true, configurable: true });
      }
      return o;
    }
    return v;
  }
  function run(input, mode = 'Unwrap stringified JSON (recursively)') {
    assertInput(input);
    const trimmed = input.trim();
    if (!trimmed) return '';
    if (mode.startsWith('Wrap')) {
      let parsed;
      try { parsed = JSON.parse(trimmed); } catch { throw new Error('Invalid JSON.'); }
      return assertOutput(JSON.stringify(JSON.stringify(parsed)));
    }
    let cur;
    try { cur = JSON.parse(trimmed); } catch { throw new Error('Invalid JSON string.'); }
    return assertOutput(JSON.stringify(unwrapDeep(cur, 0), null, 2));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "\"{\\\"event\\\":\\\"login\\\",\\\"ok\\\":true,\\\"nested\\\":\\\"{\\\\\\\"k\\\\\\\":1}\\\"}\"",
      modes: ["Unwrap stringified JSON (recursively)","Wrap JSON as escaped string"],
      code: true,
      placeholder: "Paste a double-encoded JSON string (\"{\\\"a\\\":1}\")…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

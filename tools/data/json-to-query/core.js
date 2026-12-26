(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-to-query"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 200,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function flatten(obj, pre, bracket, d, out) {
    if (d > 16) throw new Error('Nesting exceeds 16 levels.');
    for (const k of Object.keys(obj)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const key = pre ? (bracket ? pre + '[' + k + ']' : pre + '.' + k) : k;
      const v = obj[k];
      if (v === null || v === undefined) continue;
      if (Array.isArray(v)) {
        for (const item of v) out.push([key, typeof item === 'object' ? JSON.stringify(item) : String(item)]);
      } else if (typeof v === 'object') {
        flatten(v, key, bracket, d + 1, out);
      } else {
        out.push([key, String(v)]);
      }
    }
  }
  function run(input, mode = 'JSON to query string (dot keys)') {
    assertInput(input);
    const trimmed = input.trim();
    if (!trimmed) return '';
    if (mode === 'Query string to JSON') {
      const q = trimmed.includes('?') ? trimmed.slice(trimmed.indexOf('?') + 1) : trimmed;
      const params = new URLSearchParams(q);
      const out = Object.create(null);
      for (const [k, v] of params.entries()) {
        if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
        if (Object.prototype.hasOwnProperty.call(out, k)) {
          out[k] = Array.isArray(out[k]) ? [...out[k], v] : [out[k], v];
        } else {
          Object.defineProperty(out, k, { value: v, enumerable: true, writable: true, configurable: true });
        }
      }
      return assertOutput(JSON.stringify(out, null, 2));
    }
    let data;
    try { data = JSON.parse(trimmed); } catch { throw new Error('Invalid JSON object.'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Provide a JSON object.');
    const pairs = [];
    flatten(data, '', mode.includes('bracket'), 0, pairs);
    const sp = new URLSearchParams();
    for (const [k, v] of pairs) sp.append(k, v);
    return assertOutput(sp.toString());
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"q\":\"offline tools\",\"page\":2,\"tags\":[\"text\",\"data\"],\"filter\":{\"tier\":2}}",
      modes: ["JSON to query string (dot keys)","JSON to query string (bracket keys)","Query string to JSON"],
      code: true,
      placeholder: "Paste a JSON object or ?a=1&b=2 query string…",
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

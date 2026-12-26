(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-schema-infer"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 250000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 250,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function strFormat(s) {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(s)) return 'date-time';
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return 'date';
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return 'email';
    if (/^https?:\/\/[^\s]+$/i.test(s)) return 'uri';
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) return 'uuid';
    return null;
  }
  function infer(val, reqAll, d) {
    if (d > 32) throw new Error('JSON nesting exceeds 32 levels.');
    if (val === null) return { type: 'null' };
    if (typeof val === 'boolean') return { type: 'boolean' };
    if (typeof val === 'number') return { type: Number.isInteger(val) ? 'integer' : 'number' };
    if (typeof val === 'string') {
      const f = strFormat(val);
      return f ? { type: 'string', format: f } : { type: 'string' };
    }
    if (Array.isArray(val)) {
      if (!val.length) return { type: 'array' };
      const subs = val.map(x => infer(x, reqAll, d + 1));
      const uniq = [];
      const seen = new Set();
      for (const s of subs) {
        const k = JSON.stringify(s);
        if (!seen.has(k)) { seen.add(k); uniq.push(s); }
      }
      return { type: 'array', items: uniq.length === 1 ? uniq[0] : { anyOf: uniq } };
    }
    const props = Object.create(null);
    const keys = Object.keys(val);
    for (const k of keys) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      Object.defineProperty(props, k, { value: infer(val[k], reqAll, d + 1), enumerable: true, writable: true, configurable: true });
    }
    const schema = { type: 'object', properties: props };
    if (reqAll && keys.length) schema.required = keys;
    return schema;
  }
  function run(input, mode = 'Draft 2020-12 (strict required)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const reqAll = mode.includes('strict required');
    const schema = { $schema: 'https://json-schema.org/draft/2020-12/schema', ...infer(data, reqAll, 0) };
    return assertOutput(JSON.stringify(schema, null, 2));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"id\":101,\"email\":\"ada@example.invalid\",\"website\":\"https://example.invalid\",\"created\":\"2026-05-14\",\"tags\":[\"offline\"]}",
      modes: ["Draft 2020-12 (strict required)","Draft 2020-12 (optional fields)"],
      code: true,
      placeholder: "Paste a sample JSON payload to infer a JSON Schema…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

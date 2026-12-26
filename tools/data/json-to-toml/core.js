(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-to-toml"] = factory();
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
  const keyFmt = k => /^[A-Za-z0-9_-]+$/.test(k) ? k : JSON.stringify(k);
  function valFmt(v, d) {
    if (d > 32) throw new Error('Nesting exceeds 32 levels.');
    if (v === null) return '""';
    if (typeof v === 'boolean' || typeof v === 'number') return String(v);
    if (typeof v === 'string') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(x => valFmt(x, d + 1)).join(', ') + ']';
    const pairs = Object.keys(v).map(k => {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      return keyFmt(k) + ' = ' + valFmt(v[k], d + 1);
    });
    return '{ ' + pairs.join(', ') + ' }';
  }
  function emitTable(obj, path, d, out) {
    if (d > 32) throw new Error('Nesting exceeds 32 levels.');
    const scalars = [], tables = [];
    for (const k of Object.keys(obj)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const v = obj[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) tables.push([k, v]);
      else scalars.push([k, v]);
    }
    if (path.length && (scalars.length || !tables.length)) out.push('[' + path.map(keyFmt).join('.') + ']');
    for (const [k, v] of scalars) out.push(keyFmt(k) + ' = ' + valFmt(v, d + 1));
    for (const [k, v] of tables) {
      if (out.length && out[out.length - 1] !== '') out.push('');
      emitTable(v, [...path, k], d + 1, out);
    }
  }
  function run(input) {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('TOML root must be a JSON object.');
    const out = [];
    emitTable(data, [], 0, out);
    return assertOutput(out.join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"package\":{\"name\":\"mmt\",\"version\":\"5.0.0\",\"keywords\":[\"offline\",\"local\"]},\"limits\":{\"max_js\":40960,\"strict\":true}}",
      modes: ["Standard TOML"],
      code: true,
      placeholder: "Paste a JSON object to convert to TOML…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

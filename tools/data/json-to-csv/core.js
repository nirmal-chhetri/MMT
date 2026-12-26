(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-to-csv"] = factory();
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
  const MAX_CELLS = 250000;
  function flatObj(obj, prefix, depth, out) {
    if (depth > 32) throw new Error('JSON nesting exceeds the 32-level depth limit.');
    for (const k of Object.keys(obj)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const p = prefix ? prefix + '.' + k : k;
      const v = obj[k];
      if (v !== null && typeof v === 'object' && !Array.isArray(v)) flatObj(v, p, depth + 1, out);
      else out.set(p, Array.isArray(v) ? JSON.stringify(v) : (v ?? ''));
    }
  }
  function esc(v, sep) {
    const s = String(v ?? '');
    if (sep === '\t') return s.replace(/[\t\r\n]+/g, ' ');
    return /[",\r\n]/.test(s) || s.includes(sep) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function run(input, mode = 'CSV (flatten nested)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON. Paste a JSON array of objects.'); }
    if (!Array.isArray(data)) throw new Error('JSON root must be an array of objects.');
    if (!data.length) return '';
    const flatten = mode.includes('flatten');
    const sep = mode.startsWith('TSV') ? '\t' : ',';
    const headerSet = new Set();
    const mapped = [];
    for (const item of data) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new Error('Every element in the JSON array must be an object.');
      }
      const m = new Map();
      if (flatten) {
        flatObj(item, '', 0, m);
      } else {
        for (const k of Object.keys(item)) {
          if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
          const v = item[k];
          m.set(k, v !== null && typeof v === 'object' ? JSON.stringify(v) : (v ?? ''));
        }
      }
      for (const k of m.keys()) headerSet.add(k);
      if (mapped.length * headerSet.size > MAX_CELLS) throw new Error('Output exceeds the 250,000-cell limit.');
      mapped.push(m);
    }
    const headers = [...headerSet];
    const lines = [headers.map(h => esc(h, sep)).join(sep)];
    for (const m of mapped) lines.push(headers.map(h => esc(m.has(h) ? m.get(h) : '', sep)).join(sep));
    return assertOutput(lines.join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "[{\"id\":1,\"name\":\"Ada\",\"meta\":{\"city\":\"London\"}},{\"id\":2,\"name\":\"Lin\",\"meta\":{\"city\":\"New York\"}}]",
      modes: ["CSV (flatten nested)","CSV (stringify nested)","TSV (flatten nested)"],
      code: true,
      placeholder: "Paste a JSON array of objects…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

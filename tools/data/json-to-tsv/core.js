(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-to-tsv"] = factory();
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
  function flat(obj, pre, d, map) {
    if (d > 32) throw new Error('JSON nesting exceeds 32 levels.');
    for (const k of Object.keys(obj)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const p = pre ? pre + '.' + k : k;
      const v = obj[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, p, d + 1, map);
      else map.set(p, Array.isArray(v) ? JSON.stringify(v) : (v ?? ''));
    }
  }
  const cleanCell = v => String(v ?? '').replace(/[\t\r\n]+/g, ' ');
  function run(input, mode = 'TSV (flatten nested)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    if (!Array.isArray(data)) throw new Error('JSON root must be an array of objects.');
    if (!data.length) return '';
    const flatten = mode.includes('flatten');
    const hdrs = new Set(), rows = [];
    for (const item of data) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Every array item must be an object.');
      const m = new Map();
      if (flatten) flat(item, '', 0, m);
      else {
        for (const k of Object.keys(item)) {
          if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
          const v = item[k];
          m.set(k, v && typeof v === 'object' ? JSON.stringify(v) : (v ?? ''));
        }
      }
      for (const k of m.keys()) hdrs.add(k);
      rows.push(m);
    }
    const cols = [...hdrs];
    const out = [cols.map(cleanCell).join('\t')];
    for (const m of rows) out.push(cols.map(c => cleanCell(m.has(c) ? m.get(c) : '')).join('\t'));
    return assertOutput(out.join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "[{\"id\":1,\"name\":\"Ada\",\"meta\":{\"city\":\"London\"}},{\"id\":2,\"name\":\"Lin\",\"meta\":{\"city\":\"Berlin\"}}]",
      modes: ["TSV (flatten nested)","TSV (stringify nested)"],
      code: true,
      placeholder: "Paste a JSON array of objects to export as TSV…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

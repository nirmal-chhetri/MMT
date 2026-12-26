(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-to-yaml"] = factory();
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
  const RESERVED = /^(?:true|false|yes|no|on|off|null|~|[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)$/i;
  function fmtScalar(v) {
    if (v === null) return 'null';
    if (typeof v === 'boolean' || typeof v === 'number') return String(v);
    const s = String(v);
    if (!s || RESERVED.test(s) || /^[-?:,\[\]{}#&*!|>'"%@`\s]|[\n\r\t:]|\s$/.test(s)) return JSON.stringify(s);
    return s;
  }
  function emit(val, lvl, sp, depth) {
    if (depth > 32) throw new Error('JSON nesting exceeds 32 levels.');
    const pad = sp.repeat(lvl);
    if (val === null || typeof val !== 'object') return fmtScalar(val);
    if (Array.isArray(val)) {
      if (!val.length) return '[]';
      return val.map(item => {
        if (item !== null && typeof item === 'object') {
          if (Array.isArray(item) && !item.length) return pad + '- []';
          if (!Array.isArray(item) && !Object.keys(item).length) return pad + '- {}';
          const child = emit(item, lvl + 1, sp, depth + 1);
          return pad + '-\n' + child;
        }
        return pad + '- ' + fmtScalar(item);
      }).join('\n');
    }
    const keys = Object.keys(val);
    if (!keys.length) return '{}';
    const lines = [];
    for (const k of keys) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const ks = /^[A-Za-z0-9_.-]+$/.test(k) && !RESERVED.test(k) ? k : JSON.stringify(k);
      const v = val[k];
      if (v !== null && typeof v === 'object') {
        const empty = Array.isArray(v) ? !v.length : !Object.keys(v).length;
        lines.push(empty ? pad + ks + ': ' + (Array.isArray(v) ? '[]' : '{}') : pad + ks + ':\n' + emit(v, lvl + 1, sp, depth + 1));
      } else {
        lines.push(pad + ks + ': ' + fmtScalar(v));
      }
    }
    return lines.join('\n');
  }
  function run(input, mode = 'YAML (2-space indent)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const sp = mode.includes('4-space') ? '    ' : '  ';
    return assertOutput(emit(data, 0, sp, 0));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"name\":\"mmt\",\"version\":\"5.0\",\"offline\":true,\"limits\":{\"js\":40960},\"tags\":[\"fast\",\"local\"]}",
      modes: ["YAML (2-space indent)","YAML (4-space indent)"],
      code: true,
      placeholder: "Paste JSON to convert to YAML…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

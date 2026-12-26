(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-to-python-dict"] = factory();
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

function emit(v, lvl, pretty, d) {
    if (d > 32) throw new Error('Nesting exceeds 32 levels.');
    if (v === null) return 'None';
    if (typeof v === 'boolean') return v ? 'True' : 'False';
    if (typeof v === 'number' || typeof v === 'string') return JSON.stringify(v);
    const nl = pretty ? '\n' : '', pad = pretty ? '    '.repeat(lvl) : '', inPad = pretty ? '    '.repeat(lvl + 1) : '';
    const sep = pretty ? ',\n' : ', ';
    if (Array.isArray(v)) {
      if (!v.length) return '[]';
      return '[' + nl + v.map(x => inPad + emit(x, lvl + 1, pretty, d + 1)).join(sep) + nl + pad + ']';
    }
    const ks = Object.keys(v);
    if (!ks.length) return '{}';
    return '{' + nl + ks.map(k => { assertSafeKey(k); return inPad + JSON.stringify(k) + ': ' + emit(v[k], lvl + 1, pretty, d + 1); }).join(sep) + nl + pad + '}';
  }
  function run(input, mode = 'Pretty Python literal') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    return assertOutput(emit(data, 0, !mode.startsWith('Compact'), 0));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"name\":\"MMT\",\"offline\":true,\"errors\":null,\"counts\":[50,200,350,400]}",
      modes: ["Pretty Python literal","Compact Python literal"],
      code: true,
      placeholder: "Paste JSON to convert to a Python dict/list…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

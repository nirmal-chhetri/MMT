(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-to-php-array"] = factory();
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

const phpStr = s => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
  function emit(v, lvl, legacy, d) {
    if (d > 32) throw new Error('Nesting exceeds 32 levels.');
    if (v === null) return 'null';
    if (typeof v === 'boolean' || typeof v === 'number') return String(v);
    if (typeof v === 'string') return phpStr(v);
    const o = legacy ? 'array(' : '[', c = legacy ? ')' : ']';
    const pad = '  '.repeat(lvl), inPad = '  '.repeat(lvl + 1);
    if (Array.isArray(v)) {
      if (!v.length) return o + c;
      return o + '\n' + v.map(x => inPad + emit(x, lvl + 1, legacy, d + 1)).join(',\n') + '\n' + pad + c;
    }
    const ks = Object.keys(v);
    if (!ks.length) return o + c;
    return o + '\n' + ks.map(k => { assertSafeKey(k); return inPad + phpStr(k) + ' => ' + emit(v[k], lvl + 1, legacy, d + 1); }).join(',\n') + '\n' + pad + c;
  }
  function run(input, mode = 'Short syntax ([...])') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    return assertOutput(emit(data, 0, mode.startsWith('Legacy'), 0) + ';');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"name\":\"MMT\",\"offline\":true,\"tiers\":[0,1,2,3],\"meta\":{\"nullVal\":null}}",
      modes: ["Short syntax ([...])","Legacy syntax (array(...))"],
      code: true,
      placeholder: "Paste JSON to convert to a PHP array…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

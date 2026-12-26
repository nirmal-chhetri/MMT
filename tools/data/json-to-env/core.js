(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-to-env"] = factory();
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

const envKey = s => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase() || 'KEY';
  const envVal = v => {
    const s = Array.isArray(v) ? v.join(',') : String(v ?? '');
    return /[\s#"'\\$]/.test(s) ? JSON.stringify(s) : s;
  };
  function walk(obj, pre, d, out) {
    if (d > 16) throw new Error('Nesting exceeds 16 levels.');
    for (const k of Object.keys(obj)) {
      assertSafeKey(k);
      const nk = pre ? pre + '_' + envKey(k) : envKey(k);
      const v = obj[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, nk, d + 1, out);
      else out.push([nk, envVal(v)]);
    }
  }
  function run(input, mode = '.env (UPPER_SNAKE_CASE)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Provide a JSON object.');
    const pairs = [];
    walk(data, '', 0, pairs);
    const pre = mode.startsWith('Shell') ? 'export ' : '';
    return assertOutput(pairs.map(([k, v]) => pre + k + '=' + v).join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"app\":{\"name\":\"MMT Hub\",\"port\":8080,\"offline\":true},\"tags\":[\"fast\",\"local\"]}",
      modes: [".env (UPPER_SNAKE_CASE)","Shell export KEY=VALUE"],
      code: true,
      placeholder: "Paste a JSON config object…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-to-go-struct"] = factory();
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

const pascal = s => { const out = s.replace(/[^A-Za-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('') || 'Item'; return /^[0-9]/.test(out) ? 'F' + out : out; };
  function run(input, mode = 'Go struct with json tags') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const omit = mode.includes('omitempty') ? ',omitempty' : '';
    const defs = [], used = new Set();
    const uniq = b => { let n = pascal(b), i = 2; while (used.has(n)) n = pascal(b) + i++; used.add(n); return n; };
    function infer(v, hint, d) {
      if (d > 32) throw new Error('Nesting exceeds 32 levels.');
      if (v === null) return 'any';
      if (typeof v === 'boolean') return 'bool';
      if (typeof v === 'string') return 'string';
      if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float64';
      if (Array.isArray(v)) return '[]' + (v.length ? infer(v[0], hint.replace(/s$/i, '') || 'Item', d + 1) : 'any');
      const name = uniq(hint);
      const fields = Object.keys(v).map(k => {
        assertSafeKey(k);
        return '\t' + pascal(k) + ' ' + infer(v[k], k, d + 1) + ' `json:"' + k + omit + '"`';
      });
      defs.push('type ' + name + ' struct {\n' + fields.join('\n') + '\n}');
      return name;
    }
    const rootT = infer(data, 'Root', 0);
    if (!defs.length) return 'type Root ' + rootT;
    return assertOutput(defs.reverse().join('\n\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"user_id\":42,\"name\":\"Ada\",\"score\":98.5,\"active\":true,\"tags\":[\"go\",\"offline\"]}",
      modes: ["Go struct with json tags","Go struct with omitempty"],
      code: true,
      placeholder: "Paste a JSON object or array…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-to-java-record"] = factory();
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

const pascal = s => { const out = s.replace(/[^A-Za-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('') || 'Item'; return /^[0-9]/.test(out) ? 'R' + out : out; };
  const camel = s => { const p = pascal(s); return p[0].toLowerCase() + p.slice(1); };
  function run(input, mode = 'Java 17+ records') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const jp = mode.includes('@JsonProperty');
    const defs = [], used = new Set();
    const uniq = b => { let n = pascal(b), i = 2; while (used.has(n)) n = pascal(b) + i++; used.add(n); return n; };
    function infer(v, hint, d) {
      if (d > 32) throw new Error('Nesting exceeds 32 levels.');
      if (v === null) return 'Object';
      if (typeof v === 'boolean') return 'boolean';
      if (typeof v === 'string') return 'String';
      if (typeof v === 'number') return Number.isInteger(v) ? 'long' : 'double';
      if (Array.isArray(v)) {
        const el = v.length ? infer(v[0], hint.replace(/s$/i, '') || 'Item', d + 1) : 'Object';
        const boxed = { long: 'Long', double: 'Double', boolean: 'Boolean' }[el] || el;
        return 'List<' + boxed + '>';
      }
      const name = uniq(hint);
      const args = Object.keys(v).map(k => {
        assertSafeKey(k);
        const fn = camel(k);
        const ann = jp ? '@JsonProperty("' + k + '") ' : '';
        return '    ' + ann + infer(v[k], k, d + 1) + ' ' + fn;
      });
      defs.push('public record ' + name + '(\n' + args.join(',\n') + '\n) {}');
      return name;
    }
    const rootT = infer(data, 'Root', 0);
    if (!defs.length) return '// Root type: ' + rootT;
    return assertOutput(defs.reverse().join('\n\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"id\":10,\"name\":\"Ada\",\"score\":99.5,\"active\":true,\"tags\":[\"java\"]}",
      modes: ["Java 17+ records","Java records with @JsonProperty"],
      code: true,
      placeholder: "Paste a JSON object or array…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

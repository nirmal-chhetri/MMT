(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-to-zod-schema"] = factory();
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

function zType(v, lvl, strict, d) {
    if (d > 32) throw new Error('Nesting exceeds 32 levels.');
    if (v === null) return 'z.null()';
    if (typeof v === 'boolean') return 'z.boolean()';
    if (typeof v === 'number') return Number.isInteger(v) ? 'z.number().int()' : 'z.number()';
    if (typeof v === 'string') {
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'z.string().email()';
      if (/^https?:\/\/[^\s]+$/i.test(v)) return 'z.string().url()';
      return 'z.string()';
    }
    if (Array.isArray(v)) return 'z.array(' + (v.length ? zType(v[0], lvl, strict, d + 1) : 'z.unknown()') + ')';
    const pad = '  '.repeat(lvl), inPad = '  '.repeat(lvl + 1);
    const props = Object.keys(v).map(k => {
      assertSafeKey(k);
      const ks = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
      return inPad + ks + ': ' + zType(v[k], lvl + 1, strict, d + 1) + ',';
    });
    return 'z.object({\n' + props.join('\n') + '\n' + pad + '})' + (strict ? '.strict()' : '');
  }
  function run(input, mode = 'Zod schema + inferred type') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const strict = mode.includes('strict');
    const body = zType(data, 0, strict, 0);
    return assertOutput('import { z } from "zod";\n\nexport const rootSchema = ' + body + ';\n\nexport type Root = z.infer<typeof rootSchema>;');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"id\":1,\"email\":\"ada@example.invalid\",\"url\":\"https://example.invalid\",\"active\":true,\"tags\":[\"ts\"]}",
      modes: ["Zod schema + inferred type","Zod schema (strict)"],
      code: true,
      placeholder: "Paste a sample JSON payload…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

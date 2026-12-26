(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["css-variable-extract"] = factory();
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
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

function run(input, mode = 'Declared variables + undefined var() audit') {
    assertInput(input);
    const decls = new Map(), refs = new Set();
    for (const m of input.matchAll(/(--[A-Za-z0-9_-]+)\s*:\s*([^;{}]+)(?:;|(?=}))/g)) decls.set(m[1], m[2].trim());
    for (const m of input.matchAll(/var\(\s*(--[A-Za-z0-9_-]+)/g)) refs.add(m[1]);
    if (mode.startsWith('JSON')) return JSON.stringify(Object.fromEntries(decls), null, 2);
    const undef = [...refs].filter(r => !decls.has(r));
    const unused = [...decls.keys()].filter(k => !refs.has(k));
    const lines = ['Declared (' + decls.size + '):'];
    for (const [k, v] of decls) lines.push('  ' + k + ': ' + v);
    if (undef.length) lines.push('', 'Referenced var() not declared (' + undef.length + '):', ...undef.map(u => '  ' + u));
    if (unused.length) lines.push('', 'Declared but unreferenced (' + unused.length + '):', ...unused.map(u => '  ' + u));
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: ":root { --bg: #fff; --ink: #111; }\nbody { background: var(--bg); color: var(--missing, #000); }",
      modes: ["Declared variables + undefined var() audit","JSON map of declarations"],
      code: true,
      placeholder: "Paste CSS with --custom-properties and var() calls…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

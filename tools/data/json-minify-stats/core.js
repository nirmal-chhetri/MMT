(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-minify-stats"] = factory();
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
  function walk(root) {
    let objs = 0, arrs = 0, keys = 0, prims = 0, maxD = 0;
    const stack = [[root, 0]];
    while (stack.length) {
      const [v, d] = stack.pop();
      if (d > 64) throw new Error('JSON nesting exceeds 64 levels.');
      if (d > maxD) maxD = d;
      if (v === null || typeof v !== 'object') { prims++; continue; }
      if (Array.isArray(v)) {
        arrs++;
        for (let i = 0; i < v.length; i++) stack.push([v[i], d + 1]);
      } else {
        objs++;
        const ks = Object.keys(v);
        keys += ks.length;
        for (const k of ks) {
          if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
          stack.push([v[k], d + 1]);
        }
      }
    }
    return { objs, arrs, keys, prims, maxD };
  }
  function run(input, mode = 'Stats + minified JSON') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const st = walk(data);
    const min = JSON.stringify(data);
    if (mode === 'Minified JSON only') return assertOutput(min);
    const before = enc.encode(input).length;
    const after = enc.encode(min).length;
    const saved = before - after;
    const pct = before ? ((saved / before) * 100).toFixed(1) : '0.0';
    const report = [
      'Original bytes: ' + before.toLocaleString(),
      'Minified bytes: ' + after.toLocaleString(),
      'Bytes saved:    ' + saved.toLocaleString() + ' (' + pct + '%)',
      'Structure:      ' + st.objs + ' objects · ' + st.arrs + ' arrays · ' + st.keys + ' keys · ' + st.prims + ' primitives · max depth ' + st.maxD
    ].join('\n');
    if (mode === 'Stats only') return report;
    return assertOutput(report + '\n\n' + min);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\n  \"app\": \"MMT\",\n  \"offline\": true,\n  \"tools\": [1, 2, 3],\n  \"meta\": { \"tier\": 2 }\n}",
      modes: ["Stats + minified JSON","Minified JSON only","Stats only"],
      code: true,
      placeholder: "Paste formatted JSON to minify and measure…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

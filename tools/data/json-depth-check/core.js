(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-depth-check"] = factory();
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

function run(input, mode = 'Detailed report') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const counts = { object: 0, array: 0, string: 0, number: 0, boolean: 0, null: 0 };
    let maxDepth = 0, deepestPath = '$', total = 0;
    const stack = [[data, 0, '$']];
    while (stack.length) {
      const [v, d, p] = stack.pop();
      total++;
      if (d > maxDepth) { maxDepth = d; deepestPath = p; }
      if (v === null) { counts.null++; continue; }
      if (Array.isArray(v)) {
        counts.array++;
        for (let i = v.length - 1; i >= 0; i--) stack.push([v[i], d + 1, p + '[' + i + ']']);
      } else if (typeof v === 'object') {
        counts.object++;
        const ks = Object.keys(v);
        for (let i = ks.length - 1; i >= 0; i--) {
          const k = ks[i];
          const seg = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? '.' + k : '[' + JSON.stringify(k) + ']';
          stack.push([v[k], d + 1, p + seg]);
        }
      } else {
        counts[typeof v]++;
      }
    }
    if (mode === 'JSON report') return JSON.stringify({ maxDepth, deepestPath, totalNodes: total, counts }, null, 2);
    return [
      'Max nesting depth: ' + maxDepth,
      'Deepest path:      ' + deepestPath,
      'Total JSON nodes:  ' + total.toLocaleString(),
      'Objects / Arrays:  ' + counts.object + ' / ' + counts.array,
      'Strings / Numbers: ' + counts.string + ' / ' + counts.number,
      'Booleans / Nulls:  ' + counts.boolean + ' / ' + counts.null
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"a\":{\"b\":[{\"c\":{\"d\":\"deep\"}}]},\"list\":[1,2,true,null]}",
      modes: ["Detailed report","JSON report"],
      code: true,
      placeholder: "Paste JSON to inspect nesting depth and node counts…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

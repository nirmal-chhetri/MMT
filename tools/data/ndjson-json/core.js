(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ndjson-json"] = factory();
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
  function checkKeys(v, d) {
    if (d > 32) throw new Error('JSON nesting exceeds the 32-level depth limit.');
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) { for (const x of v) checkKeys(x, d + 1); return; }
    for (const k of Object.keys(v)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      checkKeys(v[k], d + 1);
    }
  }
  function run(input, mode = 'NDJSON to JSON array') {
    assertInput(input);
    const clean = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    if (!clean) return '';
    if (mode === 'JSON array to NDJSON') {
      let arr;
      try { arr = JSON.parse(clean); } catch { throw new Error('Invalid JSON array.'); }
      if (!Array.isArray(arr)) throw new Error('JSON root must be an array.');
      checkKeys(arr, 0);
      return assertOutput(arr.map(x => JSON.stringify(x)).join('\n'));
    }
    const lines = clean.split('\n').filter(l => l.trim());
    const items = [];
    for (let i = 0; i < lines.length; i++) {
      let parsed;
      try { parsed = JSON.parse(lines[i]); } catch { throw new Error('Invalid JSON on line ' + (i + 1) + '.'); }
      checkKeys(parsed, 0);
      items.push(parsed);
    }
    if (mode === 'Validate NDJSON') {
      return 'Valid NDJSON\nRecords: ' + items.length.toLocaleString() + '\nSize: ' + enc.encode(input).length.toLocaleString() + ' bytes';
    }
    return assertOutput(JSON.stringify(items, null, 2));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"id\":1,\"event\":\"open\"}\n{\"id\":2,\"event\":\"run\"}\n{\"id\":3,\"event\":\"copy\"}",
      modes: ["NDJSON to JSON array","JSON array to NDJSON","Validate NDJSON"],
      code: true,
      placeholder: "Paste NDJSON lines or a JSON array…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

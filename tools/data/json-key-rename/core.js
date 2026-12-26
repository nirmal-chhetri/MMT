(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-key-rename"] = factory();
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
  const toCamel = s => {
    const ws = s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w.toLowerCase());
    return ws.length ? ws[0] + ws.slice(1).map(w => w[0].toUpperCase() + w.slice(1)).join('') : s;
  };
  const toSnake = s => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase() || s;
  function rename(val, fn, d) {
    if (d > 32) throw new Error('JSON nesting exceeds 32 levels.');
    if (!val || typeof val !== 'object') return val;
    if (Array.isArray(val)) return val.map(x => rename(x, fn, d + 1));
    const out = Object.create(null);
    for (const k of Object.keys(val)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const nk = fn(k);
      if (BLOCKED.has(nk)) throw new Error('Unsafe target key "' + nk + '" is not permitted.');
      Object.defineProperty(out, nk, { value: rename(val[k], fn, d + 1), enumerable: true, writable: true, configurable: true });
    }
    return out;
  }
  function run(input, mode = 'Custom old:new map (lines + ---)') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n').trim();
    let jsonText = norm, fn;
    if (mode.includes('camelCase')) {
      jsonText = norm.includes('\n---\n') ? norm.slice(norm.indexOf('\n---\n') + 5) : norm;
      fn = toCamel;
    } else if (mode.includes('snake_case')) {
      jsonText = norm.includes('\n---\n') ? norm.slice(norm.indexOf('\n---\n') + 5) : norm;
      fn = toSnake;
    } else {
      const sep = norm.indexOf('\n---\n');
      if (sep === -1) throw new Error('Provide "oldKey:newKey" lines, then "---", then JSON below.');
      const map = new Map();
      for (const line of norm.slice(0, sep).split('\n').map(l => l.trim()).filter(Boolean)) {
        const idx = line.indexOf(':');
        if (idx === -1) throw new Error('Invalid rename rule "' + line + '". Use oldKey:newKey.');
        const a = line.slice(0, idx).trim(), b = line.slice(idx + 1).trim();
        if (BLOCKED.has(a) || BLOCKED.has(b)) throw new Error('Unsafe key in rename rule.');
        map.set(a, b);
      }
      jsonText = norm.slice(sep + 5);
      fn = k => map.has(k) ? map.get(k) : k;
    }
    let data;
    try { data = JSON.parse(jsonText); } catch { throw new Error('Invalid JSON.'); }
    return assertOutput(JSON.stringify(rename(data, fn, 0), null, 2));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "user_id:id\nfull_name:name\n---\n{\"user_id\":7,\"full_name\":\"Ada\",\"meta\":{\"user_id\":99}}",
      modes: ["Custom old:new map (lines + ---)","Convert all keys to camelCase","Convert all keys to snake_case"],
      code: true,
      placeholder: "For custom map: old:new lines, then \"---\", then JSON…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

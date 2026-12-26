(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-pick-omit"] = factory();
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
  function filterObj(obj, keys, omit) {
    const out = Object.create(null);
    for (const k of Object.keys(obj)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const listed = keys.has(k);
      if (omit ? !listed : listed) {
        Object.defineProperty(out, k, { value: obj[k], enumerable: true, writable: true, configurable: true });
      }
    }
    return out;
  }
  function run(input, mode = 'Pick keys (keep only listed)') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n').trim();
    const sep = norm.indexOf('\n---\n');
    if (sep === -1) throw new Error('List comma-separated keys on line 1, then "---", then JSON below.');
    const keyList = norm.slice(0, sep).split(/[,\n]+/).map(s => s.trim()).filter(Boolean);
    for (const k of keyList) if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
    const keySet = new Set(keyList);
    let data;
    try { data = JSON.parse(norm.slice(sep + 5)); } catch { throw new Error('Invalid JSON.'); }
    const omit = mode.startsWith('Omit');
    let res;
    if (Array.isArray(data)) {
      res = data.map(item => (item && typeof item === 'object' && !Array.isArray(item)) ? filterObj(item, keySet, omit) : item);
    } else if (data && typeof data === 'object') {
      res = filterObj(data, keySet, omit);
    } else {
      throw new Error('JSON must be an object or an array of objects.');
    }
    return assertOutput(JSON.stringify(res, null, 2));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "id, name\n---\n[{\"id\":1,\"name\":\"Ada\",\"secret\":\"x\"},{\"id\":2,\"name\":\"Lin\",\"secret\":\"y\"}]",
      modes: ["Pick keys (keep only listed)","Omit keys (remove listed)"],
      code: true,
      placeholder: "Line 1: comma-separated keys, Line 2: ---, Lines below: JSON…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-flatten"] = factory();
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
  const MAX_DEPTH = 32;
  function assertSafe(k) {
    if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
  }
  function setProp(obj, k, v) {
    assertSafe(k);
    Object.defineProperty(obj, k, { value: v, enumerable: true, writable: true, configurable: true });
  }
  function flattenVal(val, prefix, depth, out) {
    if (depth > MAX_DEPTH) throw new Error('JSON nesting exceeds the 32-level depth limit.');
    if (val === null || typeof val !== 'object') {
      setProp(out, prefix || '$', val);
      return;
    }
    if (Array.isArray(val)) {
      if (!val.length) { setProp(out, prefix || '$', []); return; }
      for (let i = 0; i < val.length; i++) {
        flattenVal(val[i], prefix ? prefix + '.' + i : String(i), depth + 1, out);
      }
      return;
    }
    const keys = Object.keys(val);
    if (!keys.length) { setProp(out, prefix || '$', {}); return; }
    for (const k of keys) {
      assertSafe(k);
      flattenVal(val[k], prefix ? prefix + '.' + k : k, depth + 1, out);
    }
  }
  function unflattenObj(flat) {
    if (!flat || typeof flat !== 'object' || Array.isArray(flat)) {
      throw new Error('Provide a flat JSON object to unflatten.');
    }
    const root = Object.create(null);
    for (const fullKey of Object.keys(flat)) {
      const segs = fullKey.split('.');
      if (segs.length > MAX_DEPTH) throw new Error('Key depth exceeds the 32-level limit.');
      let cur = root;
      for (let i = 0; i < segs.length; i++) {
        const seg = segs[i];
        assertSafe(seg);
        const isLast = i === segs.length - 1;
        if (isLast) {
          if (Array.isArray(cur)) cur[Number(seg)] = flat[fullKey];
          else setProp(cur, seg, flat[fullKey]);
        } else {
          const nextIsIdx = /^(?:0|[1-9]\d*)$/.test(segs[i + 1]);
          const has = Array.isArray(cur) ? cur[Number(seg)] !== undefined : Object.prototype.hasOwnProperty.call(cur, seg);
          if (!has) {
            const box = nextIsIdx ? [] : Object.create(null);
            if (Array.isArray(cur)) cur[Number(seg)] = box;
            else setProp(cur, seg, box);
          }
          cur = Array.isArray(cur) ? cur[Number(seg)] : cur[seg];
          if (cur === null || typeof cur !== 'object') {
            throw new Error('Conflicting key path at "' + segs.slice(0, i + 1).join('.') + '".');
          }
        }
      }
    }
    return root;
  }
  function run(input, mode = 'Flatten (dot notation)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    if (mode === 'Unflatten to nested JSON') {
      return assertOutput(JSON.stringify(unflattenObj(data), null, 2));
    }
    const out = Object.create(null);
    flattenVal(data, '', 0, out);
    return assertOutput(JSON.stringify(out, null, 2));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"app\":{\"name\":\"MMT\",\"limits\":{\"js\":40960}},\"tags\":[\"offline\",\"local\"]}",
      modes: ["Flatten (dot notation)","Unflatten to nested JSON"],
      code: true,
      placeholder: "Paste nested JSON to flatten or flat dot-key JSON to unflatten…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

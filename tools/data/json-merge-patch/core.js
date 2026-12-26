(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-merge-patch"] = factory();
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
  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  function cloneSafe(v, d) {
    if (d > 32) throw new Error('JSON nesting exceeds 32 levels.');
    if (!v || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(x => cloneSafe(x, d + 1));
    const o = Object.create(null);
    for (const k of Object.keys(v)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      Object.defineProperty(o, k, { value: cloneSafe(v[k], d + 1), enumerable: true, writable: true, configurable: true });
    }
    return o;
  }
  function applyPatch(target, patch, d) {
    if (d > 32) throw new Error('JSON nesting exceeds 32 levels.');
    if (!isObj(patch)) return cloneSafe(patch, d);
    const out = isObj(target) ? cloneSafe(target, d) : Object.create(null);
    for (const k of Object.keys(patch)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const v = patch[k];
      if (v === null) { delete out[k]; }
      else Object.defineProperty(out, k, { value: applyPatch(out[k], v, d + 1), enumerable: true, writable: true, configurable: true });
    }
    return out;
  }
  function diffPatch(oldV, newV, d) {
    if (d > 32) throw new Error('JSON nesting exceeds 32 levels.');
    if (!isObj(oldV) || !isObj(newV)) return cloneSafe(newV, d);
    const out = Object.create(null);
    for (const k of Object.keys(oldV)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      if (!Object.prototype.hasOwnProperty.call(newV, k)) {
        Object.defineProperty(out, k, { value: null, enumerable: true, writable: true, configurable: true });
      }
    }
    for (const k of Object.keys(newV)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      if (!Object.prototype.hasOwnProperty.call(oldV, k)) {
        Object.defineProperty(out, k, { value: cloneSafe(newV[k], d + 1), enumerable: true, writable: true, configurable: true });
      } else if (JSON.stringify(oldV[k]) !== JSON.stringify(newV[k])) {
        Object.defineProperty(out, k, { value: diffPatch(oldV[k], newV[k], d + 1), enumerable: true, writable: true, configurable: true });
      }
    }
    return out;
  }
  function run(input, mode = 'Apply merge patch (target + patch)') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n').trim();
    const sep = /\n---+\n/.exec(norm);
    if (!sep) throw new Error('Separate the two JSON documents with a line containing "---".');
    let a, b;
    try { a = JSON.parse(norm.slice(0, sep.index)); } catch { throw new Error('First JSON document is invalid.'); }
    try { b = JSON.parse(norm.slice(sep.index + sep[0].length)); } catch { throw new Error('Second JSON document is invalid.'); }
    const res = mode.startsWith('Generate') ? diffPatch(a, b, 0) : applyPatch(a, b, 0);
    return assertOutput(JSON.stringify(res, null, 2));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"title\":\"MMT\",\"author\":{\"name\":\"Ada\",\"role\":\"Eng\"},\"tags\":[\"old\"]}\n---\n{\"author\":{\"role\":null,\"city\":\"London\"},\"tags\":[\"offline\",\"fast\"]}",
      modes: ["Apply merge patch (target + patch)","Generate merge patch (old -> new)"],
      code: true,
      placeholder: "Paste Target JSON, then \"---\", then Patch (or New) JSON…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

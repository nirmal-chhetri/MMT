(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-validate-strict"] = factory();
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

function findDupKeys(src) {
    const dups = [];
    let i = 0; const n = src.length;
    const skipWs = () => { while (i < n && /\s/.test(src[i])) i++; };
    function readStr() {
      i++; let s = '';
      while (i < n && src[i] !== '"') {
        if (src[i] === '\\') { s += src[i] + (src[i + 1] || ''); i += 2; }
        else { s += src[i++]; }
      }
      i++;
      try { return JSON.parse('"' + s + '"'); } catch { return s; }
    }
    function parseVal(path) {
      skipWs();
      if (i >= n) return;
      if (src[i] === '"') { readStr(); return; }
      if (src[i] === '{') {
        i++; const seen = new Set();
        skipWs();
        if (src[i] === '}') { i++; return; }
        while (i < n) {
          skipWs();
          if (src[i] !== '"') break;
          const k = readStr();
          if (seen.has(k)) dups.push(path + '.' + k);
          seen.add(k);
          skipWs(); if (src[i] === ':') i++;
          parseVal(path + '.' + k);
          skipWs();
          if (src[i] === ',') { i++; continue; }
          if (src[i] === '}') { i++; break; }
          break;
        }
        return;
      }
      if (src[i] === '[') {
        i++; let idx = 0; skipWs();
        if (src[i] === ']') { i++; return; }
        while (i < n) {
          parseVal(path + '[' + idx++ + ']');
          skipWs();
          if (src[i] === ',') { i++; continue; }
          if (src[i] === ']') { i++; break; }
          break;
        }
        return;
      }
      while (i < n && !/[\s,\]}]/.test(src[i])) i++;
    }
    parseVal('$');
    return dups;
  }
  function run(input, mode = 'Strict RFC 8259 audit') {
    assertInput(input);
    const hasBom = input.startsWith('\uFEFF');
    let data;
    try { data = JSON.parse(hasBom ? input.slice(1) : input); }
    catch (e) { throw new Error('Invalid RFC 8259 JSON: ' + e.message); }
    checkSafe(data);
    const dups = findDupKeys(hasBom ? input.slice(1) : input);
    const report = [
      'RFC 8259 syntax:   VALID',
      'UTF-8 BOM:         ' + (hasBom ? 'WARNING (strip BOM for strict interoperability)' : 'None (OK)'),
      'Duplicate keys:    ' + (dups.length ? 'WARNING (' + dups.join(', ') + ')' : 'None (OK)'),
      'Prototype keys:    None (OK)',
      'Size:              ' + enc.encode(input).length.toLocaleString() + ' bytes'
    ].join('\n');
    return mode.includes('formatted') ? assertOutput(report + '\n\n' + JSON.stringify(data, null, 2)) : report;
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"name\":\"MMT\",\"version\":6,\"offline\":true}",
      modes: ["Strict RFC 8259 audit","Audit + formatted JSON"],
      code: true,
      placeholder: "Paste JSON to validate strictly (checks duplicate keys & safety)…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

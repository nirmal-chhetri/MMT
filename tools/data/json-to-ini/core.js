(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-to-ini"] = factory();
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

const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function fmtVal(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'boolean' || typeof v === 'number') return String(v);
    const s = Array.isArray(v) ? v.join(', ') : String(v);
    return /[\r\n;#"]|^\s|\s$/.test(s) ? JSON.stringify(s) : s;
  }
  function flattenSec(obj, pre, d, out) {
    if (d > 16) throw new Error('Nesting exceeds 16 levels.');
    for (const k of Object.keys(obj)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const p = pre ? pre + '.' + k : k;
      const v = obj[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) flattenSec(v, p, d + 1, out);
      else out.push([p, fmtVal(v)]);
    }
  }
  function run(input, mode = 'INI (standard)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Root JSON value must be an object.');
    const eq = mode.includes('spaced') ? ' = ' : '=';
    const rootLines = [], sections = [];
    for (const k of Object.keys(data)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const v = data[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        const pairs = [];
        flattenSec(v, '', 0, pairs);
        sections.push('[' + k + ']\n' + pairs.map(([pk, pv]) => pk + eq + pv).join('\n'));
      } else {
        rootLines.push(k + eq + fmtVal(v));
      }
    }
    return assertOutput([...rootLines, ...(rootLines.length && sections.length ? [''] : []), ...sections.join('\n\n').split('\n')].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"app\":\"mmt\",\"server\":{\"host\":\"127.0.0.1\",\"port\":8080},\"limits\":{\"offline\":true,\"js_kb\":40}}",
      modes: ["INI (standard)","INI (spaced = )"],
      code: true,
      placeholder: "Paste a JSON object to convert to INI…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

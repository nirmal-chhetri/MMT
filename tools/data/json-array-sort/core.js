(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-array-sort"] = factory();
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

const cmp = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare;
  function run(input, mode = 'Ascending') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n').trim();
    const sep = norm.indexOf('\n---\n');
    const key = sep !== -1 ? norm.slice(0, sep).trim() : '';
    if (key) assertSafeKey(key);
    let arr;
    try { arr = JSON.parse(sep !== -1 ? norm.slice(sep + 5) : norm); } catch { throw new Error('Invalid JSON.'); }
    if (!Array.isArray(arr)) throw new Error('Root JSON must be an array.');
    checkSafe(arr);
    const desc = mode === 'Descending';
    const sorted = arr.slice().sort((a, b) => {
      const av = key && a && typeof a === 'object' ? a[key] : a;
      const bv = key && b && typeof b === 'object' ? b[key] : b;
      const d = (typeof av === 'number' && typeof bv === 'number') ? av - bv : cmp(String(av ?? ''), String(bv ?? ''));
      return desc ? -d : d;
    });
    return assertOutput(JSON.stringify(sorted, null, 2));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "score\n---\n[{\"name\":\"Lin\",\"score\":92},{\"name\":\"Ada\",\"score\":100},{\"name\":\"Sam\",\"score\":85}]",
      modes: ["Ascending","Descending"],
      code: true,
      placeholder: "Optional line 1: key name + \"---\", then JSON array…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ndjson-to-csv"] = factory();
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

  function parseDelim(text, sep = ',') {
    const rows = []; let row = [], cell = '', q = false, start = true;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"' && start) { q = true; start = false; }
      else if (c === sep) { row.push(cell); cell = ''; start = true; }
      else if (c === '\r' || c === '\n') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; start = true; }
      else { cell += c; start = false; }
    }
    if (q) throw new Error('Unterminated quoted field.');
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ''));
  }
  const escCsv = (v, sep = ',') => {
    const s = String(v ?? '');
    return s.includes(sep) || /[\"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };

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

function flat(o, pre, d, m) {
    if (d > 16) throw new Error('Nesting exceeds 16 levels.');
    for (const k of Object.keys(o)) {
      assertSafeKey(k);
      const p = pre ? pre + '.' + k : k, v = o[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, p, d + 1, m);
      else m.set(p, Array.isArray(v) ? JSON.stringify(v) : (v ?? ''));
    }
  }
  function run(input, mode = 'CSV (flatten nested)') {
    assertInput(input);
    const lines = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n').filter(l => l.trim());
    if (!lines.length) return '';
    const flatten = mode.includes('flatten');
    const hdrs = new Set(), rows = [];
    lines.forEach((l, i) => {
      let o;
      try { o = JSON.parse(l); } catch { throw new Error('Invalid JSON on line ' + (i + 1) + '.'); }
      if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('Line ' + (i + 1) + ' must be a JSON object.');
      const m = new Map();
      if (flatten) flat(o, '', 0, m);
      else for (const k of Object.keys(o)) { assertSafeKey(k); m.set(k, o[k] && typeof o[k] === 'object' ? JSON.stringify(o[k]) : (o[k] ?? '')); }
      for (const k of m.keys()) hdrs.add(k);
      rows.push(m);
    });
    const cols = [...hdrs];
    return assertOutput([cols.map(c => escCsv(c)).join(','), ...rows.map(m => cols.map(c => escCsv(m.get(c) ?? '')).join(','))].join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"id\":1,\"name\":\"Ada\",\"meta\":{\"city\":\"London\"}}\n{\"id\":2,\"name\":\"Lin\",\"meta\":{\"city\":\"New York\"}}",
      modes: ["CSV (flatten nested)","CSV (stringify nested)"],
      code: true,
      placeholder: "Paste one JSON object per line (NDJSON)…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

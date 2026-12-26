(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-to-sql-insert"] = factory();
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

const qId = s => '"' + (String(s).replace(/[^A-Za-z0-9_]/g, '_') || 'col') + '"';
  const qVal = v => {
    if (v === null || v === undefined) return 'NULL';
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    if (typeof v === 'number' && Number.isFinite(v)) return String(v);
    const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
    return "'" + s.replace(/'/g, "''") + "'";
  };
  function run(input, mode = 'Individual INSERT statements') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n').trim();
    const sep = norm.indexOf('\n---\n');
    const tbl = qId(sep !== -1 ? norm.slice(0, sep).trim() : 'records');
    let data;
    try { data = JSON.parse(sep !== -1 ? norm.slice(sep + 5) : norm); } catch { throw new Error('Invalid JSON.'); }
    const arr = Array.isArray(data) ? data : [data];
    if (!arr.length || !arr.every(x => x && typeof x === 'object' && !Array.isArray(x))) throw new Error('Provide a JSON object or array of objects.');
    checkSafe(arr);
    const cols = [...new Set(arr.flatMap(o => Object.keys(o)))];
    const colSql = '(' + cols.map(qId).join(', ') + ')';
    if (mode.includes('multi-row')) {
      return assertOutput('INSERT INTO ' + tbl + ' ' + colSql + ' VALUES\n' + arr.map(r => '  (' + cols.map(c => qVal(r[c])).join(', ') + ')').join(',\n') + ';');
    }
    return assertOutput(arr.map(r => 'INSERT INTO ' + tbl + ' ' + colSql + ' VALUES (' + cols.map(c => qVal(r[c])).join(', ') + ');').join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "[{\"id\":1,\"name\":\"Ada O'Brien\",\"active\":true},{\"id\":2,\"name\":\"Lin\",\"active\":false}]",
      modes: ["Individual INSERT statements","Single multi-row INSERT"],
      code: true,
      placeholder: "Paste a JSON array of objects (optional line 1: table_name + ---)…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

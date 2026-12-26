(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["csv-to-sql"] = factory();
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

function parseCsv(text) {
    const rows = []; let row = [], cell = '', q = false, start = true;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"' && start) { q = true; start = false; }
      else if (c === ',') { row.push(cell); cell = ''; start = true; }
      else if (c === '\r' || c === '\n') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; start = true; }
      else { cell += c; start = false; }
    }
    if (q) throw new Error('Unterminated quoted CSV field.');
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ''));
  }
  const qId = s => '"' + (s.trim().replace(/[^A-Za-z0-9_]/g, '_') || 'col') + '"';
  function sqlVal(v) {
    const t = String(v ?? '').trim();
    if (t === '' || t.toLowerCase() === 'null') return 'NULL';
    if (/^(?:true|false)$/i.test(t)) return t.toUpperCase();
    if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(t)) return t;
    return "'" + String(v).replace(/'/g, "''") + "'";
  }
  function run(input, mode = 'SQL INSERT (standard)') {
    assertInput(input);
    const norm = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    if (!norm) return '';
    const sep = norm.indexOf('\n---\n');
    const tbl = qId(sep !== -1 ? norm.slice(0, sep).trim() : 'records');
    const rows = parseCsv(sep !== -1 ? norm.slice(sep + 5) : norm);
    if (rows.length < 2) throw new Error('Provide a header row and at least one data row.');
    const cols = rows[0].map((h, i) => qId(h || ('col_' + (i + 1))));
    const data = rows.slice(1);
    const colList = '(' + cols.join(', ') + ')';
    const out = [];
    if (mode === 'CREATE TABLE + INSERT') {
      const defs = cols.map((c, ci) => {
        const vals = data.map(r => (r[ci] ?? '').trim()).filter(Boolean);
        const isInt = vals.length && vals.every(v => /^-?\d+$/.test(v));
        const isNum = !isInt && vals.length && vals.every(v => /^-?\d+(?:\.\d+)?$/.test(v));
        const isBool = vals.length && vals.every(v => /^(?:true|false)$/i.test(v));
        return '  ' + c + ' ' + (isInt ? 'INTEGER' : isNum ? 'REAL' : isBool ? 'BOOLEAN' : 'TEXT');
      });
      out.push('CREATE TABLE ' + tbl + ' (\n' + defs.join(',\n') + '\n);\n');
    }
    if (mode === 'Multi-row INSERT') {
      const tuples = data.map(r => '  (' + cols.map((_, i) => sqlVal(r[i] ?? '')).join(', ') + ')');
      out.push('INSERT INTO ' + tbl + ' ' + colList + ' VALUES\n' + tuples.join(',\n') + ';');
    } else {
      for (const r of data) {
        out.push('INSERT INTO ' + tbl + ' ' + colList + ' VALUES (' + cols.map((_, i) => sqlVal(r[i] ?? '')).join(', ') + ');');
      }
    }
    return assertOutput(out.join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "id,name,active,score\n1,Ada O'Brien,true,98.5\n2,Lin Chen,false,",
      modes: ["SQL INSERT (standard)","CREATE TABLE + INSERT","Multi-row INSERT"],
      code: true,
      placeholder: "Paste CSV with a header row (optional line 1: table_name + ---)…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

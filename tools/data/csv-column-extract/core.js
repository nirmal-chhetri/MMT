(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["csv-column-extract"] = factory();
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
    if (q) throw new Error('Unterminated quoted field in CSV.');
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ''));
  }
  function escCsv(v) { return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function run(input, mode = 'Extract as CSV') {
    assertInput(input);
    const norm = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    if (!norm) return '';
    if (mode === 'List headers') {
      const csv = norm.includes('\n---\n') ? norm.slice(norm.indexOf('\n---\n') + 5) : norm;
      const rows = parseCsv(csv);
      if (!rows.length) return 'No headers found.';
      return rows[0].map((h, i) => (i + 1) + '. ' + h.trim()).join('\n') + '\n\nRows: ' + Math.max(0, rows.length - 1);
    }
    const sep = norm.indexOf('\n---\n');
    if (sep === -1) throw new Error('Put column names/numbers on line 1, then "---", then CSV below.');
    const spec = norm.slice(0, sep).split(',').map(s => s.trim()).filter(Boolean);
    if (!spec.length) throw new Error('Specify at least one column name or 1-based number.');
    const rows = parseCsv(norm.slice(sep + 5));
    if (!rows.length) return '';
    const headers = rows[0].map(h => h.trim());
    const indices = spec.map(s => {
      if (/^\d+$/.test(s)) {
        const idx = Number(s) - 1;
        if (idx < 0 || idx >= headers.length) throw new Error('Column index ' + s + ' is out of range (1–' + headers.length + ').');
        return idx;
      }
      const idx = headers.findIndex(h => h.toLowerCase() === s.toLowerCase());
      if (idx === -1) throw new Error('Column "' + s + '" not found. Available: ' + headers.join(', '));
      return idx;
    });
    if (mode === 'Extract as JSON') {
      const out = [];
      for (let r = 1; r < rows.length; r++) {
        const obj = Object.create(null);
        for (const idx of indices) {
          const k = headers[idx] || ('col_' + (idx + 1));
          if (BLOCKED.has(k)) throw new Error('Unsafe column header "' + k + '" is not permitted.');
          Object.defineProperty(obj, k, { value: rows[r][idx] ?? '', enumerable: true, writable: true, configurable: true });
        }
        out.push(obj);
      }
      return assertOutput(JSON.stringify(out, null, 2));
    }
    return assertOutput(rows.map(r => indices.map(idx => escCsv(r[idx] ?? '')).join(',')).join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "name, city\n---\nname,role,city\nAda,Engineer,London\nLin,Architect,\"New York\"",
      modes: ["Extract as CSV","Extract as JSON","List headers"],
      code: true,
      placeholder: "Line 1: column names or 1-based indices, Line 2: ---, Lines below: CSV…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

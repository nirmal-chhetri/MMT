(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["csv-transpose"] = factory();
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
  function esc(v, sep) {
    const s = String(v ?? '');
    if (sep === '\t') return s.replace(/[\t\r\n]+/g, ' ');
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function run(input, mode = 'Transpose to CSV') {
    assertInput(input);
    const clean = input.replace(/^\uFEFF/, '').trim();
    if (!clean) return '';
    const rows = parseCsv(clean);
    const cols = Math.max(...rows.map(r => r.length));
    if (cols * rows.length > 250000) throw new Error('Table exceeds the 250,000-cell limit.');
    const sep = mode === 'Transpose to TSV' ? '\t' : ',';
    const out = [];
    for (let c = 0; c < cols; c++) {
      const line = [];
      for (let r = 0; r < rows.length; r++) line.push(esc(rows[r][c] ?? '', sep));
      out.push(line.join(sep));
    }
    return assertOutput(out.join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "metric,Q1,Q2,Q3\nUsers,120,240,410\nLatency_ms,42,38,31",
      modes: ["Transpose to CSV","Transpose to TSV"],
      code: true,
      placeholder: "Paste CSV rows to transpose…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

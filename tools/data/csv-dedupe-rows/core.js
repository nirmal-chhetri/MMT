(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["csv-dedupe-rows"] = factory();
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
  const esc = v => /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  function run(input, mode = 'Dedupe by key column (or full row)') {
    assertInput(input);
    const norm = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    if (!norm) return '';
    const sep = norm.indexOf('\n---\n');
    const spec = sep !== -1 ? norm.slice(0, sep).trim() : '';
    const rows = parseCsv(sep !== -1 ? norm.slice(sep + 5) : norm);
    if (rows.length <= 1) return rows.map(r => r.map(esc).join(',')).join('\n');
    let keyIdx = -1;
    if (spec && mode !== 'Dedupe exact full rows') {
      const headers = rows[0].map(h => h.trim());
      keyIdx = /^\d+$/.test(spec) ? Number(spec) - 1 : headers.findIndex(h => h.toLowerCase() === spec.toLowerCase());
      if (keyIdx < 0 || keyIdx >= headers.length) throw new Error('Key column "' + spec + '" not found.');
    }
    const seen = new Set(), kept = [rows[0]], dups = [];
    for (let i = 1; i < rows.length; i++) {
      const k = keyIdx === -1 ? JSON.stringify(rows[i]) : (rows[i][keyIdx] ?? '').trim().toLowerCase();
      if (seen.has(k)) dups.push(rows[i]);
      else { seen.add(k); kept.push(rows[i]); }
    }
    if (mode === 'Report duplicates only') {
      return dups.length ? [rows[0], ...dups].map(r => r.map(esc).join(',')).join('\n') : 'No duplicate rows found.';
    }
    return assertOutput(kept.map(r => r.map(esc).join(',')).join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "email\n---\nname,email,role\nAda,ada@example.invalid,Eng\nAda 2,ada@example.invalid,Lead\nLin,lin@example.invalid,Arch",
      modes: ["Dedupe by key column (or full row)","Dedupe exact full rows","Report duplicates only"],
      code: true,
      placeholder: "Optional: key column name + \"---\" + CSV, or paste CSV directly…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

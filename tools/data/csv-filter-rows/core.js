(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["csv-filter-rows"] = factory();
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
  function run(input, mode = 'Filter matching rows') {
    assertInput(input);
    const norm = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    const sep = norm.indexOf('\n---\n');
    if (sep === -1) throw new Error('Put rule "column=value" (or !=, ~) on line 1, then "---", then CSV below.');
    const m = /^([^=!~]+?)(!=|=|~)(.*)$/.exec(norm.slice(0, sep).trim());
    if (!m) throw new Error('Rule must be "column=value", "column!=value", or "column~substring".');
    const [, colSpec, op, needleRaw] = m;
    const rows = parseCsv(norm.slice(sep + 5));
    if (!rows.length) return '';
    const headers = rows[0].map(h => h.trim());
    const idx = /^\d+$/.test(colSpec.trim()) ? Number(colSpec.trim()) - 1 : headers.findIndex(h => h.toLowerCase() === colSpec.trim().toLowerCase());
    if (idx < 0 || idx >= headers.length) throw new Error('Column "' + colSpec.trim() + '" not found.');
    const needle = needleRaw.trim().toLowerCase();
    const exclude = mode === 'Exclude matching rows';
    const matched = rows.slice(1).filter(r => {
      const val = (r[idx] ?? '').trim().toLowerCase();
      const hit = op === '=' ? val === needle : op === '!=' ? val !== needle : val.includes(needle);
      return exclude ? !hit : hit;
    });
    if (mode === 'Count matches only') return 'Matched rows: ' + matched.length + ' of ' + (rows.length - 1);
    return assertOutput([rows[0], ...matched].map(r => r.map(c => esc(c ?? '')).join(',')).join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "city=London\n---\nname,role,city\nAda,Engineer,London\nLin,Architect,Berlin\nSam,Designer,London",
      modes: ["Filter matching rows","Exclude matching rows","Count matches only"],
      code: true,
      placeholder: "Line 1: column=value (or !=, ~), Line 2: ---, Lines below: CSV…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

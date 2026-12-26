(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["csv-sort-column"] = factory();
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
  const cmp = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare;
  function run(input, mode = 'Ascending (numeric-aware)') {
    assertInput(input);
    const norm = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    if (!norm) return '';
    const sep = norm.indexOf('\n---\n');
    let spec = '1', csv = norm;
    if (sep !== -1) { spec = norm.slice(0, sep).trim(); csv = norm.slice(sep + 5); }
    const rows = parseCsv(csv);
    if (rows.length <= 1) return csv;
    const headers = rows[0].map(h => h.trim());
    let idx = 0;
    if (/^\d+$/.test(spec)) {
      idx = Number(spec) - 1;
      if (idx < 0 || idx >= headers.length) throw new Error('Column index ' + spec + ' out of range (1–' + headers.length + ').');
    } else {
      idx = headers.findIndex(h => h.toLowerCase() === spec.toLowerCase());
      if (idx === -1) throw new Error('Column "' + spec + '" not found.');
    }
    const desc = mode.startsWith('Descending');
    const numeric = mode.includes('numeric');
    const body = rows.slice(1).sort((a, b) => {
      const av = (a[idx] ?? '').trim(), bv = (b[idx] ?? '').trim();
      let d;
      if (numeric && av !== '' && bv !== '' && Number.isFinite(Number(av)) && Number.isFinite(Number(bv))) {
        d = Number(av) - Number(bv);
      } else {
        d = cmp(av, bv);
      }
      return desc ? -d : d;
    });
    return assertOutput([rows[0], ...body].map(r => r.map(c => esc(c ?? '')).join(',')).join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "score\n---\nname,score,city\nLin,92,London\nAda,100,Bristol\nSam,85,Dublin",
      modes: ["Ascending (numeric-aware)","Descending (numeric-aware)","Ascending (text A–Z)"],
      code: true,
      placeholder: "Line 1: column name or 1-based number, Line 2: ---, Lines below: CSV…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

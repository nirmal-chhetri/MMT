(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["csv-stats"] = factory();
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
  const cleanNum = n => { const v = Number(n.toPrecision(10)); return Object.is(v, -0) ? 0 : v; };
  function run(input, mode = 'Column summary report') {
    assertInput(input);
    const clean = input.replace(/^\uFEFF/, '').trim();
    if (!clean) return 'Empty CSV.';
    const rows = parseCsv(clean);
    const headers = rows[0].map((h, i) => h.trim() || ('col_' + (i + 1)));
    const data = rows.slice(1);
    const cols = headers.map((name, ci) => {
      let empty = 0;
      const uniq = new Set(), nums = [];
      for (const r of data) {
        const v = (r[ci] ?? '').trim();
        if (!v) { empty++; continue; }
        uniq.add(v);
        const n = Number(v);
        if (Number.isFinite(n)) nums.push(n);
      }
      const nonEmpty = data.length - empty;
      const isNum = nonEmpty > 0 && nums.length === nonEmpty;
      const stat = { name, nonEmpty, empty, unique: uniq.size, type: isNum ? 'number' : 'text' };
      if (isNum) {
        const sum = nums.reduce((a, b) => a + b, 0);
        stat.min = cleanNum(Math.min(...nums));
        stat.max = cleanNum(Math.max(...nums));
        stat.avg = cleanNum(sum / nums.length);
      }
      return stat;
    });
    if (mode === 'JSON report') return JSON.stringify({ rows: data.length, columns: headers.length, stats: cols }, null, 2);
    const lines = ['Rows: ' + data.length + ' · Columns: ' + headers.length, ''];
    for (const c of cols) {
      let line = c.name + ' [' + c.type + '] — filled: ' + c.nonEmpty + ', empty: ' + c.empty + ', unique: ' + c.unique;
      if (c.type === 'number') line += ' · min ' + c.min + ', max ' + c.max + ', avg ' + c.avg;
      lines.push(line);
    }
    return assertOutput(lines.join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "item,category,price,qty\nKeyboard,Hardware,79.50,12\nMouse,Hardware,34.00,25\nCable,Accessory,9.50,\nDock,Hardware,149.00,8",
      modes: ["Column summary report","JSON report"],
      code: true,
      placeholder: "Paste RFC 4180 CSV with a header row…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

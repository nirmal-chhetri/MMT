(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['markdown-table'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_CELLS = 100000;
  const enc = new TextEncoder();

  function parseDelimited(src, sep) {
    const rows = [];
    let row = [], cell = '', inQ = false, start = true;
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (inQ) {
        if (c === '"') {
          if (src[i + 1] === '"') { cell += '"'; i++; }
          else inQ = false;
        } else {
          cell += c;
        }
      } else if (c === '"' && start) {
        inQ = true; start = false;
      } else if (c === sep) {
        row.push(cell); cell = ''; start = true;
      } else if (c === '\r' || c === '\n') {
        if (c === '\r' && src[i + 1] === '\n') i++;
        row.push(cell); rows.push(row);
        row = []; cell = ''; start = true;
      } else {
        cell += c; start = false;
      }
    }
    if (inQ) throw new Error('Unterminated quoted field in CSV/TSV.');
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ''));
  }

  function escapeCell(raw) {
    return String(raw ?? '').replace(/\r\n?|\n/g, ' ').replace(/\|/g, '\\|').trim();
  }

  function csvToMarkdownTable(input, mode = 'Left aligned') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
    const clean = input.replace(/^\uFEFF/, '').trim();
    if (!clean) return '';

    const firstLine = clean.split(/\r\n?|\n/, 1)[0];
    const sep = firstLine.includes('\t') && !firstLine.includes(',') ? '\t' : ',';
    const rawRows = parseDelimited(clean, sep);
    if (!rawRows.length) return '';

    const cols = Math.max(...rawRows.map(r => r.length));
    if (rawRows.length * cols > MAX_CELLS) {
      throw new Error(`Table exceeds the ${MAX_CELLS.toLocaleString()}-cell limit.`);
    }

    const grid = rawRows.map(r => {
      const out = new Array(cols);
      for (let c = 0; c < cols; c++) out[c] = escapeCell(c < r.length ? r[c] : '');
      return out;
    });

    const widths = new Array(cols).fill(3);
    for (const r of grid) {
      for (let c = 0; c < cols; c++) {
        widths[c] = Math.max(widths[c], Array.from(r[c]).length);
      }
    }

    const fmtRow = r => '| ' + r.map((v, c) => v + ' '.repeat(Math.max(0, widths[c] - Array.from(v).length))).join(' | ') + ' |';
    const divider = '| ' + widths.map(w => {
      if (mode === 'Center aligned') return ':' + '-'.repeat(Math.max(1, w - 2)) + ':';
      if (mode === 'Right aligned') return '-'.repeat(Math.max(2, w - 1)) + ':';
      return '-'.repeat(w);
    }).join(' | ') + ' |';

    const lines = [fmtRow(grid[0]), divider];
    for (let i = 1; i < grid.length; i++) lines.push(fmtRow(grid[i]));
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, csvToMarkdownTable,
    panelConfig: {
      sample: 'Tool,Category,Tier\nWord counter,Text,0\n"YAML, JSON",Data & Web,0\nTOML converter,Data & Web,1',
      modes: ['Left aligned', 'Center aligned', 'Right aligned'],
      code: true,
      placeholder: 'Paste CSV or tab-separated (TSV) rows here…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: csvToMarkdownTable
    }
  };
}));

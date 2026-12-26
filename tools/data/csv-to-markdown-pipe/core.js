(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["csv-to-markdown-pipe"] = factory();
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

const cell = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
  function run(input, mode = 'Aligned Markdown table') {
    assertInput(input);
    const clean = input.replace(/^\uFEFF/, '').trim();
    if (!clean) return '';
    const rows = parseDelim(clean, ',');
    const cols = Math.max(...rows.map(r => r.length));
    const grid = rows.map(r => Array.from({ length: cols }, (_, i) => cell(r[i] ?? '')));
    if (mode.startsWith('Compact')) {
      return assertOutput([grid[0], Array(cols).fill('---'), ...grid.slice(1)].map(r => '| ' + r.join(' | ') + ' |').join('\n'));
    }
    const w = Array.from({ length: cols }, (_, ci) => Math.max(3, ...grid.map(r => r[ci].length)));
    const fmt = r => '| ' + r.map((v, ci) => v.padEnd(w[ci])).join(' | ') + ' |';
    return assertOutput([fmt(grid[0]), '| ' + w.map(n => '-'.repeat(n)).join(' | ') + ' |', ...grid.slice(1).map(fmt)].join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Tool,Category,Tier\nJSON Format,Data & Web,0\nCSV Stats,Data & Web,2",
      modes: ["Aligned Markdown table","Compact Markdown table"],
      code: true,
      placeholder: "Paste CSV with header row…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

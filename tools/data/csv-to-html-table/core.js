(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["csv-to-html-table"] = factory();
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
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  function run(input, mode = 'Pretty HTML (<thead> + <tbody>)') {
    assertInput(input);
    const clean = input.replace(/^\uFEFF/, '').trim();
    if (!clean) return '';
    const rows = parseCsv(clean);
    const noHead = mode.startsWith('No header');
    const compact = mode.startsWith('Compact');
    const cols = Math.max(...rows.map(r => r.length));
    const pad = r => Array.from({ length: cols }, (_, i) => r[i] ?? '');
    const tr = (r, tag) => '    <tr>' + pad(r).map(c => '<' + tag + '>' + esc(c) + '</' + tag + '>').join('') + '</tr>';
    const parts = ['<table>'];
    if (!noHead) {
      parts.push('  <thead>', tr(rows[0], 'th'), '  </thead>');
    }
    const body = noHead ? rows : rows.slice(1);
    parts.push('  <tbody>', ...body.map(r => tr(r, 'td')), '  </tbody>', '</table>');
    const out = compact ? parts.map(l => l.trim()).join('') : parts.join('\n');
    return assertOutput(out);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Tool,Category,Offline\nJSON Formatter,Data & Web,Yes\nHash & SHA,Security,Yes",
      modes: ["Pretty HTML (<thead> + <tbody>)","Compact single-line HTML","No header row (<tbody> only)"],
      code: true,
      placeholder: "Paste CSV rows to convert to an HTML table…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

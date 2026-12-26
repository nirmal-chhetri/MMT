(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["csv-merge-columns"] = factory();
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

function run(input, mode = 'Merge & keep originals') {
    assertInput(input);
    const norm = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    const sep = norm.indexOf('\n---\n');
    if (sep === -1) throw new Error('Line 1: "col1, col2 -> merged | sep", then "---", then CSV.');
    const spec = norm.slice(0, sep).trim();
    const m = /^(.+?)->([^|]+)(?:\|(.*))?$/.exec(spec);
    if (!m) throw new Error('Format line 1 as "col1, col2 -> new_col | sep".');
    const srcs = m[1].split(',').map(s => s.trim()).filter(Boolean);
    const newName = m[2].trim();
    let delim = (m[3] ?? ' ').trim();
    if ((delim.startsWith('"') && delim.endsWith('"')) || (delim.startsWith("'") && delim.endsWith("'"))) delim = delim.slice(1, -1);
    const rows = parseDelim(norm.slice(sep + 5), ',');
    if (!rows.length) return '';
    const hdrs = rows[0].map(h => h.trim());
    const idxs = srcs.map(s => {
      const idx = /^\d+$/.test(s) ? Number(s) - 1 : hdrs.findIndex(h => h.toLowerCase() === s.toLowerCase());
      if (idx < 0 || idx >= hdrs.length) throw new Error('Column "' + s + '" not found.');
      return idx;
    });
    const drop = mode.includes('drop');
    const dropSet = new Set(drop ? idxs : []);
    const outHdr = [...rows[0].filter((_, i) => !dropSet.has(i)), newName];
    const out = [outHdr, ...rows.slice(1).map(r => {
      const merged = idxs.map(i => (r[i] ?? '').trim()).filter(Boolean).join(delim);
      return [...r.filter((_, i) => !dropSet.has(i)), merged];
    })];
    return assertOutput(out.map(r => r.map(c => escCsv(c)).join(',')).join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "first, last -> full_name | \" \"\n---\nfirst,last,city\nAda,Lovelace,London\nLin,Chen,Berlin",
      modes: ["Merge & keep originals","Merge & drop source columns"],
      code: true,
      placeholder: "Line 1: col1, col2 -> newCol | \" \", Line 2: ---, Lines below: CSV…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

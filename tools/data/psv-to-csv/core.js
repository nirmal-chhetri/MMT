(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["psv-to-csv"] = factory();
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

function run(input, mode = 'PSV to CSV (trim cells)') {
    assertInput(input);
    const clean = input.replace(/^\uFEFF/, '').trim();
    if (!clean) return '';
    if (mode === 'CSV to PSV') {
      return assertOutput(parseDelim(clean, ',').map(r => r.map(c => String(c).replace(/\|/g, '/')).join(' | ')).join('\n'));
    }
    const rows = parseDelim(clean, '|').map(r => r.map(c => c.trim()));
    if (mode === 'PSV to TSV') return assertOutput(rows.map(r => r.map(c => c.replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n'));
    return assertOutput(rows.map(r => r.map(c => escCsv(c)).join(',')).join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "id | name | city\n1 | Ada | London, UK\n2 | Lin | Berlin",
      modes: ["PSV to CSV (trim cells)","PSV to TSV","CSV to PSV"],
      code: true,
      placeholder: "Paste pipe-separated (|) rows…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

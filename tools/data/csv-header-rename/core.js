(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["csv-header-rename"] = factory();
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

const toSnake = s => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase() || s;
  const toCamel = s => { const ws = s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w.toLowerCase()); return ws.length ? ws[0] + ws.slice(1).map(w => w[0].toUpperCase() + w.slice(1)).join('') : s; };
  function run(input, mode = 'Custom old:new map (lines + ---)') {
    assertInput(input);
    const norm = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    const sep = norm.indexOf('\n---\n');
    let csv = norm, fn;
    if (mode.includes('snake_case')) { csv = sep !== -1 ? norm.slice(sep + 5) : norm; fn = toSnake; }
    else if (mode.includes('camelCase')) { csv = sep !== -1 ? norm.slice(sep + 5) : norm; fn = toCamel; }
    else {
      if (sep === -1) throw new Error('Put "old:new" mappings on top, then "---", then CSV below.');
      const map = new Map();
      for (const l of norm.slice(0, sep).split('\n').map(s => s.trim()).filter(Boolean)) {
        const i = l.indexOf(':');
        if (i === -1) throw new Error('Use "oldName:newName" per line.');
        map.set(l.slice(0, i).trim().toLowerCase(), l.slice(i + 1).trim());
      }
      csv = norm.slice(sep + 5);
      fn = h => map.get(h.trim().toLowerCase()) ?? h;
    }
    const rows = parseDelim(csv, ',');
    if (!rows.length) return '';
    rows[0] = rows[0].map(fn);
    return assertOutput(rows.map(r => r.map(c => escCsv(c)).join(',')).join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "First Name:first_name\nCity:location\n---\nFirst Name,City\nAda,London\nLin,Berlin",
      modes: ["Custom old:new map (lines + ---)","Convert headers to snake_case","Convert headers to camelCase"],
      code: true,
      placeholder: "For custom map: old:new lines, then \"---\", then CSV…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

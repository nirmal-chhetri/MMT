(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["csv-to-xml"] = factory();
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
  const escXml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  function safeTag(s, i) {
    let t = s.trim().replace(/[^A-Za-z0-9_.-]+/g, '_').replace(/^_+/, '');
    if (!t || !/^[A-Za-z_]/.test(t) || /^xml/i.test(t)) t = 'col_' + (i + 1);
    return t;
  }
  function run(input, mode = 'Element nodes (<row><col>)') {
    assertInput(input);
    const clean = input.replace(/^\uFEFF/, '').trim();
    if (!clean) return '';
    const rows = parseCsv(clean);
    if (!rows.length) return '';
    const tags = rows[0].map((h, i) => safeTag(h, i));
    const lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<rows>'];
    for (const r of rows.slice(1)) {
      if (mode.startsWith('Attribute')) {
        const attrs = tags.map((t, i) => t + '="' + escXml(r[i] ?? '') + '"').join(' ');
        lines.push('  <row ' + attrs + ' />');
      } else {
        lines.push('  <row>');
        tags.forEach((t, i) => lines.push('    <' + t + '>' + escXml(r[i] ?? '') + '</' + t + '>'));
        lines.push('  </row>');
      }
    }
    lines.push('</rows>');
    return assertOutput(lines.join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "id,name,city\n1,Ada & Lin,London\n2,Sam <Dev>,Berlin",
      modes: ["Element nodes (<row><col>)","Attribute nodes (<row col=\"...\"/>)"],
      code: true,
      placeholder: "Paste CSV with header row…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

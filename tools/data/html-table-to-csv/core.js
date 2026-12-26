(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["html-table-to-csv"] = factory();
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

const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  function decodeHtml(s) {
    return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, g) => {
      if (g[0] === '#') {
        const cp = g[1] === 'x' || g[1] === 'X' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10);
        return Number.isFinite(cp) && cp >= 0 && cp <= 0x10FFFF ? String.fromCodePoint(cp) : m;
      }
      return ENT[g.toLowerCase()] ?? m;
    });
  }
  const escCsv = v => /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  function run(input, mode = 'RFC 4180 CSV') {
    assertInput(input);
    const cleaned = input.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
    const trMatches = [...cleaned.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
    if (!trMatches.length) throw new Error('No <tr> table rows found in HTML input.');
    const rows = [];
    for (const tr of trMatches) {
      const cells = [];
      for (const td of tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)) {
        const text = decodeHtml(td[1].replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
        cells.push(text);
      }
      if (cells.length) rows.push(cells);
    }
    if (!rows.length) throw new Error('No <th> or <td> cells found in HTML table.');
    if (mode === 'JSON array of objects') {
      const headers = rows[0].map((h, i) => h || ('col_' + (i + 1)));
      for (const h of headers) if (BLOCKED.has(h)) throw new Error('Unsafe header "' + h + '" is not permitted.');
      const out = rows.slice(1).map(r => {
        const obj = Object.create(null);
        headers.forEach((h, i) => Object.defineProperty(obj, h, { value: r[i] ?? '', enumerable: true, writable: true, configurable: true }));
        return obj;
      });
      return assertOutput(JSON.stringify(out, null, 2));
    }
    if (mode === 'Tab-separated (TSV)') {
      return assertOutput(rows.map(r => r.map(c => c.replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n'));
    }
    return assertOutput(rows.map(r => r.map(escCsv).join(',')).join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "<table><thead><tr><th>Name</th><th>City</th></tr></thead><tbody><tr><td>Ada &amp; Co</td><td>London, UK</td></tr><tr><td>Lin</td><td>Berlin</td></tr></tbody></table>",
      modes: ["RFC 4180 CSV","Tab-separated (TSV)","JSON array of objects"],
      code: true,
      placeholder: "Paste an HTML <table>…</table> snippet…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

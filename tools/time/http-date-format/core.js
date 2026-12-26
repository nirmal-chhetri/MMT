(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["http-date-format"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const enc = new TextEncoder();
  const MS_PER_DAY = 86400000;
  function utcMs(y, m0, d) { const dt = new Date(0); dt.setUTCFullYear(y, m0, d); return dt.getTime(); }
  function fmtIsoDate(ms) {
    const d = new Date(ms);
    return `${String(d.getUTCFullYear()).padStart(4,'0')}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
  }
  function parseIsoDateTime(s) {
    const t = s.trim();
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:?\d{2})?)?$/i.exec(t);
    if (!m) throw new Error('Enter an ISO-8601 UTC date/time (e.g., 2026-06-15T12:00:00Z).');
    const y = +m[1], mo = +m[2], d = +m[3], hh = m[4] ? +m[4] : 0, mm = m[5] ? +m[5] : 0, ss = m[6] ? +m[6] : 0;
    const msPart = m[7] ? Number(m[7].padEnd(3, '0')) : 0;
    if (hh > 23 || mm > 59 || ss > 59) throw new Error('Time component out of bounds.');
    const base = utcMs(y, mo - 1, d), ck = new Date(base);
    if (ck.getUTCFullYear() !== y || ck.getUTCMonth() !== mo - 1 || ck.getUTCDate() !== d) throw new Error('Invalid calendar date.');
    let offsetMs = 0;
    if (m[8] && m[8].toUpperCase() !== 'Z') {
      const om = /^([+-])(\d{2}):?(\d{2})$/.exec(m[8]);
      const oh = +om[2], omin = +om[3];
      if (oh > 23 || omin > 59) throw new Error('Invalid timezone offset.');
      offsetMs = (om[1] === '+' ? 1 : -1) * (oh * 60 + omin) * 60000;
    }
    return base + ((hh * 3600 + mm * 60 + ss) * 1000 + msPart) - offsetMs;
  }
  function convertHttpDate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().replace(/^(?:Date|Last-Modified|Expires|If-Modified-Since):\s*/i, '');
    if (!s) throw new Error('Enter an ISO-8601 timestamp, Unix seconds, or IMF-fixdate HTTP header.');
    let ms;
    if (/^[+-]?\d+$/.test(s)) ms = Number(s) * 1000;
    else if (/^\d{4}-\d{2}-\d{2}/.test(s)) ms = parseIsoDateTime(s);
    else {
      const m = /^(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat),\s+(\d{2})\s+([A-Za-z]{3})\s+(\d{4})\s+(\d{2}):(\d{2}):(\d{2})\s+GMT$/.exec(s);
      if (!m) throw new Error('IMF-fixdate must match "Day, DD Mon YYYY HH:MM:SS GMT".');
      const mo = MONTHS.indexOf(m[2]);
      if (mo === -1) throw new Error(`Invalid month "${m[2]}".`);
      ms = parseIsoDateTime(`${m[3]}-${String(mo + 1).padStart(2,'0')}-${m[1]}T${m[4]}:${m[5]}:${m[6]}Z`);
    }
    const d = new Date(ms), imf = d.toUTCString();
    return { imfFixdate: imf, isoUtc: d.toISOString(), unixSeconds: Math.floor(ms / 1000), headers: `Date: ${imf}\nLast-Modified: ${imf}` };
  }
  function run(input, mode = 'Format') {
    const r = convertHttpDate(input);
    if (mode === 'Header only') return r.imfFixdate;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`IMF-fixdate: ${r.imfFixdate}`, `ISO-8601   : ${r.isoUtc}`, `Unix sec   : ${r.unixSeconds}`, '', r.headers].join('\n');
  }
  return { MAX_INPUT_BYTES, convertHttpDate, run, panelConfig: {
    sample: '2026-06-15T14:30:00Z', modes: ['Format', 'Header only', 'JSON'], code: true,
    placeholder: 'ISO-8601, Unix seconds, or "Mon, 15 Jun 2026 14:30:00 GMT"…', limitText: 'Up to 256 bytes · RFC 9110 GMT', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

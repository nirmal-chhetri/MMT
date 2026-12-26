(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ldap-filetime"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const OFFSET_100NS = 116444736000000000n;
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
  function convertFiletime(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
      const ms = parseIsoDateTime(s);
      const ft = BigInt(ms) * 10000n + OFFSET_100NS;
      if (ft < 0n) throw new Error('Date must be on or after 1601-01-01T00:00:00Z.');
      return { filetime: ft.toString(), isoUtc: new Date(ms).toISOString(), unixSeconds: Math.floor(ms / 1000) };
    }
    if (!/^\d{1,20}$/.test(s)) throw new Error('Enter a 64-bit LDAP FILETIME integer or ISO-8601 UTC date.');
    const ft = BigInt(s);
    if (ft > 2650467743999999999n) throw new Error('FILETIME exceeds year 9999.');
    const unixMs = Number((ft - OFFSET_100NS) / 10000n);
    return { filetime: ft.toString(), isoUtc: new Date(unixMs).toISOString(), unixSeconds: Math.floor(unixMs / 1000) };
  }
  function run(input, mode = 'Convert') {
    const r = convertFiletime(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`LDAP FILETIME: ${r.filetime}`, `ISO-8601 UTC : ${r.isoUtc}`, `Unix seconds : ${r.unixSeconds}`].join('\n');
  }
  return { MAX_INPUT_BYTES, OFFSET_100NS, convertFiletime, run, panelConfig: {
    sample: '132223104000000000', modes: ['Convert', 'JSON'], code: true,
    placeholder: '18-digit FILETIME (132223104000000000) or ISO-8601 UTC…', limitText: 'Up to 256 bytes · BigInt exact', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

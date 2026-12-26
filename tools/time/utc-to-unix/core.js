(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["utc-to-unix"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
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
  function utcToUnix(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const ms = parseIsoDateTime(input);
    const sec = Math.floor(ms / 1000);
    return {
      isoUtc: new Date(ms).toISOString(),
      unixSeconds: sec,
      unixMs: ms,
      unixMicros: (BigInt(ms) * 1000n).toString(),
      unixNanos: (BigInt(ms) * 1000000n).toString()
    };
  }
  function run(input, mode = 'Summary') {
    const r = utcToUnix(input);
    if (mode === 'Seconds only') return String(r.unixSeconds);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`ISO-8601 UTC: ${r.isoUtc}`, `Seconds     : ${r.unixSeconds}`, `Milliseconds: ${r.unixMs}`, `Microseconds: ${r.unixMicros}`, `Nanoseconds : ${r.unixNanos}`].join('\n');
  }
  return { MAX_INPUT_BYTES, utcToUnix, run, panelConfig: {
    sample: '2026-07-04T12:00:00Z', modes: ['Summary', 'Seconds only', 'JSON'], code: true,
    placeholder: 'e.g., 2026-07-04 or 2026-07-04T12:00:00Z…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

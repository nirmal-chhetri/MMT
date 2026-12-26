(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["apple-cocoa-time"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const COCOA_OFFSET_SEC = 978307200; // 2001-01-01T00:00:00Z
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
  const norm0 = n => (n === 0 ? 0 : n);
  function convertCocoaTime(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    let unixMs;
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
      unixMs = parseIsoDateTime(s);
    } else if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) {
      const val = Number(s);
      // Detect Apple iMessage nanoseconds (>= 1e15) automatically
      const cocoaSec = Math.abs(val) >= 1e15 ? val / 1e9 : val;
      unixMs = Math.round((cocoaSec + COCOA_OFFSET_SEC) * 1000);
    } else {
      throw new Error('Enter Cocoa seconds since 2001-01-01 (e.g., 788918400) or ISO-8601 UTC.');
    }
    if (!Number.isFinite(unixMs) || Math.abs(unixMs) > 8.64e15) throw new Error('Timestamp out of Date range.');
    const cocoaSec = norm0(Number((unixMs / 1000 - COCOA_OFFSET_SEC).toFixed(3)));
    return { cocoaSeconds: cocoaSec, cocoaNanos: (BigInt(unixMs - COCOA_OFFSET_SEC * 1000) * 1000000n).toString(), isoUtc: new Date(unixMs).toISOString(), unixSeconds: Math.floor(unixMs / 1000) };
  }
  function run(input, mode = 'Convert') {
    const r = convertCocoaTime(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`Cocoa seconds: ${r.cocoaSeconds}`, `Cocoa nanos  : ${r.cocoaNanos}`, `ISO-8601 UTC : ${r.isoUtc}`, `Unix seconds : ${r.unixSeconds}`].join('\n');
  }
  return { MAX_INPUT_BYTES, COCOA_OFFSET_SEC, convertCocoaTime, run, panelConfig: {
    sample: '788918400', modes: ['Convert', 'JSON'], code: true,
    placeholder: 'Cocoa seconds (788918400) or ISO-8601 UTC (2026-01-01T00:00:00Z)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

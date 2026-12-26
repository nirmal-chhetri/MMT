(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["gps-week-seconds"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const GPS_EPOCH_UNIX = 315964800; // 1980-01-06T00:00:00Z
  const SEC_PER_WEEK = 604800;
  const DEFAULT_LEAP_SEC = 18; // GPS - UTC since 2017-01-01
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
  function convertGpsTime(input, leapSec = DEFAULT_LEAP_SEC) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
      const ms = parseIsoDateTime(s);
      const gpsSec = ms / 1000 - GPS_EPOCH_UNIX + leapSec;
      if (gpsSec < 0) throw new Error('Date is before GPS epoch (1980-01-06T00:00:00Z).');
      const week = Math.floor(gpsSec / SEC_PER_WEEK);
      const tow = Number((gpsSec - week * SEC_PER_WEEK).toFixed(3));
      return { gpsWeek: week, rollover10Bit: week % 1024, rolloverEpoch: Math.floor(week / 1024), towSeconds: tow, gpsTotalSeconds: Number(gpsSec.toFixed(3)), leapSecondsApplied: leapSec, isoUtc: new Date(ms).toISOString() };
    }
    const parts = s.split(/[,\s]+/).filter(Boolean);
    if (parts.length < 2 || parts.length > 3) throw new Error('Enter ISO-8601 UTC or "gpsWeek, towSeconds[, leapSec]" (e.g., 2400, 123456).');
    const week = Number(parts[0]), tow = Number(parts[1]), ls = parts[2] !== undefined ? Number(parts[2]) : leapSec;
    if (!Number.isInteger(week) || week < 0 || week > 10000) throw new Error('GPS week must be an integer 0–10,000.');
    if (!Number.isFinite(tow) || tow < 0 || tow >= SEC_PER_WEEK) throw new Error('TOW must be in [0, 604800) seconds.');
    if (!Number.isInteger(ls) || ls < 0 || ls > 60) throw new Error('Leap seconds must be an integer 0–60.');
    const gpsSec = week * SEC_PER_WEEK + tow;
    const unixMs = Math.round((GPS_EPOCH_UNIX + gpsSec - ls) * 1000);
    return { gpsWeek: week, rollover10Bit: week % 1024, rolloverEpoch: Math.floor(week / 1024), towSeconds: tow, gpsTotalSeconds: gpsSec, leapSecondsApplied: ls, isoUtc: new Date(unixMs).toISOString() };
  }
  function run(input, mode = 'UTC ↔ GPS (+18s leap)') {
    const r = convertGpsTime(input, mode === 'Raw GPS (0s leap)' ? 0 : DEFAULT_LEAP_SEC);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `GPS Week    : ${r.gpsWeek} (10-bit: ${r.rollover10Bit}, rollover epoch #${r.rolloverEpoch})`,
      `TOW seconds : ${r.towSeconds} s`,
      `ISO-8601 UTC: ${r.isoUtc} (GPS−UTC = +${r.leapSecondsApplied}s)`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, GPS_EPOCH_UNIX, convertGpsTime, run, panelConfig: {
    sample: '2026-01-01T00:00:00Z', modes: ['UTC ↔ GPS (+18s leap)', 'Raw GPS (0s leap)', 'JSON'], code: true,
    placeholder: 'ISO-8601 UTC or "week, towSeconds" (e.g., 2399, 345618)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

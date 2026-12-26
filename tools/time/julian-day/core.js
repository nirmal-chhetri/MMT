(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["julian-day"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const MS_PER_DAY = 86400000;
  function utcMs(y, m0, d) { const dt = new Date(0); dt.setUTCFullYear(y, m0, d); return dt.getTime(); }
  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function daysInMonth(y, m1) { return new Date(utcMs(y, m1, 0)).getUTCDate(); }
  function fmtIso(ms) {
    const d = new Date(ms);
    return `${String(d.getUTCFullYear()).padStart(4,'0')}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
  }
  function parseIsoDate(s, label = 'Date') {
    const t = s.trim();
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
    if (!m) throw new Error(`${label} must use YYYY-MM-DD format.`);
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    const ms = utcMs(y, mo - 1, d), c = new Date(ms);
    if (c.getUTCFullYear() !== y || c.getUTCMonth() !== mo - 1 || c.getUTCDate() !== d) {
      throw new Error(`${label} ("${t}") is not a valid calendar date.`);
    }
    return { y, mo, d, ms, dow: c.getUTCDay() };
  }
  function gregorianToJd(y, mo, d, hh = 0, mm = 0, ss = 0) {
    const a = Math.floor((14 - mo) / 12);
    const yy = y + 4800 - a;
    const mm2 = mo + 12 * a - 3;
    const jdn = d + Math.floor((153 * mm2 + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
    const jd = jdn + (hh - 12) / 24 + mm / 1440 + ss / 86400;
    return { jdn, jd, mjd: jd - 2400000.5 };
  }
  function jdToGregorian(jd) {
    let z = Math.floor(jd + 0.5);
    let secOfDay = Math.round(((jd + 0.5) - z) * 86400);
    if (secOfDay >= 86400) { z += 1; secOfDay -= 86400; }
    const f = z + 1401 + Math.floor((Math.floor((4 * z + 274277) / 146097) * 3) / 4) - 38;
    const e = 4 * f + 3;
    const g = Math.floor((e % 1461) / 4);
    const h = 5 * g + 2;
    const day = Math.floor((h % 153) / 5) + 1;
    const month = ((Math.floor(h / 153) + 2) % 12) + 1;
    const year = Math.floor(e / 1461) - 4716 + Math.floor((14 - month) / 12);
    const hh = Math.floor(secOfDay / 3600), mm = Math.floor((secOfDay % 3600) / 60), ss = secOfDay % 60;
    const p2 = n => String(n).padStart(2, '0');
    return { year, month, day, isoUtc: `${String(year).padStart(4, '0')}-${p2(month)}-${p2(day)}T${p2(hh)}:${p2(mm)}:${p2(ss)}Z`, jdn: z };
  }
  function convertJulian(input, mode = 'Auto convert') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter a UTC date (2000-01-01T12:00:00Z) or numeric Julian Day (2451545.0).');
    if (mode === 'MJD to Date' || (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s) && !/^\d{4}-/.test(s))) {
      const num = Number(s);
      if (!Number.isFinite(num)) throw new Error('Invalid numeric Julian Day.');
      const jd = mode === 'MJD to Date' ? num + 2400000.5 : num;
      if (jd < 1721059.5 || jd > 5373484.5) throw new Error('Julian Day must fall within years 0000–9999 (1721059.5–5373484.5).');
      const g = jdToGregorian(jd);
      return { isoUtc: g.isoUtc, jdn: g.jdn, jd: Number(jd.toFixed(6)), mjd: Number((jd - 2400000.5).toFixed(6)), unixSeconds: Math.round((jd - 2440587.5) * 86400) };
    }
    const dm = /^(\d{4}-\d{2}-\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2}))?Z?)?$/i.exec(s);
    if (!dm) throw new Error('Date must use YYYY-MM-DD or YYYY-MM-DDTHH:MM:SSZ.');
    const d = parseIsoDate(dm[1], 'Date');
    const hh = dm[2] ? Number(dm[2]) : 0, mm = dm[3] ? Number(dm[3]) : 0, ss = dm[4] ? Number(dm[4]) : 0;
    if (hh > 23 || mm > 59 || ss > 59) throw new Error('Time must be between 00:00:00 and 23:59:59.');
    const r = gregorianToJd(d.y, d.mo, d.d, hh, mm, ss);
    const p2 = n => String(n).padStart(2, '0');
    return {
      isoUtc: `${dm[1]}T${p2(hh)}:${p2(mm)}:${p2(ss)}Z`,
      jdn: r.jdn,
      jd: Number(r.jd.toFixed(6)),
      mjd: Number(r.mjd.toFixed(6)),
      unixSeconds: Math.round((r.jd - 2440587.5) * 86400)
    };
  }
  function run(input, mode = 'Auto convert') {
    const r = convertJulian(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `UTC ISO-8601        : ${r.isoUtc}`,
      `Julian Day (JD)     : ${r.jd}`,
      `Julian Day Num (JDN): ${r.jdn}`,
      `Modified JD (MJD)   : ${r.mjd}`,
      `Unix epoch (sec)    : ${r.unixSeconds}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, gregorianToJd, jdToGregorian, convertJulian, run, panelConfig: {
    sample: '2000-01-01T12:00:00Z', modes: ['Auto convert', 'MJD to Date', 'JSON'], code: true,
    placeholder: 'e.g., 2000-01-01T12:00:00Z, 2451545.0, or MJD 51544.5…', limitText: 'Up to 256 bytes · proleptic Gregorian', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ntp-timestamp"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const NTP_OFFSET_SEC = 2208988800; // 1900-01-01 -> 1970-01-01
  const TWO32 = 4294967296;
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
  function convertNtp(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    let ntpSec, ntpFrac;
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
      const ms = parseIsoDateTime(s);
      const totalNtpSec = ms / 1000 + NTP_OFFSET_SEC;
      if (totalNtpSec < 0 || totalNtpSec >= TWO32) throw new Error('Date outside NTP Era 0 (1900-01-01 to 2036-02-07).');
      ntpSec = Math.floor(totalNtpSec);
      ntpFrac = Math.round((totalNtpSec - ntpSec) * TWO32) >>> 0;
    } else if (/^(?:0x)?([0-9a-f]{8})[.:]?([0-9a-f]{8})$/i.test(s)) {
      const m = /^(?:0x)?([0-9a-f]{8})[.:]?([0-9a-f]{8})$/i.exec(s);
      ntpSec = parseInt(m[1], 16) >>> 0;
      ntpFrac = parseInt(m[2], 16) >>> 0;
    } else if (/^\d+(?:\.\d+)?$/.test(s)) {
      const v = Number(s);
      if (v < 0 || v >= TWO32) throw new Error('NTP seconds must be in [0, 4294967295].');
      ntpSec = Math.floor(v);
      ntpFrac = Math.round((v - ntpSec) * TWO32) >>> 0;
    } else {
      throw new Error('Enter NTP decimal seconds, 16-hex 64-bit NTP timestamp, or ISO-8601 UTC.');
    }
    const unixMs = Math.round(((ntpSec - NTP_OFFSET_SEC) + ntpFrac / TWO32) * 1000);
    const hex64 = ntpSec.toString(16).padStart(8, '0') + '.' + ntpFrac.toString(16).padStart(8, '0');
    return { ntpSeconds: ntpSec, ntpFraction: ntpFrac, ntpHex: '0x' + hex64, isoUtc: new Date(unixMs).toISOString(), unixSeconds: Math.floor(unixMs / 1000) };
  }
  function run(input, mode = 'Convert') {
    const r = convertNtp(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`NTP 64-bit hex: ${r.ntpHex}`, `NTP seconds   : ${r.ntpSeconds} (frac ${r.ntpFraction}/2^32)`, `ISO-8601 UTC  : ${r.isoUtc}`, `Unix seconds  : ${r.unixSeconds}`].join('\n');
  }
  return { MAX_INPUT_BYTES, NTP_OFFSET_SEC, convertNtp, run, panelConfig: {
    sample: '2026-01-01T00:00:00Z', modes: ['Convert', 'JSON'], code: true,
    placeholder: 'ISO-8601 UTC, NTP seconds (3976214400), or 0xECFD6580.00000000…', limitText: 'Up to 256 bytes · RFC 5905 Era 0', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

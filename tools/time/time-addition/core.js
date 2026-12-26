(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["time-addition"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 16384;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  function parseDurationLine(line) {
    const t = line.trim();
    const sign = t.startsWith('-') ? -1 : 1;
    const body = t.replace(/^[+-]\s*/, '');
    const colon = /^(\d+):([0-5]?\d)(?::([0-5]?\d))?$/.exec(body);
    if (colon) {
      const a = Number(colon[1]), b = Number(colon[2]), c = colon[3] !== undefined ? Number(colon[3]) : null;
      const secs = c !== null ? (a * 3600 + b * 60 + c) : (a * 3600 + b * 60);
      return sign * secs;
    }
    const unitRe = /(\d+)\s*(h|hr|hrs|hours?|m|min|mins|minutes?|s|sec|secs|seconds?)\b/gi;
    let total = 0, matched = 0, rest = body;
    let m;
    while ((m = unitRe.exec(body)) !== null) {
      matched++;
      const v = Number(m[1]), u = m[2][0].toLowerCase();
      total += u === 'h' ? v * 3600 : u === 'm' ? v * 60 : v;
      rest = rest.replace(m[0], '');
    }
    if (!matched || rest.replace(/[\s,]+/g, '')) {
      throw new Error(`Invalid duration "${line}". Use HH:MM, HH:MM:SS, or 1h 30m 15s.`);
    }
    return sign * total;
  }
  function fmtHms(totalSec) {
    const neg = totalSec < 0, a = Math.abs(totalSec);
    const h = Math.floor(a / 3600), m = Math.floor((a % 3600) / 60), s = a % 60;
    return `${neg ? '-' : ''}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  function sumDurations(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 16,384 byte limit.');
    const lines = input.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter one or more durations (e.g., 01:30:00, -00:15:30, or 2h 10m).');
    let totalSeconds = 0;
    const entries = lines.map(ln => {
      const sec = norm0(parseDurationLine(ln));
      totalSeconds += sec;
      return { input: ln, seconds: sec, formatted: fmtHms(sec) };
    });
    totalSeconds = norm0(totalSeconds);
    return {
      count: entries.length,
      formatted: fmtHms(totalSeconds),
      totalSeconds,
      totalMinutes: norm0(Number((totalSeconds / 60).toFixed(4))),
      decimalHours: norm0(Number((totalSeconds / 3600).toFixed(6))),
      entries
    };
  }
  function run(input, mode = 'Summary') {
    const r = sumDurations(input);
    if (mode === 'Total HH:MM:SS') return r.formatted;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Total HH:MM:SS : ${r.formatted}`,
      `Decimal hours  : ${r.decimalHours} h`,
      `Total minutes  : ${r.totalMinutes} min`,
      `Total seconds  : ${r.totalSeconds} s`,
      `Entries summed : ${r.count}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, sumDurations, fmtHms, run, panelConfig: {
    sample: '01:45:30\n+02:20:45\n-00:30:15\n+45m', modes: ['Summary', 'Total HH:MM:SS', 'JSON'], code: true,
    placeholder: 'One duration per line: 01:30:00, -00:15:00, +2h 10m…', limitText: 'Up to 16,384 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

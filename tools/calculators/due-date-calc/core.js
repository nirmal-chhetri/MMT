(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["due-date-calc"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = (n, d = 6) => {
    const c = cz(n);
    if (c === 0) return '0';
    const a = Math.abs(c);
    if (a >= 1e12 || a < 1e-6) return Number(c.toPrecision(8)).toExponential();
    return String(cz(Number(c.toFixed(d))));
  };
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);
  function checkStr(input, emptyMsg) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error(emptyMsg);
    return t;
  }
  function parseNumToken(raw) {
    const s = raw
      .replace(/^[a-zA-Z0-9 _/()-]*[:=]\s*/, '')
      .replace(/^[$€£¥]/, '')
      .replace(/(?:%|years?|yrs?|months?|mo|days?|hrs?|hours?|mins?|secs?|km|cm|mm|ft|in|kg|lb|lbs|kw|hz|khz|mhz|ghz|deg|°|rad|oz|w|m|s|g)$/i, '')
      .replace(/,/g, '')
      .trim();
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) throw new Error('Invalid number: "' + raw + '".');
    const v = Number(s);
    if (!Number.isFinite(v)) throw new Error('Enter finite numbers.');
    return cz(v);
  }
  function parseNums(t, min, max, usage) {
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < min || parts.length > max) throw new Error(usage);
    return parts.map(parseNumToken);
  }

  function parseIsoDate(raw) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
    if (!m) throw new Error('Enter a valid calendar date in YYYY-MM-DD format (e.g., 2025-03-01).');
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
      throw new Error('Invalid calendar date: "' + raw + '".');
    }
    return dt.getTime();
  }
  function addDays(ms, days) {
    return new Date(ms + days * 86400000).toISOString().slice(0, 10);
  }
  function calculate(input, mode = 'From LMP Date (YYYY-MM-DD, cycleDays?)') {
    const t = checkStr(input, 'Enter date as "YYYY-MM-DD" (e.g., 2025-03-01).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 1 || parts.length > 2) throw new Error('Enter "YYYY-MM-DD" (optional 2nd: cycleDays).');
    const baseMs = parseIsoDate(parts[0]);
    const cycleDays = parts.length === 2 ? parseNumToken(parts[1]) : 28;
    if (!Number.isInteger(cycleDays) || cycleDays < 20 || cycleDays > 45) {
      throw new Error('Cycle length must be an integer between 20 and 45 days.');
    }
    let lmpMs, conceptionMs, dueMs;
    if (mode === 'From Conception Date (YYYY-MM-DD)') {
      conceptionMs = baseMs;
      lmpMs = conceptionMs - 14 * 86400000;
      dueMs = conceptionMs + 266 * 86400000;
    } else {
      lmpMs = baseMs;
      const offset = cycleDays - 28;
      conceptionMs = lmpMs + (14 + offset) * 86400000;
      dueMs = lmpMs + (280 + offset) * 86400000;
    }
    return {
      mode, cycleDays,
      lmpDate: addDays(lmpMs, 0),
      conceptionDate: addDays(conceptionMs, 0),
      trimester2Start: addDays(lmpMs, 91),
      trimester3Start: addDays(lmpMs, 189),
      dueDate: addDays(dueMs, 0)
    };
  }
  function format(input, mode = 'From LMP Date (YYYY-MM-DD, cycleDays?)') {
    const r = calculate(input, mode);
    return [
      'Estimated due    : ' + r.dueDate + ' (40 weeks)',
      'Est. conception  : ' + r.conceptionDate,
      '2nd trimester    : ' + r.trimester2Start + ' (week 13)',
      '3rd trimester    : ' + r.trimester3Start + ' (week 27)',
      'Reference LMP    : ' + r.lmpDate
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "2025-03-01",
      modes: ["From LMP Date (YYYY-MM-DD, cycleDays?)","From Conception Date (YYYY-MM-DD)"],
      code: true,
      placeholder: "Enter date as \"YYYY-MM-DD\" (optional 2nd: cycle length in days, default 28)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

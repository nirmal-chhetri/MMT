(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["running-split-calc"] = factory();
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

  function parseDurationSec(raw) {
    const p = raw.trim().split(':').map(Number);
    if (p.some(x => !Number.isFinite(x) || x < 0)) throw new Error('Invalid time format: "' + raw + '". Use mm:ss or hh:mm:ss.');
    if (p.length === 2) return p[0] * 60 + p[1];
    if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
    throw new Error('Use mm:ss or hh:mm:ss for duration.');
  }
  function fmtDur(sec) {
    const s = Math.round(sec), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    return (h > 0 ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(r).padStart(2, '0');
  }
  function calculate(input, mode = 'Distance (km) & Target Time') {
    const t = checkStr(input, 'Enter "distance, mm:ss" or "distance, hh:mm:ss" (e.g., 10, 45:00).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "distance, time".');
    const dist = parseNumToken(parts[0]), totalSec = parseDurationSec(parts[1]);
    if (dist <= 0 || totalSec <= 0) throw new Error('Distance and time must be > 0.');
    const km = mode.includes('miles') ? dist * 1.609344 : dist;
    const secPerKm = totalSec / km, secPerMile = secPerKm * 1.609344;
    return {
      mode, distKm: cz(km), totalSec, paceKm: fmtDur(secPerKm), paceMi: fmtDur(secPerMile),
      split5k: fmtDur(secPerKm * 5), split10k: fmtDur(secPerKm * 10),
      halfMarathon: fmtDur(secPerKm * 21.0975), marathon: fmtDur(secPerKm * 42.195)
    };
  }
  function format(input, mode = 'Distance (km) & Target Time') {
    const r = calculate(input, mode);
    return [
      'Even pace        : ' + r.paceKm + ' /km  (' + r.paceMi + ' /mi)',
      '5K / 10K equiv.  : ' + r.split5k + ' / ' + r.split10k,
      'Half marathon    : ' + r.halfMarathon,
      'Full marathon    : ' + r.marathon
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10, 45:00",
      modes: ["Distance (km) & Target Time","Distance (miles) & Target Time"],
      code: true,
      placeholder: "Enter \"distance, hh:mm:ss\" or \"distance, mm:ss\" (e.g., 10, 45:00)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['timezone-convert'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const MAX_DATE_MS = 8.64e15;
  const encoder = new TextEncoder();

  const MAJOR_ZONES = [
    ['UTC', 'UTC'],
    ['New York', 'America/New_York'],
    ['Chicago', 'America/Chicago'],
    ['Denver', 'America/Denver'],
    ['Los Angeles', 'America/Los_Angeles'],
    ['São Paulo', 'America/Sao_Paulo'],
    ['London', 'Europe/London'],
    ['Paris', 'Europe/Paris'],
    ['Berlin', 'Europe/Berlin'],
    ['Dubai', 'Asia/Dubai'],
    ['Mumbai / IST', 'Asia/Kolkata'],
    ['Singapore', 'Asia/Singapore'],
    ['Tokyo', 'Asia/Tokyo'],
    ['Sydney', 'Australia/Sydney'],
    ['Auckland', 'Pacific/Auckland']
  ];

  const ISO_RE = /^([+-]\d{6}|\d{4})-(\d{2})(?:-(\d{2}))?(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/i;

  function parseInstant(raw) {
    const s = raw.trim();
    if (!s || s.toLowerCase() === 'now') return Date.now();
    if (/^[+-]?\d+(?:\.\d+)?$/.test(s)) {
      const n = Number(s);
      if (!Number.isFinite(n)) throw new Error('Timestamp number is out of range.');
      const ms = Math.abs(n) >= 1e11 ? Math.round(n) : Math.round(n * 1000);
      if (Math.abs(ms) > MAX_DATE_MS) throw new Error('Timestamp is outside valid Date range.');
      return ms;
    }
    const m = ISO_RE.exec(s);
    if (!m) {
      throw new Error('Use an ISO 8601 date/time (e.g., 2026-06-15T12:00:00Z), Unix epoch, or "now".');
    }
    const y = Number(m[1]), mo = Number(m[2]), d = m[3] ? Number(m[3]) : 1;
    const check = new Date(0);
    check.setUTCFullYear(y, mo - 1, d);
    if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
      throw new Error(`"${s}" is not a valid calendar date.`);
    }
    const parsed = Date.parse(s);
    if (!Number.isFinite(parsed) || Math.abs(parsed) > MAX_DATE_MS) {
      throw new Error('Timestamp is outside valid Date range.');
    }
    return parsed;
  }

  function formatInZone(date, timeZone) {
    let fmt;
    try {
      fmt = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        weekday: 'short',
        hourCycle: 'h23',
        timeZoneName: 'shortOffset'
      });
    } catch {
      throw new Error(`Unknown IANA timezone "${timeZone}" (e.g., America/New_York or Asia/Tokyo).`);
    }
    const parts = Object.fromEntries(fmt.formatToParts(date).map(p => [p.type, p.value]));
    return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second} (${parts.weekday}, ${parts.timeZoneName})`;
  }

  function convertTimezones(input, customZones) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 1,024 byte limit.');
    }
    let dateExpr = input.trim();
    let zones = customZones;

    const arrow = dateExpr.split(/\s*->\s*/);
    if (arrow.length === 2 && arrow[1].trim()) {
      dateExpr = arrow[0];
      zones = arrow[1].split(',').map(z => z.trim()).filter(Boolean).map(z => [z, z]);
    }
    const ms = parseInstant(dateExpr);
    const date = new Date(ms);
    const list = zones && zones.length ? zones : MAJOR_ZONES;

    const conversions = list.map(([label, tz]) => ({
      label,
      timeZone: tz,
      formatted: formatInZone(date, tz)
    }));

    return {
      isoUtc: date.toISOString(),
      epochSeconds: Math.floor(ms / 1000) || 0,
      conversions
    };
  }

  function formatTimezones(input, mode = 'World Clocks') {
    const res = convertTimezones(input);
    if (mode === 'JSON') return JSON.stringify(res, null, 2);
    const lines = [`Source (UTC): ${res.isoUtc}`, ''];
    for (const c of res.conversions) {
      lines.push(`${c.label.padEnd(16)}: ${c.formatted}`);
    }
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    MAJOR_ZONES,
    convertTimezones,
    formatTimezones,
    panelConfig: {
      sample: '2026-06-15T12:00:00Z',
      modes: ['World Clocks', 'JSON'],
      code: true,
      placeholder: 'ISO timestamp (2026-06-15T12:00:00Z), epoch, or "… -> Asia/Tokyo"…',
      limitText: 'Up to 1,024 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatTimezones
    }
  };
}));

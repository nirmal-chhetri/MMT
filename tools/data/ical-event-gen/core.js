(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ical-event-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 65536;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 65,536 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const esc = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  function toIcsUtc(val, label) {
    const dt = new Date(val);
    if (Number.isNaN(dt.getTime())) throw new Error('Invalid ' + label + ' date/time: "' + val + '". Use ISO format like 2026-12-24T15:00:00Z.');
    const p = n => String(n).padStart(2, '0');
    return dt.getUTCFullYear() + p(dt.getUTCMonth() + 1) + p(dt.getUTCDate()) + 'T' + p(dt.getUTCHours()) + p(dt.getUTCMinutes()) + p(dt.getUTCSeconds()) + 'Z';
  }
  function fnvHex(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(16).padStart(8, '0');
  }
  function run(input) {
    assertInput(input);
    const kv = Object.create(null);
    for (const l of input.replace(/\r\n?/g, '\n').split('\n')) {
      const idx = l.indexOf(':');
      if (idx === -1) continue;
      const k = l.slice(0, idx).trim().toLowerCase(), v = l.slice(idx + 1).trim();
      if (k && v && !['__proto__','constructor','prototype'].includes(k)) kv[k] = v;
    }
    if (!kv.summary || !kv.start) throw new Error('Provide at least "summary:" and "start:" lines.');
    const startDt = new Date(kv.start);
    const startStr = toIcsUtc(kv.start, 'start');
    const endStr = kv.end ? toIcsUtc(kv.end, 'end') : toIcsUtc(new Date(startDt.getTime() + 3600000).toISOString(), 'end');
    const uid = 'mmt-' + fnvHex(kv.summary + '|' + startStr) + '@example.invalid';
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//MMT//Offline Calendar Generator//EN',
      'BEGIN:VEVENT',
      'UID:' + uid,
      'DTSTAMP:' + startStr,
      'DTSTART:' + startStr,
      'DTEND:' + endStr,
      'SUMMARY:' + esc(kv.summary)
    ];
    if (kv.location) lines.push('LOCATION:' + esc(kv.location));
    if (kv.description) lines.push('DESCRIPTION:' + esc(kv.description));
    lines.push('END:VEVENT', 'END:VCALENDAR');
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "summary: MMT Wave 5 Review\nstart: 2026-12-24T15:00:00Z\nend: 2026-12-24T16:00:00Z\nlocation: Local Room A\ndescription: Verify 600 offline microtools.",
      modes: ["iCalendar (.ics) VEVENT"],
      code: true,
      placeholder: "Enter summary, start, end (ISO UTC), location, description…",
      limitText: 'Up to 65,536 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

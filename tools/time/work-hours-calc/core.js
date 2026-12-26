(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["work-hours-calc"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 16384;
  const enc = new TextEncoder();
  function toMins(hhmm) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
    if (!m) throw new Error(`Invalid time "${hhmm}". Use HH:MM (00:00–23:59).`);
    const h = Number(m[1]), mn = Number(m[2]);
    if (h > 23 || mn > 59) throw new Error(`Time "${hhmm}" out of range (00:00–23:59).`);
    return h * 60 + mn;
  }
  function parseBreak(s) {
    if (!s) return 0;
    const t = s.trim().toLowerCase();
    const hm = /^(\d+):(\d{2})$/.exec(t);
    if (hm) return Number(hm[1]) * 60 + Number(hm[2]);
    const mm = /^(\d+(?:\.\d+)?)\s*(m|min|mins|h|hr|hrs)?$/.exec(t);
    if (!mm) throw new Error(`Invalid break duration "${s}". Use 30m, 0.5h, or 00:30.`);
    const v = Number(mm[1]);
    return Math.round((mm[2] && mm[2].startsWith('h')) ? v * 60 : v);
  }
  const fmtHm = mins => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  function calcWorkHours(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 16,384 byte limit.');
    const lines = input.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter shifts like "09:00 - 17:30, 30m" (one per line).');
    const shifts = [];
    let totalNet = 0, totalBreak = 0;
    for (let i = 0; i < lines.length; i++) {
      let body = lines[i], label = `Shift ${i + 1}`;
      const lbl = /^([^:0-9][^:]{0,20}):\s*(.+)$/.exec(body);
      if (lbl) { label = lbl[1].trim(); body = lbl[2].trim(); }
      const [rangePart, breakPart] = body.split(',').map(s => s.trim());
      const rm = /^(\d{1,2}:\d{2})\s*(?:-|to|–)\s*(\d{1,2}:\d{2})$/i.exec(rangePart || '');
      if (!rm) throw new Error(`Line ${i + 1}: Use "HH:MM - HH:MM[, break]" (e.g., 09:00 - 17:30, 30m).`);
      const start = toMins(rm[1]), end = toMins(rm[2]);
      const overnight = end < start;
      const gross = overnight ? (1440 - start + end) : (end - start);
      const brk = parseBreak(breakPart);
      if (brk > gross) throw new Error(`Line ${i + 1}: Break (${brk}m) exceeds shift duration (${gross}m).`);
      const net = gross - brk;
      totalNet += net; totalBreak += brk;
      shifts.push({ label, start: rm[1], end: rm[2], overnight, grossMinutes: gross, breakMinutes: brk, netMinutes: net, netFormatted: fmtHm(net), decimalHours: Number((net / 60).toFixed(4)) });
    }
    return {
      shifts,
      totalBreakMinutes: totalBreak,
      totalNetMinutes: totalNet,
      totalFormatted: fmtHm(totalNet),
      totalDecimalHours: Number((totalNet / 60).toFixed(4))
    };
  }
  function run(input, mode = 'Timesheet') {
    const r = calcWorkHours(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      ...r.shifts.map(s => `${s.label.padEnd(8)} ${s.start}–${s.end}${s.overnight ? ' (+1d)' : '      '}  break ${String(s.breakMinutes).padStart(3)}m  →  ${s.netFormatted} (${s.decimalHours}h)`),
      '',
      `Total net work: ${r.totalFormatted} (${r.totalDecimalHours} decimal hours · ${r.totalBreakMinutes}m breaks)`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, calcWorkHours, run, panelConfig: {
    sample: 'Mon: 09:00 - 17:30, 30m\nTue: 08:45 - 17:15, 30m\nNight: 22:00 - 06:00, 45m',
    modes: ['Timesheet', 'JSON'], code: true,
    placeholder: 'e.g., Mon: 09:00 - 17:30, 30m (supports overnight shifts)…', limitText: 'Up to 16,384 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

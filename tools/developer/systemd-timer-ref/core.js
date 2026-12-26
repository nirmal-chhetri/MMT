(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["systemd-timer-ref"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const TIMERS = [
    ['minutely','*-*-* *:*:00','Every minute'],
    ['hourly','*-*-* *:00:00','Start of every hour'],
    ['daily','*-*-* 00:00:00','Every day at 00:00'],
    ['weekly','Mon *-*-* 00:00:00','Mondays at 00:00'],
    ['monthly','*-*-01 00:00:00','1st of each month'],
    ['quarterly','*-01,04,07,10-01 00:00:00','Start of each quarter'],
    ['yearly','*-01-01 00:00:00','Jan 1st 00:00'],
    ['*:0/5','Every 5 minutes','Minutes 00, 05, 10, ...'],
    ['*:0/15','Every 15 minutes','Quarter-hourly'],
    ['Mon..Fri *-*-* 09:00:00','Weekdays at 09:00','Business-day schedule'],
    ['Sat,Sun *-*-* 03:30:00','Weekends at 03:30','Weekend maintenance'],
    ['*-*-* 02:00:00 UTC','Daily at 02:00 UTC','Explicit timezone suffix'],
    ['*-*~01 23:00:00','Last day of month 23:00','Tilde counts from month end']
  ].map(([expr, expanded, note]) => ({ expr, expanded, note }));
  function lookupTimer(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 512 byte limit.');
    const q = query.trim().toLowerCase();
    if (!q) return TIMERS;
    const hits = TIMERS.filter(t => `${t.expr} ${t.expanded} ${t.note}`.toLowerCase().includes(q));
    if (!hits.length) throw new Error(`No systemd timer preset matches "${query.trim()}".`);
    return hits;
  }
  function run(input, mode = 'Search') {
    const rows = mode === 'All presets' ? TIMERS : lookupTimer(input);
    if (mode === 'Unit snippet') {
      const cal = rows[0].expr;
      return `[Unit]\nDescription=Scheduled task\n\n[Timer]\nOnCalendar=${cal}\nPersistent=true\nRandomizedDelaySec=60\n\n[Install]\nWantedBy=timers.target`;
    }
    return ['ONCALENDAR                  EQUIVALENT / MEANING         NOTE', ...rows.map(r => `${r.expr.padEnd(26)}  ${r.expanded.padEnd(27)}  ${r.note}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, TIMERS, lookupTimer, run, panelConfig: {
    sample: 'weekday', modes: ['Search', 'Unit snippet', 'All presets'], code: true,
    placeholder: 'Search OnCalendar (daily, weekday, 5 minutes, last day)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["crontab-presets"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const PRESETS = [
    ['* * * * *','Every minute','Runs every 60 seconds'],
    ['*/5 * * * *','Every 5 minutes','Health checks & polling'],
    ['*/15 * * * *','Every 15 minutes','Quarter-hourly sync'],
    ['0 * * * *','Every hour (@hourly)','Top of every hour'],
    ['0 */6 * * *','Every 6 hours','Four times daily (00, 06, 12, 18)'],
    ['0 0 * * *','Daily at midnight (@daily)','00:00 every day'],
    ['0 2 * * *','Daily at 02:00','Off-peak backups'],
    ['0 9 * * 1-5','Weekdays at 09:00','Mon–Fri business hours'],
    ['30 17 * * 1-5','Weekdays at 17:30','End-of-day digest'],
    ['0 0 * * 0','Weekly Sunday 00:00 (@weekly)','Once per week'],
    ['0 3 * * 1','Mondays at 03:00','Weekly maintenance'],
    ['0 0 1 * *','1st of month 00:00 (@monthly)','Monthly billing/reports'],
    ['0 0 1 1 *','Jan 1st 00:00 (@yearly)','Annual rollover'],
    ['0 0 1 */3 *','Quarterly (Jan/Apr/Jul/Oct 1)','Quarterly audit'],
    ['@reboot','Once at system startup','Startup task (Vixie/cronie)']
  ].map(([expr, label, note]) => ({ expr, label, note }));
  function lookupCrontab(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 512 byte limit.');
    const q = query.trim().toLowerCase();
    if (!q) return PRESETS;
    const hits = PRESETS.filter(p => `${p.expr} ${p.label} ${p.note}`.toLowerCase().includes(q));
    if (!hits.length) throw new Error(`No crontab preset matches "${query.trim()}".`);
    return hits;
  }
  function run(input, mode = 'Search') {
    const rows = mode === 'All presets' ? PRESETS : lookupCrontab(input);
    if (mode === 'JSON') return JSON.stringify(rows, null, 2);
    return ['EXPRESSION         SCHEDULE                        NOTE', ...rows.map(r => `${r.expr.padEnd(17)}  ${r.label.padEnd(30)}  ${r.note}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, PRESETS, lookupCrontab, run, panelConfig: {
    sample: 'weekday', modes: ['Search', 'All presets', 'JSON'], code: true,
    placeholder: 'Search schedule (daily, weekday, 5 minutes, monthly, reboot)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

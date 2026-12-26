(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["leap-year-check"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const MAX_SPAN = 2000;
  const enc = new TextEncoder();
  const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  function explainRule(y) {
    if (y % 400 === 0) return 'Divisible by 400 → Leap year (366 days).';
    if (y % 100 === 0) return 'Divisible by 100 but not 400 → Common year (365 days).';
    if (y % 4 === 0) return 'Divisible by 4 and not 100 → Leap year (366 days).';
    return 'Not divisible by 4 → Common year (365 days).';
  }
  function checkLeapYear(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    const rm = /^(\d{1,4})\s*(?:-|to|\.{2})\s*(\d{1,4})$/i.exec(s);
    if (rm) {
      const start = Number(rm[1]), end = Number(rm[2]);
      if (start < 1 || end > 9999 || start > end) throw new Error('Range must be ascending years within 1–9999.');
      if (end - start > MAX_SPAN) throw new Error(`Range span cannot exceed ${MAX_SPAN} years.`);
      const leapYears = [];
      for (let y = start; y <= end; y++) if (isLeap(y)) leapYears.push(y);
      return { kind: 'range', start, end, count: leapYears.length, leapYears };
    }
    if (!/^\d{1,4}$/.test(s)) throw new Error('Enter a year (1–9999) or range (e.g., 1990-2030).');
    const year = Number(s);
    if (year < 1 || year > 9999) throw new Error('Year must be between 1 and 9999.');
    let prev = year - 1; while (prev >= 1 && !isLeap(prev)) prev--;
    let next = year + 1; while (next <= 9999 && !isLeap(next)) next++;
    const leap = isLeap(year);
    return { kind: 'single', year, isLeap: leap, days: leap ? 366 : 365, rule: explainRule(year), previousLeap: prev >= 1 ? prev : null, nextLeap: next <= 9999 ? next : null };
  }
  function run(input, mode = 'Check') {
    const r = checkLeapYear(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (r.kind === 'range') {
      return [`Leap years in ${r.start}–${r.end} (${r.count} found):`, r.leapYears.length ? r.leapYears.join(', ') : '(none)'].join('\n');
    }
    return [
      `Year     : ${r.year}`,
      `Leap year: ${r.isLeap ? 'Yes (366 days)' : 'No (365 days)'}`,
      `Rule     : ${r.rule}`,
      `Neighbors: previous ${r.previousLeap ?? '—'} · next ${r.nextLeap ?? '—'}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, MAX_SPAN, isLeap, checkLeapYear, run, panelConfig: {
    sample: '2024', modes: ['Check', 'JSON'], code: true,
    placeholder: 'Single year (2024, 1900, 2000) or range (1990-2030)…', limitText: 'Years 1–9999 · max 2,000-year range', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

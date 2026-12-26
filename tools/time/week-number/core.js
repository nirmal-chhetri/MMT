(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['week-number'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const MS_PER_DAY = 86400000;
  const WEEKDAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const encoder = new TextEncoder();

  function utcMs(year, monthIndex0, day) {
    const d = new Date(0);
    d.setUTCFullYear(year, monthIndex0, day);
    return d.getTime();
  }

  function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function isoWeeksInYear(year) {
    const jan1Dow = new Date(utcMs(year, 0, 1)).getUTCDay();
    return (jan1Dow === 4 || (isLeapYear(year) && jan1Dow === 3)) ? 53 : 52;
  }

  function inspectIsoWeek(input) {
    if (typeof input !== 'string') throw new TypeError('Date input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 256 byte limit.');
    }
    const trimmed = input.trim();
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (!m) throw new Error('Enter a calendar date in YYYY-MM-DD format (e.g., 2026-01-15).');
    const year = Number(m[1]), month = Number(m[2]), day = Number(m[3]);
    const ms = utcMs(year, month - 1, day);
    const d = new Date(ms);
    if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
      throw new Error(`"${trimmed}" is not a valid calendar date.`);
    }

    const isoWeekday = d.getUTCDay() === 0 ? 7 : d.getUTCDay(); // 1=Mon..7=Sun
    // ISO-8601 Thursday of the same week determines the ISO week-numbering year.
    const thursdayMs = ms + (4 - isoWeekday) * MS_PER_DAY;
    const thursday = new Date(thursdayMs);
    const isoYear = thursday.getUTCFullYear();
    const isoYearStartMs = utcMs(isoYear, 0, 1);
    const isoWeek = Math.floor(Math.round((thursdayMs - isoYearStartMs) / MS_PER_DAY) / 7) + 1;

    const yearStartMs = utcMs(year, 0, 1);
    const dayOfYear = Math.round((ms - yearStartMs) / MS_PER_DAY) + 1;
    const leapYear = isLeapYear(year);
    const daysInYear = leapYear ? 366 : 365;
    const quarter = Math.ceil(month / 3);
    const isoWeekString = `${String(isoYear).padStart(4, '0')}-W${String(isoWeek).padStart(2, '0')}-${isoWeekday}`;

    return {
      date: trimmed,
      isoYear,
      isoWeek,
      isoWeekday,
      isoWeekString,
      weeksInIsoYear: isoWeeksInYear(isoYear),
      weekdayName: WEEKDAYS[isoWeekday],
      dayOfYear,
      daysRemaining: daysInYear - dayOfYear,
      daysInYear,
      quarter: 'Q' + quarter,
      leapYear
    };
  }

  function formatIsoWeek(input, mode = 'Summary') {
    const r = inspectIsoWeek(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Date          : ${r.date} (${r.weekdayName})`,
      `ISO-8601 week : ${r.isoWeekString}`,
      `Week number   : Week ${r.isoWeek} of ${r.weeksInIsoYear} (ISO year ${r.isoYear})`,
      `Day of year   : ${r.dayOfYear} / ${r.daysInYear} (${r.daysRemaining} remaining)`,
      `Quarter       : ${r.quarter}`,
      `Leap year     : ${r.leapYear ? 'Yes' : 'No'}`
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    isLeapYear,
    isoWeeksInYear,
    inspectIsoWeek,
    formatIsoWeek,
    panelConfig: {
      sample: '2026-12-31',
      modes: ['Summary', 'JSON'],
      code: true,
      placeholder: 'Enter YYYY-MM-DD (e.g., 2026-12-31)…',
      limitText: 'Up to 256 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatIsoWeek
    }
  };
}));

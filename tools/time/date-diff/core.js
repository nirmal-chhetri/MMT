(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['date-diff'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const MS_PER_DAY = 86400000;
  const encoder = new TextEncoder();

  function utcMs(year, monthIndex0, day) {
    const d = new Date(0);
    d.setUTCFullYear(year, monthIndex0, day);
    return d.getTime();
  }

  function parseIsoDate(input, label = 'Date') {
    if (typeof input !== 'string') throw new TypeError(`${label} must be a string.`);
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error(`${label} exceeds the 1,024 byte limit.`);
    }
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim());
    if (!match) {
      throw new Error(`${label} must use YYYY-MM-DD format.`);
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12) {
      throw new Error(`${label} has an invalid month.`);
    }
    const ms = utcMs(year, month - 1, day);
    const check = new Date(ms);
    if (
      check.getUTCFullYear() !== year ||
      check.getUTCMonth() !== month - 1 ||
      check.getUTCDate() !== day
    ) {
      throw new Error(`${label} (${input.trim()}) is not a valid calendar date.`);
    }
    return { year, month, day, ms };
  }

  function daysInUtcMonth(year, monthIndex0) {
    return new Date(utcMs(year, monthIndex0 + 1, 0)).getUTCDate();
  }

  function formatCalendar(years, months, days) {
    const parts = [];
    if (years) parts.push(`${years} ${years === 1 ? 'year' : 'years'}`);
    if (months) parts.push(`${months} ${months === 1 ? 'month' : 'months'}`);
    if (days || parts.length === 0) parts.push(`${days} ${days === 1 ? 'day' : 'days'}`);
    return parts.join(', ');
  }

  function dateDiff(startStr, endStr) {
    const a = parseIsoDate(startStr, 'Start date');
    const b = parseIsoDate(endStr, 'End date');

    const direction = a.ms === b.ms ? 0 : (a.ms < b.ms ? 1 : -1);
    const earlier = direction >= 0 ? a : b;
    const later = direction >= 0 ? b : a;

    let years = later.year - earlier.year;
    let months = later.month - earlier.month;
    let days = later.day - earlier.day;

    let borrowYear = later.year;
    let borrowMonth = later.month;
    while (days < 0) {
      months -= 1;
      borrowMonth -= 1;
      if (borrowMonth === 0) {
        borrowMonth = 12;
        borrowYear -= 1;
      }
      days += daysInUtcMonth(borrowYear, borrowMonth - 1);
    }
    while (months < 0) {
      years -= 1;
      months += 12;
    }

    const totalDays = Math.round((later.ms - earlier.ms) / MS_PER_DAY);
    const totalWeeks = Math.floor(totalDays / 7);
    const remDays = totalDays % 7;

    return {
      direction,
      years,
      months,
      days,
      totalDays,
      totalHours: totalDays * 24,
      totalWeeksText: `${totalWeeks} ${totalWeeks === 1 ? 'week' : 'weeks'}, ${remDays} ${remDays === 1 ? 'day' : 'days'}`,
      calendarText: (direction < 0 ? '-' : '') + formatCalendar(years, months, days)
    };
  }

  return {
    MAX_INPUT_BYTES,
    parseIsoDate,
    dateDiff
  };
}));

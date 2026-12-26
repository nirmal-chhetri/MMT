(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['age'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const MS_PER_DAY = 86400000;
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const encoder = new TextEncoder();

  function utcMs(year, monthIndex0, day) {
    const d = new Date(0);
    d.setUTCFullYear(year, monthIndex0, day);
    return d.getTime();
  }

  function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function daysInUtcMonth(year, monthIndex0) {
    return new Date(utcMs(year, monthIndex0 + 1, 0)).getUTCDate();
  }

  function formatIso(year, month, day) {
    return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  function parseIsoDate(input, label = 'Date') {
    if (typeof input !== 'string') throw new TypeError(`${label} must be a string.`);
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error(`${label} exceeds the 1,024 byte limit.`);
    }
    const trimmed = input.trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (!match) throw new Error(`${label} must use YYYY-MM-DD format.`);
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12) throw new Error(`${label} has an invalid month.`);
    const ms = utcMs(year, month - 1, day);
    const check = new Date(ms);
    if (
      check.getUTCFullYear() !== year ||
      check.getUTCMonth() !== month - 1 ||
      check.getUTCDate() !== day
    ) {
      throw new Error(`${label} (${trimmed}) is not a valid calendar date.`);
    }
    return { year, month, day, ms, weekday: WEEKDAYS[check.getUTCDay()] };
  }

  function birthdayInYear(dobMonth, dobDay, year) {
    if (dobMonth === 2 && dobDay === 29 && !isLeapYear(year)) {
      return { year, month: 3, day: 1, ms: utcMs(year, 2, 1), observed: true };
    }
    return { year, month: dobMonth, day: dobDay, ms: utcMs(year, dobMonth - 1, dobDay), observed: false };
  }

  function formatAge(years, months, days) {
    const parts = [];
    if (years) parts.push(`${years} ${years === 1 ? 'year' : 'years'}`);
    if (months) parts.push(`${months} ${months === 1 ? 'month' : 'months'}`);
    if (days || parts.length === 0) parts.push(`${days} ${days === 1 ? 'day' : 'days'}`);
    return parts.join(', ');
  }

  function calculateAge(dobStr, asOfStr) {
    const dob = parseIsoDate(dobStr, 'Date of birth');
    const asOf = parseIsoDate(asOfStr, 'Target date');

    if (dob.ms > asOf.ms) {
      throw new Error('Date of birth must be on or before the target date.');
    }

    let years = asOf.year - dob.year;
    let months = asOf.month - dob.month;
    let days = asOf.day - dob.day;

    let borrowYear = asOf.year;
    let borrowMonth = asOf.month;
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

    const totalDays = Math.round((asOf.ms - dob.ms) / MS_PER_DAY);
    const totalWeeks = Math.floor(totalDays / 7);
    const remDays = totalDays % 7;
    const totalMonths = years * 12 + months;

    let next = birthdayInYear(dob.month, dob.day, asOf.year);
    if (next.ms < asOf.ms) {
      next = birthdayInYear(dob.month, dob.day, asOf.year + 1);
    }
    const daysUntilBirthday = Math.round((next.ms - asOf.ms) / MS_PER_DAY);
    const nextBirthdayDate = formatIso(next.year, next.month, next.day);
    const nextBirthdayText = daysUntilBirthday === 0
      ? (next.observed ? `Today! (${nextBirthdayDate}, Feb 29 observed)` : 'Today!')
      : `${daysUntilBirthday} ${daysUntilBirthday === 1 ? 'day' : 'days'} (${nextBirthdayDate}${next.observed ? ', Feb 29 observed' : ''})`;

    return {
      years,
      months,
      days,
      ageText: formatAge(years, months, days),
      totalDays,
      totalWeeks,
      remDays,
      totalWeeksText: `${totalWeeks.toLocaleString()} ${totalWeeks === 1 ? 'week' : 'weeks'}, ${remDays} ${remDays === 1 ? 'day' : 'days'}`,
      totalMonths,
      bornWeekday: dob.weekday,
      daysUntilBirthday,
      nextBirthdayDate,
      nextBirthdayObserved: next.observed,
      nextBirthdayText
    };
  }

  return {
    MAX_INPUT_BYTES,
    isLeapYear,
    parseIsoDate,
    calculateAge
  };
}));

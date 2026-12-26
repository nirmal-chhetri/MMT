(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['business-days'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const MAX_OFFSET_DAYS = 100000;
  const MS_PER_DAY = 86400000;
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const encoder = new TextEncoder();

  function utcMs(year, monthIndex0, day) {
    const d = new Date(0);
    d.setUTCFullYear(year, monthIndex0, day);
    return d.getTime();
  }

  function formatIsoFromMs(ms) {
    const d = new Date(ms);
    return `${String(d.getUTCFullYear()).padStart(4, '0')}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  }

  function parseIsoDate(input, label = 'Date') {
    if (typeof input !== 'string') throw new TypeError(`${label} must be a string.`);
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error(`${label} exceeds the 1,024 byte limit.`);
    }
    const s = input.trim();
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) throw new Error(`${label} must use YYYY-MM-DD format.`);
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    const ms = utcMs(y, mo - 1, d);
    const chk = new Date(ms);
    if (chk.getUTCFullYear() !== y || chk.getUTCMonth() !== mo - 1 || chk.getUTCDate() !== d) {
      throw new Error(`${label} (${s}) is not a valid calendar date.`);
    }
    return { year: y, month: mo, day: d, ms, dow: chk.getUTCDay() };
  }

  // O(1) weekday count for inclusive [startMs, endMs] where startMs <= endMs.
  function countWeekdaysInclusive(startMs, endMs) {
    const totalDays = Math.round((endMs - startMs) / MS_PER_DAY) + 1;
    const fullWeeks = Math.floor(totalDays / 7);
    const rem = totalDays % 7;
    const startDow = new Date(startMs).getUTCDay();
    let extra = 0;
    for (let i = 0; i < rem; i++) {
      const dow = (startDow + i) % 7;
      if (dow !== 0 && dow !== 6) extra++;
    }
    return fullWeeks * 5 + extra;
  }

  function countBusinessDays(startStr, endStr) {
    const a = parseIsoDate(startStr, 'Start date');
    const b = parseIsoDate(endStr, 'End date');
    const reversed = a.ms > b.ms;
    const lo = reversed ? b : a;
    const hi = reversed ? a : b;

    const totalCalendarDays = Math.round((hi.ms - lo.ms) / MS_PER_DAY);
    const inclusiveWeekdays = countWeekdaysInclusive(lo.ms, hi.ms);
    const startIsWeekday = lo.dow !== 0 && lo.dow !== 6;
    const businessDays = totalCalendarDays === 0 ? 0 : inclusiveWeekdays - (startIsWeekday ? 1 : 0);
    const inclusiveTotal = totalCalendarDays + 1;
    const weekendDays = inclusiveTotal - inclusiveWeekdays;

    return {
      startDate: formatIsoFromMs(a.ms),
      endDate: formatIsoFromMs(b.ms),
      reversed,
      businessDays: reversed ? -businessDays : businessDays,
      inclusiveWeekdays,
      weekendDays,
      totalCalendarDays
    };
  }

  function addBusinessDays(startStr, offset) {
    const start = parseIsoDate(startStr, 'Start date');
    const n = typeof offset === 'string' ? Number(offset.trim()) : Number(offset);
    if (!Number.isInteger(n) || Math.abs(n) > MAX_OFFSET_DAYS) {
      throw new Error(`Business day offset must be an integer between -${MAX_OFFSET_DAYS.toLocaleString()} and ${MAX_OFFSET_DAYS.toLocaleString()}.`);
    }

    let curMs = start.ms;
    const step = n >= 0 ? 1 : -1;
    let remaining = Math.abs(n);

    // Jump full 5-business-day weeks in O(1)
    if (remaining >= 5) {
      const weeks = Math.floor(remaining / 5);
      // Normalize weekend start first when stepping so full-week jump stays exact
      while (new Date(curMs).getUTCDay() === 0 || new Date(curMs).getUTCDay() === 6) {
        curMs += step * MS_PER_DAY;
      }
      if (start.dow === 0 || start.dow === 6) {
        // Moved onto the first weekday, which counts as 1 business day
        remaining -= 1;
        const w2 = Math.floor(remaining / 5);
        curMs += step * w2 * 7 * MS_PER_DAY;
        remaining -= w2 * 5;
      } else {
        curMs += step * weeks * 7 * MS_PER_DAY;
        remaining -= weeks * 5;
      }
    }

    while (remaining > 0) {
      curMs += step * MS_PER_DAY;
      const dow = new Date(curMs).getUTCDay();
      if (dow !== 0 && dow !== 6) remaining--;
    }

    const resDate = formatIsoFromMs(curMs);
    const weekday = WEEKDAYS[new Date(curMs).getUTCDay()];
    const calendarDays = Math.round((curMs - start.ms) / MS_PER_DAY);
    return {
      startDate: formatIsoFromMs(start.ms),
      offsetBusinessDays: n === 0 ? 0 : n,
      resultDate: resDate,
      weekday,
      calendarDays: calendarDays === 0 ? 0 : calendarDays
    };
  }

  function runBusinessDays(input, mode = 'Count between dates') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 1,024 byte limit.');
    }
    const raw = input.trim();
    if (!raw) throw new Error('Enter "YYYY-MM-DD, YYYY-MM-DD" or "YYYY-MM-DD, +10".');
    const parts = raw.split(/\s+to\s+|[\r\n,]+/i).map(s => s.trim()).filter(Boolean);
    if (parts.length !== 2) {
      throw new Error('Provide two values separated by a comma or newline (e.g., 2026-01-01, 2026-01-31 or 2026-01-01, +10).');
    }

    if (mode === 'Add / subtract days' || /^[+-]?\d+$/.test(parts[1])) {
      const r = addBusinessDays(parts[0], parts[1]);
      return [
        `Start date    : ${r.startDate}`,
        `Business days : ${r.offsetBusinessDays >= 0 ? '+' : ''}${r.offsetBusinessDays}`,
        `Result date   : ${r.resultDate} (${r.weekday})`,
        `Calendar delta: ${r.calendarDays >= 0 ? '+' : ''}${r.calendarDays} days`
      ].join('\n');
    }

    const r = countBusinessDays(parts[0], parts[1]);
    return [
      `Start date        : ${r.startDate}`,
      `End date          : ${r.endDate}`,
      `Business days     : ${r.businessDays.toLocaleString()} (excluding start)`,
      `Inclusive weekdays: ${r.inclusiveWeekdays.toLocaleString()}`,
      `Weekend days      : ${r.weekendDays.toLocaleString()}`,
      `Calendar span     : ${r.totalCalendarDays.toLocaleString()} days`
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    MAX_OFFSET_DAYS,
    countBusinessDays,
    addBusinessDays,
    runBusinessDays,
    panelConfig: {
      sample: '2026-01-01, 2026-01-31',
      modes: ['Count between dates', 'Add / subtract days'],
      code: true,
      placeholder: 'Enter "YYYY-MM-DD, YYYY-MM-DD" or "YYYY-MM-DD, +10"…',
      limitText: 'Up to 1,024 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: runBusinessDays
    }
  };
}));

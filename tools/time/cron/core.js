(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['cron'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const MAX_YEARS = 8;
  const encoder = new TextEncoder();

  const MACROS = {
    '@yearly': '0 0 1 1 *',
    '@annually': '0 0 1 1 *',
    '@monthly': '0 0 1 * *',
    '@weekly': '0 0 * * 0',
    '@daily': '0 0 * * *',
    '@midnight': '0 0 * * *',
    '@hourly': '0 * * * *'
  };

  const MONTH_NAMES = {
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
    jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12
  };
  const DOW_NAMES = {
    sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6
  };
  const DOW_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTH_LABELS = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function parseValue(token, min, max, names, isDow) {
    const lower = token.toLowerCase();
    if (names && Object.prototype.hasOwnProperty.call(names, lower)) {
      return names[lower];
    }
    if (!/^\d+$/.test(token)) {
      throw new Error(`Invalid cron token "${token}".`);
    }
    let val = Number(token);
    if (isDow && val === 7) val = 0;
    if (val < min || val > max) {
      throw new Error(`Cron value "${token}" must be between ${min} and ${max}.`);
    }
    return val;
  }

  function parseField(raw, spec) {
    const { min, max, names, isDow, label } = spec;
    const trimmed = raw.trim();
    if (!trimmed) throw new Error(`Missing cron ${label} field.`);
    const wildcard = trimmed === '*' || trimmed === '*/1';
    const stepMax = isDow ? 6 : max;
    const values = new Set();

    for (const part of trimmed.split(',')) {
      if (!part) throw new Error(`Empty list item in ${label} field.`);
      const slashParts = part.split('/');
      if (slashParts.length > 2) {
        throw new Error(`Invalid step syntax "${part}" in ${label} field.`);
      }
      const rangePart = slashParts[0];
      const step = slashParts[1] !== undefined ? Number(slashParts[1]) : 1;
      if (!Number.isInteger(step) || step <= 0 || (slashParts[1] !== undefined && !/^\d+$/.test(slashParts[1]))) {
        throw new Error(`Invalid step "${slashParts[1]}" in ${label} field.`);
      }

      if (rangePart === '*') {
        for (let v = min; v <= stepMax; v += step) {
          values.add(v);
        }
      } else if (rangePart.includes('-')) {
        const bounds = rangePart.split('-');
        if (bounds.length !== 2 || !bounds[0] || !bounds[1]) {
          throw new Error(`Invalid range "${rangePart}" in ${label} field.`);
        }
        let start = parseValue(bounds[0], min, max, names, false);
        let end = parseValue(bounds[1], min, max, names, false);
        if (isDow) {
          if (start === 7 && end === 7) {
            start = 0;
            end = 0;
          } else if (start === 7 && end < 7) {
            start = 0;
          } else if (end === 0 && start > 0) {
            end = 7;
          }
        }
        if (start > end) {
          throw new Error(`Range start exceeds end in "${rangePart}" (${label}).`);
        }
        for (let v = start; v <= end; v += step) {
          values.add(isDow && v === 7 ? 0 : v);
        }
      } else {
        if (slashParts.length === 2) {
          const start = parseValue(rangePart, min, max, names, isDow);
          for (let v = start; v <= stepMax; v += step) {
            values.add(v);
          }
        } else {
          values.add(parseValue(rangePart, min, max, names, isDow));
        }
      }
    }

    const sorted = [...values].sort((a, b) => a - b);
    return { raw: trimmed, wildcard, values, sorted };
  }

  function parseCron(expr) {
    if (typeof expr !== 'string') throw new TypeError('Cron expression must be a string.');
    if (encoder.encode(expr).length > MAX_INPUT_BYTES) {
      throw new Error('Cron expression exceeds the 1,024 byte limit.');
    }
    let trimmed = expr.trim();
    if (!trimmed) throw new Error('Enter a 5-field cron expression (e.g., */15 * * * *).');
    if (Object.prototype.hasOwnProperty.call(MACROS, trimmed.toLowerCase())) {
      trimmed = MACROS[trimmed.toLowerCase()];
    }

    const fields = trimmed.split(/\s+/);
    if (fields.length !== 5) {
      throw new Error('Cron expression must have exactly 5 fields: minute hour day-of-month month day-of-week.');
    }

    const minute = parseField(fields[0], { min: 0, max: 59, label: 'minute' });
    const hour = parseField(fields[1], { min: 0, max: 23, label: 'hour' });
    const dom = parseField(fields[2], { min: 1, max: 31, label: 'day-of-month' });
    const month = parseField(fields[3], { min: 1, max: 12, names: MONTH_NAMES, label: 'month' });
    const dow = parseField(fields[4], { min: 0, max: 7, names: DOW_NAMES, isDow: true, label: 'day-of-week' });

    return { normalized: fields.join(' '), minute, hour, dom, month, dow };
  }

  function dayMatches(parsed, year, month1, day) {
    const dowVal = new Date(Date.UTC(year, month1 - 1, day)).getUTCDay();
    const domOk = parsed.dom.values.has(day);
    const dowOk = parsed.dow.values.has(dowVal);
    if (parsed.dom.wildcard && parsed.dow.wildcard) return true;
    if (!parsed.dom.wildcard && parsed.dow.wildcard) return domOk;
    if (parsed.dom.wildcard && !parsed.dow.wildcard) return dowOk;
    return domOk || dowOk;
  }

  function nextCronRuns(expr, fromDate = new Date(), count = 5) {
    const parsed = parseCron(expr);
    const startMs = fromDate instanceof Date ? fromDate.getTime() : Number(fromDate);
    if (!Number.isFinite(startMs)) throw new Error('Invalid reference date.');
    if (!Number.isInteger(count) || count < 1 || count > 20) {
      throw new Error('Run count must be an integer between 1 and 20.');
    }

    // Start at the next whole UTC minute.
    let cursor = new Date(Math.floor(startMs / 60000) * 60000 + 60000);
    const horizonMs = startMs + MAX_YEARS * 366 * 86400000;
    const runs = [];

    while (runs.length < count && cursor.getTime() <= horizonMs) {
      const y = cursor.getUTCFullYear();
      const m = cursor.getUTCMonth() + 1;
      if (!parsed.month.values.has(m)) {
        cursor = new Date(Date.UTC(y, m, 1, 0, 0, 0));
        continue;
      }

      const d = cursor.getUTCDate();
      if (!dayMatches(parsed, y, m, d)) {
        cursor = new Date(Date.UTC(y, m - 1, d + 1, 0, 0, 0));
        continue;
      }

      const h = cursor.getUTCHours();
      if (!parsed.hour.values.has(h)) {
        cursor = new Date(Date.UTC(y, m - 1, d, h + 1, 0, 0));
        continue;
      }

      const min = cursor.getUTCMinutes();
      if (!parsed.minute.values.has(min)) {
        cursor = new Date(Date.UTC(y, m - 1, d, h, min + 1, 0));
        continue;
      }

      runs.push(cursor.toISOString());
      cursor = new Date(cursor.getTime() + 60000);
    }

    if (runs.length === 0) {
      throw new Error('Could not find matching UTC run times within the 8-year search horizon (check impossible dates like Feb 31).');
    }

    return runs;
  }

  function describeList(field, formatter) {
    if (field.wildcard) return null;
    const items = field.sorted.map(formatter || (v => String(v)));
    return items.join(', ');
  }

  function explainCron(expr) {
    const parsed = parseCron(expr);
    const parts = [];

    if (parsed.minute.wildcard && parsed.hour.wildcard) {
      parts.push('Every minute');
    } else if (!parsed.minute.wildcard && parsed.hour.wildcard) {
      parts.push(`At minute ${describeList(parsed.minute)} past every hour`);
    } else if (parsed.minute.wildcard && !parsed.hour.wildcard) {
      parts.push(`Every minute during hour ${describeList(parsed.hour)} UTC`);
    } else {
      const times = [];
      for (const h of parsed.hour.sorted.slice(0, 6)) {
        for (const m of parsed.minute.sorted.slice(0, 6)) {
          times.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
        }
      }
      const totalTimes = parsed.hour.sorted.length * parsed.minute.sorted.length;
      const suffix = totalTimes > times.length ? ` (+${totalTimes - times.length} more)` : '';
      parts.push(`At ${times.join(', ')}${suffix} UTC`);
    }

    if (!parsed.dom.wildcard && !parsed.dow.wildcard) {
      parts.push(`on day ${describeList(parsed.dom)} of the month or on ${describeList(parsed.dow, d => DOW_LABELS[d])}`);
    } else if (!parsed.dom.wildcard) {
      parts.push(`on day ${describeList(parsed.dom)} of the month`);
    } else if (!parsed.dow.wildcard) {
      parts.push(`on ${describeList(parsed.dow, d => DOW_LABELS[d])}`);
    }

    if (!parsed.month.wildcard) {
      parts.push(`in ${describeList(parsed.month, m => MONTH_LABELS[m])}`);
    }

    return {
      normalized: parsed.normalized,
      summary: parts.join(' '),
      fields: {
        Minute: parsed.minute.raw,
        Hour: parsed.hour.raw,
        'Day of month': parsed.dom.raw,
        Month: parsed.month.raw,
        'Day of week': parsed.dow.raw
      }
    };
  }

  return {
    MAX_INPUT_BYTES,
    MAX_YEARS,
    parseCron,
    nextCronRuns,
    explainCron
  };
}));

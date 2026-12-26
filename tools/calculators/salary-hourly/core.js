(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['salary-hourly'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_HOURS = 40;
  const DEFAULT_WEEKS = 52;
  const encoder = new TextEncoder();

  function cleanZero(n) {
    return Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n;
  }

  function fmtMoney(n) {
    return cleanZero(Number(cleanZero(n).toFixed(2))).toFixed(2);
  }

  function parseNumber(raw, label) {
    const s = raw.trim()
      .replace(/^[$€£¥]/, '')
      .replace(/\s*(?:hrs?\/wk|hours?\/week|hrs?|hours?|h|weeks?|wks?|w)$/i, '')
      .replace(/,/g, '');
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/.test(s)) {
      throw new Error(`Enter a valid number for ${label}.`);
    }
    const val = Number(s);
    if (!Number.isFinite(val)) throw new Error(`${label} must be a finite number.`);
    return cleanZero(val);
  }

  function convertSalary(input, mode = 'Annual to All') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter an amount with optional hours/week (e.g., 80000 or 80000, 37.5).');

    const parts = trimmed.split(/[\n,;@]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 1 || parts.length > 3) {
      throw new Error('Enter "amount" or "amount, hoursPerWeek" (optional 3rd value: weeksPerYear).');
    }

    const keyed = Object.create(null);
    let hasKeys = false;
    for (const part of parts) {
      const kv = /^([a-zA-Z]+)\s*[:=]\s*(.+)$/.exec(part);
      if (kv) {
        hasKeys = true;
        keyed[kv[1].toLowerCase()] = kv[2].trim();
      }
    }

    let amount;
    let hoursPerWeek = DEFAULT_HOURS;
    let weeksPerYear = DEFAULT_WEEKS;

    if (hasKeys) {
      const amtRaw = keyed.amount ?? keyed.salary ?? keyed.wage ?? keyed.rate ?? keyed.pay;
      if (amtRaw === undefined) throw new Error('Include "amount" (e.g., amount=80000, hours=40).');
      amount = parseNumber(amtRaw, 'amount');
      if (keyed.hours !== undefined || keyed.hoursperweek !== undefined) {
        hoursPerWeek = parseNumber(keyed.hours ?? keyed.hoursperweek, 'hours per week');
      }
      if (keyed.weeks !== undefined || keyed.weeksperyear !== undefined) {
        weeksPerYear = parseNumber(keyed.weeks ?? keyed.weeksperyear, 'weeks per year');
      }
    } else {
      amount = parseNumber(parts[0], 'amount');
      if (parts.length >= 2) hoursPerWeek = parseNumber(parts[1], 'hours per week');
      if (parts.length === 3) weeksPerYear = parseNumber(parts[2], 'weeks per year');
    }

    if (amount < 0) throw new Error('Compensation amount cannot be negative.');
    if (hoursPerWeek <= 0 || hoursPerWeek > 168) {
      throw new Error('Hours per week must be greater than 0 and at most 168.');
    }
    if (weeksPerYear <= 0 || weeksPerYear > 52) {
      throw new Error('Weeks per year must be greater than 0 and at most 52.');
    }

    const annualHours = hoursPerWeek * weeksPerYear;
    const biweeklyPeriods = weeksPerYear / 2;
    const workDaysPerYear = 5 * weeksPerYear;

    let annual;
    if (mode === 'Hourly to All') annual = amount * annualHours;
    else if (mode === 'Monthly to All') annual = amount * 12;
    else if (mode === 'Biweekly to All') annual = amount * biweeklyPeriods;
    else if (mode === 'Weekly to All') annual = amount * weeksPerYear;
    else if (mode === 'Daily to All') annual = amount * workDaysPerYear;
    else annual = amount;

    if (!Number.isFinite(annual)) throw new Error('Amount is too large to convert.');

    const cleanAnnual = cleanZero(annual);
    return {
      mode,
      hoursPerWeek,
      weeksPerYear,
      annualHours,
      annual: cleanAnnual,
      monthly: cleanZero(cleanAnnual / 12),
      biweekly: cleanZero(cleanAnnual / biweeklyPeriods),
      weekly: cleanZero(cleanAnnual / weeksPerYear),
      daily: cleanZero(cleanAnnual / workDaysPerYear),
      hourly: cleanZero(cleanAnnual / annualHours)
    };
  }

  function formatSalary(input, mode = 'Annual to All') {
    const r = convertSalary(input, mode);
    const rows = [
      ['Annual', fmtMoney(r.annual)],
      ['Monthly (÷12)', fmtMoney(r.monthly)],
      [`Biweekly (÷${r.weeksPerYear / 2})`, fmtMoney(r.biweekly)],
      [`Weekly (÷${r.weeksPerYear})`, fmtMoney(r.weekly)],
      [`Daily (÷${5 * r.weeksPerYear})`, fmtMoney(r.daily)],
      ['Hourly', fmtMoney(r.hourly)],
      ['Schedule', `${r.hoursPerWeek} hrs/wk × ${r.weeksPerYear} wks (${r.annualHours} hrs/yr)`]
    ];
    return rows.map(([k, v]) => `${k.padEnd(18)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    DEFAULT_HOURS,
    DEFAULT_WEEKS,
    convertSalary,
    formatSalary,
    panelConfig: {
      sample: '80000, 40',
      modes: ['Annual to All', 'Hourly to All', 'Monthly to All', 'Biweekly to All', 'Weekly to All', 'Daily to All'],
      code: true,
      placeholder: 'Enter amount with optional hours/week (e.g., 80000, 40 or 45 @ 37.5)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatSalary
    }
  };
}));

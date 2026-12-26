(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["age-on-planets"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const JULIAN_YEAR_DAYS = 365.25;
  const enc = new TextEncoder();
  const MS_PER_DAY = 86400000;
  function utcMs(y, m0, d) { const dt = new Date(0); dt.setUTCFullYear(y, m0, d); return dt.getTime(); }
  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function daysInMonth(y, m1) { return new Date(utcMs(y, m1, 0)).getUTCDate(); }
  function fmtIso(ms) {
    const d = new Date(ms);
    return `${String(d.getUTCFullYear()).padStart(4,'0')}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
  }
  function parseIsoDate(s, label = 'Date') {
    const t = s.trim();
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
    if (!m) throw new Error(`${label} must use YYYY-MM-DD format.`);
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    const ms = utcMs(y, mo - 1, d), c = new Date(ms);
    if (c.getUTCFullYear() !== y || c.getUTCMonth() !== mo - 1 || c.getUTCDate() !== d) {
      throw new Error(`${label} ("${t}") is not a valid calendar date.`);
    }
    return { y, mo, d, ms, dow: c.getUTCDay() };
  }
  const PLANETS = [
    ['Mercury', 0.2408467], ['Venus', 0.61519726], ['Earth', 1], ['Mars', 1.8808158],
    ['Jupiter', 11.862615], ['Saturn', 29.447498], ['Uranus', 84.016846], ['Neptune', 164.79132]
  ];
  const norm0 = n => (n === 0 ? 0 : n);
  function computePlanetaryAge(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter Earth age in years (e.g., 30) or "DOB, reference" (e.g., 1996-05-15, 2026-05-15).');
    let earthDays;
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
      const parts = s.split(/,|\r?\n/).map(x => x.trim()).filter(Boolean);
      const dob = parseIsoDate(parts[0], 'Birth date');
      const now = new Date();
      const ref = parts[1] ? parseIsoDate(parts[1], 'Reference date') : parseIsoDate(fmtIso(utcMs(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())), 'Reference date');
      earthDays = Math.round((ref.ms - dob.ms) / MS_PER_DAY);
      if (earthDays < 0) throw new Error('Birth date cannot be after the reference date.');
    } else if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) {
      const yrs = Number(s);
      if (!Number.isFinite(yrs) || yrs < 0 || yrs > 1000) throw new Error('Earth age must be between 0 and 1,000 years.');
      earthDays = yrs * JULIAN_YEAR_DAYS;
    } else {
      throw new Error('Enter a non-negative age in years or YYYY-MM-DD birth date.');
    }
    const earthYears = norm0(earthDays / JULIAN_YEAR_DAYS);
    const planets = PLANETS.map(([name, period]) => {
      const age = norm0(earthYears / period);
      const nextInt = Math.floor(age) + 1;
      const daysToNext = Math.round((nextInt * period - earthYears) * JULIAN_YEAR_DAYS);
      return { planet: name, orbitalPeriodEarthYears: period, ageYears: norm0(Number(age.toFixed(2))), earthDaysUntilNextBirthday: daysToNext };
    });
    return { earthYears: norm0(Number(earthYears.toFixed(4))), earthDays: Math.round(earthDays), planets };
  }
  function run(input, mode = 'Table') {
    const r = computePlanetaryAge(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Earth age: ${r.earthYears} Julian years (${r.earthDays.toLocaleString()} Earth days)`,
      '',
      'PLANET    ORBIT (YR)   AGE (YR)   NEXT BIRTHDAY (EARTH DAYS)',
      ...r.planets.map(p => `${p.planet.padEnd(8)}  ${String(p.orbitalPeriodEarthYears).padStart(10)}  ${p.ageYears.toFixed(2).padStart(9)}  ${String(p.earthDaysUntilNextBirthday).padStart(12)} d`)
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, PLANETS, computePlanetaryAge, run, panelConfig: {
    sample: '30', modes: ['Table', 'JSON'], code: true,
    placeholder: 'Earth age in years (30) or DOB, ref (1996-05-15, 2026-05-15)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

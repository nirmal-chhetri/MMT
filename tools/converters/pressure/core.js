(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['pressure'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const PA_PER_KPA = 1000;
  const PA_PER_BAR = 100000;
  const PA_PER_PSI = (0.45359237 * 9.80665) / (0.0254 * 0.0254);
  const PA_PER_ATM = 101325;
  const PA_PER_MMHG = 101325 / 760;
  const encoder = new TextEncoder();

  const FACTORS = Object.assign(Object.create(null), {
    pa: 1,
    kpa: PA_PER_KPA,
    bar: PA_PER_BAR,
    psi: PA_PER_PSI,
    atm: PA_PER_ATM,
    mmhg: PA_PER_MMHG
  });

  const ALIASES = Object.assign(Object.create(null), {
    pa: 'pa', pascal: 'pa', pascals: 'pa',
    kpa: 'kpa', kilopascal: 'kpa', kilopascals: 'kpa',
    bar: 'bar', bars: 'bar',
    psi: 'psi',
    atm: 'atm', atmosphere: 'atm', atmospheres: 'atm',
    mmhg: 'mmhg', torr: 'mmhg'
  });

  const MODE_UNIT = Object.assign(Object.create(null), {
    'Pascals (Pa)': 'pa',
    'Kilopascals (kPa)': 'kpa',
    Bar: 'bar',
    PSI: 'psi',
    'Atmospheres (atm)': 'atm',
    'mmHg (Torr)': 'mmhg'
  });

  function cleanZero(n) {
    return n === 0 ? 0 : n;
  }

  function fmt(n, digits = 6) {
    const c = cleanZero(n);
    if (c === 0) return '0';
    if (Math.abs(c) >= 1e12 || (Math.abs(c) > 0 && Math.abs(c) < 1e-6)) {
      return Number(c.toPrecision(8)).toExponential();
    }
    return String(cleanZero(Number(c.toFixed(digits))));
  }

  function convertPressure(input, mode = 'Auto (bar default)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a pressure (e.g., 1 atm, 32 psi, 101.325 kPa, or 760 mmHg).');
    const s = trimmed.toLowerCase().replace(/,/g, '');

    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z]*)$/.exec(s);
    if (!m) {
      throw new Error('Enter a valid pressure with optional unit: Pa, kPa, bar, psi, atm, or mmHg.');
    }
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    if (val < 0) throw new Error('Absolute pressure cannot be negative.');

    const suffix = m[2];
    let unit;
    if (suffix) {
      unit = ALIASES[suffix];
      if (!unit) throw new Error(`Unknown pressure unit "${suffix}". Use Pa, kPa, bar, psi, atm, or mmHg.`);
    } else {
      unit = MODE_UNIT[mode] || 'bar';
    }

    const pa = cleanZero(val * FACTORS[unit]);
    if (!Number.isFinite(pa)) throw new Error('Value is too large to convert.');

    return {
      fromUnit: unit,
      pa,
      kpa: cleanZero(pa / PA_PER_KPA),
      bar: cleanZero(pa / PA_PER_BAR),
      psi: cleanZero(pa / PA_PER_PSI),
      atm: cleanZero(pa / PA_PER_ATM),
      mmhg: cleanZero(pa / PA_PER_MMHG)
    };
  }

  function formatPressure(input, mode = 'Auto (bar default)') {
    const r = convertPressure(input, mode);
    const rows = [
      ['Pascals (Pa)', `${fmt(r.pa, 4)} Pa`],
      ['Kilopascals (kPa)', `${fmt(r.kpa, 6)} kPa`],
      ['Bar', `${fmt(r.bar, 6)} bar`],
      ['PSI', `${fmt(r.psi, 6)} psi`],
      ['Atmospheres (atm)', `${fmt(r.atm, 6)} atm`],
      ['mmHg (Torr)', `${fmt(r.mmhg, 4)} mmHg`]
    ];
    return rows.map(([k, v]) => `${k.padEnd(19)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    FACTORS,
    convertPressure,
    formatPressure,
    panelConfig: {
      sample: '1 atm',
      modes: ['Auto (bar default)', 'Pascals (Pa)', 'Kilopascals (kPa)', 'Bar', 'PSI', 'Atmospheres (atm)', 'mmHg (Torr)'],
      code: true,
      placeholder: 'Enter pressure (e.g., 1 atm, 32 psi, 101.325 kPa, or 760 mmHg)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatPressure
    }
  };
}));

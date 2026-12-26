(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['energy'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const J_PER_CAL = 4.184;
  const J_PER_KCAL = 4184;
  const J_PER_WH = 3600;
  const J_PER_KWH = 3600000;
  const J_PER_BTU = 1055.05585262;
  const J_PER_EV = 1.602176634e-19;
  const encoder = new TextEncoder();

  const FACTORS = Object.assign(Object.create(null), {
    J: 1,
    kJ: 1000,
    cal: J_PER_CAL,
    kcal: J_PER_KCAL,
    Wh: J_PER_WH,
    kWh: J_PER_KWH,
    BTU: J_PER_BTU,
    eV: J_PER_EV
  });

  const ALIASES = Object.assign(Object.create(null), {
    j: 'J', joule: 'J', joules: 'J',
    kj: 'kJ', kilojoule: 'kJ', kilojoules: 'kJ',
    cal: 'cal', calorie: 'cal', calories: 'cal',
    kcal: 'kcal', kilocalorie: 'kcal', kilocalories: 'kcal',
    wh: 'Wh', 'watt-hour': 'Wh',
    kwh: 'kWh', 'kilowatt-hour': 'kWh',
    btu: 'BTU',
    ev: 'eV', electronvolt: 'eV', electronvolts: 'eV'
  });

  const MODE_UNIT = Object.assign(Object.create(null), {
    'Joules (J)': 'J',
    'Kilojoules (kJ)': 'kJ',
    'Calories (cal)': 'cal',
    'Kilocalories (kcal)': 'kcal',
    'Watt-hours (Wh)': 'Wh',
    'Kilowatt-hours (kWh)': 'kWh',
    BTU: 'BTU',
    'Electronvolts (eV)': 'eV'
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

  function convertEnergy(input, mode = 'Auto (J default)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter an energy value (e.g., 1 kWh, 500 kcal, 1000 J, or 1 eV).');
    const s = trimmed.replace(/,/g, '');

    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z-]*)$/.exec(s);
    if (!m) {
      throw new Error('Enter a valid energy with optional unit: J, kJ, cal, kcal, Wh, kWh, BTU, or eV.');
    }
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');

    const suffix = m[2].toLowerCase();
    let unit;
    if (suffix) {
      unit = ALIASES[suffix];
      if (!unit) throw new Error(`Unknown energy unit "${m[2]}". Use J, kJ, cal, kcal, Wh, kWh, BTU, or eV.`);
    } else {
      unit = MODE_UNIT[mode] || 'J';
    }

    const J = cleanZero(val * FACTORS[unit]);
    const eV = cleanZero(J / J_PER_EV);
    if (!Number.isFinite(J) || !Number.isFinite(eV)) {
      throw new Error('Value is too large to convert.');
    }

    return {
      fromUnit: unit,
      J,
      kJ: cleanZero(J / 1000),
      cal: cleanZero(J / J_PER_CAL),
      kcal: cleanZero(J / J_PER_KCAL),
      Wh: cleanZero(J / J_PER_WH),
      kWh: cleanZero(J / J_PER_KWH),
      BTU: cleanZero(J / J_PER_BTU),
      eV
    };
  }

  function formatEnergy(input, mode = 'Auto (J default)') {
    const r = convertEnergy(input, mode);
    const rows = [
      ['Joules (J)', `${fmt(r.J, 6)} J`],
      ['Kilojoules (kJ)', `${fmt(r.kJ, 6)} kJ`],
      ['Calories (cal)', `${fmt(r.cal, 6)} cal`],
      ['Kilocalories (kcal)', `${fmt(r.kcal, 6)} kcal`],
      ['Watt-hours (Wh)', `${fmt(r.Wh, 6)} Wh`],
      ['Kilowatt-hours', `${fmt(r.kWh, 6)} kWh`],
      ['BTU (IT)', `${fmt(r.BTU, 6)} BTU`],
      ['Electronvolts (eV)', `${fmt(r.eV, 6)} eV`]
    ];
    return rows.map(([k, v]) => `${k.padEnd(20)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    FACTORS,
    convertEnergy,
    formatEnergy,
    panelConfig: {
      sample: '1 kWh',
      modes: [
        'Auto (J default)',
        'Joules (J)',
        'Kilojoules (kJ)',
        'Calories (cal)',
        'Kilocalories (kcal)',
        'Watt-hours (Wh)',
        'Kilowatt-hours (kWh)',
        'BTU',
        'Electronvolts (eV)'
      ],
      code: true,
      placeholder: 'Enter energy (e.g., 1 kWh, 500 kcal, 1000 J, or 1 eV)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatEnergy
    }
  };
}));

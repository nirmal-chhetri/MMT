(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['area'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const SQM_PER_SQFT = 0.09290304;
  const SQM_PER_SQYD = 0.83612736;
  const SQM_PER_ACRE = 4046.8564224;
  const SQM_PER_HA = 10000;
  const SQM_PER_SQKM = 1000000;
  const SQM_PER_SQMI = 2589988.110336;
  const encoder = new TextEncoder();

  const FACTORS = Object.assign(Object.create(null), {
    m2: 1,
    ft2: SQM_PER_SQFT,
    yd2: SQM_PER_SQYD,
    acre: SQM_PER_ACRE,
    ha: SQM_PER_HA,
    km2: SQM_PER_SQKM,
    mi2: SQM_PER_SQMI
  });

  const ALIASES = Object.assign(Object.create(null), {
    m2: 'm2', 'm²': 'm2', sqm: 'm2', 'sq m': 'm2',
    ft2: 'ft2', 'ft²': 'ft2', sqft: 'ft2', 'sq ft': 'ft2',
    yd2: 'yd2', 'yd²': 'yd2', sqyd: 'yd2', 'sq yd': 'yd2',
    ac: 'acre', acre: 'acre', acres: 'acre',
    ha: 'ha', hectare: 'ha', hectares: 'ha',
    km2: 'km2', 'km²': 'km2', sqkm: 'km2', 'sq km': 'km2',
    mi2: 'mi2', 'mi²': 'mi2', sqmi: 'mi2', 'sq mi': 'mi2'
  });

  const MODE_UNIT = Object.assign(Object.create(null), {
    'Square meters (m²)': 'm2',
    'Square feet (ft²)': 'ft2',
    'Square yards (yd²)': 'yd2',
    Acres: 'acre',
    'Hectares (ha)': 'ha',
    'Square kilometers (km²)': 'km2',
    'Square miles (mi²)': 'mi2'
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

  function convertArea(input, mode = 'Auto (m² default)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter an area (e.g., 100 m2, 2000 sqft, 5 acres, or 2 ha).');
    const s = trimmed.toLowerCase().replace(/,/g, '').replace(/\s+/g, ' ');

    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z0-9² ]*)$/.exec(s);
    if (!m) {
      throw new Error('Enter a valid area with optional unit: m2, ft2, yd2, acres, ha, km2, or mi2.');
    }
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    if (val < 0) throw new Error('Area cannot be negative.');

    const suffix = m[2].trim();
    let unit;
    if (suffix) {
      unit = ALIASES[suffix];
      if (!unit) throw new Error(`Unknown area unit "${suffix}". Use m2, ft2, yd2, acres, ha, km2, or mi2.`);
    } else {
      unit = MODE_UNIT[mode] || 'm2';
    }

    const m2 = cleanZero(val * FACTORS[unit]);
    if (!Number.isFinite(m2)) throw new Error('Value is too large to convert.');

    return {
      fromUnit: unit,
      m2,
      ft2: cleanZero(m2 / SQM_PER_SQFT),
      yd2: cleanZero(m2 / SQM_PER_SQYD),
      acres: cleanZero(m2 / SQM_PER_ACRE),
      ha: cleanZero(m2 / SQM_PER_HA),
      km2: cleanZero(m2 / SQM_PER_SQKM),
      mi2: cleanZero(m2 / SQM_PER_SQMI)
    };
  }

  function formatArea(input, mode = 'Auto (m² default)') {
    const r = convertArea(input, mode);
    const rows = [
      ['Square meters', `${fmt(r.m2, 6)} m²`],
      ['Square feet', `${fmt(r.ft2, 6)} ft²`],
      ['Square yards', `${fmt(r.yd2, 6)} yd²`],
      ['Acres', `${fmt(r.acres, 6)} acres`],
      ['Hectares', `${fmt(r.ha, 6)} ha`],
      ['Square kilometers', `${fmt(r.km2, 6)} km²`],
      ['Square miles', `${fmt(r.mi2, 6)} mi²`]
    ];
    return rows.map(([k, v]) => `${k.padEnd(19)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    FACTORS,
    convertArea,
    formatArea,
    panelConfig: {
      sample: '100 m2',
      modes: [
        'Auto (m² default)',
        'Square meters (m²)',
        'Square feet (ft²)',
        'Square yards (yd²)',
        'Acres',
        'Hectares (ha)',
        'Square kilometers (km²)',
        'Square miles (mi²)'
      ],
      code: true,
      placeholder: 'Enter area (e.g., 100 m2, 2000 ft2, 5 acres, or 1 ha)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatArea
    }
  };
}));

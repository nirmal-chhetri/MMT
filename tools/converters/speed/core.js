(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['speed'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const MPS_PER_KMH = 1000 / 3600;
  const MPS_PER_MPH = 1609.344 / 3600;
  const MPS_PER_KNOT = 1852 / 3600;
  const MPS_PER_FPS = 0.3048;
  const MPS_PER_MACH = 340.29; // ISA sea level (15 °C, dry air)
  const encoder = new TextEncoder();

  const FACTORS = Object.assign(Object.create(null), {
    kmh: MPS_PER_KMH,
    mph: MPS_PER_MPH,
    mps: 1,
    knots: MPS_PER_KNOT,
    fps: MPS_PER_FPS,
    mach: MPS_PER_MACH
  });

  const ALIASES = Object.assign(Object.create(null), {
    'km/h': 'kmh', kmh: 'kmh', kph: 'kmh',
    mph: 'mph', 'mi/h': 'mph',
    'm/s': 'mps', mps: 'mps',
    kn: 'knots', kt: 'knots', kts: 'knots', knot: 'knots', knots: 'knots',
    'ft/s': 'fps', fps: 'fps',
    mach: 'mach', ma: 'mach'
  });

  const MODE_UNIT = Object.assign(Object.create(null), {
    'km/h': 'kmh',
    mph: 'mph',
    'm/s': 'mps',
    knots: 'knots',
    'ft/s': 'fps',
    Mach: 'mach'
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

  function convertSpeed(input, mode = 'Auto (km/h default)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a speed (e.g., 100 km/h, 60 mph, 10 m/s, or 1 Mach).');
    const s = trimmed.toLowerCase().replace(/,/g, '');

    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z/]*)$/.exec(s);
    if (!m) {
      throw new Error('Enter a valid speed with optional unit: km/h, mph, m/s, knots, ft/s, or Mach.');
    }
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    if (val < 0) throw new Error('Speed cannot be negative.');

    const suffix = m[2];
    let unit;
    if (suffix) {
      unit = ALIASES[suffix];
      if (!unit) throw new Error(`Unknown speed unit "${suffix}". Use km/h, mph, m/s, knots, ft/s, or Mach.`);
    } else {
      unit = MODE_UNIT[mode] || 'kmh';
    }

    const mps = cleanZero(val * FACTORS[unit]);
    if (!Number.isFinite(mps)) throw new Error('Value is too large to convert.');

    return {
      fromUnit: unit,
      kmh: cleanZero(mps / MPS_PER_KMH),
      mph: cleanZero(mps / MPS_PER_MPH),
      mps,
      knots: cleanZero(mps / MPS_PER_KNOT),
      fps: cleanZero(mps / MPS_PER_FPS),
      mach: cleanZero(mps / MPS_PER_MACH)
    };
  }

  function formatSpeed(input, mode = 'Auto (km/h default)') {
    const r = convertSpeed(input, mode);
    const rows = [
      ['Kilometers/hour', `${fmt(r.kmh, 6)} km/h`],
      ['Miles/hour', `${fmt(r.mph, 6)} mph`],
      ['Meters/second', `${fmt(r.mps, 6)} m/s`],
      ['Knots', `${fmt(r.knots, 6)} kn`],
      ['Feet/second', `${fmt(r.fps, 6)} ft/s`],
      ['Mach (ISA sea lvl)', `${fmt(r.mach, 6)} Mach`]
    ];
    return rows.map(([k, v]) => `${k.padEnd(20)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    FACTORS,
    convertSpeed,
    formatSpeed,
    panelConfig: {
      sample: '100 km/h',
      modes: ['Auto (km/h default)', 'km/h', 'mph', 'm/s', 'knots', 'ft/s', 'Mach'],
      code: true,
      placeholder: 'Enter speed (e.g., 100 km/h, 60 mph, 10 m/s, 25 knots, or 1 Mach)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatSpeed
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['km-to-miles'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const M_PER_KM = 1000;
  const M_PER_MI = 1609.344;
  const M_PER_NMI = 1852;
  const M_PER_YD = 0.9144;
  const M_PER_FT = 0.3048;
  const encoder = new TextEncoder();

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

  function parseDistanceToMeters(input, mode = 'Auto (km default)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a distance (e.g., 10, 26.2 mi, 5 nmi, or 1500 m).');
    const s = trimmed.toLowerCase().replace(/,/g, '');

    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z]*)$/.exec(s);
    if (!m) {
      throw new Error('Enter a valid distance with optional unit: km, mi, nmi, m, yd, or ft.');
    }
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    if (val < 0) throw new Error('Distance cannot be negative.');

    const suffix = m[2];
    const unitMap = Object.assign(Object.create(null), {
      km: 'km', kilometer: 'km', kilometers: 'km', kilometre: 'km', kilometres: 'km',
      mi: 'mi', mile: 'mi', miles: 'mi',
      nmi: 'nmi', nm: 'nmi',
      m: 'm', meter: 'm', meters: 'm', metre: 'm', metres: 'm',
      yd: 'yd', yds: 'yd', yard: 'yd', yards: 'yd',
      ft: 'ft', foot: 'ft', feet: 'ft'
    });

    let unit;
    if (suffix) {
      unit = unitMap[suffix];
      if (!unit) throw new Error(`Unknown distance unit "${suffix}". Use km, mi, nmi, m, yd, or ft.`);
    } else if (mode === 'Miles to Kilometers') {
      unit = 'mi';
    } else if (mode === 'Nautical Miles') {
      unit = 'nmi';
    } else if (mode === 'Meters') {
      unit = 'm';
    } else {
      unit = 'km';
    }

    const factors = { km: M_PER_KM, mi: M_PER_MI, nmi: M_PER_NMI, m: 1, yd: M_PER_YD, ft: M_PER_FT };
    const meters = val * factors[unit];
    if (!Number.isFinite(meters)) throw new Error('Value is too large to convert.');
    return { meters: cleanZero(meters), fromUnit: unit };
  }

  function convertDistance(input, mode = 'Auto (km default)') {
    const { meters, fromUnit } = parseDistanceToMeters(input, mode);
    const km = cleanZero(meters / M_PER_KM);
    const mi = cleanZero(meters / M_PER_MI);
    const nmi = cleanZero(meters / M_PER_NMI);
    const yd = cleanZero(meters / M_PER_YD);
    const ft = cleanZero(meters / M_PER_FT);
    if (!Number.isFinite(ft)) throw new Error('Value is too large to convert.');
    return { fromUnit, km, mi, nmi, meters, yd, ft };
  }

  function formatDistance(input, mode = 'Auto (km default)') {
    const r = convertDistance(input, mode);
    const rows = [
      ['Kilometers (km)', `${fmt(r.km, 6)} km`],
      ['Miles (mi)', `${fmt(r.mi, 6)} mi`],
      ['Nautical miles', `${fmt(r.nmi, 6)} nmi`],
      ['Meters (m)', `${fmt(r.meters, 4)} m`],
      ['Yards (yd)', `${fmt(r.yd, 4)} yd`],
      ['Feet (ft)', `${fmt(r.ft, 4)} ft`]
    ];
    return rows.map(([k, v]) => `${k.padEnd(18)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    M_PER_MI,
    M_PER_NMI,
    convertDistance,
    formatDistance,
    panelConfig: {
      sample: '10',
      modes: ['Auto (km default)', 'Kilometers to Miles', 'Miles to Kilometers', 'Nautical Miles', 'Meters'],
      code: true,
      placeholder: 'Enter distance (e.g., 10, 26.2 mi, 5 nmi, or 1500 m)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatDistance
    }
  };
}));

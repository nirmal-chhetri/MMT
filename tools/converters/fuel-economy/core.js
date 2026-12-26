(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["fuel-economy"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const KM_PER_MI = 1.609344;
  const L_US_GAL = 3.785411784;
  const L_UK_GAL = 4.54609;
  const US_FACTOR = (100 * L_US_GAL) / KM_PER_MI; // ~235.214583333
  const UK_FACTOR = (100 * L_UK_GAL) / KM_PER_MI; // ~282.480936332
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = (n, d = 4) => String(cz(Number(cz(n).toFixed(d))));

  function convert(input, mode = 'Auto (US MPG default)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter fuel economy (e.g., 30 mpg, 7.5 L/100km, or 15 km/L).');
    const clean = t.toLowerCase().replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z0-9/ ]*)$/.exec(clean);
    if (!m) throw new Error('Enter a valid number with optional unit: mpg, uk mpg, L/100km, or km/L.');
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    if (val <= 0) throw new Error('Fuel economy must be greater than 0.');

    const aliases = Object.assign(Object.create(null), {
      mpg: 'usMpg', 'us mpg': 'usMpg', usmpg: 'usMpg',
      'uk mpg': 'ukMpg', ukmpg: 'ukMpg', 'imp mpg': 'ukMpg',
      'l/100km': 'l100km', l100km: 'l100km', 'l/100': 'l100km',
      'km/l': 'kmL', kml: 'kmL', kmpl: 'kmL'
    });
    const modeMap = Object.assign(Object.create(null), {
      'US MPG': 'usMpg', 'UK Imperial MPG': 'ukMpg', 'L/100km': 'l100km', 'km/L': 'kmL'
    });
    const suf = m[2].trim();
    let unit;
    if (suf) { unit = aliases[suf]; if (!unit) throw new Error('Unknown fuel economy unit "' + suf + '".'); }
    else unit = modeMap[mode] || 'usMpg';

    let kmL;
    if (unit === 'usMpg') kmL = val * (KM_PER_MI / L_US_GAL);
    else if (unit === 'ukMpg') kmL = val * (KM_PER_MI / L_UK_GAL);
    else if (unit === 'l100km') kmL = 100 / val;
    else kmL = val;

    const l100km = 100 / kmL;
    const usMpg = US_FACTOR / l100km;
    const ukMpg = UK_FACTOR / l100km;
    if (!Number.isFinite(kmL) || !Number.isFinite(l100km) || !Number.isFinite(usMpg)) {
      throw new Error('Value is out of representable range.');
    }
    return { fromUnit: unit, usMpg: cz(usMpg), ukMpg: cz(ukMpg), l100km: cz(l100km), kmL: cz(kmL) };
  }

  function format(input, mode = 'Auto (US MPG default)') {
    const r = convert(input, mode);
    return [
      'US MPG            : ' + fmt(r.usMpg, 4) + ' mpg (US)',
      'UK Imperial MPG   : ' + fmt(r.ukMpg, 4) + ' mpg (UK)',
      'Liters / 100 km   : ' + fmt(r.l100km, 4) + ' L/100km',
      'Kilometers / L    : ' + fmt(r.kmL, 4) + ' km/L'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, US_FACTOR, UK_FACTOR, convert, format,
    panelConfig: {
      sample: '30 mpg',
      modes: ['Auto (US MPG default)', 'US MPG', 'UK Imperial MPG', 'L/100km', 'km/L'],
      code: true,
      placeholder: 'Enter fuel economy (e.g., 30 mpg, 7.5 L/100km, 40 uk mpg, or 15 km/L)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

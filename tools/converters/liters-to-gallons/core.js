(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['liters-to-gallons'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const L_PER_US_GAL = 3.785411784;
  const L_PER_UK_GAL = 4.54609;
  const L_PER_US_FLOZ = L_PER_US_GAL / 128;
  const L_PER_UK_FLOZ = L_PER_UK_GAL / 160;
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

  function parseVolumeToLiters(input, mode = 'Auto (L default)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a volume (e.g., 10, 5 us gal, 5 uk gal, 500 ml, or 16 fl oz).');
    const s = trimmed.toLowerCase().replace(/,/g, '').replace(/\s+/g, ' ');

    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z ]*)$/.exec(s);
    if (!m) {
      throw new Error('Enter a valid volume with optional unit: L, mL, us gal, uk gal, or fl oz.');
    }
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    if (val < 0) throw new Error('Volume cannot be negative.');

    const suffix = m[2].trim();
    const unitMap = Object.assign(Object.create(null), {
      l: 'L', liter: 'L', liters: 'L', litre: 'L', litres: 'L',
      ml: 'mL', milliliter: 'mL', milliliters: 'mL', millilitre: 'mL', millilitres: 'mL',
      gal: 'usGal', gallon: 'usGal', gallons: 'usGal',
      'us gal': 'usGal', 'us gallon': 'usGal', 'us gallons': 'usGal', usgal: 'usGal',
      'uk gal': 'ukGal', 'uk gallon': 'ukGal', 'uk gallons': 'ukGal',
      'imp gal': 'ukGal', 'imperial gal': 'ukGal', 'imperial gallon': 'ukGal', ukgal: 'ukGal', impgal: 'ukGal',
      'fl oz': 'usFlOz', floz: 'usFlOz', oz: 'usFlOz', 'us fl oz': 'usFlOz',
      'uk fl oz': 'ukFlOz', 'imp fl oz': 'ukFlOz'
    });

    let unit;
    if (suffix) {
      unit = unitMap[suffix];
      if (!unit) throw new Error(`Unknown volume unit "${suffix}". Use L, mL, us gal, uk gal, or fl oz.`);
    } else if (mode === 'US Gallons (US gal)') {
      unit = 'usGal';
    } else if (mode === 'UK Imperial Gallons (UK gal)') {
      unit = 'ukGal';
    } else if (mode === 'Milliliters (mL)') {
      unit = 'mL';
    } else if (mode === 'US Fluid Ounces (fl oz)') {
      unit = 'usFlOz';
    } else {
      unit = 'L';
    }

    const factors = { L: 1, mL: 0.001, usGal: L_PER_US_GAL, ukGal: L_PER_UK_GAL, usFlOz: L_PER_US_FLOZ, ukFlOz: L_PER_UK_FLOZ };
    const liters = val * factors[unit];
    if (!Number.isFinite(liters)) throw new Error('Value is too large to convert.');
    return { liters: cleanZero(liters), fromUnit: unit };
  }

  function convertVolume(input, mode = 'Auto (L default)') {
    const { liters, fromUnit } = parseVolumeToLiters(input, mode);
    const ml = cleanZero(liters * 1000);
    const usGal = cleanZero(liters / L_PER_US_GAL);
    const ukGal = cleanZero(liters / L_PER_UK_GAL);
    const usFlOz = cleanZero(liters / L_PER_US_FLOZ);
    const ukFlOz = cleanZero(liters / L_PER_UK_FLOZ);
    if (!Number.isFinite(ml)) throw new Error('Value is too large to convert.');
    return { fromUnit, liters, ml, usGal, ukGal, usFlOz, ukFlOz };
  }

  function formatVolume(input, mode = 'Auto (L default)') {
    const r = convertVolume(input, mode);
    const rows = [
      ['Liters (L)', `${fmt(r.liters, 6)} L`],
      ['Milliliters (mL)', `${fmt(r.ml, 4)} mL`],
      ['US gallons', `${fmt(r.usGal, 6)} US gal`],
      ['UK imperial gal', `${fmt(r.ukGal, 6)} UK gal`],
      ['US fluid ounces', `${fmt(r.usFlOz, 4)} US fl oz`],
      ['UK fluid ounces', `${fmt(r.ukFlOz, 4)} UK fl oz`]
    ];
    return rows.map(([k, v]) => `${k.padEnd(18)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    L_PER_US_GAL,
    L_PER_UK_GAL,
    convertVolume,
    formatVolume,
    panelConfig: {
      sample: '10',
      modes: ['Auto (L default)', 'Liters (L)', 'US Gallons (US gal)', 'UK Imperial Gallons (UK gal)', 'Milliliters (mL)', 'US Fluid Ounces (fl oz)'],
      code: true,
      placeholder: 'Enter volume (e.g., 10, 5 us gal, 5 uk gal, 500 ml, or 16 fl oz)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatVolume
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['cm-to-inches'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const CM_PER_IN = 2.54;
  const CM_PER_FT = 30.48;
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

  function parseLengthToCm(input, mode = 'Auto (cm default)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a length (e.g., 175, 69 in, or 5 ft 9 in).');
    const s = trimmed.toLowerCase().replace(/,/g, '');

    const ftIn = /^([+-]?\d+(?:\.\d+)?)\s*(?:ft|foot|feet|'|′)\s*([+-]?\d+(?:\.\d+)?)\s*(?:in|inch|inches|"|″)?$/.exec(s);
    if (ftIn) {
      const ft = Number(ftIn[1]);
      const inc = Number(ftIn[2]);
      if (!Number.isFinite(ft) || !Number.isFinite(inc) || ft < 0 || inc < 0) {
        throw new Error('Length values cannot be negative.');
      }
      return { cm: cleanZero(ft * CM_PER_FT + inc * CM_PER_IN), fromUnit: 'ft+in' };
    }

    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z'"′″]*)$/.exec(s);
    if (!m) {
      throw new Error('Enter a valid length with optional unit: cm, mm, m, in, or ft (e.g., 175 cm or 5 ft 9 in).');
    }
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    if (val < 0) throw new Error('Length cannot be negative.');

    const suffix = m[2];
    const unitMap = Object.assign(Object.create(null), {
      cm: 'cm', centimeter: 'cm', centimeters: 'cm', centimetre: 'cm', centimetres: 'cm',
      mm: 'mm', millimeter: 'mm', millimeters: 'mm',
      m: 'm', meter: 'm', meters: 'm', metre: 'm', metres: 'm',
      in: 'in', inch: 'in', inches: 'in', '"': 'in', '″': 'in',
      ft: 'ft', foot: 'ft', feet: 'ft', "'": 'ft', '′': 'ft'
    });

    let unit;
    if (suffix) {
      unit = unitMap[suffix];
      if (!unit) throw new Error(`Unknown length unit "${suffix}". Use cm, mm, m, in, or ft.`);
    } else if (mode === 'Inches to Centimeters') {
      unit = 'in';
    } else if (mode === 'Feet & Inches to cm') {
      unit = 'ft';
    } else {
      unit = 'cm';
    }

    let cm;
    if (unit === 'cm') cm = val;
    else if (unit === 'mm') cm = val / 10;
    else if (unit === 'm') cm = val * 100;
    else if (unit === 'in') cm = val * CM_PER_IN;
    else cm = val * CM_PER_FT;

    if (!Number.isFinite(cm)) throw new Error('Value is too large to convert.');
    return { cm: cleanZero(cm), fromUnit: unit };
  }

  function convertLength(input, mode = 'Auto (cm default)') {
    const { cm, fromUnit } = parseLengthToCm(input, mode);
    const mm = cleanZero(cm * 10);
    const m = cleanZero(cm / 100);
    const inches = cleanZero(cm / CM_PER_IN);
    const feet = cleanZero(inches / 12);
    if (!Number.isFinite(mm) || !Number.isFinite(inches)) {
      throw new Error('Value is too large to convert.');
    }

    let wholeFt = Math.floor(inches / 12);
    let remIn = cleanZero(inches - wholeFt * 12);
    if (Number(remIn.toFixed(2)) >= 12) {
      wholeFt += 1;
      remIn = 0;
    }

    return {
      fromUnit,
      cm,
      mm,
      m,
      inches,
      feet,
      feetInchesText: `${wholeFt} ft ${fmt(remIn, 2)} in (${wholeFt}' ${fmt(remIn, 2)}")`
    };
  }

  function formatLength(input, mode = 'Auto (cm default)') {
    const r = convertLength(input, mode);
    const rows = [
      ['Centimeters (cm)', `${fmt(r.cm, 6)} cm`],
      ['Meters (m)', `${fmt(r.m, 6)} m`],
      ['Millimeters (mm)', `${fmt(r.mm, 4)} mm`],
      ['Inches (in)', `${fmt(r.inches, 6)} in`],
      ['Feet (decimal)', `${fmt(r.feet, 6)} ft`],
      ['Feet & inches', r.feetInchesText]
    ];
    return rows.map(([k, v]) => `${k.padEnd(18)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    CM_PER_IN,
    CM_PER_FT,
    convertLength,
    formatLength,
    panelConfig: {
      sample: '175',
      modes: ['Auto (cm default)', 'Centimeters to Inches', 'Inches to Centimeters', 'Feet & Inches to cm'],
      code: true,
      placeholder: 'Enter length (e.g., 175, 69 in, 5 ft 9 in, or 5\' 9")…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatLength
    }
  };
}));

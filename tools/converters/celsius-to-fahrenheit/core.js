(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['celsius-to-fahrenheit'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const ABS_ZERO_C = -273.15;
  const ABS_ZERO_F = -459.67;
  const encoder = new TextEncoder();

  function cleanZero(n) {
    return Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n;
  }

  function fmt(n, digits = 6) {
    const c = cleanZero(n);
    if (c === 0) return '0';
    if (Math.abs(c) >= 1e12) return Number(c.toPrecision(8)).toExponential();
    return String(cleanZero(Number(c.toFixed(digits))));
  }

  function convertTemperature(input, mode = 'Auto (°C default)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a temperature (e.g., 25, 77 F, or 300 K).');
    const s = trimmed.toLowerCase().replace(/,/g, '');

    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(?:°\s*)?([a-z]*)$/.exec(s);
    if (!m) {
      throw new Error('Enter a valid temperature with optional unit: C, F, or K (e.g., 25 °C or 77 F).');
    }
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');

    const suffix = m[2];
    const unitMap = Object.assign(Object.create(null), {
      c: 'C', celsius: 'C', centigrade: 'C',
      f: 'F', fahrenheit: 'F',
      k: 'K', kelvin: 'K'
    });

    let unit;
    if (suffix) {
      unit = unitMap[suffix];
      if (!unit) throw new Error(`Unknown temperature unit "${suffix}". Use C, F, or K.`);
    } else if (mode === 'Fahrenheit (°F)') {
      unit = 'F';
    } else if (mode === 'Kelvin (K)') {
      unit = 'K';
    } else {
      unit = 'C';
    }

    if (unit === 'C' && val < ABS_ZERO_C) {
      throw new Error('Temperature cannot be below absolute zero (-273.15 °C).');
    }
    if (unit === 'F' && val < ABS_ZERO_F) {
      throw new Error('Temperature cannot be below absolute zero (-459.67 °F).');
    }
    if (unit === 'K' && val < 0) {
      throw new Error('Temperature cannot be below absolute zero (0 K).');
    }

    let c, f, k;
    if (unit === 'C') {
      c = val;
      f = val === ABS_ZERO_C ? ABS_ZERO_F : val * 9 / 5 + 32;
      k = val === ABS_ZERO_C ? 0 : val + 273.15;
    } else if (unit === 'F') {
      f = val;
      c = val === ABS_ZERO_F ? ABS_ZERO_C : (val - 32) * 5 / 9;
      k = val === ABS_ZERO_F ? 0 : c + 273.15;
    } else {
      k = val;
      c = val === 0 ? ABS_ZERO_C : val - 273.15;
      f = val === 0 ? ABS_ZERO_F : c * 9 / 5 + 32;
    }

    if (!Number.isFinite(c) || !Number.isFinite(f) || !Number.isFinite(k)) {
      throw new Error('Value is too large to convert.');
    }

    return {
      fromUnit: unit,
      celsius: cleanZero(Number(c.toPrecision(12))),
      fahrenheit: cleanZero(Number(f.toPrecision(12))),
      kelvin: cleanZero(Number(k.toPrecision(12)))
    };
  }

  function formatTemperature(input, mode = 'Auto (°C default)') {
    const r = convertTemperature(input, mode);
    const rows = [
      ['Celsius (°C)', `${fmt(r.celsius, 4)} °C`],
      ['Fahrenheit (°F)', `${fmt(r.fahrenheit, 4)} °F`],
      ['Kelvin (K)', `${fmt(r.kelvin, 4)} K`]
    ];
    return rows.map(([k, v]) => `${k.padEnd(18)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    ABS_ZERO_C,
    ABS_ZERO_F,
    convertTemperature,
    formatTemperature,
    panelConfig: {
      sample: '25',
      modes: ['Auto (°C default)', 'Celsius (°C)', 'Fahrenheit (°F)', 'Kelvin (K)'],
      code: true,
      placeholder: 'Enter temperature (e.g., 25, -40 C, 98.6 F, or 300 K)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatTemperature
    }
  };
}));

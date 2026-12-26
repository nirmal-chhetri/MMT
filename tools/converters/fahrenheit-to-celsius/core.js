(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["fahrenheit-to-celsius"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const ABS_C = -273.15;
  const ABS_F = -459.67;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const rc = n => cz(Number(n.toPrecision(12)));
  const fmt = n => String(cz(Number(cz(n).toFixed(4))));

  function convert(input, mode = 'Auto (°F default)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter a temperature (e.g., 77 F, 25 C, or 300 K).');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(?:°\s*)?([a-zA-Z]*)$/.exec(t.replace(/,/g, ''));
    if (!m) throw new Error('Enter a valid temperature with optional unit: F, C, or K.');
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    const map = Object.assign(Object.create(null), { f: 'F', fahrenheit: 'F', c: 'C', celsius: 'C', k: 'K', kelvin: 'K' });
    const suf = m[2].toLowerCase();
    let u;
    if (suf) { u = map[suf]; if (!u) throw new Error('Unknown temperature unit "' + m[2] + '". Use F, C, or K.'); }
    else if (mode === 'Celsius (°C)') u = 'C';
    else if (mode === 'Kelvin (K)') u = 'K';
    else u = 'F';

    if (u === 'F' && val < ABS_F) throw new Error('Temperature cannot be below absolute zero (-459.67 °F).');
    if (u === 'C' && val < ABS_C) throw new Error('Temperature cannot be below absolute zero (-273.15 °C).');
    if (u === 'K' && val < 0) throw new Error('Temperature cannot be below absolute zero (0 K).');

    let f, c, k;
    if (u === 'F') { f = val; c = val === ABS_F ? ABS_C : (val - 32) * 5 / 9; k = val === ABS_F ? 0 : c + 273.15; }
    else if (u === 'C') { c = val; f = val === ABS_C ? ABS_F : val * 9 / 5 + 32; k = val === ABS_C ? 0 : val + 273.15; }
    else { k = val; c = val === 0 ? ABS_C : val - 273.15; f = val === 0 ? ABS_F : c * 9 / 5 + 32; }
    if (!Number.isFinite(c) || !Number.isFinite(f) || !Number.isFinite(k)) throw new Error('Value is too large.');
    return { fromUnit: u, fahrenheit: rc(f), celsius: rc(c), kelvin: rc(k) };
  }

  function format(input, mode = 'Auto (°F default)') {
    const r = convert(input, mode);
    return [
      'Fahrenheit (°F)  : ' + fmt(r.fahrenheit) + ' °F',
      'Celsius (°C)     : ' + fmt(r.celsius) + ' °C',
      'Kelvin (K)       : ' + fmt(r.kelvin) + ' K'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: {
      sample: '77',
      modes: ['Auto (°F default)', 'Fahrenheit (°F)', 'Celsius (°C)', 'Kelvin (K)'],
      code: true,
      placeholder: 'Enter temperature (e.g., 77, 98.6 F, -40 C, or 300 K)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

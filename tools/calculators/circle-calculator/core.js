(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["circle-calculator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = n => String(cz(Number(cz(n).toFixed(6))));

  function calculate(input, mode = 'From Radius (r)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter a positive measurement (e.g., 5).');
    const s = t.replace(/,/g, '');
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/.test(s)) throw new Error('Enter a valid positive number.');
    const v = Number(s);
    if (!Number.isFinite(v) || v < 0) throw new Error('Measurement cannot be negative.');
    let r;
    if (mode === 'From Diameter (d)') r = v / 2;
    else if (mode === 'From Circumference (C)') r = v / (2 * Math.PI);
    else if (mode === 'From Area (A)') r = Math.sqrt(v / Math.PI);
    else r = v;
    const d = cz(2 * r), c = cz(2 * Math.PI * r), a = cz(Math.PI * r * r);
    if (!Number.isFinite(a)) throw new Error('Value is too large.');
    return { radius: cz(r), diameter: d, circumference: c, area: a };
  }

  function format(input, mode = 'From Radius (r)') {
    const x = calculate(input, mode);
    return [
      'Radius (r)       : ' + fmt(x.radius),
      'Diameter (d)     : ' + fmt(x.diameter),
      'Circumference    : ' + fmt(x.circumference),
      'Area (πr²)       : ' + fmt(x.area)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '5',
      modes: ['From Radius (r)', 'From Diameter (d)', 'From Circumference (C)', 'From Area (A)'],
      code: true,
      placeholder: 'Enter radius, diameter, circumference, or area (e.g., 5)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

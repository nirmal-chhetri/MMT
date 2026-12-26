(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sphere-volume"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = n => String(cz(Number(cz(n).toFixed(6))));

  function calculate(input, mode = 'From Radius (r)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim().replace(/,/g, '');
    if (!t) throw new Error('Enter radius, diameter, or volume (e.g., 3).');
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(t)) throw new Error('Enter a valid positive number.');
    const v = Number(t);
    if (!Number.isFinite(v) || v < 0) throw new Error('Value cannot be negative.');
    let r;
    if (mode === 'From Diameter (d)') r = v / 2;
    else if (mode === 'From Volume (V)') r = Math.cbrt((3 * v) / (4 * Math.PI));
    else r = v;
    const volume = (4 / 3) * Math.PI * r * r * r;
    const surfaceArea = 4 * Math.PI * r * r;
    const circumference = 2 * Math.PI * r;
    return { radius: cz(r), diameter: cz(2 * r), volume: cz(volume), surfaceArea: cz(surfaceArea), circumference: cz(circumference) };
  }

  function format(input, mode = 'From Radius (r)') {
    const r = calculate(input, mode);
    return [
      'Radius (r)       : ' + fmt(r.radius),
      'Diameter (d)     : ' + fmt(r.diameter),
      'Volume (4/3πr³)  : ' + fmt(r.volume),
      'Surface area     : ' + fmt(r.surfaceArea),
      'Circumference    : ' + fmt(r.circumference)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '3',
      modes: ['From Radius (r)', 'From Diameter (d)', 'From Volume (V)'],
      code: true,
      placeholder: 'Enter radius, diameter, or volume (e.g., 3)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["cone-volume"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = n => String(cz(Number(cz(n).toFixed(6))));

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "radius, height" (e.g., 3, 4).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "radius, height".');
    const [r, h] = parts.map(p => {
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(p)) throw new Error('Invalid number: "' + p + '".');
      return Number(p);
    });
    if (r <= 0 || h <= 0) throw new Error('Radius and height must be greater than 0.');
    const slant = Math.hypot(r, h);
    const baseArea = Math.PI * r * r;
    const volume = (baseArea * h) / 3;
    const lateralArea = Math.PI * r * slant;
    const totalArea = baseArea + lateralArea;
    return { radius: cz(r), height: cz(h), slantHeight: cz(slant), volume: cz(volume), lateralArea: cz(lateralArea), totalSurfaceArea: cz(totalArea) };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Volume (⅓πr²h)   : ' + fmt(r.volume),
      'Slant height (l) : ' + fmt(r.slantHeight),
      'Lateral area     : ' + fmt(r.lateralArea),
      'Total surface    : ' + fmt(r.totalSurfaceArea)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '3, 4',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "radius, height" (e.g., 3, 4)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

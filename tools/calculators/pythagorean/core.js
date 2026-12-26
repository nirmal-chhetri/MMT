(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pythagorean"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = n => String(cz(Number(cz(n).toFixed(6))));

  function calculate(input, mode = 'Find Hypotenuse (a, b)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "a, b" (legs) or "a, c" (leg and hypotenuse).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "a, b" or "a, c".');
    const [x, y] = parts.map(p => {
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(p)) throw new Error('Invalid number: "' + p + '".');
      return Number(p);
    });
    if (x <= 0 || y <= 0) throw new Error('Side lengths must be greater than 0.');
    let a, b, c;
    if (mode === 'Find Missing Leg (a, c)') {
      if (y <= x) throw new Error('Hypotenuse c must be strictly greater than leg a.');
      a = x; c = y; b = Math.sqrt(c * c - a * a);
    } else {
      a = x; b = y; c = Math.hypot(a, b);
    }
    const angleA = (Math.atan2(a, b) * 180) / Math.PI;
    return { a: cz(a), b: cz(b), c: cz(c), area: cz(0.5 * a * b), perimeter: cz(a + b + c), angleA: cz(angleA), angleB: cz(90 - angleA) };
  }

  function format(input, mode = 'Find Hypotenuse (a, b)') {
    const r = calculate(input, mode);
    return [
      'Leg a            : ' + fmt(r.a),
      'Leg b            : ' + fmt(r.b),
      'Hypotenuse c     : ' + fmt(r.c),
      'Area             : ' + fmt(r.area),
      'Perimeter        : ' + fmt(r.perimeter),
      'Angles (A, B, C) : ' + Number(r.angleA.toFixed(2)) + '°, ' + Number(r.angleB.toFixed(2)) + '°, 90°'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '3, 4',
      modes: ['Find Hypotenuse (a, b)', 'Find Missing Leg (a, c)'],
      code: true,
      placeholder: 'Enter "a, b" (3, 4) or "a, c" in leg mode (3, 5)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

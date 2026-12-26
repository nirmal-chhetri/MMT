(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["triangle-calculator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fmt = n => String(cz(Number(cz(n).toFixed(4))));

  function calculate(input, mode = 'Three Sides (a, b, c)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter sides "a, b, c" (e.g., 3, 4, 5) or "base, height".');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    const nums = parts.map(p => {
      const s = p.replace(/,/g, '');
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) throw new Error('Invalid number: "' + p + '".');
      return Number(s);
    });
    if (mode === 'Base & Height (b, h)' || nums.length === 2) {
      if (nums.length !== 2) throw new Error('Enter 2 values: "base, height".');
      const [b, h] = nums;
      if (b <= 0 || h <= 0) throw new Error('Base and height must be greater than 0.');
      return { kind: 'bh', base: b, height: h, area: cz(0.5 * b * h) };
    }
    if (nums.length !== 3) throw new Error('Enter 3 side lengths "a, b, c" (e.g., 3, 4, 5).');
    const [a, b, c] = nums;
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('Side lengths must be greater than 0.');
    if (a + b <= c || a + c <= b || b + c <= a) throw new Error('Sides violate the triangle inequality (sum of any two must exceed the third).');
    const p = a + b + c;
    const s = p / 2;
    const area = Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)));
    const clamp = x => Math.max(-1, Math.min(1, x));
    const rad2deg = 180 / Math.PI;
    const A = Math.acos(clamp((b * b + c * c - a * a) / (2 * b * c))) * rad2deg;
    const B = Math.acos(clamp((a * a + c * c - b * b) / (2 * a * c))) * rad2deg;
    const C = 180 - A - B;
    const sideType = Math.abs(a - b) < 1e-9 && Math.abs(b - c) < 1e-9 ? 'Equilateral'
      : (Math.abs(a - b) < 1e-9 || Math.abs(b - c) < 1e-9 || Math.abs(a - c) < 1e-9) ? 'Isosceles' : 'Scalene';
    const maxAng = Math.max(A, B, C);
    const angleType = Math.abs(maxAng - 90) < 1e-6 ? 'Right' : maxAng > 90 ? 'Obtuse' : 'Acute';
    return { kind: 'sss', a, b, c, perimeter: cz(p), area: cz(area), angles: [cz(A), cz(B), cz(C)], classification: sideType + ', ' + angleType };
  }

  function format(input, mode = 'Three Sides (a, b, c)') {
    const r = calculate(input, mode);
    if (r.kind === 'bh') {
      return ['Base             : ' + fmt(r.base), 'Height           : ' + fmt(r.height), 'Area (½bh)       : ' + fmt(r.area)].join('\n');
    }
    return [
      'Sides (a, b, c)  : ' + fmt(r.a) + ', ' + fmt(r.b) + ', ' + fmt(r.c),
      'Type             : ' + r.classification,
      'Area (Heron)     : ' + fmt(r.area),
      'Perimeter        : ' + fmt(r.perimeter),
      'Angles (A, B, C) : ' + r.angles.map(x => fmt(x) + '°').join(', ')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '3, 4, 5',
      modes: ['Three Sides (a, b, c)', 'Base & Height (b, h)'],
      code: true,
      placeholder: 'Enter "a, b, c" (e.g., 3, 4, 5) or "base, height" (e.g., 10, 6)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

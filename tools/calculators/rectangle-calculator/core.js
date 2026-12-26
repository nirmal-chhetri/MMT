(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["rectangle-calculator"] = factory();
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
    if (!t) throw new Error('Enter "width, height" (e.g., 12, 8 or 12x8).');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+))\s*(?:[,;x×]|\s+)\s*([+-]?(?:\d+\.?\d*|\.\d+))$/.exec(t);
    if (!m) throw new Error('Enter two numbers: "width, height" (e.g., 12, 8).');
    const w = Number(m[1]), h = Number(m[2]);
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
      throw new Error('Width and height must be greater than 0.');
    }
    return {
      width: cz(w), height: cz(h),
      area: cz(w * h), perimeter: cz(2 * (w + h)),
      diagonal: cz(Math.hypot(w, h)), ratio: cz(w / h)
    };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Dimensions       : ' + fmt(r.width) + ' × ' + fmt(r.height),
      'Area             : ' + fmt(r.area),
      'Perimeter        : ' + fmt(r.perimeter),
      'Diagonal         : ' + fmt(r.diagonal),
      'Aspect ratio     : ' + fmt(r.ratio) + ' : 1'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '12, 5',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "width, height" (e.g., 12, 5 or 12x5)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

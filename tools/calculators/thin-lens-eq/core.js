(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["thin-lens-eq"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = (n, d = 6) => {
    const c = cz(n);
    if (c === 0) return '0';
    const a = Math.abs(c);
    if (a >= 1e12 || a < 1e-6) return Number(c.toPrecision(8)).toExponential();
    return String(cz(Number(c.toFixed(d))));
  };
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);
  function checkStr(input, emptyMsg) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error(emptyMsg);
    return t;
  }
  function parseNumToken(raw) {
    const s = raw
      .replace(/^[a-zA-Z0-9 _/()-]*[:=]\s*/, '')
      .replace(/^[$€£¥]/, '')
      .replace(/(?:%|years?|yrs?|months?|mo|days?|hrs?|hours?|mins?|secs?|km|cm|mm|ft|in|kg|lb|lbs|kw|hz|khz|mhz|ghz|deg|°|rad|oz|w|m|s|g)$/i, '')
      .replace(/,/g, '')
      .trim();
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) throw new Error('Invalid number: "' + raw + '".');
    const v = Number(s);
    if (!Number.isFinite(v)) throw new Error('Enter finite numbers.');
    return cz(v);
  }
  function parseNums(t, min, max, usage) {
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < min || parts.length > max) throw new Error(usage);
    return parts.map(parseNumToken);
  }

  function calculate(input, mode = 'Solve Image Distance di (f, do)') {
    const t = checkStr(input, 'Enter "focalLength, objectDist" (e.g., 10, 30).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 non-zero values for the thin lens equation.');
    if (a === 0 || b === 0) throw new Error('Distances and focal length cannot be 0.');
    let f, dObj, dImg;
    if (mode === 'Solve Focal Length f (do, di)') {
      dObj = a; dImg = b;
      const invF = 1 / dObj + 1 / dImg;
      if (Math.abs(invF) < 1e-12) throw new Error('Focal length is infinite (parallel rays).');
      f = cz(1 / invF);
    } else if (mode === 'Solve Object Distance do (f, di)') {
      f = a; dImg = b;
      const invDo = 1 / f - 1 / dImg;
      if (Math.abs(invDo) < 1e-12) throw new Error('Object distance is infinite.');
      dObj = cz(1 / invDo);
    } else {
      f = a; dObj = b;
      const invDi = 1 / f - 1 / dObj;
      if (Math.abs(invDi) < 1e-12) throw new Error('Image forms at infinity (object at focal point).');
      dImg = cz(1 / invDi);
    }
    const magnification = cz(-dImg / dObj);
    const nature = dImg > 0 ? 'Real' : 'Virtual';
    const orientation = magnification < 0 ? 'Inverted' : 'Upright';
    return { mode, focalLength: f, objectDistance: dObj, imageDistance: dImg, magnification, nature, orientation };
  }
  function format(input, mode = 'Solve Image Distance di (f, do)') {
    const r = calculate(input, mode);
    return [
      'Focal length (f) : ' + fmt(r.focalLength, 6),
      'Object dist (do) : ' + fmt(r.objectDistance, 6),
      'Image dist (di)  : ' + fmt(r.imageDistance, 6),
      'Magnification M  : ' + fmt(r.magnification, 6) + '×',
      'Image type       : ' + r.nature + ', ' + r.orientation
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10, 30",
      modes: ["Solve Image Distance di (f, do)","Solve Focal Length f (do, di)","Solve Object Distance do (f, di)"],
      code: true,
      placeholder: "Enter \"focalLength, objectDist\" (consistent units, e.g., 10, 30)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

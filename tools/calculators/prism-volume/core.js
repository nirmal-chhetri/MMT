(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["prism-volume"] = factory();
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

  function calculate(input, mode = 'Rectangular Prism (l, w, h)') {
    const t = checkStr(input, 'Enter 3 positive dimensions (e.g., 10, 6, 4).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 positive values for the selected prism mode.');
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('All dimensions must be greater than 0.');
    if (mode === 'Triangular Prism (base, triH, length)') {
      const baseArea = cz(0.5 * a * b);
      const volume = cz(baseArea * c);
      const hypIso = Math.hypot(a / 2, b);
      const perimIso = cz(a + 2 * hypIso);
      const surfaceAreaIso = cz(2 * baseArea + perimIso * c);
      return { mode, baseArea, volume, lateralAreaIso: cz(perimIso * c), surfaceAreaIso };
    }
    if (mode === 'General Prism (baseArea, basePerim, h)') {
      const volume = cz(a * c);
      const lateralArea = cz(b * c);
      const surfaceArea = cz(2 * a + lateralArea);
      return { mode, baseArea: a, basePerimeter: b, height: c, volume, lateralArea, surfaceArea };
    }
    const volume = cz(a * b * c);
    const surfaceArea = cz(2 * (a * b + b * c + a * c));
    const lateralArea = cz(2 * (a + b) * c);
    const diagonal = cz(Math.hypot(a, b, c));
    return { mode, length: a, width: b, height: c, volume, surfaceArea, lateralArea, diagonal };
  }
  function format(input, mode = 'Rectangular Prism (l, w, h)') {
    const r = calculate(input, mode);
    if (mode === 'Triangular Prism (base, triH, length)') {
      return [
        'Base area (½bh)  : ' + fmt(r.baseArea, 6),
        'Volume           : ' + fmt(r.volume, 6),
        'SA (isosceles)   : ' + fmt(r.surfaceAreaIso, 6)
      ].join('\n');
    }
    if (mode === 'General Prism (baseArea, basePerim, h)') {
      return [
        'Volume (Bh)      : ' + fmt(r.volume, 6),
        'Lateral area (Ph): ' + fmt(r.lateralArea, 6),
        'Total surface SA : ' + fmt(r.surfaceArea, 6)
      ].join('\n');
    }
    return [
      'Volume (lwh)     : ' + fmt(r.volume, 6),
      'Surface area     : ' + fmt(r.surfaceArea, 6),
      'Lateral area     : ' + fmt(r.lateralArea, 6),
      'Space diagonal   : ' + fmt(r.diagonal, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10, 6, 4",
      modes: ["Rectangular Prism (l, w, h)","Triangular Prism (base, triH, length)","General Prism (baseArea, basePerim, h)"],
      code: true,
      placeholder: "Enter \"length, width, height\" (e.g., 10, 6, 4)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

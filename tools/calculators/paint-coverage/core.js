(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["paint-coverage"] = factory();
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

  function calculate(input, mode = 'By Area (sqft, coats, sqftPerGal?)') {
    const t = checkStr(input, 'Enter "wallArea_sqft, coats" (optional 3rd: sqftPerGal), e.g., 600, 2, 350.');
    let wallArea, coats, coverage;
    if (mode.startsWith('By Room')) {
      const [len, wid, height, c = 2, cov = 350] = parseNums(t, 3, 5, 'Enter 3 to 5 values: "lengthFt, widthFt, heightFt, coats, sqftPerGal".');
      if (len <= 0 || wid <= 0 || height <= 0 || c <= 0 || cov <= 0) throw new Error('All dimensions, coats, and coverage must be > 0.');
      wallArea = cz(2 * (len + wid) * height);
      coats = c; coverage = cov;
    } else {
      const [area, c = 2, cov = 350] = parseNums(t, 1, 3, 'Enter 1 to 3 values: "areaSqft, coats, sqftPerGal".');
      if (area <= 0 || c <= 0 || cov <= 0) throw new Error('Area, coats, and coverage must be > 0.');
      wallArea = area; coats = c; coverage = cov;
    }
    const totalArea = cz(wallArea * coats);
    const gallonsExact = cz(totalArea / coverage);
    const gallonsToBuy = Math.ceil(gallonsExact);
    const litersExact = cz(gallonsExact * 3.785411784);
    return { mode, wallAreaSqft: wallArea, coats, coverageSqftPerGal: coverage, totalAreaSqft: totalArea, gallonsExact, gallonsToBuy, litersExact };
  }
  function format(input, mode = 'By Area (sqft, coats, sqftPerGal?)') {
    const r = calculate(input, mode);
    return [
      'Wall area        : ' + fmt(r.wallAreaSqft, 2) + ' ft² × ' + fmt(r.coats, 1) + ' coats = ' + fmt(r.totalAreaSqft, 2) + ' ft²',
      'Coverage rate    : ' + fmt(r.coverageSqftPerGal, 2) + ' ft²/gal',
      'Paint needed     : ' + fmt(r.gallonsExact, 3) + ' gal (' + fmt(r.litersExact, 3) + ' L)',
      'Gallons to buy   : ' + r.gallonsToBuy + ' gal (rounded up)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "600, 2, 350",
      modes: ["By Area (sqft, coats, sqftPerGal?)","By Room (lenFt, widFt, heightFt, coats?)"],
      code: true,
      placeholder: "Enter \"areaSqft, coats\" (optional 3rd: coverage, default 350 sqft/gal)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

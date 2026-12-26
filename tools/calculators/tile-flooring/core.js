(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["tile-flooring"] = factory();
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

  function calculate(input, mode = 'Square Tiles (lenFt, widFt, tileIn, waste%?)') {
    const t = checkStr(input, 'Enter "roomLen_ft, roomWid_ft, tileSize_in" (optional waste%), e.g., 12, 10, 12, 10%.');
    let lenFt, widFt, tileWIn, tileLIn, wastePct;
    if (mode.startsWith('Rect')) {
      [lenFt, widFt, tileWIn, tileLIn, wastePct = 10] = parseNums(t, 4, 5, 'Enter 4 or 5 values: "lenFt, widFt, tileWIn, tileLIn, waste%".');
    } else {
      const [l, w, sz, wst = 10] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "lenFt, widFt, tileSizeIn, waste%".');
      lenFt = l; widFt = w; tileWIn = sz; tileLIn = sz; wastePct = wst;
    }
    if (lenFt <= 0 || widFt <= 0 || tileWIn <= 0 || tileLIn <= 0 || wastePct < 0 || wastePct > 100) {
      throw new Error('Room and tile dimensions must be > 0 and waste in [0%, 100%].');
    }
    const roomAreaSqft = cz(lenFt * widFt);
    const tileAreaSqft = cz((tileWIn * tileLIn) / 144);
    const tilesExact = cz(roomAreaSqft / tileAreaSqft);
    const tilesNet = Math.ceil(tilesExact);
    const tilesWithWaste = Math.ceil(tilesExact * (1 + wastePct / 100));
    const totalOrderSqft = cz(tilesWithWaste * tileAreaSqft);
    return { mode, roomAreaSqft, tileAreaSqft, wastePct, tilesExact, tilesNet, tilesWithWaste, totalOrderSqft };
  }
  function format(input, mode = 'Square Tiles (lenFt, widFt, tileIn, waste%?)') {
    const r = calculate(input, mode);
    return [
      'Floor area       : ' + fmt(r.roomAreaSqft, 2) + ' ft²',
      'Single tile area : ' + fmt(r.tileAreaSqft, 4) + ' ft²',
      'Exact tiles      : ' + fmt(r.tilesExact, 2) + ' (min whole: ' + r.tilesNet + ')',
      'Order (+' + fmt(r.wastePct, 1) + '% wst): ' + r.tilesWithWaste + ' tiles (' + fmt(r.totalOrderSqft, 2) + ' ft²)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "12, 10, 12, 10%",
      modes: ["Square Tiles (lenFt, widFt, tileIn, waste%?)","Rect Tiles (lenFt, widFt, tileWIn, tileLIn, waste%?)"],
      code: true,
      placeholder: "Enter \"roomLen_ft, roomWid_ft, tileSize_in\" (optional: waste%, default 10%)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["deck-joist-calc"] = factory();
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

  function calculate(input) {
    const t = checkStr(input, 'Enter "deckLen_ft, deckWid_ft" (optional: spacing_in, boardWid_in), e.g., 16, 12, 16.');
    const [lenFt, widFt, spacingIn = 16, boardIn = 5.5] = parseNums(t, 2, 4, 'Enter 2 to 4 positive values: "lenFt, widFt, spacingIn, boardWidIn".');
    if (lenFt <= 0 || widFt <= 0 || spacingIn <= 0 || boardIn <= 0) throw new Error('All deck dimensions must be > 0.');
    const areaSqft = cz(lenFt * widFt);
    const joists = Math.ceil((lenFt * 12) / spacingIn) + 1;
    const boardPitchIn = boardIn + 0.125;
    const deckBoards = Math.ceil((widFt * 12) / boardPitchIn);
    const totalLinearFt = cz(deckBoards * lenFt);
    return { lenFt, widFt, areaSqft, spacingIn, joists, deckBoards, totalLinearFt };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Deck area        : ' + fmt(r.areaSqft, 2) + ' ft² (' + fmt(r.lenFt, 1) + ' × ' + fmt(r.widFt, 1) + ' ft)',
      'Joists (' + fmt(r.spacingIn, 0) + '" OC)  : ' + r.joists + ' joists (span ' + fmt(r.widFt, 1) + ' ft) + 2 rim joists',
      'Decking boards   : ' + r.deckBoards + ' rows (' + fmt(r.totalLinearFt, 1) + ' linear ft)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "16, 12, 16",
      modes: ["Dimensions (length ft, width ft, spacing in)"],
      code: true,
      placeholder: "Enter \"deckLen_ft, deckWid_ft\" (optional: joistSpacing_in=16, boardWidth_in=5.5)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

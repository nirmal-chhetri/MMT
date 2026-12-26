(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["markup-to-margin"] = factory();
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

  function calculate(input, mode = 'Markup % → Margin %') {
    const t = checkStr(input, 'Enter a percentage (e.g., 50%).');
    const [pct] = parseNums(t, 1, 1, 'Enter 1 percentage value.');
    if (mode === 'Margin % → Markup %') {
      if (pct < 0 || pct >= 100) throw new Error('Gross margin must be in [0%, 100%).');
      const markupPct = cz((pct / (100 - pct)) * 100);
      return { mode, marginPct: pct, markupPct, multiplier: cz(1 + markupPct / 100) };
    }
    if (pct < 0) throw new Error('Markup cannot be negative.');
    const marginPct = cz((pct / (100 + pct)) * 100);
    return { mode, markupPct: pct, marginPct, multiplier: cz(1 + pct / 100) };
  }
  function format(input, mode = 'Markup % → Margin %') {
    const r = calculate(input, mode);
    return [
      'Markup on cost   : ' + fmt(r.markupPct, 4) + '%',
      'Gross margin     : ' + fmt(r.marginPct, 4) + '%',
      'Price multiplier : ' + fmt(r.multiplier, 4) + '× cost'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "50%",
      modes: ["Markup % → Margin %","Margin % → Markup %"],
      code: true,
      placeholder: "Enter percentage (e.g., 50% markup or 33.33% margin)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

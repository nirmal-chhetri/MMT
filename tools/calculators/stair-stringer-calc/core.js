(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["stair-stringer-calc"] = factory();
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
    const t = checkStr(input, 'Enter "totalRise_in" (optional: treadDepth_in, targetRiser_in), e.g., 108, 10.');
    const [totalRise, tread = 10, targetRiser = 7.25] = parseNums(t, 1, 3, 'Enter 1 to 3 positive values: "totalRise_in, tread_in, targetRiser_in".');
    if (totalRise <= 0 || tread <= 0 || targetRiser <= 0) throw new Error('All measurements must be > 0.');
    const risers = Math.max(1, Math.round(totalRise / targetRiser));
    const actualRiser = cz(totalRise / risers);
    const treads = Math.max(0, risers - 1);
    const totalRun = cz(treads * tread);
    const stringerLen = cz(Math.hypot(totalRise, totalRun));
    const angleDeg = totalRun > 0 ? cz((Math.atan2(totalRise, totalRun) * 180) / Math.PI) : 90;
    return { totalRise, risers, treads, actualRiser, treadDepth: tread, totalRun, stringerLen, angleDeg, ircCompliant: actualRiser <= 7.75 && tread >= 10 };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Risers / Treads  : ' + r.risers + ' risers @ ' + fmt(r.actualRiser, 3) + ' in | ' + r.treads + ' treads @ ' + fmt(r.treadDepth, 2) + ' in',
      'Total run        : ' + fmt(r.totalRun, 2) + ' in',
      'Stringer length  : ' + fmt(r.stringerLen, 2) + ' in (' + fmt(r.angleDeg, 2) + '°)',
      'IRC check        : ' + (r.ircCompliant ? 'PASS (riser <= 7.75", tread >= 10")' : 'Check local building code')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "108, 10",
      modes: ["Total Rise (in) & Tread Depth (in)"],
      code: true,
      placeholder: "Enter \"totalRise_in\" (optional 2nd: treadDepth_in, default 10, 3rd: targetRiser=7.25)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

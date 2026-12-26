(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["future-value"] = factory();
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
    const t = checkStr(input, 'Enter "presentValue, rate%, periods" (optional 4th: periodicContrib), e.g., 10000, 6%, 10, 500.');
    const [pv, ratePct, periods, pmt = 0] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "presentValue, rate%, periods" (optional periodicContrib).');
    if (periods < 0 || periods > 1000 || ratePct <= -100 || ratePct > 1000) {
      throw new Error('Rate must be > -100% and periods in [0, 1000].');
    }
    const i = ratePct / 100;
    const growth = Math.pow(1 + i, periods);
    const fvLump = cz(pv * growth);
    const fvContrib = i === 0 ? cz(pmt * periods) : cz(pmt * ((growth - 1) / i));
    const futureValue = cz(fvLump + fvContrib);
    const totalContributed = cz(pv + pmt * periods);
    return { presentValue: pv, ratePct, periods, periodicContrib: pmt, fvLump, fvContrib, futureValue, totalContributed, interestEarned: cz(futureValue - totalContributed) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Starting value   : ' + fm(r.presentValue),
      'Periodic contrib : ' + fm(r.periodicContrib) + ' × ' + fmt(r.periods, 2) + ' @ ' + fmt(r.ratePct, 3) + '%',
      'Total contributed: ' + fm(r.totalContributed),
      'Interest earned  : ' + fm(r.interestEarned),
      'Future value     : ' + fm(r.futureValue)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10000, 6%, 10, 500",
      modes: ["Future Value"],
      code: true,
      placeholder: "Enter \"presentValue, rate%, periods\" (optional 4th: periodicContrib)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

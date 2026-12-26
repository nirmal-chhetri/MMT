(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["half-life-decay"] = factory();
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

  function calculate(input, mode = 'Remaining Amount (N0, time, halfLife)') {
    const t = checkStr(input, 'Enter "N0, elapsedTime, halfLife" (e.g., 100, 15, 5).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 values for exponential decay.');
    if (mode.startsWith('Solve Half-Life')) {
      const [n0, n, time] = [a, b, c];
      if (n0 <= 0 || n <= 0 || n >= n0 || time <= 0) throw new Error('Require N0 > N > 0 and elapsed time > 0.');
      const halfLife = cz((time * Math.LN2) / Math.log(n0 / n));
      const lambda = cz(Math.LN2 / halfLife);
      return { mode, n0, remaining: n, time, halfLife, lambda, meanLifetime: cz(1 / lambda), halfLivesElapsed: cz(time / halfLife) };
    }
    const [n0, time, halfLife] = [a, b, c];
    if (n0 < 0 || time < 0 || halfLife <= 0) throw new Error('Require N0 >= 0, elapsed time >= 0, and half-life > 0.');
    const halfLivesElapsed = cz(time / halfLife);
    const remaining = cz(n0 * Math.pow(0.5, halfLivesElapsed));
    const lambda = cz(Math.LN2 / halfLife);
    return { mode, n0, remaining, decayed: cz(n0 - remaining), time, halfLife, lambda, meanLifetime: cz(1 / lambda), halfLivesElapsed };
  }
  function format(input, mode = 'Remaining Amount (N0, time, halfLife)') {
    const r = calculate(input, mode);
    return [
      'Remaining N(t)   : ' + fmt(r.remaining, 6) + ' (' + fmt(r.halfLivesElapsed, 4) + ' half-lives)',
      'Half-life (t½)   : ' + fmt(r.halfLife, 6),
      'Decay const (λ)  : ' + fmt(r.lambda, 6) + ' / time unit',
      'Mean lifetime (τ): ' + fmt(r.meanLifetime, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "100, 15, 5",
      modes: ["Remaining Amount (N0, time, halfLife)","Solve Half-Life (N0, N, time)"],
      code: true,
      placeholder: "Enter \"N0, elapsedTime, halfLife\" (e.g., 100, 15, 5)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["transformer-turns"] = factory();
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

  function calculate(input, mode = 'Solve Secondary V (Vp, Np, Ns)') {
    const t = checkStr(input, 'Enter "Vp, Np, Ns" (e.g., 120, 1000, 100).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 positive values for the transformer.');
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('All voltage and turn values must be > 0.');
    let vp, vs, np, ns;
    if (mode.startsWith('Solve Secondary Turns')) { vp = a; vs = b; np = c; ns = cz((np * vs) / vp); }
    else { vp = a; np = b; ns = c; vs = cz((vp * ns) / np); }
    const ratio = cz(np / ns);
    const kind = Math.abs(ratio - 1) < 1e-9 ? 'Isolation (1:1)' : ratio > 1 ? 'Step-down' : 'Step-up';
    return { mode, vp, vs, np, ns, turnsRatio: ratio, impedanceRatio: cz(ratio * ratio), kind };
  }
  function format(input, mode = 'Solve Secondary V (Vp, Np, Ns)') {
    const r = calculate(input, mode);
    return [
      'Type             : ' + r.kind + ' (' + fmt(r.turnsRatio, 4) + ' : 1)',
      'Primary / Sec V  : ' + fmt(r.vp, 4) + ' V → ' + fmt(r.vs, 4) + ' V',
      'Turns (Np / Ns)  : ' + fmt(r.np, 2) + ' / ' + fmt(r.ns, 2),
      'Impedance ratio  : ' + fmt(r.impedanceRatio, 4) + ' : 1 (Zp/Zs)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "120, 1000, 100",
      modes: ["Solve Secondary V (Vp, Np, Ns)","Solve Secondary Turns Ns (Vp, Vs, Np)"],
      code: true,
      placeholder: "Enter \"primaryV, primaryTurns, secondaryTurns\" (e.g., 120, 1000, 100)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

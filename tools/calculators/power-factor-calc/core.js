(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["power-factor-calc"] = factory();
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
    const t = checkStr(input, 'Enter "realPower_kW, apparentPower_kVA" (optional 3rd: targetPF), e.g., 80, 100, 0.95.');
    const [kw, kva, targetPf = 0.95] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "real_kW, apparent_kVA, targetPF".');
    if (kw < 0 || kva <= 0 || kw > kva) throw new Error('Require kVA > 0 and 0 <= kW <= kVA.');
    if (targetPf <= 0 || targetPf > 1) throw new Error('Target PF must be in (0, 1].');
    const pf = cz(kw / kva);
    const angleRad = Math.acos(Math.max(-1, Math.min(1, pf)));
    const angleDeg = cz((angleRad * 180) / Math.PI);
    const kvar = cz(Math.sqrt(Math.max(0, kva * kva - kw * kw)));
    const targetKvar = kw * Math.tan(Math.acos(targetPf));
    const correctionKvar = cz(Math.max(0, kvar - targetKvar));
    return { kw, kva, pf, angleDeg, kvar, targetPf, correctionKvar };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Power factor     : ' + fmt(r.pf, 4) + ' (φ = ' + fmt(r.angleDeg, 2) + '°)',
      'Reactive (Q)     : ' + fmt(r.kvar, 4) + ' kVAR',
      'Capacitor needed : ' + fmt(r.correctionKvar, 4) + ' kVAR (to reach PF ' + fmt(r.targetPf, 2) + ')'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "80, 100, 0.95",
      modes: ["From Real kW & Apparent kVA"],
      code: true,
      placeholder: "Enter \"realPower_kW, apparentPower_kVA\" (optional 3rd: targetPF, default 0.95)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

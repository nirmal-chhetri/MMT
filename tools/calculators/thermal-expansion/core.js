(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["thermal-expansion"] = factory();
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

  const CTE = { 'Steel (α=12e-6)': 12e-6, 'Aluminum (α=23.1e-6)': 23.1e-6, 'Copper (α=16.5e-6)': 16.5e-6 };
  function calculate(input, mode = 'Custom α (L0, ΔT, α /°C)') {
    const t = checkStr(input, 'Enter "length_m, deltaT_C" (plus α in Custom mode), e.g., 10, 50, 12e-6.');
    const nums = parseNums(t, 2, 3, 'Enter 2 values ("L0, ΔT") or 3 values ("L0, ΔT, α").');
    const [L0, dT] = nums;
    const alpha = nums.length === 3 ? nums[2] : CTE[mode];
    if (L0 <= 0 || !Number.isFinite(alpha) || alpha < 0) throw new Error('Initial length must be > 0 and α >= 0.');
    const dL = cz(alpha * L0 * dT);
    const finalL = cz(L0 + dL);
    return { mode, L0, deltaT: dT, alpha, deltaLM: dL, deltaLMm: cz(dL * 1000), finalLM: finalL, strainPct: cz((dL / L0) * 100) };
  }
  function format(input, mode = 'Custom α (L0, ΔT, α /°C)') {
    const r = calculate(input, mode);
    return [
      'Expansion (ΔL)   : ' + fmt(r.deltaLMm, 4) + ' mm (' + fmt(r.deltaLM, 6) + ' m)',
      'Final length     : ' + fmt(r.finalLM, 6) + ' m',
      'Thermal strain   : ' + fmt(r.strainPct, 5) + '%'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10, 50, 12e-6",
      modes: ["Custom α (L0, ΔT, α /°C)","Steel (α=12e-6)","Aluminum (α=23.1e-6)","Copper (α=16.5e-6)"],
      code: true,
      placeholder: "Enter \"length_m, deltaT_C\" (plus α in Custom mode, e.g., 10, 50, 12e-6)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

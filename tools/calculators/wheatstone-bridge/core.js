(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["wheatstone-bridge"] = factory();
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

  function calculate(input, mode = 'Balanced Unknown Rx (R1, R2, R3)') {
    const t = checkStr(input, 'Enter "R1, R2, R3" (e.g., 1000, 2000, 1500) or "R1, R2, R3, R4, Vin".');
    if (mode.startsWith('Bridge Output')) {
      const [r1, r2, r3, r4, vin] = parseNums(t, 5, 5, 'Enter 5 values: "R1, R2, R3, R4, Vin".');
      if (r1 <= 0 || r2 <= 0 || r3 <= 0 || r4 <= 0) throw new Error('All resistor values must be > 0.');
      const vg = cz(vin * (r2 / (r1 + r2) - r4 / (r3 + r4)));
      return { mode, r1, r2, r3, r4, vin, bridgeVoltageV: vg, balanced: Math.abs(vg) < 1e-12 };
    }
    const [r1, r2, r3] = parseNums(t, 3, 3, 'Enter 3 positive resistances: "R1, R2, R3".');
    if (r1 <= 0 || r2 <= 0 || r3 <= 0) throw new Error('All resistor values must be > 0.');
    const rx = cz((r3 * r2) / r1);
    return { mode, r1, r2, r3, rx };
  }
  function format(input, mode = 'Balanced Unknown Rx (R1, R2, R3)') {
    const r = calculate(input, mode);
    if (mode.startsWith('Bridge Output')) {
      return ['Bridge Vg        : ' + fmt(r.bridgeVoltageV, 6) + ' V', 'Status           : ' + (r.balanced ? 'Balanced (0 V)' : 'Unbalanced')].join('\n');
    }
    return ['Balanced Rx      : ' + fmt(r.rx, 6) + ' Ω', 'Formula          : Rx = R3 × (R2 / R1)'].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1000, 2000, 1500",
      modes: ["Balanced Unknown Rx (R1, R2, R3)","Bridge Output Vg (R1, R2, R3, R4, Vin)"],
      code: true,
      placeholder: "Enter \"R1, R2, R3\" (balanced Rx) or \"R1, R2, R3, R4, Vin\"…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

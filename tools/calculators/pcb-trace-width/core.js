(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pcb-trace-width"] = factory();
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

  function traceFor(current, dT, oz, k) {
    const areaMils2 = Math.pow(current / (k * Math.pow(dT, 0.44)), 1 / 0.725);
    const thicknessMil = oz * 1.378;
    const widthMil = areaMils2 / thicknessMil;
    return { areaMils2: cz(areaMils2), widthMil: cz(widthMil), widthMm: cz(widthMil * 0.0254) };
  }
  function calculate(input, mode = 'External Layer (k=0.048)') {
    const t = checkStr(input, 'Enter "current_A, tempRise_C" (optional 3rd: copper_oz), e.g., 2, 10, 1.');
    const [current, dT, oz = 1] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "current_A, tempRise_C" (optional copper_oz).');
    if (current <= 0 || dT <= 0 || oz <= 0 || oz > 20) {
      throw new Error('Current and temperature rise must be > 0, and copper weight in (0, 20] oz/ft².');
    }
    const external = traceFor(current, dT, oz, 0.048);
    const internal = traceFor(current, dT, oz, 0.024);
    const primary = mode.startsWith('Internal') ? internal : external;
    return { mode, current, tempRiseC: dT, copperOz: oz, widthMil: primary.widthMil, widthMm: primary.widthMm, areaMils2: primary.areaMils2, external, internal };
  }
  function format(input, mode = 'External Layer (k=0.048)') {
    const r = calculate(input, mode);
    return [
      'Inputs           : ' + fmt(r.current, 3) + ' A, ΔT = ' + fmt(r.tempRiseC, 2) + ' °C, ' + fmt(r.copperOz, 2) + ' oz Cu',
      'Selected width   : ' + fmt(r.widthMil, 3) + ' mil (' + fmt(r.widthMm, 4) + ' mm)',
      'Cross-section    : ' + fmt(r.areaMils2, 3) + ' mil²',
      'External layer   : ' + fmt(r.external.widthMil, 3) + ' mil (' + fmt(r.external.widthMm, 4) + ' mm)',
      'Internal layer   : ' + fmt(r.internal.widthMil, 3) + ' mil (' + fmt(r.internal.widthMm, 4) + ' mm)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "2, 10, 1",
      modes: ["External Layer (k=0.048)","Internal Layer (k=0.024)"],
      code: true,
      placeholder: "Enter \"current_A, tempRise_C\" (optional 3rd: copper_oz, default 1)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

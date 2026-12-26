(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["voltage-drop-wire"] = factory();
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

  function calculate(input, mode = 'Copper (1-phase / DC)') {
    const t = checkStr(input, 'Enter "voltage_V, current_A, oneWayFeet, awgGauge" (e.g., 120, 15, 100, 12).');
    const [volts, amps, feet, awg] = parseNums(t, 4, 4, 'Enter 4 values: "voltage_V, current_A, oneWayFeet, awgGauge".');
    if (volts <= 0 || amps < 0 || feet < 0 || !Number.isInteger(awg) || awg < -3 || awg > 40) {
      throw new Error('Voltage must be > 0, current/distance >= 0, and AWG an integer -3..40.');
    }
    const rho = mode.startsWith('Aluminum') ? 2.82e-8 : 1.7241e-8;
    const dMm = 0.127 * Math.pow(92, (36 - awg) / 39);
    const areaM2 = (Math.PI / 4) * Math.pow(dMm * 1e-3, 2);
    const lengthM = feet * 0.3048;
    const factor = mode.includes('3-phase') ? Math.sqrt(3) : 2;
    const dropV = cz((factor * lengthM * amps * rho) / areaM2);
    const dropPct = cz((dropV / volts) * 100);
    const loadV = cz(Math.max(0, volts - dropV));
    return { mode, volts, amps, feet, awg, dropV, dropPct, loadV, necOk: dropPct <= 3 };
  }
  function format(input, mode = 'Copper (1-phase / DC)') {
    const r = calculate(input, mode);
    return [
      'Voltage drop     : ' + fmt(r.dropV, 4) + ' V (' + fmt(r.dropPct, 2) + '%)',
      'Voltage at load  : ' + fmt(r.loadV, 4) + ' V (from ' + fmt(r.volts, 2) + ' V)',
      'NEC 3% branch    : ' + (r.necOk ? 'PASS (<= 3%)' : 'EXCEEDS 3% target')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "120, 15, 100, 12",
      modes: ["Copper (1-phase / DC)","Aluminum (1-phase / DC)","Copper (3-phase)"],
      code: true,
      placeholder: "Enter \"voltage_V, current_A, oneWayFeet, awgGauge\" (e.g., 120, 15, 100, 12)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ideal-gas-law"] = factory();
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

  const R = 8.314462618;
  function calculate(input, mode = 'Solve P in kPa (n mol, T K, V L)') {
    const t = checkStr(input, 'Enter 3 positive values for the selected PV = nRT mode (e.g., 1, 273.15, 22.414).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 positive numbers for PV = nRT.');
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('All three PV = nRT inputs must be strictly greater than 0.');
    let P, V, n, T;
    if (mode === 'Solve V in L (n mol, T K, P kPa)') {
      n = a; T = b; P = c; V = cz((n * R * T) / P);
    } else if (mode === 'Solve n in mol (P kPa, V L, T K)') {
      P = a; V = b; T = c; n = cz((P * V) / (R * T));
    } else if (mode === 'Solve T in K (P kPa, V L, n mol)') {
      P = a; V = b; n = c; T = cz((P * V) / (n * R));
    } else {
      n = a; T = b; V = c; P = cz((n * R * T) / V);
    }
    return { mode, pressureKpa: P, pressureAtm: cz(P / 101.325), volumeL: V, moles: n, tempK: T, tempC: cz(T - 273.15) };
  }
  function format(input, mode = 'Solve P in kPa (n mol, T K, V L)') {
    const r = calculate(input, mode);
    return [
      'Pressure (P)     : ' + fmt(r.pressureKpa, 6) + ' kPa (' + fmt(r.pressureAtm, 6) + ' atm)',
      'Volume (V)       : ' + fmt(r.volumeL, 6) + ' L',
      'Amount (n)       : ' + fmt(r.moles, 6) + ' mol',
      'Temperature (T)  : ' + fmt(r.tempK, 4) + ' K (' + fmt(r.tempC, 4) + ' °C)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1, 273.15, 22.414",
      modes: ["Solve P in kPa (n mol, T K, V L)","Solve V in L (n mol, T K, P kPa)","Solve n in mol (P kPa, V L, T K)","Solve T in K (P kPa, V L, n mol)"],
      code: true,
      placeholder: "Enter 3 values matching selected mode (e.g., 1, 273.15, 22.414)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

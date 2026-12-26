(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sig-figs-round"] = factory();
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

  function countSigFigs(raw) {
    const s = raw.trim().replace(/^[+-]/, '');
    const mant = s.split(/e/i)[0];
    if (/^0+(?:\.0*)?$/.test(mant)) return mant.includes('.') ? Math.max(1, mant.replace(/^0*\./, '').length) : 1;
    if (mant.includes('.')) return mant.replace('.', '').replace(/^0+/, '').length;
    return mant.replace(/^0+/, '').replace(/0+$/, '').length;
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter "number" or "number, sigFigs" (e.g., 0.004560, 3).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 1 || parts.length > 2) throw new Error('Enter "number" or "number, sigFigs".');
    const rawNum = parts[0].replace(/,/g, '');
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(rawNum)) throw new Error('Invalid number: "' + parts[0] + '".');
    const val = cz(Number(rawNum));
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    const inputSigFigs = countSigFigs(rawNum);
    const target = parts.length === 2 ? parseNumToken(parts[1]) : inputSigFigs;
    if (!Number.isInteger(target) || target < 1 || target > 15) throw new Error('Target significant figures must be an integer 1–15.');
    const rounded = val === 0 ? '0' : Number(val.toPrecision(target)).toPrecision(target);
    const scientific = val === 0 ? '0' : val.toExponential(target - 1);
    return { raw: rawNum, value: val, inputSigFigs, targetSigFigs: target, rounded, scientific };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Input sig figs   : ' + r.inputSigFigs,
      'Rounded (' + r.targetSigFigs + ' sf)  : ' + r.rounded,
      'Scientific       : ' + r.scientific
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "0.004560, 3",
      modes: ["Count & Round Sig Figs"],
      code: true,
      placeholder: "Enter \"number\" or \"number, targetSigFigs\" (e.g., 0.004560, 3)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

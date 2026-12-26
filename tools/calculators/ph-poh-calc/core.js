(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ph-poh-calc"] = factory();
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

  function calculate(input, mode = 'From pH') {
    const t = checkStr(input, 'Enter a pH, pOH, or ion concentration (e.g., 3.5).');
    const [val] = parseNums(t, 1, 1, 'Enter 1 value for the selected pH/pOH mode.');
    let ph, poh, hConc, ohConc;
    if (mode === 'From pOH') {
      if (val < -2 || val > 16) throw new Error('pOH must be in [-2, 16].');
      poh = val; ph = cz(14 - poh); hConc = Math.pow(10, -ph); ohConc = Math.pow(10, -poh);
    } else if (mode === 'From [H+] (mol/L)') {
      if (val <= 0) throw new Error('[H+] concentration must be > 0.');
      hConc = val; ph = cz(-Math.log10(hConc)); poh = cz(14 - ph); ohConc = 1e-14 / hConc;
    } else if (mode === 'From [OH-] (mol/L)') {
      if (val <= 0) throw new Error('[OH-] concentration must be > 0.');
      ohConc = val; poh = cz(-Math.log10(ohConc)); ph = cz(14 - poh); hConc = 1e-14 / ohConc;
    } else {
      if (val < -2 || val > 16) throw new Error('pH must be in [-2, 16].');
      ph = val; poh = cz(14 - ph); hConc = Math.pow(10, -ph); ohConc = Math.pow(10, -poh);
    }
    const nature = Math.abs(ph - 7) < 1e-6 ? 'Neutral' : ph < 7 ? 'Acidic' : 'Basic (alkaline)';
    return { mode, ph, poh, hConc: cz(hConc), ohConc: cz(ohConc), nature };
  }
  function format(input, mode = 'From pH') {
    const r = calculate(input, mode);
    return [
      'pH / pOH         : pH = ' + fmt(r.ph, 4) + ', pOH = ' + fmt(r.poh, 4),
      '[H+] (mol/L)     : ' + fmt(r.hConc, 6) + ' M',
      '[OH-] (mol/L)    : ' + fmt(r.ohConc, 6) + ' M',
      'Classification   : ' + r.nature
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "3.5",
      modes: ["From pH","From pOH","From [H+] (mol/L)","From [OH-] (mol/L)"],
      code: true,
      placeholder: "Enter pH (0–14), pOH, or molar concentration (e.g., 3.5 or 1e-4)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

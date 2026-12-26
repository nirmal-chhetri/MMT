(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["molarity-calc"] = factory();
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

  function calculate(input, mode = 'Solve Molarity (mass g, molarMass g/mol, vol L)') {
    const t = checkStr(input, 'Enter 3 positive values (e.g., 58.44, 58.44, 1).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 positive values for molarity.');
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('All three values must be greater than 0.');
    let massG, molarMass, volumeL, molarity, moles;
    if (mode.startsWith('Solve Mass')) {
      molarity = a; molarMass = b; volumeL = c; moles = cz(molarity * volumeL); massG = cz(moles * molarMass);
    } else if (mode.startsWith('Solve Volume')) {
      massG = a; molarMass = b; molarity = c; moles = cz(massG / molarMass); volumeL = cz(moles / molarity);
    } else {
      massG = a; molarMass = b; volumeL = c; moles = cz(massG / molarMass); molarity = cz(moles / volumeL);
    }
    return { mode, massG, molarMass, volumeL, moles, molarity, mmolPerL: cz(molarity * 1000) };
  }
  function format(input, mode = 'Solve Molarity (mass g, molarMass g/mol, vol L)') {
    const r = calculate(input, mode);
    return [
      'Molarity (M)     : ' + fmt(r.molarity, 6) + ' mol/L (' + fmt(r.mmolPerL, 3) + ' mM)',
      'Moles (n)        : ' + fmt(r.moles, 6) + ' mol',
      'Solute mass      : ' + fmt(r.massG, 6) + ' g',
      'Solution volume  : ' + fmt(r.volumeL, 6) + ' L'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "58.44, 58.44, 1",
      modes: ["Solve Molarity (mass g, molarMass g/mol, vol L)","Solve Mass g (molarity M, molarMass, vol L)","Solve Volume L (mass g, molarMass, molarity M)"],
      code: true,
      placeholder: "Enter \"mass_g, molarMass_g_mol, volume_L\" (e.g., 58.44, 58.44, 1)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

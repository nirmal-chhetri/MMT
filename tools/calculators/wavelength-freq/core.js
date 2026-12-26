(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["wavelength-freq"] = factory();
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

  const C = 299792458;
  const H_EV_S = 4.135667696e-15;
  function calculate(input, mode = 'Light/RF: Freq (Hz) → Wavelength') {
    const t = checkStr(input, 'Enter frequency in Hz or wavelength in meters (e.g., 100000000).');
    const nums = parseNums(t, 1, 2, 'Enter 1 or 2 positive values: "value" (optional waveSpeed m/s).');
    const val = nums[0];
    const isSound = mode.startsWith('Sound');
    const speed = nums.length === 2 ? nums[1] : (isSound ? 343 : C);
    if (val <= 0 || speed <= 0) throw new Error('Input value and wave speed must be greater than 0.');
    let freqHz, wavelengthM;
    if (mode.includes('Wavelength (m) → Freq')) {
      wavelengthM = val; freqHz = cz(speed / wavelengthM);
    } else {
      freqHz = val; wavelengthM = cz(speed / freqHz);
    }
    const periodS = cz(1 / freqHz);
    const photonEv = !isSound && speed === C ? cz(H_EV_S * freqHz) : null;
    return { mode, speed, freqHz, freqMhz: cz(freqHz / 1e6), wavelengthM, wavelengthNm: cz(wavelengthM * 1e9), periodS, photonEv };
  }
  function format(input, mode = 'Light/RF: Freq (Hz) → Wavelength') {
    const r = calculate(input, mode);
    const lines = [
      'Wave speed (v)   : ' + fmt(r.speed, 4) + ' m/s',
      'Frequency (f)    : ' + fmt(r.freqHz, 6) + ' Hz (' + fmt(r.freqMhz, 6) + ' MHz)',
      'Wavelength (λ)   : ' + fmt(r.wavelengthM, 6) + ' m (' + fmt(r.wavelengthNm, 4) + ' nm)',
      'Period (T = 1/f) : ' + fmt(r.periodS, 6) + ' s'
    ];
    if (r.photonEv !== null) lines.push('Photon energy    : ' + fmt(r.photonEv, 6) + ' eV');
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "100000000",
      modes: ["Light/RF: Freq (Hz) → Wavelength","Light/RF: Wavelength (m) → Freq","Sound (343 m/s): Freq (Hz) → Wavelength"],
      code: true,
      placeholder: "Enter frequency (Hz) or wavelength (m), optional 2nd: custom wave speed (m/s)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

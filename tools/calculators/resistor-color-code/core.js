(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["resistor-color-code"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const COLORS = ['black','brown','red','orange','yellow','green','blue','violet','grey','white'];
  const DIGIT = Object.assign(Object.create(null), {
    black: 0, brown: 1, red: 2, orange: 3, yellow: 4, green: 5, blue: 6, violet: 7, purple: 7, grey: 8, gray: 8, white: 9
  });
  const MULT = Object.assign(Object.create(null), {
    black: 1, brown: 10, red: 100, orange: 1e3, yellow: 1e4, green: 1e5, blue: 1e6, violet: 1e7, purple: 1e7,
    grey: 1e8, gray: 1e8, white: 1e9, gold: 0.1, silver: 0.01
  });
  const TOL = Object.assign(Object.create(null), {
    brown: 1, red: 2, green: 0.5, blue: 0.25, violet: 0.1, purple: 0.1, grey: 0.05, gray: 0.05, gold: 5, silver: 10
  });

  function fmtOhms(r) {
    if (r >= 1e6) return Number((r / 1e6).toFixed(4)) + ' MΩ';
    if (r >= 1e3) return Number((r / 1e3).toFixed(4)) + ' kΩ';
    return Number(r.toFixed(4)) + ' Ω';
  }

  function decode(input) {
    const bands = input.toLowerCase().split(/[\s,;\-]+/).filter(Boolean);
    if (bands.length !== 4 && bands.length !== 5) {
      throw new Error('Enter 4 or 5 color bands (e.g., brown, black, red, gold).');
    }
    const sigCount = bands.length === 4 ? 2 : 3;
    let sig = 0;
    for (let i = 0; i < sigCount; i++) {
      if (DIGIT[bands[i]] === undefined) throw new Error('Invalid digit color "' + bands[i] + '" at band ' + (i + 1) + '.');
      sig = sig * 10 + DIGIT[bands[i]];
    }
    const mult = MULT[bands[sigCount]];
    if (mult === undefined) throw new Error('Invalid multiplier color "' + bands[sigCount] + '".');
    const tol = TOL[bands[sigCount + 1]];
    if (tol === undefined) throw new Error('Invalid tolerance color "' + bands[sigCount + 1] + '".');
    const ohms = sig * mult;
    return {
      kind: 'decode', bands: bands.length, ohms, formatted: fmtOhms(ohms),
      tolerancePct: tol, minOhms: ohms * (1 - tol / 100), maxOhms: ohms * (1 + tol / 100)
    };
  }

  function encode(input) {
    const m = /^(\d+(?:\.\d+)?)\s*([kKmM]?)\s*(?:ohm|ohms|ω)?$/i.exec(input.trim());
    if (!m) throw new Error('Enter a resistance value (e.g., 470, 4.7k, or 1M).');
    const scale = m[2].toLowerCase() === 'k' ? 1e3 : m[2].toLowerCase() === 'm' ? 1e6 : 1;
    const ohms = Number(m[1]) * scale;
    if (!Number.isFinite(ohms) || ohms < 0.1 || ohms > 9.99e11) {
      throw new Error('Resistance must be between 0.1 Ω and 999 GΩ.');
    }
    const makeBands = (digits) => {
      const exp = Math.floor(Math.log10(ohms)) - (digits - 1);
      let mant = Math.round(ohms / Math.pow(10, exp));
      let e = exp;
      if (mant >= Math.pow(10, digits)) { mant = Math.round(mant / 10); e += 1; }
      const multName = e === -1 ? 'gold' : e === -2 ? 'silver' : COLORS[e];
      if (!multName) return null;
      const dStr = String(mant).padStart(digits, '0');
      return [...dStr].map(ch => COLORS[Number(ch)]).concat([multName, digits === 2 ? 'gold' : 'brown']);
    };
    return { kind: 'encode', ohms, formatted: fmtOhms(ohms), band4: makeBands(2), band5: makeBands(3) };
  }

  function calculate(input, mode = 'Auto') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter color bands (brown, black, red, gold) or ohms (4.7k).');
    if (mode === 'Ohms → Color Bands') return encode(t);
    if (mode === 'Color Bands → Ohms') return decode(t);
    return /^\d/.test(t) ? encode(t) : decode(t);
  }

  function format(input, mode = 'Auto') {
    const r = calculate(input, mode);
    if (r.kind === 'encode') {
      return [
        'Resistance       : ' + r.formatted,
        '4-band (±5%)     : ' + (r.band4 ? r.band4.join(' - ') : 'N/A'),
        '5-band (±1%)     : ' + (r.band5 ? r.band5.join(' - ') : 'N/A')
      ].join('\n');
    }
    return [
      'Resistance       : ' + r.formatted + ' ±' + r.tolerancePct + '%',
      'Exact value      : ' + r.ohms + ' Ω',
      'Min value        : ' + fmtOhms(r.minOhms),
      'Max value        : ' + fmtOhms(r.maxOhms)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: 'yellow, violet, brown, gold',
      modes: ['Auto', 'Color Bands → Ohms', 'Ohms → Color Bands'],
      code: true,
      placeholder: 'Enter bands (yellow, violet, brown, gold) or ohms (4.7k)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

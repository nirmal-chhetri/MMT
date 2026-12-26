(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["decibel-calculator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fmt = n => String(cz(Number(cz(n).toFixed(6))));

  function calculate(input, mode = 'dB → Ratios') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter a value (e.g., 3, 20 dBm, or ratio 2).');
    const s = t.replace(/(?:dbm|db|mw|w)$/i, '').replace(/,/g, '').trim();
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/.test(s)) throw new Error('Enter a valid finite number.');
    const v = Number(s);
    if (!Number.isFinite(v)) throw new Error('Enter a finite number.');

    if (mode === 'Power Ratio → dB') {
      if (v <= 0) throw new Error('Power ratio must be greater than 0.');
      return { mode, ratio: v, db: cz(10 * Math.log10(v)) };
    }
    if (mode === 'Voltage Ratio → dB') {
      if (v <= 0) throw new Error('Voltage ratio must be greater than 0.');
      return { mode, ratio: v, db: cz(20 * Math.log10(v)) };
    }
    if (mode === 'dBm → mW / W') {
      const mw = Math.pow(10, v / 10);
      if (!Number.isFinite(mw)) throw new Error('dBm value out of numeric range.');
      return { mode, dbm: cz(v), mw: cz(mw), watts: cz(mw / 1000) };
    }
    if (mode === 'mW → dBm') {
      if (v <= 0) throw new Error('Power in mW must be greater than 0.');
      return { mode, mw: v, watts: cz(v / 1000), dbm: cz(10 * Math.log10(v)) };
    }
    const powerRatio = Math.pow(10, v / 10);
    const voltageRatio = Math.pow(10, v / 20);
    if (!Number.isFinite(powerRatio)) throw new Error('dB value out of numeric range.');
    return { mode, db: cz(v), powerRatio: cz(powerRatio), voltageRatio: cz(voltageRatio) };
  }

  function format(input, mode = 'dB → Ratios') {
    const r = calculate(input, mode);
    if (mode === 'Power Ratio → dB') {
      return ['Power ratio      : ' + fmt(r.ratio) + '×', 'Gain / loss (dB) : ' + fmt(r.db) + ' dB'].join('\n');
    }
    if (mode === 'Voltage Ratio → dB') {
      return ['Voltage ratio    : ' + fmt(r.ratio) + '×', 'Gain / loss (dB) : ' + fmt(r.db) + ' dB'].join('\n');
    }
    if (mode === 'dBm → mW / W' || mode === 'mW → dBm') {
      return ['Level (dBm)      : ' + fmt(r.dbm) + ' dBm', 'Milliwatts (mW)  : ' + fmt(r.mw) + ' mW', 'Watts (W)        : ' + fmt(r.watts) + ' W'].join('\n');
    }
    return [
      'Decibels (dB)    : ' + fmt(r.db) + ' dB',
      'Power ratio      : ' + fmt(r.powerRatio) + '×',
      'Voltage ratio    : ' + fmt(r.voltageRatio) + '×'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '3',
      modes: ['dB → Ratios', 'Power Ratio → dB', 'Voltage Ratio → dB', 'dBm → mW / W', 'mW → dBm'],
      code: true,
      placeholder: 'Enter dB, ratio, dBm, or mW (e.g., 3, 20, or 100)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

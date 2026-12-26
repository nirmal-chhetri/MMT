(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["dbm-to-watts"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fmt = n => {
    const c = cz(n);
    if (c === 0) return '0';
    if (Math.abs(c) >= 1e9 || (Math.abs(c) > 0 && Math.abs(c) < 1e-6)) return Number(c.toPrecision(8)).toExponential();
    return String(cz(Number(c.toFixed(6))));
  };

  function convert(input, mode = 'Auto (dBm default)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter RF power (e.g., 30 dBm, 0 dBW, 1 W, or 100 mW).');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(dbm|dbw|mw|w)?$/i.exec(t.replace(/,/g, ''));
    if (!m) throw new Error('Enter a valid number with optional unit: dBm, dBW, W, or mW.');
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    const suf = (m[2] || '').toLowerCase();
    let unit;
    if (suf) unit = suf;
    else if (mode === 'Watts (W)') unit = 'w';
    else if (mode === 'Milliwatts (mW)') unit = 'mw';
    else if (mode === 'dBW') unit = 'dbw';
    else unit = 'dbm';

    let dbm;
    if (unit === 'dbm') dbm = val;
    else if (unit === 'dbw') dbm = val + 30;
    else if (unit === 'mw') {
      if (val <= 0) throw new Error('Linear power in mW must be greater than 0.');
      dbm = 10 * Math.log10(val);
    } else {
      if (val <= 0) throw new Error('Linear power in Watts must be greater than 0.');
      dbm = 10 * Math.log10(val * 1000);
    }
    const mw = Math.pow(10, dbm / 10);
    const watts = mw / 1000;
    if (!Number.isFinite(mw) || !Number.isFinite(watts)) throw new Error('Value is out of representable range.');
    return { fromUnit: unit, dbm: cz(dbm), dbw: cz(dbm - 30), mw: cz(mw), watts: cz(watts) };
  }

  function format(input, mode = 'Auto (dBm default)') {
    const r = convert(input, mode);
    return [
      'dBm              : ' + fmt(r.dbm) + ' dBm',
      'dBW              : ' + fmt(r.dbw) + ' dBW',
      'Milliwatts (mW)  : ' + fmt(r.mw) + ' mW',
      'Watts (W)        : ' + fmt(r.watts) + ' W'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '30 dBm', modes: ['Auto (dBm default)', 'dBm', 'dBW', 'Watts (W)', 'Milliwatts (mW)'], code: true, placeholder: 'Enter 30 dBm, 0 dBW, 1 W, or 100 mW…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };
}));

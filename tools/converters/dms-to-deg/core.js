(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["dms-to-deg"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function convert(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter DMS (e.g., 37° 46\' 29.64" or -122d 25m 9.84s).');
    const m = /^([+-]?)(\d+(?:\.\d+)?)\s*(?:°|deg|d)\s*(\d+(?:\.\d+)?)\s*(?:'|′|min|m)(?:\s*(\d+(?:\.\d+)?)\s*(?:"|″|sec|s)?)?\s*([NSEW])?$/i.exec(t);
    if (!m) throw new Error('Use DMS format like 37° 46\' 29.64" or 45d 30m 0s.');
    const d = Number(m[2]), mn = Number(m[3]), sc = m[4] ? Number(m[4]) : 0;
    if (mn >= 60 || sc >= 60) throw new Error('Minutes and seconds must be less than 60.');
    const hemi = (m[5] || '').toUpperCase();
    const sign = (m[1] === '-' || hemi === 'S' || hemi === 'W') ? -1 : 1;
    const deg = cz(sign * (d + mn / 60 + sc / 3600));
    return { decimalDegrees: Number(deg.toFixed(8)), radians: cz(Number(((deg * Math.PI) / 180).toFixed(8))) };
  }

  function format(input) {
    const r = convert(input);
    return ['Decimal degrees  : ' + r.decimalDegrees + '°', 'Radians          : ' + r.radians + ' rad'].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '37° 46\' 29.64" N', modes: ['DMS → Decimal'], code: true, placeholder: 'Enter DMS (e.g., 37° 46\' 29.64" N or -45° 30\' 0")…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };
}));

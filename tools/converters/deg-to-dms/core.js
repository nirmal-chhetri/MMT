(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["deg-to-dms"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function convert(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim().replace(/°$/, '').replace(/,/g, '').trim();
    if (!t) throw new Error('Enter decimal degrees (e.g., 37.7749 or -122.4194).');
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(t)) throw new Error('Enter a valid decimal degree value.');
    const deg = cz(Number(t));
    if (!Number.isFinite(deg)) throw new Error('Enter a finite number.');
    const neg = deg < 0;
    const abs = Math.abs(deg);
    let d = Math.floor(abs);
    const mf = (abs - d) * 60;
    let m = Math.floor(mf);
    let s = cz((mf - m) * 60);
    if (Number(s.toFixed(2)) >= 60) { s = 0; m += 1; }
    if (m >= 60) { m = 0; d += 1; }
    const isZero = d === 0 && m === 0 && Number(s.toFixed(2)) === 0;
    const sign = neg && !isZero ? '-' : '';
    const dms = sign + d + '° ' + m + "' " + Number(s.toFixed(2)) + '"';
    return { decimalDegrees: deg, degrees: d, minutes: m, seconds: Number(s.toFixed(4)), dms };
  }

  function format(input) {
    const r = convert(input);
    return [
      'Decimal degrees  : ' + r.decimalDegrees + '°',
      'DMS              : ' + r.dms
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '37.7749', modes: ['Decimal → DMS'], code: true, placeholder: 'Enter decimal degrees (e.g., 37.7749 or -122.4194)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["hat-size-convert"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();

  function fmtEighth(n) {
    const w = Math.floor(n);
    const e = Math.round((n - w) * 8);
    if (e === 0) return String(w);
    if (e === 8) return String(w + 1);
    const map = { 1: '1/8', 2: '1/4', 3: '3/8', 4: '1/2', 5: '5/8', 6: '3/4', 7: '7/8' };
    return w + ' ' + map[e];
  }

  function convert(input, mode = 'Centimeters (cm)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim().toLowerCase();
    if (!t) throw new Error('Enter circumference in cm/in or US fitted size (e.g., 58 cm or 7 1/4 US).');
    const frac = /^(\d+)\s+(\d+)\/(\d+)\s*(us|uk)?$/.exec(t);
    let cm;
    if (frac) {
      const val = Number(frac[1]) + Number(frac[2]) / Number(frac[3]);
      const u = frac[4] || (mode === 'UK Fitted' ? 'uk' : 'us');
      const us = u === 'uk' ? val + 0.125 : val;
      cm = us * Math.PI * 2.54;
    } else {
      const m = /^(\d+(?:\.\d+)?)\s*(cm|in|us|uk)?$/.exec(t);
      if (!m) throw new Error('Enter a valid hat size (e.g., 58 cm, 22.8 in, or 7 1/4 US).');
      const val = Number(m[1]);
      const u = m[2] || (mode === 'Inches (in)' ? 'in' : mode === 'US Fitted' ? 'us' : mode === 'UK Fitted' ? 'uk' : 'cm');
      if (u === 'cm') cm = val;
      else if (u === 'in') cm = val * 2.54;
      else if (u === 'us') cm = val * Math.PI * 2.54;
      else cm = (val + 0.125) * Math.PI * 2.54;
    }
    if (cm < 50 || cm > 66) throw new Error('Head circumference out of adult range (50–66 cm).');
    const us = Math.round((cm / (Math.PI * 2.54)) * 8) / 8;
    const uk = us - 0.125;
    const label = cm < 55 ? 'XS' : cm < 56.5 ? 'S' : cm < 58.5 ? 'M' : cm < 60.5 ? 'L' : cm < 62.5 ? 'XL' : 'XXL';
    return { cm: Number(cm.toFixed(1)), inches: Number((cm / 2.54).toFixed(2)), usFitted: fmtEighth(us), ukFitted: fmtEighth(uk), label };
  }

  function format(input, mode = 'Centimeters (cm)') {
    const r = convert(input, mode);
    return ['Circumference    : ' + r.cm + ' cm (' + r.inches + ' in)', 'US fitted        : ' + r.usFitted, 'UK fitted        : ' + r.ukFitted, 'Letter size      : ' + r.label].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '58 cm', modes: ['Centimeters (cm)', 'Inches (in)', 'US Fitted', 'UK Fitted'], code: true, placeholder: 'Enter 58 cm, 22.8 in, or 7 1/4 US…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };
}));

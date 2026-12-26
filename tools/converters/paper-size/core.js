(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["paper-size"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const SIZES = Object.assign(Object.create(null), {
    a0: ['A0', 841, 1189], a1: ['A1', 594, 841], a2: ['A2', 420, 594], a3: ['A3', 297, 420],
    a4: ['A4', 210, 297], a5: ['A5', 148, 210], a6: ['A6', 105, 148], a7: ['A7', 74, 105],
    b4: ['ISO B4', 250, 353], b5: ['ISO B5', 176, 250],
    letter: ['US Letter', 215.9, 279.4], 'us letter': ['US Letter', 215.9, 279.4],
    legal: ['US Legal', 215.9, 355.6], 'us legal': ['US Legal', 215.9, 355.6],
    tabloid: ['Tabloid / Ledger', 279.4, 431.8], ledger: ['Tabloid / Ledger', 279.4, 431.8]
  });

  function convert(input, mode = 'Portrait') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter a paper size (A0–A7, Letter, Legal, Tabloid) or custom WxH mm/in.');
    const key = t.toLowerCase().replace(/\s+/g, ' ');
    let name, wMm, hMm;
    if (SIZES[key]) {
      [name, wMm, hMm] = SIZES[key];
    } else {
      const m = /^(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(mm|cm|in)?$/i.exec(key);
      if (!m) throw new Error('Unknown paper size "' + t + '". Try A0–A7, Letter, Legal, Tabloid, or 210x297mm.');
      const u = (m[3] || 'mm').toLowerCase();
      const mult = u === 'in' ? 25.4 : u === 'cm' ? 10 : 1;
      wMm = Number(m[1]) * mult;
      hMm = Number(m[2]) * mult;
      if (wMm <= 0 || hMm <= 0 || !Number.isFinite(wMm) || !Number.isFinite(hMm)) {
        throw new Error('Dimensions must be positive finite numbers.');
      }
      name = 'Custom';
    }
    if (mode === 'Landscape' && hMm > wMm) [wMm, hMm] = [hMm, wMm];
    const wIn = wMm / 25.4;
    const hIn = hMm / 25.4;
    const px = dpi => [Math.round(wIn * dpi), Math.round(hIn * dpi)];
    return {
      name,
      orientation: wMm > hMm ? 'Landscape' : 'Portrait',
      mm: [Number(wMm.toFixed(1)), Number(hMm.toFixed(1))],
      inches: [Number(wIn.toFixed(2)), Number(hIn.toFixed(2))],
      px72: px(72), px150: px(150), px300: px(300)
    };
  }

  function format(input, mode = 'Portrait') {
    const r = convert(input, mode);
    return [
      'Paper size       : ' + r.name + ' (' + r.orientation + ')',
      'Millimeters      : ' + r.mm[0] + ' × ' + r.mm[1] + ' mm',
      'Inches           : ' + r.inches[0] + ' × ' + r.inches[1] + ' in',
      'Pixels @ 72 DPI  : ' + r.px72[0] + ' × ' + r.px72[1] + ' px',
      'Pixels @ 150 DPI : ' + r.px150[0] + ' × ' + r.px150[1] + ' px',
      'Pixels @ 300 DPI : ' + r.px300[0] + ' × ' + r.px300[1] + ' px'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, SIZES, convert, format,
    panelConfig: {
      sample: 'A4',
      modes: ['Portrait', 'Landscape'],
      code: true,
      placeholder: 'Enter A0–A7, Letter, Legal, Tabloid, or custom (e.g., 8.5x11in)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

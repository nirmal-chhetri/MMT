(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["dpi-ppi"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function gcd(a, b) {
    a = Math.round(Math.abs(a)); b = Math.round(Math.abs(b));
    while (b) { const t = b; b = a % b; a = t; }
    return a || 1;
  }

  function convert(input, mode = 'Screen PPI (WxH, diagonal")') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "1920x1080, 24" (screen PPI) or "2480x3508 @ 300" (print size).');

    const isPrint = mode === 'Print Size (WxH @ DPI)' || t.includes('@');
    const m = /^(\d+(?:\.\d+)?)\s*[x×,]\s*(\d+(?:\.\d+)?)\s*[,@]\s*(\d+(?:\.\d+)?)\s*(?:in|"|dpi|ppi)?$/i.exec(t);
    if (!m) throw new Error('Use "width x height, diagonal" (1920x1080, 24) or "width x height @ dpi" (2480x3508 @ 300).');
    const w = Number(m[1]), h = Number(m[2]), third = Number(m[3]);
    if (!Number.isFinite(w) || !Number.isFinite(h) || !Number.isFinite(third) || w <= 0 || h <= 0 || third <= 0) {
      throw new Error('All dimensions and diagonal/DPI values must be greater than 0.');
    }
    const g = gcd(w, h);
    const mp = cz(Number(((w * h) / 1e6).toFixed(2)));
    if (isPrint) {
      const dpi = third;
      const wIn = cz(w / dpi), hIn = cz(h / dpi);
      return {
        kind: 'print', widthPx: w, heightPx: h, dpi, megapixels: mp,
        aspect: (w / g) + ':' + (h / g),
        widthIn: cz(Number(wIn.toFixed(2))), heightIn: cz(Number(hIn.toFixed(2))),
        widthMm: cz(Number((wIn * 25.4).toFixed(1))), heightMm: cz(Number((hIn * 25.4).toFixed(1)))
      };
    }
    const diagIn = third;
    const diagPx = Math.hypot(w, h);
    const ppi = cz(diagPx / diagIn);
    const dotPitchMm = cz(25.4 / ppi);
    return {
      kind: 'screen', widthPx: w, heightPx: h, diagonalIn: diagIn,
      ppi: cz(Number(ppi.toFixed(2))),
      dotPitchMm: cz(Number(dotPitchMm.toFixed(4))),
      megapixels: mp,
      aspect: (w / g) + ':' + (h / g)
    };
  }

  function format(input, mode = 'Screen PPI (WxH, diagonal")') {
    const r = convert(input, mode);
    if (r.kind === 'print') {
      return [
        'Pixel size       : ' + r.widthPx + ' × ' + r.heightPx + ' px (' + r.megapixels + ' MP)',
        'Print DPI        : ' + r.dpi + ' DPI',
        'Print size (in)  : ' + r.widthIn + ' × ' + r.heightIn + ' in',
        'Print size (mm)  : ' + r.widthMm + ' × ' + r.heightMm + ' mm',
        'Aspect ratio     : ' + r.aspect
      ].join('\n');
    }
    return [
      'Resolution       : ' + r.widthPx + ' × ' + r.heightPx + ' px (' + r.megapixels + ' MP)',
      'Diagonal         : ' + r.diagonalIn + ' in',
      'Pixel density    : ' + r.ppi + ' PPI',
      'Dot pitch        : ' + r.dotPitchMm + ' mm',
      'Aspect ratio     : ' + r.aspect
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: {
      sample: '1920x1080, 24',
      modes: ['Screen PPI (WxH, diagonal")', 'Print Size (WxH @ DPI)'],
      code: true,
      placeholder: '1920x1080, 24 (screen) or 2480x3508 @ 300 (print)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

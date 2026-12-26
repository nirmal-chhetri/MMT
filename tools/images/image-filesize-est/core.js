(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["image-filesize-est"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function fmtBytes(b) {
    if (b < 1024) return `${b} B`;
    if (b < 1048576) return `${(b / 1024).toFixed(1)} KiB`;
    if (b < 1073741824) return `${(b / 1048576).toFixed(2)} MiB`;
    return `${(b / 1073741824).toFixed(2)} GiB`;
  }
  function gcd(a, b) { while (b) { const t = a % b; a = b; b = t; } return a || 1; }
  function estimateImageSize(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\d{1,6})\s*[x×,\s]\s*(\d{1,6})(?:\s*[,\s]\s*(8|16)\s*(?:bit|bpc)?)?$/i.exec(input.trim());
    if (!m) throw new Error('Enter "width x height[, 8|16]" (e.g., 1920x1080 or 3840x2160, 16).');
    const width = Number(m[1]), height = Number(m[2]), bpc = m[3] ? Number(m[3]) : 8;
    if (width < 1 || height < 1 || width > 100000 || height > 100000) throw new Error('Dimensions must be between 1 and 100,000 px.');
    const pixels = width * height;
    const rawRgb = pixels * 3 * (bpc / 8);
    const rawRgba = pixels * 4 * (bpc / 8);
    const g = gcd(width, height);
    // Empirical photographic bpp ranges: PNG ~6.0 bpp, JPEG q85 ~1.2 bpp, WebP q80 ~0.85 bpp, AVIF q65 ~0.45 bpp
    const est = {
      pngPhoto: Math.round((pixels * 6.0) / 8),
      pngUiFlat: Math.round((pixels * 1.2) / 8),
      jpegQ85: Math.round((pixels * 1.2) / 8),
      webpQ80: Math.round((pixels * 0.85) / 8),
      avifQ65: Math.round((pixels * 0.45) / 8)
    };
    return {
      width, height, bitsPerChannel: bpc, pixels,
      megapixels: Number((pixels / 1e6).toFixed(3)),
      aspectRatio: `${width / g}:${height / g}`,
      rawRgbBytes: rawRgb,
      rawRgbaBytes: rawRgba,
      estimates: est
    };
  }
  function run(input, mode = 'Estimate') {
    const r = estimateImageSize(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Dimensions   : ${r.width} × ${r.height} px (${r.megapixels} MP · aspect ${r.aspectRatio} · ${r.bitsPerChannel}-bit/ch)`,
      `Raw RGB RAM  : ${fmtBytes(r.rawRgbBytes)} (${r.rawRgbBytes.toLocaleString()} B)`,
      `Raw RGBA RAM : ${fmtBytes(r.rawRgbaBytes)} (${r.rawRgbaBytes.toLocaleString()} B)`,
      '',
      'Typical encoded file size estimates (photographic content):',
      `  PNG (photo) : ~${fmtBytes(r.estimates.pngPhoto)}  (flat UI: ~${fmtBytes(r.estimates.pngUiFlat)})`,
      `  JPEG (q85)  : ~${fmtBytes(r.estimates.jpegQ85)}`,
      `  WebP (q80)  : ~${fmtBytes(r.estimates.webpQ80)}`,
      `  AVIF (q65)  : ~${fmtBytes(r.estimates.avifQ65)}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, estimateImageSize, run, panelConfig: {
    sample: '1920x1080', modes: ['Estimate', 'JSON'], code: true,
    placeholder: 'e.g., 1920x1080, 3840x2160, or 4000x3000, 16…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['image-ascii'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const RAMPS = {
    detailed: "@$B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. ",
    standard: '@%#*+=-:. ',
    blocks: '█▓▒░ ',
    minimal: '#+-. '
  };

  function pixelsToAscii(rgbaBytes, width, height, opts = {}) {
    if (!Number.isInteger(width) || width < 1 || !Number.isInteger(height) || height < 1) {
      throw new Error('Width and height must be positive integers.');
    }
    const ramp = RAMPS[opts.ramp] || RAMPS.standard;
    const invert = Boolean(opts.invert);
    const maxIdx = ramp.length - 1;
    const lines = [];
    for (let y = 0; y < height; y++) {
      let line = '';
      for (let x = 0; x < width; x++) {
        const o = (y * width + x) * 4;
        const r = rgbaBytes[o] || 0;
        const g = rgbaBytes[o + 1] || 0;
        const b = rgbaBytes[o + 2] || 0;
        const a = rgbaBytes[o + 3] === undefined ? 255 : rgbaBytes[o + 3];
        const lum = a < 16 ? 255 : (0.2126 * r + 0.7152 * g + 0.0722 * b);
        const norm = Math.max(0, Math.min(1, lum / 255));
        const val = invert ? 1 - norm : norm;
        const idx = Math.min(maxIdx, Math.max(0, Math.round(val * maxIdx)));
        line += ramp[idx];
      }
      lines.push(line);
    }
    return lines.join('\n');
  }

  return {
    RAMPS,
    pixelsToAscii
  };
}));

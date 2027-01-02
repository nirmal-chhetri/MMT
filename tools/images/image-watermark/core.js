(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['image-watermark'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const VALID_MODES = new Set(['center', 'bottom-right', 'bottom-left', 'top-right', 'top-left', 'tiled']);

  function validateWatermarkOptions(opts = {}) {
    const text = typeof opts.text === 'string' ? opts.text.trim().slice(0, 120) : '';
    if (!text) throw new Error('Enter watermark text.');
    const opacity = Number(opts.opacity);
    if (!Number.isFinite(opacity) || opacity < 10 || opacity > 100) {
      throw new Error('Opacity must be between 10% and 100%.');
    }
    const angle = Number(opts.angle);
    if (!Number.isFinite(angle) || angle < -60 || angle > 60) {
      throw new Error('Angle must be between -60° and 60°.');
    }
    const fontSize = Number(opts.fontSize);
    if (!Number.isFinite(fontSize) || fontSize < 12 || fontSize > 300) {
      throw new Error('Font size must be between 12 and 300 px.');
    }
    return { text, opacity: Math.round(opacity), angle: Math.round(angle), fontSize: Math.round(fontSize) };
  }

  function computeWatermarkPlacements(w, h, mode = 'bottom-right', spacing = 220) {
    if (!Number.isFinite(w) || w <= 0 || !Number.isFinite(h) || h <= 0) {
      throw new Error('Image dimensions must be positive.');
    }
    const m = VALID_MODES.has(mode) ? mode : 'bottom-right';
    const padX = Math.max(16, Math.round(w * 0.04));
    const padY = Math.max(16, Math.round(h * 0.04));

    if (m === 'center') return [{ x: w / 2, y: h / 2, align: 'center', baseline: 'middle' }];
    if (m === 'top-left') return [{ x: padX, y: padY, align: 'left', baseline: 'top' }];
    if (m === 'top-right') return [{ x: w - padX, y: padY, align: 'right', baseline: 'top' }];
    if (m === 'bottom-left') return [{ x: padX, y: h - padY, align: 'left', baseline: 'bottom' }];
    if (m === 'bottom-right') return [{ x: w - padX, y: h - padY, align: 'right', baseline: 'bottom' }];

    const step = Math.max(60, Math.round(spacing));
    const pts = [];
    let row = 0;
    for (let y = Math.round(step / 2); y < h + step / 2; y += step) {
      const offsetX = row % 2 === 1 ? Math.round(step / 2) : 0;
      for (let x = offsetX; x < w + step / 2; x += step) {
        pts.push({ x, y, align: 'center', baseline: 'middle' });
      }
      row++;
    }
    return pts.length ? pts : [{ x: w / 2, y: h / 2, align: 'center', baseline: 'middle' }];
  }

  return {
    validateWatermarkOptions,
    computeWatermarkPlacements
  };
}));

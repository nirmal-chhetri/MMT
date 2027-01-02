(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['circle-crop'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function computeSquareCrop(srcW, srcH, zoom = 1, panX = 0, panY = 0) {
    if (!Number.isFinite(srcW) || srcW <= 0 || !Number.isFinite(srcH) || srcH <= 0) {
      throw new Error('Image dimensions must be positive.');
    }
    const z = Math.max(1, Math.min(4, Number.isFinite(zoom) ? zoom : 1));
    const px = Math.max(-1, Math.min(1, Number.isFinite(panX) ? panX : 0));
    const py = Math.max(-1, Math.min(1, Number.isFinite(panY) ? panY : 0));
    const side = Math.min(srcW, srcH) / z;
    const maxOffsetX = Math.max(0, (srcW - side) / 2);
    const maxOffsetY = Math.max(0, (srcH - side) / 2);
    const cx = srcW / 2 + px * maxOffsetX;
    const cy = srcH / 2 + py * maxOffsetY;
    return {
      sx: Math.max(0, Math.min(srcW - side, cx - side / 2)),
      sy: Math.max(0, Math.min(srcH - side, cy - side / 2)),
      side
    };
  }

  function validateAvatarOptions(opts = {}) {
    const size = Math.round(Number(opts.size));
    if (!Number.isInteger(size) || size < 64 || size > 2048) {
      throw new Error('Output size must be between 64 and 2048 px.');
    }
    const borderWidth = Math.round(Number(opts.borderWidth));
    if (!Number.isInteger(borderWidth) || borderWidth < 0 || borderWidth > 64) {
      throw new Error('Border width must be between 0 and 64 px.');
    }
    const borderColor = typeof opts.borderColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(opts.borderColor)
      ? opts.borderColor
      : '#2563eb';
    return { size, borderWidth, borderColor };
  }

  return {
    computeSquareCrop,
    validateAvatarOptions
  };
}));

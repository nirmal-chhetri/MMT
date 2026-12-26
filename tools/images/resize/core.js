(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores.resize = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const maxInputBytes = 12000000;
  const maxPixels = 16000000;
  const maxSide = 16384;
  const allowedTypes = ['image/jpeg', 'image/webp', 'image/png'];

  function validDimensions(width, height) {
    return Number.isInteger(width) && Number.isInteger(height)
      && width > 0 && height > 0 && width <= maxSide && height <= maxSide
      && width * height <= maxPixels;
  }

  function fileSize(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) {
      throw new Error('File size must be a non-negative number.');
    }
    if (bytes < 1000) return bytes + ' B';
    if (bytes < 1000000) return (bytes / 1000).toFixed(1) + ' KB';
    return (bytes / 1000000).toFixed(2) + ' MB';
  }

  function scaledDimensions(origWidth, origHeight, nextWidth, nextHeight) {
    if (!validDimensions(origWidth, origHeight)) {
      throw new Error('Source dimensions exceed 16 megapixels or 16,384 px.');
    }
    const ratio = origWidth / origHeight;
    let width = nextWidth;
    let height = nextHeight;
    if (width != null && height == null) {
      height = Math.max(1, Math.round(width / ratio));
    } else if (height != null && width == null) {
      width = Math.max(1, Math.round(height * ratio));
    }
    if (!validDimensions(width, height)) {
      throw new Error('Use whole pixels, up to 16 megapixels and 16,384 pixels per side.');
    }
    return { width, height };
  }

  const panelConfig = {
    mode: 'resize',
    maxInputBytes,
    maxPixels,
    maxSide
  };

  return {
    maxInputBytes,
    maxPixels,
    maxSide,
    allowedTypes,
    validDimensions,
    fileSize,
    scaledDimensions,
    panelConfig
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores.compress = factory();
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

  function detectImageType(headerBytes) {
    if (!(headerBytes instanceof Uint8Array) || headerBytes.length < 12) return null;
    const signature = String.fromCharCode(...headerBytes.subarray(0, 12));
    if (signature.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
    if (headerBytes[0] === 255 && headerBytes[1] === 216 && headerBytes[2] === 255) return 'image/jpeg';
    if (signature.startsWith('RIFF') && signature.endsWith('WEBP')) return 'image/webp';
    return null;
  }

  function validateImageBounds(byteLength, headerBytes) {
    if (!Number.isFinite(byteLength) || byteLength <= 0) {
      throw new Error('Choose a non-empty JPEG, PNG, or WebP image.');
    }
    if (byteLength > maxInputBytes) {
      throw new Error('Choose an image up to 12 MB.');
    }
    const type = detectImageType(headerBytes);
    if (!type) {
      throw new Error('Choose a JPEG, PNG, or WebP image.');
    }
    return type;
  }

  const panelConfig = {
    mode: 'compress',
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
    detectImageType,
    validateImageBounds,
    panelConfig
  };
}));

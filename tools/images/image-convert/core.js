(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['image-convert'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 12000000;
  const SUPPORTED_FORMATS = ['image/png', 'image/jpeg', 'image/webp'];

  function validateInputSize(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) {
      throw new Error('Choose a valid image file.');
    }
    if (bytes > MAX_INPUT_BYTES) {
      throw new Error('Choose an image up to 12 MB.');
    }
    return bytes;
  }

  function validateFormat(mime) {
    if (!SUPPORTED_FORMATS.includes(mime)) {
      throw new Error('Choose PNG, JPEG, or WebP as the output format.');
    }
    return mime;
  }

  function defaultTargetFormat(sourceMime) {
    if (sourceMime === 'image/png') return 'image/webp';
    if (sourceMime === 'image/jpeg') return 'image/png';
    return 'image/png';
  }

  function normalizeQuality(percent, mime) {
    validateFormat(mime);
    if (mime === 'image/png') return 1;
    const q = Number(percent);
    if (!Number.isFinite(q) || q < 10 || q > 100) {
      throw new Error('Quality must be between 10% and 100%.');
    }
    return q / 100;
  }

  function buildDownloadFilename(mime) {
    validateFormat(mime);
    const ext = mime === 'image/jpeg' ? 'jpg' : mime.split('/')[1];
    return 'mmt-converted.' + ext;
  }

  function describeResult(sourceType, targetType, sourceBytes, outBytes) {
    if (sourceType === targetType && outBytes >= sourceBytes) {
      return 'Converted image is ready. Try another format or lower quality for a smaller file.';
    }
    return 'Drag the divider to compare the original and converted images.';
  }

  return {
    MAX_INPUT_BYTES,
    SUPPORTED_FORMATS,
    validateInputSize,
    validateFormat,
    defaultTargetFormat,
    normalizeQuality,
    buildDownloadFilename,
    describeResult
  };
}));

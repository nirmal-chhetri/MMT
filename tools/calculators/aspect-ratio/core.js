(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['aspect-ratio'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const MAX_DIM = 1000000;
  const encoder = new TextEncoder();

  const PRESETS = [
    ['16:9', '16:9 Widescreen (HD / 4K)'],
    ['4:3', '4:3 Classic'],
    ['1:1', '1:1 Square'],
    ['21:9', '21:9 Ultrawide'],
    ['9:16', '9:16 Vertical'],
    ['3:2', '3:2 Photography']
  ];

  function gcd(a, b) {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y !== 0) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x || 1;
  }

  function validateDimension(val, label) {
    if (typeof val === 'string') {
      if (encoder.encode(val).length > MAX_INPUT_BYTES) {
        throw new Error(`${label} exceeds the 1,024 byte limit.`);
      }
      if (!val.trim()) {
        throw new Error(`${label} must be a positive number up to ${MAX_DIM.toLocaleString()}.`);
      }
    }
    const n = Number(val);
    if (!Number.isFinite(n) || n <= 0 || n > MAX_DIM) {
      throw new Error(`${label} must be a positive number up to ${MAX_DIM.toLocaleString()}.`);
    }
    return n;
  }

  function simplifyRatio(widthInput, heightInput) {
    const w = validateDimension(widthInput, 'Width');
    const h = validateDimension(heightInput, 'Height');

    // Scale fractional dimensions dynamically so very small values never round to 0:0.
    let iw, ih;
    if (Number.isInteger(w) && Number.isInteger(h)) {
      iw = w;
      ih = h;
    } else {
      const minSide = Math.min(w, h);
      const maxSide = Math.max(w, h);
      let scale = 10000;
      while (minSide * scale < 1 && scale < 1e12) scale *= 10;
      if (maxSide * scale > Number.MAX_SAFE_INTEGER) {
        scale = Math.max(1, Math.floor(Number.MAX_SAFE_INTEGER / maxSide));
      }
      iw = Math.max(1, Math.round(w * scale));
      ih = Math.max(1, Math.round(h * scale));
    }
    const d = gcd(iw, ih);
    const rw = iw / d;
    const rh = ih / d;
    const ratioText = `${rw}:${rh}`;
    const decimal = w / h;
    const orientation = w > h ? 'Landscape' : w < h ? 'Portrait' : 'Square';
    const match = PRESETS.find(([key]) => key === ratioText);

    return {
      width: w,
      height: h,
      ratioWidth: rw,
      ratioHeight: rh,
      ratioText,
      decimal: decimal >= 0.0001 ? Number(decimal.toFixed(4)) : Number(decimal.toPrecision(4)),
      orientation,
      preset: match ? match[1] : 'Custom'
    };
  }

  function scaleHeight(width, height, targetWidth) {
    const w = validateDimension(width, 'Width');
    const h = validateDimension(height, 'Height');
    const tw = validateDimension(targetWidth, 'Target width');
    const scaled = Math.max(1, Math.round((tw * h) / w));
    if (!Number.isFinite(scaled) || scaled > MAX_DIM) {
      throw new Error(`Scaled height must be at most ${MAX_DIM.toLocaleString()}.`);
    }
    return scaled;
  }

  function scaleWidth(width, height, targetHeight) {
    const w = validateDimension(width, 'Width');
    const h = validateDimension(height, 'Height');
    const th = validateDimension(targetHeight, 'Target height');
    const scaled = Math.max(1, Math.round((th * w) / h));
    if (!Number.isFinite(scaled) || scaled > MAX_DIM) {
      throw new Error(`Scaled width must be at most ${MAX_DIM.toLocaleString()}.`);
    }
    return scaled;
  }

  return {
    MAX_INPUT_BYTES,
    MAX_DIM,
    PRESETS,
    gcd,
    simplifyRatio,
    scaleHeight,
    scaleWidth
  };
}));

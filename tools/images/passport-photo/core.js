(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['passport-photo'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const PRESETS = [
    { id: 'us-passport', label: 'US Passport · 2×2 in (600×600 px)', width: 600, height: 600, defaultMaxKb: 0 },
    { id: 'in-eu-passport', label: 'India / EU / UK · 35×45 mm (413×531 px)', width: 413, height: 531, defaultMaxKb: 0 },
    { id: 'visa-square', label: 'Visa Square · 600×600 px', width: 600, height: 600, defaultMaxKb: 240 },
    { id: 'exam-photo', label: 'Exam Photo · 200×230 px (≤ 50 KB)', width: 200, height: 230, defaultMaxKb: 50 },
    { id: 'exam-signature', label: 'Exam Signature · 140×60 px (≤ 20 KB)', width: 140, height: 60, defaultMaxKb: 20 }
  ];

  function getPreset(id) {
    return PRESETS.find(p => p.id === id) || PRESETS[0];
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function computeCoverCrop(srcW, srcH, dstW, dstH, zoom = 1, panX = 0, panY = 0) {
    if (!(srcW > 0 && srcH > 0 && dstW > 0 && dstH > 0)) {
      throw new Error('Image and target dimensions must be positive numbers.');
    }
    const z = clamp(Number.isFinite(zoom) ? zoom : 1, 1, 4);
    const px = clamp(Number.isFinite(panX) ? panX : 0, -1, 1);
    const py = clamp(Number.isFinite(panY) ? panY : 0, -1, 1);
    const srcRatio = srcW / srcH;
    const dstRatio = dstW / dstH;
    let baseW;
    let baseH;
    if (srcRatio > dstRatio) {
      baseH = srcH;
      baseW = srcH * dstRatio;
    } else {
      baseW = srcW;
      baseH = srcW / dstRatio;
    }
    const sw = baseW / z;
    const sh = baseH / z;
    const slackX = srcW - sw;
    const slackY = srcH - sh;
    const sx = clamp((slackX / 2) * (1 + px), 0, slackX);
    const sy = clamp((slackY / 2) * (1 + py), 0, slackY);
    return { sx, sy, sw, sh };
  }

  function gridFor(pw, ph, sheetW, sheetH, gap) {
    const cols = Math.max(0, Math.floor((sheetW - gap) / (pw + gap)));
    const rows = Math.max(0, Math.floor((sheetH - gap) / (ph + gap)));
    const count = cols * rows;
    if (count === 0) return { cols: 0, rows: 0, count: 0, rotated: false, positions: [] };
    const totalW = cols * pw + (cols - 1) * gap;
    const totalH = rows * ph + (rows - 1) * gap;
    const startX = Math.floor((sheetW - totalW) / 2);
    const startY = Math.floor((sheetH - totalH) / 2);
    const positions = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        positions.push({
          x: startX + c * (pw + gap),
          y: startY + r * (ph + gap),
          w: pw,
          h: ph
        });
      }
    }
    return { cols, rows, count, rotated: false, positions };
  }

  function computeSheetLayout(photoW, photoH, sheetW = 1800, sheetH = 1200, gap = 24) {
    if (!(photoW > 0 && photoH > 0 && sheetW > 0 && sheetH > 0)) {
      throw new Error('Photo and sheet dimensions must be positive numbers.');
    }
    const normal = gridFor(photoW, photoH, sheetW, sheetH, gap);
    const flipped = gridFor(photoH, photoW, sheetW, sheetH, gap);
    if (flipped.count > normal.count) {
      return { ...flipped, rotated: true };
    }
    return normal;
  }

  async function fitPhotoBytes(encodeJpg, targetBytes) {
    if (!Number.isFinite(targetBytes) || targetBytes < 1000) {
      throw new Error('Target size must be at least 1 KB.');
    }
    let lo = 0.15;
    let hi = 0.95;
    let blob = await encodeJpg(hi);
    if (blob.size <= targetBytes) {
      return { blob, quality: hi, met: true };
    }
    blob = await encodeJpg(lo);
    let best = { blob, quality: lo, met: blob.size <= targetBytes };
    if (!best.met) return best;
    for (let i = 0; i < 6; i++) {
      const mid = (lo + hi) / 2;
      const trial = await encodeJpg(mid);
      if (trial.size <= targetBytes) {
        best = { blob: trial, quality: mid, met: true };
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return best;
  }

  return {
    PRESETS,
    getPreset,
    computeCoverCrop,
    computeSheetLayout,
    fitPhotoBytes
  };
}));

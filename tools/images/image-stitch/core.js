(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['image-stitch'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_AXIS = 8192;

  function computeStitchLayout(items, direction = 'horizontal', alignMode = 'match', gap = 0) {
    if (!Array.isArray(items) || items.length < 1 || items.length > 12) {
      throw new Error('Add between 1 and 12 images.');
    }
    const g = Math.max(0, Math.min(200, Math.round(Number(gap) || 0)));
    const isH = direction !== 'vertical';
    const clean = items.map(it => {
      if (!it || !Number.isFinite(it.w) || it.w <= 0 || !Number.isFinite(it.h) || it.h <= 0) {
        throw new Error('Image dimensions must be positive.');
      }
      return { w: Math.round(it.w), h: Math.round(it.h) };
    });

    const sized = [];
    if (isH) {
      const targetH = alignMode === 'match'
        ? Math.min(...clean.map(it => it.h))
        : Math.max(...clean.map(it => it.h));
      for (const it of clean) {
        if (alignMode === 'match') {
          const nw = Math.max(1, Math.round((it.w * targetH) / it.h));
          sized.push({ w: nw, h: targetH });
        } else {
          sized.push({ w: it.w, h: it.h });
        }
      }
      let totalW = sized.reduce((s, it) => s + it.w, 0) + g * (sized.length - 1);
      let totalH = targetH;
      const scale = Math.min(1, MAX_AXIS / Math.max(totalW, 1), MAX_AXIS / Math.max(totalH, 1));
      const placements = [];
      let cursorX = 0;
      const scaledGap = Math.round(g * scale);
      const canvasH = Math.max(1, Math.round(totalH * scale));
      for (const s of sized) {
        const pw = Math.max(1, Math.round(s.w * scale));
        const ph = Math.max(1, Math.round(s.h * scale));
        const y = alignMode === 'center' ? Math.round((canvasH - ph) / 2) : 0;
        placements.push({ x: cursorX, y, w: pw, h: ph });
        cursorX += pw + scaledGap;
      }
      const canvasW = Math.max(1, Math.min(MAX_AXIS, cursorX - scaledGap));
      return { width: canvasW, height: canvasH, placements };
    }

    // Vertical stitch
    const targetW = alignMode === 'match'
      ? Math.min(...clean.map(it => it.w))
      : Math.max(...clean.map(it => it.w));
    for (const it of clean) {
      if (alignMode === 'match') {
        const nh = Math.max(1, Math.round((it.h * targetW) / it.w));
        sized.push({ w: targetW, h: nh });
      } else {
        sized.push({ w: it.w, h: it.h });
      }
    }
    let totalW = targetW;
    let totalH = sized.reduce((s, it) => s + it.h, 0) + g * (sized.length - 1);
    const scale = Math.min(1, MAX_AXIS / Math.max(totalW, 1), MAX_AXIS / Math.max(totalH, 1));
    const placements = [];
    let cursorY = 0;
    const scaledGap = Math.round(g * scale);
    const canvasW = Math.max(1, Math.round(totalW * scale));
    for (const s of sized) {
      const pw = Math.max(1, Math.round(s.w * scale));
      const ph = Math.max(1, Math.round(s.h * scale));
      const x = alignMode === 'center' ? Math.round((canvasW - pw) / 2) : 0;
      placements.push({ x, y: cursorY, w: pw, h: ph });
      cursorY += ph + scaledGap;
    }
    const canvasH = Math.max(1, Math.min(MAX_AXIS, cursorY - scaledGap));
    return { width: canvasW, height: canvasH, placements };
  }

  return {
    MAX_AXIS,
    computeStitchLayout
  };
}));

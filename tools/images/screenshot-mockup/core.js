(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['screenshot-mockup'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const PRESET_BACKGROUNDS = [
    { id: 'ocean', label: 'Ocean', from: '#2563eb', to: '#06b6d4' },
    { id: 'sunset', label: 'Sunset', from: '#f97316', to: '#ec4899' },
    { id: 'mint', label: 'Mint', from: '#10b981', to: '#14b8a6' },
    { id: 'slate', label: 'Slate', from: '#1e293b', to: '#475569' },
    { id: 'peach', label: 'Peach', from: '#fb7185', to: '#fbbf24' },
    { id: 'light', label: 'Solid Light', from: '#e2e8f0', to: '#e2e8f0' }
  ];

  function computeMockupFrame(imgW, imgH, opts = {}) {
    if (!Number.isFinite(imgW) || imgW <= 0 || !Number.isFinite(imgH) || imgH <= 0) {
      throw new Error('Image dimensions must be positive.');
    }
    const padding = Math.max(16, Math.min(200, Math.round(Number(opts.padding) || 64)));
    const radius = Math.max(0, Math.min(48, Math.round(Number(opts.radius) || 0)));
    const chrome = Boolean(opts.chrome);
    const aspect = opts.aspect || 'auto';
    const barH = chrome ? Math.max(28, Math.min(48, Math.round(Math.min(imgW, imgH) * 0.06))) : 0;

    let cardW = Math.round(imgW);
    let cardH = Math.round(imgH) + barH;
    let canvasW = cardW + padding * 2;
    let canvasH = cardH + padding * 2;

    const targetRatio = aspect === '16:9' ? 16 / 9 : aspect === '4:3' ? 4 / 3 : aspect === '1:1' ? 1 : null;
    if (targetRatio) {
      const curRatio = canvasW / canvasH;
      if (curRatio < targetRatio) {
        canvasW = Math.round(canvasH * targetRatio);
      } else {
        canvasH = Math.round(canvasW / targetRatio);
      }
    }

    const cardX = Math.round((canvasW - cardW) / 2);
    const cardY = Math.round((canvasH - cardH) / 2);
    return {
      canvasW,
      canvasH,
      cardX,
      cardY,
      cardW,
      cardH,
      imgX: cardX,
      imgY: cardY + barH,
      imgW: Math.round(imgW),
      imgH: Math.round(imgH),
      barH,
      radius
    };
  }

  return {
    PRESET_BACKGROUNDS,
    computeMockupFrame
  };
}));

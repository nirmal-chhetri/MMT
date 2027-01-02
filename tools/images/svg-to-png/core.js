(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['svg-to-png'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_SIDE = 16384;
  const MAX_PIXELS = 16000000;

  function parseSvgDimensions(svgText) {
    if (typeof svgText !== 'string') return { width: 512, height: 512 };
    const openMatch = /<svg\b[^>]*>/i.exec(svgText);
    if (!openMatch) return { width: 512, height: 512 };
    const tag = openMatch[0];
    const vbMatch = /\bviewBox\s*=\s*["']\s*[+-]?\d*\.?\d+[\s,]+[+-]?\d*\.?\d+[\s,]+(\d*\.?\d+)[\s,]+(\d*\.?\d+)\s*["']/i.exec(tag);
    const wMatch = /\bwidth\s*=\s*["']\s*(\d*\.?\d+)\s*(?:px)?\s*["']/i.exec(tag);
    const hMatch = /\bheight\s*=\s*["']\s*(\d*\.?\d+)\s*(?:px)?\s*["']/i.exec(tag);
    const w = wMatch ? Number(wMatch[1]) : (vbMatch ? Number(vbMatch[1]) : 0);
    const h = hMatch ? Number(hMatch[1]) : (vbMatch ? Number(vbMatch[2]) : 0);
    if (w > 0 && h > 0) return { width: Math.round(w), height: Math.round(h) };
    if (vbMatch && Number(vbMatch[1]) > 0 && Number(vbMatch[2]) > 0) {
      return { width: Math.round(Number(vbMatch[1])), height: Math.round(Number(vbMatch[2])) };
    }
    return { width: 512, height: 512 };
  }

  function computeExportSize(baseW, baseH, opts = {}) {
    if (!(baseW > 0 && baseH > 0)) throw new Error('SVG base dimensions must be positive.');
    const scale = Number.isFinite(opts.scale) && opts.scale > 0 ? opts.scale : 1;
    const cw = opts.customWidth ? Number(opts.customWidth) : 0;
    const ch = opts.customHeight ? Number(opts.customHeight) : 0;
    let width;
    let height;
    if (cw > 0 && ch > 0) {
      width = Math.round(cw);
      height = Math.round(ch);
    } else if (cw > 0) {
      width = Math.round(cw);
      height = Math.max(1, Math.round((cw * baseH) / baseW));
    } else if (ch > 0) {
      height = Math.round(ch);
      width = Math.max(1, Math.round((ch * baseW) / baseH));
    } else {
      width = Math.max(1, Math.round(baseW * scale));
      height = Math.max(1, Math.round(baseH * scale));
    }
    if (width > MAX_SIDE || height > MAX_SIDE || width * height > MAX_PIXELS) {
      throw new Error('Output exceeds 16 megapixels or 16,384 px per side.');
    }
    return { width, height };
  }

  function prepareRasterSvg(sanitizedSvg, width, height) {
    if (typeof sanitizedSvg !== 'string' || !/<svg\b/i.test(sanitizedSvg)) {
      throw new Error('Valid sanitized SVG markup is required.');
    }
    return sanitizedSvg.replace(/<svg\b([^>]*)>/i, (_, rawAttrs) => {
      let attrs = rawAttrs
        .replace(/\s+width\s*=\s*["'][^"']*["']/gi, '')
        .replace(/\s+height\s*=\s*["'][^"']*["']/gi, '');
      if (!/\bxmlns\s*=/i.test(attrs)) {
        attrs += ' xmlns="http://www.w3.org/2000/svg"';
      }
      return '<svg' + attrs + ' width="' + width + '" height="' + height + '">';
    });
  }

  return {
    parseSvgDimensions,
    computeExportSize,
    prepareRasterSvg
  };
}));

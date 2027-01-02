(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['signature-maker'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const HEX_COLOR_RE = /^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i;
  const FONT_STACKS = {
    cursive: '"Brush Script MT", "Segoe Script", "Apple Chancery", Georgia, cursive',
    serif: 'Georgia, "Times New Roman", serif',
    sans: 'system-ui, -apple-system, "Segoe UI", sans-serif'
  };

  function escapeXml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function validateColor(color) {
    if (typeof color !== 'string' || !HEX_COLOR_RE.test(color.trim())) {
      throw new Error('Choose a valid hex pen color such as #111827.');
    }
    return color.trim().toLowerCase();
  }

  function validateStrokeWidth(strokeWidth) {
    if (typeof strokeWidth !== 'number' || !Number.isFinite(strokeWidth) || strokeWidth < 1 || strokeWidth > 16) {
      throw new Error('Stroke width must be between 1 and 16.');
    }
    return strokeWidth;
  }

  function validateStrokes(strokes) {
    if (!Array.isArray(strokes)) {
      throw new Error('Strokes must be an array of point arrays.');
    }
    const clean = [];
    for (const stroke of strokes) {
      if (!Array.isArray(stroke) || stroke.length === 0) continue;
      const pts = [];
      for (const pt of stroke) {
        if (!Array.isArray(pt) || pt.length < 2 || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) {
          throw new Error('Each stroke point must be finite [x, y] coordinates.');
        }
        pts.push([pt[0], pt[1]]);
      }
      if (pts.length > 0) clean.push(pts);
    }
    return clean;
  }

  function cropBounds(strokes, pad = 16) {
    const clean = validateStrokes(strokes);
    if (clean.length === 0) return null;
    if (typeof pad !== 'number' || !Number.isFinite(pad) || pad < 0) {
      throw new Error('Padding must be a non-negative number.');
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const stroke of clean) {
      for (const [x, y] of stroke) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
    return {
      minX: Math.max(0, minX - pad),
      minY: Math.max(0, minY - pad),
      width: Math.max(1, maxX - minX + pad * 2),
      height: Math.max(1, maxY - minY + pad * 2)
    };
  }

  function roundCoord(n) {
    return String(Math.round(n * 100) / 100);
  }

  function strokeToPath(points) {
    if (points.length === 1) {
      const [x, y] = points[0];
      return `M ${roundCoord(x)} ${roundCoord(y)} L ${roundCoord(x + 0.01)} ${roundCoord(y)}`;
    }
    let d = `M ${roundCoord(points[0][0])} ${roundCoord(points[0][1])}`;
    for (let i = 1; i < points.length - 1; i++) {
      const midX = (points[i][0] + points[i + 1][0]) / 2;
      const midY = (points[i][1] + points[i + 1][1]) / 2;
      d += ` Q ${roundCoord(points[i][0])} ${roundCoord(points[i][1])} ${roundCoord(midX)} ${roundCoord(midY)}`;
    }
    const last = points[points.length - 1];
    d += ` L ${roundCoord(last[0])} ${roundCoord(last[1])}`;
    return d;
  }

  function strokesToSvg(strokes, opts = {}) {
    const clean = validateStrokes(strokes);
    if (clean.length === 0) {
      throw new Error('Draw a signature first.');
    }
    const color = validateColor(opts.color ?? '#111827');
    const strokeWidth = validateStrokeWidth(opts.strokeWidth ?? 3.5);
    const pad = opts.pad ?? Math.max(16, Math.ceil(strokeWidth * 2));
    const bounds = cropBounds(clean, pad);
    const vx = roundCoord(bounds.minX);
    const vy = roundCoord(bounds.minY);
    const vw = roundCoord(bounds.width);
    const vh = roundCoord(bounds.height);
    const paths = clean
      .map(pts => `  <path d="${strokeToPath(pts)}" fill="none" stroke="${color}" stroke-width="${roundCoord(strokeWidth)}" stroke-linecap="round" stroke-linejoin="round"/>`)
      .join('\n');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${vw}" height="${vh}">\n${paths}\n</svg>\n`;
  }

  function typedToSvg(text, opts = {}) {
    if (typeof text !== 'string') {
      throw new Error('Type a signature name.');
    }
    const trimmed = text.trim();
    if (!trimmed) {
      throw new Error('Type a signature name.');
    }
    if (trimmed.length > 80) {
      throw new Error('Signature text must be 80 characters or fewer.');
    }
    const color = validateColor(opts.color ?? '#111827');
    const style = Object.hasOwn(FONT_STACKS, opts.style) ? opts.style : 'cursive';
    const fontFamily = escapeXml(FONT_STACKS[style]);
    const fontStyle = style === 'serif' ? 'italic' : 'normal';
    const fontSize = style === 'cursive' ? 68 : 54;
    const width = Math.max(240, Math.ceil(trimmed.length * fontSize * 0.62) + 48);
    const height = Math.ceil(fontSize * 1.9);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">\n  <text x="${Math.round(width / 2)}" y="${Math.round(height * 0.64)}" text-anchor="middle" fill="${color}" font-family="${fontFamily}" font-style="${fontStyle}" font-size="${fontSize}">${escapeXml(trimmed)}</text>\n</svg>\n`;
  }

  return {
    FONT_STACKS,
    cropBounds,
    strokesToSvg,
    typedToSvg
  };
}));

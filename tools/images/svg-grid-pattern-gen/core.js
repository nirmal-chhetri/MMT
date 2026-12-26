(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["svg-grid-pattern-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function buildSvgGrid(input, mode = 'Line grid') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const p = input.trim() ? input.trim().split(/[,\s]+/).filter(Boolean) : ['24','1','#cbd5e1'];
    const cell = Number(p[0]), stroke = Number(p[1] ?? 1), color = p[2] || '#cbd5e1';
    if (!Number.isInteger(cell) || cell < 4 || cell > 200) throw new Error('Cell size must be 4–200 px.');
    if (!Number.isFinite(stroke) || stroke <= 0 || stroke > 20) throw new Error('Stroke/radius must be in (0, 20].');
    if (!/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(color)) throw new Error('Color must be #RGB or #RRGGBB.');
    const shape = mode === 'Dot grid'
      ? `<circle cx="${cell / 2}" cy="${cell / 2}" r="${stroke}" fill="${color}"/>`
      : `<path d="M ${cell} 0 L 0 0 0 ${cell}" fill="none" stroke="${color}" stroke-width="${stroke}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">\n  <defs>\n    <pattern id="g" width="${cell}" height="${cell}" patternUnits="userSpaceOnUse">\n      ${shape}\n    </pattern>\n  </defs>\n  <rect width="100%" height="100%" fill="url(#g)"/>\n</svg>`;
  }
  return { MAX_INPUT_BYTES, buildSvgGrid, panelConfig: { sample: '24, 1, #cbd5e1', modes: ['Line grid', 'Dot grid'], code: true, placeholder: 'cellPx (4-200), strokePx, #hexColor…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildSvgGrid } };
}));

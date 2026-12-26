(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["svg-polygon-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const f = n => String(n === 0 ? 0 : Number(n.toFixed(2)));
  function buildSvgPolygon(input, mode = 'Regular polygon') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const nums = input.trim() ? input.trim().split(/[,\s]+/).filter(Boolean).map(Number) : [6, 45];
    const sides = nums[0], radius = nums[1] ?? 45, inner = nums[2] ?? radius * 0.45;
    if (!Number.isInteger(sides) || sides < 3 || sides > 24) throw new Error('Sides/points must be an integer between 3 and 24.');
    if (!Number.isFinite(radius) || radius < 5 || radius > 500) throw new Error('Radius must be between 5 and 500.');
    const cx = radius + 5, cy = radius + 5, size = Math.ceil((radius + 5) * 2), pts = [];
    const total = mode === 'Star' ? sides * 2 : sides;
    for (let i = 0; i < total; i++) {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / total;
      const r = mode === 'Star' && i % 2 === 1 ? inner : radius;
      pts.push(`${f(cx + r * Math.cos(ang))},${f(cy + r * Math.sin(ang))}`);
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">\n  <polygon points="${pts.join(' ')}" fill="#3b82f6"/>\n</svg>`;
  }
  return { MAX_INPUT_BYTES, buildSvgPolygon, panelConfig: { sample: '6, 45', modes: ['Regular polygon', 'Star'], code: true, placeholder: 'sides (3-24), radius[, innerRadius]…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildSvgPolygon } };
}));

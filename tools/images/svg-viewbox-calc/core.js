(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["svg-viewbox-calc"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  const fmt = n => String(norm0(Number(n.toFixed(4))));
  function gcd(a, b) { a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b)); while (b) { const t = a % b; a = b; b = t; } return a || 1; }
  function calcViewBox(input, mode = 'Pad viewBox') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const cleaned = input.trim().replace(/^viewBox\s*=\s*["']?|["']$/gi, '');
    const nums = cleaned.split(/[\s,]+/).filter(Boolean).map(Number);
    if (nums.length < 4 || nums.length > 5 || nums.some(n => !Number.isFinite(n))) {
      throw new Error('Enter "minX minY width height[, paddingOrScale]" (e.g., 0 0 24 24, 4).');
    }
    const [x, y, w, h] = nums;
    const extra = nums.length === 5 ? nums[4] : (mode === 'Scale zoom' ? 1 : 0);
    if (w <= 0 || h <= 0) throw new Error('viewBox width and height must be strictly positive.');
    let nx = x, ny = y, nw = w, nh = h;
    if (mode === 'Scale zoom') {
      if (extra <= 0 || extra > 1000) throw new Error('Scale factor must be in (0, 1000].');
      nw = w / extra; nh = h / extra;
      nx = x + (w - nw) / 2; ny = y + (h - nh) / 2;
    } else if (mode === 'Square crop (contain)') {
      const side = Math.max(w, h) + extra * 2;
      if (side <= 0) throw new Error('Resulting square size must be positive.');
      nx = x + (w - side) / 2; ny = y + (h - side) / 2; nw = side; nh = side;
    } else {
      nw = w + extra * 2; nh = h + extra * 2;
      if (nw <= 0 || nh <= 0) throw new Error('Negative padding cannot make width/height <= 0.');
      nx = x - extra; ny = y - extra;
    }
    const g = gcd(nw * 100, nh * 100);
    const viewBox = `${fmt(nx)} ${fmt(ny)} ${fmt(nw)} ${fmt(nh)}`;
    return {
      viewBox,
      attribute: `viewBox="${viewBox}"`,
      center: { x: norm0(Number((nx + nw / 2).toFixed(4))), y: norm0(Number((ny + nh / 2).toFixed(4))) },
      aspectRatio: `${Math.round((nw * 100) / g)}:${Math.round((nh * 100) / g)}`,
      aspectDecimal: Number((nw / nh).toFixed(6))
    };
  }
  function run(input, mode = 'Pad viewBox') {
    const r = calcViewBox(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`Attribute   : ${r.attribute}`, `Center (x,y): (${r.center.x}, ${r.center.y})`, `Aspect ratio: ${r.aspectRatio} (${r.aspectDecimal})`].join('\n');
  }
  return { MAX_INPUT_BYTES, calcViewBox, run, panelConfig: {
    sample: '0 0 24 24, 2', modes: ['Pad viewBox', 'Scale zoom', 'Square crop (contain)', 'JSON'], code: true,
    placeholder: 'minX minY width height[, padding or zoom] (e.g., 0 0 24 24, 2)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

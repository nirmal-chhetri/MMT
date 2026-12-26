(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["svg-rect-path"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const f = n => String(n === 0 ? 0 : Number(n.toFixed(4)));
  function rectToPath(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const nums = input.trim().split(/[,\s]+/).filter(Boolean).map(Number);
    if (nums.length < 4 || nums.length > 5 || nums.some(n => !Number.isFinite(n))) throw new Error('Enter "x, y, width, height[, radius]" (e.g., 10, 10, 100, 60, 8).');
    const [x, y, w, h] = nums, rRaw = nums[4] ?? 0;
    if (w <= 0 || h <= 0) throw new Error('Width and height must be positive.');
    if (rRaw < 0) throw new Error('Corner radius cannot be negative.');
    const r = Math.min(rRaw, w / 2, h / 2);
    const d = r === 0
      ? `M ${f(x)} ${f(y)} h ${f(w)} v ${f(h)} h ${f(-w)} Z`
      : `M ${f(x+r)} ${f(y)} h ${f(w-2*r)} a ${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(r)} v ${f(h-2*r)} a ${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(r)} h ${f(-(w-2*r))} a ${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(-r)} v ${f(-(h-2*r))} a ${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(-r)} Z`;
    return { x, y, w, h, r, d, pathTag: `<path d="${d}"/>` };
  }
  function run(input, mode = 'Path tag') { const r = rectToPath(input); return mode === 'd attribute only' ? r.d : r.pathTag; }
  return { MAX_INPUT_BYTES, rectToPath, run, panelConfig: { sample: '10, 10, 100, 60, 8', modes: ['Path tag', 'd attribute only'], code: true, placeholder: 'x, y, width, height[, cornerRadius]…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));

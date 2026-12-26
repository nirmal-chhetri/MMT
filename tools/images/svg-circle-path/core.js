(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["svg-circle-path"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const f = n => String(n === 0 ? 0 : Number(n.toFixed(4)));
  function circleToPath(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const nums = input.trim().split(/[,\s]+/).filter(Boolean).map(Number);
    if (nums.length < 3 || nums.length > 4 || nums.some(n => !Number.isFinite(n))) throw new Error('Enter "cx, cy, r" or "cx, cy, rx, ry" (e.g., 50, 50, 40).');
    const [cx, cy, rx] = nums, ry = nums[3] ?? rx;
    if (rx <= 0 || ry <= 0) throw new Error('Radius must be strictly positive.');
    const d = `M ${f(cx - rx)} ${f(cy)} a ${f(rx)} ${f(ry)} 0 1 0 ${f(rx * 2)} 0 a ${f(rx)} ${f(ry)} 0 1 0 ${f(-rx * 2)} 0 Z`;
    return { cx, cy, rx, ry, d, pathTag: `<path d="${d}"/>` };
  }
  function run(input, mode = 'Path tag') { const r = circleToPath(input); return mode === 'd attribute only' ? r.d : r.pathTag; }
  return { MAX_INPUT_BYTES, circleToPath, run, panelConfig: { sample: '50, 50, 40', modes: ['Path tag', 'd attribute only'], code: true, placeholder: 'cx, cy, r (or cx, cy, rx, ry)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));

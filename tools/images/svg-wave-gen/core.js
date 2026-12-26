(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["svg-wave-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const f = n => String(n === 0 ? 0 : Number(n.toFixed(2)));
  function buildSvgWave(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim() ? input.trim().split(/[,\s]+/).filter(Boolean) : ['1200','120','40','2','#2563eb'];
    const w = Number(parts[0]), h = Number(parts[1] ?? 120), amp = Number(parts[2] ?? 40), cycles = Number(parts[3] ?? 2);
    const fill = parts[4] || '#2563eb';
    if (!Number.isFinite(w) || w < 100 || w > 4000 || !Number.isFinite(h) || h < 20 || h > 1000) throw new Error('Width 100–4000, height 20–1000.');
    if (!Number.isFinite(amp) || amp < 1 || amp > h / 2) throw new Error('Amplitude must be between 1 and height/2.');
    if (!Number.isInteger(cycles) || cycles < 1 || cycles > 8) throw new Error('Cycles must be an integer 1–8.');
    if (!/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(fill)) throw new Error('Fill must be a #RGB or #RRGGBB hex color.');
    const mid = h / 2, segs = cycles * 2, step = w / segs;
    let d = `M 0 ${f(mid)}`;
    for (let i = 0; i < segs; i++) {
      const cx = step * (i + 0.5), cy = mid + (i % 2 === 0 ? -amp : amp), ex = step * (i + 1);
      d += ` Q ${f(cx)} ${f(cy)} ${f(ex)} ${f(mid)}`;
    }
    d += ` L ${f(w)} ${f(h)} L 0 ${f(h)} Z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(w)} ${f(h)}" preserveAspectRatio="none">\n  <path d="${d}" fill="${fill}"/>\n</svg>`;
  }
  return { MAX_INPUT_BYTES, buildSvgWave, panelConfig: { sample: '1200, 120, 40, 2, #2563eb', modes: ['SVG wave'], code: true, placeholder: 'width, height, amplitude, cycles, #hexFill…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildSvgWave } };
}));

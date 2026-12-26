(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["image-dpi-scale"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function calcDpiScale(input, mode = 'Pixels → Print size') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\d+(?:\.\d+)?)\s*[x×,\s]\s*(\d+(?:\.\d+)?)(?:\s*[,@\s]\s*(\d+(?:\.\d+)?))?$/.exec(input.trim());
    if (!m) throw new Error('Enter "width x height, dpi" (e.g., 3000x2000, 300).');
    const a = +m[1], b = +m[2], dpi = m[3] ? +m[3] : 300;
    if (a <= 0 || b <= 0 || dpi < 10 || dpi > 4800) throw new Error('Dimensions must be positive and DPI between 10 and 4,800.');
    if (mode === 'Print inches → Pixels') {
      return { dpi, widthIn: a, heightIn: b, widthPx: Math.round(a * dpi), heightPx: Math.round(b * dpi) };
    }
    const wIn = Number((a / dpi).toFixed(2)), hIn = Number((b / dpi).toFixed(2));
    return { dpi, widthPx: Math.round(a), heightPx: Math.round(b), widthIn: wIn, heightIn: hIn, widthCm: Number((wIn * 2.54).toFixed(2)), heightCm: Number((hIn * 2.54).toFixed(2)) };
  }
  function run(input, mode = 'Pixels → Print size') {
    const r = calcDpiScale(input, mode);
    if (mode === 'Print inches → Pixels') return `At ${r.dpi} DPI: ${r.widthIn} × ${r.heightIn} in requires ${r.widthPx} × ${r.heightPx} px`;
    return `At ${r.dpi} DPI: ${r.widthPx} × ${r.heightPx} px prints at ${r.widthIn} × ${r.heightIn} in (${r.widthCm} × ${r.heightCm} cm)`;
  }
  return { MAX_INPUT_BYTES, calcDpiScale, run, panelConfig: { sample: '3000x2000, 300', modes: ['Pixels → Print size', 'Print inches → Pixels'], code: true, placeholder: 'width x height, dpi (e.g., 3000x2000, 300)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));

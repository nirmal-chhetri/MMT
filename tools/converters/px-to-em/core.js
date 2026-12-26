(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["px-to-em"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function convert(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "px" or "px @ basePx" (e.g., 24 @ 16).');
    const parts = t.split(/@|,/);
    if (parts.length > 2) throw new Error('Use "value" or "value @ basePx".');
    const px = Number(parts[0].replace(/px$/i, '').trim());
    const base = parts[1] ? Number(parts[1].replace(/px$/i, '').trim()) : 16;
    if (!Number.isFinite(px)) throw new Error('Enter a valid finite pixel value.');
    if (!Number.isFinite(base) || base <= 0) throw new Error('Base font size must be > 0 px.');
    const em = cz(px / base);
    return { px: cz(px), basePx: base, em: cz(Number(em.toFixed(6))), pct: cz(Number((em * 100).toFixed(4))) };
  }

  function format(input) {
    const r = convert(input);
    return ['Pixels (px)      : ' + r.px + 'px', 'EM               : ' + r.em + 'em', 'Percent          : ' + r.pct + '%', 'Parent font size : ' + r.basePx + 'px'].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '24 @ 16', modes: ['PX → EM'], code: true, placeholder: 'Enter px or "px @ basePx" (e.g., 24 @ 16)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };
}));

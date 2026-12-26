(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["em-to-px"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function convert(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "em" or "em @ basePx" (e.g., 1.5 @ 16).');
    const parts = t.split(/@|,/);
    if (parts.length > 2) throw new Error('Use "value" or "value @ basePx".');
    const em = Number(parts[0].replace(/em$/i, '').trim());
    const base = parts[1] ? Number(parts[1].replace(/px$/i, '').trim()) : 16;
    if (!Number.isFinite(em)) throw new Error('Enter a valid finite em value.');
    if (!Number.isFinite(base) || base <= 0) throw new Error('Base font size must be > 0 px.');
    const px = cz(em * base);
    return { em: cz(em), basePx: base, px: cz(Number(px.toFixed(4))), pt: cz(Number((px * 0.75).toFixed(4))) };
  }

  function format(input) {
    const r = convert(input);
    return ['EM               : ' + r.em + 'em', 'Pixels (px)      : ' + r.px + 'px', 'Points (pt)      : ' + r.pt + 'pt', 'Parent font size : ' + r.basePx + 'px'].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '1.5 @ 16', modes: ['EM → PX'], code: true, placeholder: 'Enter em or "em @ basePx" (e.g., 1.5 @ 16)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };
}));

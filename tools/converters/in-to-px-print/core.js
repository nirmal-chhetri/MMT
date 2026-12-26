(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["in-to-px-print"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function convert(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "inches" or "inches @ dpi" (default 300 DPI, e.g., 8.5 @ 300).');
    const parts = t.split(/@|,/);
    if (parts.length > 2) throw new Error('Use "inches" or "inches @ dpi".');
    const inc = Number(parts[0].replace(/(?:in|"|inches)$/i, '').trim());
    const dpi = parts[1] ? Number(parts[1].replace(/dpi$/i, '').trim()) : 300;
    if (!Number.isFinite(inc) || inc < 0) throw new Error('Inches must be >= 0.');
    if (!Number.isFinite(dpi) || dpi <= 0) throw new Error('DPI must be > 0.');
    const px = cz(inc * dpi);
    return { inches: cz(inc), dpi, pixelsExact: Number(px.toFixed(2)), pixelsRounded: Math.round(px), px96: Math.round(inc * 96) };
  }

  function format(input) {
    const r = convert(input);
    return ['Physical length  : ' + r.inches + ' in', 'At ' + r.dpi + ' DPI       : ' + r.pixelsRounded + ' px (exact: ' + r.pixelsExact + ')', 'CSS 96 DPI       : ' + r.px96 + ' px'].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '8.5 @ 300', modes: ['in → px'], code: true, placeholder: 'Enter "inches" or "inches @ dpi" (e.g., 8.5 @ 300)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["mm-to-px-print"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function convert(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "mm" or "mm @ dpi" (default 300 DPI, e.g., 210 @ 300).');
    const parts = t.split(/@|,/);
    if (parts.length > 2) throw new Error('Use "mm" or "mm @ dpi".');
    const mm = Number(parts[0].replace(/mm$/i, '').trim());
    const dpi = parts[1] ? Number(parts[1].replace(/dpi$/i, '').trim()) : 300;
    if (!Number.isFinite(mm) || mm < 0) throw new Error('Millimeters must be >= 0.');
    if (!Number.isFinite(dpi) || dpi <= 0) throw new Error('DPI must be > 0.');
    const px = cz((mm / 25.4) * dpi);
    return { mm: cz(mm), dpi, pixelsExact: Number(px.toFixed(2)), pixelsRounded: Math.round(px), px96: Math.round((mm / 25.4) * 96) };
  }

  function format(input) {
    const r = convert(input);
    return ['Physical length  : ' + r.mm + ' mm', 'At ' + r.dpi + ' DPI       : ' + r.pixelsRounded + ' px (exact: ' + r.pixelsExact + ')', 'CSS 96 DPI       : ' + r.px96 + ' px'].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '210 @ 300', modes: ['mm → px'], code: true, placeholder: 'Enter "mm" or "mm @ dpi" (e.g., 210 @ 300)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["svg-placeholder-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  function buildPlaceholder(input, mode = 'SVG markup') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const p = input.trim() ? input.trim().split(/[,\r\n]+/).map(s => s.trim()) : ['640x360','#e2e8f0','#475569'];
    const dm = /^(\d{1,5})\s*[x×]\s*(\d{1,5})$/i.exec(p[0] || '');
    if (!dm) throw new Error('First field must be WxH (e.g., 640x360).');
    const w = +dm[1], h = +dm[2];
    if (w < 16 || h < 16 || w > 8000 || h > 8000) throw new Error('Dimensions must be 16–8,000 px.');
    const bg = p[1] || '#e2e8f0', fg = p[2] || '#475569', text = p[3] || `${w} × ${h}`;
    if (!/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(bg) || !/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(fg)) throw new Error('Colors must be #RGB or #RRGGBB.');
    const fs = Math.max(12, Math.min(48, Math.round(Math.min(w, h) / 10)));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${bg}"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui,sans-serif" font-size="${fs}" fill="${fg}">${esc(text)}</text></svg>`;
    if (mode === 'Data URI') return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return svg;
  }
  return { MAX_INPUT_BYTES, buildPlaceholder, panelConfig: { sample: '640x360, #e2e8f0, #475569, Preview 16:9', modes: ['SVG markup', 'Data URI'], code: true, placeholder: 'WxH[, #bg, #fg, customLabel]…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildPlaceholder } };
}));

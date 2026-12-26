(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["responsive-srcset-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
  const enc = new TextEncoder();
  const esc = s => s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  function buildSrcset(input, mode = '<img> srcset') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const m = Object.create(null);
    for (const ln of input.trim().split(/\r?\n/)) {
      const idx = ln.indexOf('=');
      if (idx === -1) continue;
      m[ln.slice(0, idx).trim().toLowerCase()] = ln.slice(idx + 1).trim();
    }
    const base = m.base || '/img/hero';
    if (!/^(?:https:\/\/|\/)[A-Za-z0-9._/-]+$/.test(base)) throw new Error('base must be a clean https:// or root-relative path without extension.');
    const ext = (m.ext || 'jpg').replace(/^\./, '').toLowerCase();
    if (!/^[a-z0-9]{2,5}$/.test(ext)) throw new Error('ext must be a valid image extension (jpg, png, webp, avif).');
    const widths = (m.widths || '400, 800, 1200, 1600').split(/[,\s]+/).filter(Boolean).map(Number);
    if (!widths.length || widths.length > 12 || widths.some(w => !Number.isInteger(w) || w < 16 || w > 16384)) {
      throw new Error('widths must be 1–12 integers between 16 and 16,384 px.');
    }
    widths.sort((a, b) => a - b);
    const ratio = m.ratio || '16:9';
    const rm = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(ratio);
    if (!rm || +rm[1] <= 0 || +rm[2] <= 0) throw new Error('ratio must look like 16:9 or 4:3.');
    const maxW = widths[widths.length - 1];
    const maxH = Math.round(maxW * (+rm[2] / +rm[1]));
    const alt = esc(m.alt || 'Descriptive alt text');
    const sizes = esc(m.sizes || '(max-width: 768px) 100vw, 768px');
    const mkSet = e => widths.map(w => `${esc(base)}-${w}w.${e} ${w}w`).join(', ');
    const imgTag = `<img src="${esc(base)}-${maxW}w.${ext}" srcset="${mkSet(ext)}" sizes="${sizes}" width="${maxW}" height="${maxH}" alt="${alt}" loading="lazy" decoding="async">`;
    if (mode === '<picture> AVIF + WebP') {
      return [
        '<picture>',
        `  <source type="image/avif" srcset="${mkSet('avif')}" sizes="${sizes}">`,
        `  <source type="image/webp" srcset="${mkSet('webp')}" sizes="${sizes}">`,
        `  ${imgTag}`,
        '</picture>'
      ].join('\n');
    }
    return imgTag;
  }
  return { MAX_INPUT_BYTES, buildSrcset, panelConfig: {
    sample: 'base=/img/hero\next=jpg\nwidths=480, 960, 1440\nratio=16:9\nalt=Offline microtools workspace',
    modes: ['<img> srcset', '<picture> AVIF + WebP'], code: true,
    placeholder: 'base=/img/photo\nwidths=400, 800, 1200\nratio=16:9\nalt=…', limitText: 'Up to 2,048 bytes · CLS-safe width/height', maxInputBytes: MAX_INPUT_BYTES, run: buildSrcset
  } };
}));

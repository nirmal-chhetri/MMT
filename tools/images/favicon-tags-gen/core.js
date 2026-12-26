(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["favicon-tags-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  const esc = s => s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  function buildFaviconTags(input, mode = 'Modern Minimal (2026)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    const m = Object.create(null);
    for (const ln of input.trim().split(/\r?\n/)) {
      const idx = ln.indexOf('=');
      if (idx === -1) continue;
      m[ln.slice(0, idx).trim().toLowerCase()] = ln.slice(idx + 1).trim();
    }
    const base = (m.basepath || '/').replace(/\/+$/, '') + '/';
    if (!/^\/[A-Za-z0-9._/-]*$/.test(base)) throw new Error('basePath must be a clean root-relative path (e.g., / or /assets/icons/).');
    const color = m.themecolor || '#111827';
    if (!/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(color)) throw new Error('themeColor must be a #RGB or #RRGGBB hex color.');
    const p = esc(base), c = esc(color);
    const lines = [
      `<link rel="icon" href="${p}favicon.ico" sizes="32x32">`,
      `<link rel="icon" href="${p}icon.svg" type="image/svg+xml">`,
      `<link rel="apple-touch-icon" href="${p}apple-touch-icon.png">`,
      `<link rel="manifest" href="${p}manifest.webmanifest">`,
      `<meta name="theme-color" content="${c}">`
    ];
    if (mode === 'With PNG Fallbacks') {
      lines.splice(2, 0,
        `<link rel="icon" type="image/png" sizes="192x192" href="${p}icon-192.png">`,
        `<link rel="icon" type="image/png" sizes="512x512" href="${p}icon-512.png">`
      );
    }
    return lines.join('\n');
  }
  return { MAX_INPUT_BYTES, buildFaviconTags, panelConfig: {
    sample: 'basePath=/assets/icons/\nthemeColor=#0f172a', modes: ['Modern Minimal (2026)', 'With PNG Fallbacks'], code: true,
    placeholder: 'basePath=/assets/\nthemeColor=#0f172a…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildFaviconTags
  } };
}));

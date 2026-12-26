(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["http-cache-control-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const PRESETS = {
    'Immutable hashed asset (1 yr)': 'public, max-age=31536000, immutable',
    'HTML page (revalidate)': 'public, max-age=0, must-revalidate',
    'CDN + SWR (5m / 1h)': 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600',
    'Sensitive / No-Store': 'no-store, max-age=0'
  };
  function buildCacheControl(input, mode = 'Immutable hashed asset (1 yr)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const raw = input.trim();
    if (!raw) return 'Cache-Control: ' + (PRESETS[mode] || PRESETS['Immutable hashed asset (1 yr)']);
    const parts = [];
    for (const ln of raw.split(/[,\r\n]+/).map(s => s.trim()).filter(Boolean)) {
      const m = /^([a-z-]+)(?:=(\d+))?$/i.exec(ln);
      if (!m) throw new Error(`Invalid Cache-Control directive "${ln}".`);
      parts.push(m[2] !== undefined ? `${m[1].toLowerCase()}=${m[2]}` : m[1].toLowerCase());
    }
    return 'Cache-Control: ' + parts.join(', ');
  }
  return { MAX_INPUT_BYTES, PRESETS, buildCacheControl, panelConfig: { sample: 'public, max-age=3600, stale-while-revalidate=86400', modes: Object.keys(PRESETS), code: true, placeholder: 'Leave blank for preset or enter directives (public, max-age=300)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildCacheControl } };
}));

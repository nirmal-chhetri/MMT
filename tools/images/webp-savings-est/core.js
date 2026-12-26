(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["webp-savings-est"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const PROFILES = {
    'JPEG source': { webpRatio: 0.70, avifRatio: 0.50 },
    'PNG photo source': { webpRatio: 0.35, avifRatio: 0.22 },
    'PNG UI / lossless': { webpRatio: 0.74, avifRatio: 0.62 }
  };
  function estimateSavings(input, mode = 'JPEG source') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/[,\s]+/).filter(Boolean);
    if (!parts.length) throw new Error('Enter "sizeKB[, monthlyViews]" (e.g., 500, 100000).');
    const sizeKb = Number(parts[0].replace(/kb$/i, ''));
    const views = parts[1] !== undefined ? Number(parts[1]) : 100000;
    if (!Number.isFinite(sizeKb) || sizeKb <= 0 || sizeKb > 1e6) throw new Error('Source image size must be between 0.1 and 1,000,000 KB.');
    if (!Number.isFinite(views) || views < 1 || views > 1e10) throw new Error('Monthly views must be between 1 and 10,000,000,000.');
    const prof = PROFILES[mode] || PROFILES['JPEG source'];
    const webpKb = Number((sizeKb * prof.webpRatio).toFixed(1));
    const avifKb = Number((sizeKb * prof.avifRatio).toFixed(1));
    const webpSavedPct = Math.round((1 - prof.webpRatio) * 100);
    const avifSavedPct = Math.round((1 - prof.avifRatio) * 100);
    const origGb = Number(((sizeKb * views) / 1e6).toFixed(2));
    const webpSavedGb = Number((((sizeKb - webpKb) * views) / 1e6).toFixed(2));
    const avifSavedGb = Number((((sizeKb - avifKb) * views) / 1e6).toFixed(2));
    return {
      sourceProfile: mode, sourceKb: sizeKb, monthlyViews: views,
      webpKb, webpSavedPct, webpMonthlySavedGb: webpSavedGb,
      avifKb, avifSavedPct, avifMonthlySavedGb: avifSavedGb,
      originalMonthlyGb: origGb
    };
  }
  function run(input, mode = 'JPEG source') {
    const r = estimateSavings(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Source (${r.sourceProfile}): ${r.sourceKb} KB × ${r.monthlyViews.toLocaleString()} views/mo = ${r.originalMonthlyGb} GB/mo`,
      '',
      `WebP (q80) : ~${r.webpKb} KB  (-${r.webpSavedPct}% · saves ${r.webpMonthlySavedGb} GB/mo)`,
      `AVIF (q65) : ~${r.avifKb} KB  (-${r.avifSavedPct}% · saves ${r.avifMonthlySavedGb} GB/mo)`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, PROFILES, estimateSavings, run, panelConfig: {
    sample: '500, 100000', modes: ['JPEG source', 'PNG photo source', 'PNG UI / lossless', 'JSON'], code: true,
    placeholder: 'sourceSizeKB[, monthlyViews] (e.g., 500, 100000)…', limitText: 'Up to 256 bytes · Rank #1,000', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

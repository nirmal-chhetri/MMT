(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['pdf-compress'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const COMPRESS_PRESETS = [100, 200, 500, 1000];
  const COMPRESS_LADDER = [
    { dpi: '150', quality: 75 },
    { dpi: '120', quality: 65 },
    { dpi: '96', quality: 55 },
    { dpi: '72', quality: 45 },
    { dpi: '72', quality: 30 },
    { dpi: '72', quality: 18 }
  ];

  function parseTargetBytes(rawKb) {
    if (rawKb === undefined || rawKb === null || String(rawKb).trim() === '') return 0;
    const n = Number(String(rawKb).trim());
    if (!Number.isFinite(n) || n < 10 || n > 25000) {
      throw new Error('Enter a target size between 10 and 25,000 KB, or leave blank.');
    }
    return Math.round(n * 1024);
  }

  // Binary-search the quality/DPI ladder (sharpest index 0 -> smallest index length-1)
  // in at most 4 worker passes, keeping the sharpest fit or smallest result seen.
  async function solveTargetPdf(runPass, targetBytes, onStep) {
    if (!Number.isFinite(targetBytes) || targetBytes < 10240) {
      throw new Error('Target size must be at least 10 KB.');
    }
    let lo = 0;
    let hi = COMPRESS_LADDER.length - 1;
    let bestFit = null;
    let bestFitIdx = Infinity;
    let smallest = null;
    let passCount = 0;

    while (lo <= hi && passCount < 4) {
      const idx = Math.floor((lo + hi) / 2);
      const step = COMPRESS_LADDER[idx];
      passCount++;
      if (onStep) onStep(step, passCount);
      const result = await runPass(step, passCount);
      if (!result || !result.blob) return null;
      const entry = { ...result, dpi: step.dpi, quality: step.quality, idx };
      if (!smallest || entry.blob.size < smallest.blob.size) {
        smallest = entry;
      }
      if (entry.blob.size <= targetBytes) {
        if (idx < bestFitIdx) {
          bestFit = entry;
          bestFitIdx = idx;
        }
        hi = idx - 1;
      } else {
        lo = idx + 1;
      }
    }

    const chosen = bestFit || smallest;
    if (!chosen) return null;
    return { ...chosen, passes: passCount, met: chosen.blob.size <= targetBytes };
  }

  return {
    COMPRESS_PRESETS,
    COMPRESS_LADDER,
    parseTargetBytes,
    solveTargetPdf
  };
}));

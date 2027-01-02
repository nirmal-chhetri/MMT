(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['metronome'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MIN_BPM = 30;
  const MAX_BPM = 260;
  const PATTERNS = {
    '2/4': { beats: 2, accents: [2, 1] },
    '3/4': { beats: 3, accents: [2, 1, 1] },
    '4/4': { beats: 4, accents: [2, 1, 1, 1] },
    '6/8': { beats: 6, accents: [2, 1, 1, 1.5, 1, 1] }
  };

  function clampBpm(bpm) {
    const n = Number(bpm);
    if (!Number.isFinite(n)) return 120;
    return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(n)));
  }

  function intervalMs(bpm) {
    return 60000 / clampBpm(bpm);
  }

  function computeTapBpm(timestampsMs) {
    if (!Array.isArray(timestampsMs) || timestampsMs.length < 2) return null;
    const valid = timestampsMs.filter(n => typeof n === 'number' && Number.isFinite(n));
    if (valid.length < 2) return null;
    const recent = valid.slice(-6);
    const diffs = [];
    for (let i = 1; i < recent.length; i++) {
      const d = recent[i] - recent[i - 1];
      if (d > 2500) {
        diffs.length = 0;
      } else if (d > 0) {
        diffs.push(d);
      }
    }
    if (!diffs.length) return null;
    const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length;
    return clampBpm(60000 / avg);
  }

  function beatPattern(sig) {
    return PATTERNS[sig] || PATTERNS['4/4'];
  }

  return {
    MIN_BPM,
    MAX_BPM,
    clampBpm,
    intervalMs,
    computeTapBpm,
    beatPattern
  };
}));

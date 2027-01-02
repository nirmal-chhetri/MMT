(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['speaker-test'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const TONE_PRESETS = [
    { id: 'sub', label: 'Sub Bass 60 Hz', hz: 60 },
    { id: 'mid', label: 'Low Mid 250 Hz', hz: 250 },
    { id: 'ref', label: 'Reference 1 kHz', hz: 1000 },
    { id: 'treble', label: 'Treble 8 kHz', hz: 8000 }
  ];

  function clampVolume(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0.15;
    return Math.min(0.5, Math.max(0, n));
  }

  function panForChannel(channel) {
    if (channel === 'left') return -1;
    if (channel === 'right') return 1;
    return 0;
  }

  function sweepFrequencyAt(progress, minHz = 20, maxHz = 20000) {
    const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
    const lo = Math.max(1, minHz);
    const hi = Math.max(lo, maxHz);
    return Math.round(lo * Math.pow(hi / lo, p));
  }

  return {
    TONE_PRESETS,
    clampVolume,
    panForChannel,
    sweepFrequencyAt
  };
}));

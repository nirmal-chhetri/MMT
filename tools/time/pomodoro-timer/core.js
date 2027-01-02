(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['pomodoro-timer'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const PRESETS = {
    classic: { label: 'Classic 25/5/15', focusMin: 25, shortMin: 5, longMin: 15 },
    deep: { label: 'Deep 50/10/20', focusMin: 50, shortMin: 10, longMin: 20 },
    sprint: { label: 'Sprint 15/3/10', focusMin: 15, shortMin: 3, longMin: 10 }
  };

  function formatClock(ms) {
    const safe = Number.isFinite(ms) && ms > 0 ? Math.ceil(ms / 1000) : 0;
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function nextPhase(phase, completedFocus = 0, longEvery = 4) {
    const every = Number.isInteger(longEvery) && longEvery > 0 ? longEvery : 4;
    if (phase === 'focus') {
      const done = completedFocus + 1;
      return {
        phase: done % every === 0 ? 'long' : 'short',
        completedFocus: done
      };
    }
    return {
      phase: 'focus',
      completedFocus
    };
  }

  return {
    PRESETS,
    formatClock,
    nextPhase
  };
}));

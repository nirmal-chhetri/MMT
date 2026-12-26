(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["playback-speed-time"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const fmt = s => { const a = Math.round(s), h = Math.floor(a/3600), m = Math.floor((a%3600)/60), sc = a%60; return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(sc).padStart(2,'0')}`; };
  function parseDur(s) {
    const m = /^(?:(\d+):)?([0-5]?\d):([0-5]?\d)$/.exec(s.trim());
    if (m) return (m[1] ? +m[1] * 3600 : 0) + +m[2] * 60 + +m[3];
    const mn = /^(\d+(?:\.\d+)?)\s*m(?:in)?$/i.exec(s.trim());
    if (mn) return Math.round(Number(mn[1]) * 60);
    throw new Error('Use HH:MM:SS, MM:SS, or "90m" (optional ", 1.5x").');
  }
  function calcPlayback(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/[,\s]+/).filter(Boolean);
    const durSec = parseDur(parts[0] || '');
    const customSpeed = parts[1] ? Number(parts[1].replace(/x$/i, '')) : null;
    if (customSpeed !== null && (!Number.isFinite(customSpeed) || customSpeed < 0.25 || customSpeed > 8)) throw new Error('Speed must be between 0.25x and 8x.');
    const speeds = customSpeed ? [customSpeed] : [1.25, 1.5, 1.75, 2, 2.5];
    const rows = speeds.map(sp => { const adj = durSec / sp; return { speed: sp + 'x', adjusted: fmt(adj), saved: fmt(Math.max(0, durSec - adj)), savedSeconds: Math.round(durSec - adj) }; });
    return { original: fmt(durSec), originalSeconds: durSec, rows };
  }
  function run(input, mode = 'Table') {
    const r = calcPlayback(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`Original length: ${r.original}`, '', 'SPEED  NEW TIME   TIME SAVED', ...r.rows.map(x => `${x.speed.padEnd(5)}  ${x.adjusted}   ${x.saved}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, calcPlayback, run, panelConfig: { sample: '01:30:00', modes: ['Table', 'JSON'], code: true, placeholder: 'Duration HH:MM:SS or 90m (optional ", 1.5x")…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));

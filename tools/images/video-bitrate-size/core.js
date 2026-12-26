(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["video-bitrate-size"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function calcVideoSize(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const p = input.trim().split(/[,\s]+/).filter(Boolean).map(Number);
    if (p.length < 2 || p.length > 3 || p.some(n => !Number.isFinite(n))) throw new Error('Enter "videoMbps, durationMinutes[, audioKbps]" (e.g., 8, 10, 128).');
    const vMbps = p[0], mins = p[1], aKbps = p[2] ?? 128;
    if (vMbps <= 0 || vMbps > 2000 || mins <= 0 || mins > 10000 || aKbps < 0 || aKbps > 10000) throw new Error('Parameters out of valid range.');
    const sec = mins * 60;
    const totalBps = vMbps * 1e6 + aKbps * 1000;
    const bytes = (totalBps / 8) * sec;
    return { videoMbps: vMbps, audioKbps: aKbps, durationMinutes: mins, totalMbDecimal: Number((bytes / 1e6).toFixed(2)), totalMiB: Number((bytes / 1048576).toFixed(2)), totalGiB: Number((bytes / 1073741824).toFixed(3)) };
  }
  function run(input, mode = 'Estimate') { const r = calcVideoSize(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : `Bitrate  : ${r.videoMbps} Mbps video + ${r.audioKbps} kbps audio\nDuration : ${r.durationMinutes} min\nEst. size: ${r.totalMbDecimal} MB (${r.totalMiB} MiB · ${r.totalGiB} GiB)`; }
  return { MAX_INPUT_BYTES, calcVideoSize, run, panelConfig: { sample: '8, 10, 128', modes: ['Estimate', 'JSON'], code: true, placeholder: 'videoMbps, durationMin[, audioKbps] (e.g., 8, 10, 128)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));

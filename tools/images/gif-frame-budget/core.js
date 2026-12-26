(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["gif-frame-budget"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function calcGifBudget(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\d{2,4})\s*[x×]\s*(\d{2,4})\s*[,\s]+(\d+(?:\.\d+)?)\s*[,\s]+(\d+(?:\.\d+)?)$/.exec(input.trim());
    if (!m) throw new Error('Enter "WxH, fps, durationSeconds" (e.g., 480x270, 15, 5).');
    const w = +m[1], h = +m[2], fps = +m[3], sec = +m[4];
    if (w < 16 || h < 16 || w > 2048 || h > 2048 || fps < 1 || fps > 50 || sec <= 0 || sec > 120) throw new Error('GIF bounds: 16–2048 px, 1–50 fps, 0.1–120 s.');
    const frames = Math.round(fps * sec), delayMs = Math.round(1000 / fps);
    const gifKb = Math.round((w * h * frames * 0.22) / 1024); // ~0.22 bytes/px compressed LZW average
    const webpKb = Math.round(gifKb * 0.35), mp4Kb = Math.round(gifKb * 0.15);
    return { dimensions: `${w}×${h}`, fps, durationSec: sec, totalFrames: frames, frameDelayMs: delayMs, estGifKiB: gifKb, estAnimatedWebpKiB: webpKb, estMp4KiB: mp4Kb };
  }
  function run(input, mode = 'Budget') { const r = calcGifBudget(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : `GIF specs: ${r.dimensions} @ ${r.fps} fps × ${r.durationSec}s = ${r.totalFrames} frames (${r.frameDelayMs} ms/frame)\nEst. GIF : ~${r.estGifKiB.toLocaleString()} KiB\nEst. WebP: ~${r.estAnimatedWebpKiB.toLocaleString()} KiB (-65%)\nEst. MP4 : ~${r.estMp4KiB.toLocaleString()} KiB (-85%)`; }
  return { MAX_INPUT_BYTES, calcGifBudget, run, panelConfig: { sample: '480x270, 15, 5', modes: ['Budget', 'JSON'], code: true, placeholder: 'WxH, fps (1-50), durationSec (e.g., 480x270, 15, 5)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));

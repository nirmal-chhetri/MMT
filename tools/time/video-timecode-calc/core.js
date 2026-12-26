(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["video-timecode-calc"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function convertTimecode(input, mode = '24 fps') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const fps = mode === '60 fps' ? 60 : mode === '30 fps' ? 30 : mode === '25 fps' ? 25 : 24;
    const s = input.trim();
    let totalFrames;
    const tc = /^(\d{1,3}):([0-5]\d):([0-5]\d):(\d{1,2})$/.exec(s);
    if (tc) {
      const f = +tc[4];
      if (f >= fps) throw new Error(`Frame number ${f} must be < ${fps} for ${fps} fps.`);
      totalFrames = ((+tc[1] * 3600 + +tc[2] * 60 + +tc[3]) * fps) + f;
    } else if (/^\d+$/.test(s)) {
      totalFrames = Number(s);
      if (!Number.isSafeInteger(totalFrames) || totalFrames > 1e9) throw new Error('Frame count out of range.');
    } else throw new Error('Enter SMPTE timecode HH:MM:SS:FF (e.g., 00:01:30:12) or integer frame count.');
    const f = totalFrames % fps, totSec = Math.floor(totalFrames / fps);
    const h = Math.floor(totSec / 3600), mn = Math.floor((totSec % 3600) / 60), sc = totSec % 60;
    const p = n => String(n).padStart(2, '0');
    return { fps, timecode: `${p(h)}:${p(mn)}:${p(sc)}:${p(f)}`, totalFrames, exactSeconds: Number((totalFrames / fps).toFixed(4)) };
  }
  function run(input, mode = '24 fps') { const r = convertTimecode(input, mode); return `Timecode (NDF): ${r.timecode} @ ${r.fps} fps\nTotal frames  : ${r.totalFrames.toLocaleString()}\nDuration      : ${r.exactSeconds} s`; }
  return { MAX_INPUT_BYTES, convertTimecode, run, panelConfig: { sample: '00:01:30:12', modes: ['24 fps', '25 fps', '30 fps', '60 fps'], code: true, placeholder: 'HH:MM:SS:FF or total frame count…', limitText: 'Up to 256 bytes · Non-drop-frame', maxInputBytes: MAX_INPUT_BYTES, run } };
}));

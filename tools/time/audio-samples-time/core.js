(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["audio-samples-time"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function convertSamples(input, mode = '48 kHz') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const rate = mode === '96 kHz' ? 96000 : mode === '44.1 kHz' ? 44100 : 48000;
    const s = input.trim().toLowerCase();
    let samples;
    const tm = /^(\d+(?:\.\d+)?)\s*(ms|s|sec)$/.exec(s);
    if (tm) { const v = Number(tm[1]); samples = Math.round((tm[2] === 'ms' ? v / 1000 : v) * rate); }
    else if (/^\d+$/.test(s)) { samples = Number(s); }
    else throw new Error('Enter sample count (e.g., 48000) or duration (e.g., 10ms, 2.5s).');
    if (!Number.isSafeInteger(samples) || samples < 0 || samples > 1e11) throw new Error('Sample count out of range.');
    const sec = samples / rate, ms = sec * 1000;
    return { sampleRateHz: rate, samples, seconds: Number(sec.toFixed(6)), milliseconds: Number(ms.toFixed(3)), stereo16BitBytes: samples * 4, stereo24BitBytes: samples * 6 };
  }
  function run(input, mode = '48 kHz') {
    const r = convertSamples(input, mode);
    return [`Sample rate : ${r.sampleRateHz.toLocaleString()} Hz`, `Samples     : ${r.samples.toLocaleString()}`, `Duration    : ${r.seconds} s (${r.milliseconds} ms)`, `Stereo PCM  : ${(r.stereo16BitBytes/1024).toFixed(2)} KiB (16-bit) · ${(r.stereo24BitBytes/1024).toFixed(2)} KiB (24-bit)`].join('\n');
  }
  return { MAX_INPUT_BYTES, convertSamples, run, panelConfig: { sample: '512', modes: ['48 kHz', '44.1 kHz', '96 kHz'], code: true, placeholder: 'Sample count (512, 48000) or time (10ms, 2.5s)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));

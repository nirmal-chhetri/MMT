(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["fletcher-checksum"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  function computeFletcher(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const b = enc.encode(input);
    if (b.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    let s1 = 0, s2 = 0;
    for (let i = 0; i < b.length; i++) { s1 = (s1 + b[i]) % 255; s2 = (s2 + s1) % 255; }
    const f16 = ((s2 << 8) | s1) >>> 0;
    let c0 = 0, c1 = 0;
    for (let i = 0; i < b.length; i += 2) {
      const w = b[i] | ((i + 1 < b.length ? b[i + 1] : 0) << 8);
      c0 = (c0 + w) % 65535; c1 = (c1 + c0) % 65535;
    }
    const f32 = (((c1 << 16) | c0) >>> 0);
    return { fletcher16: '0x' + f16.toString(16).toUpperCase().padStart(4, '0'), fletcher32: '0x' + f32.toString(16).toUpperCase().padStart(8, '0') };
  }
  function run(input, mode = 'Both') {
    const r = computeFletcher(input);
    return mode === 'Fletcher-16' ? r.fletcher16 : `Fletcher-16: ${r.fletcher16}\nFletcher-32: ${r.fletcher32}`;
  }
  return { MAX_INPUT_BYTES, computeFletcher, run, panelConfig: { sample: 'abcde', modes: ['Both', 'Fletcher-16'], code: true, placeholder: 'Enter text (e.g., abcde)…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ulid-decode"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const CROCK = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const enc = new TextEncoder();
  function decodeUlid(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().toUpperCase();
    if (s.length !== 26) throw new Error('ULID must be exactly 26 Crockford Base32 characters.');
    if (CROCK.indexOf(s[0]) > 7) throw new Error('ULID timestamp overflow (first character must be 0–7).');
    let ts = 0n, rnd = 0n;
    for (let i = 0; i < 26; i++) {
      const idx = CROCK.indexOf(s[i]);
      if (idx === -1) throw new Error(`Invalid Crockford Base32 character "${s[i]}" at position ${i}.`);
      if (i < 10) ts = (ts << 5n) | BigInt(idx);
      else rnd = (rnd << 5n) | BigInt(idx);
    }
    const unixMs = Number(ts);
    return {
      ulid: s,
      unixMs,
      isoUtc: new Date(unixMs).toISOString(),
      randomHex: rnd.toString(16).padStart(20, '0')
    };
  }
  function run(input, mode = 'Inspect') {
    const r = decodeUlid(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `ULID       : ${r.ulid}`,
      `UTC ISO    : ${r.isoUtc}`,
      `Unix ms    : ${r.unixMs}`,
      `80-bit rand: 0x${r.randomHex}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, decodeUlid, run, panelConfig: {
    sample: '01ARZ3NDEKTSV4RRFFQ69G5FAV', modes: ['Inspect', 'JSON'], code: true,
    placeholder: 'Paste a 26-char ULID (e.g., 01ARZ3NDEKTSV4RRFFQ69G5FAV)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["entropy-estimator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  function shannon(items) {
    const n = items.length;
    if (!n) return { unique: 0, bitsPerSymbol: 0, totalBits: 0, maxBitsPerSymbol: 0, efficiencyPct: 0 };
    const freq = new Map();
    for (const x of items) freq.set(x, (freq.get(x) || 0) + 1);
    let h = 0;
    for (const c of freq.values()) { const p = c / n; h -= p * Math.log2(p); }
    const maxH = freq.size > 1 ? Math.log2(freq.size) : 0;
    return {
      unique: freq.size,
      bitsPerSymbol: norm0(Number(h.toFixed(4))),
      totalBits: norm0(Number((h * n).toFixed(2))),
      maxBitsPerSymbol: norm0(Number(maxH.toFixed(4))),
      efficiencyPct: maxH > 0 ? norm0(Number(((h / maxH) * 100).toFixed(2))) : 0
    };
  }
  function estimateEntropy(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    if (!input.length) throw new Error('Enter text, hex, or a token to measure Shannon entropy.');
    const chars = Array.from(input);
    return { charCount: chars.length, byteCount: bytes.length, perChar: shannon(chars), perByte: shannon(bytes) };
  }
  function run(input, mode = 'Summary') {
    const r = estimateEntropy(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Characters : ${r.charCount} (${r.perChar.unique} unique) → ${r.perChar.bitsPerSymbol} bits/char (${r.perChar.totalBits} total bits)`,
      `UTF-8 bytes: ${r.byteCount} (${r.perByte.unique} unique) → ${r.perByte.bitsPerSymbol} bits/byte (${r.perByte.totalBits} total bits)`,
      `Normalized : ${r.perChar.efficiencyPct}% of max uniform entropy (${r.perChar.maxBitsPerSymbol} bits/char)`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, estimateEntropy, run, panelConfig: {
    sample: '4f9c2a8e1b7d6035a2c4e6f813579bdf', modes: ['Summary', 'JSON'], code: true,
    placeholder: 'Paste text, hex string, or token to measure Shannon entropy…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

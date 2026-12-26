(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["playfair-cipher"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 50000;
  const enc = new TextEncoder();
  function buildSquare(keyRaw) {
    const clean = (keyRaw + 'ABCDEFGHIKLMNOPQRSTUVWXYZ').toUpperCase().replace(/J/g, 'I').replace(/[^A-Z]/g, '');
    const sq = [], pos = Object.create(null);
    for (const ch of clean) {
      if (pos[ch] !== undefined) continue;
      pos[ch] = { r: Math.floor(sq.length / 5), c: sq.length % 5 };
      sq.push(ch);
      if (sq.length === 25) break;
    }
    return { sq, pos };
  }
  function playfair(input, decrypt = false) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 50,000 byte limit.');
    const lines = input.split(/\r?\n/);
    if (lines.length < 2 || !/[A-Za-z]/.test(lines[0])) throw new Error('Line 1: keyword (e.g., MONARCHY)\nLine 2+: text.');
    const { sq, pos } = buildSquare(lines[0]);
    const letters = lines.slice(1).join('').toUpperCase().replace(/J/g, 'I').replace(/[^A-Z]/g, '');
    if (!letters) throw new Error('Provide ASCII letters to process on line 2+.');
    const pairs = [];
    if (decrypt) {
      if (letters.length % 2 !== 0) throw new Error('Ciphertext must have an even number of letters.');
      for (let i = 0; i < letters.length; i += 2) pairs.push([letters[i], letters[i + 1]]);
    } else {
      for (let i = 0; i < letters.length; ) {
        const a = letters[i], b = letters[i + 1];
        if (!b) { pairs.push([a, a === 'X' ? 'Z' : 'X']); i++; }
        else if (a === b) { pairs.push([a, a === 'X' ? 'Z' : 'X']); i++; }
        else { pairs.push([a, b]); i += 2; }
      }
    }
    const shift = decrypt ? 4 : 1;
    return pairs.map(([a, b]) => {
      const pa = pos[a], pb = pos[b];
      if (pa.r === pb.r) return sq[pa.r * 5 + ((pa.c + shift) % 5)] + sq[pb.r * 5 + ((pb.c + shift) % 5)];
      if (pa.c === pb.c) return sq[((pa.r + shift) % 5) * 5 + pa.c] + sq[((pb.r + shift) % 5) * 5 + pb.c];
      return sq[pa.r * 5 + pb.c] + sq[pb.r * 5 + pa.c];
    }).join('');
  }
  function run(input, mode = 'Encrypt') { return playfair(input, mode === 'Decrypt'); }
  return { MAX_INPUT_BYTES, playfair, run, panelConfig: { sample: 'MONARCHY\nINSTRUMENTS', modes: ['Encrypt', 'Decrypt'], code: true, placeholder: 'Line 1: keyword\nLine 2+: text…', limitText: 'Up to 50,000 bytes · I/J merged', maxInputBytes: MAX_INPUT_BYTES, run } };
}));

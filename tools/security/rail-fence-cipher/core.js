(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["rail-fence-cipher"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  function parseRail(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    const lines = input.split(/\r?\n/);
    if (lines.length < 2 || !/^\d+$/.test(lines[0].trim())) throw new Error('Line 1: number of rails (2–20)\nLine 2+: text.');
    const rails = Number(lines[0].trim());
    if (rails < 2 || rails > 20) throw new Error('Rails must be between 2 and 20.');
    return { rails, chars: Array.from(lines.slice(1).join('\n')) };
  }
  function railEncode(chars, rails) {
    const rows = Array.from({ length: rails }, () => []);
    let r = 0, dir = 1;
    for (const c of chars) { rows[r].push(c); if (r === 0) dir = 1; else if (r === rails - 1) dir = -1; r += dir; }
    return rows.flat().join('');
  }
  function railDecode(chars, rails) {
    const n = chars.length, counts = new Array(rails).fill(0), pat = new Array(n);
    let r = 0, dir = 1;
    for (let i = 0; i < n; i++) { pat[i] = r; counts[r]++; if (r === 0) dir = 1; else if (r === rails - 1) dir = -1; r += dir; }
    const rows = []; let pos = 0;
    for (let k = 0; k < rails; k++) { rows.push(chars.slice(pos, pos + counts[k])); pos += counts[k]; }
    const idx = new Array(rails).fill(0);
    return pat.map(row => rows[row][idx[row]++]).join('');
  }
  function run(input, mode = 'Encrypt') { const { rails, chars } = parseRail(input); return mode === 'Decrypt' ? railDecode(chars, rails) : railEncode(chars, rails); }
  return { MAX_INPUT_BYTES, railEncode, railDecode, run, panelConfig: { sample: '3\nWEAREDISCOVEREDFLEEATONCE', modes: ['Encrypt', 'Decrypt'], code: true, placeholder: 'Line 1: rails (2–20)\nLine 2+: text…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));

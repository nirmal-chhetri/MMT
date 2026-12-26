(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["bin-to-hex"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  function parseBig(raw) {
    const s = raw.trim().replace(/[\s_]+/g, '');
    const m = /^([+-])?(?:0b)?([01]+)$/i.exec(s);
    if (!m) throw new Error(`Invalid binary integer "${raw.trim()}".`);
    const pfx = 2 === 16 ? '0x' : 2 === 2 ? '0b' : 2 === 8 ? '0o' : '';
    const v = BigInt(pfx + m[2]);
    return m[1] === '-' ? -v : v;
  }
  const fmt = (n, b) => (n < 0n ? '-' : '') + (n < 0n ? -n : n).toString(b).toUpperCase();
  function convertRadix(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const v = parseBig(input);
    return { input: input.trim(), value: fmt(v, 16), decimal: v.toString(10), binary: fmt(v, 2), octal: fmt(v, 8), hex: fmt(v, 16) };
  }
  function run(input, mode = 'Result') {
    const r = convertRadix(input);
    if (mode === 'Value only') return r.value;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`Hex     : ${r.value}`, `Decimal : ${r.decimal}`, `Hex     : 0x${r.hex}`, `Binary  : 0b${r.binary}`, `Octal   : 0o${r.octal}`].join('\n');
  }
  return { MAX_INPUT_BYTES, convertRadix, run, panelConfig: {
    sample: "1101111010101101", modes: ['Result', 'Value only', 'JSON'], code: true,
    placeholder: 'Enter binary integer (e.g., 1101111010101101)…', limitText: 'Up to 512 bytes · BigInt exact', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

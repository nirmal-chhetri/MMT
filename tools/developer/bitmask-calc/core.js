(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["bitmask-calc"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  function parseIntToken(tok) {
    const t = tok.replace(/_/g, '');
    if (/^[+-]?(?:0x[0-9a-f]+|0b[01]+|0o[0-7]+|\d+)$/i.test(t)) return BigInt(t);
    throw new Error(`Invalid integer literal "${tok}". Use decimal, 0x hex, 0b binary, or 0o octal.`);
  }
  function evalBitmask(input, width = 32) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter an expression (e.g., 0x0F | 0xA0, 255 & 0x0F, ~0x0F, or 1 << 5).');
    const bits = BigInt(width);
    const mask = (1n << bits) - 1n;
    const signBit = 1n << (bits - 1n);
    const toSigned = v => (v & signBit) ? v - (1n << bits) : v;
    let res;
    const unary = /^(?:~|NOT\s+)([^\s]+)$/i.exec(s);
    const binary = /^([^\s]+)\s+(AND|OR|XOR|NAND|NOR|&|\||\^|<<|>>>|>>)\s+([^\s]+)$/i.exec(s);
    if (unary) {
      res = (~parseIntToken(unary[1])) & mask;
    } else if (binary) {
      const a = parseIntToken(binary[1]) & mask;
      const op = binary[2].toUpperCase();
      const bRaw = parseIntToken(binary[3]);
      if (op === '<<' || op === '>>' || op === '>>>') {
        if (bRaw < 0n || bRaw >= bits) throw new Error(`Shift amount must be between 0 and ${width - 1}.`);
        if (op === '<<') res = (a << bRaw) & mask;
        else if (op === '>>>') res = (a >> bRaw) & mask;
        else res = (toSigned(a) >> bRaw) & mask;
      } else {
        const b = bRaw & mask;
        if (op === 'AND' || op === '&') res = a & b;
        else if (op === 'OR' || op === '|') res = a | b;
        else if (op === 'XOR' || op === '^') res = a ^ b;
        else if (op === 'NAND') res = (~(a & b)) & mask;
        else res = (~(a | b)) & mask;
      }
    } else {
      res = parseIntToken(s) & mask;
    }
    const setBits = [];
    for (let i = 0; i < width; i++) if ((res >> BigInt(i)) & 1n) setBits.push(i);
    return {
      width,
      unsigned: res.toString(10),
      signed: toSigned(res).toString(10),
      hex: '0x' + res.toString(16).toUpperCase().padStart(width / 4, '0'),
      binary: res.toString(2).padStart(width, '0').replace(/(.{4})(?=.)/g, '$1 '),
      popcount: setBits.length,
      setBits
    };
  }
  function run(input, mode = '32-bit unsigned') {
    const r = evalBitmask(input, mode === '64-bit unsigned' ? 64 : 32);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Width    : ${r.width}-bit`,
      `Unsigned : ${r.unsigned}`,
      `Signed   : ${r.signed}`,
      `Hex      : ${r.hex}`,
      `Binary   : ${r.binary}`,
      `Popcount : ${r.popcount} bit(s) set`,
      `Set bits : [${r.setBits.join(', ')}]`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, evalBitmask, run, panelConfig: {
    sample: '0x0F0F ^ 0x00FF', modes: ['32-bit unsigned', '64-bit unsigned', 'JSON'], code: true,
    placeholder: 'e.g., 0x0F | 0xA0, 1 << 8, ~0xFF, or 0b10110…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

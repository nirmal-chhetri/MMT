(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["binary-calc"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const BASE = 2, PREFIX = "0b";
  function parseRadix(tok) {
    const clean = tok.replace(/_/g, '');
    const m = /^([+-])?(?:0b)?([01]+)$/i.exec(clean);
    if (!m) throw new Error(`Invalid binary operand "${tok}".`);
    const v = BigInt((PREFIX || '0x') === '0x' && BASE === 16 ? '0x' + m[2] : BASE === 2 ? '0b' + m[2] : '0o' + m[2]);
    return m[1] === '-' ? -v : v;
  }
  const fmtBase = (n, b) => (n < 0n ? '-' : '') + (n < 0n ? -n : n).toString(b).toUpperCase();
  function evalRadix(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter an expression like 101101 + 011011.');
    const m = /^([^\s]+)\s*(\+|-|\*|\/|%|&|\||\^|<<|>>)\s*([^\s]+)$/.exec(s);
    let res, rem = null;
    if (m) {
      const a = parseRadix(m[1]), op = m[2], b = parseRadix(m[3]);
      if ((op === '/' || op === '%') && b === 0n) throw new Error('Division by zero is undefined.');
      if ((op === '<<' || op === '>>') && (b < 0n || b > 1024n)) throw new Error('Shift count must be between 0 and 1024.');
      if (op === '+') res = a + b;
      else if (op === '-') res = a - b;
      else if (op === '*') res = a * b;
      else if (op === '/') { res = a / b; rem = a % b; }
      else if (op === '%') res = a % b;
      else if (op === '&') res = a & b;
      else if (op === '|') res = a | b;
      else if (op === '^') res = a ^ b;
      else if (op === '<<') res = a << b;
      else res = a >> b;
    } else {
      res = parseRadix(s);
    }
    return {
      result: fmtBase(res, BASE),
      remainder: rem !== null ? fmtBase(rem, BASE) : null,
      decimal: res.toString(10),
      binary: fmtBase(res, 2),
      octal: fmtBase(res, 8),
      hex: fmtBase(res, 16)
    };
  }
  function run(input, mode = 'Summary') {
    const r = evalRadix(input);
    if (mode === 'Value only') return r.result;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const out = [
      `Binary    : ${r.result}${r.remainder !== null ? ' (rem ' + r.remainder + ')' : ''}`,
      `Decimal  : ${r.decimal}`,
      `Hex      : ${r.hex}`,
      `Binary   : ${r.binary}`,
      `Octal    : ${r.octal}`
    ];
    return out.join('\n');
  }
  return { MAX_INPUT_BYTES, evalRadix, run, panelConfig: {
    sample: "101101 + 011011", modes: ['Summary', 'Value only', 'JSON'], code: true,
    placeholder: "e.g., 101101 + 011011 or 11110000 & 10101010…", limitText: 'Up to 512 bytes · BigInt exact', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

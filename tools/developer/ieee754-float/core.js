(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ieee754-float"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function parseNumberStrict(raw) {
    const s = raw.trim();
    if (/^nan$/i.test(s)) return NaN;
    if (/^\+?inf(?:inity)?$/i.test(s)) return Infinity;
    if (/^-inf(?:inity)?$/i.test(s)) return -Infinity;
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) throw new Error(`Invalid floating-point number "${s}".`);
    return Number(s);
  }
  function inspectBits(bits, is64) {
    const total = is64 ? 64 : 32, expBits = is64 ? 11 : 8, fracBits = is64 ? 52 : 23;
    const bias = is64 ? 1023 : 127, expMax = (1 << expBits) - 1;
    const bin = bits.toString(2).padStart(total, '0');
    const sign = Number(bin[0]);
    const expStr = bin.slice(1, 1 + expBits);
    const fracStr = bin.slice(1 + expBits);
    const expBiased = parseInt(expStr, 2);
    const fracVal = BigInt('0b' + fracStr);
    let kind = 'Normal', expUnbiased = expBiased - bias;
    if (expBiased === 0) {
      kind = fracVal === 0n ? (sign ? 'Negative Zero (-0)' : 'Positive Zero (+0)') : 'Subnormal';
      expUnbiased = 1 - bias;
    } else if (expBiased === expMax) {
      kind = fracVal === 0n ? (sign ? '-Infinity' : '+Infinity') : 'NaN';
      expUnbiased = null;
    }
    const buf = new ArrayBuffer(is64 ? 8 : 4), dv = new DataView(buf);
    if (is64) dv.setBigUint64(0, bits, false); else dv.setUint32(0, Number(bits), false);
    const stored = is64 ? dv.getFloat64(0, false) : dv.getFloat32(0, false);
    const storedStr = Object.is(stored, -0) ? '-0' : String(stored);
    return {
      format: is64 ? 'IEEE-754 binary64 (Float64)' : 'IEEE-754 binary32 (Float32)',
      hex: '0x' + bits.toString(16).padStart(total / 4, '0'),
      binary: `${sign} ${expStr} ${fracStr}`,
      sign, signSymbol: sign ? '-' : '+',
      exponentBits: expStr, exponentBiased: expBiased, exponentUnbiased: expUnbiased,
      mantissaBits: fracStr, kind, storedValue: storedStr
    };
  }
  function inspectFloat(input, mode = 'Float32 (single)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter a decimal float (e.g., 3.1415927, -0, NaN) or hex bits in Hex to Float mode.');
    if (mode === 'Hex to Float') {
      const h = s.replace(/^0x/i, '').replace(/[\s_]+/g, '');
      if (!/^[0-9a-f]{8}$|^[0-9a-f]{16}$/i.test(h)) throw new Error('Hex to Float requires 8 hex digits (Float32) or 16 hex digits (Float64).');
      return inspectBits(BigInt('0x' + h), h.length === 16);
    }
    const val = parseNumberStrict(s);
    const is64 = mode === 'Float64 (double)';
    const buf = new ArrayBuffer(is64 ? 8 : 4), dv = new DataView(buf);
    if (is64) { dv.setFloat64(0, val, false); return inspectBits(dv.getBigUint64(0, false), true); }
    dv.setFloat32(0, val, false);
    return inspectBits(BigInt(dv.getUint32(0, false)), false);
  }
  function run(input, mode = 'Float32 (single)') {
    const r = inspectFloat(input, mode);
    return [
      `Format   : ${r.format}`,
      `Class    : ${r.kind}`,
      `Stored   : ${r.storedValue}`,
      `Hex      : ${r.hex}`,
      `Bits     : ${r.binary}`,
      `Sign     : ${r.sign} (${r.signSymbol})`,
      `Exponent : ${r.exponentBits} (biased ${r.exponentBiased}${r.exponentUnbiased !== null ? ', unbiased ' + r.exponentUnbiased : ''})`,
      `Mantissa : ${r.mantissaBits}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, inspectFloat, run, panelConfig: {
    sample: '3.1415927', modes: ['Float32 (single)', 'Float64 (double)', 'Hex to Float'], code: true,
    placeholder: 'e.g., 3.1415927, -0, 1e-40, NaN, or 0x40490fdb…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

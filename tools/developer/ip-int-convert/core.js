(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ip-int-convert"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function parseIpOrInt(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter an IPv4 address (192.168.1.1), uint32 integer, 0x hex, or 32-bit binary.');
    let n;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(s)) {
      const p = s.split('.');
      const o = p.map(x => { const v = Number(x); if ((x.length > 1 && x[0] === '0') || v > 255) throw new Error(`Invalid IPv4 octet "${x}".`); return v; });
      n = (((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3]) >>> 0);
    } else if (/^0x[0-9a-f]{1,8}$/i.test(s)) {
      n = parseInt(s.slice(2), 16) >>> 0;
    } else if (/^(?:0b)?[01]{8}(?:\.?[01]{8}){3}$/i.test(s)) {
      n = parseInt(s.replace(/^0b/i, '').replace(/\./g, ''), 2) >>> 0;
    } else if (/^\d{1,10}$/.test(s)) {
      const v = Number(s);
      if (!Number.isInteger(v) || v < 0 || v > 0xffffffff) throw new Error('Integer must be between 0 and 4294967295.');
      n = v >>> 0;
    } else {
      throw new Error('Unrecognized IPv4 or 32-bit integer format.');
    }
    const oct = [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
    const binDotted = oct.map(b => b.toString(2).padStart(8, '0')).join('.');
    return {
      ipv4: oct.join('.'),
      decimal: n,
      hex: '0x' + n.toString(16).padStart(8, '0'),
      binary: binDotted.replace(/\./g, ''),
      binaryDotted: binDotted
    };
  }
  function run(input, mode = 'Summary') {
    const r = parseIpOrInt(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `IPv4 dotted  : ${r.ipv4}`,
      `Uint32 dec   : ${r.decimal}`,
      `Hexadecimal  : ${r.hex}`,
      `Binary dotted: ${r.binaryDotted}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, parseIpOrInt, run, panelConfig: {
    sample: '192.168.1.1', modes: ['Summary', 'JSON'], code: true,
    placeholder: 'e.g., 192.168.1.1, 3232235777, or 0xc0a80101…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['base32'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const MAX_BASE58_BYTES = 16384;
  const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const B32_MAP = Object.create(null);
  const B58_MAP = Object.create(null);
  for (let i = 0; i < B32.length; i++) B32_MAP[B32[i]] = i;
  for (let i = 0; i < B58.length; i++) B58_MAP[B58[i]] = i;
  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

  function assertString(text, limit = MAX_INPUT_BYTES) {
    if (typeof text !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(text).length > limit) {
      throw new Error(`Input exceeds the ${limit.toLocaleString()} byte limit.`);
    }
  }

  function encodeBase32(text) {
    assertString(text);
    const bytes = encoder.encode(text);
    let out = '', bits = 0, val = 0;
    for (const b of bytes) {
      val = (val << 8) | b;
      bits += 8;
      while (bits >= 5) {
        bits -= 5;
        out += B32[(val >>> bits) & 31];
      }
    }
    if (bits > 0) out += B32[(val << (5 - bits)) & 31];
    while (out.length % 8 !== 0) out += '=';
    return out;
  }

  function decodeBase32(text) {
    assertString(text);
    const stripped = text.trim().replace(/\s+/g, '');
    if (!stripped) return '';
    if (!/^[A-Za-z2-7]+=*$/.test(stripped)) {
      throw new Error('Invalid Base32 input. Use A–Z, 2–7, and optional "=" padding.');
    }
    const clean = stripped.replace(/=+$/, '');
    if (clean.length % 8 === 1 || clean.length % 8 === 3 || clean.length % 8 === 6) {
      throw new Error('Invalid Base32 length.');
    }
    const out = [];
    let bits = 0, val = 0;
    for (const ch of clean.toUpperCase()) {
      val = (val << 5) | B32_MAP[ch];
      bits += 5;
      if (bits >= 8) {
        bits -= 8;
        out.push((val >>> bits) & 0xff);
      }
    }
    if (bits > 0 && (val & ((1 << bits) - 1)) !== 0) {
      throw new Error('Invalid non-zero trailing padding bits in Base32.');
    }
    try {
      return decoder.decode(new Uint8Array(out));
    } catch {
      throw new Error('Decoded Base32 bytes are not valid UTF-8 text.');
    }
  }

  function encodeBase58(text) {
    assertString(text, MAX_BASE58_BYTES);
    const bytes = encoder.encode(text);
    if (bytes.length === 0) return '';
    let zeros = 0;
    while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
    let num = 0n;
    for (let i = zeros; i < bytes.length; i++) num = (num << 8n) | BigInt(bytes[i]);
    const chars = [];
    while (num > 0n) {
      chars.push(B58[Number(num % 58n)]);
      num /= 58n;
    }
    return '1'.repeat(zeros) + chars.reverse().join('');
  }

  function decodeBase58(text) {
    assertString(text, MAX_BASE58_BYTES);
    const clean = text.trim();
    if (!clean) return '';
    let zeros = 0;
    while (zeros < clean.length && clean[zeros] === '1') zeros++;
    let num = 0n;
    for (const ch of clean) {
      if (B58_MAP[ch] === undefined) {
        throw new Error(`Invalid Base58 character "${ch}" (0, O, I, and l are excluded).`);
      }
      num = num * 58n + BigInt(B58_MAP[ch]);
    }
    const bytes = [];
    while (num > 0n) {
      bytes.push(Number(num & 0xffn));
      num >>= 8n;
    }
    bytes.reverse();
    const full = new Uint8Array(zeros + bytes.length);
    full.set(bytes, zeros);
    try {
      return decoder.decode(full);
    } catch {
      throw new Error('Decoded Base58 bytes are not valid UTF-8 text.');
    }
  }

  function transformBase32Base58(input, mode = 'Base32 Encode') {
    if (mode === 'Base32 Decode') return decodeBase32(input);
    if (mode === 'Base58 Encode') return encodeBase58(input);
    if (mode === 'Base58 Decode') return decodeBase58(input);
    return encodeBase32(input);
  }

  return {
    MAX_INPUT_BYTES,
    MAX_BASE58_BYTES,
    encodeBase32,
    decodeBase32,
    encodeBase58,
    decodeBase58,
    transformBase32Base58,
    panelConfig: {
      sample: 'Hello, MMT!',
      modes: ['Base32 Encode', 'Base32 Decode', 'Base58 Encode', 'Base58 Decode'],
      code: true,
      placeholder: 'Type or paste text, Base32, or Base58…',
      limitText: 'Up to 200,000 bytes (16,384 B for Base58)',
      maxInputBytes: MAX_INPUT_BYTES,
      run: transformBase32Base58
    }
  };
}));

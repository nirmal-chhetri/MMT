(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['uuid'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 4096;
  const MAX_COUNT = 100;
  const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const CROCKFORD_MAP = Object.create(null);
  for (let i = 0; i < CROCKFORD.length; i++) {
    CROCKFORD_MAP[CROCKFORD[i]] = i;
  }
  CROCKFORD_MAP.O = 0;
  CROCKFORD_MAP.I = 1;
  CROCKFORD_MAP.L = 1;
  const encoder = new TextEncoder();

  function defaultRng(buf) {
    if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
      return globalThis.crypto.getRandomValues(buf);
    }
    throw new Error('Cryptographic random generator is unavailable in this environment.');
  }

  function bytesToUuid(bytes) {
    const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  function generateUuidV4(rng = defaultRng) {
    const bytes = new Uint8Array(16);
    rng(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    return bytesToUuid(bytes);
  }

  function generateUuidV7(nowMs = Date.now(), rng = defaultRng) {
    if (!Number.isFinite(nowMs) || nowMs < 0 || nowMs > 0xffffffffffff) {
      throw new Error('UUID v7 timestamp must fit in 48 bits.');
    }
    const bytes = new Uint8Array(16);
    rng(bytes);
    const ts = BigInt(Math.floor(nowMs));
    bytes[0] = Number((ts >> 40n) & 0xffn);
    bytes[1] = Number((ts >> 32n) & 0xffn);
    bytes[2] = Number((ts >> 24n) & 0xffn);
    bytes[3] = Number((ts >> 16n) & 0xffn);
    bytes[4] = Number((ts >> 8n) & 0xffn);
    bytes[5] = Number(ts & 0xffn);
    bytes[6] = (bytes[6] & 0x0f) | 0x70;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    return bytesToUuid(bytes);
  }

  function generateUlid(nowMs = Date.now(), rng = defaultRng) {
    if (!Number.isFinite(nowMs) || nowMs < 0 || nowMs > 0xffffffffffff) {
      throw new Error('ULID timestamp must fit in 48 bits.');
    }
    let ts = Math.floor(nowMs);
    const timeChars = new Array(10);
    for (let i = 9; i >= 0; i--) {
      timeChars[i] = CROCKFORD[ts % 32];
      ts = Math.floor(ts / 32);
    }

    const rand = new Uint8Array(10);
    rng(rand);
    let randBits = 0n;
    for (let i = 0; i < 10; i++) {
      randBits = (randBits << 8n) | BigInt(rand[i]);
    }
    const randChars = new Array(16);
    for (let i = 15; i >= 0; i--) {
      randChars[i] = CROCKFORD[Number(randBits & 31n)];
      randBits >>= 5n;
    }
    return timeChars.join('') + randChars.join('');
  }

  function generateBatch(options = {}, nowMs = Date.now(), rng = defaultRng) {
    const version = options.version || 'v4';
    const count = options.count === undefined ? 5 : Number(options.count);
    if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) {
      throw new Error(`Count must be an integer between 1 and ${MAX_COUNT}.`);
    }
    if (!['v4', 'v7', 'ulid'].includes(version)) {
      throw new Error('Choose UUID v4, UUID v7, or ULID.');
    }

    const uppercase = Boolean(options.uppercase);
    const noHyphens = Boolean(options.noHyphens);
    const items = [];

    for (let i = 0; i < count; i++) {
      let id = version === 'v4'
        ? generateUuidV4(rng)
        : version === 'v7'
          ? generateUuidV7(nowMs, rng)
          : generateUlid(nowMs, rng);
      if (noHyphens && version !== 'ulid') id = id.replace(/-/g, '');
      if (uppercase && version !== 'ulid') id = id.toUpperCase();
      if (!uppercase && version === 'ulid') id = id;
      items.push(id);
    }
    return items;
  }

  function inspectId(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 4,096 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a UUID or ULID to inspect.');

    const uuidMatch = /^(?:([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{12})|([0-9a-f]{32}))$/i.exec(trimmed);
    if (uuidMatch) {
      const hex = (uuidMatch[6] || uuidMatch.slice(1, 6).join('')).toLowerCase();
      const version = parseInt(hex[12], 16);
      const variantNibble = parseInt(hex[16], 16);
      const variant = (variantNibble & 0x8) === 0
        ? 'NCS backward compatibility'
        : (variantNibble & 0xc) === 0x8
          ? 'RFC 9562 / RFC 4122'
          : (variantNibble & 0xe) === 0xc
            ? 'Microsoft GUID'
            : 'Reserved';
      const info = {
        Type: 'UUID',
        Version: 'v' + version,
        Variant: variant
      };
      if (version === 7) {
        const ms = parseInt(hex.slice(0, 12), 16);
        info['Timestamp (UTC)'] = new Date(ms).toISOString();
      }
      return info;
    }

    if (/^[0-9A-HJKMNP-TV-ZILO]{26}$/i.test(trimmed)) {
      const upper = trimmed.toUpperCase();
      if (CROCKFORD_MAP[upper[0]] > 7) {
        throw new Error('ULID overflows 48-bit timestamp.');
      }
      let ms = 0;
      for (let i = 0; i < 10; i++) {
        ms = ms * 32 + CROCKFORD_MAP[upper[i]];
      }
      return {
        Type: 'ULID',
        Version: 'Crockford Base32 (128-bit)',
        Variant: 'Time-ordered',
        'Timestamp (UTC)': new Date(ms).toISOString()
      };
    }

    throw new Error('Unrecognized format. Enter a 32/36-char UUID or 26-char ULID.');
  }

  return {
    MAX_INPUT_BYTES,
    MAX_COUNT,
    generateUuidV4,
    generateUuidV7,
    generateUlid,
    generateBatch,
    inspectId
  };
}));

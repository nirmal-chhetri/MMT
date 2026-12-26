(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['password'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 4096;
  const MIN_LENGTH = 4;
  const MAX_LENGTH = 128;
  const MAX_COUNT = 20;

  const SETS = {
    lowercase: 'abcdefghijklmnopqrstuvwxyz',
    uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    digits: '0123456789',
    symbols: '!@#$%^&*()-_=+[]{};:,.?'
  };
  const AMBIGUOUS = new Set(['0', 'O', '1', 'l', 'I']);

  function defaultRng(buf) {
    if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
      return globalThis.crypto.getRandomValues(buf);
    }
    throw new Error('Cryptographic random generator is unavailable in this environment.');
  }

  function randomInt(max, rng) {
    if (max <= 1) return 0;
    const limit = Math.floor(0x100000000 / max) * max;
    const buf = new Uint32Array(1);
    while (true) {
      rng(buf);
      if (buf[0] < limit) return buf[0] % max;
    }
  }

  function buildPools(options) {
    const excludeAmbiguous = Boolean(options.excludeAmbiguous);
    const filterChars = str => (excludeAmbiguous ? [...str].filter(c => !AMBIGUOUS.has(c)).join('') : str);
    const pools = [];
    if (options.lowercase !== false) pools.push(filterChars(SETS.lowercase));
    if (options.uppercase !== false) pools.push(filterChars(SETS.uppercase));
    if (options.digits !== false) pools.push(filterChars(SETS.digits));
    if (options.symbols !== false) pools.push(filterChars(SETS.symbols));

    const nonEmpty = pools.filter(p => p.length > 0);
    if (nonEmpty.length === 0) {
      throw new Error('Enable at least one character type to generate a password.');
    }
    return nonEmpty;
  }

  function calculateEntropy(length, poolSize, pools) {
    let rawBits = length * Math.log2(poolSize);
    if (Array.isArray(pools) && pools.length > 1 && length >= pools.length) {
      const sizes = pools.map(p => (typeof p === 'number' ? p : p.length));
      const total = sizes.reduce((a, b) => a + b, 0);
      if (total > 0) {
        const k = sizes.length;
        let ratio = 0;
        for (let mask = 0; mask < (1 << k); mask++) {
          let excluded = 0, pop = 0;
          for (let j = 0; j < k; j++) {
            if (mask & (1 << j)) { excluded += sizes[j]; pop++; }
          }
          const frac = (total - excluded) / total;
          if (frac > 0) ratio += (pop & 1 ? -1 : 1) * Math.pow(frac, length);
        }
        if (ratio > 0) rawBits = length * Math.log2(total) + Math.log2(ratio);
      }
    }
    const bits = Math.round(rawBits * 10) / 10;
    let strength = 'Weak';
    if (bits >= 80) strength = 'Very strong';
    else if (bits >= 60) strength = 'Strong';
    else if (bits >= 40) strength = 'Fair';
    return { bits, strength, poolSize };
  }

  function generatePassword(options = {}, rng = defaultRng) {
    const length = options.length === undefined ? 16 : Number(options.length);
    if (!Number.isInteger(length) || length < MIN_LENGTH || length > MAX_LENGTH) {
      throw new Error(`Password length must be an integer between ${MIN_LENGTH} and ${MAX_LENGTH}.`);
    }

    const pools = buildPools(options);
    const combined = pools.join('');
    const chars = [];

    if (length >= pools.length) {
      for (const pool of pools) {
        chars.push(pool[randomInt(pool.length, rng)]);
      }
    }
    while (chars.length < length) {
      chars.push(combined[randomInt(combined.length, rng)]);
    }

    for (let i = chars.length - 1; i > 0; i--) {
      const j = randomInt(i + 1, rng);
      const tmp = chars[i];
      chars[i] = chars[j];
      chars[j] = tmp;
    }

    const entropy = calculateEntropy(length, combined.length, pools);
    return {
      password: chars.join(''),
      ...entropy
    };
  }

  function generatePasswords(options = {}, rng = defaultRng) {
    const count = options.count === undefined ? 1 : Number(options.count);
    if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) {
      throw new Error(`Count must be an integer between 1 and ${MAX_COUNT}.`);
    }
    const items = [];
    let meta = null;
    for (let i = 0; i < count; i++) {
      const res = generatePassword(options, rng);
      items.push(res.password);
      meta = { bits: res.bits, strength: res.strength, poolSize: res.poolSize };
    }
    return { passwords: items, ...meta };
  }

  return {
    MAX_INPUT_BYTES,
    MIN_LENGTH,
    MAX_LENGTH,
    MAX_COUNT,
    SETS,
    calculateEntropy,
    generatePassword,
    generatePasswords
  };
}));

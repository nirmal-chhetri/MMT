(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['chmod'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const ROLES = ['owner', 'group', 'other'];
  const PRESETS = ['755', '644', '600', '700', '775', '777'];
  const encoder = new TextEncoder();

  function assertInput(input, label) {
    if (typeof input !== 'string') throw new TypeError(`${label} must be a string.`);
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error(`${label} exceeds the 256 byte limit.`);
    }
  }

  function digitToTriplet(d) {
    return { r: Boolean(d & 4), w: Boolean(d & 2), x: Boolean(d & 1) };
  }

  function tripletToDigit(t) {
    return (t.r ? 4 : 0) + (t.w ? 2 : 0) + (t.x ? 1 : 0);
  }

  function tripletToSym(t) {
    return (t.r ? 'r' : '-') + (t.w ? 'w' : '-') + (t.x ? 'x' : '-');
  }

  function fromBits(bits) {
    if (!bits || typeof bits !== 'object') {
      throw new TypeError('Permission bits must be an object.');
    }
    const clean = {};
    let octal = '';
    let symbolic = '';
    for (const role of ROLES) {
      const b = bits[role] || {};
      const t = { r: Boolean(b.r), w: Boolean(b.w), x: Boolean(b.x) };
      clean[role] = t;
      octal += String(tripletToDigit(t));
      symbolic += tripletToSym(t);
    }
    return {
      octal,
      symbolic,
      command: `chmod ${octal}`,
      bits: clean
    };
  }

  function fromOctal(input) {
    assertInput(input, 'Octal mode');
    const trimmed = input.trim();
    const match = /^0?([0-7]{3})$/.exec(trimmed);
    if (!match) {
      throw new Error('Use 3 octal digits between 000 and 777 (e.g., 755 or 0644).');
    }
    const digits = match[1];
    return fromBits({
      owner: digitToTriplet(Number(digits[0])),
      group: digitToTriplet(Number(digits[1])),
      other: digitToTriplet(Number(digits[2]))
    });
  }

  function fromSymbolic(input) {
    assertInput(input, 'Symbolic mode');
    let s = input.trim();
    if (s.length === 10 && /^[-dlcbps]/.test(s)) {
      s = s.slice(1);
    }
    if (!/^([r-][w-][x-]){3}$/.test(s)) {
      throw new Error('Use 9 symbolic characters like rwxr-xr-x (optional leading file type -/d/l).');
    }
    return fromBits({
      owner: { r: s[0] === 'r', w: s[1] === 'w', x: s[2] === 'x' },
      group: { r: s[3] === 'r', w: s[4] === 'w', x: s[5] === 'x' },
      other: { r: s[6] === 'r', w: s[7] === 'w', x: s[8] === 'x' }
    });
  }

  return {
    MAX_INPUT_BYTES,
    ROLES,
    PRESETS,
    fromBits,
    fromOctal,
    fromSymbolic
  };
}));

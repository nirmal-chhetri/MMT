(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["extract-ip-v6"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

function expandV6(raw) {
    let s = raw.toLowerCase();
    if (s.includes(':::')) return null;
    const parts = s.split('::');
    if (parts.length > 2) return null;
    const left = parts[0] ? parts[0].split(':') : [];
    const right = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
    if (parts.length === 1 && left.length !== 8) return null;
    if (parts.length === 2 && left.length + right.length >= 8) return null;
    const groups = parts.length === 2 ? [...left, ...Array(8 - left.length - right.length).fill('0'), ...right] : left;
    if (groups.length !== 8 || !groups.every(g => /^[0-9a-f]{1,4}$/.test(g))) return null;
    return groups.map(g => g.padStart(4, '0')).join(':');
  }
  function run(input, mode = 'Unique IPv6 addresses') {
    assertInput(input);
    const cands = input.match(/(?<![0-9a-fA-F:])[0-9a-fA-F:]{2,39}(?![0-9a-fA-F:])/g) || [];
    const valid = [];
    for (const c of cands) {
      if (!c.includes(':')) continue;
      if (c.split(':').length < 3 && !c.includes('::')) continue;
      const exp = expandV6(c);
      if (exp) valid.push({ raw: c.toLowerCase(), exp });
    }
    if (!valid.length) return 'No valid IPv6 addresses found.';
    if (mode === 'Keep duplicates') return valid.map(v => v.raw).join('\n');
    if (mode === 'Expanded full 32-hex form') return [...new Set(valid.map(v => v.exp))].join('\n');
    return [...new Set(valid.map(v => v.raw))].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Connect [2001:db8::1]:443, peer fe80::1ff:fe23:4567:890a, loopback ::1, bad 99999::1.",
      modes: ["Unique IPv6 addresses","Expanded full 32-hex form","Keep duplicates"],
      code: true,
      placeholder: "Paste logs or text containing IPv6 addresses…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

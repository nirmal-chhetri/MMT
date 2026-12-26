(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ipv6-validator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function parseIpv6Groups(raw) {
    let s = raw.trim().replace(/%.*$/, '');
    if (!s) return { error: 'Empty IPv6 address.' };
    if ((s.match(/::/g) || []).length > 1) return { error: 'IPv6 cannot contain more than one "::" compression.' };
    if (/:::/.test(s)) return { error: 'Invalid ":::" sequence.' };
    const v4m = /:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/.exec(s);
    if (v4m) {
      const oct = v4m[1].split('.');
      if (oct.some(x => (x.length > 1 && x[0] === '0') || Number(x) > 255)) return { error: 'Invalid embedded IPv4 suffix.' };
      const o = oct.map(Number);
      const hi = ((o[0] << 8) | o[1]).toString(16), lo = ((o[2] << 8) | o[3]).toString(16);
      s = s.slice(0, v4m.index + 1) + hi + ':' + lo;
    }
    const halves = s.split('::');
    const left = halves[0] ? halves[0].split(':') : [];
    const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
    const all = [...left, ...right];
    for (const g of all) if (!/^[0-9a-f]{1,4}$/i.test(g)) return { error: `Invalid 16-bit hextet "${g}".` };
    if (halves.length === 1 && left.length !== 8) return { error: `Expected 8 groups without "::", found ${left.length}.` };
    if (halves.length === 2 && left.length + right.length >= 8) return { error: '"::" must compress at least one zero group.' };
    const fill = halves.length === 2 ? new Array(8 - left.length - right.length).fill(0) : [];
    return { groups: [...left.map(x => parseInt(x, 16)), ...fill, ...right.map(x => parseInt(x, 16))] };
  }
  function compressRfc5952(g) {
    let bestStart = -1, bestLen = 1, curStart = -1, curLen = 0;
    for (let i = 0; i < 8; i++) {
      if (g[i] === 0) { if (curStart === -1) curStart = i; curLen++; if (curLen > bestLen) { bestStart = curStart; bestLen = curLen; } }
      else { curStart = -1; curLen = 0; }
    }
    const hex = g.map(x => x.toString(16));
    if (bestStart === -1) return hex.join(':');
    return hex.slice(0, bestStart).join(':') + '::' + hex.slice(bestStart + bestLen).join(':');
  }
  function classifyIpv6(g) {
    if (g.every(x => x === 0)) return 'Unspecified (::/128)';
    if (g.slice(0, 7).every(x => x === 0) && g[7] === 1) return 'Loopback (::1/128)';
    if (g.slice(0, 5).every(x => x === 0) && g[5] === 0xffff) return 'IPv4-mapped (::ffff:0:0/96)';
    if ((g[0] & 0xff00) === 0xff00) return 'Multicast (ff00::/8)';
    if ((g[0] & 0xffc0) === 0xfe80) return 'Link-Local Unicast (fe80::/10)';
    if ((g[0] & 0xfe00) === 0xfc00) return 'Unique Local Address ULA (fc00::/7)';
    if (g[0] === 0x2001 && g[1] === 0x0db8) return 'Documentation (2001:db8::/32)';
    if ((g[0] & 0xe000) === 0x2000) return 'Global Unicast (2000::/3)';
    return 'Reserved / Special';
  }
  function validateIpv6(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const res = parseIpv6Groups(input);
    if (res.error) return { valid: false, input: input.trim(), reason: res.error };
    return {
      valid: true,
      expanded: res.groups.map(x => x.toString(16).padStart(4, '0')).join(':'),
      compressed: compressRfc5952(res.groups),
      scope: classifyIpv6(res.groups)
    };
  }
  function run(input, mode = 'Validate') {
    const r = validateIpv6(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (!r.valid) return `Valid : NO\nInput : ${r.input}\nReason: ${r.reason}`;
    return `Valid     : YES\nCompressed: ${r.compressed}\nExpanded  : ${r.expanded}\nScope     : ${r.scope}`;
  }
  return { MAX_INPUT_BYTES, validateIpv6, run, panelConfig: {
    sample: '2001:0db8:0000:0000:0000:ff00:0042:8329', modes: ['Validate', 'JSON'], code: true,
    placeholder: 'Enter an IPv6 address (e.g., 2001:db8::1, ::ffff:192.0.2.1)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

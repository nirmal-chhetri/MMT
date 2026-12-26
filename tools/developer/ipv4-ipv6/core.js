(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['ipv4-ipv6'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const encoder = new TextEncoder();

  function parseIpv4Part(str) {
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(str);
    if (!m) return null;
    const octs = [];
    for (let i = 1; i <= 4; i++) {
      if (m[i].length > 1 && m[i][0] === '0') throw new Error(`Leading zero in IPv4 octet "${m[i]}" is invalid.`);
      const n = Number(m[i]);
      if (n < 0 || n > 255) throw new Error(`IPv4 octet "${m[i]}" must be between 0 and 255.`);
      octs.push(n);
    }
    return [(octs[0] << 8) | octs[1], (octs[2] << 8) | octs[3]];
  }

  function parseIpv6Groups(input) {
    if (typeof input !== 'string') throw new TypeError('IP address must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 256 byte limit.');
    }
    let raw = input.trim();
    if (!raw) throw new Error('Enter an IPv6 address (e.g., 2001:0db8::1) or IPv4 address.');
    if (raw.startsWith('[') && raw.endsWith(']')) raw = raw.slice(1, -1);

    // Pure IPv4 input -> convert to IPv4-mapped IPv6 (::ffff:a.b.c.d)
    if (!raw.includes(':')) {
      const v4 = parseIpv4Part(raw);
      if (!v4) throw new Error('Invalid IPv6 or IPv4 address.');
      return [0, 0, 0, 0, 0, 0xffff, v4[0], v4[1]];
    }

    const dbl = raw.split('::');
    if (dbl.length > 2) throw new Error('IPv6 address can contain at most one "::" compression.');

    function parseSide(side, allowIpv4Tail) {
      if (!side) return [];
      const parts = side.split(':');
      const out = [];
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (!part) throw new Error('Empty group in IPv6 address.');
        if (allowIpv4Tail && i === parts.length - 1 && part.includes('.')) {
          const v4 = parseIpv4Part(part);
          if (!v4) throw new Error(`Invalid embedded IPv4 address "${part}".`);
          out.push(v4[0], v4[1]);
        } else {
          if (!/^[0-9a-f]{1,4}$/i.test(part)) {
            throw new Error(`Invalid IPv6 hextet "${part}".`);
          }
          out.push(parseInt(part, 16));
        }
      }
      return out;
    }

    const left = parseSide(dbl[0], dbl.length === 1);
    const right = dbl.length === 2 ? parseSide(dbl[1], true) : [];

    if (dbl.length === 1) {
      if (left.length !== 8) throw new Error('Uncompressed IPv6 address must have exactly 8 groups.');
      return left;
    }
    const missing = 8 - (left.length + right.length);
    if (missing < 1) throw new Error('Invalid "::" compression (too many groups).');
    return [...left, ...new Array(missing).fill(0), ...right];
  }

  function isIpv4Mapped(g) {
    return g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0xffff;
  }

  function groupsToIpv4(hi, lo) {
    return `${(hi >>> 8) & 255}.${hi & 255}.${(lo >>> 8) & 255}.${lo & 255}`;
  }

  // RFC 5952 canonical compression: lowercase, strip leading zeros, compress longest zero run >= 2 (leftmost tie-break).
  function compressIpv6(groups) {
    if (isIpv4Mapped(groups)) {
      return `::ffff:${groupsToIpv4(groups[6], groups[7])}`;
    }
    let bestStart = -1, bestLen = 0;
    let curStart = -1, curLen = 0;
    for (let i = 0; i < 8; i++) {
      if (groups[i] === 0) {
        if (curStart === -1) { curStart = i; curLen = 1; }
        else curLen++;
        if (curLen > bestLen) { bestStart = curStart; bestLen = curLen; }
      } else {
        curStart = -1; curLen = 0;
      }
    }
    const hex = groups.map(v => v.toString(16));
    if (bestLen < 2) return hex.join(':');
    const pre = hex.slice(0, bestStart).join(':');
    const post = hex.slice(bestStart + bestLen).join(':');
    return `${pre}::${post}`;
  }

  function classifyScope(g) {
    if (g.every(v => v === 0)) return 'Unspecified (::/128)';
    if (g.slice(0, 7).every(v => v === 0) && g[7] === 1) return 'Loopback (::1/128)';
    if (isIpv4Mapped(g)) return 'IPv4-mapped IPv6 (::ffff:0:0/96)';
    if (g[0] === 0x2001 && g[1] === 0x0db8) return 'Documentation (2001:db8::/32, RFC 3849)';
    if ((g[0] & 0xff00) === 0xff00) return 'Multicast (ff00::/8)';
    if ((g[0] & 0xffc0) === 0xfe80) return 'Link-local unicast (fe80::/10)';
    if ((g[0] & 0xfe00) === 0xfc00) return 'Unique local address (fc00::/7, RFC 4193)';
    if ((g[0] & 0xe000) === 0x2000) return 'Global unicast (2000::/3)';
    return 'Reserved / Other';
  }

  function inspectIpv6(input) {
    const groups = parseIpv6Groups(input);
    const expanded = groups.map(v => v.toString(16).padStart(4, '0')).join(':');
    const hex32 = expanded.replace(/:/g, '');
    const compressed = compressIpv6(groups);
    const mappedIpv4 = isIpv4Mapped(groups) ? groupsToIpv4(groups[6], groups[7]) : null;
    const scope = classifyScope(groups);
    return { compressed, expanded, hex32, mappedIpv4, scope };
  }

  function formatIpv6(input, mode = 'Inspect (RFC 5952)') {
    const r = inspectIpv6(input);
    if (mode === 'Compress (RFC 5952)') return r.compressed;
    if (mode === 'Expand (Full)') return r.expanded;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const rows = [
      ['Compressed (RFC 5952)', r.compressed],
      ['Expanded (Full)', r.expanded],
      ['32-hex flat', r.hex32],
      ['Scope', r.scope]
    ];
    if (r.mappedIpv4) rows.push(['Mapped IPv4', r.mappedIpv4]);
    return rows.map(([k, v]) => `${k.padEnd(22)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    parseIpv6Groups,
    compressIpv6,
    inspectIpv6,
    formatIpv6,
    panelConfig: {
      sample: '2001:0db8:0000:0000:0000:ff00:0042:8329',
      modes: ['Inspect (RFC 5952)', 'Compress (RFC 5952)', 'Expand (Full)', 'JSON'],
      code: true,
      placeholder: 'Enter an IPv6 address (or IPv4 to map to ::ffff:)…',
      limitText: 'Up to 256 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatIpv6
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['cidr'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const encoder = new TextEncoder();

  function intToIp(n) {
    return `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;
  }

  function classifyClass(firstOctet) {
    if (firstOctet < 128) return 'Class A';
    if (firstOctet < 192) return 'Class B';
    if (firstOctet < 224) return 'Class C';
    if (firstOctet < 240) return 'Class D (Multicast)';
    return 'Class E (Reserved)';
  }

  function classifyScope(ipInt) {
    const a = (ipInt >>> 24) & 255;
    const b = (ipInt >>> 16) & 255;
    const c = (ipInt >>> 8) & 255;
    if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) {
      return 'Private (RFC 1918)';
    }
    if (a === 127) return 'Loopback (RFC 1122)';
    if (a === 169 && b === 254) return 'Link-local (RFC 3927)';
    if (a === 100 && b >= 64 && b <= 127) return 'Shared / CGNAT (RFC 6598)';
    if (a >= 224 && a <= 239) return 'Multicast (RFC 5771)';
    if (a === 0) return 'This network / Unspecified (RFC 1122)';
    if (ipInt === 0xffffffff) return 'Limited broadcast';
    if ((a === 192 && b === 0 && c === 2) || (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113)) {
      return 'Documentation (RFC 5737)';
    }
    if (a >= 240) return 'Reserved (RFC 1112)';
    return 'Public';
  }

  function calculateCidr(input) {
    if (typeof input !== 'string') throw new TypeError('CIDR input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 256 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter an IPv4 CIDR block, such as 192.168.1.10/24.');

    const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/.exec(trimmed);
    if (!match) {
      throw new Error('Use IPv4 CIDR format a.b.c.d/prefix (e.g., 192.168.1.10/24).');
    }

    const octets = [];
    for (let i = 1; i <= 4; i++) {
      const part = match[i];
      if (part.length > 1 && part[0] === '0') {
        throw new Error(`Leading zero in octet "${part}" is not permitted.`);
      }
      const n = Number(part);
      if (n < 0 || n > 255) {
        throw new Error(`Octet "${part}" must be between 0 and 255.`);
      }
      octets.push(n);
    }

    const prefixStr = match[5];
    if (prefixStr.length > 1 && prefixStr[0] === '0') {
      throw new Error(`Leading zero in prefix "/${prefixStr}" is not permitted.`);
    }
    const prefix = Number(prefixStr);
    if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
      throw new Error('Prefix length must be an integer between 0 and 32.');
    }

    const ipInt = (((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0);
    const maskInt = prefix === 0 ? 0 : ((0xffffffff << (32 - prefix)) >>> 0);
    const wildcardInt = (~maskInt) >>> 0;
    const networkInt = (ipInt & maskInt) >>> 0;
    const broadcastInt = (networkInt | wildcardInt) >>> 0;
    const totalAddresses = Math.pow(2, 32 - prefix);

    let usableHosts;
    let firstUsable;
    let lastUsable;
    let broadcast;
    let note = null;

    if (prefix === 32) {
      usableHosts = 1;
      firstUsable = intToIp(networkInt);
      lastUsable = firstUsable;
      broadcast = null;
      note = 'Single host route (/32 — no broadcast address)';
    } else if (prefix === 31) {
      usableHosts = 2;
      firstUsable = intToIp(networkInt);
      lastUsable = intToIp(broadcastInt);
      broadcast = null;
      note = 'RFC 3021 point-to-point link (2 usable hosts, no broadcast)';
    } else {
      usableHosts = totalAddresses - 2;
      firstUsable = intToIp((networkInt + 1) >>> 0);
      lastUsable = intToIp((broadcastInt - 1) >>> 0);
      broadcast = intToIp(broadcastInt);
    }

    return {
      input: trimmed,
      cidr: `${intToIp(networkInt)}/${prefix}`,
      ipAddress: intToIp(ipInt),
      prefix,
      network: intToIp(networkInt),
      broadcast,
      netmask: intToIp(maskInt),
      wildcard: intToIp(wildcardInt),
      firstUsable,
      lastUsable,
      usableHosts,
      totalAddresses,
      ipClass: classifyClass(octets[0]),
      scope: classifyScope(ipInt),
      note
    };
  }

  function formatCidr(input, mode = 'Summary') {
    const res = calculateCidr(input);
    if (mode === 'JSON') return JSON.stringify(res, null, 2);
    const rows = [
      ['CIDR block', res.cidr],
      ['Input IP', res.ipAddress],
      ['Network', res.network],
      ['Broadcast', res.broadcast ?? 'N/A'],
      ['Netmask', res.netmask],
      ['Wildcard mask', res.wildcard],
      ['First usable', res.firstUsable],
      ['Last usable', res.lastUsable],
      ['Usable hosts', res.usableHosts.toLocaleString()],
      ['Total addresses', res.totalAddresses.toLocaleString()],
      ['Class', res.ipClass],
      ['Scope', res.scope]
    ];
    if (res.note) rows.push(['Note', res.note]);
    return rows.map(([k, v]) => `${k.padEnd(16)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    intToIp,
    calculateCidr,
    formatCidr,
    panelConfig: {
      sample: '192.168.1.10/24',
      modes: ['Summary', 'JSON'],
      code: true,
      placeholder: 'Enter IPv4 CIDR (e.g., 192.168.1.10/24)…',
      limitText: 'Up to 256 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatCidr
    }
  };
}));

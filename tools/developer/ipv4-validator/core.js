(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ipv4-validator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function classifyIpv4(o) {
    const [a, b, c] = o;
    if (a === 0) return 'Current network (RFC 1122 0.0.0.0/8)';
    if (a === 10) return 'Private RFC 1918 (10.0.0.0/8)';
    if (a === 100 && b >= 64 && b <= 127) return 'Shared CGNAT (RFC 6598 100.64.0.0/10)';
    if (a === 127) return 'Loopback (127.0.0.0/8)';
    if (a === 169 && b === 254) return 'Link-Local APIPA (169.254.0.0/16)';
    if (a === 172 && b >= 16 && b <= 31) return 'Private RFC 1918 (172.16.0.0/12)';
    if (a === 192 && b === 0 && c === 2) return 'Documentation TEST-NET-1 (RFC 5737)';
    if (a === 192 && b === 168) return 'Private RFC 1918 (192.168.0.0/16)';
    if (a === 198 && b === 51 && c === 100) return 'Documentation TEST-NET-2 (RFC 5737)';
    if (a === 203 && b === 0 && c === 113) return 'Documentation TEST-NET-3 (RFC 5737)';
    if (a >= 224 && a <= 239) return 'Multicast (224.0.0.0/4)';
    if (a === 255 && b === 255 && c === 255 && o[3] === 255) return 'Limited Broadcast';
    if (a >= 240) return 'Reserved for future use (240.0.0.0/4)';
    return 'Public / Globally routable';
  }
  function validateIpv4(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    const parts = s.split('.');
    if (parts.length !== 4) return { valid: false, input: s, reason: 'IPv4 must contain exactly 4 dot-separated octets.' };
    const octets = [];
    for (const p of parts) {
      if (!/^\d{1,3}$/.test(p)) return { valid: false, input: s, reason: `Octet "${p}" is not a decimal number.` };
      if (p.length > 1 && p[0] === '0') return { valid: false, input: s, reason: `Leading zero in octet "${p}" is ambiguous (octal risk).` };
      const v = Number(p);
      if (v > 255) return { valid: false, input: s, reason: `Octet "${p}" exceeds 255.` };
      octets.push(v);
    }
    const uint32 = (((octets[0]<<24)|(octets[1]<<16)|(octets[2]<<8)|octets[3]) >>> 0);
    return { valid: true, ip: octets.join('.'), scope: classifyIpv4(octets), uint32, hex: '0x' + uint32.toString(16).padStart(8, '0') };
  }
  function run(input, mode = 'Validate') {
    const r = validateIpv4(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (!r.valid) return `Valid : NO\nInput : ${r.input}\nReason: ${r.reason}`;
    return `Valid : YES\nIPv4  : ${r.ip}\nScope : ${r.scope}\nUint32: ${r.uint32} (${r.hex})`;
  }
  return { MAX_INPUT_BYTES, validateIpv4, run, panelConfig: {
    sample: '100.64.12.5', modes: ['Validate', 'JSON'], code: true,
    placeholder: 'Enter an IPv4 address (e.g., 192.168.1.1, 100.64.12.5)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

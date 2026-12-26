(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["cidr-contains-ip"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 16384;
  const enc = new TextEncoder();
  function parseIpv4(s) {
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s.trim());
    if (!m) throw new Error(`Invalid IPv4 address "${s}".`);
    const o = [1,2,3,4].map(i => { const v = Number(m[i]); if ((m[i].length > 1 && m[i][0] === '0') || v > 255) throw new Error(`Invalid octet "${m[i]}".`); return v; });
    return (((o[0]<<24)|(o[1]<<16)|(o[2]<<8)|o[3]) >>> 0);
  }
  const toIp = n => `${(n>>>24)&255}.${(n>>>16)&255}.${(n>>>8)&255}.${n&255}`;
  function checkCidrContains(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 16,384 byte limit.');
    const tokens = input.trim().split(/[,\r\n]+/).map(s => s.trim()).filter(Boolean);
    if (tokens.length < 2) throw new Error('Provide "CIDR, ip1[, ip2...]" (e.g., 10.20.0.0/16, 10.20.5.9).');
    const [ipStr, prefStr] = tokens[0].split('/');
    if (!prefStr || !/^\d{1,2}$/.test(prefStr) || Number(prefStr) > 32) throw new Error('First entry must be a valid IPv4 CIDR (e.g., 10.20.0.0/16).');
    const prefix = Number(prefStr);
    const mask = prefix === 0 ? 0 : ((0xffffffff << (32 - prefix)) >>> 0);
    const network = (parseIpv4(ipStr) & mask) >>> 0;
    const broadcast = (network | (~mask >>> 0)) >>> 0;
    const results = tokens.slice(1).map(ip => {
      const val = parseIpv4(ip);
      const inside = ((val & mask) >>> 0) === network;
      return { ip, inside };
    });
    return { cidr: `${toIp(network)}/${prefix}`, range: `${toIp(network)} – ${toIp(broadcast)}`, results };
  }
  function run(input, mode = 'Report') {
    const r = checkCidrContains(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`CIDR : ${r.cidr} (${r.range})`, '', ...r.results.map(x => `${x.inside ? 'MATCH  ' : 'OUTSIDE'}  ${x.ip}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, checkCidrContains, run, panelConfig: {
    sample: '10.20.0.0/16\n10.20.5.42\n10.21.0.1\n10.20.255.254', modes: ['Report', 'JSON'], code: true,
    placeholder: 'Line 1: CIDR (10.20.0.0/16), lines 2+: IPv4 addresses…', limitText: 'Up to 16,384 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

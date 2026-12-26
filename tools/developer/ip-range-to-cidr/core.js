(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ip-range-to-cidr"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function parseIpBig(s) {
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s.trim());
    if (!m) throw new Error(`Invalid IPv4 address "${s}".`);
    let acc = 0n;
    for (let i = 1; i <= 4; i++) {
      const v = Number(m[i]);
      if ((m[i].length > 1 && m[i][0] === '0') || v > 255) throw new Error(`Invalid octet "${m[i]}".`);
      acc = (acc << 8n) | BigInt(v);
    }
    return acc;
  }
  const bigToIp = n => `${(n>>24n)&255n}.${(n>>16n)&255n}.${(n>>8n)&255n}.${n&255n}`;
  function ipRangeToCidrs(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/\s*(?:-|to|–|,)\s*/i).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter "startIP - endIP" (e.g., 192.168.1.1 - 192.168.1.5).');
    let cur = parseIpBig(parts[0]);
    const end = parseIpBig(parts[1]);
    if (cur > end) throw new Error('Start IP must be less than or equal to End IP.');
    const cidrs = [];
    while (cur <= end) {
      let tz = 0;
      if (cur === 0n) tz = 32;
      else { let tmp = cur; while ((tmp & 1n) === 0n && tz < 32) { tmp >>= 1n; tz++; } }
      const rem = end - cur + 1n;
      let spanBits = 0;
      while ((1n << BigInt(spanBits + 1)) <= rem && spanBits < 32) spanBits++;
      const bits = Math.min(tz, spanBits);
      cidrs.push(`${bigToIp(cur)}/${32 - bits}`);
      cur += 1n << BigInt(bits);
    }
    return { start: bigToIp(parseIpBig(parts[0])), end: bigToIp(end), totalAddresses: (end - parseIpBig(parts[0]) + 1n).toString(), cidrs };
  }
  function run(input, mode = 'CIDR list') {
    const r = ipRangeToCidrs(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`Range: ${r.start} – ${r.end} (${r.totalAddresses} addresses → ${r.cidrs.length} CIDR block(s)):`, '', ...r.cidrs].join('\n');
  }
  return { MAX_INPUT_BYTES, ipRangeToCidrs, run, panelConfig: {
    sample: '192.168.1.1 - 192.168.1.5', modes: ['CIDR list', 'JSON'], code: true,
    placeholder: 'e.g., 192.168.1.1 - 192.168.1.5 or 10.0.0.0 - 10.0.3.255…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

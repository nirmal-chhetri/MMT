(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["dns-record-types-ref"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const ROWS = [["A","RFC 1035 (1)","Maps hostname to 32-bit IPv4 address"],["AAAA","RFC 3596 (28)","Maps hostname to 128-bit IPv6 address"],["CNAME","RFC 1035 (5)","Canonical name alias pointing to another domain"],["MX","RFC 1035 (15)","Mail exchange servers with priority values"],["TXT","RFC 1035 (16)","Arbitrary text records (SPF, DKIM, DMARC, verification)"],["NS","RFC 1035 (2)","Authoritative name servers for a DNS zone"],["SOA","RFC 1035 (6)","Start of Authority (primary NS, serial, refresh/retry/TTL)"],["PTR","RFC 1035 (12)","Reverse DNS pointer (IP to hostname)"],["SRV","RFC 2782 (33)","Service locator (priority, weight, port, target)"],["CAA","RFC 8659 (257)","Restricts which Certificate Authorities may issue TLS certs"],["SVCB / HTTPS","RFC 9460 (64/65)","Service binding, HTTP/3 ALPN hints, and apex aliasing"],["TLSA","RFC 6698 (52)","DANE TLS certificate association"],["DS","RFC 4034 (43)","DNSSEC Delegation Signer hash in parent zone"],["DNSKEY","RFC 4034 (48)","Public signing key for DNSSEC zone validation"]];
  function lookup(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 512 byte limit.');
    const q = query.trim().toLowerCase().replace(/×/g, 'x');
    if (!q) return ROWS;
    const hits = ROWS.filter(r => r.join(' ').toLowerCase().replace(/×/g, 'x').includes(q));
    if (!hits.length) throw new Error(`No entry matches "${query.trim()}".`);
    return hits;
  }
  function run(input, mode = 'Search') {
    const list = mode === 'Show all' ? ROWS : lookup(input);
    if (mode === 'JSON') return JSON.stringify(list, null, 2);
    return ["TYPE              RFC / CODE          PURPOSE", ...list.map(r => r[0].padEnd(16) + '  ' + r[1].padEnd(18) + '  ' + (r[2] || ''))].join('\n');
  }
  return { MAX_INPUT_BYTES, ROWS, lookup, run, panelConfig: {
    sample: "mail", modes: ['Search', 'Show all', 'JSON'], code: true,
    placeholder: "Search DNS type (A, MX, CAA, TXT, mail, tls, ipv6)…", limitText: 'Up to 512 bytes · 100% offline', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

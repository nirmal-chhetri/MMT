(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pps-to-bps"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function convert(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "pps" or "pps, packetBytes" (default 1500 B, e.g., 10000, 1500).');
    const parts = t.split(/[,;@\n]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 1 || parts.length > 2) throw new Error('Enter "pps" or "pps, packetBytes".');
    const pps = Number(parts[0].replace(/pps$/i, '').replace(/,/g, '').trim());
    const pktBytes = parts[1] ? Number(parts[1].replace(/b(?:ytes?)?$/i, '').replace(/,/g, '').trim()) : 1500;
    if (!Number.isFinite(pps) || pps < 0) throw new Error('PPS must be a non-negative finite number.');
    if (!Number.isFinite(pktBytes) || pktBytes <= 0 || pktBytes > 65535) throw new Error('Packet size must be 1–65,535 bytes.');
    const bps = cz(pps * pktBytes * 8);
    const wireBps = cz(pps * (pktBytes + 20) * 8); // +20B Ethernet preamble/IFG
    return { pps: cz(pps), packetBytes: pktBytes, bps, mbps: cz(bps / 1e6), gbps: cz(bps / 1e9), wireMbps: cz(wireBps / 1e6) };
  }

  function format(input) {
    const r = convert(input);
    return [
      'Rate (PPS)       : ' + r.pps + ' pps (' + r.packetBytes + ' B/pkt)',
      'Payload bitrate  : ' + Number(r.mbps.toFixed(6)) + ' Mbps (' + r.bps + ' bps)',
      'Payload (Gbps)   : ' + Number(r.gbps.toFixed(6)) + ' Gbps',
      'L1 Wire (+20B)   : ' + Number(r.wireMbps.toFixed(6)) + ' Mbps'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '10000, 1500', modes: ['Calculate'], code: true, placeholder: 'pps, packetBytes (e.g., 10000, 1500 or 1488095, 64)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };
}));

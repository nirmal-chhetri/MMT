(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["bandwidth-transfer"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const SIZE_F = Object.assign(Object.create(null), {
    b: 1, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12,
    kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3, tib: 1024 ** 4
  });
  const SPD_F = Object.assign(Object.create(null), {
    bps: 1, kbps: 1e3, mbps: 1e6, gbps: 1e9, 'b/s': 8, 'kb/s': 8e3, 'mb/s': 8e6, 'mib/s': 8 * 1048576
  });

  function fmtDur(sec) {
    if (sec < 1) return (sec * 1000).toFixed(1) + ' ms';
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const parts = [];
    if (d) parts.push(d + 'd');
    if (h) parts.push(h + 'h');
    if (m) parts.push(m + 'm');
    parts.push(Number(s.toFixed(2)) + 's');
    return parts.join(' ');
  }

  function convert(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "size, speed" (e.g., 10 GB, 100 Mbps).');
    const parts = t.split(/[,;@\n]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter exactly two values: "file size, speed" (e.g., 10 GB, 100 Mbps).');

    const sm = /^(\d+(?:\.\d+)?)\s*([a-zA-Z]*)$/.exec(parts[0].replace(/,/g, ''));
    const bm = /^(\d+(?:\.\d+)?)\s*([a-zA-Z/]*)$/.exec(parts[1].replace(/,/g, ''));
    if (!sm || !bm) throw new Error('Use valid size and speed units (e.g., 10 GB, 100 Mbps).');

    const sVal = Number(sm[1]), bVal = Number(bm[1]);
    if (!Number.isFinite(sVal) || !Number.isFinite(bVal) || sVal < 0 || bVal <= 0) {
      throw new Error('File size must be >= 0 and speed must be > 0.');
    }
    const sUnit = (sm[2] || 'GB').toLowerCase();
    const bUnit = (bm[2] || 'Mbps').toLowerCase();
    if (!SIZE_F[sUnit]) throw new Error('Unknown size unit "' + sm[2] + '". Use B, KB/KiB, MB/MiB, GB/GiB, TB/TiB.');
    if (!SPD_F[bUnit]) throw new Error('Unknown speed unit "' + bm[2] + '". Use bps, kbps, Mbps, Gbps, MB/s.');

    const bytes = sVal * SIZE_F[sUnit];
    const bps = bVal * SPD_F[bUnit];
    const seconds = bytes === 0 ? 0 : (bytes * 8) / bps;
    const realisticSeconds = seconds / 0.9;
    return {
      bytes, bps,
      mbPerSec: Number((bps / 8e6).toFixed(4)),
      seconds: Number(seconds.toFixed(4)),
      duration: fmtDur(seconds),
      realisticDuration: fmtDur(realisticSeconds)
    };
  }

  function format(input) {
    const r = convert(input);
    return [
      'Throughput       : ' + r.mbPerSec + ' MB/s',
      'Ideal time       : ' + r.duration + ' (' + r.seconds + ' s)',
      'Realistic (90%)  : ' + r.realisticDuration
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: {
      sample: '10 GB, 100 Mbps',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "file size, speed" (e.g., 10 GB, 100 Mbps or 2 GiB, 50 Mbps)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

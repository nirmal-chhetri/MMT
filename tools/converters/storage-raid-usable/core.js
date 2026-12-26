(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["storage-raid-usable"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();

  function convert(input, mode = 'RAID 5') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "drives, sizeTB" [, raidLevel] (e.g., 4, 4TB, RAID5).');
    const parts = t.split(/[,;\n]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 2 || parts.length > 3) throw new Error('Enter "drives, sizeTB" or "drives, sizeTB, RAID5".');
    const drives = Number(parts[0]);
    const sm = /^(\d+(?:\.\d+)?)\s*(gb|tb)?$/i.exec(parts[1]);
    if (!Number.isInteger(drives) || drives < 1 || drives > 1000) throw new Error('Drive count must be an integer 1–1000.');
    if (!sm) throw new Error('Enter drive size in TB or GB (e.g., 4TB).');
    const sizeTb = (sm[2] || 'tb').toLowerCase() === 'gb' ? Number(sm[1]) / 1000 : Number(sm[1]);
    if (sizeTb <= 0) throw new Error('Drive size must be > 0.');
    const levelRaw = (parts[2] || mode).toUpperCase().replace(/[^0-9]/g, '');
    const rawTb = drives * sizeTb;
    let usableTb, fault;
    if (levelRaw === '0') {
      if (drives < 2) throw new Error('RAID 0 requires at least 2 drives.');
      usableTb = rawTb; fault = '0 drives (striping only)';
    } else if (levelRaw === '1') {
      if (drives < 2) throw new Error('RAID 1 requires at least 2 drives.');
      usableTb = sizeTb; fault = (drives - 1) + ' drive(s)';
    } else if (levelRaw === '5') {
      if (drives < 3) throw new Error('RAID 5 requires at least 3 drives.');
      usableTb = (drives - 1) * sizeTb; fault = '1 drive';
    } else if (levelRaw === '6') {
      if (drives < 4) throw new Error('RAID 6 requires at least 4 drives.');
      usableTb = (drives - 2) * sizeTb; fault = '2 drives';
    } else if (levelRaw === '10') {
      if (drives < 4 || drives % 2 !== 0) throw new Error('RAID 10 requires an even number of >= 4 drives.');
      usableTb = (drives / 2) * sizeTb; fault = '1 drive per mirrored pair';
    } else {
      throw new Error('Supported RAID levels: RAID 0, 1, 5, 6, 10.');
    }
    const usableTiB = (usableTb * 1e12) / (1024 ** 4);
    return {
      raid: 'RAID ' + levelRaw, drives, sizeTb, rawTb: Number(rawTb.toFixed(3)),
      usableTb: Number(usableTb.toFixed(3)), usableTiB: Number(usableTiB.toFixed(3)),
      efficiencyPct: Number(((usableTb / rawTb) * 100).toFixed(2)), faultTolerance: fault
    };
  }

  function format(input, mode = 'RAID 5') {
    const r = convert(input, mode);
    return [
      'Array            : ' + r.raid + ' (' + r.drives + ' × ' + r.sizeTb + ' TB)',
      'Raw capacity     : ' + r.rawTb + ' TB',
      'Usable (SI TB)   : ' + r.usableTb + ' TB',
      'Usable (IEC TiB) : ' + r.usableTiB + ' TiB',
      'Efficiency       : ' + r.efficiencyPct + '%',
      'Fault tolerance  : ' + r.faultTolerance
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '4, 4TB, RAID5', modes: ['RAID 5', 'RAID 0', 'RAID 1', 'RAID 6', 'RAID 10'], code: true, placeholder: 'drives, sizeTB, level (e.g., 4, 4TB, RAID5)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };
}));

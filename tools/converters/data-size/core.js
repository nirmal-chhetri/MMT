(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['data-size'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();

  const FACTORS = Object.assign(Object.create(null), {
    bit: 0.125,
    B: 1,
    KB: 1e3,
    MB: 1e6,
    GB: 1e9,
    TB: 1e12,
    PB: 1e15,
    KiB: 1024,
    MiB: 1024 ** 2,
    GiB: 1024 ** 3,
    TiB: 1024 ** 4,
    PiB: 1024 ** 5
  });

  const ALIASES = Object.assign(Object.create(null), {
    bit: 'bit', bits: 'bit',
    b: 'B', byte: 'B', bytes: 'B',
    kb: 'KB', kilobyte: 'KB', kilobytes: 'KB',
    mb: 'MB', megabyte: 'MB', megabytes: 'MB',
    gb: 'GB', gigabyte: 'GB', gigabytes: 'GB',
    tb: 'TB', terabyte: 'TB', terabytes: 'TB',
    pb: 'PB', petabyte: 'PB', petabytes: 'PB',
    kib: 'KiB', kibibyte: 'KiB', kibibytes: 'KiB',
    mib: 'MiB', mebibyte: 'MiB', mebibytes: 'MiB',
    gib: 'GiB', gibibyte: 'GiB', gibibytes: 'GiB',
    tib: 'TiB', tebibyte: 'TiB', tebibytes: 'TiB',
    pib: 'PiB', pebibyte: 'PiB', pebibytes: 'PiB'
  });

  const MODE_UNIT = Object.assign(Object.create(null), {
    'Bytes (B)': 'B',
    'SI Kilobytes (KB)': 'KB',
    'SI Megabytes (MB)': 'MB',
    'SI Gigabytes (GB)': 'GB',
    'SI Terabytes (TB)': 'TB',
    'IEC Kibibytes (KiB)': 'KiB',
    'IEC Mebibytes (MiB)': 'MiB',
    'IEC Gibibytes (GiB)': 'GiB',
    'IEC Tebibytes (TiB)': 'TiB'
  });

  function cleanZero(n) {
    return n === 0 ? 0 : n;
  }

  function fmt(n, digits = 6) {
    const c = cleanZero(n);
    if (c === 0) return '0';
    if (Math.abs(c) >= 1e15 || (Math.abs(c) > 0 && Math.abs(c) < 1e-6)) {
      return Number(c.toPrecision(9)).toExponential();
    }
    return String(cleanZero(Number(c.toFixed(digits))));
  }

  function convertDataSize(input, mode = 'Auto (unit or GB)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a data size (e.g., 1 GiB, 500 MB, or 1048576 B).');
    const clean = trimmed.replace(/,/g, '');

    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z]*)$/.exec(clean);
    if (!m) {
      throw new Error('Enter a valid number with optional unit: B, KB/KiB, MB/MiB, GB/GiB, TB/TiB.');
    }
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    if (val < 0) throw new Error('Data size cannot be negative.');

    const rawSuffix = m[2];
    let unit;
    if (rawSuffix) {
      unit = rawSuffix === 'b' ? 'bit' : ALIASES[rawSuffix.toLowerCase()];
      if (!unit) throw new Error(`Unknown data size unit "${rawSuffix}". Use B, KB/KiB, MB/MiB, GB/GiB, or TB/TiB.`);
    } else {
      unit = MODE_UNIT[mode] || 'GB';
    }

    const bytes = cleanZero(val * FACTORS[unit]);
    const bits = cleanZero(bytes * 8);
    if (!Number.isFinite(bytes) || !Number.isFinite(bits)) {
      throw new Error('Value is too large to convert.');
    }

    return {
      fromUnit: unit,
      bits,
      bytes,
      si: {
        KB: cleanZero(bytes / FACTORS.KB),
        MB: cleanZero(bytes / FACTORS.MB),
        GB: cleanZero(bytes / FACTORS.GB),
        TB: cleanZero(bytes / FACTORS.TB)
      },
      iec: {
        KiB: cleanZero(bytes / FACTORS.KiB),
        MiB: cleanZero(bytes / FACTORS.MiB),
        GiB: cleanZero(bytes / FACTORS.GiB),
        TiB: cleanZero(bytes / FACTORS.TiB)
      }
    };
  }

  function formatDataSize(input, mode = 'Auto (unit or GB)') {
    const r = convertDataSize(input, mode);
    const lines = [
      `${'Bytes (B)'.padEnd(18)}: ${fmt(r.bytes, 4)} B`,
      `${'Bits (b)'.padEnd(18)}: ${fmt(r.bits, 4)} b`,
      '',
      'SI Decimal (powers of 1,000)',
      `${'Kilobytes (KB)'.padEnd(18)}: ${fmt(r.si.KB, 6)} KB`,
      `${'Megabytes (MB)'.padEnd(18)}: ${fmt(r.si.MB, 6)} MB`,
      `${'Gigabytes (GB)'.padEnd(18)}: ${fmt(r.si.GB, 6)} GB`,
      `${'Terabytes (TB)'.padEnd(18)}: ${fmt(r.si.TB, 6)} TB`,
      '',
      'IEC Binary (powers of 1,024)',
      `${'Kibibytes (KiB)'.padEnd(18)}: ${fmt(r.iec.KiB, 6)} KiB`,
      `${'Mebibytes (MiB)'.padEnd(18)}: ${fmt(r.iec.MiB, 6)} MiB`,
      `${'Gibibytes (GiB)'.padEnd(18)}: ${fmt(r.iec.GiB, 6)} GiB`,
      `${'Tebibytes (TiB)'.padEnd(18)}: ${fmt(r.iec.TiB, 6)} TiB`
    ];
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    FACTORS,
    convertDataSize,
    formatDataSize,
    panelConfig: {
      sample: '1 GiB',
      modes: [
        'Auto (unit or GB)',
        'Bytes (B)',
        'SI Kilobytes (KB)',
        'SI Megabytes (MB)',
        'SI Gigabytes (GB)',
        'SI Terabytes (TB)',
        'IEC Kibibytes (KiB)',
        'IEC Mebibytes (MiB)',
        'IEC Gibibytes (GiB)',
        'IEC Tebibytes (TiB)'
      ],
      code: true,
      placeholder: 'Enter size (e.g., 1 GiB, 1 GB, 512 MiB, or 1048576 B)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatDataSize
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["clothing-size-us-eu"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const TABLE = [
    { int: 'XXS', us: '0', uk: '4', eu: '32', it: '36', fr: '34', jp: '3' },
    { int: 'XS', us: '2', uk: '6', eu: '34', it: '38', fr: '36', jp: '5' },
    { int: 'S', us: '4', uk: '8', eu: '36', it: '40', fr: '38', jp: '7' },
    { int: 'S/M', us: '6', uk: '10', eu: '38', it: '42', fr: '40', jp: '9' },
    { int: 'M', us: '8', uk: '12', eu: '40', it: '44', fr: '42', jp: '11' },
    { int: 'L', us: '10', uk: '14', eu: '42', it: '46', fr: '44', jp: '13' },
    { int: 'L/XL', us: '12', uk: '16', eu: '44', it: '48', fr: '46', jp: '15' },
    { int: 'XL', us: '14', uk: '18', eu: '46', it: '50', fr: '48', jp: '17' },
    { int: 'XXL', us: '16', uk: '20', eu: '48', it: '52', fr: '50', jp: '19' }
  ];

  function convert(input, mode = 'US') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim().toUpperCase();
    if (!t) throw new Error('Enter a clothing size (e.g., 8 US, 40 EU, 12 UK, or M).');
    const byLetter = TABLE.find(r => r.int === t);
    if (byLetter) return byLetter;
    const m = /^(\d+)\s*(US|UK|EU|IT|FR|JP)?$/.exec(t);
    if (!m) throw new Error('Enter a valid size like "8 US", "40 EU", "12 UK", or "M".');
    const col = (m[2] || mode).toLowerCase();
    const row = TABLE.find(r => r[col] === m[1]);
    if (!row) throw new Error('Size "' + t + '" not in standard chart (US 0–16 / EU 32–48 / UK 4–20).');
    return row;
  }

  function format(input, mode = 'US') {
    const r = convert(input, mode);
    return [
      'International    : ' + r.int,
      'US               : ' + r.us,
      'UK               : ' + r.uk,
      'EU               : ' + r.eu,
      'Italy (IT)       : ' + r.it,
      'France (FR)      : ' + r.fr,
      'Japan (JP)       : ' + r.jp
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, TABLE, convert, format,
    panelConfig: { sample: '8 US', modes: ['US', 'EU', 'UK', 'IT', 'FR', 'JP'], code: true, placeholder: 'Enter size (e.g., 8 US, 40 EU, 12 UK, or M)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };
}));

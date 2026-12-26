(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["bra-size-convert"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const US_CUPS = ['AA','A','B','C','D','DD','DDD','G','H','I'];
  const UK_CUPS = ['AA','A','B','C','D','DD','E','F','FF','G'];
  const EU_CUPS = ['AA','A','B','C','D','E','F','G','H','I'];

  function convert(input, mode = 'US') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim().toUpperCase();
    if (!t) throw new Error('Enter a bra size (e.g., 34C, 75C EU, or 34E UK).');
    const m = /^(\d{2,3})\s*([A-Z]{1,3})\s*(US|UK|EU|FR|AU)?$/.exec(t);
    if (!m) throw new Error('Use format like "34C", "75C EU", or "34E UK".');
    const bandRaw = Number(m[1]), cupRaw = m[2], sys = m[3] || mode;

    let usBand;
    if (sys === 'US' || sys === 'UK') usBand = bandRaw;
    else if (sys === 'EU') usBand = Math.round(bandRaw / 2.54 / 2) * 2 + 4;
    else if (sys === 'FR') usBand = Math.round((bandRaw - 15) / 2.54 / 2) * 2 + 4;
    else if (sys === 'AU') usBand = bandRaw + 22;
    else throw new Error('Unknown system.');

    if (usBand < 28 || usBand > 46 || usBand % 2 !== 0) throw new Error('Band size out of standard range (US/UK 28–46, EU 60–105).');
    const list = sys === 'UK' ? UK_CUPS : (sys === 'EU' || sys === 'FR') ? EU_CUPS : US_CUPS;
    const cupIdx = list.indexOf(cupRaw);
    if (cupIdx < 0) throw new Error('Unsupported cup "' + cupRaw + '" for ' + sys + ' sizing.');

    const euBand = (usBand - 30) * 2.5 + 65;
    const frBand = euBand + 15;
    const auBand = usBand - 22;
    return {
      us: usBand + US_CUPS[cupIdx],
      uk: usBand + UK_CUPS[cupIdx],
      eu: Math.round(euBand) + EU_CUPS[cupIdx],
      fr: Math.round(frBand) + EU_CUPS[cupIdx],
      au: auBand + UK_CUPS[cupIdx]
    };
  }

  function format(input, mode = 'US') {
    const r = convert(input, mode);
    return ['US : ' + r.us, 'UK : ' + r.uk, 'EU : ' + r.eu, 'FR : ' + r.fr, 'AU : ' + r.au].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '34C', modes: ['US', 'UK', 'EU', 'FR', 'AU'], code: true, placeholder: 'Enter size (e.g., 34C, 75C EU, 34F UK)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };
}));

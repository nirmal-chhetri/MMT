(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["shoe-size"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const half = n => cz(Math.round(n * 2) / 2);

  function convert(input, mode = 'US Men') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter a shoe size (e.g., 10, 42 EU, 8.5 UK, or 27 cm).');
    const s = t.toLowerCase().replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+))\s*([a-z ]*)$/.exec(s);
    if (!m) throw new Error('Enter a valid shoe size (e.g., 10, 42 EU, 8.5 UK, or 27 cm).');
    const val = Number(m[1]);
    if (!Number.isFinite(val) || val <= 0) throw new Error('Shoe size must be a positive number.');

    const suf = m[2].trim();
    const aliases = Object.assign(Object.create(null), {
      us: 'usMen', 'us m': 'usMen', 'us men': 'usMen', men: 'usMen',
      'us w': 'usWomen', 'us women': 'usWomen', women: 'usWomen',
      uk: 'uk', eu: 'eu', eur: 'eu', cm: 'cm', in: 'in', inch: 'in', inches: 'in'
    });
    const modeMap = Object.assign(Object.create(null), {
      'US Men': 'usMen', 'US Women': 'usWomen', UK: 'uk', EU: 'eu', 'Foot length (cm)': 'cm', 'Foot length (in)': 'in'
    });
    let u;
    if (suf) { u = aliases[suf]; if (!u) throw new Error('Unknown shoe scale "' + suf + '". Use US, US Women, UK, EU, cm, or in.'); }
    else u = modeMap[mode] || 'usMen';

    let usMen;
    if (u === 'usMen') usMen = val;
    else if (u === 'usWomen') usMen = val - 1.5;
    else if (u === 'uk') usMen = val + 1;
    else if (u === 'eu') usMen = val - 33;
    else if (u === 'cm') usMen = (val / 2.54) * 3 - 22;
    else usMen = val * 3 - 22;

    if (usMen < 3 || usMen > 18) {
      throw new Error('Adult shoe size out of standard range (US Men 3–18 / EU 36–51 / 21.2–33.9 cm).');
    }
    const cm = ((usMen + 22) / 3) * 2.54;
    const inches = (usMen + 22) / 3;
    return {
      fromUnit: u,
      usMen: half(usMen),
      usWomen: half(usMen + 1.5),
      uk: half(usMen - 1),
      eu: half(usMen + 33),
      cm: cz(Number(cm.toFixed(1))),
      inches: cz(Number(inches.toFixed(2)))
    };
  }

  function format(input, mode = 'US Men') {
    const r = convert(input, mode);
    return [
      'US Men           : ' + r.usMen,
      'US Women         : ' + r.usWomen,
      'UK               : ' + r.uk,
      'EU               : ' + r.eu,
      'Foot length (cm) : ' + r.cm + ' cm',
      'Foot length (in) : ' + r.inches + ' in'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: {
      sample: '10',
      modes: ['US Men', 'US Women', 'UK', 'EU', 'Foot length (cm)', 'Foot length (in)'],
      code: true,
      placeholder: 'Enter shoe size (e.g., 10, 8.5 UK, 42 EU, or 27 cm)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

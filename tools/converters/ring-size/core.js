(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ring-size"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const UK_LETTERS = ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z'];
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function circToUk(circ) {
    const idx = Math.round((circ - 37.8) / 1.25);
    if (idx < 0) return 'A';
    if (idx < UK_LETTERS.length) return UK_LETTERS[idx];
    return 'Z+' + (idx - UK_LETTERS.length + 1);
  }

  function convert(input, mode = 'US / Canada') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter a ring size (e.g., 7, 54.4 EU, 17.3 mm, or N UK).');

    const ukMatch = /^([a-zA-Z])(?:\s*(?:\+\s*(\d+)|1\/2|\.5))?(?:\s*uk)?$/i.exec(t);
    let d;
    if (ukMatch && (mode === 'UK / AU Letter' || /uk$/i.test(t) || /^[a-zA-Z]$/.test(t))) {
      let idx = UK_LETTERS.indexOf(ukMatch[1].toUpperCase());
      if (ukMatch[2]) idx = 25 + Number(ukMatch[2]);
      else if (/1\/2|\.5/.test(t)) idx += 0.5;
      const circ = 37.8 + idx * 1.25;
      d = circ / Math.PI;
    } else {
      const m = /^([+-]?(?:\d+\.?\d*|\.\d+))\s*([a-zA-Z ]*)$/.exec(t);
      if (!m) throw new Error('Enter a valid ring size (e.g., 7, 54.4 EU, 17.3 mm, or N UK).');
      const val = Number(m[1]);
      if (!Number.isFinite(val) || val <= 0) throw new Error('Ring size must be positive.');
      const suf = m[2].trim().toLowerCase();
      let u = 'us';
      if (suf === 'eu' || suf === 'iso' || suf === 'circ' || (!suf && mode === 'EU / ISO (mm circ)')) u = 'eu';
      else if (suf === 'mm' || suf === 'd' || suf === 'dia' || (!suf && mode === 'Diameter (mm)')) u = 'mm';
      else if (suf && suf !== 'us') throw new Error('Unknown ring unit "' + suf + '". Use US, UK letter, EU, or mm.');

      if (u === 'us') d = 11.63 + 0.8128 * val;
      else if (u === 'eu') d = val / Math.PI;
      else d = val;
    }

    if (d < 12 || d > 25) throw new Error('Ring inside diameter out of standard range (12–25 mm).');
    const circ = Math.PI * d;
    const us = (d - 11.63) / 0.8128;
    return {
      us: cz(Math.round(us * 4) / 4),
      uk: circToUk(circ),
      eu: cz(Number(circ.toFixed(1))),
      diameterMm: cz(Number(d.toFixed(2))),
      circumferenceMm: cz(Number(circ.toFixed(1)))
    };
  }

  function format(input, mode = 'US / Canada') {
    const r = convert(input, mode);
    return [
      'US / Canada      : ' + r.us,
      'UK / AU          : ' + r.uk,
      'EU / ISO         : ' + r.eu + ' (mm circ)',
      'Inside diameter  : ' + r.diameterMm + ' mm',
      'Circumference    : ' + r.circumferenceMm + ' mm'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: {
      sample: '7',
      modes: ['US / Canada', 'UK / AU Letter', 'EU / ISO (mm circ)', 'Diameter (mm)'],
      code: true,
      placeholder: 'Enter ring size (e.g., 7, N UK, 54.4 EU, or 17.3 mm)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

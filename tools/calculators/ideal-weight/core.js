(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ideal-weight"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const KG_TO_LB = 1 / 0.45359237;
  const rnd = n => Number(n.toFixed(1));

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "height=175cm, sex=male" (or height in inches, e.g., height=70in, sex=female).');
    const fields = Object.create(null);
    for (const part of t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean)) {
      const kv = /^([a-zA-Z]+)\s*[:=]\s*(.+)$/.exec(part);
      if (!kv) throw new Error('Use key=value format (e.g., height=175, sex=male).');
      fields[kv[1].toLowerCase()] = kv[2].trim();
    }
    if (!fields.height || !fields.sex) throw new Error('Provide both "height" and "sex" (e.g., height=175, sex=male).');
    const hm = /^(\d+(?:\.\d+)?)\s*(cm|in|m)?$/i.exec(fields.height);
    if (!hm) throw new Error('Invalid height value (use cm, in, or m).');
    const u = (hm[2] || 'cm').toLowerCase();
    const cm = u === 'in' ? Number(hm[1]) * 2.54 : u === 'm' ? Number(hm[1]) * 100 : Number(hm[1]);
    if (cm < 120 || cm > 240) throw new Error('Height must be between 120 and 240 cm (47–94 in).');
    const sRaw = fields.sex.toLowerCase();
    const sex = (sRaw === 'male' || sRaw === 'm') ? 'male' : (sRaw === 'female' || sRaw === 'f') ? 'female' : null;
    if (!sex) throw new Error('Sex must be "male" (m) or "female" (f).');

    const over60In = Math.max(0, cm / 2.54 - 60);
    const devine = (sex === 'male' ? 50 : 45.5) + 2.3 * over60In;
    const robinson = (sex === 'male' ? 52 : 49) + (sex === 'male' ? 1.9 : 1.7) * over60In;
    const miller = (sex === 'male' ? 56.2 : 53.1) + (sex === 'male' ? 1.41 : 1.36) * over60In;
    const hamwi = (sex === 'male' ? 48 : 45.5) + (sex === 'male' ? 2.7 : 2.2) * over60In;
    const m = cm / 100;
    return {
      sex, heightCm: rnd(cm),
      devineKg: rnd(devine), robinsonKg: rnd(robinson), millerKg: rnd(miller), hamwiKg: rnd(hamwi),
      bmiHealthyKg: [rnd(18.5 * m * m), rnd(24.9 * m * m)]
    };
  }

  function format(input) {
    const r = calculate(input);
    const p = kg => kg + ' kg (' + rnd(kg * KG_TO_LB) + ' lb)';
    return [
      'Profile          : ' + r.sex + ', ' + r.heightCm + ' cm',
      'Devine formula   : ' + p(r.devineKg),
      'Robinson formula : ' + p(r.robinsonKg),
      'Miller formula   : ' + p(r.millerKg),
      'Hamwi formula    : ' + p(r.hamwiKg),
      'Healthy BMI      : ' + r.bmiHealthyKg[0] + ' – ' + r.bmiHealthyKg[1] + ' kg'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: 'height=175, sex=male',
      modes: ['Calculate'],
      code: true,
      placeholder: 'height=175, sex=male (or height=68in, sex=female)',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

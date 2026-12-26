(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["body-fat"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const ALLOWED = new Set(['sex', 'height', 'neck', 'waist', 'hip']);

  function classify(sex, bf) {
    if (sex === 'male') {
      if (bf < 6) return 'Essential fat';
      if (bf < 14) return 'Athletes';
      if (bf < 18) return 'Fitness';
      if (bf < 25) return 'Average';
      return 'Obese';
    }
    if (bf < 14) return 'Essential fat';
    if (bf < 21) return 'Athletes';
    if (bf < 25) return 'Fitness';
    if (bf < 32) return 'Average';
    return 'Obese';
  }

  function parseCm(raw, imperial) {
    const m = /^(\d+(?:\.\d+)?)\s*(cm|in)?$/i.exec(raw.trim());
    if (!m) throw new Error('Invalid measurement "' + raw + '".');
    const u = (m[2] || (imperial ? 'in' : 'cm')).toLowerCase();
    return u === 'in' ? Number(m[1]) * 2.54 : Number(m[1]);
  }

  function calculate(input, mode = 'Metric (cm)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "sex=male, height=175, neck=38, waist=85" (add hip=95 for female).');
    const f = Object.create(null);
    for (const part of t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean)) {
      const kv = /^([a-zA-Z_]+)\s*[:=]\s*(.+)$/.exec(part);
      if (!kv) throw new Error('Use key=value pairs (e.g., sex=male, height=175, neck=38, waist=85).');
      const k = kv[1].toLowerCase();
      if (!ALLOWED.has(k)) throw new Error('Unknown field "' + kv[1] + '". Use sex, height, neck, waist, hip.');
      f[k] = kv[2].trim();
    }
    const imp = mode === 'Imperial (in)';
    const sRaw = (f.sex || '').toLowerCase();
    const sex = (sRaw === 'male' || sRaw === 'm') ? 'male' : (sRaw === 'female' || sRaw === 'f') ? 'female' : null;
    if (!sex) throw new Error('Provide sex=male or sex=female.');
    if (!f.height || !f.neck || !f.waist) throw new Error('Required fields: sex, height, neck, waist' + (sex === 'female' ? ', hip' : '') + '.');
    const h = parseCm(f.height, imp), neck = parseCm(f.neck, imp), waist = parseCm(f.waist, imp);
    if (h < 100 || h > 250 || neck < 20 || waist < 40) throw new Error('Measurements are out of realistic range.');

    let bf;
    if (sex === 'male') {
      if (waist <= neck) throw new Error('Waist circumference must exceed neck circumference.');
      bf = 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(h)) - 450;
    } else {
      if (!f.hip) throw new Error('Female US Navy formula also requires "hip" circumference.');
      const hip = parseCm(f.hip, imp);
      if (waist + hip <= neck) throw new Error('Waist + hip must exceed neck circumference.');
      bf = 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.22100 * Math.log10(h)) - 450;
    }
    const bodyFatPct = Math.max(0, Number(bf.toFixed(1)));
    return { sex, bodyFatPct, leanMassPct: Number((100 - bodyFatPct).toFixed(1)), category: classify(sex, bodyFatPct) };
  }

  function format(input, mode = 'Metric (cm)') {
    const r = calculate(input, mode);
    return [
      'Method           : US Navy circumference',
      'Body fat %       : ' + r.bodyFatPct + '%',
      'Lean mass %      : ' + r.leanMassPct + '%',
      'ACE category     : ' + r.category
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: 'sex=male, height=175, neck=38, waist=85',
      modes: ['Metric (cm)', 'Imperial (in)'],
      code: true,
      placeholder: 'sex=male, height=175, neck=38, waist=85 (add hip=95 for female)',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

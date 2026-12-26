(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["water-intake"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const KG_PER_LB = 0.45359237;
  const ML_PER_FLOZ = 29.5735295625;

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter weight and optional exercise minutes (e.g., 70 kg, 45 min or 154 lb).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 1 || parts.length > 2) throw new Error('Enter "weight" or "weight, exerciseMinutes" (e.g., 70 kg, 45 min).');

    const wm = /^(\d+(?:\.\d+)?)\s*(kg|lb|lbs)?$/i.exec(parts[0].replace(/^weight\s*[:=]\s*/i, ''));
    if (!wm) throw new Error('Enter a valid weight (e.g., 70 kg or 154 lb).');
    const wUnit = (wm[2] || 'kg').toLowerCase();
    const weightKg = wUnit.startsWith('lb') ? Number(wm[1]) * KG_PER_LB : Number(wm[1]);
    if (weightKg < 15 || weightKg > 400) throw new Error('Weight must be between 15 and 400 kg (33–880 lb).');

    let exerciseMin = 0;
    if (parts.length === 2) {
      const em = /^(\d+(?:\.\d+)?)\s*(?:min|mins|m)?$/i.exec(parts[1].replace(/^exercise\s*[:=]\s*/i, ''));
      if (!em) throw new Error('Exercise duration must be a non-negative number of minutes.');
      exerciseMin = Number(em[1]);
      if (exerciseMin < 0 || exerciseMin > 600) throw new Error('Exercise minutes must be between 0 and 600.');
    }

    // Standard baseline: 35 mL/kg + 355 mL per 30 min exercise
    const baseMl = weightKg * 35;
    const extraMl = (exerciseMin / 30) * 355;
    const totalMl = Math.round(baseMl + extraMl);
    return {
      weightKg: Number(weightKg.toFixed(1)),
      exerciseMin,
      totalMl,
      liters: Number((totalMl / 1000).toFixed(2)),
      flOz: Number((totalMl / ML_PER_FLOZ).toFixed(1)),
      glasses250Ml: Number((totalMl / 250).toFixed(1))
    };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Weight / active  : ' + r.weightKg + ' kg, ' + r.exerciseMin + ' min exercise',
      'Daily target (L) : ' + r.liters + ' L (' + r.totalMl + ' mL)',
      'Fluid ounces     : ' + r.flOz + ' US fl oz',
      '250 mL glasses   : ~' + r.glasses250Ml + ' glasses'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '70 kg, 45 min',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "weight, exerciseMin" (e.g., 70 kg, 45 min or 154 lb, 30)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));

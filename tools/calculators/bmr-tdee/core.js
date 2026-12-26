(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['bmr-tdee'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const KG_PER_LB = 0.45359237;
  const CM_PER_IN = 2.54;
  const encoder = new TextEncoder();

  const ACTIVITY_LEVELS = [
    { key: 'sedentary', label: 'Sedentary (little/no exercise)', factor: 1.2 },
    { key: 'light', label: 'Lightly active (1–3 days/wk)', factor: 1.375 },
    { key: 'moderate', label: 'Moderately active (3–5 days/wk)', factor: 1.55 },
    { key: 'very', label: 'Very active (6–7 days/wk)', factor: 1.725 },
    { key: 'extra', label: 'Extra active (2× training/job)', factor: 1.9 }
  ];

  const ALLOWED_KEYS = new Set(['age', 'sex', 'gender', 'height', 'weight']);

  function cleanZero(n) {
    return Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n;
  }

  function parseHeightCm(raw, imperialDefault) {
    const s = raw.trim().toLowerCase();
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+))\s*([a-z"]*)$/.exec(s);
    if (!m) throw new Error('Height must be a positive number (e.g., height=175 or height=69in).');
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Height must be a finite number.');
    const unit = m[2];
    if (unit === 'cm' || (!unit && !imperialDefault)) return val;
    if (unit === 'm') return val * 100;
    if (unit === 'in' || unit === 'inch' || unit === 'inches' || unit === '"' || (!unit && imperialDefault)) {
      return val * CM_PER_IN;
    }
    throw new Error(`Unknown height unit "${unit}". Use cm, m, or in.`);
  }

  function parseWeightKg(raw, imperialDefault) {
    const s = raw.trim().toLowerCase();
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+))\s*([a-z]*)$/.exec(s);
    if (!m) throw new Error('Weight must be a positive number (e.g., weight=70 or weight=154lb).');
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Weight must be a finite number.');
    const unit = m[2];
    if (unit === 'kg' || unit === 'kgs' || (!unit && !imperialDefault)) return val;
    if (unit === 'lb' || unit === 'lbs' || (!unit && imperialDefault)) return val * KG_PER_LB;
    throw new Error(`Unknown weight unit "${unit}". Use kg or lb.`);
  }

  function calculateBmrTdee(input, mode = 'Metric (cm, kg)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 1,024 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) {
      throw new Error('Enter age, sex, height, and weight (e.g., age=30, sex=male, height=175, weight=70).');
    }

    const fields = Object.create(null);
    const parts = trimmed.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    for (const part of parts) {
      const m = /^([a-zA-Z_]+)\s*[:=]\s*(.+)$/.exec(part);
      if (!m) {
        throw new Error(`Invalid entry "${part}". Use key=value pairs (e.g., age=30, sex=male, height=175, weight=70).`);
      }
      const key = m[1].toLowerCase();
      if (!ALLOWED_KEYS.has(key)) {
        throw new Error(`Unknown field "${m[1]}". Use age, sex, height, and weight.`);
      }
      fields[key === 'gender' ? 'sex' : key] = m[2].trim();
    }

    for (const req of ['age', 'sex', 'height', 'weight']) {
      if (!fields[req]) {
        throw new Error(`Missing required field "${req}" (e.g., age=30, sex=male, height=175, weight=70).`);
      }
    }

    const ageStr = fields.age.replace(/\s*(?:yrs?|years?|y)$/i, '');
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(ageStr)) throw new Error('Age must be a number between 10 and 120.');
    const age = Number(ageStr);
    if (!Number.isFinite(age) || age < 10 || age > 120) {
      throw new Error('Age must be between 10 and 120 years.');
    }

    const sexRaw = fields.sex.toLowerCase();
    let sex;
    if (sexRaw === 'male' || sexRaw === 'm') sex = 'male';
    else if (sexRaw === 'female' || sexRaw === 'f') sex = 'female';
    else throw new Error('Sex must be "male" (m) or "female" (f) for the Mifflin-St Jeor equation.');

    const imperialDefault = mode === 'Imperial (in, lb)';
    const heightCm = parseHeightCm(fields.height, imperialDefault);
    const weightKg = parseWeightKg(fields.weight, imperialDefault);

    if (heightCm < 50 || heightCm > 280) {
      throw new Error('Height must be between 50 and 280 cm (20–110 in).');
    }
    if (weightKg < 15 || weightKg > 500) {
      throw new Error('Weight must be between 15 and 500 kg (33–1,100 lb).');
    }

    const bmrRaw = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161);
    const bmr = cleanZero(bmrRaw);
    if (bmr <= 0) throw new Error('Computed BMR must be positive; check your inputs.');

    const tdee = {};
    for (const lvl of ACTIVITY_LEVELS) {
      tdee[lvl.key] = {
        label: lvl.label,
        factor: lvl.factor,
        calories: cleanZero(bmr * lvl.factor),
        rounded: Math.round(bmr * lvl.factor)
      };
    }

    return {
      formula: 'Mifflin-St Jeor',
      age,
      sex,
      heightCm: cleanZero(Number(heightCm.toFixed(2))),
      weightKg: cleanZero(Number(weightKg.toFixed(2))),
      bmr: cleanZero(Number(bmr.toFixed(2))),
      bmrRounded: Math.round(bmr),
      tdee
    };
  }

  function formatBmrTdee(input, mode = 'Metric (cm, kg)') {
    const r = calculateBmrTdee(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const lines = [
      `Formula             : ${r.formula}`,
      `Profile             : ${r.sex}, ${r.age} yrs, ${r.heightCm} cm, ${r.weightKg} kg`,
      `BMR (basal)         : ${r.bmrRounded} kcal/day (${r.bmr.toFixed(2)})`,
      '',
      'Daily TDEE Targets'
    ];
    for (const lvl of ACTIVITY_LEVELS) {
      const entry = r.tdee[lvl.key];
      lines.push(`${lvl.label.padEnd(34)}: ${entry.rounded} kcal/day (×${lvl.factor})`);
    }
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    ACTIVITY_LEVELS,
    calculateBmrTdee,
    formatBmrTdee,
    panelConfig: {
      sample: 'age=30, sex=male, height=175, weight=70',
      modes: ['Metric (cm, kg)', 'Imperial (in, lb)', 'JSON'],
      code: true,
      placeholder: 'age=30, sex=male, height=175, weight=70',
      limitText: 'Up to 1,024 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatBmrTdee
    }
  };
}));

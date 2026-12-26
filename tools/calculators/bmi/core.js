(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['bmi'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const LB_TO_KG = 0.45359237;
  const IN_TO_M = 0.0254;
  const encoder = new TextEncoder();

  function parseNum(val, label) {
    if (typeof val === 'string') {
      if (encoder.encode(val).length > MAX_INPUT_BYTES) {
        throw new Error(`${label} exceeds the 1,024 byte limit.`);
      }
      if (!val.trim()) throw new Error(`Enter a valid ${label.toLowerCase()}.`);
      val = Number(val);
    }
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      throw new Error(`Enter a valid ${label.toLowerCase()}.`);
    }
    return val;
  }

  function classifyBmi(bmi) {
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal weight';
    if (bmi < 30) return 'Overweight';
    if (bmi < 35) return 'Obesity class I';
    if (bmi < 40) return 'Obesity class II';
    return 'Obesity class III';
  }

  function buildResult(heightM, weightKg, unitSystem) {
    const bmi = weightKg / (heightM * heightM);
    const minKg = 18.5 * heightM * heightM;
    const maxKg = 24.9 * heightM * heightM;
    const minLb = minKg / LB_TO_KG;
    const maxLb = maxKg / LB_TO_KG;

    return {
      bmi,
      bmiText: bmi.toFixed(1),
      category: classifyBmi(bmi),
      heightMeters: Number(heightM.toFixed(3)),
      weightKg: Number(weightKg.toFixed(2)),
      healthyRangeKg: `${minKg.toFixed(1)} – ${maxKg.toFixed(1)} kg`,
      healthyRangeLb: `${minLb.toFixed(1)} – ${maxLb.toFixed(1)} lb`,
      healthyRangeText: unitSystem === 'imperial'
        ? `${minLb.toFixed(1)} – ${maxLb.toFixed(1)} lb`
        : `${minKg.toFixed(1)} – ${maxKg.toFixed(1)} kg`
    };
  }

  function calculateBmiMetric(heightCm, weightKg) {
    const h = parseNum(heightCm, 'Height (cm)');
    const w = parseNum(weightKg, 'Weight (kg)');
    if (h < 30 || h > 300) throw new Error('Enter a height between 30 and 300 cm.');
    if (w < 1 || w > 700) throw new Error('Enter a weight between 1 and 700 kg.');
    return buildResult(h / 100, w, 'metric');
  }

  function calculateBmiImperial(feet, inches, weightLb) {
    const ft = parseNum(feet, 'Height (feet)');
    const inc = inches === '' || inches === undefined ? 0 : parseNum(inches, 'Height (inches)');
    const lb = parseNum(weightLb, 'Weight (lb)');
    if (!Number.isInteger(ft) || ft < 1 || ft > 9) {
      throw new Error('Enter whole feet between 1 and 9.');
    }
    if (inc < 0 || inc >= 12) {
      throw new Error('Enter inches between 0 and 11.9.');
    }
    if (lb < 2 || lb > 1545) {
      throw new Error('Enter a weight between 2 and 1,545 lb.');
    }
    const heightM = (ft * 12 + inc) * IN_TO_M;
    return buildResult(heightM, lb * LB_TO_KG, 'imperial');
  }

  return {
    MAX_INPUT_BYTES,
    classifyBmi,
    calculateBmiMetric,
    calculateBmiImperial
  };
}));

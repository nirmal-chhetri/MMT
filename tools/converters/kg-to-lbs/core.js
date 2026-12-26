(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['kg-to-lbs'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const KG_PER_LB = 0.45359237;
  const KG_PER_OZ = 0.028349523125;
  const KG_PER_ST = 6.35029318;
  const encoder = new TextEncoder();

  function cleanZero(n) {
    return n === 0 ? 0 : n;
  }

  function fmt(n, digits = 6) {
    const c = cleanZero(n);
    if (c === 0) return '0';
    if (Math.abs(c) >= 1e12 || (Math.abs(c) > 0 && Math.abs(c) < 1e-6)) {
      return Number(c.toPrecision(8)).toExponential();
    }
    return String(cleanZero(Number(c.toFixed(digits))));
  }

  function assertInput(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a mass value (e.g., 70, 154 lb, or 11 st 4 lb).');
    return trimmed;
  }

  function parseMassToKg(input, mode = 'Auto (kg default)') {
    const trimmed = assertInput(input);
    const s = trimmed.toLowerCase().replace(/,/g, '');

    const stLb = /^([+-]?\d+(?:\.\d+)?)\s*(?:st|stone|stones)\s+([+-]?\d+(?:\.\d+)?)\s*(?:lb|lbs|pound|pounds)?$/.exec(s);
    if (stLb) {
      const st = Number(stLb[1]);
      const lb = Number(stLb[2]);
      if (!Number.isFinite(st) || !Number.isFinite(lb) || st < 0 || lb < 0) {
        throw new Error('Mass values cannot be negative.');
      }
      return { kg: cleanZero(st * KG_PER_ST + lb * KG_PER_LB), fromUnit: 'st+lb' };
    }

    const lbOz = /^([+-]?\d+(?:\.\d+)?)\s*(?:lb|lbs|pound|pounds)\s+([+-]?\d+(?:\.\d+)?)\s*(?:oz|ounce|ounces)?$/.exec(s);
    if (lbOz) {
      const lb = Number(lbOz[1]);
      const oz = Number(lbOz[2]);
      if (!Number.isFinite(lb) || !Number.isFinite(oz) || lb < 0 || oz < 0) {
        throw new Error('Mass values cannot be negative.');
      }
      return { kg: cleanZero(lb * KG_PER_LB + oz * KG_PER_OZ), fromUnit: 'lb+oz' };
    }

    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z]*)$/.exec(s);
    if (!m) {
      throw new Error('Enter a valid number with optional unit: kg, g, lb, oz, or st (e.g., 70 kg or 11 st 4 lb).');
    }
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    if (val < 0) throw new Error('Mass cannot be negative.');

    const suffix = m[2];
    const unitMap = Object.assign(Object.create(null), {
      kg: 'kg', kgs: 'kg', kilogram: 'kg', kilograms: 'kg',
      g: 'g', gram: 'g', grams: 'g',
      lb: 'lb', lbs: 'lb', pound: 'lb', pounds: 'lb',
      oz: 'oz', ounce: 'oz', ounces: 'oz',
      st: 'st', stone: 'st', stones: 'st'
    });

    let unit;
    if (suffix) {
      unit = unitMap[suffix];
      if (!unit) throw new Error(`Unknown mass unit "${suffix}". Use kg, g, lb, oz, or st.`);
    } else if (mode === 'Pounds to Kilograms') {
      unit = 'lb';
    } else if (mode === 'Stone to Metric') {
      unit = 'st';
    } else if (mode === 'Ounces to Metric') {
      unit = 'oz';
    } else {
      unit = 'kg';
    }

    let kg;
    if (unit === 'kg') kg = val;
    else if (unit === 'g') kg = val / 1000;
    else if (unit === 'lb') kg = val * KG_PER_LB;
    else if (unit === 'oz') kg = val * KG_PER_OZ;
    else kg = val * KG_PER_ST;

    if (!Number.isFinite(kg)) throw new Error('Value is too large to convert.');
    return { kg: cleanZero(kg), fromUnit: unit };
  }

  function convertMass(input, mode = 'Auto (kg default)') {
    const { kg, fromUnit } = parseMassToKg(input, mode);
    const g = cleanZero(kg * 1000);
    const lb = cleanZero(kg / KG_PER_LB);
    const oz = cleanZero(lb * 16);
    const st = cleanZero(lb / 14);
    if (!Number.isFinite(g) || !Number.isFinite(oz)) {
      throw new Error('Value is too large to convert.');
    }

    let wholeLb = Math.floor(lb);
    let remOz = cleanZero((lb - wholeLb) * 16);
    if (Number(remOz.toFixed(2)) >= 16) {
      wholeLb += 1;
      remOz = 0;
    }

    let wholeSt = Math.floor(lb / 14);
    let remLb = cleanZero(lb - wholeSt * 14);
    if (Number(remLb.toFixed(2)) >= 14) {
      wholeSt += 1;
      remLb = 0;
    }

    return {
      fromUnit,
      kg,
      g,
      lb,
      oz,
      st,
      lbOzText: `${wholeLb} lb ${fmt(remOz, 2)} oz`,
      stLbText: `${wholeSt} st ${fmt(remLb, 2)} lb`
    };
  }

  function formatMass(input, mode = 'Auto (kg default)') {
    const r = convertMass(input, mode);
    const rows = [
      ['Kilograms (kg)', `${fmt(r.kg, 6)} kg`],
      ['Grams (g)', `${fmt(r.g, 4)} g`],
      ['Pounds (lb)', `${fmt(r.lb, 6)} lb`],
      ['Pounds & ounces', r.lbOzText],
      ['Stone & pounds', r.stLbText],
      ['Stone (decimal)', `${fmt(r.st, 6)} st`],
      ['Ounces (oz)', `${fmt(r.oz, 4)} oz`]
    ];
    return rows.map(([k, v]) => `${k.padEnd(18)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    KG_PER_LB,
    KG_PER_OZ,
    KG_PER_ST,
    convertMass,
    formatMass,
    panelConfig: {
      sample: '70',
      modes: ['Auto (kg default)', 'Kilograms to Pounds', 'Pounds to Kilograms', 'Stone to Metric', 'Ounces to Metric'],
      code: true,
      placeholder: 'Enter mass (e.g., 70, 154 lb, 11 st 4 lb, or 5 lb 8 oz)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatMass
    }
  };
}));

#!/usr/bin/env node
/**
 * Deterministic Wave 5 Software Factory — Stream A (Ranks 251–340, 90 Tier-2 Converters).
 * Generates standalone tools/converters/<id>/{meta.json, core.js, core.test.js} with LF endings.
 * Zero external dependencies. Re-running produces byte-for-byte identical output.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function writeLf(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const normalized = content.replace(/\r\n/g, '\n');
  fs.writeFileSync(filePath, normalized.endsWith('\n') ? normalized : normalized + '\n', 'utf8');
}

function umdWrap(id, body) {
  return `(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores[${JSON.stringify(id)}] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
${body}
}));
`;
}

function buildMeta(spec) {
  return JSON.stringify({
    id: spec.id,
    name: spec.name,
    category: 'Converters',
    icon: 'swap',
    description: spec.description,
    tags: spec.tags,
    rank: spec.rank,
    tier: 2,
    template: 'text',
    module: `./tools/converters/${spec.id}/core.js`,
    route: `/tools/${spec.id}/`,
    maxInputBytes: 512,
    offline: true
  }, null, 2) + '\n';
}

/* ============================================================================
 * EXACT UNIT REGISTRIES (NIST / ISO / IAU)
 * ========================================================================== */
const AU_M = 149597870700;
const LY_M = 9460730472580800;
const PC_M = (648000 / Math.PI) * AU_M;
const PA_PER_PSI = (0.45359237 * 9.80665) / (0.0254 * 0.0254);
const N_PER_LBF = 0.45359237 * 9.80665;
const L_US_GAL = 3.785411784;

const REGISTRY = {
  // Length (base: m)
  mm: { label: 'Millimeters (mm)', sym: 'mm', factor: 1e-3, aliases: ['mm', 'millimeter', 'millimeters'] },
  cm: { label: 'Centimeters (cm)', sym: 'cm', factor: 1e-2, aliases: ['cm', 'centimeter', 'centimeters'] },
  m: { label: 'Meters (m)', sym: 'm', factor: 1, aliases: ['m', 'meter', 'meters', 'metre', 'metres'] },
  km: { label: 'Kilometers (km)', sym: 'km', factor: 1e3, aliases: ['km', 'kilometer', 'kilometers'] },
  um: { label: 'Micrometers (µm)', sym: 'µm', factor: 1e-6, aliases: ['um', 'µm', 'micron', 'microns', 'micrometer', 'micrometers'] },
  nm: { label: 'Nanometers (nm)', sym: 'nm', factor: 1e-9, aliases: ['nm', 'nanometer', 'nanometers'] },
  ang: { label: 'Ångströms (Å)', sym: 'Å', factor: 1e-10, aliases: ['a', 'å', 'angstrom', 'angstroms'] },
  in: { label: 'Inches (in)', sym: 'in', factor: 0.0254, aliases: ['in', 'inch', 'inches'] },
  ft: { label: 'Feet (ft)', sym: 'ft', factor: 0.3048, aliases: ['ft', 'foot', 'feet'] },
  yd: { label: 'Yards (yd)', sym: 'yd', factor: 0.9144, aliases: ['yd', 'yds', 'yard', 'yards'] },
  mi: { label: 'Miles (mi)', sym: 'mi', factor: 1609.344, aliases: ['mi', 'mile', 'miles'] },
  nmi: { label: 'Nautical miles', sym: 'nmi', factor: 1852, aliases: ['nmi', 'nmile', 'nautical'] },
  ly: { label: 'Light-years (ly)', sym: 'ly', factor: LY_M, aliases: ['ly', 'lightyear', 'lightyears'] },
  au: { label: 'Astronomical units', sym: 'AU', factor: AU_M, aliases: ['au'] },
  pc: { label: 'Parsecs (pc)', sym: 'pc', factor: PC_M, aliases: ['pc', 'parsec', 'parsecs'] },
  fathom: { label: 'Fathoms (ftm)', sym: 'ftm', factor: 1.8288, aliases: ['ftm', 'fathom', 'fathoms'] },
  furlong: { label: 'Furlongs (fur)', sym: 'fur', factor: 201.168, aliases: ['fur', 'furlong', 'furlongs'] },
  hand: { label: 'Hands (hh)', sym: 'hh', factor: 0.1016, aliases: ['hh', 'hand', 'hands'] },
  mil: { label: 'Mils (thou)', sym: 'mil', factor: 0.0000254, aliases: ['mil', 'mils', 'thou'] },

  // Mass (base: kg)
  ug: { label: 'Micrograms (µg)', sym: 'µg', factor: 1e-9, aliases: ['ug', 'µg', 'mcg'] },
  mg: { label: 'Milligrams (mg)', sym: 'mg', factor: 1e-6, aliases: ['mg', 'milligram', 'milligrams'] },
  g: { label: 'Grams (g)', sym: 'g', factor: 1e-3, aliases: ['g', 'gram', 'grams'] },
  kg: { label: 'Kilograms (kg)', sym: 'kg', factor: 1, aliases: ['kg', 'kgs', 'kilogram', 'kilograms'] },
  t: { label: 'Metric tonnes (t)', sym: 't', factor: 1000, aliases: ['t', 'tonne', 'tonnes', 'mt'] },
  lb: { label: 'Pounds (lb)', sym: 'lb', factor: 0.45359237, aliases: ['lb', 'lbs', 'pound', 'pounds'] },
  oz: { label: 'Ounces (oz)', sym: 'oz', factor: 0.028349523125, aliases: ['oz', 'ounce', 'ounces'] },
  st: { label: 'Stone (st)', sym: 'st', factor: 6.35029318, aliases: ['st', 'stone', 'stones'] },
  usTon: { label: 'US short tons', sym: 'US ton', factor: 907.18474, aliases: ['ton', 'tons', 'uston', 'us ton', 'short ton'] },
  ukTon: { label: 'UK long tons', sym: 'UK ton', factor: 1016.0469088, aliases: ['ukton', 'uk ton', 'long ton'] },
  ct: { label: 'Carats (ct)', sym: 'ct', factor: 0.0002, aliases: ['ct', 'carat', 'carats'] },
  ozt: { label: 'Troy ounces (ozt)', sym: 'ozt', factor: 0.0311034768, aliases: ['ozt', 'troy oz', 'troy'] },
  gr: { label: 'Grains (gr)', sym: 'gr', factor: 0.00006479891, aliases: ['gr', 'grain', 'grains'] },

  // Volume (base: L)
  mL: { label: 'Milliliters (mL)', sym: 'mL', factor: 1e-3, aliases: ['ml', 'milliliter', 'milliliters'] },
  L: { label: 'Liters (L)', sym: 'L', factor: 1, aliases: ['l', 'liter', 'liters', 'litre', 'litres'] },
  m3: { label: 'Cubic meters (m³)', sym: 'm³', factor: 1000, aliases: ['m3', 'm³', 'cbm'] },
  floz: { label: 'US fluid oz', sym: 'fl oz', factor: L_US_GAL / 128, aliases: ['floz', 'fl oz', 'oz'] },
  cup: { label: 'US cups', sym: 'cup', factor: L_US_GAL / 16, aliases: ['cup', 'cups', 'c'] },
  pt: { label: 'US pints (pt)', sym: 'pt', factor: L_US_GAL / 8, aliases: ['pt', 'pint', 'pints'] },
  qt: { label: 'US quarts (qt)', sym: 'qt', factor: L_US_GAL / 4, aliases: ['qt', 'quart', 'quarts'] },
  gal: { label: 'US gallons (gal)', sym: 'gal', factor: L_US_GAL, aliases: ['gal', 'gallon', 'gallons'] },
  tbsp: { label: 'US tablespoons', sym: 'tbsp', factor: L_US_GAL / 256, aliases: ['tbsp', 'tbs', 'tablespoon', 'tablespoons'] },
  tsp: { label: 'US teaspoons', sym: 'tsp', factor: L_US_GAL / 768, aliases: ['tsp', 'teaspoon', 'teaspoons'] },

  // Area (base: m²)
  ft2: { label: 'Square feet (ft²)', sym: 'ft²', factor: 0.09290304, aliases: ['ft2', 'ft²', 'sqft'] },
  m2: { label: 'Square meters (m²)', sym: 'm²', factor: 1, aliases: ['m2', 'm²', 'sqm'] },
  ha: { label: 'Hectares (ha)', sym: 'ha', factor: 10000, aliases: ['ha', 'hectare', 'hectares'] },
  acre: { label: 'Acres', sym: 'acres', factor: 4046.8564224, aliases: ['ac', 'acre', 'acres'] },
  km2: { label: 'Square km (km²)', sym: 'km²', factor: 1e6, aliases: ['km2', 'km²', 'sqkm'] },

  // Pressure (base: Pa)
  pa: { label: 'Pascals (Pa)', sym: 'Pa', factor: 1, aliases: ['pa', 'pascal', 'pascals'] },
  kpa: { label: 'Kilopascals (kPa)', sym: 'kPa', factor: 1000, aliases: ['kpa'] },
  bar: { label: 'Bar', sym: 'bar', factor: 100000, aliases: ['bar', 'bars'] },
  atm: { label: 'Atmospheres (atm)', sym: 'atm', factor: 101325, aliases: ['atm'] },
  psi: { label: 'PSI', sym: 'psi', factor: PA_PER_PSI, aliases: ['psi'] },

  // Force (base: N)
  N: { label: 'Newtons (N)', sym: 'N', factor: 1, aliases: ['n', 'newton', 'newtons'] },
  kN: { label: 'Kilonewtons (kN)', sym: 'kN', factor: 1000, aliases: ['kn', 'kilonewton', 'kilonewtons'] },
  lbf: { label: 'Pounds-force (lbf)', sym: 'lbf', factor: N_PER_LBF, aliases: ['lbf', 'lb', 'lbs'] },
  kgf: { label: 'Kilogram-force', sym: 'kgf', factor: 9.80665, aliases: ['kgf', 'kp'] },

  // Energy (base: J)
  J: { label: 'Joules (J)', sym: 'J', factor: 1, aliases: ['j', 'joule', 'joules'] },
  kJ: { label: 'Kilojoules (kJ)', sym: 'kJ', factor: 1000, aliases: ['kj', 'kilojoule', 'kilojoules'] },
  kcal: { label: 'Kilocalories (kcal)', sym: 'kcal', factor: 4184, aliases: ['kcal', 'cal', 'calorie', 'calories'] },
  Wh: { label: 'Watt-hours (Wh)', sym: 'Wh', factor: 3600, aliases: ['wh'] }
};

function buildLinearCore(spec) {
  const unitKeys = [spec.from, spec.to, ...spec.related.filter(k => k !== spec.from && k !== spec.to)];
  const units = unitKeys.map(k => ({ key: k, label: REGISTRY[k].label, sym: REGISTRY[k].sym, factor: REGISTRY[k].factor }));
  const aliases = Object.create(null);
  for (const k of unitKeys) {
    for (const a of REGISTRY[k].aliases) {
      if (!(a in aliases)) aliases[a] = k;
    }
  }
  const fromU = REGISTRY[spec.from];
  const toU = REGISTRY[spec.to];
  const modes = [`Auto (${fromU.sym} default)`, `${fromU.sym} → ${toU.sym}`, `${toU.sym} → ${fromU.sym}`];
  const modeMap = { [`${fromU.sym} → ${toU.sym}`]: spec.from, [`${toU.sym} → ${fromU.sym}`]: spec.to };
  const nonNeg = spec.nonNegative !== false;

  const body = `  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = ${JSON.stringify(spec.from)};
  const NON_NEGATIVE = ${nonNeg};
  const UNITS = ${JSON.stringify(units)};
  const ALIASES = Object.assign(Object.create(null), ${JSON.stringify(aliases)});
  const MODE_UNIT = Object.assign(Object.create(null), ${JSON.stringify(modeMap)});
  const BY_KEY = Object.create(null);
  for (const u of UNITS) BY_KEY[u.key] = u;
  const encoder = new TextEncoder();

  function cz(n) {
    return Object.is(n, -0) || n === 0 ? 0 : n;
  }

  function fmt(n) {
    const c = cz(n);
    if (c === 0) return '0';
    if (Math.abs(c) >= 1e12 || (Math.abs(c) > 0 && Math.abs(c) < 1e-6)) {
      return Number(c.toPrecision(8)).toExponential();
    }
    return String(cz(Number(c.toFixed(6))));
  }

  function convert(input, mode = ${JSON.stringify(modes[0])}) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a value (e.g., ${spec.sample}).');
    const clean = trimmed.replace(/,/g, '').replace(/\\s+/g, ' ');
    const m = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?)\\s*([a-zA-Z0-9µ²³Å ]*)$/.exec(clean);
    if (!m) throw new Error('Enter a valid number with optional unit (${unitKeys.map(k => REGISTRY[k].sym).join(', ')}).');
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    if (NON_NEGATIVE && val < 0) throw new Error('Value cannot be negative.');

    const suf = m[2].trim().toLowerCase();
    let unitKey;
    if (suf) {
      unitKey = ALIASES[suf];
      if (!unitKey) throw new Error('Unknown unit "' + m[2].trim() + '".');
    } else {
      unitKey = MODE_UNIT[mode] || DEFAULT_UNIT;
    }

    const base = cz(val * BY_KEY[unitKey].factor);
    if (!Number.isFinite(base)) throw new Error('Value is too large to convert.');

    const values = Object.create(null);
    for (const u of UNITS) {
      const out = cz(base / u.factor);
      if (!Number.isFinite(out)) throw new Error('Value is too large to convert.');
      values[u.key] = out;
    }
    return { fromUnit: unitKey, base, values };
  }

  function format(input, mode = ${JSON.stringify(modes[0])}) {
    const r = convert(input, mode);
    const pad = UNITS.reduce((a, u) => Math.max(a, u.label.length), 14) + 2;
    return UNITS.map(u => u.label.padEnd(pad) + ': ' + fmt(r.values[u.key]) + ' ' + u.sym).join('\\n');
  }

  return {
    MAX_INPUT_BYTES, UNITS, convert, format,
    panelConfig: {
      sample: ${JSON.stringify(spec.sample)},
      modes: ${JSON.stringify(modes)},
      code: true,
      placeholder: 'Enter value (e.g., ${spec.sample})…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`;
  return umdWrap(spec.id, body);
}

function buildLinearTest(spec) {
  const fromU = REGISTRY[spec.from];
  const toU = REGISTRY[spec.to];
  const expectedOne = fromU.factor / toU.factor;
  const revMode = `${toU.sym} → ${fromU.sym}`;
  const expectedRev = toU.factor / fromU.factor;
  const tol1 = Math.max(1e-9, Math.abs(expectedOne) * 1e-9);
  const tol2 = Math.max(1e-9, Math.abs(expectedRev) * 1e-9);
  const negCheck = spec.nonNegative !== false
    ? `  assert.throws(() => convert('-5'), /cannot be negative/);`
    : `  assert.ok(Math.abs(convert('-5').values[${JSON.stringify(spec.to)}] - (-5 * ${expectedOne})) < ${tol1 * 10});`;

  return `const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('${spec.id}: converts exact forward and reverse ratios', () => {
  const fwd = convert('1');
  assert.ok(Math.abs(fwd.values[${JSON.stringify(spec.to)}] - (${expectedOne})) < ${tol1});
  const rev = convert('1', ${JSON.stringify(revMode)});
  assert.ok(Math.abs(rev.values[${JSON.stringify(spec.from)}] - (${expectedRev})) < ${tol2});
  assert.ok(format(panelConfig.sample).includes(':'));
});

test('${spec.id}: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
${negCheck}
  assert.throws(() => convert(''), /Enter a value/);
  assert.throws(() => convert('5 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`;
}

function buildTempTool(spec) {
  const body = `  const MAX_INPUT_BYTES = 512;
  const ABS_C = -273.15;
  const ABS_F = -459.67;
  const DEFAULT_UNIT = ${JSON.stringify(spec.defaultUnit)};
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const rc = n => cz(Number(n.toPrecision(12)));
  const fmt = n => String(cz(Number(cz(n).toFixed(4))));

  function convert(input, mode = ${JSON.stringify(spec.modes[0])}) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter a temperature (e.g., ${spec.sample}).');
    const m = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?)\\s*(?:°\\s*)?([a-zA-Z]*)$/.exec(t.replace(/,/g, ''));
    if (!m) throw new Error('Enter a valid temperature with optional unit: C, F, or K.');
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    const map = Object.assign(Object.create(null), { c: 'C', celsius: 'C', f: 'F', fahrenheit: 'F', k: 'K', kelvin: 'K' });
    const suf = m[2].toLowerCase();
    let u;
    if (suf) { u = map[suf]; if (!u) throw new Error('Unknown unit "' + m[2] + '". Use C, F, or K.'); }
    else if (mode === 'Celsius (°C)') u = 'C';
    else if (mode === 'Fahrenheit (°F)') u = 'F';
    else if (mode === 'Kelvin (K)') u = 'K';
    else u = DEFAULT_UNIT;

    if (u === 'C' && val < ABS_C) throw new Error('Temperature cannot be below absolute zero (-273.15 °C).');
    if (u === 'F' && val < ABS_F) throw new Error('Temperature cannot be below absolute zero (-459.67 °F).');
    if (u === 'K' && val < 0) throw new Error('Temperature cannot be below absolute zero (0 K).');

    let c, f, k;
    if (u === 'C') { c = val; k = val === ABS_C ? 0 : val + 273.15; f = val === ABS_C ? ABS_F : val * 9 / 5 + 32; }
    else if (u === 'K') { k = val; c = val === 0 ? ABS_C : val - 273.15; f = val === 0 ? ABS_F : c * 9 / 5 + 32; }
    else { f = val; c = val === ABS_F ? ABS_C : (val - 32) * 5 / 9; k = val === ABS_F ? 0 : c + 273.15; }
    if (!Number.isFinite(c) || !Number.isFinite(f) || !Number.isFinite(k)) throw new Error('Value is too large.');
    return { fromUnit: u, celsius: rc(c), fahrenheit: rc(f), kelvin: rc(k) };
  }

  function format(input, mode = ${JSON.stringify(spec.modes[0])}) {
    const r = convert(input, mode);
    return [
      'Celsius (°C)     : ' + fmt(r.celsius) + ' °C',
      'Kelvin (K)       : ' + fmt(r.kelvin) + ' K',
      'Fahrenheit (°F)  : ' + fmt(r.fahrenheit) + ' °F'
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: {
      sample: ${JSON.stringify(spec.sample)},
      modes: ${JSON.stringify(spec.modes)},
      code: true,
      placeholder: 'Enter temperature (e.g., ${spec.sample})…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`;

  const testCode = `const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('${spec.id}: converts C, F, and K accurately with absolute-zero guards', () => {
  assert.equal(convert('0 C').kelvin, 273.15);
  assert.equal(convert('273.15 K').celsius, 0);
  assert.equal(convert('32 F').kelvin, 273.15);
  assert.equal(convert('0 K').celsius, -273.15);
  assert.equal(convert('0 K').fahrenheit, -459.67);
  assert.equal(Object.is(convert('-0 C').celsius, 0), true);
  assert.ok(format(${JSON.stringify(spec.sample)}).includes('Kelvin'));
  assert.throws(() => convert('-274 C'), /below absolute zero/);
  assert.throws(() => convert('-460 F'), /below absolute zero/);
  assert.throws(() => convert('-1 K'), /below absolute zero/);
  assert.throws(() => convert('<b>sample</b>'), /valid temperature/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`;
  return { core: umdWrap(spec.id, body), test: testCode };
}

/* ============================================================================
 * 90 DECLARATIVE SPECS (Ranks 251–340)
 * ========================================================================== */
const LINEAR_SPECS = [
  // Length / Distance (251–280)
  [251, 'mm-to-inches', 'Millimeters to inches', 'mm', 'in', ['cm', 'm', 'ft'], '25.4 mm', 'mm inches length metric imperial'],
  [252, 'inches-to-mm', 'Inches to millimeters', 'in', 'mm', ['cm', 'm', 'ft'], '1 in', 'inches mm length imperial metric'],
  [253, 'mm-to-cm', 'Millimeters to centimeters', 'mm', 'cm', ['m', 'in'], '100 mm', 'mm cm metric length'],
  [254, 'cm-to-mm', 'Centimeters to millimeters', 'cm', 'mm', ['m', 'in'], '10 cm', 'cm mm metric length'],
  [255, 'cm-to-meters', 'Centimeters to meters', 'cm', 'm', ['mm', 'km', 'ft'], '175 cm', 'cm meters metric length'],
  [256, 'meters-to-cm', 'Meters to centimeters', 'm', 'cm', ['mm', 'km', 'ft'], '2.5 m', 'meters cm metric length'],
  [257, 'feet-to-inches', 'Feet to inches', 'ft', 'in', ['yd', 'cm', 'm'], '6 ft', 'feet inches height imperial length'],
  [258, 'inches-to-feet', 'Inches to feet', 'in', 'ft', ['yd', 'cm', 'm'], '72 in', 'inches feet height imperial length'],
  [259, 'yards-to-meters', 'Yards to meters', 'yd', 'm', ['ft', 'km', 'mi'], '100 yd', 'yards meters sports distance'],
  [260, 'meters-to-yards', 'Meters to yards', 'm', 'yd', ['ft', 'km', 'mi'], '100 m', 'meters yards sports distance'],
  [261, 'yards-to-feet', 'Yards to feet', 'yd', 'ft', ['in', 'm'], '10 yd', 'yards feet imperial length'],
  [262, 'feet-to-yards', 'Feet to yards', 'ft', 'yd', ['in', 'm'], '30 ft', 'feet yards imperial length'],
  [263, 'miles-to-feet', 'Miles to feet', 'mi', 'ft', ['yd', 'km', 'm'], '1 mi', 'miles feet 5280 distance'],
  [264, 'feet-to-miles', 'Feet to miles', 'ft', 'mi', ['yd', 'km', 'm'], '5280 ft', 'feet miles altitude distance'],
  [265, 'miles-to-yards', 'Miles to yards', 'mi', 'yd', ['ft', 'km'], '1 mi', 'miles yards 1760 distance'],
  [266, 'km-to-meters', 'Kilometers to meters', 'km', 'm', ['cm', 'mi'], '5 km', 'km meters metric distance'],
  [267, 'meters-to-km', 'Meters to kilometers', 'm', 'km', ['cm', 'mi'], '1500 m', 'meters km metric distance'],
  [268, 'nautical-miles-to-km', 'Nautical miles to km', 'nmi', 'km', ['mi', 'm'], '10 nmi', 'nautical miles km marine aviation'],
  [269, 'km-to-nautical-miles', 'Kilometers to nautical miles', 'km', 'nmi', ['mi', 'm'], '100 km', 'km nautical miles marine aviation'],
  [270, 'nautical-miles-to-miles', 'Nautical miles to miles', 'nmi', 'mi', ['km', 'ft'], '10 nmi', 'nautical miles statute miles navigation'],
  [271, 'microns-to-mm', 'Microns to millimeters', 'um', 'mm', ['nm', 'cm', 'in'], '1000 um', 'microns micrometers mm precision'],
  [272, 'nm-to-um', 'Nanometers to micrometers', 'nm', 'um', ['ang', 'mm'], '500 nm', 'nanometers micrometers wavelength optics'],
  [273, 'angstroms-to-nm', 'Ångströms to nanometers', 'ang', 'nm', ['um', 'm'], '10 angstrom', 'angstroms nanometers atomic physics'],
  [274, 'light-years-to-km', 'Light-years to kilometers', 'ly', 'km', ['au', 'pc', 'mi'], '1 ly', 'light years km astronomy space'],
  [275, 'au-to-km', 'Astronomical units to km', 'au', 'km', ['mi', 'ly'], '1 au', 'au astronomical units km solar system'],
  [276, 'parsecs-to-light-years', 'Parsecs to light-years', 'pc', 'ly', ['au', 'km'], '1 pc', 'parsecs light years astronomy distance'],
  [277, 'fathoms-to-feet', 'Fathoms to feet', 'fathom', 'ft', ['m', 'yd'], '10 fathom', 'fathoms feet ocean depth nautical'],
  [278, 'furlongs-to-miles', 'Furlongs to miles', 'furlong', 'mi', ['yd', 'ft', 'm'], '8 furlong', 'furlongs miles horse racing distance'],
  [279, 'hands-to-inches', 'Hands to inches', 'hand', 'in', ['cm', 'ft', 'm'], '16 hand', 'hands inches horse height equine'],
  [280, 'mil-to-mm', 'Mils (thou) to millimeters', 'mil', 'mm', ['in', 'um'], '100 mil', 'mil thou mm pcb thickness engineering'],

  // Mass / Weight (281–305)
  [281, 'grams-to-kg', 'Grams to kilograms', 'g', 'kg', ['mg', 'lb', 'oz'], '1000 g', 'grams kg metric weight mass'],
  [282, 'kg-to-grams', 'Kilograms to grams', 'kg', 'g', ['mg', 'lb', 'oz'], '2.5 kg', 'kg grams metric weight mass'],
  [283, 'mg-to-grams', 'Milligrams to grams', 'mg', 'g', ['ug', 'kg'], '500 mg', 'mg milligrams grams dosage mass'],
  [284, 'grams-to-mg', 'Grams to milligrams', 'g', 'mg', ['ug', 'kg'], '2.5 g', 'grams mg milligrams dosage mass'],
  [285, 'ug-to-mg', 'Micrograms to milligrams', 'ug', 'mg', ['g'], '1000 ug', 'micrograms mcg ug mg dosage'],
  [286, 'kg-to-stone', 'Kilograms to stone', 'kg', 'st', ['lb', 'oz'], '70 kg', 'kg stone uk body weight'],
  [287, 'stone-to-kg', 'Stone to kilograms', 'st', 'kg', ['lb', 'g'], '11 st', 'stone kg uk body weight'],
  [288, 'lbs-to-stone', 'Pounds to stone', 'lb', 'st', ['kg', 'oz'], '154 lb', 'lbs pounds stone uk weight'],
  [289, 'stone-to-lbs', 'Stone to pounds', 'st', 'lb', ['kg', 'oz'], '10 st', 'stone lbs pounds uk weight'],
  [290, 'lbs-to-oz', 'Pounds to ounces', 'lb', 'oz', ['g', 'kg'], '2 lb', 'lbs pounds ounces oz weight'],
  [291, 'oz-to-lbs', 'Ounces to pounds', 'oz', 'lb', ['g', 'kg'], '16 oz', 'oz ounces pounds lbs weight'],
  [292, 'kg-to-oz', 'Kilograms to ounces', 'kg', 'oz', ['lb', 'g'], '1 kg', 'kg ounces oz weight'],
  [293, 'oz-to-kg', 'Ounces to kilograms', 'oz', 'kg', ['lb', 'g'], '32 oz', 'oz ounces kg weight'],
  [294, 'tonnes-to-kg', 'Metric tonnes to kg', 't', 'kg', ['lb', 'usTon'], '2 t', 'tonnes metric tons kg freight'],
  [295, 'kg-to-tonnes', 'Kilograms to metric tonnes', 'kg', 't', ['lb', 'usTon'], '2500 kg', 'kg metric tonnes freight weight'],
  [296, 'tonnes-to-lbs', 'Metric tonnes to pounds', 't', 'lb', ['kg', 'usTon'], '1 t', 'tonnes pounds lbs freight weight'],
  [297, 'lbs-to-tonnes', 'Pounds to metric tonnes', 'lb', 't', ['kg', 'usTon'], '5000 lb', 'lbs pounds metric tonnes weight'],
  [298, 'us-tons-to-lbs', 'US short tons to pounds', 'usTon', 'lb', ['kg', 't'], '2 us ton', 'us short tons pounds 2000 lb'],
  [299, 'us-tons-to-tonnes', 'US short tons to tonnes', 'usTon', 't', ['kg', 'lb', 'ukTon'], '1 us ton', 'us short tons metric tonnes'],
  [300, 'uk-tons-to-tonnes', 'UK long tons to tonnes', 'ukTon', 't', ['kg', 'lb', 'usTon'], '1 uk ton', 'uk long imperial tons metric tonnes'],
  [301, 'carats-to-grams', 'Carats to grams', 'ct', 'g', ['mg', 'oz'], '5 ct', 'carats grams diamonds gemstones'],
  [302, 'grams-to-carats', 'Grams to carats', 'g', 'ct', ['mg', 'oz'], '1 g', 'grams carats diamonds gemstones'],
  [303, 'troy-oz-to-grams', 'Troy ounces to grams', 'ozt', 'g', ['oz', 'kg'], '1 ozt', 'troy ounces grams gold silver'],
  [304, 'grams-to-troy-oz', 'Grams to troy ounces', 'g', 'ozt', ['oz', 'kg'], '100 g', 'grams troy ounces gold silver'],
  [305, 'grains-to-grams', 'Grains to grams', 'gr', 'g', ['mg', 'oz', 'lb'], '100 gr', 'grains grams archery reloading mass'],

  // Volume / Cooking (306–325)
  [306, 'ml-to-liters', 'Milliliters to liters', 'mL', 'L', ['floz', 'cup', 'm3'], '750 mL', 'ml liters metric volume liquid'],
  [307, 'liters-to-ml', 'Liters to milliliters', 'L', 'mL', ['floz', 'cup', 'm3'], '1.5 L', 'liters ml metric volume liquid'],
  [308, 'ml-to-floz', 'Milliliters to fluid oz', 'mL', 'floz', ['L', 'cup'], '250 mL', 'ml fl oz fluid ounces drinks'],
  [309, 'floz-to-ml', 'Fluid oz to milliliters', 'floz', 'mL', ['L', 'cup'], '8 fl oz', 'fl oz ml fluid ounces drinks'],
  [310, 'ml-to-cups', 'Milliliters to US cups', 'mL', 'cup', ['L', 'floz', 'tbsp'], '500 mL', 'ml cups cooking baking volume'],
  [311, 'cups-to-floz', 'US cups to fluid ounces', 'cup', 'floz', ['mL', 'pt', 'tbsp'], '2 cup', 'cups fl oz fluid ounces cooking'],
  [312, 'floz-to-cups', 'Fluid ounces to US cups', 'floz', 'cup', ['mL', 'pt', 'tbsp'], '16 fl oz', 'fl oz cups cooking baking'],
  [313, 'pints-to-liters', 'US pints to liters', 'pt', 'L', ['mL', 'cup', 'qt'], '2 pt', 'pints liters volume liquid'],
  [314, 'liters-to-pints', 'Liters to US pints', 'L', 'pt', ['mL', 'cup', 'qt'], '1 L', 'liters pints volume liquid'],
  [315, 'quarts-to-liters', 'US quarts to liters', 'qt', 'L', ['mL', 'gal', 'pt'], '4 qt', 'quarts liters volume cooking'],
  [316, 'liters-to-quarts', 'Liters to US quarts', 'L', 'qt', ['mL', 'gal', 'pt'], '2 L', 'liters quarts volume cooking'],
  [317, 'pints-to-cups', 'US pints to cups', 'pt', 'cup', ['floz', 'mL', 'qt'], '2 pt', 'pints cups cooking baking'],
  [318, 'quarts-to-cups', 'US quarts to cups', 'qt', 'cup', ['pt', 'floz', 'L'], '2 qt', 'quarts cups cooking baking'],
  [319, 'gallons-to-quarts', 'US gallons to quarts', 'gal', 'qt', ['pt', 'cup', 'L'], '1 gal', 'gallons quarts liquid volume'],
  [320, 'gallons-to-pints', 'US gallons to pints', 'gal', 'pt', ['qt', 'cup', 'L'], '1 gal', 'gallons pints liquid volume'],
  [321, 'tbsp-to-ml', 'Tablespoons to milliliters', 'tbsp', 'mL', ['tsp', 'floz', 'cup'], '2 tbsp', 'tbsp tablespoons ml cooking'],
  [322, 'ml-to-tbsp', 'Milliliters to tablespoons', 'mL', 'tbsp', ['tsp', 'floz', 'cup'], '30 mL', 'ml tablespoons tbsp cooking'],
  [323, 'tsp-to-ml', 'Teaspoons to milliliters', 'tsp', 'mL', ['tbsp', 'floz'], '3 tsp', 'tsp teaspoons ml cooking'],
  [324, 'ml-to-tsp', 'Milliliters to teaspoons', 'mL', 'tsp', ['tbsp', 'floz'], '15 mL', 'ml teaspoons tsp cooking'],
  [325, 'cubic-m-to-liters', 'Cubic meters to liters', 'm3', 'L', ['mL', 'gal'], '1 m3', 'cubic meters m3 liters volume'],

  // Area / Pressure / Force / Energy (330–340)
  [330, 'sqft-to-sqm', 'Square feet to square meters', 'ft2', 'm2', ['acre', 'ha'], '1000 ft2', 'sqft sqm square feet meters area'],
  [331, 'hectares-to-acres', 'Hectares to acres', 'ha', 'acre', ['m2', 'km2'], '10 ha', 'hectares acres land area farm'],
  [332, 'sqft-to-acres', 'Square feet to acres', 'ft2', 'acre', ['m2', 'ha'], '43560 ft2', 'sqft acres lot land area'],
  [333, 'acres-to-sqft', 'Acres to square feet', 'acre', 'ft2', ['m2', 'ha'], '1 acre', 'acres sqft 43560 lot land'],
  [334, 'bar-to-psi', 'Bar to PSI', 'bar', 'psi', ['kpa', 'pa', 'atm'], '2.5 bar', 'bar psi tire hydraulic pressure'],
  [335, 'atm-to-psi', 'Atmospheres to PSI', 'atm', 'psi', ['bar', 'kpa', 'pa'], '1 atm', 'atm atmospheres psi pressure'],
  [336, 'kpa-to-psi', 'Kilopascals to PSI', 'kpa', 'psi', ['bar', 'pa', 'atm'], '220 kpa', 'kpa kilopascals psi tire pressure'],
  [337, 'newtons-to-lbf', 'Newtons to pounds-force', 'N', 'lbf', ['kN', 'kgf'], '100 N', 'newtons lbf pounds force physics', false],
  [338, 'lbf-to-newtons', 'Pounds-force to Newtons', 'lbf', 'N', ['kN', 'kgf'], '50 lbf', 'lbf pounds force newtons physics', false],
  [339, 'kcal-to-kj', 'Kilocalories to kilojoules', 'kcal', 'kJ', ['J', 'Wh'], '500 kcal', 'kcal calories kj kilojoules nutrition', false],
  [340, 'kj-to-kcal', 'Kilojoules to kilocalories', 'kJ', 'kcal', ['J', 'Wh'], '2000 kJ', 'kj kilojoules kcal calories nutrition', false]
];

const TEMP_SPECS = [
  {
    rank: 326, id: 'celsius-to-kelvin', name: 'Celsius to Kelvin', defaultUnit: 'C', sample: '25 C',
    description: 'Convert Celsius to Kelvin and Fahrenheit with exact absolute-zero validation.',
    tags: 'celsius kelvin temperature c to k absolute zero physics converter',
    modes: ['Auto (°C default)', 'Celsius (°C)', 'Kelvin (K)', 'Fahrenheit (°F)']
  },
  {
    rank: 327, id: 'kelvin-to-celsius', name: 'Kelvin to Celsius', defaultUnit: 'K', sample: '300 K',
    description: 'Convert Kelvin temperatures to Celsius and Fahrenheit with 0 K absolute-zero checks.',
    tags: 'kelvin celsius temperature k to c absolute zero physics converter',
    modes: ['Auto (K default)', 'Kelvin (K)', 'Celsius (°C)', 'Fahrenheit (°F)']
  },
  {
    rank: 328, id: 'fahrenheit-to-kelvin', name: 'Fahrenheit to Kelvin', defaultUnit: 'F', sample: '77 F',
    description: 'Convert Fahrenheit temperatures to Kelvin and Celsius with exact absolute-zero bounds.',
    tags: 'fahrenheit kelvin temperature f to k absolute zero physics converter',
    modes: ['Auto (°F default)', 'Fahrenheit (°F)', 'Kelvin (K)', 'Celsius (°C)']
  },
  {
    rank: 329, id: 'kelvin-to-fahrenheit', name: 'Kelvin to Fahrenheit', defaultUnit: 'K', sample: '300 K',
    description: 'Convert Kelvin temperatures to Fahrenheit and Celsius with 0 K absolute-zero validation.',
    tags: 'kelvin fahrenheit temperature k to f absolute zero physics converter',
    modes: ['Auto (K default)', 'Kelvin (K)', 'Fahrenheit (°F)', 'Celsius (°C)']
  }
];

function generateAll() {
  const generated = [];

  for (const row of LINEAR_SPECS) {
    const [rank, id, name, from, to, related, sample, tags, nonNegative] = row;
    const fromL = REGISTRY[from].label.toLowerCase();
    const toL = REGISTRY[to].label.toLowerCase();
    const spec = {
      rank, id, name, from, to, related, sample,
      tags: `${tags} converter`,
      description: `Convert ${fromL} to ${toL} and related units using exact international factors.`,
      nonNegative: nonNegative !== false
    };
    const dir = path.join(ROOT_DIR, 'tools', 'converters', id);
    writeLf(path.join(dir, 'meta.json'), buildMeta(spec));
    writeLf(path.join(dir, 'core.js'), buildLinearCore(spec));
    writeLf(path.join(dir, 'core.test.js'), buildLinearTest(spec));
    generated.push({ rank, id });
  }

  for (const spec of TEMP_SPECS) {
    const dir = path.join(ROOT_DIR, 'tools', 'converters', spec.id);
    const { core, test } = buildTempTool(spec);
    writeLf(path.join(dir, 'meta.json'), buildMeta(spec));
    writeLf(path.join(dir, 'core.js'), core);
    writeLf(path.join(dir, 'core.test.js'), test);
    generated.push({ rank: spec.rank, id: spec.id });
  }

  generated.sort((a, b) => a.rank - b.rank);
  if (generated.length !== 90) {
    throw new Error(`Expected 90 tools, generated ${generated.length}`);
  }
  for (let i = 0; i < 90; i++) {
    if (generated[i].rank !== 251 + i) {
      throw new Error(`Rank gap at index ${i}: expected ${251 + i}, got ${generated[i].rank}`);
    }
  }
  console.log(`Generated ${generated.length} Wave 5 Stream A tools (Ranks 251–340).`);
}

generateAll();

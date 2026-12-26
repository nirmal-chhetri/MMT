#!/usr/bin/env node
/**
 * Deterministic Wave 4 Software Factory — Stream 1 (Ranks 101–160, 60 Tier-1 tools).
 * Generates standalone tools/<cat>/<id>/{meta.json, core.js, core.test.js} with LF endings.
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
  const catSlug = spec.category === 'Converters' ? 'converters' : 'calculators';
  return JSON.stringify({
    id: spec.id,
    name: spec.name,
    category: spec.category,
    icon: spec.icon,
    description: spec.description,
    tags: spec.tags,
    rank: spec.rank,
    tier: 1,
    template: 'text',
    module: `./tools/${catSlug}/${spec.id}/core.js`,
    route: `/tools/${spec.id}/`,
    maxInputBytes: spec.maxInputBytes || 512,
    offline: true
  }, null, 2) + '\n';
}

/* ============================================================================
 * ARCHETYPE 1: LINEAR MULTI-UNIT CONVERTER ENGINE (23 Converters)
 * ========================================================================== */
function buildLinearCore(spec) {
  const maxBytes = spec.maxInputBytes || 512;
  const unitsJson = JSON.stringify(spec.units);
  const aliasesJson = JSON.stringify(spec.aliases);
  const modesJson = JSON.stringify(spec.modes);
  const modeMapJson = JSON.stringify(spec.modeMap);
  const nonNeg = spec.nonNegative !== false;

  const body = `  const MAX_INPUT_BYTES = ${maxBytes};
  const DEFAULT_UNIT = ${JSON.stringify(spec.defaultUnit)};
  const NON_NEGATIVE = ${nonNeg};
  const UNITS = ${unitsJson};
  const ALIASES = Object.assign(Object.create(null), ${aliasesJson});
  const MODE_UNIT = Object.assign(Object.create(null), ${modeMapJson});
  const UNIT_BY_KEY = Object.create(null);
  for (const u of UNITS) UNIT_BY_KEY[u.key] = u;
  const encoder = new TextEncoder();

  function cleanZero(n) {
    return Object.is(n, -0) || n === 0 ? 0 : n;
  }

  function fmt(n, digits = 6) {
    const c = cleanZero(n);
    if (c === 0) return '0';
    if (Math.abs(c) >= 1e12 || (Math.abs(c) > 0 && Math.abs(c) < 1e-6)) {
      return Number(c.toPrecision(8)).toExponential();
    }
    return String(cleanZero(Number(c.toFixed(digits))));
  }

  function convert(input, mode = ${JSON.stringify(spec.modes[0])}) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the ${maxBytes} byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error(${JSON.stringify(spec.emptyMsg)});
    const clean = trimmed.replace(/,/g, '').replace(/\\s+/g, ' ');
    const m = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?)\\s*([a-zA-Z0-9²³°·/\\- ]*)$/.exec(clean);
    if (!m) throw new Error(${JSON.stringify(spec.invalidMsg)});
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    if (NON_NEGATIVE && val < 0) throw new Error('Value cannot be negative.');

    const rawSuffix = m[2].trim();
    let unitKey;
    if (rawSuffix) {
      unitKey = ALIASES[rawSuffix] || ALIASES[rawSuffix.toLowerCase()];
      if (!unitKey) throw new Error('Unknown unit "' + rawSuffix + '".');
    } else {
      unitKey = MODE_UNIT[mode] || DEFAULT_UNIT;
    }

    const base = cleanZero(val * UNIT_BY_KEY[unitKey].factor);
    if (!Number.isFinite(base)) throw new Error('Value is too large to convert.');

    const values = Object.create(null);
    for (const u of UNITS) {
      const out = cleanZero(base / u.factor);
      if (!Number.isFinite(out)) throw new Error('Value is too large to convert.');
      values[u.key] = out;
    }
    return { fromUnit: unitKey, base, values };
  }

  function format(input, mode = ${JSON.stringify(spec.modes[0])}) {
    const r = convert(input, mode);
    const pad = UNITS.reduce((a, u) => Math.max(a, u.label.length), 14) + 2;
    return UNITS.map(u => u.label.padEnd(pad) + ': ' + fmt(r.values[u.key], u.digits ?? 6) + ' ' + u.sym).join('\\n');
  }

  return {
    MAX_INPUT_BYTES,
    UNITS,
    convert,
    format,
    panelConfig: {
      sample: ${JSON.stringify(spec.sample)},
      modes: ${modesJson},
      code: true,
      placeholder: ${JSON.stringify(spec.placeholder)},
      limitText: 'Up to ${maxBytes} bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`;
  return umdWrap(spec.id, body);
}

function buildLinearTest(spec) {
  const checks = spec.testChecks.map(c => {
    const modeArg = c.mode ? `, ${JSON.stringify(c.mode)}` : '';
    const asserts = Object.entries(c.expect).map(([k, v]) =>
      `  assert.ok(Math.abs(r.values[${JSON.stringify(k)}] - (${v})) < ${c.tol || 1e-6}, 'expected ${k} ≈ ${v}, got ' + r.values[${JSON.stringify(k)}]);`
    ).join('\n');
    return `  { const r = convert(${JSON.stringify(c.input)}${modeArg});\n${asserts}\n  }`;
  }).join('\n');

  const negTest = spec.nonNegative !== false
    ? `  assert.throws(() => convert('-5'), /cannot be negative/);\n`
    : `  assert.ok(convert('-5').values[${JSON.stringify(spec.defaultUnit)}] === -5);\n`;

  return `const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('${spec.id}: converts exact unit ratios and formats output', () => {
${checks}
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('${spec.id}: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
${negTest}  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`;
}

const LINEAR_CONVERTERS = [
  {
    rank: 101, id: 'lbs-to-kg', name: 'Pounds to kilograms', category: 'Converters', icon: 'swap',
    description: 'Convert pounds to kilograms, grams, ounces, and stone with exact avoirdupois factors.',
    tags: 'lbs pounds kg kilograms oz ounces stone weight mass converter',
    defaultUnit: 'lb', sample: '150 lb',
    placeholder: 'Enter weight (e.g., 150, 150 lb, 70 kg, or 16 oz)…',
    emptyMsg: 'Enter a weight value (e.g., 150 lb or 70 kg).',
    invalidMsg: 'Enter a valid weight with optional unit: lb, kg, g, oz, or st.',
    modes: ['Auto (lb default)', 'Pounds (lb)', 'Kilograms (kg)', 'Ounces (oz)', 'Stone (st)'],
    modeMap: { 'Pounds (lb)': 'lb', 'Kilograms (kg)': 'kg', 'Ounces (oz)': 'oz', 'Stone (st)': 'st' },
    units: [
      { key: 'lb', label: 'Pounds (lb)', sym: 'lb', factor: 0.45359237 },
      { key: 'kg', label: 'Kilograms (kg)', sym: 'kg', factor: 1 },
      { key: 'g', label: 'Grams (g)', sym: 'g', factor: 0.001, digits: 4 },
      { key: 'oz', label: 'Ounces (oz)', sym: 'oz', factor: 0.028349523125, digits: 4 },
      { key: 'st', label: 'Stone (st)', sym: 'st', factor: 6.35029318 }
    ],
    aliases: { lb: 'lb', lbs: 'lb', pound: 'lb', pounds: 'lb', kg: 'kg', kgs: 'kg', g: 'g', gram: 'g', grams: 'g', oz: 'oz', st: 'st', stone: 'st' },
    testChecks: [
      { input: '1', expect: { kg: 0.45359237, oz: 16, g: 453.59237 } },
      { input: '14 lb', expect: { st: 1, kg: 6.35029318 } }
    ]
  },
  {
    rank: 102, id: 'inches-to-cm', name: 'Inches to centimeters', category: 'Converters', icon: 'swap',
    description: 'Convert inches to centimeters, millimeters, meters, and feet using the exact 2.54 cm factor.',
    tags: 'inches in cm centimeters mm meters feet length converter',
    defaultUnit: 'in', sample: '12 in',
    placeholder: 'Enter length (e.g., 12, 12 in, 30 cm, or 5 ft)…',
    emptyMsg: 'Enter a length value (e.g., 12 in or 30 cm).',
    invalidMsg: 'Enter a valid length with optional unit: in, cm, mm, m, or ft.',
    modes: ['Auto (in default)', 'Inches (in)', 'Centimeters (cm)', 'Feet (ft)', 'Meters (m)'],
    modeMap: { 'Inches (in)': 'in', 'Centimeters (cm)': 'cm', 'Feet (ft)': 'ft', 'Meters (m)': 'm' },
    units: [
      { key: 'in', label: 'Inches (in)', sym: 'in', factor: 2.54 },
      { key: 'cm', label: 'Centimeters (cm)', sym: 'cm', factor: 1 },
      { key: 'mm', label: 'Millimeters (mm)', sym: 'mm', factor: 0.1, digits: 4 },
      { key: 'm', label: 'Meters (m)', sym: 'm', factor: 100 },
      { key: 'ft', label: 'Feet (ft)', sym: 'ft', factor: 30.48 }
    ],
    aliases: { in: 'in', inch: 'in', inches: 'in', cm: 'cm', mm: 'mm', m: 'm', meter: 'm', meters: 'm', ft: 'ft', foot: 'ft', feet: 'ft' },
    testChecks: [
      { input: '1', expect: { cm: 2.54, mm: 25.4 } },
      { input: '12 in', expect: { ft: 1, cm: 30.48 } }
    ]
  },
  {
    rank: 103, id: 'miles-to-km', name: 'Miles to kilometers', category: 'Converters', icon: 'swap',
    description: 'Convert statute miles to kilometers, meters, nautical miles, yards, and feet.',
    tags: 'miles mi km kilometers nautical meters distance converter',
    defaultUnit: 'mi', sample: '26.2 mi',
    placeholder: 'Enter distance (e.g., 26.2 mi, 10 km, or 5 nmi)…',
    emptyMsg: 'Enter a distance value (e.g., 26.2 mi or 10 km).',
    invalidMsg: 'Enter a valid distance with optional unit: mi, km, m, nmi, yd, or ft.',
    modes: ['Auto (mi default)', 'Miles (mi)', 'Kilometers (km)', 'Nautical miles (nmi)', 'Meters (m)'],
    modeMap: { 'Miles (mi)': 'mi', 'Kilometers (km)': 'km', 'Nautical miles (nmi)': 'nmi', 'Meters (m)': 'm' },
    units: [
      { key: 'mi', label: 'Miles (mi)', sym: 'mi', factor: 1609.344 },
      { key: 'km', label: 'Kilometers (km)', sym: 'km', factor: 1000 },
      { key: 'm', label: 'Meters (m)', sym: 'm', factor: 1, digits: 4 },
      { key: 'nmi', label: 'Nautical miles', sym: 'nmi', factor: 1852 },
      { key: 'yd', label: 'Yards (yd)', sym: 'yd', factor: 0.9144, digits: 4 },
      { key: 'ft', label: 'Feet (ft)', sym: 'ft', factor: 0.3048, digits: 4 }
    ],
    aliases: { mi: 'mi', mile: 'mi', miles: 'mi', km: 'km', m: 'm', nmi: 'nmi', yd: 'yd', yds: 'yd', ft: 'ft' },
    testChecks: [
      { input: '1', expect: { km: 1.609344, ft: 5280, yd: 1760 } },
      { input: '10 km', expect: { mi: 10000 / 1609.344 } }
    ]
  },
  {
    rank: 105, id: 'gallons-to-liters', name: 'Gallons to liters', category: 'Converters', icon: 'swap',
    description: 'Convert US and UK imperial gallons to liters, milliliters, quarts, pints, and fluid ounces.',
    tags: 'gallons liters us uk imperial quarts pints ml fl oz volume converter',
    defaultUnit: 'usGal', sample: '5 gal',
    placeholder: 'Enter volume (e.g., 5 gal, 5 uk gal, 10 L, or 4 qt)…',
    emptyMsg: 'Enter a volume value (e.g., 5 gal or 10 L).',
    invalidMsg: 'Enter a valid volume with optional unit: gal, uk gal, L, mL, qt, pt, or fl oz.',
    modes: ['Auto (US gal default)', 'US Gallons', 'UK Imperial Gallons', 'Liters (L)', 'Quarts (US qt)'],
    modeMap: { 'US Gallons': 'usGal', 'UK Imperial Gallons': 'ukGal', 'Liters (L)': 'L', 'Quarts (US qt)': 'qt' },
    units: [
      { key: 'usGal', label: 'US gallons', sym: 'US gal', factor: 3.785411784 },
      { key: 'ukGal', label: 'UK imperial gal', sym: 'UK gal', factor: 4.54609 },
      { key: 'L', label: 'Liters (L)', sym: 'L', factor: 1 },
      { key: 'mL', label: 'Milliliters (mL)', sym: 'mL', factor: 0.001, digits: 4 },
      { key: 'qt', label: 'US quarts', sym: 'qt', factor: 3.785411784 / 4 },
      { key: 'pt', label: 'US pints', sym: 'pt', factor: 3.785411784 / 8 },
      { key: 'floz', label: 'US fluid ounces', sym: 'fl oz', factor: 3.785411784 / 128, digits: 4 }
    ],
    aliases: { gal: 'usGal', gallon: 'usGal', gallons: 'usGal', 'us gal': 'usGal', 'uk gal': 'ukGal', 'imp gal': 'ukGal', l: 'L', liter: 'L', liters: 'L', ml: 'mL', qt: 'qt', quart: 'qt', pt: 'pt', pint: 'pt', 'fl oz': 'floz', floz: 'floz' },
    testChecks: [
      { input: '1', expect: { L: 3.785411784, qt: 4, pt: 8, floz: 128 } },
      { input: '1 uk gal', expect: { L: 4.54609 } }
    ]
  },
  {
    rank: 106, id: 'feet-to-meters', name: 'Feet to meters', category: 'Converters', icon: 'swap',
    description: 'Convert feet to meters, centimeters, inches, yards, and kilometers accurately.',
    tags: 'feet ft meters m yards inches cm length height converter',
    defaultUnit: 'ft', sample: '100 ft',
    placeholder: 'Enter length (e.g., 100 ft, 30 m, or 10 yd)…',
    emptyMsg: 'Enter a length value (e.g., 100 ft or 30 m).',
    invalidMsg: 'Enter a valid length with optional unit: ft, m, cm, in, yd, or km.',
    modes: ['Auto (ft default)', 'Feet (ft)', 'Meters (m)', 'Yards (yd)', 'Inches (in)'],
    modeMap: { 'Feet (ft)': 'ft', 'Meters (m)': 'm', 'Yards (yd)': 'yd', 'Inches (in)': 'in' },
    units: [
      { key: 'ft', label: 'Feet (ft)', sym: 'ft', factor: 0.3048 },
      { key: 'm', label: 'Meters (m)', sym: 'm', factor: 1 },
      { key: 'cm', label: 'Centimeters (cm)', sym: 'cm', factor: 0.01, digits: 4 },
      { key: 'in', label: 'Inches (in)', sym: 'in', factor: 0.0254, digits: 4 },
      { key: 'yd', label: 'Yards (yd)', sym: 'yd', factor: 0.9144 },
      { key: 'km', label: 'Kilometers (km)', sym: 'km', factor: 1000 }
    ],
    aliases: { ft: 'ft', foot: 'ft', feet: 'ft', m: 'm', meter: 'm', meters: 'm', cm: 'cm', in: 'in', yd: 'yd', yds: 'yd', km: 'km' },
    testChecks: [
      { input: '1', expect: { m: 0.3048, in: 12 } },
      { input: '3 ft', expect: { yd: 1, m: 0.9144 } }
    ]
  },
  {
    rank: 107, id: 'meters-to-feet', name: 'Meters to feet', category: 'Converters', icon: 'swap',
    description: 'Convert meters to feet, inches, yards, centimeters, and kilometers accurately.',
    tags: 'meters m feet ft inches yards cm length distance converter',
    defaultUnit: 'm', sample: '10 m',
    placeholder: 'Enter length (e.g., 10 m, 30 ft, or 100 cm)…',
    emptyMsg: 'Enter a length value (e.g., 10 m or 30 ft).',
    invalidMsg: 'Enter a valid length with optional unit: m, ft, in, yd, cm, or km.',
    modes: ['Auto (m default)', 'Meters (m)', 'Feet (ft)', 'Yards (yd)', 'Centimeters (cm)'],
    modeMap: { 'Meters (m)': 'm', 'Feet (ft)': 'ft', 'Yards (yd)': 'yd', 'Centimeters (cm)': 'cm' },
    units: [
      { key: 'm', label: 'Meters (m)', sym: 'm', factor: 1 },
      { key: 'ft', label: 'Feet (ft)', sym: 'ft', factor: 0.3048 },
      { key: 'in', label: 'Inches (in)', sym: 'in', factor: 0.0254, digits: 4 },
      { key: 'yd', label: 'Yards (yd)', sym: 'yd', factor: 0.9144 },
      { key: 'cm', label: 'Centimeters (cm)', sym: 'cm', factor: 0.01, digits: 4 },
      { key: 'km', label: 'Kilometers (km)', sym: 'km', factor: 1000 }
    ],
    aliases: { m: 'm', meter: 'm', meters: 'm', ft: 'ft', foot: 'ft', feet: 'ft', in: 'in', yd: 'yd', yds: 'yd', cm: 'cm', km: 'km' },
    testChecks: [
      { input: '0.3048', expect: { ft: 1, in: 12 } },
      { input: '100 m', expect: { km: 0.1, ft: 100 / 0.3048 } }
    ]
  },
  {
    rank: 108, id: 'oz-to-grams', name: 'Ounces to grams', category: 'Converters', icon: 'swap',
    description: 'Convert avoirdupois and troy ounces to grams, milligrams, kilograms, and pounds.',
    tags: 'oz ounces troy grams g mg kg pounds mass weight converter',
    defaultUnit: 'oz', sample: '8 oz',
    placeholder: 'Enter weight (e.g., 8 oz, 1 ozt, 100 g, or 1 lb)…',
    emptyMsg: 'Enter a weight value (e.g., 8 oz or 100 g).',
    invalidMsg: 'Enter a valid weight with optional unit: oz, ozt, g, mg, kg, or lb.',
    modes: ['Auto (oz default)', 'Ounces (oz)', 'Troy Ounces (ozt)', 'Grams (g)', 'Pounds (lb)'],
    modeMap: { 'Ounces (oz)': 'oz', 'Troy Ounces (ozt)': 'ozt', 'Grams (g)': 'g', 'Pounds (lb)': 'lb' },
    units: [
      { key: 'oz', label: 'Ounces (oz)', sym: 'oz', factor: 28.349523125 },
      { key: 'g', label: 'Grams (g)', sym: 'g', factor: 1, digits: 4 },
      { key: 'mg', label: 'Milligrams (mg)', sym: 'mg', factor: 0.001, digits: 4 },
      { key: 'kg', label: 'Kilograms (kg)', sym: 'kg', factor: 1000 },
      { key: 'lb', label: 'Pounds (lb)', sym: 'lb', factor: 453.59237 },
      { key: 'ozt', label: 'Troy ounces (ozt)', sym: 'ozt', factor: 31.1034768 }
    ],
    aliases: { oz: 'oz', ounce: 'oz', ounces: 'oz', ozt: 'ozt', troy: 'ozt', g: 'g', gram: 'g', grams: 'g', mg: 'mg', kg: 'kg', lb: 'lb', lbs: 'lb' },
    testChecks: [
      { input: '1', expect: { g: 28.349523125, lb: 1 / 16 } },
      { input: '1 ozt', expect: { g: 31.1034768 } }
    ]
  },
  {
    rank: 109, id: 'grams-to-oz', name: 'Grams to ounces', category: 'Converters', icon: 'swap',
    description: 'Convert grams to ounces, troy ounces, pounds, kilograms, and milligrams accurately.',
    tags: 'grams g oz ounces troy lb pounds kg mg mass weight converter',
    defaultUnit: 'g', sample: '250 g',
    placeholder: 'Enter weight (e.g., 250 g, 8 oz, or 1 kg)…',
    emptyMsg: 'Enter a weight value (e.g., 250 g or 8 oz).',
    invalidMsg: 'Enter a valid weight with optional unit: g, oz, ozt, mg, kg, or lb.',
    modes: ['Auto (g default)', 'Grams (g)', 'Ounces (oz)', 'Kilograms (kg)', 'Milligrams (mg)'],
    modeMap: { 'Grams (g)': 'g', 'Ounces (oz)': 'oz', 'Kilograms (kg)': 'kg', 'Milligrams (mg)': 'mg' },
    units: [
      { key: 'g', label: 'Grams (g)', sym: 'g', factor: 1, digits: 4 },
      { key: 'oz', label: 'Ounces (oz)', sym: 'oz', factor: 28.349523125 },
      { key: 'ozt', label: 'Troy ounces (ozt)', sym: 'ozt', factor: 31.1034768 },
      { key: 'lb', label: 'Pounds (lb)', sym: 'lb', factor: 453.59237 },
      { key: 'kg', label: 'Kilograms (kg)', sym: 'kg', factor: 1000 },
      { key: 'mg', label: 'Milligrams (mg)', sym: 'mg', factor: 0.001, digits: 4 }
    ],
    aliases: { g: 'g', gram: 'g', grams: 'g', oz: 'oz', ounce: 'oz', ounces: 'oz', ozt: 'ozt', mg: 'mg', kg: 'kg', lb: 'lb', lbs: 'lb' },
    testChecks: [
      { input: '28.349523125', expect: { oz: 1 } },
      { input: '1000 g', expect: { kg: 1, oz: 1000 / 28.349523125 } }
    ]
  },
  {
    rank: 110, id: 'cups-to-ml', name: 'Cups to milliliters', category: 'Converters', icon: 'swap',
    description: 'Convert US and metric cups to milliliters, liters, fluid ounces, tablespoons, and teaspoons.',
    tags: 'cups ml milliliters cooking baking metric cup tbsp tsp fl oz converter',
    defaultUnit: 'usCup', sample: '2 cups',
    placeholder: 'Enter volume (e.g., 2 cups, 250 ml, or 8 fl oz)…',
    emptyMsg: 'Enter a cooking volume (e.g., 2 cups or 250 mL).',
    invalidMsg: 'Enter a valid volume with optional unit: cup, metric cup, mL, L, fl oz, tbsp, or tsp.',
    modes: ['Auto (US cup default)', 'US Cups', 'Metric Cups (250 mL)', 'Milliliters (mL)', 'Fluid Ounces (fl oz)'],
    modeMap: { 'US Cups': 'usCup', 'Metric Cups (250 mL)': 'mCup', 'Milliliters (mL)': 'mL', 'Fluid Ounces (fl oz)': 'floz' },
    units: [
      { key: 'usCup', label: 'US cups', sym: 'US cup', factor: 236.5882365 },
      { key: 'mCup', label: 'Metric cups (250mL)', sym: 'metric cup', factor: 250 },
      { key: 'mL', label: 'Milliliters (mL)', sym: 'mL', factor: 1, digits: 4 },
      { key: 'L', label: 'Liters (L)', sym: 'L', factor: 1000 },
      { key: 'floz', label: 'US fluid ounces', sym: 'fl oz', factor: 29.5735295625, digits: 4 },
      { key: 'tbsp', label: 'US tablespoons', sym: 'tbsp', factor: 14.78676478125, digits: 4 },
      { key: 'tsp', label: 'US teaspoons', sym: 'tsp', factor: 4.92892159375, digits: 4 }
    ],
    aliases: { cup: 'usCup', cups: 'usCup', c: 'usCup', 'us cup': 'usCup', 'metric cup': 'mCup', ml: 'mL', l: 'L', 'fl oz': 'floz', floz: 'floz', tbsp: 'tbsp', tsp: 'tsp' },
    testChecks: [
      { input: '1', expect: { mL: 236.5882365, floz: 8, tbsp: 16, tsp: 48 } },
      { input: '250 mL', expect: { mCup: 1, L: 0.25 } }
    ]
  },
  {
    rank: 111, id: 'tbsp-to-tsp', name: 'Tablespoons to teaspoons', category: 'Converters', icon: 'swap',
    description: 'Convert tablespoons, teaspoons, milliliters, fluid ounces, and cups for cooking measurements.',
    tags: 'tbsp tsp tablespoons teaspoons ml cups fl oz cooking kitchen converter',
    defaultUnit: 'tbsp', sample: '3 tbsp',
    placeholder: 'Enter measure (e.g., 3 tbsp, 6 tsp, or 30 ml)…',
    emptyMsg: 'Enter a measure (e.g., 3 tbsp or 9 tsp).',
    invalidMsg: 'Enter a valid measure with optional unit: tbsp, tsp, mL, fl oz, or cup.',
    modes: ['Auto (tbsp default)', 'Tablespoons (tbsp)', 'Teaspoons (tsp)', 'Milliliters (mL)'],
    modeMap: { 'Tablespoons (tbsp)': 'tbsp', 'Teaspoons (tsp)': 'tsp', 'Milliliters (mL)': 'mL' },
    units: [
      { key: 'tbsp', label: 'Tablespoons (US)', sym: 'tbsp', factor: 14.78676478125 },
      { key: 'tsp', label: 'Teaspoons (US)', sym: 'tsp', factor: 4.92892159375 },
      { key: 'mL', label: 'Milliliters (mL)', sym: 'mL', factor: 1, digits: 4 },
      { key: 'floz', label: 'US fluid ounces', sym: 'fl oz', factor: 29.5735295625 },
      { key: 'cup', label: 'US cups', sym: 'cup', factor: 236.5882365 }
    ],
    aliases: { tbsp: 'tbsp', tbs: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp', tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp', ml: 'mL', 'fl oz': 'floz', floz: 'floz', cup: 'cup', cups: 'cup' },
    testChecks: [
      { input: '1', expect: { tsp: 3, floz: 0.5, cup: 1 / 16 } },
      { input: '16 tbsp', expect: { cup: 1, tsp: 48 } }
    ]
  },
  {
    rank: 112, id: 'sqm-to-sqft', name: 'Square meters to square feet', category: 'Converters', icon: 'swap',
    description: 'Convert square meters (m²) and square feet (ft²) along with square yards, square inches, and acres.',
    tags: 'sqm sqft m2 ft2 square meters feet floor area real estate converter',
    defaultUnit: 'm2', sample: '100 m2',
    placeholder: 'Enter area (e.g., 100 m2, 1200 sqft, or 50 yd2)…',
    emptyMsg: 'Enter an area (e.g., 100 m2 or 1200 sqft).',
    invalidMsg: 'Enter a valid area with optional unit: m2, ft2, yd2, in2, ha, or acre.',
    modes: ['Auto (m² default)', 'Square meters (m²)', 'Square feet (ft²)', 'Square yards (yd²)'],
    modeMap: { 'Square meters (m²)': 'm2', 'Square feet (ft²)': 'ft2', 'Square yards (yd²)': 'yd2' },
    units: [
      { key: 'm2', label: 'Square meters', sym: 'm²', factor: 1 },
      { key: 'ft2', label: 'Square feet', sym: 'ft²', factor: 0.09290304 },
      { key: 'yd2', label: 'Square yards', sym: 'yd²', factor: 0.83612736 },
      { key: 'in2', label: 'Square inches', sym: 'in²', factor: 0.00064516, digits: 4 },
      { key: 'ha', label: 'Hectares (ha)', sym: 'ha', factor: 10000 },
      { key: 'acre', label: 'Acres', sym: 'acres', factor: 4046.8564224 }
    ],
    aliases: { m2: 'm2', 'm²': 'm2', sqm: 'm2', ft2: 'ft2', 'ft²': 'ft2', sqft: 'ft2', yd2: 'yd2', 'yd²': 'yd2', sqyd: 'yd2', in2: 'in2', 'in²': 'in2', ha: 'ha', acre: 'acre', acres: 'acre' },
    testChecks: [
      { input: '1 ft2', expect: { m2: 0.09290304, in2: 144 } },
      { input: '100 m2', expect: { ft2: 100 / 0.09290304 } }
    ]
  },
  {
    rank: 113, id: 'acres-to-hectares', name: 'Acres to hectares', category: 'Converters', icon: 'swap',
    description: 'Convert land area between acres, hectares, square meters, square feet, km², and mi².',
    tags: 'acres hectares ha land area farm property sqm sqft km2 mi2 converter',
    defaultUnit: 'acre', sample: '5 acres',
    placeholder: 'Enter land area (e.g., 5 acres, 2 ha, or 1 km2)…',
    emptyMsg: 'Enter a land area (e.g., 5 acres or 2 ha).',
    invalidMsg: 'Enter a valid area with optional unit: acre, ha, m2, ft2, km2, or mi2.',
    modes: ['Auto (acres default)', 'Acres', 'Hectares (ha)', 'Square kilometers (km²)', 'Square miles (mi²)'],
    modeMap: { Acres: 'acre', 'Hectares (ha)': 'ha', 'Square kilometers (km²)': 'km2', 'Square miles (mi²)': 'mi2' },
    units: [
      { key: 'acre', label: 'Acres', sym: 'acres', factor: 4046.8564224 },
      { key: 'ha', label: 'Hectares (ha)', sym: 'ha', factor: 10000 },
      { key: 'm2', label: 'Square meters', sym: 'm²', factor: 1, digits: 4 },
      { key: 'ft2', label: 'Square feet', sym: 'ft²', factor: 0.09290304, digits: 4 },
      { key: 'km2', label: 'Square km', sym: 'km²', factor: 1000000 },
      { key: 'mi2', label: 'Square miles', sym: 'mi²', factor: 2589988.110336 }
    ],
    aliases: { ac: 'acre', acre: 'acre', acres: 'acre', ha: 'ha', hectare: 'ha', hectares: 'ha', m2: 'm2', 'm²': 'm2', ft2: 'ft2', 'ft²': 'ft2', km2: 'km2', 'km²': 'km2', mi2: 'mi2', 'mi²': 'mi2' },
    testChecks: [
      { input: '1', expect: { ha: 0.40468564224, ft2: 43560 } },
      { input: '640 acres', expect: { mi2: 1 } }
    ]
  },
  {
    rank: 114, id: 'mph-to-kmh', name: 'MPH to km/h', category: 'Converters', icon: 'swap',
    description: 'Convert miles per hour (mph) to km/h, m/s, knots, and feet per second.',
    tags: 'mph kmh kph speed velocity driving miles per hour km/h converter',
    defaultUnit: 'mph', sample: '65 mph',
    placeholder: 'Enter speed (e.g., 65 mph, 100 km/h, or 30 m/s)…',
    emptyMsg: 'Enter a speed (e.g., 65 mph or 100 km/h).',
    invalidMsg: 'Enter a valid speed with optional unit: mph, km/h, m/s, knots, or ft/s.',
    modes: ['Auto (mph default)', 'MPH', 'km/h', 'm/s', 'Knots'],
    modeMap: { MPH: 'mph', 'km/h': 'kmh', 'm/s': 'mps', Knots: 'knots' },
    units: [
      { key: 'mph', label: 'Miles/hour', sym: 'mph', factor: 1609.344 / 3600 },
      { key: 'kmh', label: 'Kilometers/hour', sym: 'km/h', factor: 1000 / 3600 },
      { key: 'mps', label: 'Meters/second', sym: 'm/s', factor: 1 },
      { key: 'knots', label: 'Knots', sym: 'kn', factor: 1852 / 3600 },
      { key: 'fps', label: 'Feet/second', sym: 'ft/s', factor: 0.3048 }
    ],
    aliases: { mph: 'mph', 'mi/h': 'mph', 'km/h': 'kmh', kmh: 'kmh', kph: 'kmh', 'm/s': 'mps', mps: 'mps', kn: 'knots', kt: 'knots', knot: 'knots', knots: 'knots', 'ft/s': 'fps', fps: 'fps' },
    testChecks: [
      { input: '60', expect: { fps: 88, kmh: 96.56064 } },
      { input: '100 km/h', expect: { mph: 100 / 1.609344 } }
    ]
  },
  {
    rank: 115, id: 'knots-to-mph', name: 'Knots to MPH', category: 'Converters', icon: 'swap',
    description: 'Convert nautical knots to mph, km/h, m/s, and ft/s for aviation and marine navigation.',
    tags: 'knots kn kt mph kmh aviation marine nautical wind speed converter',
    defaultUnit: 'knots', sample: '25 knots',
    placeholder: 'Enter speed (e.g., 25 knots, 30 mph, or 50 km/h)…',
    emptyMsg: 'Enter a speed (e.g., 25 knots or 30 mph).',
    invalidMsg: 'Enter a valid speed with optional unit: knots, mph, km/h, m/s, or ft/s.',
    modes: ['Auto (knots default)', 'Knots (kn)', 'MPH', 'km/h', 'm/s'],
    modeMap: { 'Knots (kn)': 'knots', MPH: 'mph', 'km/h': 'kmh', 'm/s': 'mps' },
    units: [
      { key: 'knots', label: 'Knots (nmi/h)', sym: 'kn', factor: 1852 / 3600 },
      { key: 'mph', label: 'Miles/hour', sym: 'mph', factor: 1609.344 / 3600 },
      { key: 'kmh', label: 'Kilometers/hour', sym: 'km/h', factor: 1000 / 3600 },
      { key: 'mps', label: 'Meters/second', sym: 'm/s', factor: 1 },
      { key: 'fps', label: 'Feet/second', sym: 'ft/s', factor: 0.3048 }
    ],
    aliases: { kn: 'knots', kt: 'knots', kts: 'knots', knot: 'knots', knots: 'knots', mph: 'mph', 'km/h': 'kmh', kmh: 'kmh', kph: 'kmh', 'm/s': 'mps', mps: 'mps', 'ft/s': 'fps', fps: 'fps' },
    testChecks: [
      { input: '1', expect: { kmh: 1.852, mph: 1852 / 1609.344 } },
      { input: '100 kn', expect: { kmh: 185.2 } }
    ]
  },
  {
    rank: 116, id: 'psi-to-bar', name: 'PSI to bar', category: 'Converters', icon: 'swap',
    description: 'Convert tire and engineering pressure between PSI, bar, kPa, Pa, atm, and mmHg.',
    tags: 'psi bar kpa atm tire pressure engineering pascal converter',
    defaultUnit: 'psi', sample: '32 psi',
    placeholder: 'Enter pressure (e.g., 32 psi, 2.2 bar, or 220 kPa)…',
    emptyMsg: 'Enter a pressure (e.g., 32 psi or 2.2 bar).',
    invalidMsg: 'Enter a valid pressure with optional unit: psi, bar, kPa, Pa, atm, or mmHg.',
    modes: ['Auto (PSI default)', 'PSI', 'Bar', 'Kilopascals (kPa)', 'Atmospheres (atm)'],
    modeMap: { PSI: 'psi', Bar: 'bar', 'Kilopascals (kPa)': 'kpa', 'Atmospheres (atm)': 'atm' },
    units: [
      { key: 'psi', label: 'PSI', sym: 'psi', factor: (0.45359237 * 9.80665) / (0.0254 * 0.0254) },
      { key: 'bar', label: 'Bar', sym: 'bar', factor: 100000 },
      { key: 'kpa', label: 'Kilopascals (kPa)', sym: 'kPa', factor: 1000 },
      { key: 'pa', label: 'Pascals (Pa)', sym: 'Pa', factor: 1, digits: 4 },
      { key: 'atm', label: 'Atmospheres (atm)', sym: 'atm', factor: 101325 },
      { key: 'mmhg', label: 'mmHg (Torr)', sym: 'mmHg', factor: 101325 / 760, digits: 4 }
    ],
    aliases: { psi: 'psi', bar: 'bar', bars: 'bar', kpa: 'kpa', pa: 'pa', atm: 'atm', mmhg: 'mmhg', torr: 'mmhg' },
    testChecks: [
      { input: '1 atm', expect: { bar: 1.01325, kpa: 101.325, mmhg: 760 } },
      { input: '32 psi', expect: { bar: 32 * ((0.45359237 * 9.80665) / (0.0254 * 0.0254)) / 100000 } }
    ]
  },
  {
    rank: 117, id: 'kwh-to-joules', name: 'kWh to Joules', category: 'Converters', icon: 'swap',
    description: 'Convert kilowatt-hours (kWh) to Joules, kJ, MJ, Wh, kcal, and BTU.',
    tags: 'kwh joules j kj mj wh btu kcal electricity energy converter',
    defaultUnit: 'kWh', nonNegative: false, sample: '1 kWh',
    placeholder: 'Enter energy (e.g., 1 kWh, 3.6 MJ, or 500 Wh)…',
    emptyMsg: 'Enter an energy value (e.g., 1 kWh or 3600 kJ).',
    invalidMsg: 'Enter a valid energy with optional unit: kWh, Wh, J, kJ, MJ, kcal, or BTU.',
    modes: ['Auto (kWh default)', 'Kilowatt-hours (kWh)', 'Joules (J)', 'Megajoules (MJ)', 'Watt-hours (Wh)'],
    modeMap: { 'Kilowatt-hours (kWh)': 'kWh', 'Joules (J)': 'J', 'Megajoules (MJ)': 'MJ', 'Watt-hours (Wh)': 'Wh' },
    units: [
      { key: 'kWh', label: 'Kilowatt-hours', sym: 'kWh', factor: 3600000 },
      { key: 'Wh', label: 'Watt-hours', sym: 'Wh', factor: 3600 },
      { key: 'J', label: 'Joules (J)', sym: 'J', factor: 1, digits: 4 },
      { key: 'kJ', label: 'Kilojoules (kJ)', sym: 'kJ', factor: 1000 },
      { key: 'MJ', label: 'Megajoules (MJ)', sym: 'MJ', factor: 1000000 },
      { key: 'kcal', label: 'Kilocalories', sym: 'kcal', factor: 4184 },
      { key: 'BTU', label: 'BTU (IT)', sym: 'BTU', factor: 1055.05585262 }
    ],
    aliases: { kwh: 'kWh', wh: 'Wh', j: 'J', kj: 'kJ', mj: 'MJ', kcal: 'kcal', btu: 'BTU' },
    testChecks: [
      { input: '1', expect: { J: 3600000, MJ: 3.6, Wh: 1000 } },
      { input: '3.6 MJ', expect: { kWh: 1 } }
    ]
  },
  {
    rank: 118, id: 'watts-to-hp', name: 'Watts to horsepower', category: 'Converters', icon: 'swap',
    description: 'Convert power between watts, kilowatts, mechanical horsepower (hp), metric PS, and BTU/h.',
    tags: 'watts kw horsepower hp ps metric power electrical motor converter',
    defaultUnit: 'W', nonNegative: false, sample: '1000 W',
    placeholder: 'Enter power (e.g., 1000 W, 150 hp, or 2.5 kW)…',
    emptyMsg: 'Enter a power value (e.g., 1000 W or 150 hp).',
    invalidMsg: 'Enter a valid power with optional unit: W, kW, MW, hp, PS, or BTU/h.',
    modes: ['Auto (W default)', 'Watts (W)', 'Kilowatts (kW)', 'Horsepower (hp)', 'Metric HP (PS)'],
    modeMap: { 'Watts (W)': 'W', 'Kilowatts (kW)': 'kW', 'Horsepower (hp)': 'hp', 'Metric HP (PS)': 'ps' },
    units: [
      { key: 'W', label: 'Watts (W)', sym: 'W', factor: 1, digits: 4 },
      { key: 'kW', label: 'Kilowatts (kW)', sym: 'kW', factor: 1000 },
      { key: 'MW', label: 'Megawatts (MW)', sym: 'MW', factor: 1000000 },
      { key: 'hp', label: 'Mechanical HP', sym: 'hp', factor: 745.6998715822702 },
      { key: 'ps', label: 'Metric HP (PS)', sym: 'PS', factor: 735.49875 },
      { key: 'btuh', label: 'BTU / hour', sym: 'BTU/h', factor: 1055.05585262 / 3600, digits: 4 }
    ],
    aliases: { w: 'W', watt: 'W', watts: 'W', kw: 'kW', mw: 'MW', hp: 'hp', bhp: 'hp', ps: 'ps', cv: 'ps', 'btu/h': 'btuh', btuh: 'btuh' },
    testChecks: [
      { input: '1 hp', expect: { W: 745.6998715822702 } },
      { input: '1 ps', expect: { W: 735.49875 } }
    ]
  },
  {
    rank: 119, id: 'torque-converter', name: 'Torque converter', category: 'Converters', icon: 'swap',
    description: 'Convert rotational torque between N·m, lb·ft, lb·in, kgf·m, and kgf·cm.',
    tags: 'torque nm lb-ft ft-lb lb-in kgf-m wrench automotive physics converter',
    defaultUnit: 'Nm', nonNegative: false, sample: '100 Nm',
    placeholder: 'Enter torque (e.g., 100 Nm, 75 lb-ft, or 120 lb-in)…',
    emptyMsg: 'Enter a torque value (e.g., 100 Nm or 75 lb-ft).',
    invalidMsg: 'Enter a valid torque with optional unit: Nm, lb-ft, lb-in, kgf-m, or kgf-cm.',
    modes: ['Auto (N·m default)', 'Newton-meters (N·m)', 'Pound-feet (lb·ft)', 'Pound-inches (lb·in)', 'kgf·m'],
    modeMap: { 'Newton-meters (N·m)': 'Nm', 'Pound-feet (lb·ft)': 'lbft', 'Pound-inches (lb·in)': 'lbin', 'kgf·m': 'kgfm' },
    units: [
      { key: 'Nm', label: 'Newton-meters', sym: 'N·m', factor: 1 },
      { key: 'lbft', label: 'Pound-feet', sym: 'lb·ft', factor: 1.3558179483314004 },
      { key: 'lbin', label: 'Pound-inches', sym: 'lb·in', factor: 0.1129848290276167 },
      { key: 'kgfm', label: 'Kilogram-force·m', sym: 'kgf·m', factor: 9.80665 },
      { key: 'kgfcm', label: 'Kilogram-force·cm', sym: 'kgf·cm', factor: 0.0980665, digits: 4 }
    ],
    aliases: { nm: 'Nm', 'n-m': 'Nm', 'n·m': 'Nm', lbft: 'lbft', 'lb-ft': 'lbft', 'ft-lb': 'lbft', ftlb: 'lbft', 'lb·ft': 'lbft', lbin: 'lbin', 'lb-in': 'lbin', 'in-lb': 'lbin', inlb: 'lbin', 'lb·in': 'lbin', kgfm: 'kgfm', 'kgf-m': 'kgfm', 'kgf·m': 'kgfm', kgfcm: 'kgfcm', 'kgf-cm': 'kgfcm' },
    testChecks: [
      { input: '1 lb-ft', expect: { lbin: 12, Nm: 1.3558179483314004 } },
      { input: '9.80665 Nm', expect: { kgfm: 1, kgfcm: 100 } }
    ]
  },
  {
    rank: 120, id: 'frequency-converter', name: 'Frequency converter', category: 'Converters', icon: 'swap',
    description: 'Convert frequency between Hz, kHz, MHz, GHz, RPM, and radians per second (rad/s).',
    tags: 'frequency hz khz mhz ghz rpm rad/s hertz angular signal converter',
    defaultUnit: 'Hz', sample: '60 Hz',
    placeholder: 'Enter frequency (e.g., 60 Hz, 2.4 GHz, or 3600 rpm)…',
    emptyMsg: 'Enter a frequency (e.g., 60 Hz, 2.4 GHz, or 3600 rpm).',
    invalidMsg: 'Enter a valid frequency with optional unit: Hz, kHz, MHz, GHz, rpm, or rad/s.',
    modes: ['Auto (Hz default)', 'Hertz (Hz)', 'Kilohertz (kHz)', 'Megahertz (MHz)', 'Gigahertz (GHz)', 'RPM'],
    modeMap: { 'Hertz (Hz)': 'Hz', 'Kilohertz (kHz)': 'kHz', 'Megahertz (MHz)': 'MHz', 'Gigahertz (GHz)': 'GHz', RPM: 'rpm' },
    units: [
      { key: 'Hz', label: 'Hertz (Hz)', sym: 'Hz', factor: 1 },
      { key: 'kHz', label: 'Kilohertz (kHz)', sym: 'kHz', factor: 1e3 },
      { key: 'MHz', label: 'Megahertz (MHz)', sym: 'MHz', factor: 1e6 },
      { key: 'GHz', label: 'Gigahertz (GHz)', sym: 'GHz', factor: 1e9 },
      { key: 'rpm', label: 'Revolutions/min', sym: 'RPM', factor: 1 / 60, digits: 4 },
      { key: 'rads', label: 'Radians/second', sym: 'rad/s', factor: 1 / (2 * Math.PI) }
    ],
    aliases: { hz: 'Hz', khz: 'kHz', mhz: 'MHz', ghz: 'GHz', rpm: 'rpm', 'rad/s': 'rads', rads: 'rads' },
    testChecks: [
      { input: '60 Hz', expect: { rpm: 3600, rads: 120 * Math.PI } },
      { input: '2.4 GHz', expect: { MHz: 2400, kHz: 2400000 } }
    ]
  },
  {
    rank: 127, id: 'bitrate-converter', name: 'Bitrate converter', category: 'Converters', icon: 'swap',
    description: 'Convert network and media bitrates between bps, kbps, Mbps, Gbps, KB/s, MB/s, and MiB/s.',
    tags: 'bitrate bandwidth bps kbps mbps gbps mb/s mib/s network video converter',
    defaultUnit: 'Mbps', sample: '100 Mbps',
    placeholder: 'Enter bitrate (e.g., 100 Mbps, 1 Gbps, or 12.5 MB/s)…',
    emptyMsg: 'Enter a bitrate (e.g., 100 Mbps or 12.5 MB/s).',
    invalidMsg: 'Enter a valid bitrate with optional unit: bps, kbps, Mbps, Gbps, B/s, KB/s, MB/s, or MiB/s.',
    modes: ['Auto (Mbps default)', 'Mbps', 'Gbps', 'kbps', 'MB/s', 'MiB/s'],
    modeMap: { Mbps: 'Mbps', Gbps: 'Gbps', kbps: 'kbps', 'MB/s': 'MBps', 'MiB/s': 'MiBps' },
    units: [
      { key: 'bps', label: 'Bits/second', sym: 'bps', factor: 1, digits: 2 },
      { key: 'kbps', label: 'Kilobits/sec', sym: 'kbps', factor: 1e3, digits: 4 },
      { key: 'Mbps', label: 'Megabits/sec', sym: 'Mbps', factor: 1e6 },
      { key: 'Gbps', label: 'Gigabits/sec', sym: 'Gbps', factor: 1e9 },
      { key: 'Bps', label: 'Bytes/sec', sym: 'B/s', factor: 8, digits: 4 },
      { key: 'KBps', label: 'Kilobytes/sec', sym: 'KB/s', factor: 8e3, digits: 4 },
      { key: 'MBps', label: 'Megabytes/sec', sym: 'MB/s', factor: 8e6 },
      { key: 'MiBps', label: 'Mebibytes/sec', sym: 'MiB/s', factor: 8 * 1048576 }
    ],
    aliases: { bps: 'bps', kbps: 'kbps', mbps: 'Mbps', gbps: 'Gbps', 'b/s': 'Bps', 'kb/s': 'KBps', 'mb/s': 'MBps', 'mib/s': 'MiBps', 'B/s': 'Bps', 'KB/s': 'KBps', 'MB/s': 'MBps', 'MiB/s': 'MiBps' },
    testChecks: [
      { input: '100 Mbps', expect: { MBps: 12.5, Gbps: 0.1, kbps: 100000 } },
      { input: '1 MB/s', expect: { Mbps: 8, KBps: 1000 } }
    ]
  },
  {
    rank: 128, id: 'illuminance-converter', name: 'Illuminance converter', category: 'Converters', icon: 'swap',
    description: 'Convert light illuminance between lux (lx), foot-candles (fc), phot (ph), and nox (nx).',
    tags: 'illuminance lux lx foot-candle fc phot nox lighting photography converter',
    defaultUnit: 'lx', sample: '500 lx',
    placeholder: 'Enter illuminance (e.g., 500 lx, 50 fc, or 1 phot)…',
    emptyMsg: 'Enter an illuminance value (e.g., 500 lx or 50 fc).',
    invalidMsg: 'Enter a valid illuminance with optional unit: lx, fc, phot, or nox.',
    modes: ['Auto (lux default)', 'Lux (lx)', 'Foot-candles (fc)', 'Phot (ph)'],
    modeMap: { 'Lux (lx)': 'lx', 'Foot-candles (fc)': 'fc', 'Phot (ph)': 'phot' },
    units: [
      { key: 'lx', label: 'Lux (lm/m²)', sym: 'lx', factor: 1, digits: 4 },
      { key: 'fc', label: 'Foot-candles', sym: 'fc', factor: 1 / (0.3048 * 0.3048) },
      { key: 'phot', label: 'Phot (lm/cm²)', sym: 'ph', factor: 10000 },
      { key: 'nox', label: 'Nox (mlx)', sym: 'nx', factor: 0.001, digits: 4 }
    ],
    aliases: { lx: 'lx', lux: 'lx', fc: 'fc', 'ft-c': 'fc', footcandle: 'fc', footcandles: 'fc', ph: 'phot', phot: 'phot', nx: 'nox', nox: 'nox' },
    testChecks: [
      { input: '1 fc', expect: { lx: 1 / (0.3048 * 0.3048) } },
      { input: '1 phot', expect: { lx: 10000 } }
    ]
  },
  {
    rank: 129, id: 'density-converter', name: 'Density converter', category: 'Converters', icon: 'swap',
    description: 'Convert material density between kg/m³, g/cm³, kg/L, lb/ft³, lb/in³, and lb/gal.',
    tags: 'density kg/m3 g/cm3 lb/ft3 lb/in3 specific gravity materials converter',
    defaultUnit: 'kgm3', sample: '1000 kg/m3',
    placeholder: 'Enter density (e.g., 1000 kg/m3, 1 g/cm3, or 62.4 lb/ft3)…',
    emptyMsg: 'Enter a density (e.g., 1000 kg/m3 or 1 g/cm3).',
    invalidMsg: 'Enter a valid density with optional unit: kg/m3, g/cm3, kg/L, lb/ft3, lb/in3, or lb/gal.',
    modes: ['Auto (kg/m³ default)', 'kg/m³', 'g/cm³ (g/mL)', 'lb/ft³', 'lb/in³'],
    modeMap: { 'kg/m³': 'kgm3', 'g/cm³ (g/mL)': 'gcm3', 'lb/ft³': 'lbft3', 'lb/in³': 'lbin3' },
    units: [
      { key: 'kgm3', label: 'kg / m³', sym: 'kg/m³', factor: 1, digits: 4 },
      { key: 'gcm3', label: 'g / cm³ (g/mL)', sym: 'g/cm³', factor: 1000 },
      { key: 'kgL', label: 'kg / L', sym: 'kg/L', factor: 1000 },
      { key: 'lbft3', label: 'lb / ft³', sym: 'lb/ft³', factor: 0.45359237 / (0.3048 ** 3) },
      { key: 'lbin3', label: 'lb / in³', sym: 'lb/in³', factor: 0.45359237 / (0.0254 ** 3) },
      { key: 'lbgal', label: 'lb / US gal', sym: 'lb/gal', factor: 0.45359237 / 0.003785411784 }
    ],
    aliases: { 'kg/m3': 'kgm3', 'kg/m³': 'kgm3', 'g/cm3': 'gcm3', 'g/cm³': 'gcm3', 'g/ml': 'gcm3', 'kg/l': 'kgL', 'lb/ft3': 'lbft3', 'lb/ft³': 'lbft3', 'lb/in3': 'lbin3', 'lb/in³': 'lbin3', 'lb/gal': 'lbgal' },
    testChecks: [
      { input: '1 g/cm3', expect: { kgm3: 1000, kgL: 1, lbft3: 1000 / (0.45359237 / (0.3048 ** 3)) } },
      { input: '1000 kg/m3', expect: { gcm3: 1 } }
    ]
  },
  {
    rank: 130, id: 'flow-rate', name: 'Flow rate converter', category: 'Converters', icon: 'swap',
    description: 'Convert volumetric flow rate between L/min, L/s, m³/h, m³/s, US GPM, and CFM.',
    tags: 'flow rate l/min l/s m3/h gpm cfm hydraulic fluid volume converter',
    defaultUnit: 'lpm', sample: '10 L/min',
    placeholder: 'Enter flow rate (e.g., 10 L/min, 5 gpm, or 20 cfm)…',
    emptyMsg: 'Enter a flow rate (e.g., 10 L/min or 5 gpm).',
    invalidMsg: 'Enter a valid flow rate with optional unit: L/min, L/s, m3/h, m3/s, gpm, or cfm.',
    modes: ['Auto (L/min default)', 'L/min', 'L/s', 'm³/h', 'US GPM', 'CFM'],
    modeMap: { 'L/min': 'lpm', 'L/s': 'lps', 'm³/h': 'm3h', 'US GPM': 'gpm', CFM: 'cfm' },
    units: [
      { key: 'lpm', label: 'Liters/minute', sym: 'L/min', factor: 1 / 60 },
      { key: 'lps', label: 'Liters/second', sym: 'L/s', factor: 1 },
      { key: 'm3h', label: 'Cubic meters/hr', sym: 'm³/h', factor: 1000 / 3600 },
      { key: 'm3s', label: 'Cubic meters/sec', sym: 'm³/s', factor: 1000 },
      { key: 'gpm', label: 'US gallons/min', sym: 'GPM', factor: 3.785411784 / 60 },
      { key: 'cfm', label: 'Cubic feet/min', sym: 'CFM', factor: 28.316846592 / 60 }
    ],
    aliases: { 'l/min': 'lpm', lpm: 'lpm', 'l/s': 'lps', lps: 'lps', 'm3/h': 'm3h', 'm³/h': 'm3h', 'm3/s': 'm3s', 'm³/s': 'm3s', gpm: 'gpm', 'gal/min': 'gpm', cfm: 'cfm', 'ft3/min': 'cfm' },
    testChecks: [
      { input: '60 L/min', expect: { lps: 1, m3h: 3.6 } },
      { input: '1 gpm', expect: { lpm: 3.785411784 } }
    ]
  }
];

/* ============================================================================
 * SPECIALIZED TOOLS (7 Converters + 30 Calculators = 37 custom-logic specs)
 * ========================================================================== */
const SPECIAL_TOOLS = [
  // --- 104: fahrenheit-to-celsius ---
  {
    rank: 104, id: 'fahrenheit-to-celsius', name: 'Fahrenheit to Celsius', category: 'Converters', icon: 'swap',
    description: 'Convert Fahrenheit temperatures to Celsius and Kelvin with strict absolute-zero validation.',
    tags: 'fahrenheit celsius kelvin temperature f to c absolute zero converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const ABS_C = -273.15;
  const ABS_F = -459.67;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const rc = n => cz(Number(n.toPrecision(12)));
  const fmt = n => String(cz(Number(cz(n).toFixed(4))));

  function convert(input, mode = 'Auto (°F default)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter a temperature (e.g., 77 F, 25 C, or 300 K).');
    const m = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?)\\s*(?:°\\s*)?([a-zA-Z]*)$/.exec(t.replace(/,/g, ''));
    if (!m) throw new Error('Enter a valid temperature with optional unit: F, C, or K.');
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    const map = Object.assign(Object.create(null), { f: 'F', fahrenheit: 'F', c: 'C', celsius: 'C', k: 'K', kelvin: 'K' });
    const suf = m[2].toLowerCase();
    let u;
    if (suf) { u = map[suf]; if (!u) throw new Error('Unknown temperature unit "' + m[2] + '". Use F, C, or K.'); }
    else if (mode === 'Celsius (°C)') u = 'C';
    else if (mode === 'Kelvin (K)') u = 'K';
    else u = 'F';

    if (u === 'F' && val < ABS_F) throw new Error('Temperature cannot be below absolute zero (-459.67 °F).');
    if (u === 'C' && val < ABS_C) throw new Error('Temperature cannot be below absolute zero (-273.15 °C).');
    if (u === 'K' && val < 0) throw new Error('Temperature cannot be below absolute zero (0 K).');

    let f, c, k;
    if (u === 'F') { f = val; c = val === ABS_F ? ABS_C : (val - 32) * 5 / 9; k = val === ABS_F ? 0 : c + 273.15; }
    else if (u === 'C') { c = val; f = val === ABS_C ? ABS_F : val * 9 / 5 + 32; k = val === ABS_C ? 0 : val + 273.15; }
    else { k = val; c = val === 0 ? ABS_C : val - 273.15; f = val === 0 ? ABS_F : c * 9 / 5 + 32; }
    if (!Number.isFinite(c) || !Number.isFinite(f) || !Number.isFinite(k)) throw new Error('Value is too large.');
    return { fromUnit: u, fahrenheit: rc(f), celsius: rc(c), kelvin: rc(k) };
  }

  function format(input, mode = 'Auto (°F default)') {
    const r = convert(input, mode);
    return [
      'Fahrenheit (°F)  : ' + fmt(r.fahrenheit) + ' °F',
      'Celsius (°C)     : ' + fmt(r.celsius) + ' °C',
      'Kelvin (K)       : ' + fmt(r.kelvin) + ' K'
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: {
      sample: '77',
      modes: ['Auto (°F default)', 'Fahrenheit (°F)', 'Celsius (°C)', 'Kelvin (K)'],
      code: true,
      placeholder: 'Enter temperature (e.g., 77, 98.6 F, -40 C, or 300 K)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('fahrenheit-to-celsius converts accurately and checks absolute zero', () => {
  assert.equal(convert('32').celsius, 0);
  assert.equal(convert('212 F').celsius, 100);
  assert.equal(convert('-40').celsius, -40);
  assert.equal(convert('-459.67').kelvin, 0);
  assert.equal(convert('-459.67').celsius, -273.15);
  assert.equal(Object.is(convert('-0 C').celsius, 0), true);
  assert.match(format('77'), /Celsius \(°C\)\s+: 25 °C/);
  assert.throws(() => convert('-459.68'), /below absolute zero/);
  assert.throws(() => convert('-274 C'), /below absolute zero/);
  assert.throws(() => convert('-1 K'), /below absolute zero/);
  assert.throws(() => convert('<b>sample</b>'), /valid temperature/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 121: fuel-economy ---
  {
    rank: 121, id: 'fuel-economy', name: 'Fuel economy converter', category: 'Converters', icon: 'swap',
    description: 'Convert vehicle fuel economy between US MPG, UK MPG, L/100km, and km/L accurately.',
    tags: 'fuel economy mpg us uk l/100km km/l gas mileage car consumption converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const KM_PER_MI = 1.609344;
  const L_US_GAL = 3.785411784;
  const L_UK_GAL = 4.54609;
  const US_FACTOR = (100 * L_US_GAL) / KM_PER_MI; // ~235.214583333
  const UK_FACTOR = (100 * L_UK_GAL) / KM_PER_MI; // ~282.480936332
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = (n, d = 4) => String(cz(Number(cz(n).toFixed(d))));

  function convert(input, mode = 'Auto (US MPG default)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter fuel economy (e.g., 30 mpg, 7.5 L/100km, or 15 km/L).');
    const clean = t.toLowerCase().replace(/,/g, '').replace(/\\s+/g, ' ');
    const m = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?)\\s*([a-z0-9/ ]*)$/.exec(clean);
    if (!m) throw new Error('Enter a valid number with optional unit: mpg, uk mpg, L/100km, or km/L.');
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    if (val <= 0) throw new Error('Fuel economy must be greater than 0.');

    const aliases = Object.assign(Object.create(null), {
      mpg: 'usMpg', 'us mpg': 'usMpg', usmpg: 'usMpg',
      'uk mpg': 'ukMpg', ukmpg: 'ukMpg', 'imp mpg': 'ukMpg',
      'l/100km': 'l100km', l100km: 'l100km', 'l/100': 'l100km',
      'km/l': 'kmL', kml: 'kmL', kmpl: 'kmL'
    });
    const modeMap = Object.assign(Object.create(null), {
      'US MPG': 'usMpg', 'UK Imperial MPG': 'ukMpg', 'L/100km': 'l100km', 'km/L': 'kmL'
    });
    const suf = m[2].trim();
    let unit;
    if (suf) { unit = aliases[suf]; if (!unit) throw new Error('Unknown fuel economy unit "' + suf + '".'); }
    else unit = modeMap[mode] || 'usMpg';

    let kmL;
    if (unit === 'usMpg') kmL = val * (KM_PER_MI / L_US_GAL);
    else if (unit === 'ukMpg') kmL = val * (KM_PER_MI / L_UK_GAL);
    else if (unit === 'l100km') kmL = 100 / val;
    else kmL = val;

    const l100km = 100 / kmL;
    const usMpg = US_FACTOR / l100km;
    const ukMpg = UK_FACTOR / l100km;
    if (!Number.isFinite(kmL) || !Number.isFinite(l100km) || !Number.isFinite(usMpg)) {
      throw new Error('Value is out of representable range.');
    }
    return { fromUnit: unit, usMpg: cz(usMpg), ukMpg: cz(ukMpg), l100km: cz(l100km), kmL: cz(kmL) };
  }

  function format(input, mode = 'Auto (US MPG default)') {
    const r = convert(input, mode);
    return [
      'US MPG            : ' + fmt(r.usMpg, 4) + ' mpg (US)',
      'UK Imperial MPG   : ' + fmt(r.ukMpg, 4) + ' mpg (UK)',
      'Liters / 100 km   : ' + fmt(r.l100km, 4) + ' L/100km',
      'Kilometers / L    : ' + fmt(r.kmL, 4) + ' km/L'
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, US_FACTOR, UK_FACTOR, convert, format,
    panelConfig: {
      sample: '30 mpg',
      modes: ['Auto (US MPG default)', 'US MPG', 'UK Imperial MPG', 'L/100km', 'km/L'],
      code: true,
      placeholder: 'Enter fuel economy (e.g., 30 mpg, 7.5 L/100km, 40 uk mpg, or 15 km/L)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, US_FACTOR, UK_FACTOR, MAX_INPUT_BYTES } = require('./core.js');

test('fuel-economy converts US MPG, UK MPG, L/100km, and km/L accurately', () => {
  const r = convert('30 mpg');
  assert.ok(Math.abs(r.l100km - US_FACTOR / 30) < 1e-9);
  assert.ok(Math.abs(r.ukMpg - 30 * (UK_FACTOR / US_FACTOR)) < 1e-9);
  assert.ok(Math.abs(r.kmL - 100 / r.l100km) < 1e-9);

  const rt = convert(r.l100km + ' L/100km');
  assert.ok(Math.abs(rt.usMpg - 30) < 1e-9);

  const kmL = convert('20 km/L');
  assert.equal(kmL.l100km, 5);
  assert.match(format('30 mpg'), /Liters \/ 100 km\s+: 7\.8405 L\/100km/);
});

test('fuel-economy rejects zero, negative, invalid, HTML, and oversized inputs', () => {
  assert.throws(() => convert('0'), /greater than 0/);
  assert.throws(() => convert('-10 mpg'), /greater than 0/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 122: shoe-size ---
  {
    rank: 122, id: 'shoe-size', name: 'Shoe size converter', category: 'Converters', icon: 'swap',
    description: 'Convert adult shoe sizes between US Men, US Women, UK, EU, and foot length (cm / inches).',
    tags: 'shoe size us uk eu cm inches footwear brannock mondopoint converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const half = n => cz(Math.round(n * 2) / 2);

  function convert(input, mode = 'US Men') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter a shoe size (e.g., 10, 42 EU, 8.5 UK, or 27 cm).');
    const s = t.toLowerCase().replace(/\\s+/g, ' ');
    const m = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+))\\s*([a-z ]*)$/.exec(s);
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
    ].join('\\n');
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
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('shoe-size converts US Men, US Women, UK, EU, and cm accurately', () => {
  const r = convert('9');
  assert.equal(r.usMen, 9);
  assert.equal(r.usWomen, 10.5);
  assert.equal(r.uk, 8);
  assert.equal(r.eu, 42);
  assert.equal(r.cm, 26.2);

  assert.equal(convert('42 EU').usMen, 9);
  assert.equal(convert('25.4 cm').usMen, 8);
  assert.match(format('10'), /EU\s+: 43/);
  assert.throws(() => convert('0'), /positive number/);
  assert.throws(() => convert('99 EU'), /out of standard range/);
  assert.throws(() => convert('<b>sample</b>'), /valid shoe size/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 123: ring-size ---
  {
    rank: 123, id: 'ring-size', name: 'Ring size converter', category: 'Converters', icon: 'swap',
    description: 'Convert ring sizes across US/Canada, UK/AU letters, EU/ISO circumference (mm), and inside diameter.',
    tags: 'ring size us uk eu iso mm diameter circumference jewelry converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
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

    const ukMatch = /^([a-zA-Z])(?:\\s*(?:\\+\\s*(\\d+)|1\\/2|\\.5))?(?:\\s*uk)?$/i.exec(t);
    let d;
    if (ukMatch && (mode === 'UK / AU Letter' || /uk$/i.test(t) || /^[a-zA-Z]$/.test(t))) {
      let idx = UK_LETTERS.indexOf(ukMatch[1].toUpperCase());
      if (ukMatch[2]) idx = 25 + Number(ukMatch[2]);
      else if (/1\\/2|\\.5/.test(t)) idx += 0.5;
      const circ = 37.8 + idx * 1.25;
      d = circ / Math.PI;
    } else {
      const m = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+))\\s*([a-zA-Z ]*)$/.exec(t);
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
    ].join('\\n');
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
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('ring-size converts US, UK, EU/ISO, and diameter mm accurately', () => {
  const r = convert('7');
  assert.equal(r.us, 7);
  assert.equal(r.uk, 'N');
  assert.ok(Math.abs(r.diameterMm - 17.32) < 0.05);
  assert.ok(Math.abs(r.eu - 54.4) < 0.2);

  assert.equal(convert('N UK').uk, 'N');
  assert.equal(convert('17.32 mm').us, 7);
  assert.match(format('7'), /UK \/ AU\s+: N/);
  assert.throws(() => convert('0'), /positive/);
  assert.throws(() => convert('50 mm'), /out of standard range/);
  assert.throws(() => convert('<b>sample</b>'), /valid ring size/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 124: paper-size ---
  {
    rank: 124, id: 'paper-size', name: 'Paper size converter', category: 'Converters', icon: 'swap',
    description: 'Look up ISO A0–A7, Letter, Legal, and Tabloid dimensions in mm, inches, and pixels at 72/150/300 DPI.',
    tags: 'paper size a4 a3 a5 letter legal tabloid mm inches 300 dpi print converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const SIZES = Object.assign(Object.create(null), {
    a0: ['A0', 841, 1189], a1: ['A1', 594, 841], a2: ['A2', 420, 594], a3: ['A3', 297, 420],
    a4: ['A4', 210, 297], a5: ['A5', 148, 210], a6: ['A6', 105, 148], a7: ['A7', 74, 105],
    b4: ['ISO B4', 250, 353], b5: ['ISO B5', 176, 250],
    letter: ['US Letter', 215.9, 279.4], 'us letter': ['US Letter', 215.9, 279.4],
    legal: ['US Legal', 215.9, 355.6], 'us legal': ['US Legal', 215.9, 355.6],
    tabloid: ['Tabloid / Ledger', 279.4, 431.8], ledger: ['Tabloid / Ledger', 279.4, 431.8]
  });

  function convert(input, mode = 'Portrait') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter a paper size (A0–A7, Letter, Legal, Tabloid) or custom WxH mm/in.');
    const key = t.toLowerCase().replace(/\\s+/g, ' ');
    let name, wMm, hMm;
    if (SIZES[key]) {
      [name, wMm, hMm] = SIZES[key];
    } else {
      const m = /^(\\d+(?:\\.\\d+)?)\\s*[x×]\\s*(\\d+(?:\\.\\d+)?)\\s*(mm|cm|in)?$/i.exec(key);
      if (!m) throw new Error('Unknown paper size "' + t + '". Try A0–A7, Letter, Legal, Tabloid, or 210x297mm.');
      const u = (m[3] || 'mm').toLowerCase();
      const mult = u === 'in' ? 25.4 : u === 'cm' ? 10 : 1;
      wMm = Number(m[1]) * mult;
      hMm = Number(m[2]) * mult;
      if (wMm <= 0 || hMm <= 0 || !Number.isFinite(wMm) || !Number.isFinite(hMm)) {
        throw new Error('Dimensions must be positive finite numbers.');
      }
      name = 'Custom';
    }
    if (mode === 'Landscape' && hMm > wMm) [wMm, hMm] = [hMm, wMm];
    const wIn = wMm / 25.4;
    const hIn = hMm / 25.4;
    const px = dpi => [Math.round(wIn * dpi), Math.round(hIn * dpi)];
    return {
      name,
      orientation: wMm > hMm ? 'Landscape' : 'Portrait',
      mm: [Number(wMm.toFixed(1)), Number(hMm.toFixed(1))],
      inches: [Number(wIn.toFixed(2)), Number(hIn.toFixed(2))],
      px72: px(72), px150: px(150), px300: px(300)
    };
  }

  function format(input, mode = 'Portrait') {
    const r = convert(input, mode);
    return [
      'Paper size       : ' + r.name + ' (' + r.orientation + ')',
      'Millimeters      : ' + r.mm[0] + ' × ' + r.mm[1] + ' mm',
      'Inches           : ' + r.inches[0] + ' × ' + r.inches[1] + ' in',
      'Pixels @ 72 DPI  : ' + r.px72[0] + ' × ' + r.px72[1] + ' px',
      'Pixels @ 150 DPI : ' + r.px150[0] + ' × ' + r.px150[1] + ' px',
      'Pixels @ 300 DPI : ' + r.px300[0] + ' × ' + r.px300[1] + ' px'
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, SIZES, convert, format,
    panelConfig: {
      sample: 'A4',
      modes: ['Portrait', 'Landscape'],
      code: true,
      placeholder: 'Enter A0–A7, Letter, Legal, Tabloid, or custom (e.g., 8.5x11in)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('paper-size returns exact mm, inches, and 300 DPI pixel sizes', () => {
  const a4 = convert('A4');
  assert.deepEqual(a4.mm, [210, 297]);
  assert.deepEqual(a4.px300, [2480, 3508]);

  const letter = convert('Letter');
  assert.deepEqual(letter.inches, [8.5, 11]);
  assert.deepEqual(letter.px300, [2550, 3300]);

  const land = convert('A4', 'Landscape');
  assert.deepEqual(land.mm, [297, 210]);
  assert.match(format('A4'), /2480 × 3508 px/);
  assert.throws(() => convert('A99'), /Unknown paper size/);
  assert.throws(() => convert('<b>sample</b>'), /Unknown paper size/);
  assert.throws(() => convert('A'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 125: dpi-ppi ---
  {
    rank: 125, id: 'dpi-ppi', name: 'DPI / PPI calculator', category: 'Converters', icon: 'swap',
    description: 'Calculate display PPI, dot pitch, megapixels, or print dimensions in inches and mm from pixel size.',
    tags: 'dpi ppi pixels per inch screen density dot pitch print resolution converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function gcd(a, b) {
    a = Math.round(Math.abs(a)); b = Math.round(Math.abs(b));
    while (b) { const t = b; b = a % b; a = t; }
    return a || 1;
  }

  function convert(input, mode = 'Screen PPI (WxH, diagonal")') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "1920x1080, 24" (screen PPI) or "2480x3508 @ 300" (print size).');

    const isPrint = mode === 'Print Size (WxH @ DPI)' || t.includes('@');
    const m = /^(\\d+(?:\\.\\d+)?)\\s*[x×,]\\s*(\\d+(?:\\.\\d+)?)\\s*[,@]\\s*(\\d+(?:\\.\\d+)?)\\s*(?:in|"|dpi|ppi)?$/i.exec(t);
    if (!m) throw new Error('Use "width x height, diagonal" (1920x1080, 24) or "width x height @ dpi" (2480x3508 @ 300).');
    const w = Number(m[1]), h = Number(m[2]), third = Number(m[3]);
    if (!Number.isFinite(w) || !Number.isFinite(h) || !Number.isFinite(third) || w <= 0 || h <= 0 || third <= 0) {
      throw new Error('All dimensions and diagonal/DPI values must be greater than 0.');
    }
    const g = gcd(w, h);
    const mp = cz(Number(((w * h) / 1e6).toFixed(2)));
    if (isPrint) {
      const dpi = third;
      const wIn = cz(w / dpi), hIn = cz(h / dpi);
      return {
        kind: 'print', widthPx: w, heightPx: h, dpi, megapixels: mp,
        aspect: (w / g) + ':' + (h / g),
        widthIn: cz(Number(wIn.toFixed(2))), heightIn: cz(Number(hIn.toFixed(2))),
        widthMm: cz(Number((wIn * 25.4).toFixed(1))), heightMm: cz(Number((hIn * 25.4).toFixed(1)))
      };
    }
    const diagIn = third;
    const diagPx = Math.hypot(w, h);
    const ppi = cz(diagPx / diagIn);
    const dotPitchMm = cz(25.4 / ppi);
    return {
      kind: 'screen', widthPx: w, heightPx: h, diagonalIn: diagIn,
      ppi: cz(Number(ppi.toFixed(2))),
      dotPitchMm: cz(Number(dotPitchMm.toFixed(4))),
      megapixels: mp,
      aspect: (w / g) + ':' + (h / g)
    };
  }

  function format(input, mode = 'Screen PPI (WxH, diagonal")') {
    const r = convert(input, mode);
    if (r.kind === 'print') {
      return [
        'Pixel size       : ' + r.widthPx + ' × ' + r.heightPx + ' px (' + r.megapixels + ' MP)',
        'Print DPI        : ' + r.dpi + ' DPI',
        'Print size (in)  : ' + r.widthIn + ' × ' + r.heightIn + ' in',
        'Print size (mm)  : ' + r.widthMm + ' × ' + r.heightMm + ' mm',
        'Aspect ratio     : ' + r.aspect
      ].join('\\n');
    }
    return [
      'Resolution       : ' + r.widthPx + ' × ' + r.heightPx + ' px (' + r.megapixels + ' MP)',
      'Diagonal         : ' + r.diagonalIn + ' in',
      'Pixel density    : ' + r.ppi + ' PPI',
      'Dot pitch        : ' + r.dotPitchMm + ' mm',
      'Aspect ratio     : ' + r.aspect
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: {
      sample: '1920x1080, 24',
      modes: ['Screen PPI (WxH, diagonal")', 'Print Size (WxH @ DPI)'],
      code: true,
      placeholder: '1920x1080, 24 (screen) or 2480x3508 @ 300 (print)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('dpi-ppi calculates screen PPI and print dimensions accurately', () => {
  const s = convert('1920x1080, 24');
  assert.equal(s.ppi, 91.79);
  assert.equal(s.aspect, '16:9');
  assert.equal(s.megapixels, 2.07);

  const p = convert('3000x2400 @ 300');
  assert.equal(p.widthIn, 10);
  assert.equal(p.heightIn, 8);
  assert.equal(p.widthMm, 254);

  assert.match(format('1920x1080, 24'), /91\.79 PPI/);
  assert.throws(() => convert('1920x1080, 0'), /greater than 0/);
  assert.throws(() => convert('<b>sample</b>'), /width x height/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 126: bandwidth-transfer ---
  {
    rank: 126, id: 'bandwidth-transfer', name: 'Transfer time calculator', category: 'Converters', icon: 'swap',
    description: 'Estimate file download or upload duration from file size (SI/IEC) and network bandwidth.',
    tags: 'bandwidth transfer time download upload speed mbps gb gib network converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const SIZE_F = Object.assign(Object.create(null), {
    b: 1, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12,
    kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3, tib: 1024 ** 4
  });
  const SPD_F = Object.assign(Object.create(null), {
    bps: 1, kbps: 1e3, mbps: 1e6, gbps: 1e9, 'b/s': 8, 'kb/s': 8e3, 'mb/s': 8e6, 'mib/s': 8 * 1048576
  });

  function fmtDur(sec) {
    if (sec < 1) return (sec * 1000).toFixed(1) + ' ms';
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const parts = [];
    if (d) parts.push(d + 'd');
    if (h) parts.push(h + 'h');
    if (m) parts.push(m + 'm');
    parts.push(Number(s.toFixed(2)) + 's');
    return parts.join(' ');
  }

  function convert(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "size, speed" (e.g., 10 GB, 100 Mbps).');
    const parts = t.split(/[,;@\\n]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter exactly two values: "file size, speed" (e.g., 10 GB, 100 Mbps).');

    const sm = /^(\\d+(?:\\.\\d+)?)\\s*([a-zA-Z]*)$/.exec(parts[0].replace(/,/g, ''));
    const bm = /^(\\d+(?:\\.\\d+)?)\\s*([a-zA-Z/]*)$/.exec(parts[1].replace(/,/g, ''));
    if (!sm || !bm) throw new Error('Use valid size and speed units (e.g., 10 GB, 100 Mbps).');

    const sVal = Number(sm[1]), bVal = Number(bm[1]);
    if (!Number.isFinite(sVal) || !Number.isFinite(bVal) || sVal < 0 || bVal <= 0) {
      throw new Error('File size must be >= 0 and speed must be > 0.');
    }
    const sUnit = (sm[2] || 'GB').toLowerCase();
    const bUnit = (bm[2] || 'Mbps').toLowerCase();
    if (!SIZE_F[sUnit]) throw new Error('Unknown size unit "' + sm[2] + '". Use B, KB/KiB, MB/MiB, GB/GiB, TB/TiB.');
    if (!SPD_F[bUnit]) throw new Error('Unknown speed unit "' + bm[2] + '". Use bps, kbps, Mbps, Gbps, MB/s.');

    const bytes = sVal * SIZE_F[sUnit];
    const bps = bVal * SPD_F[bUnit];
    const seconds = bytes === 0 ? 0 : (bytes * 8) / bps;
    const realisticSeconds = seconds / 0.9;
    return {
      bytes, bps,
      mbPerSec: Number((bps / 8e6).toFixed(4)),
      seconds: Number(seconds.toFixed(4)),
      duration: fmtDur(seconds),
      realisticDuration: fmtDur(realisticSeconds)
    };
  }

  function format(input) {
    const r = convert(input);
    return [
      'Throughput       : ' + r.mbPerSec + ' MB/s',
      'Ideal time       : ' + r.duration + ' (' + r.seconds + ' s)',
      'Realistic (90%)  : ' + r.realisticDuration
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: {
      sample: '10 GB, 100 Mbps',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "file size, speed" (e.g., 10 GB, 100 Mbps or 2 GiB, 50 Mbps)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('bandwidth-transfer computes transfer time accurately', () => {
  const r = convert('10 GB, 100 Mbps');
  assert.equal(r.seconds, 800);
  assert.equal(r.mbPerSec, 12.5);
  assert.equal(r.duration, '13m 20s');
  assert.match(format('10 GB, 100 Mbps'), /13m 20s/);
  assert.throws(() => convert('10 GB, 0 Mbps'), /must be > 0/);
  assert.throws(() => convert('<b>sample</b>'), /exactly two values/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 131: mortgage ---
  {
    rank: 131, id: 'mortgage', name: 'Mortgage calculator', category: 'Calculators', icon: 'tag',
    description: 'Calculate monthly mortgage payment, total interest, and total cost from loan amount, APR, and term.',
    tags: 'mortgage home loan monthly payment apr amortization interest finance calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "loan, rate%, years" (e.g., 350000, 6.5%, 30).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 3 || parts.length > 4) throw new Error('Enter "loan, annualRate%, years" (optional 4th: downPayment).');

    const nums = parts.map(p => {
      const s = p.replace(/^[a-zA-Z ]*[:=]\\s*/, '').replace(/^[$€£¥]/, '').replace(/(?:%|years?|yrs?|y)$/i, '').replace(/,/g, '').trim();
      if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) throw new Error('Invalid numeric value: "' + p + '".');
      return Number(s);
    });
    const [price, apr, years, down = 0] = nums;
    if (price <= 0 || down < 0 || down >= price) throw new Error('Loan amount must be > 0 and down payment < price.');
    if (apr < 0 || apr > 100) throw new Error('Annual interest rate must be between 0% and 100%.');
    if (years <= 0 || years > 100) throw new Error('Loan term must be between 0 and 100 years.');

    const principal = cz(price - down);
    const n = Math.round(years * 12);
    const r = apr / 100 / 12;
    const monthly = r === 0 ? principal / n : principal * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPaid = monthly * n;
    const totalInterest = totalPaid - principal;
    return {
      principal: cz(principal), apr: cz(apr), years, months: n,
      monthlyPayment: cz(Number(monthly.toFixed(2))),
      totalPaid: cz(Number(totalPaid.toFixed(2))),
      totalInterest: cz(Number(totalInterest.toFixed(2)))
    };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Loan principal   : ' + fm(r.principal),
      'Interest rate    : ' + r.apr + '% APR',
      'Term             : ' + r.years + ' years (' + r.months + ' payments)',
      'Monthly P&I      : ' + fm(r.monthlyPayment),
      'Total interest   : ' + fm(r.totalInterest),
      'Total paid       : ' + fm(r.totalPaid)
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '350000, 6.5%, 30',
      modes: ['Monthly Payment'],
      code: true,
      placeholder: 'Enter "loan, rate%, years" (e.g., 350000, 6.5%, 30)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('mortgage computes exact monthly P&I and handles 0% APR', () => {
  const m = calculate('300000, 6%, 30');
  assert.equal(m.monthlyPayment, 1798.65);
  assert.equal(m.months, 360);

  const zero = calculate('120000, 0%, 10');
  assert.equal(zero.monthlyPayment, 1000);
  assert.equal(zero.totalInterest, 0);

  assert.match(format('350000, 6.5%, 30'), /Monthly P&I\s+: 2212\.24/);
  assert.throws(() => calculate('0, 5%, 30'), /must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter "loan/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 132: simple-interest ---
  {
    rank: 132, id: 'simple-interest', name: 'Simple interest calculator', category: 'Calculators', icon: 'percent',
    description: 'Calculate simple interest (I = P·r·t), final balance, and monthly interest from principal, rate, and years.',
    tags: 'simple interest principal rate time finance loan savings calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "principal, rate%, years" (e.g., 5000, 4.5%, 3).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 3) throw new Error('Enter 3 values: "principal, rate%, years".');
    const [p, rate, years] = parts.map(x => {
      const s = x.replace(/^[a-zA-Z ]*[:=]\\s*/, '').replace(/^[$€£¥]/, '').replace(/(?:%|years?|yrs?|y)$/i, '').replace(/,/g, '').trim();
      if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) throw new Error('Invalid number: "' + x + '".');
      return Number(s);
    });
    if (p < 0 || rate < 0 || years < 0) throw new Error('Principal, rate, and years cannot be negative.');
    const interest = cz(p * (rate / 100) * years);
    const total = cz(p + interest);
    return { principal: cz(p), rate: cz(rate), years: cz(years), interest, total, perYear: cz(p * (rate / 100)) };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Principal        : ' + fm(r.principal),
      'Annual rate      : ' + r.rate + '%',
      'Time period      : ' + r.years + ' years',
      'Simple interest  : ' + fm(r.interest),
      'Annual interest  : ' + fm(r.perYear),
      'Final total      : ' + fm(r.total)
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '5000, 4.5%, 3',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "principal, rate%, years" (e.g., 5000, 4.5%, 3)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('simple-interest computes exact I = P*r*t', () => {
  const r = calculate('5000, 4.5%, 3');
  assert.equal(r.interest, 675);
  assert.equal(r.total, 5675);
  assert.equal(Object.is(calculate('-0, 5%, 2').interest, 0), true);
  assert.match(format('5000, 4.5%, 3'), /Simple interest\s+: 675\.00/);
  assert.throws(() => calculate('-100, 5%, 1'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 133: discount-reverse ---
  {
    rank: 133, id: 'discount-reverse', name: 'Reverse discount calculator', category: 'Calculators', icon: 'tag',
    description: 'Find original pre-discount price and amount saved from a sale price and discount percentage.',
    tags: 'reverse discount original price sale markdown savings retail calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "salePrice, discount%" (e.g., 80, 20%).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "salePrice, discount%" (e.g., 80, 20%).');
    const [sale, disc] = parts.map(x => {
      const s = x.replace(/^[a-zA-Z ]*[:=]\\s*/, '').replace(/^[$€£¥]/, '').replace(/%$/, '').replace(/,/g, '').trim();
      if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) throw new Error('Invalid number: "' + x + '".');
      return Number(s);
    });
    if (sale < 0) throw new Error('Sale price cannot be negative.');
    if (disc < 0 || disc >= 100) throw new Error('Discount must be >= 0% and less than 100%.');
    const original = cz(sale / (1 - disc / 100));
    const saved = cz(original - sale);
    return { salePrice: cz(sale), discountPct: cz(disc), originalPrice: original, saved };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Sale price       : ' + fm(r.salePrice),
      'Discount         : ' + r.discountPct + '%',
      'Original price   : ' + fm(r.originalPrice),
      'Amount saved     : ' + fm(r.saved)
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '80, 20%',
      modes: ['Reverse Discount'],
      code: true,
      placeholder: 'Enter "salePrice, discount%" (e.g., 80, 20%)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('discount-reverse recovers original price and savings accurately', () => {
  const r = calculate('80, 20%');
  assert.equal(r.originalPrice, 100);
  assert.equal(r.saved, 20);
  assert.equal(Object.is(calculate('-0, 10%').originalPrice, 0), true);
  assert.match(format('80, 20%'), /Original price\s+: 100\.00/);
  assert.throws(() => calculate('80, 100%'), /less than 100%/);
  assert.throws(() => calculate('-10, 20%'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 134: vat-gst ---
  {
    rank: 134, id: 'vat-gst', name: 'VAT / GST calculator', category: 'Calculators', icon: 'tag',
    description: 'Add or remove VAT/GST using custom rates or standard presets (UK, EU, AU, CA, IN, JP).',
    tags: 'vat gst tax uk eu australia india canada japan net gross calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const PRESETS = Object.assign(Object.create(null), {
    uk: 20, gb: 20, de: 19, fr: 20, es: 21, it: 22, nl: 21, au: 10, nz: 15, ca: 5, sg: 9, jp: 10, in: 18
  });
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);

  function calculate(input, mode = 'Add VAT / GST') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "amount, rate%" or "amount, countryCode" (e.g., 100, 20% or 100, UK).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "amount, rate%" or "amount, UK|DE|AU|IN|JP".');
    const amtStr = parts[0].replace(/^[$€£¥₹]/, '').replace(/,/g, '');
    if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(amtStr)) throw new Error('Enter a valid amount.');
    const amount = Number(amtStr);
    if (!Number.isFinite(amount) || amount < 0) throw new Error('Amount cannot be negative.');

    const rRaw = parts[1].toLowerCase().replace(/%$/, '').trim();
    let rate;
    if (PRESETS[rRaw] !== undefined) rate = PRESETS[rRaw];
    else if (/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(rRaw)) rate = Number(rRaw);
    else throw new Error('Enter a numeric rate% or preset code (UK, DE, FR, AU, NZ, CA, SG, JP, IN).');
    if (rate < 0 || rate > 1000) throw new Error('VAT/GST rate must be between 0% and 1000%.');

    const factor = 1 + rate / 100;
    const netAdd = cz(amount), taxAdd = cz(amount * (rate / 100)), grossAdd = cz(amount * factor);
    const grossRem = cz(amount), netRem = cz(amount / factor), taxRem = cz(amount - netRem);
    return {
      mode, rate: cz(rate),
      add: { net: netAdd, tax: taxAdd, gross: grossAdd },
      remove: { net: netRem, tax: taxRem, gross: grossRem }
    };
  }

  function format(input, mode = 'Add VAT / GST') {
    const r = calculate(input, mode);
    if (mode === 'Remove VAT / GST') {
      return [
        'Gross amount     : ' + fm(r.remove.gross),
        'VAT / GST rate   : ' + r.rate + '%',
        'Net (pre-tax)    : ' + fm(r.remove.net),
        'VAT / GST part   : ' + fm(r.remove.tax)
      ].join('\\n');
    }
    return [
      'Net amount       : ' + fm(r.add.net),
      'VAT / GST rate   : ' + r.rate + '%',
      'VAT / GST added  : ' + fm(r.add.tax),
      'Gross total      : ' + fm(r.add.gross)
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, PRESETS, calculate, format,
    panelConfig: {
      sample: '100, UK',
      modes: ['Add VAT / GST', 'Remove VAT / GST'],
      code: true,
      placeholder: 'Enter "amount, rate%" or "amount, UK|DE|AU|IN|JP" (e.g., 100, UK)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('vat-gst supports country presets and add/remove modes', () => {
  const uk = calculate('100, UK');
  assert.equal(uk.rate, 20);
  assert.equal(uk.add.gross, 120);

  const rem = calculate('120, UK', 'Remove VAT / GST');
  assert.equal(rem.remove.net, 100);
  assert.equal(rem.remove.tax, 20);

  assert.match(format('100, UK'), /Gross total\s+: 120\.00/);
  assert.throws(() => calculate('-5, 20%'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 135: break-even ---
  {
    rank: 135, id: 'break-even', name: 'Break-even calculator', category: 'Calculators', icon: 'tag',
    description: 'Compute break-even units, revenue, and contribution margin from fixed costs, price, and unit cost.',
    tags: 'break even units revenue fixed variable cost contribution margin business calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "fixedCosts, unitPrice, variableCost" (e.g., 20000, 50, 30).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 3) throw new Error('Enter 3 values: "fixedCosts, unitPrice, variableCost".');
    const [fixed, price, variable] = parts.map(x => {
      const s = x.replace(/^[a-zA-Z ]*[:=]\\s*/, '').replace(/^[$€£¥]/, '').replace(/,/g, '').trim();
      if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) throw new Error('Invalid number: "' + x + '".');
      return Number(s);
    });
    if (fixed < 0 || price <= 0 || variable < 0) throw new Error('Costs must be >= 0 and unit price > 0.');
    const margin = cz(price - variable);
    if (margin <= 0) throw new Error('Unit price must exceed variable cost per unit to break even.');
    const unitsExact = cz(fixed / margin);
    const unitsCeil = Math.ceil(unitsExact);
    const revenue = cz(unitsExact * price);
    const marginRatio = cz((margin / price) * 100);
    return { fixedCosts: cz(fixed), unitPrice: cz(price), variableCost: cz(variable), contributionMargin: margin, marginRatioPct: marginRatio, breakEvenUnits: unitsExact, breakEvenUnitsWhole: unitsCeil, breakEvenRevenue: revenue };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Contribution/unit : ' + fm(r.contributionMargin) + ' (' + Number(r.marginRatioPct.toFixed(2)) + '%)',
      'Break-even units  : ' + r.breakEvenUnitsWhole + ' (exact: ' + Number(r.breakEvenUnits.toFixed(2)) + ')',
      'Break-even rev.   : ' + fm(r.breakEvenRevenue)
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '20000, 50, 30',
      modes: ['Break-Even'],
      code: true,
      placeholder: 'Enter "fixedCosts, unitPrice, variableCost" (e.g., 20000, 50, 30)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('break-even calculates contribution margin, units, and revenue', () => {
  const r = calculate('20000, 50, 30');
  assert.equal(r.contributionMargin, 20);
  assert.equal(r.marginRatioPct, 40);
  assert.equal(r.breakEvenUnits, 1000);
  assert.equal(r.breakEvenRevenue, 50000);
  assert.match(format('20000, 50, 30'), /Break-even units\s+: 1000/);
  assert.throws(() => calculate('20000, 25, 30'), /must exceed variable cost/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 136: gross-net-pay ---
  {
    rank: 136, id: 'gross-net-pay', name: 'Gross to net pay calculator', category: 'Calculators', icon: 'tag',
    description: 'Estimate take-home net pay from gross income and tax rate, or reverse gross needed for a target net.',
    tags: 'gross net pay take home paycheck salary tax deductions calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);

  function calculate(input, mode = 'Gross → Net') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "amount, taxRate%" (optional 3rd: fixedDeductions), e.g., 5000, 24%.');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 2 || parts.length > 3) throw new Error('Enter 2 or 3 values: "amount, taxRate%" or "amount, taxRate%, deductions".');
    const [amount, rate, ded = 0] = parts.map(x => {
      const s = x.replace(/^[a-zA-Z ]*[:=]\\s*/, '').replace(/^[$€£¥]/, '').replace(/%$/, '').replace(/,/g, '').trim();
      if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) throw new Error('Invalid number: "' + x + '".');
      return Number(s);
    });
    if (amount < 0 || ded < 0) throw new Error('Amount and deductions cannot be negative.');
    if (rate < 0 || rate >= 100) throw new Error('Tax rate must be >= 0% and less than 100%.');

    let gross, tax, net;
    if (mode === 'Net → Gross') {
      net = cz(amount);
      gross = cz((net + ded) / (1 - rate / 100));
      tax = cz(gross * (rate / 100));
    } else {
      gross = cz(amount);
      tax = cz(gross * (rate / 100));
      net = cz(gross - tax - ded);
    }
    const effRate = gross > 0 ? cz(Number((((gross - net) / gross) * 100).toPrecision(12))) : 0;
    return { mode, gross, tax, deductions: cz(ded), net, effectiveRatePct: effRate };
  }

  function format(input, mode = 'Gross → Net') {
    const r = calculate(input, mode);
    return [
      'Gross pay        : ' + fm(r.gross),
      'Tax withheld     : ' + fm(r.tax),
      'Other deductions : ' + fm(r.deductions),
      'Net take-home    : ' + fm(r.net),
      'Effective rate   : ' + Number(r.effectiveRatePct.toFixed(2)) + '%'
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '5000, 24%, 200',
      modes: ['Gross → Net', 'Net → Gross'],
      code: true,
      placeholder: 'Enter "amount, taxRate%" or "amount, taxRate%, deductions"…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('gross-net-pay computes forward and reverse take-home pay accurately', () => {
  const g2n = calculate('5000, 24%, 200');
  assert.equal(g2n.tax, 1200);
  assert.equal(g2n.net, 3600);
  assert.equal(g2n.effectiveRatePct, 28);

  const n2g = calculate('3600, 24%, 200', 'Net → Gross');
  assert.equal(n2g.gross, 5000);
  assert.match(format('5000, 24%, 200'), /Net take-home\s+: 3600\.00/);
  assert.throws(() => calculate('5000, 100%'), /less than 100%/);
  assert.throws(() => calculate('<b>sample</b>'), /2 or 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 137: savings-goal ---
  {
    rank: 137, id: 'savings-goal', name: 'Savings goal calculator', category: 'Calculators', icon: 'percent',
    description: 'Find months to reach a savings goal or monthly deposit needed with compound interest.',
    tags: 'savings goal monthly deposit compound interest target finance calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);

  function calculate(input, mode = 'Time to Goal (goal, monthly, apr%)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "goal, monthly, apr%" (e.g., 25000, 500, 4.5%).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 3) throw new Error('Enter 3 values: "goal, monthly, apr%" or "goal, months, apr%".');
    const [goal, second, apr] = parts.map(x => {
      const s = x.replace(/^[a-zA-Z ]*[:=]\\s*/, '').replace(/^[$€£¥]/, '').replace(/(?:%|months?|mo)$/i, '').replace(/,/g, '').trim();
      if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) throw new Error('Invalid number: "' + x + '".');
      return Number(s);
    });
    if (goal <= 0 || second <= 0) throw new Error('Goal and monthly amount/months must be greater than 0.');
    if (apr < 0 || apr > 100) throw new Error('Annual rate must be between 0% and 100%.');
    const r = apr / 100 / 12;

    if (mode === 'Monthly Needed (goal, months, apr%)') {
      const months = second;
      const monthly = r === 0 ? goal / months : (goal * r) / (Math.pow(1 + r, months) - 1);
      const contributed = monthly * months;
      return {
        mode, goal, months, apr,
        monthlyDeposit: cz(Number(monthly.toFixed(2))),
        totalContributed: cz(Number(contributed.toFixed(2))),
        interestEarned: cz(Number((goal - contributed).toFixed(2)))
      };
    }
    const monthly = second;
    const months = r === 0 ? goal / monthly : Math.log(1 + (goal * r) / monthly) / Math.log(1 + r);
    const monthsCeil = Math.ceil(months);
    const contributed = monthly * months;
    return {
      mode, goal, monthlyDeposit: monthly, apr,
      monthsExact: cz(Number(months.toFixed(2))),
      months: monthsCeil,
      years: cz(Number((months / 12).toFixed(2))),
      totalContributed: cz(Number(contributed.toFixed(2))),
      interestEarned: cz(Number((goal - contributed).toFixed(2)))
    };
  }

  function format(input, mode = 'Time to Goal (goal, monthly, apr%)') {
    const r = calculate(input, mode);
    if (mode === 'Monthly Needed (goal, months, apr%)') {
      return [
        'Savings goal     : ' + fm(r.goal),
        'Timeline         : ' + r.months + ' months @ ' + r.apr + '% APR',
        'Monthly deposit  : ' + fm(r.monthlyDeposit),
        'Total deposits   : ' + fm(r.totalContributed),
        'Interest earned  : ' + fm(r.interestEarned)
      ].join('\\n');
    }
    return [
      'Savings goal     : ' + fm(r.goal),
      'Monthly deposit  : ' + fm(r.monthlyDeposit) + ' @ ' + r.apr + '% APR',
      'Time to goal     : ' + r.months + ' months (' + r.years + ' years)',
      'Total deposits   : ' + fm(r.totalContributed),
      'Interest earned  : ' + fm(r.interestEarned)
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '25000, 500, 4.5%',
      modes: ['Time to Goal (goal, monthly, apr%)', 'Monthly Needed (goal, months, apr%)'],
      code: true,
      placeholder: 'Enter "goal, monthly, apr%" (e.g., 25000, 500, 4.5%)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('savings-goal computes time to goal and required monthly deposit', () => {
  const zero = calculate('12000, 500, 0%');
  assert.equal(zero.months, 24);
  assert.equal(zero.interestEarned, 0);

  const withRate = calculate('25000, 500, 4.5%');
  assert.ok(withRate.months < 50 && withRate.interestEarned > 0);

  const req = calculate('12000, 24, 0%', 'Monthly Needed (goal, months, apr%)');
  assert.equal(req.monthlyDeposit, 500);
  assert.match(format('25000, 500, 4.5%'), /Time to goal/);
  assert.throws(() => calculate('0, 500, 4%'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 138: inflation-impact ---
  {
    rank: 138, id: 'inflation-impact', name: 'Inflation impact calculator', category: 'Calculators', icon: 'percent',
    description: 'Project future cost and today-dollar purchasing power loss under annual inflation over N years.',
    tags: 'inflation purchasing power cpi future value money erosion finance calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "amount, inflation%, years" (e.g., 1000, 3%, 10).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 3) throw new Error('Enter 3 values: "amount, inflation%, years".');
    const [amount, rate, years] = parts.map(x => {
      const s = x.replace(/^[a-zA-Z ]*[:=]\\s*/, '').replace(/^[$€£¥]/, '').replace(/(?:%|years?|yrs?|y)$/i, '').replace(/,/g, '').trim();
      if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) throw new Error('Invalid number: "' + x + '".');
      return Number(s);
    });
    if (amount < 0 || years < 0 || years > 200) throw new Error('Amount must be >= 0 and years between 0 and 200.');
    if (rate <= -100 || rate > 1000) throw new Error('Inflation rate must be > -100% and <= 1000%.');
    const factor = Math.pow(1 + rate / 100, years);
    const futureCost = cz(amount * factor);
    const purchasingPower = cz(amount / factor);
    const cumulativePct = cz((factor - 1) * 100);
    return { amount: cz(amount), rate: cz(rate), years: cz(years), futureCost, purchasingPower, cumulativeInflationPct: cumulativePct };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Starting amount  : ' + fm(r.amount),
      'Annual inflation : ' + r.rate + '% for ' + r.years + ' years',
      'Cumulative infl. : ' + Number(r.cumulativeInflationPct.toFixed(2)) + '%',
      'Future cost eq.  : ' + fm(r.futureCost),
      'Purchasing power : ' + fm(r.purchasingPower)
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '1000, 3%, 10',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "amount, inflation%, years" (e.g., 1000, 3%, 10)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('inflation-impact computes future cost and purchasing power accurately', () => {
  const r = calculate('1000, 10%, 2');
  assert.ok(Math.abs(r.futureCost - 1210) < 1e-9);
  assert.ok(Math.abs(r.purchasingPower - 1000 / 1.21) < 1e-9);
  assert.ok(Math.abs(r.cumulativeInflationPct - 21) < 1e-9);
  assert.match(format('1000, 3%, 10'), /Future cost eq\.\s+: 1343\.92/);
  assert.throws(() => calculate('-10, 3%, 5'), /must be >= 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 139: rule-of-72 ---
  {
    rank: 139, id: 'rule-of-72', name: 'Rule of 72 calculator', category: 'Calculators', icon: 'percent',
    description: 'Estimate investment doubling time with Rule of 72, Rule of 70, and exact logarithmic formula.',
    tags: 'rule of 72 doubling time compound growth rate finance investing calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function calculate(input, mode = 'Rate % → Years to Double') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter an annual return rate % (e.g., 8%) or years in reverse mode.');
    const s = t.replace(/(?:%|years?|yrs?|y)$/i, '').replace(/,/g, '').trim();
    if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) throw new Error('Enter a valid positive number.');
    const val = Number(s);
    if (!Number.isFinite(val) || val <= 0) throw new Error('Value must be greater than 0.');

    if (mode === 'Years → Required Rate %') {
      const rule72Rate = cz(72 / val);
      const exactRate = cz((Math.pow(2, 1 / val) - 1) * 100);
      return { mode, years: val, rule72Rate: Number(rule72Rate.toFixed(4)), exactRate: Number(exactRate.toFixed(4)) };
    }
    const rule72Years = cz(72 / val);
    const rule70Years = cz(70 / val);
    const exactYears = cz(Math.LN2 / Math.log(1 + val / 100));
    return {
      mode, ratePct: val,
      rule72Years: Number(rule72Years.toFixed(4)),
      rule70Years: Number(rule70Years.toFixed(4)),
      exactYears: Number(exactYears.toFixed(4)),
      diffYears: Number((rule72Years - exactYears).toFixed(4))
    };
  }

  function format(input, mode = 'Rate % → Years to Double') {
    const r = calculate(input, mode);
    if (mode === 'Years → Required Rate %') {
      return [
        'Target doubling  : ' + r.years + ' years',
        'Rule of 72 rate  : ' + r.rule72Rate + '%',
        'Exact CAGR rate  : ' + r.exactRate + '%'
      ].join('\\n');
    }
    return [
      'Annual rate      : ' + r.ratePct + '%',
      'Rule of 72 est.  : ' + r.rule72Years + ' years',
      'Rule of 70 est.  : ' + r.rule70Years + ' years',
      'Exact doubling   : ' + r.exactYears + ' years',
      'Rule 72 vs exact : ' + (r.diffYears >= 0 ? '+' : '') + r.diffYears + ' years'
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '8%',
      modes: ['Rate % → Years to Double', 'Years → Required Rate %'],
      code: true,
      placeholder: 'Enter annual rate % (e.g., 8%) or years (e.g., 10)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('rule-of-72 calculates Rule of 72 and exact doubling time/rate', () => {
  const r = calculate('8%');
  assert.equal(r.rule72Years, 9);
  assert.ok(Math.abs(r.exactYears - Math.LN2 / Math.log(1.08)) < 1e-4);

  const rev = calculate('10', 'Years → Required Rate %');
  assert.equal(rev.rule72Rate, 7.2);
  assert.ok(Math.abs(rev.exactRate - (Math.pow(2, 0.1) - 1) * 100) < 1e-3);
  assert.match(format('8%'), /Rule of 72 est\.\s+: 9 years/);
  assert.throws(() => calculate('0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /valid positive number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 140: cagr-calculator ---
  {
    rank: 140, id: 'cagr-calculator', name: 'CAGR calculator', category: 'Calculators', icon: 'percent',
    description: 'Calculate Compound Annual Growth Rate (CAGR %) or project future value from a starting value and CAGR.',
    tags: 'cagr compound annual growth rate investing projection finance calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);

  function calculate(input, mode = 'Calculate CAGR (start, end, years)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "start, end, years" (e.g., 10000, 16105.1, 5).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 3) throw new Error('Enter 3 values: "start, end, years" (or "start, cagr%, years").');
    const [a, b, years] = parts.map(x => {
      const s = x.replace(/^[a-zA-Z ]*[:=]\\s*/, '').replace(/^[$€£¥]/, '').replace(/(?:%|years?|yrs?|y)$/i, '').replace(/,/g, '').trim();
      if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) throw new Error('Invalid number: "' + x + '".');
      return Number(s);
    });
    if (a <= 0 || years <= 0) throw new Error('Start value and years must be greater than 0.');
    if (mode === 'Project End Value (start, cagr%, years)') {
      if (b <= -100) throw new Error('CAGR must be greater than -100%.');
      const endVal = cz(a * Math.pow(1 + b / 100, years));
      const totalGrowthPct = cz(((endVal - a) / a) * 100);
      return { mode, startValue: a, cagrPct: b, years, endValue: endVal, totalGrowthPct };
    }
    if (b < 0) throw new Error('End value cannot be negative.');
    const cagrPct = b === 0 ? -100 : cz((Math.pow(b / a, 1 / years) - 1) * 100);
    const totalGrowthPct = cz(((b - a) / a) * 100);
    return { mode, startValue: a, endValue: b, years, cagrPct, totalGrowthPct, multiple: cz(b / a) };
  }

  function format(input, mode = 'Calculate CAGR (start, end, years)') {
    const r = calculate(input, mode);
    return [
      'Start value      : ' + fm(r.startValue),
      'End value        : ' + fm(r.endValue),
      'Period           : ' + r.years + ' years',
      'CAGR             : ' + Number(r.cagrPct.toFixed(4)) + '%',
      'Total growth     : ' + Number(r.totalGrowthPct.toFixed(2)) + '%'
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '10000, 16105.1, 5',
      modes: ['Calculate CAGR (start, end, years)', 'Project End Value (start, cagr%, years)'],
      code: true,
      placeholder: 'Enter "start, end, years" (e.g., 10000, 16105.1, 5)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('cagr-calculator solves CAGR and projects end value accurately', () => {
  const r = calculate('10000, 16105.1, 5');
  assert.ok(Math.abs(r.cagrPct - 10) < 1e-6);

  const proj = calculate('10000, 10%, 5', 'Project End Value (start, cagr%, years)');
  assert.ok(Math.abs(proj.endValue - 16105.1) < 1e-6);
  assert.match(format('10000, 16105.1, 5'), /CAGR\s+: 10%/);
  assert.throws(() => calculate('0, 100, 5'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 141: circle-calculator ---
  {
    rank: 141, id: 'circle-calculator', name: 'Circle calculator', category: 'Calculators', icon: 'percent',
    description: 'Compute circle radius, diameter, circumference, and area from any one measurement.',
    tags: 'circle radius diameter circumference area pi geometry calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = n => String(cz(Number(cz(n).toFixed(6))));

  function calculate(input, mode = 'From Radius (r)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter a positive measurement (e.g., 5).');
    const s = t.replace(/,/g, '');
    if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?$/.test(s)) throw new Error('Enter a valid positive number.');
    const v = Number(s);
    if (!Number.isFinite(v) || v < 0) throw new Error('Measurement cannot be negative.');
    let r;
    if (mode === 'From Diameter (d)') r = v / 2;
    else if (mode === 'From Circumference (C)') r = v / (2 * Math.PI);
    else if (mode === 'From Area (A)') r = Math.sqrt(v / Math.PI);
    else r = v;
    const d = cz(2 * r), c = cz(2 * Math.PI * r), a = cz(Math.PI * r * r);
    if (!Number.isFinite(a)) throw new Error('Value is too large.');
    return { radius: cz(r), diameter: d, circumference: c, area: a };
  }

  function format(input, mode = 'From Radius (r)') {
    const x = calculate(input, mode);
    return [
      'Radius (r)       : ' + fmt(x.radius),
      'Diameter (d)     : ' + fmt(x.diameter),
      'Circumference    : ' + fmt(x.circumference),
      'Area (πr²)       : ' + fmt(x.area)
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '5',
      modes: ['From Radius (r)', 'From Diameter (d)', 'From Circumference (C)', 'From Area (A)'],
      code: true,
      placeholder: 'Enter radius, diameter, circumference, or area (e.g., 5)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('circle-calculator computes exact radius, diameter, circumference, and area', () => {
  const r = calculate('5');
  assert.equal(r.diameter, 10);
  assert.ok(Math.abs(r.circumference - 10 * Math.PI) < 1e-10);
  assert.ok(Math.abs(r.area - 25 * Math.PI) < 1e-10);
  assert.ok(Math.abs(calculate(String(25 * Math.PI), 'From Area (A)').radius - 5) < 1e-10);
  assert.equal(Object.is(calculate('-0').area, 0), true);
  assert.match(format('5'), /Diameter \(d\)\s+: 10/);
  assert.throws(() => calculate('-1'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /valid positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 142: triangle-calculator ---
  {
    rank: 142, id: 'triangle-calculator', name: 'Triangle calculator', category: 'Calculators', icon: 'percent',
    description: 'Compute triangle area (Heron or base×height), perimeter, angles, and classification.',
    tags: 'triangle area perimeter heron angles sss geometry calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fmt = n => String(cz(Number(cz(n).toFixed(4))));

  function calculate(input, mode = 'Three Sides (a, b, c)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter sides "a, b, c" (e.g., 3, 4, 5) or "base, height".');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    const nums = parts.map(p => {
      const s = p.replace(/,/g, '');
      if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) throw new Error('Invalid number: "' + p + '".');
      return Number(s);
    });
    if (mode === 'Base & Height (b, h)' || nums.length === 2) {
      if (nums.length !== 2) throw new Error('Enter 2 values: "base, height".');
      const [b, h] = nums;
      if (b <= 0 || h <= 0) throw new Error('Base and height must be greater than 0.');
      return { kind: 'bh', base: b, height: h, area: cz(0.5 * b * h) };
    }
    if (nums.length !== 3) throw new Error('Enter 3 side lengths "a, b, c" (e.g., 3, 4, 5).');
    const [a, b, c] = nums;
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('Side lengths must be greater than 0.');
    if (a + b <= c || a + c <= b || b + c <= a) throw new Error('Sides violate the triangle inequality (sum of any two must exceed the third).');
    const p = a + b + c;
    const s = p / 2;
    const area = Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)));
    const clamp = x => Math.max(-1, Math.min(1, x));
    const rad2deg = 180 / Math.PI;
    const A = Math.acos(clamp((b * b + c * c - a * a) / (2 * b * c))) * rad2deg;
    const B = Math.acos(clamp((a * a + c * c - b * b) / (2 * a * c))) * rad2deg;
    const C = 180 - A - B;
    const sideType = Math.abs(a - b) < 1e-9 && Math.abs(b - c) < 1e-9 ? 'Equilateral'
      : (Math.abs(a - b) < 1e-9 || Math.abs(b - c) < 1e-9 || Math.abs(a - c) < 1e-9) ? 'Isosceles' : 'Scalene';
    const maxAng = Math.max(A, B, C);
    const angleType = Math.abs(maxAng - 90) < 1e-6 ? 'Right' : maxAng > 90 ? 'Obtuse' : 'Acute';
    return { kind: 'sss', a, b, c, perimeter: cz(p), area: cz(area), angles: [cz(A), cz(B), cz(C)], classification: sideType + ', ' + angleType };
  }

  function format(input, mode = 'Three Sides (a, b, c)') {
    const r = calculate(input, mode);
    if (r.kind === 'bh') {
      return ['Base             : ' + fmt(r.base), 'Height           : ' + fmt(r.height), 'Area (½bh)       : ' + fmt(r.area)].join('\\n');
    }
    return [
      'Sides (a, b, c)  : ' + fmt(r.a) + ', ' + fmt(r.b) + ', ' + fmt(r.c),
      'Type             : ' + r.classification,
      'Area (Heron)     : ' + fmt(r.area),
      'Perimeter        : ' + fmt(r.perimeter),
      'Angles (A, B, C) : ' + r.angles.map(x => fmt(x) + '°').join(', ')
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '3, 4, 5',
      modes: ['Three Sides (a, b, c)', 'Base & Height (b, h)'],
      code: true,
      placeholder: 'Enter "a, b, c" (e.g., 3, 4, 5) or "base, height" (e.g., 10, 6)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('triangle-calculator computes Heron area, angles, and validates inequality', () => {
  const r = calculate('3, 4, 5');
  assert.equal(r.area, 6);
  assert.equal(r.perimeter, 12);
  assert.equal(r.classification, 'Scalene, Right');
  assert.ok(Math.abs(r.angles[2] - 90) < 1e-6);

  assert.equal(calculate('10, 6', 'Base & Height (b, h)').area, 30);
  assert.match(format('3, 4, 5'), /Scalene, Right/);
  assert.throws(() => calculate('1, 2, 10'), /triangle inequality/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 143: rectangle-calculator ---
  {
    rank: 143, id: 'rectangle-calculator', name: 'Rectangle calculator', category: 'Calculators', icon: 'percent',
    description: 'Calculate rectangle area, perimeter, diagonal length, and aspect ratio from width and height.',
    tags: 'rectangle square area perimeter diagonal width height geometry calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = n => String(cz(Number(cz(n).toFixed(6))));

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "width, height" (e.g., 12, 8 or 12x8).');
    const m = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+))\\s*(?:[,;x×]|\\s+)\\s*([+-]?(?:\\d+\\.?\\d*|\\.\\d+))$/.exec(t);
    if (!m) throw new Error('Enter two numbers: "width, height" (e.g., 12, 8).');
    const w = Number(m[1]), h = Number(m[2]);
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
      throw new Error('Width and height must be greater than 0.');
    }
    return {
      width: cz(w), height: cz(h),
      area: cz(w * h), perimeter: cz(2 * (w + h)),
      diagonal: cz(Math.hypot(w, h)), ratio: cz(w / h)
    };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Dimensions       : ' + fmt(r.width) + ' × ' + fmt(r.height),
      'Area             : ' + fmt(r.area),
      'Perimeter        : ' + fmt(r.perimeter),
      'Diagonal         : ' + fmt(r.diagonal),
      'Aspect ratio     : ' + fmt(r.ratio) + ' : 1'
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '12, 5',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "width, height" (e.g., 12, 5 or 12x5)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('rectangle-calculator computes area, perimeter, and diagonal', () => {
  const r = calculate('12, 5');
  assert.equal(r.area, 60);
  assert.equal(r.perimeter, 34);
  assert.equal(r.diagonal, 13);
  assert.match(format('12, 5'), /Diagonal\s+: 13/);
  assert.throws(() => calculate('0, 5'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /two numbers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 144: cylinder-volume ---
  {
    rank: 144, id: 'cylinder-volume', name: 'Cylinder volume calculator', category: 'Calculators', icon: 'percent',
    description: 'Calculate right circular cylinder volume, lateral surface area, base area, and total surface area.',
    tags: 'cylinder volume surface area radius height tank pipe 3d geometry calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = n => String(cz(Number(cz(n).toFixed(6))));

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "radius, height" (e.g., 4, 10).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "radius, height".');
    const [r, h] = parts.map(p => {
      if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(p)) throw new Error('Invalid number: "' + p + '".');
      return Number(p);
    });
    if (r <= 0 || h <= 0) throw new Error('Radius and height must be greater than 0.');
    const baseArea = Math.PI * r * r;
    const volume = baseArea * h;
    const lateralArea = 2 * Math.PI * r * h;
    const totalArea = lateralArea + 2 * baseArea;
    return { radius: cz(r), height: cz(h), volume: cz(volume), baseArea: cz(baseArea), lateralArea: cz(lateralArea), totalSurfaceArea: cz(totalArea) };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Volume (πr²h)    : ' + fmt(r.volume),
      'Lateral area     : ' + fmt(r.lateralArea),
      'Base area (πr²)  : ' + fmt(r.baseArea),
      'Total surface    : ' + fmt(r.totalSurfaceArea)
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '4, 10',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "radius, height" (e.g., 4, 10)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('cylinder-volume computes exact volume and surface areas', () => {
  const r = calculate('4, 10');
  assert.ok(Math.abs(r.volume - 160 * Math.PI) < 1e-9);
  assert.ok(Math.abs(r.totalSurfaceArea - 112 * Math.PI) < 1e-9);
  assert.match(format('4, 10'), /Volume/);
  assert.throws(() => calculate('0, 10'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 145: sphere-volume ---
  {
    rank: 145, id: 'sphere-volume', name: 'Sphere volume calculator', category: 'Calculators', icon: 'percent',
    description: 'Calculate sphere volume, surface area, diameter, and circumference from radius, diameter, or volume.',
    tags: 'sphere ball volume surface area radius diameter 3d geometry calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = n => String(cz(Number(cz(n).toFixed(6))));

  function calculate(input, mode = 'From Radius (r)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim().replace(/,/g, '');
    if (!t) throw new Error('Enter radius, diameter, or volume (e.g., 3).');
    if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(t)) throw new Error('Enter a valid positive number.');
    const v = Number(t);
    if (!Number.isFinite(v) || v < 0) throw new Error('Value cannot be negative.');
    let r;
    if (mode === 'From Diameter (d)') r = v / 2;
    else if (mode === 'From Volume (V)') r = Math.cbrt((3 * v) / (4 * Math.PI));
    else r = v;
    const volume = (4 / 3) * Math.PI * r * r * r;
    const surfaceArea = 4 * Math.PI * r * r;
    const circumference = 2 * Math.PI * r;
    return { radius: cz(r), diameter: cz(2 * r), volume: cz(volume), surfaceArea: cz(surfaceArea), circumference: cz(circumference) };
  }

  function format(input, mode = 'From Radius (r)') {
    const r = calculate(input, mode);
    return [
      'Radius (r)       : ' + fmt(r.radius),
      'Diameter (d)     : ' + fmt(r.diameter),
      'Volume (4/3πr³)  : ' + fmt(r.volume),
      'Surface area     : ' + fmt(r.surfaceArea),
      'Circumference    : ' + fmt(r.circumference)
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '3',
      modes: ['From Radius (r)', 'From Diameter (d)', 'From Volume (V)'],
      code: true,
      placeholder: 'Enter radius, diameter, or volume (e.g., 3)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('sphere-volume computes volume and surface area accurately', () => {
  const r = calculate('3');
  assert.ok(Math.abs(r.volume - 36 * Math.PI) < 1e-9);
  assert.ok(Math.abs(r.surfaceArea - 36 * Math.PI) < 1e-9);
  assert.ok(Math.abs(calculate(String(36 * Math.PI), 'From Volume (V)').radius - 3) < 1e-9);
  assert.equal(Object.is(calculate('-0').volume, 0), true);
  assert.match(format('3'), /Diameter \(d\)\s+: 6/);
  assert.throws(() => calculate('-2'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /valid positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 146: cone-volume ---
  {
    rank: 146, id: 'cone-volume', name: 'Cone volume calculator', category: 'Calculators', icon: 'percent',
    description: 'Calculate right circular cone volume, slant height, lateral area, and total surface area.',
    tags: 'cone volume slant height surface area radius 3d geometry calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = n => String(cz(Number(cz(n).toFixed(6))));

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "radius, height" (e.g., 3, 4).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "radius, height".');
    const [r, h] = parts.map(p => {
      if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(p)) throw new Error('Invalid number: "' + p + '".');
      return Number(p);
    });
    if (r <= 0 || h <= 0) throw new Error('Radius and height must be greater than 0.');
    const slant = Math.hypot(r, h);
    const baseArea = Math.PI * r * r;
    const volume = (baseArea * h) / 3;
    const lateralArea = Math.PI * r * slant;
    const totalArea = baseArea + lateralArea;
    return { radius: cz(r), height: cz(h), slantHeight: cz(slant), volume: cz(volume), lateralArea: cz(lateralArea), totalSurfaceArea: cz(totalArea) };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Volume (⅓πr²h)   : ' + fmt(r.volume),
      'Slant height (l) : ' + fmt(r.slantHeight),
      'Lateral area     : ' + fmt(r.lateralArea),
      'Total surface    : ' + fmt(r.totalSurfaceArea)
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '3, 4',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "radius, height" (e.g., 3, 4)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('cone-volume computes volume, slant height, and surface area', () => {
  const r = calculate('3, 4');
  assert.equal(r.slantHeight, 5);
  assert.ok(Math.abs(r.volume - 12 * Math.PI) < 1e-9);
  assert.ok(Math.abs(r.totalSurfaceArea - 24 * Math.PI) < 1e-9);
  assert.match(format('3, 4'), /Slant height \(l\)\s+: 5/);
  assert.throws(() => calculate('0, 4'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 147: pythagorean ---
  {
    rank: 147, id: 'pythagorean', name: 'Pythagorean theorem calculator', category: 'Calculators', icon: 'percent',
    description: 'Solve right-triangle hypotenuse or missing leg (a² + b² = c²) with area, perimeter, and angles.',
    tags: 'pythagorean theorem right triangle hypotenuse leg trigonometry geometry calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = n => String(cz(Number(cz(n).toFixed(6))));

  function calculate(input, mode = 'Find Hypotenuse (a, b)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "a, b" (legs) or "a, c" (leg and hypotenuse).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "a, b" or "a, c".');
    const [x, y] = parts.map(p => {
      if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(p)) throw new Error('Invalid number: "' + p + '".');
      return Number(p);
    });
    if (x <= 0 || y <= 0) throw new Error('Side lengths must be greater than 0.');
    let a, b, c;
    if (mode === 'Find Missing Leg (a, c)') {
      if (y <= x) throw new Error('Hypotenuse c must be strictly greater than leg a.');
      a = x; c = y; b = Math.sqrt(c * c - a * a);
    } else {
      a = x; b = y; c = Math.hypot(a, b);
    }
    const angleA = (Math.atan2(a, b) * 180) / Math.PI;
    return { a: cz(a), b: cz(b), c: cz(c), area: cz(0.5 * a * b), perimeter: cz(a + b + c), angleA: cz(angleA), angleB: cz(90 - angleA) };
  }

  function format(input, mode = 'Find Hypotenuse (a, b)') {
    const r = calculate(input, mode);
    return [
      'Leg a            : ' + fmt(r.a),
      'Leg b            : ' + fmt(r.b),
      'Hypotenuse c     : ' + fmt(r.c),
      'Area             : ' + fmt(r.area),
      'Perimeter        : ' + fmt(r.perimeter),
      'Angles (A, B, C) : ' + Number(r.angleA.toFixed(2)) + '°, ' + Number(r.angleB.toFixed(2)) + '°, 90°'
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '3, 4',
      modes: ['Find Hypotenuse (a, b)', 'Find Missing Leg (a, c)'],
      code: true,
      placeholder: 'Enter "a, b" (3, 4) or "a, c" in leg mode (3, 5)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('pythagorean solves hypotenuse and missing leg accurately', () => {
  const h = calculate('3, 4');
  assert.equal(h.c, 5);
  assert.equal(h.area, 6);
  const leg = calculate('5, 13', 'Find Missing Leg (a, c)');
  assert.equal(leg.b, 12);
  assert.match(format('3, 4'), /Hypotenuse c\s+: 5/);
  assert.throws(() => calculate('5, 5', 'Find Missing Leg (a, c)'), /strictly greater/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 148: quadratic-solver ---
  {
    rank: 148, id: 'quadratic-solver', name: 'Quadratic equation solver', category: 'Calculators', icon: 'percent',
    description: 'Solve ax² + bx + c = 0 for real, repeated, or complex conjugate roots, discriminant, and vertex.',
    tags: 'quadratic equation solver roots complex discriminant parabola algebra calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fmt = n => String(cz(Number(cz(n).toFixed(6))));

  function solve(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter coefficients "a, b, c" for ax² + bx + c = 0 (e.g., 1, -3, 2).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 3) throw new Error('Enter 3 coefficients: "a, b, c" (e.g., 1, -3, 2).');
    const [a, b, c] = parts.map(p => {
      const s = p.replace(/^[abc]\\s*[:=]\\s*/i, '').trim();
      if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?$/.test(s)) throw new Error('Invalid coefficient: "' + p + '".');
      return Number(s);
    });
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) throw new Error('Coefficients must be finite.');
    if (a === 0) throw new Error('Coefficient "a" must be non-zero for a quadratic equation.');

    const disc = cz(b * b - 4 * a * c);
    const vx = cz(-b / (2 * a));
    const vy = cz(a * vx * vx + b * vx + c);

    if (disc > 0) {
      const sqrtD = Math.sqrt(disc);
      const q = -0.5 * (b + (b >= 0 ? sqrtD : -sqrtD));
      const r1 = cz(q !== 0 ? q / a : (-b + sqrtD) / (2 * a));
      const r2 = cz(q !== 0 ? c / q : (-b - sqrtD) / (2 * a));
      const roots = [r1, r2].sort((x, y) => y - x);
      return { a, b, c, discriminant: disc, kind: 'real', roots, vertex: [vx, vy] };
    }
    if (disc === 0) {
      return { a, b, c, discriminant: 0, kind: 'repeated', roots: [vx], vertex: [vx, vy] };
    }
    const imag = cz(Math.sqrt(-disc) / (2 * Math.abs(a)));
    return {
      a, b, c, discriminant: disc, kind: 'complex',
      real: vx, imag,
      rootsText: [fmt(vx) + ' + ' + fmt(imag) + 'i', fmt(vx) + ' - ' + fmt(imag) + 'i'],
      vertex: [vx, vy]
    };
  }

  function format(input, mode = 'Summary') {
    const r = solve(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const lines = [
      'Equation         : ' + fmt(r.a) + 'x² + ' + fmt(r.b) + 'x + ' + fmt(r.c) + ' = 0',
      'Discriminant (Δ) : ' + fmt(r.discriminant),
      'Vertex (h, k)    : (' + fmt(r.vertex[0]) + ', ' + fmt(r.vertex[1]) + ')'
    ];
    if (r.kind === 'real') {
      lines.push('Root type        : Two distinct real roots');
      lines.push('x₁               : ' + fmt(r.roots[0]));
      lines.push('x₂               : ' + fmt(r.roots[1]));
    } else if (r.kind === 'repeated') {
      lines.push('Root type        : One repeated real root');
      lines.push('x                : ' + fmt(r.roots[0]));
    } else {
      lines.push('Root type        : Complex conjugate roots');
      lines.push('x₁               : ' + r.rootsText[0]);
      lines.push('x₂               : ' + r.rootsText[1]);
    }
    return lines.join('\\n');
  }

  return {
    MAX_INPUT_BYTES, solve, format,
    panelConfig: {
      sample: '1, -3, 2',
      modes: ['Summary', 'JSON'],
      code: true,
      placeholder: 'Enter "a, b, c" for ax² + bx + c = 0 (e.g., 1, -3, 2 or 1, 2, 5)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { solve, format, MAX_INPUT_BYTES } = require('./core.js');

test('quadratic-solver handles real, repeated, and complex conjugate roots', () => {
  const real = solve('1, -3, 2');
  assert.equal(real.kind, 'real');
  assert.deepEqual(real.roots, [2, 1]);

  const rep = solve('1, -4, 4');
  assert.equal(rep.kind, 'repeated');
  assert.deepEqual(rep.roots, [2]);

  const cplx = solve('1, 2, 5');
  assert.equal(cplx.kind, 'complex');
  assert.equal(cplx.discriminant, -16);
  assert.equal(cplx.real, -1);
  assert.equal(cplx.imag, 2);
  assert.deepEqual(cplx.rootsText, ['-1 + 2i', '-1 - 2i']);

  assert.match(format('1, 2, 5'), /-1 \+ 2i/);
  assert.equal(JSON.parse(format('1, 2, 5', 'JSON')).kind, 'complex');
  assert.throws(() => solve('0, 2, 1'), /must be non-zero/);
  assert.throws(() => solve('<b>sample</b>'), /3 coefficients/);
  assert.throws(() => solve('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 149: ohms-law ---
  {
    rank: 149, id: 'ohms-law', name: "Ohm's law calculator", category: 'Calculators', icon: 'percent',
    description: 'Solve voltage (V), current (I), resistance (R), and power (P) from any two known values with SI prefixes.',
    tags: 'ohms law voltage current resistance power v i r p electronics circuit calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const PREFIX = Object.assign(Object.create(null), { n: 1e-9, u: 1e-6, 'µ': 1e-6, m: 1e-3, '': 1, k: 1e3, M: 1e6, G: 1e9 });
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function fmtEng(val, unit) {
    const c = cz(val);
    const a = Math.abs(c);
    if (a === 0) return '0 ' + unit;
    if (a >= 1e6) return Number((c / 1e6).toFixed(4)) + ' M' + unit;
    if (a >= 1e3) return Number((c / 1e3).toFixed(4)) + ' k' + unit;
    if (a < 1e-3) return Number((c * 1e6).toFixed(4)) + ' µ' + unit;
    if (a < 1) return Number((c * 1e3).toFixed(4)) + ' m' + unit;
    return Number(c.toFixed(6)) + ' ' + unit;
  }

  function parseVal(raw, unitChars) {
    const m = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?)\\s*([nuµmkMG]?)([a-zA-ZΩ]*)$/.exec(raw.trim());
    if (!m) throw new Error('Invalid electrical value: "' + raw + '".');
    const n = Number(m[1]);
    if (!Number.isFinite(n)) throw new Error('Value must be finite.');
    const p = m[2] === 'm' && m[3] === '' ? 'm' : m[2];
    const mult = PREFIX[p] !== undefined ? PREFIX[p] : (PREFIX[p.toLowerCase()] || 1);
    if (m[3] && !unitChars.includes(m[3].toLowerCase())) {
      throw new Error('Unexpected unit "' + m[2] + m[3] + '".');
    }
    return cz(n * mult);
  }

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter any 2 of V, I, R, P (e.g., V=12, R=470 or V=5, I=20mA).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Provide exactly 2 known values from V, I, R, P (e.g., V=12, R=470).');

    const known = Object.create(null);
    const unitHint = { v: ['v', 'volt', 'volts'], i: ['a', 'amp', 'amps'], r: ['ohm', 'ohms', 'ω', 'r'], p: ['w', 'watt', 'watts'] };
    for (const part of parts) {
      const kv = /^([virpVIRP])\\s*[:=]\\s*(.+)$/.exec(part);
      if (!kv) throw new Error('Use key=value format with V, I, R, or P (e.g., V=12, R=470).');
      const k = kv[1].toLowerCase();
      if (known[k] !== undefined) throw new Error('Duplicate parameter "' + k.toUpperCase() + '".');
      known[k] = parseVal(kv[2], unitHint[k]);
    }

    let V = known.v, I = known.i, R = known.r, P = known.p;
    if (R !== undefined && R <= 0) throw new Error('Resistance R must be greater than 0 Ω.');
    if (P !== undefined && P < 0) throw new Error('Power P cannot be negative.');

    if (V !== undefined && I !== undefined) {
      if (I === 0) throw new Error('Current I cannot be 0 when solving for resistance.');
      R = V / I; P = V * I;
      if (R < 0) throw new Error('Voltage and current must share the same sign for passive resistance.');
    } else if (V !== undefined && R !== undefined) {
      I = V / R; P = (V * V) / R;
    } else if (I !== undefined && R !== undefined) {
      V = I * R; P = I * I * R;
    } else if (P !== undefined && V !== undefined) {
      if (V === 0) throw new Error('Voltage V cannot be 0 when solving from P and V.');
      I = P / V; R = (V * V) / P;
      if (!Number.isFinite(R)) throw new Error('Power P must be > 0 to solve for resistance.');
    } else if (P !== undefined && I !== undefined) {
      if (I === 0) throw new Error('Current I cannot be 0 when solving from P and I.');
      V = P / I; R = P / (I * I);
    } else {
      V = Math.sqrt(P * R); I = Math.sqrt(P / R);
    }

    if (![V, I, R, P].every(Number.isFinite)) throw new Error('Calculated values exceed safe numeric limits.');
    return { V: cz(V), I: cz(I), R: cz(R), P: cz(P) };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Voltage (V)      : ' + fmtEng(r.V, 'V') + ' (' + Number(r.V.toFixed(6)) + ' V)',
      'Current (I)      : ' + fmtEng(r.I, 'A') + ' (' + Number(r.I.toFixed(6)) + ' A)',
      'Resistance (R)   : ' + fmtEng(r.R, 'Ω') + ' (' + Number(r.R.toFixed(6)) + ' Ω)',
      'Power (P)        : ' + fmtEng(r.P, 'W') + ' (' + Number(r.P.toFixed(6)) + ' W)'
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: 'V=12, R=470',
      modes: ['Solve V, I, R, P'],
      code: true,
      placeholder: 'Enter any 2 of V, I, R, P (e.g., V=12, R=470 or V=5, I=20mA)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('ohms-law solves all 6 parameter pairs with SI prefixes accurately', () => {
  const vr = calculate('V=12, R=4');
  assert.equal(vr.I, 3); assert.equal(vr.P, 36);

  const vi = calculate('V=5, I=20mA');
  assert.equal(vi.R, 250); assert.equal(vi.P, 0.1);

  const ir = calculate('I=2A, R=1k');
  assert.equal(ir.V, 2000); assert.equal(ir.P, 4000);

  const pv = calculate('P=60, V=120');
  assert.equal(pv.I, 0.5); assert.equal(pv.R, 240);

  const pi = calculate('P=100, I=5');
  assert.equal(pi.V, 20); assert.equal(pi.R, 4);

  const pr = calculate('P=16, R=4');
  assert.equal(pr.V, 8); assert.equal(pr.I, 2);

  assert.match(format('V=12, R=470'), /Voltage \(V\)\s+: 12 V/);
  assert.throws(() => calculate('V=12, R=0'), /greater than 0/);
  assert.throws(() => calculate('V=12'), /exactly 2/);
  assert.throws(() => calculate('<b>sample</b>'), /exactly 2/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 150: resistor-color-code ---
  {
    rank: 150, id: 'resistor-color-code', name: 'Resistor color code', category: 'Calculators', icon: 'tag',
    description: 'Decode 4-band and 5-band resistor color bands to ohms + tolerance, or encode ohms to color bands.',
    tags: 'resistor color code bands ohms tolerance electronics 4-band 5-band calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const COLORS = ['black','brown','red','orange','yellow','green','blue','violet','grey','white'];
  const DIGIT = Object.assign(Object.create(null), {
    black: 0, brown: 1, red: 2, orange: 3, yellow: 4, green: 5, blue: 6, violet: 7, purple: 7, grey: 8, gray: 8, white: 9
  });
  const MULT = Object.assign(Object.create(null), {
    black: 1, brown: 10, red: 100, orange: 1e3, yellow: 1e4, green: 1e5, blue: 1e6, violet: 1e7, purple: 1e7,
    grey: 1e8, gray: 1e8, white: 1e9, gold: 0.1, silver: 0.01
  });
  const TOL = Object.assign(Object.create(null), {
    brown: 1, red: 2, green: 0.5, blue: 0.25, violet: 0.1, purple: 0.1, grey: 0.05, gray: 0.05, gold: 5, silver: 10
  });

  function fmtOhms(r) {
    if (r >= 1e6) return Number((r / 1e6).toFixed(4)) + ' MΩ';
    if (r >= 1e3) return Number((r / 1e3).toFixed(4)) + ' kΩ';
    return Number(r.toFixed(4)) + ' Ω';
  }

  function decode(input) {
    const bands = input.toLowerCase().split(/[\\s,;\\-]+/).filter(Boolean);
    if (bands.length !== 4 && bands.length !== 5) {
      throw new Error('Enter 4 or 5 color bands (e.g., brown, black, red, gold).');
    }
    const sigCount = bands.length === 4 ? 2 : 3;
    let sig = 0;
    for (let i = 0; i < sigCount; i++) {
      if (DIGIT[bands[i]] === undefined) throw new Error('Invalid digit color "' + bands[i] + '" at band ' + (i + 1) + '.');
      sig = sig * 10 + DIGIT[bands[i]];
    }
    const mult = MULT[bands[sigCount]];
    if (mult === undefined) throw new Error('Invalid multiplier color "' + bands[sigCount] + '".');
    const tol = TOL[bands[sigCount + 1]];
    if (tol === undefined) throw new Error('Invalid tolerance color "' + bands[sigCount + 1] + '".');
    const ohms = sig * mult;
    return {
      kind: 'decode', bands: bands.length, ohms, formatted: fmtOhms(ohms),
      tolerancePct: tol, minOhms: ohms * (1 - tol / 100), maxOhms: ohms * (1 + tol / 100)
    };
  }

  function encode(input) {
    const m = /^(\\d+(?:\\.\\d+)?)\\s*([kKmM]?)\\s*(?:ohm|ohms|ω)?$/i.exec(input.trim());
    if (!m) throw new Error('Enter a resistance value (e.g., 470, 4.7k, or 1M).');
    const scale = m[2].toLowerCase() === 'k' ? 1e3 : m[2].toLowerCase() === 'm' ? 1e6 : 1;
    const ohms = Number(m[1]) * scale;
    if (!Number.isFinite(ohms) || ohms < 0.1 || ohms > 9.99e11) {
      throw new Error('Resistance must be between 0.1 Ω and 999 GΩ.');
    }
    const makeBands = (digits) => {
      const exp = Math.floor(Math.log10(ohms)) - (digits - 1);
      let mant = Math.round(ohms / Math.pow(10, exp));
      let e = exp;
      if (mant >= Math.pow(10, digits)) { mant = Math.round(mant / 10); e += 1; }
      const multName = e === -1 ? 'gold' : e === -2 ? 'silver' : COLORS[e];
      if (!multName) return null;
      const dStr = String(mant).padStart(digits, '0');
      return [...dStr].map(ch => COLORS[Number(ch)]).concat([multName, digits === 2 ? 'gold' : 'brown']);
    };
    return { kind: 'encode', ohms, formatted: fmtOhms(ohms), band4: makeBands(2), band5: makeBands(3) };
  }

  function calculate(input, mode = 'Auto') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter color bands (brown, black, red, gold) or ohms (4.7k).');
    if (mode === 'Ohms → Color Bands') return encode(t);
    if (mode === 'Color Bands → Ohms') return decode(t);
    return /^\\d/.test(t) ? encode(t) : decode(t);
  }

  function format(input, mode = 'Auto') {
    const r = calculate(input, mode);
    if (r.kind === 'encode') {
      return [
        'Resistance       : ' + r.formatted,
        '4-band (±5%)     : ' + (r.band4 ? r.band4.join(' - ') : 'N/A'),
        '5-band (±1%)     : ' + (r.band5 ? r.band5.join(' - ') : 'N/A')
      ].join('\\n');
    }
    return [
      'Resistance       : ' + r.formatted + ' ±' + r.tolerancePct + '%',
      'Exact value      : ' + r.ohms + ' Ω',
      'Min value        : ' + fmtOhms(r.minOhms),
      'Max value        : ' + fmtOhms(r.maxOhms)
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: 'yellow, violet, brown, gold',
      modes: ['Auto', 'Color Bands → Ohms', 'Ohms → Color Bands'],
      code: true,
      placeholder: 'Enter bands (yellow, violet, brown, gold) or ohms (4.7k)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('resistor-color-code decodes 4/5 bands and encodes ohms accurately', () => {
  const b4 = calculate('yellow, violet, brown, gold');
  assert.equal(b4.ohms, 470);
  assert.equal(b4.tolerancePct, 5);

  const b5 = calculate('red, violet, green, brown, brown');
  assert.equal(b5.ohms, 2750);
  assert.equal(b5.tolerancePct, 1);

  const enc = calculate('4.7k');
  assert.deepEqual(enc.band4, ['yellow', 'violet', 'red', 'gold']);

  assert.match(format('yellow, violet, brown, gold'), /470 Ω ±5%/);
  assert.throws(() => calculate('pink, black, red, gold'), /Invalid digit color/);
  assert.throws(() => calculate('<b>sample</b>'), /4 or 5 color bands/);
  assert.throws(() => calculate('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 151: led-resistor ---
  {
    rank: 151, id: 'led-resistor', name: 'LED series resistor calculator', category: 'Calculators', icon: 'percent',
    description: 'Compute LED current-limiting resistor, nearest E24 standard value, actual current, and power rating.',
    tags: 'led resistor current limiting forward voltage e24 electronics circuit calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const E24 = [1.0,1.1,1.2,1.3,1.5,1.6,1.8,2.0,2.2,2.4,2.7,3.0,3.3,3.6,3.9,4.3,4.7,5.1,5.6,6.2,6.8,7.5,8.2,9.1];
  const RATINGS = [0.125, 0.25, 0.5, 1, 2, 5, 10];
  const encoder = new TextEncoder();

  function nextE24(ohms) {
    const exp = Math.floor(Math.log10(ohms));
    const base = Math.pow(10, exp);
    for (const v of E24) {
      const cand = Number((v * base).toPrecision(6));
      if (cand >= ohms - 1e-9) return cand;
    }
    return Number((10 * base).toPrecision(6));
  }

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "Vs(V), Vf(V), If(mA)" (optional 4th: series LED count), e.g., 5, 2.0, 20.');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 3 || parts.length > 4) throw new Error('Enter 3 or 4 values: "Vs, Vf, If(mA)" [, count].');
    const [vs, vf, ifMa, count = 1] = parts.map(p => {
      const s = p.replace(/^[a-zA-Z ]*[:=]\\s*/, '').replace(/(?:v|mv|ma)$/i, '').trim();
      if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) throw new Error('Invalid number: "' + p + '".');
      return Number(s);
    });
    if (!Number.isInteger(count) || count < 1 || count > 100) throw new Error('LED count must be an integer between 1 and 100.');
    if (vs <= 0 || vf <= 0 || ifMa <= 0) throw new Error('Voltages and current must be greater than 0.');
    const drop = vs - vf * count;
    if (drop <= 0) throw new Error('Supply voltage Vs must exceed total LED forward voltage (' + (vf * count) + ' V).');
    const amps = ifMa / 1000;
    const exactOhms = drop / amps;
    const e24Ohms = nextE24(exactOhms);
    const actualMa = (drop / e24Ohms) * 1000;
    const powerW = (drop * drop) / e24Ohms;
    const recommendedW = RATINGS.find(w => w >= powerW * 2) || Math.ceil(powerW * 2);
    return {
      vs, vf, count, targetMa: ifMa,
      exactOhms: Number(exactOhms.toFixed(2)),
      e24Ohms,
      actualMa: Number(actualMa.toFixed(2)),
      powerMw: Number((powerW * 1000).toFixed(2)),
      recommendedWatts: recommendedW
    };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Exact resistor   : ' + r.exactOhms + ' Ω',
      'Next E24 value   : ' + r.e24Ohms + ' Ω',
      'Actual LED mA    : ' + r.actualMa + ' mA (target ' + r.targetMa + ' mA)',
      'Resistor power   : ' + r.powerMw + ' mW',
      'Min rating (2×)  : ' + r.recommendedWatts + ' W'
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '5, 2.0, 20',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "Vs(V), Vf(V), If(mA)" [, count] (e.g., 5, 2.0, 20)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('led-resistor computes exact ohms, E24 standard value, and power rating', () => {
  const r = calculate('5, 2.0, 20');
  assert.equal(r.exactOhms, 150);
  assert.equal(r.e24Ohms, 150);
  assert.equal(r.actualMa, 20);
  assert.equal(r.powerMw, 60);
  assert.equal(r.recommendedWatts, 0.125);
  assert.match(format('5, 2.0, 20'), /Next E24 value\s+: 150 Ω/);
  assert.throws(() => calculate('3, 3.3, 20'), /must exceed total LED/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 152: rc-time-constant ---
  {
    rank: 152, id: 'rc-time-constant', name: 'RC time constant calculator', category: 'Calculators', icon: 'percent',
    description: 'Compute RC time constant (τ = R·C), 5τ charge time, and -3 dB low-pass cutoff frequency with SI prefixes.',
    tags: 'rc time constant tau cutoff frequency low pass filter capacitor resistor electronics',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const R_MULT = Object.assign(Object.create(null), { '': 1, ohm: 1, ohms: 1, r: 1, k: 1e3, kohm: 1e3, m: 1e6, mohm: 1e6, g: 1e9 });
  const C_MULT = Object.assign(Object.create(null), { f: 1, mf: 1e-3, uf: 1e-6, 'µf': 1e-6, u: 1e-6, nf: 1e-9, n: 1e-9, pf: 1e-12, p: 1e-12, '': 1e-6 });

  function fmtEng(v, unit) {
    if (v >= 1e6) return Number((v / 1e6).toFixed(4)) + ' M' + unit;
    if (v >= 1e3) return Number((v / 1e3).toFixed(4)) + ' k' + unit;
    if (v >= 1) return Number(v.toFixed(6)) + ' ' + unit;
    if (v >= 1e-3) return Number((v * 1e3).toFixed(4)) + ' m' + unit;
    if (v >= 1e-6) return Number((v * 1e6).toFixed(4)) + ' µ' + unit;
    return Number((v * 1e9).toFixed(4)) + ' n' + unit;
  }

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "R, C" with SI prefixes (e.g., 10k, 100nF).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "R, C" (e.g., 10k, 100nF).');

    const rm = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?)\\s*([a-zA-ZΩ]*)$/.exec(parts[0].replace(/^[rR]\\s*[:=]\\s*/, ''));
    const cm = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?)\\s*([a-zA-Zµ]*)$/.exec(parts[1].replace(/^[cC]\\s*[:=]\\s*/, ''));
    if (!rm || !cm) throw new Error('Use valid R and C values (e.g., 10k, 100nF).');
    const rKey = rm[2].replace(/Ω/g, 'ohm').toLowerCase();
    const cKey = cm[2].toLowerCase();
    if (R_MULT[rKey] === undefined) throw new Error('Unknown resistance unit "' + rm[2] + '".');
    if (C_MULT[cKey] === undefined) throw new Error('Unknown capacitance unit "' + cm[2] + '". Use F, mF, uF, nF, or pF.');
    const ohms = Number(rm[1]) * R_MULT[rKey];
    const farads = Number(cm[1]) * C_MULT[cKey];
    if (!Number.isFinite(ohms) || !Number.isFinite(farads) || ohms <= 0 || farads <= 0) {
      throw new Error('Resistance and capacitance must be greater than 0.');
    }
    const tau = ohms * farads;
    const fc = 1 / (2 * Math.PI * tau);
    return { ohms, farads, tauSeconds: tau, fiveTauSeconds: 5 * tau, cutoffHz: fc };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Resistance (R)   : ' + fmtEng(r.ohms, 'Ω'),
      'Capacitance (C)  : ' + fmtEng(r.farads, 'F'),
      'Time const (τ)   : ' + fmtEng(r.tauSeconds, 's') + ' (63.2% charged)',
      'Full charge (5τ) : ' + fmtEng(r.fiveTauSeconds, 's') + ' (99.3% charged)',
      'Cutoff freq (fc) : ' + fmtEng(r.cutoffHz, 'Hz') + ' (-3 dB)'
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '10k, 100nF',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "R, C" (e.g., 10k, 100nF or 1M, 1uF)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('rc-time-constant computes tau, 5*tau, and -3dB cutoff accurately', () => {
  const r = calculate('10k, 100nF');
  assert.ok(Math.abs(r.tauSeconds - 0.001) < 1e-12);
  assert.ok(Math.abs(r.fiveTauSeconds - 0.005) < 1e-12);
  assert.ok(Math.abs(r.cutoffHz - 1000 / (2 * Math.PI)) < 1e-9);
  assert.match(format('10k, 100nF'), /1 ms/);
  assert.throws(() => calculate('0, 100nF'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 153: voltage-divider ---
  {
    rank: 153, id: 'voltage-divider', name: 'Voltage divider calculator', category: 'Calculators', icon: 'percent',
    description: 'Compute voltage divider Vout, attenuation ratio, divider current, power dissipation, and Thevenin Rth.',
    tags: 'voltage divider vout r1 r2 resistors thevenin electronics circuit calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const RM = Object.assign(Object.create(null), { '': 1, ohm: 1, ohms: 1, r: 1, k: 1e3, kohm: 1e3, m: 1e6, mohm: 1e6 });
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function parseR(raw) {
    const m = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?)\\s*([a-zA-ZΩ]*)$/.exec(raw.replace(/^[rR][12]?\\s*[:=]\\s*/, '').trim());
    if (!m) throw new Error('Invalid resistance: "' + raw + '".');
    const k = m[2].replace(/Ω/g, 'ohm').toLowerCase();
    if (RM[k] === undefined) throw new Error('Unknown resistance unit "' + m[2] + '".');
    return Number(m[1]) * RM[k];
  }

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "Vin, R1, R2" (e.g., 12, 10k, 10k).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 3) throw new Error('Enter 3 values: "Vin, R1, R2" (e.g., 12, 10k, 10k).');
    const vStr = parts[0].replace(/^v(?:in)?\\s*[:=]\\s*/i, '').replace(/v$/i, '').trim();
    if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?$/.test(vStr)) throw new Error('Invalid Vin value.');
    const vin = Number(vStr), r1 = parseR(parts[1]), r2 = parseR(parts[2]);
    if (!Number.isFinite(vin) || !Number.isFinite(r1) || !Number.isFinite(r2)) throw new Error('Values must be finite.');
    if (r1 < 0 || r2 < 0 || r1 + r2 <= 0) throw new Error('Resistors must be >= 0 with R1 + R2 > 0.');
    const ratio = r2 / (r1 + r2);
    const vout = vin * ratio;
    const currentA = vin / (r1 + r2);
    const rth = (r1 * r2) / (r1 + r2);
    return {
      vin: cz(vin), r1: cz(r1), r2: cz(r2),
      vout: cz(vout), ratio: cz(ratio),
      currentMa: cz(currentA * 1000),
      powerR1Mw: cz(currentA * currentA * r1 * 1000),
      powerR2Mw: cz(currentA * currentA * r2 * 1000),
      theveninOhms: cz(rth)
    };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Output (Vout)    : ' + Number(r.vout.toFixed(6)) + ' V',
      'Ratio (Vout/Vin) : ' + Number(r.ratio.toFixed(6)) + ' (' + Number((r.ratio * 100).toFixed(2)) + '%)',
      'Divider current  : ' + Number(r.currentMa.toFixed(4)) + ' mA',
      'Power (R1 / R2)  : ' + Number(r.powerR1Mw.toFixed(4)) + ' mW / ' + Number(r.powerR2Mw.toFixed(4)) + ' mW',
      'Thevenin Rth     : ' + Number(r.theveninOhms.toFixed(4)) + ' Ω'
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '12, 10k, 10k',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "Vin, R1, R2" (e.g., 12, 10k, 10k or 5, 1k, 2k)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('voltage-divider computes Vout, current, power, and Rth accurately', () => {
  const r = calculate('12, 10k, 10k');
  assert.equal(r.vout, 6);
  assert.equal(r.ratio, 0.5);
  assert.equal(r.currentMa, 0.6);
  assert.equal(r.theveninOhms, 5000);
  assert.match(format('12, 10k, 10k'), /Output \(Vout\)\s+: 6 V/);
  assert.throws(() => calculate('12, 0, 0'), /R1 \+ R2 > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 154: decibel-calculator ---
  {
    rank: 154, id: 'decibel-calculator', name: 'Decibel (dB / dBm) calculator', category: 'Calculators', icon: 'percent',
    description: 'Convert power ratios, voltage/amplitude ratios, dBm, and milliwatts/watts using exact 10·log₁₀ / 20·log₁₀.',
    tags: 'decibel db dbm gain attenuation power voltage ratio rf audio electronics calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fmt = n => String(cz(Number(cz(n).toFixed(6))));

  function calculate(input, mode = 'dB → Ratios') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter a value (e.g., 3, 20 dBm, or ratio 2).');
    const s = t.replace(/(?:dbm|db|mw|w)$/i, '').replace(/,/g, '').trim();
    if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?$/.test(s)) throw new Error('Enter a valid finite number.');
    const v = Number(s);
    if (!Number.isFinite(v)) throw new Error('Enter a finite number.');

    if (mode === 'Power Ratio → dB') {
      if (v <= 0) throw new Error('Power ratio must be greater than 0.');
      return { mode, ratio: v, db: cz(10 * Math.log10(v)) };
    }
    if (mode === 'Voltage Ratio → dB') {
      if (v <= 0) throw new Error('Voltage ratio must be greater than 0.');
      return { mode, ratio: v, db: cz(20 * Math.log10(v)) };
    }
    if (mode === 'dBm → mW / W') {
      const mw = Math.pow(10, v / 10);
      if (!Number.isFinite(mw)) throw new Error('dBm value out of numeric range.');
      return { mode, dbm: cz(v), mw: cz(mw), watts: cz(mw / 1000) };
    }
    if (mode === 'mW → dBm') {
      if (v <= 0) throw new Error('Power in mW must be greater than 0.');
      return { mode, mw: v, watts: cz(v / 1000), dbm: cz(10 * Math.log10(v)) };
    }
    const powerRatio = Math.pow(10, v / 10);
    const voltageRatio = Math.pow(10, v / 20);
    if (!Number.isFinite(powerRatio)) throw new Error('dB value out of numeric range.');
    return { mode, db: cz(v), powerRatio: cz(powerRatio), voltageRatio: cz(voltageRatio) };
  }

  function format(input, mode = 'dB → Ratios') {
    const r = calculate(input, mode);
    if (mode === 'Power Ratio → dB') {
      return ['Power ratio      : ' + fmt(r.ratio) + '×', 'Gain / loss (dB) : ' + fmt(r.db) + ' dB'].join('\\n');
    }
    if (mode === 'Voltage Ratio → dB') {
      return ['Voltage ratio    : ' + fmt(r.ratio) + '×', 'Gain / loss (dB) : ' + fmt(r.db) + ' dB'].join('\\n');
    }
    if (mode === 'dBm → mW / W' || mode === 'mW → dBm') {
      return ['Level (dBm)      : ' + fmt(r.dbm) + ' dBm', 'Milliwatts (mW)  : ' + fmt(r.mw) + ' mW', 'Watts (W)        : ' + fmt(r.watts) + ' W'].join('\\n');
    }
    return [
      'Decibels (dB)    : ' + fmt(r.db) + ' dB',
      'Power ratio      : ' + fmt(r.powerRatio) + '×',
      'Voltage ratio    : ' + fmt(r.voltageRatio) + '×'
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '3',
      modes: ['dB → Ratios', 'Power Ratio → dB', 'Voltage Ratio → dB', 'dBm → mW / W', 'mW → dBm'],
      code: true,
      placeholder: 'Enter dB, ratio, dBm, or mW (e.g., 3, 20, or 100)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('decibel-calculator computes dB, ratios, and dBm accurately', () => {
  const r = calculate('10');
  assert.equal(r.powerRatio, 10);
  assert.ok(Math.abs(r.voltageRatio - Math.sqrt(10)) < 1e-10);
  assert.equal(calculate('100', 'Power Ratio → dB').db, 20);
  assert.equal(calculate('10', 'Voltage Ratio → dB').db, 20);
  assert.equal(calculate('30', 'dBm → mW / W').watts, 1);
  assert.equal(calculate('1000', 'mW → dBm').dbm, 30);
  assert.match(format('3'), /Power ratio/);
  assert.throws(() => calculate('0', 'Power Ratio → dB'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /valid finite number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 155: ideal-weight ---
  {
    rank: 155, id: 'ideal-weight', name: 'Ideal body weight calculator', category: 'Calculators', icon: 'percent',
    description: 'Estimate ideal body weight with Devine, Robinson, Miller, and Hamwi formulas plus healthy BMI range.',
    tags: 'ideal weight devine robinson miller hamwi bmi health fitness calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const KG_TO_LB = 1 / 0.45359237;
  const rnd = n => Number(n.toFixed(1));

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "height=175cm, sex=male" (or height in inches, e.g., height=70in, sex=female).');
    const fields = Object.create(null);
    for (const part of t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean)) {
      const kv = /^([a-zA-Z]+)\\s*[:=]\\s*(.+)$/.exec(part);
      if (!kv) throw new Error('Use key=value format (e.g., height=175, sex=male).');
      fields[kv[1].toLowerCase()] = kv[2].trim();
    }
    if (!fields.height || !fields.sex) throw new Error('Provide both "height" and "sex" (e.g., height=175, sex=male).');
    const hm = /^(\\d+(?:\\.\\d+)?)\\s*(cm|in|m)?$/i.exec(fields.height);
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
    ].join('\\n');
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
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('ideal-weight computes Devine, Robinson, Miller, Hamwi, and BMI range', () => {
  const r = calculate('height=175, sex=male');
  assert.ok(r.devineKg > 68 && r.devineKg < 72);
  assert.equal(r.bmiHealthyKg[0], 56.7);
  assert.match(format('height=175, sex=male'), /Devine formula/);
  assert.throws(() => calculate('height=50, sex=male'), /120 and 240 cm/);
  assert.throws(() => calculate('<b>sample</b>'), /key=value/);
  assert.throws(() => calculate('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 156: body-fat ---
  {
    rank: 156, id: 'body-fat', name: 'Body fat % (US Navy) calculator', category: 'Calculators', icon: 'percent',
    description: 'Estimate body fat percentage and ACE fitness category using the US Navy circumference method.',
    tags: 'body fat percentage us navy waist neck hip fitness health calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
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
    const m = /^(\\d+(?:\\.\\d+)?)\\s*(cm|in)?$/i.exec(raw.trim());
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
    for (const part of t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean)) {
      const kv = /^([a-zA-Z_]+)\\s*[:=]\\s*(.+)$/.exec(part);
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
    ].join('\\n');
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
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('body-fat computes US Navy body fat % for male and female', () => {
  const m = calculate('sex=male, height=175, neck=38, waist=85');
  assert.ok(m.bodyFatPct > 14 && m.bodyFatPct < 18);
  assert.equal(m.category, 'Fitness');

  const f = calculate('sex=female, height=165, neck=33, waist=72, hip=96');
  assert.ok(f.bodyFatPct > 20 && f.bodyFatPct < 30);

  assert.match(format('sex=male, height=175, neck=38, waist=85'), /US Navy/);
  assert.throws(() => calculate('sex=male, height=175, neck=50, waist=45'), /must exceed neck/);
  assert.throws(() => calculate('sex=female, height=165, neck=33, waist=72'), /requires "hip"/);
  assert.throws(() => calculate('<b>sample</b>'), /key=value/);
  assert.throws(() => calculate('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 157: water-intake ---
  {
    rank: 157, id: 'water-intake', name: 'Daily water intake calculator', category: 'Calculators', icon: 'percent',
    description: 'Estimate daily hydration targets in liters, mL, fl oz, and glasses from body weight and exercise minutes.',
    tags: 'water intake hydration liters ounces weight exercise health fitness calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const KG_PER_LB = 0.45359237;
  const ML_PER_FLOZ = 29.5735295625;

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter weight and optional exercise minutes (e.g., 70 kg, 45 min or 154 lb).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 1 || parts.length > 2) throw new Error('Enter "weight" or "weight, exerciseMinutes" (e.g., 70 kg, 45 min).');

    const wm = /^(\\d+(?:\\.\\d+)?)\\s*(kg|lb|lbs)?$/i.exec(parts[0].replace(/^weight\\s*[:=]\\s*/i, ''));
    if (!wm) throw new Error('Enter a valid weight (e.g., 70 kg or 154 lb).');
    const wUnit = (wm[2] || 'kg').toLowerCase();
    const weightKg = wUnit.startsWith('lb') ? Number(wm[1]) * KG_PER_LB : Number(wm[1]);
    if (weightKg < 15 || weightKg > 400) throw new Error('Weight must be between 15 and 400 kg (33–880 lb).');

    let exerciseMin = 0;
    if (parts.length === 2) {
      const em = /^(\\d+(?:\\.\\d+)?)\\s*(?:min|mins|m)?$/i.exec(parts[1].replace(/^exercise\\s*[:=]\\s*/i, ''));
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
    ].join('\\n');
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
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('water-intake calculates daily liters, mL, fl oz, and glasses', () => {
  const r = calculate('70 kg, 30 min');
  assert.equal(r.totalMl, 2805);
  assert.equal(r.liters, 2.81);
  assert.match(format('70 kg, 45 min'), /Daily target \(L\)/);
  assert.throws(() => calculate('5 kg'), /15 and 400 kg/);
  assert.throws(() => calculate('<b>sample</b>'), /valid weight/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 158: pace-calculator ---
  {
    rank: 158, id: 'pace-calculator', name: 'Running pace & split calculator', category: 'Calculators', icon: 'percent',
    description: 'Compute running pace per km and mile, speed, and projected 5K/10K/Half/Marathon finish times.',
    tags: 'running pace split marathon 5k 10k km mile speed jogging fitness calculator',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const KM_PER_MI = 1.609344;
  const encoder = new TextEncoder();
  const PRESET_KM = Object.assign(Object.create(null), { '5k': 5, '10k': 10, half: 21.0975, 'half marathon': 21.0975, marathon: 42.195 });

  function parseTimeSec(raw) {
    const parts = raw.trim().split(':');
    if (parts.length < 2 || parts.length > 3) throw new Error('Use mm:ss or hh:mm:ss for time (e.g., 50:00 or 1:45:30).');
    const nums = parts.map(p => {
      if (!/^\\d+(?:\\.\\d+)?$/.test(p)) throw new Error('Invalid time segment "' + p + '".');
      return Number(p);
    });
    if (parts.length === 2) return nums[0] * 60 + nums[1];
    return nums[0] * 3600 + nums[1] * 60 + nums[2];
  }

  function fmtTime(sec) {
    const total = Math.round(sec);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = n => String(n).padStart(2, '0');
    return h > 0 ? h + ':' + pad(m) + ':' + pad(s) : m + ':' + pad(s);
  }

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "distance, time" (e.g., 10 km, 50:00 or marathon, 3:30:00).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "distance, time" (e.g., 10 km, 50:00).');

    const dRaw = parts[0].toLowerCase();
    let km;
    if (PRESET_KM[dRaw] !== undefined) {
      km = PRESET_KM[dRaw];
    } else {
      const dm = /^(\\d+(?:\\.\\d+)?)\\s*(km|mi|mile|miles|m)?$/.exec(dRaw);
      if (!dm) throw new Error('Enter distance in km, mi, m, or preset (5k, 10k, half, marathon).');
      const v = Number(dm[1]), u = dm[2] || 'km';
      km = u.startsWith('mi') ? v * KM_PER_MI : u === 'm' ? v / 1000 : v;
    }
    const sec = parseTimeSec(parts[1]);
    if (km <= 0 || sec <= 0) throw new Error('Distance and time must be greater than 0.');
    const secPerKm = sec / km;
    const secPerMi = secPerKm * KM_PER_MI;
    const kmh = km / (sec / 3600);
    return {
      distanceKm: Number(km.toFixed(4)),
      timeSec: sec,
      pacePerKm: fmtTime(secPerKm),
      pacePerMi: fmtTime(secPerMi),
      kmh: Number(kmh.toFixed(2)),
      mph: Number((kmh / KM_PER_MI).toFixed(2)),
      splits: { '5K': fmtTime(secPerKm * 5), '10K': fmtTime(secPerKm * 10), Half: fmtTime(secPerKm * 21.0975), Marathon: fmtTime(secPerKm * 42.195) }
    };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Pace (/km)       : ' + r.pacePerKm + ' /km',
      'Pace (/mi)       : ' + r.pacePerMi + ' /mi',
      'Speed            : ' + r.kmh + ' km/h (' + r.mph + ' mph)',
      '5K / 10K         : ' + r.splits['5K'] + ' / ' + r.splits['10K'],
      'Half / Marathon  : ' + r.splits.Half + ' / ' + r.splits.Marathon
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '10 km, 50:00',
      modes: ['Calculate Pace'],
      code: true,
      placeholder: 'Enter "distance, time" (e.g., 10 km, 50:00 or 5 mi, 40:00)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('pace-calculator computes pace/km, pace/mi, speed, and race splits', () => {
  const r = calculate('10 km, 50:00');
  assert.equal(r.pacePerKm, '5:00');
  assert.equal(r.kmh, 12);
  assert.equal(r.splits['5K'], '25:00');
  assert.match(format('10 km, 50:00'), /5:00 \/km/);
  assert.throws(() => calculate('0 km, 50:00'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },

  // --- 159: cooking-scaler ---
  {
    rank: 159, id: 'cooking-scaler', name: 'Recipe & cooking scaler', category: 'Calculators', icon: 'tag',
    description: 'Scale recipe ingredient quantities and fractions up or down by servings (from -> to) or multiplier.',
    tags: 'recipe cooking scaler servings fractions ingredients baking kitchen calculator',
    maxInputBytes: 4096,
    coreBody: `  const MAX_INPUT_BYTES = 4096;
  const encoder = new TextEncoder();

  function parseQty(str) {
    const mixed = /^(\\d+)\\s+(\\d+)\\/(\\d+)$/.exec(str);
    if (mixed) {
      const den = Number(mixed[3]);
      if (den === 0) throw new Error('Fraction denominator cannot be 0.');
      return Number(mixed[1]) + Number(mixed[2]) / den;
    }
    const frac = /^(\\d+)\\/(\\d+)$/.exec(str);
    if (frac) {
      const den = Number(frac[2]);
      if (den === 0) throw new Error('Fraction denominator cannot be 0.');
      return Number(frac[1]) / den;
    }
    return Number(str);
  }

  function fmtQty(n) {
    const clean = Math.abs(n) < 1e-12 ? 0 : n;
    const whole = Math.floor(clean + 1e-9);
    const rem = clean - whole;
    const fracs = [[1/8,'1/8'],[1/4,'1/4'],[1/3,'1/3'],[3/8,'3/8'],[1/2,'1/2'],[5/8,'5/8'],[2/3,'2/3'],[3/4,'3/4'],[7/8,'7/8']];
    if (rem < 0.02) return String(whole);
    if (rem > 0.98) return String(whole + 1);
    for (const [val, label] of fracs) {
      if (Math.abs(rem - val) < 0.015) return whole > 0 ? whole + ' ' + label : label;
    }
    return String(Number(clean.toFixed(2)));
  }

  function scaleRecipe(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 4,096 byte limit.');
    const lines = input.split(/\\r?\\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) throw new Error('Line 1: scale (e.g., "4 -> 6" or "2x"). Remaining lines: ingredients.');

    let factor;
    const arrow = /^(\\d+(?:\\.\\d+)?)\\s*(?:->|→|to)\\s*(\\d+(?:\\.\\d+)?)$/i.exec(lines[0]);
    const mult = /^(\\d+(?:\\.\\d+)?)\\s*[x×]$/i.exec(lines[0]);
    if (arrow) {
      const from = Number(arrow[1]), to = Number(arrow[2]);
      if (from <= 0 || to <= 0) throw new Error('Servings must be greater than 0.');
      factor = to / from;
    } else if (mult) {
      factor = Number(mult[1]);
      if (factor <= 0) throw new Error('Multiplier must be greater than 0.');
    } else {
      throw new Error('Line 1 must specify servings "4 -> 6" or multiplier "2x".');
    }

    const scaled = lines.slice(1).map(line => {
      const m = /^(\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:\\.\\d+)?)(\\s+.*)?$/.exec(line);
      if (!m) return line;
      const qty = parseQty(m[1]) * factor;
      return fmtQty(qty) + (m[2] || '');
    });
    return { factor: Number(factor.toFixed(4)), lines: scaled };
  }

  function format(input) {
    const r = scaleRecipe(input);
    return ['Scale factor: ' + r.factor + '×', ''].concat(r.lines).join('\\n');
  }

  return {
    MAX_INPUT_BYTES, scaleRecipe, format,
    panelConfig: {
      sample: '4 -> 6\\n2 cups flour\\n1/2 tsp salt\\n1 1/4 cups milk',
      modes: ['Scale Recipe'],
      code: true,
      placeholder: 'Line 1: "4 -> 6" or "2x", then one ingredient per line…',
      limitText: 'Up to 4,096 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { scaleRecipe, format, MAX_INPUT_BYTES } = require('./core.js');

test('cooking-scaler scales whole, decimal, and mixed fractions accurately', () => {
  const r = scaleRecipe('4 -> 6\n2 cups flour\n1/2 tsp salt\n1 1/4 cups milk');
  assert.equal(r.factor, 1.5);
  assert.deepEqual(r.lines, ['3 cups flour', '3/4 tsp salt', '1 7/8 cups milk']);

  const dbl = scaleRecipe('2x\n1/3 cup sugar');
  assert.deepEqual(dbl.lines, ['2/3 cup sugar']);
  assert.match(format('2x\n1 cup water'), /2 cup water/);
  assert.throws(() => scaleRecipe('0 -> 4\n1 cup'), /greater than 0/);
  assert.throws(() => scaleRecipe('<b>sample</b>'), /Line 1: scale/);
  assert.throws(() => scaleRecipe('2x\n' + '1 cup a\n'.repeat(600)), /4,096 byte limit/);
});
`
  },

  // --- 160: unit-price-compare ---
  {
    rank: 160, id: 'unit-price-compare', name: 'Unit price comparison calculator', category: 'Calculators', icon: 'tag',
    description: 'Compare product prices normalized per 100 g, kg, oz, L, or item count to find the best value.',
    tags: 'unit price compare grocery shopping best value per kg per oz savings calculator',
    maxInputBytes: 2048,
    coreBody: `  const MAX_INPUT_BYTES = 2048;
  const encoder = new TextEncoder();
  const UNIT_INFO = Object.assign(Object.create(null), {
    g: ['mass', 1], kg: ['mass', 1000], oz: ['mass', 28.349523125], lb: ['mass', 453.59237], lbs: ['mass', 453.59237],
    ml: ['vol', 1], l: ['vol', 1000], floz: ['vol', 29.5735295625], gal: ['vol', 3785.411784],
    ea: ['count', 1], ct: ['count', 1], count: ['count', 1], pcs: ['count', 1], pack: ['count', 1], '': ['count', 1]
  });

  function compare(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const lines = input.split(/\\r?\\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) throw new Error('Enter at least 2 items, one per line (e.g., "Brand A: $4.99 / 500g").');

    const items = [];
    let family = null;
    for (let i = 0; i < lines.length; i++) {
      let label = 'Item ' + (i + 1);
      let rest = lines[i];
      const colon = /^([^:]+):\\s*(.+)$/.exec(rest);
      if (colon) { label = colon[1].trim() || label; rest = colon[2].trim(); }
      const m = /^[$€£¥]?(\\d+(?:\\.\\d+)?)\\s*(?:\\/|per|,)\\s*(\\d+(?:\\.\\d+)?)\\s*([a-zA-Z ]*)$/.exec(rest);
      if (!m) throw new Error('Line ' + (i + 1) + ' must use "price / qty unit" (e.g., $4.99 / 500g).');
      const price = Number(m[1]), qty = Number(m[2]);
      const uKey = m[3].trim().toLowerCase().replace(/\\s+/g, '');
      const info = UNIT_INFO[uKey];
      if (!info) throw new Error('Unknown unit "' + m[3].trim() + '" on line ' + (i + 1) + '.');
      if (price < 0 || qty <= 0) throw new Error('Price must be >= 0 and quantity > 0 on line ' + (i + 1) + '.');
      if (family === null) family = info[0];
      else if (family !== info[0]) throw new Error('All compared items must use compatible units (' + family + ').');
      const baseQty = qty * info[1];
      const perDisplay = family === 'count' ? price / baseQty : (price / baseQty) * 100;
      items.push({ label, price, qty, unit: m[3].trim() || 'ea', unitPrice: Number(perDisplay.toFixed(4)) });
    }
    items.sort((a, b) => a.unitPrice - b.unitPrice);
    const best = items[0].unitPrice;
    const worst = items[items.length - 1].unitPrice;
    const savingsPct = worst > 0 ? Number((((worst - best) / worst) * 100).toFixed(2)) : 0;
    const perLabel = family === 'mass' ? '100 g' : family === 'vol' ? '100 mL' : '1 unit';
    return { family, perLabel, best: items[0], savingsPct, ranked: items };
  }

  function format(input) {
    const r = compare(input);
    const lines = [
      'Best value       : ' + r.best.label + ' (' + r.best.unitPrice.toFixed(4) + ' / ' + r.perLabel + ')',
      'Savings vs worst : ' + r.savingsPct + '%',
      '',
      'Ranked (best to worst)'
    ];
    for (let i = 0; i < r.ranked.length; i++) {
      const it = r.ranked[i];
      lines.push((i + 1) + '. ' + it.label.padEnd(14) + ' | ' + it.price.toFixed(2) + ' / ' + it.qty + ' ' + it.unit + ' → ' + it.unitPrice.toFixed(4) + ' per ' + r.perLabel);
    }
    return lines.join('\\n');
  }

  return {
    MAX_INPUT_BYTES, compare, format,
    panelConfig: {
      sample: 'Small: $4.99 / 500g\\nLarge: $7.49 / 1kg\\nBulk: $12.99 / 1.5kg',
      modes: ['Compare Prices'],
      code: true,
      placeholder: 'One item per line: "Brand A: $4.99 / 500g"',
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { compare, format, MAX_INPUT_BYTES } = require('./core.js');

test('unit-price-compare ranks mixed metric/imperial units and computes savings', () => {
  const r = compare('Small: $4.99 / 500g\nLarge: $7.49 / 1kg\nBulk: $12.99 / 1.5kg');
  assert.equal(r.best.label, 'Large');
  assert.equal(r.best.unitPrice, 0.749);
  assert.ok(r.savingsPct > 24 && r.savingsPct < 26);

  assert.match(format('A: $4 / 500g\nB: $6 / 1kg'), /Best value\s+: B/);
  assert.throws(() => compare('A: $4 / 500g\nB: $4 / 1L'), /compatible units/);
  assert.throws(() => compare('<b>sample</b>'), /at least 2 items/);
  assert.throws(() => compare('A: $1 / 1g\n'.repeat(250)), /2,048 byte limit/);
});
`
  }
];

function generateAll() {
  const generated = [];

  for (const spec of LINEAR_CONVERTERS) {
    const dir = path.join(ROOT_DIR, 'tools', 'converters', spec.id);
    writeLf(path.join(dir, 'meta.json'), buildMeta(spec));
    writeLf(path.join(dir, 'core.js'), buildLinearCore(spec));
    writeLf(path.join(dir, 'core.test.js'), buildLinearTest(spec));
    generated.push({ rank: spec.rank, id: spec.id, dir: `tools/converters/${spec.id}` });
  }

  for (const spec of SPECIAL_TOOLS) {
    const catSlug = spec.category === 'Converters' ? 'converters' : 'calculators';
    const dir = path.join(ROOT_DIR, 'tools', catSlug, spec.id);
    writeLf(path.join(dir, 'meta.json'), buildMeta(spec));
    writeLf(path.join(dir, 'core.js'), umdWrap(spec.id, spec.coreBody));
    writeLf(path.join(dir, 'core.test.js'), spec.testCode);
    generated.push({ rank: spec.rank, id: spec.id, dir: `tools/${catSlug}/${spec.id}` });
  }

  generated.sort((a, b) => a.rank - b.rank);
  if (generated.length !== 60) {
    throw new Error(`Expected 60 tools, generated ${generated.length}`);
  }
  for (let i = 0; i < 60; i++) {
    if (generated[i].rank !== 101 + i) {
      throw new Error(`Rank mismatch at index ${i}: expected ${101 + i}, got ${generated[i].rank}`);
    }
  }
  console.log(`Generated ${generated.length} Wave 4 Stream 1 tools (Ranks 101–160).`);
}

generateAll();

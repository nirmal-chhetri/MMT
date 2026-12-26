#!/usr/bin/env node
/**
 * Deterministic Wave 6 Software Factory — Stream A (Ranks 601–700, 100 Tier-3 Converters).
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
    tier: 3,
    template: 'text',
    module: `./tools/converters/${spec.id}/core.js`,
    route: `/tools/${spec.id}/`,
    maxInputBytes: 512,
    offline: true
  }, null, 2) + '\n';
}

/* ============================================================================
 * EXACT UNIT REGISTRY (SI / IEC / NIST / ISO)
 * ========================================================================== */
const PA_PER_PSI = (0.45359237 * 9.80665) / (0.0254 * 0.0254);
const PA_PER_TORR = 101325 / 760;
const W_PER_HP = 745.6998715822702;
const NM_PER_FTLB = 1.3558179483314004;
const NM_PER_INLB = NM_PER_FTLB / 12;
const L_PER_US_GAL = 3.785411784;
const L_PER_IMP_GAL = 4.54609;
const L_PER_CUFT = 28.316846592;
const L_PER_CUIN = 0.016387064;
const M3_PER_CUFT = 0.028316846592;
const M3_PER_CUYD = 0.764554857984;

const REG = {
  // Data size (base: bytes)
  bit: { label: 'Bits (b)', sym: 'b', factor: 0.125, aliases: ['b', 'bit', 'bits'] },
  B: { label: 'Bytes (B)', sym: 'B', factor: 1, aliases: ['B', 'byte', 'bytes'] },
  KB: { label: 'Kilobytes (KB)', sym: 'KB', factor: 1e3, aliases: ['kb', 'kilobyte', 'kilobytes'] },
  MB: { label: 'Megabytes (MB)', sym: 'MB', factor: 1e6, aliases: ['mb', 'megabyte', 'megabytes'] },
  GB: { label: 'Gigabytes (GB)', sym: 'GB', factor: 1e9, aliases: ['gb', 'gigabyte', 'gigabytes'] },
  TB: { label: 'Terabytes (TB)', sym: 'TB', factor: 1e12, aliases: ['tb', 'terabyte', 'terabytes'] },
  KiB: { label: 'Kibibytes (KiB)', sym: 'KiB', factor: 1024, aliases: ['kib', 'kibibyte', 'kibibytes'] },
  MiB: { label: 'Mebibytes (MiB)', sym: 'MiB', factor: 1024 ** 2, aliases: ['mib', 'mebibyte', 'mebibytes'] },
  GiB: { label: 'Gibibytes (GiB)', sym: 'GiB', factor: 1024 ** 3, aliases: ['gib', 'gibibyte', 'gibibytes'] },
  TiB: { label: 'Tebibytes (TiB)', sym: 'TiB', factor: 1024 ** 4, aliases: ['tib', 'tebibyte', 'tebibytes'] },

  // Bitrate (base: bps)
  bps: { label: 'Bits/sec (bps)', sym: 'bps', factor: 1, aliases: ['bps'] },
  kbps: { label: 'Kilobits/sec (kbps)', sym: 'kbps', factor: 1e3, aliases: ['kbps'] },
  Mbps: { label: 'Megabits/sec (Mbps)', sym: 'Mbps', factor: 1e6, aliases: ['mbps'] },
  Gbps: { label: 'Gigabits/sec (Gbps)', sym: 'Gbps', factor: 1e9, aliases: ['gbps'] },
  KBs: { label: 'Kilobytes/sec (KB/s)', sym: 'KB/s', factor: 8e3, aliases: ['kb/s', 'kbs'] },
  MBs: { label: 'Megabytes/sec (MB/s)', sym: 'MB/s', factor: 8e6, aliases: ['mb/s', 'mbs'] },

  // Speed (base: m/s)
  ms: { label: 'Meters/sec (m/s)', sym: 'm/s', factor: 1, aliases: ['m/s', 'ms', 'mps'] },
  kmh: { label: 'Kilometers/hr (km/h)', sym: 'km/h', factor: 1000 / 3600, aliases: ['km/h', 'kmh', 'kph'] },
  mph: { label: 'Miles/hr (mph)', sym: 'mph', factor: 1609.344 / 3600, aliases: ['mph'] },
  fps: { label: 'Feet/sec (ft/s)', sym: 'ft/s', factor: 0.3048, aliases: ['ft/s', 'fps'] },
  kn: { label: 'Knots (kn)', sym: 'kn', factor: 1852 / 3600, aliases: ['kn', 'kt', 'knot', 'knots'] },
  mach: { label: 'Mach (ISA sea lvl)', sym: 'Mach', factor: 340.29, aliases: ['mach', 'ma'] },

  // Angular frequency (base: Hz)
  Hz: { label: 'Hertz (Hz)', sym: 'Hz', factor: 1, aliases: ['hz', 'hertz'] },
  rpm: { label: 'RPM (rev/min)', sym: 'RPM', factor: 1 / 60, aliases: ['rpm'] },
  rads: { label: 'Radians/sec (rad/s)', sym: 'rad/s', factor: 1 / (2 * Math.PI), aliases: ['rad/s', 'rads'] },

  // Acceleration (base: m/s²)
  ms2: { label: 'Meters/sec² (m/s²)', sym: 'm/s²', factor: 1, aliases: ['m/s2', 'm/s²', 'ms2'] },
  g0: { label: 'Standard g-force (g)', sym: 'g', factor: 9.80665, aliases: ['g', 'gforce'] },

  // Flow rate (base: L/s)
  lpm: { label: 'Liters/min (L/min)', sym: 'L/min', factor: 1 / 60, aliases: ['l/min', 'lpm'] },
  gpm: { label: 'US gal/min (GPM)', sym: 'GPM', factor: L_PER_US_GAL / 60, aliases: ['gpm', 'gal/min'] },
  cfm: { label: 'Cubic ft/min (CFM)', sym: 'CFM', factor: L_PER_CUFT / 60, aliases: ['cfm', 'ft3/min'] },
  m3h: { label: 'Cubic m/hr (m³/h)', sym: 'm³/h', factor: 1000 / 3600, aliases: ['m3/h', 'm³/h', 'm3h'] },

  // Energy (base: J)
  J: { label: 'Joules (J)', sym: 'J', factor: 1, aliases: ['j', 'joule', 'joules'] },
  kJ: { label: 'Kilojoules (kJ)', sym: 'kJ', factor: 1e3, aliases: ['kj'] },
  cal: { label: 'Calories (cal)', sym: 'cal', factor: 4.184, aliases: ['cal', 'calorie', 'calories'] },
  kcal: { label: 'Kilocalories (kcal)', sym: 'kcal', factor: 4184, aliases: ['kcal'] },
  Wh: { label: 'Watt-hours (Wh)', sym: 'Wh', factor: 3600, aliases: ['wh'] },
  kWh: { label: 'Kilowatt-hours (kWh)', sym: 'kWh', factor: 3.6e6, aliases: ['kwh'] },
  BTU: { label: 'BTU (IT)', sym: 'BTU', factor: 1055.05585262, aliases: ['btu'] },
  eV: { label: 'Electronvolts (eV)', sym: 'eV', factor: 1.602176634e-19, aliases: ['ev'] },

  // Power (base: W)
  W: { label: 'Watts (W)', sym: 'W', factor: 1, aliases: ['w', 'watt', 'watts'] },
  kW: { label: 'Kilowatts (kW)', sym: 'kW', factor: 1e3, aliases: ['kw'] },
  hp: { label: 'Horsepower (hp)', sym: 'hp', factor: W_PER_HP, aliases: ['hp', 'bhp'] },

  // Torque (base: N·m)
  Nm: { label: 'Newton-meters (N·m)', sym: 'N·m', factor: 1, aliases: ['nm', 'n-m', 'n·m'] },
  ftlb: { label: 'Foot-pounds (ft·lb)', sym: 'ft·lb', factor: NM_PER_FTLB, aliases: ['ftlb', 'ft-lb', 'lb-ft', 'lbft'] },
  inlb: { label: 'Inch-pounds (in·lb)', sym: 'in·lb', factor: NM_PER_INLB, aliases: ['inlb', 'in-lb', 'lb-in', 'lbin'] },

  // Pressure (base: Pa)
  Pa: { label: 'Pascals (Pa)', sym: 'Pa', factor: 1, aliases: ['pa'] },
  kPa: { label: 'Kilopascals (kPa)', sym: 'kPa', factor: 1e3, aliases: ['kpa'] },
  bar: { label: 'Bar', sym: 'bar', factor: 1e5, aliases: ['bar'] },
  psi: { label: 'PSI', sym: 'psi', factor: PA_PER_PSI, aliases: ['psi'] },
  atm: { label: 'Atmospheres (atm)', sym: 'atm', factor: 101325, aliases: ['atm'] },
  mmHg: { label: 'mmHg', sym: 'mmHg', factor: PA_PER_TORR, aliases: ['mmhg'] },
  Torr: { label: 'Torr', sym: 'Torr', factor: PA_PER_TORR, aliases: ['torr'] },

  // Area (base: m²)
  sqin: { label: 'Square inches (in²)', sym: 'in²', factor: 0.00064516, aliases: ['sqin', 'in2', 'in²'] },
  sqcm: { label: 'Square cm (cm²)', sym: 'cm²', factor: 1e-4, aliases: ['sqcm', 'cm2', 'cm²'] },
  sqft: { label: 'Square feet (ft²)', sym: 'ft²', factor: 0.09290304, aliases: ['sqft', 'ft2', 'ft²'] },
  sqyd: { label: 'Square yards (yd²)', sym: 'yd²', factor: 0.83612736, aliases: ['sqyd', 'yd2', 'yd²'] },
  sqm: { label: 'Square meters (m²)', sym: 'm²', factor: 1, aliases: ['sqm', 'm2', 'm²'] },
  ha: { label: 'Hectares (ha)', sym: 'ha', factor: 1e4, aliases: ['ha', 'hectare', 'hectares'] },
  acre: { label: 'Acres', sym: 'acres', factor: 4046.8564224, aliases: ['acre', 'acres', 'ac'] },
  sqkm: { label: 'Square km (km²)', sym: 'km²', factor: 1e6, aliases: ['sqkm', 'km2', 'km²'] },
  sqmi: { label: 'Square miles (mi²)', sym: 'mi²', factor: 2589988.110336, aliases: ['sqmi', 'mi2', 'mi²'] },

  // Volume (base: L)
  cc: { label: 'Cubic cm (cc)', sym: 'cc', factor: 1e-3, aliases: ['cc', 'cm3', 'cm³'] },
  mL: { label: 'Milliliters (mL)', sym: 'mL', factor: 1e-3, aliases: ['ml'] },
  L: { label: 'Liters (L)', sym: 'L', factor: 1, aliases: ['l', 'liter', 'liters'] },
  cuin: { label: 'Cubic inches (in³)', sym: 'in³', factor: L_PER_CUIN, aliases: ['cuin', 'in3', 'in³'] },
  cuft: { label: 'Cubic feet (ft³)', sym: 'ft³', factor: L_PER_CUFT, aliases: ['cuft', 'ft3', 'ft³'] },
  cum: { label: 'Cubic meters (m³)', sym: 'm³', factor: 1000, aliases: ['cum', 'm3', 'm³', 'cbm'] },
  cuyd: { label: 'Cubic yards (yd³)', sym: 'yd³', factor: M3_PER_CUYD * 1000, aliases: ['cuyd', 'yd3', 'yd³'] },
  usGal: { label: 'US gallons', sym: 'US gal', factor: L_PER_US_GAL, aliases: ['usgal', 'us gal', 'gal'] },
  impGal: { label: 'UK imperial gal', sym: 'UK gal', factor: L_PER_IMP_GAL, aliases: ['impgal', 'imp gal', 'ukgal', 'uk gal'] },

  // Angle (base: deg)
  deg: { label: 'Degrees (°)', sym: '°', factor: 1, aliases: ['deg', 'degree', 'degrees', '°'] },
  rad: { label: 'Radians (rad)', sym: 'rad', factor: 180 / Math.PI, aliases: ['rad', 'radian', 'radians'] },
  grad: { label: 'Gradians (gon)', sym: 'gon', factor: 0.9, aliases: ['grad', 'gon', 'gradian', 'gradians'] },
  turn: { label: 'Turns (rev)', sym: 'turn', factor: 360, aliases: ['turn', 'turns', 'rev'] },

  // Print CSS pt/px (base: px, 1pt = 4/3 px)
  pt: { label: 'Points (pt)', sym: 'pt', factor: 96 / 72, aliases: ['pt', 'point', 'points'] },
  px: { label: 'CSS pixels (px)', sym: 'px', factor: 1, aliases: ['px', 'pixel', 'pixels'] }
};

function buildLinearCore(spec) {
  const unitKeys = [spec.from, spec.to, ...spec.related.filter(k => k !== spec.from && k !== spec.to)];
  const units = unitKeys.map(k => ({ key: k, label: REG[k].label, sym: REG[k].sym, factor: REG[k].factor }));
  const aliases = Object.create(null);
  for (const k of unitKeys) {
    for (const a of REG[k].aliases) {
      if (!(a in aliases)) aliases[a] = k;
    }
  }
  const fromU = REG[spec.from];
  const toU = REG[spec.to];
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

  function cz(n) { return Object.is(n, -0) || n === 0 ? 0 : n; }
  function fmt(n) {
    const c = cz(n);
    if (c === 0) return '0';
    if (Math.abs(c) >= 1e12 || (Math.abs(c) > 0 && Math.abs(c) < 1e-6)) return Number(c.toPrecision(8)).toExponential();
    return String(cz(Number(c.toFixed(6))));
  }

  function convert(input, mode = ${JSON.stringify(modes[0])}) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a value (e.g., ${spec.sample}).');
    const clean = trimmed.replace(/,/g, '').replace(/\\s+/g, ' ');
    const m = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?)\\s*([a-zA-Z0-9²³°·/\\- ]*)$/.exec(clean);
    if (!m) throw new Error('Enter a valid number with optional unit (${unitKeys.map(k => REG[k].sym).join(', ')}).');
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    if (NON_NEGATIVE && val < 0) throw new Error('Value cannot be negative.');

    const raw = m[2].trim();
    let unitKey;
    if (raw) {
      unitKey = ALIASES[raw] || ALIASES[raw.toLowerCase()];
      if (!unitKey) throw new Error('Unknown unit "' + raw + '".');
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
  const fromU = REG[spec.from];
  const toU = REG[spec.to];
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

/* ============================================================================
 * 84 LINEAR CONVERTER SPECS
 * ========================================================================== */
const LINEAR_SPECS = [
  // Data/Rate (601–618)
  [601, 'bytes-to-kb', 'Bytes to kilobytes', 'B', 'KB', ['KiB', 'MB'], '10000 B', 'bytes kb kib data storage'],
  [602, 'kb-to-mb', 'Kilobytes to megabytes', 'KB', 'MB', ['B', 'MiB'], '2048 KB', 'kb mb kilobytes megabytes storage'],
  [603, 'mb-to-gb', 'Megabytes to gigabytes', 'MB', 'GB', ['KB', 'GiB'], '1500 MB', 'mb gb megabytes gigabytes storage'],
  [604, 'gb-to-tb', 'Gigabytes to terabytes', 'GB', 'TB', ['MB', 'TiB'], '2000 GB', 'gb tb gigabytes terabytes storage'],
  [605, 'tb-to-gb', 'Terabytes to gigabytes', 'TB', 'GB', ['MB', 'TiB'], '2 TB', 'tb gb terabytes gigabytes storage'],
  [606, 'gb-to-mb', 'Gigabytes to megabytes', 'GB', 'MB', ['KB', 'MiB'], '4 GB', 'gb mb gigabytes megabytes storage'],
  [607, 'mb-to-kb', 'Megabytes to kilobytes', 'MB', 'KB', ['B', 'KiB'], '5 MB', 'mb kb megabytes kilobytes storage'],
  [608, 'kib-to-mib', 'Kibibytes to mebibytes', 'KiB', 'MiB', ['B', 'MB'], '2048 KiB', 'kib mib iec binary storage'],
  [609, 'mib-to-gib', 'Mebibytes to gibibytes', 'MiB', 'GiB', ['KiB', 'GB'], '2048 MiB', 'mib gib iec binary storage'],
  [610, 'gib-to-tib', 'Gibibytes to tebibytes', 'GiB', 'TiB', ['MiB', 'TB'], '2048 GiB', 'gib tib iec binary storage'],
  [611, 'bits-to-bytes', 'Bits to bytes', 'bit', 'B', ['KB', 'KiB'], '64 b', 'bits bytes binary data'],
  [612, 'bytes-to-bits', 'Bytes to bits', 'B', 'bit', ['KB', 'KiB'], '32 B', 'bytes bits binary data'],
  [613, 'kbps-to-mbps', 'kbps to Mbps', 'kbps', 'Mbps', ['bps', 'KBs'], '10000 kbps', 'kbps mbps bandwidth network speed'],
  [614, 'mbps-to-gbps', 'Mbps to Gbps', 'Mbps', 'Gbps', ['kbps', 'MBs'], '1000 Mbps', 'mbps gbps gigabit ethernet speed'],
  [615, 'gbps-to-mbps', 'Gbps to Mbps', 'Gbps', 'Mbps', ['MBs', 'kbps'], '2.5 Gbps', 'gbps mbps fiber ethernet speed'],
  [616, 'mbps-to-mbs', 'Mbps to MB/s', 'Mbps', 'MBs', ['kbps', 'Gbps'], '100 Mbps', 'mbps mb/s download speed bandwidth'],
  [617, 'mbs-to-mbps', 'MB/s to Mbps', 'MBs', 'Mbps', ['KBs', 'Gbps'], '12.5 MB/s', 'mb/s mbps download speed bandwidth'],
  [618, 'kbps-to-kbs', 'kbps to KB/s', 'kbps', 'KBs', ['bps', 'Mbps'], '1000 kbps', 'kbps kb/s audio stream bitrate'],

  // Speed/Flow/Angular (621–640)
  [621, 'ms-to-kmh', 'm/s to km/h', 'ms', 'kmh', ['mph', 'kn'], '10 m/s', 'm/s km/h meters per second speed'],
  [622, 'kmh-to-ms', 'km/h to m/s', 'kmh', 'ms', ['mph', 'kn'], '100 km/h', 'km/h m/s speed physics'],
  [623, 'ms-to-mph', 'm/s to mph', 'ms', 'mph', ['kmh', 'fps'], '20 m/s', 'm/s mph speed velocity'],
  [624, 'mph-to-ms', 'mph to m/s', 'mph', 'ms', ['kmh', 'fps'], '60 mph', 'mph m/s speed velocity'],
  [625, 'fps-to-mph', 'ft/s to mph', 'fps', 'mph', ['ms', 'kmh'], '88 ft/s', 'ft/s fps mph ballistics speed'],
  [626, 'mph-to-fps', 'mph to ft/s', 'mph', 'fps', ['ms', 'kmh'], '60 mph', 'mph ft/s fps speed'],
  [627, 'knots-to-kmh', 'Knots to km/h', 'kn', 'kmh', ['mph', 'ms'], '20 kn', 'knots km/h marine aviation speed'],
  [628, 'kmh-to-knots', 'km/h to knots', 'kmh', 'kn', ['mph', 'ms'], '100 km/h', 'km/h knots marine aviation speed'],
  [629, 'mach-to-kmh', 'Mach to km/h', 'mach', 'kmh', ['mph', 'ms'], '1 Mach', 'mach km/h supersonic aviation speed'],
  [630, 'mach-to-mph', 'Mach to mph', 'mach', 'mph', ['kmh', 'ms'], '2 Mach', 'mach mph supersonic aviation speed'],
  [631, 'rpm-to-rads', 'RPM to rad/s', 'rpm', 'rads', ['Hz'], '60 rpm', 'rpm rad/s angular velocity motor'],
  [632, 'rads-to-rpm', 'rad/s to RPM', 'rads', 'rpm', ['Hz'], '6.283185 rad/s', 'rad/s rpm angular velocity motor'],
  [633, 'rpm-to-hz', 'RPM to Hz', 'rpm', 'Hz', ['rads'], '3600 rpm', 'rpm hz frequency motor rotation'],
  [634, 'hz-to-rpm', 'Hz to RPM', 'Hz', 'rpm', ['rads'], '60 Hz', 'hz rpm frequency motor rotation'],
  [635, 'gforce-to-ms2', 'g-force to m/s²', 'g0', 'ms2', [], '1 g', 'g-force g m/s2 acceleration gravity', false],
  [636, 'ms2-to-gforce', 'm/s² to g-force', 'ms2', 'g0', [], '9.80665 m/s2', 'm/s2 g-force acceleration gravity', false],
  [637, 'lpm-to-gpm', 'L/min to US GPM', 'lpm', 'gpm', ['m3h', 'cfm'], '10 L/min', 'lpm gpm flow rate pump hydraulic'],
  [638, 'gpm-to-lpm', 'US GPM to L/min', 'gpm', 'lpm', ['m3h', 'cfm'], '5 gpm', 'gpm lpm flow rate pump hydraulic'],
  [639, 'cfm-to-m3h', 'CFM to m³/h', 'cfm', 'm3h', ['lpm', 'gpm'], '100 cfm', 'cfm m3/h hvac airflow ventilation'],
  [640, 'm3h-to-cfm', 'm³/h to CFM', 'm3h', 'cfm', ['lpm', 'gpm'], '200 m3/h', 'm3/h cfm hvac airflow ventilation'],

  // Energy/Power/Torque/Pressure (641–660)
  [641, 'joules-to-cal', 'Joules to calories', 'J', 'cal', ['kcal', 'kJ'], '100 J', 'joules cal calories energy', false],
  [642, 'cal-to-joules', 'Calories to Joules', 'cal', 'J', ['kcal', 'kJ'], '100 cal', 'calories joules energy', false],
  [643, 'wh-to-joules', 'Watt-hours to Joules', 'Wh', 'J', ['kWh', 'kJ'], '1 Wh', 'wh watt hours joules battery energy', false],
  [644, 'joules-to-wh', 'Joules to Watt-hours', 'J', 'Wh', ['kWh', 'kJ'], '3600 J', 'joules wh watt hours energy', false],
  [645, 'btu-to-kwh', 'BTU to kWh', 'BTU', 'kWh', ['J', 'Wh'], '10000 BTU', 'btu kwh hvac heating energy', false],
  [646, 'kwh-to-btu', 'kWh to BTU', 'kWh', 'BTU', ['J', 'Wh'], '1 kWh', 'kwh btu hvac heating energy', false],
  [647, 'btu-to-joules', 'BTU to Joules', 'BTU', 'J', ['kJ', 'kWh'], '1 BTU', 'btu joules thermal energy', false],
  [648, 'ev-to-joules', 'Electronvolts to Joules', 'eV', 'J', ['kJ'], '1 eV', 'ev electronvolts joules quantum physics', false],
  [649, 'joules-to-ev', 'Joules to electronvolts', 'J', 'eV', ['kJ'], '1 J', 'joules ev electronvolts quantum physics', false],
  [650, 'hp-to-watts', 'Horsepower to Watts', 'hp', 'W', ['kW'], '1 hp', 'hp horsepower watts motor power', false],
  [651, 'kw-to-hp', 'Kilowatts to horsepower', 'kW', 'hp', ['W'], '100 kW', 'kw kilowatts hp horsepower ev engine', false],
  [652, 'hp-to-kw', 'Horsepower to kilowatts', 'hp', 'kW', ['W'], '200 hp', 'hp horsepower kw kilowatts car engine', false],
  [653, 'nm-to-ftlb', 'N·m to ft·lb', 'Nm', 'ftlb', ['inlb'], '100 Nm', 'nm ft-lb torque wrench automotive', false],
  [654, 'ftlb-to-nm', 'ft·lb to N·m', 'ftlb', 'Nm', ['inlb'], '75 ft-lb', 'ft-lb nm torque wrench automotive', false],
  [655, 'nm-to-inlb', 'N·m to in·lb', 'Nm', 'inlb', ['ftlb'], '10 Nm', 'nm in-lb torque fasteners', false],
  [656, 'inlb-to-nm', 'in·lb to N·m', 'inlb', 'Nm', ['ftlb'], '100 in-lb', 'in-lb nm torque fasteners', false],
  [657, 'psi-to-kpa', 'PSI to kPa', 'psi', 'kPa', ['bar', 'Pa'], '32 psi', 'psi kpa tire pressure'],
  [658, 'bar-to-kpa', 'Bar to kPa', 'bar', 'kPa', ['psi', 'Pa'], '2.5 bar', 'bar kpa hydraulic pressure'],
  [659, 'mmhg-to-kpa', 'mmHg to kPa', 'mmHg', 'kPa', ['atm', 'psi'], '760 mmHg', 'mmhg kpa blood pressure barometer'],
  [660, 'torr-to-atm', 'Torr to atmospheres', 'Torr', 'atm', ['Pa', 'kPa'], '760 Torr', 'torr atm vacuum chemistry pressure'],

  // Area / Volume (661–680)
  [661, 'sqin-to-sqcm', 'Square inches to sq cm', 'sqin', 'sqcm', ['sqft', 'sqm'], '10 sqin', 'sqin sqcm in2 cm2 area'],
  [662, 'sqcm-to-sqin', 'Square cm to sq inches', 'sqcm', 'sqin', ['sqft', 'sqm'], '100 sqcm', 'sqcm sqin cm2 in2 area'],
  [663, 'sqft-to-sqyd', 'Square feet to sq yards', 'sqft', 'sqyd', ['sqm', 'sqin'], '90 sqft', 'sqft sqyd carpet flooring area'],
  [664, 'sqyd-to-sqft', 'Square yards to sq feet', 'sqyd', 'sqft', ['sqm', 'sqin'], '10 sqyd', 'sqyd sqft carpet flooring area'],
  [665, 'sqkm-to-sqmi', 'Square km to sq miles', 'sqkm', 'sqmi', ['ha', 'acre'], '10 sqkm', 'sqkm sqmi km2 mi2 geography area'],
  [666, 'sqmi-to-sqkm', 'Square miles to sq km', 'sqmi', 'sqkm', ['ha', 'acre'], '10 sqmi', 'sqmi sqkm mi2 km2 geography area'],
  [667, 'sqkm-to-hectares', 'Square km to hectares', 'sqkm', 'ha', ['sqm', 'acre'], '1 sqkm', 'sqkm hectares land area'],
  [668, 'sqmi-to-acres', 'Square miles to acres', 'sqmi', 'acre', ['ha', 'sqkm'], '1 sqmi', 'sqmi acres 640 land area'],
  [669, 'cc-to-ml', 'Cubic cm (cc) to mL', 'cc', 'mL', ['L', 'cuin'], '250 cc', 'cc ml engine medical volume'],
  [670, 'cc-to-cuin', 'Cubic cm (cc) to cu in', 'cc', 'cuin', ['L', 'mL'], '2000 cc', 'cc cuin engine displacement'],
  [671, 'cuin-to-cc', 'Cubic inches to cc', 'cuin', 'cc', ['L', 'mL'], '350 cuin', 'cuin cc cid engine displacement'],
  [672, 'cuft-to-liters', 'Cubic feet to liters', 'cuft', 'L', ['cum', 'usGal'], '10 cuft', 'cuft liters storage freezer volume'],
  [673, 'liters-to-cuft', 'Liters to cubic feet', 'L', 'cuft', ['cum', 'usGal'], '100 L', 'liters cuft volume'],
  [674, 'cuft-to-cum', 'Cubic feet to cubic meters', 'cuft', 'cum', ['L', 'cuyd'], '100 cuft', 'cuft cum ft3 m3 shipping volume'],
  [675, 'cum-to-cuft', 'Cubic meters to cubic feet', 'cum', 'cuft', ['L', 'cuyd'], '1 cum', 'cum cuft m3 ft3 shipping volume'],
  [676, 'cuyd-to-cum', 'Cubic yards to cubic meters', 'cuyd', 'cum', ['cuft', 'L'], '5 cuyd', 'cuyd cum concrete mulch volume'],
  [677, 'cum-to-cuyd', 'Cubic meters to cubic yards', 'cum', 'cuyd', ['cuft', 'L'], '5 cum', 'cum cuyd concrete mulch volume'],
  [678, 'imp-gal-to-liters', 'UK imperial gal to liters', 'impGal', 'L', ['usGal', 'mL'], '10 uk gal', 'imperial gallons uk liters fuel volume'],
  [679, 'liters-to-imp-gal', 'Liters to UK imperial gal', 'L', 'impGal', ['usGal', 'mL'], '50 L', 'liters imperial gallons uk volume'],
  [680, 'us-gal-to-imp-gal', 'US gallons to UK imperial gal', 'usGal', 'impGal', ['L'], '10 us gal', 'us gallons uk imperial gallons volume'],

  // Angle & Print linear (681–684, 687–688)
  [681, 'deg-to-rad', 'Degrees to radians', 'deg', 'rad', ['grad', 'turn'], '180 deg', 'degrees radians trig angle', false],
  [682, 'rad-to-deg', 'Radians to degrees', 'rad', 'deg', ['grad', 'turn'], '3.141593 rad', 'radians degrees trig angle', false],
  [683, 'deg-to-grad', 'Degrees to gradians', 'deg', 'grad', ['rad', 'turn'], '90 deg', 'degrees gradians gon surveying angle', false],
  [684, 'grad-to-deg', 'Gradians to degrees', 'grad', 'deg', ['rad', 'turn'], '100 grad', 'gradians gon degrees surveying angle', false],
  [687, 'pt-to-px', 'Points (pt) to CSS pixels', 'pt', 'px', [], '12 pt', 'pt px points pixels typography css', false],
  [688, 'px-to-pt', 'CSS pixels to points (pt)', 'px', 'pt', [], '16 px', 'px pt pixels points typography css', false]
];

/* ============================================================================
 * 16 SPECIALIZED CONVERTER SPECS
 * ========================================================================== */
const SPECIAL_SPECS = [
  {
    rank: 619, id: 'pps-to-bps', name: 'Packets/sec to bps',
    description: 'Convert network packets per second (PPS) to bps, kbps, Mbps, and Gbps for a given packet size.',
    tags: 'pps bps mbps packets per second mtu ethernet networking converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function convert(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "pps" or "pps, packetBytes" (default 1500 B, e.g., 10000, 1500).');
    const parts = t.split(/[,;@\\n]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 1 || parts.length > 2) throw new Error('Enter "pps" or "pps, packetBytes".');
    const pps = Number(parts[0].replace(/pps$/i, '').replace(/,/g, '').trim());
    const pktBytes = parts[1] ? Number(parts[1].replace(/b(?:ytes?)?$/i, '').replace(/,/g, '').trim()) : 1500;
    if (!Number.isFinite(pps) || pps < 0) throw new Error('PPS must be a non-negative finite number.');
    if (!Number.isFinite(pktBytes) || pktBytes <= 0 || pktBytes > 65535) throw new Error('Packet size must be 1–65,535 bytes.');
    const bps = cz(pps * pktBytes * 8);
    const wireBps = cz(pps * (pktBytes + 20) * 8); // +20B Ethernet preamble/IFG
    return { pps: cz(pps), packetBytes: pktBytes, bps, mbps: cz(bps / 1e6), gbps: cz(bps / 1e9), wireMbps: cz(wireBps / 1e6) };
  }

  function format(input) {
    const r = convert(input);
    return [
      'Rate (PPS)       : ' + r.pps + ' pps (' + r.packetBytes + ' B/pkt)',
      'Payload bitrate  : ' + Number(r.mbps.toFixed(6)) + ' Mbps (' + r.bps + ' bps)',
      'Payload (Gbps)   : ' + Number(r.gbps.toFixed(6)) + ' Gbps',
      'L1 Wire (+20B)   : ' + Number(r.wireMbps.toFixed(6)) + ' Mbps'
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '10000, 1500', modes: ['Calculate'], code: true, placeholder: 'pps, packetBytes (e.g., 10000, 1500 or 1488095, 64)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('pps-to-bps calculates exact payload and L1 wire bitrate', () => {
  const r = convert('10000, 1500');
  assert.equal(r.bps, 120000000);
  assert.equal(r.mbps, 120);
  assert.equal(Object.is(convert('-0').bps, 0), true);
  assert.match(format('10000, 1500'), /120 Mbps/);
  assert.throws(() => convert('-10, 1500'), /non-negative/);
  assert.throws(() => convert('<b>sample</b>'), /non-negative/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },
  {
    rank: 620, id: 'storage-raid-usable', name: 'RAID usable storage calculator',
    description: 'Calculate usable capacity, efficiency, and fault tolerance for RAID 0, 1, 5, 6, and 10 arrays.',
    tags: 'raid 0 1 5 6 10 usable storage disk array nas capacity converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();

  function convert(input, mode = 'RAID 5') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "drives, sizeTB" [, raidLevel] (e.g., 4, 4TB, RAID5).');
    const parts = t.split(/[,;\\n]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 2 || parts.length > 3) throw new Error('Enter "drives, sizeTB" or "drives, sizeTB, RAID5".');
    const drives = Number(parts[0]);
    const sm = /^(\\d+(?:\\.\\d+)?)\\s*(gb|tb)?$/i.exec(parts[1]);
    if (!Number.isInteger(drives) || drives < 1 || drives > 1000) throw new Error('Drive count must be an integer 1–1000.');
    if (!sm) throw new Error('Enter drive size in TB or GB (e.g., 4TB).');
    const sizeTb = (sm[2] || 'tb').toLowerCase() === 'gb' ? Number(sm[1]) / 1000 : Number(sm[1]);
    if (sizeTb <= 0) throw new Error('Drive size must be > 0.');
    const levelRaw = (parts[2] || mode).toUpperCase().replace(/[^0-9]/g, '');
    const rawTb = drives * sizeTb;
    let usableTb, fault;
    if (levelRaw === '0') {
      if (drives < 2) throw new Error('RAID 0 requires at least 2 drives.');
      usableTb = rawTb; fault = '0 drives (striping only)';
    } else if (levelRaw === '1') {
      if (drives < 2) throw new Error('RAID 1 requires at least 2 drives.');
      usableTb = sizeTb; fault = (drives - 1) + ' drive(s)';
    } else if (levelRaw === '5') {
      if (drives < 3) throw new Error('RAID 5 requires at least 3 drives.');
      usableTb = (drives - 1) * sizeTb; fault = '1 drive';
    } else if (levelRaw === '6') {
      if (drives < 4) throw new Error('RAID 6 requires at least 4 drives.');
      usableTb = (drives - 2) * sizeTb; fault = '2 drives';
    } else if (levelRaw === '10') {
      if (drives < 4 || drives % 2 !== 0) throw new Error('RAID 10 requires an even number of >= 4 drives.');
      usableTb = (drives / 2) * sizeTb; fault = '1 drive per mirrored pair';
    } else {
      throw new Error('Supported RAID levels: RAID 0, 1, 5, 6, 10.');
    }
    const usableTiB = (usableTb * 1e12) / (1024 ** 4);
    return {
      raid: 'RAID ' + levelRaw, drives, sizeTb, rawTb: Number(rawTb.toFixed(3)),
      usableTb: Number(usableTb.toFixed(3)), usableTiB: Number(usableTiB.toFixed(3)),
      efficiencyPct: Number(((usableTb / rawTb) * 100).toFixed(2)), faultTolerance: fault
    };
  }

  function format(input, mode = 'RAID 5') {
    const r = convert(input, mode);
    return [
      'Array            : ' + r.raid + ' (' + r.drives + ' × ' + r.sizeTb + ' TB)',
      'Raw capacity     : ' + r.rawTb + ' TB',
      'Usable (SI TB)   : ' + r.usableTb + ' TB',
      'Usable (IEC TiB) : ' + r.usableTiB + ' TiB',
      'Efficiency       : ' + r.efficiencyPct + '%',
      'Fault tolerance  : ' + r.faultTolerance
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '4, 4TB, RAID5', modes: ['RAID 5', 'RAID 0', 'RAID 1', 'RAID 6', 'RAID 10'], code: true, placeholder: 'drives, sizeTB, level (e.g., 4, 4TB, RAID5)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('storage-raid-usable computes usable TB/TiB across RAID 0/1/5/6/10', () => {
  assert.equal(convert('4, 4TB, RAID5').usableTb, 12);
  assert.equal(convert('4, 4TB, RAID6').usableTb, 8);
  assert.equal(convert('4, 4TB, RAID10').usableTb, 8);
  assert.equal(convert('2, 4TB, RAID1').usableTb, 4);
  assert.equal(convert('2, 4TB, RAID0').usableTb, 8);
  assert.match(format('4, 4TB, RAID5'), /12 TB/);
  assert.throws(() => convert('2, 4TB, RAID5'), /at least 3/);
  assert.throws(() => convert('<b>sample</b>'), /drives, sizeTB/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },
  {
    rank: 685, id: 'deg-to-dms', name: 'Decimal degrees to DMS',
    description: 'Convert decimal degrees to degrees, minutes, and seconds (D° M\' S") for GPS and astronomy.',
    tags: 'degrees dms minutes seconds gps coordinates latitude longitude converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function convert(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim().replace(/°$/, '').replace(/,/g, '').trim();
    if (!t) throw new Error('Enter decimal degrees (e.g., 37.7749 or -122.4194).');
    if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(t)) throw new Error('Enter a valid decimal degree value.');
    const deg = cz(Number(t));
    if (!Number.isFinite(deg)) throw new Error('Enter a finite number.');
    const neg = deg < 0;
    const abs = Math.abs(deg);
    let d = Math.floor(abs);
    const mf = (abs - d) * 60;
    let m = Math.floor(mf);
    let s = cz((mf - m) * 60);
    if (Number(s.toFixed(2)) >= 60) { s = 0; m += 1; }
    if (m >= 60) { m = 0; d += 1; }
    const isZero = d === 0 && m === 0 && Number(s.toFixed(2)) === 0;
    const sign = neg && !isZero ? '-' : '';
    const dms = sign + d + '° ' + m + "' " + Number(s.toFixed(2)) + '"';
    return { decimalDegrees: deg, degrees: d, minutes: m, seconds: Number(s.toFixed(4)), dms };
  }

  function format(input) {
    const r = convert(input);
    return [
      'Decimal degrees  : ' + r.decimalDegrees + '°',
      'DMS              : ' + r.dms
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '37.7749', modes: ['Decimal → DMS'], code: true, placeholder: 'Enter decimal degrees (e.g., 37.7749 or -122.4194)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('deg-to-dms converts positive, negative, and rollover angles accurately', () => {
  assert.equal(convert('45.5').dms, '45° 30\' 0"');
  assert.equal(convert('-45.5').dms, '-45° 30\' 0"');
  assert.equal(convert('-0').dms, '0° 0\' 0"');
  assert.match(format('37.7749'), /37° 46'/);
  assert.throws(() => convert('<b>sample</b>'), /valid decimal/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },
  {
    rank: 686, id: 'dms-to-deg', name: 'DMS to decimal degrees',
    description: 'Convert degrees, minutes, and seconds (D° M\' S") to decimal degrees and radians.',
    tags: 'dms decimal degrees coordinates latitude longitude gps converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function convert(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter DMS (e.g., 37° 46\\' 29.64" or -122d 25m 9.84s).');
    const m = /^([+-]?)(\\d+(?:\\.\\d+)?)\\s*(?:°|deg|d)\\s*(\\d+(?:\\.\\d+)?)\\s*(?:'|′|min|m)(?:\\s*(\\d+(?:\\.\\d+)?)\\s*(?:"|″|sec|s)?)?\\s*([NSEW])?$/i.exec(t);
    if (!m) throw new Error('Use DMS format like 37° 46\\' 29.64" or 45d 30m 0s.');
    const d = Number(m[2]), mn = Number(m[3]), sc = m[4] ? Number(m[4]) : 0;
    if (mn >= 60 || sc >= 60) throw new Error('Minutes and seconds must be less than 60.');
    const hemi = (m[5] || '').toUpperCase();
    const sign = (m[1] === '-' || hemi === 'S' || hemi === 'W') ? -1 : 1;
    const deg = cz(sign * (d + mn / 60 + sc / 3600));
    return { decimalDegrees: Number(deg.toFixed(8)), radians: cz(Number(((deg * Math.PI) / 180).toFixed(8))) };
  }

  function format(input) {
    const r = convert(input);
    return ['Decimal degrees  : ' + r.decimalDegrees + '°', 'Radians          : ' + r.radians + ' rad'].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '37° 46\\' 29.64" N', modes: ['DMS → Decimal'], code: true, placeholder: 'Enter DMS (e.g., 37° 46\\' 29.64" N or -45° 30\\' 0")…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('dms-to-deg converts DMS with signs and hemisphere letters accurately', () => {
  assert.equal(convert('45° 30\' 0"').decimalDegrees, 45.5);
  assert.equal(convert('45° 30\' 0" S').decimalDegrees, -45.5);
  assert.match(format('37° 46\' 29.64" N'), /37\.7749°/);
  assert.throws(() => convert('45° 65\' 0"'), /less than 60/);
  assert.throws(() => convert('<b>sample</b>'), /DMS format/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },
  {
    rank: 689, id: 'em-to-px', name: 'EM to PX converter',
    description: 'Convert CSS em values to pixels and points using a configurable parent font size (default 16px).',
    tags: 'em px css font size parent typography web design converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function convert(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "em" or "em @ basePx" (e.g., 1.5 @ 16).');
    const parts = t.split(/@|,/);
    if (parts.length > 2) throw new Error('Use "value" or "value @ basePx".');
    const em = Number(parts[0].replace(/em$/i, '').trim());
    const base = parts[1] ? Number(parts[1].replace(/px$/i, '').trim()) : 16;
    if (!Number.isFinite(em)) throw new Error('Enter a valid finite em value.');
    if (!Number.isFinite(base) || base <= 0) throw new Error('Base font size must be > 0 px.');
    const px = cz(em * base);
    return { em: cz(em), basePx: base, px: cz(Number(px.toFixed(4))), pt: cz(Number((px * 0.75).toFixed(4))) };
  }

  function format(input) {
    const r = convert(input);
    return ['EM               : ' + r.em + 'em', 'Pixels (px)      : ' + r.px + 'px', 'Points (pt)      : ' + r.pt + 'pt', 'Parent font size : ' + r.basePx + 'px'].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '1.5 @ 16', modes: ['EM → PX'], code: true, placeholder: 'Enter em or "em @ basePx" (e.g., 1.5 @ 16)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('em-to-px converts with default and custom base font sizes', () => {
  assert.equal(convert('1.5').px, 24);
  assert.equal(convert('2 @ 18').px, 36);
  assert.equal(Object.is(convert('-0').px, 0), true);
  assert.match(format('1.5 @ 16'), /24px/);
  assert.throws(() => convert('1.5 @ 0'), /> 0 px/);
  assert.throws(() => convert('<b>sample</b>'), /valid finite/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },
  {
    rank: 690, id: 'px-to-em', name: 'PX to EM converter',
    description: 'Convert CSS pixels to em and percent relative to a configurable parent font size (default 16px).',
    tags: 'px em css font size parent typography web design converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function convert(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "px" or "px @ basePx" (e.g., 24 @ 16).');
    const parts = t.split(/@|,/);
    if (parts.length > 2) throw new Error('Use "value" or "value @ basePx".');
    const px = Number(parts[0].replace(/px$/i, '').trim());
    const base = parts[1] ? Number(parts[1].replace(/px$/i, '').trim()) : 16;
    if (!Number.isFinite(px)) throw new Error('Enter a valid finite pixel value.');
    if (!Number.isFinite(base) || base <= 0) throw new Error('Base font size must be > 0 px.');
    const em = cz(px / base);
    return { px: cz(px), basePx: base, em: cz(Number(em.toFixed(6))), pct: cz(Number((em * 100).toFixed(4))) };
  }

  function format(input) {
    const r = convert(input);
    return ['Pixels (px)      : ' + r.px + 'px', 'EM               : ' + r.em + 'em', 'Percent          : ' + r.pct + '%', 'Parent font size : ' + r.basePx + 'px'].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '24 @ 16', modes: ['PX → EM'], code: true, placeholder: 'Enter px or "px @ basePx" (e.g., 24 @ 16)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('px-to-em converts with default and custom base sizes', () => {
  assert.equal(convert('24').em, 1.5);
  assert.equal(convert('36 @ 18').em, 2);
  assert.equal(Object.is(convert('-0').em, 0), true);
  assert.match(format('24 @ 16'), /1\.5em/);
  assert.throws(() => convert('24 @ 0'), /> 0 px/);
  assert.throws(() => convert('<b>sample</b>'), /valid finite/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },
  {
    rank: 691, id: 'mm-to-px-print', name: 'Millimeters to print pixels',
    description: 'Convert physical millimeters to pixels at any print DPI (default 300 DPI; 72/96/150/300/600).',
    tags: 'mm pixels print dpi 300dpi resolution graphic design converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function convert(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "mm" or "mm @ dpi" (default 300 DPI, e.g., 210 @ 300).');
    const parts = t.split(/@|,/);
    if (parts.length > 2) throw new Error('Use "mm" or "mm @ dpi".');
    const mm = Number(parts[0].replace(/mm$/i, '').trim());
    const dpi = parts[1] ? Number(parts[1].replace(/dpi$/i, '').trim()) : 300;
    if (!Number.isFinite(mm) || mm < 0) throw new Error('Millimeters must be >= 0.');
    if (!Number.isFinite(dpi) || dpi <= 0) throw new Error('DPI must be > 0.');
    const px = cz((mm / 25.4) * dpi);
    return { mm: cz(mm), dpi, pixelsExact: Number(px.toFixed(2)), pixelsRounded: Math.round(px), px96: Math.round((mm / 25.4) * 96) };
  }

  function format(input) {
    const r = convert(input);
    return ['Physical length  : ' + r.mm + ' mm', 'At ' + r.dpi + ' DPI       : ' + r.pixelsRounded + ' px (exact: ' + r.pixelsExact + ')', 'CSS 96 DPI       : ' + r.px96 + ' px'].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '210 @ 300', modes: ['mm → px'], code: true, placeholder: 'Enter "mm" or "mm @ dpi" (e.g., 210 @ 300)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('mm-to-px-print converts mm to pixels at 300 DPI accurately', () => {
  assert.equal(convert('25.4 @ 300').pixelsRounded, 300);
  assert.equal(convert('210 @ 300').pixelsRounded, 2480);
  assert.match(format('210 @ 300'), /2480 px/);
  assert.throws(() => convert('-5 @ 300'), />= 0/);
  assert.throws(() => convert('<b>sample</b>'), />= 0/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },
  {
    rank: 692, id: 'in-to-px-print', name: 'Inches to print pixels',
    description: 'Convert physical inches to pixels at any print DPI (default 300 DPI) plus CSS 96 DPI.',
    tags: 'inches pixels print dpi 300dpi photo resolution graphic design converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function convert(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "inches" or "inches @ dpi" (default 300 DPI, e.g., 8.5 @ 300).');
    const parts = t.split(/@|,/);
    if (parts.length > 2) throw new Error('Use "inches" or "inches @ dpi".');
    const inc = Number(parts[0].replace(/(?:in|"|inches)$/i, '').trim());
    const dpi = parts[1] ? Number(parts[1].replace(/dpi$/i, '').trim()) : 300;
    if (!Number.isFinite(inc) || inc < 0) throw new Error('Inches must be >= 0.');
    if (!Number.isFinite(dpi) || dpi <= 0) throw new Error('DPI must be > 0.');
    const px = cz(inc * dpi);
    return { inches: cz(inc), dpi, pixelsExact: Number(px.toFixed(2)), pixelsRounded: Math.round(px), px96: Math.round(inc * 96) };
  }

  function format(input) {
    const r = convert(input);
    return ['Physical length  : ' + r.inches + ' in', 'At ' + r.dpi + ' DPI       : ' + r.pixelsRounded + ' px (exact: ' + r.pixelsExact + ')', 'CSS 96 DPI       : ' + r.px96 + ' px'].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '8.5 @ 300', modes: ['in → px'], code: true, placeholder: 'Enter "inches" or "inches @ dpi" (e.g., 8.5 @ 300)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('in-to-px-print converts inches to pixels at 300 DPI accurately', () => {
  assert.equal(convert('8.5 @ 300').pixelsRounded, 2550);
  assert.equal(convert('1 @ 96').pixelsRounded, 96);
  assert.match(format('8.5 @ 300'), /2550 px/);
  assert.throws(() => convert('-1 @ 300'), />= 0/);
  assert.throws(() => convert('<b>sample</b>'), />= 0/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },
  {
    rank: 693, id: 'clothing-size-us-eu', name: 'Clothing size US / EU / UK',
    description: 'Convert international apparel sizes across US, UK, EU, IT, FR, JP, and XS–XXL labels.',
    tags: 'clothing size us eu uk it fr jp apparel fashion chart converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const TABLE = [
    { int: 'XXS', us: '0', uk: '4', eu: '32', it: '36', fr: '34', jp: '3' },
    { int: 'XS', us: '2', uk: '6', eu: '34', it: '38', fr: '36', jp: '5' },
    { int: 'S', us: '4', uk: '8', eu: '36', it: '40', fr: '38', jp: '7' },
    { int: 'S/M', us: '6', uk: '10', eu: '38', it: '42', fr: '40', jp: '9' },
    { int: 'M', us: '8', uk: '12', eu: '40', it: '44', fr: '42', jp: '11' },
    { int: 'L', us: '10', uk: '14', eu: '42', it: '46', fr: '44', jp: '13' },
    { int: 'L/XL', us: '12', uk: '16', eu: '44', it: '48', fr: '46', jp: '15' },
    { int: 'XL', us: '14', uk: '18', eu: '46', it: '50', fr: '48', jp: '17' },
    { int: 'XXL', us: '16', uk: '20', eu: '48', it: '52', fr: '50', jp: '19' }
  ];

  function convert(input, mode = 'US') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim().toUpperCase();
    if (!t) throw new Error('Enter a clothing size (e.g., 8 US, 40 EU, 12 UK, or M).');
    const byLetter = TABLE.find(r => r.int === t);
    if (byLetter) return byLetter;
    const m = /^(\\d+)\\s*(US|UK|EU|IT|FR|JP)?$/.exec(t);
    if (!m) throw new Error('Enter a valid size like "8 US", "40 EU", "12 UK", or "M".');
    const col = (m[2] || mode).toLowerCase();
    const row = TABLE.find(r => r[col] === m[1]);
    if (!row) throw new Error('Size "' + t + '" not in standard chart (US 0–16 / EU 32–48 / UK 4–20).');
    return row;
  }

  function format(input, mode = 'US') {
    const r = convert(input, mode);
    return [
      'International    : ' + r.int,
      'US               : ' + r.us,
      'UK               : ' + r.uk,
      'EU               : ' + r.eu,
      'Italy (IT)       : ' + r.it,
      'France (FR)      : ' + r.fr,
      'Japan (JP)       : ' + r.jp
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, TABLE, convert, format,
    panelConfig: { sample: '8 US', modes: ['US', 'EU', 'UK', 'IT', 'FR', 'JP'], code: true, placeholder: 'Enter size (e.g., 8 US, 40 EU, 12 UK, or M)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('clothing-size-us-eu converts US, UK, EU, and letter sizes accurately', () => {
  const r = convert('8 US');
  assert.equal(r.eu, '40');
  assert.equal(r.uk, '12');
  assert.equal(r.int, 'M');
  assert.equal(convert('M').us, '8');
  assert.match(format('8 US'), /EU\s+: 40/);
  assert.throws(() => convert('99 US'), /not in standard chart/);
  assert.throws(() => convert('<b>sample</b>'), /valid size/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },
  {
    rank: 694, id: 'bra-size-convert', name: 'Bra size US / UK / EU / FR',
    description: 'Convert bra band and cup sizes across US, UK, EU, FR, and AU sizing systems.',
    tags: 'bra size us uk eu fr au band cup apparel converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const US_CUPS = ['AA','A','B','C','D','DD','DDD','G','H','I'];
  const UK_CUPS = ['AA','A','B','C','D','DD','E','F','FF','G'];
  const EU_CUPS = ['AA','A','B','C','D','E','F','G','H','I'];

  function convert(input, mode = 'US') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim().toUpperCase();
    if (!t) throw new Error('Enter a bra size (e.g., 34C, 75C EU, or 34E UK).');
    const m = /^(\\d{2,3})\\s*([A-Z]{1,3})\\s*(US|UK|EU|FR|AU)?$/.exec(t);
    if (!m) throw new Error('Use format like "34C", "75C EU", or "34E UK".');
    const bandRaw = Number(m[1]), cupRaw = m[2], sys = m[3] || mode;

    let usBand;
    if (sys === 'US' || sys === 'UK') usBand = bandRaw;
    else if (sys === 'EU') usBand = Math.round(bandRaw / 2.54 / 2) * 2 + 4;
    else if (sys === 'FR') usBand = Math.round((bandRaw - 15) / 2.54 / 2) * 2 + 4;
    else if (sys === 'AU') usBand = bandRaw + 22;
    else throw new Error('Unknown system.');

    if (usBand < 28 || usBand > 46 || usBand % 2 !== 0) throw new Error('Band size out of standard range (US/UK 28–46, EU 60–105).');
    const list = sys === 'UK' ? UK_CUPS : (sys === 'EU' || sys === 'FR') ? EU_CUPS : US_CUPS;
    const cupIdx = list.indexOf(cupRaw);
    if (cupIdx < 0) throw new Error('Unsupported cup "' + cupRaw + '" for ' + sys + ' sizing.');

    const euBand = (usBand - 30) * 2.5 + 65;
    const frBand = euBand + 15;
    const auBand = usBand - 22;
    return {
      us: usBand + US_CUPS[cupIdx],
      uk: usBand + UK_CUPS[cupIdx],
      eu: Math.round(euBand) + EU_CUPS[cupIdx],
      fr: Math.round(frBand) + EU_CUPS[cupIdx],
      au: auBand + UK_CUPS[cupIdx]
    };
  }

  function format(input, mode = 'US') {
    const r = convert(input, mode);
    return ['US : ' + r.us, 'UK : ' + r.uk, 'EU : ' + r.eu, 'FR : ' + r.fr, 'AU : ' + r.au].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '34C', modes: ['US', 'UK', 'EU', 'FR', 'AU'], code: true, placeholder: 'Enter size (e.g., 34C, 75C EU, 34F UK)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('bra-size-convert converts US, UK, EU, FR, and AU sizes accurately', () => {
  const r = convert('34C');
  assert.equal(r.us, '34C');
  assert.equal(r.uk, '34C');
  assert.equal(r.eu, '75C');
  assert.equal(r.fr, '90C');
  assert.equal(r.au, '12C');
  assert.match(format('34C'), /EU : 75C/);
  assert.throws(() => convert('99Z'), /out of standard range/);
  assert.throws(() => convert('<b>sample</b>'), /Use format/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },
  {
    rank: 695, id: 'hat-size-convert', name: 'Hat size converter',
    description: 'Convert head circumference (cm / inches) to US fitted, UK fitted, and S/M/L/XL hat sizes.',
    tags: 'hat size cm inches fitted us uk cap head circumference converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();

  function fmtEighth(n) {
    const w = Math.floor(n);
    const e = Math.round((n - w) * 8);
    if (e === 0) return String(w);
    if (e === 8) return String(w + 1);
    const map = { 1: '1/8', 2: '1/4', 3: '3/8', 4: '1/2', 5: '5/8', 6: '3/4', 7: '7/8' };
    return w + ' ' + map[e];
  }

  function convert(input, mode = 'Centimeters (cm)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim().toLowerCase();
    if (!t) throw new Error('Enter circumference in cm/in or US fitted size (e.g., 58 cm or 7 1/4 US).');
    const frac = /^(\\d+)\\s+(\\d+)\\/(\\d+)\\s*(us|uk)?$/.exec(t);
    let cm;
    if (frac) {
      const val = Number(frac[1]) + Number(frac[2]) / Number(frac[3]);
      const u = frac[4] || (mode === 'UK Fitted' ? 'uk' : 'us');
      const us = u === 'uk' ? val + 0.125 : val;
      cm = us * Math.PI * 2.54;
    } else {
      const m = /^(\\d+(?:\\.\\d+)?)\\s*(cm|in|us|uk)?$/.exec(t);
      if (!m) throw new Error('Enter a valid hat size (e.g., 58 cm, 22.8 in, or 7 1/4 US).');
      const val = Number(m[1]);
      const u = m[2] || (mode === 'Inches (in)' ? 'in' : mode === 'US Fitted' ? 'us' : mode === 'UK Fitted' ? 'uk' : 'cm');
      if (u === 'cm') cm = val;
      else if (u === 'in') cm = val * 2.54;
      else if (u === 'us') cm = val * Math.PI * 2.54;
      else cm = (val + 0.125) * Math.PI * 2.54;
    }
    if (cm < 50 || cm > 66) throw new Error('Head circumference out of adult range (50–66 cm).');
    const us = Math.round((cm / (Math.PI * 2.54)) * 8) / 8;
    const uk = us - 0.125;
    const label = cm < 55 ? 'XS' : cm < 56.5 ? 'S' : cm < 58.5 ? 'M' : cm < 60.5 ? 'L' : cm < 62.5 ? 'XL' : 'XXL';
    return { cm: Number(cm.toFixed(1)), inches: Number((cm / 2.54).toFixed(2)), usFitted: fmtEighth(us), ukFitted: fmtEighth(uk), label };
  }

  function format(input, mode = 'Centimeters (cm)') {
    const r = convert(input, mode);
    return ['Circumference    : ' + r.cm + ' cm (' + r.inches + ' in)', 'US fitted        : ' + r.usFitted, 'UK fitted        : ' + r.ukFitted, 'Letter size      : ' + r.label].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '58 cm', modes: ['Centimeters (cm)', 'Inches (in)', 'US Fitted', 'UK Fitted'], code: true, placeholder: 'Enter 58 cm, 22.8 in, or 7 1/4 US…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('hat-size-convert converts cm, inches, US fitted, and UK fitted accurately', () => {
  const r = convert('58 cm');
  assert.equal(r.usFitted, '7 1/4');
  assert.equal(r.ukFitted, '7 1/8');
  assert.equal(r.label, 'M');
  assert.ok(Math.abs(convert('7 1/4 US').cm - 57.8) < 0.2);
  assert.match(format('58 cm'), /7 1\/4/);
  assert.throws(() => convert('30 cm'), /out of adult range/);
  assert.throws(() => convert('<b>sample</b>'), /valid hat size/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },
  {
    rank: 696, id: 'oven-temp-gas-mark', name: 'Oven temperature & Gas Mark',
    description: 'Convert oven temperatures between Celsius, Fahrenheit, Fan/Convection °C, and UK Gas Mark.',
    tags: 'oven temperature gas mark celsius fahrenheit fan convection baking converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const GAS_TABLE = [
    ['1/4', 110], ['1/2', 120], ['1', 140], ['2', 150], ['3', 165],
    ['4', 180], ['5', 190], ['6', 200], ['7', 220], ['8', 230], ['9', 240], ['10', 260]
  ];

  function nearestGas(c) {
    let best = GAS_TABLE[0], diff = Infinity;
    for (const row of GAS_TABLE) {
      const d = Math.abs(row[1] - c);
      if (d < diff) { diff = d; best = row; }
    }
    return best[0];
  }

  function convert(input, mode = 'Celsius (°C)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim().toLowerCase();
    if (!t) throw new Error('Enter oven temp (e.g., 180 C, 350 F, or Gas Mark 4).');
    const gm = /^(?:gas\\s*mark|gas|gm)\\s*(1\\/4|1\\/2|\\d+)$/.exec(t);
    let c;
    if (gm) {
      const row = GAS_TABLE.find(r => r[0] === gm[1]);
      if (!row) throw new Error('Gas Mark must be 1/4, 1/2, or 1–10.');
      c = row[1];
    } else if (mode === 'Gas Mark' && GAS_TABLE.some(r => r[0] === t)) {
      c = GAS_TABLE.find(r => r[0] === t)[1];
    } else {
      const m = /^(\\d+(?:\\.\\d+)?)\\s*(?:°\\s*)?(c|f|fan)?$/.exec(t);
      if (!m) throw new Error('Enter valid oven temp like "180 C", "350 F", or "Gas Mark 4".');
      const v = Number(m[1]), u = m[2] || (mode === 'Fahrenheit (°F)' ? 'f' : mode === 'Fan / Convection (°C)' ? 'fan' : 'c');
      if (u === 'f') c = (v - 32) * 5 / 9;
      else if (u === 'fan') c = v + 20;
      else c = v;
    }
    if (c < 50 || c > 350) throw new Error('Oven temperature must be between 50 °C (122 °F) and 350 °C (662 °F).');
    return {
      celsius: Math.round(c),
      fanCelsius: Math.round(c - 20),
      fahrenheit: Math.round(c * 9 / 5 + 32),
      gasMark: nearestGas(c)
    };
  }

  function format(input, mode = 'Celsius (°C)') {
    const r = convert(input, mode);
    return [
      'Conventional °C  : ' + r.celsius + ' °C',
      'Fan / Convection : ' + r.fanCelsius + ' °C',
      'Fahrenheit °F    : ' + r.fahrenheit + ' °F',
      'UK Gas Mark      : Gas Mark ' + r.gasMark
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, GAS_TABLE, convert, format,
    panelConfig: { sample: '180 C', modes: ['Celsius (°C)', 'Fahrenheit (°F)', 'Fan / Convection (°C)', 'Gas Mark'], code: true, placeholder: 'Enter 180 C, 350 F, or Gas Mark 4…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('oven-temp-gas-mark converts C, F, Fan C, and Gas Mark accurately', () => {
  const r = convert('180 C');
  assert.equal(r.fanCelsius, 160);
  assert.equal(r.fahrenheit, 356);
  assert.equal(r.gasMark, '4');
  assert.equal(convert('Gas Mark 6').celsius, 200);
  assert.match(format('180 C'), /Gas Mark 4/);
  assert.throws(() => convert('20 C'), /50 °C/);
  assert.throws(() => convert('<b>sample</b>'), /valid oven temp/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },
  {
    rank: 697, id: 'wind-chill-convert', name: 'Wind chill calculator',
    description: 'Calculate feels-like wind chill temperature in °C and °F using the official NWS/Canada formula.',
    tags: 'wind chill feels like temperature weather cold winter nws converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);

  function convert(input, mode = 'Metric (°C, km/h)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "temp, windSpeed" (e.g., -5, 30 for °C, km/h).');
    const parts = t.split(/[,;\\n]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "temperature, wind speed".');
    const temp = Number(parts[0].replace(/°?[cf]/i, '').trim());
    const wind = Number(parts[1].replace(/(?:km\\/h|kmh|mph)/i, '').trim());
    if (!Number.isFinite(temp) || !Number.isFinite(wind) || wind < 0) throw new Error('Enter finite temperature and wind >= 0.');
    const imp = mode === 'Imperial (°F, mph)';
    const tempC = imp ? (temp - 32) * 5 / 9 : temp;
    const windKmh = imp ? wind * 1.609344 : wind;
    if (tempC > 10) throw new Error('Wind chill is defined only at temperatures <= 10 °C (50 °F).');
    if (windKmh < 4.8) throw new Error('Wind chill requires wind speed >= 4.8 km/h (3 mph).');
    const v16 = Math.pow(windKmh, 0.16);
    const wcC = cz(13.12 + 0.6215 * tempC - 11.37 * v16 + 0.3965 * tempC * v16);
    const wcF = cz(wcC * 9 / 5 + 32);
    return { tempC: Number(tempC.toFixed(2)), windKmh: Number(windKmh.toFixed(2)), windChillC: Number(wcC.toFixed(2)), windChillF: Number(wcF.toFixed(2)) };
  }

  function format(input, mode = 'Metric (°C, km/h)') {
    const r = convert(input, mode);
    return ['Air temperature  : ' + r.tempC + ' °C', 'Wind speed       : ' + r.windKmh + ' km/h', 'Wind chill (°C)  : ' + r.windChillC + ' °C', 'Wind chill (°F)  : ' + r.windChillF + ' °F'].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '-5, 30', modes: ['Metric (°C, km/h)', 'Imperial (°F, mph)'], code: true, placeholder: 'Enter "temp, wind" (e.g., -5, 30 for °C, km/h)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('wind-chill-convert computes NWS/Canada wind chill accurately', () => {
  const r = convert('-5, 30');
  assert.ok(r.windChillC < -12 && r.windChillC > -14);
  assert.match(format('-5, 30'), /Wind chill \(°C\)/);
  assert.throws(() => convert('20, 30'), /<= 10 °C/);
  assert.throws(() => convert('-5, 2'), />= 4\.8 km\/h/);
  assert.throws(() => convert('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },
  {
    rank: 698, id: 'heat-index-convert', name: 'Heat index calculator',
    description: 'Calculate feels-like heat index in °F and °C from air temperature and relative humidity (NOAA formula).',
    tags: 'heat index humidity feels like weather summer noaa converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();

  function convert(input, mode = 'Fahrenheit (°F, RH%)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "temp, humidity%" (e.g., 90, 65% in °F or 32, 65% in °C).');
    const parts = t.split(/[,;\\n]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "temperature, relativeHumidity%".');
    const rawT = Number(parts[0].replace(/°?[cf]/i, '').trim());
    const rh = Number(parts[1].replace(/%$/, '').trim());
    if (!Number.isFinite(rawT) || !Number.isFinite(rh) || rh < 0 || rh > 100) {
      throw new Error('Humidity must be between 0% and 100%.');
    }
    const T = mode === 'Celsius (°C, RH%)' ? rawT * 9 / 5 + 32 : rawT;
    if (T < 80) throw new Error('NOAA Heat Index applies at temperatures >= 80 °F (26.7 °C).');
    const R = rh;
    const hiF = -42.379 + 2.04901523 * T + 10.14333127 * R - 0.22475541 * T * R
      - 0.00683783 * T * T - 0.05481717 * R * R + 0.00122874 * T * T * R
      + 0.00085282 * T * R * R - 0.00000199 * T * T * R * R;
    const hiC = (hiF - 32) * 5 / 9;
    const level = hiF < 90 ? 'Caution' : hiF < 103 ? 'Extreme Caution' : hiF < 125 ? 'Danger' : 'Extreme Danger';
    return { tempF: Number(T.toFixed(1)), humidityPct: rh, heatIndexF: Number(hiF.toFixed(1)), heatIndexC: Number(hiC.toFixed(1)), advisory: level };
  }

  function format(input, mode = 'Fahrenheit (°F, RH%)') {
    const r = convert(input, mode);
    return ['Air temperature  : ' + r.tempF + ' °F (RH ' + r.humidityPct + '%)', 'Heat index (°F)  : ' + r.heatIndexF + ' °F', 'Heat index (°C)  : ' + r.heatIndexC + ' °C', 'NOAA advisory    : ' + r.advisory].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '90, 65%', modes: ['Fahrenheit (°F, RH%)', 'Celsius (°C, RH%)'], code: true, placeholder: 'Enter "temp, humidity%" (e.g., 90, 65%)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('heat-index-convert computes NOAA Rothfusz heat index accurately', () => {
  const r = convert('90, 65%');
  assert.ok(r.heatIndexF > 101 && r.heatIndexF < 105);
  assert.match(format('90, 65%'), /Heat index \(°F\)/);
  assert.throws(() => convert('70, 50%'), />= 80 °F/);
  assert.throws(() => convert('90, 120%'), /0% and 100%/);
  assert.throws(() => convert('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },
  {
    rank: 699, id: 'dew-point-convert', name: 'Dew point calculator',
    description: 'Compute dew point temperature in °C and °F from air temperature and relative humidity (Magnus-Tetens).',
    tags: 'dew point humidity temperature weather hvac meteorology magnus converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);

  function convert(input, mode = 'Celsius (°C, RH%)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "temp, humidity%" (e.g., 25, 60%).');
    const parts = t.split(/[,;\\n]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "temperature, relativeHumidity%".');
    const rawT = Number(parts[0].replace(/°?[cf]/i, '').trim());
    const rh = Number(parts[1].replace(/%$/, '').trim());
    if (!Number.isFinite(rawT) || !Number.isFinite(rh) || rh <= 0 || rh > 100) {
      throw new Error('Relative humidity must be > 0% and <= 100%.');
    }
    const T = mode === 'Fahrenheit (°F, RH%)' ? (rawT - 32) * 5 / 9 : rawT;
    if (T < -60 || T > 80) throw new Error('Temperature must be between -60 °C and 80 °C.');
    const a = 17.625, b = 243.04;
    const gamma = Math.log(rh / 100) + (a * T) / (b + T);
    const dpC = cz((b * gamma) / (a - gamma));
    const dpF = cz(dpC * 9 / 5 + 32);
    return { tempC: Number(T.toFixed(2)), humidityPct: rh, dewPointC: Number(dpC.toFixed(2)), dewPointF: Number(dpF.toFixed(2)) };
  }

  function format(input, mode = 'Celsius (°C, RH%)') {
    const r = convert(input, mode);
    return ['Air temperature  : ' + r.tempC + ' °C (RH ' + r.humidityPct + '%)', 'Dew point (°C)   : ' + r.dewPointC + ' °C', 'Dew point (°F)   : ' + r.dewPointF + ' °F'].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '25, 60%', modes: ['Celsius (°C, RH%)', 'Fahrenheit (°F, RH%)'], code: true, placeholder: 'Enter "temp, humidity%" (e.g., 25, 60%)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('dew-point-convert computes Magnus-Tetens dew point accurately', () => {
  const sat = convert('20, 100%');
  assert.equal(sat.dewPointC, 20);
  const r = convert('25, 60%');
  assert.ok(r.dewPointC > 16.5 && r.dewPointC < 17.0);
  assert.match(format('25, 60%'), /Dew point \(°C\)/);
  assert.throws(() => convert('25, 0%'), /> 0%/);
  assert.throws(() => convert('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  },
  {
    rank: 700, id: 'dbm-to-watts', name: 'dBm to Watts / mW converter',
    description: 'Convert RF power between dBm, dBW, Watts (W), and milliwatts (mW) with exact logarithmic formulas.',
    tags: 'dbm dbw watts mw rf power radio wifi antenna wireless converter',
    coreBody: `  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fmt = n => {
    const c = cz(n);
    if (c === 0) return '0';
    if (Math.abs(c) >= 1e9 || (Math.abs(c) > 0 && Math.abs(c) < 1e-6)) return Number(c.toPrecision(8)).toExponential();
    return String(cz(Number(c.toFixed(6))));
  };

  function convert(input, mode = 'Auto (dBm default)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter RF power (e.g., 30 dBm, 0 dBW, 1 W, or 100 mW).');
    const m = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?)\\s*(dbm|dbw|mw|w)?$/i.exec(t.replace(/,/g, ''));
    if (!m) throw new Error('Enter a valid number with optional unit: dBm, dBW, W, or mW.');
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    const suf = (m[2] || '').toLowerCase();
    let unit;
    if (suf) unit = suf;
    else if (mode === 'Watts (W)') unit = 'w';
    else if (mode === 'Milliwatts (mW)') unit = 'mw';
    else if (mode === 'dBW') unit = 'dbw';
    else unit = 'dbm';

    let dbm;
    if (unit === 'dbm') dbm = val;
    else if (unit === 'dbw') dbm = val + 30;
    else if (unit === 'mw') {
      if (val <= 0) throw new Error('Linear power in mW must be greater than 0.');
      dbm = 10 * Math.log10(val);
    } else {
      if (val <= 0) throw new Error('Linear power in Watts must be greater than 0.');
      dbm = 10 * Math.log10(val * 1000);
    }
    const mw = Math.pow(10, dbm / 10);
    const watts = mw / 1000;
    if (!Number.isFinite(mw) || !Number.isFinite(watts)) throw new Error('Value is out of representable range.');
    return { fromUnit: unit, dbm: cz(dbm), dbw: cz(dbm - 30), mw: cz(mw), watts: cz(watts) };
  }

  function format(input, mode = 'Auto (dBm default)') {
    const r = convert(input, mode);
    return [
      'dBm              : ' + fmt(r.dbm) + ' dBm',
      'dBW              : ' + fmt(r.dbw) + ' dBW',
      'Milliwatts (mW)  : ' + fmt(r.mw) + ' mW',
      'Watts (W)        : ' + fmt(r.watts) + ' W'
    ].join('\\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '30 dBm', modes: ['Auto (dBm default)', 'dBm', 'dBW', 'Watts (W)', 'Milliwatts (mW)'], code: true, placeholder: 'Enter 30 dBm, 0 dBW, 1 W, or 100 mW…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('dbm-to-watts converts dBm, dBW, mW, and W accurately', () => {
  const w1 = convert('30 dBm');
  assert.equal(w1.watts, 1);
  assert.equal(w1.mw, 1000);
  assert.equal(w1.dbw, 0);

  const mw1 = convert('0 dBm');
  assert.equal(mw1.mw, 1);
  assert.equal(mw1.watts, 0.001);
  assert.equal(mw1.dbw, -30);

  const fromW = convert('1 W');
  assert.equal(fromW.dbm, 30);
  assert.equal(Object.is(convert('-0 dBm').dbm, 0), true);
  assert.match(format('30 dBm'), /Watts \(W\)\s+: 1 W/);
  assert.throws(() => convert('0 W'), /greater than 0/);
  assert.throws(() => convert('-5 mW'), /greater than 0/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
`
  }
];

function checkNoCollisions(newIds) {
  const existing = new Set();
  const toolsRoot = path.join(ROOT_DIR, 'tools');
  for (const cat of fs.readdirSync(toolsRoot, { withFileTypes: true })) {
    if (!cat.isDirectory()) continue;
    const catPath = path.join(toolsRoot, cat.name);
    for (const d of fs.readdirSync(catPath, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      const mp = path.join(catPath, d.name, 'meta.json');
      if (!fs.existsSync(mp)) continue;
      const meta = JSON.parse(fs.readFileSync(mp, 'utf8'));
      if (meta.rank <= 600) existing.add(meta.id);
    }
  }
  const collisions = newIds.filter(id => existing.has(id));
  if (collisions.length) {
    throw new Error('ID collision with existing Rank 1–600 tools: ' + collisions.join(', '));
  }
}

function generateAll() {
  const allIds = [...LINEAR_SPECS.map(r => r[1]), ...SPECIAL_SPECS.map(s => s.id)];
  if (new Set(allIds).size !== 100) throw new Error('Expected 100 unique IDs, got ' + new Set(allIds).size);
  checkNoCollisions(allIds);

  const generated = [];
  for (const row of LINEAR_SPECS) {
    const [rank, id, name, from, to, related, sample, tags, nonNegative] = row;
    const spec = {
      rank, id, name, from, to, related, sample,
      tags: `${tags} converter`,
      description: `Convert ${REG[from].label.toLowerCase()} to ${REG[to].label.toLowerCase()} and related units accurately.`,
      nonNegative: nonNegative !== false
    };
    const dir = path.join(ROOT_DIR, 'tools', 'converters', id);
    writeLf(path.join(dir, 'meta.json'), buildMeta(spec));
    writeLf(path.join(dir, 'core.js'), buildLinearCore(spec));
    writeLf(path.join(dir, 'core.test.js'), buildLinearTest(spec));
    generated.push({ rank, id });
  }

  for (const spec of SPECIAL_SPECS) {
    const dir = path.join(ROOT_DIR, 'tools', 'converters', spec.id);
    writeLf(path.join(dir, 'meta.json'), buildMeta(spec));
    writeLf(path.join(dir, 'core.js'), umdWrap(spec.id, spec.coreBody));
    writeLf(path.join(dir, 'core.test.js'), spec.testCode);
    generated.push({ rank: spec.rank, id: spec.id });
  }

  generated.sort((a, b) => a.rank - b.rank);
  for (let i = 0; i < 100; i++) {
    if (generated[i].rank !== 601 + i) {
      throw new Error(`Rank gap at index ${i}: expected ${601 + i}, got ${generated[i].rank}`);
    }
  }
  console.log(`Generated ${generated.length} Wave 6 Stream A tools (Ranks 601–700).`);
}

generateAll();

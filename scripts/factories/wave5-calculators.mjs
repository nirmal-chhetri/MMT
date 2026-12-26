#!/usr/bin/env node
/**
 * Deterministic Wave 5 Software Factory — Stream B (Ranks 341–430, 90 Tier-2 Calculators).
 * Generates standalone tools/calculators/<id>/{meta.json, core.js, core.test.js} with LF endings.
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
    category: 'Calculators',
    icon: spec.icon,
    description: spec.description,
    tags: spec.tags,
    rank: spec.rank,
    tier: 2,
    template: 'text',
    module: `./tools/calculators/${spec.id}/core.js`,
    route: `/tools/${spec.id}/`,
    maxInputBytes: spec.maxInputBytes || 512,
    offline: true
  }, null, 2) + '\n';
}

function buildCore(spec) {
  const maxBytes = spec.maxInputBytes || 512;
  const limitLabel = maxBytes.toLocaleString('en-US');
  const prelude = `  const MAX_INPUT_BYTES = ${maxBytes};
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = (n, d = 6) => {
    const c = cz(n);
    if (c === 0) return '0';
    const a = Math.abs(c);
    if (a >= 1e12 || a < 1e-6) return Number(c.toPrecision(8)).toExponential();
    return String(cz(Number(c.toFixed(d))));
  };
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);
  function checkStr(input, emptyMsg) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the ${limitLabel} byte limit.');
    const t = input.trim();
    if (!t) throw new Error(emptyMsg);
    return t;
  }
  function parseNumToken(raw) {
    const s = raw
      .replace(/^[a-zA-Z0-9 _/()-]*[:=]\\s*/, '')
      .replace(/^[$€£¥]/, '')
      .replace(/(?:%|years?|yrs?|months?|mo|days?|hrs?|hours?|mins?|secs?|km|cm|mm|ft|in|kg|lb|lbs|kw|hz|khz|mhz|ghz|deg|°|rad|oz|w|m|s|g)$/i, '')
      .replace(/,/g, '')
      .trim();
    if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?$/i.test(s)) throw new Error('Invalid number: "' + raw + '".');
    const v = Number(s);
    if (!Number.isFinite(v)) throw new Error('Enter finite numbers.');
    return cz(v);
  }
  function parseNums(t, min, max, usage) {
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < min || parts.length > max) throw new Error(usage);
    return parts.map(parseNumToken);
  }`;

  const body = `${prelude}
${spec.body}

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: ${JSON.stringify(spec.sample)},
      modes: ${JSON.stringify(spec.modes)},
      code: true,
      placeholder: ${JSON.stringify(spec.placeholder)},
      limitText: 'Up to ${limitLabel} bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };`;
  return umdWrap(spec.id, body);
}

const TOOLS = [
  /* ==========================================================================
   * GROUP 1: FINANCE & BUSINESS (Ranks 341–365)
   * ======================================================================== */

  // 341: auto-loan
  {
    rank: 341, id: 'auto-loan', name: 'Auto loan calculator', icon: 'tag',
    description: 'Estimate monthly auto loan payments, total interest, and payoff cost with down payment and tax.',
    tags: 'auto loan car payment financing apr down payment interest finance calculator',
    sample: '32000, 5000, 6.5%, 60',
    modes: ['Monthly Payment', 'Biweekly Summary'],
    placeholder: 'Enter "price, downPayment, apr%, months" (optional 5th: salesTax%)…',
    body: `
  function calculate(input, mode = 'Monthly Payment') {
    const t = checkStr(input, 'Enter "price, downPayment, apr%, months" (e.g., 32000, 5000, 6.5%, 60).');
    const nums = parseNums(t, 4, 5, 'Enter 4 or 5 values: "price, downPayment, apr%, months" (optional salesTax%).');
    const [price, down, apr, months, taxPct = 0] = nums;
    if (price <= 0 || down < 0 || taxPct < 0 || taxPct > 50) throw new Error('Price must be > 0, down payment >= 0, and tax 0–50%.');
    if (apr < 0 || apr > 100 || months <= 0 || months > 360) throw new Error('APR must be 0–100% and term 1–360 months.');
    const taxAmount = cz(price * (taxPct / 100));
    const principal = cz(price + taxAmount - down);
    if (principal < 0) throw new Error('Down payment cannot exceed total vehicle cost.');
    const r = apr / 100 / 12;
    const monthly = principal === 0 ? 0 : (r === 0 ? principal / months : principal * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1));
    const totalPaid = cz(monthly * months);
    const totalInterest = cz(totalPaid - principal);
    return {
      mode, price, downPayment: down, taxAmount, principal, apr, months,
      monthlyPayment: cz(monthly), biweeklyPayment: cz(monthly / 2),
      totalPaid, totalInterest, totalCost: cz(totalPaid + down)
    };
  }
  function format(input, mode = 'Monthly Payment') {
    const r = calculate(input, mode);
    const lines = [
      'Loan principal   : ' + fm(r.principal),
      'Term & APR       : ' + r.months + ' months @ ' + fmt(r.apr, 3) + '%',
      'Monthly payment  : ' + fm(r.monthlyPayment)
    ];
    if (mode === 'Biweekly Summary') lines.push('Biweekly (half)  : ' + fm(r.biweeklyPayment));
    lines.push('Total interest   : ' + fm(r.totalInterest), 'Total loan paid  : ' + fm(r.totalPaid), 'Total cost w/down: ' + fm(r.totalCost));
    return lines.join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('auto-loan computes zero-APR, standard APR, and tax accurately', () => {
  const z = calculate('24000, 4000, 0%, 40');
  assert.equal(z.principal, 20000);
  assert.equal(z.monthlyPayment, 500);
  assert.equal(z.totalInterest, 0);

  const std = calculate('32000, 5000, 6.5%, 60');
  assert.equal(std.principal, 27000);
  assert.ok(Math.abs(std.monthlyPayment - 528.2856) < 0.01);
  assert.match(format('32000, 5000, 6.5%, 60', 'Biweekly Summary'), /Biweekly/);

  const zeroDown = calculate('10000, -0, 0%, 10');
  assert.equal(Object.is(zeroDown.downPayment, 0), true);
  assert.throws(() => calculate('10000, 15000, 5%, 36'), /cannot exceed/);
  assert.throws(() => calculate('<b>sample</b>'), /4 or 5 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 342: credit-card-payoff
  {
    rank: 342, id: 'credit-card-payoff', name: 'Credit card payoff calculator', icon: 'tag',
    description: 'Calculate months to pay off credit card debt or the monthly payment required to clear it.',
    tags: 'credit card payoff debt apr monthly payment interest finance calculator',
    sample: '5000, 19.99%, 200',
    modes: ['Months to Payoff (balance, apr%, monthly)', 'Monthly Needed (balance, apr%, months)'],
    placeholder: 'Enter "balance, apr%, monthlyPayment" (or months in second mode)…',
    body: `
  function calculate(input, mode = 'Months to Payoff (balance, apr%, monthly)') {
    const t = checkStr(input, 'Enter "balance, apr%, monthlyPayment" (e.g., 5000, 19.99%, 200).');
    const [balance, apr, third] = parseNums(t, 3, 3, 'Enter 3 values: "balance, apr%, monthly" or "balance, apr%, months".');
    if (balance <= 0 || third <= 0) throw new Error('Balance and payment/months must be greater than 0.');
    if (apr < 0 || apr > 100) throw new Error('APR must be between 0% and 100%.');
    const r = apr / 100 / 12;
    if (mode === 'Monthly Needed (balance, apr%, months)') {
      if (third > 600) throw new Error('Target months must be <= 600.');
      const monthly = r === 0 ? balance / third : balance * r / (1 - Math.pow(1 + r, -third));
      const totalPaid = cz(monthly * third);
      return { mode, balance, apr, months: third, monthlyPayment: cz(monthly), totalPaid, totalInterest: cz(totalPaid - balance) };
    }
    const firstInterest = balance * r;
    if (r > 0 && third <= firstInterest) {
      throw new Error('Monthly payment must exceed first-month interest (' + fm(firstInterest) + ').');
    }
    const exactMonths = r === 0 ? balance / third : -Math.log(1 - balance * r / third) / Math.log(1 + r);
    const months = Math.ceil(exactMonths);
    const totalPaid = cz(third * exactMonths);
    return {
      mode, balance, apr, monthlyPayment: third,
      exactMonths: cz(exactMonths), months, years: cz(exactMonths / 12),
      totalPaid, totalInterest: cz(totalPaid - balance)
    };
  }
  function format(input, mode = 'Months to Payoff (balance, apr%, monthly)') {
    const r = calculate(input, mode);
    if (mode === 'Monthly Needed (balance, apr%, months)') {
      return [
        'Starting balance : ' + fm(r.balance) + ' @ ' + fmt(r.apr, 2) + '% APR',
        'Payoff target    : ' + fmt(r.months, 2) + ' months',
        'Monthly needed   : ' + fm(r.monthlyPayment),
        'Total interest   : ' + fm(r.totalInterest),
        'Total paid       : ' + fm(r.totalPaid)
      ].join('\\n');
    }
    return [
      'Starting balance : ' + fm(r.balance) + ' @ ' + fmt(r.apr, 2) + '% APR',
      'Monthly payment  : ' + fm(r.monthlyPayment),
      'Time to payoff   : ' + r.months + ' months (' + fmt(r.years, 2) + ' years)',
      'Total interest   : ' + fm(r.totalInterest),
      'Total paid       : ' + fm(r.totalPaid)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('credit-card-payoff computes payoff timeline and required payment', () => {
  const z = calculate('2400, 0%, 200');
  assert.equal(z.months, 12);
  assert.equal(z.totalInterest, 0);

  const r = calculate('5000, 19.99%, 200');
  assert.equal(r.months, 33);
  assert.ok(r.totalInterest > 1400 && r.totalInterest < 1600);

  const req = calculate('5000, 12%, 24', 'Monthly Needed (balance, apr%, months)');
  assert.ok(Math.abs(req.monthlyPayment - 235.3674) < 0.01);
  assert.match(format('5000, 19.99%, 200'), /Time to payoff/);
  assert.throws(() => calculate('5000, 24%, 90'), /exceed first-month interest/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 343: apr-to-apy
  {
    rank: 343, id: 'apr-to-apy', name: 'APR to APY calculator', icon: 'percent',
    description: 'Convert nominal Annual Percentage Rate (APR) to effective Annual Percentage Yield (APY).',
    tags: 'apr apy compound interest effective yield banking rate finance calculator',
    sample: '6%',
    modes: ['Monthly (12/yr)', 'Daily (365/yr)', 'Quarterly (4/yr)', 'Semiannual (2/yr)', 'Continuous'],
    placeholder: 'Enter "apr%" or "apr%, compoundsPerYear" (e.g., 6% or 6%, 12)…',
    body: `
  const FREQ = { 'Monthly (12/yr)': 12, 'Daily (365/yr)': 365, 'Quarterly (4/yr)': 4, 'Semiannual (2/yr)': 2, Continuous: Infinity };
  function apyOf(r, n) {
    return !Number.isFinite(n) ? (Math.exp(r) - 1) * 100 : (Math.pow(1 + r / n, n) - 1) * 100;
  }
  function calculate(input, mode = 'Monthly (12/yr)') {
    const t = checkStr(input, 'Enter nominal APR % (e.g., 6% or 6%, 12).');
    const nums = parseNums(t, 1, 2, 'Enter 1 or 2 values: "apr%" or "apr%, compoundsPerYear".');
    const apr = nums[0];
    if (apr < 0 || apr > 500) throw new Error('APR must be between 0% and 500%.');
    let n = nums.length === 2 ? nums[1] : (FREQ[mode] ?? 12);
    if (nums.length === 2 && (!Number.isInteger(n) || n < 1 || n > 100000)) {
      throw new Error('Compounding frequency must be an integer between 1 and 100,000.');
    }
    const r = apr / 100;
    return {
      apr, compoundsPerYear: n, apy: cz(apyOf(r, n)),
      monthly: cz(apyOf(r, 12)), daily: cz(apyOf(r, 365)),
      quarterly: cz(apyOf(r, 4)), continuous: cz(apyOf(r, Infinity))
    };
  }
  function format(input, mode = 'Monthly (12/yr)') {
    const r = calculate(input, mode);
    const label = Number.isFinite(r.compoundsPerYear) ? r.compoundsPerYear + '/yr' : 'continuous';
    return [
      'Nominal APR      : ' + fmt(r.apr, 4) + '%',
      'Effective APY    : ' + fmt(r.apy, 4) + '% (' + label + ')',
      'Quarterly (4/yr) : ' + fmt(r.quarterly, 4) + '%',
      'Monthly (12/yr)  : ' + fmt(r.monthly, 4) + '%',
      'Daily (365/yr)   : ' + fmt(r.daily, 4) + '%',
      'Continuous       : ' + fmt(r.continuous, 4) + '%'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('apr-to-apy converts nominal APR across compounding frequencies', () => {
  const m = calculate('6%');
  assert.ok(Math.abs(m.apy - ((Math.pow(1 + 0.06 / 12, 12) - 1) * 100)) < 1e-9);
  const c = calculate('6%', 'Continuous');
  assert.ok(Math.abs(c.apy - ((Math.exp(0.06) - 1) * 100)) < 1e-9);
  assert.equal(Object.is(calculate('-0').apy, 0), true);
  assert.match(format('6%'), /Effective APY\s+: 6\.1678%/);
  assert.throws(() => calculate('-2%'), /between 0% and 500%/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 344: apy-to-apr
  {
    rank: 344, id: 'apy-to-apr', name: 'APY to APR calculator', icon: 'percent',
    description: 'Convert effective Annual Percentage Yield (APY) back to nominal APR for any compounding schedule.',
    tags: 'apy apr nominal rate effective yield compounding finance calculator',
    sample: '6.1678%',
    modes: ['Monthly (12/yr)', 'Daily (365/yr)', 'Quarterly (4/yr)', 'Semiannual (2/yr)', 'Continuous'],
    placeholder: 'Enter "apy%" or "apy%, compoundsPerYear" (e.g., 6.1678% or 5%, 12)…',
    body: `
  const FREQ = { 'Monthly (12/yr)': 12, 'Daily (365/yr)': 365, 'Quarterly (4/yr)': 4, 'Semiannual (2/yr)': 2, Continuous: Infinity };
  function aprOf(y, n) {
    return !Number.isFinite(n) ? Math.log(1 + y) * 100 : n * (Math.pow(1 + y, 1 / n) - 1) * 100;
  }
  function calculate(input, mode = 'Monthly (12/yr)') {
    const t = checkStr(input, 'Enter effective APY % (e.g., 6.1678% or 5%, 12).');
    const nums = parseNums(t, 1, 2, 'Enter 1 or 2 values: "apy%" or "apy%, compoundsPerYear".');
    const apy = nums[0];
    if (apy < 0 || apy > 1000) throw new Error('APY must be between 0% and 1000%.');
    const n = nums.length === 2 ? nums[1] : (FREQ[mode] ?? 12);
    if (nums.length === 2 && (!Number.isInteger(n) || n < 1 || n > 100000)) {
      throw new Error('Compounding frequency must be an integer between 1 and 100,000.');
    }
    const y = apy / 100;
    return {
      apy, compoundsPerYear: n, apr: cz(aprOf(y, n)),
      monthly: cz(aprOf(y, 12)), daily: cz(aprOf(y, 365)),
      quarterly: cz(aprOf(y, 4)), continuous: cz(aprOf(y, Infinity))
    };
  }
  function format(input, mode = 'Monthly (12/yr)') {
    const r = calculate(input, mode);
    const label = Number.isFinite(r.compoundsPerYear) ? r.compoundsPerYear + '/yr' : 'continuous';
    return [
      'Effective APY    : ' + fmt(r.apy, 4) + '%',
      'Nominal APR      : ' + fmt(r.apr, 4) + '% (' + label + ')',
      'Quarterly (4/yr) : ' + fmt(r.quarterly, 4) + '%',
      'Monthly (12/yr)  : ' + fmt(r.monthly, 4) + '%',
      'Daily (365/yr)   : ' + fmt(r.daily, 4) + '%',
      'Continuous       : ' + fmt(r.continuous, 4) + '%'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('apy-to-apr recovers nominal APR accurately', () => {
  const m = calculate('6.16778118645%');
  assert.ok(Math.abs(m.apr - 6) < 1e-6);
  const c = calculate(String((Math.exp(0.06) - 1) * 100), 'Continuous');
  assert.ok(Math.abs(c.apr - 6) < 1e-9);
  assert.equal(Object.is(calculate('-0').apr, 0), true);
  assert.match(format('6.1678%'), /Nominal APR\s+: 6%/);
  assert.throws(() => calculate('-1%'), /between 0% and 1000%/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 345: hourly-to-salary
  {
    rank: 345, id: 'hourly-to-salary', name: 'Hourly to salary calculator', icon: 'tag',
    description: 'Convert hourly wage to annual, monthly, biweekly, weekly, and daily salary or reverse.',
    tags: 'hourly wage salary annual monthly biweekly paycheck income calculator',
    sample: '35, 40, 52',
    modes: ['Hourly → Salary', 'Salary → Hourly'],
    placeholder: 'Enter "hourlyRate" or "hourlyRate, hoursPerWeek, weeksPerYear"…',
    body: `
  function calculate(input, mode = 'Hourly → Salary') {
    const t = checkStr(input, 'Enter "hourlyRate" or "hourlyRate, hoursPerWeek, weeksPerYear" (e.g., 35, 40, 52).');
    const [val, hrs = 40, wks = 52] = parseNums(t, 1, 3, 'Enter 1 to 3 values: "rate, hoursPerWeek, weeksPerYear".');
    if (val < 0 || hrs <= 0 || hrs > 168 || wks <= 0 || wks > 52) {
      throw new Error('Rate must be >= 0, hours/week in (0, 168], and weeks/year in (0, 52].');
    }
    const annualHours = cz(hrs * wks);
    const annual = mode === 'Salary → Hourly' ? cz(val) : cz(val * annualHours);
    const hourly = mode === 'Salary → Hourly' ? cz(val / annualHours) : cz(val);
    return {
      mode, hourly, hoursPerWeek: hrs, weeksPerYear: wks, annualHours,
      daily: cz((hourly * hrs) / 5), weekly: cz(hourly * hrs),
      biweekly: cz(annual / 26), monthly: cz(annual / 12), annual
    };
  }
  function format(input, mode = 'Hourly → Salary') {
    const r = calculate(input, mode);
    return [
      'Hourly rate      : ' + fm(r.hourly) + ' (' + fmt(r.hoursPerWeek, 2) + ' h/wk × ' + fmt(r.weeksPerYear, 2) + ' wk)',
      'Daily (5-day)    : ' + fm(r.daily),
      'Weekly           : ' + fm(r.weekly),
      'Biweekly (26/yr) : ' + fm(r.biweekly),
      'Monthly (12/yr)  : ' + fm(r.monthly),
      'Annual salary    : ' + fm(r.annual)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('hourly-to-salary converts forward and reverse wage periods', () => {
  const r = calculate('35, 40, 52');
  assert.equal(r.annual, 72800);
  assert.equal(r.weekly, 1400);
  assert.equal(r.biweekly, 2800);

  const rev = calculate('72800, 40, 52', 'Salary → Hourly');
  assert.equal(rev.hourly, 35);
  assert.equal(Object.is(calculate('-0').annual, 0), true);
  assert.match(format('35, 40, 52'), /Annual salary\s+: 72800\.00/);
  assert.throws(() => calculate('-10'), /Rate must be >= 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 346: overtime-pay
  {
    rank: 346, id: 'overtime-pay', name: 'Overtime pay calculator', icon: 'tag',
    description: 'Calculate regular pay, overtime pay (1.5× or 2×), total gross pay, and blended hourly rate.',
    tags: 'overtime pay time and a half double time hourly wages payroll calculator',
    sample: '25, 40, 8',
    modes: ['1.5× Time-and-a-Half', '2.0× Double Time'],
    placeholder: 'Enter "hourlyRate, regularHours, overtimeHours" (optional 4th: multiplier)…',
    body: `
  function calculate(input, mode = '1.5× Time-and-a-Half') {
    const t = checkStr(input, 'Enter "hourlyRate, regularHours, overtimeHours" (e.g., 25, 40, 8).');
    const nums = parseNums(t, 3, 4, 'Enter 3 or 4 values: "hourlyRate, regularHours, overtimeHours" (optional multiplier).');
    const [rate, regHrs, otHrs] = nums;
    const mult = nums.length === 4 ? nums[3] : (mode === '2.0× Double Time' ? 2 : 1.5);
    if (rate < 0 || regHrs < 0 || otHrs < 0 || mult <= 0 || mult > 10) {
      throw new Error('Rate and hours must be >= 0 and multiplier in (0, 10].');
    }
    const regularPay = cz(rate * regHrs);
    const overtimeRate = cz(rate * mult);
    const overtimePay = cz(overtimeRate * otHrs);
    const totalPay = cz(regularPay + overtimePay);
    const totalHours = cz(regHrs + otHrs);
    const blendedRate = totalHours > 0 ? cz(totalPay / totalHours) : 0;
    return { rate, regHrs, otHrs, multiplier: mult, regularPay, overtimeRate, overtimePay, totalPay, totalHours, blendedRate };
  }
  function format(input, mode = '1.5× Time-and-a-Half') {
    const r = calculate(input, mode);
    return [
      'Regular pay      : ' + fm(r.regularPay) + ' (' + fmt(r.regHrs, 2) + ' h @ ' + fm(r.rate) + ')',
      'Overtime pay     : ' + fm(r.overtimePay) + ' (' + fmt(r.otHrs, 2) + ' h @ ' + fm(r.overtimeRate) + ', ' + r.multiplier + '×)',
      'Total hours      : ' + fmt(r.totalHours, 2) + ' h',
      'Total gross pay  : ' + fm(r.totalPay),
      'Blended rate/hr  : ' + fm(r.blendedRate)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('overtime-pay calculates 1.5x, 2x, and custom multipliers', () => {
  const r = calculate('25, 40, 8');
  assert.equal(r.regularPay, 1000);
  assert.equal(r.overtimeRate, 37.5);
  assert.equal(r.overtimePay, 300);
  assert.equal(r.totalPay, 1300);

  const dbl = calculate('25, 40, 8', '2.0× Double Time');
  assert.equal(dbl.overtimePay, 400);
  assert.equal(dbl.totalPay, 1400);
  assert.equal(Object.is(calculate('-0, 0, 0').totalPay, 0), true);
  assert.match(format('25, 40, 8'), /Total gross pay\s+: 1300\.00/);
  assert.throws(() => calculate('-5, 40, 8'), /must be >= 0/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 347: paycheck-tax-split
  {
    rank: 347, id: 'paycheck-tax-split', name: 'Paycheck tax split calculator', icon: 'tag',
    description: 'Break down gross paycheck into federal, state, FICA taxes, pre-tax retirement, and net take-home.',
    tags: 'paycheck tax split federal state fica 401k withholding net take home calculator',
    sample: '4000, 15%, 5%, 7.65%',
    modes: ['Per Paycheck', 'Annualized (26 biweekly)'],
    placeholder: 'Enter "gross, federal%, state%, fica%" (optional 5th: preTax%)…',
    body: `
  function calculate(input, mode = 'Per Paycheck') {
    const t = checkStr(input, 'Enter "gross, federal%, state%, fica%" (e.g., 4000, 15%, 5%, 7.65%).');
    const [gross, fedPct, statePct = 0, ficaPct = 7.65, preTaxPct = 0] = parseNums(t, 2, 5, 'Enter 2 to 5 values: "gross, federal%, state%, fica%, preTax%".');
    if (gross < 0) throw new Error('Gross pay cannot be negative.');
    if (fedPct < 0 || statePct < 0 || ficaPct < 0 || preTaxPct < 0 || fedPct + statePct + ficaPct + preTaxPct > 100) {
      throw new Error('Tax and deduction percentages must be >= 0% and total <= 100%.');
    }
    const mult = mode === 'Annualized (26 biweekly)' ? 26 : 1;
    const base = cz(gross * mult);
    const preTax = cz(base * preTaxPct / 100);
    const taxable = cz(base - preTax);
    const federal = cz(taxable * fedPct / 100);
    const state = cz(taxable * statePct / 100);
    const fica = cz(base * ficaPct / 100);
    const totalTax = cz(federal + state + fica);
    const netPay = cz(base - preTax - totalTax);
    const effectiveTaxPct = base > 0 ? cz((totalTax / base) * 100) : 0;
    return { mode, gross: base, preTax, federal, state, fica, totalTax, netPay, effectiveTaxPct };
  }
  function format(input, mode = 'Per Paycheck') {
    const r = calculate(input, mode);
    return [
      'Gross pay        : ' + fm(r.gross),
      'Pre-tax contrib  : ' + fm(r.preTax),
      'Federal tax      : ' + fm(r.federal),
      'State tax        : ' + fm(r.state),
      'FICA (SS+Med)    : ' + fm(r.fica),
      'Total taxes      : ' + fm(r.totalTax) + ' (' + fmt(r.effectiveTaxPct, 2) + '%)',
      'Net take-home    : ' + fm(r.netPay)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('paycheck-tax-split computes tax buckets and take-home pay', () => {
  const r = calculate('4000, 15%, 5%, 7.65%');
  assert.equal(r.federal, 600);
  assert.equal(r.state, 200);
  assert.equal(r.fica, 306);
  assert.equal(r.netPay, 2894);

  const pre = calculate('4000, 10%, 5%, 7.65%, 10%');
  assert.equal(pre.preTax, 400);
  assert.equal(pre.federal, 360);
  assert.equal(Object.is(calculate('-0, 10%, 0%, 0%').netPay, 0), true);
  assert.match(format('4000, 15%, 5%, 7.65%'), /Net take-home\s+: 2894\.00/);
  assert.throws(() => calculate('4000, 60%, 30%, 20%'), /total <= 100%/);
  assert.throws(() => calculate('<b>sample</b>'), /2 to 5 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 348: freelance-rate
  {
    rank: 348, id: 'freelance-rate', name: 'Freelance rate calculator', icon: 'tag',
    description: 'Compute target freelance hourly and day rates from desired net income, overhead, billable hours, and taxes.',
    tags: 'freelance rate consulting hourly day rate self employed billing calculator',
    sample: '90000, 12000, 1200, 28%',
    modes: ['Target Rate'],
    placeholder: 'Enter "targetAnnualNet, expenses, billableHours, taxRate%"…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "targetAnnualNet, expenses, billableHours, taxRate%" (e.g., 90000, 12000, 1200, 28%).');
    const [targetNet, expenses = 5000, billableHours = 1000, taxPct = 25] = parseNums(t, 1, 4, 'Enter 1 to 4 values: "targetNet, expenses, billableHours, taxRate%".');
    if (targetNet < 0 || expenses < 0) throw new Error('Target net income and expenses cannot be negative.');
    if (billableHours <= 0 || billableHours > 4000) throw new Error('Billable hours/year must be in (0, 4000].');
    if (taxPct < 0 || taxPct >= 100) throw new Error('Tax rate must be >= 0% and less than 100%.');
    const grossNeeded = cz((targetNet + expenses) / (1 - taxPct / 100));
    const taxReserve = cz(grossNeeded * (taxPct / 100));
    const hourlyRate = cz(grossNeeded / billableHours);
    return {
      targetNet, expenses, billableHours, taxPct, grossNeeded, taxReserve,
      hourlyRate, dayRate: cz(hourlyRate * 8), monthlyGross: cz(grossNeeded / 12)
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Gross revenue    : ' + fm(r.grossNeeded) + '/yr',
      'Tax reserve      : ' + fm(r.taxReserve) + ' (' + fmt(r.taxPct, 2) + '%)',
      'Hourly rate      : ' + fm(r.hourlyRate) + '/hr (' + fmt(r.billableHours, 0) + ' billable hrs)',
      'Day rate (8h)    : ' + fm(r.dayRate) + '/day',
      'Monthly target   : ' + fm(r.monthlyGross) + '/mo'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('freelance-rate computes gross target, hourly, and day rates', () => {
  const r = calculate('75000, 0, 1000, 25%');
  assert.equal(r.grossNeeded, 100000);
  assert.equal(r.hourlyRate, 100);
  assert.equal(r.dayRate, 800);
  assert.equal(Object.is(calculate('-0, 0, 1000, 0%').hourlyRate, 0), true);
  assert.match(format('90000, 12000, 1200, 28%'), /Hourly rate\s+: 118\.06/);
  assert.throws(() => calculate('90000, 0, 1000, 100%'), /less than 100%/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 349: commission-calc
  {
    rank: 349, id: 'commission-calc', name: 'Sales commission calculator', icon: 'tag',
    description: 'Compute sales commission earnings, base-plus-commission total, and effective rate.',
    tags: 'sales commission base pay quota earnings percentage business calculator',
    sample: '50000, 7.5%, 2000',
    modes: ['Commission + Base', 'Commission Only'],
    placeholder: 'Enter "salesAmount, commissionRate%" (optional 3rd: basePay)…',
    body: `
  function calculate(input, mode = 'Commission + Base') {
    const t = checkStr(input, 'Enter "salesAmount, commissionRate%" (optional 3rd: basePay), e.g., 50000, 7.5%, 2000.');
    const [sales, rate, rawBase = 0] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "salesAmount, commissionRate%" (optional basePay).');
    if (sales < 0 || rate < 0 || rate > 100 || rawBase < 0) {
      throw new Error('Sales and base pay must be >= 0 and commission rate between 0% and 100%.');
    }
    const base = mode === 'Commission Only' ? 0 : rawBase;
    const commission = cz(sales * (rate / 100));
    const totalEarnings = cz(base + commission);
    const effectiveRatePct = sales > 0 ? cz((totalEarnings / sales) * 100) : 0;
    return { mode, sales, rate, base, commission, totalEarnings, effectiveRatePct };
  }
  function format(input, mode = 'Commission + Base') {
    const r = calculate(input, mode);
    return [
      'Sales volume     : ' + fm(r.sales),
      'Commission rate  : ' + fmt(r.rate, 3) + '%',
      'Commission pay   : ' + fm(r.commission),
      'Base pay         : ' + fm(r.base),
      'Total earnings   : ' + fm(r.totalEarnings),
      'Effective rate   : ' + fmt(r.effectiveRatePct, 2) + '%'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('commission-calc calculates commission and total compensation', () => {
  const r = calculate('50000, 7.5%, 2000');
  assert.equal(r.commission, 3750);
  assert.equal(r.totalEarnings, 5750);
  assert.equal(r.effectiveRatePct, 11.5);

  const only = calculate('50000, 7.5%, 2000', 'Commission Only');
  assert.equal(only.totalEarnings, 3750);
  assert.equal(Object.is(calculate('-0, 5%').commission, 0), true);
  assert.match(format('50000, 7.5%, 2000'), /Total earnings\s+: 5750\.00/);
  assert.throws(() => calculate('-100, 5%'), /must be >= 0/);
  assert.throws(() => calculate('<b>sample</b>'), /2 or 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 350: net-profit-margin
  {
    rank: 350, id: 'net-profit-margin', name: 'Net profit margin calculator', icon: 'percent',
    description: 'Calculate net profit margin percentage and expense ratio from revenue and net income or expenses.',
    tags: 'net profit margin revenue net income earnings ratio business finance calculator',
    sample: '250000, 42500',
    modes: ['From Net Income (revenue, netIncome)', 'From Expenses (revenue, totalExpenses)'],
    placeholder: 'Enter "revenue, netIncome" (or "revenue, totalExpenses")…',
    body: `
  function calculate(input, mode = 'From Net Income (revenue, netIncome)') {
    const t = checkStr(input, 'Enter "revenue, netIncome" (e.g., 250000, 42500).');
    const [revenue, second] = parseNums(t, 2, 2, 'Enter 2 values: "revenue, netIncome" (or "revenue, totalExpenses").');
    if (revenue <= 0) throw new Error('Revenue must be greater than 0.');
    const netIncome = mode === 'From Expenses (revenue, totalExpenses)' ? cz(revenue - second) : cz(second);
    const totalExpenses = cz(revenue - netIncome);
    const marginPct = cz((netIncome / revenue) * 100);
    const expenseRatioPct = cz((totalExpenses / revenue) * 100);
    return { mode, revenue, netIncome, totalExpenses, marginPct, expenseRatioPct };
  }
  function format(input, mode = 'From Net Income (revenue, netIncome)') {
    const r = calculate(input, mode);
    return [
      'Revenue          : ' + fm(r.revenue),
      'Total expenses   : ' + fm(r.totalExpenses) + ' (' + fmt(r.expenseRatioPct, 2) + '%)',
      'Net income       : ' + fm(r.netIncome),
      'Net profit margin: ' + fmt(r.marginPct, 4) + '%'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('net-profit-margin computes exact margin and expense ratio', () => {
  const r = calculate('250000, 42500');
  assert.equal(r.marginPct, 17);
  assert.equal(r.totalExpenses, 207500);

  const exp = calculate('250000, 207500', 'From Expenses (revenue, totalExpenses)');
  assert.equal(exp.netIncome, 42500);
  assert.equal(exp.marginPct, 17);
  assert.equal(Object.is(calculate('100, -0').marginPct, 0), true);
  assert.match(format('250000, 42500'), /Net profit margin: 17%/);
  assert.throws(() => calculate('0, 100'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 351: gross-margin
  {
    rank: 351, id: 'gross-margin', name: 'Gross margin calculator', icon: 'percent',
    description: 'Compute gross profit, gross margin percentage, and cost markup from revenue and COGS.',
    tags: 'gross margin profit cogs cost of goods sold markup retail finance calculator',
    sample: '120000, 72000',
    modes: ['From Revenue & COGS'],
    placeholder: 'Enter "revenue, cogs" (e.g., 120000, 72000)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "revenue, cogs" (e.g., 120000, 72000).');
    const [revenue, cogs] = parseNums(t, 2, 2, 'Enter 2 values: "revenue, cogs".');
    if (revenue <= 0 || cogs < 0) throw new Error('Revenue must be > 0 and COGS >= 0.');
    const grossProfit = cz(revenue - cogs);
    const grossMarginPct = cz((grossProfit / revenue) * 100);
    const markupPct = cogs > 0 ? cz((grossProfit / cogs) * 100) : null;
    return { revenue, cogs, grossProfit, grossMarginPct, markupPct };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Revenue          : ' + fm(r.revenue),
      'COGS             : ' + fm(r.cogs),
      'Gross profit     : ' + fm(r.grossProfit),
      'Gross margin     : ' + fmt(r.grossMarginPct, 4) + '%',
      'Markup on COGS   : ' + (r.markupPct === null ? 'N/A (COGS = 0)' : fmt(r.markupPct, 4) + '%')
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('gross-margin computes gross profit, margin %, and markup %', () => {
  const r = calculate('120000, 72000');
  assert.equal(r.grossProfit, 48000);
  assert.equal(r.grossMarginPct, 40);
  assert.ok(Math.abs(r.markupPct - 66.6666666667) < 1e-6);

  const zeroCogs = calculate('100, -0');
  assert.equal(Object.is(zeroCogs.cogs, 0), true);
  assert.equal(zeroCogs.markupPct, null);
  assert.match(format('120000, 72000'), /Gross margin\s+: 40%/);
  assert.throws(() => calculate('0, 50'), /Revenue must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 352: ebitda-margin
  {
    rank: 352, id: 'ebitda-margin', name: 'EBITDA margin calculator', icon: 'percent',
    description: 'Calculate EBITDA and EBITDA margin percentage directly or from operating income and D&A.',
    tags: 'ebitda margin operating income depreciation amortization valuation finance calculator',
    sample: '500000, 115000',
    modes: ['From EBITDA (revenue, ebitda)', 'From Components (revenue, opIncome, deprecAmort)'],
    placeholder: 'Enter "revenue, ebitda" or "revenue, opIncome, deprecAmort"…',
    body: `
  function calculate(input, mode = 'From EBITDA (revenue, ebitda)') {
    const t = checkStr(input, 'Enter "revenue, ebitda" (e.g., 500000, 115000).');
    if (mode === 'From Components (revenue, opIncome, deprecAmort)') {
      const [revenue, opIncome, da] = parseNums(t, 3, 3, 'Enter 3 values: "revenue, operatingIncome, deprecAmort".');
      if (revenue <= 0 || da < 0) throw new Error('Revenue must be > 0 and D&A >= 0.');
      const ebitda = cz(opIncome + da);
      return { mode, revenue, operatingIncome: opIncome, deprecAmort: da, ebitda, ebitdaMarginPct: cz((ebitda / revenue) * 100) };
    }
    const [revenue, ebitda] = parseNums(t, 2, 2, 'Enter 2 values: "revenue, ebitda".');
    if (revenue <= 0) throw new Error('Revenue must be greater than 0.');
    return { mode, revenue, ebitda, ebitdaMarginPct: cz((ebitda / revenue) * 100) };
  }
  function format(input, mode = 'From EBITDA (revenue, ebitda)') {
    const r = calculate(input, mode);
    const lines = ['Revenue          : ' + fm(r.revenue)];
    if (r.operatingIncome !== undefined) {
      lines.push('Operating income : ' + fm(r.operatingIncome), 'D&A              : ' + fm(r.deprecAmort));
    }
    lines.push('EBITDA           : ' + fm(r.ebitda), 'EBITDA margin    : ' + fmt(r.ebitdaMarginPct, 4) + '%');
    return lines.join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('ebitda-margin calculates direct and component-based EBITDA margin', () => {
  const r = calculate('500000, 115000');
  assert.equal(r.ebitdaMarginPct, 23);

  const comp = calculate('500000, 90000, 25000', 'From Components (revenue, opIncome, deprecAmort)');
  assert.equal(comp.ebitda, 115000);
  assert.equal(comp.ebitdaMarginPct, 23);
  assert.equal(Object.is(calculate('1000, -0').ebitdaMarginPct, 0), true);
  assert.match(format('500000, 115000'), /EBITDA margin\s+: 23%/);
  assert.throws(() => calculate('0, 100'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 353: pe-ratio
  {
    rank: 353, id: 'pe-ratio', name: 'P/E ratio calculator', icon: 'percent',
    description: 'Compute stock Price-to-Earnings (P/E) ratio, earnings yield, or implied target share price.',
    tags: 'pe ratio price earnings eps stock valuation earnings yield investing calculator',
    sample: '150, 6.25',
    modes: ['P/E Ratio (price, eps)', 'Target Price (eps, targetPE)'],
    placeholder: 'Enter "sharePrice, eps" (e.g., 150, 6.25)…',
    body: `
  function calculate(input, mode = 'P/E Ratio (price, eps)') {
    const t = checkStr(input, 'Enter "sharePrice, eps" (e.g., 150, 6.25).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 values: "sharePrice, eps" (or "eps, targetPE").');
    if (a <= 0 || b <= 0) throw new Error('Both values must be greater than 0.');
    if (mode === 'Target Price (eps, targetPE)') {
      const eps = a, peRatio = b, price = cz(eps * peRatio);
      return { mode, price, eps, peRatio, earningsYieldPct: cz((1 / peRatio) * 100) };
    }
    const price = a, eps = b, peRatio = cz(price / eps);
    return { mode, price, eps, peRatio, earningsYieldPct: cz((eps / price) * 100) };
  }
  function format(input, mode = 'P/E Ratio (price, eps)') {
    const r = calculate(input, mode);
    return [
      'Share price      : ' + fm(r.price),
      'EPS (annual)     : ' + fm(r.eps),
      'P/E ratio        : ' + fmt(r.peRatio, 4) + '×',
      'Earnings yield   : ' + fmt(r.earningsYieldPct, 4) + '%'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('pe-ratio computes P/E multiple, earnings yield, and target price', () => {
  const r = calculate('150, 6.25');
  assert.equal(r.peRatio, 24);
  assert.ok(Math.abs(r.earningsYieldPct - (100 / 24)) < 1e-9);

  const tgt = calculate('6.25, 24', 'Target Price (eps, targetPE)');
  assert.equal(tgt.price, 150);
  assert.match(format('150, 6.25'), /P\/E ratio\s+: 24×/);
  assert.throws(() => calculate('150, 0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 354: dividend-yield
  {
    rank: 354, id: 'dividend-yield', name: 'Dividend yield calculator', icon: 'percent',
    description: 'Calculate annual dividend yield percentage and projected annual, quarterly, and monthly dividend income.',
    tags: 'dividend yield stock income quarterly passive investing shares calculator',
    sample: '80, 3.20, 100',
    modes: ['Yield & Income'],
    placeholder: 'Enter "sharePrice, annualDividend" (optional 3rd: shares)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "sharePrice, annualDividend" (optional 3rd: shares), e.g., 80, 3.20, 100.');
    const [price, annualDiv, shares = 100] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "sharePrice, annualDividend" (optional shares).');
    if (price <= 0 || annualDiv < 0 || shares < 0) throw new Error('Share price must be > 0 and dividend/shares >= 0.');
    const yieldPct = cz((annualDiv / price) * 100);
    const annualIncome = cz(annualDiv * shares);
    return {
      price, annualDiv, shares, yieldPct,
      positionValue: cz(price * shares),
      annualIncome, quarterlyIncome: cz(annualIncome / 4), monthlyIncome: cz(annualIncome / 12)
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Share price      : ' + fm(r.price) + ' × ' + fmt(r.shares, 4) + ' shares = ' + fm(r.positionValue),
      'Annual dividend  : ' + fm(r.annualDiv) + '/share',
      'Dividend yield   : ' + fmt(r.yieldPct, 4) + '%',
      'Annual income    : ' + fm(r.annualIncome),
      'Quarterly income : ' + fm(r.quarterlyIncome),
      'Monthly average  : ' + fm(r.monthlyIncome)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('dividend-yield computes yield percentage and income breakdown', () => {
  const r = calculate('80, 3.20, 100');
  assert.equal(r.yieldPct, 4);
  assert.equal(r.annualIncome, 320);
  assert.equal(r.quarterlyIncome, 80);
  assert.equal(Object.is(calculate('80, -0, 10').yieldPct, 0), true);
  assert.match(format('80, 3.20, 100'), /Dividend yield\s+: 4%/);
  assert.throws(() => calculate('0, 3.20'), /Share price must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /2 or 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 355: cap-rate
  {
    rank: 355, id: 'cap-rate', name: 'Cap rate calculator', icon: 'percent',
    description: 'Calculate real estate capitalization rate (Cap Rate), implied property value, or Net Operating Income.',
    tags: 'cap rate capitalization real estate noi property valuation rental investing calculator',
    sample: '36000, 450000',
    modes: ['Cap Rate (noi, propertyValue)', 'Property Value (noi, capRate%)', 'NOI (propertyValue, capRate%)'],
    placeholder: 'Enter "annualNOI, propertyValue" (e.g., 36000, 450000)…',
    body: `
  function calculate(input, mode = 'Cap Rate (noi, propertyValue)') {
    const t = checkStr(input, 'Enter "annualNOI, propertyValue" (e.g., 36000, 450000).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 values for the selected Cap Rate mode.');
    if (a <= 0 || b <= 0) throw new Error('Both values must be greater than 0.');
    let noi, value, capRatePct;
    if (mode === 'Property Value (noi, capRate%)') {
      noi = a; capRatePct = b; value = cz(noi / (capRatePct / 100));
    } else if (mode === 'NOI (propertyValue, capRate%)') {
      value = a; capRatePct = b; noi = cz(value * (capRatePct / 100));
    } else {
      noi = a; value = b; capRatePct = cz((noi / value) * 100);
    }
    return { mode, noi, propertyValue: value, capRatePct, multiplier: cz(value / noi) };
  }
  function format(input, mode = 'Cap Rate (noi, propertyValue)') {
    const r = calculate(input, mode);
    return [
      'Annual NOI       : ' + fm(r.noi),
      'Property value   : ' + fm(r.propertyValue),
      'Cap rate         : ' + fmt(r.capRatePct, 4) + '%',
      'NOI multiple     : ' + fmt(r.multiplier, 2) + '×'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('cap-rate solves cap rate, property value, and NOI', () => {
  const r = calculate('36000, 450000');
  assert.equal(r.capRatePct, 8);
  assert.equal(r.multiplier, 12.5);

  const val = calculate('36000, 8%', 'Property Value (noi, capRate%)');
  assert.equal(val.propertyValue, 450000);

  const noi = calculate('450000, 8%', 'NOI (propertyValue, capRate%)');
  assert.equal(noi.noi, 36000);
  assert.match(format('36000, 450000'), /Cap rate\s+: 8%/);
  assert.throws(() => calculate('0, 450000'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 356: rent-vs-buy-ratio
  {
    rank: 356, id: 'rent-vs-buy-ratio', name: 'Rent vs buy ratio calculator', icon: 'percent',
    description: 'Compute price-to-rent ratio, gross rental yield, and 1% rule benchmark for housing decisions.',
    tags: 'rent vs buy price to rent ratio housing real estate yield home calculator',
    sample: '420000, 2200',
    modes: ['Price-to-Rent Analysis'],
    placeholder: 'Enter "homePrice, monthlyRent" (e.g., 420000, 2200)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "homePrice, monthlyRent" (e.g., 420000, 2200).');
    const [homePrice, monthlyRent] = parseNums(t, 2, 2, 'Enter 2 values: "homePrice, monthlyRent".');
    if (homePrice <= 0 || monthlyRent <= 0) throw new Error('Home price and monthly rent must be greater than 0.');
    const annualRent = cz(monthlyRent * 12);
    const ratio = cz(homePrice / annualRent);
    const grossYieldPct = cz((annualRent / homePrice) * 100);
    const onePercentRent = cz(homePrice * 0.01);
    const signal = ratio < 15 ? 'Typically favors buying (< 15)' : ratio <= 20 ? 'Borderline — depends on horizon (15–20)' : 'Typically favors renting (> 20)';
    return { homePrice, monthlyRent, annualRent, priceToRentRatio: ratio, grossYieldPct, onePercentRent, signal };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Home price       : ' + fm(r.homePrice),
      'Annual rent      : ' + fm(r.annualRent) + ' (' + fm(r.monthlyRent) + '/mo)',
      'Price/rent ratio : ' + fmt(r.priceToRentRatio, 2),
      'Gross rent yield : ' + fmt(r.grossYieldPct, 2) + '%',
      '1% rule rent     : ' + fm(r.onePercentRent) + '/mo',
      'Rule of thumb    : ' + r.signal
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('rent-vs-buy-ratio evaluates price-to-rent ratio and thresholds', () => {
  const r = calculate('360000, 2500');
  assert.equal(r.annualRent, 30000);
  assert.equal(r.priceToRentRatio, 12);
  assert.match(r.signal, /buying/);

  const high = calculate('600000, 2000');
  assert.equal(high.priceToRentRatio, 25);
  assert.match(high.signal, /renting/);
  assert.match(format('420000, 2200'), /Price\/rent ratio/);
  assert.throws(() => calculate('420000, 0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 357: debt-to-income
  {
    rank: 357, id: 'debt-to-income', name: 'Debt-to-income (DTI) calculator', icon: 'percent',
    description: 'Compute back-end and optional front-end debt-to-income ratio with lending tier benchmarks.',
    tags: 'dti debt to income mortgage underwriting lending ratio personal finance calculator',
    sample: '1850, 6500',
    modes: ['DTI Ratio'],
    placeholder: 'Enter "monthlyDebt, grossMonthlyIncome" (optional 3rd: housingPayment)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "monthlyDebt, grossMonthlyIncome" (e.g., 1850, 6500).');
    const nums = parseNums(t, 2, 3, 'Enter 2 or 3 values: "monthlyDebt, grossMonthlyIncome" (optional housingPayment).');
    const [debt, income, housing] = nums;
    if (debt < 0 || income <= 0 || (housing !== undefined && housing < 0)) {
      throw new Error('Income must be > 0 and debt/housing payments >= 0.');
    }
    const dtiPct = cz((debt / income) * 100);
    const frontEndPct = housing !== undefined ? cz((housing / income) * 100) : null;
    const remaining = cz(income - debt);
    const tier = dtiPct <= 28 ? 'Strong (<= 28%)' : dtiPct <= 36 ? 'Healthy (28–36%)' : dtiPct <= 43 ? 'Elevated (36–43% QM limit)' : 'High risk (> 43%)';
    return { monthlyDebt: debt, grossMonthlyIncome: income, dtiPct, frontEndPct, remainingIncome: remaining, tier };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Monthly debt     : ' + fm(r.monthlyDebt),
      'Gross income/mo  : ' + fm(r.grossMonthlyIncome),
      'Back-end DTI     : ' + fmt(r.dtiPct, 2) + '%'
    ];
    if (r.frontEndPct !== null) lines.push('Front-end DTI    : ' + fmt(r.frontEndPct, 2) + '%');
    lines.push('Remaining gross  : ' + fm(r.remainingIncome), 'Lending tier     : ' + r.tier);
    return lines.join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('debt-to-income computes back-end and front-end DTI accurately', () => {
  const r = calculate('1800, 6000, 1200');
  assert.equal(r.dtiPct, 30);
  assert.equal(r.frontEndPct, 20);
  assert.equal(r.remainingIncome, 4200);
  assert.match(r.tier, /Healthy/);
  assert.equal(Object.is(calculate('-0, 5000').dtiPct, 0), true);
  assert.match(format('1850, 6500'), /Back-end DTI/);
  assert.throws(() => calculate('500, 0'), /Income must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /2 or 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 358: emergency-fund
  {
    rank: 358, id: 'emergency-fund', name: 'Emergency fund calculator', icon: 'tag',
    description: 'Size your emergency reserve by monthly expenses and target months, with shortfall and timeline.',
    tags: 'emergency fund savings runway months expenses safety net personal finance calculator',
    sample: '3500, 6, 8000, 500',
    modes: ['Emergency Fund Plan'],
    placeholder: 'Enter "monthlyExpenses, targetMonths" (optional: currentSavings, monthlySaving)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "monthlyExpenses, targetMonths" (e.g., 3500, 6, 8000, 500).');
    const [expenses, targetMonths, current = 0, monthlySaving = 0] = parseNums(
      t, 2, 4, 'Enter 2 to 4 values: "monthlyExpenses, targetMonths, currentSavings, monthlySaving".'
    );
    if (expenses <= 0 || targetMonths <= 0 || current < 0 || monthlySaving < 0) {
      throw new Error('Expenses and target months must be > 0; savings must be >= 0.');
    }
    const targetFund = cz(expenses * targetMonths);
    const shortfall = cz(Math.max(0, targetFund - current));
    const monthsCovered = cz(current / expenses);
    const monthsToGoal = shortfall === 0 ? 0 : (monthlySaving > 0 ? Math.ceil(shortfall / monthlySaving) : null);
    return { expenses, targetMonths, currentSavings: current, monthlySaving, targetFund, shortfall, monthsCovered, monthsToGoal };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Target reserve   : ' + fm(r.targetFund) + ' (' + fmt(r.targetMonths, 1) + ' months)',
      'Current savings  : ' + fm(r.currentSavings) + ' (' + fmt(r.monthsCovered, 2) + ' months covered)',
      'Remaining gap    : ' + fm(r.shortfall),
      'Months to goal   : ' + (r.monthsToGoal === null ? 'Enter monthly saving' : r.monthsToGoal + ' months')
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('emergency-fund computes target reserve, coverage, and months to goal', () => {
  const r = calculate('3500, 6, 8000, 500');
  assert.equal(r.targetFund, 21000);
  assert.equal(r.shortfall, 13000);
  assert.equal(r.monthsToGoal, 26);

  const funded = calculate('3000, 3, 12000');
  assert.equal(funded.shortfall, 0);
  assert.equal(funded.monthsToGoal, 0);
  assert.equal(Object.is(calculate('3000, 3, -0').currentSavings, 0), true);
  assert.match(format('3500, 6, 8000, 500'), /Target reserve\s+: 21000\.00/);
  assert.throws(() => calculate('0, 6'), /must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /2 to 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 359: fire-number
  {
    rank: 359, id: 'fire-number', name: 'FIRE number calculator', icon: 'tag',
    description: 'Calculate your Financial Independence (FIRE) target portfolio, Lean/Fat FIRE tiers, and progress.',
    tags: 'fire number financial independence retire early 4 percent rule swr portfolio calculator',
    sample: '48000, 4%, 250000',
    modes: ['FIRE Target'],
    placeholder: 'Enter "annualExpenses, withdrawalRate%" (optional 3rd: currentPortfolio)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "annualExpenses, withdrawalRate%" (optional: currentPortfolio), e.g., 48000, 4%, 250000.');
    const [annualExpenses, swr = 4, current = 0] = parseNums(t, 1, 3, 'Enter 1 to 3 values: "annualExpenses, withdrawalRate%, currentPortfolio".');
    if (annualExpenses <= 0 || swr <= 0 || swr > 25 || current < 0) {
      throw new Error('Annual expenses must be > 0, withdrawal rate in (0, 25%], and portfolio >= 0.');
    }
    const factor = 100 / swr;
    const fireNumber = cz(annualExpenses * factor);
    const leanFire = cz(fireNumber * 0.75);
    const fatFire = cz(fireNumber * 1.5);
    const remaining = cz(Math.max(0, fireNumber - current));
    const progressPct = cz(Math.min(100, (current / fireNumber) * 100));
    return { annualExpenses, withdrawalRatePct: swr, multiplier: cz(factor), fireNumber, leanFire, fatFire, currentPortfolio: current, remaining, progressPct };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Annual expenses  : ' + fm(r.annualExpenses) + ' @ ' + fmt(r.withdrawalRatePct, 2) + '% SWR (' + fmt(r.multiplier, 2) + '×)',
      'FIRE number      : ' + fm(r.fireNumber),
      'Lean FIRE (75%)  : ' + fm(r.leanFire),
      'Fat FIRE (150%)  : ' + fm(r.fatFire),
      'Progress         : ' + fmt(r.progressPct, 2) + '% (remaining: ' + fm(r.remaining) + ')'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('fire-number calculates 25x target, lean/fat tiers, and progress', () => {
  const r = calculate('48000, 4%, 300000');
  assert.equal(r.fireNumber, 1200000);
  assert.equal(r.leanFire, 900000);
  assert.equal(r.fatFire, 1800000);
  assert.equal(r.progressPct, 25);
  assert.equal(r.remaining, 900000);
  assert.equal(Object.is(calculate('40000, 4%, -0').progressPct, 0), true);
  assert.match(format('48000, 4%, 250000'), /FIRE number\s+: 1200000\.00/);
  assert.throws(() => calculate('48000, 0%'), /withdrawal rate/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 360: retirement-nest-egg
  {
    rank: 360, id: 'retirement-nest-egg', name: 'Retirement nest egg calculator', icon: 'tag',
    description: 'Project retirement savings growth from starting balance, monthly contributions, return rate, and years.',
    tags: 'retirement nest egg 401k ira savings projection compound growth investing calculator',
    sample: '50000, 1000, 7%, 25',
    modes: ['Project Nest Egg'],
    placeholder: 'Enter "currentSavings, monthlyContrib, annualReturn%, years"…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "currentSavings, monthlyContrib, annualReturn%, years" (e.g., 50000, 1000, 7%, 25).');
    const [principal, monthly, ratePct, years] = parseNums(t, 4, 4, 'Enter 4 values: "currentSavings, monthlyContrib, annualReturn%, years".');
    if (principal < 0 || monthly < 0 || years <= 0 || years > 100 || ratePct < -50 || ratePct > 100) {
      throw new Error('Savings/contributions must be >= 0, years in (0, 100], and return in [-50%, 100%].');
    }
    const n = years * 12;
    const r = ratePct / 100 / 12;
    const growthFactor = Math.pow(1 + r, n);
    const fvPrincipal = cz(principal * growthFactor);
    const fvContribs = r === 0 ? cz(monthly * n) : cz(monthly * ((growthFactor - 1) / r));
    const nestEgg = cz(fvPrincipal + fvContribs);
    const totalContributed = cz(principal + monthly * n);
    const totalGrowth = cz(nestEgg - totalContributed);
    return {
      principal, monthly, ratePct, years, nestEgg, totalContributed, totalGrowth,
      safeAnnual4Pct: cz(nestEgg * 0.04), safeMonthly4Pct: cz((nestEgg * 0.04) / 12)
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Projected balance: ' + fm(r.nestEgg),
      'Total contributed: ' + fm(r.totalContributed),
      'Investment growth: ' + fm(r.totalGrowth),
      '4% annual draw   : ' + fm(r.safeAnnual4Pct) + '/yr (' + fm(r.safeMonthly4Pct) + '/mo)'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('retirement-nest-egg projects compound balance and 4% withdrawal', () => {
  const z = calculate('10000, 500, 0%, 10');
  assert.equal(z.nestEgg, 70000);
  assert.equal(z.totalGrowth, 0);

  const r = calculate('50000, 1000, 7%, 25');
  assert.ok(r.nestEgg > 1000000 && r.totalGrowth > 650000);
  assert.equal(r.totalContributed, 350000);
  assert.equal(Object.is(calculate('-0, 0, 0%, 10').nestEgg, 0), true);
  assert.match(format('50000, 1000, 7%, 25'), /Projected balance/);
  assert.throws(() => calculate('50000, 1000, 7%, 0'), /years in/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 361: present-value
  {
    rank: 361, id: 'present-value', name: 'Present value (PV) calculator', icon: 'tag',
    description: 'Discount a future cash sum back to present value using discount rate, periods, and compounding.',
    tags: 'present value pv discounted cash flow dcf time value of money finance calculator',
    sample: '10000, 5%, 10',
    modes: ['Present Value'],
    placeholder: 'Enter "futureValue, discountRate%, periods" (optional 4th: compoundsPerPeriod)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "futureValue, discountRate%, periods" (e.g., 10000, 5%, 10).');
    const [fv, ratePct, periods, m = 1] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "futureValue, discountRate%, periods" (optional compounding).');
    if (periods < 0 || periods > 1000 || m <= 0 || m > 365 || ratePct <= -100 || ratePct > 1000) {
      throw new Error('Rate must be > -100%, periods in [0, 1000], and compounding in (0, 365].');
    }
    const factor = Math.pow(1 + (ratePct / 100) / m, periods * m);
    const pv = cz(fv / factor);
    return { futureValue: fv, ratePct, periods, compounding: m, presentValue: pv, discountAmount: cz(fv - pv), discountFactor: cz(1 / factor) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Future value     : ' + fm(r.futureValue),
      'Discount rate    : ' + fmt(r.ratePct, 3) + '% over ' + fmt(r.periods, 2) + ' periods (' + r.compounding + '×/per)',
      'Discount factor  : ' + fmt(r.discountFactor, 6),
      'Present value    : ' + fm(r.presentValue),
      'Total discount   : ' + fm(r.discountAmount)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('present-value discounts future sums accurately', () => {
  const r = calculate('1210, 10%, 2');
  assert.ok(Math.abs(r.presentValue - 1000) < 1e-9);
  assert.ok(Math.abs(r.discountAmount - 210) < 1e-9);
  assert.equal(Object.is(calculate('-0, 5%, 10').presentValue, 0), true);
  assert.match(format('10000, 5%, 10'), /Present value\s+: 6139\.13/);
  assert.throws(() => calculate('10000, -100%, 5'), /Rate must be/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 362: future-value
  {
    rank: 362, id: 'future-value', name: 'Future value (FV) calculator', icon: 'tag',
    description: 'Compute future value of a lump sum plus optional periodic contributions at a fixed rate.',
    tags: 'future value fv compounding time value of money annuity finance calculator',
    sample: '10000, 6%, 10, 500',
    modes: ['Future Value'],
    placeholder: 'Enter "presentValue, rate%, periods" (optional 4th: periodicContrib)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "presentValue, rate%, periods" (optional 4th: periodicContrib), e.g., 10000, 6%, 10, 500.');
    const [pv, ratePct, periods, pmt = 0] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "presentValue, rate%, periods" (optional periodicContrib).');
    if (periods < 0 || periods > 1000 || ratePct <= -100 || ratePct > 1000) {
      throw new Error('Rate must be > -100% and periods in [0, 1000].');
    }
    const i = ratePct / 100;
    const growth = Math.pow(1 + i, periods);
    const fvLump = cz(pv * growth);
    const fvContrib = i === 0 ? cz(pmt * periods) : cz(pmt * ((growth - 1) / i));
    const futureValue = cz(fvLump + fvContrib);
    const totalContributed = cz(pv + pmt * periods);
    return { presentValue: pv, ratePct, periods, periodicContrib: pmt, fvLump, fvContrib, futureValue, totalContributed, interestEarned: cz(futureValue - totalContributed) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Starting value   : ' + fm(r.presentValue),
      'Periodic contrib : ' + fm(r.periodicContrib) + ' × ' + fmt(r.periods, 2) + ' @ ' + fmt(r.ratePct, 3) + '%',
      'Total contributed: ' + fm(r.totalContributed),
      'Interest earned  : ' + fm(r.interestEarned),
      'Future value     : ' + fm(r.futureValue)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('future-value projects lump sum and periodic contributions', () => {
  const lump = calculate('1000, 10%, 2');
  assert.ok(Math.abs(lump.futureValue - 1210) < 1e-9);

  const zero = calculate('1000, 0%, 5, 200');
  assert.equal(zero.futureValue, 2000);
  assert.equal(zero.interestEarned, 0);
  assert.equal(Object.is(calculate('-0, 5%, 10').futureValue, 0), true);
  assert.match(format('10000, 6%, 10, 500'), /Future value/);
  assert.throws(() => calculate('1000, -100%, 5'), /Rate must be/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 363: annuity-payout
  {
    rank: 363, id: 'annuity-payout', name: 'Annuity payout calculator', icon: 'tag',
    description: 'Compute fixed periodic annuity payouts for ordinary annuities and annuities due over a set term.',
    tags: 'annuity payout retirement income ordinary due periodic payment finance calculator',
    sample: '250000, 5%, 20, 12',
    modes: ['Ordinary Annuity (end of period)', 'Annuity Due (start of period)'],
    placeholder: 'Enter "principal, annualRate%, years" (optional 4th: paymentsPerYear)…',
    body: `
  function calculate(input, mode = 'Ordinary Annuity (end of period)') {
    const t = checkStr(input, 'Enter "principal, annualRate%, years" (optional 4th: paymentsPerYear), e.g., 250000, 5%, 20, 12.');
    const [principal, ratePct, years, freq = 12] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "principal, annualRate%, years" (optional paymentsPerYear).');
    if (principal <= 0 || years <= 0 || years > 100 || !Number.isInteger(freq) || freq < 1 || freq > 365 || ratePct < 0 || ratePct > 100) {
      throw new Error('Principal/years must be > 0, rate in [0, 100%], and frequency an integer 1–365.');
    }
    const n = years * freq;
    const r = (ratePct / 100) / freq;
    let payout = r === 0 ? principal / n : principal * r / (1 - Math.pow(1 + r, -n));
    if (mode === 'Annuity Due (start of period)' && r > 0) payout = payout / (1 + r);
    const totalPayout = cz(payout * n);
    return { mode, principal, ratePct, years, paymentsPerYear: freq, totalPayments: n, payout: cz(payout), totalPayout, totalInterest: cz(totalPayout - principal) };
  }
  function format(input, mode = 'Ordinary Annuity (end of period)') {
    const r = calculate(input, mode);
    return [
      'Principal        : ' + fm(r.principal) + ' @ ' + fmt(r.ratePct, 3) + '%',
      'Schedule         : ' + r.totalPayments + ' payments (' + r.paymentsPerYear + '/yr × ' + r.years + ' yrs)',
      'Periodic payout  : ' + fm(r.payout),
      'Total payout     : ' + fm(r.totalPayout),
      'Total interest   : ' + fm(r.totalInterest)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('annuity-payout computes ordinary and annuity-due payouts', () => {
  const z = calculate('120000, 0%, 10, 12');
  assert.equal(z.payout, 1000);
  assert.equal(z.totalInterest, 0);

  const ord = calculate('250000, 5%, 20, 12');
  const due = calculate('250000, 5%, 20, 12', 'Annuity Due (start of period)');
  assert.ok(Math.abs(ord.payout - 1649.8893) < 0.01);
  assert.ok(Math.abs(due.payout - ord.payout / (1 + 0.05 / 12)) < 1e-6);
  assert.match(format('250000, 5%, 20, 12'), /Periodic payout\s+: 1649\.89/);
  assert.throws(() => calculate('0, 5%, 10'), /must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 364: depreciation-straight
  {
    rank: 364, id: 'depreciation-straight', name: 'Straight-line depreciation calculator', icon: 'tag',
    description: 'Compute annual and monthly straight-line depreciation plus book value schedule.',
    tags: 'straight line depreciation asset salvage book value accounting schedule calculator',
    sample: '25000, 5000, 5',
    modes: ['Straight-Line Schedule'],
    placeholder: 'Enter "assetCost, salvageValue, usefulLifeYears" (e.g., 25000, 5000, 5)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "assetCost, salvageValue, usefulLifeYears" (e.g., 25000, 5000, 5).');
    const [cost, salvage, life] = parseNums(t, 3, 3, 'Enter 3 values: "assetCost, salvageValue, usefulLifeYears".');
    if (cost <= 0 || salvage < 0 || salvage > cost) throw new Error('Asset cost must be > 0 and 0 <= salvage <= cost.');
    if (!Number.isInteger(life) || life < 1 || life > 100) throw new Error('Useful life must be an integer between 1 and 100 years.');
    const base = cz(cost - salvage);
    const annual = cz(base / life);
    const ratePct = cz((annual / cost) * 100);
    const schedule = [];
    for (let y = 1; y <= life; y++) {
      const accum = cz(annual * y);
      const book = y === life ? cz(salvage) : cz(cost - accum);
      schedule.push({ year: y, depreciation: annual, accumulated: accum, bookValue: book });
    }
    return { cost, salvage, life, depreciableBase: base, annualDepreciation: annual, monthlyDepreciation: cz(annual / 12), ratePct, schedule };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Depreciable base : ' + fm(r.depreciableBase) + ' (cost ' + fm(r.cost) + ' − salvage ' + fm(r.salvage) + ')',
      'Annual expense   : ' + fm(r.annualDepreciation) + ' (' + fmt(r.ratePct, 2) + '%/yr, ' + fm(r.monthlyDepreciation) + '/mo)',
      '',
      'Year | Expense    | Accum.     | Book Value'
    ];
    const shown = r.schedule.length <= 20 ? r.schedule : [...r.schedule.slice(0, 10), null, ...r.schedule.slice(-2)];
    for (const row of shown) {
      if (!row) { lines.push('...  | ...        | ...        | ...'); continue; }
      lines.push(String(row.year).padEnd(4) + ' | ' + fm(row.depreciation).padStart(10) + ' | ' + fm(row.accumulated).padStart(10) + ' | ' + fm(row.bookValue).padStart(10));
    }
    return lines.join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('depreciation-straight produces exact annual expense and schedule', () => {
  const r = calculate('25000, 5000, 5');
  assert.equal(r.depreciableBase, 20000);
  assert.equal(r.annualDepreciation, 4000);
  assert.equal(r.schedule.length, 5);
  assert.equal(r.schedule[4].bookValue, 5000);
  assert.equal(Object.is(calculate('1000, -0, 5').salvage, 0), true);
  assert.match(format('25000, 5000, 5'), /Annual expense\s+: 4000\.00/);
  assert.throws(() => calculate('5000, 6000, 5'), /0 <= salvage <= cost/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 365: depreciation-declining
  {
    rank: 365, id: 'depreciation-declining', name: 'Declining-balance depreciation calculator', icon: 'tag',
    description: 'Compute Double Declining Balance (200%) or 150% accelerated depreciation with salvage floor.',
    tags: 'declining balance ddb accelerated depreciation salvage book value accounting calculator',
    sample: '25000, 5000, 5',
    modes: ['Double Declining (200%)', '150% Declining Balance'],
    placeholder: 'Enter "assetCost, salvageValue, usefulLifeYears" (optional 4th: factor)…',
    body: `
  function calculate(input, mode = 'Double Declining (200%)') {
    const t = checkStr(input, 'Enter "assetCost, salvageValue, usefulLifeYears" (e.g., 25000, 5000, 5).');
    const nums = parseNums(t, 3, 4, 'Enter 3 or 4 values: "assetCost, salvageValue, usefulLifeYears" (optional factor).');
    const [cost, salvage, life] = nums;
    const factor = nums.length === 4 ? nums[3] : (mode === '150% Declining Balance' ? 1.5 : 2);
    if (cost <= 0 || salvage < 0 || salvage > cost) throw new Error('Asset cost must be > 0 and 0 <= salvage <= cost.');
    if (!Number.isInteger(life) || life < 1 || life > 100 || factor <= 0 || factor > 5) {
      throw new Error('Useful life must be an integer 1–100 and factor in (0, 5].');
    }
    const rate = factor / life;
    let book = cost, accum = 0;
    const schedule = [];
    for (let y = 1; y <= life; y++) {
      const maxDep = Math.max(0, book - salvage);
      const dep = cz(Math.min(book * rate, maxDep));
      accum = cz(accum + dep);
      book = cz(book - dep);
      schedule.push({ year: y, depreciation: dep, accumulated: accum, bookValue: book });
    }
    return { mode, cost, salvage, life, factor, ratePct: cz(rate * 100), totalDepreciation: accum, endingBookValue: book, schedule };
  }
  function format(input, mode = 'Double Declining (200%)') {
    const r = calculate(input, mode);
    const lines = [
      'Annual DB rate   : ' + fmt(r.ratePct, 2) + '% (' + r.factor + '× / ' + r.life + ' yrs)',
      'Total depreciated: ' + fm(r.totalDepreciation) + ' (end book: ' + fm(r.endingBookValue) + ')',
      '',
      'Year | Expense    | Accum.     | Book Value'
    ];
    const shown = r.schedule.length <= 20 ? r.schedule : [...r.schedule.slice(0, 10), null, ...r.schedule.slice(-2)];
    for (const row of shown) {
      if (!row) { lines.push('...  | ...        | ...        | ...'); continue; }
      lines.push(String(row.year).padEnd(4) + ' | ' + fm(row.depreciation).padStart(10) + ' | ' + fm(row.accumulated).padStart(10) + ' | ' + fm(row.bookValue).padStart(10));
    }
    return lines.join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('depreciation-declining caps book value at salvage floor', () => {
  const r = calculate('25000, 5000, 5');
  assert.equal(r.ratePct, 40);
  assert.equal(r.schedule[0].depreciation, 10000);
  assert.equal(r.schedule[1].depreciation, 6000);
  assert.equal(r.schedule[2].depreciation, 3600);
  assert.equal(r.schedule[3].depreciation, 400);
  assert.equal(r.schedule[4].depreciation, 0);
  assert.equal(r.endingBookValue, 5000);
  assert.equal(Object.is(calculate('1000, -0, 5').salvage, 0), true);
  assert.match(format('25000, 5000, 5'), /Annual DB rate\s+: 40%/);
  assert.throws(() => calculate('5000, 6000, 5'), /0 <= salvage <= cost/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  /* ==========================================================================
   * GROUP 2: MATH, ALGEBRA & NUMBER THEORY (Ranks 366–390)
   * ======================================================================== */

  // 366: prime-checker
  {
    rank: 366, id: 'prime-checker', name: 'Prime number checker', icon: 'percent',
    description: 'Check primality deterministically up to 9×10¹⁵ and find nearest previous and next primes.',
    tags: 'prime number checker primality miller rabin next prime number theory math calculator',
    sample: '104729',
    modes: ['Check Primality'],
    placeholder: 'Enter an integer up to 9007199254740991 (e.g., 104729)…',
    body: `
  function modPow(base, exp, mod) {
    let res = 1n, b = ((base % mod) + mod) % mod, e = exp;
    while (e > 0n) {
      if (e & 1n) res = (res * b) % mod;
      e >>= 1n;
      b = (b * b) % mod;
    }
    return res;
  }
  function isPrimeBig(n) {
    if (n < 2n) return false;
    const small = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];
    for (const p of small) {
      if (n === p) return true;
      if (n % p === 0n) return false;
    }
    let d = n - 1n, s = 0;
    while ((d & 1n) === 0n) { d >>= 1n; s++; }
    for (const a of small) {
      if (a >= n) continue;
      let x = modPow(a, d, n);
      if (x === 1n || x === n - 1n) continue;
      let pass = false;
      for (let r = 1; r < s; r++) {
        x = (x * x) % n;
        if (x === n - 1n) { pass = true; break; }
      }
      if (!pass) return false;
    }
    return true;
  }
  function smallFactor(n) {
    if (n < 2n) return null;
    if (n % 2n === 0n) return 2n;
    if (n % 3n === 0n) return 3n;
    for (let i = 5n; i * i <= n && i <= 1000000n; i += 6n) {
      if (n % i === 0n) return i;
      if (n % (i + 2n) === 0n) return i + 2n;
    }
    return null;
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter an integer (e.g., 104729).').replace(/,/g, '');
    if (!/^[+-]?\\d+$/.test(t)) throw new Error('Enter a valid integer.');
    const n = BigInt(t);
    if (n < -9007199254740991n || n > 9007199254740991n) throw new Error('Integer must be within ±9,007,199,254,740,991.');
    const num = cz(Number(n));
    const isPrime = isPrimeBig(n);
    const status = n < 2n ? 'Neither (< 2)' : (isPrime ? 'Prime' : 'Composite');
    const smallestFactor = !isPrime && n >= 4n ? smallFactor(n) : null;
    let prev = n > 2n ? n - 1n : null;
    while (prev !== null && prev >= 2n && !isPrimeBig(prev)) prev--;
    if (prev !== null && prev < 2n) prev = null;
    let next = n < 2n ? 2n : n + 1n;
    while (!isPrimeBig(next)) next++;
    return {
      value: num, isPrime, status,
      smallestFactor: smallestFactor !== null ? Number(smallestFactor) : null,
      previousPrime: prev !== null ? Number(prev) : null,
      nextPrime: Number(next)
    };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Number           : ' + r.value,
      'Classification   : ' + r.status
    ];
    if (r.smallestFactor !== null) lines.push('Smallest factor  : ' + r.smallestFactor + ' (' + r.smallestFactor + ' × ' + (r.value / r.smallestFactor) + ')');
    lines.push('Previous prime   : ' + (r.previousPrime === null ? 'None' : r.previousPrime));
    lines.push('Next prime       : ' + r.nextPrime);
    return lines.join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('prime-checker classifies primes, composites, and edge integers', () => {
  const p = calculate('104729');
  assert.equal(p.isPrime, true);
  assert.equal(p.previousPrime, 104723);
  assert.equal(p.nextPrime, 104743);

  const comp = calculate('91');
  assert.equal(comp.isPrime, false);
  assert.equal(comp.smallestFactor, 7);

  const zero = calculate('-0');
  assert.equal(Object.is(zero.value, 0), true);
  assert.equal(zero.isPrime, false);
  assert.equal(zero.nextPrime, 2);
  assert.match(format('104729'), /Classification\s+: Prime/);
  assert.throws(() => calculate('12.5'), /valid integer/);
  assert.throws(() => calculate('<b>sample</b>'), /valid integer/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 367: prime-factorization
  {
    rank: 367, id: 'prime-factorization', name: 'Prime factorization calculator', icon: 'percent',
    description: 'Factor integers up to 10¹² into prime powers, divisor count, and sum of divisors.',
    tags: 'prime factorization factors canonical divisors number theory math calculator',
    sample: '360',
    modes: ['Factor Integer'],
    placeholder: 'Enter an integer from 2 to 1000000000000 (e.g., 360)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter an integer >= 2 (e.g., 360).').replace(/,/g, '');
    if (!/^\\+?\\d+$/.test(t)) throw new Error('Enter a positive integer.');
    const n = Number(t);
    if (!Number.isSafeInteger(n) || n < 2 || n > 1e12) throw new Error('Integer must be between 2 and 1,000,000,000,000.');
    let rem = n;
    const factors = [];
    const pushFactor = p => {
      let exp = 0;
      while (rem % p === 0) { rem /= p; exp++; }
      if (exp > 0) factors.push({ prime: p, exp });
    };
    pushFactor(2);
    pushFactor(3);
    for (let d = 5; d * d <= rem; d += 6) {
      if (rem % d === 0) pushFactor(d);
      if (rem % (d + 2) === 0) pushFactor(d + 2);
    }
    if (rem > 1) factors.push({ prime: rem, exp: 1 });
    const expanded = [];
    let divisorCount = 1, divisorSum = 1;
    for (const f of factors) {
      for (let i = 0; i < f.exp; i++) expanded.push(f.prime);
      divisorCount *= (f.exp + 1);
      divisorSum *= (Math.pow(f.prime, f.exp + 1) - 1) / (f.prime - 1);
    }
    const canonical = factors.map(f => (f.exp === 1 ? String(f.prime) : f.prime + '^' + f.exp)).join(' × ');
    return { n, isPrime: factors.length === 1 && factors[0].exp === 1, factors, expanded, canonical, divisorCount, divisorSum: cz(Math.round(divisorSum)) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Integer          : ' + r.n + (r.isPrime ? ' (prime)' : ''),
      'Canonical form   : ' + r.canonical,
      'Expanded         : ' + r.expanded.join(' × '),
      'Distinct primes  : ' + r.factors.length,
      'Divisor count    : ' + r.divisorCount,
      'Sum of divisors  : ' + r.divisorSum
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('prime-factorization computes canonical factors and divisor metrics', () => {
  const r = calculate('360');
  assert.equal(r.canonical, '2^3 × 3^2 × 5');
  assert.equal(r.divisorCount, 24);
  assert.equal(r.divisorSum, 1170);

  const p = calculate('999983');
  assert.equal(p.isPrime, true);
  assert.equal(p.canonical, '999983');
  assert.match(format('360'), /Canonical form\s+: 2\^3 × 3\^2 × 5/);
  assert.throws(() => calculate('1'), /between 2/);
  assert.throws(() => calculate('<b>sample</b>'), /positive integer/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 368: lcm-gcd-multi
  {
    rank: 368, id: 'lcm-gcd-multi', name: 'Multi-number LCM & GCD calculator', icon: 'percent',
    maxInputBytes: 2048,
    description: 'Compute exact Greatest Common Divisor (GCD) and Least Common Multiple (LCM) for a list of integers.',
    tags: 'lcm gcd gcf hcf least common multiple greatest common divisor list math calculator',
    sample: '12, 18, 24, 36',
    modes: ['GCD & LCM'],
    placeholder: 'Enter 2 to 50 integers separated by commas or spaces (e.g., 12, 18, 24, 36)…',
    body: `
  function gcdBig(a, b) {
    let x = a < 0n ? -a : a, y = b < 0n ? -b : b;
    while (y !== 0n) { const r = x % y; x = y; y = r; }
    return x;
  }
  function lcmBig(a, b) {
    if (a === 0n || b === 0n) return 0n;
    const x = a < 0n ? -a : a, y = b < 0n ? -b : b;
    return (x / gcdBig(x, y)) * y;
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter 2 to 50 integers (e.g., 12, 18, 24, 36).');
    const tokens = t.split(/[\\s,;]+/).filter(Boolean);
    if (tokens.length < 2 || tokens.length > 50) throw new Error('Enter between 2 and 50 integers.');
    const nums = tokens.map(tok => {
      if (!/^[+-]?\\d+$/.test(tok)) throw new Error('Invalid integer: "' + tok + '".');
      if (tok.replace(/^[+-]/, '').length > 18) throw new Error('Integers must be at most 18 digits.');
      return BigInt(tok);
    });
    const g = nums.reduce((acc, v) => gcdBig(acc, v), 0n);
    const l = nums.reduce((acc, v) => lcmBig(acc, v));
    return {
      count: nums.length,
      values: nums.map(x => x.toString()),
      gcd: g.toString(),
      lcm: l.toString(),
      coprime: g === 1n
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Numbers (' + r.count + ')      : ' + r.values.join(', '),
      'GCD / GCF        : ' + r.gcd + (r.coprime ? ' (coprime)' : ''),
      'LCM              : ' + r.lcm
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('lcm-gcd-multi computes exact BigInt GCD and LCM across lists', () => {
  const r = calculate('12, 18, 24, 36');
  assert.equal(r.gcd, '6');
  assert.equal(r.lcm, '72');
  assert.equal(r.coprime, false);

  const co = calculate('7 11 13');
  assert.equal(co.gcd, '1');
  assert.equal(co.lcm, '1001');
  assert.equal(co.coprime, true);

  const z = calculate('-0, 15');
  assert.equal(z.gcd, '15');
  assert.equal(z.lcm, '0');
  assert.match(format('12, 18, 24, 36'), /LCM\s+: 72/);
  assert.throws(() => calculate('12'), /between 2 and 50/);
  assert.throws(() => calculate('<b>sample</b>'), /between 2 and 50|Invalid integer/);
  assert.throws(() => calculate('1,'.repeat(MAX_INPUT_BYTES)), /byte limit/);
});
`
  },

  // 369: factorial-calc
  {
    rank: 369, id: 'factorial-calc', name: 'Factorial calculator', icon: 'percent',
    description: 'Compute exact BigInt factorial (n!), double factorial (n!!), digit count, and trailing zeros.',
    tags: 'factorial double factorial bigint combinatorics trailing zeros math calculator',
    sample: '20',
    modes: ['Factorial (n!)', 'Double Factorial (n!!)'],
    placeholder: 'Enter an integer from 0 to 500 (e.g., 20)…',
    body: `
  function calculate(input, mode = 'Factorial (n!)') {
    const t = checkStr(input, 'Enter a non-negative integer from 0 to 500 (e.g., 20).').replace(/!+$/, '').trim();
    if (!/^[+-]?\\d+$/.test(t)) throw new Error('Enter a valid non-negative integer.');
    const n = cz(Number(t));
    if (!Number.isInteger(n) || n < 0 || n > 500) throw new Error('Integer n must be between 0 and 500.');
    const step = mode === 'Double Factorial (n!!)' ? 2 : 1;
    let res = 1n, log10 = 0;
    for (let k = n; k > 1; k -= step) {
      res *= BigInt(k);
      log10 += Math.log10(k);
    }
    const str = res.toString();
    let zeros = 0;
    for (let i = str.length - 1; i >= 0 && str[i] === '0'; i--) zeros++;
    const exp = Math.floor(log10);
    const mantissa = Math.pow(10, log10 - exp);
    return {
      mode, n, exact: str, digits: str.length, trailingZeros: zeros,
      scientific: n <= 1 ? '1.000000e+0' : mantissa.toFixed(6) + 'e+' + exp
    };
  }
  function format(input, mode = 'Factorial (n!)') {
    const r = calculate(input, mode);
    const sym = mode === 'Double Factorial (n!!)' ? '!!' : '!';
    return [
      'Expression       : ' + r.n + sym,
      'Scientific       : ' + r.scientific,
      'Digit count      : ' + r.digits,
      'Trailing zeros   : ' + r.trailingZeros,
      'Exact value      : ' + r.exact
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('factorial-calc computes exact n!, n!!, and trailing zeros', () => {
  const r = calculate('20');
  assert.equal(r.exact, '2432902008176640000');
  assert.equal(r.trailingZeros, 4);

  const z = calculate('-0');
  assert.equal(Object.is(z.n, 0), true);
  assert.equal(z.exact, '1');

  const dbl = calculate('7', 'Double Factorial (n!!)');
  assert.equal(dbl.exact, '105');
  assert.match(format('20'), /Trailing zeros\s+: 4/);
  assert.throws(() => calculate('-5'), /between 0 and 500/);
  assert.throws(() => calculate('501'), /between 0 and 500/);
  assert.throws(() => calculate('<b>sample</b>'), /non-negative integer/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 370: permutations-combinations
  {
    rank: 370, id: 'permutations-combinations', name: 'Permutations & combinations calculator', icon: 'percent',
    description: 'Calculate exact BigInt permutations (nPr) and combinations (nCr) with or without repetition.',
    tags: 'permutations combinations npr ncr binomial coefficient probability combinatorics calculator',
    sample: '10, 3',
    modes: ['Without Repetition (nPr & nCr)', 'With Repetition (n^r & C(n+r-1,r))'],
    placeholder: 'Enter "n, r" (non-negative integers, e.g., 10, 3)…',
    body: `
  function nPrBig(n, r) {
    let res = 1n;
    for (let i = 0; i < r; i++) res *= BigInt(n - i);
    return res;
  }
  function nCrBig(n, r) {
    const k = Math.min(r, n - r);
    let res = 1n;
    for (let i = 1; i <= k; i++) res = (res * BigInt(n - k + i)) / BigInt(i);
    return res;
  }
  function calculate(input, mode = 'Without Repetition (nPr & nCr)') {
    const t = checkStr(input, 'Enter "n, r" (e.g., 10, 3).');
    const [n, r] = parseNums(t, 2, 2, 'Enter 2 non-negative integers: "n, r".');
    if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) {
      throw new Error('n and r must be non-negative integers.');
    }
    if (mode === 'With Repetition (n^r & C(n+r-1,r))') {
      if (n === 0 && r > 0) throw new Error('n must be >= 1 when r > 0 with repetition.');
      if (n > 500 || r > 500) throw new Error('n and r must be <= 500.');
      const perm = BigInt(n) ** BigInt(r);
      const comb = r === 0 ? 1n : nCrBig(n + r - 1, r);
      return { mode, n, r, permutations: perm.toString(), combinations: comb.toString() };
    }
    if (n > 500) throw new Error('n must be <= 500.');
    if (r > n) throw new Error('r cannot exceed n without repetition.');
    const perm = nPrBig(n, r);
    const comb = nCrBig(n, r);
    return { mode, n, r, permutations: perm.toString(), combinations: comb.toString() };
  }
  function format(input, mode = 'Without Repetition (nPr & nCr)') {
    const r = calculate(input, mode);
    const pLabel = mode.startsWith('With ') ? 'Permutations n^r ' : 'Permutations nPr ';
    const cLabel = mode.startsWith('With ') ? 'Combinations rep.' : 'Combinations nCr ';
    return [
      'Parameters (n, r): n = ' + r.n + ', r = ' + r.r,
      pLabel + ': ' + r.permutations,
      cLabel + ': ' + r.combinations
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('permutations-combinations computes exact BigInt nPr and nCr', () => {
  const r = calculate('10, 3');
  assert.equal(r.permutations, '720');
  assert.equal(r.combinations, '120');

  const rep = calculate('5, 3', 'With Repetition (n^r & C(n+r-1,r))');
  assert.equal(rep.permutations, '125');
  assert.equal(rep.combinations, '35');

  const z = calculate('5, -0');
  assert.equal(Object.is(z.r, 0), true);
  assert.equal(z.combinations, '1');
  assert.match(format('10, 3'), /Combinations nCr : 120/);
  assert.throws(() => calculate('3, 5'), /cannot exceed n/);
  assert.throws(() => calculate('<b>sample</b>'), /2 non-negative integers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 371: fibonacci-gen
  {
    rank: 371, id: 'fibonacci-gen', name: 'Fibonacci sequence generator', icon: 'percent',
    description: 'Generate exact BigInt Fibonacci sequences F(0)..F(n), Nth term, cumulative sum, and golden ratio.',
    tags: 'fibonacci sequence golden ratio phi nth term bigint number series math calculator',
    sample: '15',
    modes: ['Sequence F(0)..F(n)', 'Nth Term F(n) Only'],
    placeholder: 'Enter integer n from 0 to 500 (e.g., 15)…',
    body: `
  function calculate(input, mode = 'Sequence F(0)..F(n)') {
    const t = checkStr(input, 'Enter an integer n from 0 to 500 (e.g., 15).');
    const [n] = parseNums(t, 1, 1, 'Enter a single integer n between 0 and 500.');
    if (!Number.isInteger(n) || n < 0 || n > 500) throw new Error('n must be an integer between 0 and 500.');
    const seq = [0n];
    if (n >= 1) seq.push(1n);
    for (let i = 2; i <= n; i++) seq.push(seq[i - 1] + seq[i - 2]);
    const nth = seq[n];
    const prev = n > 0 ? seq[n - 1] : null;
    const sum = seq.reduce((a, b) => a + b, 0n);
    const ratio = prev && prev > 0n ? cz(Number((nth * 10000000000n) / prev) / 1e10) : null;
    return {
      mode, n, nth: nth.toString(), sum: sum.toString(), ratio,
      sequence: seq.map(x => x.toString())
    };
  }
  function format(input, mode = 'Sequence F(0)..F(n)') {
    const r = calculate(input, mode);
    const lines = [
      'F(' + r.n + ')'.padEnd(Math.max(1, 14 - String(r.n).length)) + ' : ' + r.nth,
      'Sum F(0)..F(' + r.n + ')  : ' + r.sum
    ];
    if (r.ratio !== null) lines.push('Ratio F(n)/F(n-1): ' + r.ratio.toFixed(10));
    if (mode !== 'Nth Term F(n) Only') lines.push('', 'Sequence:', r.sequence.join(', '));
    return lines.join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('fibonacci-gen generates exact BigInt terms and sum', () => {
  const r = calculate('10');
  assert.equal(r.nth, '55');
  assert.equal(r.sum, '143');
  assert.equal(r.sequence.length, 11);

  const big = calculate('100', 'Nth Term F(n) Only');
  assert.equal(big.nth, '354224848179261915075');

  const z = calculate('-0');
  assert.equal(Object.is(z.n, 0), true);
  assert.equal(z.nth, '0');
  assert.match(format('15'), /610/);
  assert.throws(() => calculate('501'), /between 0 and 500/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 372: modulo-calc
  {
    rank: 372, id: 'modulo-calc', name: 'Modulo & modular arithmetic calculator', icon: 'percent',
    description: 'Compute Euclidean modulo, quotient, modular exponentiation (a^b mod m), and modular inverse.',
    tags: 'modulo mod remainder modular exponentiation inverse number theory math calculator',
    sample: '127, 13',
    modes: ['Remainder (a mod m)', 'Modular Power (a^b mod m)', 'Modular Inverse (a^-1 mod m)'],
    placeholder: 'Enter "a, m" (or "a, b, m" for Modular Power)…',
    body: `
  function egcd(a, b) {
    let oldR = a, r = b, oldS = 1n, s = 0n;
    while (r !== 0n) {
      const q = oldR / r;
      [oldR, r] = [r, oldR - q * r];
      [oldS, s] = [s, oldS - q * s];
    }
    return { g: oldR < 0n ? -oldR : oldR, x: oldR < 0n ? -oldS : oldS };
  }
  function modPow(base, exp, mod) {
    let res = 1n % mod, b = ((base % mod) + mod) % mod, e = exp;
    while (e > 0n) {
      if (e & 1n) res = (res * b) % mod;
      e >>= 1n;
      b = (b * b) % mod;
    }
    return res;
  }
  function parseBigInts(t, count, usage) {
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== count) throw new Error(usage);
    return parts.map(p => {
      if (!/^[+-]?\\d+$/.test(p)) throw new Error('Invalid integer: "' + p + '".');
      if (p.replace(/^[+-]/, '').length > 40) throw new Error('Integers must be at most 40 digits.');
      return BigInt(p);
    });
  }
  function calculate(input, mode = 'Remainder (a mod m)') {
    const t = checkStr(input, 'Enter "a, m" (e.g., 127, 13) or "a, b, m" for Modular Power.');
    if (mode === 'Modular Power (a^b mod m)') {
      const [a, b, m] = parseBigInts(t, 3, 'Enter 3 integers: "a, b, m".');
      if (m <= 0n || b < 0n) throw new Error('Exponent b must be >= 0 and modulus m > 0.');
      const result = modPow(a, b, m);
      return { mode, a: a.toString(), b: b.toString(), m: m.toString(), result: result.toString() };
    }
    const [a, m] = parseBigInts(t, 2, 'Enter 2 integers: "a, m".');
    if (m === 0n) throw new Error('Modulus m cannot be 0.');
    const absM = m < 0n ? -m : m;
    const euclidean = ((a % absM) + absM) % absM;
    const truncated = a % m;
    const quotient = (a - euclidean) / absM;
    if (mode === 'Modular Inverse (a^-1 mod m)') {
      if (m < 0n) throw new Error('Modulus m must be > 0 for modular inverse.');
      const { g, x } = egcd(((a % m) + m) % m, m);
      if (g !== 1n) throw new Error('No modular inverse exists because gcd(' + a + ', ' + m + ') = ' + g + ' ≠ 1.');
      const inv = ((x % m) + m) % m;
      return { mode, a: a.toString(), m: m.toString(), inverse: inv.toString(), check: ((a * inv) % m + m) % m === 1n };
    }
    return { mode, a: a.toString(), m: m.toString(), euclidean: euclidean.toString(), truncated: truncated.toString(), quotient: quotient.toString() };
  }
  function format(input, mode = 'Remainder (a mod m)') {
    const r = calculate(input, mode);
    if (mode === 'Modular Power (a^b mod m)') {
      return ['Expression       : ' + r.a + '^' + r.b + ' mod ' + r.m, 'Result           : ' + r.result].join('\\n');
    }
    if (mode === 'Modular Inverse (a^-1 mod m)') {
      return ['Expression       : ' + r.a + '^-1 mod ' + r.m, 'Modular inverse  : ' + r.inverse, 'Verification     : (' + r.a + ' × ' + r.inverse + ') mod ' + r.m + ' = 1'].join('\\n');
    }
    return [
      'Expression       : ' + r.a + ' mod ' + r.m,
      'Euclidean mod    : ' + r.euclidean + ' (0 <= r < |m|)',
      'Truncated (%)    : ' + r.truncated,
      'Euclidean quot.  : ' + r.quotient
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('modulo-calc handles Euclidean mod, negative dividends, powmod, and modinv', () => {
  const r = calculate('-7, 5');
  assert.equal(r.euclidean, '3');
  assert.equal(r.truncated, '-2');

  const pow = calculate('2, 10, 1000', 'Modular Power (a^b mod m)');
  assert.equal(pow.result, '24');

  const inv = calculate('3, 11', 'Modular Inverse (a^-1 mod m)');
  assert.equal(inv.inverse, '4');

  assert.match(format('127, 13'), /Euclidean mod\s+: 10/);
  assert.throws(() => calculate('10, 0'), /cannot be 0/);
  assert.throws(() => calculate('6, 9', 'Modular Inverse (a^-1 mod m)'), /No modular inverse/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 integers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 373: power-root-calc
  {
    rank: 373, id: 'power-root-calc', name: 'Power & Nth root calculator', icon: 'percent',
    description: 'Compute exponents (x^y) and real Nth roots (x^(1/n)), including odd roots of negative numbers.',
    tags: 'power exponent nth root square cube root radical algebra math calculator',
    sample: '2, 10',
    modes: ['Power (base, exponent)', 'Nth Root (value, rootIndex)'],
    placeholder: 'Enter "base, exponent" or "value, rootIndex" (e.g., 2, 10 or -27, 3)…',
    body: `
  function calculate(input, mode = 'Power (base, exponent)') {
    const t = checkStr(input, 'Enter "base, exponent" (e.g., 2, 10) or "value, rootIndex".');
    const [x, y] = parseNums(t, 2, 2, 'Enter 2 numbers: "base, exponent" or "value, rootIndex".');
    if (mode === 'Nth Root (value, rootIndex)') {
      if (y === 0) throw new Error('Root index cannot be 0.');
      let res;
      if (x < 0) {
        if (Number.isInteger(y) && Math.abs(y) % 2 === 1) {
          res = -Math.pow(-x, 1 / y);
        } else {
          throw new Error('Even or fractional root of a negative number is not real.');
        }
      } else {
        res = Math.pow(x, 1 / y);
      }
      if (!Number.isFinite(res)) throw new Error('Result overflows finite floating-point range.');
      return { mode, value: x, rootIndex: y, result: cz(res) };
    }
    const res = Math.pow(x, y);
    if (!Number.isFinite(res)) throw new Error('Result is undefined or overflows finite range.');
    return { mode, base: x, exponent: y, result: cz(res) };
  }
  function format(input, mode = 'Power (base, exponent)') {
    const r = calculate(input, mode);
    if (mode === 'Nth Root (value, rootIndex)') {
      return [
        'Expression       : (' + fmt(r.value) + ')^(1/' + fmt(r.rootIndex) + ')',
        'Real Nth root    : ' + fmt(r.result, 8)
      ].join('\\n');
    }
    return [
      'Expression       : (' + fmt(r.base) + ')^(' + fmt(r.exponent) + ')',
      'Result           : ' + fmt(r.result, 8)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('power-root-calc computes powers and real odd/even roots', () => {
  assert.equal(calculate('2, 10').result, 1024);
  assert.equal(calculate('-27, 3', 'Nth Root (value, rootIndex)').result, -3);
  assert.equal(Object.is(calculate('-0, 3').result, 0), true);
  assert.match(format('2, 10'), /Result\s+: 1024/);
  assert.throws(() => calculate('-16, 2', 'Nth Root (value, rootIndex)'), /not real/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 numbers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 374: log-calculator
  {
    rank: 374, id: 'log-calculator', name: 'Logarithm calculator', icon: 'percent',
    description: 'Calculate logarithms in any custom base along with natural log (ln), base-10, and base-2.',
    tags: 'logarithm log ln log10 log2 custom base algebra math calculator',
    sample: '1024, 2',
    modes: ['Logarithm'],
    placeholder: 'Enter "x" or "x, base" (e.g., 1024, 2 or 100)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "x" or "x, base" (e.g., 1024, 2).');
    const [x, base = 10] = parseNums(t, 1, 2, 'Enter 1 or 2 numbers: "x" or "x, base".');
    if (x <= 0) throw new Error('Argument x must be greater than 0.');
    if (base <= 0 || base === 1) throw new Error('Logarithm base must be > 0 and not equal to 1.');
    const ln = cz(Math.log(x));
    const log10 = cz(Math.log10(x));
    const log2 = cz(Math.log2(x));
    const logBase = base === 10 ? log10 : base === 2 ? log2 : cz(ln / Math.log(base));
    return { x, base, logBase, ln, log10, log2 };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'log_' + fmt(r.base, 4) + '(' + fmt(r.x, 6) + ')  : ' + fmt(r.logBase, 8),
      'ln(x) [base e]   : ' + fmt(r.ln, 8),
      'log10(x)         : ' + fmt(r.log10, 8),
      'log2(x)          : ' + fmt(r.log2, 8)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('log-calculator computes custom-base, ln, log10, and log2 accurately', () => {
  const r = calculate('1024, 2');
  assert.equal(r.logBase, 10);
  assert.equal(r.log2, 10);

  const one = calculate('1, 10');
  assert.equal(Object.is(one.logBase, 0), true);
  assert.match(format('1024, 2'), /: 10/);
  assert.throws(() => calculate('0, 10'), /greater than 0/);
  assert.throws(() => calculate('10, 1'), /not equal to 1/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 375: antilog-calc
  {
    rank: 375, id: 'antilog-calc', name: 'Antilogarithm calculator', icon: 'percent',
    description: 'Compute antilogarithms (b^y) for any custom base plus base-10, natural exp (e^y), and base-2.',
    tags: 'antilog antilogarithm exponential 10^x e^x 2^x inverse log math calculator',
    sample: '3, 10',
    modes: ['Antilogarithm'],
    placeholder: 'Enter "y" or "y, base" (e.g., 3, 10 or 2.5)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "y" or "y, base" (e.g., 3, 10).');
    const [y, base = 10] = parseNums(t, 1, 2, 'Enter 1 or 2 numbers: "y" or "y, base".');
    if (base <= 0) throw new Error('Base must be greater than 0.');
    const value = cz(Math.pow(base, y));
    if (!Number.isFinite(value)) throw new Error('Result overflows finite floating-point range.');
    const exp10 = Math.pow(10, y);
    const expE = Math.exp(y);
    const exp2 = Math.pow(2, y);
    return {
      y, base, value,
      antilog10: Number.isFinite(exp10) ? cz(exp10) : null,
      antilogE: Number.isFinite(expE) ? cz(expE) : null,
      antilog2: Number.isFinite(exp2) ? cz(exp2) : null
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'antilog_' + fmt(r.base, 4) + '(' + fmt(r.y, 4) + ') : ' + fmt(r.value, 8),
      '10^y             : ' + (r.antilog10 === null ? 'Overflow' : fmt(r.antilog10, 8)),
      'e^y              : ' + (r.antilogE === null ? 'Overflow' : fmt(r.antilogE, 8)),
      '2^y              : ' + (r.antilog2 === null ? 'Overflow' : fmt(r.antilog2, 8))
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('antilog-calc computes exact powers for custom, 10, e, and 2 bases', () => {
  const r = calculate('3, 10');
  assert.equal(r.value, 1000);
  assert.equal(r.antilog2, 8);
  assert.equal(calculate('-0, 10').value, 1);
  assert.match(format('3, 10'), /1000/);
  assert.throws(() => calculate('2, 0'), /greater than 0/);
  assert.throws(() => calculate('1000, 10'), /overflows/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 376: slope-intercept
  {
    rank: 376, id: 'slope-intercept', name: 'Slope & y-intercept calculator', icon: 'percent',
    description: 'Find line slope (m), y-intercept (b), x-intercept, angle, and equation from two points.',
    tags: 'slope intercept linear equation y=mx+b line two points algebra geometry calculator',
    sample: '1, 2, 5, 10',
    modes: ['Two Points (x1, y1, x2, y2)'],
    placeholder: 'Enter "x1, y1, x2, y2" (e.g., 1, 2, 5, 10)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "x1, y1, x2, y2" (e.g., 1, 2, 5, 10).');
    const [x1, y1, x2, y2] = parseNums(t, 4, 4, 'Enter 4 coordinates: "x1, y1, x2, y2".');
    const dx = cz(x2 - x1), dy = cz(y2 - y1);
    if (dx === 0 && dy === 0) throw new Error('The two points must be distinct.');
    const distance = cz(Math.hypot(dx, dy));
    const angleDeg = cz((Math.atan2(dy, dx) * 180) / Math.PI);
    if (dx === 0) {
      return { vertical: true, slope: null, yIntercept: null, xIntercept: x1, equation: 'x = ' + fmt(x1, 4), distance, angleDeg };
    }
    const m = cz(dy / dx);
    const b = cz(y1 - m * x1);
    const xIntercept = m === 0 ? null : cz(-b / m);
    const sign = b >= 0 ? ' + ' : ' - ';
    const eq = m === 0 ? 'y = ' + fmt(b, 4) : 'y = ' + fmt(m, 4) + 'x' + (b === 0 ? '' : sign + fmt(Math.abs(b), 4));
    return { vertical: false, slope: m, yIntercept: b, xIntercept, equation: eq, distance, angleDeg };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Equation         : ' + r.equation,
      'Slope (m)        : ' + (r.vertical ? 'Undefined (vertical)' : fmt(r.slope, 6)),
      'Y-intercept (b)  : ' + (r.yIntercept === null ? 'None' : fmt(r.yIntercept, 6)),
      'X-intercept      : ' + (r.xIntercept === null ? 'None (horizontal)' : fmt(r.xIntercept, 6)),
      'Angle            : ' + fmt(r.angleDeg, 4) + '°',
      'Segment length   : ' + fmt(r.distance, 6)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('slope-intercept solves standard, horizontal, and vertical lines', () => {
  const r = calculate('1, 2, 5, 10');
  assert.equal(r.slope, 2);
  assert.equal(r.yIntercept, 0);
  assert.equal(r.equation, 'y = 2x');

  const v = calculate('3, 1, 3, 9');
  assert.equal(v.vertical, true);
  assert.equal(v.equation, 'x = 3');

  const h = calculate('0, 5, 4, 5');
  assert.equal(Object.is(h.slope, 0), true);
  assert.match(format('1, 2, 5, 10'), /Equation\s+: y = 2x/);
  assert.throws(() => calculate('2, 2, 2, 2'), /must be distinct/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 4 coordinates/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 377: distance-2d-3d
  {
    rank: 377, id: 'distance-2d-3d', name: '2D & 3D distance calculator', icon: 'percent',
    description: 'Compute Euclidean, Manhattan, and Chebyshev distances between two 2D or 3D points.',
    tags: 'distance 2d 3d euclidean manhattan chebyshev coordinates geometry vector calculator',
    sample: '1, 2, 3, 4, 6, 3',
    modes: ['Auto (4 vals = 2D, 6 vals = 3D)', '2D Points', '3D Points'],
    placeholder: 'Enter "x1, y1, x2, y2" (2D) or "x1, y1, z1, x2, y2, z2" (3D)…',
    body: `
  function calculate(input, mode = 'Auto (4 vals = 2D, 6 vals = 3D)') {
    const t = checkStr(input, 'Enter 4 values (2D) or 6 values (3D), e.g., 1, 2, 3, 4, 6, 3.');
    const nums = parseNums(t, 4, 6, 'Enter 4 values for 2D or 6 values for 3D.');
    const is3d = mode === '3D Points' || (mode.startsWith('Auto') && nums.length === 6);
    if (is3d && nums.length !== 6) throw new Error('Enter 6 coordinates for 3D: "x1, y1, z1, x2, y2, z2".');
    if (!is3d && nums.length !== 4) throw new Error('Enter 4 coordinates for 2D: "x1, y1, x2, y2".');
    const dx = is3d ? cz(nums[3] - nums[0]) : cz(nums[2] - nums[0]);
    const dy = is3d ? cz(nums[4] - nums[1]) : cz(nums[3] - nums[1]);
    const dz = is3d ? cz(nums[5] - nums[2]) : 0;
    const euclidean = cz(Math.hypot(dx, dy, dz));
    const manhattan = cz(Math.abs(dx) + Math.abs(dy) + Math.abs(dz));
    const chebyshev = cz(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)));
    return { dims: is3d ? 3 : 2, delta: is3d ? [dx, dy, dz] : [dx, dy], euclidean, manhattan, chebyshev };
  }
  function format(input, mode = 'Auto (4 vals = 2D, 6 vals = 3D)') {
    const r = calculate(input, mode);
    return [
      'Dimensions       : ' + r.dims + 'D',
      'Delta vector     : (' + r.delta.map(x => fmt(x, 6)).join(', ') + ')',
      'Euclidean (L2)   : ' + fmt(r.euclidean, 6),
      'Manhattan (L1)   : ' + fmt(r.manhattan, 6),
      'Chebyshev (L∞)   : ' + fmt(r.chebyshev, 6)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('distance-2d-3d computes L2, L1, and L-infinity distances', () => {
  const d2 = calculate('0, 0, 3, 4');
  assert.equal(d2.euclidean, 5);
  assert.equal(d2.manhattan, 7);
  assert.equal(d2.chebyshev, 4);

  const d3 = calculate('1, 2, 3, 4, 6, 3');
  assert.equal(d3.dims, 3);
  assert.equal(d3.euclidean, 5);

  const z = calculate('-0, 0, 0, -0');
  assert.equal(Object.is(z.euclidean, 0), true);
  assert.match(format('1, 2, 3, 4, 6, 3'), /Euclidean \(L2\)\s+: 5/);
  assert.throws(() => calculate('1, 2, 3, 4, 5'), /4 coordinates|6 coordinates/);
  assert.throws(() => calculate('<b>sample</b>'), /4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 378: midpoint-calc
  {
    rank: 378, id: 'midpoint-calc', name: 'Midpoint calculator', icon: 'percent',
    description: 'Find the midpoint, quarter points, and segment length between two 2D or 3D coordinates.',
    tags: 'midpoint center segment 2d 3d coordinates geometry calculator',
    sample: '2, 4, 8, 10',
    modes: ['Auto (2D or 3D)'],
    placeholder: 'Enter "x1, y1, x2, y2" (2D) or "x1, y1, z1, x2, y2, z2" (3D)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter 4 coordinates (2D) or 6 coordinates (3D), e.g., 2, 4, 8, 10.');
    const nums = parseNums(t, 4, 6, 'Enter 4 coordinates for 2D or 6 coordinates for 3D.');
    if (nums.length !== 4 && nums.length !== 6) throw new Error('Enter exactly 4 (2D) or 6 (3D) coordinates.');
    const is3d = nums.length === 6;
    const p1 = is3d ? nums.slice(0, 3) : nums.slice(0, 2);
    const p2 = is3d ? nums.slice(3, 6) : nums.slice(2, 4);
    const midpoint = p1.map((v, i) => cz((v + p2[i]) / 2));
    const q1 = p1.map((v, i) => cz(v + (p2[i] - v) * 0.25));
    const q3 = p1.map((v, i) => cz(v + (p2[i] - v) * 0.75));
    const length = cz(Math.hypot(...p1.map((v, i) => p2[i] - v)));
    return { dims: is3d ? 3 : 2, midpoint, q1, q3, length };
  }
  function format(input) {
    const r = calculate(input);
    const pt = arr => '(' + arr.map(x => fmt(x, 6)).join(', ') + ')';
    return [
      'Dimensions       : ' + r.dims + 'D',
      'Midpoint (50%)   : ' + pt(r.midpoint),
      'Quarter (25%)    : ' + pt(r.q1),
      'Three-qtr (75%)  : ' + pt(r.q3),
      'Segment length   : ' + fmt(r.length, 6)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('midpoint-calc computes 2D and 3D midpoints accurately', () => {
  const r2 = calculate('2, 4, 8, 10');
  assert.deepEqual(r2.midpoint, [5, 7]);

  const r3 = calculate('0, 0, 0, 2, 4, 6');
  assert.deepEqual(r3.midpoint, [1, 2, 3]);

  const z = calculate('-0, 0, 0, -0');
  assert.equal(Object.is(z.midpoint[0], 0), true);
  assert.match(format('2, 4, 8, 10'), /Midpoint \(50%\)\s+: \(5, 7\)/);
  assert.throws(() => calculate('1, 2, 3, 4, 5'), /exactly 4/);
  assert.throws(() => calculate('<b>sample</b>'), /4 coordinates/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 379: linear-interpolation
  {
    rank: 379, id: 'linear-interpolation', name: 'Linear interpolation (lerp) calculator', icon: 'percent',
    description: 'Interpolate Y at target X between two points, or compute lerp and inverse-lerp.',
    tags: 'linear interpolation lerp inverse lerp extrapolate curve math engineering calculator',
    sample: '0, 32, 100, 212, 25',
    modes: ['Interpolate Y at X (x1, y1, x2, y2, x)', 'Lerp (a, b, t)', 'Inverse Lerp (a, b, value)'],
    placeholder: 'Enter "x1, y1, x2, y2, x" (e.g., 0, 32, 100, 212, 25)…',
    body: `
  function calculate(input, mode = 'Interpolate Y at X (x1, y1, x2, y2, x)') {
    const tStr = checkStr(input, 'Enter "x1, y1, x2, y2, x" (e.g., 0, 32, 100, 212, 25).');
    if (mode === 'Lerp (a, b, t)') {
      const [a, b, t] = parseNums(tStr, 3, 3, 'Enter 3 numbers: "a, b, t".');
      const y = cz(a + t * (b - a));
      return { mode, a, b, t, result: y, extrapolated: t < 0 || t > 1 };
    }
    if (mode === 'Inverse Lerp (a, b, value)') {
      const [a, b, val] = parseNums(tStr, 3, 3, 'Enter 3 numbers: "a, b, value".');
      if (b === a) throw new Error('Endpoints a and b must differ.');
      const t = cz((val - a) / (b - a));
      return { mode, a, b, value: val, t, extrapolated: t < 0 || t > 1 };
    }
    const [x1, y1, x2, y2, x] = parseNums(tStr, 5, 5, 'Enter 5 numbers: "x1, y1, x2, y2, x".');
    if (x2 === x1) throw new Error('x1 and x2 must be distinct.');
    const t = cz((x - x1) / (x2 - x1));
    const y = cz(y1 + t * (y2 - y1));
    return { mode, x1, y1, x2, y2, x, t, y, slope: cz((y2 - y1) / (x2 - x1)), extrapolated: t < 0 || t > 1 };
  }
  function format(input, mode = 'Interpolate Y at X (x1, y1, x2, y2, x)') {
    const r = calculate(input, mode);
    const kind = r.extrapolated ? 'Extrapolation' : 'Interpolation';
    if (mode === 'Lerp (a, b, t)') {
      return ['Lerp result      : ' + fmt(r.result, 6), 'Parameter t      : ' + fmt(r.t, 6) + ' (' + kind + ')'].join('\\n');
    }
    if (mode === 'Inverse Lerp (a, b, value)') {
      return ['Parameter t      : ' + fmt(r.t, 6) + ' (' + fmt(r.t * 100, 2) + '%)', 'Status           : ' + kind].join('\\n');
    }
    return [
      'Interpolated y   : ' + fmt(r.y, 6),
      'Fraction t       : ' + fmt(r.t, 6) + ' (' + kind + ')',
      'Slope            : ' + fmt(r.slope, 6)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('linear-interpolation computes 2-point interpolation, lerp, and inverse lerp', () => {
  const r = calculate('0, 32, 100, 212, 25');
  assert.equal(r.y, 77);
  assert.equal(r.t, 0.25);
  assert.equal(r.extrapolated, false);

  const l = calculate('10, 20, 0.5', 'Lerp (a, b, t)');
  assert.equal(l.result, 15);

  const inv = calculate('10, 20, 15', 'Inverse Lerp (a, b, value)');
  assert.equal(inv.t, 0.5);
  assert.equal(Object.is(calculate('0, 0, 10, 10, -0').y, 0), true);
  assert.match(format('0, 32, 100, 212, 25'), /Interpolated y\s+: 77/);
  assert.throws(() => calculate('5, 0, 5, 10, 5'), /must be distinct/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 5 numbers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 380: matrix-2x2-det
  {
    rank: 380, id: 'matrix-2x2-det', name: '2×2 matrix determinant & inverse', icon: 'percent',
    description: 'Compute determinant, trace, and inverse matrix of any 2×2 matrix [[a, b], [c, d]].',
    tags: 'matrix 2x2 determinant inverse trace linear algebra math calculator',
    sample: '4, 7, 2, 6',
    modes: ['Determinant & Inverse'],
    placeholder: 'Enter 4 entries row-major "a, b, c, d" (e.g., 4, 7, 2, 6)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter 4 matrix entries "a, b, c, d" (e.g., 4, 7, 2, 6).');
    const [a, b, c, d] = parseNums(t, 4, 4, 'Enter 4 numbers row-major: "a, b, c, d".');
    const det = cz(a * d - b * c);
    const trace = cz(a + d);
    const invertible = Math.abs(det) > 1e-12;
    const inverse = invertible ? [[cz(d / det), cz(-b / det)], [cz(-c / det), cz(a / det)]] : null;
    return { matrix: [[a, b], [c, d]], det, trace, invertible, inverse };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Determinant      : ' + fmt(r.det, 6),
      'Trace            : ' + fmt(r.trace, 6),
      'Invertible       : ' + (r.invertible ? 'Yes' : 'No (singular)')
    ];
    if (r.inverse) {
      lines.push(
        'Inverse row 1    : [' + fmt(r.inverse[0][0], 6) + ', ' + fmt(r.inverse[0][1], 6) + ']',
        'Inverse row 2    : [' + fmt(r.inverse[1][0], 6) + ', ' + fmt(r.inverse[1][1], 6) + ']'
      );
    }
    return lines.join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('matrix-2x2-det computes determinant, trace, and inverse', () => {
  const r = calculate('4, 7, 2, 6');
  assert.equal(r.det, 10);
  assert.equal(r.trace, 10);
  assert.equal(r.invertible, true);
  assert.deepEqual(r.inverse, [[0.6, -0.7], [-0.2, 0.4]]);

  const sing = calculate('1, 2, 2, 4');
  assert.equal(Object.is(sing.det, 0), true);
  assert.equal(sing.invertible, false);
  assert.match(format('4, 7, 2, 6'), /Determinant\s+: 10/);
  assert.throws(() => calculate('1, 2, 3'), /Enter 4 numbers/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 4 numbers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 381: matrix-3x3-det
  {
    rank: 381, id: 'matrix-3x3-det', name: '3×3 matrix determinant & inverse', icon: 'percent',
    description: 'Compute determinant, trace, and exact cofactor inverse of any 3×3 matrix.',
    tags: 'matrix 3x3 determinant inverse cofactor linear algebra math calculator',
    sample: '1, 2, 3\n0, 1, 4\n5, 6, 0',
    modes: ['Determinant & Inverse'],
    placeholder: 'Enter 9 numbers row-major (e.g., 1, 2, 3 / 0, 1, 4 / 5, 6, 0)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter 9 matrix entries row-major (e.g., 1, 2, 3, 0, 1, 4, 5, 6, 0).');
    const [a, b, c, d, e, f, g, h, i] = parseNums(t, 9, 9, 'Enter 9 numbers row-major for the 3×3 matrix.');
    const c00 = e * i - f * h, c01 = -(d * i - f * g), c02 = d * h - e * g;
    const c10 = -(b * i - c * h), c11 = a * i - c * g, c12 = -(a * h - b * g);
    const c20 = b * f - c * e, c21 = -(a * f - c * d), c22 = a * e - b * d;
    const det = cz(a * c00 + b * c01 + c * c02);
    const trace = cz(a + e + i);
    const invertible = Math.abs(det) > 1e-12;
    const inverse = invertible ? [
      [cz(c00 / det), cz(c10 / det), cz(c20 / det)],
      [cz(c01 / det), cz(c11 / det), cz(c21 / det)],
      [cz(c02 / det), cz(c12 / det), cz(c22 / det)]
    ] : null;
    return { det, trace, invertible, inverse };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Determinant      : ' + fmt(r.det, 6),
      'Trace            : ' + fmt(r.trace, 6),
      'Invertible       : ' + (r.invertible ? 'Yes' : 'No (singular)')
    ];
    if (r.inverse) {
      r.inverse.forEach((row, idx) => {
        lines.push('Inverse row ' + (idx + 1) + '    : [' + row.map(v => fmt(v, 6)).join(', ') + ']');
      });
    }
    return lines.join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('matrix-3x3-det computes exact determinant and inverse', () => {
  const r = calculate('1, 2, 3\n0, 1, 4\n5, 6, 0');
  assert.equal(r.det, 1);
  assert.equal(r.trace, 2);
  assert.deepEqual(r.inverse, [[-24, 18, 5], [20, -15, -4], [-5, 4, 1]]);

  const sing = calculate('1, 2, 3, 4, 5, 6, 7, 8, 9');
  assert.equal(Object.is(sing.det, 0), true);
  assert.equal(sing.invertible, false);
  assert.match(format('1, 2, 3\n0, 1, 4\n5, 6, 0'), /Determinant\s+: 1/);
  assert.throws(() => calculate('1, 2, 3'), /Enter 9 numbers/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 9 numbers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 382: dot-cross-product
  {
    rank: 382, id: 'dot-cross-product', name: 'Vector dot & cross product calculator', icon: 'percent',
    description: 'Compute dot product, 3D cross product, magnitudes, and angle between two 2D or 3D vectors.',
    tags: 'vector dot product cross product angle magnitude linear algebra physics calculator',
    sample: '1, 2, 3, 4, 5, 6',
    modes: ['Dot & Cross Product'],
    placeholder: 'Enter "ax, ay, az, bx, by, bz" (or 4 values for 2D)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter 6 numbers "ax, ay, az, bx, by, bz" (or 4 for 2D).');
    const nums = parseNums(t, 4, 6, 'Enter 4 values (2D) or 6 values (3D) for vectors A and B.');
    if (nums.length !== 4 && nums.length !== 6) throw new Error('Enter 4 (2D) or 6 (3D) components.');
    const [ax, ay, az, bx, by, bz] = nums.length === 6 ? nums : [nums[0], nums[1], 0, nums[2], nums[3], 0];
    const dot = cz(ax * bx + ay * by + az * bz);
    const cross = [cz(ay * bz - az * by), cz(az * bx - ax * bz), cz(ax * by - ay * bx)];
    const magA = cz(Math.hypot(ax, ay, az));
    const magB = cz(Math.hypot(bx, by, bz));
    const magCross = cz(Math.hypot(...cross));
    const angleDeg = magA > 0 && magB > 0
      ? cz((Math.acos(Math.max(-1, Math.min(1, dot / (magA * magB)))) * 180) / Math.PI)
      : null;
    return { a: [ax, ay, az], b: [bx, by, bz], dot, cross, magA, magB, magCross, angleDeg };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Dot product A·B  : ' + fmt(r.dot, 6),
      'Cross prod A×B   : (' + r.cross.map(v => fmt(v, 6)).join(', ') + ')',
      '|A×B| (area)     : ' + fmt(r.magCross, 6),
      '|A|, |B|         : ' + fmt(r.magA, 6) + ', ' + fmt(r.magB, 6),
      'Angle between    : ' + (r.angleDeg === null ? 'Undefined (zero vector)' : fmt(r.angleDeg, 4) + '°')
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('dot-cross-product computes exact dot, cross, and orthogonal angle', () => {
  const r = calculate('1, 2, 3, 4, 5, 6');
  assert.equal(r.dot, 32);
  assert.deepEqual(r.cross, [-3, 6, -3]);

  const ortho = calculate('1, 0, 0, 0, 1, 0');
  assert.equal(Object.is(ortho.dot, 0), true);
  assert.deepEqual(ortho.cross, [0, 0, 1]);
  assert.ok(Math.abs(ortho.angleDeg - 90) < 1e-9);
  assert.match(format('1, 2, 3, 4, 5, 6'), /Dot product A·B\s+: 32/);
  assert.throws(() => calculate('1, 2, 3'), /4 values/);
  assert.throws(() => calculate('<b>sample</b>'), /4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 383: complex-arithmetic
  {
    rank: 383, id: 'complex-arithmetic', name: 'Complex number calculator', icon: 'percent',
    description: 'Add, subtract, multiply, and divide complex numbers with modulus and polar argument.',
    tags: 'complex number imaginary arithmetic a+bi polar modulus argument algebra calculator',
    sample: '3+4i, 1-2i',
    modes: ['All Operations', 'Add (z1 + z2)', 'Subtract (z1 - z2)', 'Multiply (z1 × z2)', 'Divide (z1 ÷ z2)'],
    placeholder: 'Enter "3+4i, 1-2i" or "a, b, c, d" (z1 = a+bi, z2 = c+di)…',
    body: `
  function parseComplex(raw) {
    const s = raw.replace(/\\s+/g, '');
    if (/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) return [cz(Number(s)), 0];
    const imagOnly = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+)?)i$/i.exec(s);
    if (imagOnly) {
      const k = imagOnly[1];
      return [0, cz(k === '' || k === '+' ? 1 : k === '-' ? -1 : Number(k))];
    }
    const m = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+))([+-](?:\\d+\\.?\\d*|\\.\\d+)?)i$/i.exec(s);
    if (!m) throw new Error('Invalid complex number: "' + raw + '". Use format like 3+4i.');
    const im = m[2] === '+' ? 1 : m[2] === '-' ? -1 : Number(m[2]);
    return [cz(Number(m[1])), cz(im)];
  }
  function fmtC(re, im) {
    const r = cz(Math.abs(re) < 1e-12 ? 0 : re), i = cz(Math.abs(im) < 1e-12 ? 0 : im);
    if (i === 0) return fmt(r, 6);
    if (r === 0) return fmt(i, 6) + 'i';
    return fmt(r, 6) + (i >= 0 ? ' + ' : ' - ') + fmt(Math.abs(i), 6) + 'i';
  }
  function calculate(input, mode = 'All Operations') {
    const t = checkStr(input, 'Enter two complex numbers (e.g., 3+4i, 1-2i) or "a, b, c, d".');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    let a, b, c, d;
    if (parts.length === 4) [a, b, c, d] = parts.map(parseNumToken);
    else if (parts.length === 2) { [a, b] = parseComplex(parts[0]); [c, d] = parseComplex(parts[1]); }
    else throw new Error('Enter 2 complex numbers ("3+4i, 1-2i") or 4 real parts ("3, 4, 1, -2").');
    const add = [cz(a + c), cz(b + d)];
    const sub = [cz(a - c), cz(b - d)];
    const mul = [cz(a * c - b * d), cz(a * d + b * c)];
    const denom = c * c + d * d;
    const div = denom > 0 ? [cz((a * c + b * d) / denom), cz((b * c - a * d) / denom)] : null;
    if (mode === 'Divide (z1 ÷ z2)' && !div) throw new Error('Cannot divide by 0 + 0i.');
    const polar = (re, im) => ({ r: cz(Math.hypot(re, im)), deg: cz((Math.atan2(im, re) * 180) / Math.PI) });
    return { mode, z1: [a, b], z2: [c, d], add, sub, mul, div, polar1: polar(a, b), polar2: polar(c, d) };
  }
  function format(input, mode = 'All Operations') {
    const r = calculate(input, mode);
    if (mode === 'Add (z1 + z2)') return 'z1 + z2          : ' + fmtC(...r.add);
    if (mode === 'Subtract (z1 - z2)') return 'z1 - z2          : ' + fmtC(...r.sub);
    if (mode === 'Multiply (z1 × z2)') return 'z1 × z2          : ' + fmtC(...r.mul);
    if (mode === 'Divide (z1 ÷ z2)') return 'z1 ÷ z2          : ' + fmtC(...r.div);
    return [
      'z1               : ' + fmtC(...r.z1) + '  (|z1| = ' + fmt(r.polar1.r, 4) + ' ∠ ' + fmt(r.polar1.deg, 2) + '°)',
      'z2               : ' + fmtC(...r.z2) + '  (|z2| = ' + fmt(r.polar2.r, 4) + ' ∠ ' + fmt(r.polar2.deg, 2) + '°)',
      'z1 + z2          : ' + fmtC(...r.add),
      'z1 - z2          : ' + fmtC(...r.sub),
      'z1 × z2          : ' + fmtC(...r.mul),
      'z1 ÷ z2          : ' + (r.div ? fmtC(...r.div) : 'Undefined (div by 0)')
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('complex-arithmetic performs +, -, *, / accurately', () => {
  const r = calculate('3+4i, 1-2i');
  assert.deepEqual(r.add, [4, 2]);
  assert.deepEqual(r.sub, [2, 6]);
  assert.deepEqual(r.mul, [11, -2]);
  assert.deepEqual(r.div, [-1, 2]);
  assert.equal(r.polar1.r, 5);

  const z = calculate('-0+0i, 0+0i');
  assert.equal(Object.is(z.add[0], 0), true);
  assert.equal(z.div, null);
  assert.match(format('3+4i, 1-2i'), /z1 ÷ z2\s+: -1 \+ 2i/);
  assert.throws(() => calculate('3+4i, 0', 'Divide (z1 ÷ z2)'), /Cannot divide by 0/);
  assert.throws(() => calculate('<b>sample</b>'), /2 complex numbers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 384: polar-cartesian
  {
    rank: 384, id: 'polar-cartesian', name: 'Polar & Cartesian coordinate converter', icon: 'percent',
    description: 'Convert between Cartesian (x, y) and Polar (r, θ) coordinates in degrees or radians.',
    tags: 'polar cartesian coordinates radius angle degrees radians trigonometry geometry calculator',
    sample: '3, 4',
    modes: ['Cartesian (x, y) → Polar', 'Polar (r, θ°) → Cartesian', 'Polar (r, θ rad) → Cartesian'],
    placeholder: 'Enter "x, y" (or "r, angle" in Polar modes)…',
    body: `
  const cleanTrig = n => (Math.abs(n) < 1e-12 ? 0 : cz(n));
  function calculate(input, mode = 'Cartesian (x, y) → Polar') {
    const t = checkStr(input, 'Enter "x, y" (e.g., 3, 4) or "r, angle".');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 numbers: "x, y" or "r, angle".');
    if (mode === 'Polar (r, θ°) → Cartesian' || mode === 'Polar (r, θ rad) → Cartesian') {
      const r = a;
      const rad = mode.includes('rad') ? b : (b * Math.PI) / 180;
      const deg = mode.includes('rad') ? (b * 180) / Math.PI : b;
      const x = cleanTrig(r * Math.cos(rad));
      const y = cleanTrig(r * Math.sin(rad));
      return { mode, x, y, r: cz(r), thetaDeg: cz(deg), thetaRad: cz(rad) };
    }
    const x = a, y = b;
    const r = cz(Math.hypot(x, y));
    const thetaRad = cz(Math.atan2(y, x));
    const thetaDeg = cz((thetaRad * 180) / Math.PI);
    return { mode, x, y, r, thetaDeg, thetaRad };
  }
  function format(input, mode = 'Cartesian (x, y) → Polar') {
    const r = calculate(input, mode);
    return [
      'Cartesian (x, y) : (' + fmt(r.x, 6) + ', ' + fmt(r.y, 6) + ')',
      'Radius (r)       : ' + fmt(r.r, 6),
      'Angle (degrees)  : ' + fmt(r.thetaDeg, 6) + '°',
      'Angle (radians)  : ' + fmt(r.thetaRad, 6) + ' rad'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('polar-cartesian converts accurately between (x,y) and (r,theta)', () => {
  const p = calculate('3, 4');
  assert.equal(p.r, 5);
  assert.ok(Math.abs(p.thetaDeg - 53.13010235) < 1e-6);

  const c = calculate('10, 90', 'Polar (r, θ°) → Cartesian');
  assert.equal(Object.is(c.x, 0), true);
  assert.equal(c.y, 10);
  assert.match(format('3, 4'), /Radius \(r\)\s+: 5/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 numbers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 385: z-score-calc
  {
    rank: 385, id: 'z-score-calc', name: 'Z-score & percentile calculator', icon: 'percent',
    description: 'Compute standard normal Z-score, percentile CDF P(Z <= z), and one/two-tailed p-values.',
    tags: 'z score standard normal distribution percentile cdf p value statistics calculator',
    sample: '85, 75, 5',
    modes: ['Z-Score & Normal CDF'],
    placeholder: 'Enter "x, mean, stdDev" (e.g., 85, 75, 5)…',
    body: `
  function erf(x) {
    const sign = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-ax * ax);
    return sign * y;
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter "x, mean, stdDev" (e.g., 85, 75, 5).');
    const [x, mean, sd] = parseNums(t, 3, 3, 'Enter 3 values: "x, mean, stdDev".');
    if (sd <= 0) throw new Error('Standard deviation must be greater than 0.');
    const z = cz((x - mean) / sd);
    const leftTail = cz(0.5 * (1 + erf(z / Math.SQRT2)));
    const rightTail = cz(1 - leftTail);
    const twoTailed = cz(2 * Math.min(leftTail, rightTail));
    return { x, mean, stdDev: sd, z, leftTail, rightTail, twoTailed, percentile: cz(leftTail * 100) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Z-score          : ' + fmt(r.z, 6),
      'Percentile       : ' + fmt(r.percentile, 4) + '%',
      'P(Z <= z) left   : ' + fmt(r.leftTail, 6),
      'P(Z > z) right   : ' + fmt(r.rightTail, 6),
      'Two-tailed p-val : ' + fmt(r.twoTailed, 6)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('z-score-calc computes exact z-score and normal CDF probabilities', () => {
  const r = calculate('85, 75, 5');
  assert.equal(r.z, 2);
  assert.ok(Math.abs(r.leftTail - 0.9772499) < 1e-5);
  assert.ok(Math.abs(r.twoTailed - 0.04550026) < 1e-5);

  const mid = calculate('50, 50, 10');
  assert.equal(Object.is(mid.z, 0), true);
  assert.ok(Math.abs(mid.percentile - 50) < 1e-6);
  assert.match(format('85, 75, 5'), /Z-score\s+: 2/);
  assert.throws(() => calculate('85, 75, 0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 386: confidence-interval
  {
    rank: 386, id: 'confidence-interval', name: 'Confidence interval calculator', icon: 'percent',
    description: 'Calculate Z-based confidence interval bounds, standard error, and margin of error for a mean.',
    tags: 'confidence interval margin of error standard error statistics z critical mean calculator',
    sample: '50, 10, 100',
    modes: ['95% Confidence (z=1.96)', '90% Confidence (z=1.645)', '99% Confidence (z=2.576)', '99.9% Confidence (z=3.291)'],
    placeholder: 'Enter "mean, stdDev, sampleSize" (e.g., 50, 10, 100)…',
    body: `
  const ZMAP = {
    '90% Confidence (z=1.645)': { pct: 90, z: 1.6448536269514722 },
    '95% Confidence (z=1.96)': { pct: 95, z: 1.959963984540054 },
    '99% Confidence (z=2.576)': { pct: 99, z: 2.5758293035489004 },
    '99.9% Confidence (z=3.291)': { pct: 99.9, z: 3.2905267314919255 }
  };
  function calculate(input, mode = '95% Confidence (z=1.96)') {
    const t = checkStr(input, 'Enter "mean, stdDev, sampleSize" (e.g., 50, 10, 100).');
    const [mean, sd, n] = parseNums(t, 3, 3, 'Enter 3 values: "mean, stdDev, sampleSize".');
    if (sd < 0 || !Number.isInteger(n) || n < 1) throw new Error('Standard deviation must be >= 0 and sample size an integer >= 1.');
    const conf = ZMAP[mode] || ZMAP['95% Confidence (z=1.96)'];
    const se = cz(sd / Math.sqrt(n));
    const moe = cz(conf.z * se);
    return { mode, confidencePct: conf.pct, zCritical: conf.z, mean, stdDev: sd, n, standardError: se, marginOfError: moe, lower: cz(mean - moe), upper: cz(mean + moe) };
  }
  function format(input, mode = '95% Confidence (z=1.96)') {
    const r = calculate(input, mode);
    return [
      'Confidence level : ' + r.confidencePct + '% (z* = ' + fmt(r.zCritical, 4) + ')',
      'Standard error   : ' + fmt(r.standardError, 6),
      'Margin of error  : ±' + fmt(r.marginOfError, 6),
      'Interval         : [' + fmt(r.lower, 6) + ', ' + fmt(r.upper, 6) + ']'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('confidence-interval calculates SE, MOE, and bounds accurately', () => {
  const r = calculate('50, 10, 100');
  assert.equal(r.standardError, 1);
  assert.ok(Math.abs(r.marginOfError - 1.9599639845) < 1e-6);
  assert.ok(Math.abs(r.lower - 48.040036) < 1e-5);
  assert.ok(Math.abs(r.upper - 51.959964) < 1e-5);

  const z = calculate('-0, 0, 25');
  assert.equal(Object.is(z.lower, 0), true);
  assert.match(format('50, 10, 100'), /Standard error\s+: 1/);
  assert.throws(() => calculate('50, 10, 0'), /integer >= 1/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 387: weighted-average
  {
    rank: 387, id: 'weighted-average', name: 'Weighted average calculator', icon: 'percent',
    maxInputBytes: 2048,
    description: 'Calculate weighted mean from value:weight pairs alongside unweighted average and total weight.',
    tags: 'weighted average mean grade portfolio score weights statistics math calculator',
    sample: '90:0.3\n85:0.4\n95:0.3',
    modes: ['Weighted Average'],
    placeholder: 'One pair per line as "value:weight" or "value, weight" (e.g., 90:0.3)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter value:weight pairs, one per line (e.g., 90:0.3).');
    const lines = t.split(/[\\n;]+/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 1 || lines.length > 200) throw new Error('Enter between 1 and 200 value:weight pairs.');
    let weightedSum = 0, totalWeight = 0, rawSum = 0;
    const pairs = lines.map(line => {
      const parts = line.split(/[:,\\s]+/).filter(Boolean);
      if (parts.length !== 2) throw new Error('Each entry must have "value:weight" or "value, weight" ("' + line + '").');
      const v = parseNumToken(parts[0]), w = parseNumToken(parts[1]);
      if (w < 0) throw new Error('Weights cannot be negative.');
      weightedSum += v * w;
      totalWeight += w;
      rawSum += v;
      return { value: v, weight: w };
    });
    if (totalWeight <= 0) throw new Error('Sum of weights must be greater than 0.');
    return {
      count: pairs.length, totalWeight: cz(totalWeight),
      weightedSum: cz(weightedSum), weightedAverage: cz(weightedSum / totalWeight),
      unweightedAverage: cz(rawSum / pairs.length)
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Entries          : ' + r.count,
      'Total weight     : ' + fmt(r.totalWeight, 6),
      'Weighted sum     : ' + fmt(r.weightedSum, 6),
      'Weighted average : ' + fmt(r.weightedAverage, 6),
      'Unweighted mean  : ' + fmt(r.unweightedAverage, 6)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('weighted-average computes weighted and unweighted means', () => {
  const r = calculate('90:0.3\n85:0.4\n95:0.3');
  assert.equal(r.totalWeight, 1);
  assert.equal(r.weightedAverage, 89.5);
  assert.equal(r.unweightedAverage, 90);

  const z = calculate('-0:1');
  assert.equal(Object.is(z.weightedAverage, 0), true);
  assert.match(format('90:0.3\n85:0.4\n95:0.3'), /Weighted average : 89\.5/);
  assert.throws(() => calculate('90:-1'), /cannot be negative/);
  assert.throws(() => calculate('90:0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /value:weight/);
  assert.throws(() => calculate('1:1\n'.repeat(MAX_INPUT_BYTES)), /byte limit/);
});
`
  },

  // 388: geometric-mean
  {
    rank: 388, id: 'geometric-mean', name: 'Geometric mean calculator', icon: 'percent',
    maxInputBytes: 2048,
    description: 'Compute overflow-safe geometric mean via log-average alongside arithmetic mean for positive series.',
    tags: 'geometric mean growth rate compound average statistics math calculator',
    sample: '4, 16, 64',
    modes: ['Geometric Mean'],
    placeholder: 'Enter positive numbers separated by commas or spaces (e.g., 4, 16, 64)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter positive numbers (e.g., 4, 16, 64).');
    const tokens = t.split(/[\\s,;]+/).filter(Boolean);
    if (tokens.length < 1 || tokens.length > 500) throw new Error('Enter between 1 and 500 positive numbers.');
    const vals = tokens.map(parseNumToken);
    let logSum = 0, sum = 0;
    for (const v of vals) {
      if (v <= 0) throw new Error('Geometric mean requires all values to be > 0.');
      logSum += Math.log(v);
      sum += v;
    }
    const geometricMean = cz(Math.exp(logSum / vals.length));
    const arithmeticMean = cz(sum / vals.length);
    return { count: vals.length, geometricMean, arithmeticMean, min: Math.min(...vals), max: Math.max(...vals) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Count (n)        : ' + r.count,
      'Geometric mean   : ' + fmt(r.geometricMean, 6),
      'Arithmetic mean  : ' + fmt(r.arithmeticMean, 6),
      'Min / Max        : ' + fmt(r.min, 6) + ' / ' + fmt(r.max, 6)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('geometric-mean computes exact log-sum geometric mean', () => {
  const r = calculate('4, 16, 64');
  assert.ok(Math.abs(r.geometricMean - 16) < 1e-12);
  assert.equal(r.arithmeticMean, 28);
  assert.match(format('4, 16, 64'), /Geometric mean\s+: 16/);
  assert.throws(() => calculate('4, 0, 16'), /all values to be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('2,'.repeat(MAX_INPUT_BYTES)), /byte limit/);
});
`
  },

  // 389: harmonic-mean
  {
    rank: 389, id: 'harmonic-mean', name: 'Harmonic mean calculator', icon: 'percent',
    maxInputBytes: 2048,
    description: 'Compute harmonic mean for rates and speeds alongside geometric and arithmetic means.',
    tags: 'harmonic mean average speed rates ratios f1 score statistics math calculator',
    sample: '40, 60',
    modes: ['Harmonic Mean'],
    placeholder: 'Enter positive numbers separated by commas or spaces (e.g., 40, 60)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter positive numbers (e.g., 40, 60).');
    const tokens = t.split(/[\\s,;]+/).filter(Boolean);
    if (tokens.length < 1 || tokens.length > 500) throw new Error('Enter between 1 and 500 positive numbers.');
    const vals = tokens.map(parseNumToken);
    let invSum = 0, sum = 0, logSum = 0;
    for (const v of vals) {
      if (v <= 0) throw new Error('Harmonic mean requires all values to be > 0.');
      invSum += 1 / v;
      sum += v;
      logSum += Math.log(v);
    }
    return {
      count: vals.length,
      harmonicMean: cz(vals.length / invSum),
      geometricMean: cz(Math.exp(logSum / vals.length)),
      arithmeticMean: cz(sum / vals.length)
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Count (n)        : ' + r.count,
      'Harmonic mean    : ' + fmt(r.harmonicMean, 6),
      'Geometric mean   : ' + fmt(r.geometricMean, 6),
      'Arithmetic mean  : ' + fmt(r.arithmeticMean, 6)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('harmonic-mean computes exact HM <= GM <= AM', () => {
  const r = calculate('40, 60');
  assert.ok(Math.abs(r.harmonicMean - 48) < 1e-12);
  assert.equal(r.arithmeticMean, 50);
  assert.ok(r.harmonicMean <= r.geometricMean && r.geometricMean <= r.arithmeticMean);
  assert.match(format('40, 60'), /Harmonic mean\s+: 48/);
  assert.throws(() => calculate('40, 0'), /all values to be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('2,'.repeat(MAX_INPUT_BYTES)), /byte limit/);
});
`
  },

  // 390: standard-error
  {
    rank: 390, id: 'standard-error', name: 'Standard error (SEM) calculator', icon: 'percent',
    maxInputBytes: 2048,
    description: 'Calculate standard error of the mean (SEM), sample standard deviation, and 95% margin of error.',
    tags: 'standard error sem mean sample deviation statistics margin of error calculator',
    sample: '12, 15, 14, 10, 18, 16',
    modes: ['From Data Series (x1, x2, ...)', 'From Summary (stdDev, n)'],
    placeholder: 'Enter data values (e.g., 12, 15, 14, 10, 18, 16) or "stdDev, n"…',
    body: `
  function calculate(input, mode = 'From Data Series (x1, x2, ...)') {
    const t = checkStr(input, 'Enter data values (e.g., 12, 15, 14, 10, 18, 16) or "stdDev, n".');
    if (mode === 'From Summary (stdDev, n)') {
      const [sd, n] = parseNums(t, 2, 2, 'Enter 2 values: "stdDev, n".');
      if (sd < 0 || !Number.isInteger(n) || n < 1) throw new Error('Standard deviation must be >= 0 and n an integer >= 1.');
      const sem = cz(sd / Math.sqrt(n));
      return { mode, n, mean: null, sampleStdDev: sd, standardError: sem, moe95: cz(1.959963984540054 * sem) };
    }
    const tokens = t.split(/[\\s,;]+/).filter(Boolean);
    if (tokens.length < 2 || tokens.length > 500) throw new Error('Enter between 2 and 500 numbers.');
    const vals = tokens.map(parseNumToken);
    const n = vals.length;
    const mean = vals.reduce((a, b) => a + b, 0) / n;
    const sumSq = vals.reduce((a, x) => a + (x - mean) * (x - mean), 0);
    const sampleStdDev = cz(Math.sqrt(sumSq / (n - 1)));
    const sem = cz(sampleStdDev / Math.sqrt(n));
    return { mode, n, mean: cz(mean), sampleStdDev, standardError: sem, moe95: cz(1.959963984540054 * sem) };
  }
  function format(input, mode = 'From Data Series (x1, x2, ...)') {
    const r = calculate(input, mode);
    const lines = ['Sample size (n)  : ' + r.n];
    if (r.mean !== null) lines.push('Sample mean      : ' + fmt(r.mean, 6));
    lines.push(
      'Sample std dev   : ' + fmt(r.sampleStdDev, 6),
      'Standard error   : ' + fmt(r.standardError, 6),
      '95% MOE (1.96×SE): ±' + fmt(r.moe95, 6)
    );
    return lines.join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('standard-error calculates SEM from raw data and summary stats', () => {
  const r = calculate('10, 12, 14, 16');
  assert.equal(r.mean, 13);
  assert.ok(Math.abs(r.sampleStdDev - Math.sqrt(20 / 3)) < 1e-12);
  assert.ok(Math.abs(r.standardError - Math.sqrt(20 / 3) / 2) < 1e-12);

  const sum = calculate('12, 16', 'From Summary (stdDev, n)');
  assert.equal(sum.standardError, 3);

  const z = calculate('5, 5, 5');
  assert.equal(Object.is(z.standardError, 0), true);
  assert.match(format('12, 15, 14, 10, 18, 16'), /Standard error/);
  assert.throws(() => calculate('42'), /between 2 and 500/);
  assert.throws(() => calculate('<b>sample</b>'), /between 2 and 500|Invalid number/);
  assert.throws(() => calculate('1,'.repeat(MAX_INPUT_BYTES)), /byte limit/);
});
`
  },

  /* ==========================================================================
   * GROUP 3: PHYSICS, ELECTRONICS & ENGINEERING (Ranks 391–410)
   * ======================================================================== */

  // 391: kinetic-energy
  {
    rank: 391, id: 'kinetic-energy', name: 'Kinetic energy calculator', icon: 'percent',
    description: 'Solve kinetic energy (KE = ½mv²), velocity, or mass in SI units with momentum readout.',
    tags: 'kinetic energy ke mass velocity joules physics mechanics calculator',
    sample: '10, 5',
    modes: ['Solve KE (mass kg, velocity m/s)', 'Solve Velocity (KE J, mass kg)', 'Solve Mass (KE J, velocity m/s)'],
    placeholder: 'Enter "mass_kg, velocity_m_s" (e.g., 10, 5)…',
    body: `
  function calculate(input, mode = 'Solve KE (mass kg, velocity m/s)') {
    const t = checkStr(input, 'Enter "mass_kg, velocity_m_s" (e.g., 10, 5).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 values for the selected kinetic energy mode.');
    let mass, velocity, ke;
    if (mode === 'Solve Velocity (KE J, mass kg)') {
      if (a < 0 || b <= 0) throw new Error('KE must be >= 0 and mass > 0.');
      ke = a; mass = b; velocity = cz(Math.sqrt((2 * ke) / mass));
    } else if (mode === 'Solve Mass (KE J, velocity m/s)') {
      if (a < 0 || b === 0) throw new Error('KE must be >= 0 and velocity must be non-zero.');
      ke = a; velocity = Math.abs(b); mass = cz((2 * ke) / (velocity * velocity));
    } else {
      if (a < 0) throw new Error('Mass cannot be negative.');
      mass = a; velocity = b; ke = cz(0.5 * mass * velocity * velocity);
    }
    return { mode, mass, velocity, ke, keKj: cz(ke / 1000), momentum: cz(mass * velocity) };
  }
  function format(input, mode = 'Solve KE (mass kg, velocity m/s)') {
    const r = calculate(input, mode);
    return [
      'Mass (m)         : ' + fmt(r.mass, 6) + ' kg',
      'Velocity (v)     : ' + fmt(r.velocity, 6) + ' m/s',
      'Kinetic energy   : ' + fmt(r.ke, 6) + ' J (' + fmt(r.keKj, 6) + ' kJ)',
      'Momentum (p=mv)  : ' + fmt(r.momentum, 6) + ' kg·m/s'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('kinetic-energy solves KE, velocity, and mass accurately', () => {
  const r = calculate('10, 5');
  assert.equal(r.ke, 125);
  assert.equal(r.momentum, 50);

  const v = calculate('125, 10', 'Solve Velocity (KE J, mass kg)');
  assert.equal(v.velocity, 5);

  const m = calculate('125, 5', 'Solve Mass (KE J, velocity m/s)');
  assert.equal(m.mass, 10);
  assert.equal(Object.is(calculate('10, -0').ke, 0), true);
  assert.match(format('10, 5'), /Kinetic energy\s+: 125 J/);
  assert.throws(() => calculate('-1, 5'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 392: potential-energy
  {
    rank: 392, id: 'potential-energy', name: 'Potential energy calculator', icon: 'percent',
    description: 'Solve gravitational potential energy (PE = mgh), height, or mass with configurable gravity g.',
    tags: 'potential energy gravitational mgh gravity joules physics mechanics calculator',
    sample: '10, 5',
    modes: ['Solve PE (mass kg, height m, g?)', 'Solve Height (PE J, mass kg, g?)', 'Solve Mass (PE J, height m, g?)'],
    placeholder: 'Enter "mass_kg, height_m" (optional 3rd: g m/s², default 9.80665)…',
    body: `
  function calculate(input, mode = 'Solve PE (mass kg, height m, g?)') {
    const t = checkStr(input, 'Enter "mass_kg, height_m" (optional 3rd: g), e.g., 10, 5.');
    const [a, b, g = 9.80665] = parseNums(t, 2, 3, 'Enter 2 or 3 values (optional 3rd: gravity g in m/s²).');
    if (g <= 0) throw new Error('Gravity g must be greater than 0.');
    let mass, height, pe;
    if (mode === 'Solve Height (PE J, mass kg, g?)') {
      if (b <= 0) throw new Error('Mass must be greater than 0.');
      pe = a; mass = b; height = cz(pe / (mass * g));
    } else if (mode === 'Solve Mass (PE J, height m, g?)') {
      if (b === 0) throw new Error('Height cannot be 0.');
      pe = a; height = b; mass = cz(pe / (height * g));
      if (mass < 0) throw new Error('Computed mass cannot be negative (check PE/height signs).');
    } else {
      if (a < 0) throw new Error('Mass cannot be negative.');
      mass = a; height = b; pe = cz(mass * g * height);
    }
    return { mode, mass, height, g, pe, peKj: cz(pe / 1000) };
  }
  function format(input, mode = 'Solve PE (mass kg, height m, g?)') {
    const r = calculate(input, mode);
    return [
      'Mass (m)         : ' + fmt(r.mass, 6) + ' kg',
      'Height (h)       : ' + fmt(r.height, 6) + ' m',
      'Gravity (g)      : ' + fmt(r.g, 5) + ' m/s²',
      'Potential energy : ' + fmt(r.pe, 6) + ' J (' + fmt(r.peKj, 6) + ' kJ)'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('potential-energy computes PE, height, and mass with default/custom g', () => {
  const r = calculate('10, 5, 9.8');
  assert.equal(r.pe, 490);

  const h = calculate('490, 10, 9.8', 'Solve Height (PE J, mass kg, g?)');
  assert.equal(h.height, 5);

  const m = calculate('490, 5, 9.8', 'Solve Mass (PE J, height m, g?)');
  assert.equal(m.mass, 10);
  assert.equal(Object.is(calculate('10, -0').pe, 0), true);
  assert.match(format('10, 5'), /Potential energy/);
  assert.throws(() => calculate('-5, 10'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /2 or 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 393: free-fall-calc
  {
    rank: 393, id: 'free-fall-calc', name: 'Free-fall calculator', icon: 'percent',
    description: 'Compute free-fall time, drop height, and impact speed in m/s and km/h (vacuum gravity model).',
    tags: 'free fall gravity drop height impact velocity kinematics physics calculator',
    sample: '45',
    modes: ['From Height (m)', 'From Fall Time (s)', 'From Impact Velocity (m/s)'],
    placeholder: 'Enter height (m), time (s), or velocity (m/s), optional 2nd: g…',
    body: `
  function calculate(input, mode = 'From Height (m)') {
    const t = checkStr(input, 'Enter height in meters (e.g., 45) or time/velocity with optional g.');
    const [val, g = 9.80665] = parseNums(t, 1, 2, 'Enter 1 or 2 values: "measurement" (optional gravity g in m/s²).');
    if (val < 0 || g <= 0) throw new Error('Measurement must be >= 0 and gravity g > 0.');
    let height, time, velocity;
    if (mode === 'From Fall Time (s)') {
      time = val; velocity = cz(g * time); height = cz(0.5 * g * time * time);
    } else if (mode === 'From Impact Velocity (m/s)') {
      velocity = val; time = cz(velocity / g); height = cz((velocity * velocity) / (2 * g));
    } else {
      height = val; time = cz(Math.sqrt((2 * height) / g)); velocity = cz(g * time);
    }
    return { mode, height, time, velocity, velocityKmh: cz(velocity * 3.6), g };
  }
  function format(input, mode = 'From Height (m)') {
    const r = calculate(input, mode);
    return [
      'Drop height (h)  : ' + fmt(r.height, 6) + ' m',
      'Fall time (t)    : ' + fmt(r.time, 6) + ' s',
      'Impact speed (v) : ' + fmt(r.velocity, 6) + ' m/s (' + fmt(r.velocityKmh, 4) + ' km/h)',
      'Gravity (g)      : ' + fmt(r.g, 5) + ' m/s²'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('free-fall-calc computes height, time, and impact velocity', () => {
  const r = calculate('45, 10');
  assert.equal(r.time, 3);
  assert.equal(r.velocity, 30);

  const byT = calculate('3, 10', 'From Fall Time (s)');
  assert.equal(byT.height, 45);

  const byV = calculate('30, 10', 'From Impact Velocity (m/s)');
  assert.equal(byV.height, 45);
  assert.equal(Object.is(calculate('-0').time, 0), true);
  assert.match(format('45'), /Impact speed/);
  assert.throws(() => calculate('-5'), /must be >= 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 394: projectile-motion
  {
    rank: 394, id: 'projectile-motion', name: 'Projectile motion calculator', icon: 'percent',
    description: 'Compute projectile range, maximum height, time of flight, and impact speed from speed and angle.',
    tags: 'projectile motion trajectory range max height flight time kinematics physics calculator',
    sample: '20, 45',
    modes: ['Projectile Trajectory'],
    placeholder: 'Enter "speed_m_s, angle_deg" (optional: initialHeight_m, g)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "speed_m_s, angle_deg" (optional: initialHeight_m, g), e.g., 20, 45.');
    const [v0, angleDeg, h0 = 0, g = 9.80665] = parseNums(t, 2, 4, 'Enter 2 to 4 values: "speed, angleDeg, initialHeight, g".');
    if (v0 < 0 || h0 < 0 || g <= 0 || angleDeg < -90 || angleDeg > 90) {
      throw new Error('Speed/height must be >= 0, g > 0, and launch angle in [-90°, 90°].');
    }
    const rad = (angleDeg * Math.PI) / 180;
    const vx = Math.abs(Math.cos(rad)) < 1e-12 ? 0 : cz(v0 * Math.cos(rad));
    const vy = Math.abs(Math.sin(rad)) < 1e-12 ? 0 : cz(v0 * Math.sin(rad));
    const disc = vy * vy + 2 * g * h0;
    const flightTime = cz((vy + Math.sqrt(Math.max(0, disc))) / g);
    const maxHeight = cz(h0 + (vy > 0 ? (vy * vy) / (2 * g) : 0));
    const range = cz(vx * flightTime);
    const impactVy = vy - g * flightTime;
    const impactSpeed = cz(Math.hypot(vx, impactVy));
    return { v0, angleDeg, h0, g, vx, vy, flightTime, maxHeight, range, impactSpeed };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Initial velocity : vx = ' + fmt(r.vx, 4) + ' m/s, vy = ' + fmt(r.vy, 4) + ' m/s',
      'Time of flight   : ' + fmt(r.flightTime, 6) + ' s',
      'Max height       : ' + fmt(r.maxHeight, 6) + ' m',
      'Horizontal range : ' + fmt(r.range, 6) + ' m',
      'Impact speed     : ' + fmt(r.impactSpeed, 6) + ' m/s'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('projectile-motion solves range, apex, and flight time accurately', () => {
  const r = calculate('20, 45, 0, 10');
  assert.ok(Math.abs(r.range - 40) < 1e-9);
  assert.ok(Math.abs(r.maxHeight - 10) < 1e-9);
  assert.ok(Math.abs(r.flightTime - Math.sqrt(8)) < 1e-9);
  assert.ok(Math.abs(r.impactSpeed - 20) < 1e-9);

  const vert = calculate('10, 90, 0, 10');
  assert.equal(Object.is(vert.range, 0), true);
  assert.equal(vert.maxHeight, 5);
  assert.match(format('20, 45'), /Horizontal range/);
  assert.throws(() => calculate('20, 120'), /launch angle/);
  assert.throws(() => calculate('<b>sample</b>'), /2 to 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 395: force-mass-accel
  {
    rank: 395, id: 'force-mass-accel', name: 'Force, mass & acceleration (F = ma)', icon: 'percent',
    description: 'Solve Newton’s Second Law (F = ma) for force in Newtons, acceleration in m/s², or mass in kg.',
    tags: 'force mass acceleration newton f=ma dynamics physics mechanics calculator',
    sample: '12, 3.5',
    modes: ['Solve Force (mass kg, accel m/s²)', 'Solve Accel (force N, mass kg)', 'Solve Mass (force N, accel m/s²)'],
    placeholder: 'Enter "mass_kg, accel_m_s2" (e.g., 12, 3.5)…',
    body: `
  function calculate(input, mode = 'Solve Force (mass kg, accel m/s²)') {
    const t = checkStr(input, 'Enter "mass_kg, accel_m_s2" (e.g., 12, 3.5).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 values for the selected F = ma mode.');
    let force, mass, accel;
    if (mode === 'Solve Accel (force N, mass kg)') {
      if (b <= 0) throw new Error('Mass must be greater than 0.');
      force = a; mass = b; accel = cz(force / mass);
    } else if (mode === 'Solve Mass (force N, accel m/s²)') {
      if (b === 0) throw new Error('Acceleration cannot be 0.');
      force = a; accel = b; mass = cz(force / accel);
      if (mass < 0) throw new Error('Computed mass cannot be negative (force and acceleration must share sign).');
    } else {
      if (a < 0) throw new Error('Mass cannot be negative.');
      mass = a; accel = b; force = cz(mass * accel);
    }
    return { mode, force, forceLbf: cz(force / 4.4482216152605), mass, accel, gForce: cz(accel / 9.80665) };
  }
  function format(input, mode = 'Solve Force (mass kg, accel m/s²)') {
    const r = calculate(input, mode);
    return [
      'Force (F)        : ' + fmt(r.force, 6) + ' N (' + fmt(r.forceLbf, 4) + ' lbf)',
      'Mass (m)         : ' + fmt(r.mass, 6) + ' kg',
      'Acceleration (a) : ' + fmt(r.accel, 6) + ' m/s² (' + fmt(r.gForce, 4) + ' g)'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('force-mass-accel solves F = ma across all three modes', () => {
  assert.equal(calculate('12, 3.5').force, 42);
  assert.equal(calculate('42, 12', 'Solve Accel (force N, mass kg)').accel, 3.5);
  assert.equal(calculate('42, 3.5', 'Solve Mass (force N, accel m/s²)').mass, 12);
  assert.equal(Object.is(calculate('10, -0').force, 0), true);
  assert.match(format('12, 3.5'), /Force \(F\)\s+: 42 N/);
  assert.throws(() => calculate('-2, 5'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 396: momentum-calc
  {
    rank: 396, id: 'momentum-calc', name: 'Momentum & impulse calculator', icon: 'percent',
    description: 'Compute linear momentum (p = mv), velocity from momentum, or impulse (J = FΔt).',
    tags: 'momentum impulse p=mv force duration collision physics mechanics calculator',
    sample: '5, 12',
    modes: ['Momentum (mass kg, velocity m/s)', 'Velocity (momentum, mass kg)', 'Impulse (force N, duration s)'],
    placeholder: 'Enter "mass_kg, velocity_m_s" (e.g., 5, 12)…',
    body: `
  function calculate(input, mode = 'Momentum (mass kg, velocity m/s)') {
    const t = checkStr(input, 'Enter "mass_kg, velocity_m_s" (e.g., 5, 12).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 values for the selected momentum/impulse mode.');
    if (mode === 'Impulse (force N, duration s)') {
      if (b < 0) throw new Error('Duration cannot be negative.');
      const impulse = cz(a * b);
      return { mode, force: a, duration: b, impulse };
    }
    let mass, velocity, momentum;
    if (mode === 'Velocity (momentum, mass kg)') {
      if (b <= 0) throw new Error('Mass must be greater than 0.');
      momentum = a; mass = b; velocity = cz(momentum / mass);
    } else {
      if (a < 0) throw new Error('Mass cannot be negative.');
      mass = a; velocity = b; momentum = cz(mass * velocity);
    }
    return { mode, mass, velocity, momentum, ke: cz(0.5 * mass * velocity * velocity) };
  }
  function format(input, mode = 'Momentum (mass kg, velocity m/s)') {
    const r = calculate(input, mode);
    if (mode === 'Impulse (force N, duration s)') {
      return [
        'Force (F)        : ' + fmt(r.force, 6) + ' N',
        'Duration (Δt)    : ' + fmt(r.duration, 6) + ' s',
        'Impulse (J=FΔt)  : ' + fmt(r.impulse, 6) + ' N·s (kg·m/s)'
      ].join('\\n');
    }
    return [
      'Mass (m)         : ' + fmt(r.mass, 6) + ' kg',
      'Velocity (v)     : ' + fmt(r.velocity, 6) + ' m/s',
      'Momentum (p)     : ' + fmt(r.momentum, 6) + ' kg·m/s',
      'Kinetic energy   : ' + fmt(r.ke, 6) + ' J'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('momentum-calc solves momentum, velocity, and impulse', () => {
  const r = calculate('5, 12');
  assert.equal(r.momentum, 60);
  assert.equal(r.ke, 360);

  assert.equal(calculate('60, 5', 'Velocity (momentum, mass kg)').velocity, 12);
  assert.equal(calculate('150, 0.4', 'Impulse (force N, duration s)').impulse, 60);
  assert.equal(Object.is(calculate('5, -0').momentum, 0), true);
  assert.match(format('5, 12'), /Momentum \(p\)\s+: 60/);
  assert.throws(() => calculate('-5, 10'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 397: work-power-calc
  {
    rank: 397, id: 'work-power-calc', name: 'Work & power calculator', icon: 'percent',
    description: 'Compute mechanical work (W = Fd cos θ) in Joules and power (P = W/t) in Watts and horsepower.',
    tags: 'work power joules watts horsepower force distance angle physics mechanics calculator',
    sample: '100, 15, 5',
    modes: ['Work & Power'],
    placeholder: 'Enter "force_N, distance_m, time_s" (optional 4th: angle_deg)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "force_N, distance_m, time_s" (optional 4th: angle_deg), e.g., 100, 15, 5.');
    const [force, distance, time, angleDeg = 0] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "force_N, distance_m, time_s" (optional angle_deg).');
    if (time <= 0) throw new Error('Time must be greater than 0.');
    const cosA = Math.abs(Math.cos((angleDeg * Math.PI) / 180)) < 1e-12 ? 0 : Math.cos((angleDeg * Math.PI) / 180);
    const work = cz(force * distance * cosA);
    const power = cz(work / time);
    return { force, distance, time, angleDeg, work, power, horsepower: cz(power / 745.6998715822702) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Work (W=Fd cos θ): ' + fmt(r.work, 6) + ' J (' + fmt(r.work / 1000, 6) + ' kJ)',
      'Power (P=W/t)    : ' + fmt(r.power, 6) + ' W (' + fmt(r.power / 1000, 6) + ' kW)',
      'Horsepower       : ' + fmt(r.horsepower, 6) + ' hp'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('work-power-calc computes work, power, and angled force components', () => {
  const r = calculate('100, 15, 5');
  assert.equal(r.work, 1500);
  assert.equal(r.power, 300);

  const perp = calculate('100, 15, 5, 90');
  assert.equal(Object.is(perp.work, 0), true);

  const ang = calculate('100, 10, 5, 60');
  assert.ok(Math.abs(ang.work - 500) < 1e-9);
  assert.match(format('100, 15, 5'), /Power \(P=W\/t\)\s+: 300 W/);
  assert.throws(() => calculate('100, 15, 0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 398: density-mass-vol
  {
    rank: 398, id: 'density-mass-vol', name: 'Density, mass & volume calculator', icon: 'percent',
    description: 'Solve ρ = m/V for density (kg/m³ & g/cm³), mass, or volume with specific gravity.',
    tags: 'density mass volume rho specific gravity materials chemistry physics calculator',
    sample: '7850, 1',
    modes: ['Solve Density (mass kg, vol m³)', 'Solve Mass (density kg/m³, vol m³)', 'Solve Volume (mass kg, density kg/m³)'],
    placeholder: 'Enter "mass_kg, volume_m3" (e.g., 7850, 1)…',
    body: `
  function calculate(input, mode = 'Solve Density (mass kg, vol m³)') {
    const t = checkStr(input, 'Enter "mass_kg, volume_m3" (e.g., 7850, 1).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 positive values for the selected ρ = m/V mode.');
    let density, mass, volume;
    if (mode === 'Solve Mass (density kg/m³, vol m³)') {
      if (a < 0 || b < 0) throw new Error('Density and volume must be >= 0.');
      density = a; volume = b; mass = cz(density * volume);
    } else if (mode === 'Solve Volume (mass kg, density kg/m³)') {
      if (a < 0 || b <= 0) throw new Error('Mass must be >= 0 and density > 0.');
      mass = a; density = b; volume = cz(mass / density);
    } else {
      if (a < 0 || b <= 0) throw new Error('Mass must be >= 0 and volume > 0.');
      mass = a; volume = b; density = cz(mass / volume);
    }
    return { mode, density, densityGCm3: cz(density / 1000), specificGravity: cz(density / 1000), mass, volume, volumeLiters: cz(volume * 1000) };
  }
  function format(input, mode = 'Solve Density (mass kg, vol m³)') {
    const r = calculate(input, mode);
    return [
      'Density (ρ)      : ' + fmt(r.density, 6) + ' kg/m³ (' + fmt(r.densityGCm3, 6) + ' g/cm³)',
      'Specific gravity : ' + fmt(r.specificGravity, 6) + ' (vs water)',
      'Mass (m)         : ' + fmt(r.mass, 6) + ' kg',
      'Volume (V)       : ' + fmt(r.volume, 6) + ' m³ (' + fmt(r.volumeLiters, 4) + ' L)'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('density-mass-vol solves density, mass, and volume accurately', () => {
  const r = calculate('7850, 1');
  assert.equal(r.density, 7850);
  assert.equal(r.densityGCm3, 7.85);

  assert.equal(calculate('1000, 2.5', 'Solve Mass (density kg/m³, vol m³)').mass, 2500);
  assert.equal(calculate('2500, 1000', 'Solve Volume (mass kg, density kg/m³)').volume, 2.5);
  assert.equal(Object.is(calculate('-0, 1').density, 0), true);
  assert.match(format('7850, 1'), /7\.85 g\/cm³/);
  assert.throws(() => calculate('100, 0'), /volume > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 399: ideal-gas-law
  {
    rank: 399, id: 'ideal-gas-law', name: 'Ideal gas law (PV = nRT) calculator', icon: 'percent',
    description: 'Solve PV = nRT for pressure (kPa/atm), volume (L), moles (mol), or temperature (K/°C).',
    tags: 'ideal gas law pv=nrt pressure volume moles kelvin chemistry thermodynamics calculator',
    sample: '1, 273.15, 22.414',
    modes: ['Solve P in kPa (n mol, T K, V L)', 'Solve V in L (n mol, T K, P kPa)', 'Solve n in mol (P kPa, V L, T K)', 'Solve T in K (P kPa, V L, n mol)'],
    placeholder: 'Enter 3 values matching selected mode (e.g., 1, 273.15, 22.414)…',
    body: `
  const R = 8.314462618;
  function calculate(input, mode = 'Solve P in kPa (n mol, T K, V L)') {
    const t = checkStr(input, 'Enter 3 positive values for the selected PV = nRT mode (e.g., 1, 273.15, 22.414).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 positive numbers for PV = nRT.');
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('All three PV = nRT inputs must be strictly greater than 0.');
    let P, V, n, T;
    if (mode === 'Solve V in L (n mol, T K, P kPa)') {
      n = a; T = b; P = c; V = cz((n * R * T) / P);
    } else if (mode === 'Solve n in mol (P kPa, V L, T K)') {
      P = a; V = b; T = c; n = cz((P * V) / (R * T));
    } else if (mode === 'Solve T in K (P kPa, V L, n mol)') {
      P = a; V = b; n = c; T = cz((P * V) / (n * R));
    } else {
      n = a; T = b; V = c; P = cz((n * R * T) / V);
    }
    return { mode, pressureKpa: P, pressureAtm: cz(P / 101.325), volumeL: V, moles: n, tempK: T, tempC: cz(T - 273.15) };
  }
  function format(input, mode = 'Solve P in kPa (n mol, T K, V L)') {
    const r = calculate(input, mode);
    return [
      'Pressure (P)     : ' + fmt(r.pressureKpa, 6) + ' kPa (' + fmt(r.pressureAtm, 6) + ' atm)',
      'Volume (V)       : ' + fmt(r.volumeL, 6) + ' L',
      'Amount (n)       : ' + fmt(r.moles, 6) + ' mol',
      'Temperature (T)  : ' + fmt(r.tempK, 4) + ' K (' + fmt(r.tempC, 4) + ' °C)'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('ideal-gas-law matches STP molar volume and solves all 4 variables', () => {
  const stp = calculate('1, 273.15, 22.41396954');
  assert.ok(Math.abs(stp.pressureKpa - 101.325) < 1e-3);
  assert.ok(Math.abs(stp.pressureAtm - 1) < 1e-5);

  const vol = calculate('1, 273.15, 101.325', 'Solve V in L (n mol, T K, P kPa)');
  assert.ok(Math.abs(vol.volumeL - 22.41396954) < 1e-3);

  const mol = calculate('101.325, 22.41396954, 273.15', 'Solve n in mol (P kPa, V L, T K)');
  assert.ok(Math.abs(mol.moles - 1) < 1e-5);

  const temp = calculate('101.325, 22.41396954, 1', 'Solve T in K (P kPa, V L, n mol)');
  assert.ok(Math.abs(temp.tempK - 273.15) < 1e-3);
  assert.match(format('1, 273.15, 22.414'), /Pressure \(P\)/);
  assert.throws(() => calculate('1, 0, 22.4'), /strictly greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 400: wavelength-freq
  {
    rank: 400, id: 'wavelength-freq', name: 'Wavelength & frequency calculator', icon: 'percent',
    description: 'Convert between wave frequency (Hz) and wavelength (m) for light (c), sound, or custom wave speed.',
    tags: 'wavelength frequency speed of light photon energy rf radio sound wave physics calculator',
    sample: '100000000',
    modes: ['Light/RF: Freq (Hz) → Wavelength', 'Light/RF: Wavelength (m) → Freq', 'Sound (343 m/s): Freq (Hz) → Wavelength'],
    placeholder: 'Enter frequency (Hz) or wavelength (m), optional 2nd: custom wave speed (m/s)…',
    body: `
  const C = 299792458;
  const H_EV_S = 4.135667696e-15;
  function calculate(input, mode = 'Light/RF: Freq (Hz) → Wavelength') {
    const t = checkStr(input, 'Enter frequency in Hz or wavelength in meters (e.g., 100000000).');
    const nums = parseNums(t, 1, 2, 'Enter 1 or 2 positive values: "value" (optional waveSpeed m/s).');
    const val = nums[0];
    const isSound = mode.startsWith('Sound');
    const speed = nums.length === 2 ? nums[1] : (isSound ? 343 : C);
    if (val <= 0 || speed <= 0) throw new Error('Input value and wave speed must be greater than 0.');
    let freqHz, wavelengthM;
    if (mode.includes('Wavelength (m) → Freq')) {
      wavelengthM = val; freqHz = cz(speed / wavelengthM);
    } else {
      freqHz = val; wavelengthM = cz(speed / freqHz);
    }
    const periodS = cz(1 / freqHz);
    const photonEv = !isSound && speed === C ? cz(H_EV_S * freqHz) : null;
    return { mode, speed, freqHz, freqMhz: cz(freqHz / 1e6), wavelengthM, wavelengthNm: cz(wavelengthM * 1e9), periodS, photonEv };
  }
  function format(input, mode = 'Light/RF: Freq (Hz) → Wavelength') {
    const r = calculate(input, mode);
    const lines = [
      'Wave speed (v)   : ' + fmt(r.speed, 4) + ' m/s',
      'Frequency (f)    : ' + fmt(r.freqHz, 6) + ' Hz (' + fmt(r.freqMhz, 6) + ' MHz)',
      'Wavelength (λ)   : ' + fmt(r.wavelengthM, 6) + ' m (' + fmt(r.wavelengthNm, 4) + ' nm)',
      'Period (T = 1/f) : ' + fmt(r.periodS, 6) + ' s'
    ];
    if (r.photonEv !== null) lines.push('Photon energy    : ' + fmt(r.photonEv, 6) + ' eV');
    return lines.join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('wavelength-freq converts light and sound waves accurately', () => {
  const fm = calculate('100000000');
  assert.ok(Math.abs(fm.wavelengthM - 2.99792458) < 1e-8);

  const rev = calculate('2.99792458', 'Light/RF: Wavelength (m) → Freq');
  assert.ok(Math.abs(rev.freqHz - 1e8) < 1e-3);

  const snd = calculate('343', 'Sound (343 m/s): Freq (Hz) → Wavelength');
  assert.equal(snd.wavelengthM, 1);
  assert.match(format('100000000'), /Wavelength \(λ\)/);
  assert.throws(() => calculate('0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 401: snells-law
  {
    rank: 401, id: 'snells-law', name: 'Snell’s law refraction calculator', icon: 'percent',
    description: 'Compute refraction angle (n1 sin θ1 = n2 sin θ2), Total Internal Reflection, critical and Brewster angles.',
    tags: 'snells law refraction optics refractive index critical angle tir brewster physics calculator',
    sample: '1.0, 1.5, 30',
    modes: ['Refraction Angle'],
    placeholder: 'Enter "n1, n2, incidentAngleDeg" (e.g., 1.0, 1.5, 30)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "n1, n2, incidentAngleDeg" (e.g., 1.0, 1.5, 30).');
    const [n1, n2, theta1] = parseNums(t, 3, 3, 'Enter 3 values: "n1, n2, incidentAngleDeg".');
    if (n1 < 1 || n2 < 1) throw new Error('Refractive indices n1 and n2 must be >= 1.');
    if (theta1 < 0 || theta1 >= 90) throw new Error('Incident angle must be in [0°, 90°).');
    const sin2 = (n1 / n2) * Math.sin((theta1 * Math.PI) / 180);
    const tir = sin2 > 1;
    const theta2 = tir ? null : cz((Math.asin(Math.min(1, sin2)) * 180) / Math.PI);
    const criticalAngle = n1 > n2 ? cz((Math.asin(n2 / n1) * 180) / Math.PI) : null;
    const brewsterAngle = cz((Math.atan(n2 / n1) * 180) / Math.PI);
    return { n1, n2, theta1, sin2: cz(sin2), totalInternalReflection: tir, theta2, criticalAngle, brewsterAngle };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Media indices    : n1 = ' + fmt(r.n1, 4) + ' → n2 = ' + fmt(r.n2, 4),
      'Incident angle   : ' + fmt(r.theta1, 4) + '°',
      'Refracted angle  : ' + (r.totalInternalReflection ? 'Total Internal Reflection (sin θ2 = ' + fmt(r.sin2, 4) + ' > 1)' : fmt(r.theta2, 6) + '°'),
      'Critical angle   : ' + (r.criticalAngle === null ? 'None (n1 <= n2)' : fmt(r.criticalAngle, 4) + '°'),
      'Brewster angle   : ' + fmt(r.brewsterAngle, 4) + '°'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('snells-law computes refraction, TIR, critical angle, and Brewster angle', () => {
  const r = calculate('1.0, 1.5, 30');
  assert.equal(r.totalInternalReflection, false);
  assert.ok(Math.abs(r.theta2 - (Math.asin(1 / 3) * 180) / Math.PI) < 1e-6);

  const tir = calculate('1.5, 1.0, 60');
  assert.equal(tir.totalInternalReflection, true);
  assert.ok(Math.abs(tir.criticalAngle - (Math.asin(2 / 3) * 180) / Math.PI) < 1e-6);
  assert.equal(Object.is(calculate('1.0, 1.5, -0').theta2, 0), true);
  assert.match(format('1.0, 1.5, 30'), /Refracted angle/);
  assert.throws(() => calculate('0.5, 1.5, 30'), /must be >= 1/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 402: thin-lens-eq
  {
    rank: 402, id: 'thin-lens-eq', name: 'Thin lens equation calculator', icon: 'percent',
    description: 'Solve 1/f = 1/do + 1/di for image distance, focal length, or object distance with magnification.',
    tags: 'thin lens equation focal length magnification optics image distance physics calculator',
    sample: '10, 30',
    modes: ['Solve Image Distance di (f, do)', 'Solve Focal Length f (do, di)', 'Solve Object Distance do (f, di)'],
    placeholder: 'Enter "focalLength, objectDist" (consistent units, e.g., 10, 30)…',
    body: `
  function calculate(input, mode = 'Solve Image Distance di (f, do)') {
    const t = checkStr(input, 'Enter "focalLength, objectDist" (e.g., 10, 30).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 non-zero values for the thin lens equation.');
    if (a === 0 || b === 0) throw new Error('Distances and focal length cannot be 0.');
    let f, dObj, dImg;
    if (mode === 'Solve Focal Length f (do, di)') {
      dObj = a; dImg = b;
      const invF = 1 / dObj + 1 / dImg;
      if (Math.abs(invF) < 1e-12) throw new Error('Focal length is infinite (parallel rays).');
      f = cz(1 / invF);
    } else if (mode === 'Solve Object Distance do (f, di)') {
      f = a; dImg = b;
      const invDo = 1 / f - 1 / dImg;
      if (Math.abs(invDo) < 1e-12) throw new Error('Object distance is infinite.');
      dObj = cz(1 / invDo);
    } else {
      f = a; dObj = b;
      const invDi = 1 / f - 1 / dObj;
      if (Math.abs(invDi) < 1e-12) throw new Error('Image forms at infinity (object at focal point).');
      dImg = cz(1 / invDi);
    }
    const magnification = cz(-dImg / dObj);
    const nature = dImg > 0 ? 'Real' : 'Virtual';
    const orientation = magnification < 0 ? 'Inverted' : 'Upright';
    return { mode, focalLength: f, objectDistance: dObj, imageDistance: dImg, magnification, nature, orientation };
  }
  function format(input, mode = 'Solve Image Distance di (f, do)') {
    const r = calculate(input, mode);
    return [
      'Focal length (f) : ' + fmt(r.focalLength, 6),
      'Object dist (do) : ' + fmt(r.objectDistance, 6),
      'Image dist (di)  : ' + fmt(r.imageDistance, 6),
      'Magnification M  : ' + fmt(r.magnification, 6) + '×',
      'Image type       : ' + r.nature + ', ' + r.orientation
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('thin-lens-eq solves di, f, do, and magnification accurately', () => {
  const r = calculate('10, 30');
  assert.ok(Math.abs(r.imageDistance - 15) < 1e-12);
  assert.ok(Math.abs(r.magnification - (-0.5)) < 1e-12);
  assert.equal(r.nature, 'Real');
  assert.equal(r.orientation, 'Inverted');

  const f = calculate('30, 15', 'Solve Focal Length f (do, di)');
  assert.ok(Math.abs(f.focalLength - 10) < 1e-12);

  const virt = calculate('10, 5');
  assert.ok(Math.abs(virt.imageDistance - (-10)) < 1e-12);
  assert.equal(virt.nature, 'Virtual');
  assert.match(format('10, 30'), /Image dist \(di\)\s+: 15/);
  assert.throws(() => calculate('10, 10'), /at infinity/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 non-zero/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 403: capacitor-series-parallel
  {
    rank: 403, id: 'capacitor-series-parallel', name: 'Capacitors in series & parallel', icon: 'percent',
    maxInputBytes: 2048,
    description: 'Compute equivalent capacitance in series and parallel with SI units (pF, nF, µF, mF, F).',
    tags: 'capacitor series parallel equivalent capacitance pf nf uf electronics circuit calculator',
    sample: '10uF, 22uF, 47uF',
    modes: ['Series & Parallel'],
    placeholder: 'Enter capacitances (e.g., 10uF, 22uF, 47uF or 100nF, 0.1uF)…',
    body: `
  const CAP_MULT = { pf: 1e-12, nf: 1e-9, uf: 1e-6, 'µf': 1e-6, mf: 1e-3, f: 1, '': 1e-6 };
  function parseCap(raw) {
    const m = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?)\\s*(pF|nF|uF|µF|mF|F)?$/i.exec(raw.trim());
    if (!m) throw new Error('Invalid capacitance: "' + raw + '". Use pF, nF, uF, mF, or F.');
    const v = Number(m[1]);
    if (!Number.isFinite(v) || v <= 0) throw new Error('Capacitance values must be > 0.');
    const unit = (m[2] || '').toLowerCase();
    return v * CAP_MULT[unit];
  }
  function fmtCap(farads) {
    if (farads >= 1) return fmt(farads, 6) + ' F';
    if (farads >= 1e-3) return fmt(farads * 1e3, 6) + ' mF';
    if (farads >= 1e-6) return fmt(farads * 1e6, 6) + ' µF';
    if (farads >= 1e-9) return fmt(farads * 1e9, 6) + ' nF';
    return fmt(farads * 1e12, 6) + ' pF';
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter 1 or more capacitances (e.g., 10uF, 22uF, 47uF).');
    const tokens = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (tokens.length < 1 || tokens.length > 200) throw new Error('Enter between 1 and 200 capacitor values.');
    const farads = tokens.map(parseCap);
    const parallelF = cz(farads.reduce((a, b) => a + b, 0));
    const seriesF = cz(1 / farads.reduce((a, b) => a + 1 / b, 0));
    return { count: farads.length, parallelF, seriesF, parallelFormatted: fmtCap(parallelF), seriesFormatted: fmtCap(seriesF) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Capacitors       : ' + r.count,
      'Parallel (C_par) : ' + r.parallelFormatted + ' (' + fmt(r.parallelF, 6) + ' F)',
      'Series (C_ser)   : ' + r.seriesFormatted + ' (' + fmt(r.seriesF, 6) + ' F)'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('capacitor-series-parallel computes exact SI series and parallel equivalents', () => {
  const r = calculate('10uF, 10uF');
  assert.ok(Math.abs(r.parallelF - 20e-6) < 1e-12);
  assert.ok(Math.abs(r.seriesF - 5e-6) < 1e-12);

  const mixed = calculate('1000nF, 1uF');
  assert.ok(Math.abs(mixed.parallelF - 2e-6) < 1e-12);
  assert.match(format('10uF, 22uF, 47uF'), /Parallel \(C_par\)\s+: 79 µF/);
  assert.throws(() => calculate('0uF, 10uF'), /must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid capacitance/);
  assert.throws(() => calculate('1uF,'.repeat(MAX_INPUT_BYTES)), /byte limit/);
});
`
  },

  // 404: resistor-series-parallel
  {
    rank: 404, id: 'resistor-series-parallel', name: 'Resistors in series & parallel', icon: 'percent',
    maxInputBytes: 2048,
    description: 'Compute equivalent resistance in series and parallel with SI units (mΩ, Ω, kΩ, MΩ).',
    tags: 'resistor series parallel equivalent resistance ohms kohm electronics circuit calculator',
    sample: '1k, 2.2k, 4.7k',
    modes: ['Series & Parallel'],
    placeholder: 'Enter resistances (e.g., 1k, 2.2k, 4.7k or 100, 220, 330)…',
    body: `
  const RES_MULT = { 'mω': 1e-3, m: 1e-3, 'ω': 1, ohm: 1, ohms: 1, '': 1, k: 1e3, 'kω': 1e3, kohm: 1e3, M: 1e6, 'Mω': 1e6, mohm: 1e6, G: 1e9, 'Gω': 1e9 };
  function parseRes(raw) {
    const m = /^([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?)\\s*(mΩ|Ω|kΩ|MΩ|GΩ|kohm|mohm|ohms?|k|M|G|m)?$/i.exec(raw.trim());
    if (!m) throw new Error('Invalid resistance: "' + raw + '". Use Ω, k, M, or plain ohms.');
    const v = Number(m[1]);
    if (!Number.isFinite(v) || v <= 0) throw new Error('Resistance values must be > 0.');
    const u = m[2] || '';
    const mult = RES_MULT[u] ?? RES_MULT[u.toLowerCase()];
    if (!mult) throw new Error('Unknown resistance unit "' + u + '".');
    return v * mult;
  }
  function fmtRes(ohms) {
    if (ohms >= 1e6) return fmt(ohms / 1e6, 6) + ' MΩ';
    if (ohms >= 1e3) return fmt(ohms / 1e3, 6) + ' kΩ';
    if (ohms >= 1) return fmt(ohms, 6) + ' Ω';
    return fmt(ohms * 1e3, 6) + ' mΩ';
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter 1 or more resistances (e.g., 1k, 2.2k, 4.7k).');
    const tokens = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (tokens.length < 1 || tokens.length > 200) throw new Error('Enter between 1 and 200 resistor values.');
    const ohms = tokens.map(parseRes);
    const seriesOhm = cz(ohms.reduce((a, b) => a + b, 0));
    const parallelOhm = cz(1 / ohms.reduce((a, b) => a + 1 / b, 0));
    return { count: ohms.length, seriesOhm, parallelOhm, seriesFormatted: fmtRes(seriesOhm), parallelFormatted: fmtRes(parallelOhm) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Resistors        : ' + r.count,
      'Series (R_ser)   : ' + r.seriesFormatted + ' (' + fmt(r.seriesOhm, 4) + ' Ω)',
      'Parallel (R_par) : ' + r.parallelFormatted + ' (' + fmt(r.parallelOhm, 4) + ' Ω)'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('resistor-series-parallel computes exact series and parallel resistance', () => {
  const r = calculate('1k, 1k');
  assert.equal(r.seriesOhm, 2000);
  assert.equal(r.parallelOhm, 500);

  const r2 = calculate('100, 200, 200');
  assert.equal(r2.seriesOhm, 500);
  assert.equal(r2.parallelOhm, 50);
  assert.match(format('1k, 2.2k, 4.7k'), /Series \(R_ser\)\s+: 7\.9 kΩ/);
  assert.throws(() => calculate('0, 100'), /must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid resistance/);
  assert.throws(() => calculate('1k,'.repeat(MAX_INPUT_BYTES)), /byte limit/);
});
`
  },

  // 405: inductor-reactance
  {
    rank: 405, id: 'inductor-reactance', name: 'Inductive reactance (X_L) calculator', icon: 'percent',
    description: 'Solve inductive reactance X_L = 2πfL for reactance (Ω), inductance (mH), or frequency (Hz).',
    tags: 'inductive reactance xl inductor henry mh frequency ac impedance electronics calculator',
    sample: '1000, 10',
    modes: ['Solve X_L in Ω (freq Hz, L mH)', 'Solve L in mH (freq Hz, X_L Ω)', 'Solve Freq in Hz (X_L Ω, L mH)'],
    placeholder: 'Enter "freq_Hz, inductance_mH" (e.g., 1000, 10)…',
    body: `
  function calculate(input, mode = 'Solve X_L in Ω (freq Hz, L mH)') {
    const t = checkStr(input, 'Enter "freq_Hz, inductance_mH" (e.g., 1000, 10).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 positive numbers for X_L = 2πfL.');
    if (a <= 0 || b <= 0) throw new Error('Both inputs must be greater than 0.');
    let freqHz, lMh, xlOhm;
    if (mode === 'Solve L in mH (freq Hz, X_L Ω)') {
      freqHz = a; xlOhm = b; lMh = cz((xlOhm / (2 * Math.PI * freqHz)) * 1000);
    } else if (mode === 'Solve Freq in Hz (X_L Ω, L mH)') {
      xlOhm = a; lMh = b; freqHz = cz(xlOhm / (2 * Math.PI * (lMh / 1000)));
    } else {
      freqHz = a; lMh = b; xlOhm = cz(2 * Math.PI * freqHz * (lMh / 1000));
    }
    return { mode, freqHz, inductanceMh: lMh, inductanceH: cz(lMh / 1000), reactanceOhm: xlOhm, omegaRadS: cz(2 * Math.PI * freqHz) };
  }
  function format(input, mode = 'Solve X_L in Ω (freq Hz, L mH)') {
    const r = calculate(input, mode);
    return [
      'Frequency (f)    : ' + fmt(r.freqHz, 6) + ' Hz (ω = ' + fmt(r.omegaRadS, 4) + ' rad/s)',
      'Inductance (L)   : ' + fmt(r.inductanceMh, 6) + ' mH (' + fmt(r.inductanceH, 6) + ' H)',
      'Reactance (X_L)  : ' + fmt(r.reactanceOhm, 6) + ' Ω'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('inductor-reactance solves X_L, L, and f accurately', () => {
  const r = calculate('1000, 10');
  assert.ok(Math.abs(r.reactanceOhm - 20 * Math.PI) < 1e-9);

  const l = calculate('1000, ' + (20 * Math.PI), 'Solve L in mH (freq Hz, X_L Ω)');
  assert.ok(Math.abs(l.inductanceMh - 10) < 1e-9);

  const f = calculate((20 * Math.PI) + ', 10', 'Solve Freq in Hz (X_L Ω, L mH)');
  assert.ok(Math.abs(f.freqHz - 1000) < 1e-6);
  assert.match(format('1000, 10'), /Reactance \(X_L\)\s+: 62\.831853 Ω/);
  assert.throws(() => calculate('0, 10'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 406: capacitor-reactance
  {
    rank: 406, id: 'capacitor-reactance', name: 'Capacitive reactance (X_C) calculator', icon: 'percent',
    description: 'Solve capacitive reactance X_C = 1/(2πfC) for reactance (Ω), capacitance (µF), or frequency (Hz).',
    tags: 'capacitive reactance xc capacitor farad uf frequency ac impedance electronics calculator',
    sample: '1000, 10',
    modes: ['Solve X_C in Ω (freq Hz, C µF)', 'Solve C in µF (freq Hz, X_C Ω)', 'Solve Freq in Hz (X_C Ω, C µF)'],
    placeholder: 'Enter "freq_Hz, capacitance_uF" (e.g., 1000, 10)…',
    body: `
  function calculate(input, mode = 'Solve X_C in Ω (freq Hz, C µF)') {
    const t = checkStr(input, 'Enter "freq_Hz, capacitance_uF" (e.g., 1000, 10).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 positive numbers for X_C = 1/(2πfC).');
    if (a <= 0 || b <= 0) throw new Error('Both inputs must be greater than 0.');
    let freqHz, cUf, xcOhm;
    if (mode === 'Solve C in µF (freq Hz, X_C Ω)') {
      freqHz = a; xcOhm = b; cUf = cz((1 / (2 * Math.PI * freqHz * xcOhm)) * 1e6);
    } else if (mode === 'Solve Freq in Hz (X_C Ω, C µF)') {
      xcOhm = a; cUf = b; freqHz = cz(1 / (2 * Math.PI * xcOhm * (cUf * 1e-6)));
    } else {
      freqHz = a; cUf = b; xcOhm = cz(1 / (2 * Math.PI * freqHz * (cUf * 1e-6)));
    }
    return { mode, freqHz, capacitanceUf: cUf, capacitanceF: cz(cUf * 1e-6), reactanceOhm: xcOhm };
  }
  function format(input, mode = 'Solve X_C in Ω (freq Hz, C µF)') {
    const r = calculate(input, mode);
    return [
      'Frequency (f)    : ' + fmt(r.freqHz, 6) + ' Hz',
      'Capacitance (C)  : ' + fmt(r.capacitanceUf, 6) + ' µF (' + fmt(r.capacitanceF, 6) + ' F)',
      'Reactance (X_C)  : ' + fmt(r.reactanceOhm, 6) + ' Ω'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('capacitor-reactance solves X_C, C, and f accurately', () => {
  const expectedXc = 1 / (2 * Math.PI * 1000 * 10e-6);
  const r = calculate('1000, 10');
  assert.ok(Math.abs(r.reactanceOhm - expectedXc) < 1e-9);

  const c = calculate('1000, ' + expectedXc, 'Solve C in µF (freq Hz, X_C Ω)');
  assert.ok(Math.abs(c.capacitanceUf - 10) < 1e-9);

  const f = calculate(expectedXc + ', 10', 'Solve Freq in Hz (X_C Ω, C µF)');
  assert.ok(Math.abs(f.freqHz - 1000) < 1e-6);
  assert.match(format('1000, 10'), /Reactance \(X_C\)\s+: 15\.915494 Ω/);
  assert.throws(() => calculate('1000, 0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 407: battery-life-calc
  {
    rank: 407, id: 'battery-life-calc', name: 'Battery life calculator', icon: 'percent',
    description: 'Estimate battery runtime in hours and days from capacity (mAh or Wh), load current/power, and efficiency.',
    tags: 'battery life runtime mah ma wh watts efficiency iot embedded electronics calculator',
    sample: '2500, 125, 85%',
    modes: ['mAh & mA Load', 'Wh & Watts Load'],
    placeholder: 'Enter "capacity, load" (optional 3rd: efficiency%, default 85%)…',
    body: `
  function calculate(input, mode = 'mAh & mA Load') {
    const t = checkStr(input, 'Enter "capacity, load" (optional 3rd: efficiency%), e.g., 2500, 125, 85%.');
    const [capacity, load, effPct = 85] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "capacity, load" (optional efficiency%).');
    if (capacity <= 0 || load <= 0 || effPct <= 0 || effPct > 100) {
      throw new Error('Capacity and load must be > 0 and efficiency in (0%, 100%].');
    }
    const idealHours = cz(capacity / load);
    const effectiveHours = cz(idealHours * (effPct / 100));
    const days = cz(effectiveHours / 24);
    return { mode, capacity, load, effPct, idealHours, effectiveHours, days, minutes: cz(effectiveHours * 60) };
  }
  function format(input, mode = 'mAh & mA Load') {
    const r = calculate(input, mode);
    const uCap = mode.startsWith('Wh') ? 'Wh' : 'mAh';
    const uLoad = mode.startsWith('Wh') ? 'W' : 'mA';
    return [
      'Capacity / Load  : ' + fmt(r.capacity, 2) + ' ' + uCap + ' / ' + fmt(r.load, 4) + ' ' + uLoad,
      'Efficiency       : ' + fmt(r.effPct, 2) + '%',
      'Estimated runtime: ' + fmt(r.effectiveHours, 4) + ' hours (' + fmt(r.days, 3) + ' days)',
      'Ideal (100% eff) : ' + fmt(r.idealHours, 4) + ' hours'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('battery-life-calc estimates ideal and efficiency-adjusted runtime', () => {
  const r = calculate('2500, 125, 85%');
  assert.equal(r.idealHours, 20);
  assert.equal(r.effectiveHours, 17);

  const wh = calculate('50, 10, 80%', 'Wh & Watts Load');
  assert.equal(wh.effectiveHours, 4);
  assert.match(format('2500, 125, 85%'), /Estimated runtime: 17 hours/);
  assert.throws(() => calculate('2500, 0'), /must be > 0/);
  assert.throws(() => calculate('2500, 100, 120%'), /efficiency/);
  assert.throws(() => calculate('<b>sample</b>'), /2 or 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 408: power-consumption-kwh
  {
    rank: 408, id: 'power-consumption-kwh', name: 'Power consumption & kWh cost', icon: 'tag',
    description: 'Calculate daily, monthly, and yearly electricity usage in kWh and utility cost from wattage.',
    tags: 'power consumption kwh electricity bill watts appliance energy cost utility calculator',
    sample: '1500, 4, 0.16',
    modes: ['Electricity Usage & Cost'],
    placeholder: 'Enter "watts, hoursPerDay, ratePerKwh" (optional 4th: billingDays, default 30)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "watts, hoursPerDay, ratePerKwh" (e.g., 1500, 4, 0.16).');
    const [watts, hoursPerDay, rate, days = 30] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "watts, hoursPerDay, ratePerKwh" (optional days).');
    if (watts < 0 || hoursPerDay < 0 || hoursPerDay > 24 || rate < 0 || days <= 0 || days > 366) {
      throw new Error('Watts/rate must be >= 0, hours/day in [0, 24], and days in (0, 366].');
    }
    const dailyKwh = cz((watts * hoursPerDay) / 1000);
    const periodKwh = cz(dailyKwh * days);
    const yearlyKwh = cz(dailyKwh * 365);
    return {
      watts, hoursPerDay, rate, days, dailyKwh, periodKwh, yearlyKwh,
      dailyCost: cz(dailyKwh * rate), periodCost: cz(periodKwh * rate), yearlyCost: cz(yearlyKwh * rate)
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Load             : ' + fmt(r.watts, 2) + ' W × ' + fmt(r.hoursPerDay, 2) + ' h/day @ ' + fmt(r.rate, 4) + '/kWh',
      'Daily usage      : ' + fmt(r.dailyKwh, 4) + ' kWh  (' + fm(r.dailyCost) + ')',
      'Period (' + fmt(r.days, 0) + ' d)   : ' + fmt(r.periodKwh, 4) + ' kWh  (' + fm(r.periodCost) + ')',
      'Yearly (365 d)   : ' + fmt(r.yearlyKwh, 4) + ' kWh  (' + fm(r.yearlyCost) + ')'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('power-consumption-kwh calculates kWh usage and utility costs', () => {
  const r = calculate('1500, 4, 0.16, 30');
  assert.equal(r.dailyKwh, 6);
  assert.equal(r.periodKwh, 180);
  assert.ok(Math.abs(r.periodCost - 28.8) < 1e-9);

  const z = calculate('-0, 4, 0.16');
  assert.equal(Object.is(z.dailyKwh, 0), true);
  assert.match(format('1500, 4, 0.16'), /Daily usage\s+: 6 kWh/);
  assert.throws(() => calculate('1000, 25, 0.15'), /hours\/day/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 409: wire-gauge-awg
  {
    rank: 409, id: 'wire-gauge-awg', name: 'Wire gauge (AWG) calculator', icon: 'percent',
    description: 'Compute exact ASTM B258 AWG wire diameter (mm/in), cross-sectional area (mm²/kcmil), and copper resistance.',
    tags: 'wire gauge awg diameter mm2 resistance copper electrical wiring engineering calculator',
    sample: '14',
    modes: ['AWG Specifications'],
    placeholder: 'Enter AWG gauge (0000 / 4/0 through 40, e.g., 14 or 12 AWG)…',
    body: `
  const SPECIAL = { '0000': -3, '4/0': -3, '000': -2, '3/0': -2, '00': -1, '2/0': -1, '0': 0, '1/0': 0 };
  const RHO_CU = 1.7241e-8;
  function calculate(input) {
    const t = checkStr(input, 'Enter an AWG gauge from 0000 (-3) to 40 (e.g., 14).').replace(/awg/i, '').trim();
    let n;
    if (t in SPECIAL) n = SPECIAL[t];
    else {
      if (!/^[+-]?\\d+$/.test(t)) throw new Error('Enter an integer AWG gauge (0000..40 or -3..40).');
      n = cz(Number(t));
    }
    if (!Number.isInteger(n) || n < -3 || n > 40) throw new Error('AWG gauge must be between 0000 (-3) and 40.');
    const label = n < 0 ? (1 - n) + '/0 AWG' : (n === 0 ? '1/0 AWG' : n + ' AWG');
    const diameterMm = cz(0.127 * Math.pow(92, (36 - n) / 39));
    const diameterIn = cz(diameterMm / 25.4);
    const areaMm2 = cz((Math.PI / 4) * diameterMm * diameterMm);
    const kcmil = cz(Math.pow(diameterIn * 1000, 2) / 1000);
    const ohmPerKm = cz((RHO_CU / (areaMm2 * 1e-6)) * 1000);
    const ohmPerKft = cz(ohmPerKm * 0.3048);
    return { awg: n, label, diameterMm, diameterIn, areaMm2, kcmil, ohmPerKm, ohmPerKft };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Gauge            : ' + r.label,
      'Diameter         : ' + fmt(r.diameterMm, 4) + ' mm (' + fmt(r.diameterIn, 4) + ' in)',
      'Cross-section    : ' + fmt(r.areaMm2, 4) + ' mm² (' + fmt(r.kcmil, 4) + ' kcmil)',
      'Copper R (20 °C) : ' + fmt(r.ohmPerKm, 4) + ' Ω/km (' + fmt(r.ohmPerKft, 4) + ' Ω/1000ft)'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('wire-gauge-awg matches ASTM B258 exact anchors (36 AWG and 0000 AWG)', () => {
  const g36 = calculate('36');
  assert.ok(Math.abs(g36.diameterMm - 0.127) < 1e-9);

  const g40 = calculate('0000');
  assert.ok(Math.abs(g40.diameterIn - 0.46) < 1e-6);

  const g14 = calculate('14 AWG');
  assert.ok(Math.abs(g14.diameterMm - 1.628) < 0.002);
  assert.ok(Math.abs(g14.areaMm2 - 2.081) < 0.005);
  assert.match(format('14'), /Cross-section/);
  assert.throws(() => calculate('45'), /between 0000/);
  assert.throws(() => calculate('<b>sample</b>'), /integer AWG/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 410: pcb-trace-width
  {
    rank: 410, id: 'pcb-trace-width', name: 'PCB trace width (IPC-2221) calculator', icon: 'percent',
    description: 'Calculate minimum PCB copper trace width in mils and mm per IPC-2221 for external and internal layers.',
    tags: 'pcb trace width ipc 2221 copper current temperature rise electronics hardware calculator',
    sample: '2, 10, 1',
    modes: ['External Layer (k=0.048)', 'Internal Layer (k=0.024)'],
    placeholder: 'Enter "current_A, tempRise_C" (optional 3rd: copper_oz, default 1)…',
    body: `
  function traceFor(current, dT, oz, k) {
    const areaMils2 = Math.pow(current / (k * Math.pow(dT, 0.44)), 1 / 0.725);
    const thicknessMil = oz * 1.378;
    const widthMil = areaMils2 / thicknessMil;
    return { areaMils2: cz(areaMils2), widthMil: cz(widthMil), widthMm: cz(widthMil * 0.0254) };
  }
  function calculate(input, mode = 'External Layer (k=0.048)') {
    const t = checkStr(input, 'Enter "current_A, tempRise_C" (optional 3rd: copper_oz), e.g., 2, 10, 1.');
    const [current, dT, oz = 1] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "current_A, tempRise_C" (optional copper_oz).');
    if (current <= 0 || dT <= 0 || oz <= 0 || oz > 20) {
      throw new Error('Current and temperature rise must be > 0, and copper weight in (0, 20] oz/ft².');
    }
    const external = traceFor(current, dT, oz, 0.048);
    const internal = traceFor(current, dT, oz, 0.024);
    const primary = mode.startsWith('Internal') ? internal : external;
    return { mode, current, tempRiseC: dT, copperOz: oz, widthMil: primary.widthMil, widthMm: primary.widthMm, areaMils2: primary.areaMils2, external, internal };
  }
  function format(input, mode = 'External Layer (k=0.048)') {
    const r = calculate(input, mode);
    return [
      'Inputs           : ' + fmt(r.current, 3) + ' A, ΔT = ' + fmt(r.tempRiseC, 2) + ' °C, ' + fmt(r.copperOz, 2) + ' oz Cu',
      'Selected width   : ' + fmt(r.widthMil, 3) + ' mil (' + fmt(r.widthMm, 4) + ' mm)',
      'Cross-section    : ' + fmt(r.areaMils2, 3) + ' mil²',
      'External layer   : ' + fmt(r.external.widthMil, 3) + ' mil (' + fmt(r.external.widthMm, 4) + ' mm)',
      'Internal layer   : ' + fmt(r.internal.widthMil, 3) + ' mil (' + fmt(r.internal.widthMm, 4) + ' mm)'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('pcb-trace-width computes IPC-2221 external and internal widths', () => {
  const ext = calculate('2, 10, 1');
  const expectedArea = Math.pow(2 / (0.048 * Math.pow(10, 0.44)), 1 / 0.725);
  assert.ok(Math.abs(ext.widthMil - expectedArea / 1.378) < 1e-6);

  const intl = calculate('2, 10, 1', 'Internal Layer (k=0.024)');
  assert.ok(intl.widthMil > ext.widthMil * 2.5);
  assert.match(format('2, 10, 1'), /Selected width/);
  assert.throws(() => calculate('0, 10, 1'), /must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /2 or 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  /* ==========================================================================
   * GROUP 4: GEOMETRY, HEALTH & EVERYDAY (Ranks 411–430)
   * ======================================================================== */

  // 411: trapezoid-area
  {
    rank: 411, id: 'trapezoid-area', name: 'Trapezoid area calculator', icon: 'percent',
    description: 'Compute trapezoid area, midsegment median length, and equivalent rectangle dimensions.',
    tags: 'trapezoid area midsegment bases height quadrilateral geometry calculator',
    sample: '8, 12, 5',
    modes: ['Trapezoid Area'],
    placeholder: 'Enter "base1, base2, height" (e.g., 8, 12, 5)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "base1, base2, height" (e.g., 8, 12, 5).');
    const [a, b, h] = parseNums(t, 3, 3, 'Enter 3 positive values: "base1, base2, height".');
    if (a <= 0 || b <= 0 || h <= 0) throw new Error('Bases and height must be greater than 0.');
    const midsegment = cz((a + b) / 2);
    const area = cz(midsegment * h);
    const legIso = cz(Math.hypot((b - a) / 2, h));
    const perimIso = cz(a + b + 2 * legIso);
    return { base1: a, base2: b, height: h, midsegment, area, isoscelesLeg: legIso, isoscelesPerimeter: perimIso };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Bases (a, b)     : ' + fmt(r.base1, 4) + ', ' + fmt(r.base2, 4),
      'Height (h)       : ' + fmt(r.height, 4),
      'Midsegment       : ' + fmt(r.midsegment, 6),
      'Area             : ' + fmt(r.area, 6),
      'If isosceles per.: ' + fmt(r.isoscelesPerimeter, 6)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('trapezoid-area computes exact area and midsegment', () => {
  const r = calculate('8, 12, 5');
  assert.equal(r.midsegment, 10);
  assert.equal(r.area, 50);
  assert.match(format('8, 12, 5'), /Area\s+: 50/);
  assert.throws(() => calculate('0, 12, 5'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 412: ellipse-area
  {
    rank: 412, id: 'ellipse-area', name: 'Ellipse area & perimeter calculator', icon: 'percent',
    description: 'Calculate ellipse area, Ramanujan perimeter approximation, eccentricity, and focal distance.',
    tags: 'ellipse oval area perimeter ramanujan eccentricity foci semi-major geometry calculator',
    sample: '10, 6',
    modes: ['Ellipse Metrics'],
    placeholder: 'Enter "semiAxisA, semiAxisB" (e.g., 10, 6)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "semiAxisA, semiAxisB" (e.g., 10, 6).');
    const [aIn, bIn] = parseNums(t, 2, 2, 'Enter 2 positive semi-axis lengths: "a, b".');
    if (aIn <= 0 || bIn <= 0) throw new Error('Semi-axis lengths must be greater than 0.');
    const a = Math.max(aIn, bIn), b = Math.min(aIn, bIn);
    const area = cz(Math.PI * a * b);
    const h = Math.pow((a - b) / (a + b), 2);
    const perimeter = cz(Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h))));
    const focalDistance = cz(Math.sqrt(a * a - b * b));
    const eccentricity = cz(focalDistance / a);
    return { semiMajor: a, semiMinor: b, area, perimeter, focalDistance, eccentricity };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Semi-axes (a, b) : ' + fmt(r.semiMajor, 6) + ', ' + fmt(r.semiMinor, 6),
      'Area (πab)       : ' + fmt(r.area, 6),
      'Perimeter (Ram.) : ' + fmt(r.perimeter, 6),
      'Eccentricity (e) : ' + fmt(r.eccentricity, 6),
      'Focal dist (c)   : ' + fmt(r.focalDistance, 6)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('ellipse-area computes area, eccentricity, focus, and perimeter', () => {
  const r = calculate('10, 6');
  assert.ok(Math.abs(r.area - 60 * Math.PI) < 1e-10);
  assert.equal(r.focalDistance, 8);
  assert.equal(r.eccentricity, 0.8);

  const circ = calculate('5, 5');
  assert.equal(Object.is(circ.eccentricity, 0), true);
  assert.ok(Math.abs(circ.perimeter - 10 * Math.PI) < 1e-10);
  assert.match(format('10, 6'), /Eccentricity \(e\)\s+: 0\.8/);
  assert.throws(() => calculate('10, 0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 413: regular-polygon
  {
    rank: 413, id: 'regular-polygon', name: 'Regular polygon calculator', icon: 'percent',
    description: 'Compute regular polygon area, perimeter, interior/exterior angles, apothem, and circumradius.',
    tags: 'regular polygon hexagon octagon pentagon area apothem circumradius geometry calculator',
    sample: '6, 10',
    modes: ['Regular Polygon'],
    placeholder: 'Enter "sides_n, sideLength_s" (e.g., 6, 10 for a hexagon)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "sides_n, sideLength_s" (e.g., 6, 10).');
    const [n, s] = parseNums(t, 2, 2, 'Enter 2 values: "sides_n, sideLength_s".');
    if (!Number.isInteger(n) || n < 3 || n > 10000) throw new Error('Number of sides n must be an integer between 3 and 10,000.');
    if (s <= 0) throw new Error('Side length must be greater than 0.');
    const perimeter = cz(n * s);
    const apothem = cz(s / (2 * Math.tan(Math.PI / n)));
    const circumradius = cz(s / (2 * Math.sin(Math.PI / n)));
    const area = cz(0.5 * perimeter * apothem);
    const interiorAngle = cz(((n - 2) * 180) / n);
    const exteriorAngle = cz(360 / n);
    return { sides: n, sideLength: s, perimeter, area, apothem, circumradius, interiorAngle, exteriorAngle };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Polygon          : ' + r.sides + '-gon (side = ' + fmt(r.sideLength, 4) + ')',
      'Area             : ' + fmt(r.area, 6),
      'Perimeter        : ' + fmt(r.perimeter, 6),
      'Apothem (inrad.) : ' + fmt(r.apothem, 6),
      'Circumradius (R) : ' + fmt(r.circumradius, 6),
      'Angles (int/ext) : ' + fmt(r.interiorAngle, 4) + '° / ' + fmt(r.exteriorAngle, 4) + '°'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('regular-polygon computes exact hexagon and square geometry', () => {
  const hex = calculate('6, 10');
  assert.equal(hex.perimeter, 60);
  assert.ok(Math.abs(hex.area - 150 * Math.sqrt(3)) < 1e-9);
  assert.equal(hex.interiorAngle, 120);
  assert.ok(Math.abs(hex.circumradius - 10) < 1e-9);

  const sq = calculate('4, 5');
  assert.ok(Math.abs(sq.area - 25) < 1e-9);
  assert.match(format('6, 10'), /Perimeter\s+: 60/);
  assert.throws(() => calculate('2, 10'), /between 3/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 414: prism-volume
  {
    rank: 414, id: 'prism-volume', name: 'Prism volume & surface area', icon: 'percent',
    description: 'Compute volume, surface area, and lateral area for rectangular, triangular, and general prisms.',
    tags: 'prism volume surface area rectangular box triangular 3d geometry calculator',
    sample: '10, 6, 4',
    modes: ['Rectangular Prism (l, w, h)', 'Triangular Prism (base, triH, length)', 'General Prism (baseArea, basePerim, h)'],
    placeholder: 'Enter "length, width, height" (e.g., 10, 6, 4)…',
    body: `
  function calculate(input, mode = 'Rectangular Prism (l, w, h)') {
    const t = checkStr(input, 'Enter 3 positive dimensions (e.g., 10, 6, 4).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 positive values for the selected prism mode.');
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('All dimensions must be greater than 0.');
    if (mode === 'Triangular Prism (base, triH, length)') {
      const baseArea = cz(0.5 * a * b);
      const volume = cz(baseArea * c);
      const hypIso = Math.hypot(a / 2, b);
      const perimIso = cz(a + 2 * hypIso);
      const surfaceAreaIso = cz(2 * baseArea + perimIso * c);
      return { mode, baseArea, volume, lateralAreaIso: cz(perimIso * c), surfaceAreaIso };
    }
    if (mode === 'General Prism (baseArea, basePerim, h)') {
      const volume = cz(a * c);
      const lateralArea = cz(b * c);
      const surfaceArea = cz(2 * a + lateralArea);
      return { mode, baseArea: a, basePerimeter: b, height: c, volume, lateralArea, surfaceArea };
    }
    const volume = cz(a * b * c);
    const surfaceArea = cz(2 * (a * b + b * c + a * c));
    const lateralArea = cz(2 * (a + b) * c);
    const diagonal = cz(Math.hypot(a, b, c));
    return { mode, length: a, width: b, height: c, volume, surfaceArea, lateralArea, diagonal };
  }
  function format(input, mode = 'Rectangular Prism (l, w, h)') {
    const r = calculate(input, mode);
    if (mode === 'Triangular Prism (base, triH, length)') {
      return [
        'Base area (½bh)  : ' + fmt(r.baseArea, 6),
        'Volume           : ' + fmt(r.volume, 6),
        'SA (isosceles)   : ' + fmt(r.surfaceAreaIso, 6)
      ].join('\\n');
    }
    if (mode === 'General Prism (baseArea, basePerim, h)') {
      return [
        'Volume (Bh)      : ' + fmt(r.volume, 6),
        'Lateral area (Ph): ' + fmt(r.lateralArea, 6),
        'Total surface SA : ' + fmt(r.surfaceArea, 6)
      ].join('\\n');
    }
    return [
      'Volume (lwh)     : ' + fmt(r.volume, 6),
      'Surface area     : ' + fmt(r.surfaceArea, 6),
      'Lateral area     : ' + fmt(r.lateralArea, 6),
      'Space diagonal   : ' + fmt(r.diagonal, 6)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('prism-volume computes rectangular, triangular, and general prism metrics', () => {
  const rect = calculate('10, 6, 4');
  assert.equal(rect.volume, 240);
  assert.equal(rect.surfaceArea, 248);

  const tri = calculate('6, 4, 10', 'Triangular Prism (base, triH, length)');
  assert.equal(tri.volume, 120);

  const gen = calculate('25, 20, 8', 'General Prism (baseArea, basePerim, h)');
  assert.equal(gen.volume, 200);
  assert.equal(gen.surfaceArea, 210);
  assert.match(format('10, 6, 4'), /Volume \(lwh\)\s+: 240/);
  assert.throws(() => calculate('10, 0, 4'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 415: pyramid-volume
  {
    rank: 415, id: 'pyramid-volume', name: 'Pyramid volume & surface area', icon: 'percent',
    description: 'Calculate right square or rectangular pyramid volume, slant heights, lateral area, and total surface area.',
    tags: 'pyramid volume surface area slant height square rectangular 3d geometry calculator',
    sample: '6, 6, 4',
    modes: ['Right Pyramid'],
    placeholder: 'Enter "baseLen, baseWid, height" (or "baseSide, height" for square)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "baseLen, baseWid, height" or "baseSide, height" (e.g., 6, 6, 4).');
    const nums = parseNums(t, 2, 3, 'Enter 2 values ("side, height") or 3 values ("length, width, height").');
    const [l, w, h] = nums.length === 2 ? [nums[0], nums[0], nums[1]] : nums;
    if (l <= 0 || w <= 0 || h <= 0) throw new Error('Base dimensions and height must be greater than 0.');
    const baseArea = cz(l * w);
    const volume = cz((baseArea * h) / 3);
    const slantL = cz(Math.hypot(w / 2, h));
    const slantW = cz(Math.hypot(l / 2, h));
    const lateralArea = cz(l * slantL + w * slantW);
    const surfaceArea = cz(baseArea + lateralArea);
    return { length: l, width: w, height: h, baseArea, volume, slantL, slantW, lateralArea, surfaceArea };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Base area        : ' + fmt(r.baseArea, 6),
      'Volume (⅓Bh)     : ' + fmt(r.volume, 6),
      'Slant heights    : ' + fmt(r.slantL, 6) + ', ' + fmt(r.slantW, 6),
      'Lateral area     : ' + fmt(r.lateralArea, 6),
      'Total surface SA : ' + fmt(r.surfaceArea, 6)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('pyramid-volume computes exact volume, slant height, and surface area', () => {
  const r = calculate('6, 6, 4');
  assert.equal(r.volume, 48);
  assert.equal(r.slantL, 5);
  assert.equal(r.lateralArea, 60);
  assert.equal(r.surfaceArea, 96);

  const sq = calculate('6, 4');
  assert.equal(sq.volume, 48);
  assert.match(format('6, 6, 4'), /Total surface SA : 96/);
  assert.throws(() => calculate('6, 6, 0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 416: torus-volume
  {
    rank: 416, id: 'torus-volume', name: 'Torus volume & surface area', icon: 'percent',
    description: 'Compute torus (donut) volume (2π²Rr²), surface area (4π²Rr), and inner/outer diameters.',
    tags: 'torus donut ring volume surface area major minor radius 3d geometry calculator',
    sample: '10, 3',
    modes: ['Torus Metrics'],
    placeholder: 'Enter "majorRadius_R, minorRadius_r" (R >= r > 0, e.g., 10, 3)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "majorRadius_R, minorRadius_r" (e.g., 10, 3).');
    const [R, r] = parseNums(t, 2, 2, 'Enter 2 positive radii: "majorRadius_R, minorRadius_r".');
    if (R <= 0 || r <= 0) throw new Error('Both radii must be greater than 0.');
    if (R < r) throw new Error('Major radius R must be >= minor radius r for a standard ring torus.');
    const volume = cz(2 * Math.PI * Math.PI * R * r * r);
    const surfaceArea = cz(4 * Math.PI * Math.PI * R * r);
    return { majorRadius: R, minorRadius: r, volume, surfaceArea, outerDiameter: cz(2 * (R + r)), innerDiameter: cz(2 * (R - r)) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Radii (R, r)     : R = ' + fmt(r.majorRadius, 4) + ', r = ' + fmt(r.minorRadius, 4),
      'Volume (2π²Rr²)  : ' + fmt(r.volume, 6),
      'Surface (4π²Rr)  : ' + fmt(r.surfaceArea, 6),
      'Outer / Inner Ø  : ' + fmt(r.outerDiameter, 4) + ' / ' + fmt(r.innerDiameter, 4)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('torus-volume calculates exact volume, surface area, and diameters', () => {
  const r = calculate('10, 3');
  assert.ok(Math.abs(r.volume - 2 * Math.PI * Math.PI * 10 * 9) < 1e-9);
  assert.ok(Math.abs(r.surfaceArea - 4 * Math.PI * Math.PI * 10 * 3) < 1e-9);
  assert.equal(r.outerDiameter, 26);
  assert.equal(r.innerDiameter, 14);

  const horn = calculate('5, 5');
  assert.equal(Object.is(horn.innerDiameter, 0), true);
  assert.match(format('10, 3'), /Outer \/ Inner Ø\s+: 26 \/ 14/);
  assert.throws(() => calculate('2, 5'), /must be >= minor radius/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 417: arc-sector-area
  {
    rank: 417, id: 'arc-sector-area', name: 'Arc length & sector area calculator', icon: 'percent',
    description: 'Compute circular arc length, sector area, chord length, and segment area from radius and angle.',
    tags: 'arc length sector area chord circular segment radius angle geometry calculator',
    sample: '10, 90',
    modes: ['Angle in Degrees (radius, deg)', 'Angle in Radians (radius, rad)'],
    placeholder: 'Enter "radius, centralAngle" (e.g., 10, 90)…',
    body: `
  function calculate(input, mode = 'Angle in Degrees (radius, deg)') {
    const t = checkStr(input, 'Enter "radius, centralAngle" (e.g., 10, 90).');
    const [r, angle] = parseNums(t, 2, 2, 'Enter 2 positive values: "radius, angle".');
    if (r <= 0 || angle <= 0) throw new Error('Radius and central angle must be greater than 0.');
    const rad = mode.includes('Radians') ? angle : (angle * Math.PI) / 180;
    const deg = mode.includes('Radians') ? (angle * 180) / Math.PI : angle;
    if (deg > 360) throw new Error('Central angle cannot exceed 360° (2π rad).');
    const arcLength = cz(r * rad);
    const sectorArea = cz(0.5 * r * r * rad);
    const chordLength = cz(2 * r * Math.sin(rad / 2));
    const segmentArea = cz(sectorArea - 0.5 * r * r * Math.sin(rad));
    return { mode, radius: r, angleDeg: cz(deg), angleRad: cz(rad), arcLength, sectorArea, chordLength, segmentArea };
  }
  function format(input, mode = 'Angle in Degrees (radius, deg)') {
    const r = calculate(input, mode);
    return [
      'Radius / Angle   : r = ' + fmt(r.radius, 4) + ', θ = ' + fmt(r.angleDeg, 4) + '° (' + fmt(r.angleRad, 6) + ' rad)',
      'Arc length (rθ)  : ' + fmt(r.arcLength, 6),
      'Sector area      : ' + fmt(r.sectorArea, 6),
      'Chord length     : ' + fmt(r.chordLength, 6),
      'Segment area     : ' + fmt(r.segmentArea, 6)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('arc-sector-area computes exact arc, sector, chord, and segment', () => {
  const r = calculate('10, 90');
  assert.ok(Math.abs(r.arcLength - 5 * Math.PI) < 1e-10);
  assert.ok(Math.abs(r.sectorArea - 25 * Math.PI) < 1e-10);
  assert.ok(Math.abs(r.chordLength - 10 * Math.SQRT2) < 1e-10);
  assert.ok(Math.abs(r.segmentArea - (25 * Math.PI - 50)) < 1e-10);

  const rad = calculate('10, ' + Math.PI, 'Angle in Radians (radius, rad)');
  assert.ok(Math.abs(rad.angleDeg - 180) < 1e-9);
  assert.match(format('10, 90'), /Arc length/);
  assert.throws(() => calculate('10, 400'), /cannot exceed 360/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 418: heron-triangle
  {
    rank: 418, id: 'heron-triangle', name: 'Heron’s formula triangle calculator', icon: 'percent',
    description: 'Compute triangle area via Heron’s formula, semiperimeter, altitudes, inradius, and circumradius.',
    tags: 'heron formula triangle area semiperimeter inradius circumradius altitude geometry calculator',
    sample: '7, 8, 9',
    modes: ['Heron’s Formula (a, b, c)'],
    placeholder: 'Enter three side lengths "a, b, c" (e.g., 7, 8, 9)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter three side lengths "a, b, c" (e.g., 7, 8, 9).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 positive side lengths: "a, b, c".');
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('All side lengths must be greater than 0.');
    if (a + b <= c || a + c <= b || b + c <= a) throw new Error('Sides violate the triangle inequality.');
    const perimeter = cz(a + b + c);
    const s = cz(perimeter / 2);
    const area = cz(Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c))));
    const inradius = cz(area / s);
    const circumradius = cz((a * b * c) / (4 * area));
    const altitudes = [cz((2 * area) / a), cz((2 * area) / b), cz((2 * area) / c)];
    return { a, b, c, perimeter, semiperimeter: s, area, inradius, circumradius, altitudes };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Sides (a, b, c)  : ' + fmt(r.a, 4) + ', ' + fmt(r.b, 4) + ', ' + fmt(r.c, 4),
      'Semiperimeter (s): ' + fmt(r.semiperimeter, 6) + ' (perimeter: ' + fmt(r.perimeter, 6) + ')',
      'Area (Heron)     : ' + fmt(r.area, 6),
      'Inradius / Circ. : r = ' + fmt(r.inradius, 6) + ', R = ' + fmt(r.circumradius, 6),
      'Altitudes (ha..c): ' + r.altitudes.map(x => fmt(x, 4)).join(', ')
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('heron-triangle computes exact area, inradius, and circumradius', () => {
  const r = calculate('3, 4, 5');
  assert.equal(r.semiperimeter, 6);
  assert.equal(r.area, 6);
  assert.equal(r.inradius, 1);
  assert.equal(r.circumradius, 2.5);

  const s = calculate('7, 8, 9');
  assert.ok(Math.abs(s.area - 12 * Math.sqrt(5)) < 1e-10);
  assert.match(format('7, 8, 9'), /Semiperimeter \(s\): 12/);
  assert.throws(() => calculate('1, 2, 10'), /triangle inequality/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 419: law-of-cosines
  {
    rank: 419, id: 'law-of-cosines', name: 'Law of cosines triangle solver', icon: 'percent',
    description: 'Solve missing side (SAS) or all three angles (SSS) using the Law of Cosines c² = a² + b² − 2ab cos C.',
    tags: 'law of cosines sas sss triangle solver angles sides trigonometry geometry calculator',
    sample: '8, 11, 37',
    modes: ['SAS: Find Side c (a, b, angleC°)', 'SSS: Find Angles (a, b, c)'],
    placeholder: 'Enter "a, b, angleC°" (SAS) or "a, b, c" (SSS)…',
    body: `
  const clamp = x => Math.max(-1, Math.min(1, x));
  const toDeg = r => (r * 180) / Math.PI;
  function calculate(input, mode = 'SAS: Find Side c (a, b, angleC°)') {
    const t = checkStr(input, 'Enter "a, b, angleC°" (e.g., 8, 11, 37) or "a, b, c" in SSS mode.');
    const [p1, p2, p3] = parseNums(t, 3, 3, 'Enter 3 positive values for the Law of Cosines.');
    if (p1 <= 0 || p2 <= 0 || p3 <= 0) throw new Error('All inputs must be greater than 0.');
    let a, b, c, A, B, C;
    if (mode === 'SSS: Find Angles (a, b, c)') {
      a = p1; b = p2; c = p3;
      if (a + b <= c || a + c <= b || b + c <= a) throw new Error('Sides violate the triangle inequality.');
      A = toDeg(Math.acos(clamp((b * b + c * c - a * a) / (2 * b * c))));
      B = toDeg(Math.acos(clamp((a * a + c * c - b * b) / (2 * a * c))));
      C = 180 - A - B;
    } else {
      a = p1; b = p2; C = p3;
      if (C >= 180) throw new Error('Included angle C must be strictly between 0° and 180°.');
      c = Math.sqrt(Math.max(0, a * a + b * b - 2 * a * b * Math.cos((C * Math.PI) / 180)));
      A = toDeg(Math.acos(clamp((b * b + c * c - a * a) / (2 * b * c))));
      B = 180 - A - C;
    }
    const area = cz(0.5 * a * b * Math.sin((C * Math.PI) / 180));
    return { mode, a: cz(a), b: cz(b), c: cz(c), angleA: cz(A), angleB: cz(B), angleC: cz(C), area };
  }
  function format(input, mode = 'SAS: Find Side c (a, b, angleC°)') {
    const r = calculate(input, mode);
    return [
      'Sides (a, b, c)  : ' + fmt(r.a, 4) + ', ' + fmt(r.b, 4) + ', ' + fmt(r.c, 6),
      'Angles (A, B, C) : ' + fmt(r.angleA, 4) + '°, ' + fmt(r.angleB, 4) + '°, ' + fmt(r.angleC, 4) + '°',
      'Triangle area    : ' + fmt(r.area, 6)
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('law-of-cosines solves SAS and SSS triangles accurately', () => {
  const sas = calculate('3, 4, 90');
  assert.ok(Math.abs(sas.c - 5) < 1e-10);
  assert.equal(sas.area, 6);

  const sss = calculate('5, 5, 5', 'SSS: Find Angles (a, b, c)');
  assert.ok(Math.abs(sss.angleA - 60) < 1e-9);
  assert.ok(Math.abs(sss.angleC - 60) < 1e-9);
  assert.match(format('8, 11, 37'), /Sides \(a, b, c\)/);
  assert.throws(() => calculate('8, 11, 180'), /strictly between 0° and 180°/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 420: concrete-volume
  {
    rank: 420, id: 'concrete-volume', name: 'Concrete volume & bag estimator', icon: 'tag',
    description: 'Estimate slab concrete volume in cubic yards, cubic meters, and 80 lb / 60 lb premix bags.',
    tags: 'concrete slab volume cubic yards bags construction diy patio footing calculator',
    sample: '12, 10, 4',
    modes: ['Imperial (length ft, width ft, thickness in)', 'Metric (length m, width m, thickness cm)'],
    placeholder: 'Enter "length_ft, width_ft, thickness_in" (e.g., 12, 10, 4)…',
    body: `
  function calculate(input, mode = 'Imperial (length ft, width ft, thickness in)') {
    const t = checkStr(input, 'Enter "length, width, thickness" (e.g., 12, 10, 4 for 12×10 ft × 4 in).');
    const [len, wid, thick] = parseNums(t, 3, 3, 'Enter 3 positive values: "length, width, thickness".');
    if (len <= 0 || wid <= 0 || thick <= 0) throw new Error('Dimensions must be greater than 0.');
    let cuFt, cuM;
    if (mode.startsWith('Metric')) {
      cuM = cz(len * wid * (thick / 100));
      cuFt = cz(cuM / 0.028316846592);
    } else {
      cuFt = cz(len * wid * (thick / 12));
      cuM = cz(cuFt * 0.028316846592);
    }
    const cuYd = cz(cuFt / 27);
    const bags80 = Math.ceil(cuFt / 0.6);
    const bags60 = Math.ceil(cuFt / 0.45);
    const bags80Waste = Math.ceil((cuFt * 1.1) / 0.6);
    return { mode, cubicFeet: cuFt, cubicYards: cuYd, cubicMeters: cuM, bags80lb: bags80, bags60lb: bags60, bags80lbWith10Pct: bags80Waste };
  }
  function format(input, mode = 'Imperial (length ft, width ft, thickness in)') {
    const r = calculate(input, mode);
    return [
      'Volume (cu yd)   : ' + fmt(r.cubicYards, 4) + ' yd³',
      'Volume (cu ft)   : ' + fmt(r.cubicFeet, 4) + ' ft³',
      'Volume (cu m)    : ' + fmt(r.cubicMeters, 4) + ' m³',
      '80 lb bags       : ' + r.bags80lb + ' bags (+10% waste: ' + r.bags80lbWith10Pct + ')',
      '60 lb bags       : ' + r.bags60lb + ' bags'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('concrete-volume calculates cubic yards, meters, and bag counts', () => {
  const r = calculate('9, 9, 4');
  assert.equal(r.cubicFeet, 27);
  assert.equal(r.cubicYards, 1);
  assert.equal(r.bags80lb, 45);
  assert.equal(r.bags60lb, 60);

  const met = calculate('5, 4, 10', 'Metric (length m, width m, thickness cm)');
  assert.equal(met.cubicMeters, 2);
  assert.match(format('12, 10, 4'), /Volume \(cu ft\)\s+: 40 ft³/);
  assert.throws(() => calculate('12, 0, 4'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 421: paint-coverage
  {
    rank: 421, id: 'paint-coverage', name: 'Paint coverage calculator', icon: 'tag',
    description: 'Estimate paint gallons and liters needed by total wall area or room dimensions and coats.',
    tags: 'paint coverage gallons liters wall area room diy home improvement calculator',
    sample: '600, 2, 350',
    modes: ['By Area (sqft, coats, sqftPerGal?)', 'By Room (lenFt, widFt, heightFt, coats?)'],
    placeholder: 'Enter "areaSqft, coats" (optional 3rd: coverage, default 350 sqft/gal)…',
    body: `
  function calculate(input, mode = 'By Area (sqft, coats, sqftPerGal?)') {
    const t = checkStr(input, 'Enter "wallArea_sqft, coats" (optional 3rd: sqftPerGal), e.g., 600, 2, 350.');
    let wallArea, coats, coverage;
    if (mode.startsWith('By Room')) {
      const [len, wid, height, c = 2, cov = 350] = parseNums(t, 3, 5, 'Enter 3 to 5 values: "lengthFt, widthFt, heightFt, coats, sqftPerGal".');
      if (len <= 0 || wid <= 0 || height <= 0 || c <= 0 || cov <= 0) throw new Error('All dimensions, coats, and coverage must be > 0.');
      wallArea = cz(2 * (len + wid) * height);
      coats = c; coverage = cov;
    } else {
      const [area, c = 2, cov = 350] = parseNums(t, 1, 3, 'Enter 1 to 3 values: "areaSqft, coats, sqftPerGal".');
      if (area <= 0 || c <= 0 || cov <= 0) throw new Error('Area, coats, and coverage must be > 0.');
      wallArea = area; coats = c; coverage = cov;
    }
    const totalArea = cz(wallArea * coats);
    const gallonsExact = cz(totalArea / coverage);
    const gallonsToBuy = Math.ceil(gallonsExact);
    const litersExact = cz(gallonsExact * 3.785411784);
    return { mode, wallAreaSqft: wallArea, coats, coverageSqftPerGal: coverage, totalAreaSqft: totalArea, gallonsExact, gallonsToBuy, litersExact };
  }
  function format(input, mode = 'By Area (sqft, coats, sqftPerGal?)') {
    const r = calculate(input, mode);
    return [
      'Wall area        : ' + fmt(r.wallAreaSqft, 2) + ' ft² × ' + fmt(r.coats, 1) + ' coats = ' + fmt(r.totalAreaSqft, 2) + ' ft²',
      'Coverage rate    : ' + fmt(r.coverageSqftPerGal, 2) + ' ft²/gal',
      'Paint needed     : ' + fmt(r.gallonsExact, 3) + ' gal (' + fmt(r.litersExact, 3) + ' L)',
      'Gallons to buy   : ' + r.gallonsToBuy + ' gal (rounded up)'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('paint-coverage estimates gallons and liters by area or room size', () => {
  const r = calculate('700, 2, 350');
  assert.equal(r.totalAreaSqft, 1400);
  assert.equal(r.gallonsExact, 4);
  assert.equal(r.gallonsToBuy, 4);

  const room = calculate('15, 10, 8, 2', 'By Room (lenFt, widFt, heightFt, coats?)');
  assert.equal(room.wallAreaSqft, 400);
  assert.equal(room.totalAreaSqft, 800);
  assert.equal(room.gallonsToBuy, 3);
  assert.match(format('600, 2, 350'), /Gallons to buy\s+: 4 gal/);
  assert.throws(() => calculate('0, 2'), /must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 422: tile-flooring
  {
    rank: 422, id: 'tile-flooring', name: 'Tile & flooring estimator', icon: 'tag',
    description: 'Calculate floor area, exact tile count, and waste-adjusted tile order for square or rectangular tiles.',
    tags: 'tile flooring estimator sqft waste percentage renovation home improvement diy calculator',
    sample: '12, 10, 12, 10%',
    modes: ['Square Tiles (lenFt, widFt, tileIn, waste%?)', 'Rect Tiles (lenFt, widFt, tileWIn, tileLIn, waste%?)'],
    placeholder: 'Enter "roomLen_ft, roomWid_ft, tileSize_in" (optional: waste%, default 10%)…',
    body: `
  function calculate(input, mode = 'Square Tiles (lenFt, widFt, tileIn, waste%?)') {
    const t = checkStr(input, 'Enter "roomLen_ft, roomWid_ft, tileSize_in" (optional waste%), e.g., 12, 10, 12, 10%.');
    let lenFt, widFt, tileWIn, tileLIn, wastePct;
    if (mode.startsWith('Rect')) {
      [lenFt, widFt, tileWIn, tileLIn, wastePct = 10] = parseNums(t, 4, 5, 'Enter 4 or 5 values: "lenFt, widFt, tileWIn, tileLIn, waste%".');
    } else {
      const [l, w, sz, wst = 10] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "lenFt, widFt, tileSizeIn, waste%".');
      lenFt = l; widFt = w; tileWIn = sz; tileLIn = sz; wastePct = wst;
    }
    if (lenFt <= 0 || widFt <= 0 || tileWIn <= 0 || tileLIn <= 0 || wastePct < 0 || wastePct > 100) {
      throw new Error('Room and tile dimensions must be > 0 and waste in [0%, 100%].');
    }
    const roomAreaSqft = cz(lenFt * widFt);
    const tileAreaSqft = cz((tileWIn * tileLIn) / 144);
    const tilesExact = cz(roomAreaSqft / tileAreaSqft);
    const tilesNet = Math.ceil(tilesExact);
    const tilesWithWaste = Math.ceil(tilesExact * (1 + wastePct / 100));
    const totalOrderSqft = cz(tilesWithWaste * tileAreaSqft);
    return { mode, roomAreaSqft, tileAreaSqft, wastePct, tilesExact, tilesNet, tilesWithWaste, totalOrderSqft };
  }
  function format(input, mode = 'Square Tiles (lenFt, widFt, tileIn, waste%?)') {
    const r = calculate(input, mode);
    return [
      'Floor area       : ' + fmt(r.roomAreaSqft, 2) + ' ft²',
      'Single tile area : ' + fmt(r.tileAreaSqft, 4) + ' ft²',
      'Exact tiles      : ' + fmt(r.tilesExact, 2) + ' (min whole: ' + r.tilesNet + ')',
      'Order (+' + fmt(r.wastePct, 1) + '% wst): ' + r.tilesWithWaste + ' tiles (' + fmt(r.totalOrderSqft, 2) + ' ft²)'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('tile-flooring calculates exact and waste-adjusted tile counts', () => {
  const r = calculate('12, 10, 12, 10%');
  assert.equal(r.roomAreaSqft, 120);
  assert.equal(r.tilesNet, 120);
  assert.equal(r.tilesWithWaste, 132);

  const rect = calculate('12, 10, 12, 24, 0%', 'Rect Tiles (lenFt, widFt, tileWIn, tileLIn, waste%?)');
  assert.equal(rect.tilesWithWaste, 60);
  assert.equal(Object.is(calculate('10, 10, 12, -0').wastePct, 0), true);
  assert.match(format('12, 10, 12, 10%'), /132 tiles/);
  assert.throws(() => calculate('12, 10, 0'), /must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 423: btu-room-size
  {
    rank: 423, id: 'btu-room-size', name: 'Room BTU HVAC calculator', icon: 'tag',
    description: 'Estimate air conditioner / heater BTU capacity, cooling tons, and kW by room dimensions and exposure.',
    tags: 'btu room size hvac air conditioner cooling tons heating capacity home calculator',
    sample: '15, 20, 8',
    modes: ['Standard Room (20 BTU/ft²)', 'Sunny / Kitchen (+10%)', 'Shaded Room (-10%)'],
    placeholder: 'Enter "length_ft, width_ft" (optional 3rd: ceilingHeight_ft, default 8)…',
    body: `
  function calculate(input, mode = 'Standard Room (20 BTU/ft²)') {
    const t = checkStr(input, 'Enter "length_ft, width_ft" (optional 3rd: ceilingHeight_ft), e.g., 15, 20, 8.');
    const [len, wid, ceiling = 8] = parseNums(t, 2, 3, 'Enter 2 or 3 positive values: "length_ft, width_ft" (optional ceilingHeight_ft).');
    if (len <= 0 || wid <= 0 || ceiling <= 0) throw new Error('Room dimensions and ceiling height must be greater than 0.');
    const areaSqft = cz(len * wid);
    const volumeCuft = cz(areaSqft * ceiling);
    const mult = mode.includes('+10%') ? 1.1 : mode.includes('-10%') ? 0.9 : 1.0;
    const btu = cz(areaSqft * 20 * (ceiling / 8) * mult);
    const tons = cz(btu / 12000);
    const kw = cz(btu / 3412.142);
    return { mode, areaSqft, volumeCuft, ceilingHeightFt: ceiling, btuPerHour: btu, tons, kw };
  }
  function format(input, mode = 'Standard Room (20 BTU/ft²)') {
    const r = calculate(input, mode);
    return [
      'Room area / vol  : ' + fmt(r.areaSqft, 2) + ' ft² (' + fmt(r.volumeCuft, 2) + ' ft³ @ ' + fmt(r.ceilingHeightFt, 1) + ' ft)',
      'Estimated load   : ' + fmt(r.btuPerHour, 0) + ' BTU/h',
      'Cooling tonnage  : ' + fmt(r.tons, 3) + ' tons',
      'Thermal power    : ' + fmt(r.kw, 3) + ' kW'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('btu-room-size computes BTU/h, tonnage, and exposure adjustments', () => {
  const r = calculate('15, 20, 8');
  assert.equal(r.areaSqft, 300);
  assert.equal(r.btuPerHour, 6000);
  assert.equal(r.tons, 0.5);

  const sunny = calculate('15, 20, 8', 'Sunny / Kitchen (+10%)');
  assert.ok(Math.abs(sunny.btuPerHour - 6600) < 1e-9);

  const tall = calculate('15, 20, 10');
  assert.equal(tall.btuPerHour, 7500);
  assert.match(format('15, 20, 8'), /6000 BTU\/h/);
  assert.throws(() => calculate('0, 20'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /2 or 3 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 424: macro-split
  {
    rank: 424, id: 'macro-split', name: 'Macronutrient split calculator', icon: 'percent',
    description: 'Calculate daily protein, carbohydrate, and fat grams and calories from daily kcal and macro ratios.',
    tags: 'macro split macronutrients protein carbs fat calories nutrition diet fitness calculator',
    sample: '2200',
    modes: ['Balanced (30P/40C/30F)', 'High Protein (40P/35C/25F)', 'Low Carb (35P/20C/45F)', 'Endurance (20P/55C/25F)'],
    placeholder: 'Enter "dailyCalories" or "dailyCalories, protein%, carbs%, fat%"…',
    body: `
  const PRESETS = {
    'Balanced (30P/40C/30F)': [30, 40, 30],
    'High Protein (40P/35C/25F)': [40, 35, 25],
    'Low Carb (35P/20C/45F)': [35, 20, 45],
    'Endurance (20P/55C/25F)': [20, 55, 25]
  };
  function calculate(input, mode = 'Balanced (30P/40C/30F)') {
    const t = checkStr(input, 'Enter "dailyCalories" or "dailyCalories, protein%, carbs%, fat%" (e.g., 2200).');
    const nums = parseNums(t, 1, 4, 'Enter 1 value ("calories") or 4 values ("calories, protein%, carbs%, fat%").');
    if (nums.length !== 1 && nums.length !== 4) throw new Error('Enter 1 value (use preset) or 4 values (custom P/C/F %).');
    const calories = nums[0];
    if (calories <= 0 || calories > 20000) throw new Error('Daily calories must be in (0, 20000].');
    const [pPct, cPct, fPct] = nums.length === 4 ? nums.slice(1) : (PRESETS[mode] || PRESETS['Balanced (30P/40C/30F)']);
    if (pPct < 0 || cPct < 0 || fPct < 0 || Math.abs(pPct + cPct + fPct - 100) > 0.01) {
      throw new Error('Protein %, Carbs %, and Fat % must be >= 0 and sum to 100%.');
    }
    const proteinKcal = cz(calories * pPct / 100), carbsKcal = cz(calories * cPct / 100), fatKcal = cz(calories * fPct / 100);
    return {
      mode, calories, ratios: { proteinPct: pPct, carbsPct: cPct, fatPct: fPct },
      proteinGrams: cz(proteinKcal / 4), carbsGrams: cz(carbsKcal / 4), fatGrams: cz(fatKcal / 9),
      proteinKcal, carbsKcal, fatKcal
    };
  }
  function format(input, mode = 'Balanced (30P/40C/30F)') {
    const r = calculate(input, mode);
    return [
      'Daily target     : ' + fmt(r.calories, 0) + ' kcal',
      'Protein (4 kc/g) : ' + fmt(r.proteinGrams, 1) + ' g  (' + fmt(r.proteinKcal, 0) + ' kcal, ' + fmt(r.ratios.proteinPct, 1) + '%)',
      'Carbs   (4 kc/g) : ' + fmt(r.carbsGrams, 1) + ' g  (' + fmt(r.carbsKcal, 0) + ' kcal, ' + fmt(r.ratios.carbsPct, 1) + '%)',
      'Fat     (9 kc/g) : ' + fmt(r.fatGrams, 1) + ' g  (' + fmt(r.fatKcal, 0) + ' kcal, ' + fmt(r.ratios.fatPct, 1) + '%)'
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('macro-split computes exact protein, carb, and fat grams', () => {
  const r = calculate('2000, 30, 40, 30');
  assert.equal(r.proteinGrams, 150);
  assert.equal(r.carbsGrams, 200);
  assert.ok(Math.abs(r.fatGrams - 600 / 9) < 1e-9);

  const hp = calculate('2000', 'High Protein (40P/35C/25F)');
  assert.equal(hp.proteinGrams, 200);
  assert.match(format('2200'), /Daily target\s+: 2200 kcal/);
  assert.throws(() => calculate('2000, 50, 50, 10'), /sum to 100%/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 425: one-rep-max
  {
    rank: 425, id: 'one-rep-max', name: 'One-rep max (1RM) calculator', icon: 'percent',
    description: 'Estimate weightlifting one-rep max via Epley, Brzycki, and Lombardi formulas plus training percentages.',
    tags: 'one rep max 1rm epley brzycki lombardi strength lifting gym fitness calculator',
    sample: '225, 5',
    modes: ['Estimate 1RM'],
    placeholder: 'Enter "weight, reps" (reps 1–30, e.g., 225, 5)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "weight, reps" (e.g., 225, 5).');
    const [weight, reps] = parseNums(t, 2, 2, 'Enter 2 values: "weight, reps".');
    if (weight <= 0 || !Number.isInteger(reps) || reps < 1 || reps > 30) {
      throw new Error('Weight must be > 0 and reps an integer between 1 and 30.');
    }
    const epley = reps === 1 ? weight : cz(weight * (1 + reps / 30));
    const brzycki = reps === 1 ? weight : cz((weight * 36) / (37 - reps));
    const lombardi = reps === 1 ? weight : cz(weight * Math.pow(reps, 0.1));
    const average = cz((epley + brzycki + lombardi) / 3);
    const zones = [95, 90, 85, 80, 75, 70].map(pct => ({ pct, weight: cz((average * pct) / 100) }));
    return { weight, reps, epley, brzycki, lombardi, average, zones };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Input lift       : ' + fmt(r.weight, 2) + ' × ' + r.reps + ' reps',
      'Average 1RM      : ' + fmt(r.average, 2),
      'Epley formula    : ' + fmt(r.epley, 2),
      'Brzycki formula  : ' + fmt(r.brzycki, 2),
      'Lombardi formula : ' + fmt(r.lombardi, 2),
      '',
      'Training loads   : ' + r.zones.map(z => z.pct + '%=' + fmt(z.weight, 1)).join(' | ')
    ];
    return lines.join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('one-rep-max calculates Epley, Brzycki, and Lombardi accurately', () => {
  const single = calculate('315, 1');
  assert.equal(single.epley, 315);
  assert.equal(single.brzycki, 315);
  assert.equal(single.average, 315);

  const r = calculate('225, 5');
  assert.ok(Math.abs(r.epley - 225 * (1 + 5 / 30)) < 1e-9);
  assert.ok(Math.abs(r.brzycki - (225 * 36) / 32) < 1e-9);
  assert.match(format('225, 5'), /Average 1RM/);
  assert.throws(() => calculate('225, 31'), /between 1 and 30/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 426: target-heart-rate
  {
    rank: 426, id: 'target-heart-rate', name: 'Target heart rate zone calculator', icon: 'percent',
    description: 'Compute Max HR (Fox & Tanaka) and 5 aerobic training zones using %Max HR or Karvonen HRR.',
    tags: 'target heart rate zones karvonen max hr bpm cardio running fitness health calculator',
    sample: '35, 62',
    modes: ['Heart Rate Zones'],
    placeholder: 'Enter "age" or "age, restingHR" (e.g., 35, 62)…',
    body: `
  const ZONE_DEFS = [
    { zone: 1, name: 'Recovery', lo: 0.5, hi: 0.6 },
    { zone: 2, name: 'Fat burn / Base', lo: 0.6, hi: 0.7 },
    { zone: 3, name: 'Aerobic', lo: 0.7, hi: 0.8 },
    { zone: 4, name: 'Threshold', lo: 0.8, hi: 0.9 },
    { zone: 5, name: 'VO2 Max', lo: 0.9, hi: 1.0 }
  ];
  function calculate(input) {
    const t = checkStr(input, 'Enter "age" or "age, restingHR" (e.g., 35, 62).');
    const nums = parseNums(t, 1, 2, 'Enter 1 or 2 values: "age" (optional restingHR in bpm).');
    const age = nums[0], resting = nums[1];
    if (age < 10 || age > 110) throw new Error('Age must be between 10 and 110 years.');
    const maxHr = cz(220 - age);
    const tanakaMax = cz(208 - 0.7 * age);
    if (resting !== undefined && (resting < 30 || resting >= maxHr)) {
      throw new Error('Resting HR must be between 30 bpm and less than Max HR (' + maxHr + ').');
    }
    const method = resting !== undefined ? 'Karvonen (HRR)' : '% of Max HR';
    const hrr = resting !== undefined ? cz(maxHr - resting) : null;
    const zones = ZONE_DEFS.map(z => ({
      zone: z.zone,
      name: z.name,
      minBpm: Math.round(resting !== undefined ? resting + z.lo * hrr : z.lo * maxHr),
      maxBpm: Math.round(resting !== undefined ? resting + z.hi * hrr : z.hi * maxHr)
    }));
    return { age, restingHr: resting ?? null, maxHr, tanakaMax, hrr, method, zones };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Max HR (220-age) : ' + r.maxHr + ' bpm (Tanaka: ' + fmt(r.tanakaMax, 1) + ' bpm)',
      'Method           : ' + r.method + (r.restingHr !== null ? ' (resting ' + r.restingHr + ' bpm, HRR ' + r.hrr + ')' : ''),
      ''
    ];
    for (const z of r.zones) {
      lines.push('Zone ' + z.zone + ' (' + z.name.padEnd(15) + '): ' + z.minBpm + ' – ' + z.maxBpm + ' bpm');
    }
    return lines.join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('target-heart-rate computes Max HR and Karvonen training zones', () => {
  const r = calculate('40, 60');
  assert.equal(r.maxHr, 180);
  assert.equal(r.hrr, 120);
  assert.equal(r.zones[0].minBpm, 120);
  assert.equal(r.zones[0].maxBpm, 132);

  const simple = calculate('40');
  assert.equal(simple.zones[0].minBpm, 90);
  assert.match(format('35, 62'), /Max HR \(220-age\)\s+: 185 bpm/);
  assert.throws(() => calculate('5'), /between 10 and 110/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 427: vo2-max-cooper
  {
    rank: 427, id: 'vo2-max-cooper', name: 'VO2 max (Cooper 12-min) calculator', icon: 'percent',
    description: 'Estimate VO2 max (mL/kg/min) and aerobic fitness tier from Cooper 12-minute run distance.',
    tags: 'vo2 max cooper 12 minute run aerobic fitness endurance cardio health calculator',
    sample: '2400',
    modes: ['Distance in Meters', 'Distance in Miles', 'Distance in Kilometers'],
    placeholder: 'Enter 12-minute run distance (e.g., 2400 m, 1.5 mi, or 2.4 km)…',
    body: `
  function calculate(input, mode = 'Distance in Meters') {
    const t = checkStr(input, 'Enter 12-minute run distance (e.g., 2400 m).');
    const [val] = parseNums(t, 1, 1, 'Enter a single positive distance value.');
    if (val <= 0) throw new Error('Distance must be greater than 0.');
    const meters = mode === 'Distance in Miles' ? cz(val * 1609.344) : mode === 'Distance in Kilometers' ? cz(val * 1000) : val;
    if (meters < 600 || meters > 6000) throw new Error('12-minute distance must be between 600 m and 6,000 m.');
    const vo2Max = cz((meters - 504.9) / 44.73);
    const tier = vo2Max >= 55 ? 'Superior' : vo2Max >= 45 ? 'Excellent' : vo2Max >= 38 ? 'Good' : vo2Max >= 32 ? 'Fair' : 'Below average';
    return { mode, distanceMeters: meters, distanceKm: cz(meters / 1000), distanceMiles: cz(meters / 1609.344), vo2Max, tier };
  }
  function format(input, mode = 'Distance in Meters') {
    const r = calculate(input, mode);
    return [
      '12-min distance  : ' + fmt(r.distanceMeters, 1) + ' m (' + fmt(r.distanceMiles, 3) + ' mi)',
      'Estimated VO2 max: ' + fmt(r.vo2Max, 2) + ' mL/kg/min',
      'General tier     : ' + r.tier
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('vo2-max-cooper computes exact Cooper formula across distance units', () => {
  const r = calculate('2400');
  assert.ok(Math.abs(r.vo2Max - (2400 - 504.9) / 44.73) < 1e-9);
  assert.equal(r.tier, 'Good');

  const km = calculate('2.4', 'Distance in Kilometers');
  assert.ok(Math.abs(km.vo2Max - r.vo2Max) < 1e-9);
  assert.match(format('2400'), /Estimated VO2 max: 42\.37/);
  assert.throws(() => calculate('200'), /between 600 m/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 428: sleep-cycle-calc
  {
    rank: 428, id: 'sleep-cycle-calc', name: 'Sleep cycle calculator', icon: 'percent',
    description: 'Plan optimal bedtimes or wake-up times aligned to 90-minute sleep cycles plus fall-asleep latency.',
    tags: 'sleep cycle rem 90 minute bedtime wake up time circadian health calculator',
    sample: '07:00',
    modes: ['Wake-up Time → Bedtimes', 'Bedtime → Wake-up Times'],
    placeholder: 'Enter time as "07:00" or "7:00 AM" (optional 2nd: fallAsleepMins, default 15)…',
    body: `
  function parseTime(raw) {
    const m = /^(\\d{1,2}):(\\d{2})(?:\\s*(am|pm))?$/i.exec(raw.trim());
    if (!m) throw new Error('Enter time as HH:MM or H:MM AM/PM (e.g., 07:00 or 10:30 PM).');
    let h = Number(m[1]), min = Number(m[2]);
    const ap = m[3] ? m[3].toLowerCase() : null;
    if (min < 0 || min > 59) throw new Error('Minutes must be between 00 and 59.');
    if (ap) {
      if (h < 1 || h > 12) throw new Error('12-hour clock hour must be 1–12.');
      if (ap === 'am') h = h === 12 ? 0 : h;
      else h = h === 12 ? 12 : h + 12;
    } else if (h < 0 || h > 23) {
      throw new Error('24-hour clock hour must be 0–23.');
    }
    return h * 60 + min;
  }
  function fmtTime(totalMins) {
    const m = ((totalMins % 1440) + 1440) % 1440;
    const h24 = Math.floor(m / 60), min = m % 60;
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    const ap = h24 < 12 ? 'AM' : 'PM';
    const pad = n => String(n).padStart(2, '0');
    return pad(h24) + ':' + pad(min) + ' (' + h12 + ':' + pad(min) + ' ' + ap + ')';
  }
  function calculate(input, mode = 'Wake-up Time → Bedtimes') {
    const t = checkStr(input, 'Enter time as "07:00" or "10:30 PM" (optional 2nd: fall-asleep mins).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 1 || parts.length > 2) throw new Error('Enter "HH:MM" or "HH:MM, fallAsleepMins".');
    const baseMins = parseTime(parts[0]);
    const latency = parts.length === 2 ? parseNumToken(parts[1]) : 15;
    if (latency < 0 || latency > 180) throw new Error('Fall-asleep time must be between 0 and 180 minutes.');
    const dir = mode === 'Bedtime → Wake-up Times' ? 1 : -1;
    const cycles = [6, 5, 4, 3].map(c => {
      const sleepMins = c * 90;
      const targetMins = ((baseMins + dir * (sleepMins + latency)) % 1440 + 1440) % 1440;
      return { cycles: c, sleepHours: c * 1.5, minutes: targetMins, formatted: fmtTime(targetMins) };
    });
    return { mode, baseMinutes: baseMins, baseFormatted: fmtTime(baseMins), latencyMins: cz(latency), options: cycles };
  }
  function format(input, mode = 'Wake-up Time → Bedtimes') {
    const r = calculate(input, mode);
    const label = mode === 'Bedtime → Wake-up Times' ? 'Bedtime' : 'Wake-up target';
    const lines = [
      label.padEnd(16) + ' : ' + r.baseFormatted + ' (+' + fmt(r.latencyMins, 0) + 'm to fall asleep)',
      ''
    ];
    for (const o of r.options) {
      lines.push(o.cycles + ' cycles (' + o.sleepHours.toFixed(1) + 'h)  : ' + o.formatted);
    }
    return lines.join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('sleep-cycle-calc computes exact 90-minute cycles with 24h wraparound', () => {
  const wake = calculate('07:00');
  assert.equal(wake.options[0].minutes, 21 * 60 + 45); // 6 cycles (9h) + 15m before 07:00 = 21:45
  assert.equal(wake.options[1].minutes, 23 * 60 + 15); // 5 cycles (7.5h) + 15m = 23:15

  const bed = calculate('11:00 PM, 0', 'Bedtime → Wake-up Times');
  assert.equal(bed.options[1].minutes, 6 * 60 + 30); // 23:00 + 7.5h = 06:30
  assert.match(format('07:00'), /21:45/);
  assert.throws(() => calculate('25:00'), /0–23/);
  assert.throws(() => calculate('<b>sample</b>'), /HH:MM/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 429: due-date-calc
  {
    rank: 429, id: 'due-date-calc', name: 'Pregnancy due date calculator', icon: 'percent',
    description: 'Estimate pregnancy due date, conception date, and trimester milestones using Naegele’s rule (UTC).',
    tags: 'pregnancy due date naegele rule lmp conception trimester weeks maternity health calculator',
    sample: '2025-03-01',
    modes: ['From LMP Date (YYYY-MM-DD, cycleDays?)', 'From Conception Date (YYYY-MM-DD)'],
    placeholder: 'Enter date as "YYYY-MM-DD" (optional 2nd: cycle length in days, default 28)…',
    body: `
  function parseIsoDate(raw) {
    const m = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(raw.trim());
    if (!m) throw new Error('Enter a valid calendar date in YYYY-MM-DD format (e.g., 2025-03-01).');
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
      throw new Error('Invalid calendar date: "' + raw + '".');
    }
    return dt.getTime();
  }
  function addDays(ms, days) {
    return new Date(ms + days * 86400000).toISOString().slice(0, 10);
  }
  function calculate(input, mode = 'From LMP Date (YYYY-MM-DD, cycleDays?)') {
    const t = checkStr(input, 'Enter date as "YYYY-MM-DD" (e.g., 2025-03-01).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 1 || parts.length > 2) throw new Error('Enter "YYYY-MM-DD" (optional 2nd: cycleDays).');
    const baseMs = parseIsoDate(parts[0]);
    const cycleDays = parts.length === 2 ? parseNumToken(parts[1]) : 28;
    if (!Number.isInteger(cycleDays) || cycleDays < 20 || cycleDays > 45) {
      throw new Error('Cycle length must be an integer between 20 and 45 days.');
    }
    let lmpMs, conceptionMs, dueMs;
    if (mode === 'From Conception Date (YYYY-MM-DD)') {
      conceptionMs = baseMs;
      lmpMs = conceptionMs - 14 * 86400000;
      dueMs = conceptionMs + 266 * 86400000;
    } else {
      lmpMs = baseMs;
      const offset = cycleDays - 28;
      conceptionMs = lmpMs + (14 + offset) * 86400000;
      dueMs = lmpMs + (280 + offset) * 86400000;
    }
    return {
      mode, cycleDays,
      lmpDate: addDays(lmpMs, 0),
      conceptionDate: addDays(conceptionMs, 0),
      trimester2Start: addDays(lmpMs, 91),
      trimester3Start: addDays(lmpMs, 189),
      dueDate: addDays(dueMs, 0)
    };
  }
  function format(input, mode = 'From LMP Date (YYYY-MM-DD, cycleDays?)') {
    const r = calculate(input, mode);
    return [
      'Estimated due    : ' + r.dueDate + ' (40 weeks)',
      'Est. conception  : ' + r.conceptionDate,
      '2nd trimester    : ' + r.trimester2Start + ' (week 13)',
      '3rd trimester    : ' + r.trimester3Start + ' (week 27)',
      'Reference LMP    : ' + r.lmpDate
    ].join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('due-date-calc computes exact UTC Naegele due date and rejects invalid dates', () => {
  const r = calculate('2025-03-01');
  assert.equal(r.dueDate, '2025-12-06');
  assert.equal(r.conceptionDate, '2025-03-15');

  const conc = calculate('2025-03-15', 'From Conception Date (YYYY-MM-DD)');
  assert.equal(conc.dueDate, '2025-12-06');

  const longCycle = calculate('2025-03-01, 32');
  assert.equal(longCycle.dueDate, '2025-12-10');
  assert.match(format('2025-03-01'), /Estimated due\s+: 2025-12-06/);
  assert.throws(() => calculate('2025-02-30'), /Invalid calendar date/);
  assert.throws(() => calculate('<b>sample</b>'), /YYYY-MM-DD/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  },

  // 430: dog-cat-age
  {
    rank: 430, id: 'dog-cat-age', name: 'Dog & cat age in human years', icon: 'percent',
    description: 'Convert dog (small, medium, large) and cat ages to human years using AVMA and epigenetic formulas.',
    tags: 'dog age cat age pet human years avma veterinary lifespan everyday calculator',
    sample: '5',
    modes: ['Dog (Medium 21–50 lb)', 'Dog (Small <20 lb)', 'Dog (Large 50+ lb)', 'Cat'],
    placeholder: 'Enter pet age in years (e.g., 5 or 1.5)…',
    body: `
  function calculate(input, mode = 'Dog (Medium 21–50 lb)') {
    const t = checkStr(input, 'Enter pet age in years (e.g., 5).');
    const [age] = parseNums(t, 1, 1, 'Enter a single pet age in years (e.g., 5).');
    if (age <= 0 || age > 40) throw new Error('Pet age must be between 0 and 40 years.');
    const isCat = mode === 'Cat';
    const rateAfter2 = isCat ? 4 : mode.includes('Small') ? 4 : mode.includes('Large') ? 6 : 5;
    let humanYears;
    if (age <= 1) humanYears = age * 15;
    else if (age <= 2) humanYears = 15 + (age - 1) * 9;
    else humanYears = 24 + (age - 2) * rateAfter2;
    const epigeneticDog = !isCat && age >= 1 ? cz(16 * Math.log(age) + 31) : null;
    const lifeStage = humanYears < 15 ? 'Juvenile / Puppy / Kitten' : humanYears < 28 ? 'Young adult' : humanYears < 56 ? 'Mature adult' : 'Senior';
    return { mode, petAgeYears: age, humanYears: cz(humanYears), epigeneticDogYears: epigeneticDog, lifeStage };
  }
  function format(input, mode = 'Dog (Medium 21–50 lb)') {
    const r = calculate(input, mode);
    const lines = [
      'Pet profile      : ' + r.mode + ' (' + fmt(r.petAgeYears, 2) + ' yrs)',
      'Human years AVMA : ' + fmt(r.humanYears, 1) + ' years',
      'Life stage       : ' + r.lifeStage
    ];
    if (r.epigeneticDogYears !== null) {
      lines.push('DNA epigenetic   : ' + fmt(r.epigeneticDogYears, 1) + ' years (16 ln(age) + 31)');
    }
    return lines.join('\\n');
  }`,
    testCode: String.raw`const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('dog-cat-age calculates AVMA curves for dog sizes and cats', () => {
  assert.equal(calculate('5').humanYears, 39);
  assert.equal(calculate('5', 'Dog (Small <20 lb)').humanYears, 36);
  assert.equal(calculate('5', 'Dog (Large 50+ lb)').humanYears, 42);
  assert.equal(calculate('5', 'Cat').humanYears, 36);
  assert.equal(calculate('1', 'Cat').humanYears, 15);
  assert.match(format('5'), /Human years AVMA : 39 years/);
  assert.throws(() => calculate('0'), /between 0 and 40/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`
  }
];

function generateAll() {
  if (TOOLS.length !== 90) {
    throw new Error(`Expected 90 tools, found ${TOOLS.length}`);
  }
  const seenIds = new Set();
  for (let i = 0; i < TOOLS.length; i++) {
    const spec = TOOLS[i];
    const expectedRank = 341 + i;
    if (spec.rank !== expectedRank) {
      throw new Error(`Rank mismatch at index ${i}: expected ${expectedRank}, got ${spec.rank} (${spec.id})`);
    }
    if (seenIds.has(spec.id)) {
      throw new Error(`Duplicate tool id: ${spec.id}`);
    }
    seenIds.add(spec.id);
    const dir = path.join(ROOT_DIR, 'tools', 'calculators', spec.id);
    writeLf(path.join(dir, 'meta.json'), buildMeta(spec));
    writeLf(path.join(dir, 'core.js'), buildCore(spec));
    writeLf(path.join(dir, 'core.test.js'), spec.testCode);
  }
  console.log(`Generated ${TOOLS.length} Wave 5 Stream B calculator tools (Ranks 341–430).`);
}

generateAll();

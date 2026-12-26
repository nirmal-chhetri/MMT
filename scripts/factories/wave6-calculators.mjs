#!/usr/bin/env node
/**
 * Deterministic Wave 6 Software Factory — Stream B (Ranks 701–800, 100 Tier-3 Calculators).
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
    tier: 3,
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

function buildTest(spec) {
  return `const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('${spec.id}: exact math, modes, and boundary guards', () => {
${spec.testBody}
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
`;
}

const TOOLS = [
  /* ==========================================================================
   * GROUP 1: FINANCE & ECOMMERCE (Ranks 701–725)
   * ======================================================================== */
  {
    rank: 701, id: 'stock-return-calc', name: 'Stock return calculator', icon: 'tag',
    description: 'Compute total stock gain, percentage return, dividend return, and annualized return.',
    tags: 'stock return profit loss shares dividends capital gain investing calculator',
    sample: '100, 145, 50, 120', modes: ['Total Return'],
    placeholder: 'Enter "buyPrice, sellPrice, shares" (optional 4th: dividends, 5th: years)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "buyPrice, sellPrice, shares" (optional: dividends, years).');
    const [buy, sell, shares, divs = 0, years = 0] = parseNums(t, 3, 5, 'Enter 3 to 5 values: "buyPrice, sellPrice, shares, dividends, years".');
    if (buy <= 0 || sell < 0 || shares <= 0 || divs < 0 || years < 0) throw new Error('Buy price and shares must be > 0; sell/dividends/years >= 0.');
    const costBasis = cz(buy * shares), proceeds = cz(sell * shares), capGain = cz(proceeds - costBasis);
    const totalProfit = cz(capGain + divs), totalReturnPct = cz((totalProfit / costBasis) * 100);
    const cagrPct = years > 0 && proceeds + divs > 0 ? cz((Math.pow((proceeds + divs) / costBasis, 1 / years) - 1) * 100) : null;
    return { costBasis, proceeds, capGain, dividends: divs, totalProfit, totalReturnPct, cagrPct };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Cost basis       : ' + fm(r.costBasis),
      'Sale proceeds    : ' + fm(r.proceeds),
      'Capital gain     : ' + fm(r.capGain),
      'Dividends        : ' + fm(r.dividends),
      'Total profit     : ' + fm(r.totalProfit) + ' (' + fmt(r.totalReturnPct, 2) + '%)'
    ];
    if (r.cagrPct !== null) lines.push('Annualized CAGR  : ' + fmt(r.cagrPct, 2) + '%');
    return lines.join('\\n');
  }`,
    testBody: `  const r = calculate('100, 145, 50, 120');
  assert.equal(r.costBasis, 5000); assert.equal(r.totalProfit, 2370); assert.equal(r.totalReturnPct, 47.4);
  assert.equal(Object.is(calculate('100, 100, 10, -0').totalProfit, 0), true);
  assert.throws(() => calculate('0, 100, 10'), /must be > 0/);`
  },
  {
    rank: 702, id: 'dollar-cost-avg', name: 'Dollar-cost averaging calculator', icon: 'tag',
    maxInputBytes: 2048,
    description: 'Compute average cost basis per share, total shares accumulated, and break-even price across buys.',
    tags: 'dollar cost averaging dca average share price cost basis stock crypto investing calculator',
    sample: '500:100\n500:80\n500:125', modes: ['Amount : Price per Buy', 'Shares : Price per Buy'],
    placeholder: 'One buy per line as "dollars:price" (e.g., 500:100)…',
    body: `
  function calculate(input, mode = 'Amount : Price per Buy') {
    const t = checkStr(input, 'Enter buys one per line as "dollars:price" (e.g., 500:100).');
    const lines = t.split(/[\\n;]+/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 1 || lines.length > 200) throw new Error('Enter 1 to 200 buy entries.');
    let totalInvested = 0, totalShares = 0, sumPrice = 0;
    for (const ln of lines) {
      const p = ln.split(/[:,\\s]+/).filter(Boolean);
      if (p.length !== 2) throw new Error('Each line must be a pair "amount:price" ("' + ln + '").');
      const a = parseNumToken(p[0]), price = parseNumToken(p[1]);
      if (a <= 0 || price <= 0) throw new Error('Amounts, shares, and prices must be > 0.');
      const sh = mode.startsWith('Shares') ? a : a / price;
      const inv = mode.startsWith('Shares') ? a * price : a;
      totalInvested += inv; totalShares += sh; sumPrice += price;
    }
    return {
      mode, buys: lines.length, totalInvested: cz(totalInvested), totalShares: cz(totalShares),
      avgCostBasis: cz(totalInvested / totalShares), avgMarketPrice: cz(sumPrice / lines.length)
    };
  }
  function format(input, mode = 'Amount : Price per Buy') {
    const r = calculate(input, mode);
    return [
      'Total buys       : ' + r.buys,
      'Total invested   : ' + fm(r.totalInvested),
      'Total shares     : ' + fmt(r.totalShares, 6),
      'Avg cost/share   : ' + fm(r.avgCostBasis),
      'Simple avg price : ' + fm(r.avgMarketPrice)
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('500:100\\n500:80\\n500:125');
  assert.equal(r.totalInvested, 1500); assert.equal(r.totalShares, 15.25);
  assert.ok(r.avgCostBasis < r.avgMarketPrice);
  assert.throws(() => calculate('500:0'), /must be > 0/);`
  },
  {
    rank: 703, id: 'bond-yield-calc', name: 'Bond current yield & YTM calculator', icon: 'percent',
    description: 'Calculate bond current yield, annual coupon payment, and approximate/exact Yield to Maturity (YTM).',
    tags: 'bond yield ytm coupon face value fixed income treasury finance calculator',
    sample: '1000, 5%, 950, 10', modes: ['Annual Coupon', 'Semiannual Coupon'],
    placeholder: 'Enter "faceValue, couponRate%, marketPrice, yearsToMaturity"…',
    body: `
  function calculate(input, mode = 'Annual Coupon') {
    const t = checkStr(input, 'Enter "faceValue, couponRate%, marketPrice, years" (e.g., 1000, 5%, 950, 10).');
    const [face, couponPct, price, years] = parseNums(t, 4, 4, 'Enter 4 values: "faceValue, couponRate%, marketPrice, years".');
    if (face <= 0 || couponPct < 0 || price <= 0 || years <= 0 || years > 100) throw new Error('Face, price, and years must be > 0 and coupon >= 0%.');
    const annualCoupon = cz(face * couponPct / 100);
    const currentYieldPct = cz((annualCoupon / price) * 100);
    const freq = mode === 'Semiannual Coupon' ? 2 : 1;
    const n = years * freq, c = annualCoupon / freq;
    let lo = -0.5, hi = 2.0;
    const pv = r => { let s = 0; for (let k = 1; k <= n; k++) s += c / Math.pow(1 + r, k); return s + face / Math.pow(1 + r, n); };
    for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (pv(mid) > price) lo = mid; else hi = mid; }
    const ytmPct = cz(((lo + hi) / 2) * freq * 100);
    const approxYtmPct = cz(((annualCoupon + (face - price) / years) / ((face + price) / 2)) * 100);
    return { mode, face, couponPct, price, years, annualCoupon, currentYieldPct, ytmPct, approxYtmPct };
  }
  function format(input, mode = 'Annual Coupon') {
    const r = calculate(input, mode);
    return [
      'Annual coupon    : ' + fm(r.annualCoupon) + ' (' + fmt(r.couponPct, 3) + '%)',
      'Current yield    : ' + fmt(r.currentYieldPct, 4) + '%',
      'Exact YTM        : ' + fmt(r.ytmPct, 4) + '%',
      'Approx YTM       : ' + fmt(r.approxYtmPct, 4) + '%'
    ].join('\\n');
  }`,
    testBody: `  const par = calculate('1000, 5%, 1000, 10');
  assert.equal(par.currentYieldPct, 5); assert.ok(Math.abs(par.ytmPct - 5) < 1e-4);
  const disc = calculate('1000, 5%, 950, 10');
  assert.ok(disc.ytmPct > 5.5 && disc.ytmPct < 5.8);
  assert.throws(() => calculate('1000, 5%, 0, 10'), /must be > 0/);`
  },
  {
    rank: 704, id: 'rule-of-70', name: 'Rule of 70 calculator', icon: 'percent',
    description: 'Estimate doubling or halving time with the Rule of 70 alongside exact continuous and annual formulas.',
    tags: 'rule of 70 doubling time inflation growth rate exponential finance calculator',
    sample: '3.5%', modes: ['Rate % → Years', 'Years → Required Rate %'],
    placeholder: 'Enter annual growth/inflation rate % (e.g., 3.5%) or years…',
    body: `
  function calculate(input, mode = 'Rate % → Years') {
    const t = checkStr(input, 'Enter a positive rate % (e.g., 3.5%) or years.');
    const [val] = parseNums(t, 1, 1, 'Enter 1 positive number.');
    if (val <= 0) throw new Error('Value must be greater than 0.');
    if (mode === 'Years → Required Rate %') {
      return { mode, years: val, rule70Rate: cz(70 / val), exactAnnualRate: cz((Math.pow(2, 1 / val) - 1) * 100), exactContRate: cz((Math.LN2 / val) * 100) };
    }
    return { mode, ratePct: val, rule70Years: cz(70 / val), exactAnnualYears: cz(Math.LN2 / Math.log(1 + val / 100)), exactContYears: cz((Math.LN2 * 100) / val) };
  }
  function format(input, mode = 'Rate % → Years') {
    const r = calculate(input, mode);
    if (mode === 'Years → Required Rate %') {
      return ['Target years     : ' + fmt(r.years, 3), 'Rule of 70 rate  : ' + fmt(r.rule70Rate, 4) + '%', 'Exact annual rate: ' + fmt(r.exactAnnualRate, 4) + '%'].join('\\n');
    }
    return [
      'Growth / infl.   : ' + fmt(r.ratePct, 4) + '%',
      'Rule of 70 est.  : ' + fmt(r.rule70Years, 4) + ' years',
      'Exact (annual)   : ' + fmt(r.exactAnnualYears, 4) + ' years',
      'Exact (contin.)  : ' + fmt(r.exactContYears, 4) + ' years'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('3.5%');
  assert.equal(r.rule70Years, 20);
  const rev = calculate('10', 'Years → Required Rate %');
  assert.equal(rev.rule70Rate, 7);
  assert.throws(() => calculate('0'), /greater than 0/);`
  },
  {
    rank: 705, id: 'cash-on-cash-roi', name: 'Cash-on-cash ROI calculator', icon: 'percent',
    description: 'Compute real estate Cash-on-Cash return percentage, payback period, and monthly net cash flow.',
    tags: 'cash on cash return roi rental property real estate cash flow investing calculator',
    sample: '8400, 70000', modes: ['Annual Cash Flow & Cash Invested', 'Monthly Cash Flow & Cash Invested'],
    placeholder: 'Enter "annualCashFlow, totalCashInvested" (e.g., 8400, 70000)…',
    body: `
  function calculate(input, mode = 'Annual Cash Flow & Cash Invested') {
    const t = checkStr(input, 'Enter "cashFlow, totalCashInvested" (e.g., 8400, 70000).');
    const [cf, cash] = parseNums(t, 2, 2, 'Enter 2 values: "cashFlow, totalCashInvested".');
    if (cash <= 0) throw new Error('Total cash invested must be greater than 0.');
    const annualCf = mode.startsWith('Monthly') ? cz(cf * 12) : cz(cf);
    const monthlyCf = cz(annualCf / 12);
    const cocPct = cz((annualCf / cash) * 100);
    const paybackYears = annualCf > 0 ? cz(cash / annualCf) : null;
    return { mode, annualCashFlow: annualCf, monthlyCashFlow: monthlyCf, cashInvested: cash, cocPct, paybackYears };
  }
  function format(input, mode = 'Annual Cash Flow & Cash Invested') {
    const r = calculate(input, mode);
    return [
      'Annual cash flow : ' + fm(r.annualCashFlow) + ' (' + fm(r.monthlyCashFlow) + '/mo)',
      'Cash invested    : ' + fm(r.cashInvested),
      'Cash-on-cash ROI : ' + fmt(r.cocPct, 4) + '%',
      'Payback period   : ' + (r.paybackYears === null ? 'N/A (non-positive cash flow)' : fmt(r.paybackYears, 2) + ' years')
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('8400, 70000');
  assert.equal(r.cocPct, 12); assert.equal(r.monthlyCashFlow, 700);
  const m = calculate('700, 70000', 'Monthly Cash Flow & Cash Invested');
  assert.equal(m.cocPct, 12);
  assert.equal(Object.is(calculate('-0, 50000').cocPct, 0), true);
  assert.throws(() => calculate('5000, 0'), /greater than 0/);`
  },
  {
    rank: 706, id: 'noi-real-estate', name: 'Real estate NOI calculator', icon: 'tag',
    description: 'Compute property Net Operating Income (NOI), effective gross income, vacancy loss, and OER.',
    tags: 'noi net operating income real estate rental vacancy operating expense ratio calculator',
    sample: '48000, 5%, 14000', modes: ['Annual NOI'],
    placeholder: 'Enter "grossRent, vacancy%, operatingExpenses" (optional 4th: otherIncome)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "grossRent, vacancy%, operatingExpenses" (e.g., 48000, 5%, 14000).');
    const [gross, vacPct, opex, other = 0] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "grossRent, vacancy%, operatingExpenses" (optional otherIncome).');
    if (gross < 0 || vacPct < 0 || vacPct > 100 || opex < 0 || other < 0) throw new Error('Values must be >= 0 and vacancy in [0%, 100%].');
    const vacancyLoss = cz(gross * vacPct / 100);
    const egi = cz(gross - vacancyLoss + other);
    const noi = cz(egi - opex);
    const oerPct = egi > 0 ? cz((opex / egi) * 100) : 0;
    return { gross, vacancyLoss, otherIncome: other, effectiveGrossIncome: egi, operatingExpenses: opex, noi, monthlyNoi: cz(noi / 12), oerPct };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Gross rent       : ' + fm(r.gross) + ' (− vacancy ' + fm(r.vacancyLoss) + ')',
      'Effective gross  : ' + fm(r.effectiveGrossIncome),
      'Operating exp.   : ' + fm(r.operatingExpenses) + ' (OER ' + fmt(r.oerPct, 2) + '%)',
      'Annual NOI       : ' + fm(r.noi) + ' (' + fm(r.monthlyNoi) + '/mo)'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('48000, 5%, 14000');
  assert.equal(r.effectiveGrossIncome, 45600); assert.equal(r.noi, 31600);
  assert.equal(Object.is(calculate('-0, 0%, 0').noi, 0), true);
  assert.throws(() => calculate('48000, 120%, 10000'), /vacancy/);`
  },
  {
    rank: 707, id: 'ltv-ratio-calc', name: 'Loan-to-Value (LTV) calculator', icon: 'percent',
    description: 'Compute mortgage Loan-to-Value (LTV) ratio, home equity percentage, and PMI threshold check.',
    tags: 'ltv loan to value mortgage equity pmi real estate underwriting finance calculator',
    sample: '320000, 400000', modes: ['LTV Ratio'],
    placeholder: 'Enter "loanAmount, propertyValue" (e.g., 320000, 400000)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "loanAmount, propertyValue" (e.g., 320000, 400000).');
    const [loan, value] = parseNums(t, 2, 2, 'Enter 2 values: "loanAmount, propertyValue".');
    if (loan < 0 || value <= 0) throw new Error('Loan must be >= 0 and property value > 0.');
    const ltvPct = cz((loan / value) * 100);
    const equity = cz(value - loan);
    const equityPct = cz((equity / value) * 100);
    const pmiStatus = ltvPct > 80 ? 'PMI typically required (> 80% LTV)' : 'No conventional PMI (<= 80% LTV)';
    return { loan, propertyValue: value, ltvPct, equity, equityPct, pmiRequired: ltvPct > 80, pmiStatus };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Loan amount      : ' + fm(r.loan),
      'Property value   : ' + fm(r.propertyValue),
      'LTV ratio        : ' + fmt(r.ltvPct, 2) + '%',
      'Owner equity     : ' + fm(r.equity) + ' (' + fmt(r.equityPct, 2) + '%)',
      'PMI check        : ' + r.pmiStatus
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('320000, 400000');
  assert.equal(r.ltvPct, 80); assert.equal(r.equity, 80000); assert.equal(r.pmiRequired, false);
  assert.equal(calculate('340000, 400000').pmiRequired, true);
  assert.equal(Object.is(calculate('-0, 400000').ltvPct, 0), true);
  assert.throws(() => calculate('100000, 0'), /property value > 0/);`
  },
  {
    rank: 708, id: 'mortgage-points', name: 'Mortgage discount points calculator', icon: 'tag',
    description: 'Compute mortgage discount point upfront cost, monthly payment savings, and break-even months.',
    tags: 'mortgage points buydown break even interest rate refinance real estate calculator',
    sample: '400000, 6.75%, 6.25%, 2, 30', modes: ['Points Break-Even'],
    placeholder: 'Enter "loan, baseRate%, newRate%, points, years" (e.g., 400000, 6.75%, 6.25%, 2, 30)…',
    body: `
  function pmt(P, apr, yrs) {
    const n = yrs * 12, r = apr / 100 / 12;
    return r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter "loan, baseRate%, newRate%, points, years" (e.g., 400000, 6.75%, 6.25%, 2, 30).');
    const [loan, baseRate, newRate, points, years = 30] = parseNums(t, 4, 5, 'Enter 4 or 5 values: "loan, baseRate%, newRate%, points, years".');
    if (loan <= 0 || baseRate < 0 || newRate < 0 || points <= 0 || years <= 0 || years > 50) throw new Error('Loan/points/years must be > 0 and rates >= 0%.');
    if (newRate >= baseRate) throw new Error('New rate must be lower than base rate to save on payments.');
    const pointsCost = cz(loan * (points / 100));
    const basePmt = cz(pmt(loan, baseRate, years)), newPmt = cz(pmt(loan, newRate, years));
    const monthlySavings = cz(basePmt - newPmt);
    const breakEvenMonths = cz(pointsCost / monthlySavings);
    const lifetimeNetSavings = cz(monthlySavings * years * 12 - pointsCost);
    return { loan, pointsCost, basePmt, newPmt, monthlySavings, breakEvenMonths, breakEvenYears: cz(breakEvenMonths / 12), lifetimeNetSavings };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Upfront points   : ' + fm(r.pointsCost),
      'Base / New pmt   : ' + fm(r.basePmt) + ' → ' + fm(r.newPmt) + '/mo',
      'Monthly savings  : ' + fm(r.monthlySavings),
      'Break-even time  : ' + fmt(r.breakEvenMonths, 1) + ' months (' + fmt(r.breakEvenYears, 2) + ' yrs)',
      'Full-term net sav: ' + fm(r.lifetimeNetSavings)
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('400000, 6.75%, 6.25%, 2, 30');
  assert.equal(r.pointsCost, 8000); assert.ok(r.monthlySavings > 120 && r.breakEvenMonths < 70);
  assert.throws(() => calculate('400000, 6%, 6.5%, 1, 30'), /must be lower/);`
  },
  {
    rank: 709, id: 'biweekly-mortgage', name: 'Biweekly mortgage payoff calculator', icon: 'tag',
    description: 'Compare standard monthly vs accelerated biweekly mortgage payments, interest saved, and time shaved.',
    tags: 'biweekly mortgage accelerated payoff interest savings home loan real estate calculator',
    sample: '350000, 6.5%, 30', modes: ['Monthly vs Biweekly'],
    placeholder: 'Enter "principal, apr%, years" (e.g., 350000, 6.5%, 30)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "principal, apr%, years" (e.g., 350000, 6.5%, 30).');
    const [P, apr, years] = parseNums(t, 3, 3, 'Enter 3 values: "principal, apr%, years".');
    if (P <= 0 || apr < 0 || apr > 50 || years <= 0 || years > 50) throw new Error('Principal/years must be > 0 and APR in [0%, 50%].');
    const nM = years * 12, rM = apr / 100 / 12;
    const monthly = rM === 0 ? P / nM : (P * rM * Math.pow(1 + rM, nM)) / (Math.pow(1 + rM, nM) - 1);
    const stdInterest = cz(monthly * nM - P);
    const biPmt = monthly / 2, rB = apr / 100 / 26;
    let bal = P, periods = 0, biInterest = 0;
    while (bal > 1e-6 && periods < years * 26 + 50) {
      const interest = bal * rB;
      const prin = Math.min(bal, biPmt - interest);
      biInterest += interest; bal -= prin; periods++;
    }
    const biYears = cz(periods / 26);
    return {
      principal: P, monthlyPayment: cz(monthly), biweeklyPayment: cz(biPmt),
      stdInterest, biweeklyInterest: cz(biInterest), interestSaved: cz(Math.max(0, stdInterest - biInterest)),
      biweeklyYears: biYears, yearsSaved: cz(Math.max(0, years - biYears))
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Monthly payment  : ' + fm(r.monthlyPayment) + ' (12/yr)',
      'Biweekly payment : ' + fm(r.biweeklyPayment) + ' (26/yr)',
      'Biweekly payoff  : ' + fmt(r.biweeklyYears, 2) + ' yrs (saves ' + fmt(r.yearsSaved, 2) + ' yrs)',
      'Standard interest: ' + fm(r.stdInterest),
      'Biweekly interest: ' + fm(r.biweeklyInterest) + ' (saves ' + fm(r.interestSaved) + ')'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('350000, 6.5%, 30');
  assert.ok(r.interestSaved > 90000 && r.yearsSaved > 5);
  const z = calculate('120000, 0%, 10');
  assert.equal(z.interestSaved, 0);
  assert.throws(() => calculate('0, 6%, 30'), /must be > 0/);`
  },
  {
    rank: 710, id: 'student-loan-calc', name: 'Student loan repayment calculator', icon: 'tag',
    description: 'Calculate monthly student loan payment, total interest, and time saved with optional extra payment.',
    tags: 'student loan repayment amortization extra payment interest education finance calculator',
    sample: '35000, 5.5%, 10, 100', modes: ['Repayment Plan'],
    placeholder: 'Enter "balance, apr%, years" (optional 4th: extraMonthly)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "balance, apr%, years" (optional 4th: extraMonthly), e.g., 35000, 5.5%, 10, 100.');
    const [P, apr, years, extra = 0] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "balance, apr%, years" (optional extraMonthly).');
    if (P <= 0 || apr < 0 || apr > 50 || years <= 0 || years > 50 || extra < 0) throw new Error('Balance/years must be > 0, APR in [0%, 50%], extra >= 0.');
    const n = years * 12, r = apr / 100 / 12;
    const basePmt = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const stdInterest = cz(basePmt * n - P);
    let bal = P, months = 0, totalInt = 0;
    const pay = basePmt + extra;
    while (bal > 1e-6 && months < n + 12) {
      const i = bal * r;
      const prin = Math.min(bal, pay - i);
      totalInt += i; bal -= prin; months++;
    }
    return {
      balance: P, apr, years, baseMonthly: cz(basePmt), extraMonthly: extra, totalMonthly: cz(pay),
      payoffMonths: months, monthsSaved: Math.max(0, n - months),
      totalInterest: cz(totalInt), interestSaved: cz(Math.max(0, stdInterest - totalInt))
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Base monthly pmt : ' + fm(r.baseMonthly) + ' (+ extra ' + fm(r.extraMonthly) + ' = ' + fm(r.totalMonthly) + ')',
      'Payoff timeline  : ' + r.payoffMonths + ' months (saves ' + r.monthsSaved + ' months)',
      'Total interest   : ' + fm(r.totalInterest) + ' (saves ' + fm(r.interestSaved) + ')'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('35000, 5.5%, 10, 100');
  assert.ok(r.monthsSaved >= 20 && r.interestSaved > 2000);
  const z = calculate('12000, 0%, 5, -0');
  assert.equal(z.baseMonthly, 200); assert.equal(z.totalInterest, 0);
  assert.throws(() => calculate('0, 5%, 10'), /must be > 0/);`
  },
  {
    rank: 711, id: 'personal-loan-calc', name: 'Personal loan & origination fee', icon: 'tag',
    description: 'Compute personal loan monthly payment, origination fee deduction, net disbursement, and effective APR.',
    tags: 'personal loan origination fee monthly payment apr installment finance calculator',
    sample: '15000, 9.5%, 36, 3%', modes: ['Personal Loan'],
    placeholder: 'Enter "loanAmount, apr%, months" (optional 4th: originationFee%)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "loanAmount, apr%, months" (optional 4th: originationFee%), e.g., 15000, 9.5%, 36, 3%.');
    const [P, apr, months, feePct = 0] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "loanAmount, apr%, months, originationFee%".');
    if (P <= 0 || apr < 0 || apr > 100 || months <= 0 || months > 360 || feePct < 0 || feePct >= 50) throw new Error('Loan/months must be > 0, APR 0–100%, fee 0–50%.');
    const r = apr / 100 / 12;
    const monthly = r === 0 ? P / months : (P * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
    const fee = cz(P * feePct / 100), netCash = cz(P - fee);
    const totalPaid = cz(monthly * months), totalInterest = cz(totalPaid - P), totalCost = cz(totalInterest + fee);
    return { loanAmount: P, apr, months, originationFee: fee, netDisbursed: netCash, monthlyPayment: cz(monthly), totalInterest, totalCost };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Monthly payment  : ' + fm(r.monthlyPayment) + ' × ' + r.months + ' mo',
      'Origination fee  : ' + fm(r.originationFee) + ' (net cash: ' + fm(r.netDisbursed) + ')',
      'Total interest   : ' + fm(r.totalInterest),
      'Total cost (int+f): ' + fm(r.totalCost)
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('15000, 9.5%, 36, 3%');
  assert.equal(r.originationFee, 450); assert.equal(r.netDisbursed, 14550);
  const z = calculate('12000, 0%, 24, -0');
  assert.equal(z.monthlyPayment, 500); assert.equal(Object.is(z.originationFee, 0), true);
  assert.throws(() => calculate('0, 9%, 36'), /must be > 0/);`
  },
  {
    rank: 712, id: 'lease-vs-buy-car', name: 'Car lease payment & buyout calc', icon: 'tag',
    description: 'Compute monthly car lease payment (depreciation + money factor finance fee) and total lease cost.',
    tags: 'car lease money factor residual value depreciation buyout auto finance calculator',
    sample: '40000, 38000, 58%, 0.0025, 36', modes: ['Lease Payment'],
    placeholder: 'Enter "msrp, capCost, residual%, moneyFactor, months"…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "msrp, capCost, residual%, moneyFactor, months" (e.g., 40000, 38000, 58%, 0.0025, 36).');
    const [msrp, cap, resPct, mf, months] = parseNums(t, 5, 5, 'Enter 5 values: "msrp, capCost, residual%, moneyFactor, months".');
    if (msrp <= 0 || cap <= 0 || resPct <= 0 || resPct >= 100 || mf < 0 || months <= 0 || months > 84) throw new Error('Invalid lease parameters.');
    const residual = cz(msrp * resPct / 100);
    if (residual > cap) throw new Error('Residual value cannot exceed capitalized cost.');
    const depMonthly = cz((cap - residual) / months);
    const finMonthly = cz((cap + residual) * mf);
    const monthly = cz(depMonthly + finMonthly);
    return { msrp, capCost: cap, residual, equivAprPct: cz(mf * 2400), depMonthly, finMonthly, monthlyPayment: monthly, totalLeasePaid: cz(monthly * months) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Residual buyout  : ' + fm(r.residual) + ' (equiv. APR ' + fmt(r.equivAprPct, 2) + '%)',
      'Depreciation/mo  : ' + fm(r.depMonthly),
      'Finance fee/mo   : ' + fm(r.finMonthly),
      'Monthly lease    : ' + fm(r.monthlyPayment),
      'Total payments   : ' + fm(r.totalLeasePaid)
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('40000, 38000, 58%, 0.0025, 36');
  assert.equal(r.residual, 23200); assert.equal(r.equivAprPct, 6);
  assert.ok(Math.abs(r.monthlyPayment - ((38000 - 23200) / 36 + (38000 + 23200) * 0.0025)) < 1e-9);
  assert.throws(() => calculate('40000, 20000, 60%, 0.002, 36'), /cannot exceed/);`
  },
  {
    rank: 713, id: 'fuel-trip-cost', name: 'Fuel & road trip cost calculator', icon: 'tag',
    description: 'Estimate fuel volume, total trip cost, and cost per mile/km for MPG or L/100km vehicles.',
    tags: 'fuel trip cost gas mpg l/100km road trip driving mileage calculator',
    sample: '350, 32, 3.65', modes: ['US (miles, MPG, $/gal)', 'Metric (km, L/100km, $/L)'],
    placeholder: 'Enter "distance, efficiency, fuelPrice" (optional 4th: passengers)…',
    body: `
  function calculate(input, mode = 'US (miles, MPG, $/gal)') {
    const t = checkStr(input, 'Enter "distance, efficiency, fuelPrice" (e.g., 350, 32, 3.65).');
    const [dist, eff, price, pax = 1] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "distance, efficiency, fuelPrice" (optional passengers).');
    if (dist < 0 || eff <= 0 || price < 0 || !Number.isInteger(pax) || pax < 1) throw new Error('Distance/price must be >= 0, efficiency > 0, passengers integer >= 1.');
    const metric = mode.startsWith('Metric');
    const fuelNeeded = metric ? cz((dist * eff) / 100) : cz(dist / eff);
    const totalCost = cz(fuelNeeded * price);
    const costPerDist = dist > 0 ? cz(totalCost / dist) : 0;
    return { mode, dist, fuelNeeded, unit: metric ? 'L' : 'gal', distUnit: metric ? 'km' : 'mi', totalCost, costPerPerson: cz(totalCost / pax), costPerDist };
  }
  function format(input, mode = 'US (miles, MPG, $/gal)') {
    const r = calculate(input, mode);
    return [
      'Fuel needed      : ' + fmt(r.fuelNeeded, 3) + ' ' + r.unit,
      'Total fuel cost  : ' + fm(r.totalCost),
      'Cost per ' + r.distUnit.padEnd(7) + ' : ' + fm(r.costPerDist) + '/' + r.distUnit,
      'Per passenger    : ' + fm(r.costPerPerson)
    ].join('\\n');
  }`,
    testBody: `  const us = calculate('320, 32, 3.50, 2');
  assert.equal(us.fuelNeeded, 10); assert.equal(us.totalCost, 35); assert.equal(us.costPerPerson, 17.5);
  const m = calculate('200, 7.5, 1.80', 'Metric (km, L/100km, $/L)');
  assert.equal(m.fuelNeeded, 15); assert.equal(m.totalCost, 27);
  assert.equal(Object.is(calculate('-0, 30, 3').totalCost, 0), true);`
  },
  {
    rank: 714, id: 'ev-charging-cost', name: 'EV charging time & cost calculator', icon: 'tag',
    description: 'Estimate electric vehicle charging energy (kWh), cost, and charge time accounting for charger efficiency.',
    tags: 'ev charging cost electric vehicle battery kwh charger time efficiency calculator',
    sample: '75, 20%, 80%, 0.15, 7.2', modes: ['EV Charge Session'],
    placeholder: 'Enter "batteryKwh, startSoc%, endSoc%, ratePerKwh" (optional 5th: chargerKw, 6th: eff%)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "batteryKwh, startSoc%, endSoc%, ratePerKwh" (optional: chargerKw, eff%).');
    const [cap, startSoc, endSoc, rate, kw = 7.2, effPct = 90] = parseNums(t, 4, 6, 'Enter 4 to 6 values: "batteryKwh, startSoc%, endSoc%, ratePerKwh, chargerKw, eff%".');
    if (cap <= 0 || startSoc < 0 || endSoc > 100 || endSoc <= startSoc || rate < 0 || kw <= 0 || effPct <= 0 || effPct > 100) {
      throw new Error('Check ranges: battery/kW > 0, 0 <= start < end <= 100%, efficiency in (0, 100%].');
    }
    const addedKwh = cz(cap * ((endSoc - startSoc) / 100));
    const wallKwh = cz(addedKwh / (effPct / 100));
    const cost = cz(wallKwh * rate);
    const hours = cz(wallKwh / kw);
    return { addedKwh, wallKwh, cost, hours, minutes: cz(hours * 60), effPct, chargerKw: kw };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Energy to battery: ' + fmt(r.addedKwh, 3) + ' kWh',
      'Wall energy drawn: ' + fmt(r.wallKwh, 3) + ' kWh (' + fmt(r.effPct, 1) + '% eff.)',
      'Charging cost    : ' + fm(r.cost),
      'Estimated time   : ' + fmt(r.hours, 2) + ' hrs (' + fmt(r.minutes, 0) + ' min @ ' + fmt(r.chargerKw, 2) + ' kW)'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('75, 20%, 80%, 0.15, 7.2, 90%');
  assert.equal(r.addedKwh, 45); assert.equal(r.wallKwh, 50); assert.equal(r.cost, 7.5);
  assert.throws(() => calculate('75, 80%, 20%, 0.15'), /Check ranges/);`
  },
  {
    rank: 715, id: 'saas-mrr-arr', name: 'SaaS MRR, ARR & ARPU calculator', icon: 'tag',
    description: 'Compute Monthly Recurring Revenue (MRR), Annual Run Rate (ARR), net new MRR, and ARPU.',
    tags: 'saas mrr arr arpu subscription revenue startup metrics business calculator',
    sample: '250, 49, 15, 5', modes: ['MRR & ARR Snapshot'],
    placeholder: 'Enter "customers, avgMonthlyPrice" (optional: newCust, churnedCust)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "customers, avgMonthlyPrice" (optional: newCust, churnedCust).');
    const [cust, arpu, added = 0, churned = 0] = parseNums(t, 2, 4, 'Enter 2 to 4 values: "customers, arpu, newCust, churnedCust".');
    if (cust < 0 || arpu < 0 || added < 0 || churned < 0) throw new Error('Inputs cannot be negative.');
    const mrr = cz(cust * arpu), arr = cz(mrr * 12);
    const netNewCust = cz(added - churned), netNewMrr = cz(netNewCust * arpu);
    const nextMrr = cz(Math.max(0, mrr + netNewMrr));
    return { customers: cust, arpu, mrr, arr, netNewMrr, nextMonthMrr: nextMrr, nextMonthArr: cz(nextMrr * 12) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Current MRR      : ' + fm(r.mrr) + ' (' + fmt(r.customers, 0) + ' × ' + fm(r.arpu) + ')',
      'Current ARR      : ' + fm(r.arr),
      'Net new MRR      : ' + (r.netNewMrr >= 0 ? '+' : '') + fm(r.netNewMrr),
      'Next month MRR   : ' + fm(r.nextMonthMrr) + ' (ARR ' + fm(r.nextMonthArr) + ')'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('250, 49, 15, 5');
  assert.equal(r.mrr, 12250); assert.equal(r.arr, 147000); assert.equal(r.netNewMrr, 490);
  assert.equal(Object.is(calculate('-0, 49').mrr, 0), true);
  assert.throws(() => calculate('-5, 49'), /cannot be negative/);`
  },
  {
    rank: 716, id: 'churn-rate-calc', name: 'Customer churn & retention calculator', icon: 'percent',
    description: 'Calculate monthly churn rate, annualized compound churn, retention rate, and average customer lifetime.',
    tags: 'churn rate retention customer lifetime saas subscription analytics calculator',
    sample: '500, 15', modes: ['Monthly Churn'],
    placeholder: 'Enter "startingCustomers, lostCustomers" (e.g., 500, 15)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "startingCustomers, lostCustomers" (e.g., 500, 15).');
    const [start, lost] = parseNums(t, 2, 2, 'Enter 2 values: "startingCustomers, lostCustomers".');
    if (start <= 0 || lost < 0 || lost > start) throw new Error('Starting customers must be > 0 and 0 <= lost <= starting.');
    const monthlyChurnPct = cz((lost / start) * 100);
    const retentionPct = cz(100 - monthlyChurnPct);
    const annualChurnPct = cz((1 - Math.pow(1 - lost / start, 12)) * 100);
    const avgLifetimeMonths = lost > 0 ? cz(start / lost) : null;
    return { start, lost, monthlyChurnPct, retentionPct, annualChurnPct, avgLifetimeMonths };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Monthly churn    : ' + fmt(r.monthlyChurnPct, 4) + '%',
      'Monthly retention: ' + fmt(r.retentionPct, 4) + '%',
      'Annualized churn : ' + fmt(r.annualChurnPct, 4) + '%',
      'Avg lifetime     : ' + (r.avgLifetimeMonths === null ? '∞ (0% churn)' : fmt(r.avgLifetimeMonths, 2) + ' months')
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('500, 15');
  assert.equal(r.monthlyChurnPct, 3); assert.equal(r.retentionPct, 97);
  assert.ok(Math.abs(r.avgLifetimeMonths - 500 / 15) < 1e-9);
  assert.equal(Object.is(calculate('500, -0').monthlyChurnPct, 0), true);
  assert.throws(() => calculate('100, 120'), /0 <= lost <= starting/);`
  },
  {
    rank: 717, id: 'ltv-cac-ratio', name: 'LTV : CAC ratio & payback calculator', icon: 'percent',
    description: 'Compute customer Lifetime Value (LTV), LTV:CAC ratio, and CAC payback months for SaaS unit economics.',
    tags: 'ltv cac ratio customer acquisition cost payback saas unit economics calculator',
    sample: '80, 75%, 3%, 600', modes: ['From ARPU, Margin%, Churn%, CAC'],
    placeholder: 'Enter "arpuMonthly, grossMargin%, monthlyChurn%, cac"…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "arpuMonthly, grossMargin%, monthlyChurn%, cac" (e.g., 80, 75%, 3%, 600).');
    const [arpu, gmPct, churnPct, cac] = parseNums(t, 4, 4, 'Enter 4 values: "arpuMonthly, grossMargin%, monthlyChurn%, cac".');
    if (arpu <= 0 || gmPct <= 0 || gmPct > 100 || churnPct <= 0 || churnPct > 100 || cac <= 0) {
      throw new Error('ARPU and CAC must be > 0; gross margin and churn in (0%, 100%].');
    }
    const monthlyGrossProfit = cz(arpu * (gmPct / 100));
    const ltv = cz(monthlyGrossProfit / (churnPct / 100));
    const ratio = cz(ltv / cac);
    const paybackMonths = cz(cac / monthlyGrossProfit);
    const health = ratio >= 3 ? 'Strong (>= 3:1 benchmark)' : ratio >= 1 ? 'Marginal (1:1–3:1)' : 'Unsustainable (< 1:1)';
    return { arpu, gmPct, churnPct, cac, monthlyGrossProfit, ltv, ratio, paybackMonths, health };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Customer LTV     : ' + fm(r.ltv),
      'CAC              : ' + fm(r.cac),
      'LTV : CAC ratio  : ' + fmt(r.ratio, 2) + ' : 1',
      'CAC payback      : ' + fmt(r.paybackMonths, 2) + ' months',
      'Unit economics   : ' + r.health
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('80, 75%, 3%, 600');
  assert.equal(r.monthlyGrossProfit, 60); assert.equal(r.ltv, 2000);
  assert.equal(r.paybackMonths, 10); assert.ok(Math.abs(r.ratio - 2000 / 600) < 1e-9);
  assert.throws(() => calculate('80, 75%, 0%, 600'), /churn/);`
  },
  {
    rank: 718, id: 'conversion-rate-calc', name: 'Conversion rate calculator', icon: 'percent',
    description: 'Calculate funnel conversion rate (CVR %), visitors per conversion, and optional revenue per visitor.',
    tags: 'conversion rate cvr funnel visitors ecommerce marketing analytics calculator',
    sample: '4500, 135, 65', modes: ['Conversion Rate'],
    placeholder: 'Enter "visitors, conversions" (optional 3rd: avgOrderValue)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "visitors, conversions" (optional 3rd: avgOrderValue), e.g., 4500, 135, 65.');
    const [visitors, conv, aov = 0] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "visitors, conversions" (optional avgOrderValue).');
    if (visitors <= 0 || conv < 0 || aov < 0) throw new Error('Visitors must be > 0 and conversions/AOV >= 0.');
    const cvrPct = cz((conv / visitors) * 100);
    const totalRev = cz(conv * aov);
    const rpv = cz(totalRev / visitors);
    return { visitors, conversions: conv, cvrPct, visitorsPerConv: conv > 0 ? cz(visitors / conv) : null, totalRevenue: totalRev, revenuePerVisitor: rpv };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Conversion rate  : ' + fmt(r.cvrPct, 4) + '% (' + fmt(r.conversions, 0) + ' / ' + fmt(r.visitors, 0) + ')',
      'Visitors / conv. : ' + (r.visitorsPerConv === null ? 'N/A' : fmt(r.visitorsPerConv, 2))
    ];
    if (r.totalRevenue > 0) lines.push('Total revenue    : ' + fm(r.totalRevenue), 'Rev. per visitor : ' + fm(r.revenuePerVisitor));
    return lines.join('\\n');
  }`,
    testBody: `  const r = calculate('4500, 135, 65');
  assert.equal(r.cvrPct, 3); assert.equal(r.totalRevenue, 8775); assert.equal(r.revenuePerVisitor, 1.95);
  assert.equal(Object.is(calculate('1000, -0').cvrPct, 0), true);
  assert.throws(() => calculate('0, 10'), /Visitors must be > 0/);`
  },
  {
    rank: 719, id: 'cpc-cpm-ctr-calc', name: 'CPC, CPM & CTR ad calculator', icon: 'percent',
    description: 'Compute Cost Per Click (CPC), Cost Per Mille (CPM), and Click-Through Rate (CTR %) from ad metrics.',
    tags: 'cpc cpm ctr ad spend impressions clicks digital marketing advertising calculator',
    sample: '1200, 80000, 1600', modes: ['From Spend, Impressions, Clicks'],
    placeholder: 'Enter "adSpend, impressions, clicks" (e.g., 1200, 80000, 1600)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "adSpend, impressions, clicks" (e.g., 1200, 80000, 1600).');
    const [spend, imps, clicks] = parseNums(t, 3, 3, 'Enter 3 values: "adSpend, impressions, clicks".');
    if (spend < 0 || imps <= 0 || clicks < 0) throw new Error('Impressions must be > 0 and spend/clicks >= 0.');
    const cpm = cz((spend / imps) * 1000);
    const ctrPct = cz((clicks / imps) * 100);
    const cpc = clicks > 0 ? cz(spend / clicks) : null;
    return { spend, impressions: imps, clicks, cpm, ctrPct, cpc };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'CPM (per 1k imp) : ' + fm(r.cpm),
      'CTR              : ' + fmt(r.ctrPct, 4) + '%',
      'CPC (per click)  : ' + (r.cpc === null ? 'N/A (0 clicks)' : fm(r.cpc))
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('1200, 80000, 1600');
  assert.equal(r.cpm, 15); assert.equal(r.ctrPct, 2); assert.equal(r.cpc, 0.75);
  assert.equal(Object.is(calculate('-0, 1000, 0').cpm, 0), true);
  assert.throws(() => calculate('100, 0, 10'), /Impressions must be > 0/);`
  },
  {
    rank: 720, id: 'roas-calculator', name: 'ROAS & break-even ROAS calculator', icon: 'percent',
    description: 'Calculate Return on Ad Spend (ROAS), net ad profit, and break-even ROAS from product gross margin.',
    tags: 'roas return on ad spend break even margin ecommerce marketing calculator',
    sample: '15000, 3000, 40%', modes: ['ROAS Analysis'],
    placeholder: 'Enter "adRevenue, adSpend" (optional 3rd: grossMargin%)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "adRevenue, adSpend" (optional 3rd: grossMargin%), e.g., 15000, 3000, 40%.');
    const [rev, spend, marginPct = 0] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "adRevenue, adSpend" (optional grossMargin%).');
    if (rev < 0 || spend <= 0 || marginPct < 0 || marginPct > 100) throw new Error('Ad spend must be > 0, revenue >= 0, margin in [0%, 100%].');
    const roas = cz(rev / spend), roasPct = cz(roas * 100);
    const breakEvenRoas = marginPct > 0 ? cz(100 / marginPct) : null;
    const netProfit = marginPct > 0 ? cz(rev * (marginPct / 100) - spend) : cz(rev - spend);
    return { revenue: rev, adSpend: spend, roas, roasPct, marginPct, breakEvenRoas, netProfit };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'ROAS             : ' + fmt(r.roas, 3) + '× (' + fmt(r.roasPct, 1) + '%)',
      'Net contribution : ' + fm(r.netProfit)
    ];
    if (r.breakEvenRoas !== null) lines.push('Break-even ROAS  : ' + fmt(r.breakEvenRoas, 3) + '× (@ ' + fmt(r.marginPct, 1) + '% margin)');
    return lines.join('\\n');
  }`,
    testBody: `  const r = calculate('15000, 3000, 40%');
  assert.equal(r.roas, 5); assert.equal(r.breakEvenRoas, 2.5); assert.equal(r.netProfit, 3000);
  assert.equal(Object.is(calculate('-0, 1000').roas, 0), true);
  assert.throws(() => calculate('5000, 0'), /Ad spend must be > 0/);`
  },
  {
    rank: 721, id: 'stripe-fee-calc', name: 'Stripe payment fee calculator', icon: 'tag',
    description: 'Compute Stripe processing fees (2.9% + $0.30 default), net payout, and reverse charge to net a target.',
    tags: 'stripe fee payment processing merchant ecommerce net payout charge calculator',
    sample: '100', modes: ['Standard US Card (2.9% + 0.30)', 'International (+1.5% = 4.4% + 0.30)', 'Target Net → Gross Charge'],
    placeholder: 'Enter "amount" (optional: customRate%, fixedFee), e.g., 100…',
    body: `
  function calculate(input, mode = 'Standard US Card (2.9% + 0.30)') {
    const t = checkStr(input, 'Enter transaction amount (e.g., 100 or 100, 2.9%, 0.30).');
    const nums = parseNums(t, 1, 3, 'Enter 1 to 3 values: "amount" (optional rate%, fixedFee).');
    const amount = nums[0];
    const ratePct = nums[1] ?? (mode.startsWith('International') ? 4.4 : 2.9);
    const fixed = nums[2] ?? 0.30;
    if (amount < 0 || ratePct < 0 || ratePct >= 100 || fixed < 0) throw new Error('Amount/fixed must be >= 0 and rate in [0%, 100%).');
    if (mode === 'Target Net → Gross Charge') {
      const gross = amount === 0 ? 0 : cz((amount + fixed) / (1 - ratePct / 100));
      const fee = cz(gross - amount);
      return { mode, gross, fee, net: amount, ratePct, fixed, effectivePct: gross > 0 ? cz((fee / gross) * 100) : 0 };
    }
    const fee = amount === 0 ? 0 : cz(amount * (ratePct / 100) + fixed);
    const net = cz(amount - fee);
    return { mode, gross: amount, fee, net, ratePct, fixed, effectivePct: amount > 0 ? cz((fee / amount) * 100) : 0 };
  }
  function format(input, mode = 'Standard US Card (2.9% + 0.30)') {
    const r = calculate(input, mode);
    return [
      'Gross charge     : ' + fm(r.gross),
      'Stripe fee       : ' + fm(r.fee) + ' (' + fmt(r.ratePct, 2) + '% + ' + fm(r.fixed) + ')',
      'Net received     : ' + fm(r.net),
      'Effective fee    : ' + fmt(r.effectivePct, 3) + '%'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('100');
  assert.ok(Math.abs(r.fee - 3.2) < 1e-9); assert.ok(Math.abs(r.net - 96.8) < 1e-9);
  const rev = calculate('100', 'Target Net → Gross Charge');
  assert.ok(Math.abs(rev.gross * (1 - 0.029) - 0.30 - 100) < 1e-9);
  assert.equal(Object.is(calculate('-0').fee, 0), true);`
  },
  {
    rank: 722, id: 'paypal-fee-calc', name: 'PayPal fee calculator', icon: 'tag',
    description: 'Estimate PayPal commercial fees (3.49% + $0.49 or 2.99% + $0.49), net payout, and reverse invoice total.',
    tags: 'paypal fee merchant invoice payout reverse fee ecommerce calculator',
    sample: '100', modes: ['Standard Checkout (3.49% + 0.49)', 'Goods & Services (2.99% + 0.49)', 'Target Net → Invoice Amount'],
    placeholder: 'Enter "amount" (optional: customRate%, fixedFee), e.g., 100…',
    body: `
  function calculate(input, mode = 'Standard Checkout (3.49% + 0.49)') {
    const t = checkStr(input, 'Enter transaction amount (e.g., 100).');
    const nums = parseNums(t, 1, 3, 'Enter 1 to 3 values: "amount" (optional rate%, fixedFee).');
    const amount = nums[0];
    const ratePct = nums[1] ?? (mode.startsWith('Goods') ? 2.99 : 3.49);
    const fixed = nums[2] ?? 0.49;
    if (amount < 0 || ratePct < 0 || ratePct >= 100 || fixed < 0) throw new Error('Amount/fixed must be >= 0 and rate in [0%, 100%).');
    if (mode === 'Target Net → Invoice Amount') {
      const gross = amount === 0 ? 0 : cz((amount + fixed) / (1 - ratePct / 100));
      const fee = cz(gross - amount);
      return { mode, gross, fee, net: amount, ratePct, fixed, effectivePct: gross > 0 ? cz((fee / gross) * 100) : 0 };
    }
    const fee = amount === 0 ? 0 : cz(amount * (ratePct / 100) + fixed);
    return { mode, gross: amount, fee, net: cz(amount - fee), ratePct, fixed, effectivePct: amount > 0 ? cz((fee / amount) * 100) : 0 };
  }
  function format(input, mode = 'Standard Checkout (3.49% + 0.49)') {
    const r = calculate(input, mode);
    return [
      'Gross invoice    : ' + fm(r.gross),
      'PayPal fee       : ' + fm(r.fee) + ' (' + fmt(r.ratePct, 2) + '% + ' + fm(r.fixed) + ')',
      'Net payout       : ' + fm(r.net),
      'Effective fee    : ' + fmt(r.effectivePct, 3) + '%'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('100');
  assert.ok(Math.abs(r.fee - 3.98) < 1e-9); assert.ok(Math.abs(r.net - 96.02) < 1e-9);
  const rev = calculate('100', 'Target Net → Invoice Amount');
  assert.ok(Math.abs(rev.gross * (1 - 0.0349) - 0.49 - 100) < 1e-9);
  assert.equal(Object.is(calculate('-0').fee, 0), true);`
  },
  {
    rank: 723, id: 'ebay-margin-calc', name: 'eBay seller profit & fee calculator', icon: 'tag',
    description: 'Compute eBay final value fee, per-order fee, shipping cost, net profit, and margin percentage.',
    tags: 'ebay fee profit margin seller marketplace shipping reseller ecommerce calculator',
    sample: '85, 35, 8, 13.25%', modes: ['eBay Profit Breakdown'],
    placeholder: 'Enter "soldPrice, itemCost, shippingCost" (optional: fee%, fixedFee)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "soldPrice, itemCost, shippingCost" (optional: fee%, fixedFee), e.g., 85, 35, 8, 13.25%.');
    const [sold, cost, ship = 0, feePct = 13.25, fixed = 0.30] = parseNums(t, 2, 5, 'Enter 2 to 5 values: "soldPrice, itemCost, shippingCost, fee%, fixedFee".');
    if (sold <= 0 || cost < 0 || ship < 0 || feePct < 0 || feePct > 100 || fixed < 0) throw new Error('Sold price must be > 0 and costs/fees >= 0.');
    const fee = cz(sold * (feePct / 100) + fixed);
    const netProfit = cz(sold - cost - ship - fee);
    const marginPct = cz((netProfit / sold) * 100);
    const roiPct = cost + ship > 0 ? cz((netProfit / (cost + ship)) * 100) : null;
    return { sold, cost, ship, fee, netProfit, marginPct, roiPct };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Sold price       : ' + fm(r.sold),
      'Marketplace fees : ' + fm(r.fee),
      'Item + shipping  : ' + fm(r.cost + r.ship),
      'Net profit       : ' + fm(r.netProfit) + ' (' + fmt(r.marginPct, 2) + '% margin)',
      'ROI on cost      : ' + (r.roiPct === null ? 'N/A' : fmt(r.roiPct, 2) + '%')
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('100, 40, 10, 13%, 0.30');
  assert.equal(r.fee, 13.3); assert.equal(r.netProfit, 36.7); assert.equal(r.marginPct, 36.7);
  assert.throws(() => calculate('0, 10'), /Sold price must be > 0/);`
  },
  {
    rank: 724, id: 'markup-to-margin', name: 'Markup ↔ gross margin converter', icon: 'percent',
    description: 'Convert between cost markup percentage, gross profit margin percentage, and price multiplier.',
    tags: 'markup margin multiplier pricing retail wholesale profit business calculator',
    sample: '50%', modes: ['Markup % → Margin %', 'Margin % → Markup %'],
    placeholder: 'Enter percentage (e.g., 50% markup or 33.33% margin)…',
    body: `
  function calculate(input, mode = 'Markup % → Margin %') {
    const t = checkStr(input, 'Enter a percentage (e.g., 50%).');
    const [pct] = parseNums(t, 1, 1, 'Enter 1 percentage value.');
    if (mode === 'Margin % → Markup %') {
      if (pct < 0 || pct >= 100) throw new Error('Gross margin must be in [0%, 100%).');
      const markupPct = cz((pct / (100 - pct)) * 100);
      return { mode, marginPct: pct, markupPct, multiplier: cz(1 + markupPct / 100) };
    }
    if (pct < 0) throw new Error('Markup cannot be negative.');
    const marginPct = cz((pct / (100 + pct)) * 100);
    return { mode, markupPct: pct, marginPct, multiplier: cz(1 + pct / 100) };
  }
  function format(input, mode = 'Markup % → Margin %') {
    const r = calculate(input, mode);
    return [
      'Markup on cost   : ' + fmt(r.markupPct, 4) + '%',
      'Gross margin     : ' + fmt(r.marginPct, 4) + '%',
      'Price multiplier : ' + fmt(r.multiplier, 4) + '× cost'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('50%');
  assert.ok(Math.abs(r.marginPct - 100 / 3) < 1e-9); assert.equal(r.multiplier, 1.5);
  const rev = calculate('25%', 'Margin % → Markup %');
  assert.ok(Math.abs(rev.markupPct - 100 / 3) < 1e-9);
  assert.equal(Object.is(calculate('-0').marginPct, 0), true);
  assert.throws(() => calculate('100%', 'Margin % → Markup %'), /0%.*100%/);`
  },
  {
    rank: 725, id: 'inventory-turnover', name: 'Inventory turnover & DIO calculator', icon: 'percent',
    description: 'Compute annual inventory turnover ratio and Days Inventory Outstanding (DIO) from COGS and stock.',
    tags: 'inventory turnover dio days sales stock cogs supply chain retail accounting calculator',
    sample: '450000, 75000', modes: ['COGS & Average Inventory', 'COGS, Begin Inv., End Inv.'],
    placeholder: 'Enter "cogs, avgInventory" or "cogs, beginInv, endInv"…',
    body: `
  function calculate(input, mode = 'COGS & Average Inventory') {
    const t = checkStr(input, 'Enter "cogs, avgInventory" (e.g., 450000, 75000).');
    const nums = parseNums(t, 2, 3, 'Enter 2 values ("cogs, avgInv") or 3 values ("cogs, beginInv, endInv").');
    const cogs = nums[0];
    const avgInv = nums.length === 3 ? cz((nums[1] + nums[2]) / 2) : nums[1];
    if (cogs < 0 || avgInv <= 0) throw new Error('COGS must be >= 0 and average inventory > 0.');
    const turnover = cz(cogs / avgInv);
    const dio = turnover > 0 ? cz(365 / turnover) : null;
    return { mode, cogs, avgInventory: avgInv, turnover, dioDays: dio };
  }
  function format(input, mode = 'COGS & Average Inventory') {
    const r = calculate(input, mode);
    return [
      'Annual COGS      : ' + fm(r.cogs),
      'Avg inventory    : ' + fm(r.avgInventory),
      'Turnover ratio   : ' + fmt(r.turnover, 4) + '× / year',
      'Days inv. (DIO)  : ' + (r.dioDays === null ? 'N/A (0 COGS)' : fmt(r.dioDays, 2) + ' days')
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('450000, 75000');
  assert.equal(r.turnover, 6); assert.ok(Math.abs(r.dioDays - 365 / 6) < 1e-9);
  const r3 = calculate('450000, 50000, 100000', 'COGS, Begin Inv., End Inv.');
  assert.equal(r3.avgInventory, 75000); assert.equal(r3.turnover, 6);
  assert.equal(Object.is(calculate('-0, 1000').turnover, 0), true);`
  },

  /* ==========================================================================
   * GROUP 2: MATH & STATISTICS (Ranks 726–750)
   * ======================================================================== */
  {
    rank: 726, id: 'cubic-solver', name: 'Cubic equation solver (ax³+bx²+cx+d=0)', icon: 'percent',
    description: 'Solve any cubic equation ax³ + bx² + cx + d = 0 for all 3 real or complex roots via Cardano/Vieta.',
    tags: 'cubic equation solver polynomial roots cardano discriminant algebra math calculator',
    sample: '1, -6, 11, -6', modes: ['Solve Cubic'],
    placeholder: 'Enter coefficients "a, b, c, d" for ax³ + bx² + cx + d = 0…',
    body: `
  const clean = n => (Math.abs(n) < 1e-11 ? 0 : cz(n));
  function calculate(input) {
    const t = checkStr(input, 'Enter coefficients "a, b, c, d" (e.g., 1, -6, 11, -6).');
    const [a, b, c, d] = parseNums(t, 4, 4, 'Enter 4 coefficients: "a, b, c, d".');
    if (a === 0) throw new Error('Leading coefficient a must be non-zero for a cubic equation.');
    const p = (3 * a * c - b * b) / (3 * a * a);
    const q = (2 * b * b * b - 9 * a * b * c + 27 * a * a * d) / (27 * a * a * a);
    const disc = (q * q) / 4 + (p * p * p) / 27;
    const shift = -b / (3 * a);
    let realRoots = [], complexRoots = [];
    if (disc > 1e-12) {
      const s = Math.sqrt(disc);
      const u = Math.cbrt(-q / 2 + s), v = Math.cbrt(-q / 2 - s);
      const x1 = clean(u + v + shift);
      const re = clean(-(u + v) / 2 + shift), im = clean(((u - v) * Math.sqrt(3)) / 2);
      realRoots = [x1];
      complexRoots = [[re, Math.abs(im)], [re, -Math.abs(im)]];
    } else if (Math.abs(disc) <= 1e-12) {
      if (Math.abs(p) < 1e-12 && Math.abs(q) < 1e-12) {
        realRoots = [clean(shift), clean(shift), clean(shift)];
      } else {
        const u = Math.cbrt(-q / 2);
        realRoots = [clean(2 * u + shift), clean(-u + shift), clean(-u + shift)].sort((x, y) => x - y);
      }
    } else {
      const r = Math.sqrt((-p * p * p) / 27);
      const phi = Math.acos(Math.max(-1, Math.min(1, -q / (2 * r))));
      const m = 2 * Math.cbrt(r);
      realRoots = [
        clean(m * Math.cos(phi / 3) + shift),
        clean(m * Math.cos((phi + 2 * Math.PI) / 3) + shift),
        clean(m * Math.cos((phi + 4 * Math.PI) / 3) + shift)
      ].sort((x, y) => x - y);
    }
    return { a, b, c, d, discriminant: clean(-4 * p * p * p - 27 * q * q), realRoots, complexRoots };
  }
  function format(input) {
    const r = calculate(input);
    const lines = ['Depressed Δ      : ' + fmt(r.discriminant, 6), 'Real roots       : ' + r.realRoots.map(x => fmt(x, 6)).join(', ')];
    if (r.complexRoots.length) {
      const [re, im] = r.complexRoots[0];
      lines.push('Complex pair     : ' + fmt(re, 6) + ' ± ' + fmt(im, 6) + 'i');
    }
    return lines.join('\\n');
  }`,
    testBody: `  const r3 = calculate('1, -6, 11, -6');
  assert.equal(r3.realRoots.length, 3);
  assert.ok(Math.abs(r3.realRoots[0] - 1) < 1e-9 && Math.abs(r3.realRoots[1] - 2) < 1e-9 && Math.abs(r3.realRoots[2] - 3) < 1e-9);
  const rc = calculate('1, 0, 0, -8');
  assert.equal(rc.realRoots.length, 1); assert.ok(Math.abs(rc.realRoots[0] - 2) < 1e-9);
  assert.equal(rc.complexRoots.length, 2);
  assert.throws(() => calculate('0, 1, 2, 3'), /non-zero/);`
  },
  {
    rank: 727, id: 'linear-system-2x2', name: '2×2 linear system solver', icon: 'percent',
    description: 'Solve two linear equations a1x + b1y = c1 and a2x + b2y = c2 via Cramer’s rule.',
    tags: 'linear system 2x2 simultaneous equations cramer rule algebra math calculator',
    sample: '2, 3, 13\n4, -1, 5', modes: ['Solve (x, y)'],
    placeholder: 'Enter "a1, b1, c1, a2, b2, c2" for a1x+b1y=c1, a2x+b2y=c2…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter 6 coefficients "a1, b1, c1, a2, b2, c2" (e.g., 2, 3, 13, 4, -1, 5).');
    const [a1, b1, c1, a2, b2, c2] = parseNums(t, 6, 6, 'Enter 6 numbers: "a1, b1, c1, a2, b2, c2".');
    const det = cz(a1 * b2 - a2 * b1);
    const detX = cz(c1 * b2 - c2 * b1), detY = cz(a1 * c2 - a2 * c1);
    if (Math.abs(det) < 1e-12) {
      const status = Math.abs(detX) < 1e-12 && Math.abs(detY) < 1e-12 ? 'Infinitely many solutions (dependent)' : 'No solution (parallel lines)';
      return { unique: false, det: 0, x: null, y: null, status };
    }
    return { unique: true, det, x: cz(detX / det), y: cz(detY / det), status: 'Unique solution' };
  }
  function format(input) {
    const r = calculate(input);
    if (!r.unique) return 'Determinant      : 0\\nResult           : ' + r.status;
    return ['Determinant (D)  : ' + fmt(r.det, 6), 'x                : ' + fmt(r.x, 6), 'y                : ' + fmt(r.y, 6)].join('\\n');
  }`,
    testBody: `  const r = calculate('2, 3, 13\\n4, -1, 5');
  assert.equal(r.x, 2); assert.equal(r.y, 3);
  const par = calculate('1, 2, 3, 2, 4, 7');
  assert.equal(par.unique, false); assert.match(par.status, /No solution/);`
  },
  {
    rank: 728, id: 'arithmetic-series', name: 'Arithmetic sequence & series calculator', icon: 'percent',
    description: 'Compute the Nth term a_n and partial sum S_n of an arithmetic progression.',
    tags: 'arithmetic sequence series progression nth term sum algebra math calculator',
    sample: '3, 5, 10', modes: ['Nth Term & Sum'],
    placeholder: 'Enter "firstTerm_a1, commonDiff_d, n" (e.g., 3, 5, 10)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "a1, d, n" (e.g., 3, 5, 10).');
    const [a1, d, n] = parseNums(t, 3, 3, 'Enter 3 values: "firstTerm, commonDiff, n".');
    if (!Number.isInteger(n) || n < 1 || n > 1e9) throw new Error('Term count n must be an integer between 1 and 1,000,000,000.');
    const an = cz(a1 + (n - 1) * d);
    const sum = cz((n / 2) * (a1 + an));
    const preview = [];
    for (let k = 0; k < Math.min(n, 8); k++) preview.push(cz(a1 + k * d));
    return { a1, d, n, nthTerm: an, sum, preview };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Nth term (a_' + r.n + ') : ' + fmt(r.nthTerm, 6),
      'Sum (S_' + r.n + ')      : ' + fmt(r.sum, 6),
      'First terms      : ' + r.preview.map(x => fmt(x, 4)).join(', ') + (r.n > 8 ? ', …' : '')
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('3, 5, 10');
  assert.equal(r.nthTerm, 48); assert.equal(r.sum, 255);
  assert.equal(Object.is(calculate('-0, 0, 5').sum, 0), true);
  assert.throws(() => calculate('1, 2, 0'), /between 1/);`
  },
  {
    rank: 729, id: 'geometric-series', name: 'Geometric sequence & series calculator', icon: 'percent',
    description: 'Calculate Nth term, partial sum S_n, and infinite sum S_∞ (when |r| < 1) of a geometric series.',
    tags: 'geometric sequence series ratio infinite sum convergence algebra math calculator',
    sample: '2, 0.5, 10', modes: ['Geometric Series'],
    placeholder: 'Enter "firstTerm_a1, ratio_r, n" (e.g., 2, 0.5, 10)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "a1, r, n" (e.g., 2, 0.5, 10).');
    const [a1, r, n] = parseNums(t, 3, 3, 'Enter 3 values: "firstTerm, ratio, n".');
    if (!Number.isInteger(n) || n < 1 || n > 1000) throw new Error('Term count n must be an integer between 1 and 1,000.');
    const an = cz(a1 * Math.pow(r, n - 1));
    const sum = r === 1 ? cz(a1 * n) : cz(a1 * ((1 - Math.pow(r, n)) / (1 - r)));
    if (!Number.isFinite(an) || !Number.isFinite(sum)) throw new Error('Series overflows finite floating-point range.');
    const infiniteSum = Math.abs(r) < 1 ? cz(a1 / (1 - r)) : null;
    return { a1, r, n, nthTerm: an, sum, infiniteSum };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Nth term (a_' + r.n + ') : ' + fmt(r.nthTerm, 6),
      'Partial sum S_n  : ' + fmt(r.sum, 6),
      'Infinite sum S_∞ : ' + (r.infiniteSum === null ? 'Diverges (|r| >= 1)' : fmt(r.infiniteSum, 6))
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('2, 0.5, 4');
  assert.equal(r.nthTerm, 0.25); assert.equal(r.sum, 3.75); assert.equal(r.infiniteSum, 4);
  assert.equal(calculate('3, 1, 5').sum, 15);
  assert.throws(() => calculate('2, 2, 0'), /between 1/);`
  },
  {
    rank: 730, id: 'binomial-prob', name: 'Binomial probability calculator', icon: 'percent',
    description: 'Compute exact binomial PMF P(X = k), cumulative CDF P(X <= k), P(X >= k), mean, and variance.',
    tags: 'binomial distribution probability pmf cdf trials statistics math calculator',
    sample: '10, 3, 0.5', modes: ['Binomial Distribution'],
    placeholder: 'Enter "trials_n, successes_k, prob_p" (e.g., 10, 3, 0.5)…',
    body: `
  function logFact(m) { let s = 0; for (let i = 2; i <= m; i++) s += Math.log(i); return s; }
  function pmf(n, k, p) {
    if (p === 0) return k === 0 ? 1 : 0;
    if (p === 1) return k === n ? 1 : 0;
    return Math.exp(logFact(n) - logFact(k) - logFact(n - k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter "n, k, p" (e.g., 10, 3, 0.5).');
    const [n, k, p] = parseNums(t, 3, 3, 'Enter 3 values: "trials_n, successes_k, prob_p".');
    if (!Number.isInteger(n) || !Number.isInteger(k) || n < 1 || n > 1000 || k < 0 || k > n) throw new Error('Require integer 1 <= n <= 1000 and 0 <= k <= n.');
    if (p < 0 || p > 1) throw new Error('Probability p must be between 0 and 1.');
    const exact = cz(pmf(n, k, p));
    let cdf = 0; for (let i = 0; i <= k; i++) cdf += pmf(n, i, p);
    cdf = cz(Math.min(1, cdf));
    const upper = cz(Math.max(0, 1 - cdf + exact));
    return { n, k, p, exact, cdf, atLeastK: upper, mean: cz(n * p), stdDev: cz(Math.sqrt(n * p * (1 - p))) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'P(X = ' + r.k + ')         : ' + fmt(r.exact, 6) + ' (' + fmt(r.exact * 100, 3) + '%)',
      'P(X <= ' + r.k + ')        : ' + fmt(r.cdf, 6),
      'P(X >= ' + r.k + ')        : ' + fmt(r.atLeastK, 6),
      'Mean / Std dev   : μ = ' + fmt(r.mean, 4) + ', σ = ' + fmt(r.stdDev, 4)
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('10, 5, 0.5');
  assert.ok(Math.abs(r.exact - 252 / 1024) < 1e-9); assert.equal(r.mean, 5);
  assert.throws(() => calculate('10, 12, 0.5'), /0 <= k <= n/);`
  },
  {
    rank: 731, id: 'poisson-prob', name: 'Poisson probability calculator', icon: 'percent',
    description: 'Compute Poisson PMF P(X = k), cumulative P(X <= k), and P(X >= k) from rate λ and count k.',
    tags: 'poisson distribution lambda rate events probability statistics math calculator',
    sample: '4.5, 3', modes: ['Poisson Distribution'],
    placeholder: 'Enter "lambda, k" (e.g., 4.5, 3)…',
    body: `
  function logFact(m) { let s = 0; for (let i = 2; i <= m; i++) s += Math.log(i); return s; }
  function pmf(lam, k) { return Math.exp(k * Math.log(lam) - lam - logFact(k)); }
  function calculate(input) {
    const t = checkStr(input, 'Enter "lambda, k" (e.g., 4.5, 3).');
    const [lam, k] = parseNums(t, 2, 2, 'Enter 2 values: "lambda, k".');
    if (lam <= 0 || lam > 1000 || !Number.isInteger(k) || k < 0 || k > 1000) throw new Error('Lambda must be in (0, 1000] and k an integer in [0, 1000].');
    const exact = cz(pmf(lam, k));
    let cdf = 0; for (let i = 0; i <= k; i++) cdf += pmf(lam, i);
    cdf = cz(Math.min(1, cdf));
    return { lambda: lam, k, exact, cdf, atLeastK: cz(Math.max(0, 1 - cdf + exact)), stdDev: cz(Math.sqrt(lam)) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'P(X = ' + r.k + ')         : ' + fmt(r.exact, 6) + ' (' + fmt(r.exact * 100, 3) + '%)',
      'P(X <= ' + r.k + ')        : ' + fmt(r.cdf, 6),
      'P(X >= ' + r.k + ')        : ' + fmt(r.atLeastK, 6),
      'Mean / Std dev   : μ = ' + fmt(r.lambda, 4) + ', σ = ' + fmt(r.stdDev, 4)
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('2, 0');
  assert.ok(Math.abs(r.exact - Math.exp(-2)) < 1e-12);
  assert.ok(Math.abs(r.cdf - Math.exp(-2)) < 1e-12);
  assert.throws(() => calculate('0, 2'), /Lambda must be/);`
  },
  {
    rank: 732, id: 'normal-pdf-cdf', name: 'Normal PDF & CDF calculator', icon: 'percent',
    description: 'Compute Gaussian probability density f(x), cumulative CDF P(X <= x), and survival P(X > x).',
    tags: 'normal distribution gaussian pdf cdf bell curve probability statistics calculator',
    sample: '1.96, 0, 1', modes: ['Normal PDF & CDF'],
    placeholder: 'Enter "x" (standard normal) or "x, mean, stdDev" (e.g., 1.96, 0, 1)…',
    body: `
  function erf(x) {
    const s = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
    return s * (1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-a * a));
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter "x" or "x, mean, stdDev" (e.g., 1.96, 0, 1).');
    const nums = parseNums(t, 1, 3, 'Enter 1 value ("x") or 3 values ("x, mean, stdDev").');
    if (nums.length === 2) throw new Error('Enter 1 value ("x") or 3 values ("x, mean, stdDev").');
    const [x, mu = 0, sd = 1] = nums;
    if (sd <= 0) throw new Error('Standard deviation must be greater than 0.');
    const z = cz((x - mu) / sd);
    const pdf = cz(Math.exp(-0.5 * z * z) / (sd * Math.sqrt(2 * Math.PI)));
    const cdf = cz(0.5 * (1 + erf(z / Math.SQRT2)));
    return { x, mean: mu, stdDev: sd, z, pdf, cdf, survival: cz(1 - cdf) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Z-score          : ' + fmt(r.z, 6),
      'PDF f(x)         : ' + fmt(r.pdf, 6),
      'CDF P(X <= x)    : ' + fmt(r.cdf, 6),
      'Survival P(X > x): ' + fmt(r.survival, 6)
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('0, 0, 1');
  assert.ok(Math.abs(r.pdf - 1 / Math.sqrt(2 * Math.PI)) < 1e-12);
  assert.ok(Math.abs(r.cdf - 0.5) < 1e-7);
  assert.throws(() => calculate('1, 0, 0'), /greater than 0/);`
  },
  {
    rank: 733, id: 'chi-square-calc', name: 'Chi-square goodness-of-fit calculator', icon: 'percent',
    maxInputBytes: 2048,
    description: 'Compute Pearson chi-square statistic (χ²), degrees of freedom, and p-value from observed:expected pairs.',
    tags: 'chi square goodness of fit pearson p value hypothesis testing statistics calculator',
    sample: '22:20\n18:20\n25:20\n15:20', modes: ['Goodness-of-Fit (observed:expected)'],
    placeholder: 'One category per line as "observed:expected" (e.g., 22:20)…',
    body: `
  function logGamma(z) {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953];
    let x = z, y = z, tmp = x + 5.5;
    tmp -= (x + 0.5) * Math.log(tmp);
    let ser = 1.000000000190015;
    for (let j = 0; j < 6; j++) ser += c[j] / ++y;
    return -tmp + Math.log(2.5066282746310005 * ser / x);
  }
  function upperGammaQ(a, x) {
    if (x <= 0) return 1;
    if (x < a + 1) {
      let ap = a, sum = 1 / a, del = sum;
      for (let n = 1; n <= 200; n++) { ap += 1; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-12) break; }
      return Math.max(0, 1 - sum * Math.exp(-x + a * Math.log(x) - logGamma(a)));
    }
    let b = x + 1 - a, c = 1e30, d = 1 / b, h = d;
    for (let i = 1; i <= 200; i++) {
      const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-30) d = 1e-30;
      c = b + an / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d;
      const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-12) break;
    }
    return Math.min(1, Math.max(0, Math.exp(-x + a * Math.log(x) - logGamma(a)) * h));
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter "observed:expected" pairs, one per line (e.g., 22:20).');
    const lines = t.split(/[\\n;]+/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2 || lines.length > 200) throw new Error('Enter between 2 and 200 observed:expected pairs.');
    let chi2 = 0;
    for (const ln of lines) {
      const p = ln.split(/[:,\\s]+/).filter(Boolean);
      if (p.length !== 2) throw new Error('Each line must be "observed:expected" ("' + ln + '").');
      const obs = parseNumToken(p[0]), exp = parseNumToken(p[1]);
      if (obs < 0 || exp <= 0) throw new Error('Observed must be >= 0 and expected > 0.');
      chi2 += ((obs - exp) * (obs - exp)) / exp;
    }
    const df = lines.length - 1;
    const pValue = cz(upperGammaQ(df / 2, chi2 / 2));
    return { categories: lines.length, df, chiSquare: cz(chi2), pValue, significant05: pValue < 0.05 };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Chi-square (χ²)  : ' + fmt(r.chiSquare, 6),
      'Degrees of freed.: ' + r.df,
      'p-value          : ' + fmt(r.pValue, 6),
      'At α = 0.05      : ' + (r.significant05 ? 'Significant (reject H0)' : 'Not significant (fail to reject H0)')
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('22:20\\n18:20\\n25:20\\n15:20');
  assert.equal(r.df, 3); assert.ok(Math.abs(r.chiSquare - 2.9) < 1e-9);
  assert.ok(Math.abs(r.pValue - 0.4073) < 0.002);
  const exact = calculate('10:10\\n20:20');
  assert.equal(Object.is(exact.chiSquare, 0), true); assert.equal(exact.pValue, 1);`
  },
  {
    rank: 734, id: 't-score-calc', name: 'One-sample t-statistic calculator', icon: 'percent',
    description: 'Compute Student’s one-sample t-score, degrees of freedom, and standard error from sample stats.',
    tags: 't score student t test hypothesis statistic standard error df statistics calculator',
    sample: '104.5, 100, 12, 36', modes: ['One-Sample t-Score'],
    placeholder: 'Enter "sampleMean, popMean, sampleStdDev, n" (e.g., 104.5, 100, 12, 36)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "sampleMean, popMean, sampleStdDev, n" (e.g., 104.5, 100, 12, 36).');
    const [xBar, mu0, s, n] = parseNums(t, 4, 4, 'Enter 4 values: "sampleMean, popMean, sampleStdDev, n".');
    if (s <= 0 || !Number.isInteger(n) || n < 2) throw new Error('Sample std dev must be > 0 and n an integer >= 2.');
    const se = cz(s / Math.sqrt(n));
    const tScore = cz((xBar - mu0) / se);
    return { sampleMean: xBar, popMean: mu0, sampleStdDev: s, n, df: n - 1, standardError: se, tScore, cohensD: cz((xBar - mu0) / s) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      't-statistic      : ' + fmt(r.tScore, 6),
      'Degrees of freed.: ' + r.df,
      'Standard error   : ' + fmt(r.standardError, 6),
      'Cohen’s d        : ' + fmt(r.cohensD, 6)
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('104.5, 100, 12, 36');
  assert.equal(r.standardError, 2); assert.equal(r.tScore, 2.25); assert.equal(r.df, 35);
  assert.equal(Object.is(calculate('100, 100, 10, 25').tScore, 0), true);
  assert.throws(() => calculate('100, 100, 10, 1'), /integer >= 2/);`
  },
  {
    rank: 735, id: 'pearson-corr', name: 'Pearson correlation (r & R²) calculator', icon: 'percent',
    maxInputBytes: 2048,
    description: 'Compute Pearson correlation coefficient (r), R², and sample covariance from (x, y) data pairs.',
    tags: 'pearson correlation r squared covariance scatter plot statistics math calculator',
    sample: '1, 2\n2, 4\n3, 5\n4, 8\n5, 10', modes: ['Pearson r'],
    placeholder: 'One (x, y) pair per line (e.g., 1, 2)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter (x, y) pairs, one per line (e.g., 1, 2).');
    const lines = t.split(/[\\n;]+/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2 || lines.length > 500) throw new Error('Enter between 2 and 500 (x, y) pairs.');
    const xs = [], ys = [];
    for (const ln of lines) {
      const p = ln.split(/[:,\\s]+/).filter(Boolean);
      if (p.length !== 2) throw new Error('Each line must have 2 numbers "x, y" ("' + ln + '").');
      xs.push(parseNumToken(p[0])); ys.push(parseNumToken(p[1]));
    }
    const n = xs.length;
    const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
    let sxx = 0, syy = 0, sxy = 0;
    for (let i = 0; i < n; i++) { const dx = xs[i] - mx, dy = ys[i] - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
    if (sxx === 0 || syy === 0) throw new Error('Correlation is undefined when X or Y has zero variance.');
    const r = cz(sxy / Math.sqrt(sxx * syy));
    return { n, meanX: cz(mx), meanY: cz(my), r, rSquared: cz(r * r), sampleCovariance: cz(sxy / (n - 1)) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Pairs (n)        : ' + r.n,
      'Pearson r        : ' + fmt(r.r, 6),
      'R-squared (R²)   : ' + fmt(r.rSquared, 6),
      'Sample cov(X, Y) : ' + fmt(r.sampleCovariance, 6)
    ].join('\\n');
  }`,
    testBody: `  const perf = calculate('1, 2\\n2, 4\\n3, 6');
  assert.ok(Math.abs(perf.r - 1) < 1e-12); assert.ok(Math.abs(perf.rSquared - 1) < 1e-12);
  assert.throws(() => calculate('1, 5\\n2, 5\\n3, 5'), /zero variance/);`
  },
  {
    rank: 736, id: 'linear-regression', name: 'Linear regression (OLS) calculator', icon: 'percent',
    maxInputBytes: 2048,
    description: 'Fit ordinary least squares line y = mx + b with R², correlation r, and RMSE from (x, y) points.',
    tags: 'linear regression ols least squares best fit line slope intercept r2 rmse statistics calculator',
    sample: '1, 2.1\n2, 3.9\n3, 6.2\n4, 7.8\n5, 10.1', modes: ['Ordinary Least Squares'],
    placeholder: 'One (x, y) pair per line (e.g., 1, 2.1)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter (x, y) pairs, one per line (e.g., 1, 2.1).');
    const lines = t.split(/[\\n;]+/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2 || lines.length > 500) throw new Error('Enter between 2 and 500 (x, y) pairs.');
    const xs = [], ys = [];
    for (const ln of lines) {
      const p = ln.split(/[:,\\s]+/).filter(Boolean);
      if (p.length !== 2) throw new Error('Each line must have 2 numbers "x, y" ("' + ln + '").');
      xs.push(parseNumToken(p[0])); ys.push(parseNumToken(p[1]));
    }
    const n = xs.length;
    const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
    let sxx = 0, syy = 0, sxy = 0;
    for (let i = 0; i < n; i++) { const dx = xs[i] - mx, dy = ys[i] - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
    if (sxx === 0) throw new Error('All X values are identical; regression slope is undefined.');
    const slope = cz(sxy / sxx);
    const intercept = cz(my - slope * mx);
    let sse = 0;
    for (let i = 0; i < n; i++) { const err = ys[i] - (slope * xs[i] + intercept); sse += err * err; }
    const rmse = cz(Math.sqrt(sse / n));
    const r = syy > 0 ? cz(sxy / Math.sqrt(sxx * syy)) : 0;
    const r2 = syy > 0 ? cz(1 - sse / syy) : 1;
    const sign = intercept >= 0 ? ' + ' : ' - ';
    return { n, slope, intercept, r, rSquared: r2, rmse, equation: 'y = ' + fmt(slope, 6) + 'x' + sign + fmt(Math.abs(intercept), 6) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Best-fit line    : ' + r.equation,
      'Slope (m)        : ' + fmt(r.slope, 6),
      'Intercept (b)    : ' + fmt(r.intercept, 6),
      'R-squared (R²)   : ' + fmt(r.rSquared, 6) + ' (r = ' + fmt(r.r, 6) + ')',
      'RMSE             : ' + fmt(r.rmse, 6)
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('0, 1\\n1, 3\\n2, 5\\n3, 7');
  assert.equal(r.slope, 2); assert.equal(r.intercept, 1); assert.equal(r.rSquared, 1); assert.equal(r.rmse, 0);
  assert.throws(() => calculate('2, 1\\n2, 5'), /identical/);`
  },
  {
    rank: 737, id: 'percentile-rank', name: 'Percentile & rank calculator', icon: 'percent',
    maxInputBytes: 2048,
    description: 'Compute exact percentile rank of a target value or interpolate the P-th percentile of a dataset.',
    tags: 'percentile rank quantile dataset median quartile statistics calculator',
    sample: '85; 60, 70, 75, 80, 85, 90, 95', modes: ['Rank of Value (target; data...)', 'Value at Percentile (p%; data...)'],
    placeholder: 'Enter "target; v1, v2, v3, ..." (semicolon separates target from dataset)…',
    body: `
  function calculate(input, mode = 'Rank of Value (target; data...)') {
    const t = checkStr(input, 'Enter "target; v1, v2, v3..." (e.g., 85; 60, 70, 75, 80, 85, 90, 95).');
    const [head, rest] = t.split(';');
    if (!rest || !rest.trim()) throw new Error('Separate target/percentile and dataset with a semicolon ";".');
    const target = parseNumToken(head.trim());
    const data = rest.split(/[\\s,]+/).filter(Boolean).map(parseNumToken).sort((a, b) => a - b);
    if (data.length < 1 || data.length > 500) throw new Error('Enter between 1 and 500 dataset values.');
    if (mode.startsWith('Value at Percentile')) {
      if (target < 0 || target > 100) throw new Error('Percentile must be between 0 and 100.');
      const pos = (target / 100) * (data.length - 1);
      const lo = Math.floor(pos), hi = Math.ceil(pos);
      const value = cz(data[lo] + (pos - lo) * (data[hi] - data[lo]));
      return { mode, percentile: target, value, count: data.length, min: data[0], max: data[data.length - 1] };
    }
    let below = 0, equal = 0;
    for (const v of data) { if (v < target) below++; else if (v === target) equal++; }
    const rankPct = cz(((below + 0.5 * equal) / data.length) * 100);
    return { mode, target, count: data.length, below, equal, percentileRank: rankPct };
  }
  function format(input, mode = 'Rank of Value (target; data...)') {
    const r = calculate(input, mode);
    if (mode.startsWith('Value at Percentile')) {
      return ['P' + fmt(r.percentile, 2) + ' value        : ' + fmt(r.value, 6), 'Dataset size     : ' + r.count + ' (range ' + fmt(r.min, 4) + ' .. ' + fmt(r.max, 4) + ')'].join('\\n');
    }
    return ['Target value     : ' + fmt(r.target, 6), 'Percentile rank  : ' + fmt(r.percentileRank, 4) + '%', 'Below / Equal    : ' + r.below + ' below, ' + r.equal + ' equal (of ' + r.count + ')'].join('\\n');
  }`,
    testBody: `  const r = calculate('85; 60, 70, 75, 80, 85, 90, 95');
  assert.ok(Math.abs(r.percentileRank - (4.5 / 7) * 100) < 1e-9);
  const p = calculate('50; 10, 20, 30, 40, 50', 'Value at Percentile (p%; data...)');
  assert.equal(p.value, 30);`
  },
  {
    rank: 738, id: 'iqr-outlier-calc', name: 'IQR & Tukey outlier detector', icon: 'percent',
    maxInputBytes: 2048,
    description: 'Compute Q1, median, Q3, Interquartile Range (IQR), 1.5×IQR fences, and detected outliers.',
    tags: 'iqr interquartile range quartiles boxplot tukey outliers anomaly statistics calculator',
    sample: '10, 12, 14, 15, 16, 18, 19, 20, 48', modes: ['Quartiles & Outliers'],
    placeholder: 'Enter at least 4 numbers separated by commas or spaces…',
    body: `
  function quantile(sorted, q) {
    const pos = q * (sorted.length - 1), lo = Math.floor(pos), hi = Math.ceil(pos);
    return cz(sorted[lo] + (pos - lo) * (sorted[hi] - sorted[lo]));
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter at least 4 numbers (e.g., 10, 12, 14, 15, 16, 18, 19, 20, 48).');
    const vals = t.split(/[\\s,;]+/).filter(Boolean).map(parseNumToken).sort((a, b) => a - b);
    if (vals.length < 4 || vals.length > 500) throw new Error('Enter between 4 and 500 numbers.');
    const q1 = quantile(vals, 0.25), median = quantile(vals, 0.5), q3 = quantile(vals, 0.75);
    const iqr = cz(q3 - q1);
    const lowerFence = cz(q1 - 1.5 * iqr), upperFence = cz(q3 + 1.5 * iqr);
    const outliers = vals.filter(v => v < lowerFence || v > upperFence);
    return { count: vals.length, min: vals[0], q1, median, q3, max: vals[vals.length - 1], iqr, lowerFence, upperFence, outliers };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Q1 / Median / Q3 : ' + fmt(r.q1, 4) + ' / ' + fmt(r.median, 4) + ' / ' + fmt(r.q3, 4),
      'IQR (Q3 − Q1)    : ' + fmt(r.iqr, 6),
      '1.5×IQR fences   : [' + fmt(r.lowerFence, 4) + ', ' + fmt(r.upperFence, 4) + ']',
      'Outliers (' + r.outliers.length + ')     : ' + (r.outliers.length ? r.outliers.map(x => fmt(x, 4)).join(', ') : 'None')
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('10, 12, 14, 15, 16, 18, 19, 20, 48');
  assert.equal(r.q1, 14); assert.equal(r.median, 16); assert.equal(r.q3, 19);
  assert.equal(r.iqr, 5); assert.deepEqual(r.outliers, [48]);`
  },
  {
    rank: 739, id: 'moving-average', name: 'Simple moving average (SMA) calculator', icon: 'percent',
    maxInputBytes: 2048,
    description: 'Compute sliding Simple Moving Average (SMA) series for any window period k across a data series.',
    tags: 'simple moving average sma rolling window time series finance statistics calculator',
    sample: '3; 10, 12, 15, 14, 18, 20', modes: ['Simple Moving Average'],
    placeholder: 'Enter "window; x1, x2, x3, ..." (e.g., 3; 10, 12, 15, 14, 18, 20)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "window; v1, v2, v3..." (e.g., 3; 10, 12, 15, 14, 18, 20).');
    const [head, rest] = t.split(';');
    if (!rest || !rest.trim()) throw new Error('Separate window size and series with a semicolon ";".');
    const w = parseNumToken(head.trim());
    const vals = rest.split(/[\\s,]+/).filter(Boolean).map(parseNumToken);
    if (!Number.isInteger(w) || w < 1 || w > vals.length) throw new Error('Window must be an integer between 1 and series length (' + vals.length + ').');
    if (vals.length > 500) throw new Error('Enter at most 500 series values.');
    const sma = [];
    let sum = 0;
    for (let i = 0; i < vals.length; i++) {
      sum += vals[i];
      if (i >= w) sum -= vals[i - w];
      if (i >= w - 1) sma.push(cz(sum / w));
    }
    return { window: w, count: vals.length, sma, latest: sma[sma.length - 1] };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Window (k)       : ' + r.window + ' (from ' + r.count + ' points)',
      'Latest SMA       : ' + fmt(r.latest, 6),
      'SMA series       : ' + r.sma.map(x => fmt(x, 4)).join(', ')
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('3; 10, 12, 14, 16, 18');
  assert.deepEqual(r.sma, [12, 14, 16]); assert.equal(r.latest, 16);
  assert.throws(() => calculate('6; 1, 2, 3'), /between 1/);`
  },
  {
    rank: 740, id: 'exp-moving-avg', name: 'Exponential moving average (EMA) calc', icon: 'percent',
    maxInputBytes: 2048,
    description: 'Calculate Exponential Moving Average (EMA) series with smoothing factor α = 2/(N+1).',
    tags: 'exponential moving average ema smoothing alpha finance time series statistics calculator',
    sample: '3; 10, 12, 15, 14, 18, 20', modes: ['EMA (α = 2/(N+1))'],
    placeholder: 'Enter "periodN; x1, x2, x3, ..." (e.g., 3; 10, 12, 15, 14, 18, 20)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "periodN; v1, v2, v3..." (e.g., 3; 10, 12, 15, 14, 18, 20).');
    const [head, rest] = t.split(';');
    if (!rest || !rest.trim()) throw new Error('Separate period N and series with a semicolon ";".');
    const n = parseNumToken(head.trim());
    const vals = rest.split(/[\\s,]+/).filter(Boolean).map(parseNumToken);
    if (!Number.isInteger(n) || n < 1 || n > vals.length) throw new Error('Period N must be an integer between 1 and series length.');
    if (vals.length > 500) throw new Error('Enter at most 500 series values.');
    const alpha = 2 / (n + 1);
    const seed = vals.slice(0, n).reduce((a, b) => a + b, 0) / n;
    const ema = [cz(seed)];
    for (let i = n; i < vals.length; i++) {
      ema.push(cz(vals[i] * alpha + ema[ema.length - 1] * (1 - alpha)));
    }
    return { period: n, alpha: cz(alpha), ema, latest: ema[ema.length - 1] };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Period / α       : N = ' + r.period + ', α = ' + fmt(r.alpha, 6),
      'Latest EMA       : ' + fmt(r.latest, 6),
      'EMA series       : ' + r.ema.map(x => fmt(x, 4)).join(', ')
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('3; 10, 12, 14, 18');
  assert.equal(r.alpha, 0.5); assert.deepEqual(r.ema, [12, 15]);
  assert.throws(() => calculate('0; 10, 12'), /between 1/);`
  },
  {
    rank: 741, id: 'percentage-point', name: 'Percentage points vs basis points', icon: 'percent',
    description: 'Compare two percentages in percentage points (pp), basis points (bps), and relative % change.',
    tags: 'percentage points pp basis points bps relative change interest rate finance math calculator',
    sample: '4.25%, 5.00%', modes: ['Compare Percentages'],
    placeholder: 'Enter "oldPct%, newPct%" (e.g., 4.25%, 5.00%)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "oldPct%, newPct%" (e.g., 4.25%, 5.00%).');
    const [oldP, newP] = parseNums(t, 2, 2, 'Enter 2 percentages: "oldPct%, newPct%".');
    const pp = cz(newP - oldP), bps = cz(pp * 100);
    const relPct = oldP !== 0 ? cz(((newP - oldP) / Math.abs(oldP)) * 100) : null;
    return { oldPct: oldP, newPct: newP, percentagePoints: pp, basisPoints: bps, relativeChangePct: relPct };
  }
  function format(input) {
    const r = calculate(input);
    const s = n => (n > 0 ? '+' : '') + fmt(n, 4);
    return [
      'Percentage pts   : ' + s(r.percentagePoints) + ' pp',
      'Basis points     : ' + s(r.basisPoints) + ' bps',
      'Relative change  : ' + (r.relativeChangePct === null ? 'Undefined (old = 0%)' : s(r.relativeChangePct) + '%')
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('4%, 5%');
  assert.equal(r.percentagePoints, 1); assert.equal(r.basisPoints, 100); assert.equal(r.relativeChangePct, 25);
  assert.equal(Object.is(calculate('5%, 5%').percentagePoints, 0), true);`
  },
  {
    rank: 742, id: 'ratio-proportion', name: 'Ratio & proportion solver (a:b = c:x)', icon: 'percent',
    description: 'Solve missing term x in proportion a : b = c : x and simplify integer ratios to lowest terms.',
    tags: 'ratio proportion cross multiply simplify scale math calculator',
    sample: '3, 4, 15', modes: ['Solve a : b = c : x', 'Simplify Ratio (a, b)'],
    placeholder: 'Enter "a, b, c" to solve x in a:b = c:x (or "a, b" to simplify)…',
    body: `
  function gcd(a, b) { let x = Math.abs(a), y = Math.abs(b); while (y) { const r = x % y; x = y; y = r; } return x; }
  function calculate(input, mode = 'Solve a : b = c : x') {
    const t = checkStr(input, 'Enter "a, b, c" (e.g., 3, 4, 15) or "a, b" in Simplify mode.');
    if (mode === 'Simplify Ratio (a, b)') {
      const [a, b] = parseNums(t, 2, 2, 'Enter 2 integers: "a, b".');
      if (!Number.isInteger(a) || !Number.isInteger(b) || a === 0 || b === 0) throw new Error('Enter two non-zero integers.');
      const g = gcd(a, b);
      return { mode, a, b, simplifiedA: a / g, simplifiedB: b / g, decimal: cz(a / b) };
    }
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 values: "a, b, c" for a : b = c : x.');
    if (a === 0) throw new Error('a cannot be 0 in proportion a : b = c : x.');
    const x = cz((b * c) / a);
    return { mode, a, b, c, x, scaleFactor: cz(c / a) };
  }
  function format(input, mode = 'Solve a : b = c : x') {
    const r = calculate(input, mode);
    if (mode === 'Simplify Ratio (a, b)') {
      return ['Simplified ratio : ' + r.simplifiedA + ' : ' + r.simplifiedB, 'Decimal (a/b)    : ' + fmt(r.decimal, 6)].join('\\n');
    }
    return ['Proportion       : ' + fmt(r.a, 4) + ' : ' + fmt(r.b, 4) + ' = ' + fmt(r.c, 4) + ' : ' + fmt(r.x, 6), 'Solved x         : ' + fmt(r.x, 6), 'Scale factor c/a : ' + fmt(r.scaleFactor, 6) + '×'].join('\\n');
  }`,
    testBody: `  const r = calculate('3, 4, 15');
  assert.equal(r.x, 20);
  const s = calculate('1920, 1080', 'Simplify Ratio (a, b)');
  assert.equal(s.simplifiedA, 16); assert.equal(s.simplifiedB, 9);
  assert.throws(() => calculate('0, 4, 15'), /cannot be 0/);`
  },
  {
    rank: 743, id: 'golden-ratio-calc', name: 'Golden ratio (φ) segment calculator', icon: 'percent',
    description: 'Split a total length or compute companion golden section segments using φ = (1 + √5) / 2.',
    tags: 'golden ratio phi fibonacci section design typography layout geometry calculator',
    sample: '100', modes: ['From Total (a + b)', 'From Longer Part (a)', 'From Shorter Part (b)'],
    placeholder: 'Enter positive length (e.g., 100)…',
    body: `
  const PHI = (1 + Math.sqrt(5)) / 2;
  function calculate(input, mode = 'From Total (a + b)') {
    const t = checkStr(input, 'Enter a positive length (e.g., 100).');
    const [val] = parseNums(t, 1, 1, 'Enter 1 positive length.');
    if (val <= 0) throw new Error('Length must be greater than 0.');
    let a, b, total;
    if (mode === 'From Longer Part (a)') { a = val; b = cz(a / PHI); total = cz(a + b); }
    else if (mode === 'From Shorter Part (b)') { b = val; a = cz(b * PHI); total = cz(a + b); }
    else { total = val; a = cz(total / PHI); b = cz(total - a); }
    return { mode, phi: PHI, total, longerA: a, shorterB: b };
  }
  function format(input, mode = 'From Total (a + b)') {
    const r = calculate(input, mode);
    return [
      'Total (a + b)    : ' + fmt(r.total, 6),
      'Longer part (a)  : ' + fmt(r.longerA, 6) + ' (61.8034%)',
      'Shorter part (b) : ' + fmt(r.shorterB, 6) + ' (38.1966%)',
      'Golden ratio φ   : ' + r.phi.toFixed(10)
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('100');
  assert.ok(Math.abs(r.longerA / r.shorterB - r.phi) < 1e-10);
  const a = calculate('100', 'From Longer Part (a)');
  assert.ok(Math.abs(a.total - 100 * a.phi) < 1e-9);
  assert.throws(() => calculate('0'), /greater than 0/);`
  },
  {
    rank: 744, id: 'pythagorean-triples', name: 'Pythagorean triple generator', icon: 'percent',
    description: 'Generate exact Pythagorean triples (a, b, c) via Euclid’s formula (m, n) or verify a² + b² = c².',
    tags: 'pythagorean triples euclid formula right triangle number theory geometry calculator',
    sample: '2, 1', modes: ['Euclid Generator (m > n > 0)', 'Verify Triple (a, b, c)'],
    placeholder: 'Enter "m, n" (integers m > n > 0, e.g., 2, 1) or "a, b, c" to verify…',
    body: `
  function gcd(a, b) { let x = Math.abs(a), y = Math.abs(b); while (y) { const r = x % y; x = y; y = r; } return x; }
  function calculate(input, mode = 'Euclid Generator (m > n > 0)') {
    const t = checkStr(input, 'Enter "m, n" (e.g., 2, 1) or "a, b, c" in Verify mode.');
    if (mode === 'Verify Triple (a, b, c)') {
      const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 positive integers: "a, b, c".').sort((x, y) => x - y);
      if (![a, b, c].every(v => Number.isInteger(v) && v > 0)) throw new Error('All three values must be positive integers.');
      const valid = a * a + b * b === c * c;
      const primitive = valid && gcd(gcd(a, b), c) === 1;
      return { mode, a, b, c, valid, primitive };
    }
    const [m, n] = parseNums(t, 2, 2, 'Enter 2 integers "m, n" with m > n > 0.');
    if (!Number.isInteger(m) || !Number.isInteger(n) || n <= 0 || m <= n || m > 1e6) throw new Error('Require integers 0 < n < m <= 1,000,000.');
    const a = m * m - n * n, b = 2 * m * n, c = m * m + n * n;
    const sides = [a, b, c].sort((x, y) => x - y);
    const primitive = gcd(m, n) === 1 && ((m - n) % 2 === 1);
    return { mode, m, n, a: sides[0], b: sides[1], c: sides[2], primitive };
  }
  function format(input, mode = 'Euclid Generator (m > n > 0)') {
    const r = calculate(input, mode);
    if (mode === 'Verify Triple (a, b, c)') {
      return ['Sides (a, b, c)  : (' + r.a + ', ' + r.b + ', ' + r.c + ')', 'Pythagorean?     : ' + (r.valid ? 'Yes (' + (r.primitive ? 'Primitive' : 'Non-primitive') + ')' : 'No (' + (r.a * r.a + r.b * r.b) + ' ≠ ' + (r.c * r.c) + ')')].join('\\n');
    }
    return ['Triple (a, b, c) : (' + r.a + ', ' + r.b + ', ' + r.c + ')', 'Check            : ' + r.a + '² + ' + r.b + '² = ' + r.c + '²', 'Primitive        : ' + (r.primitive ? 'Yes' : 'No (scaled)')].join('\\n');
  }`,
    testBody: `  const r = calculate('2, 1');
  assert.equal(r.a, 3); assert.equal(r.b, 4); assert.equal(r.c, 5); assert.equal(r.primitive, true);
  const v = calculate('6, 8, 10', 'Verify Triple (a, b, c)');
  assert.equal(v.valid, true); assert.equal(v.primitive, false);
  assert.throws(() => calculate('2, 3'), /0 < n < m/);`
  },
  {
    rank: 745, id: 'modular-inverse', name: 'Modular multiplicative inverse calc', icon: 'percent',
    description: 'Find exact BigInt modular inverse a⁻¹ mod m and Bézout coefficients via Extended Euclidean Algorithm.',
    tags: 'modular inverse extended euclidean bezout rsa cryptography number theory math calculator',
    sample: '17, 3120', modes: ['Extended Euclidean Inverse'],
    placeholder: 'Enter two integers "a, m" (e.g., 17, 3120)…',
    body: `
  function egcd(a, b) {
    let r0 = a, r1 = b, s0 = 1n, s1 = 0n, t0 = 0n, t1 = 1n;
    while (r1 !== 0n) {
      const q = r0 / r1;
      [r0, r1] = [r1, r0 - q * r1];
      [s0, s1] = [s1, s0 - q * s1];
      [t0, t1] = [t1, t0 - q * t1];
    }
    return { g: r0, x: s0, y: t0 };
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter two integers "a, m" (e.g., 17, 3120).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 integers: "a, m".');
    for (const p of parts) if (!/^[+-]?\\d+$/.test(p) || p.length > 40) throw new Error('Invalid integer: "' + p + '".');
    const a = BigInt(parts[0]), m = BigInt(parts[1]);
    if (m <= 1n) throw new Error('Modulus m must be an integer >= 2.');
    const aNorm = ((a % m) + m) % m;
    const { g, x, y } = egcd(aNorm, m);
    if (g !== 1n) throw new Error('No inverse exists: gcd(' + a + ', ' + m + ') = ' + g + ' ≠ 1.');
    const inv = ((x % m) + m) % m;
    return { a: a.toString(), m: m.toString(), inverse: inv.toString(), bezoutX: x.toString(), bezoutY: y.toString() };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Modular inverse  : ' + r.inverse + ' (mod ' + r.m + ')',
      'Verification     : (' + r.a + ' × ' + r.inverse + ') mod ' + r.m + ' = 1',
      'Bézout coeffs    : x = ' + r.bezoutX + ', y = ' + r.bezoutY
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('17, 3120');
  assert.equal(r.inverse, '2753');
  assert.throws(() => calculate('6, 9'), /No inverse exists/);`
  },
  {
    rank: 746, id: 'euler-totient', name: 'Euler’s totient φ(n) calculator', icon: 'percent',
    description: 'Compute Euler’s totient function φ(n), distinct prime factors, and totient ratio φ(n)/n.',
    tags: 'euler totient phi function coprime number theory rsa cryptography math calculator',
    sample: '36', modes: ['Compute φ(n)'],
    placeholder: 'Enter a positive integer up to 1000000000000 (e.g., 36)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter a positive integer n (e.g., 36).').replace(/,/g, '');
    if (!/^\\+?\\d+$/.test(t)) throw new Error('Enter a positive integer.');
    const n = Number(t);
    if (!Number.isSafeInteger(n) || n < 1 || n > 1e12) throw new Error('n must be an integer between 1 and 1,000,000,000,000.');
    let rem = n, phi = n;
    const primes = [];
    for (let p = 2; p * p <= rem; p += (p === 2 ? 1 : 2)) {
      if (rem % p === 0) {
        primes.push(p);
        while (rem % p === 0) rem /= p;
        phi -= phi / p;
      }
    }
    if (rem > 1) { primes.push(rem); phi -= phi / rem; }
    phi = Math.round(phi);
    return { n, phi, distinctPrimes: primes, densityPct: cz((phi / n) * 100) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'φ(' + r.n + ')'.padEnd(Math.max(1, 14 - String(r.n).length)) + ' : ' + r.phi,
      'Distinct primes  : ' + (r.distinctPrimes.length ? r.distinctPrimes.join(', ') : 'None (n = 1)'),
      'Coprime density  : ' + fmt(r.densityPct, 4) + '%'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('36');
  assert.equal(r.phi, 12); assert.deepEqual(r.distinctPrimes, [2, 3]);
  assert.equal(calculate('1').phi, 1); assert.equal(calculate('97').phi, 96);
  assert.throws(() => calculate('0'), /between 1/);`
  },
  {
    rank: 747, id: 'chinese-remainder', name: 'Chinese Remainder Theorem solver', icon: 'percent',
    maxInputBytes: 2048,
    description: 'Solve systems of simultaneous congruences x ≡ r_i (mod m_i) for exact BigInt x mod M.',
    tags: 'chinese remainder theorem crt congruences modular arithmetic number theory math calculator',
    sample: '2, 3\n3, 5\n2, 7', modes: ['Solve CRT System'],
    placeholder: 'One congruence per line as "remainder, modulus" (e.g., 2, 3)…',
    body: `
  function egcd(a, b) {
    let r0 = a, r1 = b, s0 = 1n, s1 = 0n;
    while (r1 !== 0n) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; }
    return { g: r0, x: s0 };
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter congruences "remainder, modulus" one per line (e.g., 2, 3).');
    const lines = t.split(/[\\n;]+/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2 || lines.length > 30) throw new Error('Enter between 2 and 30 congruences.');
    let curR = 0n, curM = 1n;
    for (const ln of lines) {
      const p = ln.split(/[:,\\s]+/).filter(Boolean);
      if (p.length !== 2 || !/^[+-]?\\d+$/.test(p[0]) || !/^[+-]?\\d+$/.test(p[1])) throw new Error('Each line must be "remainder, modulus" integers ("' + ln + '").');
      const r = BigInt(p[0]), m = BigInt(p[1]);
      if (m <= 0n) throw new Error('Every modulus must be > 0.');
      const { g, x } = egcd(curM, m);
      const diff = r - curR;
      if (diff % g !== 0n) throw new Error('System has no solution (incompatible moduli).');
      const lcm = (curM / g) * m;
      const k = ((diff / g) * x) % (m / g);
      curR = ((curR + curM * k) % lcm + lcm) % lcm;
      curM = lcm;
    }
    return { equations: lines.length, x: curR.toString(), modulus: curM.toString() };
  }
  function format(input) {
    const r = calculate(input);
    return ['Smallest x >= 0  : ' + r.x, 'Combined modulus : ' + r.modulus, 'General solution : x ≡ ' + r.x + ' (mod ' + r.modulus + ')'].join('\\n');
  }`,
    testBody: `  const r = calculate('2, 3\\n3, 5\\n2, 7');
  assert.equal(r.x, '23'); assert.equal(r.modulus, '105');
  assert.throws(() => calculate('1, 4\\n2, 4'), /no solution/);`
  },
  {
    rank: 748, id: 'base-log-change', name: 'Logarithm change-of-base calculator', icon: 'percent',
    description: 'Evaluate log_b(x) via change of base with step-by-step ln(x)/ln(b) and log10(x)/log10(b) ratios.',
    tags: 'change of base logarithm formula ln log10 step by step algebra math calculator',
    sample: '81, 3', modes: ['Change of Base'],
    placeholder: 'Enter "value_x, base_b" (e.g., 81, 3)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "value_x, base_b" (e.g., 81, 3).');
    const [x, b] = parseNums(t, 2, 2, 'Enter 2 values: "value_x, base_b".');
    if (x <= 0 || b <= 0 || b === 1) throw new Error('Require x > 0, b > 0, and b ≠ 1.');
    const lnX = cz(Math.log(x)), lnB = cz(Math.log(b));
    const log10X = cz(Math.log10(x)), log10B = cz(Math.log10(b));
    return { x, base: b, result: cz(lnX / lnB), lnX, lnB, log10X, log10B };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'log_' + fmt(r.base, 4) + '(' + fmt(r.x, 4) + ')   : ' + fmt(r.result, 8),
      'Via ln           : ' + fmt(r.lnX, 6) + ' / ' + fmt(r.lnB, 6),
      'Via log10        : ' + fmt(r.log10X, 6) + ' / ' + fmt(r.log10B, 6)
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('81, 3');
  assert.ok(Math.abs(r.result - 4) < 1e-12);
  assert.equal(Object.is(calculate('1, 5').result, 0), true);
  assert.throws(() => calculate('81, 1'), /b ≠ 1/);`
  },
  {
    rank: 749, id: 'sinh-cosh-tanh', name: 'Hyperbolic functions (sinh/cosh/tanh)', icon: 'percent',
    description: 'Compute hyperbolic trig functions sinh(x), cosh(x), tanh(x) or their inverse functions asinh/acosh/atanh.',
    tags: 'hyperbolic sinh cosh tanh asinh acosh atanh trigonometry calculus math calculator',
    sample: '1', modes: ['Forward (sinh, cosh, tanh)', 'Inverse (asinh, acosh, atanh)'],
    placeholder: 'Enter real number x (e.g., 1 or 0.5)…',
    body: `
  function calculate(input, mode = 'Forward (sinh, cosh, tanh)') {
    const t = checkStr(input, 'Enter a real number x (e.g., 1).');
    const [x] = parseNums(t, 1, 1, 'Enter 1 real number x.');
    if (mode.startsWith('Inverse')) {
      return {
        mode, x, asinh: cz(Math.asinh(x)),
        acosh: x >= 1 ? cz(Math.acosh(x)) : null,
        atanh: x > -1 && x < 1 ? cz(Math.atanh(x)) : null
      };
    }
    const sh = cz(Math.sinh(x)), ch = cz(Math.cosh(x)), th = cz(Math.tanh(x));
    if (!Number.isFinite(sh) || !Number.isFinite(ch)) throw new Error('Input magnitude overflows hyperbolic functions.');
    return { mode, x, sinh: sh, cosh: ch, tanh: th, sech: cz(1 / ch), csch: sh !== 0 ? cz(1 / sh) : null };
  }
  function format(input, mode = 'Forward (sinh, cosh, tanh)') {
    const r = calculate(input, mode);
    if (mode.startsWith('Inverse')) {
      return [
        'asinh(x)         : ' + fmt(r.asinh, 8),
        'acosh(x)         : ' + (r.acosh === null ? 'Undefined (need x >= 1)' : fmt(r.acosh, 8)),
        'atanh(x)         : ' + (r.atanh === null ? 'Undefined (need |x| < 1)' : fmt(r.atanh, 8))
      ].join('\\n');
    }
    return [
      'sinh(x)          : ' + fmt(r.sinh, 8),
      'cosh(x)          : ' + fmt(r.cosh, 8),
      'tanh(x)          : ' + fmt(r.tanh, 8),
      'sech(x)          : ' + fmt(r.sech, 8)
    ].join('\\n');
  }`,
    testBody: `  const z = calculate('-0');
  assert.equal(Object.is(z.sinh, 0), true); assert.equal(z.cosh, 1); assert.equal(Object.is(z.tanh, 0), true);
  const inv = calculate('0.5', 'Inverse (asinh, acosh, atanh)');
  assert.equal(inv.acosh, null); assert.ok(Math.abs(inv.atanh - Math.atanh(0.5)) < 1e-12);`
  },
  {
    rank: 750, id: 'sig-figs-round', name: 'Significant figures counter & rounder', icon: 'percent',
    description: 'Count significant figures in decimal or scientific notation and round to a chosen sig-fig precision.',
    tags: 'significant figures sig figs rounding scientific notation chemistry physics math calculator',
    sample: '0.004560, 3', modes: ['Count & Round Sig Figs'],
    placeholder: 'Enter "number" or "number, targetSigFigs" (e.g., 0.004560, 3)…',
    body: `
  function countSigFigs(raw) {
    const s = raw.trim().replace(/^[+-]/, '');
    const mant = s.split(/e/i)[0];
    if (/^0+(?:\\.0*)?$/.test(mant)) return mant.includes('.') ? Math.max(1, mant.replace(/^0*\\./, '').length) : 1;
    if (mant.includes('.')) return mant.replace('.', '').replace(/^0+/, '').length;
    return mant.replace(/^0+/, '').replace(/0+$/, '').length;
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter "number" or "number, sigFigs" (e.g., 0.004560, 3).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 1 || parts.length > 2) throw new Error('Enter "number" or "number, sigFigs".');
    const rawNum = parts[0].replace(/,/g, '');
    if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?$/i.test(rawNum)) throw new Error('Invalid number: "' + parts[0] + '".');
    const val = cz(Number(rawNum));
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    const inputSigFigs = countSigFigs(rawNum);
    const target = parts.length === 2 ? parseNumToken(parts[1]) : inputSigFigs;
    if (!Number.isInteger(target) || target < 1 || target > 15) throw new Error('Target significant figures must be an integer 1–15.');
    const rounded = val === 0 ? '0' : Number(val.toPrecision(target)).toPrecision(target);
    const scientific = val === 0 ? '0' : val.toExponential(target - 1);
    return { raw: rawNum, value: val, inputSigFigs, targetSigFigs: target, rounded, scientific };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Input sig figs   : ' + r.inputSigFigs,
      'Rounded (' + r.targetSigFigs + ' sf)  : ' + r.rounded,
      'Scientific       : ' + r.scientific
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('0.004560, 3');
  assert.equal(r.inputSigFigs, 4); assert.equal(r.rounded, '0.00456'); assert.equal(r.scientific, '4.56e-3');
  assert.equal(calculate('1200').inputSigFigs, 2);
  assert.equal(calculate('1200.').inputSigFigs, 4);
  assert.throws(() => calculate('12.3, 20'), /integer 1–15/);`
  },

  /* ==========================================================================
   * GROUP 3: PHYSICS, CHEMISTRY & ELECTRICAL ENGINEERING (Ranks 751–775)
   * ======================================================================== */
  {
    rank: 751, id: 'molarity-calc', name: 'Molarity & solution concentration calc', icon: 'percent',
    description: 'Compute molarity (mol/L), required solute mass in grams, or volume from molar mass and moles.',
    tags: 'molarity concentration moles molar mass chemistry solution lab calculator',
    sample: '58.44, 58.44, 1', modes: ['Solve Molarity (mass g, molarMass g/mol, vol L)', 'Solve Mass g (molarity M, molarMass, vol L)', 'Solve Volume L (mass g, molarMass, molarity M)'],
    placeholder: 'Enter "mass_g, molarMass_g_mol, volume_L" (e.g., 58.44, 58.44, 1)…',
    body: `
  function calculate(input, mode = 'Solve Molarity (mass g, molarMass g/mol, vol L)') {
    const t = checkStr(input, 'Enter 3 positive values (e.g., 58.44, 58.44, 1).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 positive values for molarity.');
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('All three values must be greater than 0.');
    let massG, molarMass, volumeL, molarity, moles;
    if (mode.startsWith('Solve Mass')) {
      molarity = a; molarMass = b; volumeL = c; moles = cz(molarity * volumeL); massG = cz(moles * molarMass);
    } else if (mode.startsWith('Solve Volume')) {
      massG = a; molarMass = b; molarity = c; moles = cz(massG / molarMass); volumeL = cz(moles / molarity);
    } else {
      massG = a; molarMass = b; volumeL = c; moles = cz(massG / molarMass); molarity = cz(moles / volumeL);
    }
    return { mode, massG, molarMass, volumeL, moles, molarity, mmolPerL: cz(molarity * 1000) };
  }
  function format(input, mode = 'Solve Molarity (mass g, molarMass g/mol, vol L)') {
    const r = calculate(input, mode);
    return [
      'Molarity (M)     : ' + fmt(r.molarity, 6) + ' mol/L (' + fmt(r.mmolPerL, 3) + ' mM)',
      'Moles (n)        : ' + fmt(r.moles, 6) + ' mol',
      'Solute mass      : ' + fmt(r.massG, 6) + ' g',
      'Solution volume  : ' + fmt(r.volumeL, 6) + ' L'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('58.44, 58.44, 1');
  assert.equal(r.molarity, 1); assert.equal(r.moles, 1);
  const m = calculate('2, 58.44, 0.5', 'Solve Mass g (molarity M, molarMass, vol L)');
  assert.equal(m.massG, 58.44);
  assert.throws(() => calculate('0, 58.44, 1'), /greater than 0/);`
  },
  {
    rank: 752, id: 'dilution-c1v1', name: 'Dilution calculator (C1V1 = C2V2)', icon: 'percent',
    description: 'Solve stock solution dilutions C1V1 = C2V2 for required stock volume, final concentration, or final volume.',
    tags: 'dilution c1v1 c2v2 stock solution concentration buffer chemistry lab calculator',
    sample: '10, 2, 500', modes: ['Solve Stock V1 (C1, C2, V2)', 'Solve Final C2 (C1, V1, V2)', 'Solve Final V2 (C1, V1, C2)'],
    placeholder: 'Enter "C1, C2, V2" to find stock volume V1 (e.g., 10, 2, 500)…',
    body: `
  function calculate(input, mode = 'Solve Stock V1 (C1, C2, V2)') {
    const t = checkStr(input, 'Enter 3 positive values (e.g., 10, 2, 500).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 positive values for C1V1 = C2V2.');
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('All values must be greater than 0.');
    let c1, v1, c2, v2;
    if (mode.startsWith('Solve Final C2')) { c1 = a; v1 = b; v2 = c; c2 = cz((c1 * v1) / v2); }
    else if (mode.startsWith('Solve Final V2')) { c1 = a; v1 = b; c2 = c; v2 = cz((c1 * v1) / c2); }
    else { c1 = a; c2 = b; v2 = c; v1 = cz((c2 * v2) / c1); }
    const solventToAdd = cz(v2 - v1);
    return { mode, c1, v1, c2, v2, solventToAdd, dilutionFactor: cz(c1 / c2) };
  }
  function format(input, mode = 'Solve Stock V1 (C1, C2, V2)') {
    const r = calculate(input, mode);
    return [
      'Stock (C1, V1)   : ' + fmt(r.c1, 6) + ' × ' + fmt(r.v1, 6),
      'Final (C2, V2)   : ' + fmt(r.c2, 6) + ' × ' + fmt(r.v2, 6),
      'Solvent to add   : ' + fmt(r.solventToAdd, 6),
      'Dilution factor  : ' + fmt(r.dilutionFactor, 4) + '×'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('10, 2, 500');
  assert.equal(r.v1, 100); assert.equal(r.solventToAdd, 400); assert.equal(r.dilutionFactor, 5);
  assert.equal(calculate('10, 100, 500', 'Solve Final C2 (C1, V1, V2)').c2, 2);`
  },
  {
    rank: 753, id: 'ph-poh-calc', name: 'pH, pOH, [H+] & [OH-] calculator', icon: 'percent',
    description: 'Convert between pH, pOH, hydronium [H+] and hydroxide [OH-] molarity at 25 °C (Kw = 10⁻¹⁴).',
    tags: 'ph poh hydrogen hydronium hydroxide acid base chemistry concentration calculator',
    sample: '3.5', modes: ['From pH', 'From pOH', 'From [H+] (mol/L)', 'From [OH-] (mol/L)'],
    placeholder: 'Enter pH (0–14), pOH, or molar concentration (e.g., 3.5 or 1e-4)…',
    body: `
  function calculate(input, mode = 'From pH') {
    const t = checkStr(input, 'Enter a pH, pOH, or ion concentration (e.g., 3.5).');
    const [val] = parseNums(t, 1, 1, 'Enter 1 value for the selected pH/pOH mode.');
    let ph, poh, hConc, ohConc;
    if (mode === 'From pOH') {
      if (val < -2 || val > 16) throw new Error('pOH must be in [-2, 16].');
      poh = val; ph = cz(14 - poh); hConc = Math.pow(10, -ph); ohConc = Math.pow(10, -poh);
    } else if (mode === 'From [H+] (mol/L)') {
      if (val <= 0) throw new Error('[H+] concentration must be > 0.');
      hConc = val; ph = cz(-Math.log10(hConc)); poh = cz(14 - ph); ohConc = 1e-14 / hConc;
    } else if (mode === 'From [OH-] (mol/L)') {
      if (val <= 0) throw new Error('[OH-] concentration must be > 0.');
      ohConc = val; poh = cz(-Math.log10(ohConc)); ph = cz(14 - poh); hConc = 1e-14 / ohConc;
    } else {
      if (val < -2 || val > 16) throw new Error('pH must be in [-2, 16].');
      ph = val; poh = cz(14 - ph); hConc = Math.pow(10, -ph); ohConc = Math.pow(10, -poh);
    }
    const nature = Math.abs(ph - 7) < 1e-6 ? 'Neutral' : ph < 7 ? 'Acidic' : 'Basic (alkaline)';
    return { mode, ph, poh, hConc: cz(hConc), ohConc: cz(ohConc), nature };
  }
  function format(input, mode = 'From pH') {
    const r = calculate(input, mode);
    return [
      'pH / pOH         : pH = ' + fmt(r.ph, 4) + ', pOH = ' + fmt(r.poh, 4),
      '[H+] (mol/L)     : ' + fmt(r.hConc, 6) + ' M',
      '[OH-] (mol/L)    : ' + fmt(r.ohConc, 6) + ' M',
      'Classification   : ' + r.nature
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('3');
  assert.equal(r.poh, 11); assert.ok(Math.abs(r.hConc - 1e-3) < 1e-12); assert.equal(r.nature, 'Acidic');
  assert.ok(Math.abs(calculate('1e-7', 'From [H+] (mol/L)').ph - 7) < 1e-12);`
  },
  {
    rank: 754, id: 'half-life-decay', name: 'Half-life & exponential decay calc', icon: 'percent',
    description: 'Compute remaining quantity, decay constant λ, mean lifetime τ, and elapsed half-lives.',
    tags: 'half life radioactive decay exponential constant mean lifetime physics chemistry calculator',
    sample: '100, 15, 5', modes: ['Remaining Amount (N0, time, halfLife)', 'Solve Half-Life (N0, N, time)'],
    placeholder: 'Enter "N0, elapsedTime, halfLife" (e.g., 100, 15, 5)…',
    body: `
  function calculate(input, mode = 'Remaining Amount (N0, time, halfLife)') {
    const t = checkStr(input, 'Enter "N0, elapsedTime, halfLife" (e.g., 100, 15, 5).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 values for exponential decay.');
    if (mode.startsWith('Solve Half-Life')) {
      const [n0, n, time] = [a, b, c];
      if (n0 <= 0 || n <= 0 || n >= n0 || time <= 0) throw new Error('Require N0 > N > 0 and elapsed time > 0.');
      const halfLife = cz((time * Math.LN2) / Math.log(n0 / n));
      const lambda = cz(Math.LN2 / halfLife);
      return { mode, n0, remaining: n, time, halfLife, lambda, meanLifetime: cz(1 / lambda), halfLivesElapsed: cz(time / halfLife) };
    }
    const [n0, time, halfLife] = [a, b, c];
    if (n0 < 0 || time < 0 || halfLife <= 0) throw new Error('Require N0 >= 0, elapsed time >= 0, and half-life > 0.');
    const halfLivesElapsed = cz(time / halfLife);
    const remaining = cz(n0 * Math.pow(0.5, halfLivesElapsed));
    const lambda = cz(Math.LN2 / halfLife);
    return { mode, n0, remaining, decayed: cz(n0 - remaining), time, halfLife, lambda, meanLifetime: cz(1 / lambda), halfLivesElapsed };
  }
  function format(input, mode = 'Remaining Amount (N0, time, halfLife)') {
    const r = calculate(input, mode);
    return [
      'Remaining N(t)   : ' + fmt(r.remaining, 6) + ' (' + fmt(r.halfLivesElapsed, 4) + ' half-lives)',
      'Half-life (t½)   : ' + fmt(r.halfLife, 6),
      'Decay const (λ)  : ' + fmt(r.lambda, 6) + ' / time unit',
      'Mean lifetime (τ): ' + fmt(r.meanLifetime, 6)
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('100, 15, 5');
  assert.equal(r.remaining, 12.5); assert.equal(r.halfLivesElapsed, 3);
  const hl = calculate('100, 12.5, 15', 'Solve Half-Life (N0, N, time)');
  assert.ok(Math.abs(hl.halfLife - 5) < 1e-10);`
  },
  {
    rank: 755, id: 'boyles-law', name: 'Boyle’s law (P1V1 = P2V2) calculator', icon: 'percent',
    description: 'Solve isothermal ideal gas compression and expansion using Boyle’s Law P1V1 = P2V2.',
    tags: 'boyles law gas pressure volume isothermal compression chemistry physics calculator',
    sample: '101.325, 2, 4', modes: ['Solve P2 (P1, V1, V2)', 'Solve V2 (P1, V1, P2)'],
    placeholder: 'Enter "P1, V1, V2" to solve P2 (or "P1, V1, P2" to solve V2)…',
    body: `
  function calculate(input, mode = 'Solve P2 (P1, V1, V2)') {
    const t = checkStr(input, 'Enter 3 positive values (e.g., 101.325, 2, 4).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 positive values for P1V1 = P2V2.');
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('Pressure and volume values must be > 0.');
    const p1 = a, v1 = b;
    const v2 = mode.startsWith('Solve V2') ? cz((p1 * v1) / c) : c;
    const p2 = mode.startsWith('Solve V2') ? c : cz((p1 * v1) / c);
    return { mode, p1, v1, p2, v2, pvConstant: cz(p1 * v1), compressionRatio: cz(v1 / v2) };
  }
  function format(input, mode = 'Solve P2 (P1, V1, V2)') {
    const r = calculate(input, mode);
    return [
      'Initial (P1, V1) : ' + fmt(r.p1, 6) + ', ' + fmt(r.v1, 6),
      'Final   (P2, V2) : ' + fmt(r.p2, 6) + ', ' + fmt(r.v2, 6),
      'Constant (P×V)   : ' + fmt(r.pvConstant, 6),
      'Ratio V1 / V2    : ' + fmt(r.compressionRatio, 4) + '×'
    ].join('\\n');
  }`,
    testBody: `  assert.equal(calculate('100, 2, 4').p2, 50);
  assert.equal(calculate('100, 2, 50', 'Solve V2 (P1, V1, P2)').v2, 4);
  assert.throws(() => calculate('100, 2, 0'), /must be > 0/);`
  },
  {
    rank: 756, id: 'charles-law', name: 'Charles’s law (V1/T1 = V2/T2) calc', icon: 'percent',
    description: 'Solve isobaric thermal gas expansion using Charles’s Law V1/T1 = V2/T2 with Kelvin/Celsius support.',
    tags: 'charles law gas volume temperature kelvin celsius isobaric chemistry physics calculator',
    sample: '2.5, 300, 360', modes: ['Kelvin: Solve V2 (V1, T1 K, T2 K)', 'Celsius: Solve V2 (V1, T1 °C, T2 °C)', 'Kelvin: Solve T2 (V1, T1 K, V2)'],
    placeholder: 'Enter "V1, T1, T2" (e.g., 2.5, 300, 360 in Kelvin)…',
    body: `
  function calculate(input, mode = 'Kelvin: Solve V2 (V1, T1 K, T2 K)') {
    const t = checkStr(input, 'Enter 3 values (e.g., 2.5, 300, 360).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 values for Charles’s Law.');
    if (mode.startsWith('Celsius')) {
      const v1 = a, t1K = b + 273.15, t2K = c + 273.15;
      if (v1 <= 0 || t1K <= 0 || t2K <= 0) throw new Error('Volume must be > 0 and temperatures above absolute zero (-273.15 °C).');
      const v2 = cz((v1 * t2K) / t1K);
      return { mode, v1, t1K: cz(t1K), v2, t2K: cz(t2K), t2C: cz(t2K - 273.15) };
    }
    if (mode.includes('Solve T2')) {
      const [v1, t1K, v2] = [a, b, c];
      if (v1 <= 0 || t1K <= 0 || v2 <= 0) throw new Error('V1, T1 (K), and V2 must be > 0.');
      const t2K = cz((t1K * v2) / v1);
      return { mode, v1, t1K, v2, t2K, t2C: cz(t2K - 273.15) };
    }
    const [v1, t1K, t2K] = [a, b, c];
    if (v1 <= 0 || t1K <= 0 || t2K <= 0) throw new Error('V1, T1 (K), and T2 (K) must be > 0.');
    return { mode, v1, t1K, v2: cz((v1 * t2K) / t1K), t2K, t2C: cz(t2K - 273.15) };
  }
  function format(input, mode = 'Kelvin: Solve V2 (V1, T1 K, T2 K)') {
    const r = calculate(input, mode);
    return [
      'Initial (V1, T1) : ' + fmt(r.v1, 6) + ', ' + fmt(r.t1K, 4) + ' K',
      'Final   (V2, T2) : ' + fmt(r.v2, 6) + ', ' + fmt(r.t2K, 4) + ' K (' + fmt(r.t2C, 2) + ' °C)'
    ].join('\\n');
  }`,
    testBody: `  assert.equal(calculate('2.5, 300, 360').v2, 3);
  assert.equal(calculate('2.5, 300, 3', 'Kelvin: Solve T2 (V1, T1 K, V2)').t2K, 360);
  assert.throws(() => calculate('2, -300, 20', 'Celsius: Solve V2 (V1, T1 °C, T2 °C)'), /absolute zero/);`
  },
  {
    rank: 757, id: 'coulombs-law', name: 'Coulomb’s law electrostatic force', icon: 'percent',
    description: 'Compute electrostatic force F = k|q1·q2|/r² in Newtons (charges in µC, distance in meters).',
    tags: 'coulombs law electrostatic force electric charge microcoulomb physics electromagnetism calculator',
    sample: '2, -3, 0.5', modes: ['Charges in µC & Distance in m', 'Charges in C & Distance in m'],
    placeholder: 'Enter "q1, q2, distance_m" (e.g., 2, -3, 0.5 in µC)…',
    body: `
  const K = 8.9875517923e9;
  function calculate(input, mode = 'Charges in µC & Distance in m') {
    const t = checkStr(input, 'Enter "q1, q2, distance_m" (e.g., 2, -3, 0.5).');
    const [q1In, q2In, r] = parseNums(t, 3, 3, 'Enter 3 values: "q1, q2, distance_m".');
    if (r <= 0) throw new Error('Distance r must be greater than 0.');
    const scale = mode.includes('µC') ? 1e-6 : 1;
    const q1 = q1In * scale, q2 = q2In * scale;
    const signedF = cz((K * q1 * q2) / (r * r));
    const magnitude = cz(Math.abs(signedF));
    const interaction = signedF === 0 ? 'Neutral (zero force)' : signedF < 0 ? 'Attractive (opposite signs)' : 'Repulsive (like signs)';
    return { mode, q1C: q1, q2C: q2, distanceM: r, forceMagnitudeN: magnitude, signedForceN: signedF, interaction };
  }
  function format(input, mode = 'Charges in µC & Distance in m') {
    const r = calculate(input, mode);
    return [
      'Force magnitude  : ' + fmt(r.forceMagnitudeN, 6) + ' N',
      'Interaction      : ' + r.interaction,
      'Separation (r)   : ' + fmt(r.distanceM, 6) + ' m'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('2, -3, 0.5');
  assert.ok(Math.abs(r.forceMagnitudeN - 8.9875517923e9 * 6e-12 / 0.25) < 1e-9);
  assert.match(r.interaction, /Attractive/);
  assert.equal(Object.is(calculate('-0, 3, 1').forceMagnitudeN, 0), true);`
  },
  {
    rank: 758, id: 'magnetic-flux', name: 'Magnetic flux (Φ = B·A·cos θ) calc', icon: 'percent',
    description: 'Compute magnetic flux in Webers (Wb) and Maxwells (Mx) from field B (T), area A (m²), and angle.',
    tags: 'magnetic flux weber tesla maxwell electromagnetism faraday physics calculator',
    sample: '0.5, 0.04, 30', modes: ['Magnetic Flux'],
    placeholder: 'Enter "field_T, area_m2" (optional 3rd: angle_deg, default 0)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "field_T, area_m2" (optional 3rd: angle_deg), e.g., 0.5, 0.04, 30.');
    const [B, A, deg = 0] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "field_T, area_m2" (optional angle_deg).');
    if (A < 0) throw new Error('Area cannot be negative.');
    const cosA = Math.abs(Math.cos((deg * Math.PI) / 180)) < 1e-12 ? 0 : Math.cos((deg * Math.PI) / 180);
    const fluxWb = cz(B * A * cosA);
    return { fieldT: B, areaM2: A, angleDeg: deg, fluxWb, fluxMwb: cz(fluxWb * 1e3), fluxMaxwells: cz(fluxWb * 1e8) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Flux (Φ)         : ' + fmt(r.fluxWb, 6) + ' Wb (' + fmt(r.fluxMwb, 4) + ' mWb)',
      'In Maxwells      : ' + fmt(r.fluxMaxwells, 4) + ' Mx',
      'Angle (θ)        : ' + fmt(r.angleDeg, 2) + '°'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('0.5, 0.04, 60');
  assert.ok(Math.abs(r.fluxWb - 0.01) < 1e-12);
  assert.equal(Object.is(calculate('0.5, 0.04, 90').fluxWb, 0), true);`
  },
  {
    rank: 759, id: 'transformer-turns', name: 'Transformer turns & voltage ratio', icon: 'percent',
    description: 'Calculate ideal transformer secondary voltage, turns ratio (Np/Ns), current ratio, and reflected impedance.',
    tags: 'transformer turns ratio voltage current impedance step up step down electronics calculator',
    sample: '120, 1000, 100', modes: ['Solve Secondary V (Vp, Np, Ns)', 'Solve Secondary Turns Ns (Vp, Vs, Np)'],
    placeholder: 'Enter "primaryV, primaryTurns, secondaryTurns" (e.g., 120, 1000, 100)…',
    body: `
  function calculate(input, mode = 'Solve Secondary V (Vp, Np, Ns)') {
    const t = checkStr(input, 'Enter "Vp, Np, Ns" (e.g., 120, 1000, 100).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 positive values for the transformer.');
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('All voltage and turn values must be > 0.');
    let vp, vs, np, ns;
    if (mode.startsWith('Solve Secondary Turns')) { vp = a; vs = b; np = c; ns = cz((np * vs) / vp); }
    else { vp = a; np = b; ns = c; vs = cz((vp * ns) / np); }
    const ratio = cz(np / ns);
    const kind = Math.abs(ratio - 1) < 1e-9 ? 'Isolation (1:1)' : ratio > 1 ? 'Step-down' : 'Step-up';
    return { mode, vp, vs, np, ns, turnsRatio: ratio, impedanceRatio: cz(ratio * ratio), kind };
  }
  function format(input, mode = 'Solve Secondary V (Vp, Np, Ns)') {
    const r = calculate(input, mode);
    return [
      'Type             : ' + r.kind + ' (' + fmt(r.turnsRatio, 4) + ' : 1)',
      'Primary / Sec V  : ' + fmt(r.vp, 4) + ' V → ' + fmt(r.vs, 4) + ' V',
      'Turns (Np / Ns)  : ' + fmt(r.np, 2) + ' / ' + fmt(r.ns, 2),
      'Impedance ratio  : ' + fmt(r.impedanceRatio, 4) + ' : 1 (Zp/Zs)'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('120, 1000, 100');
  assert.equal(r.vs, 12); assert.equal(r.turnsRatio, 10); assert.equal(r.impedanceRatio, 100);
  assert.equal(calculate('120, 12, 1000', 'Solve Secondary Turns Ns (Vp, Vs, Np)').ns, 100);`
  },
  {
    rank: 760, id: 'ac-rms-peak', name: 'AC sine wave RMS / peak / Vpp calc', icon: 'percent',
    description: 'Convert pure sine-wave AC voltage or current between RMS, Peak (Vp), Peak-to-Peak (Vpp), and Average.',
    tags: 'ac voltage rms peak peak-to-peak vpp sine wave oscilloscope electronics calculator',
    sample: '120', modes: ['From RMS (Vrms)', 'From Peak (Vp)', 'From Peak-to-Peak (Vpp)'],
    placeholder: 'Enter voltage/current amplitude (e.g., 120 for 120 Vrms)…',
    body: `
  function calculate(input, mode = 'From RMS (Vrms)') {
    const t = checkStr(input, 'Enter a non-negative amplitude (e.g., 120).');
    const [val] = parseNums(t, 1, 1, 'Enter 1 non-negative value.');
    if (val < 0) throw new Error('Amplitude cannot be negative.');
    let peak;
    if (mode.includes('Peak-to-Peak')) peak = val / 2;
    else if (mode.includes('Peak')) peak = val;
    else peak = val * Math.SQRT2;
    return { mode, rms: cz(peak / Math.SQRT2), peak: cz(peak), peakToPeak: cz(2 * peak), avgRectified: cz((2 * peak) / Math.PI) };
  }
  function format(input, mode = 'From RMS (Vrms)') {
    const r = calculate(input, mode);
    return [
      'RMS              : ' + fmt(r.rms, 6),
      'Peak (Vp)        : ' + fmt(r.peak, 6),
      'Peak-to-Peak     : ' + fmt(r.peakToPeak, 6),
      'Rectified avg    : ' + fmt(r.avgRectified, 6)
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('120');
  assert.ok(Math.abs(r.peak - 120 * Math.SQRT2) < 1e-9);
  assert.ok(Math.abs(calculate('339.41125497', 'From Peak-to-Peak (Vpp)').rms - 120) < 1e-6);
  assert.equal(Object.is(calculate('-0').rms, 0), true);`
  },
  {
    rank: 761, id: 'three-phase-power', name: 'Three-phase AC power calculator', icon: 'percent',
    description: 'Compute balanced 3-phase real power (kW), apparent power (kVA), and reactive power (kVAR).',
    tags: 'three phase 3-phase ac power kw kva kvar voltage current power factor electrical calculator',
    sample: '400, 25, 0.85', modes: ['Line-to-Line Voltage (V_L, I_L, PF)'],
    placeholder: 'Enter "lineVoltage_V, lineCurrent_A" (optional 3rd: powerFactor 0–1, default 0.85)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "lineVoltage_V, lineCurrent_A" (optional 3rd: PF), e.g., 400, 25, 0.85.');
    const [vL, iL, pf = 0.85] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "lineVoltage_V, lineCurrent_A, powerFactor".');
    if (vL < 0 || iL < 0 || pf < 0 || pf > 1) throw new Error('Voltage/current must be >= 0 and power factor in [0, 1].');
    const apparentVa = cz(Math.sqrt(3) * vL * iL);
    const realW = cz(apparentVa * pf);
    const sinPhi = Math.sqrt(Math.max(0, 1 - pf * pf));
    const reactiveVar = cz(apparentVa * sinPhi);
    return { vL, iL, pf, realW, realKw: cz(realW / 1000), apparentVa, apparentKva: cz(apparentVa / 1000), reactiveVar, reactiveKvar: cz(reactiveVar / 1000) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Real power (P)   : ' + fmt(r.realKw, 4) + ' kW (' + fmt(r.realW, 2) + ' W)',
      'Apparent (S)     : ' + fmt(r.apparentKva, 4) + ' kVA',
      'Reactive (Q)     : ' + fmt(r.reactiveKvar, 4) + ' kVAR',
      'Power factor     : ' + fmt(r.pf, 4)
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('400, 25, 0.8');
  assert.ok(Math.abs(r.apparentVa - Math.sqrt(3) * 10000) < 1e-9);
  assert.ok(Math.abs(r.realW - Math.sqrt(3) * 8000) < 1e-9);
  assert.equal(Object.is(calculate('400, -0, 1').realW, 0), true);`
  },
  {
    rank: 762, id: 'power-factor-calc', name: 'Power factor & correction capacitor', icon: 'percent',
    description: 'Compute AC power factor, phase angle φ, reactive power Q, and capacitor kVAR to reach target PF.',
    tags: 'power factor pf kva kw kvar reactive power phase angle capacitor correction electrical calculator',
    sample: '80, 100, 0.95', modes: ['From Real kW & Apparent kVA'],
    placeholder: 'Enter "realPower_kW, apparentPower_kVA" (optional 3rd: targetPF, default 0.95)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "realPower_kW, apparentPower_kVA" (optional 3rd: targetPF), e.g., 80, 100, 0.95.');
    const [kw, kva, targetPf = 0.95] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "real_kW, apparent_kVA, targetPF".');
    if (kw < 0 || kva <= 0 || kw > kva) throw new Error('Require kVA > 0 and 0 <= kW <= kVA.');
    if (targetPf <= 0 || targetPf > 1) throw new Error('Target PF must be in (0, 1].');
    const pf = cz(kw / kva);
    const angleRad = Math.acos(Math.max(-1, Math.min(1, pf)));
    const angleDeg = cz((angleRad * 180) / Math.PI);
    const kvar = cz(Math.sqrt(Math.max(0, kva * kva - kw * kw)));
    const targetKvar = kw * Math.tan(Math.acos(targetPf));
    const correctionKvar = cz(Math.max(0, kvar - targetKvar));
    return { kw, kva, pf, angleDeg, kvar, targetPf, correctionKvar };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Power factor     : ' + fmt(r.pf, 4) + ' (φ = ' + fmt(r.angleDeg, 2) + '°)',
      'Reactive (Q)     : ' + fmt(r.kvar, 4) + ' kVAR',
      'Capacitor needed : ' + fmt(r.correctionKvar, 4) + ' kVAR (to reach PF ' + fmt(r.targetPf, 2) + ')'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('80, 100, 0.95');
  assert.equal(r.pf, 0.8); assert.equal(r.kvar, 60); assert.ok(r.correctionKvar > 33 && r.correctionKvar < 34);
  assert.throws(() => calculate('120, 100'), /0 <= kW <= kVA/);`
  },
  {
    rank: 763, id: 'voltage-drop-wire', name: 'Wire voltage drop calculator', icon: 'percent',
    description: 'Compute DC / single-phase AC voltage drop and percentage loss over copper or aluminum AWG wire.',
    tags: 'voltage drop wire awg cable copper aluminum current distance nec electrical calculator',
    sample: '120, 15, 100, 12', modes: ['Copper (1-phase / DC)', 'Aluminum (1-phase / DC)', 'Copper (3-phase)'],
    placeholder: 'Enter "voltage_V, current_A, oneWayFeet, awgGauge" (e.g., 120, 15, 100, 12)…',
    body: `
  function calculate(input, mode = 'Copper (1-phase / DC)') {
    const t = checkStr(input, 'Enter "voltage_V, current_A, oneWayFeet, awgGauge" (e.g., 120, 15, 100, 12).');
    const [volts, amps, feet, awg] = parseNums(t, 4, 4, 'Enter 4 values: "voltage_V, current_A, oneWayFeet, awgGauge".');
    if (volts <= 0 || amps < 0 || feet < 0 || !Number.isInteger(awg) || awg < -3 || awg > 40) {
      throw new Error('Voltage must be > 0, current/distance >= 0, and AWG an integer -3..40.');
    }
    const rho = mode.startsWith('Aluminum') ? 2.82e-8 : 1.7241e-8;
    const dMm = 0.127 * Math.pow(92, (36 - awg) / 39);
    const areaM2 = (Math.PI / 4) * Math.pow(dMm * 1e-3, 2);
    const lengthM = feet * 0.3048;
    const factor = mode.includes('3-phase') ? Math.sqrt(3) : 2;
    const dropV = cz((factor * lengthM * amps * rho) / areaM2);
    const dropPct = cz((dropV / volts) * 100);
    const loadV = cz(Math.max(0, volts - dropV));
    return { mode, volts, amps, feet, awg, dropV, dropPct, loadV, necOk: dropPct <= 3 };
  }
  function format(input, mode = 'Copper (1-phase / DC)') {
    const r = calculate(input, mode);
    return [
      'Voltage drop     : ' + fmt(r.dropV, 4) + ' V (' + fmt(r.dropPct, 2) + '%)',
      'Voltage at load  : ' + fmt(r.loadV, 4) + ' V (from ' + fmt(r.volts, 2) + ' V)',
      'NEC 3% branch    : ' + (r.necOk ? 'PASS (<= 3%)' : 'EXCEEDS 3% target')
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('120, 15, 100, 12');
  assert.ok(r.dropV > 4.5 && r.dropV < 5.2); assert.equal(r.necOk, false);
  assert.equal(Object.is(calculate('120, -0, 100, 12').dropV, 0), true);`
  },
  {
    rank: 764, id: 'opamp-gain-calc', name: 'Op-amp gain calculator', icon: 'percent',
    description: 'Calculate inverting and non-inverting op-amp voltage gain, gain in dB, and output voltage.',
    tags: 'opamp op-amp operational amplifier gain inverting non-inverting decibel electronics calculator',
    sample: '10000, 1000, 0.5', modes: ['Non-Inverting (1 + Rf/Rin)', 'Inverting (-Rf/Rin)'],
    placeholder: 'Enter "Rf_ohm, Rin_ohm" (optional 3rd: Vin_V), e.g., 10000, 1000, 0.5…',
    body: `
  function calculate(input, mode = 'Non-Inverting (1 + Rf/Rin)') {
    const t = checkStr(input, 'Enter "Rf, Rin" (optional 3rd: Vin), e.g., 10000, 1000, 0.5.');
    const [rf, rin, vin = 1] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "Rf, Rin" (optional Vin).');
    if (rf < 0 || rin <= 0) throw new Error('Rf must be >= 0 and Rin > 0.');
    const inv = mode.startsWith('Inverting');
    const gain = inv ? cz(-(rf / rin)) : cz(1 + rf / rin);
    const gainDb = Math.abs(gain) > 0 ? cz(20 * Math.log10(Math.abs(gain))) : null;
    return { mode, rf, rin, vin, gain, gainDb, vout: cz(gain * vin) };
  }
  function format(input, mode = 'Non-Inverting (1 + Rf/Rin)') {
    const r = calculate(input, mode);
    return [
      'Voltage gain Av  : ' + fmt(r.gain, 6) + ' V/V',
      'Gain in dB       : ' + (r.gainDb === null ? '-∞ dB' : fmt(r.gainDb, 3) + ' dB'),
      'Output Vout      : ' + fmt(r.vout, 6) + ' V (for Vin = ' + fmt(r.vin, 4) + ' V)'
    ].join('\\n');
  }`,
    testBody: `  const ni = calculate('10000, 1000, 0.5');
  assert.equal(ni.gain, 11); assert.equal(ni.vout, 5.5);
  const inv = calculate('10000, 1000, 0.5', 'Inverting (-Rf/Rin)');
  assert.equal(inv.gain, -10); assert.equal(inv.gainDb, 20);`
  },
  {
    rank: 765, id: 'timer-555-astable', name: '555 timer astable frequency & duty calc', icon: 'percent',
    description: 'Compute NE555 astable oscillator frequency, period, high/low times, and duty cycle from R1, R2, and C.',
    tags: '555 timer ne555 astable oscillator frequency duty cycle pwm electronics circuit calculator',
    sample: '1000, 10000, 10', modes: ['R1 (Ω), R2 (Ω), C (µF)'],
    placeholder: 'Enter "R1_ohm, R2_ohm, C_uF" (e.g., 1000, 10000, 10)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "R1_ohm, R2_ohm, C_uF" (e.g., 1000, 10000, 10).');
    const [r1, r2, cUf] = parseNums(t, 3, 3, 'Enter 3 positive values: "R1_ohm, R2_ohm, C_uF".');
    if (r1 <= 0 || r2 <= 0 || cUf <= 0) throw new Error('R1, R2, and C must all be greater than 0.');
    const c = cUf * 1e-6;
    const tHigh = cz(Math.LN2 * (r1 + r2) * c);
    const tLow = cz(Math.LN2 * r2 * c);
    const periodS = cz(tHigh + tLow);
    const freqHz = cz(1 / periodS);
    const dutyPct = cz((tHigh / periodS) * 100);
    return { r1, r2, cUf, freqHz, periodS, tHighS: tHigh, tLowS: tLow, dutyPct };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Frequency (f)    : ' + fmt(r.freqHz, 6) + ' Hz',
      'Period (T)       : ' + fmt(r.periodS * 1000, 4) + ' ms',
      'High / Low time  : ' + fmt(r.tHighS * 1000, 4) + ' ms / ' + fmt(r.tLowS * 1000, 4) + ' ms',
      'Duty cycle       : ' + fmt(r.dutyPct, 3) + '%'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('1000, 10000, 10');
  const expF = 1 / (Math.LN2 * (1000 + 20000) * 10e-6);
  assert.ok(Math.abs(r.freqHz - expF) < 1e-9);
  assert.ok(Math.abs(r.dutyPct - (11 / 21) * 100) < 1e-9);`
  },
  {
    rank: 766, id: 'wheatstone-bridge', name: 'Wheatstone bridge calculator', icon: 'percent',
    description: 'Solve balanced unknown resistance Rx = R3·R2/R1 or bridge output voltage Vg across resistors.',
    tags: 'wheatstone bridge sensor strain gauge resistance balance voltage electronics calculator',
    sample: '1000, 2000, 1500', modes: ['Balanced Unknown Rx (R1, R2, R3)', 'Bridge Output Vg (R1, R2, R3, R4, Vin)'],
    placeholder: 'Enter "R1, R2, R3" (balanced Rx) or "R1, R2, R3, R4, Vin"…',
    body: `
  function calculate(input, mode = 'Balanced Unknown Rx (R1, R2, R3)') {
    const t = checkStr(input, 'Enter "R1, R2, R3" (e.g., 1000, 2000, 1500) or "R1, R2, R3, R4, Vin".');
    if (mode.startsWith('Bridge Output')) {
      const [r1, r2, r3, r4, vin] = parseNums(t, 5, 5, 'Enter 5 values: "R1, R2, R3, R4, Vin".');
      if (r1 <= 0 || r2 <= 0 || r3 <= 0 || r4 <= 0) throw new Error('All resistor values must be > 0.');
      const vg = cz(vin * (r2 / (r1 + r2) - r4 / (r3 + r4)));
      return { mode, r1, r2, r3, r4, vin, bridgeVoltageV: vg, balanced: Math.abs(vg) < 1e-12 };
    }
    const [r1, r2, r3] = parseNums(t, 3, 3, 'Enter 3 positive resistances: "R1, R2, R3".');
    if (r1 <= 0 || r2 <= 0 || r3 <= 0) throw new Error('All resistor values must be > 0.');
    const rx = cz((r3 * r2) / r1);
    return { mode, r1, r2, r3, rx };
  }
  function format(input, mode = 'Balanced Unknown Rx (R1, R2, R3)') {
    const r = calculate(input, mode);
    if (mode.startsWith('Bridge Output')) {
      return ['Bridge Vg        : ' + fmt(r.bridgeVoltageV, 6) + ' V', 'Status           : ' + (r.balanced ? 'Balanced (0 V)' : 'Unbalanced')].join('\\n');
    }
    return ['Balanced Rx      : ' + fmt(r.rx, 6) + ' Ω', 'Formula          : Rx = R3 × (R2 / R1)'].join('\\n');
  }`,
    testBody: `  assert.equal(calculate('1000, 2000, 1500').rx, 3000);
  const b = calculate('1000, 2000, 1500, 3000, 10', 'Bridge Output Vg (R1, R2, R3, R4, Vin)');
  assert.equal(Object.is(b.bridgeVoltageV, 0), true); assert.equal(b.balanced, true);`
  },
  {
    rank: 767, id: 'resonant-lc-freq', name: 'LC resonant frequency calculator', icon: 'percent',
    description: 'Compute tank circuit resonant frequency f = 1/(2π√LC) and characteristic impedance √(L/C).',
    tags: 'lc resonant frequency tank circuit inductor capacitor rf filter electronics calculator',
    sample: '10, 100', modes: ['L (µH) & C (pF)', 'L (mH) & C (µF)'],
    placeholder: 'Enter "inductance, capacitance" (e.g., 10, 100 for 10 µH & 100 pF)…',
    body: `
  function calculate(input, mode = 'L (µH) & C (pF)') {
    const t = checkStr(input, 'Enter "L, C" (e.g., 10, 100).');
    const [lIn, cIn] = parseNums(t, 2, 2, 'Enter 2 positive values: "inductance, capacitance".');
    if (lIn <= 0 || cIn <= 0) throw new Error('Inductance and capacitance must be > 0.');
    const L = mode.includes('mH') ? lIn * 1e-3 : lIn * 1e-6;
    const C = mode.includes('µF') ? cIn * 1e-6 : cIn * 1e-12;
    const freqHz = cz(1 / (2 * Math.PI * Math.sqrt(L * C)));
    const impedanceOhm = cz(Math.sqrt(L / C));
    return { mode, freqHz, freqKhz: cz(freqHz / 1e3), freqMhz: cz(freqHz / 1e6), impedanceOhm };
  }
  function format(input, mode = 'L (µH) & C (pF)') {
    const r = calculate(input, mode);
    return [
      'Resonant freq    : ' + fmt(r.freqHz, 4) + ' Hz (' + fmt(r.freqMhz, 6) + ' MHz)',
      'In kHz           : ' + fmt(r.freqKhz, 4) + ' kHz',
      'Char. impedance  : ' + fmt(r.impedanceOhm, 4) + ' Ω (√(L/C))'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('10, 100');
  assert.ok(Math.abs(r.freqHz - 1 / (2 * Math.PI * Math.sqrt(10e-6 * 100e-12))) < 1e-3);
  assert.ok(Math.abs(r.impedanceOhm - Math.sqrt(10e-6 / 100e-12)) < 1e-6);`
  },
  {
    rank: 768, id: 'db-spl-distance', name: 'Sound SPL distance attenuation calc', icon: 'percent',
    description: 'Compute free-field inverse-square sound pressure level (dB SPL) drop between distances d1 and d2.',
    tags: 'db spl sound level distance inverse square acoustics audio live sound physics calculator',
    sample: '95, 1, 10', modes: ['Point Source (−20 log10(d2/d1))', 'Line Source (−10 log10(d2/d1))'],
    placeholder: 'Enter "spl1_dB, dist1, dist2" (e.g., 95, 1, 10)…',
    body: `
  function calculate(input, mode = 'Point Source (−20 log10(d2/d1))') {
    const t = checkStr(input, 'Enter "spl1_dB, dist1, dist2" (e.g., 95, 1, 10).');
    const [spl1, d1, d2] = parseNums(t, 3, 3, 'Enter 3 values: "spl1_dB, dist1, dist2".');
    if (d1 <= 0 || d2 <= 0) throw new Error('Distances d1 and d2 must be greater than 0.');
    const coeff = mode.startsWith('Line') ? 10 : 20;
    const deltaDb = cz(-coeff * Math.log10(d2 / d1));
    const spl2 = cz(spl1 + deltaDb);
    return { mode, spl1, d1, d2, deltaDb, spl2 };
  }
  function format(input, mode = 'Point Source (−20 log10(d2/d1))') {
    const r = calculate(input, mode);
    return [
      'Initial level    : ' + fmt(r.spl1, 2) + ' dB SPL @ ' + fmt(r.d1, 3),
      'Attenuation      : ' + (r.deltaDb >= 0 ? '+' : '') + fmt(r.deltaDb, 3) + ' dB',
      'Level at d2      : ' + fmt(r.spl2, 3) + ' dB SPL @ ' + fmt(r.d2, 3)
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('95, 1, 10');
  assert.equal(r.deltaDb, -20); assert.equal(r.spl2, 75);
  assert.equal(calculate('95, 1, 10', 'Line Source (−10 log10(d2/d1))').spl2, 85);`
  },
  {
    rank: 769, id: 'doppler-shift', name: 'Acoustic Doppler shift calculator', icon: 'percent',
    description: 'Compute observed wave frequency and shift for approaching or receding sound sources and observers.',
    tags: 'doppler effect shift frequency sound acoustic siren velocity physics calculator',
    sample: '440, 30, 0', modes: ['Source Approaching (+vs)', 'Source Receding (−vs)'],
    placeholder: 'Enter "sourceFreq_Hz, sourceSpeed_m_s" (optional: observerSpeed, soundSpeed=343)…',
    body: `
  function calculate(input, mode = 'Source Approaching (+vs)') {
    const t = checkStr(input, 'Enter "sourceFreq_Hz, sourceSpeed_m_s" (optional: observerSpeed, waveSpeed).');
    const [f0, vs, vo = 0, c = 343] = parseNums(t, 2, 4, 'Enter 2 to 4 values: "f0_Hz, sourceSpeed, observerSpeed, waveSpeed".');
    if (f0 <= 0 || c <= 0 || vs < 0) throw new Error('Frequency and wave speed must be > 0 and source speed >= 0.');
    const approaching = mode.startsWith('Source Approaching');
    const denom = approaching ? c - vs : c + vs;
    if (denom <= 0) throw new Error('Source speed must be below wave speed (' + c + ' m/s) for subsonic Doppler.');
    const fObs = cz(f0 * ((c + vo) / denom));
    return { mode, f0, vs, vo, waveSpeed: c, observedFreqHz: fObs, shiftHz: cz(fObs - f0), shiftPct: cz(((fObs - f0) / f0) * 100) };
  }
  function format(input, mode = 'Source Approaching (+vs)') {
    const r = calculate(input, mode);
    return [
      'Emitted freq     : ' + fmt(r.f0, 4) + ' Hz',
      'Observed freq    : ' + fmt(r.observedFreqHz, 4) + ' Hz',
      'Doppler shift    : ' + (r.shiftHz >= 0 ? '+' : '') + fmt(r.shiftHz, 4) + ' Hz (' + fmt(r.shiftPct, 3) + '%)'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('440, 34.3, 0, 343');
  assert.ok(Math.abs(r.observedFreqHz - 440 / 0.9) < 1e-9);
  assert.throws(() => calculate('440, 343, 0, 343'), /below wave speed/);`
  },
  {
    rank: 770, id: 'escape-velocity', name: 'Escape velocity calculator', icon: 'percent',
    description: 'Compute planetary escape velocity v_e = √(2GM/R) and circular orbital velocity from mass and radius.',
    tags: 'escape velocity gravity orbit planet astrophysics space rocket physics calculator',
    sample: '5.9722e24, 6371000', modes: ['From Mass (kg) & Radius (m)'],
    placeholder: 'Enter "mass_kg, radius_m" (Earth: 5.9722e24, 6371000)…',
    body: `
  const G = 6.67430e-11;
  function calculate(input) {
    const t = checkStr(input, 'Enter "mass_kg, radius_m" (e.g., 5.9722e24, 6371000).');
    const [mass, radius] = parseNums(t, 2, 2, 'Enter 2 positive values: "mass_kg, radius_m".');
    if (mass <= 0 || radius <= 0) throw new Error('Mass and radius must be greater than 0.');
    const vEsc = cz(Math.sqrt((2 * G * mass) / radius));
    const vOrb = cz(vEsc / Math.SQRT2);
    const surfaceG = cz((G * mass) / (radius * radius));
    return { mass, radius, escapeVelocityMs: vEsc, escapeVelocityKms: cz(vEsc / 1000), circularOrbitMs: vOrb, surfaceGravityMs2: surfaceG };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Escape velocity  : ' + fmt(r.escapeVelocityMs, 2) + ' m/s (' + fmt(r.escapeVelocityKms, 4) + ' km/s)',
      'Low orbit speed  : ' + fmt(r.circularOrbitMs, 2) + ' m/s',
      'Surface gravity  : ' + fmt(r.surfaceGravityMs2, 4) + ' m/s²'
    ].join('\\n');
  }`,
    testBody: `  const earth = calculate('5.9722e24, 6371000');
  assert.ok(earth.escapeVelocityKms > 11.15 && earth.escapeVelocityKms < 11.22);
  assert.throws(() => calculate('0, 6371000'), /greater than 0/);`
  },
  {
    rank: 771, id: 'orbital-period', name: 'Kepler orbital period calculator', icon: 'percent',
    description: 'Compute satellite orbital period T = 2π√(a³/GM) and mean orbital speed from semi-major axis and mass.',
    tags: 'orbital period kepler third law satellite orbit space astrophysics physics calculator',
    sample: '6771000, 5.9722e24', modes: ['Axis (m) & Central Mass (kg)', 'Earth Altitude (km) Only'],
    placeholder: 'Enter "semiMajorAxis_m, centralMass_kg" (or Earth altitude in km)…',
    body: `
  const G = 6.67430e-11, M_EARTH = 5.9722e24, R_EARTH = 6371000;
  function calculate(input, mode = 'Axis (m) & Central Mass (kg)') {
    const t = checkStr(input, 'Enter "semiMajorAxis_m, centralMass_kg" or Earth altitude in km.');
    let a, M;
    if (mode.startsWith('Earth Altitude')) {
      const [altKm] = parseNums(t, 1, 1, 'Enter 1 altitude value in km (e.g., 400 for ISS).');
      if (altKm <= 0) throw new Error('Altitude must be greater than 0 km.');
      a = R_EARTH + altKm * 1000; M = M_EARTH;
    } else {
      [a, M] = parseNums(t, 2, 2, 'Enter 2 positive values: "semiMajorAxis_m, centralMass_kg".');
      if (a <= 0 || M <= 0) throw new Error('Semi-major axis and central mass must be > 0.');
    }
    const periodS = cz(2 * Math.PI * Math.sqrt((a * a * a) / (G * M)));
    const speedMs = cz((2 * Math.PI * a) / periodS);
    return { mode, semiMajorAxisM: a, centralMassKg: M, periodS, periodMin: cz(periodS / 60), periodHours: cz(periodS / 3600), periodDays: cz(periodS / 86400), speedMs };
  }
  function format(input, mode = 'Axis (m) & Central Mass (kg)') {
    const r = calculate(input, mode);
    return [
      'Orbital period   : ' + fmt(r.periodMin, 3) + ' min (' + fmt(r.periodHours, 4) + ' hrs / ' + fmt(r.periodDays, 4) + ' d)',
      'In seconds       : ' + fmt(r.periodS, 2) + ' s',
      'Mean speed       : ' + fmt(r.speedMs, 2) + ' m/s (' + fmt(r.speedMs / 1000, 4) + ' km/s)'
    ].join('\\n');
  }`,
    testBody: `  const iss = calculate('400', 'Earth Altitude (km) Only');
  assert.ok(iss.periodMin > 92 && iss.periodMin < 93);
  const r = calculate('6771000, 5.9722e24');
  assert.ok(Math.abs(r.periodMin - iss.periodMin) < 1e-6);`
  },
  {
    rank: 772, id: 'reynolds-number', name: 'Reynolds number & flow regime calc', icon: 'percent',
    description: 'Compute dimensionless Reynolds number Re = ρvL/μ and classify laminar, transitional, or turbulent pipe flow.',
    tags: 'reynolds number laminar turbulent fluid mechanics pipe flow viscosity engineering calculator',
    sample: '1000, 1.5, 0.05, 0.001', modes: ['Dynamic Viscosity (ρ, v, D, μ)', 'Kinematic Viscosity (v, D, ν)'],
    placeholder: 'Enter "density_kg_m3, velocity_m_s, diameter_m, viscosity_Pa_s"…',
    body: `
  function calculate(input, mode = 'Dynamic Viscosity (ρ, v, D, μ)') {
    const t = checkStr(input, 'Enter "density, velocity, diameter, dynamicViscosity" (e.g., 1000, 1.5, 0.05, 0.001).');
    let re;
    if (mode.startsWith('Kinematic')) {
      const [v, d, nu] = parseNums(t, 3, 3, 'Enter 3 positive values: "velocity_m_s, diameter_m, kinematicVisc_m2_s".');
      if (v < 0 || d <= 0 || nu <= 0) throw new Error('Velocity must be >= 0 and diameter/viscosity > 0.');
      re = cz((v * d) / nu);
    } else {
      const [rho, v, d, mu] = parseNums(t, 4, 4, 'Enter 4 values: "density, velocity, diameter, dynamicViscosity".');
      if (rho <= 0 || v < 0 || d <= 0 || mu <= 0) throw new Error('Density, diameter, and viscosity must be > 0; velocity >= 0.');
      re = cz((rho * v * d) / mu);
    }
    const regime = re < 2300 ? 'Laminar (Re < 2,300)' : re <= 4000 ? 'Transitional (2,300–4,000)' : 'Turbulent (Re > 4,000)';
    return { mode, reynoldsNumber: re, regime };
  }
  function format(input, mode = 'Dynamic Viscosity (ρ, v, D, μ)') {
    const r = calculate(input, mode);
    return ['Reynolds number  : ' + fmt(r.reynoldsNumber, 2), 'Pipe flow regime : ' + r.regime].join('\\n');
  }`,
    testBody: `  const r = calculate('1000, 1.5, 0.05, 0.001');
  assert.equal(r.reynoldsNumber, 75000); assert.match(r.regime, /Turbulent/);
  assert.ok(Math.abs(calculate('1.5, 0.05, 1e-6', 'Kinematic Viscosity (v, D, ν)').reynoldsNumber - 75000) < 1e-9);`
  },
  {
    rank: 773, id: 'bernoulli-pressure', name: 'Bernoulli equation pressure calculator', icon: 'percent',
    description: 'Solve incompressible steady fluid flow P1 + ½ρv1² + ρgh1 = P2 + ½ρv2² + ρgh2 for downstream pressure P2.',
    tags: 'bernoulli equation fluid dynamics pressure velocity head pipe engineering physics calculator',
    sample: '200000, 2, 0, 6, 0, 1000', modes: ['Solve P2 (Pa)'],
    placeholder: 'Enter "P1_Pa, v1_m_s, h1_m, v2_m_s, h2_m" (optional 6th: density=1000)…',
    body: `
  const G = 9.80665;
  function calculate(input) {
    const t = checkStr(input, 'Enter "P1_Pa, v1, h1, v2, h2" (optional 6th: density kg/m³), e.g., 200000, 2, 0, 6, 0, 1000.');
    const [p1, v1, h1, v2, h2, rho = 1000] = parseNums(t, 5, 6, 'Enter 5 or 6 values: "P1_Pa, v1, h1, v2, h2" (optional density).');
    if (rho <= 0) throw new Error('Fluid density must be greater than 0.');
    const dyn1 = 0.5 * rho * v1 * v1, dyn2 = 0.5 * rho * v2 * v2;
    const pot1 = rho * G * h1, pot2 = rho * G * h2;
    const totalHeadPa = cz(p1 + dyn1 + pot1);
    const p2 = cz(totalHeadPa - dyn2 - pot2);
    return { p1, p2, p2Kpa: cz(p2 / 1000), deltaP: cz(p2 - p1), totalHeadPa };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Downstream P2    : ' + fmt(r.p2, 2) + ' Pa (' + fmt(r.p2Kpa, 4) + ' kPa)',
      'Pressure change  : ' + (r.deltaP >= 0 ? '+' : '') + fmt(r.deltaP, 2) + ' Pa',
      'Total head (P0)  : ' + fmt(r.totalHeadPa, 2) + ' Pa'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('200000, 2, 0, 6, 0, 1000');
  assert.equal(r.p2, 184000); assert.equal(r.deltaP, -16000);`
  },
  {
    rank: 774, id: 'thermal-expansion', name: 'Linear thermal expansion calculator', icon: 'percent',
    description: 'Compute linear expansion ΔL = α·L0·ΔT and final length using material CTE (steel, aluminum, copper, custom).',
    tags: 'thermal expansion cte linear delta length temperature steel aluminum engineering calculator',
    sample: '10, 50, 12e-6', modes: ['Custom α (L0, ΔT, α /°C)', 'Steel (α=12e-6)', 'Aluminum (α=23.1e-6)', 'Copper (α=16.5e-6)'],
    placeholder: 'Enter "length_m, deltaT_C" (plus α in Custom mode, e.g., 10, 50, 12e-6)…',
    body: `
  const CTE = { 'Steel (α=12e-6)': 12e-6, 'Aluminum (α=23.1e-6)': 23.1e-6, 'Copper (α=16.5e-6)': 16.5e-6 };
  function calculate(input, mode = 'Custom α (L0, ΔT, α /°C)') {
    const t = checkStr(input, 'Enter "length_m, deltaT_C" (plus α in Custom mode), e.g., 10, 50, 12e-6.');
    const nums = parseNums(t, 2, 3, 'Enter 2 values ("L0, ΔT") or 3 values ("L0, ΔT, α").');
    const [L0, dT] = nums;
    const alpha = nums.length === 3 ? nums[2] : CTE[mode];
    if (L0 <= 0 || !Number.isFinite(alpha) || alpha < 0) throw new Error('Initial length must be > 0 and α >= 0.');
    const dL = cz(alpha * L0 * dT);
    const finalL = cz(L0 + dL);
    return { mode, L0, deltaT: dT, alpha, deltaLM: dL, deltaLMm: cz(dL * 1000), finalLM: finalL, strainPct: cz((dL / L0) * 100) };
  }
  function format(input, mode = 'Custom α (L0, ΔT, α /°C)') {
    const r = calculate(input, mode);
    return [
      'Expansion (ΔL)   : ' + fmt(r.deltaLMm, 4) + ' mm (' + fmt(r.deltaLM, 6) + ' m)',
      'Final length     : ' + fmt(r.finalLM, 6) + ' m',
      'Thermal strain   : ' + fmt(r.strainPct, 5) + '%'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('10, 50, 12e-6');
  assert.ok(Math.abs(r.deltaLMm - 6) < 1e-9);
  assert.ok(Math.abs(calculate('10, 50', 'Steel (α=12e-6)').deltaLMm - 6) < 1e-9);`
  },
  {
    rank: 775, id: 'heat-transfer-q', name: 'Specific heat energy (Q = mcΔT) calc', icon: 'percent',
    description: 'Calculate thermal energy Q = mcΔT in Joules, kJ, kcal, and BTU with water/metal specific heat presets.',
    tags: 'heat transfer specific heat q=mcdt calorimetry joules btu thermodynamics physics calculator',
    sample: '2, 4184, 25', modes: ['Custom c (mass kg, c J/kg·K, ΔT)', 'Water (c=4184 J/kg·K)', 'Aluminum (c=897)', 'Iron/Steel (c=449)'],
    placeholder: 'Enter "mass_kg, specificHeat_c, deltaT_C" (e.g., 2, 4184, 25)…',
    body: `
  const CP = { 'Water (c=4184 J/kg·K)': 4184, 'Aluminum (c=897)': 897, 'Iron/Steel (c=449)': 449 };
  function calculate(input, mode = 'Custom c (mass kg, c J/kg·K, ΔT)') {
    const t = checkStr(input, 'Enter "mass_kg, c, deltaT" (or "mass_kg, deltaT" for preset), e.g., 2, 4184, 25.');
    const nums = parseNums(t, 2, 3, 'Enter 2 values ("mass, ΔT" with preset) or 3 values ("mass, c, ΔT").');
    let mass, c, dT;
    if (nums.length === 3) [mass, c, dT] = nums;
    else { if (!(mode in CP)) throw new Error('Enter 3 values ("mass, c, ΔT") in Custom mode.'); [mass, dT] = nums; c = CP[mode]; }
    if (mass < 0 || c <= 0) throw new Error('Mass must be >= 0 and specific heat c > 0.');
    const qJ = cz(mass * c * dT);
    return { mode, mass, c, deltaT: dT, joules: qJ, kj: cz(qJ / 1000), kcal: cz(qJ / 4184), btu: cz(qJ / 1055.05585262) };
  }
  function format(input, mode = 'Custom c (mass kg, c J/kg·K, ΔT)') {
    const r = calculate(input, mode);
    return [
      'Heat energy (Q)  : ' + fmt(r.kj, 4) + ' kJ (' + fmt(r.joules, 2) + ' J)',
      'In kilocalories  : ' + fmt(r.kcal, 4) + ' kcal',
      'In BTU           : ' + fmt(r.btu, 4) + ' BTU'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('2, 4184, 25');
  assert.equal(r.joules, 209200); assert.equal(r.kcal, 50);
  assert.equal(calculate('2, 25', 'Water (c=4184 J/kg·K)').kcal, 50);`
  },

  /* ==========================================================================
   * GROUP 4: HEALTH, HOME & EVERYDAY (Ranks 776–800)
   * ======================================================================== */
  {
    rank: 776, id: 'waist-hip-ratio', name: 'Waist-to-hip ratio (WHR) calculator', icon: 'percent',
    description: 'Calculate Waist-to-Hip Ratio (WHR) and WHO health risk category in inches or centimeters.',
    tags: 'waist hip ratio whr who health risk body composition fitness calculator',
    sample: '34, 40', modes: ['Male Thresholds (WHO 0.90)', 'Female Thresholds (WHO 0.85)'],
    placeholder: 'Enter "waist, hip" in same units (e.g., 34, 40 in or 86, 102 cm)…',
    body: `
  function calculate(input, mode = 'Male Thresholds (WHO 0.90)') {
    const t = checkStr(input, 'Enter "waist, hip" in matching units (e.g., 34, 40).');
    const [waist, hip] = parseNums(t, 2, 2, 'Enter 2 positive values: "waist, hip".');
    if (waist <= 0 || hip <= 0) throw new Error('Waist and hip measurements must be > 0.');
    const whr = cz(waist / hip);
    const female = mode.startsWith('Female');
    const risk = female
      ? (whr < 0.80 ? 'Low risk' : whr <= 0.85 ? 'Moderate risk' : 'High risk (> 0.85 WHO)')
      : (whr < 0.90 ? 'Low risk' : whr <= 0.95 ? 'Moderate risk' : 'High risk (> 0.95)');
    return { mode, waist, hip, whr, risk };
  }
  function format(input, mode = 'Male Thresholds (WHO 0.90)') {
    const r = calculate(input, mode);
    return ['Waist / Hip      : ' + fmt(r.waist, 2) + ' / ' + fmt(r.hip, 2), 'WHR              : ' + fmt(r.whr, 4), 'WHO risk band    : ' + r.risk].join('\\n');
  }`,
    testBody: `  const r = calculate('34, 40');
  assert.equal(r.whr, 0.85); assert.equal(r.risk, 'Low risk');
  assert.match(calculate('36, 40', 'Female Thresholds (WHO 0.85)').risk, /High/);`
  },
  {
    rank: 777, id: 'waist-height-ratio', name: 'Waist-to-height ratio (WHtR) calc', icon: 'percent',
    description: 'Compute Waist-to-Height Ratio (WHtR) and NICE/Ashwell central adiposity guidance (< 0.50 rule).',
    tags: 'waist height ratio whtr health bmi alternative central adiposity fitness calculator',
    sample: '82, 175', modes: ['WHtR (matching units)'],
    placeholder: 'Enter "waist, height" in same units (e.g., 82, 175 cm or 32, 69 in)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "waist, height" in matching units (e.g., 82, 175).');
    const [waist, height] = parseNums(t, 2, 2, 'Enter 2 positive values: "waist, height".');
    if (waist <= 0 || height <= 0) throw new Error('Waist and height must be greater than 0.');
    const ratio = cz(waist / height);
    const band = ratio < 0.40 ? 'Underweight / Slim (< 0.40)' : ratio < 0.50 ? 'Healthy (< 0.50)' : ratio < 0.60 ? 'Increased risk (0.50–0.59)' : 'High risk (>= 0.60)';
    return { waist, height, ratio, targetMaxWaist: cz(height * 0.5), band };
  }
  function format(input) {
    const r = calculate(input);
    return ['WHtR             : ' + fmt(r.ratio, 4), 'Category         : ' + r.band, '0.50 waist cap   : ' + fmt(r.targetMaxWaist, 2)].join('\\n');
  }`,
    testBody: `  const r = calculate('80, 160');
  assert.equal(r.ratio, 0.5); assert.match(r.band, /Increased/);
  assert.equal(calculate('75, 175').targetMaxWaist, 87.5);`
  },
  {
    rank: 778, id: 'lean-body-mass', name: 'Lean body mass (Boer/James/Hume)', icon: 'percent',
    description: 'Estimate lean body mass (LBM) and fat mass using Boer, Hume, and James formulas from weight and height.',
    tags: 'lean body mass lbm boer hume james body fat muscle composition health calculator',
    sample: '75, 178', modes: ['Male (weight kg, height cm)', 'Female (weight kg, height cm)'],
    placeholder: 'Enter "weight_kg, height_cm" (e.g., 75, 178)…',
    body: `
  function calculate(input, mode = 'Male (weight kg, height cm)') {
    const t = checkStr(input, 'Enter "weight_kg, height_cm" (e.g., 75, 178).');
    const [w, h] = parseNums(t, 2, 2, 'Enter 2 positive values: "weight_kg, height_cm".');
    if (w <= 0 || h <= 0) throw new Error('Weight and height must be greater than 0.');
    const female = mode.startsWith('Female');
    const boer = cz(female ? 0.252 * w + 0.473 * h - 48.3 : 0.407 * w + 0.267 * h - 19.2);
    const hume = cz(female ? 0.29569 * w + 0.41813 * h - 43.2933 : 0.32810 * w + 0.33929 * h - 29.5336);
    const james = cz(female ? 1.07 * w - 148 * Math.pow(w / h, 2) : 1.1 * w - 128 * Math.pow(w / h, 2));
    const avg = cz((boer + hume + james) / 3);
    const bodyFatPct = cz(Math.max(0, ((w - boer) / w) * 100));
    return { mode, weightKg: w, heightCm: h, boerKg: boer, humeKg: hume, jamesKg: james, avgKg: avg, estBodyFatPct: bodyFatPct };
  }
  function format(input, mode = 'Male (weight kg, height cm)') {
    const r = calculate(input, mode);
    return [
      'Boer LBM         : ' + fmt(r.boerKg, 2) + ' kg (est. fat ' + fmt(r.estBodyFatPct, 1) + '%)',
      'Hume LBM         : ' + fmt(r.humeKg, 2) + ' kg',
      'James LBM        : ' + fmt(r.jamesKg, 2) + ' kg',
      'Average LBM      : ' + fmt(r.avgKg, 2) + ' kg'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('75, 178');
  assert.ok(Math.abs(r.boerKg - (0.407 * 75 + 0.267 * 178 - 19.2)) < 1e-9);
  assert.ok(r.boerKg > 55 && r.boerKg < 65);`
  },
  {
    rank: 779, id: 'ffmi-calculator', name: 'FFMI (Fat-Free Mass Index) calculator', icon: 'percent',
    description: 'Compute Fat-Free Mass Index (FFMI) and height-normalized FFMI from weight, height, and body fat %.',
    tags: 'ffmi fat free mass index bodybuilding lean mass physique muscle fitness calculator',
    sample: '80, 180, 14%', modes: ['Metric (weight kg, height cm, bodyFat%)'],
    placeholder: 'Enter "weight_kg, height_cm, bodyFat%" (e.g., 80, 180, 14%)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "weight_kg, height_cm, bodyFat%" (e.g., 80, 180, 14%).');
    const [w, hCm, bfPct] = parseNums(t, 3, 3, 'Enter 3 values: "weight_kg, height_cm, bodyFat%".');
    if (w <= 0 || hCm <= 0 || bfPct < 0 || bfPct >= 80) throw new Error('Weight/height must be > 0 and body fat in [0%, 80%).');
    const hM = hCm / 100;
    const leanKg = cz(w * (1 - bfPct / 100));
    const ffmi = cz(leanKg / (hM * hM));
    const normalizedFfmi = cz(ffmi + 6.1 * (1.8 - hM));
    return { weightKg: w, heightCm: hCm, bodyFatPct: bfPct, leanMassKg: leanKg, ffmi, normalizedFfmi };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Lean mass        : ' + fmt(r.leanMassKg, 2) + ' kg',
      'FFMI             : ' + fmt(r.ffmi, 2),
      'Normalized FFMI  : ' + fmt(r.normalizedFfmi, 2) + ' (1.80 m ref.)'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('80, 180, 15%');
  assert.equal(r.leanMassKg, 68); assert.ok(Math.abs(r.ffmi - 68 / 3.24) < 1e-9);
  assert.ok(Math.abs(r.normalizedFfmi - r.ffmi) < 1e-9);`
  },
  {
    rank: 780, id: 'pace-to-speed', name: 'Running pace ↔ speed converter', icon: 'percent',
    description: 'Convert running pace (min/km or min/mile) to km/h, mph, m/s, and marathon finish projection.',
    tags: 'running pace speed min/km min/mi kmh mph marathon track fitness calculator',
    sample: '5:00', modes: ['min/km → Speed', 'min/mile → Speed'],
    placeholder: 'Enter pace as "mm:ss" or decimal minutes (e.g., 5:00 or 8:15)…',
    body: `
  function parsePaceMin(raw) {
    const m = /^(\\d+):([0-5]?\\d(?:\\.\\d+)?)$/.exec(raw.trim());
    if (m) return Number(m[1]) + Number(m[2]) / 60;
    return parseNumToken(raw);
  }
  function fmtMmSs(mins) {
    const s = Math.round(mins * 60);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function calculate(input, mode = 'min/km → Speed') {
    const t = checkStr(input, 'Enter pace as "mm:ss" or minutes (e.g., 5:00).');
    const paceMin = parsePaceMin(t);
    if (!Number.isFinite(paceMin) || paceMin <= 0) throw new Error('Pace must be greater than 0.');
    const minPerKm = mode.includes('mile') ? cz(paceMin / 1.609344) : cz(paceMin);
    const minPerMile = cz(minPerKm * 1.609344);
    const kmh = cz(60 / minPerKm), mph = cz(60 / minPerMile), ms = cz(kmh / 3.6);
    return { mode, minPerKm, minPerMile, kmh, mph, ms, paceKmStr: fmtMmSs(minPerKm), paceMiStr: fmtMmSs(minPerMile) };
  }
  function format(input, mode = 'min/km → Speed') {
    const r = calculate(input, mode);
    return [
      'Pace (/km)       : ' + r.paceKmStr + ' /km',
      'Pace (/mile)     : ' + r.paceMiStr + ' /mi',
      'Speed (km/h)     : ' + fmt(r.kmh, 3) + ' km/h',
      'Speed (mph)      : ' + fmt(r.mph, 3) + ' mph (' + fmt(r.ms, 3) + ' m/s)'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('5:00');
  assert.equal(r.kmh, 12); assert.equal(r.paceKmStr, '5:00');
  const mi = calculate('8:00', 'min/mile → Speed');
  assert.equal(mi.mph, 7.5);`
  },
  {
    rank: 781, id: 'running-split-calc', name: 'Race split & finish time calculator', icon: 'percent',
    description: 'Project 5K, 10K, Half Marathon, and Marathon finish times plus even split checkpoints.',
    tags: 'running split race finish time 5k 10k half marathon pacing fitness calculator',
    sample: '10, 45:00', modes: ['Distance (km) & Target Time', 'Distance (miles) & Target Time'],
    placeholder: 'Enter "distance, hh:mm:ss" or "distance, mm:ss" (e.g., 10, 45:00)…',
    body: `
  function parseDurationSec(raw) {
    const p = raw.trim().split(':').map(Number);
    if (p.some(x => !Number.isFinite(x) || x < 0)) throw new Error('Invalid time format: "' + raw + '". Use mm:ss or hh:mm:ss.');
    if (p.length === 2) return p[0] * 60 + p[1];
    if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
    throw new Error('Use mm:ss or hh:mm:ss for duration.');
  }
  function fmtDur(sec) {
    const s = Math.round(sec), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    return (h > 0 ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(r).padStart(2, '0');
  }
  function calculate(input, mode = 'Distance (km) & Target Time') {
    const t = checkStr(input, 'Enter "distance, mm:ss" or "distance, hh:mm:ss" (e.g., 10, 45:00).');
    const parts = t.split(/[\\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "distance, time".');
    const dist = parseNumToken(parts[0]), totalSec = parseDurationSec(parts[1]);
    if (dist <= 0 || totalSec <= 0) throw new Error('Distance and time must be > 0.');
    const km = mode.includes('miles') ? dist * 1.609344 : dist;
    const secPerKm = totalSec / km, secPerMile = secPerKm * 1.609344;
    return {
      mode, distKm: cz(km), totalSec, paceKm: fmtDur(secPerKm), paceMi: fmtDur(secPerMile),
      split5k: fmtDur(secPerKm * 5), split10k: fmtDur(secPerKm * 10),
      halfMarathon: fmtDur(secPerKm * 21.0975), marathon: fmtDur(secPerKm * 42.195)
    };
  }
  function format(input, mode = 'Distance (km) & Target Time') {
    const r = calculate(input, mode);
    return [
      'Even pace        : ' + r.paceKm + ' /km  (' + r.paceMi + ' /mi)',
      '5K / 10K equiv.  : ' + r.split5k + ' / ' + r.split10k,
      'Half marathon    : ' + r.halfMarathon,
      'Full marathon    : ' + r.marathon
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('10, 45:00');
  assert.equal(r.paceKm, '4:30'); assert.equal(r.split5k, '22:30'); assert.equal(r.split10k, '45:00');`
  },
  {
    rank: 782, id: 'cycling-watts-wkg', name: 'Cycling power-to-weight (W/kg) & FTP', icon: 'percent',
    description: 'Compute cycling Watts/kg, estimated FTP (95% of 20-min test), and Coggan power training zones.',
    tags: 'cycling watts w/kg ftp power to weight coggan zones bike fitness calculator',
    sample: '260, 72', modes: ['FTP Watts & Weight (kg)', '20-min Test Avg Watts & Weight (kg)'],
    placeholder: 'Enter "watts, riderWeight_kg" (e.g., 260, 72)…',
    body: `
  function calculate(input, mode = 'FTP Watts & Weight (kg)') {
    const t = checkStr(input, 'Enter "watts, weight_kg" (e.g., 260, 72).');
    const [watts, kg] = parseNums(t, 2, 2, 'Enter 2 positive values: "watts, weight_kg".');
    if (watts <= 0 || kg <= 0) throw new Error('Watts and rider weight must be > 0.');
    const ftp = mode.startsWith('20-min') ? cz(watts * 0.95) : watts;
    const wkg = cz(ftp / kg);
    const tier = wkg >= 5.0 ? 'Cat 1 / Pro' : wkg >= 4.2 ? 'Cat 2 / Strong racer' : wkg >= 3.5 ? 'Cat 3 / Competitive' : wkg >= 2.7 ? 'Active enthusiast' : 'Recreational';
    return { mode, ftp, weightKg: kg, wkg, tier, z2: [Math.round(ftp * 0.56), Math.round(ftp * 0.75)], z4: [Math.round(ftp * 0.91), Math.round(ftp * 1.05)] };
  }
  function format(input, mode = 'FTP Watts & Weight (kg)') {
    const r = calculate(input, mode);
    return [
      'Estimated FTP    : ' + fmt(r.ftp, 1) + ' W',
      'Power-to-weight  : ' + fmt(r.wkg, 3) + ' W/kg (' + r.tier + ')',
      'Z2 Endurance     : ' + r.z2[0] + ' – ' + r.z2[1] + ' W',
      'Z4 Threshold     : ' + r.z4[0] + ' – ' + r.z4[1] + ' W'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('280, 70');
  assert.equal(r.wkg, 4);
  const t20 = calculate('300, 75', '20-min Test Avg Watts & Weight (kg)');
  assert.equal(t20.ftp, 285); assert.equal(t20.wkg, 3.8);`
  },
  {
    rank: 783, id: 'calorie-deficit', name: 'Calorie deficit & weight timeline calc', icon: 'percent',
    description: 'Estimate daily calorie target and weeks to reach a weight goal using 7,700 kcal/kg (3,500 kcal/lb).',
    tags: 'calorie deficit weight loss tdee timeline kcal nutrition diet health calculator',
    sample: '2400, 500, 6', modes: ['Metric (TDEE, deficit kcal, goalLoss kg)', 'Imperial (TDEE, deficit kcal, goalLoss lb)'],
    placeholder: 'Enter "tdeeKcal, dailyDeficitKcal, targetLoss" (e.g., 2400, 500, 6)…',
    body: `
  function calculate(input, mode = 'Metric (TDEE, deficit kcal, goalLoss kg)') {
    const t = checkStr(input, 'Enter "tdeeKcal, dailyDeficit, targetLoss" (e.g., 2400, 500, 6).');
    const [tdee, deficit, loss] = parseNums(t, 3, 3, 'Enter 3 positive values: "tdee, dailyDeficit, targetLoss".');
    if (tdee <= 0 || deficit <= 0 || loss <= 0 || deficit >= tdee) throw new Error('TDEE/deficit/loss must be > 0 and deficit < TDEE.');
    const kcalPerUnit = mode.startsWith('Imperial') ? 3500 : 7700;
    const unit = mode.startsWith('Imperial') ? 'lb' : 'kg';
    const dailyTarget = cz(tdee - deficit);
    const totalKcal = cz(loss * kcalPerUnit);
    const days = cz(totalKcal / deficit);
    const weeklyLoss = cz((deficit * 7) / kcalPerUnit);
    return { mode, unit, tdee, deficit, dailyTarget, targetLoss: loss, days, weeks: cz(days / 7), weeklyLoss };
  }
  function format(input, mode = 'Metric (TDEE, deficit kcal, goalLoss kg)') {
    const r = calculate(input, mode);
    return [
      'Daily intake     : ' + fmt(r.dailyTarget, 0) + ' kcal/day (−' + fmt(r.deficit, 0) + ' deficit)',
      'Est. weekly pace : ' + fmt(r.weeklyLoss, 2) + ' ' + r.unit + '/week',
      'Projected time   : ' + fmt(r.weeks, 1) + ' weeks (' + fmt(r.days, 0) + ' days)'
    ].join('\\n');
  }`,
    testBody: `  const imp = calculate('2400, 500, 10', 'Imperial (TDEE, deficit kcal, goalLoss lb)');
  assert.equal(imp.dailyTarget, 1900); assert.equal(imp.weeklyLoss, 1); assert.equal(imp.weeks, 10);`
  },
  {
    rank: 784, id: 'protein-intake', name: 'Daily protein intake calculator', icon: 'percent',
    description: 'Compute daily protein target range in grams and per-meal splits by body weight and training goal.',
    tags: 'protein intake grams body weight muscle hypertrophy nutrition fitness health calculator',
    sample: '75', modes: ['Strength / Hypertrophy (1.6–2.2 g/kg)', 'Endurance (1.2–1.6 g/kg)', 'General Health (0.8–1.2 g/kg)', 'Weight in lbs (Strength)'],
    placeholder: 'Enter body weight (kg, or lbs in lbs mode), optional 2nd: meals/day (default 4)…',
    body: `
  const GOALS = {
    'Strength / Hypertrophy (1.6–2.2 g/kg)': [1.6, 2.2],
    'Endurance (1.2–1.6 g/kg)': [1.2, 1.6],
    'General Health (0.8–1.2 g/kg)': [0.8, 1.2],
    'Weight in lbs (Strength)': [1.6, 2.2]
  };
  function calculate(input, mode = 'Strength / Hypertrophy (1.6–2.2 g/kg)') {
    const t = checkStr(input, 'Enter body weight (optional 2nd: meals/day), e.g., 75 or 75, 4.');
    const [w, meals = 4] = parseNums(t, 1, 2, 'Enter 1 or 2 values: "weight" (optional mealsPerDay).');
    if (w <= 0 || !Number.isInteger(meals) || meals < 1 || meals > 10) throw new Error('Weight must be > 0 and meals an integer 1–10.');
    const kg = mode.includes('lbs') ? w * 0.45359237 : w;
    const [lo, hi] = GOALS[mode] || [1.6, 2.2];
    const minG = cz(kg * lo), maxG = cz(kg * hi), midG = cz((minG + maxG) / 2);
    return { mode, weightKg: cz(kg), minGrams: minG, maxGrams: maxG, targetGrams: midG, perMealGrams: cz(midG / meals), meals };
  }
  function format(input, mode = 'Strength / Hypertrophy (1.6–2.2 g/kg)') {
    const r = calculate(input, mode);
    return [
      'Weight           : ' + fmt(r.weightKg, 1) + ' kg',
      'Daily range      : ' + fmt(r.minGrams, 0) + ' – ' + fmt(r.maxGrams, 0) + ' g/day',
      'Midpoint target  : ' + fmt(r.targetGrams, 1) + ' g/day (' + fmt(r.perMealGrams, 1) + ' g × ' + r.meals + ' meals)'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('75, 4');
  assert.equal(r.minGrams, 120); assert.equal(r.maxGrams, 165); assert.equal(r.targetGrams, 142.5);`
  },
  {
    rank: 785, id: 'caffeine-half-life', name: 'Caffeine half-life & bedtime residual', icon: 'percent',
    description: 'Estimate remaining caffeine in mg after elapsed hours using a 5-hour default pharmacokinetic half-life.',
    tags: 'caffeine half life coffee sleep clearance mg pharmacokinetics health calculator',
    sample: '200, 8, 5', modes: ['Remaining Caffeine'],
    placeholder: 'Enter "dose_mg, hoursElapsed" (optional 3rd: halfLifeHours, default 5)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "dose_mg, hoursElapsed" (optional 3rd: halfLifeHours), e.g., 200, 8, 5.');
    const [dose, hours, hl = 5] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "dose_mg, hoursElapsed" (optional halfLifeHours).');
    if (dose < 0 || hours < 0 || hl <= 0) throw new Error('Dose/hours must be >= 0 and half-life > 0.');
    const remainingMg = cz(dose * Math.pow(0.5, hours / hl));
    const clearedPct = dose > 0 ? cz(((dose - remainingMg) / dose) * 100) : 100;
    const hoursToBelow50 = dose > 50 ? cz(hl * Math.log2(dose / 50)) : 0;
    return { doseMg: dose, hoursElapsed: hours, halfLifeHours: hl, remainingMg, clearedPct, hoursToBelow50 };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Remaining level  : ' + fmt(r.remainingMg, 2) + ' mg (' + fmt(100 - r.clearedPct, 1) + '% of dose)',
      'Cleared          : ' + fmt(r.clearedPct, 1) + '%',
      'Time to <= 50 mg : ' + fmt(r.hoursToBelow50, 2) + ' hours from intake'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('200, 10, 5');
  assert.equal(r.remainingMg, 50); assert.equal(r.hoursToBelow50, 10);
  assert.equal(Object.is(calculate('-0, 5').remainingMg, 0), true);`
  },
  {
    rank: 786, id: 'bac-estimator', name: 'BAC (Widmark) educational estimator', icon: 'percent',
    description: 'Estimate educational Blood Alcohol Content (BAC %) using the Widmark formula (not for driving decisions).',
    tags: 'bac blood alcohol content widmark formula drinks metabolism educational health calculator',
    sample: '3, 170, 2', modes: ['Male (r=0.68, weight lb)', 'Female (r=0.55, weight lb)', 'Metric Male (r=0.68, kg)', 'Metric Female (r=0.55, kg)'],
    placeholder: 'Enter "standardDrinks, bodyWeight, hoursSinceStart" (e.g., 3, 170, 2)…',
    body: `
  function calculate(input, mode = 'Male (r=0.68, weight lb)') {
    const t = checkStr(input, 'Enter "standardDrinks, weight, hours" (e.g., 3, 170, 2).');
    const [drinks, weight, hours] = parseNums(t, 3, 3, 'Enter 3 values: "standardDrinks, bodyWeight, hoursElapsed".');
    if (drinks < 0 || weight <= 0 || hours < 0) throw new Error('Weight must be > 0 and drinks/hours >= 0.');
    const rFactor = mode.includes('Female') ? 0.55 : 0.68;
    const weightGrams = mode.startsWith('Metric') ? weight * 1000 : weight * 453.59237;
    const alcoholGrams = drinks * 14;
    const rawBac = ((alcoholGrams / (weightGrams * rFactor)) * 100) - 0.015 * hours;
    const bacPct = cz(Math.max(0, rawBac));
    const hoursToZero = cz(bacPct / 0.015);
    return { mode, drinks, bacPct, hoursToZero };
  }
  function format(input, mode = 'Male (r=0.68, weight lb)') {
    const r = calculate(input, mode);
    return [
      'Estimated BAC    : ' + fmt(r.bacPct, 4) + '%',
      'Est. hrs to 0.00 : ' + fmt(r.hoursToZero, 2) + ' hrs (at 0.015%/hr)',
      'Note             : Widmark estimate only — never use to judge fitness to drive.'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('3, 170, 2');
  assert.ok(r.bacPct > 0.04 && r.bacPct < 0.06);
  assert.equal(Object.is(calculate('-0, 170, 1').bacPct, 0), true);`
  },
  {
    rank: 787, id: 'blood-pressure-map', name: 'Mean Arterial Pressure (MAP) & pulse', icon: 'percent',
    description: 'Compute Mean Arterial Pressure (MAP = DBP + (SBP−DBP)/3), pulse pressure, and AHA BP category.',
    tags: 'blood pressure map mean arterial pressure pulse pressure systolic diastolic health calculator',
    sample: '120, 80', modes: ['Systolic & Diastolic (mmHg)'],
    placeholder: 'Enter "systolic_mmHg, diastolic_mmHg" (e.g., 120, 80)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "systolic, diastolic" in mmHg (e.g., 120, 80).');
    const [sys, dia] = parseNums(t, 2, 2, 'Enter 2 positive values: "systolic, diastolic".');
    if (sys <= 0 || dia <= 0 || sys <= dia || sys > 300) throw new Error('Require 0 < diastolic < systolic <= 300 mmHg.');
    const pulsePressure = cz(sys - dia);
    const map = cz(dia + pulsePressure / 3);
    const category = sys >= 180 || dia >= 120 ? 'Hypertensive crisis' : sys >= 140 || dia >= 90 ? 'Hypertension Stage 2' : sys >= 130 || dia >= 80 ? 'Hypertension Stage 1' : sys >= 120 ? 'Elevated' : 'Normal (< 120/80)';
    return { systolic: sys, diastolic: dia, pulsePressure, map, category };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Blood pressure   : ' + fmt(r.systolic, 0) + '/' + fmt(r.diastolic, 0) + ' mmHg',
      'MAP              : ' + fmt(r.map, 2) + ' mmHg (normal ~70–100)',
      'Pulse pressure   : ' + fmt(r.pulsePressure, 1) + ' mmHg',
      'AHA category     : ' + r.category
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('120, 80');
  assert.equal(r.pulsePressure, 40); assert.ok(Math.abs(r.map - 93.333333) < 1e-4);
  assert.throws(() => calculate('80, 120'), /diastolic < systolic/);`
  },
  {
    rank: 788, id: 'gravel-mulch-vol', name: 'Gravel & mulch volume calculator', icon: 'tag',
    description: 'Estimate landscaping gravel, topsoil, or mulch volume in cubic yards, bags (2 cu ft), and gravel tons.',
    tags: 'gravel mulch topsoil landscaping cubic yards bags tons garden diy calculator',
    sample: '20, 10, 3', modes: ['Area (length ft, width ft, depth in)'],
    placeholder: 'Enter "length_ft, width_ft, depth_in" (e.g., 20, 10, 3)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "length_ft, width_ft, depth_in" (e.g., 20, 10, 3).');
    const [len, wid, depthIn] = parseNums(t, 3, 3, 'Enter 3 positive values: "length_ft, width_ft, depth_in".');
    if (len <= 0 || wid <= 0 || depthIn <= 0) throw new Error('Dimensions must be greater than 0.');
    const areaSqft = cz(len * wid), cuFt = cz(areaSqft * (depthIn / 12)), cuYd = cz(cuFt / 27);
    const cuM = cz(cuFt * 0.028316846592);
    return { areaSqft, cuFt, cuYd, cuM, bags2CuFt: Math.ceil(cuFt / 2), gravelTonsEst: cz(cuYd * 1.4) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Coverage area    : ' + fmt(r.areaSqft, 2) + ' ft²',
      'Volume           : ' + fmt(r.cuYd, 3) + ' yd³ (' + fmt(r.cuFt, 2) + ' ft³ / ' + fmt(r.cuM, 3) + ' m³)',
      '2 cu ft bags     : ' + r.bags2CuFt + ' bags',
      'Gravel weight    : ~' + fmt(r.gravelTonsEst, 2) + ' US tons (at 1.4 t/yd³)'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('18, 9, 2');
  assert.equal(r.cuFt, 27); assert.equal(r.cuYd, 1); assert.equal(r.bags2CuFt, 14);`
  },
  {
    rank: 789, id: 'lumber-board-feet', name: 'Lumber board feet & cost calculator', icon: 'tag',
    description: 'Compute lumber board feet (T_in × W_in × L_ft / 12), total across multiple boards, and lumber cost.',
    tags: 'lumber board feet woodworking timber carpentry plywood cost diy calculator',
    sample: '2, 6, 8, 10', modes: ['Board Feet'],
    placeholder: 'Enter "thick_in, width_in, length_ft" (optional: qty, pricePerBF)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "thick_in, width_in, length_ft" (optional: qty, pricePerBF), e.g., 2, 6, 8, 10.');
    const [thick, wid, lenFt, qty = 1, price = 0] = parseNums(t, 3, 5, 'Enter 3 to 5 values: "thick_in, width_in, length_ft, qty, pricePerBF".');
    if (thick <= 0 || wid <= 0 || lenFt <= 0 || qty <= 0 || price < 0) throw new Error('Dimensions and quantity must be > 0; price >= 0.');
    const bfEach = cz((thick * wid * lenFt) / 12);
    const totalBf = cz(bfEach * qty);
    return { bfEach, qty, totalBf, cubicFeet: cz(totalBf / 12), totalCost: cz(totalBf * price) };
  }
  function format(input) {
    const r = calculate(input);
    const lines = ['Per board        : ' + fmt(r.bfEach, 4) + ' board ft', 'Total (' + fmt(r.qty, 0) + ' pcs)   : ' + fmt(r.totalBf, 4) + ' board ft (' + fmt(r.cubicFeet, 4) + ' ft³)'];
    if (r.totalCost > 0) lines.push('Estimated cost   : ' + fm(r.totalCost));
    return lines.join('\\n');
  }`,
    testBody: `  const r = calculate('2, 6, 8, 10, 4.5');
  assert.equal(r.bfEach, 8); assert.equal(r.totalBf, 80); assert.equal(r.totalCost, 360);`
  },
  {
    rank: 790, id: 'roof-pitch-calc', name: 'Roof pitch, angle & rafter calculator', icon: 'percent',
    description: 'Compute roof pitch (X:12), slope percentage, roof angle in degrees, and rafter hypotenuse length.',
    tags: 'roof pitch slope rafter angle rise run carpentry framing construction calculator',
    sample: '4, 12', modes: ['From Rise & Run', 'From Pitch X:12 & Run'],
    placeholder: 'Enter "rise, run" (e.g., 4, 12 or 6, 15)…',
    body: `
  function calculate(input, mode = 'From Rise & Run') {
    const t = checkStr(input, 'Enter "rise, run" (e.g., 4, 12).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 positive values.');
    if (a <= 0 || b <= 0) throw new Error('Both values must be greater than 0.');
    const rise = mode.startsWith('From Pitch') ? cz((a / 12) * b) : a;
    const run = b;
    const pitch12 = cz((rise / run) * 12);
    const slopePct = cz((rise / run) * 100);
    const angleDeg = cz((Math.atan2(rise, run) * 180) / Math.PI);
    const rafterLen = cz(Math.hypot(rise, run));
    return { mode, rise, run, pitch12, slopePct, angleDeg, rafterLen, areaMultiplier: cz(rafterLen / run) };
  }
  function format(input, mode = 'From Rise & Run') {
    const r = calculate(input, mode);
    return [
      'Roof pitch       : ' + fmt(r.pitch12, 2) + ' : 12 (' + fmt(r.slopePct, 2) + '% grade)',
      'Slope angle      : ' + fmt(r.angleDeg, 3) + '°',
      'Rafter length    : ' + fmt(r.rafterLen, 4) + ' (multiplier ' + fmt(r.areaMultiplier, 4) + '×)'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('3, 4');
  assert.equal(r.pitch12, 9); assert.equal(r.rafterLen, 5); assert.equal(r.slopePct, 75);`
  },
  {
    rank: 791, id: 'stair-stringer-calc', name: 'Stair stringer rise, run & steps calc', icon: 'percent',
    description: 'Layout stair steps, riser height, tread depth, total run, and stringer diagonal length per IRC rules.',
    tags: 'stair stringer riser tread steps carpentry framing irc construction calculator',
    sample: '108, 10', modes: ['Total Rise (in) & Tread Depth (in)'],
    placeholder: 'Enter "totalRise_in" (optional 2nd: treadDepth_in, default 10, 3rd: targetRiser=7.25)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "totalRise_in" (optional: treadDepth_in, targetRiser_in), e.g., 108, 10.');
    const [totalRise, tread = 10, targetRiser = 7.25] = parseNums(t, 1, 3, 'Enter 1 to 3 positive values: "totalRise_in, tread_in, targetRiser_in".');
    if (totalRise <= 0 || tread <= 0 || targetRiser <= 0) throw new Error('All measurements must be > 0.');
    const risers = Math.max(1, Math.round(totalRise / targetRiser));
    const actualRiser = cz(totalRise / risers);
    const treads = Math.max(0, risers - 1);
    const totalRun = cz(treads * tread);
    const stringerLen = cz(Math.hypot(totalRise, totalRun));
    const angleDeg = totalRun > 0 ? cz((Math.atan2(totalRise, totalRun) * 180) / Math.PI) : 90;
    return { totalRise, risers, treads, actualRiser, treadDepth: tread, totalRun, stringerLen, angleDeg, ircCompliant: actualRiser <= 7.75 && tread >= 10 };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Risers / Treads  : ' + r.risers + ' risers @ ' + fmt(r.actualRiser, 3) + ' in | ' + r.treads + ' treads @ ' + fmt(r.treadDepth, 2) + ' in',
      'Total run        : ' + fmt(r.totalRun, 2) + ' in',
      'Stringer length  : ' + fmt(r.stringerLen, 2) + ' in (' + fmt(r.angleDeg, 2) + '°)',
      'IRC check        : ' + (r.ircCompliant ? 'PASS (riser <= 7.75", tread >= 10")' : 'Check local building code')
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('108, 10');
  assert.equal(r.risers, 15); assert.equal(r.actualRiser, 7.2); assert.equal(r.totalRun, 140); assert.equal(r.ircCompliant, true);`
  },
  {
    rank: 792, id: 'deck-joist-calc', name: 'Deck joist & decking board estimator', icon: 'tag',
    description: 'Estimate deck joists (16" or 12" OC), rim joists, and decking board count from deck dimensions.',
    tags: 'deck joist decking boards framing spacing 16 oc carpentry diy construction calculator',
    sample: '16, 12, 16', modes: ['Dimensions (length ft, width ft, spacing in)'],
    placeholder: 'Enter "deckLen_ft, deckWid_ft" (optional: joistSpacing_in=16, boardWidth_in=5.5)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "deckLen_ft, deckWid_ft" (optional: spacing_in, boardWid_in), e.g., 16, 12, 16.');
    const [lenFt, widFt, spacingIn = 16, boardIn = 5.5] = parseNums(t, 2, 4, 'Enter 2 to 4 positive values: "lenFt, widFt, spacingIn, boardWidIn".');
    if (lenFt <= 0 || widFt <= 0 || spacingIn <= 0 || boardIn <= 0) throw new Error('All deck dimensions must be > 0.');
    const areaSqft = cz(lenFt * widFt);
    const joists = Math.ceil((lenFt * 12) / spacingIn) + 1;
    const boardPitchIn = boardIn + 0.125;
    const deckBoards = Math.ceil((widFt * 12) / boardPitchIn);
    const totalLinearFt = cz(deckBoards * lenFt);
    return { lenFt, widFt, areaSqft, spacingIn, joists, deckBoards, totalLinearFt };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Deck area        : ' + fmt(r.areaSqft, 2) + ' ft² (' + fmt(r.lenFt, 1) + ' × ' + fmt(r.widFt, 1) + ' ft)',
      'Joists (' + fmt(r.spacingIn, 0) + '" OC)  : ' + r.joists + ' joists (span ' + fmt(r.widFt, 1) + ' ft) + 2 rim joists',
      'Decking boards   : ' + r.deckBoards + ' rows (' + fmt(r.totalLinearFt, 1) + ' linear ft)'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('16, 12, 16');
  assert.equal(r.areaSqft, 192); assert.equal(r.joists, 13); assert.ok(r.deckBoards >= 25);`
  },
  {
    rank: 793, id: 'solar-panel-sizing', name: 'Solar panel array sizing calculator', icon: 'tag',
    description: 'Size a PV solar array (kW DC and panel count) from daily kWh demand, peak sun hours, and derating.',
    tags: 'solar panel sizing pv array kwh peak sun hours off grid renewable energy calculator',
    sample: '30, 5, 400, 80%', modes: ['Daily kWh → Solar Array'],
    placeholder: 'Enter "dailyKwh, peakSunHours" (optional: panelWatts=400, systemEff%=80)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "dailyKwh, peakSunHours" (optional: panelWatts, eff%), e.g., 30, 5, 400, 80%.');
    const [dailyKwh, sunHrs, panelW = 400, effPct = 80] = parseNums(t, 2, 4, 'Enter 2 to 4 positive values: "dailyKwh, peakSunHours, panelW, eff%".');
    if (dailyKwh <= 0 || sunHrs <= 0 || sunHrs > 16 || panelW <= 0 || effPct <= 0 || effPct > 100) {
      throw new Error('Daily kWh/panelW must be > 0, peak sun hours in (0, 16], efficiency in (0, 100%].');
    }
    const requiredKw = cz(dailyKwh / (sunHrs * (effPct / 100)));
    const panelCount = Math.ceil((requiredKw * 1000) / panelW);
    const actualKw = cz((panelCount * panelW) / 1000);
    const estAnnualKwh = cz(actualKw * sunHrs * (effPct / 100) * 365);
    return { dailyKwh, sunHrs, panelW, effPct, requiredKw, panelCount, actualKw, estAnnualKwh };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Required DC size : ' + fmt(r.requiredKw, 3) + ' kW',
      'Panels needed    : ' + r.panelCount + ' × ' + fmt(r.panelW, 0) + ' W = ' + fmt(r.actualKw, 2) + ' kW DC',
      'Est. annual yield: ' + fmt(r.estAnnualKwh, 0) + ' kWh/year'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('30, 5, 400, 80%');
  assert.equal(r.requiredKw, 7.5); assert.equal(r.panelCount, 19); assert.equal(r.actualKw, 7.6);`
  },
  {
    rank: 794, id: 'aquarium-volume', name: 'Aquarium volume & filled weight calc', icon: 'percent',
    description: 'Compute rectangular fish tank volume in US gallons, liters, and estimated water weight.',
    tags: 'aquarium fish tank volume gallons liters water weight pet everyday calculator',
    sample: '36, 18, 16', modes: ['Inches (L, W, H)', 'Centimeters (L, W, H)'],
    placeholder: 'Enter "length, width, height" (e.g., 36, 18, 16 inches)…',
    body: `
  function calculate(input, mode = 'Inches (L, W, H)') {
    const t = checkStr(input, 'Enter "length, width, height" (e.g., 36, 18, 16).');
    const [l, w, h] = parseNums(t, 3, 3, 'Enter 3 positive tank dimensions: "length, width, height".');
    if (l <= 0 || w <= 0 || h <= 0) throw new Error('All dimensions must be greater than 0.');
    const liters = mode.startsWith('Centimeters') ? cz((l * w * h) / 1000) : cz((l * w * h) * 0.016387064);
    const usGallons = cz(liters / 3.785411784);
    return { mode, usGallons, liters, waterWeightKg: liters, waterWeightLb: cz(liters * 2.20462262185) };
  }
  function format(input, mode = 'Inches (L, W, H)') {
    const r = calculate(input, mode);
    return [
      'Volume (US gal)  : ' + fmt(r.usGallons, 2) + ' US gal',
      'Volume (liters)  : ' + fmt(r.liters, 2) + ' L',
      'Water weight     : ' + fmt(r.waterWeightLb, 1) + ' lb (' + fmt(r.waterWeightKg, 1) + ' kg)'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('24, 12, 16');
  assert.ok(Math.abs(r.usGallons - (24 * 12 * 16) / 231) < 1e-6);
  assert.equal(calculate('100, 50, 40', 'Centimeters (L, W, H)').liters, 200);`
  },
  {
    rank: 795, id: 'pool-volume-calc', name: 'Swimming pool volume calculator', icon: 'percent',
    description: 'Compute rectangular or round swimming pool water volume in US gallons, liters, and cubic meters.',
    tags: 'swimming pool volume gallons liters rectangular round backyard home calculator',
    sample: '30, 15, 3.5, 8', modes: ['Rectangular (L ft, W ft, shallow ft, deep ft)', 'Round (diameter ft, avgDepth ft)'],
    placeholder: 'Enter "length_ft, width_ft, shallow_ft, deep_ft" (e.g., 30, 15, 3.5, 8)…',
    body: `
  function calculate(input, mode = 'Rectangular (L ft, W ft, shallow ft, deep ft)') {
    const t = checkStr(input, 'Enter pool dimensions in feet (e.g., 30, 15, 3.5, 8).');
    let cuFt;
    if (mode.startsWith('Round')) {
      const [dia, depth] = parseNums(t, 2, 2, 'Enter 2 positive values: "diameter_ft, avgDepth_ft".');
      if (dia <= 0 || depth <= 0) throw new Error('Diameter and depth must be > 0.');
      cuFt = cz(Math.PI * Math.pow(dia / 2, 2) * depth);
    } else {
      const nums = parseNums(t, 3, 4, 'Enter 3 values ("L, W, avgDepth") or 4 values ("L, W, shallow, deep").');
      const [l, w, d1, d2 = d1] = nums;
      if (l <= 0 || w <= 0 || d1 <= 0 || d2 <= 0) throw new Error('All pool dimensions must be > 0.');
      cuFt = cz(l * w * ((d1 + d2) / 2));
    }
    const usGallons = cz(cuFt * 7.4805194805);
    const cuMeters = cz(cuFt * 0.028316846592);
    return { mode, cuFt, usGallons, liters: cz(cuMeters * 1000), cuMeters };
  }
  function format(input, mode = 'Rectangular (L ft, W ft, shallow ft, deep ft)') {
    const r = calculate(input, mode);
    return [
      'Volume (US gal)  : ' + fmt(r.usGallons, 1) + ' gal',
      'Volume (liters)  : ' + fmt(r.liters, 1) + ' L (' + fmt(r.cuMeters, 2) + ' m³)',
      'Volume (cu ft)   : ' + fmt(r.cuFt, 2) + ' ft³'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('20, 10, 4, 6');
  assert.equal(r.cuFt, 1000); assert.ok(Math.abs(r.usGallons - 7480.51948) < 0.01);
  assert.ok(calculate('18, 4', 'Round (diameter ft, avgDepth ft)').usGallons > 7600);`
  },
  {
    rank: 796, id: 'luggage-linear-dim', name: 'Airline luggage linear dimensions check', icon: 'tag',
    description: 'Sum suitcase L + W + H linear dimensions and check standard 62 in (158 cm) checked & 45 in carry-on caps.',
    tags: 'luggage suitcase linear inches cm airline carry on checked baggage travel calculator',
    sample: '28, 19, 12', modes: ['Inches (L, W, H)', 'Centimeters (L, W, H)'],
    placeholder: 'Enter "length, width, height" (e.g., 28, 19, 12 inches)…',
    body: `
  function calculate(input, mode = 'Inches (L, W, H)') {
    const t = checkStr(input, 'Enter "length, width, height" (e.g., 28, 19, 12).');
    const [l, w, h] = parseNums(t, 3, 3, 'Enter 3 positive dimensions: "length, width, height".');
    if (l <= 0 || w <= 0 || h <= 0) throw new Error('All dimensions must be greater than 0.');
    const linear = cz(l + w + h);
    const linearIn = mode.startsWith('Centimeters') ? cz(linear / 2.54) : linear;
    const linearCm = cz(linearIn * 2.54);
    const volumeLiters = mode.startsWith('Centimeters') ? cz((l * w * h) / 1000) : cz((l * w * h) * 0.016387064);
    return { mode, linearIn, linearCm, volumeLiters, fitsCarryOn45: linearIn <= 45, fitsChecked62: linearIn <= 62 };
  }
  function format(input, mode = 'Inches (L, W, H)') {
    const r = calculate(input, mode);
    return [
      'Linear total     : ' + fmt(r.linearIn, 2) + ' in (' + fmt(r.linearCm, 1) + ' cm)',
      'Est. volume      : ' + fmt(r.volumeLiters, 1) + ' L',
      'Carry-on (45 in) : ' + (r.fitsCarryOn45 ? 'PASS (<= 45 in)' : 'EXCEEDS 45 in'),
      'Checked (62 in)  : ' + (r.fitsChecked62 ? 'PASS (<= 62 in)' : 'OVERSIZE (> 62 in)')
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('28, 19, 12');
  assert.equal(r.linearIn, 59); assert.equal(r.fitsCarryOn45, false); assert.equal(r.fitsChecked62, true);
  assert.equal(calculate('22, 14, 9').fitsCarryOn45, true);`
  },
  {
    rank: 797, id: 'pizza-area-value', name: 'Pizza area & value-per-inch² compare', icon: 'tag',
    description: 'Compare two pizza sizes by area, price per square inch, and percentage value savings.',
    tags: 'pizza area value price per square inch diameter food compare everyday calculator',
    sample: '12, 14, 16, 19', modes: ['Compare 2 Pizzas (d1, price1, d2, price2)'],
    placeholder: 'Enter "diam1_in, price1, diam2_in, price2" (e.g., 12, 14, 16, 19)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "diam1, price1, diam2, price2" (e.g., 12, 14, 16, 19).');
    const [d1, p1, d2, p2] = parseNums(t, 4, 4, 'Enter 4 positive values: "diam1, price1, diam2, price2".');
    if (d1 <= 0 || p1 <= 0 || d2 <= 0 || p2 <= 0) throw new Error('Diameters and prices must be > 0.');
    const a1 = cz(Math.PI * (d1 / 2) * (d1 / 2)), a2 = cz(Math.PI * (d2 / 2) * (d2 / 2));
    const c1 = cz(p1 / a1), c2 = cz(p2 / a2);
    const better = Math.abs(c1 - c2) < 1e-9 ? 'Tie' : c1 < c2 ? 'Pizza 1' : 'Pizza 2';
    const savingsPct = cz((Math.abs(c1 - c2) / Math.max(c1, c2)) * 100);
    return { d1, p1, area1: a1, costPerSqIn1: c1, d2, p2, area2: a2, costPerSqIn2: c2, better, savingsPct };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Pizza 1 (' + fmt(r.d1, 1) + '")   : ' + fmt(r.area1, 2) + ' in²  (' + fmt(r.costPerSqIn1, 4) + '/in²)',
      'Pizza 2 (' + fmt(r.d2, 1) + '")   : ' + fmt(r.area2, 2) + ' in²  (' + fmt(r.costPerSqIn2, 4) + '/in²)',
      'Better value     : ' + r.better + ' (' + fmt(r.savingsPct, 2) + '% cheaper per in²)'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('12, 14, 16, 19');
  assert.equal(r.better, 'Pizza 2'); assert.ok(r.area2 > r.area1 * 1.75);`
  },
  {
    rank: 798, id: 'coffee-ratio-calc', name: 'Coffee-to-water brew ratio calculator', icon: 'percent',
    description: 'Calculate exact coffee grounds (g) and water (mL) for pour-over, French press, cold brew, and espresso.',
    tags: 'coffee brew ratio pour over french press espresso cold brew grams water kitchen calculator',
    sample: '30, 16', modes: ['From Coffee (g) & Ratio 1:X', 'From Water (mL) & Ratio 1:X'],
    placeholder: 'Enter "coffee_g, ratio" (e.g., 30, 16 for 1:16 pour-over)…',
    body: `
  function calculate(input, mode = 'From Coffee (g) & Ratio 1:X') {
    const t = checkStr(input, 'Enter "grams, ratio" (e.g., 30, 16 for 1:16).');
    const [val, ratio = 16] = parseNums(t, 1, 2, 'Enter 1 or 2 positive values: "amount, ratio".');
    if (val <= 0 || ratio <= 0) throw new Error('Amount and ratio must be greater than 0.');
    const waterMl = mode.startsWith('From Water') ? val : cz(val * ratio);
    const coffeeG = mode.startsWith('From Water') ? cz(val / ratio) : val;
    const yieldMl = cz(Math.max(0, waterMl - coffeeG * 2));
    return { mode, coffeeG, waterMl, ratio, yieldMl, cups240ml: cz(yieldMl / 240) };
  }
  function format(input, mode = 'From Coffee (g) & Ratio 1:X') {
    const r = calculate(input, mode);
    return [
      'Brew ratio       : 1 : ' + fmt(r.ratio, 2),
      'Coffee grounds   : ' + fmt(r.coffeeG, 2) + ' g',
      'Water            : ' + fmt(r.waterMl, 1) + ' mL',
      'Est. yield       : ' + fmt(r.yieldMl, 1) + ' mL (' + fmt(r.cups240ml, 2) + ' cups)'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('30, 16');
  assert.equal(r.waterMl, 480); assert.equal(r.yieldMl, 420);
  assert.equal(calculate('480, 16', 'From Water (mL) & Ratio 1:X').coffeeG, 30);`
  },
  {
    rank: 799, id: 'bread-baker-pct', name: 'Bread baker’s percentage calculator', icon: 'percent',
    description: 'Compute dough ingredient weights from flour weight, hydration %, salt %, and yeast/starter %.',
    tags: 'bread bakers percentage sourdough hydration flour dough baking recipe kitchen calculator',
    sample: '500, 72%, 2%, 20%', modes: ['From Flour Weight (flour g, water%, salt%, starter%)'],
    placeholder: 'Enter "flour_g, hydration%, salt%, yeastOrStarter%" (e.g., 500, 72%, 2%, 20%)…',
    body: `
  function calculate(input) {
    const t = checkStr(input, 'Enter "flour_g, hydration%, salt%, yeast%" (e.g., 500, 72%, 2%, 20%).');
    const [flour, waterPct, saltPct = 2, yeastPct = 2] = parseNums(t, 2, 4, 'Enter 2 to 4 values: "flour_g, hydration%, salt%, yeastOrStarter%".');
    if (flour <= 0 || waterPct < 0 || saltPct < 0 || yeastPct < 0) throw new Error('Flour must be > 0 and percentages >= 0.');
    const water = cz((flour * waterPct) / 100);
    const salt = cz((flour * saltPct) / 100);
    const yeast = cz((flour * yeastPct) / 100);
    const totalWeight = cz(flour + water + salt + yeast);
    return { flourG: flour, waterG: water, saltG: salt, yeastG: yeast, totalDoughG: totalWeight, totalPct: cz(100 + waterPct + saltPct + yeastPct) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Flour (100%)     : ' + fmt(r.flourG, 1) + ' g',
      'Water            : ' + fmt(r.waterG, 1) + ' g',
      'Salt             : ' + fmt(r.saltG, 1) + ' g',
      'Yeast / Starter  : ' + fmt(r.yeastG, 1) + ' g',
      'Total dough      : ' + fmt(r.totalDoughG, 1) + ' g (' + fmt(r.totalPct, 1) + '%)'
    ].join('\\n');
  }`,
    testBody: `  const r = calculate('500, 72%, 2%, 20%');
  assert.equal(r.waterG, 360); assert.equal(r.saltG, 10); assert.equal(r.yeastG, 100); assert.equal(r.totalDoughG, 970);`
  },
  {
    rank: 800, id: 'tip-split-tax', name: 'Restaurant bill, tax & tip splitter', icon: 'tag',
    description: 'Split a restaurant check accurately with pre-tax or post-tax tip calculation and per-person totals.',
    tags: 'tip split bill tax restaurant check per person gratuity dining everyday calculator',
    sample: '120, 8.5%, 20%, 4', modes: ['Tip on Pre-Tax Subtotal', 'Tip on Post-Tax Total'],
    placeholder: 'Enter "subtotal, tax%, tip%, people" (e.g., 120, 8.5%, 20%, 4)…',
    body: `
  function calculate(input, mode = 'Tip on Pre-Tax Subtotal') {
    const t = checkStr(input, 'Enter "subtotal, tax%, tip%, people" (e.g., 120, 8.5%, 20%, 4).');
    const [subtotal, taxPct, tipPct, people = 1] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "subtotal, tax%, tip%" (optional people).');
    if (subtotal < 0 || taxPct < 0 || tipPct < 0 || !Number.isInteger(people) || people < 1 || people > 1000) {
      throw new Error('Subtotal/tax/tip must be >= 0 and people an integer 1–1000.');
    }
    const tax = cz(subtotal * (taxPct / 100));
    const tipBase = mode.includes('Post-Tax') ? subtotal + tax : subtotal;
    const tip = cz(tipBase * (tipPct / 100));
    const grandTotal = cz(subtotal + tax + tip);
    return { mode, subtotal, tax, tip, grandTotal, people, perPerson: cz(grandTotal / people), tipPerPerson: cz(tip / people) };
  }
  function format(input, mode = 'Tip on Pre-Tax Subtotal') {
    const r = calculate(input, mode);
    return [
      'Subtotal         : ' + fm(r.subtotal),
      'Tax              : ' + fm(r.tax),
      'Tip              : ' + fm(r.tip),
      'Grand total      : ' + fm(r.grandTotal),
      'Per person (' + r.people + ')   : ' + fm(r.perPerson) + ' (tip ' + fm(r.tipPerPerson) + '/ea)'
    ].join('\\n');
  }`,
    testBody: `  const pre = calculate('100, 10%, 20%, 4');
  assert.equal(pre.tax, 10); assert.equal(pre.tip, 20); assert.equal(pre.grandTotal, 130); assert.equal(pre.perPerson, 32.5);
  const post = calculate('100, 10%, 20%, 4', 'Tip on Post-Tax Total');
  assert.equal(post.tip, 22); assert.equal(post.grandTotal, 132);
  assert.equal(Object.is(calculate('-0, 8%, 20%, 2').grandTotal, 0), true);`
  }
];

function generateAll() {
  if (TOOLS.length !== 100) {
    throw new Error(`Expected 100 tools, found ${TOOLS.length}`);
  }
  const calcRoot = path.join(ROOT_DIR, 'tools', 'calculators');
  const expectedIds = new Set(TOOLS.map(t => t.id));
  if (expectedIds.size !== 100) {
    throw new Error('Duplicate tool IDs in Wave 6 spec list');
  }
  // Programmatically assert 0 collisions with existing Ranks 1–600 calculators
  if (fs.existsSync(calcRoot)) {
    for (const ent of fs.readdirSync(calcRoot, { withFileTypes: true })) {
      if (!ent.isDirectory() || !expectedIds.has(ent.name)) continue;
      const metaPath = path.join(calcRoot, ent.name, 'meta.json');
      if (fs.existsSync(metaPath)) {
        const existing = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
        if (existing.rank < 701 || existing.rank > 800) {
          throw new Error(`ID collision with existing Rank ${existing.rank} tool: ${ent.name}`);
        }
      }
    }
  }
  for (let i = 0; i < TOOLS.length; i++) {
    const spec = TOOLS[i];
    const expectedRank = 701 + i;
    if (spec.rank !== expectedRank) {
      throw new Error(`Rank mismatch at index ${i}: expected ${expectedRank}, got ${spec.rank} (${spec.id})`);
    }
    const dir = path.join(calcRoot, spec.id);
    writeLf(path.join(dir, 'meta.json'), buildMeta(spec));
    writeLf(path.join(dir, 'core.js'), buildCore(spec));
    writeLf(path.join(dir, 'core.test.js'), buildTest(spec));
  }
  console.log(`Generated ${TOOLS.length} Wave 6 Stream B calculator tools (Ranks 701–800).`);
}

generateAll();

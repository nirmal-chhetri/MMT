const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateMargin, formatMargin, MAX_INPUT_BYTES } = require('./core.js');

test('calculates gross profit, margin %, and markup % from cost/revenue, margin%, and markup%', () => {
  const fromRev = calculateMargin('60, 100');
  assert.equal(fromRev.profit, 40);
  assert.equal(fromRev.marginPct, 40);
  assert.ok(Math.abs(fromRev.markupPct - (200 / 3)) < 1e-10);

  const fromMargin = calculateMargin('60, 40%');
  assert.equal(fromMargin.revenue, 100);
  assert.equal(fromMargin.profit, 40);
  assert.ok(Math.abs(fromMargin.markupPct - (200 / 3)) < 1e-10);

  const fromMarkup = calculateMargin('cost=80, markup=25%');
  assert.equal(fromMarkup.revenue, 100);
  assert.equal(fromMarkup.profit, 20);
  assert.equal(fromMarkup.marginPct, 20);

  const loss = calculateMargin('100, 80');
  assert.equal(loss.profit, -20);
  assert.equal(loss.marginPct, -25);
  assert.equal(loss.markupPct, -20);

  const zeroCost = calculateMargin('0, 50');
  assert.equal(zeroCost.marginPct, 100);
  assert.equal(zeroCost.markupPct, null);

  const out = formatMargin('60, 100');
  assert.match(out, /Gross profit\s+: 40\.00/);
  assert.match(out, /Profit margin\s+: 40%/);
  assert.match(out, /Markup\s+: 66\.6667%/);
});

test('normalizes -0 and rejects invalid margins, negative costs, HTML, and oversized inputs', () => {
  const even = calculateMargin('100, 100');
  assert.equal(Object.is(even.profit, 0), true);
  assert.equal(Object.is(even.marginPct, 0), true);
  assert.ok(!formatMargin('-0, 100').includes('-0'));

  assert.throws(() => calculateMargin(''), /Enter "cost, revenue"/);
  assert.throws(() => calculateMargin('60'), /exactly two values/);
  assert.throws(() => calculateMargin('-10, 100'), /Cost cannot be negative/);
  assert.throws(() => calculateMargin('60, 0'), /Revenue must be greater than 0/);
  assert.throws(() => calculateMargin('60, 100%'), /less than 100%/);
  assert.throws(() => calculateMargin('<b>sample</b>'), /exactly two values/);
  assert.throws(() => calculateMargin('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});

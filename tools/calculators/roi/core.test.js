const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateRoi, formatRoi, MAX_INPUT_BYTES } = require('./core.js');

test('calculates net gain, ROI %, multiple, and annualized CAGR % accurately', () => {
  const two = calculateRoi('10000, 14500');
  assert.equal(two.netGain, 4500);
  assert.equal(two.roiPct, 45);
  assert.equal(two.multiple, 1.45);
  assert.equal(two.cagrPct, null);

  const three = calculateRoi('10000, 14500, 3');
  const expectedCagr = (Math.pow(1.45, 1 / 3) - 1) * 100;
  assert.ok(Math.abs(three.cagrPct - expectedCagr) < 1e-10);

  const keyed = calculateRoi('initial=$1000, final=$2000, years=2');
  assert.equal(keyed.roiPct, 100);
  assert.ok(Math.abs(keyed.cagrPct - (Math.SQRT2 - 1) * 100) < 1e-10);

  const totalLoss = calculateRoi('1000, 0, 2');
  assert.equal(totalLoss.netGain, -1000);
  assert.equal(totalLoss.roiPct, -100);
  assert.equal(totalLoss.cagrPct, -100);

  const out = formatRoi('10000, 14500, 3');
  assert.match(out, /Net gain \/ loss\s+: 4500\.00/);
  assert.match(out, /Total ROI\s+: 45%/);
  assert.match(out, /Annualized CAGR\s+: 13\.1851%/);
  assert.equal(JSON.parse(formatRoi('10000, 14500', 'JSON')).roiPct, 45);
});

test('normalizes -0 and rejects invalid amounts, periods, HTML, and oversized inputs', () => {
  const flat = calculateRoi('1000, 1000, 5');
  assert.equal(Object.is(flat.netGain, 0), true);
  assert.equal(Object.is(flat.roiPct, 0), true);
  assert.equal(Object.is(flat.cagrPct, 0), true);
  assert.ok(!formatRoi('1000, 1000, 5').includes('-0'));

  assert.throws(() => calculateRoi(''), /Enter "initial, final"/);
  assert.throws(() => calculateRoi('1000'), /2 or 3 values/);
  assert.throws(() => calculateRoi('0, 1500'), /Initial investment must be greater than 0/);
  assert.throws(() => calculateRoi('-500, 1500'), /Initial investment must be greater than 0/);
  assert.throws(() => calculateRoi('1000, -50'), /Final value cannot be negative/);
  assert.throws(() => calculateRoi('1000, 1500, 0'), /years.*greater than 0/i);
  assert.throws(() => calculateRoi('<b>sample</b>'), /2 or 3 values/);
  assert.throws(() => calculateRoi('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});

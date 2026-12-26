const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateSalesTax, formatSalesTax, MAX_INPUT_BYTES } = require('./core.js');

test('computes add-tax and reverse-extract pre-tax subtotals accurately', () => {
  const res = calculateSalesTax('100, 8.25%');
  assert.equal(res.addTax.subtotal, 100);
  assert.equal(res.addTax.tax, 8.25);
  assert.equal(res.addTax.total, 108.25);

  const vat = calculateSalesTax('120, 20%', 'Reverse Extract (Inclusive → Pre-tax)');
  assert.equal(vat.reverseTax.subtotal, 100);
  assert.equal(vat.reverseTax.tax, 20);
  assert.equal(vat.reverseTax.total, 120);

  const keyed = calculateSalesTax('amount=$250, rate=10%');
  assert.equal(keyed.addTax.tax, 25);
  assert.equal(keyed.addTax.total, 275);

  const addOut = formatSalesTax('100, 8.25%');
  assert.match(addOut, /Tax amount\s+: 8\.25/);
  assert.match(addOut, /Total with tax\s+: 108\.25/);

  const revOut = formatSalesTax('120, 20%', 'Reverse Extract (Inclusive → Pre-tax)');
  assert.match(revOut, /Pre-tax subtotal\s+: 100\.00/);
  assert.match(revOut, /Extracted tax\s+: 20\.00/);

  const bothOut = formatSalesTax('120, 20%', 'Both');
  assert.match(bothOut, /Add Tax/);
  assert.match(bothOut, /Reverse Extract/);
});

test('normalizes -0 and rejects negative amounts, invalid rates, HTML, and oversized inputs', () => {
  const z = calculateSalesTax('-0, 0%');
  assert.equal(Object.is(z.addTax.total, 0), true);
  assert.equal(Object.is(z.reverseTax.tax, 0), true);
  assert.ok(!formatSalesTax('-0, 0%').includes('-0'));

  assert.throws(() => calculateSalesTax(''), /Enter "amount, rate%"/);
  assert.throws(() => calculateSalesTax('100'), /exactly two values/);
  assert.throws(() => calculateSalesTax('-10, 5%'), /Amount cannot be negative/);
  assert.throws(() => calculateSalesTax('100, -5%'), /between 0% and 1000%/);
  assert.throws(() => calculateSalesTax('100, 1500%'), /between 0% and 1000%/);
  assert.throws(() => calculateSalesTax('<b>sample</b>'), /exactly two values/);
  assert.throws(() => calculateSalesTax('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});

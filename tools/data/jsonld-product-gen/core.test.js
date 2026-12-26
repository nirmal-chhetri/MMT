const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates schema.org Product + Offer + AggregateRating JSON-LD safely', () => {
  const raw = run('name: Widget\nprice: 19.99\ncurrency: eur\nrating: 4.8\nreviews: 12', 'Raw JSON-LD only');
  const obj = JSON.parse(raw);
  assert.equal(obj.offers.priceCurrency, 'EUR');
  assert.equal(obj.aggregateRating.reviewCount, '12');
  assert.throws(() => run('name: X\nurl: ftp://bad'), /must start with http/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

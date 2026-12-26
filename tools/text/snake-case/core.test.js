const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts camel, kebab, and accented phrases to snake_case', () => {
  assert.equal(run('createdAtTimestamp\nuser-id'), 'created_at_timestamp\nuser_id');
  assert.equal(run('Café Résumé', 'snake_case (strip accents)'), 'cafe_resume');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

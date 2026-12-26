const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts and deduplicates hashtags and mentions without capturing emails', () => {
  const s = 'Hi @ada and user@example.invalid #MMT #mmt #café';
  assert.equal(run(s, 'Hashtags only'), '#MMT\n#café');
  assert.equal(run(s, 'Mentions only'), '@ada');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

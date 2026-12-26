const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('strips combining diacritics and transliterates European ligatures', () => {
  assert.equal(run('Café Straße Łódź København'), 'Cafe Strasse Lodz Kobenhavn');
  assert.equal(run('Café ß', 'Strip combining marks only'), 'Cafe ß');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

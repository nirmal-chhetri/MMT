const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('spells strings using UK Police, NATO, and RAF phonetic tables', () => {
  assert.equal(run('AB-1', 'British / Police (Adam-Boy-Charles)'), 'Adam Boy Dash One');
  assert.equal(run('AB', 'NATO / ICAO (Alfa-Bravo-Charlie)'), 'Alfa Bravo');
  assert.equal(run('AB', 'RAF 1943 (Able-Baker-Charlie)'), 'Able Baker');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

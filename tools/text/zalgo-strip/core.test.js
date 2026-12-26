const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('strips Zalgo combining marks while supporting accent-preserving cap mode', () => {
  assert.equal(run('H\u0338\u0328\u031Be\u0335l\u0337lo!'), 'Hello!');
  assert.equal(run('Café\u0300\u0301\u0302', 'Cap to 1 combining mark (keep normal accents)'), 'Café');
  assert.match(run('a\u0301\u0302', 'Count combining marks'), /Combining marks: 2/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

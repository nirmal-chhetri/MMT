const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('detects Cyrillic, Greek, and Fullwidth homoglyphs and builds ASCII skeleton', () => {
  const spoof = 'p\u0430yp\u03B1l.\uFF43om';
  const rep = run(spoof, 'Audit & highlight confusables');
  assert.match(rep, /ALERT: 3 confusable/);
  assert.match(rep, /U\+0430/);
  assert.match(rep, /U\+03B1/);
  assert.equal(run(spoof, 'Skeleton (ASCII confusables replaced)'), 'paypal.com');
  assert.match(run('clean.example.invalid'), /No known homoglyphs/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

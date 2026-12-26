const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('detects and strips zero-width spaces, BOM, NBSP, and Trojan Source bidi controls', () => {
  const s = 'a\u200Bb\u202Ec\u00A0d\uFEFF';
  const rep = run(s, 'Inspect & visualize');
  assert.match(rep, /ZWSP U\+200B/);
  assert.match(rep, /RLO U\+202E/);
  assert.match(rep, /NBSP U\+00A0/);
  assert.match(rep, /BOM U\+FEFF/);
  assert.equal(run(s, 'Strip all invisible'), 'abc d');
  assert.equal(run(s, 'Strip zero-width & bidi only'), 'abc\u00A0d');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { MODES, run } = require('./core.js');

test('sip-calc: Monthly SIP handles standard and 0% rates', () => {
  const out = run('5000, 12, 10', MODES[0]);
  // 5000 * (((1.01^120 - 1) / 0.01) * 1.01) = 1,161,695.38
  assert.match(out, /Future value: 1,161,695\.38/);
  assert.match(out, /Total invested: 600,000\.00/);
  const zero = run('1000, 0, 2', MODES[0]);
  assert.match(zero, /Future value: 24,000\.00/);
  assert.match(zero, /Estimated returns: 0\.00/);
  assert.throws(() => run('5000, 12', MODES[0]), /3 comma-separated/);
  assert.throws(() => run('0, 12, 10', MODES[0]), /greater than 0/);
});

test('sip-calc: Step-up SIP compounds higher than flat SIP', () => {
  const flat = run('5000, 12, 10', MODES[0]);
  const step = run('5000, 12, 10, 10', MODES[1]);
  assert.match(step, /Future value \(step-up SIP\): 1,687,163\.13/);
  assert.ok(step.includes('Total invested: 956,245.48'));
  assert.notEqual(flat, step);
  assert.throws(() => run('5000, 12, 10, 80', MODES[1]), /between 0 and 50%/);
});

test('sip-calc: Lumpsum investment computes compound total', () => {
  const out = run('100000, 12, 10', MODES[2]);
  assert.match(out, /Future value \(lumpsum\): 310,584\.82/);
  assert.match(out, /Principal invested: 100,000\.00/);
  assert.throws(() => run('100000, 12, 0', MODES[2]), /between 1 and 60/);
});

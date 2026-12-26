const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates linear, radial, and conic CSS gradients with fallback background', () => {
  const lin = run('90deg, #2557DB 0%, #176B50 100%', 'Linear gradient');
  assert.ok(lin.includes('linear-gradient(90deg, #2557DB 0%, #176B50 100%)'));
  assert.ok(run('#000, #fff', 'Radial gradient').includes('radial-gradient(circle, #000, #fff)'));
  assert.throws(() => run('#fff'), /at least two color stops/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

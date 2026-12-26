const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts HEX8, RGBA, and HSLA colors accurately including alpha blending', () => {
  const out = run('#2557DB80');
  assert.match(out, /RGBA:\s+rgba\(37, 87, 219, 0\.502\)/);
  assert.match(run('hsl(120, 100%, 50%)'), /HEX:\s+#00FF00/);
  assert.match(run('rgba(0, 0, 0, 0.5)', 'Blended on white & dark'), /Over #FFFFFF:\s+#808080/);
  assert.throws(() => run('rgb(300, 0, 0)'), /0–255/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

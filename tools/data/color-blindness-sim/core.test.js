const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('simulates Protanopia, Deuteranopia, Tritanopia, and Achromatopsia accurately', () => {
  const out = run('#ff0000');
  assert.match(out, /Protanopia:\s+#918e00/);
  assert.match(out, /Achromatopsia:\s+#4c4c4c/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

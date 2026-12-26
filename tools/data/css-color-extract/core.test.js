const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts unique HEX, rgb, and hsl colors from CSS stylesheets', () => {
  const out = run('.a{color:#fff;background:rgb(0,0,0);border-color:#FFF}');
  assert.equal(out, '#fff\nrgb(0,0,0)');
  assert.match(run('.a{color:#fff;border:#fff}', 'Colors with frequency counts'), /2  #fff/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

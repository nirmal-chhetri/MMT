const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates frosted glassmorphism CSS with backdrop-filter and RGBA values', () => {
  const css = run('color: #ffffff\nopacity: 0.2\nblur: 12');
  assert.ok(css.includes('background: rgba(255, 255, 255, 0.2);'));
  assert.ok(css.includes('backdrop-filter: blur(12px)'));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('looks up, encodes, and decodes Morse prosigns and Q-codes', () => {
  assert.match(run('SOS QTH'), /Distress signal/);
  assert.match(run('...---...'), /SOS/);
  assert.equal(run('AR BT', 'Encode to Morse patterns'), 'AR: .-.-.\nBT: -...-');
  assert.match(run('', 'Reference table'), /QSL/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

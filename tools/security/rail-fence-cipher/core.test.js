const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES } = require('./core.js');
test('encodes and decodes canonical 3-rail Rail Fence vector accurately', () => {
  const ct = run('3\nWEAREDISCOVEREDFLEEATONCE', 'Encrypt');
  assert.equal(ct, 'WECRLTEERDSOEEFEAOCAIVDEN');
  assert.equal(run('3\n' + ct, 'Decrypt'), 'WEAREDISCOVEREDFLEEATONCE');
  assert.throws(() => run('1\nabc'), /between 2 and 20/);
  assert.throws(() => run('3\n' + 'a'.repeat(MAX_INPUT_BYTES)), /100,000 byte limit/);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('dew-point-convert computes Magnus-Tetens dew point accurately', () => {
  const sat = convert('20, 100%');
  assert.equal(sat.dewPointC, 20);
  const r = convert('25, 60%');
  assert.ok(r.dewPointC > 16.5 && r.dewPointC < 17.0);
  assert.match(format('25, 60%'), /Dew point \(°C\)/);
  assert.throws(() => convert('25, 0%'), /> 0%/);
  assert.throws(() => convert('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});

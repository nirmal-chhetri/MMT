const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('wind-chill-convert computes NWS/Canada wind chill accurately', () => {
  const r = convert('-5, 30');
  assert.ok(r.windChillC < -12 && r.windChillC > -14);
  assert.match(format('-5, 30'), /Wind chill \(°C\)/);
  assert.throws(() => convert('20, 30'), /<= 10 °C/);
  assert.throws(() => convert('-5, 2'), />= 4\.8 km\/h/);
  assert.throws(() => convert('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});

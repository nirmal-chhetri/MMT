const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectDomain, MAX_INPUT_BYTES } = require('./core.js');
test('flags Cyrillic/ASCII mixed-script homograph labels and xn-- labels', () => {
  const spoof = inspectDomain('p\u0430ypal.example');
  assert.equal(spoof.labels[0].mixedScriptRisk, true);
  assert.equal(inspectDomain('xn--mnchen-3ya.de').labels[0].isPunycode, true);
  assert.equal(inspectDomain('example.com').alerts.length, 0);
  assert.throws(() => inspectDomain('a'.repeat(MAX_INPUT_BYTES + 1)), /2,048 byte limit/);
});

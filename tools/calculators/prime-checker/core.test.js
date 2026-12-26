const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('prime-checker classifies primes, composites, and edge integers', () => {
  const p = calculate('104729');
  assert.equal(p.isPrime, true);
  assert.equal(p.previousPrime, 104723);
  assert.equal(p.nextPrime, 104743);

  const comp = calculate('91');
  assert.equal(comp.isPrime, false);
  assert.equal(comp.smallestFactor, 7);

  const zero = calculate('-0');
  assert.equal(Object.is(zero.value, 0), true);
  assert.equal(zero.isPrime, false);
  assert.equal(zero.nextPrime, 2);
  assert.match(format('104729'), /Classification\s+: Prime/);
  assert.throws(() => calculate('12.5'), /valid integer/);
  assert.throws(() => calculate('<b>sample</b>'), /valid integer/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { computePlanetaryAge, MAX_INPUT_BYTES } = require('./core.js');
test('computes accurate NASA sidereal orbital ages from numeric age and DOB pair', () => {
  const r = computePlanetaryAge('30');
  assert.equal(r.planets.length, 8);
  assert.equal(r.planets.find(p => p.planet === 'Earth').ageYears, 30);
  assert.equal(r.planets.find(p => p.planet === 'Mercury').ageYears, 124.56);
  assert.equal(r.planets.find(p => p.planet === 'Mars').ageYears, 15.95);
  const dob = computePlanetaryAge('1996-05-15, 2026-05-15');
  assert.equal(Math.round(dob.earthYears), 30);
});
test('rejects negative/future ages and oversized input', () => {
  assert.throws(() => computePlanetaryAge('-5'), /between 0 and 1,000/);
  assert.throws(() => computePlanetaryAge('2030-01-01, 2026-01-01'), /cannot be after/);
  assert.throws(() => computePlanetaryAge('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});

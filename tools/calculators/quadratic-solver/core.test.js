const test = require('node:test');
const assert = require('node:assert/strict');
const { solve, format, MAX_INPUT_BYTES } = require('./core.js');

test('quadratic-solver handles real, repeated, and complex conjugate roots', () => {
  const real = solve('1, -3, 2');
  assert.equal(real.kind, 'real');
  assert.deepEqual(real.roots, [2, 1]);

  const rep = solve('1, -4, 4');
  assert.equal(rep.kind, 'repeated');
  assert.deepEqual(rep.roots, [2]);

  const cplx = solve('1, 2, 5');
  assert.equal(cplx.kind, 'complex');
  assert.equal(cplx.discriminant, -16);
  assert.equal(cplx.real, -1);
  assert.equal(cplx.imag, 2);
  assert.deepEqual(cplx.rootsText, ['-1 + 2i', '-1 - 2i']);

  assert.match(format('1, 2, 5'), /-1 \+ 2i/);
  assert.equal(JSON.parse(format('1, 2, 5', 'JSON')).kind, 'complex');
  assert.throws(() => solve('0, 2, 1'), /must be non-zero/);
  assert.throws(() => solve('<b>sample</b>'), /3 coefficients/);
  assert.throws(() => solve('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});

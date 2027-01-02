const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('rollDice computes rolls, subtotal, modifier and total within bounds', () => {
  let i = 0;
  const draws = [0, 5, 19];
  const res = core.rollDice(3, 6, 2, () => draws[i++]);
  assert.deepEqual(res.rolls, [1, 6, 2]);
  assert.equal(res.subtotal, 9);
  assert.equal(res.modifier, 2);
  assert.equal(res.total, 11);
  assert.equal(res.notation, '3d6+2');

  const neg = core.rollDice(1, 20, -3, () => 0);
  assert.equal(neg.total, -2);
  assert.equal(neg.notation, '1d20-3');

  assert.throws(() => core.rollDice(0, 6), /between 1 and 20/);
  assert.throws(() => core.rollDice(1, 1), /between 2 and 1000/);
  assert.throws(() => core.rollDice(1, 6, 200), /between -100 and 100/);
});

test('flipCoins returns balanced Heads/Tails counts', () => {
  let i = 0;
  const draws = [0, 1, 2, 3];
  const res = core.flipCoins(4, () => draws[i++]);
  assert.deepEqual(res.flips, ['Heads', 'Tails', 'Heads', 'Tails']);
  assert.equal(res.heads, 2);
  assert.equal(res.tails, 2);
  assert.throws(() => core.flipCoins(25), /between 1 and 20/);
});

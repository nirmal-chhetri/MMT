const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { integer, duration, clock } = require('../tools/utilities.js');

test('inclusive draws reject biased tail values and invalid ranges', () => {
  const draws = [2 ** 32 - 1, 5];
  assert.equal(integer(1, 6, () => draws.shift()), 6);
  assert.equal(integer(-2, 2, () => 0), -2);
  assert.equal(integer(0, 0), 0);
  for (const bounds of [[2, 1], [0.1, 1], [NaN, 5], [1, 1e10]]) {
    assert.throws(() => integer(...bounds));
  }
});

test('elapsed time survives delayed callbacks, pauses and resets', () => {
  let now = 0;
  const timer = clock(() => now);
  timer.resume();
  now += 3601009;
  timer.pause();
  now += 600;
  assert.equal(duration(timer.elapsed(), true), '01:00:01.00');
  timer.resume();
  now += 11;
  assert.equal(duration(timer.elapsed(), true), '01:00:01.02');
  assert.equal(duration(1), '00:00:01');
  timer.reset();
  assert.equal(timer.elapsed(), 0);
});

test('QR has a four-module quiet zone and bounds UTF-8 input', () => {
  const context = { window: {}, TextEncoder };
  vm.runInNewContext(fs.readFileSync(require.resolve('../tools/data/qr-code/core.js'), 'utf8'), context);
  const { matrix } = context.window.MMT.cores['qr-code'];
  const rows = matrix('https://example.org/');
  assert.ok(rows[4][4]);
  rows.forEach((row, y) => {
    assert.equal(row.length, rows.length);
    row.forEach((v, x) => {
      if (Math.min(x, y, rows.length - x - 1, rows.length - y - 1) < 4) assert.ok(!v);
    });
  });
  assert.ok(matrix('é'.repeat(256)).length);
  for (const input of ['', '   ', 'é'.repeat(257)]) assert.throws(() => matrix(input));
});

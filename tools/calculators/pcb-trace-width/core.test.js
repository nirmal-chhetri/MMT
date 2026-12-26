const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('pcb-trace-width computes IPC-2221 external and internal widths', () => {
  const ext = calculate('2, 10, 1');
  const expectedArea = Math.pow(2 / (0.048 * Math.pow(10, 0.44)), 1 / 0.725);
  assert.ok(Math.abs(ext.widthMil - expectedArea / 1.378) < 1e-6);

  const intl = calculate('2, 10, 1', 'Internal Layer (k=0.024)');
  assert.ok(intl.widthMil > ext.widthMil * 2.5);
  assert.match(format('2, 10, 1'), /Selected width/);
  assert.throws(() => calculate('0, 10, 1'), /must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /2 or 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});

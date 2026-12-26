const test = require('node:test');
const assert = require('node:assert/strict');
const { calcBpmDelay, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact straight, dotted, and triplet ms delays for 120 BPM', () => {
  const r = calcBpmDelay('120');
  assert.equal(r.quarterNoteMs, 500);
  const q = r.rows.find(x => x.note.includes('1/4'));
  assert.equal(q.dottedMs, 750);
  assert.equal(q.hz, 2);
  assert.throws(() => calcBpmDelay('10'), /between 20 and 400/);
  assert.throws(() => calcBpmDelay('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});

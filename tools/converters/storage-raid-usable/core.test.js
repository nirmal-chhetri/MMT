const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('storage-raid-usable computes usable TB/TiB across RAID 0/1/5/6/10', () => {
  assert.equal(convert('4, 4TB, RAID5').usableTb, 12);
  assert.equal(convert('4, 4TB, RAID6').usableTb, 8);
  assert.equal(convert('4, 4TB, RAID10').usableTb, 8);
  assert.equal(convert('2, 4TB, RAID1').usableTb, 4);
  assert.equal(convert('2, 4TB, RAID0').usableTb, 8);
  assert.match(format('4, 4TB, RAID5'), /12 TB/);
  assert.throws(() => convert('2, 4TB, RAID5'), /at least 3/);
  assert.throws(() => convert('<b>sample</b>'), /drives, sizeTB/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});

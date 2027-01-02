const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('computeGridSlices covers every pixel with zero gaps or overlaps', () => {
  const slices = core.computeGridSlices(1000, 701, 3, 3);
  assert.equal(slices.length, 9);
  const totalArea = slices.reduce((sum, s) => sum + s.sw * s.sh, 0);
  assert.equal(totalArea, 1000 * 701);

  assert.throws(() => core.computeGridSlices(100, 100, 7, 1), /1 and 6/);
  assert.throws(() => core.computeGridSlices(100, 100, 1, 0), /1 and 6/);
});

test('crc32 and buildStoreZip produce valid ZIP container headers', () => {
  assert.equal(core.crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  const zip = core.buildStoreZip([
    { name: 'a.txt', bytes: new TextEncoder().encode('hi') },
    { name: 'b.txt', bytes: new Uint8Array([1, 2, 3]) }
  ]);
  const dv = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  assert.equal(dv.getUint32(0, true), 0x04034b50);
  assert.equal(dv.getUint32(zip.length - 22, true), 0x06054b50);
  assert.equal(dv.getUint16(zip.length - 12, true), 2);
});

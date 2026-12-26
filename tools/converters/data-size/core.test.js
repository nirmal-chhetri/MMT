const test = require('node:test');
const assert = require('node:assert/strict');
const { convertDataSize, formatDataSize, MAX_INPUT_BYTES } = require('./core.js');

test('accurately distinguishes SI decimal (1000^n) vs IEC binary (1024^n)', () => {
  const oneGiB = convertDataSize('1 GiB');
  assert.equal(oneGiB.bytes, 1073741824);
  assert.equal(oneGiB.iec.GiB, 1);
  assert.equal(oneGiB.iec.MiB, 1024);
  assert.equal(oneGiB.iec.KiB, 1048576);
  assert.equal(oneGiB.si.GB, 1.073741824);
  assert.equal(oneGiB.si.MB, 1073.741824);

  const oneGB = convertDataSize('1 GB');
  assert.equal(oneGB.bytes, 1000000000);
  assert.equal(oneGB.si.GB, 1);
  assert.equal(oneGB.si.MB, 1000);
  assert.ok(Math.abs(oneGB.iec.GiB - (1e9 / 1073741824)) < 1e-12);

  const oneTiB = convertDataSize('1', 'IEC Tebibytes (TiB)');
  assert.equal(oneTiB.bytes, 1099511627776);
  assert.equal(oneTiB.iec.GiB, 1024);

  const bits = convertDataSize('8 b');
  assert.equal(bits.bytes, 1);
  assert.equal(bits.bits, 8);

  const out = formatDataSize('1 GiB');
  assert.match(out, /SI Decimal \(powers of 1,000\)/);
  assert.match(out, /IEC Binary \(powers of 1,024\)/);
  assert.match(out, /Bytes \(B\)\s+: 1073741824 B/);
  assert.match(out, /Gigabytes \(GB\)\s+: 1\.073742 GB/);
  assert.match(out, /Gibibytes \(GiB\)\s+: 1 GiB/);
});

test('normalizes -0 and rejects negative, unknown, HTML, and oversized inputs', () => {
  const z = convertDataSize('-0 MB');
  assert.equal(Object.is(z.bytes, 0), true);
  assert.equal(Object.is(z.iec.GiB, 0), true);
  assert.ok(!formatDataSize('-0').includes('-0'));

  assert.throws(() => convertDataSize(''), /Enter a data size/);
  assert.throws(() => convertDataSize('-10 MB'), /cannot be negative/);
  assert.throws(() => convertDataSize('5 ZB'), /Unknown data size unit/);
  assert.throws(() => convertDataSize('<b>sample</b>'), /valid number/);
  assert.throws(() => convertDataSize('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});

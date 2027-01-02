const test = require('node:test');
const assert = require('node:assert/strict');
const { buildIco, crc32, buildStoreZip, buildWebManifest, buildHtmlSnippet } = require('./core.js');

test('favicon-maker: buildIco writes valid ICONDIR header and offsets', () => {
  const f1 = new Uint8Array([1, 2, 3, 4]);
  const f2 = new Uint8Array([5, 6, 7, 8, 9]);
  const ico = buildIco([
    { width: 16, height: 16, pngBytes: f1 },
    { width: 32, height: 32, pngBytes: f2 }
  ]);
  const dv = new DataView(ico.buffer);
  assert.equal(dv.getUint16(0, true), 0);
  assert.equal(dv.getUint16(2, true), 1);
  assert.equal(dv.getUint16(4, true), 2);
  assert.equal(ico[6], 16);
  assert.equal(dv.getUint32(6 + 8, true), 4);
  assert.equal(dv.getUint32(6 + 12, true), 38);
  assert.equal(ico[22], 32);
  assert.equal(dv.getUint32(22 + 8, true), 5);
  assert.equal(dv.getUint32(22 + 12, true), 42);
  assert.deepEqual(Array.from(ico.slice(38)), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.throws(() => buildIco([]), /at least one/);
});

test('favicon-maker: crc32, buildStoreZip, manifest and snippet are valid', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  const zip = buildStoreZip([
    { name: 'a.txt', bytes: 'hello' },
    { name: 'b.bin', bytes: new Uint8Array([1, 2, 3]) }
  ]);
  const dv = new DataView(zip.buffer);
  assert.equal(dv.getUint32(0, true), 0x04034b50);
  assert.equal(dv.getUint32(zip.length - 22, true), 0x06054b50);
  assert.equal(dv.getUint16(zip.length - 12, true), 2);

  const manifest = JSON.parse(buildWebManifest('Demo App', '#fff', '#000'));
  assert.equal(manifest.name, 'Demo App');
  assert.equal(manifest.icons.length, 2);
  assert.match(buildHtmlSnippet(), /apple-touch-icon/);
});

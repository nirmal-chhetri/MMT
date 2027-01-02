const test = require('node:test');
const assert = require('node:assert/strict');
const { detectFormat, inspectMetadata, stripJpegMetadata, stripPngMetadata } = require('./core.js');

function buildSyntheticJpeg() {
  // Minimal APP1 Exif (with TIFF LE header + GPS tag 0x8825) + COM + SOS + EOI
  const app1Payload = [
    0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // Exif\0\0
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, // TIFF LE
    0x01, 0x00, // 1 entry
    0x25, 0x88, 0x04, 0x00, 0x01, 0x00, 0x00, 0x00, 0x1a, 0x00, 0x00, 0x00 // GPSInfo tag
  ];
  const app1Len = app1Payload.length + 2;
  const comPayload = [0x48, 0x69]; // "Hi"
  const comLen = comPayload.length + 2;
  return new Uint8Array([
    0xff, 0xd8, // SOI
    0xff, 0xe0, 0x00, 0x06, 0x4a, 0x46, 0x49, 0x46, // APP0 JFIF (keep)
    0xff, 0xe1, (app1Len >> 8) & 0xff, app1Len & 0xff, ...app1Payload,
    0xff, 0xfe, (comLen >> 8) & 0xff, comLen & 0xff, ...comPayload,
    0xff, 0xda, 0x00, 0x02, 0x12, 0x34, // SOS + image data
    0xff, 0xd9 // EOI
  ]);
}

function buildPngChunk(type, data) {
  const len = data.length;
  const out = new Uint8Array(12 + len);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, len, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  return out;
}

function buildSyntheticPng() {
  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = buildPngChunk('IHDR', new Uint8Array(13));
  const text = buildPngChunk('tEXt', new TextEncoder().encode('Comment\0Secret'));
  const idat = buildPngChunk('IDAT', new Uint8Array([1, 2, 3, 4]));
  const iend = buildPngChunk('IEND', new Uint8Array(0));
  const total = sig.length + ihdr.length + text.length + idat.length + iend.length;
  const out = new Uint8Array(total);
  let p = 0;
  for (const part of [sig, ihdr, text, idat, iend]) { out.set(part, p); p += part.length; }
  return out;
}

test('exif-strip: inspects GPS/EXIF/COM in JPEG and strips losslessly', () => {
  const jpg = buildSyntheticJpeg();
  assert.equal(detectFormat(jpg), 'jpeg');
  const before = inspectMetadata(jpg);
  assert.equal(before.hasExif, true);
  assert.equal(before.hasGps, true);
  assert.equal(before.items.length, 2);

  const clean = stripJpegMetadata(jpg);
  const after = inspectMetadata(clean);
  assert.equal(after.hasExif, false);
  assert.equal(after.hasGps, false);
  assert.equal(after.items.length, 0);
  assert.ok(clean.length < jpg.length);
  assert.equal(clean[0], 0xff);
  assert.equal(clean[1], 0xd8);
});

test('exif-strip: inspects and strips PNG tEXt chunk while keeping image chunks', () => {
  const png = buildSyntheticPng();
  assert.equal(detectFormat(png), 'png');
  const before = inspectMetadata(png);
  assert.equal(before.items.length, 1);
  assert.equal(before.items[0].name, 'PNG tEXt');

  const clean = stripPngMetadata(png);
  const after = inspectMetadata(clean);
  assert.equal(after.items.length, 0);
  assert.ok(clean.length < png.length);
  assert.throws(() => inspectMetadata(new Uint8Array(20)), /JPEG, PNG or WebP/);
});

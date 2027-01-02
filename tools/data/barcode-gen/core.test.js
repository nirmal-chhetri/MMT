const test = require('node:test');
const assert = require('node:assert/strict');
const {
  ean13CheckDigit,
  encodeEan13,
  encodeCode128B,
  encodeCode39,
  encodeBarcode,
  barcodeToSvg
} = require('./core.js');

test('barcode-gen: EAN-13 check digit and 95-module encoding', () => {
  assert.equal(ean13CheckDigit('400638133393'), '1');
  const encoded = encodeEan13('400638133393');
  assert.equal(encoded.text, '4006381333931');
  assert.equal(encoded.bits.length, 95);
  assert.ok(encoded.bits.startsWith('101') && encoded.bits.endsWith('101'));
  assert.equal(encodeEan13('4006381333931').bits, encoded.bits);
  assert.throws(() => encodeEan13('4006381333939'), /Expected 1/);
  assert.throws(() => encodeEan13('12345'), /12 digits/);
});

test('barcode-gen: Code 128B checksum and module count', () => {
  const encoded = encodeCode128B('Ab1');
  // Start B (11) + 3 chars (33) + checksum (11) + Stop (13) = 68 modules
  assert.equal(encoded.bits.length, 68);
  assert.equal(encoded.format, 'code128');
  assert.throws(() => encodeCode128B(''), /Enter text/);
  assert.throws(() => encodeCode128B('é'), /printable ASCII/);
});

test('barcode-gen: Code 39 delimiters and validation', () => {
  const encoded = encodeCode39('ab-12');
  assert.equal(encoded.text, 'AB-12');
  // 7 symbols (* + 5 + *) * 12 modules + 6 inter-char gaps = 90
  assert.equal(encoded.bits.length, 90);
  assert.throws(() => encodeCode39('A*B'), /reserves \*/);
  assert.throws(() => encodeCode39('A_B'), /Unsupported/);
});

test('barcode-gen: barcodeToSvg escapes text and encodes via dispatcher', () => {
  const enc = encodeBarcode('code128', 'A&B<1>');
  const svg = barcodeToSvg(enc, { showText: true });
  assert.ok(svg.includes('A&amp;B&lt;1&gt;'));
  assert.ok(!svg.includes('<1>'));
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
});

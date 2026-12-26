const test = require('node:test');
const assert = require('node:assert/strict');
const { convertCssSize, formatCssSize, MAX_INPUT_BYTES } = require('./core.js');

test('converts px, rem, em, pt, and percent with default and custom root font sizes', () => {
  const def = convertCssSize('24');
  assert.equal(def.rootPx, 16);
  assert.equal(def.px, 24);
  assert.equal(def.rem, 1.5);
  assert.equal(def.em, 1.5);
  assert.equal(def.pt, 18);
  assert.equal(def.percent, 150);

  const custom = convertCssSize('24 @ 18');
  assert.equal(custom.rootPx, 18);
  assert.ok(Math.abs(custom.rem - (24 / 18)) < 1e-12);

  const fromRem = convertCssSize('1.5rem @ 20px');
  assert.equal(fromRem.px, 30);
  assert.equal(fromRem.pt, 22.5);

  const fromPt = convertCssSize('12pt');
  assert.equal(fromPt.px, 16);
  assert.equal(fromPt.rem, 1);

  const neg = convertCssSize('-16px');
  assert.equal(neg.rem, -1);

  const out = formatCssSize('24 @ 16');
  assert.match(out, /Pixels \(px\)\s+: 24px/);
  assert.match(out, /REM \(rem\)\s+: 1\.5rem/);
  assert.match(out, /Points \(pt\)\s+: 18pt/);
});

test('normalizes -0 and rejects invalid root sizes, units, HTML, and oversized inputs', () => {
  const z = convertCssSize('-0px');
  assert.equal(Object.is(z.px, 0), true);
  assert.equal(Object.is(z.rem, 0), true);
  assert.ok(!formatCssSize('-0').includes('-0'));

  assert.throws(() => convertCssSize(''), /Enter a CSS size/);
  assert.throws(() => convertCssSize('24 @ 0'), /greater than 0/);
  assert.throws(() => convertCssSize('24 @ -16'), /greater than 0/);
  assert.throws(() => convertCssSize('24 @ 16 @ 10'), /value @ rootPx/);
  assert.throws(() => convertCssSize('24vh'), /Unknown CSS unit/);
  assert.throws(() => convertCssSize('<b>sample</b>'), /valid size/);
  assert.throws(() => convertCssSize('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});

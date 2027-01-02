const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeRect, pixelateRegion, blurRegion, solidRegion } = require('./core.js');

function makeBuffer(w, h) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      d[i] = x * 10;
      d[i + 1] = y * 10;
      d[i + 2] = 100;
      d[i + 3] = 255;
    }
  }
  return d;
}

test('image-blur: normalizeRect clamps coordinates and drops tiny drags', () => {
  assert.deepEqual(normalizeRect(15, 20, 5, 10, 100, 100), { x: 5, y: 10, w: 10, h: 10 });
  assert.deepEqual(normalizeRect(-5, -5, 150, 120, 80, 60), { x: 0, y: 0, w: 80, h: 60 });
  assert.equal(normalizeRect(10, 10, 10.5, 10.5, 100, 100), null);
});

test('image-blur: solidRegion modifies only inside rect', () => {
  const d = makeBuffer(10, 10);
  const outsideBefore = Array.from(d.slice(0, 4));
  solidRegion(d, 10, 10, { x: 2, y: 2, w: 3, h: 3 }, [10, 20, 30]);
  assert.deepEqual(Array.from(d.slice(0, 4)), outsideBefore);
  const inside = (3 * 10 + 3) * 4;
  assert.deepEqual(Array.from(d.slice(inside, inside + 4)), [10, 20, 30, 255]);
});

test('image-blur: pixelateRegion averages blocks uniformly', () => {
  const d = makeBuffer(8, 8);
  pixelateRegion(d, 8, 8, { x: 0, y: 0, w: 4, h: 4 }, 4);
  const p0 = Array.from(d.slice(0, 4));
  const pEnd = Array.from(d.slice((3 * 8 + 3) * 4, (3 * 8 + 3) * 4 + 4));
  assert.deepEqual(p0, pEnd);
  assert.equal(d[(0 * 8 + 5) * 4], 50); // outside untouched
});

test('image-blur: blurRegion smooths values inside rect safely', () => {
  const d = new Uint8ClampedArray(12 * 12 * 4);
  for (let i = 0; i < d.length; i += 4) d[i + 3] = 255;
  // Bright pixel spike in the middle
  d[(5 * 12 + 5) * 4] = 255;
  blurRegion(d, 12, 12, { x: 2, y: 2, w: 8, h: 8 }, 2);
  assert.ok(d[(5 * 12 + 5) * 4] < 255);
  assert.ok(d[(5 * 12 + 6) * 4] > 0);
  assert.equal(d[0], 0); // outside untouched
});

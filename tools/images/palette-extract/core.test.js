const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('rgbToHex and rgbToHsl convert primary colors accurately', () => {
  assert.equal(core.rgbToHex(255, 0, 128), '#ff0080');
  assert.equal(core.rgbToHex(-5, 300, 15.4), '#00ff0f');
  assert.equal(core.rgbToHsl(255, 0, 0).css, 'hsl(0, 100%, 50%)');
  assert.equal(core.rgbToHsl(0, 255, 0).css, 'hsl(120, 100%, 50%)');
});

test('extractDominantColors is deterministic and sorts by coverage descending', () => {
  const bytes = [];
  for (let i = 0; i < 60; i++) bytes.push(255, 0, 0, 255); // 60% red
  for (let i = 0; i < 30; i++) bytes.push(0, 0, 255, 255); // 30% blue
  for (let i = 0; i < 10; i++) bytes.push(0, 255, 0, 255); // 10% green
  const pal = core.extractDominantColors(new Uint8Array(bytes), 3);
  assert.equal(pal.length, 3);
  assert.equal(pal[0].hex, '#ff0000');
  assert.equal(pal[0].pct, 60);
  assert.equal(pal[1].hex, '#0000ff');
  assert.equal(pal[2].hex, '#00ff00');

  const css = core.formatCssVariables(pal);
  assert.ok(css.includes('--color-1: #ff0000;'));
  assert.deepEqual(core.extractDominantColors(new Uint8Array([]), 4), []);
});

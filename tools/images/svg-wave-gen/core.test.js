const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSvgWave, MAX_INPUT_BYTES } = require('./core.js');
test('generates smooth quadratic SVG wave divider markup', () => {
  const svg = buildSvgWave('1200, 120, 40, 2, #2563eb');
  assert.match(svg, /viewBox="0 0 1200 120"/);
  assert.match(svg, /fill="#2563eb"/);
  assert.throws(() => buildSvgWave('1200, 120, 40, 2, red'), /hex color/);
  assert.throws(() => buildSvgWave('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});

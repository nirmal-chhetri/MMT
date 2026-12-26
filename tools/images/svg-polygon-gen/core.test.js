const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSvgPolygon, MAX_INPUT_BYTES } = require('./core.js');
test('generates valid SVG hexagon and 5-point star markup', () => {
  assert.match(buildSvgPolygon('6, 45', 'Regular polygon'), /<polygon points="/);
  assert.equal(buildSvgPolygon('5, 50, 20', 'Star').match(/,/g).length, 10);
  assert.throws(() => buildSvgPolygon('2, 45'), /between 3 and 24/);
  assert.throws(() => buildSvgPolygon('6'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});

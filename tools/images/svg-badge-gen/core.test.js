const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSvgBadge, MAX_INPUT_BYTES } = require('./core.js');
test('generates XML-escaped flat SVG badge markup', () => {
  const svg = buildSvgBadge('tests, 100% <pass>, #16a34a');
  assert.match(svg, /100% &lt;pass&gt;/);
  assert.match(svg, /fill="#16a34a"/);
  assert.throws(() => buildSvgBadge('only-label'), /label, message/);
  assert.throws(() => buildSvgBadge('a, ' + 'b'.repeat(MAX_INPUT_BYTES)), /512 byte limit/);
});

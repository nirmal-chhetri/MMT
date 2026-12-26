const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('encodes safe SVG to CSS url(), raw, and Base64 Data URIs, decodes back, and blocks scripts', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#2557DB"/></svg>';
  const raw = run(svg, 'Raw Data URI');
  assert.ok(raw.startsWith('data:image/svg+xml,%3Csvg'));
  assert.ok(run(svg, 'CSS url() (URL-encoded)').includes('background-image: url("data:image/svg+xml,'));
  const b64 = run(svg, 'Base64 Data URI');
  assert.equal(run(b64, 'Decode Data URI'), svg);
  assert.throws(() => run('<svg onload="alert(1)"></svg>'), /SVG Sanitizer/);
  assert.throws(() => run('<svg><script>x</script></svg>'), /SVG Sanitizer/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates FAQPage JSON-LD from Q/A pairs and escapes script tags safely', () => {
  const raw = run('Q: Safe?\nA: Yes </script>!', 'Raw JSON-LD only');
  assert.ok(!raw.includes('</script>'));
  const obj = JSON.parse(raw);
  assert.equal(obj['@type'], 'FAQPage');
  assert.equal(obj.mainEntity.length, 1);
  assert.throws(() => run('no pairs'), /Q:.*A:/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

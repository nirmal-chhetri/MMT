const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates schema.org Article JSON-LD and escapes closing script tags safely', () => {
  const out = run('headline: Test </script><script>x\nauthor: Ada\nurl: https://example.invalid/a');
  assert.ok(out.includes('"@type": "Article"'));
  assert.ok(!out.includes('</script><script>'));
  assert.ok(out.includes('\\u003c/script>'));
  assert.throws(() => run('author: Only'), /headline:/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('infers Java 17 records with boxed List generics and @JsonProperty', () => {
  const j = run('{"id":1,"nums":[1,2]}', 'Java records with @JsonProperty');
  assert.ok(j.includes('public record Root('));
  assert.ok(j.includes('@JsonProperty("nums") List<Long> nums'));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

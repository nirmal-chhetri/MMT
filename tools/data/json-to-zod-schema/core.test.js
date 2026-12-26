const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates Zod validation schemas with email/url refinements safely', () => {
  const z = run('{"id":1,"email":"a@example.invalid","ok":true}', 'Zod schema (strict)');
  assert.ok(z.includes('z.number().int()'));
  assert.ok(z.includes('z.string().email()'));
  assert.ok(z.includes('.strict()'));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

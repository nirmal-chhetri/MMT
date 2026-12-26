const test = require('node:test');
const assert = require('node:assert/strict');
const { validateEnv, MAX_INPUT_BYTES } = require('./core.js');
test('parses valid .env and detects duplicates, unclosed quotes, and invalid keys', () => {
  const ok = validateEnv('PORT=3000\nAPP="demo"\n# comment\nexport HOST=localhost');
  assert.equal(ok.valid, true);
  assert.equal(ok.entries.PORT, '3000');
  assert.equal(ok.entries.HOST, 'localhost');
  const bad = validateEnv('1BAD=x\nA="unclosed\nPORT=1\nPORT=2\nAPI_KEY=real_val_99');
  assert.equal(bad.valid, false);
  assert.equal(bad.errors.length, 2);
  assert.ok(bad.warnings.some(w => /Duplicate key "PORT"/.test(w)));
  assert.ok(bad.warnings.some(w => /populated secret/.test(w)));
  assert.ok(!bad.warnings.join('\n').includes('real_val_99'));
});
test('blocks prototype pollution keys and oversized input', () => {
  const r = validateEnv('__proto__=polluted');
  assert.equal(r.valid, false);
  assert.throws(() => validateEnv('A=' + 'x'.repeat(MAX_INPUT_BYTES)), /200,000 byte limit/);
});

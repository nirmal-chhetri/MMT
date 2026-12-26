const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPermissionsPolicy, MAX_INPUT_BYTES } = require('./core.js');
test('generates strict Permissions-Policy headers and allows explicit (self) overrides', () => {
  const locked = buildPermissionsPolicy('', 'Strict Lockdown');
  assert.match(locked, /camera=\(\)/);
  assert.match(locked, /geolocation=\(\)/);
  assert.match(buildPermissionsPolicy('fullscreen, camera', 'Strict Lockdown'), /camera=\(self\)/);
});
test('rejects unknown features and oversized input', () => {
  assert.throws(() => buildPermissionsPolicy('telepathy'), /Unknown feature/);
  assert.throws(() => buildPermissionsPolicy('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});

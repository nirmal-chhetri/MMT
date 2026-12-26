const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSshKeygen, MAX_INPUT_BYTES } = require('./core.js');
test('generates hardened shell-quoted ssh-keygen commands', () => {
  const cmd = buildSshKeygen('comment=dev@host\nfile=~/.ssh/id_ed25519', 'Ed25519 (recommended)');
  assert.match(cmd, /-t ed25519 -a 100/);
  assert.match(buildSshKeygen('', 'RSA-4096 (legacy)'), /-t rsa -b 4096/);
  assert.throws(() => buildSshKeygen('comment=' + 'a'.repeat(MAX_INPUT_BYTES)), /512 byte limit/);
});

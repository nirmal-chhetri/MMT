const test = require('node:test');
const assert = require('node:assert/strict');
const { dockerRunToCompose, MAX_INPUT_BYTES } = require('./core.js');
test('converts docker run flags into clean compose.yaml', () => {
  const y = dockerRunToCompose('docker run -d --name api -p 3000:3000 -e PORT=3000 --restart always node:24 node server.js');
  assert.match(y, /^services:\n  api:\n    image: node:24/);
  assert.match(y, /- "3000:3000"/);
  assert.match(y, /- "PORT=3000"/);
  assert.match(y, /command: \["node", "server\.js"\]/);
});
test('rejects invalid commands and oversized input', () => {
  assert.throws(() => dockerRunToCompose('podman ps'), /start with "docker run"/);
  assert.throws(() => dockerRunToCompose('docker run -d'), /No Docker image/);
  assert.throws(() => dockerRunToCompose('docker run ' + 'a'.repeat(MAX_INPUT_BYTES)), /16,384 byte limit/);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { lintDockerfile, MAX_INPUT_BYTES } = require('./core.js');
test('flags :latest, ADD, missing non-root USER, and secret ENV while passing hardened Dockerfiles', () => {
  const bad = lintDockerfile('FROM node:latest\nADD . .\nENV API_KEY=123');
  assert.equal(bad.ok, false);
  assert.ok(bad.findings.length >= 4);
  const ok = lintDockerfile('FROM node:24-alpine\nWORKDIR /app\nCOPY . .\nUSER node\nCMD ["node","index.js"]');
  assert.equal(ok.findings.length, 0);
  assert.throws(() => lintDockerfile('a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});

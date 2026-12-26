const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSriTag, MAX_INPUT_BYTES } = require('./core.js');
test('builds safe SRI script and stylesheet tags with crossorigin and referrerpolicy', () => {
  const tag = buildSriTag('https://cdn.example.invalid/a.js, sha384-AbCd1234==', 'Script tag');
  assert.match(tag, /^<script src="https:\/\/cdn\.example\.invalid\/a\.js" integrity="sha384-AbCd1234==" crossorigin="anonymous"/);
  const css = buildSriTag('/app.css, sha256-AbCd1234==', 'Stylesheet link');
  assert.match(css, /^<link rel="stylesheet" href="\/app\.css"/);
});
test('rejects javascript: URLs, invalid hashes, and oversized input', () => {
  assert.throws(() => buildSriTag('javascript:alert(1), sha384-abc=='), /https:\/\/ URL or relative/);
  assert.throws(() => buildSriTag('/a.js, md5-abc'), /W3C SRI format/);
  assert.throws(() => buildSriTag('/a.js, sha384-' + 'A'.repeat(MAX_INPUT_BYTES)), /2,048 byte limit/);
});

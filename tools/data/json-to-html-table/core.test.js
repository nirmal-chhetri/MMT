const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts JSON array to HTML-escaped table and blocks prototype keys', () => {
  const html = run('[{"name":"<b>Ada</b>","id":1}]');
  assert.ok(html.includes('<td>&lt;b&gt;Ada&lt;/b&gt;</td>'));
  assert.throws(() => run('[{"__proto__":{"x":1}}]'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

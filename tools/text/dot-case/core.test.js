const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts identifiers and phrases into dot.case', () => {
  assert.equal(run('HTTPResponseCode\nuser_id'), 'http.response.code\nuser.id');
  assert.equal(run('App\nConfig Key', 'dot.case (single line)'), 'app.config.key');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

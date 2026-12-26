const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('builds strict CSP header and audits unsafe tokens cleanly', () => {
  const built = run("default-src: 'none'\nscript-src: 'self'");
  assert.equal(built, "default-src 'none'; script-src 'self'");
  const audit = run("default-src *; script-src 'unsafe-inline' 'unsafe-eval'", 'Audit existing CSP');
  assert.match(audit, /unsafe-inline/);
  assert.match(audit, /unsafe-eval/);
  assert.match(audit, /Wildcard/);
  assert.match(run('', 'Strict offline preset'), /connect-src 'none'/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

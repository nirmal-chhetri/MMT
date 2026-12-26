const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('redacts, masks, or strips email addresses cleanly', () => {
  assert.equal(run('Mail ada@example.invalid now.'), 'Mail [email] now.');
  assert.equal(run('Mail ada@example.invalid now.', 'Mask local part (***@domain)'), 'Mail ***@example.invalid now.');
  assert.equal(run('Mail ada@example.invalid now.', 'Remove emails completely'), 'Mail now.');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('minifies XML while preserving CDATA blocks cleanly', () => {
  const min = run('<a>\n  <!-- c -->\n  <b><![CDATA[  keep  ]]></b>\n</a>');
  assert.equal(min, '<a><b><![CDATA[  keep  ]]></b></a>');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

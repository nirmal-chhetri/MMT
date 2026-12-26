const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts CSV into well-formed XML escaping special characters and unsafe tag names', () => {
  const xml = run('1st,note\nA,"x & <y>"');
  assert.ok(xml.includes('<col_1>A</col_1>'));
  assert.ok(xml.includes('<note>x &amp; &lt;y&gt;</note>'));
  assert.ok(run('a,b\n1,2', 'Attribute nodes (<row col="..."/>)').includes('<row a="1" b="2" />'));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

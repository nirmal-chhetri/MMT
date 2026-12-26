const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('parses XML elements, attributes, CDATA, and entities cleanly without DOMParser', () => {
  const j = JSON.parse(run('<root v="1"><item>A &amp; B</item><item><![CDATA[<C>]]></item></root>'));
  assert.deepEqual(j, { root: { '@attributes': { v: '1' }, item: ['A & B', '<C>'] } });
  assert.throws(() => run('<!DOCTYPE x><root/>'), /disabled for security/);
  assert.throws(() => run('<__proto__>bad</__proto__>'), /Unsafe XML/);
  assert.throws(() => run('<a><b></a>'), /Mismatched closing tag/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

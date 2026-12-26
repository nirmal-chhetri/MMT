const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('serializes JSON to query strings and parses query strings back safely', () => {
  assert.equal(run('{"q":"a b","n":2,"m":{"x":1}}'), 'q=a+b&n=2&m.x=1');
  assert.equal(run('{"m":{"x":1}}', 'JSON to query string (bracket keys)'), 'm%5Bx%5D=1');
  assert.deepEqual(JSON.parse(run('?a=1&a=2&b=hi', 'Query string to JSON')), { a: ['1', '2'], b: 'hi' });
  assert.throws(() => run('__proto__=bad', 'Query string to JSON'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

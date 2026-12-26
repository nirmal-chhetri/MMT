const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates escaped SQL INSERTs from JSON and blocks prototype pollution', () => {
  const sql = run(JSON.stringify([{ id: 1, name: "O'Reilly", ok: true }]));
  assert.ok(sql.includes('INSERT INTO "records" ("id", "name", "ok") VALUES (1,'));
  assert.ok(sql.includes("'O''Reilly', TRUE);"));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

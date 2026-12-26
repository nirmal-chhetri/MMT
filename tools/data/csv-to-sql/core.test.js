const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates escaped SQL INSERT and CREATE TABLE statements from CSV', () => {
  const sql = run("id,name\n1,O'Reilly\n2,");
  assert.ok(sql.includes("INSERT INTO \"records\" (\"id\", \"name\") VALUES (1, 'O''Reilly');"));
  assert.ok(sql.includes('VALUES (2, NULL);'));
  assert.ok(run('id,name\n1,Ada', 'CREATE TABLE + INSERT').includes('CREATE TABLE "records"'));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

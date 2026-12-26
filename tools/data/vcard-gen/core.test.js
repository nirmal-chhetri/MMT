const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates escaped vCard 4.0 and 3.0 contact blocks', () => {
  const vcf = run('name: Ada Lovelace\norg: Labs, Inc.\nemail: ada@example.invalid');
  assert.ok(vcf.includes('VERSION:4.0'));
  assert.ok(vcf.includes('N:Lovelace;Ada;;;'));
  assert.ok(vcf.includes('ORG:Labs\\, Inc.'));
  assert.ok(run('name: Ada\nphone: +1-555-0100', 'vCard 3.0 (widest compatibility)').includes('VERSION:3.0'));
  assert.throws(() => run('org: Only Org'), /name: Full Name/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

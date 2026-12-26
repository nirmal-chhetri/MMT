const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates deterministic RFC 5545 .ics VEVENT blocks with UTC timestamps', () => {
  const ics = run('summary: Demo, Sync\nstart: 2026-12-24T15:00:00Z\nend: 2026-12-24T16:30:00Z');
  assert.ok(ics.includes('DTSTART:20261224T150000Z'));
  assert.ok(ics.includes('DTEND:20261224T163000Z'));
  assert.ok(ics.includes('SUMMARY:Demo\\, Sync'));
  assert.throws(() => run('summary: No Date'), /summary.*start/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

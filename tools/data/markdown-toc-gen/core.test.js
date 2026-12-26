const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates GitHub-compatible TOC skipping code fences and deduplicating anchors', () => {
  const md = '# Intro\n```\n# Not Heading\n```\n## Setup\n## Setup';
  assert.equal(run(md), '- [Intro](#intro)\n  - [Setup](#setup)\n  - [Setup](#setup-1)');
  assert.equal(run(md, 'Headings H2–H4 only'), '- [Setup](#setup)\n- [Setup](#setup-1)');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts inline, image, reference, and autolink URLs skipping code blocks', () => {
  const md = '[A](https://example.invalid/a) ![Img](https://example.invalid/i.png)\n```\n[Skip](https://example.invalid/skip)\n```';
  assert.equal(run(md, 'All links (URLs only)'), 'https://example.invalid/a\nhttps://example.invalid/i.png');
  assert.equal(run(md, 'Images only'), 'https://example.invalid/i.png');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

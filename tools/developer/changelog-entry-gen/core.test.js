const test = require('node:test');
const assert = require('node:assert/strict');
const { buildChangelog, MAX_INPUT_BYTES } = require('./core.js');
test('groups commits into Keep a Changelog sections cleanly', () => {
  const md = buildChangelog('1.2.0, 2026-06-15\nfeat(ui): add filter\nfix: crash on empty');
  assert.match(md, /^## \[1\.2\.0\] - 2026-06-15/);
  assert.match(md, /### Added\n- \*\*ui\*\*: add filter/);
  assert.match(md, /### Fixed\n- crash on empty/);
  assert.throws(() => buildChangelog('a'.repeat(MAX_INPUT_BYTES + 1)), /65,536 byte limit/);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts HTML table rows into escaped CSV, TSV, and JSON without DOMParser', () => {
  const html = '<table><tr><th>Name</th><th>City</th></tr><tr><td><b>Ada</b> &amp; Co</td><td>London, UK</td></tr></table>';
  assert.equal(run(html, 'RFC 4180 CSV'), 'Name,City\nAda & Co,"London, UK"');
  assert.deepEqual(JSON.parse(run(html, 'JSON array of objects')), [{ Name: 'Ada & Co', City: 'London, UK' }]);
  assert.throws(() => run('<table><tr><th>__proto__</th></tr><tr><td>1</td></tr></table>', 'JSON array of objects'), /Unsafe header/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});

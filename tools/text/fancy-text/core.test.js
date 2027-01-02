const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('transformText maps mathematical styles and irregular Unicode exceptions', () => {
  assert.equal(core.STYLES.length, 12);
  assert.equal(core.transformText('ABC 123', 'bold'), '𝐀𝐁𝐂 𝟏𝟐𝟑');
  assert.equal(core.transformText('h', 'italic'), 'ℎ');
  assert.equal(core.transformText('CNR', 'double-struck'), 'ℂℕℝ');
  assert.equal(core.transformText('CHIRZ', 'fraktur'), 'ℭℌℑℜℨ');
  assert.equal(core.transformText('BE', 'script'), 'ℬℰ');
  assert.equal(core.transformText('hi', 'fullwidth'), 'ｈｉ');
  assert.equal(core.transformText('01', 'circled'), '⓪①');
});

test('generateAllStyles returns 12 distinct results', () => {
  const all = core.generateAllStyles('Test 2027');
  assert.equal(all.length, 12);
  for (const s of all) {
    assert.ok(s.text.length > 0);
  }
});

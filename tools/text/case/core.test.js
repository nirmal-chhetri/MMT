const test = require('node:test');
const assert = require('node:assert/strict');
const { changeCase, maxInputBytes, panelConfig } = require('./core.js');

test('case: handles uppercase, lowercase, accents, and apostrophes', () => {
  assert.equal(changeCase("L'ÉTÉ d'ana", 'Title case'), "L'été D'ana");
  assert.equal(changeCase('Straße', 'Uppercase'), 'STRASSE');
  assert.equal(changeCase('HELLO', 'Lowercase'), 'hello');
  assert.equal(panelConfig.run(panelConfig.sample, 'Title case'), 'A Handful Of Everyday Tools');
});

test('case: handles empty string and rejects oversized or invalid input', () => {
  assert.equal(changeCase('', 'Uppercase'), '');
  assert.throws(() => changeCase('a'.repeat(maxInputBytes + 1), 'Lowercase'), /400,000 bytes/);
  assert.throws(() => changeCase(123, 'Uppercase'), /Enter text/);
});

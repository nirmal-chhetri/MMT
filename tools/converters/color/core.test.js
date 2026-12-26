const test = require('node:test');
const assert = require('node:assert/strict');
const { convertColor, maxInputBytes, panelConfig } = require('./core.js');

test('color: converts short hex, full hex, and grayscale', () => {
  assert.deepEqual(convertColor('#0f0'), {
    HEX: '#00FF00',
    RGB: 'rgb(0, 255, 0)',
    HSL: 'hsl(120, 100%, 50%)'
  });
  assert.equal(convertColor('000000').HSL, 'hsl(0, 0%, 0%)');
  assert.equal(panelConfig.run('#315bea').HEX, '#315BEA');
});

test('color: rejects invalid hex and oversized input', () => {
  assert.throws(() => convertColor('xyz'), /3 or 6 hex digits/);
  assert.throws(() => convertColor('#12345'), /3 or 6 hex digits/);
  assert.throws(() => convertColor('#000000' + ' '.repeat(maxInputBytes)), /1,024 bytes/);
});

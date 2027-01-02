const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('KEY_ROWS covers primary ANSI keys with unique codes', () => {
  const codes = core.KEY_ROWS.flat().map(k => k.code);
  assert.ok(codes.includes('Space'));
  assert.ok(codes.includes('Enter'));
  assert.ok(codes.includes('KeyA'));
  assert.equal(new Set(codes).size, codes.length);
});

test('recordKeyEvent tracks active, tested, rollover, pressCount and <25ms chatter', () => {
  const s = core.createKeyState();
  core.recordKeyEvent(s, 'KeyA', true, 100);
  core.recordKeyEvent(s, 'KeyS', true, 110);
  core.recordKeyEvent(s, 'KeyD', true, 120);
  assert.equal(s.active.size, 3);
  assert.equal(s.tested.size, 3);
  assert.equal(s.maxRollover, 3);
  assert.equal(s.pressCount, 3);
  assert.equal(s.chatterCount, 0);

  // Repeat keydown should not increment pressCount or chatter
  core.recordKeyEvent(s, 'KeyA', true, 150, true);
  assert.equal(s.pressCount, 3);
  assert.equal(s.chatterCount, 0);

  // Release and bounce back in 10ms => chatter detected
  core.recordKeyEvent(s, 'KeyA', false, 200);
  core.recordKeyEvent(s, 'KeyA', true, 210);
  assert.equal(s.chatterCount, 1);
  assert.equal(s.pressCount, 4);

  // Normal release and press after 60ms => no chatter
  core.recordKeyEvent(s, 'KeyS', false, 300);
  core.recordKeyEvent(s, 'KeyS', true, 360);
  assert.equal(s.chatterCount, 1);
  assert.equal(s.active.size, 3);
  assert.equal(s.maxRollover, 3);
});

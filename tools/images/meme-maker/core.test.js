const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('wrapCaptionLines wraps words cleanly and handles empty input', () => {
  assert.deepEqual(core.wrapCaptionLines('   ', 20), []);
  assert.deepEqual(core.wrapCaptionLines('ONE TWO THREE FOUR', 10), ['ONE TWO', 'THREE FOUR']);
  assert.ok(core.wrapCaptionLines('SUPERCALIFRAGILISTIC', 8).every(l => l.length <= 8));
});

test('computeMemeLayout supports classic overlay and top caption bar styles', () => {
  const classic = core.computeMemeLayout(800, 600, {
    style: 'classic',
    topText: 'hello world',
    bottomText: 'bottom text',
    uppercase: true,
    fontScale: 1
  });
  assert.equal(classic.canvasW, 800);
  assert.equal(classic.canvasH, 600);
  assert.equal(classic.barHeight, 0);
  assert.deepEqual(classic.topLines, ['HELLO WORLD']);
  assert.deepEqual(classic.bottomLines, ['BOTTOM TEXT']);

  const bar = core.computeMemeLayout(800, 600, {
    style: 'bar',
    topText: 'top caption bar',
    bottomText: '',
    uppercase: false
  });
  assert.ok(bar.barHeight > 0);
  assert.equal(bar.canvasH, 600 + bar.barHeight);
  assert.equal(bar.imageY, bar.barHeight);
  assert.deepEqual(bar.topLines, ['top caption bar']);
  assert.throws(() => core.computeMemeLayout(0, 600), /positive/);
});

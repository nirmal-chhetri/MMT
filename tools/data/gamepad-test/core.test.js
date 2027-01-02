const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('BUTTON_LABELS lists 17 standard gamepad buttons', () => {
  assert.equal(core.BUTTON_LABELS.length, 17);
  assert.equal(core.BUTTON_LABELS[0], 'A');
  assert.equal(core.BUTTON_LABELS[16], 'Home');
});

test('summarizeGamepad reports pressed buttons, triggers and stick drift', () => {
  const empty = core.summarizeGamepad(null);
  assert.equal(empty.connected, false);
  assert.equal(empty.activeCount, 0);

  const gp = {
    id: 'Demo Pad',
    axes: [0.15, 0.0, 0.9, 0.0],
    buttons: [
      { pressed: true, value: 1 },
      { pressed: false, value: 0 },
      { pressed: false, value: 0 },
      { pressed: false, value: 0 },
      { pressed: false, value: 0 },
      { pressed: false, value: 0 },
      { pressed: false, value: 0.75 },
      { pressed: false, value: 0 }
    ]
  };
  const s = core.summarizeGamepad(gp, 0.08);
  assert.equal(s.connected, true);
  assert.equal(s.leftStick.driftDetected, true);
  assert.equal(s.rightStick.driftDetected, false);
  assert.deepEqual(s.pressedButtons, ['A', 'LT']);
  assert.equal(s.triggers.lt, 0.75);
});

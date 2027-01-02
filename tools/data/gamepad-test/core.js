(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['gamepad-test'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const BUTTON_LABELS = [
    'A', 'B', 'X', 'Y',
    'LB', 'RB', 'LT', 'RT',
    'Back', 'Start', 'L3', 'R3',
    'Up', 'Down', 'Left', 'Right',
    'Home'
  ];

  function analyzeStick(x, y, deadzone) {
    const sx = Number.isFinite(x) ? x : 0;
    const sy = Number.isFinite(y) ? y : 0;
    const magnitude = Math.min(1, Math.round(Math.hypot(sx, sy) * 1000) / 1000);
    const driftDetected = magnitude > deadzone && magnitude < 0.35;
    return {
      x: Math.round(sx * 1000) / 1000,
      y: Math.round(sy * 1000) / 1000,
      magnitude,
      driftDetected
    };
  }

  function summarizeGamepad(gp, deadzone = 0.08) {
    const dz = Math.max(0, Math.min(0.4, Number.isFinite(deadzone) ? deadzone : 0.08));
    if (!gp) {
      return {
        connected: false,
        id: '',
        leftStick: { x: 0, y: 0, magnitude: 0, driftDetected: false },
        rightStick: { x: 0, y: 0, magnitude: 0, driftDetected: false },
        pressedButtons: [],
        activeCount: 0,
        triggers: { lt: 0, rt: 0 }
      };
    }
    const axes = Array.isArray(gp.axes) ? gp.axes : [];
    const buttons = Array.isArray(gp.buttons) ? gp.buttons : [];
    const leftStick = analyzeStick(axes[0], axes[1], dz);
    const rightStick = analyzeStick(axes[2], axes[3], dz);

    const pressedButtons = [];
    for (let i = 0; i < Math.min(buttons.length, BUTTON_LABELS.length); i++) {
      const b = buttons[i];
      if (b && (b.pressed || (typeof b.value === 'number' && b.value > 0.1))) {
        pressedButtons.push(BUTTON_LABELS[i]);
      }
    }
    const lt = buttons[6] && typeof buttons[6].value === 'number' ? Math.round(buttons[6].value * 100) / 100 : 0;
    const rt = buttons[7] && typeof buttons[7].value === 'number' ? Math.round(buttons[7].value * 100) / 100 : 0;

    return {
      connected: true,
      id: gp.id || 'Gamepad',
      leftStick,
      rightStick,
      pressedButtons,
      activeCount: pressedButtons.length,
      triggers: { lt, rt }
    };
  }

  return {
    BUTTON_LABELS,
    summarizeGamepad
  };
}));

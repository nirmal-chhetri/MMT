(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['keyboard-test'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const KEY_ROWS = [
    [
      { code: 'Escape', label: 'Esc' },
      { code: 'F1', label: 'F1' }, { code: 'F2', label: 'F2' }, { code: 'F3', label: 'F3' }, { code: 'F4', label: 'F4' },
      { code: 'F5', label: 'F5' }, { code: 'F6', label: 'F6' }, { code: 'F7', label: 'F7' }, { code: 'F8', label: 'F8' },
      { code: 'F9', label: 'F9' }, { code: 'F10', label: 'F10' }, { code: 'F11', label: 'F11' }, { code: 'F12', label: 'F12' }
    ],
    [
      { code: 'Backquote', label: '`' },
      { code: 'Digit1', label: '1' }, { code: 'Digit2', label: '2' }, { code: 'Digit3', label: '3' },
      { code: 'Digit4', label: '4' }, { code: 'Digit5', label: '5' }, { code: 'Digit6', label: '6' },
      { code: 'Digit7', label: '7' }, { code: 'Digit8', label: '8' }, { code: 'Digit9', label: '9' },
      { code: 'Digit0', label: '0' }, { code: 'Minus', label: '-' }, { code: 'Equal', label: '=' },
      { code: 'Backspace', label: 'Bksp', width: 2 }
    ],
    [
      { code: 'Tab', label: 'Tab', width: 1.5 },
      { code: 'KeyQ', label: 'Q' }, { code: 'KeyW', label: 'W' }, { code: 'KeyE', label: 'E' },
      { code: 'KeyR', label: 'R' }, { code: 'KeyT', label: 'T' }, { code: 'KeyY', label: 'Y' },
      { code: 'KeyU', label: 'U' }, { code: 'KeyI', label: 'I' }, { code: 'KeyO', label: 'O' },
      { code: 'KeyP', label: 'P' }, { code: 'BracketLeft', label: '[' }, { code: 'BracketRight', label: ']' },
      { code: 'Backslash', label: '\\', width: 1.5 }
    ],
    [
      { code: 'CapsLock', label: 'Caps', width: 1.75 },
      { code: 'KeyA', label: 'A' }, { code: 'KeyS', label: 'S' }, { code: 'KeyD', label: 'D' },
      { code: 'KeyF', label: 'F' }, { code: 'KeyG', label: 'G' }, { code: 'KeyH', label: 'H' },
      { code: 'KeyJ', label: 'J' }, { code: 'KeyK', label: 'K' }, { code: 'KeyL', label: 'L' },
      { code: 'Semicolon', label: ';' }, { code: 'Quote', label: "'" },
      { code: 'Enter', label: 'Enter', width: 2.25 }
    ],
    [
      { code: 'ShiftLeft', label: 'Shift', width: 2.25 },
      { code: 'KeyZ', label: 'Z' }, { code: 'KeyX', label: 'X' }, { code: 'KeyC', label: 'C' },
      { code: 'KeyV', label: 'V' }, { code: 'KeyB', label: 'B' }, { code: 'KeyN', label: 'N' },
      { code: 'KeyM', label: 'M' }, { code: 'Comma', label: ',' }, { code: 'Period', label: '.' },
      { code: 'Slash', label: '/' }, { code: 'ShiftRight', label: 'Shift', width: 2.75 }
    ],
    [
      { code: 'ControlLeft', label: 'Ctrl', width: 1.25 },
      { code: 'MetaLeft', label: 'Meta', width: 1.25 },
      { code: 'AltLeft', label: 'Alt', width: 1.25 },
      { code: 'Space', label: 'Space', width: 6.25 },
      { code: 'AltRight', label: 'Alt', width: 1.25 },
      { code: 'MetaRight', label: 'Meta', width: 1.25 },
      { code: 'ControlRight', label: 'Ctrl', width: 1.25 }
    ],
    [
      { code: 'ArrowLeft', label: '←' },
      { code: 'ArrowUp', label: '↑' },
      { code: 'ArrowDown', label: '↓' },
      { code: 'ArrowRight', label: '→' },
      { code: 'Insert', label: 'Ins' },
      { code: 'Delete', label: 'Del' },
      { code: 'Home', label: 'Home' },
      { code: 'End', label: 'End' },
      { code: 'PageUp', label: 'PgUp' },
      { code: 'PageDown', label: 'PgDn' }
    ]
  ];

  const CHATTER_THRESHOLD_MS = 25;

  function createKeyState() {
    return {
      active: new Set(),
      tested: new Set(),
      maxRollover: 0,
      pressCount: 0,
      chatterCount: 0,
      lastUpMs: {},
      lastCode: ''
    };
  }

  function recordKeyEvent(state, code, isDown, nowMs = 0, isRepeat = false) {
    if (!code || typeof code !== 'string') return state;
    const t = Number.isFinite(nowMs) ? nowMs : 0;
    if (isDown) {
      if (!isRepeat) {
        if (!state.active.has(code)) {
          const prevUp = state.lastUpMs[code];
          if (typeof prevUp === 'number' && t >= prevUp && (t - prevUp) < CHATTER_THRESHOLD_MS) {
            state.chatterCount++;
          }
          state.pressCount++;
        }
      }
      state.active.add(code);
      state.tested.add(code);
      if (state.active.size > state.maxRollover) {
        state.maxRollover = state.active.size;
      }
      state.lastCode = code;
    } else {
      state.active.delete(code);
      state.lastUpMs[code] = t;
    }
    return state;
  }

  return {
    KEY_ROWS,
    CHATTER_THRESHOLD_MS,
    createKeyState,
    recordKeyEvent
  };
}));

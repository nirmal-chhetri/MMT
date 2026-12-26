(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["lorem-json"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 1,024 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const NAMES = ['Ada Lovelace','Grace Hopper','Alan Turing','Katherine Johnson','Linus Vance','Maya Patel','Kenji Sato','Nora Lind'];
  const ROLES = ['engineer','designer','analyst','maintainer'];
  const ITEMS = ['Keyboard','Monitor','Dock','Cable','Webcam','Headset','Stand','Lamp'];
  const EVENTS = ['page_load','tool_open','export_ok','reset_done'];
  function run(input, mode = 'Users array') {
    assertInput(input);
    const n = Number(input.trim());
    if (!Number.isInteger(n) || n < 1 || n > 100) {
      throw new Error('Enter a whole number between 1 and 100.');
    }
    if (mode === 'Config object') {
      const obj = Object.create(null);
      for (let i = 1; i <= n; i++) obj['feature_' + i] = i % 2 === 1;
      return JSON.stringify({ env: 'local', seed: n, flags: obj }, null, 2);
    }
    const rows = [];
    for (let i = 0; i < n; i++) {
      if (mode === 'Products array') {
        rows.push({ sku: 'SKU-' + String(1001 + i), name: ITEMS[i % ITEMS.length] + ' #' + (i + 1), price: Number((19.5 + (i % 7) * 12.25).toFixed(2)), inStock: i % 3 !== 0 });
      } else if (mode === 'Events array') {
        rows.push({ id: i + 1, type: EVENTS[i % EVENTS.length], ok: i % 5 !== 4, durationMs: 12 + ((i * 17) % 90) });
      } else {
        const full = NAMES[i % NAMES.length];
        const handle = full.toLowerCase().replace(/\s+/g, '.') + (i + 1);
        rows.push({ id: i + 1, name: full, email: handle + '@example.invalid', role: ROLES[i % ROLES.length], active: i % 4 !== 3 });
      }
    }
    return JSON.stringify(rows, null, 2);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "3",
      modes: ["Users array","Products array","Events array","Config object"],
      code: true,
      placeholder: "Enter record count (1–100)…",
      limitText: 'Up to 1,024 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

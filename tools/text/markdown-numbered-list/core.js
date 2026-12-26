(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["markdown-numbered-list"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

function run(input, mode = 'Sequential (1. 2. 3.)') {
    assertInput(input);
    const items = input.replace(/\r\n?/g, '\n').split('\n').map(l => l.trim().replace(/^(?:[-*+]|\d+[.)])\s+/, '')).filter(Boolean);
    const pad = String(items.length).length;
    return items.map((l, i) => {
      const n = mode.startsWith('Lazy') ? '1' : mode.startsWith('Zero') ? String(i + 1).padStart(Math.max(2, pad), '0') : String(i + 1);
      return n + '. ' + l;
    }).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Clone repository\nRun build script\nVerify tests pass",
      modes: ["Sequential (1. 2. 3.)","Lazy Markdown (1. 1. 1.)","Zero-padded (01. 02.)"],
      code: true,
      placeholder: "Paste one step per line…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

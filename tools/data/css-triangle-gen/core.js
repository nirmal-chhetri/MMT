(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["css-triangle-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 16384;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 16,384 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

function run(input, mode = 'Up arrow (border trick)') {
    assertInput(input);
    const sz = Math.max(2, Math.min(500, Number(/size\s*:\s*(\d+)/i.exec(input)?.[1] || input.match(/\d+/)?.[0] || 12)));
    const col = /#[0-9a-f]{3,8}\b/i.exec(input)?.[0] || '#1e293b';
    if (mode.startsWith('Modern')) {
      return '.triangle {\n  width: ' + (sz * 2) + 'px;\n  height: ' + sz + 'px;\n  background: ' + col + ';\n  clip-path: polygon(50% 0%, 0% 100%, 100% 100%);\n}';
    }
    const t = sz + 'px solid transparent', s = sz + 'px solid ' + col;
    const dirs = {
      'Up arrow (border trick)': ['border-left: ' + t, 'border-right: ' + t, 'border-bottom: ' + s],
      'Down arrow (border trick)': ['border-left: ' + t, 'border-right: ' + t, 'border-top: ' + s],
      'Right arrow (border trick)': ['border-top: ' + t, 'border-bottom: ' + t, 'border-left: ' + s],
      'Left arrow (border trick)': ['border-top: ' + t, 'border-bottom: ' + t, 'border-right: ' + s]
    };
    return ['.triangle {', '  width: 0;', '  height: 0;', ...(dirs[mode] || dirs['Up arrow (border trick)']).map(l => '  ' + l + ';'), '}'].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "size: 12\ncolor: #1e293b",
      modes: ["Up arrow (border trick)","Down arrow (border trick)","Right arrow (border trick)","Left arrow (border trick)","Modern clip-path triangle"],
      code: true,
      placeholder: "Enter size (px) and color (#hex)…",
      limitText: 'Up to 16,384 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

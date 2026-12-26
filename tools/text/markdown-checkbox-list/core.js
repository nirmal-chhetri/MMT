(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["markdown-checkbox-list"] = factory();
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

function run(input, mode = 'Unchecked (- [ ] )') {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n').filter(l => l.trim());
    if (mode.startsWith('Toggle')) {
      return lines.map(l => {
        if (/^\s*[-*+]\s+\[[xX]\]\s+/.test(l)) return l.replace(/\[[xX]\]/, '[ ]');
        if (/^\s*[-*+]\s+\[ \]\s+/.test(l)) return l.replace(/\[ \]/, '[x]');
        return '- [ ] ' + l.trim();
      }).join('\n');
    }
    const pre = mode.startsWith('Checked') ? '- [x] ' : '- [ ] ';
    return lines.map(l => pre + l.trim().replace(/^(?:[-*+]\s+(?:\[[ xX]\]\s+)?|\d+\.\s+)/, '')).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Write unit tests\nCheck byte budget\nShip release",
      modes: ["Unchecked (- [ ] )","Checked (- [x] )","Toggle existing checkboxes"],
      code: true,
      placeholder: "Paste one task per line…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

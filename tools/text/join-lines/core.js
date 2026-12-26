(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["join-lines"] = factory();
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

function run(input, mode = 'Comma + space (, )') {
    assertInput(input);
    const items = input.replace(/\r\n?/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
    if (!items.length) return '';
    if (mode === 'Single-quoted CSV') return items.map(s => "'" + s.replace(/'/g, "''") + "'").join(', ');
    const sep = mode === 'Comma (,)' ? ',' : mode === 'Single space' ? ' ' : mode === 'Tab (\t)' ? '\t' : mode === 'No separator' ? '' : ', ';
    return items.join(sep);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "alpha\nbeta\ngamma\ndelta",
      modes: ["Comma + space (, )","Comma (,)","Single space","Single-quoted CSV","Tab (\\t)","No separator"],
      code: true,
      placeholder: "Paste one item per line to join…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

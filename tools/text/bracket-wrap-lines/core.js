(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["bracket-wrap-lines"] = factory();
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

const PAIRS = { 'Square [line]': ['[',']'], 'Parentheses (line)': ['(',')'], 'Curly {line}': ['{','}'], 'Angle <line>': ['<','>'], 'Backticks `line`': ['`','`'] };
  function run(input, mode = 'Square [line]') {
    assertInput(input);
    const [o, c] = PAIRS[mode] || ['[', ']'];
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    return assertOutput(input.replace(/\r\n?/g, '\n').split('\n').map(l => l.trim() ? o + l.trim() + c : '').join(eol));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "alpha\nbeta\ngamma",
      modes: ["Square [line]","Parentheses (line)","Curly {line}","Angle <line>","Backticks `line`"],
      code: true,
      placeholder: "Paste one item per line…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

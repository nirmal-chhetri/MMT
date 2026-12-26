(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["xml-minify"] = factory();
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

function run(input, mode = 'Minify (strip comments)') {
    assertInput(input);
    const cdatas = [];
    let s = input.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, m => { cdatas.push(m); return '\u0000CD' + (cdatas.length - 1) + '\u0000'; });
    if (!mode.includes('keep comments')) s = s.replace(/<!--[\s\S]*?-->/g, '');
    s = s.replace(/>\s+</g, '><').trim();
    s = s.replace(/\u0000CD(\d+)\u0000/g, (_, i) => cdatas[Number(i)]);
    if (mode.includes('byte savings')) {
      const b0 = enc.encode(input).length, b1 = enc.encode(s).length;
      return 'Before: ' + b0 + ' B · After: ' + b1 + ' B · Saved: ' + (b0 - b1) + ' B (' + (b0 ? (((b0 - b1) / b0) * 100).toFixed(1) : '0.0') + '%)\n\n' + s;
    }
    return assertOutput(s);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "<?xml version=\"1.0\"?>\n<!-- demo comment -->\n<catalog>\n  <tool id=\"1\">Fast</tool>\n</catalog>",
      modes: ["Minify (strip comments)","Minify (keep comments)","Minify + byte savings"],
      code: true,
      placeholder: "Paste XML to minify…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

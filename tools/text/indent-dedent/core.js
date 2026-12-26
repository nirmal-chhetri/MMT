(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["indent-dedent"] = factory();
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

function run(input, mode = 'Dedent (strip common indent)') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    let out;
    if (mode === 'Indent 2 spaces') out = lines.map(l => l ? '  ' + l : l);
    else if (mode === 'Indent 4 spaces') out = lines.map(l => l ? '    ' + l : l);
    else if (mode === 'Indent tab') out = lines.map(l => l ? '\t' + l : l);
    else if (mode === 'Outdent 2 spaces') out = lines.map(l => l.replace(/^(?: {1,2}|\t)/, ''));
    else {
      const indents = lines.filter(l => l.trim()).map(l => l.match(/^[ \t]*/)[0].length);
      const min = indents.length ? Math.min(...indents) : 0;
      out = lines.map(l => l.slice(Math.min(min, l.match(/^[ \t]*/)[0].length)));
    }
    return assertOutput(out.join(eol));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "    function demo() {\n      return true;\n    }",
      modes: ["Dedent (strip common indent)","Indent 2 spaces","Indent 4 spaces","Indent tab","Outdent 2 spaces"],
      code: true,
      placeholder: "Paste indented code or text here…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

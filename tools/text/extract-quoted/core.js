(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["extract-quoted"] = factory();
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

function run(input, mode = 'All quoted strings') {
    assertInput(input);
    const re = mode.startsWith('Double')
      ? /"((?:\\.|[^"\\\n])*)"/g
      : mode.startsWith('Single')
        ? /'((?:\\.|[^'\\\n])*)'/g
        : /"((?:\\.|[^"\\\n])*)"|'((?:\\.|[^'\\\n])*)'|“([^”\n]*)”|`([^`\n]*)`/g;
    const out = [];
    for (const m of input.matchAll(re)) {
      const val = m[1] ?? m[2] ?? m[3] ?? m[4] ?? '';
      out.push(val);
    }
    if (!out.length) return 'No quoted strings found.';
    if (mode === 'JSON array') return JSON.stringify(out, null, 2);
    return out.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "const msg = \"hello \\\"world\\\"\"; const alt = 'local first'; const smart = “offline”;",
      modes: ["All quoted strings","Double quotes (\"...\") only","Single quotes ('...') only","JSON array"],
      code: true,
      placeholder: "Paste code or prose with quoted strings…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

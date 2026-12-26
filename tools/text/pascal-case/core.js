(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pascal-case"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 250000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 250,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

function toPascal(s) {
    return s
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean)
      .map(w => w[0].toUpperCase() + w.slice(1).toLowerCase())
      .join('');
  }
  function run(input, mode = 'PascalCase (per line)') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const norm = input.replace(/\r\n?/g, '\n');
    if (mode === 'PascalCase (single identifier)') return toPascal(norm);
    return norm.split('\n').map(toPascal).join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "user_profile_card\nhttp-status-code\nparse json safely",
      modes: ["PascalCase (per line)","PascalCase (single identifier)"],
      code: true,
      placeholder: "Paste names or phrases to convert to PascalCase…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

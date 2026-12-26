(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["constant-case"] = factory();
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

function toConst(s) {
    return s
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean)
      .map(w => w.toUpperCase())
      .join('_');
  }
  function run(input, mode = 'CONSTANT_CASE (per line)') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    return input.replace(/\r\n?/g, '\n').split('\n').map(l => {
      if (mode === 'Env assignment (KEY=value)' && l.includes('=')) {
        const idx = l.indexOf('=');
        return toConst(l.slice(0, idx)) + '=' + l.slice(idx + 1).trim();
      }
      return toConst(l);
    }).join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "maxRetryCount\napi-base-url\ndefault timeout ms",
      modes: ["CONSTANT_CASE (per line)","Env assignment (KEY=value)"],
      code: true,
      placeholder: "Paste variable names or phrases…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

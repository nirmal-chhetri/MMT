(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["snake-case"] = factory();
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

function toSnake(s, strip) {
    let t = strip ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s;
    return t
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean)
      .map(w => w.toLowerCase())
      .join('_');
  }
  function run(input, mode = 'snake_case (per line)') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const strip = mode.includes('strip accents');
    return input.replace(/\r\n?/g, '\n').split('\n').map(l => toSnake(l, strip)).join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "createdAtTimestamp\nuser-account-id\nOrder Total USD",
      modes: ["snake_case (per line)","snake_case (strip accents)"],
      code: true,
      placeholder: "Paste identifiers or column names…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

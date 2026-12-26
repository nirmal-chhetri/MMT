(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["truncate-lines"] = factory();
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

function run(input, mode = 'Max 80 chars (with …)') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const limit = Number(mode.match(/\d+/)?.[0]) || 80;
    const ell = mode.includes('…');
    return input.replace(/\r\n?/g, '\n').split('\n').map(l => {
      const cps = Array.from(l);
      if (cps.length <= limit) return l;
      return ell ? cps.slice(0, Math.max(0, limit - 1)).join('') + '…' : cps.slice(0, limit).join('');
    }).join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "This is a long log message that needs to be truncated cleanly to fit inside a narrow terminal column.",
      modes: ["Max 80 chars (with …)","Max 40 chars (with …)","Max 120 chars (with …)","Max 80 chars (hard cut)"],
      code: true,
      placeholder: "Paste lines to truncate…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

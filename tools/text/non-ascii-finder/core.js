(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["non-ascii-finder"] = factory();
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

function run(input, mode = 'List locations (line:col + U+XXXX)') {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    const hits = [], counts = new Map();
    lines.forEach((l, li) => {
      const cps = Array.from(l);
      cps.forEach((ch, ci) => {
        const cp = ch.codePointAt(0);
        if (cp > 127) {
          const hex = 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');
          hits.push('L' + (li + 1) + ':' + (ci + 1) + '  ' + hex + '  ' + JSON.stringify(ch));
          counts.set(hex + ' ' + JSON.stringify(ch), (counts.get(hex + ' ' + JSON.stringify(ch)) || 0) + 1);
        }
      });
    });
    if (!hits.length) return 'Pure ASCII — 0 non-ASCII characters found.';
    if (mode.startsWith('Unique')) {
      return [...counts.entries()].map(([k, v]) => v + ' × ' + k).join('\n');
    }
    return assertOutput('Found ' + hits.length + ' non-ASCII character(s):\n' + hits.join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "const price = \"€19.99\";\nconst note = \"café — ok\";",
      modes: ["List locations (line:col + U+XXXX)","Unique non-ASCII summary"],
      code: true,
      placeholder: "Paste code or text to hunt hidden non-ASCII characters…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

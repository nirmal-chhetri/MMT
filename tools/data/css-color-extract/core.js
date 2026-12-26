(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["css-color-extract"] = factory();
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

const COL_RE = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})\b|(?:rgba?|hsla?|oklch|oklab)\([^)]+\)/gi;
  function run(input, mode = 'Unique colors (sorted)') {
    assertInput(input);
    const raw = (input.match(COL_RE) || []).map(c => c.toLowerCase());
    if (!raw.length) return 'No CSS colors found.';
    const counts = new Map();
    for (const c of raw) counts.set(c, (counts.get(c) || 0) + 1);
    if (mode.includes('frequency')) {
      return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c, n]) => String(n).padStart(4) + '  ' + c).join('\n');
    }
    return [...counts.keys()].sort().join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: ":root { --bg: #0f172a; --accent: #38bdf8; }\n.btn { color: rgb(255, 255, 255); border: 1px solid hsl(210 40% 50%); }",
      modes: ["Unique colors (sorted)","Colors with frequency counts"],
      code: true,
      placeholder: "Paste CSS stylesheet to extract all color tokens…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sample-random-lines"] = factory();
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

function randInt(max) {
    if (max <= 1) return 0;
    const g = typeof globalThis !== 'undefined' && globalThis.crypto;
    if (!g || typeof g.getRandomValues !== 'function') throw new Error('Web Crypto CSPRNG is required.');
    const limit = Math.floor(0x100000000 / max) * max;
    const buf = new Uint32Array(1);
    while (true) {
      g.getRandomValues(buf);
      if (buf[0] < limit) return buf[0] % max;
    }
  }
  function run(input, mode = 'Sample N unique lines (CSPRNG)') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n').trim();
    const sep = norm.indexOf('\n---\n');
    let k = mode.includes('1 random') ? 1 : mode.includes('5 unique') ? 5 : 3;
    let body = norm;
    if (sep !== -1 && mode.includes('N unique')) {
      k = Number(norm.slice(0, sep).trim());
      body = norm.slice(sep + 5);
    }
    if (!Number.isInteger(k) || k < 1) throw new Error('Sample size N must be a positive whole number.');
    const lines = body.split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return '';
    const arr = lines.slice();
    const n = Math.min(k, arr.length);
    for (let i = 0; i < n; i++) {
      const j = i + randInt(arr.length - i);
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr.slice(0, n).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "3\n---\nAlpha\nBravo\nCharlie\nDelta\nEcho\nFoxtrot",
      modes: ["Sample N unique lines (CSPRNG)","Pick 1 random line","Sample 5 unique lines"],
      code: true,
      placeholder: "Optional line 1: count N + \"---\", then one item per line…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

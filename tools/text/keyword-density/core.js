(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["keyword-density"] = factory();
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

const STOP = new Set('a an and are as at be but by for from has have he in is it its of on or that the their this to was were will with your you our we'.split(' '));
  function run(input, mode = 'Top keywords (exclude stop words)') {
    assertInput(input);
    const words = input.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
    if (!words.length) return 'No words found.';
    const counts = new Map();
    if (mode.includes('2-word')) {
      for (let i = 0; i < words.length - 1; i++) {
        if (STOP.has(words[i]) && STOP.has(words[i + 1])) continue;
        const p = words[i] + ' ' + words[i + 1];
        counts.set(p, (counts.get(p) || 0) + 1);
      }
    } else {
      const keepAll = mode.includes('Include all');
      for (const w of words) {
        if (!keepAll && (w.length < 2 || STOP.has(w))) continue;
        counts.set(w, (counts.get(w) || 0) + 1);
      }
    }
    const rows = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 30);
    if (!rows.length) return 'No keywords found.';
    const lines = ['Total words: ' + words.length, ''];
    for (const [k, c] of rows) {
      lines.push(k.padEnd(22) + String(c).padStart(4) + '  (' + ((c / words.length) * 100).toFixed(2) + '%)');
    }
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Offline microtools keep private data on your device. Fast offline tools run locally with zero network calls.",
      modes: ["Top keywords (exclude stop words)","Top 2-word phrases","Include all words"],
      code: true,
      placeholder: "Paste article or landing-page copy to audit keyword density…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

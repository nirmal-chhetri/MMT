(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["lorem-markdown"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 1,024 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

const TOPICS = ['Overview','Architecture','Offline Workflow','Verification','Performance','Accessibility'];
  function run(input, mode = 'Full Markdown article (N sections)') {
    assertInput(input);
    const n = Number(input.trim() || '2');
    if (!Number.isInteger(n) || n < 1 || n > 20) throw new Error('Enter a whole number between 1 and 20.');
    if (mode.startsWith('Compact')) {
      return ['# Synthetic Project', '', '> Deterministic placeholder documentation for local layout testing.', '', ...Array.from({ length: n }, (_, i) => '## ' + TOPICS[i % TOPICS.length] + ' ' + (i + 1) + '\n\n- Point one\n- Point two')].join('\n\n');
    }
    const out = ['# Synthetic Markdown Document', '', 'Generated locally with **zero network requests** and *clean structure*.'];
    for (let i = 0; i < n; i++) {
      out.push('', '## ' + (i + 1) + '. ' + TOPICS[i % TOPICS.length], '', 'Client-side workflows keep private drafts on the device and produce predictable output.', '', '- Fast cold start (`< 40 KiB` JS)', '- Deterministic build artifacts', '', '| Metric | Value |', '| --- | ---: |', '| Section | ' + (i + 1) + ' |', '| Status | Pass |');
    }
    return out.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "2",
      modes: ["Full Markdown article (N sections)","Compact README skeleton"],
      code: true,
      placeholder: "Enter section count (1–20)…",
      limitText: 'Up to 1,024 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sentence-splitter"] = factory();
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

const ABBR = new Set(['mr','mrs','ms','dr','prof','sr','jr','st','vs','etc','fig','no','e.g','i.e']);
  function splitSentences(text) {
    const clean = text.replace(/\r\n?/g, '\n').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const out = [];
    let cur = '';
    const tokens = clean.split(' ');
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      cur = cur ? cur + ' ' + tok : tok;
      if (/[.!?]["'”’)\]]*$/.test(tok)) {
        const stem = tok.replace(/["'”’)\]]+$/g, '').replace(/\.$/, '').toLowerCase();
        const next = tokens[i + 1] || '';
        const isAbbr = tok.endsWith('.') && (ABBR.has(stem) || /^[a-z]$/.test(stem));
        if (!isAbbr || /^[A-Z0-9"“‘([]/.test(next) && !ABBR.has(stem)) {
          out.push(cur.trim());
          cur = '';
        }
      }
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  function run(input, mode = 'One per line') {
    assertInput(input);
    const sents = splitSentences(input);
    if (!sents.length) return '';
    if (mode === 'Numbered sentences') return sents.map((s, i) => (i + 1) + '. ' + s).join('\n');
    if (mode === 'JSON array') return JSON.stringify(sents, null, 2);
    return sents.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Dr. Ada tested the tool. It ran offline! Did it leak bytes? Never.",
      modes: ["One per line","Numbered sentences","JSON array"],
      code: false,
      placeholder: "Paste prose or paragraphs to split into sentences…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

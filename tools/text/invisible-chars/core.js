(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["invisible-chars"] = factory();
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

const NAMES = {
    0x00A0: 'NBSP', 0x00AD: 'SHY', 0x034F: 'CGJ', 0x061C: 'ALM',
    0x200B: 'ZWSP', 0x200C: 'ZWNJ', 0x200D: 'ZWJ', 0x200E: 'LRM', 0x200F: 'RLM',
    0x202A: 'LRE', 0x202B: 'RLE', 0x202C: 'PDF', 0x202D: 'LRO', 0x202E: 'RLO',
    0x2060: 'WJ', 0x2066: 'LRI', 0x2067: 'RLI', 0x2068: 'FSI', 0x2069: 'PDI',
    0xFEFF: 'BOM'
  };
  const ZWBIDI = new Set([0x061C,0x200B,0x200C,0x200D,0x200E,0x200F,0x202A,0x202B,0x202C,0x202D,0x202E,0x2060,0x2066,0x2067,0x2068,0x2069,0xFEFF]);
  function isInv(cp) {
    return Boolean(NAMES[cp]) || (cp >= 0x00 && cp <= 0x1F && cp !== 0x09 && cp !== 0x0A && cp !== 0x0D) || cp === 0x7F;
  }
  function label(cp) {
    return '[' + (NAMES[cp] || 'CTRL') + ' U+' + cp.toString(16).toUpperCase().padStart(4, '0') + ']';
  }
  function run(input, mode = 'Inspect & visualize') {
    assertInput(input);
    const chars = Array.from(input);
    if (mode === 'Strip all invisible') {
      return chars.map(ch => {
        const cp = ch.codePointAt(0);
        if (cp === 0x00A0) return ' ';
        return isInv(cp) ? '' : ch;
      }).join('');
    }
    if (mode === 'Strip zero-width & bidi only') {
      return chars.filter(ch => !ZWBIDI.has(ch.codePointAt(0))).join('');
    }
    const counts = new Map();
    let vis = '';
    for (const ch of chars) {
      const cp = ch.codePointAt(0);
      if (isInv(cp)) {
        const tag = label(cp);
        counts.set(tag, (counts.get(tag) || 0) + 1);
        vis += tag;
      } else {
        vis += ch;
      }
    }
    if (!counts.size) return 'No invisible or bidi control characters detected.\n\n' + input;
    const total = [...counts.values()].reduce((a, b) => a + b, 0);
    const summary = [...counts.entries()].map(([k, v]) => '  ' + k + ' × ' + v).join('\n');
    return assertOutput('Found ' + total + ' hidden character(s):\n' + summary + '\n\nVisualized:\n' + vis);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Hello​world test﻿‮rtl",
      modes: ["Inspect & visualize","Strip all invisible","Strip zero-width & bidi only"],
      code: true,
      placeholder: "Paste text to inspect for hidden or bidi Unicode characters…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

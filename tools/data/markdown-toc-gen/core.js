(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["markdown-toc-gen"] = factory();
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

function slug(text) {
    return text.toLowerCase().trim()
      .replace(/[`*_~]/g, '')
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'section';
  }
  function run(input, mode = 'Bullet TOC (GitHub anchors)') {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    let inFence = false;
    const headings = [];
    for (const l of lines) {
      if (/^```|^~~~/.test(l.trim())) { inFence = !inFence; continue; }
      if (inFence) continue;
      const m = /^(#{1,6})\s+(.+?)(?:\s+#+)?\s*$/.exec(l);
      if (!m) continue;
      const level = m[1].length;
      if (mode.includes('H2–H4') && (level < 2 || level > 4)) continue;
      headings.push({ level, text: m[2].trim() });
    }
    if (!headings.length) return 'No Markdown headings found.';
    const minLvl = Math.min(...headings.map(h => h.level));
    const seen = new Map();
    const numbered = mode === 'Numbered TOC';
    return headings.map(h => {
      const base = slug(h.text);
      const count = seen.get(base) || 0;
      seen.set(base, count + 1);
      const anchor = count === 0 ? base : base + '-' + count;
      const indent = '  '.repeat(h.level - minLvl);
      return indent + (numbered ? '1. ' : '- ') + '[' + h.text + '](#' + anchor + ')';
    }).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "# Project Guide\n## Quick Start\n### Offline Setup\n## Quick Start\n## API Reference",
      modes: ["Bullet TOC (GitHub anchors)","Numbered TOC","Headings H2–H4 only"],
      code: true,
      placeholder: "Paste a Markdown document with # headings…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

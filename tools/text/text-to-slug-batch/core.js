(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["text-to-slug-batch"] = factory();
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

const MAP = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i' };
  function toSlug(line, sep) {
    return line.toLowerCase()
      .replace(/[ßæœøłđðþı]/g, c => MAP[c] || c)
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/['’]/g, '')
      .replace(sep === '_' ? /[^a-z0-9_]+/g : /[^a-z0-9-]+/g, sep)
      .replace(sep === '_' ? /_+/g : /-+/g, sep)
      .replace(sep === '_' ? /^_+|_+$/g : /^-+|-+$/g, '');
  }
  function run(input, mode = 'Kebab-case (unique)') {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
    const sep = mode.startsWith('Snake') ? '_' : '-';
    const dedupe = mode.includes('(unique)');
    const seen = new Map();
    return lines.map(l => {
      let s = toSlug(l, sep) || 'item';
      if (dedupe) {
        const n = seen.get(s) || 0;
        seen.set(s, n + 1);
        if (n > 0) s += sep + (n + 1);
      }
      return mode === 'Title -> slug table' ? l + ' -> ' + s : s;
    }).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Getting Started with MMT!\nCafé & Résumé Guide\nGetting Started with MMT!",
      modes: ["Kebab-case (unique)","Kebab-case (keep duplicates)","Snake_case (unique)","Title -> slug table"],
      code: true,
      placeholder: "Paste one title or filename per line…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['slug'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const encoder = new TextEncoder();

  const TRANSLITERATIONS = {
    'ß': 'ss', 'æ': 'ae', 'œ': 'oe', 'ø': 'o', 'ð': 'd',
    'đ': 'd', 'ł': 'l', 'þ': 'th', 'ı': 'i'
  };

  function assertInputSize(text) {
    if (typeof text !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(text).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 200,000 byte limit.');
    }
  }

  function slugifyLine(text, separator, maxLength) {
    let normalized = text
      .toLowerCase()
      .replace(/[ßæœøðđłþı]/g, ch => TRANSLITERATIONS[ch] || ch)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/['’]/g, '');

    const sepRegex = separator === '_' ? /[^a-z0-9_]+/g : /[^a-z0-9-]+/g;
    const collapseRegex = separator === '_' ? /_+/g : /-+/g;
    const trimRegex = separator === '_' ? /^_+|_+$/g : /^-+|-+$/g;

    normalized = normalized
      .replace(sepRegex, separator)
      .replace(collapseRegex, separator)
      .replace(trimRegex, '');

    if (maxLength && normalized.length > maxLength) {
      const cut = normalized.slice(0, maxLength);
      const lastSep = cut.lastIndexOf(separator);
      normalized = (lastSep > Math.floor(maxLength * 0.4) ? cut.slice(0, lastSep) : cut)
        .replace(trimRegex, '');
    }
    return normalized;
  }

  function generateSlug(input, mode = 'Hyphen (-)') {
    assertInputSize(input);
    if (mode === 'Line by line') {
      return input
        .split(/\r?\n/)
        .map(line => slugifyLine(line, '-', 0))
        .filter(Boolean)
        .join('\n');
    }
    if (mode === 'Underscore (_)') {
      return slugifyLine(input, '_', 0);
    }
    if (mode === 'Hyphen (max 60 chars)') {
      return slugifyLine(input, '-', 60);
    }
    return slugifyLine(input, '-', 0);
  }

  return {
    MAX_INPUT_BYTES,
    slugifyLine,
    generateSlug,
    panelConfig: {
      sample: "L'été d'Ana — 100% Pure & Fast Tools!",
      modes: ['Hyphen (-)', 'Underscore (_)', 'Hyphen (max 60 chars)', 'Line by line'],
      placeholder: 'Type or paste a title or phrase…',
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: generateSlug
    }
  };
}));

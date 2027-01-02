(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['fancy-text'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const STYLES = [
    { id: 'bold', label: 'Bold' },
    { id: 'italic', label: 'Italic' },
    { id: 'bold-italic', label: 'Bold Italic' },
    { id: 'script', label: 'Script' },
    { id: 'fraktur', label: 'Fraktur' },
    { id: 'double-struck', label: 'Double-Struck' },
    { id: 'monospace', label: 'Monospace' },
    { id: 'small-caps', label: 'Small Caps' },
    { id: 'circled', label: 'Circled (Bubble)' },
    { id: 'squared', label: 'Squared' },
    { id: 'fullwidth', label: 'Fullwidth' },
    { id: 'strikethrough', label: 'Strikethrough' }
  ];

  const EXCEPTIONS = {
    italic: { h: 'ℎ' },
    script: {
      B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ',
      e: 'ℯ', g: 'ℊ', o: 'ℴ'
    },
    fraktur: { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' },
    'double-struck': { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' }
  };

  const SMALL_CAPS = {
    a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ',
    j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
    s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ'
  };

  const OFFSETS = {
    bold: [0x1d400, 0x1d41a, 0x1d7ce],
    italic: [0x1d434, 0x1d44e, null],
    'bold-italic': [0x1d468, 0x1d482, null],
    script: [0x1d49c, 0x1d4b6, null],
    fraktur: [0x1d504, 0x1d51e, null],
    'double-struck': [0x1d538, 0x1d552, 0x1d7d8],
    monospace: [0x1d670, 0x1d68a, 0x1d7f6]
  };

  function transformChar(ch, styleId) {
    const code = ch.charCodeAt(0);
    if (styleId === 'strikethrough') {
      return /\s/.test(ch) ? ch : ch + '\u0336';
    }
    if (styleId === 'small-caps') {
      const lower = ch.toLowerCase();
      return SMALL_CAPS[lower] || ch;
    }
    if (styleId === 'fullwidth') {
      if (ch === ' ') return '\u3000';
      if (code >= 0x21 && code <= 0x7e) return String.fromCodePoint(code + 0xfee0);
      return ch;
    }
    if (styleId === 'circled') {
      if (code >= 65 && code <= 90) return String.fromCodePoint(0x24b6 + (code - 65));
      if (code >= 97 && code <= 122) return String.fromCodePoint(0x24d0 + (code - 97));
      if (ch === '0') return '⓪';
      if (code >= 49 && code <= 57) return String.fromCodePoint(0x2460 + (code - 49));
      return ch;
    }
    if (styleId === 'squared') {
      const up = ch.toUpperCase();
      const uc = up.charCodeAt(0);
      if (uc >= 65 && uc <= 90) return String.fromCodePoint(0x1f130 + (uc - 65));
      return ch;
    }

    const exc = EXCEPTIONS[styleId];
    if (exc && exc[ch]) return exc[ch];
    const off = OFFSETS[styleId];
    if (!off) return ch;
    if (code >= 65 && code <= 90) return String.fromCodePoint(off[0] + (code - 65));
    if (code >= 97 && code <= 122) return String.fromCodePoint(off[1] + (code - 97));
    if (off[2] !== null && code >= 48 && code <= 57) return String.fromCodePoint(off[2] + (code - 48));
    return ch;
  }

  function transformText(input, styleId) {
    const src = typeof input === 'string' ? input : '';
    let out = '';
    for (const ch of src) {
      out += transformChar(ch, styleId);
    }
    return out;
  }

  function generateAllStyles(input) {
    return STYLES.map(s => ({
      id: s.id,
      label: s.label,
      text: transformText(input, s.id)
    }));
  }

  return {
    STYLES,
    transformText,
    generateAllStyles
  };
}));

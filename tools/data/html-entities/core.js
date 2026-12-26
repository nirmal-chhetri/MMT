(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['html-entities'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const encoder = new TextEncoder();

  const NAMED_TO_CHAR = Object.assign(Object.create(null), {
    amp: '&', AMP: '&', lt: '<', LT: '<', gt: '>', GT: '>', quot: '"', QUOT: '"', apos: "'",
    nbsp: '\u00A0', iexcl: '¡', cent: '¢', pound: '£', curren: '¤',
    yen: '¥', brvbar: '¦', sect: '§', uml: '¨', copy: '©', COPY: '©', ordf: 'ª',
    laquo: '«', not: '¬', shy: '\u00AD', reg: '®', REG: '®', macr: '¯', deg: '°',
    plusmn: '±', sup2: '²', sup3: '³', acute: '´', micro: 'µ', para: '¶',
    middot: '·', cedil: '¸', sup1: '¹', ordm: 'º', raquo: '»', frac14: '¼',
    frac12: '½', frac34: '¾', iquest: '¿', times: '×', divide: '÷',
    ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', sbquo: '‚',
    ldquo: '“', rdquo: '”', bdquo: '„', dagger: '†', Dagger: '‡',
    bull: '•', hellip: '…', permil: '‰', lsaquo: '‹', rsaquo: '›',
    euro: '€', trade: '™', larr: '←', uarr: '↑', rarr: '→', darr: '↓',
    harr: '↔', crarr: '↵', le: '≤', ge: '≥', ne: '≠', equiv: '≡',
    infin: '∞', spades: '♠', clubs: '♣', hearts: '♥', diams: '♦'
  });

  const CHAR_TO_NAMED = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };

  function assertInputSize(text) {
    if (typeof text !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(text).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
  }

  function encodeHtmlEntities(text, encodeAllNonAscii = false) {
    assertInputSize(text);
    let out = '';
    for (const ch of text) {
      if (CHAR_TO_NAMED[ch]) {
        out += CHAR_TO_NAMED[ch];
      } else if (encodeAllNonAscii) {
        const cp = ch.codePointAt(0);
        out += cp > 127 ? `&#${cp};` : ch;
      } else {
        out += ch;
      }
    }
    return out;
  }

  function safeFromCodePoint(cp) {
    if (!Number.isInteger(cp) || cp <= 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) {
      return '\uFFFD';
    }
    return String.fromCodePoint(cp);
  }

  function decodeHtmlEntities(text) {
    assertInputSize(text);
    return text.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z][a-zA-Z0-9]*);/g, (full, body) => {
      if (body[0] === '#') {
        const isHex = body[1] === 'x' || body[1] === 'X';
        const numStr = isHex ? body.slice(2) : body.slice(1);
        const cp = parseInt(numStr, isHex ? 16 : 10);
        return safeFromCodePoint(cp);
      }
      return Object.prototype.hasOwnProperty.call(NAMED_TO_CHAR, body) ? NAMED_TO_CHAR[body] : full;
    });
  }

  function transformHtmlEntities(input, mode = 'Encode') {
    if (mode === 'Decode') return decodeHtmlEntities(input);
    if (mode === 'Encode all non-ASCII') return encodeHtmlEntities(input, true);
    return encodeHtmlEntities(input, false);
  }

  return {
    MAX_INPUT_BYTES,
    encodeHtmlEntities,
    decodeHtmlEntities,
    transformHtmlEntities,
    panelConfig: {
      sample: '<a href="/tools?a=1&b=2">"Tea & coffee" — €5 ©</a>',
      modes: ['Encode', 'Encode all non-ASCII', 'Decode'],
      placeholder: 'Type or paste HTML or text…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: transformHtmlEntities
    }
  };
}));

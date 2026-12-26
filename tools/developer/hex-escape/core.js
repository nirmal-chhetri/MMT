(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['hex-escape'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const MAX_OUTPUT_CHARS = 1500000;
  const encoder = new TextEncoder();

  const SIMPLE_ESC = {
    '\\': '\\\\',
    '"': '\\"',
    '\b': '\\b',
    '\f': '\\f',
    '\n': '\\n',
    '\r': '\\r',
    '\t': '\\t'
  };

  const SIMPLE_UNESC = {
    '\\': '\\',
    '"': '"',
    "'": "'",
    '/': '/',
    b: '\b',
    f: '\f',
    n: '\n',
    r: '\r',
    t: '\t',
    v: '\v',
    '0': '\0'
  };

  function assertInput(text) {
    if (typeof text !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(text).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 200,000 byte limit.');
    }
  }

  function escapeUtf16(input) {
    assertInput(input);
    let out = '';
    for (let i = 0; i < input.length; i++) {
      const ch = input[i];
      if (SIMPLE_ESC[ch]) {
        out += SIMPLE_ESC[ch];
      } else {
        const code = input.charCodeAt(i);
        if (code < 0x20 || code >= 0x7f) {
          out += '\\u' + code.toString(16).toUpperCase().padStart(4, '0');
        } else {
          out += ch;
        }
      }
      if (out.length > MAX_OUTPUT_CHARS) {
        throw new Error('Output exceeds the 1,500,000 character limit.');
      }
    }
    return out;
  }

  function escapeEs6(input) {
    assertInput(input);
    let out = '';
    for (const ch of input) {
      if (SIMPLE_ESC[ch]) {
        out += SIMPLE_ESC[ch];
      } else {
        const cp = ch.codePointAt(0);
        if (cp < 0x20 || cp === 0x7f) {
          out += '\\u' + cp.toString(16).toUpperCase().padStart(4, '0');
        } else if (cp > 0x7f) {
          out += '\\u{' + cp.toString(16).toUpperCase() + '}';
        } else {
          out += ch;
        }
      }
      if (out.length > MAX_OUTPUT_CHARS) {
        throw new Error('Output exceeds the 1,500,000 character limit.');
      }
    }
    return out;
  }

  function unescapeString(input) {
    assertInput(input);
    let out = '';
    for (let i = 0; i < input.length;) {
      if (input[i] !== '\\') {
        out += input[i++];
        continue;
      }
      if (i + 1 >= input.length) {
        throw new Error('Trailing backslash at end of string.');
      }
      const next = input[i + 1];
      if (Object.prototype.hasOwnProperty.call(SIMPLE_UNESC, next)) {
        out += SIMPLE_UNESC[next];
        i += 2;
        continue;
      }
      if (next === 'x') {
        const hex = input.slice(i + 2, i + 4);
        if (!/^[0-9a-fA-F]{2}$/.test(hex)) {
          throw new Error(`Invalid hex escape "\\x${hex}" at offset ${i}.`);
        }
        out += String.fromCharCode(parseInt(hex, 16));
        i += 4;
        continue;
      }
      if (next === 'u') {
        if (input[i + 2] === '{') {
          const end = input.indexOf('}', i + 3);
          if (end === -1) throw new Error(`Unterminated "\\u{...}" escape at offset ${i}.`);
          const hex = input.slice(i + 3, end);
          if (!/^[0-9a-fA-F]{1,6}$/.test(hex)) {
            throw new Error(`Invalid Unicode escape "\\u{${hex}}" at offset ${i}.`);
          }
          const cp = parseInt(hex, 16);
          if (cp > 0x10ffff) {
            throw new Error(`Unicode code point U+${hex.toUpperCase()} exceeds U+10FFFF.`);
          }
          out += String.fromCodePoint(cp);
          i = end + 1;
          continue;
        }
        const hex = input.slice(i + 2, i + 6);
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) {
          throw new Error(`Invalid Unicode escape "\\u${hex}" at offset ${i}.`);
        }
        out += String.fromCharCode(parseInt(hex, 16));
        i += 6;
        continue;
      }
      throw new Error(`Unsupported escape sequence "\\${next}" at offset ${i}.`);
    }
    return out;
  }

  function transformEscape(input, mode = 'Escape (JSON / \\uXXXX)') {
    if (mode === 'Unescape') return unescapeString(input);
    if (mode === 'Escape (ES6 \\u{X})') return escapeEs6(input);
    return escapeUtf16(input);
  }

  return {
    MAX_INPUT_BYTES,
    MAX_OUTPUT_CHARS,
    escapeUtf16,
    escapeEs6,
    unescapeString,
    transformEscape,
    panelConfig: {
      sample: 'Line 1\nTab:\t"Café" 😀',
      modes: ['Escape (JSON / \\uXXXX)', 'Escape (ES6 \\u{X})', 'Unescape'],
      code: true,
      placeholder: 'Paste text or escaped string sequences…',
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: transformEscape
    }
  };
}));

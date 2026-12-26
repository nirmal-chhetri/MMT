(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['text-binary'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

  function assertInput(text) {
    if (typeof text !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(text).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 200,000 byte limit.');
    }
  }

  function encodeBytes(text, base) {
    assertInput(text);
    const bytes = encoder.encode(text);
    const out = new Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
      if (base === 2) out[i] = bytes[i].toString(2).padStart(8, '0');
      else if (base === 16) out[i] = bytes[i].toString(16).toUpperCase().padStart(2, '0');
      else out[i] = String(bytes[i]);
    }
    return out.join(' ');
  }

  function decodeUtf8(bytes, label) {
    try {
      return decoder.decode(bytes);
    } catch {
      throw new Error(`${label} bytes do not form valid UTF-8 text.`);
    }
  }

  function binaryToText(input) {
    assertInput(input);
    const trimmed = input.trim();
    if (!trimmed) return '';
    const tokens = /[\s,;]+/.test(trimmed)
      ? trimmed.split(/[\s,;]+/).filter(Boolean)
      : (trimmed.length % 8 === 0 ? trimmed.match(/.{8}/g) : null);
    if (!tokens) {
      throw new Error('Enter 8-bit binary bytes separated by spaces (or a multiple of 8 bits).');
    }
    const bytes = new Uint8Array(tokens.length);
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i].replace(/^0b/i, '');
      if (!/^[01]{8}$/.test(tok)) {
        throw new Error(`Invalid 8-bit binary byte "${tokens[i]}". Use 8 digits of 0 and 1.`);
      }
      bytes[i] = parseInt(tok, 2);
    }
    return decodeUtf8(bytes, 'Binary');
  }

  function hexToText(input) {
    assertInput(input);
    const trimmed = input.trim();
    if (!trimmed) return '';
    const cleaned = trimmed.replace(/\b0x/gi, '');
    const tokens = /[\s,;:]+/.test(cleaned)
      ? cleaned.split(/[\s,;:]+/).filter(Boolean)
      : (cleaned.length % 2 === 0 ? cleaned.match(/.{2}/g) : null);
    if (!tokens) {
      throw new Error('Enter valid 2-digit hex bytes separated by spaces (or even-length hex).');
    }
    const bytes = new Uint8Array(tokens.length);
    for (let i = 0; i < tokens.length; i++) {
      if (!/^[0-9a-fA-F]{1,2}$/.test(tokens[i])) {
        throw new Error(`Invalid hex byte "${tokens[i]}". Use hex digits 0–9 and A–F.`);
      }
      bytes[i] = parseInt(tokens[i], 16);
    }
    return decodeUtf8(bytes, 'Hex');
  }

  function decimalToText(input) {
    assertInput(input);
    const trimmed = input.trim();
    if (!trimmed) return '';
    const tokens = trimmed.split(/[\s,;]+/).filter(Boolean);
    const bytes = new Uint8Array(tokens.length);
    for (let i = 0; i < tokens.length; i++) {
      if (!/^\d{1,3}$/.test(tokens[i])) {
        throw new Error(`Invalid decimal byte "${tokens[i]}". Enter integers from 0 to 255.`);
      }
      const val = Number(tokens[i]);
      if (val < 0 || val > 255) {
        throw new Error(`Byte value "${tokens[i]}" is out of range (0–255).`);
      }
      bytes[i] = val;
    }
    return decodeUtf8(bytes, 'Decimal');
  }

  function convertTextBinary(input, mode = 'Text to Binary') {
    if (mode === 'Binary to Text') return binaryToText(input);
    if (mode === 'Text to Hex') return encodeBytes(input, 16);
    if (mode === 'Hex to Text') return hexToText(input);
    if (mode === 'Text to Decimal') return encodeBytes(input, 10);
    if (mode === 'Decimal to Text') return decimalToText(input);
    return encodeBytes(input, 2);
  }

  return {
    MAX_INPUT_BYTES,
    encodeBytes,
    binaryToText,
    hexToText,
    decimalToText,
    convertTextBinary,
    panelConfig: {
      sample: 'MMT 🚀',
      modes: [
        'Text to Binary',
        'Binary to Text',
        'Text to Hex',
        'Hex to Text',
        'Text to Decimal',
        'Decimal to Text'
      ],
      code: true,
      placeholder: 'Paste UTF-8 text or binary / hex / decimal bytes…',
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: convertTextBinary
    }
  };
}));

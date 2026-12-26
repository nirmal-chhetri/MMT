(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['rot13-caesar'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();

  function caesarShift(text, shift) {
    const k = ((shift % 26) + 26) % 26;
    let out = '';
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      if (c >= 65 && c <= 90) out += String.fromCharCode(((c - 65 + k) % 26) + 65);
      else if (c >= 97 && c <= 122) out += String.fromCharCode(((c - 97 + k) % 26) + 97);
      else out += text[i];
    }
    return out;
  }

  function rot47(text) {
    let out = '';
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      out += c >= 33 && c <= 126 ? String.fromCharCode(33 + ((c - 33 + 47) % 94)) : text[i];
    }
    return out;
  }

  function atbash(text) {
    let out = '';
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      if (c >= 65 && c <= 90) out += String.fromCharCode(90 - (c - 65));
      else if (c >= 97 && c <= 122) out += String.fromCharCode(122 - (c - 97));
      else out += text[i];
    }
    return out;
  }

  function transformCipher(input, mode = 'ROT13') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 200,000 byte limit.');
    }
    if (mode === 'ROT47') return rot47(input);
    if (mode === 'Atbash') return atbash(input);
    if (mode === 'Caesar +3 (encode)') return caesarShift(input, 3);
    if (mode === 'Caesar -3 (decode)') return caesarShift(input, -3);
    if (mode === 'All 25 Caesar shifts') {
      if (input.length > 20000) throw new Error('Shorten input to 20,000 characters or fewer for all 25 shifts.');
      const rows = [];
      for (let s = 1; s <= 25; s++) {
        rows.push(`+${String(s).padStart(2, '0')}: ${caesarShift(input, s)}`);
      }
      return rows.join('\n');
    }
    return caesarShift(input, 13);
  }

  return {
    MAX_INPUT_BYTES, caesarShift, rot47, atbash, transformCipher,
    panelConfig: {
      sample: 'Hello, MMT 2026! 🚀',
      modes: ['ROT13', 'ROT47', 'Atbash', 'Caesar +3 (encode)', 'Caesar -3 (decode)', 'All 25 Caesar shifts'],
      code: true,
      placeholder: 'Type or paste text to shift…',
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: transformCipher
    }
  };
}));

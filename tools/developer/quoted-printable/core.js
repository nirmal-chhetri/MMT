(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["quoted-printable"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function assertSize(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
  }
  function encodeQp(input) {
    assertSize(input);
    const lines = input.split(/\r?\n/);
    return lines.map(line => {
      const bytes = enc.encode(line);
      let out = '', col = 0;
      for (let i = 0; i < bytes.length; i++) {
        const b = bytes[i], isLast = i === bytes.length - 1;
        const safe = (b >= 33 && b <= 60) || (b >= 62 && b <= 126) || (!isLast && (b === 9 || b === 32));
        const tok = safe ? String.fromCharCode(b) : '=' + b.toString(16).toUpperCase().padStart(2, '0');
        if (col + tok.length > 75) { out += '=\n'; col = 0; }
        out += tok; col += tok.length;
      }
      return out;
    }).join('\n');
  }
  function decodeQp(input) {
    assertSize(input);
    const unfolded = input.replace(/=\r?\n/g, '');
    const bytes = [];
    for (let i = 0; i < unfolded.length; i++) {
      if (unfolded[i] === '=') {
        const hex = unfolded.slice(i + 1, i + 3);
        if (!/^[0-9a-f]{2}$/i.test(hex)) throw new Error(`Invalid Quoted-Printable escape "=${hex}".`);
        bytes.push(parseInt(hex, 16));
        i += 2;
      } else {
        const cp = unfolded.charCodeAt(i);
        if (cp > 127) { for (const b of enc.encode(unfolded[i])) bytes.push(b); }
        else bytes.push(cp);
      }
    }
    try { return dec.decode(new Uint8Array(bytes)); } catch { throw new Error('Decoded bytes are not valid UTF-8.'); }
  }
  function run(input, mode = 'Encode') { return mode === 'Decode' ? decodeQp(input) : encodeQp(input); }
  return { MAX_INPUT_BYTES, encodeQp, decodeQp, run, panelConfig: {
    sample: 'Café price = €12.50', modes: ['Encode', 'Decode'], code: true,
    placeholder: 'Paste plain text or RFC 2045 Quoted-Printable…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

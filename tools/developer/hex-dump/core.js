(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["hex-dump"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function assertText(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
  }
  function toHexDump(text) {
    assertText(text);
    const bytes = enc.encode(text);
    if (!bytes.length) return '';
    const lines = [];
    for (let o = 0; o < bytes.length; o += 16) {
      const slice = bytes.subarray(o, o + 16);
      const left = [], right = [];
      let ascii = '';
      for (let i = 0; i < 16; i++) {
        const h = i < slice.length ? slice[i].toString(16).padStart(2, '0') : '  ';
        (i < 8 ? left : right).push(h);
        if (i < slice.length) ascii += (slice[i] >= 0x20 && slice[i] <= 0x7e) ? String.fromCharCode(slice[i]) : '.';
      }
      lines.push(`${o.toString(16).padStart(8, '0')}  ${left.join(' ')}  ${right.join(' ')}  |${ascii}|`);
    }
    return lines.join('\n');
  }
  function fromHexDump(input) {
    assertText(input);
    const raw = input.trim();
    if (!raw) return '';
    let hexStr = '';
    if (/^[0-9a-f]{8}\s+/im.test(raw)) {
      for (const ln of raw.split(/\r?\n/)) {
        const m = /^[0-9a-f]{8}\s+([0-9a-f ]+?)(?:\s+\|.*\|\s*)?$/i.exec(ln.trim());
        if (m) hexStr += m[1].replace(/\s+/g, '');
      }
    } else {
      hexStr = raw.replace(/0x/gi, '').replace(/[\s,:-]+/g, '');
    }
    if (!hexStr || hexStr.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hexStr)) {
      throw new Error('Enter valid hex bytes (even number of hex digits) or a canonical hex dump.');
    }
    const bytes = new Uint8Array(hexStr.length / 2);
    for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hexStr.slice(i * 2, i * 2 + 2), 16);
    try { return dec.decode(bytes); } catch { throw new Error('Hex bytes are not valid UTF-8 text.'); }
  }
  function run(input, mode = 'Hex dump') { return mode === 'Hex to text' ? fromHexDump(input) : toHexDump(input); }
  return { MAX_INPUT_BYTES, toHexDump, fromHexDump, run, panelConfig: {
    sample: 'Hello, MMT!\nLocal 100%', modes: ['Hex dump', 'Hex to text'], code: true,
    placeholder: 'Paste text for hex dump or hex bytes to decode…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

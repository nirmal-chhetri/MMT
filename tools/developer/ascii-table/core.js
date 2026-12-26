(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ascii-table"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  const CTRL = ['NUL','SOH','STX','ETX','EOT','ENQ','ACK','BEL','BS','HT','LF','VT','FF','CR','SO','SI','DLE','DC1','DC2','DC3','DC4','NAK','SYN','ETB','CAN','EM','SUB','ESC','FS','GS','RS','US'];
  const TABLE = Array.from({ length: 128 }, (_, c) => ({
    dec: c, hex: '0x' + c.toString(16).toUpperCase().padStart(2, '0'),
    bin: c.toString(2).padStart(7, '0'),
    char: c < 32 ? CTRL[c] : c === 32 ? 'SPACE' : c === 127 ? 'DEL' : String.fromCharCode(c),
    category: c < 32 || c === 127 ? 'Control' : c === 32 ? 'Whitespace' : (c >= 48 && c <= 57) ? 'Digit' : (c >= 65 && c <= 90) ? 'Uppercase' : (c >= 97 && c <= 122) ? 'Lowercase' : 'Punctuation'
  }));
  function lookupAscii(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 1,024 byte limit.');
    if (!query) return TABLE;
    if (query.length === 1 && query.charCodeAt(0) < 128) return [TABLE[query.charCodeAt(0)]];
    const q = query.trim();
    if (!q) return [TABLE[32]];
    if (/^0x[0-7]?[0-9a-f]$/i.test(q)) {
      const n = parseInt(q, 16);
      if (n >= 0 && n <= 127) return [TABLE[n]];
    }
    if (/^\d{1,3}$/.test(q)) {
      const n = Number(q);
      if (n >= 0 && n <= 127) return [TABLE[n]];
      throw new Error('ASCII codes must be between 0 and 127.');
    }
    const low = q.toLowerCase();
    const hits = TABLE.filter(r => r.char.toLowerCase() === low || r.category.toLowerCase().includes(low) || r.hex.toLowerCase() === low);
    if (!hits.length) throw new Error(`No ASCII entry matches "${q}".`);
    return hits;
  }
  function run(input, mode = 'Lookup') {
    const rows = mode === 'Full table (0-127)' ? TABLE : lookupAscii(input);
    return ['DEC  HEX   BIN      CHAR    CATEGORY', ...rows.map(r => `${String(r.dec).padStart(3)}  ${r.hex}  ${r.bin}  ${r.char.padEnd(6)}  ${r.category}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, TABLE, lookupAscii, run, panelConfig: {
    sample: 'A', modes: ['Lookup', 'Full table (0-127)'], code: true,
    placeholder: 'Enter char (A), dec (65), hex (0x41), or category (control)…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

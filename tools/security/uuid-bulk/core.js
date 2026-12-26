(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["uuid-bulk"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const MAX_COUNT = 100;
  const CROCK = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const enc = new TextEncoder();
  function csprng(n) {
    if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') {
      throw new Error('Web Crypto CSPRNG (crypto.getRandomValues) is unavailable.');
    }
    const b = new Uint8Array(n);
    globalThis.crypto.getRandomValues(b);
    return b;
  }
  const fmtUuid = b => {
    const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
  };
  function makeUuidV4() {
    const b = csprng(16);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    return fmtUuid(b);
  }
  function makeUuidV7(tsMs = Date.now()) {
    const b = csprng(16);
    let t = BigInt(tsMs);
    for (let i = 5; i >= 0; i--) { b[i] = Number(t & 0xffn); t >>= 8n; }
    b[6] = (b[6] & 0x0f) | 0x70;
    b[8] = (b[8] & 0x3f) | 0x80;
    return fmtUuid(b);
  }
  function makeUlid(tsMs = Date.now()) {
    let t = BigInt(tsMs), timeStr = '';
    for (let i = 0; i < 10; i++) { timeStr = CROCK[Number(t & 31n)] + timeStr; t >>= 5n; }
    const r = csprng(10);
    let v = 0n;
    for (let i = 0; i < 10; i++) v = (v << 8n) | BigInt(r[i]);
    let randStr = '';
    for (let i = 0; i < 16; i++) { randStr = CROCK[Number(v & 31n)] + randStr; v >>= 5n; }
    return timeStr + randStr;
  }
  function generateBulkIds(input, mode = 'UUID v4') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim() ? input.trim().split(/[\s,;]+/).filter(Boolean) : ['10', 'lines'];
    if (parts.length > 2) throw new Error('Enter count (1–100) and optional format (lines, json, csv, sql).');
    const count = Number(parts[0]);
    const fmt = (parts[1] || 'lines').toLowerCase();
    if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) throw new Error(`Count must be an integer between 1 and ${MAX_COUNT}.`);
    if (!['lines', 'json', 'csv', 'sql'].includes(fmt)) throw new Error('Format must be lines, json, csv, or sql.');
    const baseTs = Date.now();
    const ids = Array.from({ length: count }, (_, i) => mode === 'UUID v7' ? makeUuidV7(baseTs + i) : mode === 'ULID' ? makeUlid(baseTs + i) : makeUuidV4());
    if (fmt === 'json') return JSON.stringify(ids, null, 2);
    if (fmt === 'csv') return ids.join(',');
    if (fmt === 'sql') return `IN (${ids.map(x => "'" + x + "'").join(', ')})`;
    return ids.join('\n');
  }
  return { MAX_INPUT_BYTES, MAX_COUNT, makeUuidV4, makeUuidV7, makeUlid, generateBulkIds, panelConfig: {
    sample: '5, lines', modes: ['UUID v4', 'UUID v7', 'ULID'], code: true,
    placeholder: 'Count (1–100) and optional format: lines, json, csv, sql…', limitText: 'Up to 100 IDs · CSPRNG', maxInputBytes: MAX_INPUT_BYTES, run: generateBulkIds
  } };
}));

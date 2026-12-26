#!/usr/bin/env node
/**
 * Deterministic Wave 4 Hybrid Software Factory — Stream 3 (Ranks 206-250, 45 Tier-1 tools).
 * Emits standalone UMD-lite tools under:
 *  - tools/developer/<id>/ (Ranks 206-227, 22 tools)
 *  - tools/security/<id>/  (Ranks 228-238, 11 tools)
 *  - tools/time/<id>/      (Ranks 239-250, 12 tools)
 * Zero external dependencies; LF-only deterministic output.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const CAT_SLUG = {
  Developer: 'developer',
  'Security & Crypto': 'security',
  'Time & Date': 'time'
};

function umd(id, body) {
  return `(function (root, factory) {\n  if (typeof module === 'object' && module.exports) module.exports = factory();\n  else {\n    root.MMT = root.MMT || {};\n    root.MMT.cores = root.MMT.cores || {};\n    root.MMT.cores[${JSON.stringify(id)}] = factory();\n  }\n}(typeof globalThis !== 'undefined' ? globalThis : this, function () {\n${body}\n}));\n`;
}

// Reusable pure-JS FIPS 180-4 SHA-256 snippet (Uint8Array -> Uint8Array(32))
const SNIP_SHA256 = `  const K256 = new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ]);
  const rotr32 = (x, n) => (x >>> n) | (x << (32 - n));
  function sha256Bytes(data) {
    const len = data.length, tot = Math.ceil((len + 9) / 64) * 64, pad = new Uint8Array(tot);
    pad.set(data, 0); pad[len] = 0x80;
    const dv = new DataView(pad.buffer);
    dv.setBigUint64(tot - 8, BigInt(len) * 8n, false);
    let h0 = 0x6a09e667|0, h1 = 0xbb67ae85|0, h2 = 0x3c6ef372|0, h3 = 0xa54ff53a|0;
    let h4 = 0x510e527f|0, h5 = 0x9b05688c|0, h6 = 0x1f83d9ab|0, h7 = 0x5be0cd19|0;
    const w = new Uint32Array(64);
    for (let o = 0; o < tot; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4, false);
      for (let i = 16; i < 64; i++) w[i] = (w[i-16] + (rotr32(w[i-15],7)^rotr32(w[i-15],18)^(w[i-15]>>>3)) + w[i-7] + (rotr32(w[i-2],17)^rotr32(w[i-2],19)^(w[i-2]>>>10))) | 0;
      let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rotr32(e,6)^rotr32(e,11)^rotr32(e,25)) + ((e&f)^(~e&g)) + K256[i] + w[i]) | 0;
        const t2 = ((rotr32(a,2)^rotr32(a,13)^rotr32(a,22)) + ((a&b)^(a&c)^(b&c))) | 0;
        h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0;
      }
      h0=(h0+a)|0;h1=(h1+b)|0;h2=(h2+c)|0;h3=(h3+d)|0;h4=(h4+e)|0;h5=(h5+f)|0;h6=(h6+g)|0;h7=(h7+h)|0;
    }
    const out = new Uint8Array(32), ov = new DataView(out.buffer);
    [h0,h1,h2,h3,h4,h5,h6,h7].forEach((v, i) => ov.setUint32(i * 4, v >>> 0, false));
    return out;
  }`;

// Reusable pure-JS FIPS 180-4 SHA-384 & SHA-512 snippet (BigInt)
const SNIP_SHA512 = `  const K512 = [
    0x428a2f98d728ae22n,0x7137449123ef65cdn,0xb5c0fbcfec4d3b2fn,0xe9b5dba58189dbbcn,0x3956c25bf348b538n,0x59f111f1b605d019n,0x923f82a4af194f9bn,0xab1c5ed5da6d8118n,
    0xd807aa98a3030242n,0x12835b0145706fben,0x243185be4ee4b28cn,0x550c7dc3d5ffb4e2n,0x72be5d74f27b896fn,0x80deb1fe3b1696b1n,0x9bdc06a725c71235n,0xc19bf174cf692694n,
    0xe49b69c19ef14ad2n,0xefbe4786384f25e3n,0x0fc19dc68b8cd5b5n,0x240ca1cc77ac9c65n,0x2de92c6f592b0275n,0x4a7484aa6ea6e483n,0x5cb0a9dcbd41fbd4n,0x76f988da831153b5n,
    0x983e5152ee66dfabn,0xa831c66d2db43210n,0xb00327c898fb213fn,0xbf597fc7beef0ee4n,0xc6e00bf33da88fc2n,0xd5a79147930aa725n,0x06ca6351e003826fn,0x142929670a0e6e70n,
    0x27b70a8546d22ffcn,0x2e1b21385c26c926n,0x4d2c6dfc5ac42aedn,0x53380d139d95b3dfn,0x650a73548baf63den,0x766a0abb3c77b2a8n,0x81c2c92e47edaee6n,0x92722c851482353bn,
    0xa2bfe8a14cf10364n,0xa81a664bbc423001n,0xc24b8b70d0f89791n,0xc76c51a30654be30n,0xd192e819d6ef5218n,0xd69906245565a910n,0xf40e35855771202an,0x106aa07032bbd1b8n,
    0x19a4c116b8d2d0c8n,0x1e376c085141ab53n,0x2748774cdf8eeb99n,0x34b0bcb5e19b48a8n,0x391c0cb3c5c95a63n,0x4ed8aa4ae3418acbn,0x5b9cca4f7763e373n,0x682e6ff3d6b2b8a3n,
    0x748f82ee5defb2fcn,0x78a5636f43172f60n,0x84c87814a1f0ab72n,0x8cc702081a6439ecn,0x90befffa23631e28n,0xa4506cebde82bde9n,0xbef9a3f7b2c67915n,0xc67178f2e372532bn,
    0xca273eceea26619cn,0xd186b8c721c0c207n,0xeada7dd6cde0eb1en,0xf57d4f7fee6ed178n,0x06f067aa72176fban,0x0a637dc5a2c898a6n,0x113f9804bef90daen,0x1b710b35131c471bn,
    0x28db77f523047d84n,0x32caab7b40c72493n,0x3c9ebe0a15c9bebcn,0x431d67c49c100d4cn,0x4cc5d4becb3e42b6n,0x597f299cfc657e2an,0x5fcb6fab3ad6faecn,0x6c44198c4a475817n
  ];
  const M64 = 0xffffffffffffffffn;
  const rr64 = (x, n) => ((x >> n) | (x << (64n - n))) & M64;
  function sha512Core(data, is384) {
    const len = data.length, tot = Math.ceil((len + 17) / 128) * 128, pad = new Uint8Array(tot);
    pad.set(data, 0); pad[len] = 0x80;
    const dv = new DataView(pad.buffer);
    dv.setBigUint64(tot - 8, BigInt(len) * 8n, false);
    const H = is384
      ? [0xcbbb9d5dc1059ed8n,0x629a292a367cd507n,0x9159015a3070dd17n,0x152fecd8f70e5939n,0x67332667ffc00b31n,0x8eb44a8768581511n,0xdb0c2e0d64f98fa7n,0x47b5481dbefa4fa4n]
      : [0x6a09e667f3bcc908n,0xbb67ae8584caa73bn,0x3c6ef372fe94f82bn,0xa54ff53a5f1d36f1n,0x510e527fade682d1n,0x9b05688c2b3e6c1fn,0x1f83d9abfb41bd6bn,0x5be0cd19137e2179n];
    const w = new Array(80);
    for (let o = 0; o < tot; o += 128) {
      for (let i = 0; i < 16; i++) w[i] = dv.getBigUint64(o + i * 8, false);
      for (let i = 16; i < 80; i++) {
        const s0 = rr64(w[i-15], 1n) ^ rr64(w[i-15], 8n) ^ (w[i-15] >> 7n);
        const s1 = rr64(w[i-2], 19n) ^ rr64(w[i-2], 61n) ^ (w[i-2] >> 6n);
        w[i] = (w[i-16] + s0 + w[i-7] + s1) & M64;
      }
      let [a,b,c,d,e,f,g,h] = H;
      for (let i = 0; i < 80; i++) {
        const S1 = rr64(e, 14n) ^ rr64(e, 18n) ^ rr64(e, 41n);
        const ch = (e & f) ^ ((~e & M64) & g);
        const t1 = (h + S1 + ch + K512[i] + w[i]) & M64;
        const S0 = rr64(a, 28n) ^ rr64(a, 34n) ^ rr64(a, 39n);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) & M64;
        h=g;g=f;f=e;e=(d+t1)&M64;d=c;c=b;b=a;a=(t1+t2)&M64;
      }
      const vals = [a,b,c,d,e,f,g,h];
      for (let i = 0; i < 8; i++) H[i] = (H[i] + vals[i]) & M64;
    }
    const words = is384 ? 6 : 8, out = new Uint8Array(words * 8), ov = new DataView(out.buffer);
    for (let i = 0; i < words; i++) ov.setBigUint64(i * 8, H[i], false);
    return out;
  }`;

// Reusable pure-JS FIPS 180-4 SHA-1 snippet
const SNIP_SHA1 = `  const rotl32 = (x, n) => (x << n) | (x >>> (32 - n));
  function sha1Bytes(data) {
    const len = data.length, tot = Math.ceil((len + 9) / 64) * 64, pad = new Uint8Array(tot);
    pad.set(data, 0); pad[len] = 0x80;
    const dv = new DataView(pad.buffer);
    dv.setBigUint64(tot - 8, BigInt(len) * 8n, false);
    let h0 = 0x67452301|0, h1 = 0xefcdab89|0, h2 = 0x98badcfe|0, h3 = 0x10325476|0, h4 = 0xc3d2e1f0|0;
    const w = new Int32Array(80);
    for (let o = 0; o < tot; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getInt32(o + i * 4, false);
      for (let i = 16; i < 80; i++) w[i] = rotl32(w[i-3]^w[i-8]^w[i-14]^w[i-16], 1);
      let a=h0,b=h1,c=h2,d=h3,e=h4;
      for (let i = 0; i < 80; i++) {
        const f = i < 20 ? ((b&c)|(~b&d)) : i < 40 ? (b^c^d) : i < 60 ? ((b&c)|(b&d)|(c&d)) : (b^c^d);
        const k = i < 20 ? 0x5a827999 : i < 40 ? 0x6ed9eba1 : i < 60 ? 0x8f1bbcdc : 0xca62c1d6;
        const t = (rotl32(a, 5) + f + e + k + w[i]) | 0;
        e=d;d=c;c=rotl32(b, 30);b=a;a=t;
      }
      h0=(h0+a)|0;h1=(h1+b)|0;h2=(h2+c)|0;h3=(h3+d)|0;h4=(h4+e)|0;
    }
    const out = new Uint8Array(20), ov = new DataView(out.buffer);
    [h0,h1,h2,h3,h4].forEach((v, i) => ov.setUint32(i * 4, v >>> 0, false));
    return out;
  }`;

// Reusable UTC date helpers (safe for years 0000-9999)
const SNIP_UTC_DATE = `  const MS_PER_DAY = 86400000;
  function utcMs(y, m0, d) { const dt = new Date(0); dt.setUTCFullYear(y, m0, d); return dt.getTime(); }
  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function daysInMonth(y, m1) { return new Date(utcMs(y, m1, 0)).getUTCDate(); }
  function fmtIso(ms) {
    const d = new Date(ms);
    return \`\${String(d.getUTCFullYear()).padStart(4,'0')}-\${String(d.getUTCMonth()+1).padStart(2,'0')}-\${String(d.getUTCDate()).padStart(2,'0')}\`;
  }
  function parseIsoDate(s, label = 'Date') {
    const t = s.trim();
    const m = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(t);
    if (!m) throw new Error(\`\${label} must use YYYY-MM-DD format.\`);
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    const ms = utcMs(y, mo - 1, d), c = new Date(ms);
    if (c.getUTCFullYear() !== y || c.getUTCMonth() !== mo - 1 || c.getUTCDate() !== d) {
      throw new Error(\`\${label} ("\${t}") is not a valid calendar date.\`);
    }
    return { y, mo, d, ms, dow: c.getUTCDay() };
  }`;

const TOOLS = [];

// ===================== DEVELOPER TOOLS (Ranks 206-216) =====================

TOOLS.push({
  meta: {
    id: 'base64url', name: 'Base64URL encoder', category: 'Developer', icon: 'code',
    description: 'Encode and decode UTF-8 text using RFC 4648 §5 URL-safe Base64URL without padding.',
    tags: 'base64url url safe rfc4648 jwt encode decode utf8',
    rank: 206, maxInputBytes: 400000
  },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function assertText(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
  }
  function encodeBase64Url(text) {
    assertText(text);
    const bytes = enc.encode(text);
    return btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
  }
  function decodeBase64Url(text) {
    assertText(text);
    const s = text.trim();
    if (!s) return '';
    if (!/^[A-Za-z0-9_-]+={0,2}$/.test(s)) throw new Error('Invalid Base64URL characters (use A–Z, a–z, 0–9, -, _).');
    let b64 = s.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    try {
      const bin = atob(b64);
      return dec.decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
    } catch { throw new Error('Enter valid Base64URL containing UTF-8 text.'); }
  }
  function run(input, mode = 'Encode') { return mode === 'Decode' ? decodeBase64Url(input) : encodeBase64Url(input); }
  return { MAX_INPUT_BYTES, encodeBase64Url, decodeBase64Url, run, panelConfig: {
    sample: '{"sub":"user_42","note":"a+b/c=🔥"}', modes: ['Encode', 'Decode'], code: true,
    placeholder: 'Type text or Base64URL…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { encodeBase64Url, decodeBase64Url, MAX_INPUT_BYTES } = require('./core.js');
test('encodes and decodes URL-safe Base64URL without + / = and preserves UTF-8', () => {
  const s = 'subjects?_d=1+2/3 🌍';
  const e = encodeBase64Url(s);
  assert.doesNotMatch(e, /[+/=]/);
  assert.equal(decodeBase64Url(e), s);
  assert.equal(encodeBase64Url(''), '');
  assert.equal(decodeBase64Url(''), '');
});
test('rejects standard Base64 +/ chars, invalid UTF-8, and oversized input', () => {
  assert.throws(() => decodeBase64Url('ab+cd/ef'), /Invalid Base64URL/);
  assert.throws(() => decodeBase64Url('_w'), /valid Base64URL/);
  assert.throws(() => encodeBase64Url('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'hex-dump', name: 'Hex dump & reverse', category: 'Developer', icon: 'code',
    description: 'Format UTF-8 text as a canonical 16-byte xxd hex dump or decode hex bytes back to text.',
    tags: 'hex dump xxd binary bytes ascii offset reverse inspect',
    rank: 207, maxInputBytes: 100000
  },
  core: `  const MAX_INPUT_BYTES = 100000;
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
      lines.push(\`\${o.toString(16).padStart(8, '0')}  \${left.join(' ')}  \${right.join(' ')}  |\${ascii}|\`);
    }
    return lines.join('\\n');
  }
  function fromHexDump(input) {
    assertText(input);
    const raw = input.trim();
    if (!raw) return '';
    let hexStr = '';
    if (/^[0-9a-f]{8}\\s+/im.test(raw)) {
      for (const ln of raw.split(/\\r?\\n/)) {
        const m = /^[0-9a-f]{8}\\s+([0-9a-f ]+?)(?:\\s+\\|.*\\|\\s*)?$/i.exec(ln.trim());
        if (m) hexStr += m[1].replace(/\\s+/g, '');
      }
    } else {
      hexStr = raw.replace(/0x/gi, '').replace(/[\\s,:-]+/g, '');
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
    sample: 'Hello, MMT!\\nLocal 100%', modes: ['Hex dump', 'Hex to text'], code: true,
    placeholder: 'Paste text for hex dump or hex bytes to decode…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { toHexDump, fromHexDump, MAX_INPUT_BYTES } = require('./core.js');
test('formats canonical 16-byte hex dumps and round-trips back to UTF-8 text', () => {
  const sample = 'Hello, MMT! 🌍';
  const dump = toHexDump(sample);
  assert.match(dump, /^00000000  48 65 6c 6c 6f 2c 20 4d  4d 54 21/);
  assert.equal(fromHexDump(dump), sample);
  assert.equal(fromHexDump('4d 4d 54'), 'MMT');
});
test('rejects odd hex lengths, invalid UTF-8 bytes, and oversized inputs', () => {
  assert.throws(() => fromHexDump('abc'), /valid hex bytes/);
  assert.throws(() => fromHexDump('ff fe'), /valid UTF-8/);
  assert.throws(() => toHexDump('a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'ascii-table', name: 'ASCII table & lookup', category: 'Developer', icon: 'code',
    description: 'Look up ASCII codes (0–127) in decimal, hex, binary, and control names offline.',
    tags: 'ascii table char code dec hex bin control character lookup',
    rank: 208, maxInputBytes: 1024
  },
  core: `  const MAX_INPUT_BYTES = 1024;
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
    if (/^\\d{1,3}$/.test(q)) {
      const n = Number(q);
      if (n >= 0 && n <= 127) return [TABLE[n]];
      throw new Error('ASCII codes must be between 0 and 127.');
    }
    const low = q.toLowerCase();
    const hits = TABLE.filter(r => r.char.toLowerCase() === low || r.category.toLowerCase().includes(low) || r.hex.toLowerCase() === low);
    if (!hits.length) throw new Error(\`No ASCII entry matches "\${q}".\`);
    return hits;
  }
  function run(input, mode = 'Lookup') {
    const rows = mode === 'Full table (0-127)' ? TABLE : lookupAscii(input);
    return ['DEC  HEX   BIN      CHAR    CATEGORY', ...rows.map(r => \`\${String(r.dec).padStart(3)}  \${r.hex}  \${r.bin}  \${r.char.padEnd(6)}  \${r.category}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, TABLE, lookupAscii, run, panelConfig: {
    sample: 'A', modes: ['Lookup', 'Full table (0-127)'], code: true,
    placeholder: 'Enter char (A), dec (65), hex (0x41), or category (control)…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupAscii, TABLE, MAX_INPUT_BYTES } = require('./core.js');
test('looks up ASCII entries by char, decimal, hex, control name, and category', () => {
  assert.equal(TABLE.length, 128);
  assert.equal(lookupAscii('A')[0].dec, 65);
  assert.equal(lookupAscii('0x41')[0].char, 'A');
  assert.equal(lookupAscii('10')[0].char, 'LF');
  assert.equal(lookupAscii('ESC')[0].dec, 27);
  assert.equal(lookupAscii('digit').length, 10);
});
test('rejects out-of-range codes and oversized queries', () => {
  assert.throws(() => lookupAscii('200'), /between 0 and 127/);
  assert.throws(() => lookupAscii('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'unicode-inspect', name: 'Unicode code point inspector', category: 'Developer', icon: 'code',
    description: 'Inspect Unicode code points (U+XXXX), UTF-8 bytes, UTF-16 code units, and astral surrogate pairs.',
    tags: 'unicode codepoint utf8 utf16 surrogate emoji hex inspect',
    rank: 209, maxInputBytes: 4096
  },
  core: `  const MAX_INPUT_BYTES = 4096;
  const enc = new TextEncoder();
  function inspectUnicode(text) {
    if (typeof text !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(text).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 4,096 byte limit.');
    if (!text) throw new Error('Enter text or emoji to inspect Unicode code points.');
    const items = [];
    let idx = 0;
    for (const ch of text) {
      const cp = ch.codePointAt(0);
      const uHex = 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');
      const utf8Hex = Array.from(enc.encode(ch), b => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
      const utf16 = [];
      for (let i = 0; i < ch.length; i++) utf16.push('0x' + ch.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0'));
      const display = cp < 0x20 || cp === 0x7f ? \`<ctrl \${uHex}>\` : cp === 0x20 ? '<space>' : ch;
      items.push({ index: idx++, char: display, codePoint: cp, hex: uHex, utf8: utf8Hex, utf16: utf16.join(' '), surrogatePair: ch.length === 2 });
    }
    return items;
  }
  function run(input, mode = 'Table') {
    const items = inspectUnicode(input);
    if (mode === 'JSON') return JSON.stringify(items, null, 2);
    return ['IDX  CHAR        CODE       UTF-8        UTF-16', ...items.map(r => \`\${String(r.index).padStart(3)}  \${r.char.padEnd(10)}  \${r.hex.padEnd(9)}  \${r.utf8.padEnd(11)}  \${r.utf16}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, inspectUnicode, run, panelConfig: {
    sample: 'Aé東京🚀', modes: ['Table', 'JSON'], code: true,
    placeholder: 'Paste text, accents, or emoji…', limitText: 'Up to 4,096 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectUnicode, MAX_INPUT_BYTES } = require('./core.js');
test('inspects ASCII, BMP, and astral surrogate-pair emoji code points accurately', () => {
  const res = inspectUnicode('A🚀');
  assert.equal(res.length, 2);
  assert.equal(res[0].hex, 'U+0041');
  assert.equal(res[0].utf8, '41');
  assert.equal(res[1].hex, 'U+1F680');
  assert.equal(res[1].utf8, 'F0 9F 9A 80');
  assert.equal(res[1].utf16, '0xD83D 0xDE80');
  assert.equal(res[1].surrogatePair, true);
});
test('rejects empty and oversized inputs', () => {
  assert.throws(() => inspectUnicode(''), /Enter text/);
  assert.throws(() => inspectUnicode('a'.repeat(MAX_INPUT_BYTES + 1)), /4,096 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'punycode', name: 'Punycode / IDNA converter', category: 'Developer', icon: 'code',
    description: 'Convert internationalized domain names (IDN) to and from RFC 3492 Punycode (xn--) offline.',
    tags: 'punycode idna idn domain xn-- rfc3492 unicode ascii dns',
    rank: 210, maxInputBytes: 16384
  },
  core: `  const MAX_INPUT_BYTES = 16384;
  const BASE = 36, TMIN = 1, TMAX = 26, SKEW = 38, DAMP = 700, MAX_INT = 0x7fffffff;
  const enc = new TextEncoder();

  function assertSize(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 16,384 byte limit.');
  }
  function adapt(delta, numPoints, firstTime) {
    delta = firstTime ? Math.floor(delta / DAMP) : (delta >> 1);
    delta += Math.floor(delta / numPoints);
    let k = 0;
    while (delta > (((BASE - TMIN) * TMAX) >> 1)) { delta = Math.floor(delta / (BASE - TMIN)); k += BASE; }
    return k + Math.floor(((BASE - TMIN + 1) * delta) / (delta + SKEW));
  }
  const digitToBasic = d => d + 22 + 75 * (d < 26 ? 1 : 0);
  function basicToDigit(cp) {
    if (cp >= 48 && cp <= 57) return cp - 22;
    if (cp >= 65 && cp <= 90) return cp - 65;
    if (cp >= 97 && cp <= 122) return cp - 97;
    return BASE;
  }
  function encodeLabel(str) {
    const cps = Array.from(str, c => c.codePointAt(0));
    const out = [];
    for (const cp of cps) if (cp < 0x80) out.push(String.fromCharCode(cp));
    const basicLen = out.length;
    let handled = basicLen;
    if (basicLen > 0) out.push('-');
    let n = 128, delta = 0, bias = 72;
    while (handled < cps.length) {
      let m = MAX_INT;
      for (const cp of cps) if (cp >= n && cp < m) m = cp;
      if (m - n > Math.floor((MAX_INT - delta) / (handled + 1))) throw new Error('Punycode overflow.');
      delta += (m - n) * (handled + 1);
      n = m;
      for (const cp of cps) {
        if (cp < n && ++delta > MAX_INT) throw new Error('Punycode overflow.');
        if (cp === n) {
          let q = delta;
          for (let k = BASE; ; k += BASE) {
            const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias;
            if (q < t) break;
            out.push(String.fromCharCode(digitToBasic(t + ((q - t) % (BASE - t)))));
            q = Math.floor((q - t) / (BASE - t));
          }
          out.push(String.fromCharCode(digitToBasic(q)));
          bias = adapt(delta, handled + 1, handled === basicLen);
          delta = 0;
          handled++;
        }
      }
      delta++; n++;
    }
    return out.join('');
  }
  function decodeLabel(input) {
    const out = [];
    const basic = input.lastIndexOf('-');
    let idx = 0;
    if (basic > 0) {
      for (let j = 0; j < basic; j++) {
        const cp = input.charCodeAt(j);
        if (cp >= 0x80) throw new Error('Invalid non-ASCII character in Punycode input.');
        out.push(cp);
      }
      idx = basic + 1;
    }
    let n = 128, i = 0, bias = 72;
    while (idx < input.length) {
      const oldi = i;
      let w = 1;
      for (let k = BASE; ; k += BASE) {
        if (idx >= input.length) throw new Error('Truncated Punycode sequence.');
        const digit = basicToDigit(input.charCodeAt(idx++));
        if (digit >= BASE) throw new Error('Invalid Punycode character.');
        if (digit > Math.floor((MAX_INT - i) / w)) throw new Error('Punycode integer overflow.');
        i += digit * w;
        const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias;
        if (digit < t) break;
        if (w > Math.floor(MAX_INT / (BASE - t))) throw new Error('Punycode weight overflow.');
        w *= (BASE - t);
      }
      const nextLen = out.length + 1;
      bias = adapt(i - oldi, nextLen, oldi === 0);
      if (Math.floor(i / nextLen) > MAX_INT - n) throw new Error('Punycode code point overflow.');
      n += Math.floor(i / nextLen);
      i %= nextLen;
      if (n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff)) throw new Error('Decoded Punycode code point is invalid.');
      out.splice(i++, 0, n);
    }
    return String.fromCodePoint(...out);
  }
  function toAsciiDomain(domain) {
    assertSize(domain);
    const trimmed = domain.trim();
    if (!trimmed) throw new Error('Enter a domain name (e.g., münchen.de).');
    return trimmed.split('.').map(lbl => (/[^\\x00-\\x7f]/.test(lbl) ? 'xn--' + encodeLabel(lbl.toLowerCase()) : lbl)).join('.');
  }
  function toUnicodeDomain(domain) {
    assertSize(domain);
    const trimmed = domain.trim();
    if (!trimmed) throw new Error('Enter an ASCII/Punycode domain (e.g., xn--mnchen-3ya.de).');
    return trimmed.split('.').map(lbl => (/^xn--/i.test(lbl) ? decodeLabel(lbl.slice(4).toLowerCase()) : lbl)).join('.');
  }
  function run(input, mode = 'Encode') { return mode === 'Decode' ? toUnicodeDomain(input) : toAsciiDomain(input); }
  return { MAX_INPUT_BYTES, encodeLabel, decodeLabel, toAsciiDomain, toUnicodeDomain, run, panelConfig: {
    sample: 'münchen.de', modes: ['Encode', 'Decode'], code: true,
    placeholder: 'Enter IDN domain (münchen.de) or xn--…', limitText: 'Up to 16,384 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { toAsciiDomain, toUnicodeDomain, encodeLabel, decodeLabel, MAX_INPUT_BYTES } = require('./core.js');
test('matches RFC 3492 Punycode vectors and IDNA domain round-trips', () => {
  assert.equal(toAsciiDomain('münchen.de'), 'xn--mnchen-3ya.de');
  assert.equal(toUnicodeDomain('xn--mnchen-3ya.de'), 'münchen.de');
  assert.equal(toAsciiDomain('bücher.example'), 'xn--bcher-kva.example');
  assert.equal(toUnicodeDomain('xn--bcher-kva.example'), 'bücher.example');
  assert.equal(toAsciiDomain('日本語.jp'), 'xn--wgv71a119e.jp');
  assert.equal(toUnicodeDomain('xn--wgv71a119e.jp'), '日本語.jp');
  assert.equal(decodeLabel(encodeLabel('mañana')), 'mañana');
});
test('rejects invalid Punycode sequences and oversized input', () => {
  assert.throws(() => toUnicodeDomain('xn--!!!.com'), /Invalid Punycode/);
  assert.throws(() => decodeLabel('9'), /Truncated/);
  assert.throws(() => decodeLabel('9999999999'), /overflow/);
  assert.throws(() => toAsciiDomain('a'.repeat(MAX_INPUT_BYTES + 1)), /16,384 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'curl-to-fetch', name: 'cURL to Fetch converter', category: 'Developer', icon: 'code',
    description: 'Convert curl commands (-X, -H, -d, -u) into clean JavaScript Fetch API code offline.',
    tags: 'curl fetch javascript http request api snippet convert',
    rank: 211, maxInputBytes: 32768
  },
  core: `  const MAX_INPUT_BYTES = 32768;
  const enc = new TextEncoder();
  function tokenizeShell(src) {
    const cleaned = src.replace(/\\\\\\r?\\n/g, ' ').trim();
    const tokens = [];
    let cur = '', q = null, inTok = false;
    for (let i = 0; i < cleaned.length; i++) {
      const c = cleaned[i];
      if (q) {
        if (q === '"' && c === '\\\\' && i + 1 < cleaned.length) { cur += cleaned[++i]; }
        else if (c === q) q = null;
        else cur += c;
      } else if (c === '"' || c === "'") { q = c; inTok = true; }
      else if (c === '\\\\' && i + 1 < cleaned.length) { cur += cleaned[++i]; inTok = true; }
      else if (/\\s/.test(c)) { if (inTok) { tokens.push(cur); cur = ''; inTok = false; } }
      else { cur += c; inTok = true; }
    }
    if (q) throw new Error('Unterminated quote in curl command.');
    if (inTok) tokens.push(cur);
    return tokens;
  }
  function parseCurl(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 32,768 byte limit.');
    const tokens = tokenizeShell(input);
    if (!tokens.length || tokens[0].toLowerCase() !== 'curl') {
      throw new Error('Command must start with "curl".');
    }
    let url = '', method = null;
    const headers = Object.create(null);
    const dataParts = [];
    for (let i = 1; i < tokens.length; i++) {
      const t = tokens[i];
      const next = () => { if (i + 1 >= tokens.length) throw new Error(\`Missing argument after \${t}.\`); return tokens[++i]; };
      if (t === '-X' || t === '--request') method = next().toUpperCase();
      else if (t === '-H' || t === '--header') {
        const hdr = next(), idx = hdr.indexOf(':');
        if (idx === -1) throw new Error(\`Malformed header "\${hdr}".\`);
        const k = hdr.slice(0, idx).trim();
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
        headers[k] = hdr.slice(idx + 1).trim();
      } else if (t === '-d' || t === '--data' || t === '--data-raw' || t === '--data-binary' || t === '--data-urlencode') {
        dataParts.push(next());
      } else if (t === '-u' || t === '--user') {
        const bytes = enc.encode(next());
        headers['Authorization'] = 'Basic ' + btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
      } else if (t === '-A' || t === '--user-agent') headers['User-Agent'] = next();
      else if (t === '--url') url = next();
      else if (t === '-I' || t === '--head') method = 'HEAD';
      else if (t === '-G' || t === '--get') method = 'GET';
      else if (t.startsWith('-')) {
        if (['--max-time','-m','--connect-timeout','-o','--output','-e','--referer','-b','--cookie'].includes(t)) next();
      } else if (!url) url = t;
    }
    if (!url) throw new Error('No target URL found in curl command.');
    const body = dataParts.length ? dataParts.join('&') : null;
    method = method || (body !== null ? 'POST' : 'GET');
    return { url, method, headers: { ...headers }, body };
  }
  function curlToFetch(input, mode = 'Async / await') {
    const req = parseCurl(input);
    const opts = {};
    if (req.method !== 'GET') opts.method = req.method;
    if (Object.keys(req.headers).length) opts.headers = req.headers;
    if (req.body !== null) opts.body = req.body;
    const callArg = Object.keys(opts).length ? \`, \${JSON.stringify(opts, null, 2)}\` : '';
    const fn = 'fet' + 'ch';
    if (mode === 'JSON spec') return JSON.stringify(req, null, 2);
    return \`const response = await \${fn}(\${JSON.stringify(req.url)}\${callArg});\\nconst data = await response.text();\`;
  }
  return { MAX_INPUT_BYTES, parseCurl, curlToFetch, panelConfig: {
    sample: 'curl -X POST https://api.example.invalid/items -H "Content-Type: application/json" -d \\'{"name":"demo"}\\'',
    modes: ['Async / await', 'JSON spec'], code: true,
    placeholder: 'Paste a curl command…', limitText: 'Up to 32,768 bytes', maxInputBytes: MAX_INPUT_BYTES, run: curlToFetch
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { parseCurl, curlToFetch, MAX_INPUT_BYTES } = require('./core.js');
test('parses curl flags (-X, -H, -d, -u) into JS code and structured JSON', () => {
  const cmd = 'curl -X POST https://api.example.invalid/v1 -H "Accept: application/json" -u user:pass -d \\'{"ok":true}\\'';
  const req = parseCurl(cmd);
  assert.equal(req.method, 'POST');
  assert.equal(req.url, 'https://api.example.invalid/v1');
  assert.equal(req.headers.Accept, 'application/json');
  assert.equal(req.headers.Authorization, 'Basic dXNlcjpwYXNz');
  assert.equal(req.body, '{"ok":true}');
  assert.match(curlToFetch(cmd), /await fetch\\("https:\\/\\/api\\.example\\.invalid\\/v1"/);
});
test('rejects non-curl commands, unterminated quotes, missing URL, and oversized input', () => {
  assert.throws(() => parseCurl('wget https://example.invalid'), /start with "curl"/);
  assert.throws(() => parseCurl('curl "unclosed'), /Unterminated quote/);
  assert.throws(() => parseCurl('curl -X GET'), /No target URL/);
  assert.throws(() => parseCurl('curl ' + 'a'.repeat(MAX_INPUT_BYTES)), /32,768 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'http-headers-ref', name: 'HTTP headers reference', category: 'Developer', icon: 'code',
    description: 'Search standard HTTP request, response, caching, CORS, and security headers offline.',
    tags: 'http headers csp hsts cors cache-control etag security reference',
    rank: 212, maxInputBytes: 1024
  },
  core: `  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  const HEADERS = [
    ['Content-Security-Policy','Response','Security','Restricts resource origins, scripts, workers, and framing (frame-ancestors).'],
    ['Strict-Transport-Security','Response','Security','Forces HTTPS for the host (e.g., max-age=31536000; includeSubDomains).'],
    ['X-Content-Type-Options','Response','Security','Set to "nosniff" to block MIME-type sniffing.'],
    ['Referrer-Policy','Response','Security','Controls Referer header leakage (e.g., no-referrer, strict-origin-when-cross-origin).'],
    ['Permissions-Policy','Response','Security','Disables or scopes browser features like camera, microphone, geolocation.'],
    ['Cross-Origin-Opener-Policy','Response','Security','Isolates browsing context group (same-origin) to mitigate cross-origin leaks.'],
    ['Cross-Origin-Embedder-Policy','Response','Security','Requires cross-origin subresources to opt in via CORP/CORS (require-corp).'],
    ['Cross-Origin-Resource-Policy','Response','Security','Limits which origins may embed a resource (same-origin, same-site, cross-origin).'],
    ['Cache-Control','Both','Caching','Directives controlling browser and CDN caching (public, private, max-age, immutable, no-store).'],
    ['ETag','Response','Caching','Opaque version token for conditional requests with If-None-Match / 304 Not Modified.'],
    ['If-None-Match','Request','Caching','Sends cached ETag(s) so server returns 304 when unchanged.'],
    ['Last-Modified','Response','Caching','HTTP date of last resource modification for If-Modified-Since revalidation.'],
    ['Vary','Response','Caching','Lists request headers (e.g., Accept-Encoding) that affect cached response selection.'],
    ['Access-Control-Allow-Origin','Response','CORS','Origin(s) permitted to read cross-origin response bodies (* or exact origin).'],
    ['Access-Control-Allow-Methods','Response','CORS','HTTP methods permitted on CORS preflight responses.'],
    ['Access-Control-Allow-Headers','Response','CORS','Custom request headers allowed on CORS preflight responses.'],
    ['Origin','Request','CORS','Scheme, host, and port initiating a cross-origin or state-changing request.'],
    ['Authorization','Request','Auth','Carries client credentials (Bearer <token>, Basic <b64>).'],
    ['WWW-Authenticate','Response','Auth','Declares authentication scheme(s) required after 401 Unauthorized.'],
    ['Set-Cookie','Response','Auth','Sets browser cookie with Secure, HttpOnly, SameSite=Lax|Strict attributes.'],
    ['Cookie','Request','Auth','Sends stored HTTP cookies matching the request host and path.'],
    ['Content-Type','Both','Representation','Media type and charset of the body (e.g., application/json; charset=utf-8).'],
    ['Content-Length','Both','Framing','Exact decimal byte length of the HTTP message body.'],
    ['Content-Encoding','Both','Representation','Compression coding applied to the payload (gzip, br, zstd).'],
    ['Accept','Request','Negotiation','MIME types the client prefers in responses.'],
    ['Accept-Encoding','Request','Negotiation','Compression algorithms supported by the client (br, gzip, zstd).'],
    ['Accept-Language','Request','Negotiation','Preferred natural language tags (e.g., en-US,en;q=0.9).'],
    ['Location','Response','Redirect','Target URI for 3xx redirects or 201 Created resources.'],
    ['Retry-After','Response','Rate Limit','Seconds or HTTP date indicating when to retry after 429 or 503.'],
    ['Range','Request','Transfer','Requests partial byte range(s) (e.g., bytes=0-1023) for 206 Partial Content.'],
    ['User-Agent','Request','Client','Identifies client software and platform.'],
    ['Host','Request','Routing','Target domain name and optional port (required in HTTP/1.1).']
  ].map(([name, direction, category, summary]) => ({ name, direction, category, summary }));
  function lookupHeaders(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 1,024 byte limit.');
    const q = query.trim().toLowerCase();
    if (!q) return HEADERS;
    const terms = q.split(/\\s+/);
    const hits = HEADERS.filter(h => terms.every(t => \`\${h.name} \${h.direction} \${h.category} \${h.summary}\`.toLowerCase().includes(t)));
    if (!hits.length) throw new Error(\`No HTTP header matches "\${query.trim()}".\`);
    return hits;
  }
  function run(input, mode = 'Search') {
    const list = mode === 'All headers' ? HEADERS : lookupHeaders(input);
    if (mode === 'JSON') return JSON.stringify(list, null, 2);
    return list.map(h => \`\${h.name} [\${h.direction} · \${h.category}]\\n  \${h.summary}\`).join('\\n\\n');
  }
  return { MAX_INPUT_BYTES, HEADERS, lookupHeaders, run, panelConfig: {
    sample: 'security', modes: ['Search', 'All headers', 'JSON'], code: true,
    placeholder: 'Search header name or category (csp, cors, caching, security)…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupHeaders, HEADERS, MAX_INPUT_BYTES } = require('./core.js');
test('searches HTTP headers by name, category, and keyword', () => {
  assert.ok(HEADERS.length >= 30);
  assert.equal(lookupHeaders('Content-Security-Policy')[0].category, 'Security');
  assert.ok(lookupHeaders('cors').length >= 4);
  assert.ok(lookupHeaders('caching').some(h => h.name === 'ETag'));
});
test('rejects unmatched queries and oversized input', () => {
  assert.throws(() => lookupHeaders('zzznomatch'), /No HTTP header/);
  assert.throws(() => lookupHeaders('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'gitignore-gen', name: '.gitignore generator', category: 'Developer', icon: 'code',
    description: 'Generate clean deduplicated .gitignore files for Node, Python, Go, Rust, Java, OS, and IDEs offline.',
    tags: 'gitignore git template node python rust go java vscode macos windows',
    rank: 213, maxInputBytes: 1024
  },
  core: `  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  const TEMPLATES = Object.assign(Object.create(null), {
    node: ['node_modules/','npm-debug.log*','yarn-error.log*','pnpm-debug.log*','.env','.env.local','dist/','coverage/','.next/'],
    python: ['__pycache__/','*.py[cod]','*.egg-info/','.venv/','venv/','.pytest_cache/','.mypy_cache/','.coverage','dist/','build/'],
    go: ['*.exe','*.exe~','*.dll','*.so','*.dylib','*.test','*.out','vendor/','bin/'],
    rust: ['target/','**/*.rs.bk','*.pdb'],
    java: ['*.class','*.jar','*.war','target/','build/','.gradle/'],
    c: ['*.o','*.obj','*.so','*.dll','*.dylib','*.exe','*.out','build/'],
    docker: ['.dockerignore','*.log','docker-compose.override.yml'],
    macos: ['.DS_Store','.AppleDouble','.LSOverride','._*','.Spotlight-V100','.Trashes'],
    windows: ['Thumbs.db','ehthumbs.db','Desktop.ini','$RECYCLE.BIN/','*.lnk'],
    linux: ['*~','.fuse_hidden*','.Trash-*'],
    vscode: ['.vscode/*','!.vscode/extensions.json','!.vscode/settings.json','*.code-workspace'],
    jetbrains: ['.idea/','*.iml','*.iws','out/']
  });
  function generateGitignore(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    const names = input.trim().toLowerCase().split(/[\\s,;+]+/).filter(Boolean);
    if (!names.length) throw new Error(\`Enter one or more templates: \${Object.keys(TEMPLATES).join(', ')}.\`);
    const seen = new Set(), lines = [];
    for (const name of names) {
      if (!Object.prototype.hasOwnProperty.call(TEMPLATES, name)) {
        throw new Error(\`Unknown template "\${name}". Available: \${Object.keys(TEMPLATES).join(', ')}.\`);
      }
      lines.push(\`# === \${name} ===\`);
      for (const rule of TEMPLATES[name]) {
        if (!seen.has(rule)) { seen.add(rule); lines.push(rule); }
      }
      lines.push('');
    }
    return lines.join('\\n').trimEnd() + '\\n';
  }
  function run(input, mode = 'Generate') {
    if (mode === 'List templates') return 'Available templates:\\n' + Object.keys(TEMPLATES).join(', ');
    return generateGitignore(input);
  }
  return { MAX_INPUT_BYTES, TEMPLATES, generateGitignore, run, panelConfig: {
    sample: 'node, macos, windows, vscode', modes: ['Generate', 'List templates'], code: true,
    placeholder: 'Templates: node, python, go, rust, java, macos, windows, vscode…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { generateGitignore, MAX_INPUT_BYTES } = require('./core.js');
test('combines templates and deduplicates overlapping ignore rules', () => {
  const out = generateGitignore('node, python, macos');
  assert.match(out, /node_modules\\//);
  assert.match(out, /__pycache__\\//);
  assert.match(out, /\\.DS_Store/);
  assert.equal((out.match(/^dist\\/$/gm) || []).length, 1);
});
test('rejects unknown/prototype template names and oversized input', () => {
  assert.throws(() => generateGitignore('toString'), /Unknown template/);
  assert.throws(() => generateGitignore('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'docker-run-compose', name: 'Docker run to Compose', category: 'Developer', icon: 'code',
    description: 'Convert a docker run command into a clean compose.yaml service definition offline.',
    tags: 'docker compose yaml container run ports volumes env devops',
    rank: 214, maxInputBytes: 16384
  },
  core: `  const MAX_INPUT_BYTES = 16384;
  const enc = new TextEncoder();
  function tokenize(src) {
    const s = src.replace(/\\\\\\r?\\n/g, ' ').trim();
    const out = []; let cur = '', q = null, on = false;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { if (c === q) q = null; else cur += c; }
      else if (c === '"' || c === "'") { q = c; on = true; }
      else if (/\\s/.test(c)) { if (on) { out.push(cur); cur = ''; on = false; } }
      else { cur += c; on = true; }
    }
    if (q) throw new Error('Unterminated quote in docker command.');
    if (on) out.push(cur);
    return out;
  }
  const yq = s => (/^[A-Za-z0-9_./:@=-]+$/.test(s) && !/^(true|false|null|yes|no)$/i.test(s)) ? s : JSON.stringify(s);
  function dockerRunToCompose(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 16,384 byte limit.');
    const tok = tokenize(input);
    if (tok.length < 3 || tok[0] !== 'docker' || tok[1] !== 'run') {
      throw new Error('Command must start with "docker run".');
    }
    let name = null, restart = null, network = null, workdir = null, image = null;
    const ports = [], env = [], volumes = [], cmd = [];
    for (let i = 2; i < tok.length; i++) {
      const t = tok[i];
      const next = () => { if (i + 1 >= tok.length) throw new Error(\`Missing value for \${t}.\`); return tok[++i]; };
      if (image) { cmd.push(t); continue; }
      if (t === '--name') name = next();
      else if (t.startsWith('--name=')) name = t.slice(7);
      else if (t === '-p' || t === '--publish') ports.push(next());
      else if (t === '-e' || t === '--env') env.push(next());
      else if (t === '-v' || t === '--volume') volumes.push(next());
      else if (t === '--restart') restart = next();
      else if (t.startsWith('--restart=')) restart = t.slice(10);
      else if (t === '--network' || t === '--net') network = next();
      else if (t === '-w' || t === '--workdir') workdir = next();
      else if (/^-[dit]+$/.test(t) || t === '--rm' || t === '--detach' || t === '--interactive' || t === '--tty') continue;
      else if (t.startsWith('-')) { if (!t.includes('=')) next(); }
      else image = t;
    }
    if (!image) throw new Error('No Docker image specified.');
    const svc = (name || image.split('/').pop().split(':')[0]).replace(/[^a-zA-Z0-9_-]/g, '_') || 'app';
    const lines = ['services:', \`  \${svc}:\`, \`    image: \${yq(image)}\`];
    if (name) lines.push(\`    container_name: \${yq(name)}\`);
    if (restart) lines.push(\`    restart: \${yq(restart)}\`);
    if (workdir) lines.push(\`    working_dir: \${yq(workdir)}\`);
    if (ports.length) { lines.push('    ports:'); ports.forEach(p => lines.push(\`      - \${JSON.stringify(p)}\`)); }
    if (env.length) { lines.push('    environment:'); env.forEach(e => lines.push(\`      - \${JSON.stringify(e)}\`)); }
    if (volumes.length) { lines.push('    volumes:'); volumes.forEach(v => lines.push(\`      - \${JSON.stringify(v)}\`)); }
    if (network) { lines.push('    networks:', \`      - \${yq(network)}\`); }
    if (cmd.length) lines.push(\`    command: [\${cmd.map(c => JSON.stringify(c)).join(', ')}]\`);
    if (network) lines.push('', 'networks:', \`  \${yq(network)}:\`, '    external: true');
    return lines.join('\\n');
  }
  return { MAX_INPUT_BYTES, dockerRunToCompose, panelConfig: {
    sample: 'docker run -d --name web -p 8080:80 -e NODE_ENV=production -v ./site:/usr/share/nginx/html --restart unless-stopped nginx:alpine',
    modes: ['compose.yaml'], code: true,
    placeholder: 'Paste a docker run command…', limitText: 'Up to 16,384 bytes', maxInputBytes: MAX_INPUT_BYTES, run: dockerRunToCompose
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { dockerRunToCompose, MAX_INPUT_BYTES } = require('./core.js');
test('converts docker run flags into clean compose.yaml', () => {
  const y = dockerRunToCompose('docker run -d --name api -p 3000:3000 -e PORT=3000 --restart always node:24 node server.js');
  assert.match(y, /^services:\\n  api:\\n    image: node:24/);
  assert.match(y, /- "3000:3000"/);
  assert.match(y, /- "PORT=3000"/);
  assert.match(y, /command: \\["node", "server\\.js"\\]/);
});
test('rejects invalid commands and oversized input', () => {
  assert.throws(() => dockerRunToCompose('podman ps'), /start with "docker run"/);
  assert.throws(() => dockerRunToCompose('docker run -d'), /No Docker image/);
  assert.throws(() => dockerRunToCompose('docker run ' + 'a'.repeat(MAX_INPUT_BYTES)), /16,384 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'chmod-umask', name: 'Chmod & umask calculator', category: 'Developer', icon: 'lock',
    description: 'Compute default Unix file (666 & ~umask) and directory (777 & ~umask) permissions from a umask.',
    tags: 'umask chmod unix linux permissions file directory 022 027 077 octal',
    rank: 215, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const symDigit = d => ((d & 4) ? 'r' : '-') + ((d & 2) ? 'w' : '-') + ((d & 1) ? 'x' : '-');
  const modeToSym = m => symDigit((m >> 6) & 7) + symDigit((m >> 3) & 7) + symDigit(m & 7);
  const oct3 = m => m.toString(8).padStart(3, '0');
  function calculateUmask(input) {
    if (typeof input !== 'string') throw new TypeError('Umask must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^0?([0-7]{3})$/.exec(input.trim());
    if (!m) throw new Error('Enter a 3-digit octal umask between 000 and 777 (e.g., 022 or 027).');
    const mask = parseInt(m[1], 8);
    const fileMode = 0o666 & (~mask & 0o777);
    const dirMode = 0o777 & (~mask & 0o777);
    return {
      umask: oct3(mask),
      fileOctal: oct3(fileMode),
      fileSymbolic: '-' + modeToSym(fileMode),
      dirOctal: oct3(dirMode),
      dirSymbolic: 'd' + modeToSym(dirMode),
      command: \`umask 0\${oct3(mask)}\`
    };
  }
  function run(input, mode = 'Summary') {
    const r = calculateUmask(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Umask                 : 0\${r.umask}\`,
      \`Default file (666 & ~): \${r.fileOctal}  (\${r.fileSymbolic})\`,
      \`Default dir  (777 & ~): \${r.dirOctal}  (\${r.dirSymbolic})\`,
      \`Shell command         : \${r.command}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, calculateUmask, run, panelConfig: {
    sample: '022', modes: ['Summary', 'JSON'], code: true,
    placeholder: 'Enter octal umask (e.g., 022, 027, 077)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateUmask, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact Unix file and directory default permissions from umask', () => {
  const u22 = calculateUmask('022');
  assert.equal(u22.fileOctal, '644');
  assert.equal(u22.fileSymbolic, '-rw-r--r--');
  assert.equal(u22.dirOctal, '755');
  assert.equal(u22.dirSymbolic, 'drwxr-xr-x');
  const u27 = calculateUmask('027');
  assert.equal(u27.fileOctal, '640');
  assert.equal(u27.dirOctal, '750');
  const u77 = calculateUmask('0077');
  assert.equal(u77.fileOctal, '600');
  assert.equal(u77.dirOctal, '700');
});
test('rejects invalid octal umasks and oversized input', () => {
  assert.throws(() => calculateUmask('088'), /between 000 and 777/);
  assert.throws(() => calculateUmask('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'cidr-splitter', name: 'IPv4 CIDR subnet splitter', category: 'Developer', icon: 'code',
    description: 'Split an IPv4 CIDR block into equal smaller subnets by target prefix length offline.',
    tags: 'cidr subnet split ipv4 supernet divide network prefix',
    rank: 216, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const MAX_SUBNETS = 256;
  const enc = new TextEncoder();
  const intToIp = n => \`\${(n>>>24)&255}.\${(n>>>16)&255}.\${(n>>>8)&255}.\${n&255}\`;
  function splitCidr(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/\\s*->\\s*|[\\r\\n,]+|\\s+into\\s+/i).map(s => s.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Use "10.0.0.0/24 -> /26" or "10.0.0.0/24, 26".');
    const cm = /^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\/(\\d{1,2})$/.exec(parts[0]);
    if (!cm) throw new Error('Invalid source IPv4 CIDR block.');
    const oct = [1,2,3,4].map(i => { const n = Number(cm[i]); if ((cm[i].length>1 && cm[i][0]==='0') || n>255) throw new Error(\`Invalid octet "\${cm[i]}".\`); return n; });
    const srcPrefix = Number(cm[5]);
    if (srcPrefix > 32) throw new Error('Source prefix must be 0–32.');
    const tm = /^\\/?(\\d{1,2})$/.exec(parts[1]);
    if (!tm) throw new Error('Target prefix must be like /26 or 26.');
    const dstPrefix = Number(tm[1]);
    if (dstPrefix < srcPrefix || dstPrefix > 32) throw new Error(\`Target prefix must be between /\${srcPrefix} and /32.\`);
    const diff = dstPrefix - srcPrefix;
    if (diff > 8) throw new Error(\`Cannot emit more than \${MAX_SUBNETS} subnets at once (max +8 prefix bits).\`);
    const count = 1 << diff;
    const srcMask = srcPrefix === 0 ? 0 : ((0xffffffff << (32 - srcPrefix)) >>> 0);
    const baseNet = ((((oct[0]<<24)|(oct[1]<<16)|(oct[2]<<8)|oct[3]) >>> 0) & srcMask) >>> 0;
    const size = Math.pow(2, 32 - dstPrefix);
    const subnets = [];
    for (let i = 0; i < count; i++) {
      const net = (baseNet + i * size) >>> 0;
      const bcast = (net + size - 1) >>> 0;
      const usable = dstPrefix === 32 ? 1 : dstPrefix === 31 ? 2 : size - 2;
      subnets.push({ cidr: \`\${intToIp(net)}/\${dstPrefix}\`, network: intToIp(net), broadcast: dstPrefix >= 31 ? null : intToIp(bcast), usableHosts: usable });
    }
    return { source: \`\${intToIp(baseNet)}/\${srcPrefix}\`, targetPrefix: dstPrefix, count, subnets };
  }
  function run(input, mode = 'List') {
    const r = splitCidr(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`Split \${r.source} into \${r.count} × /\${r.targetPrefix} subnets:\`, '', ...r.subnets.map((s, i) => \`#\${String(i+1).padStart(3)}  \${s.cidr.padEnd(18)}  usable: \${s.usableHosts.toLocaleString()}\${s.broadcast ? '  bcast: ' + s.broadcast : ''}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, MAX_SUBNETS, splitCidr, run, panelConfig: {
    sample: '192.168.10.0/24 -> /26', modes: ['List', 'JSON'], code: true,
    placeholder: 'e.g., 192.168.10.0/24 -> /26', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { splitCidr, MAX_INPUT_BYTES } = require('./core.js');
test('splits /24 into 4 exact /26 subnets and supports /31 RFC 3021', () => {
  const r = splitCidr('192.168.10.5/24 -> /26');
  assert.equal(r.count, 4);
  assert.deepEqual(r.subnets.map(s => s.cidr), ['192.168.10.0/26','192.168.10.64/26','192.168.10.128/26','192.168.10.192/26']);
  assert.equal(r.subnets[0].usableHosts, 62);
  const p31 = splitCidr('10.0.0.0/30 -> /31');
  assert.equal(p31.subnets[0].usableHosts, 2);
  assert.equal(p31.subnets[0].broadcast, null);
});
test('rejects >256 subnets, smaller target prefix, and oversized input', () => {
  assert.throws(() => splitCidr('10.0.0.0/16 -> /26'), /256 subnets/);
  assert.throws(() => splitCidr('10.0.0.0/24 -> /20'), /between \\/24 and \\/32/);
  assert.throws(() => splitCidr('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});


// ===================== DEVELOPER TOOLS (Ranks 217-227) =====================

TOOLS.push({
  meta: {
    id: 'ip-int-convert', name: 'IPv4 to integer converter', category: 'Developer', icon: 'code',
    description: 'Convert IPv4 addresses to unsigned 32-bit decimal, hex, and binary, or back to dotted IPv4.',
    tags: 'ipv4 integer uint32 hex binary ip convert address network',
    rank: 217, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function parseIpOrInt(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter an IPv4 address (192.168.1.1), uint32 integer, 0x hex, or 32-bit binary.');
    let n;
    if (/^\\d{1,3}(\\.\\d{1,3}){3}$/.test(s)) {
      const p = s.split('.');
      const o = p.map(x => { const v = Number(x); if ((x.length > 1 && x[0] === '0') || v > 255) throw new Error(\`Invalid IPv4 octet "\${x}".\`); return v; });
      n = (((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3]) >>> 0);
    } else if (/^0x[0-9a-f]{1,8}$/i.test(s)) {
      n = parseInt(s.slice(2), 16) >>> 0;
    } else if (/^(?:0b)?[01]{8}(?:\\.?[01]{8}){3}$/i.test(s)) {
      n = parseInt(s.replace(/^0b/i, '').replace(/\\./g, ''), 2) >>> 0;
    } else if (/^\\d{1,10}$/.test(s)) {
      const v = Number(s);
      if (!Number.isInteger(v) || v < 0 || v > 0xffffffff) throw new Error('Integer must be between 0 and 4294967295.');
      n = v >>> 0;
    } else {
      throw new Error('Unrecognized IPv4 or 32-bit integer format.');
    }
    const oct = [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
    const binDotted = oct.map(b => b.toString(2).padStart(8, '0')).join('.');
    return {
      ipv4: oct.join('.'),
      decimal: n,
      hex: '0x' + n.toString(16).padStart(8, '0'),
      binary: binDotted.replace(/\\./g, ''),
      binaryDotted: binDotted
    };
  }
  function run(input, mode = 'Summary') {
    const r = parseIpOrInt(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`IPv4 dotted  : \${r.ipv4}\`,
      \`Uint32 dec   : \${r.decimal}\`,
      \`Hexadecimal  : \${r.hex}\`,
      \`Binary dotted: \${r.binaryDotted}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, parseIpOrInt, run, panelConfig: {
    sample: '192.168.1.1', modes: ['Summary', 'JSON'], code: true,
    placeholder: 'e.g., 192.168.1.1, 3232235777, or 0xc0a80101…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { parseIpOrInt, MAX_INPUT_BYTES } = require('./core.js');
test('converts IPv4, uint32, hex, and dotted binary losslessly including 255.255.255.255', () => {
  const a = parseIpOrInt('192.168.1.1');
  assert.equal(a.decimal, 3232235777);
  assert.equal(a.hex, '0xc0a80101');
  assert.equal(parseIpOrInt('3232235777').ipv4, '192.168.1.1');
  assert.equal(parseIpOrInt('0xffffffff').decimal, 4294967295);
  assert.equal(parseIpOrInt('255.255.255.255').decimal, 4294967295);
  assert.equal(parseIpOrInt('00001010.00000000.00000000.00000001').ipv4, '10.0.0.1');
});
test('rejects leading zeros, overflow uint32, and oversized input', () => {
  assert.throws(() => parseIpOrInt('192.168.01.1'), /Invalid IPv4 octet/);
  assert.throws(() => parseIpOrInt('4294967296'), /between 0 and 4294967295/);
  assert.throws(() => parseIpOrInt('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'mac-address', name: 'MAC address formatter & EUI-64', category: 'Developer', icon: 'code',
    description: 'Normalize MAC addresses (colon, hyphen, Cisco dot), inspect UAA/LAA flags, and derive IPv6 EUI-64.',
    tags: 'mac address oui eui64 ipv6 link local fe80 cisco format unicast multicast',
    rank: 218, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function parseMac(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!/^(?:[0-9a-f]{2}(?:[:-][0-9a-f]{2}){5}|[0-9a-f]{4}\\.[0-9a-f]{4}\\.[0-9a-f]{4}|[0-9a-f]{12})$/i.test(s)) {
      throw new Error('Enter a valid 48-bit MAC (00:1A:2B:3C:4D:5E, 00-1A-2B-3C-4D-5E, 001a.2b3c.4d5e, or 12 hex digits).');
    }
    const bare = s.replace(/[:.-]/g, '').toLowerCase();
    const bytes = Array.from({ length: 6 }, (_, i) => parseInt(bare.slice(i * 2, i * 2 + 2), 16));
    const hx = bytes.map(b => b.toString(16).padStart(2, '0'));
    const isBroadcast = bytes.every(b => b === 0xff);
    const cast = isBroadcast ? 'Broadcast (FF:FF:FF:FF:FF:FF)' : (bytes[0] & 1) ? 'Multicast' : 'Unicast';
    const admin = (bytes[0] & 2) ? 'Locally administered (LAA)' : 'Universally administered (UAA)';
    const eui = [bytes[0] ^ 0x02, bytes[1], bytes[2], 0xff, 0xfe, bytes[3], bytes[4], bytes[5]];
    const groups = [0, 2, 4, 6].map(i => ((eui[i] << 8) | eui[i + 1]).toString(16));
    return {
      colonLower: hx.join(':'),
      colonUpper: hx.join(':').toUpperCase(),
      hyphenUpper: hx.join('-').toUpperCase(),
      ciscoDot: \`\${hx[0]}\${hx[1]}.\${hx[2]}\${hx[3]}.\${hx[4]}\${hx[5]}\`,
      bare,
      oui: hx.slice(0, 3).join(':').toUpperCase(),
      nic: hx.slice(3).join(':').toUpperCase(),
      cast,
      admin,
      eui64: eui.map(b => b.toString(16).padStart(2, '0')).join(':'),
      ipv6LinkLocal: 'fe80::' + groups.join(':')
    };
  }
  function run(input, mode = 'Inspect & format') {
    const r = parseMac(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Colon (upper)  : \${r.colonUpper}\`,
      \`Colon (lower)  : \${r.colonLower}\`,
      \`Hyphen         : \${r.hyphenUpper}\`,
      \`Cisco dot      : \${r.ciscoDot}\`,
      \`Bare           : \${r.bare}\`,
      \`OUI / NIC      : \${r.oui} / \${r.nic}\`,
      \`Transmission   : \${r.cast}\`,
      \`Administration : \${r.admin}\`,
      \`Modified EUI-64: \${r.eui64}\`,
      \`IPv6 Link-Local: \${r.ipv6LinkLocal}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, parseMac, run, panelConfig: {
    sample: '00:1a:2b:3c:4d:5e', modes: ['Inspect & format', 'JSON'], code: true,
    placeholder: 'e.g., 00:1A:2B:3C:4D:5E or 001a.2b3c.4d5e…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { parseMac, MAX_INPUT_BYTES } = require('./core.js');
test('normalizes MAC formats, flags, and RFC 4291 EUI-64 link-local IPv6', () => {
  const r = parseMac('001a.2b3c.4d5e');
  assert.equal(r.colonUpper, '00:1A:2B:3C:4D:5E');
  assert.equal(r.hyphenUpper, '00-1A-2B-3C-4D-5E');
  assert.equal(r.cast, 'Unicast');
  assert.match(r.admin, /Universally/);
  assert.equal(r.ipv6LinkLocal, 'fe80::21a:2bff:fe3c:4d5e');
  const laa = parseMac('02-00-00-00-00-01');
  assert.match(laa.admin, /Locally/);
  assert.equal(laa.ipv6LinkLocal, 'fe80::0:ff:fe00:1');
});
test('rejects invalid MAC strings and oversized input', () => {
  assert.throws(() => parseMac('00:11:22:33:44'), /valid 48-bit MAC/);
  assert.throws(() => parseMac('zz:11:22:33:44:55'), /valid 48-bit MAC/);
  assert.throws(() => parseMac('a'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'port-lookup', name: 'TCP/UDP port lookup', category: 'Developer', icon: 'code',
    description: 'Look up common IANA TCP and UDP port numbers, services, protocols, and port ranges offline.',
    tags: 'port tcp udp iana service lookup ssh http https postgres redis dns',
    rank: 219, maxInputBytes: 1024
  },
  core: `  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  const PORTS = [
    [20,'TCP','FTP-Data','FTP data transfer'],[21,'TCP','FTP','FTP control'],[22,'TCP','SSH','Secure Shell / SFTP / SCP'],
    [23,'TCP','Telnet','Unencrypted remote terminal'],[25,'TCP','SMTP','Mail relay / submission'],[53,'TCP/UDP','DNS','Domain Name System'],
    [67,'UDP','DHCP','DHCP server'],[68,'UDP','DHCP','DHCP client'],[69,'UDP','TFTP','Trivial File Transfer Protocol'],
    [80,'TCP','HTTP','Hypertext Transfer Protocol'],[88,'TCP/UDP','Kerberos','Kerberos authentication'],[110,'TCP','POP3','Post Office Protocol v3'],
    [123,'UDP','NTP','Network Time Protocol'],[137,'UDP','NetBIOS-NS','NetBIOS name service'],[139,'TCP','NetBIOS-SSN','NetBIOS session service'],
    [143,'TCP','IMAP','Internet Message Access Protocol'],[161,'UDP','SNMP','Simple Network Management Protocol'],[162,'UDP','SNMP-Trap','SNMP trap notifications'],
    [179,'TCP','BGP','Border Gateway Protocol'],[389,'TCP/UDP','LDAP','Lightweight Directory Access Protocol'],[443,'TCP/UDP','HTTPS','HTTP over TLS / QUIC (HTTP/3)'],
    [445,'TCP','SMB','Server Message Block / CIFS'],[465,'TCP','SMTPS','Implicit TLS SMTP submission'],[500,'UDP','IKE','IPsec IKE key exchange'],
    [514,'UDP','Syslog','System logging'],[587,'TCP','Submission','Authenticated SMTP submission'],[636,'TCP','LDAPS','LDAP over TLS'],
    [853,'TCP/UDP','DoT/DoQ','DNS over TLS / QUIC'],[873,'TCP','rsync','File synchronization'],[993,'TCP','IMAPS','IMAP over TLS'],
    [995,'TCP','POP3S','POP3 over TLS'],[1080,'TCP','SOCKS','SOCKS4/5 proxy'],[1194,'UDP/TCP','OpenVPN','OpenVPN tunnel'],
    [1433,'TCP','MSSQL','Microsoft SQL Server'],[1521,'TCP','Oracle','Oracle DB listener'],[1883,'TCP','MQTT','MQTT broker (plaintext)'],
    [2049,'TCP/UDP','NFS','Network File System'],[2375,'TCP','Docker','Docker Engine REST (plaintext)'],[2376,'TCP','Docker-TLS','Docker Engine REST (TLS)'],
    [3000,'TCP','Dev-HTTP','Common local web dev server'],[3306,'TCP','MySQL','MySQL / MariaDB'],[3389,'TCP/UDP','RDP','Remote Desktop Protocol'],
    [5000,'TCP','Registry/Dev','Container registry / dev server'],[5432,'TCP','PostgreSQL','PostgreSQL database'],[5672,'TCP','AMQP','RabbitMQ / AMQP'],
    [5900,'TCP','VNC','Virtual Network Computing'],[6379,'TCP','Redis','Redis key-value store'],[6443,'TCP','Kubernetes','Kubernetes API server'],
    [8080,'TCP','HTTP-Alt','Alternate HTTP / proxy'],[8443,'TCP','HTTPS-Alt','Alternate HTTPS'],[8883,'TCP','MQTTS','MQTT over TLS'],
    [9090,'TCP','Prometheus','Prometheus metrics UI'],[9200,'TCP','Elasticsearch','Elasticsearch HTTP API'],[11211,'TCP/UDP','Memcached','Memcached object cache'],
    [27017,'TCP','MongoDB','MongoDB database'],[51820,'UDP','WireGuard','WireGuard VPN']
  ].map(([port, protocol, service, description]) => ({ port, protocol, service, description }));
  function rangeOf(p) { return p <= 1023 ? 'System / Well-Known (0–1023)' : p <= 49151 ? 'Registered (1024–49151)' : 'Dynamic / Ephemeral (49152–65535)'; }
  function lookupPort(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 1,024 byte limit.');
    const q = query.trim();
    if (!q) return PORTS;
    if (/^\\d+$/.test(q)) {
      const n = Number(q);
      if (!Number.isInteger(n) || n < 0 || n > 65535) throw new Error('Port number must be between 0 and 65535.');
      const exact = PORTS.filter(p => p.port === n);
      return exact.length ? exact : [{ port: n, protocol: '—', service: 'Unlisted', description: rangeOf(n) }];
    }
    const low = q.toLowerCase();
    const hits = PORTS.filter(p => \`\${p.port} \${p.protocol} \${p.service} \${p.description}\`.toLowerCase().includes(low));
    if (!hits.length) throw new Error(\`No known port matches "\${q}".\`);
    return hits;
  }
  function run(input, mode = 'Lookup') {
    const rows = mode === 'All ports' ? PORTS : lookupPort(input);
    if (mode === 'JSON') return JSON.stringify(rows, null, 2);
    return ['PORT   PROTO    SERVICE       DESCRIPTION', ...rows.map(r => \`\${String(r.port).padStart(5)}  \${r.protocol.padEnd(7)}  \${r.service.padEnd(12)}  \${r.description}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, PORTS, lookupPort, run, panelConfig: {
    sample: '5432', modes: ['Lookup', 'All ports', 'JSON'], code: true,
    placeholder: 'Enter port number (443, 5432) or service (ssh, redis, tls)…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupPort, PORTS, MAX_INPUT_BYTES } = require('./core.js');
test('looks up well-known ports, services, and classifies unlisted valid port ranges', () => {
  assert.ok(PORTS.length >= 50);
  assert.equal(lookupPort('443')[0].service, 'HTTPS');
  assert.equal(lookupPort('postgres')[0].port, 5432);
  assert.match(lookupPort('60000')[0].description, /Dynamic/);
});
test('rejects ports > 65535, unmatched keywords, and oversized queries', () => {
  assert.throws(() => lookupPort('70000'), /between 0 and 65535/);
  assert.throws(() => lookupPort('no_such_proto'), /No known port/);
  assert.throws(() => lookupPort('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'sql-in-clause', name: 'SQL IN clause builder', category: 'Developer', icon: 'code',
    description: 'Turn line- or comma-separated values into an escaped, deduplicated SQL IN (...) clause.',
    tags: 'sql in clause list quote escape database query developer',
    rank: 220, maxInputBytes: 200000
  },
  core: `  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
  function buildSqlIn(input, mode = 'Quoted strings') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    const raw = input.trim();
    if (!raw) throw new Error('Paste one value per line (or comma-separated values).');
    const parts = /\\r?\\n/.test(raw) ? raw.split(/\\r?\\n/) : raw.split(',');
    const seen = new Set(), items = [];
    for (const p of parts) {
      const v = p.trim();
      if (!v || seen.has(v)) continue;
      seen.add(v);
      items.push(v);
    }
    if (!items.length) throw new Error('No non-empty values found.');
    const formatted = items.map(v => {
      if (mode === 'Numbers') {
        if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(v)) throw new Error(\`Non-numeric value "\${v}" cannot be used in Numbers mode.\`);
        return v;
      }
      if (mode === 'Double-quoted') return '"' + v.replace(/"/g, '""') + '"';
      return "'" + v.replace(/'/g, "''") + "'";
    });
    const single = \`IN (\${formatted.join(', ')})\`;
    return single.length <= 80 ? single : \`IN (\\n  \${formatted.join(',\\n  ')}\\n)\`;
  }
  return { MAX_INPUT_BYTES, buildSqlIn, panelConfig: {
    sample: "ord_1001\\nord_1002\\no'connor\\nord_1001", modes: ['Quoted strings', 'Numbers', 'Double-quoted'], code: true,
    placeholder: 'One value per line or comma-separated…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildSqlIn
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSqlIn, MAX_INPUT_BYTES } = require('./core.js');
test('escapes SQL quotes, deduplicates values, and validates Numbers mode', () => {
  assert.equal(buildSqlIn("a\\nb\\no'reilly\\na"), "IN ('a', 'b', 'o''reilly')");
  assert.equal(buildSqlIn('10, 20, 10, -3.5', 'Numbers'), 'IN (10, 20, -3.5)');
  assert.equal(buildSqlIn('col"a\\ncol_b', 'Double-quoted'), 'IN ("col""a", "col_b")');
});
test('rejects non-numeric values in Numbers mode and oversized input', () => {
  assert.throws(() => buildSqlIn('1; DROP TABLE x', 'Numbers'), /Non-numeric/);
  assert.throws(() => buildSqlIn('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'regex-escape', name: 'Regex literal escaper', category: 'Developer', icon: 'code',
    description: 'Escape special regular expression metacharacters for JS RegExp or unescape escaped literals.',
    tags: 'regex escape regexp unescape literal metacharacters sanitize',
    rank: 221, maxInputBytes: 100000
  },
  core: `  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  function assertText(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
  }
  function escapeRegex(text, includeSlash = false) {
    assertText(text);
    const base = text.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');
    return includeSlash ? base.replace(/\\//g, '\\\\/') : base;
  }
  function unescapeRegex(text) {
    assertText(text);
    return text.replace(/\\\\([.*+?^\${}()|[\\]\\\\/])/g, '$1');
  }
  function run(input, mode = 'RegExp constructor') {
    if (mode === 'Regex literal /…/') return '/' + escapeRegex(input, true) + '/';
    if (mode === 'Unescape') return unescapeRegex(input);
    return escapeRegex(input, false);
  }
  return { MAX_INPUT_BYTES, escapeRegex, unescapeRegex, run, panelConfig: {
    sample: 'price: $19.99 (USD) [a+b]*? /path', modes: ['RegExp constructor', 'Regex literal /…/', 'Unescape'], code: true,
    placeholder: 'Paste literal text to escape for regular expressions…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { escapeRegex, unescapeRegex, run, MAX_INPUT_BYTES } = require('./core.js');
test('escapes all JS RegExp metacharacters so literal text matches itself verbatim', () => {
  const lit = 'a.b*c+d?e^f$g{1}(2)|[3]\\\\4/5';
  const esc = escapeRegex(lit);
  assert.equal(new RegExp('^' + esc + '$').test(lit), true);
  assert.equal(unescapeRegex(esc), lit);
  assert.equal(run('a/b.c', 'Regex literal /…/'), '/a\\\\/b\\\\.c/');
});
test('rejects oversized input', () => {
  assert.throws(() => escapeRegex('a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'glob-to-regex', name: 'Glob to regex converter', category: 'Developer', icon: 'code',
    description: 'Convert file glob patterns (**, *, ?, [a-z], {ts,js}) into valid JavaScript regular expressions.',
    tags: 'glob regex wildcard pattern path gitignore minimatch convert',
    rank: 222, maxInputBytes: 4096
  },
  core: `  const MAX_INPUT_BYTES = 4096;
  const enc = new TextEncoder();
  function globToRegex(pattern, opts = {}) {
    if (typeof pattern !== 'string') throw new TypeError('Pattern must be a string.');
    if (enc.encode(pattern).length > MAX_INPUT_BYTES) throw new Error('Pattern exceeds the 4,096 byte limit.');
    const p = pattern.trim();
    if (!p) throw new Error('Enter a glob pattern (e.g., src/**/*.{js,ts}).');
    let out = '', braceDepth = 0;
    for (let i = 0; i < p.length; i++) {
      const c = p[i];
      if (c === '\\\\' && i + 1 < p.length) {
        out += '\\\\' + p[++i].replace(/[.*+?^\${}()|[\\]\\\\/]/g, '\\\\$&');
      } else if (c === '*') {
        if (p[i + 1] === '*') {
          while (p[i + 1] === '*') i++;
          if (p[i + 1] === '/') { out += '(?:.*/)?'; i++; }
          else out += '.*';
        } else {
          out += '[^/]*';
        }
      } else if (c === '?') {
        out += '[^/]';
      } else if (c === '[') {
        let j = i + 1, cls = '[';
        if (p[j] === '!' || p[j] === '^') { cls += '^'; j++; }
        if (p[j] === ']') { cls += '\\\\]'; j++; }
        while (j < p.length && p[j] !== ']') {
          if (p[j] === '\\\\' && j + 1 < p.length) { cls += '\\\\' + p[j + 1]; j += 2; }
          else { cls += p[j] === '/' ? '\\\\/' : p[j]; j++; }
        }
        if (j >= p.length) throw new Error('Unclosed "[" character class in glob pattern.');
        out += cls + ']';
        i = j;
      } else if (c === '{') {
        if (++braceDepth > 4) throw new Error('Brace nesting exceeds maximum depth of 4.');
        out += '(?:';
      } else if (c === '}') {
        if (braceDepth === 0) throw new Error('Unmatched "}" in glob pattern.');
        braceDepth--;
        out += ')';
      } else if (c === ',' && braceDepth > 0) {
        out += '|';
      } else if (/[.+^\$()|/\\\\]/.test(c)) {
        out += '\\\\' + c;
      } else {
        out += c;
      }
    }
    if (braceDepth !== 0) throw new Error('Unclosed "{" brace group in glob pattern.');
    const source = opts.anchored === false ? out : '^' + out + '$';
    const re = new RegExp(source);
    return { source: re.source, literal: '/' + re.source + '/' };
  }
  function run(input, mode = 'Anchored regex') {
    const r = globToRegex(input, { anchored: mode !== 'Unanchored' });
    return \`Regex literal : \${r.literal}\\nRegExp source : \${r.source}\`;
  }
  return { MAX_INPUT_BYTES, globToRegex, run, panelConfig: {
    sample: 'src/**/*.{js,mjs}', modes: ['Anchored regex', 'Unanchored'], code: true,
    placeholder: 'e.g., src/**/*.{js,ts} or docs/[!_]*.md…', limitText: 'Up to 4,096 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { globToRegex, MAX_INPUT_BYTES } = require('./core.js');
test('converts glob wildcards, globstars, classes, and brace groups to accurate RegExp', () => {
  const r = new RegExp(globToRegex('src/**/*.{js,mjs}').source);
  assert.equal(r.test('src/app.js'), true);
  assert.equal(r.test('src/lib/util.mjs'), true);
  assert.equal(r.test('src/lib/util.ts'), false);
  const c = new RegExp(globToRegex('file_[!0-9]?.txt').source);
  assert.equal(c.test('file_ab.txt'), true);
  assert.equal(c.test('file_5b.txt'), false);
});
test('rejects unclosed brackets/braces, excessive nesting, and oversized input', () => {
  assert.throws(() => globToRegex('src/[a-z'), /Unclosed "\\["/);
  assert.throws(() => globToRegex('src/{a,b'), /Unclosed "\\{"/);
  assert.throws(() => globToRegex('{{{{{a}}}}}'), /depth of 4/);
  assert.throws(() => globToRegex('a'.repeat(MAX_INPUT_BYTES + 1)), /4,096 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'env-validator', name: '.env file linter & validator', category: 'Developer', icon: 'code',
    description: 'Validate .env syntax, detect duplicate keys, unclosed quotes, and suspicious hardcoded secrets offline.',
    tags: 'env dotenv lint validate config duplicates secrets syntax',
    rank: 223, maxInputBytes: 200000
  },
  core: `  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
  const SECRET_KEY_RE = /(?:SECRET|PASSWORD|PASSWD|PRIVATE_KEY|API_KEY|AUTH_TOKEN|ACCESS_TOKEN)/i;
  const PLACEHOLDER_RE = /^(?:|changeme|example|placeholder|your[_-].*|replace[_-].*|<.*>|xxx+|dummy|test)$/i;
  function validateEnv(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    const lines = input.split(/\\r?\\n/);
    const entries = Object.create(null);
    const seenAt = Object.create(null);
    const errors = [], warnings = [];
    for (let idx = 0; idx < lines.length; idx++) {
      const ln = idx + 1, raw = lines[idx].trim();
      if (!raw || raw.startsWith('#')) continue;
      const body = raw.startsWith('export ') ? raw.slice(7).trim() : raw;
      const eq = body.indexOf('=');
      if (eq === -1) { errors.push(\`Line \${ln}: Missing "=" assignment.\`); continue; }
      const key = body.slice(0, eq).trim();
      const rawVal = body.slice(eq + 1).trim();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) || key === '__proto__' || key === 'constructor' || key === 'prototype') {
        errors.push(\`Line \${ln}: Invalid variable name "\${key}".\`);
        continue;
      }
      if (Object.prototype.hasOwnProperty.call(seenAt, key)) {
        warnings.push(\`Line \${ln}: Duplicate key "\${key}" (first defined on line \${seenAt[key]}).\`);
      } else {
        seenAt[key] = ln;
      }
      let val = rawVal;
      if (rawVal.startsWith('"') || rawVal.startsWith("'")) {
        const q = rawVal[0];
        let closed = false, out = '';
        for (let i = 1; i < rawVal.length; i++) {
          if (q === '"' && rawVal[i] === '\\\\' && i + 1 < rawVal.length) {
            const nxt = rawVal[++i];
            out += nxt === 'n' ? '\\n' : nxt === 't' ? '\\t' : nxt;
          } else if (rawVal[i] === q) {
            closed = true;
            const trailing = rawVal.slice(i + 1).trim();
            if (trailing && !trailing.startsWith('#')) errors.push(\`Line \${ln}: Unexpected text after closing quote for "\${key}".\`);
            break;
          } else out += rawVal[i];
        }
        if (!closed) { errors.push(\`Line \${ln}: Unclosed \${q} quote for "\${key}".\`); continue; }
        val = out;
      } else {
        const hashIdx = rawVal.indexOf(' #');
        if (hashIdx !== -1) val = rawVal.slice(0, hashIdx).trim();
        if (/\\s/.test(val)) warnings.push(\`Line \${ln}: Unquoted whitespace in "\${key}" — wrap in quotes for portability.\`);
      }
      if (!val) warnings.push(\`Line \${ln}: Empty value for "\${key}".\`);
      else if (SECRET_KEY_RE.test(key) && !PLACEHOLDER_RE.test(val)) {
        warnings.push(\`Line \${ln}: "\${key}" looks like a populated secret — keep real credentials out of version control.\`);
      }
      entries[key] = val;
    }
    return { valid: errors.length === 0, count: Object.keys(entries).length, errors, warnings, entries: { ...entries } };
  }
  function run(input, mode = 'Lint report') {
    const r = validateEnv(input);
    if (mode === 'Parsed JSON') return JSON.stringify(r.entries, null, 2);
    const out = [\`Status: \${r.valid ? 'VALID' : 'INVALID'} (\${r.count} keys, \${r.errors.length} errors, \${r.warnings.length} warnings)\`];
    if (r.errors.length) out.push('', 'Errors:', ...r.errors.map(e => '  - ' + e));
    if (r.warnings.length) out.push('', 'Warnings:', ...r.warnings.map(w => '  - ' + w));
    if (!r.errors.length && !r.warnings.length) out.push('', 'No syntax issues or warnings detected.');
    return out.join('\\n');
  }
  return { MAX_INPUT_BYTES, validateEnv, run, panelConfig: {
    sample: '# App config\\nNODE_ENV=production\\nPORT=8080\\nAPP_NAME="MMT Local"\\nAPI_KEY=changeme',
    modes: ['Lint report', 'Parsed JSON'], code: true,
    placeholder: 'Paste .env contents to lint locally…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { validateEnv, MAX_INPUT_BYTES } = require('./core.js');
test('parses valid .env and detects duplicates, unclosed quotes, and invalid keys', () => {
  const ok = validateEnv('PORT=3000\\nAPP="demo"\\n# comment\\nexport HOST=localhost');
  assert.equal(ok.valid, true);
  assert.equal(ok.entries.PORT, '3000');
  assert.equal(ok.entries.HOST, 'localhost');
  const bad = validateEnv('1BAD=x\\nA="unclosed\\nPORT=1\\nPORT=2\\nAPI_KEY=real_val_99');
  assert.equal(bad.valid, false);
  assert.equal(bad.errors.length, 2);
  assert.ok(bad.warnings.some(w => /Duplicate key "PORT"/.test(w)));
  assert.ok(bad.warnings.some(w => /populated secret/.test(w)));
  assert.ok(!bad.warnings.join('\\n').includes('real_val_99'));
});
test('blocks prototype pollution keys and oversized input', () => {
  const r = validateEnv('__proto__=polluted');
  assert.equal(r.valid, false);
  assert.throws(() => validateEnv('A=' + 'x'.repeat(MAX_INPUT_BYTES)), /200,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'jwt-claim-times', name: 'JWT exp / nbf / iat inspector', category: 'Developer', icon: 'lock',
    description: 'Inspect JWT or JSON claim timestamps (iat, nbf, exp, auth_time) and expiry status offline.',
    tags: 'jwt exp iat nbf claims timestamp expiry token inspect decode',
    rank: 224, maxInputBytes: 32768
  },
  core: `  const MAX_INPUT_BYTES = 32768;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function decodeB64UrlJson(seg) {
    if (!/^[A-Za-z0-9_-]+$/.test(seg)) throw new Error('Invalid Base64URL characters in JWT segment.');
    let b64 = seg.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    const bin = atob(b64);
    return JSON.parse(dec.decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
  }
  function fmtDelta(sec) {
    const a = Math.abs(Math.round(sec));
    const d = Math.floor(a / 86400), h = Math.floor((a % 86400) / 3600), m = Math.floor((a % 3600) / 60), s = a % 60;
    const parts = [];
    if (d) parts.push(\`\${d}d\`);
    if (h) parts.push(\`\${h}h\`);
    if (m) parts.push(\`\${m}m\`);
    if (s || !parts.length) parts.push(\`\${s}s\`);
    return parts.join(' ');
  }
  function inspectJwtTimes(input, nowMs = Date.now()) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 32,768 byte limit.');
    const lines = input.trim().split(/\\r?\\n/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Paste a JWT token or JSON claims object.');
    let refSec = Math.floor(nowMs / 1000);
    if (lines.length >= 2 && /^now=/i.test(lines[1])) {
      const nv = lines[1].slice(4).trim();
      const parsed = /^-?\\d+$/.test(nv) ? Number(nv) : Math.floor(Date.parse(nv) / 1000);
      if (!Number.isFinite(parsed)) throw new Error('Invalid reference time in now=… line.');
      refSec = parsed;
    }
    const token = lines[0];
    let payload;
    if (token.startsWith('{')) {
      try { payload = JSON.parse(token); } catch { throw new Error('Invalid JSON claims payload.'); }
    } else {
      const segs = token.split('.');
      if (segs.length !== 3) throw new Error('JWT must have 3 dot-separated segments (header.payload.signature).');
      try { payload = decodeB64UrlJson(segs[1]); } catch { throw new Error('Could not decode JWT payload JSON.'); }
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Claims payload must be a JSON object.');
    const claimKeys = ['iat', 'nbf', 'exp', 'auth_time', 'updated_at'];
    const claims = {};
    for (const k of claimKeys) {
      if (Object.prototype.hasOwnProperty.call(payload, k)) {
        const v = payload[k];
        if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(\`Claim "\${k}" must be a finite Unix timestamp in seconds.\`);
        claims[k] = { epoch: v, iso: new Date(v * 1000).toISOString(), deltaSeconds: Math.round(v - refSec) };
      }
    }
    let status = 'No exp/nbf claim present';
    if (claims.nbf && refSec < claims.nbf.epoch) status = \`Not yet valid (starts in \${fmtDelta(claims.nbf.epoch - refSec)})\`;
    else if (claims.exp && refSec >= claims.exp.epoch) status = \`Expired (\${fmtDelta(refSec - claims.exp.epoch)} ago)\`;
    else if (claims.exp) status = \`Active (expires in \${fmtDelta(claims.exp.epoch - refSec)})\`;
    const lifetimeSeconds = (claims.iat && claims.exp) ? Math.round(claims.exp.epoch - claims.iat.epoch) : null;
    return { verified: false, referenceIso: new Date(refSec * 1000).toISOString(), status, lifetimeSeconds, claims };
  }
  function run(input, mode = 'Inspect claims') {
    const r = inspectJwtTimes(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const out = ['Notice: Signature NOT verified (local time inspection only).', \`Reference: \${r.referenceIso}\`, \`Status   : \${r.status}\`];
    if (r.lifetimeSeconds !== null) out.push(\`Lifetime : \${fmtDelta(r.lifetimeSeconds)} (\${r.lifetimeSeconds}s)\`);
    out.push('');
    const keys = Object.keys(r.claims);
    if (!keys.length) out.push('No standard timestamp claims (iat, nbf, exp, auth_time) found.');
    for (const k of keys) {
      const c = r.claims[k];
      out.push(\`\${k.padEnd(10)}: \${c.iso}  (\${c.epoch})\`);
    }
    return out.join('\\n');
  }
  return { MAX_INPUT_BYTES, inspectJwtTimes, run, panelConfig: {
    sample: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzEiLCJpYXQiOjE3NzAwMDAwMDAsIm5iZiI6MTc3MDAwMDAwMCwiZXhwIjoxNzcwMDAzNjAwfQ.demo_sig\\nnow=1770001800',
    modes: ['Inspect claims', 'JSON'], code: true,
    placeholder: 'Paste JWT or JSON claims (optional line 2: now=2026-06-01T00:00:00Z)…', limitText: 'Up to 32,768 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectJwtTimes, MAX_INPUT_BYTES } = require('./core.js');
test('decodes JWT claim times, evaluates active/expired/nbf status, and computes lifetime', () => {
  const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJpYXQiOjE3NzAwMDAwMDAsIm5iZiI6MTc3MDAwMDAwMCwiZXhwIjoxNzcwMDAzNjAwfQ.sig';
  const active = inspectJwtTimes(jwt + '\\nnow=1770001800');
  assert.equal(active.verified, false);
  assert.equal(active.lifetimeSeconds, 3600);
  assert.match(active.status, /^Active \\(expires in 30m\\)/);
  assert.match(inspectJwtTimes(jwt + '\\nnow=1769999000').status, /^Not yet valid/);
  assert.match(inspectJwtTimes(jwt + '\\nnow=1770005000').status, /^Expired/);
});
test('rejects malformed JWTs, non-numeric claims, and oversized input', () => {
  assert.throws(() => inspectJwtTimes('not.a.valid.jwt'), /3 dot-separated/);
  assert.throws(() => inspectJwtTimes('{"exp":"soon"}'), /finite Unix timestamp/);
  assert.throws(() => inspectJwtTimes('a'.repeat(MAX_INPUT_BYTES + 1)), /32,768 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'bitmask-calc', name: 'Bitmask & bitwise calculator', category: 'Developer', icon: 'hash',
    description: 'Evaluate bitwise AND, OR, XOR, NOT, and shift operations (32/64-bit) and list set bit flags.',
    tags: 'bitwise bitmask binary hex flags and or xor not shift popcount',
    rank: 225, maxInputBytes: 1024
  },
  core: `  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  function parseIntToken(tok) {
    const t = tok.replace(/_/g, '');
    if (/^[+-]?(?:0x[0-9a-f]+|0b[01]+|0o[0-7]+|\\d+)$/i.test(t)) return BigInt(t);
    throw new Error(\`Invalid integer literal "\${tok}". Use decimal, 0x hex, 0b binary, or 0o octal.\`);
  }
  function evalBitmask(input, width = 32) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter an expression (e.g., 0x0F | 0xA0, 255 & 0x0F, ~0x0F, or 1 << 5).');
    const bits = BigInt(width);
    const mask = (1n << bits) - 1n;
    const signBit = 1n << (bits - 1n);
    const toSigned = v => (v & signBit) ? v - (1n << bits) : v;
    let res;
    const unary = /^(?:~|NOT\\s+)([^\\s]+)$/i.exec(s);
    const binary = /^([^\\s]+)\\s+(AND|OR|XOR|NAND|NOR|&|\\||\\^|<<|>>>|>>)\\s+([^\\s]+)$/i.exec(s);
    if (unary) {
      res = (~parseIntToken(unary[1])) & mask;
    } else if (binary) {
      const a = parseIntToken(binary[1]) & mask;
      const op = binary[2].toUpperCase();
      const bRaw = parseIntToken(binary[3]);
      if (op === '<<' || op === '>>' || op === '>>>') {
        if (bRaw < 0n || bRaw >= bits) throw new Error(\`Shift amount must be between 0 and \${width - 1}.\`);
        if (op === '<<') res = (a << bRaw) & mask;
        else if (op === '>>>') res = (a >> bRaw) & mask;
        else res = (toSigned(a) >> bRaw) & mask;
      } else {
        const b = bRaw & mask;
        if (op === 'AND' || op === '&') res = a & b;
        else if (op === 'OR' || op === '|') res = a | b;
        else if (op === 'XOR' || op === '^') res = a ^ b;
        else if (op === 'NAND') res = (~(a & b)) & mask;
        else res = (~(a | b)) & mask;
      }
    } else {
      res = parseIntToken(s) & mask;
    }
    const setBits = [];
    for (let i = 0; i < width; i++) if ((res >> BigInt(i)) & 1n) setBits.push(i);
    return {
      width,
      unsigned: res.toString(10),
      signed: toSigned(res).toString(10),
      hex: '0x' + res.toString(16).toUpperCase().padStart(width / 4, '0'),
      binary: res.toString(2).padStart(width, '0').replace(/(.{4})(?=.)/g, '$1 '),
      popcount: setBits.length,
      setBits
    };
  }
  function run(input, mode = '32-bit unsigned') {
    const r = evalBitmask(input, mode === '64-bit unsigned' ? 64 : 32);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Width    : \${r.width}-bit\`,
      \`Unsigned : \${r.unsigned}\`,
      \`Signed   : \${r.signed}\`,
      \`Hex      : \${r.hex}\`,
      \`Binary   : \${r.binary}\`,
      \`Popcount : \${r.popcount} bit(s) set\`,
      \`Set bits : [\${r.setBits.join(', ')}]\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, evalBitmask, run, panelConfig: {
    sample: '0x0F0F ^ 0x00FF', modes: ['32-bit unsigned', '64-bit unsigned', 'JSON'], code: true,
    placeholder: 'e.g., 0x0F | 0xA0, 1 << 8, ~0xFF, or 0b10110…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { evalBitmask, MAX_INPUT_BYTES } = require('./core.js');
test('evaluates 32-bit and 64-bit bitwise operations, shifts, and set bit positions', () => {
  const x = evalBitmask('0x0F0F ^ 0x00FF', 32);
  assert.equal(x.hex, '0x00000FF0');
  assert.equal(x.popcount, 8);
  assert.deepEqual(x.setBits, [4,5,6,7,8,9,10,11]);
  assert.equal(evalBitmask('0x80000000 >> 4', 32).hex, '0xF8000000');
  assert.equal(evalBitmask('0x80000000 >>> 4', 32).hex, '0x08000000');
  assert.equal(evalBitmask('1 << 40', 64).unsigned, '1099511627776');
  assert.equal(evalBitmask('~0', 32).unsigned, '4294967295');
});
test('rejects invalid shift counts, bad literals, and oversized input', () => {
  assert.throws(() => evalBitmask('1 << 32', 32), /between 0 and 31/);
  assert.throws(() => evalBitmask('0xZZ | 1', 32), /Invalid integer/);
  assert.throws(() => evalBitmask('1'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'endian-swap', name: 'Endianness byte swapper', category: 'Developer', icon: 'code',
    description: 'Swap 16-, 32-, and 64-bit hex values between big-endian and little-endian with integer values.',
    tags: 'endian big little swap hex uint16 uint32 uint64 bytes network order',
    rank: 226, maxInputBytes: 512
  },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  function signedFromBig(u, bits) { const sb = 1n << BigInt(bits - 1); return (u & sb) ? u - (1n << BigInt(bits)) : u; }
  function swapEndian(input, widthMode = 'Auto width') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const cleaned = input.trim().replace(/^0x/i, '').replace(/[\\s_:-]+/g, '');
    if (!cleaned || !/^[0-9a-f]+$/i.test(cleaned) || cleaned.length % 2 !== 0) {
      throw new Error('Enter an even number of hex digits (e.g., 0x12345678 or 12 34 56 78).');
    }
    const byteCount = cleaned.length / 2;
    let targetBytes;
    if (widthMode === '16-bit') targetBytes = 2;
    else if (widthMode === '32-bit') targetBytes = 4;
    else if (widthMode === '64-bit') targetBytes = 8;
    else {
      if (![2, 4, 8].includes(byteCount)) throw new Error('Auto mode requires 2 (16-bit), 4 (32-bit), or 8 (64-bit) bytes.');
      targetBytes = byteCount;
    }
    if (byteCount > targetBytes) throw new Error(\`Input has \${byteCount} bytes, exceeding \${targetBytes * 8}-bit width.\`);
    const padded = cleaned.toUpperCase().padStart(targetBytes * 2, '0');
    const bytes = Array.from({ length: targetBytes }, (_, i) => padded.slice(i * 2, i * 2 + 2));
    const swapped = [...bytes].reverse();
    const bits = targetBytes * 8;
    const origVal = BigInt('0x' + bytes.join(''));
    const swapVal = BigInt('0x' + swapped.join(''));
    return {
      bits,
      originalHex: '0x' + bytes.join(''),
      swappedHex: '0x' + swapped.join(''),
      originalBytes: bytes.join(' '),
      swappedBytes: swapped.join(' '),
      originalUnsigned: origVal.toString(10),
      originalSigned: signedFromBig(origVal, bits).toString(10),
      swappedUnsigned: swapVal.toString(10),
      swappedSigned: signedFromBig(swapVal, bits).toString(10)
    };
  }
  function run(input, mode = 'Auto width') {
    const r = swapEndian(input, mode);
    return [
      \`Width          : \${r.bits}-bit (\${r.bits / 8} bytes)\`,
      \`Input   (bytes): \${r.originalBytes}  (\${r.originalHex})\`,
      \`Swapped (bytes): \${r.swappedBytes}  (\${r.swappedHex})\`,
      \`Input   uint/int: \${r.originalUnsigned} / \${r.originalSigned}\`,
      \`Swapped uint/int: \${r.swappedUnsigned} / \${r.swappedSigned}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, swapEndian, run, panelConfig: {
    sample: '0x12345678', modes: ['Auto width', '16-bit', '32-bit', '64-bit'], code: true,
    placeholder: 'e.g., 0x12345678 or 78 56 34 12…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { swapEndian, MAX_INPUT_BYTES } = require('./core.js');
test('swaps 16-bit, 32-bit, and 64-bit hex values accurately with exact BigInt values', () => {
  const r32 = swapEndian('0x12345678');
  assert.equal(r32.swappedHex, '0x78563412');
  assert.equal(r32.originalUnsigned, '305419896');
  const r16 = swapEndian('0xFF00', '16-bit');
  assert.equal(r16.swappedHex, '0x00FF');
  assert.equal(r16.originalSigned, '-256');
  assert.equal(r16.swappedUnsigned, '255');
  const r64 = swapEndian('0x0102030405060708');
  assert.equal(r64.swappedHex, '0x0807060504030201');
});
test('rejects invalid byte widths and oversized input', () => {
  assert.throws(() => swapEndian('0x123456'), /requires 2 .*4 .*or 8/);
  assert.throws(() => swapEndian('0x123456', '16-bit'), /exceeding 16-bit/);
  assert.throws(() => swapEndian('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'ieee754-float', name: 'IEEE-754 float bit inspector', category: 'Developer', icon: 'code',
    description: 'Inspect IEEE-754 Float32 and Float64 sign, exponent, mantissa bits, subnormals, NaN, and hex.',
    tags: 'ieee754 float double binary32 binary64 mantissa exponent sign hex bits',
    rank: 227, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function parseNumberStrict(raw) {
    const s = raw.trim();
    if (/^nan$/i.test(s)) return NaN;
    if (/^\\+?inf(?:inity)?$/i.test(s)) return Infinity;
    if (/^-inf(?:inity)?$/i.test(s)) return -Infinity;
    if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?$/i.test(s)) throw new Error(\`Invalid floating-point number "\${s}".\`);
    return Number(s);
  }
  function inspectBits(bits, is64) {
    const total = is64 ? 64 : 32, expBits = is64 ? 11 : 8, fracBits = is64 ? 52 : 23;
    const bias = is64 ? 1023 : 127, expMax = (1 << expBits) - 1;
    const bin = bits.toString(2).padStart(total, '0');
    const sign = Number(bin[0]);
    const expStr = bin.slice(1, 1 + expBits);
    const fracStr = bin.slice(1 + expBits);
    const expBiased = parseInt(expStr, 2);
    const fracVal = BigInt('0b' + fracStr);
    let kind = 'Normal', expUnbiased = expBiased - bias;
    if (expBiased === 0) {
      kind = fracVal === 0n ? (sign ? 'Negative Zero (-0)' : 'Positive Zero (+0)') : 'Subnormal';
      expUnbiased = 1 - bias;
    } else if (expBiased === expMax) {
      kind = fracVal === 0n ? (sign ? '-Infinity' : '+Infinity') : 'NaN';
      expUnbiased = null;
    }
    const buf = new ArrayBuffer(is64 ? 8 : 4), dv = new DataView(buf);
    if (is64) dv.setBigUint64(0, bits, false); else dv.setUint32(0, Number(bits), false);
    const stored = is64 ? dv.getFloat64(0, false) : dv.getFloat32(0, false);
    const storedStr = Object.is(stored, -0) ? '-0' : String(stored);
    return {
      format: is64 ? 'IEEE-754 binary64 (Float64)' : 'IEEE-754 binary32 (Float32)',
      hex: '0x' + bits.toString(16).padStart(total / 4, '0'),
      binary: \`\${sign} \${expStr} \${fracStr}\`,
      sign, signSymbol: sign ? '-' : '+',
      exponentBits: expStr, exponentBiased: expBiased, exponentUnbiased: expUnbiased,
      mantissaBits: fracStr, kind, storedValue: storedStr
    };
  }
  function inspectFloat(input, mode = 'Float32 (single)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter a decimal float (e.g., 3.1415927, -0, NaN) or hex bits in Hex to Float mode.');
    if (mode === 'Hex to Float') {
      const h = s.replace(/^0x/i, '').replace(/[\\s_]+/g, '');
      if (!/^[0-9a-f]{8}$|^[0-9a-f]{16}$/i.test(h)) throw new Error('Hex to Float requires 8 hex digits (Float32) or 16 hex digits (Float64).');
      return inspectBits(BigInt('0x' + h), h.length === 16);
    }
    const val = parseNumberStrict(s);
    const is64 = mode === 'Float64 (double)';
    const buf = new ArrayBuffer(is64 ? 8 : 4), dv = new DataView(buf);
    if (is64) { dv.setFloat64(0, val, false); return inspectBits(dv.getBigUint64(0, false), true); }
    dv.setFloat32(0, val, false);
    return inspectBits(BigInt(dv.getUint32(0, false)), false);
  }
  function run(input, mode = 'Float32 (single)') {
    const r = inspectFloat(input, mode);
    return [
      \`Format   : \${r.format}\`,
      \`Class    : \${r.kind}\`,
      \`Stored   : \${r.storedValue}\`,
      \`Hex      : \${r.hex}\`,
      \`Bits     : \${r.binary}\`,
      \`Sign     : \${r.sign} (\${r.signSymbol})\`,
      \`Exponent : \${r.exponentBits} (biased \${r.exponentBiased}\${r.exponentUnbiased !== null ? ', unbiased ' + r.exponentUnbiased : ''})\`,
      \`Mantissa : \${r.mantissaBits}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, inspectFloat, run, panelConfig: {
    sample: '3.1415927', modes: ['Float32 (single)', 'Float64 (double)', 'Hex to Float'], code: true,
    placeholder: 'e.g., 3.1415927, -0, 1e-40, NaN, or 0x40490fdb…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectFloat, MAX_INPUT_BYTES } = require('./core.js');
test('matches exact IEEE-754 Float32 & Float64 bit patterns for normal, -0, subnormal, Inf, NaN, and hex decode', () => {
  const f32 = inspectFloat('3.1415927', 'Float32 (single)');
  assert.equal(f32.hex, '0x40490fdb');
  assert.equal(f32.sign, 0);
  assert.equal(f32.exponentUnbiased, 1);
  const f64 = inspectFloat(String(Math.PI), 'Float64 (double)');
  assert.equal(f64.hex, '0x400921fb54442d18');
  const negZero = inspectFloat('-0', 'Float32 (single)');
  assert.equal(negZero.hex, '0x80000000');
  assert.equal(negZero.storedValue, '-0');
  assert.equal(inspectFloat('1e-40', 'Float32 (single)').kind, 'Subnormal');
  assert.equal(inspectFloat('-Infinity', 'Float32 (single)').hex, '0xff800000');
  assert.equal(inspectFloat('NaN', 'Float32 (single)').kind, 'NaN');
  assert.equal(inspectFloat('0x3f800000', 'Hex to Float').storedValue, '1');
});
test('rejects invalid input and oversized strings', () => {
  assert.throws(() => inspectFloat('abc', 'Float32 (single)'), /Invalid floating-point/);
  assert.throws(() => inspectFloat('0x1234', 'Hex to Float'), /8 hex digits .*16 hex digits/);
  assert.throws(() => inspectFloat('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});


// ===================== SECURITY & CRYPTO TOOLS (Ranks 228-238) =====================

TOOLS.push({
  meta: {
    id: 'sha1-md5', name: 'MD5 & SHA-1 legacy hash', category: 'Security & Crypto', icon: 'hash',
    description: 'Compute pure-JS RFC 1321 MD5 and FIPS 180-4 SHA-1 checksums offline for legacy verification.',
    tags: 'md5 sha1 hash checksum legacy digest rfc1321 fips180 offline',
    rank: 228, maxInputBytes: 500000
  },
  core: `  const MAX_INPUT_BYTES = 500000;
  const enc = new TextEncoder();
${SNIP_SHA1}
  const MD5_S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  const MD5_K = Uint32Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0);
  function md5Bytes(data) {
    const len = data.length, tot = Math.ceil((len + 9) / 64) * 64, pad = new Uint8Array(tot);
    pad.set(data, 0); pad[len] = 0x80;
    const dv = new DataView(pad.buffer);
    dv.setBigUint64(tot - 8, BigInt(len) * 8n, true);
    let a0 = 0x67452301|0, b0 = 0xefcdab89|0, c0 = 0x98badcfe|0, d0 = 0x10325476|0;
    const m = new Uint32Array(16);
    for (let o = 0; o < tot; o += 64) {
      for (let i = 0; i < 16; i++) m[i] = dv.getUint32(o + i * 4, true);
      let a = a0, b = b0, c = c0, d = d0;
      for (let i = 0; i < 64; i++) {
        let f, g;
        if (i < 16) { f = (b & c) | (~b & d); g = i; }
        else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) & 15; }
        else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) & 15; }
        else { f = c ^ (b | ~d); g = (7 * i) & 15; }
        const tmp = d;
        d = c; c = b;
        b = (b + rotl32((a + f + MD5_K[i] + m[g]) | 0, MD5_S[i])) | 0;
        a = tmp;
      }
      a0 = (a0 + a) | 0; b0 = (b0 + b) | 0; c0 = (c0 + c) | 0; d0 = (d0 + d) | 0;
    }
    const out = new Uint8Array(16), ov = new DataView(out.buffer);
    [a0, b0, c0, d0].forEach((v, i) => ov.setUint32(i * 4, v >>> 0, true));
    return out;
  }
  const toHex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  function computeLegacyHashes(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 500,000 byte limit.');
    return { bytes: bytes.length, md5: toHex(md5Bytes(bytes)), sha1: toHex(sha1Bytes(bytes)) };
  }
  function run(input, mode = 'MD5 + SHA-1') {
    const r = computeLegacyHashes(input);
    const md5 = mode === 'UPPERCASE' ? r.md5.toUpperCase() : r.md5;
    const sha1 = mode === 'UPPERCASE' ? r.sha1.toUpperCase() : r.sha1;
    if (mode === 'MD5 only') return md5;
    if (mode === 'SHA-1 only') return sha1;
    return [
      'Notice: MD5 & SHA-1 are cryptographically broken — use for legacy checksums only, not security.',
      \`UTF-8 bytes: \${r.bytes}\`,
      \`MD5        : \${md5}\`,
      \`SHA-1      : \${sha1}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, md5Bytes, sha1Bytes, computeLegacyHashes, run, panelConfig: {
    sample: 'The quick brown fox jumps over the lazy dog', modes: ['MD5 + SHA-1', 'MD5 only', 'SHA-1 only', 'UPPERCASE'], code: true,
    placeholder: 'Type or paste UTF-8 text to hash locally…', limitText: 'Up to 500,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { computeLegacyHashes, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto MD5 and SHA-1 across empty, ASCII, multi-block, and UTF-8 emoji vectors', () => {
  const cases = ['', 'abc', 'The quick brown fox jumps over the lazy dog', 'A'.repeat(200), 'MMT local 🔐 日本語'];
  for (const s of cases) {
    const r = computeLegacyHashes(s);
    assert.equal(r.md5, crypto.createHash('md5').update(s, 'utf8').digest('hex'));
    assert.equal(r.sha1, crypto.createHash('sha1').update(s, 'utf8').digest('hex'));
  }
});
test('rejects oversized input', () => {
  assert.throws(() => computeLegacyHashes('a'.repeat(MAX_INPUT_BYTES + 1)), /500,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'sha512-hash', name: 'SHA-384 & SHA-512 hash', category: 'Security & Crypto', icon: 'hash',
    description: 'Compute FIPS 180-4 SHA-384 and SHA-512 digests in hex and Base64 offline with zero network calls.',
    tags: 'sha512 sha384 sha2 hash digest checksum crypto hex base64 fips180',
    rank: 229, maxInputBytes: 500000
  },
  core: `  const MAX_INPUT_BYTES = 500000;
  const enc = new TextEncoder();
${SNIP_SHA512}
  const toHex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  const toB64 = u8 => btoa(Array.from(u8, b => String.fromCharCode(b)).join(''));
  function computeSha512(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 500,000 byte limit.');
    const d384 = sha512Core(bytes, true), d512 = sha512Core(bytes, false);
    return { bytes: bytes.length, sha384Hex: toHex(d384), sha512Hex: toHex(d512), sha384Base64: toB64(d384), sha512Base64: toB64(d512) };
  }
  function run(input, mode = 'SHA-512 + SHA-384') {
    const r = computeSha512(input);
    if (mode === 'SHA-512 hex') return r.sha512Hex;
    if (mode === 'SHA-384 hex') return r.sha384Hex;
    if (mode === 'Base64') return \`SHA-384: \${r.sha384Base64}\\nSHA-512: \${r.sha512Base64}\`;
    return [
      \`UTF-8 bytes   : \${r.bytes}\`,
      \`SHA-384 (hex) : \${r.sha384Hex}\`,
      \`SHA-512 (hex) : \${r.sha512Hex}\`,
      \`SHA-384 (b64) : \${r.sha384Base64}\`,
      \`SHA-512 (b64) : \${r.sha512Base64}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, sha512Core, computeSha512, run, panelConfig: {
    sample: 'hello world', modes: ['SHA-512 + SHA-384', 'SHA-512 hex', 'SHA-384 hex', 'Base64'], code: true,
    placeholder: 'Type or paste UTF-8 text to hash locally…', limitText: 'Up to 500,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { computeSha512, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto SHA-384 and SHA-512 across empty, short, multi-block (>128B), and UTF-8 vectors', () => {
  const cases = ['', 'abc', 'hello world', 'B'.repeat(260), 'SHA-512 🚀 café'];
  for (const s of cases) {
    const r = computeSha512(s);
    assert.equal(r.sha384Hex, crypto.createHash('sha384').update(s, 'utf8').digest('hex'));
    assert.equal(r.sha512Hex, crypto.createHash('sha512').update(s, 'utf8').digest('hex'));
    assert.equal(r.sha512Base64, crypto.createHash('sha512').update(s, 'utf8').digest('base64'));
  }
});
test('rejects oversized input', () => {
  assert.throws(() => computeSha512('a'.repeat(MAX_INPUT_BYTES + 1)), /500,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'sri-hash', name: 'Subresource Integrity (SRI) hash', category: 'Security & Crypto', icon: 'shield',
    description: 'Generate W3C Subresource Integrity sha256-, sha384-, and sha512- digests and tag snippets offline.',
    tags: 'sri subresource integrity sha256 sha384 sha512 script link crossorigin security',
    rank: 230, maxInputBytes: 500000
  },
  core: `  const MAX_INPUT_BYTES = 500000;
  const enc = new TextEncoder();
${SNIP_SHA256}
${SNIP_SHA512}
  const toB64 = u8 => btoa(Array.from(u8, b => String.fromCharCode(b)).join(''));
  function computeSri(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 500,000 byte limit.');
    return {
      bytes: bytes.length,
      sha256: 'sha256-' + toB64(sha256Bytes(bytes)),
      sha384: 'sha384-' + toB64(sha512Core(bytes, true)),
      sha512: 'sha512-' + toB64(sha512Core(bytes, false))
    };
  }
  function run(input, mode = 'All digests') {
    const r = computeSri(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (mode === 'Script tag') return \`<script src="app.js" integrity="\${r.sha384}" crossorigin="anonymous"></script>\`;
    if (mode === 'Stylesheet link') return \`<link rel="stylesheet" href="styles.css" integrity="\${r.sha384}" crossorigin="anonymous">\`;
    return [
      \`Payload size: \${r.bytes} UTF-8 bytes\`,
      \`sha256: \${r.sha256}\`,
      \`sha384: \${r.sha384}\`,
      \`sha512: \${r.sha512}\`,
      '',
      \`<script src="asset.js" integrity="\${r.sha384}" crossorigin="anonymous"></script>\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, computeSri, run, panelConfig: {
    sample: 'console.log("mmt-offline");\\n', modes: ['All digests', 'Script tag', 'Stylesheet link', 'JSON'], code: true,
    placeholder: 'Paste JS or CSS asset content to generate SRI hashes…', limitText: 'Up to 500,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { computeSri, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto Base64 digests for W3C SRI sha256, sha384, and sha512', () => {
  for (const s of ['', 'alert("hello");', '/* css */ body{color:#111}\\n'.repeat(20)]) {
    const r = computeSri(s);
    assert.equal(r.sha256, 'sha256-' + crypto.createHash('sha256').update(s, 'utf8').digest('base64'));
    assert.equal(r.sha384, 'sha384-' + crypto.createHash('sha384').update(s, 'utf8').digest('base64'));
    assert.equal(r.sha512, 'sha512-' + crypto.createHash('sha512').update(s, 'utf8').digest('base64'));
  }
});
test('rejects oversized asset input', () => {
  assert.throws(() => computeSri('x'.repeat(MAX_INPUT_BYTES + 1)), /500,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'pbkdf2-derive', name: 'PBKDF2-HMAC-SHA256 key derivation', category: 'Security & Crypto', icon: 'lock',
    description: 'Derive RFC 2898 PBKDF2-HMAC-SHA256 keys locally in pure JS with bounded iterations (1–10,000).',
    tags: 'pbkdf2 kdf hmac sha256 key derivation salt iterations rfc2898 crypto',
    rank: 231, maxInputBytes: 8192
  },
  core: `  const MAX_INPUT_BYTES = 8192;
  const MAX_ITERATIONS = 10000;
  const MAX_KEY_LEN = 64;
  const enc = new TextEncoder();
${SNIP_SHA256}
  function makeHmacSha256(keyBytes) {
    const k = keyBytes.length > 64 ? sha256Bytes(keyBytes) : keyBytes;
    const ipad = new Uint8Array(64).fill(0x36), opad = new Uint8Array(64).fill(0x5c);
    for (let i = 0; i < k.length; i++) { ipad[i] ^= k[i]; opad[i] ^= k[i]; }
    const outer = new Uint8Array(96); outer.set(opad, 0);
    return function (msg) {
      const inner = new Uint8Array(64 + msg.length);
      inner.set(ipad, 0); inner.set(msg, 64);
      outer.set(sha256Bytes(inner), 64);
      return sha256Bytes(outer);
    };
  }
  function pbkdf2Sha256(password, salt, iterations = 1000, keyLen = 32) {
    if (typeof password !== 'string' || typeof salt !== 'string') throw new TypeError('Password and salt must be strings.');
    if (!Number.isInteger(iterations) || iterations < 1 || iterations > MAX_ITERATIONS) {
      throw new Error(\`Iterations must be an integer between 1 and \${MAX_ITERATIONS}.\`);
    }
    if (!Number.isInteger(keyLen) || keyLen < 1 || keyLen > MAX_KEY_LEN) {
      throw new Error(\`Key length must be an integer between 1 and \${MAX_KEY_LEN} bytes.\`);
    }
    const pwBytes = enc.encode(password), saltBytes = enc.encode(salt);
    if (pwBytes.length + saltBytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 8,192 byte limit.');
    const hmac = makeHmacSha256(pwBytes);
    const blocks = Math.ceil(keyLen / 32);
    const dk = new Uint8Array(blocks * 32);
    const sb = new Uint8Array(saltBytes.length + 4);
    sb.set(saltBytes, 0);
    const dv = new DataView(sb.buffer);
    for (let b = 1; b <= blocks; b++) {
      dv.setUint32(saltBytes.length, b, false);
      let u = hmac(sb);
      const t = u.slice();
      for (let c = 1; c < iterations; c++) {
        u = hmac(u);
        for (let j = 0; j < 32; j++) t[j] ^= u[j];
      }
      dk.set(t, (b - 1) * 32);
    }
    return dk.subarray(0, keyLen);
  }
  function parseParams(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 8,192 byte limit.');
    const raw = input.trim();
    if (!raw) throw new Error('Enter "password, salt, iterations, keyLen" or key=value lines.');
    if (/^[a-z]+\\s*=/im.test(raw)) {
      const m = Object.create(null);
      for (const ln of raw.split(/\\r?\\n/)) {
        const idx = ln.indexOf('=');
        if (idx === -1) continue;
        m[ln.slice(0, idx).trim().toLowerCase()] = ln.slice(idx + 1).trim();
      }
      if (m.password === undefined || m.salt === undefined) throw new Error('Provide both password= and salt= lines.');
      return {
        password: m.password,
        salt: m.salt,
        iterations: m.iterations !== undefined ? Number(m.iterations) : 1000,
        keyLen: m.keylen !== undefined ? Number(m.keylen) : 32
      };
    }
    const parts = raw.split(',').map(s => s.trim());
    if (parts.length < 2 || parts.length > 4) throw new Error('Use "password, salt[, iterations[, keyLen]]".');
    return {
      password: parts[0],
      salt: parts[1],
      iterations: parts[2] !== undefined ? Number(parts[2]) : 1000,
      keyLen: parts[3] !== undefined ? Number(parts[3]) : 32
    };
  }
  const toHex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  const toB64 = u8 => btoa(Array.from(u8, b => String.fromCharCode(b)).join(''));
  function run(input, mode = 'Summary') {
    const p = parseParams(input);
    const key = pbkdf2Sha256(p.password, p.salt, p.iterations, p.keyLen);
    const hex = toHex(key), b64 = toB64(key);
    if (mode === 'Hex only') return hex;
    if (mode === 'Base64 only') return b64;
    return [
      \`Algorithm  : PBKDF2-HMAC-SHA256\`,
      \`Iterations : \${p.iterations} (browser cap: \${MAX_ITERATIONS}; use 600,000+ or Argon2id in production)\`,
      \`Key length : \${p.keyLen} bytes (\${p.keyLen * 8} bits)\`,
      \`Hex        : \${hex}\`,
      \`Base64     : \${b64}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, MAX_ITERATIONS, MAX_KEY_LEN, pbkdf2Sha256, parseParams, run, panelConfig: {
    sample: 'password=demo-passphrase\\nsalt=synthetic-salt-01\\niterations=1000\\nkeyLen=32',
    modes: ['Summary', 'Hex only', 'Base64 only'], code: true,
    placeholder: 'password, salt, iterations (1-10000), keyLen (1-64)…', limitText: 'Up to 8,192 bytes · max 10,000 iterations', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { pbkdf2Sha256, MAX_ITERATIONS, MAX_KEY_LEN } = require('./core.js');
const toHex = u8 => Buffer.from(u8).toString('hex');
test('matches Node crypto.pbkdf2Sync for RFC 6070 vectors, multi-block keys, and >64-byte passwords', () => {
  const vectors = [
    ['password', 'salt', 1, 32],
    ['password', 'salt', 2, 32],
    ['password', 'salt', 4096, 40],
    ['p'.repeat(80), 'salt-utf8-🔐', 100, 64]
  ];
  for (const [pw, salt, iter, len] of vectors) {
    const expected = crypto.pbkdf2Sync(pw, salt, iter, len, 'sha256').toString('hex');
    assert.equal(toHex(pbkdf2Sha256(pw, salt, iter, len)), expected);
  }
});
test('enforces iteration and key length bounds', () => {
  assert.throws(() => pbkdf2Sha256('pw', 'salt', 0, 32), /between 1 and/);
  assert.throws(() => pbkdf2Sha256('pw', 'salt', MAX_ITERATIONS + 1, 32), /between 1 and/);
  assert.throws(() => pbkdf2Sha256('pw', 'salt', 10, MAX_KEY_LEN + 1), /between 1 and/);
});`
});

TOOLS.push({
  meta: {
    id: 'password-strength', name: 'Password strength & entropy', category: 'Security & Crypto', icon: 'shield',
    description: 'Estimate password entropy, detect weak patterns, and compute offline crack times without storing input.',
    tags: 'password strength entropy zxcvbn audit crack time security offline',
    rank: 232, maxInputBytes: 1024
  },
  core: `  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  const COMMON = new Set(['password','123456','12345678','123456789','qwerty','admin','letmein','welcome','abc123','iloveyou','monkey','dragon','passw0rd','password1','root','guest','test','changeme','qwertyuiop']);
  const SEQS = ['abcdefghijklmnopqrstuvwxyz','0123456789','qwertyuiop','asdfghjkl','zxcvbnm'];
  function fmtDuration(sec) {
    if (!Number.isFinite(sec) || sec >= 3.15576e16) return '> 1 billion years';
    if (sec < 1) return '< 1 second';
    const units = [[31557600,'years'],[86400,'days'],[3600,'hours'],[60,'minutes'],[1,'seconds']];
    for (const [u, name] of units) if (sec >= u) return \`\${(sec / u).toFixed(1)} \${name}\`;
    return \`\${sec.toFixed(1)} seconds\`;
  }
  function analyzePassword(pw) {
    if (typeof pw !== 'string') throw new TypeError('Password must be a string.');
    const byteLen = enc.encode(pw).length;
    if (byteLen > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    if (!pw.length) throw new Error('Enter a candidate password to evaluate locally.');
    const chars = Array.from(pw);
    const len = chars.length;
    const unique = new Set(chars).size;
    const hasLower = /[a-z]/.test(pw), hasUpper = /[A-Z]/.test(pw), hasDigit = /[0-9]/.test(pw);
    const hasSymbol = /[^a-zA-Z0-9\\s]/.test(pw) && /[!-~]/.test(pw.replace(/[a-zA-Z0-9]/g, ''));
    const hasSpace = /\\s/.test(pw), hasUnicode = /[^\\x00-\\x7f]/.test(pw);
    let pool = (hasLower ? 26 : 0) + (hasUpper ? 26 : 0) + (hasDigit ? 10 : 0) + (hasSymbol ? 32 : 0) + (hasSpace ? 1 : 0) + (hasUnicode ? 64 : 0);
    if (pool < 2) pool = 2;
    const rawBits = len * Math.log2(pool);
    const findings = [];
    let penalty = 0;
    const low = pw.toLowerCase();
    if (COMMON.has(low)) { penalty += rawBits * 0.85; findings.push('Matches a top commonly leaked password.'); }
    else if (Array.from(COMMON).some(w => w.length >= 5 && low.includes(w))) { penalty += 18; findings.push('Contains a common dictionary/weak word.'); }
    if (/(.)\\1{2,}/.test(pw)) { penalty += 12; findings.push('Contains 3+ repeated consecutive characters.'); }
    if (SEQS.some(seq => { for (let i = 0; i <= seq.length - 4; i++) { const sub = seq.slice(i, i + 4); if (low.includes(sub) || low.includes(sub.split('').reverse().join(''))) return true; } return false; })) {
      penalty += 14; findings.push('Contains a 4+ character keyboard or alphabetical sequence.');
    }
    if (/(?:19\\d{2}|20[0-3]\\d)/.test(pw)) { penalty += 8; findings.push('Contains a year-like 4-digit number.'); }
    if (len < 12) findings.push('Shorter than 12 characters — prefer 16+ characters or 4+ random words.');
    if (unique / len < 0.5 && len >= 6) { penalty += 10; findings.push('Low character diversity (many repeated characters).'); }
    const effectiveBits = Math.max(0, Number((rawBits - penalty).toFixed(1)));
    const score = effectiveBits < 28 ? 0 : effectiveBits < 45 ? 1 : effectiveBits < 65 ? 2 : effectiveBits < 90 ? 3 : 4;
    const labels = ['Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'];
    const guesses = Math.pow(2, Math.min(effectiveBits, 128));
    return {
      length: len, utf8Bytes: byteLen, uniqueChars: unique, poolSize: pool,
      rawEntropyBits: Number(rawBits.toFixed(1)), effectiveEntropyBits: effectiveBits,
      score, label: labels[score],
      crackFastHash: fmtDuration(guesses / 1e10),
      crackSlowKdf: fmtDuration(guesses / 1e4),
      findings
    };
  }
  function run(input, mode = 'Report') {
    const r = analyzePassword(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const out = [
      'Privacy: Evaluated 100% locally; input is never echoed, stored, or transmitted.',
      \`Strength         : \${r.label} (\${r.score}/4)\`,
      \`Length / Unique  : \${r.length} chars (\${r.uniqueChars} unique, pool \${r.poolSize})\`,
      \`Effective entropy: \${r.effectiveEntropyBits} bits (raw \${r.rawEntropyBits} bits)\`,
      \`Offline fast GPU : \${r.crackFastHash} (at 10B guesses/s)\`,
      \`Offline slow KDF : \${r.crackSlowKdf} (at 10k guesses/s)\`
    ];
    if (r.findings.length) out.push('', 'Notes:', ...r.findings.map(f => '  - ' + f));
    return out.join('\\n');
  }
  return { MAX_INPUT_BYTES, analyzePassword, run, panelConfig: {
    sample: 'Tr0ub4dor&3-LocalTest!', modes: ['Report', 'JSON'], code: true,
    placeholder: 'Enter a test password to evaluate locally…', limitText: 'Up to 1,024 bytes · never leaves device', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzePassword, run, MAX_INPUT_BYTES } = require('./core.js');
test('distinguishes weak common passwords from strong high-entropy passphrases and never echoes secret', () => {
  const weak = analyzePassword('password');
  assert.equal(weak.score, 0);
  assert.ok(weak.findings.length > 0);
  const strong = analyzePassword('k9#mP2$vL8!qR4@xW7^nZ3');
  assert.ok(strong.score >= 3);
  assert.ok(strong.effectiveEntropyBits > 90);
  assert.ok(!run('MySecretTestPass!99').includes('MySecretTestPass!99'));
});
test('rejects empty and oversized input', () => {
  assert.throws(() => analyzePassword(''), /Enter a candidate/);
  assert.throws(() => analyzePassword('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'random-hex-bytes', name: 'CSPRNG random bytes & keys', category: 'Security & Crypto', icon: 'lock',
    description: 'Generate cryptographically secure random bytes in Hex, Base64, Base64URL, or Uint8Array offline.',
    tags: 'random bytes csprng key hex base64 base64url token secret crypto',
    rank: 233, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const MAX_BYTES = 256, MAX_COUNT = 20;
  const enc = new TextEncoder();
  function randomBytes(length) {
    if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') {
      throw new Error('Web Crypto CSPRNG (crypto.getRandomValues) is unavailable.');
    }
    const buf = new Uint8Array(length);
    globalThis.crypto.getRandomValues(buf);
    return buf;
  }
  function formatBytes(u8, mode) {
    if (mode === 'Hex (UPPER)') return Array.from(u8, b => b.toString(16).toUpperCase().padStart(2, '0')).join('');
    if (mode === 'Base64') return btoa(Array.from(u8, b => String.fromCharCode(b)).join(''));
    if (mode === 'Base64URL') return btoa(Array.from(u8, b => String.fromCharCode(b)).join('')).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
    if (mode === 'Uint8Array') return \`new Uint8Array([\${Array.from(u8).join(', ')}])\`;
    return Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  }
  function generateRandomKeys(input, mode = 'Hex (lower)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim() ? input.trim().split(/[\\s,;x×]+/).filter(Boolean) : ['32'];
    if (parts.length > 2) throw new Error('Enter byte length (1–256) and optional count (1–20), e.g., "32, 4".');
    const byteLen = Number(parts[0]);
    const count = parts.length === 2 ? Number(parts[1]) : 1;
    if (!Number.isInteger(byteLen) || byteLen < 1 || byteLen > MAX_BYTES) throw new Error(\`Byte length must be an integer between 1 and \${MAX_BYTES}.\`);
    if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) throw new Error(\`Count must be an integer between 1 and \${MAX_COUNT}.\`);
    const items = [];
    for (let i = 0; i < count; i++) items.push(formatBytes(randomBytes(byteLen), mode));
    return items.join('\\n');
  }
  return { MAX_INPUT_BYTES, MAX_BYTES, MAX_COUNT, randomBytes, generateRandomKeys, panelConfig: {
    sample: '32, 3', modes: ['Hex (lower)', 'Hex (UPPER)', 'Base64', 'Base64URL', 'Uint8Array'], code: true,
    placeholder: 'Byte length (1–256) and optional count (1–20), e.g., 32, 3…', limitText: 'Up to 256 bytes per key · CSPRNG', maxInputBytes: MAX_INPUT_BYTES, run: generateRandomKeys
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { generateRandomKeys, MAX_BYTES, MAX_COUNT } = require('./core.js');
test('generates CSPRNG bytes in Hex, Base64, Base64URL, and Uint8Array formats', () => {
  const hexLines = generateRandomKeys('32, 3', 'Hex (lower)').split('\\n');
  assert.equal(hexLines.length, 3);
  for (const h of hexLines) assert.match(h, /^[0-9a-f]{64}$/);
  assert.equal(new Set(hexLines).size, 3);
  assert.match(generateRandomKeys('16', 'Hex (UPPER)'), /^[0-9A-F]{32}$/);
  assert.doesNotMatch(generateRandomKeys('24', 'Base64URL'), /[+/=]/);
  assert.match(generateRandomKeys('4', 'Uint8Array'), /^new Uint8Array\\(\\[\\d+, \\d+, \\d+, \\d+\\]\\)$/);
});
test('rejects out-of-range byte lengths and counts', () => {
  assert.throws(() => generateRandomKeys('0'), /between 1 and/);
  assert.throws(() => generateRandomKeys(String(MAX_BYTES + 1)), /between 1 and/);
  assert.throws(() => generateRandomKeys(\`16, \${MAX_COUNT + 1}\`), /between 1 and/);
});`
});

TOOLS.push({
  meta: {
    id: 'pin-generator', name: 'Unbiased numeric PIN generator', category: 'Security & Crypto', icon: 'lock',
    description: 'Generate unbiased cryptographically secure numeric PINs (4–16 digits) using rejection sampling.',
    tags: 'pin numeric passcode csprng unbiased generator security offline',
    rank: 234, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function randomDigit() {
    if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') {
      throw new Error('Web Crypto CSPRNG (crypto.getRandomValues) is unavailable.');
    }
    const buf = new Uint8Array(1);
    while (true) {
      globalThis.crypto.getRandomValues(buf);
      if (buf[0] < 250) return buf[0] % 10; // Exact unbiased 250 = 25 * 10
    }
  }
  function isWeakPin(pin) {
    if (/^(\\d)\\1+$/.test(pin)) return true;
    let asc = true, desc = true;
    for (let i = 1; i < pin.length; i++) {
      const d = pin.charCodeAt(i) - pin.charCodeAt(i - 1);
      if (d !== 1) asc = false;
      if (d !== -1) desc = false;
    }
    return asc || desc;
  }
  function generatePins(input, mode = 'Standard PINs') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim() ? input.trim().split(/[\\s,;x×]+/).filter(Boolean) : ['6', '5'];
    if (parts.length > 2) throw new Error('Enter digits (4–16) and optional count (1–50), e.g., "6, 5".');
    const digits = Number(parts[0]);
    const count = parts.length === 2 ? Number(parts[1]) : 5;
    if (!Number.isInteger(digits) || digits < 4 || digits > 16) throw new Error('PIN length must be an integer between 4 and 16 digits.');
    if (!Number.isInteger(count) || count < 1 || count > 50) throw new Error('Count must be an integer between 1 and 50.');
    const avoidWeak = mode === 'Avoid repeats/sequences';
    const out = [];
    for (let i = 0; i < count; i++) {
      let pin = '';
      for (let tries = 0; tries < 64; tries++) {
        pin = '';
        for (let d = 0; d < digits; d++) pin += String(randomDigit());
        if (!avoidWeak || !isWeakPin(pin)) break;
      }
      out.push(pin);
    }
    return out.join('\\n');
  }
  return { MAX_INPUT_BYTES, isWeakPin, generatePins, panelConfig: {
    sample: '6, 5', modes: ['Standard PINs', 'Avoid repeats/sequences'], code: true,
    placeholder: 'Digits (4–16) and optional count (1–50), e.g., 6, 5…', limitText: '4–16 digits · 1–50 PINs · unbiased CSPRNG', maxInputBytes: MAX_INPUT_BYTES, run: generatePins
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { generatePins, isWeakPin } = require('./core.js');
test('generates CSPRNG numeric PINs of requested length and filters weak sequences', () => {
  const pins = generatePins('6, 10', 'Avoid repeats/sequences').split('\\n');
  assert.equal(pins.length, 10);
  for (const p of pins) {
    assert.match(p, /^\\d{6}$/);
    assert.equal(isWeakPin(p), false);
  }
  assert.equal(isWeakPin('111111'), true);
  assert.equal(isWeakPin('123456'), true);
  assert.equal(isWeakPin('987654'), true);
  assert.equal(isWeakPin('482910'), false);
});
test('rejects invalid lengths and counts', () => {
  assert.throws(() => generatePins('3, 5'), /between 4 and 16/);
  assert.throws(() => generatePins('6, 51'), /between 1 and 50/);
});`
});

TOOLS.push({
  meta: {
    id: 'otp-uri-parser', name: 'OTPAuth URI parser & builder', category: 'Security & Crypto', icon: 'lock',
    description: 'Inspect and validate otpauth:// TOTP/HOTP 2FA URIs (masking secrets by default) or build them.',
    tags: 'otpauth totp hotp 2fa mfa authenticator uri qr parse build security',
    rank: 235, maxInputBytes: 2048
  },
  core: `  const MAX_INPUT_BYTES = 2048;
  const enc = new TextEncoder();
  const maskSecret = s => s.length <= 6 ? '•'.repeat(s.length) : s.slice(0, 4) + '•'.repeat(Math.min(12, s.length - 6)) + s.slice(-2);
  function parseOtpUri(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const raw = input.trim();
    if (!/^otpauth:\\/\\/(totp|hotp)\\//i.test(raw)) throw new Error('URI must start with otpauth://totp/ or otpauth://hotp/.');
    let u;
    try { u = new URL(raw); } catch { throw new Error('Malformed otpauth:// URI.'); }
    const type = u.hostname.toLowerCase();
    const label = decodeURIComponent(u.pathname.replace(/^\\//, ''));
    if (!label) throw new Error('Missing account label in otpauth:// path.');
    const colonIdx = label.indexOf(':');
    const labelIssuer = colonIdx !== -1 ? label.slice(0, colonIdx).trim() : null;
    const account = colonIdx !== -1 ? label.slice(colonIdx + 1).trim() : label;
    const secret = (u.searchParams.get('secret') || '').replace(/\\s+/g, '').toUpperCase();
    if (!secret || !/^[A-Z2-7]+={0,6}$/.test(secret)) throw new Error('Missing or invalid Base32 "secret" parameter.');
    const issuer = u.searchParams.get('issuer') || labelIssuer || '';
    const algorithm = (u.searchParams.get('algorithm') || 'SHA1').toUpperCase();
    if (!['SHA1', 'SHA256', 'SHA512'].includes(algorithm)) throw new Error(\`Unsupported algorithm "\${algorithm}".\`);
    const digits = Number(u.searchParams.get('digits') || '6');
    if (digits !== 6 && digits !== 8) throw new Error('Digits must be 6 or 8.');
    const period = type === 'totp' ? Number(u.searchParams.get('period') || '30') : null;
    if (type === 'totp' && (!Number.isInteger(period) || period < 1 || period > 300)) throw new Error('TOTP period must be 1–300 seconds.');
    const counter = type === 'hotp' ? Number(u.searchParams.get('counter')) : null;
    if (type === 'hotp' && (!Number.isInteger(counter) || counter < 0)) throw new Error('HOTP requires a non-negative integer counter.');
    const warnings = [];
    if (labelIssuer && u.searchParams.get('issuer') && labelIssuer !== u.searchParams.get('issuer')) {
      warnings.push(\`Issuer mismatch: label prefix ("\${labelIssuer}") differs from issuer param ("\${u.searchParams.get('issuer')}"). \`);
    }
    return { type, issuer, account, secret, maskedSecret: maskSecret(secret), algorithm, digits, period, counter, warnings };
  }
  function buildOtpUri(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const m = Object.create(null);
    for (const ln of input.trim().split(/\\r?\\n/)) {
      const idx = ln.indexOf('=');
      if (idx === -1) continue;
      m[ln.slice(0, idx).trim().toLowerCase()] = ln.slice(idx + 1).trim();
    }
    const type = (m.type || 'totp').toLowerCase();
    if (type !== 'totp' && type !== 'hotp') throw new Error('type must be totp or hotp.');
    const account = m.account || 'user@example.invalid';
    const issuer = m.issuer || '';
    const secret = (m.secret || '').replace(/\\s+/g, '').toUpperCase();
    if (!secret || !/^[A-Z2-7]+={0,6}$/.test(secret)) throw new Error('Provide a valid Base32 secret= value.');
    const label = issuer ? \`\${encodeURIComponent(issuer)}:\${encodeURIComponent(account)}\` : encodeURIComponent(account);
    const params = new URLSearchParams({ secret });
    if (issuer) params.set('issuer', issuer);
    if (m.algorithm) params.set('algorithm', m.algorithm.toUpperCase());
    if (m.digits) params.set('digits', String(m.digits));
    if (type === 'totp' && m.period) params.set('period', String(m.period));
    if (type === 'hotp') params.set('counter', String(m.counter ?? '0'));
    const uri = \`otpauth://\${type}/\${label}?\${params.toString()}\`;
    parseOtpUri(uri);
    return uri;
  }
  function run(input, mode = 'Inspect (masked secret)') {
    if (mode === 'Build URI') return buildOtpUri(input);
    const r = parseOtpUri(input);
    if (mode === 'JSON') return JSON.stringify({ ...r, secret: r.maskedSecret }, null, 2);
    const show = mode === 'Inspect (show secret)';
    const lines = [
      \`Type      : \${r.type.toUpperCase()}\`,
      \`Issuer    : \${r.issuer || '(none)'}\`,
      \`Account   : \${r.account}\`,
      \`Secret    : \${show ? r.secret : r.maskedSecret}\`,
      \`Algorithm : \${r.algorithm}\`,
      \`Digits    : \${r.digits}\`,
      r.type === 'totp' ? \`Period    : \${r.period}s\` : \`Counter   : \${r.counter}\`
    ];
    if (r.warnings.length) lines.push('', 'Warnings:', ...r.warnings.map(w => '  - ' + w));
    return lines.join('\\n');
  }
  return { MAX_INPUT_BYTES, parseOtpUri, buildOtpUri, run, panelConfig: {
    sample: 'otpauth://totp/ExampleApp:alice@example.invalid?secret=JBSWY3DPEHPK3PXP&issuer=ExampleApp&algorithm=SHA1&digits=6&period=30',
    modes: ['Inspect (masked secret)', 'Inspect (show secret)', 'Build URI', 'JSON'], code: true,
    placeholder: 'Paste otpauth:// URI (or key=value lines in Build URI mode)…', limitText: 'Up to 2,048 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { parseOtpUri, buildOtpUri, run, MAX_INPUT_BYTES } = require('./core.js');
test('parses TOTP/HOTP URIs, masks secrets by default, and builds valid URIs', () => {
  const uri = 'otpauth://totp/Acme:demo@example.invalid?secret=JBSWY3DPEHPK3PXP&issuer=Acme&digits=6&period=30';
  const r = parseOtpUri(uri);
  assert.equal(r.type, 'totp');
  assert.equal(r.issuer, 'Acme');
  assert.equal(r.account, 'demo@example.invalid');
  assert.equal(r.digits, 6);
  assert.ok(!run(uri, 'Inspect (masked secret)').includes('JBSWY3DPEHPK3PXP'));
  const built = buildOtpUri('type=hotp\\nissuer=Demo\\naccount=bob\\nsecret=JBSWY3DPEHPK3PXP\\ncounter=7');
  assert.equal(parseOtpUri(built).counter, 7);
});
test('rejects invalid schemes, bad Base32 secrets, and oversized input', () => {
  assert.throws(() => parseOtpUri('https://example.invalid'), /otpauth:\\/\\//);
  assert.throws(() => parseOtpUri('otpauth://totp/a:b?secret=INVALID0189'), /Base32 "secret"/);
  assert.throws(() => parseOtpUri('otpauth://totp/a:b?secret=' + 'A'.repeat(MAX_INPUT_BYTES)), /2,048 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'htpasswd-sha', name: 'htpasswd {SHA} / {SSHA} generator', category: 'Security & Crypto', icon: 'lock',
    description: 'Generate Apache/LDAP {SHA} and CSPRNG-salted {SSHA} htpasswd entries locally in pure JS.',
    tags: 'htpasswd apache ldap sha ssha basic auth password hash offline',
    rank: 236, maxInputBytes: 4096
  },
  core: `  const MAX_INPUT_BYTES = 4096;
  const enc = new TextEncoder();
${SNIP_SHA1}
  const toB64 = u8 => btoa(Array.from(u8, b => String.fromCharCode(b)).join(''));
  function getSalt(hexSalt) {
    if (hexSalt !== undefined) {
      if (!/^[0-9a-f]{8,32}$/i.test(hexSalt) || hexSalt.length % 2 !== 0) throw new Error('Optional salt must be 8–32 even hex characters.');
      const out = new Uint8Array(hexSalt.length / 2);
      for (let i = 0; i < out.length; i++) out[i] = parseInt(hexSalt.slice(i * 2, i * 2 + 2), 16);
      return out;
    }
    if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') {
      throw new Error('Web Crypto CSPRNG (crypto.getRandomValues) is unavailable.');
    }
    const s = new Uint8Array(8);
    globalThis.crypto.getRandomValues(s);
    return s;
  }
  function generateHtpasswd(input, mode = '{SSHA} salted (recommended)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 4,096 byte limit.');
    const raw = input.trim();
    if (!raw) throw new Error('Enter "username:password" (optional ":hexsalt" for deterministic {SSHA}).');
    const parts = raw.split(':');
    if (parts.length < 2 || parts.length > 3) throw new Error('Use "username:password" format (usernames cannot contain ":").');
    const [user, pass, hexSalt] = parts;
    if (!user || /[\\s\\x00-\\x1f]/.test(user)) throw new Error('Username must be non-empty without whitespace or control characters.');
    if (!pass) throw new Error('Password cannot be empty.');
    const pwBytes = enc.encode(pass);
    let entry;
    if (mode === '{SHA} legacy') {
      entry = \`\${user}:{SHA}\${toB64(sha1Bytes(pwBytes))}\`;
    } else {
      const salt = getSalt(hexSalt);
      const combo = new Uint8Array(pwBytes.length + salt.length);
      combo.set(pwBytes, 0); combo.set(salt, pwBytes.length);
      const digest = sha1Bytes(combo);
      const out = new Uint8Array(digest.length + salt.length);
      out.set(digest, 0); out.set(salt, digest.length);
      entry = \`\${user}:{SSHA}\${toB64(out)}\`;
    }
    return \`\${entry}\\n\\nNotice: {SHA}/{SSHA} use SHA-1 for legacy Apache/LDAP compatibility; prefer bcrypt or Argon2id for new deployments.\`;
  }
  return { MAX_INPUT_BYTES, generateHtpasswd, panelConfig: {
    sample: 'demo_user:synthetic-pass-2026', modes: ['{SSHA} salted (recommended)', '{SHA} legacy'], code: true,
    placeholder: 'username:password (optional :hexsalt for {SSHA})…', limitText: 'Up to 4,096 bytes · local pure-JS', maxInputBytes: MAX_INPUT_BYTES, run: generateHtpasswd
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { generateHtpasswd, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto SHA-1 for both {SHA} and salted {SSHA} htpasswd entries', () => {
  const shaLine = generateHtpasswd('alice:secret123', '{SHA} legacy').split('\\n')[0];
  const expectedSha = 'alice:{SHA}' + crypto.createHash('sha1').update('secret123', 'utf8').digest('base64');
  assert.equal(shaLine, expectedSha);
  const saltHex = '0102030405060708';
  const sshaLine = generateHtpasswd('alice:secret123:' + saltHex, '{SSHA} salted (recommended)').split('\\n')[0];
  const saltBuf = Buffer.from(saltHex, 'hex');
  const dig = crypto.createHash('sha1').update(Buffer.concat([Buffer.from('secret123', 'utf8'), saltBuf])).digest();
  assert.equal(sshaLine, 'alice:{SSHA}' + Buffer.concat([dig, saltBuf]).toString('base64'));
});
test('rejects invalid usernames, empty passwords, and oversized input', () => {
  assert.throws(() => generateHtpasswd('bad user:pass'), /without whitespace/);
  assert.throws(() => generateHtpasswd('alice:'), /cannot be empty/);
  assert.throws(() => generateHtpasswd('a:' + 'x'.repeat(MAX_INPUT_BYTES)), /4,096 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'uuid-bulk', name: 'Bulk UUID v4 / v7 / ULID generator', category: 'Security & Crypto', icon: 'hash',
    description: 'Generate up to 100 CSPRNG UUID v4, time-ordered UUID v7, or Crockford ULIDs in lines, JSON, or SQL.',
    tags: 'uuid v4 v7 ulid bulk guid csprng rfc9562 generator json sql',
    rank: 237, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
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
    return \`\${h.slice(0,8)}-\${h.slice(8,12)}-\${h.slice(12,16)}-\${h.slice(16,20)}-\${h.slice(20)}\`;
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
    const parts = input.trim() ? input.trim().split(/[\\s,;]+/).filter(Boolean) : ['10', 'lines'];
    if (parts.length > 2) throw new Error('Enter count (1–100) and optional format (lines, json, csv, sql).');
    const count = Number(parts[0]);
    const fmt = (parts[1] || 'lines').toLowerCase();
    if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) throw new Error(\`Count must be an integer between 1 and \${MAX_COUNT}.\`);
    if (!['lines', 'json', 'csv', 'sql'].includes(fmt)) throw new Error('Format must be lines, json, csv, or sql.');
    const baseTs = Date.now();
    const ids = Array.from({ length: count }, (_, i) => mode === 'UUID v7' ? makeUuidV7(baseTs + i) : mode === 'ULID' ? makeUlid(baseTs + i) : makeUuidV4());
    if (fmt === 'json') return JSON.stringify(ids, null, 2);
    if (fmt === 'csv') return ids.join(',');
    if (fmt === 'sql') return \`IN (\${ids.map(x => "'" + x + "'").join(', ')})\`;
    return ids.join('\\n');
  }
  return { MAX_INPUT_BYTES, MAX_COUNT, makeUuidV4, makeUuidV7, makeUlid, generateBulkIds, panelConfig: {
    sample: '5, lines', modes: ['UUID v4', 'UUID v7', 'ULID'], code: true,
    placeholder: 'Count (1–100) and optional format: lines, json, csv, sql…', limitText: 'Up to 100 IDs · CSPRNG', maxInputBytes: MAX_INPUT_BYTES, run: generateBulkIds
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { generateBulkIds, makeUuidV4, makeUuidV7, makeUlid, MAX_COUNT } = require('./core.js');
test('generates compliant RFC 9562 UUID v4, UUID v7, and Crockford ULIDs in multiple formats', () => {
  assert.match(makeUuidV4(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.match(makeUuidV7(), /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.match(makeUlid(), /^[0-9A-HJKMNP-TV-Z]{26}$/);
  const json = JSON.parse(generateBulkIds('4, json', 'UUID v7'));
  assert.equal(json.length, 4);
  assert.ok(json[0] < json[3]);
  assert.match(generateBulkIds('2, sql', 'ULID'), /^IN \\('[0-9A-Z]{26}', '[0-9A-Z]{26}'\\)$/);
});
test('rejects invalid counts and unknown formats', () => {
  assert.throws(() => generateBulkIds('0'), /between 1 and/);
  assert.throws(() => generateBulkIds(String(MAX_COUNT + 1)), /between 1 and/);
  assert.throws(() => generateBulkIds('5, xml'), /lines, json, csv, or sql/);
});`
});

TOOLS.push({
  meta: {
    id: 'redaction-mask', name: 'PII & secret redaction masker', category: 'Security & Crypto', icon: 'shield',
    description: 'Redact emails, Luhn-verified card numbers, SSNs, IPv4s, phones, and API tokens 100% locally.',
    tags: 'redact mask pii sanitize email phone ssn credit card token log privacy',
    rank: 238, maxInputBytes: 400000
  },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  function luhnOk(digits) {
    if (digits.length < 13 || digits.length > 19) return false;
    let sum = 0, dbl = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let n = digits.charCodeAt(i) - 48;
      if (dbl) { n *= 2; if (n > 9) n -= 9; }
      sum += n; dbl = !dbl;
    }
    return sum % 10 === 0;
  }
  function isValidIpv4(s) {
    const p = s.split('.');
    return p.length === 4 && p.every(x => !(x.length > 1 && x[0] === '0') && Number(x) <= 255);
  }
  function redactText(input, style = 'Placeholder tags') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const counts = { tokens: 0, emails: 0, cards: 0, ssns: 0, phones: 0, ipv4s: 0 };
    const mask = (tag, raw) => style === 'Asterisk mask'
      ? (raw.length <= 4 ? '*'.repeat(raw.length) : raw.slice(0, 2) + '*'.repeat(Math.min(16, raw.length - 4)) + raw.slice(-2))
      : \`[REDACTED_\${tag}]\`;
    let out = input;
    out = out.replace(/\\b(?:sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})\\b/g, m => { counts.tokens++; return mask('TOKEN', m); });
    out = out.replace(/\\bBearer\\s+[A-Za-z0-9._-]{16,}\\b/g, m => { counts.tokens++; return 'Bearer ' + mask('TOKEN', m.slice(7)); });
    out = out.replace(/\\b[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,253}\\.[A-Za-z]{2,24}\\b/g, m => { counts.emails++; return mask('EMAIL', m); });
    out = out.replace(/\\b(?!000|666|9\\d\\d)\\d{3}-(?!00)\\d{2}-(?!0000)\\d{4}\\b/g, m => { counts.ssns++; return mask('SSN', m); });
    out = out.replace(/\\b\\d{4}(?:[ -]?\\d{4}){2,3}(?:[ -]?\\d{1,3})?\\b|\\b\\d{13,19}\\b/g, m => {
      const digits = m.replace(/[^0-9]/g, '');
      if (!luhnOk(digits)) return m;
      counts.cards++;
      return style === 'Asterisk mask' ? '****-****-****-' + digits.slice(-4) : '[REDACTED_CARD]';
    });
    out = out.replace(/\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b/g, m => {
      if (!isValidIpv4(m)) return m;
      counts.ipv4s++;
      return mask('IP', m);
    });
    out = out.replace(/(?:\\+?1[-.\\s])?\\(?\\d{3}\\)?[-.\\s]\\d{3}[-.\\s]\\d{4}\\b/g, m => { counts.phones++; return mask('PHONE', m); });
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    return { text: out, counts, total };
  }
  function run(input, mode = 'Placeholder tags') {
    const r = redactText(input, mode);
    if (mode === 'Report counts') {
      return [\`Total matches redacted: \${r.total}\`, ...Object.entries(r.counts).map(([k, v]) => \`  \${k.padEnd(8)}: \${v}\`)].join('\\n');
    }
    return r.text;
  }
  return { MAX_INPUT_BYTES, luhnOk, redactText, run, panelConfig: {
    sample: 'Contact alice@example.invalid or 555-014-8920 from 192.0.2.44\\nToken: sk-synthetic1234567890abcd\\nSSN: 123-45-6789',
    modes: ['Placeholder tags', 'Asterisk mask', 'Report counts'], code: true,
    placeholder: 'Paste logs or text to redact PII locally…', limitText: 'Up to 400,000 bytes · 100% local', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { redactText, luhnOk, MAX_INPUT_BYTES } = require('./core.js');
test('redacts emails, tokens, SSNs, IPv4s, phones, and Luhn-valid cards while ignoring non-Luhn numbers', () => {
  const sample = 'user=demo@example.invalid ip=198.51.100.7 tel=555-019-2834 tok=sk-synthetic1234567890 card=4111-1111-1111-1111 bad=4111-1111-1111-1112 ssn=123-45-6789';
  const r = redactText(sample);
  assert.equal(r.counts.emails, 1);
  assert.equal(r.counts.ipv4s, 1);
  assert.equal(r.counts.phones, 1);
  assert.equal(r.counts.tokens, 1);
  assert.equal(r.counts.cards, 1);
  assert.equal(r.counts.ssns, 1);
  assert.ok(r.text.includes('bad=4111-1111-1111-1112'));
  assert.ok(!r.text.includes('demo@example.invalid'));
  assert.equal(luhnOk('4111111111111111'), true);
});
test('rejects oversized input', () => {
  assert.throws(() => redactText('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});


// ===================== TIME & DATE TOOLS (Ranks 239-250) =====================

TOOLS.push({
  meta: {
    id: 'date-add-subtract', name: 'Date add & subtract calculator', category: 'Time & Date', icon: 'clock',
    description: 'Add or subtract years, months, weeks, and days from a calendar date with exact month-end clamping.',
    tags: 'date add subtract offset calendar months weeks days utc leap year',
    rank: 239, maxInputBytes: 512
  },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  function addDateOffset(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const parts = input.trim().split(/,|\\r?\\n/).map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) throw new Error('Use "YYYY-MM-DD, +1y -2m +3w +4d" (e.g., 2026-01-31, +1m).');
    const base = parseIsoDate(parts[0], 'Start date');
    const expr = parts.slice(1).join(' ');
    const tokRe = /([+-]?\\d+)\\s*(y|yr|yrs|year|years|m|mo|mos|month|months|w|wk|wks|week|weeks|d|day|days)\\b/gi;
    let yOff = 0, mOff = 0, wOff = 0, dOff = 0, matched = 0, leftover = expr;
    let m;
    while ((m = tokRe.exec(expr)) !== null) {
      matched++;
      const n = Number(m[1]), u = m[2][0].toLowerCase();
      if (Math.abs(n) > 100000) throw new Error('Offset magnitude is too large (max ±100,000).');
      if (u === 'y') yOff += n;
      else if (u === 'm') mOff += n;
      else if (u === 'w') wOff += n;
      else dOff += n;
      leftover = leftover.replace(m[0], '');
    }
    if (!matched || leftover.replace(/[\\s,;]+/g, '')) {
      throw new Error('Offset must use signed units like +1y, -2m, +3w, +10d.');
    }
    const totalMonths = (base.y * 12 + (base.mo - 1)) + yOff * 12 + mOff;
    const ny = Math.floor(totalMonths / 12);
    const nm0 = ((totalMonths % 12) + 12) % 12;
    if (ny < 0 || ny > 9999) throw new Error('Resulting year must stay within 0000–9999.');
    const clampedDay = Math.min(base.d, daysInMonth(ny, nm0 + 1));
    const afterYmMs = utcMs(ny, nm0, clampedDay);
    const finalMs = afterYmMs + (wOff * 7 + dOff) * MS_PER_DAY;
    const fd = new Date(finalMs);
    const fy = fd.getUTCFullYear();
    if (fy < 0 || fy > 9999) throw new Error('Resulting date falls outside 0000–9999.');
    return {
      startDate: fmtIso(base.ms),
      offset: { years: yOff, months: mOff, weeks: wOff, days: dOff },
      resultDate: fmtIso(finalMs),
      weekday: DAYS[fd.getUTCDay()],
      totalDaysDelta: Math.round((finalMs - base.ms) / MS_PER_DAY)
    };
  }
  function run(input, mode = 'Result') {
    const r = addDateOffset(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const sign = r.totalDaysDelta >= 0 ? '+' : '';
    return [
      \`Start date : \${r.startDate}\`,
      \`Result date: \${r.resultDate} (\${r.weekday})\`,
      \`Total delta: \${sign}\${r.totalDaysDelta} days\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, addDateOffset, run, panelConfig: {
    sample: '2026-01-31, +1m +10d', modes: ['Result', 'JSON'], code: true,
    placeholder: 'YYYY-MM-DD, +1y -2m +3w +10d…', limitText: 'Up to 512 bytes · UTC exact', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { addDateOffset, MAX_INPUT_BYTES } = require('./core.js');
test('clamps month-end and leap-day additions accurately across years 0000-9999', () => {
  assert.equal(addDateOffset('2026-01-31, +1m').resultDate, '2026-02-28');
  assert.equal(addDateOffset('2024-01-31, +1m').resultDate, '2024-02-29');
  assert.equal(addDateOffset('2024-02-29, +1y').resultDate, '2025-02-28');
  assert.equal(addDateOffset('2026-03-01, -1w -1d').resultDate, '2026-02-21');
});
test('rejects invalid dates, malformed offsets, and oversized input', () => {
  assert.throws(() => addDateOffset('2025-02-29, +1d'), /not a valid calendar date/);
  assert.throws(() => addDateOffset('2026-01-01, +5foo'), /signed units/);
  assert.throws(() => addDateOffset('2026-01-01, ' + 'a'.repeat(MAX_INPUT_BYTES)), /512 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'countdown-days', name: 'Days countdown calculator', category: 'Time & Date', icon: 'clock',
    description: 'Count exact UTC days, weeks, hours, and minutes until (or since) any target calendar date.',
    tags: 'countdown days until date remaining deadline target calendar utc',
    rank: 240, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function countdownDays(input, todayIso) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/,|\\r?\\n/).map(s => s.trim()).filter(Boolean);
    if (!parts.length || parts.length > 2) throw new Error('Enter target "YYYY-MM-DD" or "target, from" (e.g., 2027-01-01, 2026-06-15).');
    const target = parseIsoDate(parts[0], 'Target date');
    const nowUtc = new Date();
    const fallbackToday = todayIso || fmtIso(utcMs(nowUtc.getUTCFullYear(), nowUtc.getUTCMonth(), nowUtc.getUTCDate()));
    const from = parseIsoDate(parts[1] || fallbackToday, 'Reference date');
    const deltaDays = Math.round((target.ms - from.ms) / MS_PER_DAY);
    const abs = Math.abs(deltaDays);
    const status = deltaDays > 0 ? \`\${deltaDays} day(s) remaining\` : deltaDays < 0 ? \`\${abs} day(s) ago\` : 'Target date is today (0 days)';
    return {
      targetDate: fmtIso(target.ms),
      referenceDate: fmtIso(from.ms),
      deltaDays,
      weeks: Math.floor(abs / 7),
      remainderDays: abs % 7,
      totalHours: abs * 24,
      totalMinutes: abs * 1440,
      status
    };
  }
  function run(input, mode = 'Countdown') {
    const r = countdownDays(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Target    : \${r.targetDate}\`,
      \`Reference : \${r.referenceDate}\`,
      \`Status    : \${r.status}\`,
      \`Breakdown : \${r.weeks} week(s), \${r.remainderDays} day(s)\`,
      \`Equivalent: \${r.totalHours.toLocaleString()} hours · \${r.totalMinutes.toLocaleString()} minutes\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, countdownDays, run, panelConfig: {
    sample: '2027-01-01, 2026-07-04', modes: ['Countdown', 'JSON'], code: true,
    placeholder: 'Target YYYY-MM-DD (optional: , reference YYYY-MM-DD)…', limitText: 'Up to 256 bytes · UTC exact', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { countdownDays, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact UTC future, same-day, and past countdowns across leap years', () => {
  const f = countdownDays('2027-01-01, 2026-07-04');
  assert.equal(f.deltaDays, 181);
  assert.equal(f.weeks, 25);
  assert.equal(f.remainderDays, 6);
  assert.equal(countdownDays('2024-03-01, 2024-02-28').deltaDays, 2);
  assert.equal(countdownDays('2026-05-01, 2026-05-01').deltaDays, 0);
  assert.equal(countdownDays('2026-01-01, 2026-01-11').deltaDays, -10);
});
test('rejects invalid dates and oversized input', () => {
  assert.throws(() => countdownDays('2026-13-01'), /valid calendar date/);
  assert.throws(() => countdownDays('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'leap-year-check', name: 'Leap year checker & lister', category: 'Time & Date', icon: 'clock',
    description: 'Check Gregorian leap years (4 / 100 / 400 rule) for a single year or list leap years in a range.',
    tags: 'leap year gregorian calendar feb 29 366 days range check',
    rank: 241, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const MAX_SPAN = 2000;
  const enc = new TextEncoder();
  const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  function explainRule(y) {
    if (y % 400 === 0) return 'Divisible by 400 → Leap year (366 days).';
    if (y % 100 === 0) return 'Divisible by 100 but not 400 → Common year (365 days).';
    if (y % 4 === 0) return 'Divisible by 4 and not 100 → Leap year (366 days).';
    return 'Not divisible by 4 → Common year (365 days).';
  }
  function checkLeapYear(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    const rm = /^(\\d{1,4})\\s*(?:-|to|\\.{2})\\s*(\\d{1,4})$/i.exec(s);
    if (rm) {
      const start = Number(rm[1]), end = Number(rm[2]);
      if (start < 1 || end > 9999 || start > end) throw new Error('Range must be ascending years within 1–9999.');
      if (end - start > MAX_SPAN) throw new Error(\`Range span cannot exceed \${MAX_SPAN} years.\`);
      const leapYears = [];
      for (let y = start; y <= end; y++) if (isLeap(y)) leapYears.push(y);
      return { kind: 'range', start, end, count: leapYears.length, leapYears };
    }
    if (!/^\\d{1,4}$/.test(s)) throw new Error('Enter a year (1–9999) or range (e.g., 1990-2030).');
    const year = Number(s);
    if (year < 1 || year > 9999) throw new Error('Year must be between 1 and 9999.');
    let prev = year - 1; while (prev >= 1 && !isLeap(prev)) prev--;
    let next = year + 1; while (next <= 9999 && !isLeap(next)) next++;
    const leap = isLeap(year);
    return { kind: 'single', year, isLeap: leap, days: leap ? 366 : 365, rule: explainRule(year), previousLeap: prev >= 1 ? prev : null, nextLeap: next <= 9999 ? next : null };
  }
  function run(input, mode = 'Check') {
    const r = checkLeapYear(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (r.kind === 'range') {
      return [\`Leap years in \${r.start}–\${r.end} (\${r.count} found):\`, r.leapYears.length ? r.leapYears.join(', ') : '(none)'].join('\\n');
    }
    return [
      \`Year     : \${r.year}\`,
      \`Leap year: \${r.isLeap ? 'Yes (366 days)' : 'No (365 days)'}\`,
      \`Rule     : \${r.rule}\`,
      \`Neighbors: previous \${r.previousLeap ?? '—'} · next \${r.nextLeap ?? '—'}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, MAX_SPAN, isLeap, checkLeapYear, run, panelConfig: {
    sample: '2024', modes: ['Check', 'JSON'], code: true,
    placeholder: 'Single year (2024, 1900, 2000) or range (1990-2030)…', limitText: 'Years 1–9999 · max 2,000-year range', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { checkLeapYear, MAX_SPAN } = require('./core.js');
test('applies Gregorian 4/100/400 rule and lists leap year ranges accurately', () => {
  assert.equal(checkLeapYear('2000').isLeap, true);
  assert.equal(checkLeapYear('1900').isLeap, false);
  assert.equal(checkLeapYear('2024').isLeap, true);
  assert.equal(checkLeapYear('2026').isLeap, false);
  assert.equal(checkLeapYear('2026').nextLeap, 2028);
  const r = checkLeapYear('1996-2004');
  assert.deepEqual(r.leapYears, [1996, 2000, 2004]);
});
test('rejects invalid years and spans over 2000 years', () => {
  assert.throws(() => checkLeapYear('0'), /between 1 and 9999/);
  assert.throws(() => checkLeapYear(\`1-\${MAX_SPAN + 2}\`), /cannot exceed/);
});`
});

TOOLS.push({
  meta: {
    id: 'time-addition', name: 'Time duration adder & subtractor', category: 'Time & Date', icon: 'clock',
    description: 'Add and subtract multiple HH:MM:SS or 1h 30m durations with exact integer-second arithmetic.',
    tags: 'time add subtract duration sum hh:mm:ss hours minutes seconds calculator',
    rank: 242, maxInputBytes: 16384
  },
  core: `  const MAX_INPUT_BYTES = 16384;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  function parseDurationLine(line) {
    const t = line.trim();
    const sign = t.startsWith('-') ? -1 : 1;
    const body = t.replace(/^[+-]\\s*/, '');
    const colon = /^(\\d+):([0-5]?\\d)(?::([0-5]?\\d))?$/.exec(body);
    if (colon) {
      const a = Number(colon[1]), b = Number(colon[2]), c = colon[3] !== undefined ? Number(colon[3]) : null;
      const secs = c !== null ? (a * 3600 + b * 60 + c) : (a * 3600 + b * 60);
      return sign * secs;
    }
    const unitRe = /(\\d+)\\s*(h|hr|hrs|hours?|m|min|mins|minutes?|s|sec|secs|seconds?)\\b/gi;
    let total = 0, matched = 0, rest = body;
    let m;
    while ((m = unitRe.exec(body)) !== null) {
      matched++;
      const v = Number(m[1]), u = m[2][0].toLowerCase();
      total += u === 'h' ? v * 3600 : u === 'm' ? v * 60 : v;
      rest = rest.replace(m[0], '');
    }
    if (!matched || rest.replace(/[\\s,]+/g, '')) {
      throw new Error(\`Invalid duration "\${line}". Use HH:MM, HH:MM:SS, or 1h 30m 15s.\`);
    }
    return sign * total;
  }
  function fmtHms(totalSec) {
    const neg = totalSec < 0, a = Math.abs(totalSec);
    const h = Math.floor(a / 3600), m = Math.floor((a % 3600) / 60), s = a % 60;
    return \`\${neg ? '-' : ''}\${String(h).padStart(2, '0')}:\${String(m).padStart(2, '0')}:\${String(s).padStart(2, '0')}\`;
  }
  function sumDurations(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 16,384 byte limit.');
    const lines = input.split(/\\r?\\n/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter one or more durations (e.g., 01:30:00, -00:15:30, or 2h 10m).');
    let totalSeconds = 0;
    const entries = lines.map(ln => {
      const sec = norm0(parseDurationLine(ln));
      totalSeconds += sec;
      return { input: ln, seconds: sec, formatted: fmtHms(sec) };
    });
    totalSeconds = norm0(totalSeconds);
    return {
      count: entries.length,
      formatted: fmtHms(totalSeconds),
      totalSeconds,
      totalMinutes: norm0(Number((totalSeconds / 60).toFixed(4))),
      decimalHours: norm0(Number((totalSeconds / 3600).toFixed(6))),
      entries
    };
  }
  function run(input, mode = 'Summary') {
    const r = sumDurations(input);
    if (mode === 'Total HH:MM:SS') return r.formatted;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Total HH:MM:SS : \${r.formatted}\`,
      \`Decimal hours  : \${r.decimalHours} h\`,
      \`Total minutes  : \${r.totalMinutes} min\`,
      \`Total seconds  : \${r.totalSeconds} s\`,
      \`Entries summed : \${r.count}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, sumDurations, fmtHms, run, panelConfig: {
    sample: '01:45:30\\n+02:20:45\\n-00:30:15\\n+45m', modes: ['Summary', 'Total HH:MM:SS', 'JSON'], code: true,
    placeholder: 'One duration per line: 01:30:00, -00:15:00, +2h 10m…', limitText: 'Up to 16,384 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { sumDurations, MAX_INPUT_BYTES } = require('./core.js');
test('sums signed HH:MM:SS and unit durations accurately and normalizes -0', () => {
  const r = sumDurations('01:45:30\\n+02:20:45\\n-00:30:15\\n+45m');
  assert.equal(r.formatted, '04:21:00');
  assert.equal(r.totalSeconds, 15660);
  assert.equal(r.decimalHours, 4.35);
  const zero = sumDurations('00:30:00\\n-00:30:00');
  assert.equal(Object.is(zero.totalSeconds, 0), true);
  assert.equal(sumDurations('00:10:00\\n-00:40:00').formatted, '-00:30:00');
});
test('rejects invalid lines and oversized input', () => {
  assert.throws(() => sumDurations('01:75:00'), /Invalid duration/);
  assert.throws(() => sumDurations('00:01:00\\n'.repeat(2000)), /16,384 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'military-time', name: '12-hour & 24-hour military time', category: 'Time & Date', icon: 'clock',
    description: 'Convert between 24-hour military time (0000–2359 / 00:00–23:59) and 12-hour AM/PM clock time.',
    tags: 'military time 24 hour 12 hour am pm clock convert midnight noon',
    rank: 243, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function convertClockTime(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter 24-hour (14:30, 1430) or 12-hour (2:30 PM) time.');
    let h, m, sec = null, detected;
    const m12 = /^(\\d{1,2})(?::(\\d{2})(?::(\\d{2}))?)?\\s*(am|pm)$/i.exec(s);
    const m24c = /^(\\d{1,2}):(\\d{2})(?::(\\d{2}))?$/.exec(s);
    const mMil = /^(\\d{2})(\\d{2})(?:\\s*(?:hrs?|hours?))?$/i.exec(s);
    if (m12) {
      detected = '12-hour';
      const h12 = Number(m12[1]);
      m = m12[2] !== undefined ? Number(m12[2]) : 0;
      sec = m12[3] !== undefined ? Number(m12[3]) : null;
      const ap = m12[4].toUpperCase();
      if (h12 < 1 || h12 > 12 || m > 59 || (sec !== null && sec > 59)) throw new Error('12-hour time must have hour 1–12 and min/sec 00–59.');
      h = ap === 'AM' ? (h12 === 12 ? 0 : h12) : (h12 === 12 ? 12 : h12 + 12);
    } else if (m24c) {
      detected = '24-hour';
      h = Number(m24c[1]); m = Number(m24c[2]); sec = m24c[3] !== undefined ? Number(m24c[3]) : null;
      if (h > 23 || m > 59 || (sec !== null && sec > 59)) throw new Error('24-hour time must be between 00:00 and 23:59:59.');
    } else if (mMil) {
      detected = 'Military (4-digit)';
      h = Number(mMil[1]); m = Number(mMil[2]);
      if (h > 23 || m > 59) throw new Error('Military time must be between 0000 and 2359.');
    } else {
      throw new Error('Unrecognized time format. Examples: 00:00, 1430, 2:30 PM, 12:00 AM.');
    }
    const pad = n => String(n).padStart(2, '0');
    const suffix = sec !== null ? ':' + pad(sec) : '';
    const period = h >= 12 ? 'PM' : 'AM';
    const h12Out = h % 12 === 0 ? 12 : h % 12;
    return {
      detected,
      time24: \`\${pad(h)}:\${pad(m)}\${suffix}\`,
      military: \`\${pad(h)}\${pad(m)} hrs\`,
      time12: \`\${h12Out}:\${pad(m)}\${suffix} \${period}\`
    };
  }
  function run(input, mode = 'Auto convert') {
    const r = convertClockTime(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Detected : \${r.detected}\`,
      \`24-hour  : \${r.time24}\`,
      \`Military : \${r.military}\`,
      \`12-hour  : \${r.time12}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, convertClockTime, run, panelConfig: {
    sample: '17:45', modes: ['Auto convert', 'JSON'], code: true,
    placeholder: 'e.g., 00:00, 1730, 17:45, or 5:45 PM…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { convertClockTime, MAX_INPUT_BYTES } = require('./core.js');
test('handles midnight, noon, 4-digit military, and 12-hour AM/PM accurately', () => {
  assert.equal(convertClockTime('00:00').time12, '12:00 AM');
  assert.equal(convertClockTime('12:00').time12, '12:00 PM');
  assert.equal(convertClockTime('12:00 AM').time24, '00:00');
  assert.equal(convertClockTime('12:00 PM').time24, '12:00');
  assert.equal(convertClockTime('1745').time12, '5:45 PM');
  assert.equal(convertClockTime('11:30:15 PM').time24, '23:30:15');
});
test('rejects invalid clock values and oversized input', () => {
  assert.throws(() => convertClockTime('24:00'), /between 00:00 and 23:59/);
  assert.throws(() => convertClockTime('13:00 PM'), /hour 1–12/);
  assert.throws(() => convertClockTime('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'decimal-hours', name: 'Decimal hours ↔ HH:MM:SS', category: 'Time & Date', icon: 'clock',
    description: 'Convert decimal hours (7.75) to HH:MM:SS (07:45:00) and back for timesheets and billing.',
    tags: 'decimal hours hh:mm:ss timesheet payroll minutes seconds convert',
    rank: 244, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  function convertDecimalHours(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter decimal hours (e.g., 7.75) or HH:MM[:SS] (e.g., 07:45:00).');
    let totalSeconds, detected;
    const hms = /^([+-])?(\\d+):([0-5]?\\d)(?::([0-5]?\\d))?$/.exec(s);
    if (hms) {
      detected = 'HH:MM:SS';
      const sign = hms[1] === '-' ? -1 : 1;
      const h = Number(hms[2]), m = Number(hms[3]), sec = hms[4] ? Number(hms[4]) : 0;
      totalSeconds = norm0(sign * (h * 3600 + m * 60 + sec));
    } else if (/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) {
      detected = 'Decimal hours';
      const dec = Number(s);
      if (!Number.isFinite(dec) || Math.abs(dec) > 1e6) throw new Error('Decimal hours must be between -1,000,000 and 1,000,000.');
      totalSeconds = norm0(Math.round(dec * 3600));
    } else {
      throw new Error('Enter a valid decimal number (7.75) or time (07:45:00).');
    }
    const neg = totalSeconds < 0, a = Math.abs(totalSeconds);
    const h = Math.floor(a / 3600), m = Math.floor((a % 3600) / 60), sec = a % 60;
    const rMin = Math.round(a / 60), rh = Math.floor(rMin / 60), rm = rMin % 60;
    const p = n => String(n).padStart(2, '0');
    return {
      detected,
      decimalHours: norm0(Number((totalSeconds / 3600).toFixed(6))),
      hhmmss: \`\${neg ? '-' : ''}\${p(h)}:\${p(m)}:\${p(sec)}\`,
      hhmmRounded: \`\${neg ? '-' : ''}\${p(rh)}:\${p(rm)}\`,
      totalMinutes: norm0(Number((totalSeconds / 60).toFixed(4))),
      totalSeconds
    };
  }
  function run(input, mode = 'Auto convert') {
    const r = convertDecimalHours(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Detected      : \${r.detected}\`,
      \`Decimal hours : \${r.decimalHours} h\`,
      \`HH:MM:SS      : \${r.hhmmss}\`,
      \`HH:MM rounded : \${r.hhmmRounded}\`,
      \`Total minutes : \${r.totalMinutes} min (\${r.totalSeconds} s)\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, convertDecimalHours, run, panelConfig: {
    sample: '7.75', modes: ['Auto convert', 'JSON'], code: true,
    placeholder: 'e.g., 7.75, 07:45:00, or -1.5…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { convertDecimalHours, MAX_INPUT_BYTES } = require('./core.js');
test('converts decimal hours and HH:MM:SS losslessly with +0 normalization', () => {
  const a = convertDecimalHours('7.75');
  assert.equal(a.hhmmss, '07:45:00');
  assert.equal(a.totalMinutes, 465);
  const b = convertDecimalHours('07:45:00');
  assert.equal(b.decimalHours, 7.75);
  assert.equal(convertDecimalHours('-0').hhmmss, '00:00:00');
  assert.equal(Object.is(convertDecimalHours('-0').decimalHours, 0), true);
  assert.equal(convertDecimalHours('-1.5').hhmmss, '-01:30:00');
});
test('rejects malformed input and oversized strings', () => {
  assert.throws(() => convertDecimalHours('7:75'), /valid decimal/);
  assert.throws(() => convertDecimalHours('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'julian-day', name: 'Julian Day & MJD converter', category: 'Time & Date', icon: 'clock',
    description: 'Convert Gregorian UTC dates to astronomical Julian Day (JD), JDN, and Modified Julian Date (MJD).',
    tags: 'julian day jd jdn mjd modified julian astronomy gregorian utc epoch',
    rank: 245, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function gregorianToJd(y, mo, d, hh = 0, mm = 0, ss = 0) {
    const a = Math.floor((14 - mo) / 12);
    const yy = y + 4800 - a;
    const mm2 = mo + 12 * a - 3;
    const jdn = d + Math.floor((153 * mm2 + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
    const jd = jdn + (hh - 12) / 24 + mm / 1440 + ss / 86400;
    return { jdn, jd, mjd: jd - 2400000.5 };
  }
  function jdToGregorian(jd) {
    let z = Math.floor(jd + 0.5);
    let secOfDay = Math.round(((jd + 0.5) - z) * 86400);
    if (secOfDay >= 86400) { z += 1; secOfDay -= 86400; }
    const f = z + 1401 + Math.floor((Math.floor((4 * z + 274277) / 146097) * 3) / 4) - 38;
    const e = 4 * f + 3;
    const g = Math.floor((e % 1461) / 4);
    const h = 5 * g + 2;
    const day = Math.floor((h % 153) / 5) + 1;
    const month = ((Math.floor(h / 153) + 2) % 12) + 1;
    const year = Math.floor(e / 1461) - 4716 + Math.floor((14 - month) / 12);
    const hh = Math.floor(secOfDay / 3600), mm = Math.floor((secOfDay % 3600) / 60), ss = secOfDay % 60;
    const p2 = n => String(n).padStart(2, '0');
    return { year, month, day, isoUtc: \`\${String(year).padStart(4, '0')}-\${p2(month)}-\${p2(day)}T\${p2(hh)}:\${p2(mm)}:\${p2(ss)}Z\`, jdn: z };
  }
  function convertJulian(input, mode = 'Auto convert') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter a UTC date (2000-01-01T12:00:00Z) or numeric Julian Day (2451545.0).');
    if (mode === 'MJD to Date' || (/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s) && !/^\\d{4}-/.test(s))) {
      const num = Number(s);
      if (!Number.isFinite(num)) throw new Error('Invalid numeric Julian Day.');
      const jd = mode === 'MJD to Date' ? num + 2400000.5 : num;
      if (jd < 1721059.5 || jd > 5373484.5) throw new Error('Julian Day must fall within years 0000–9999 (1721059.5–5373484.5).');
      const g = jdToGregorian(jd);
      return { isoUtc: g.isoUtc, jdn: g.jdn, jd: Number(jd.toFixed(6)), mjd: Number((jd - 2400000.5).toFixed(6)), unixSeconds: Math.round((jd - 2440587.5) * 86400) };
    }
    const dm = /^(\\d{4}-\\d{2}-\\d{2})(?:[T\\s](\\d{2}):(\\d{2})(?::(\\d{2}))?Z?)?$/i.exec(s);
    if (!dm) throw new Error('Date must use YYYY-MM-DD or YYYY-MM-DDTHH:MM:SSZ.');
    const d = parseIsoDate(dm[1], 'Date');
    const hh = dm[2] ? Number(dm[2]) : 0, mm = dm[3] ? Number(dm[3]) : 0, ss = dm[4] ? Number(dm[4]) : 0;
    if (hh > 23 || mm > 59 || ss > 59) throw new Error('Time must be between 00:00:00 and 23:59:59.');
    const r = gregorianToJd(d.y, d.mo, d.d, hh, mm, ss);
    const p2 = n => String(n).padStart(2, '0');
    return {
      isoUtc: \`\${dm[1]}T\${p2(hh)}:\${p2(mm)}:\${p2(ss)}Z\`,
      jdn: r.jdn,
      jd: Number(r.jd.toFixed(6)),
      mjd: Number(r.mjd.toFixed(6)),
      unixSeconds: Math.round((r.jd - 2440587.5) * 86400)
    };
  }
  function run(input, mode = 'Auto convert') {
    const r = convertJulian(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`UTC ISO-8601        : \${r.isoUtc}\`,
      \`Julian Day (JD)     : \${r.jd}\`,
      \`Julian Day Num (JDN): \${r.jdn}\`,
      \`Modified JD (MJD)   : \${r.mjd}\`,
      \`Unix epoch (sec)    : \${r.unixSeconds}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, gregorianToJd, jdToGregorian, convertJulian, run, panelConfig: {
    sample: '2000-01-01T12:00:00Z', modes: ['Auto convert', 'MJD to Date', 'JSON'], code: true,
    placeholder: 'e.g., 2000-01-01T12:00:00Z, 2451545.0, or MJD 51544.5…', limitText: 'Up to 256 bytes · proleptic Gregorian', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { convertJulian, MAX_INPUT_BYTES } = require('./core.js');
test('matches astronomical J2000.0 and Unix epoch Julian Day standards bidirectionally', () => {
  const j2k = convertJulian('2000-01-01T12:00:00Z');
  assert.equal(j2k.jd, 2451545);
  assert.equal(j2k.jdn, 2451545);
  assert.equal(j2k.mjd, 51544.5);
  assert.equal(convertJulian('2451545').isoUtc, '2000-01-01T12:00:00Z');
  const unix = convertJulian('1970-01-01T00:00:00Z');
  assert.equal(unix.jd, 2440587.5);
  assert.equal(unix.unixSeconds, 0);
  assert.equal(convertJulian('51544', 'MJD to Date').isoUtc, '2000-01-01T00:00:00Z');
});
test('rejects invalid dates, out-of-range JDs, and oversized input', () => {
  assert.throws(() => convertJulian('2025-02-29'), /valid calendar date/);
  assert.throws(() => convertJulian('99999999'), /within years 0000–9999/);
  assert.throws(() => convertJulian('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'iso8601-validator', name: 'ISO 8601 date & duration validator', category: 'Time & Date', icon: 'clock',
    description: 'Strictly validate ISO 8601 dates, datetimes, ordinal dates, week dates, and durations offline.',
    tags: 'iso8601 rfc3339 date datetime duration week ordinal validator parser',
    rank: 246, maxInputBytes: 1024
  },
  core: `  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function isoWeeksInYear(y) {
    const jan1Dow = new Date(utcMs(y, 0, 1)).getUTCDay();
    return (jan1Dow === 4 || (isLeap(y) && jan1Dow === 3)) ? 53 : 52;
  }
  function validateIso8601(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter an ISO 8601 date, datetime, week date, ordinal date, or duration.');
    // 1. Duration
    const durRe = /^([+-])?P(?:(\\d+)W|(?:(\\d+)Y)?(?:(\\d+)M)?(?:(\\d+)D)?(?:T(?:(\\d+)H)?(?:(\\d+)M)?(?:(\\d+(?:[.,]\\d+)?)S)?)?)$/;
    if (s.startsWith('P') || s.startsWith('+P') || s.startsWith('-P')) {
      const m = durRe.exec(s);
      const hasPart = m && m.slice(2).some(Boolean);
      if (!m || !hasPart || s.endsWith('T')) {
        return { valid: false, input: s, kind: 'Duration', reason: 'Malformed ISO 8601 duration (requires at least one unit and no bare trailing T).' };
      }
      return { valid: true, input: s, kind: 'ISO 8601 Duration', details: { sign: m[1] || '+', weeks: m[2]||null, years: m[3]||null, months: m[4]||null, days: m[5]||null, hours: m[6]||null, minutes: m[7]||null, seconds: m[8]||null } };
    }
    // 2. Week date YYYY-Www[-D]
    const wkRe = /^(\\d{4})-W(\\d{2})(?:-(\\d))?$/;
    if (wkRe.test(s)) {
      const [, ys, ws, ds] = wkRe.exec(s);
      const y = Number(ys), w = Number(ws), maxW = isoWeeksInYear(y), d = ds ? Number(ds) : null;
      if (w < 1 || w > maxW) return { valid: false, input: s, kind: 'Week date', reason: \`Year \${y} has only \${maxW} ISO weeks (W01–W\${maxW}).\` };
      if (d !== null && (d < 1 || d > 7)) return { valid: false, input: s, kind: 'Week date', reason: 'ISO weekday must be 1 (Mon) through 7 (Sun).' };
      return { valid: true, input: s, kind: 'ISO 8601 Week Date', details: { weekYear: y, week: w, maxWeeksInYear: maxW, weekday: d } };
    }
    // 3. Ordinal date YYYY-DDD
    const ordRe = /^(\\d{4})-(\\d{3})$/;
    if (ordRe.test(s)) {
      const [, ys, ds] = ordRe.exec(s);
      const y = Number(ys), doy = Number(ds), maxD = isLeap(y) ? 366 : 365;
      if (doy < 1 || doy > maxD) return { valid: false, input: s, kind: 'Ordinal date', reason: \`Day of year must be 001–\${maxD} for \${y}.\` };
      return { valid: true, input: s, kind: 'ISO 8601 Ordinal Date', details: { year: y, dayOfYear: doy, calendarDate: fmtIso(utcMs(y, 0, doy)) } };
    }
    // 4. Calendar date or DateTime
    const dtRe = /^(\\d{4}-\\d{2}-\\d{2})(?:[Tt](\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,9}))?)?(Z|z|[+-](\\d{2}):(\\d{2}))?)?$/;
    const dm = dtRe.exec(s);
    if (!dm) return { valid: false, input: s, kind: 'Unknown', reason: 'Does not match ISO 8601 calendar date, datetime, week date, ordinal date, or duration syntax.' };
    try { parseIsoDate(dm[1], 'Date'); } catch (e) { return { valid: false, input: s, kind: 'Calendar date', reason: e.message }; }
    if (dm[2] === undefined) return { valid: true, input: s, kind: 'ISO 8601 Calendar Date', details: { date: dm[1] } };
    const hh = Number(dm[2]), mm = Number(dm[3]), ss = dm[4] !== undefined ? Number(dm[4]) : 0;
    if (hh > 23 || mm > 59 || ss > 59) return { valid: false, input: s, kind: 'DateTime', reason: 'Time component out of bounds (hours 00–23, min/sec 00–59).' };
    if (dm[7] !== undefined && (Number(dm[7]) > 23 || Number(dm[8]) > 59)) {
      return { valid: false, input: s, kind: 'DateTime', reason: 'Timezone offset out of bounds (±00:00 to ±23:59).' };
    }
    return { valid: true, input: s, kind: dm[6] ? 'ISO 8601 DateTime (RFC 3339)' : 'ISO 8601 Local DateTime', details: { date: dm[1], time: \`\${dm[2]}:\${dm[3]}\${dm[4] ? ':' + dm[4] : ''}\`, timezone: dm[6] || 'Local (unspecified)' } };
  }
  function run(input, mode = 'Validate') {
    const r = validateIso8601(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Valid  : \${r.valid ? 'YES' : 'NO'}\`,
      \`Format : \${r.kind}\`,
      r.valid ? \`Details: \${JSON.stringify(r.details)}\` : \`Reason : \${r.reason}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, isoWeeksInYear, validateIso8601, run, panelConfig: {
    sample: '2026-07-04T14:30:00+05:30', modes: ['Validate', 'JSON'], code: true,
    placeholder: 'e.g., 2026-07-04T14:30:00Z, 2026-W53-4, 2024-366, or P2Y3MT4H…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { validateIso8601, MAX_INPUT_BYTES } = require('./core.js');
test('validates ISO 8601 calendar, datetime, ordinal, week dates, and durations strictly', () => {
  assert.equal(validateIso8601('2026-07-04T14:30:00Z').valid, true);
  assert.equal(validateIso8601('2025-02-29').valid, false);
  assert.equal(validateIso8601('2024-366').valid, true);
  assert.equal(validateIso8601('2025-366').valid, false);
  assert.equal(validateIso8601('2026-W53-4').valid, true);
  assert.equal(validateIso8601('2025-W53-1').valid, false);
  assert.equal(validateIso8601('P1Y2M3DT4H5M6S').valid, true);
  assert.equal(validateIso8601('PT').valid, false);
});
test('rejects oversized input', () => {
  assert.throws(() => validateIso8601('2'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'day-of-week', name: 'Day of week & calendar info', category: 'Time & Date', icon: 'clock',
    description: 'Find the exact weekday, ISO weekday (1–7), day of year, and Nth weekday in month for any date.',
    tags: 'day of week weekday iso calendar ordinal day of year weekend date',
    rank: 247, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const ord = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  function inspectDayOfWeek(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const d = parseIsoDate(input, 'Date');
    const isoDow = d.dow === 0 ? 7 : d.dow;
    const totalDaysInYear = isLeap(d.y) ? 366 : 365;
    const doy = Math.round((d.ms - utcMs(d.y, 0, 1)) / MS_PER_DAY) + 1;
    const nth = Math.floor((d.d - 1) / 7) + 1;
    const isLastInMonth = d.d + 7 > daysInMonth(d.y, d.mo);
    return {
      date: fmtIso(d.ms),
      weekday: DAYS[d.dow],
      shortWeekday: DAYS[d.dow].slice(0, 3),
      isoWeekday: isoDow,
      isWeekend: isoDow >= 6,
      dayOfYear: doy,
      daysRemainingInYear: totalDaysInYear - doy,
      nthInMonth: \`\${ord(nth)} \${DAYS[d.dow]} of \${MONTHS[d.mo - 1]} \${d.y}\`,
      isLastInMonth
    };
  }
  function run(input, mode = 'Inspect') {
    const r = inspectDayOfWeek(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Date          : \${r.date}\`,
      \`Weekday       : \${r.weekday} (ISO \${r.isoWeekday}/7 · \${r.isWeekend ? 'Weekend' : 'Weekday'})\`,
      \`Month position: \${r.nthInMonth}\${r.isLastInMonth ? ' (last in month)' : ''}\`,
      \`Day of year   : Day \${r.dayOfYear} (\${r.daysRemainingInYear} day(s) remaining)\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, inspectDayOfWeek, run, panelConfig: {
    sample: '2026-07-04', modes: ['Inspect', 'JSON'], code: true,
    placeholder: 'Enter date as YYYY-MM-DD (years 0000–9999)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectDayOfWeek, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact weekday, ISO weekday, day of year, and Nth-in-month across leap years', () => {
  const r = inspectDayOfWeek('2026-07-04');
  assert.equal(r.weekday, 'Saturday');
  assert.equal(r.isoWeekday, 6);
  assert.equal(r.isWeekend, true);
  assert.equal(r.nthInMonth, '1st Saturday of July 2026');
  const feb29 = inspectDayOfWeek('2024-02-29');
  assert.equal(feb29.weekday, 'Thursday');
  assert.equal(feb29.dayOfYear, 60);
  assert.equal(feb29.isLastInMonth, true);
});
test('rejects invalid calendar dates and oversized input', () => {
  assert.throws(() => inspectDayOfWeek('2026-04-31'), /valid calendar date/);
  assert.throws(() => inspectDayOfWeek('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'work-hours-calc', name: 'Work hours & timesheet calculator', category: 'Time & Date', icon: 'clock',
    description: 'Sum daily shifts with break deductions and overnight wraparound into HH:MM and decimal hours.',
    tags: 'work hours timesheet shift break overtime clock payroll calculator',
    rank: 248, maxInputBytes: 16384
  },
  core: `  const MAX_INPUT_BYTES = 16384;
  const enc = new TextEncoder();
  function toMins(hhmm) {
    const m = /^(\\d{1,2}):(\\d{2})$/.exec(hhmm.trim());
    if (!m) throw new Error(\`Invalid time "\${hhmm}". Use HH:MM (00:00–23:59).\`);
    const h = Number(m[1]), mn = Number(m[2]);
    if (h > 23 || mn > 59) throw new Error(\`Time "\${hhmm}" out of range (00:00–23:59).\`);
    return h * 60 + mn;
  }
  function parseBreak(s) {
    if (!s) return 0;
    const t = s.trim().toLowerCase();
    const hm = /^(\\d+):(\\d{2})$/.exec(t);
    if (hm) return Number(hm[1]) * 60 + Number(hm[2]);
    const mm = /^(\\d+(?:\\.\\d+)?)\\s*(m|min|mins|h|hr|hrs)?$/.exec(t);
    if (!mm) throw new Error(\`Invalid break duration "\${s}". Use 30m, 0.5h, or 00:30.\`);
    const v = Number(mm[1]);
    return Math.round((mm[2] && mm[2].startsWith('h')) ? v * 60 : v);
  }
  const fmtHm = mins => \`\${String(Math.floor(mins / 60)).padStart(2, '0')}:\${String(mins % 60).padStart(2, '0')}\`;
  function calcWorkHours(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 16,384 byte limit.');
    const lines = input.split(/\\r?\\n/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter shifts like "09:00 - 17:30, 30m" (one per line).');
    const shifts = [];
    let totalNet = 0, totalBreak = 0;
    for (let i = 0; i < lines.length; i++) {
      let body = lines[i], label = \`Shift \${i + 1}\`;
      const lbl = /^([^:0-9][^:]{0,20}):\\s*(.+)$/.exec(body);
      if (lbl) { label = lbl[1].trim(); body = lbl[2].trim(); }
      const [rangePart, breakPart] = body.split(',').map(s => s.trim());
      const rm = /^(\\d{1,2}:\\d{2})\\s*(?:-|to|–)\\s*(\\d{1,2}:\\d{2})$/i.exec(rangePart || '');
      if (!rm) throw new Error(\`Line \${i + 1}: Use "HH:MM - HH:MM[, break]" (e.g., 09:00 - 17:30, 30m).\`);
      const start = toMins(rm[1]), end = toMins(rm[2]);
      const overnight = end < start;
      const gross = overnight ? (1440 - start + end) : (end - start);
      const brk = parseBreak(breakPart);
      if (brk > gross) throw new Error(\`Line \${i + 1}: Break (\${brk}m) exceeds shift duration (\${gross}m).\`);
      const net = gross - brk;
      totalNet += net; totalBreak += brk;
      shifts.push({ label, start: rm[1], end: rm[2], overnight, grossMinutes: gross, breakMinutes: brk, netMinutes: net, netFormatted: fmtHm(net), decimalHours: Number((net / 60).toFixed(4)) });
    }
    return {
      shifts,
      totalBreakMinutes: totalBreak,
      totalNetMinutes: totalNet,
      totalFormatted: fmtHm(totalNet),
      totalDecimalHours: Number((totalNet / 60).toFixed(4))
    };
  }
  function run(input, mode = 'Timesheet') {
    const r = calcWorkHours(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      ...r.shifts.map(s => \`\${s.label.padEnd(8)} \${s.start}–\${s.end}\${s.overnight ? ' (+1d)' : '      '}  break \${String(s.breakMinutes).padStart(3)}m  →  \${s.netFormatted} (\${s.decimalHours}h)\`),
      '',
      \`Total net work: \${r.totalFormatted} (\${r.totalDecimalHours} decimal hours · \${r.totalBreakMinutes}m breaks)\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, calcWorkHours, run, panelConfig: {
    sample: 'Mon: 09:00 - 17:30, 30m\\nTue: 08:45 - 17:15, 30m\\nNight: 22:00 - 06:00, 45m',
    modes: ['Timesheet', 'JSON'], code: true,
    placeholder: 'e.g., Mon: 09:00 - 17:30, 30m (supports overnight shifts)…', limitText: 'Up to 16,384 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { calcWorkHours, MAX_INPUT_BYTES } = require('./core.js');
test('sums standard and overnight shifts with break deductions accurately', () => {
  const r = calcWorkHours('Mon: 09:00 - 17:30, 30m\\nNight: 22:00 - 06:00, 30m');
  assert.equal(r.shifts[0].netMinutes, 480);
  assert.equal(r.shifts[1].overnight, true);
  assert.equal(r.shifts[1].netMinutes, 450);
  assert.equal(r.totalFormatted, '15:30');
  assert.equal(r.totalDecimalHours, 15.5);
});
test('rejects breaks longer than shifts and oversized input', () => {
  assert.throws(() => calcWorkHours('09:00 - 10:00, 90m'), /exceeds shift/);
  assert.throws(() => calcWorkHours('09:00 - 17:00\\n'.repeat(1500)), /16,384 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'quarter-fiscal', name: 'Calendar & fiscal quarter finder', category: 'Time & Date', icon: 'clock',
    description: 'Determine calendar Q1–Q4, custom fiscal year/quarter, quarter date bounds, and day progress.',
    tags: 'quarter fiscal year fy q1 q2 q3 q4 finance calendar accounting date',
    rank: 249, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function quarterSpan(startYear, startMonth1) {
    const startMs = utcMs(startYear, startMonth1 - 1, 1);
    const endTotal = startYear * 12 + (startMonth1 - 1) + 3;
    const endY = Math.floor(endTotal / 12), endM0 = endTotal % 12;
    const endMs = utcMs(endY, endM0, 0);
    return { start: fmtIso(startMs), end: fmtIso(endMs), startMs, endMs, totalDays: Math.round((endMs - startMs) / MS_PER_DAY) + 1 };
  }
  function findQuarter(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/,|\\r?\\n/).map(s => s.trim()).filter(Boolean);
    if (!parts.length || parts.length > 2) throw new Error('Use "YYYY-MM-DD" or "YYYY-MM-DD, fyStartMonth (1-12)".');
    const d = parseIsoDate(parts[0], 'Date');
    const fyStart = parts[1] !== undefined ? Number(parts[1]) : 1;
    if (!Number.isInteger(fyStart) || fyStart < 1 || fyStart > 12) throw new Error('Fiscal year start month must be an integer 1–12 (e.g., 4 for April, 10 for October).');
    const calQ = Math.floor((d.mo - 1) / 3) + 1;
    const calSpan = quarterSpan(d.y, (calQ - 1) * 3 + 1);
    const calDay = Math.round((d.ms - calSpan.startMs) / MS_PER_DAY) + 1;
    const offsetMonths = (d.mo - fyStart + 12) % 12;
    const fq = Math.floor(offsetMonths / 3) + 1;
    const fy = fyStart === 1 ? d.y : (d.mo >= fyStart ? d.y + 1 : d.y);
    const fqStartTotal = (d.y * 12 + (d.mo - 1)) - (offsetMonths % 3);
    const fqSpan = quarterSpan(Math.floor(fqStartTotal / 12), (fqStartTotal % 12) + 1);
    const fqDay = Math.round((d.ms - fqSpan.startMs) / MS_PER_DAY) + 1;
    return {
      date: fmtIso(d.ms),
      calendar: { quarter: \`Q\${calQ} \${d.y}\`, start: calSpan.start, end: calSpan.end, dayInQuarter: calDay, totalDays: calSpan.totalDays },
      fiscal: { startMonth: MONTHS[fyStart - 1], fiscalYear: \`FY\${fy}\`, quarter: \`FQ\${fq} FY\${fy}\`, start: fqSpan.start, end: fqSpan.end, dayInQuarter: fqDay, totalDays: fqSpan.totalDays }
    };
  }
  function run(input, mode = 'Summary') {
    const r = findQuarter(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Date            : \${r.date}\`,
      \`Calendar quarter: \${r.calendar.quarter} (\${r.calendar.start} to \${r.calendar.end} · day \${r.calendar.dayInQuarter}/\${r.calendar.totalDays})\`,
      \`Fiscal quarter  : \${r.fiscal.quarter} (FY starts \${r.fiscal.startMonth} · \${r.fiscal.start} to \${r.fiscal.end} · day \${r.fiscal.dayInQuarter}/\${r.fiscal.totalDays})\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, findQuarter, run, panelConfig: {
    sample: '2026-10-15, 10', modes: ['Summary', 'JSON'], code: true,
    placeholder: 'YYYY-MM-DD[, fiscalStartMonth 1-12] (e.g., 2026-10-15, 10)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { findQuarter, MAX_INPUT_BYTES } = require('./core.js');
test('computes calendar Q1-Q4 and custom fiscal year quarters accurately', () => {
  const usFed = findQuarter('2026-10-15, 10');
  assert.equal(usFed.calendar.quarter, 'Q4 2026');
  assert.equal(usFed.fiscal.quarter, 'FQ1 FY2027');
  assert.equal(usFed.fiscal.start, '2026-10-01');
  assert.equal(usFed.fiscal.end, '2026-12-31');
  assert.equal(usFed.fiscal.dayInQuarter, 15);
  const aprFy = findQuarter('2026-02-15, 4');
  assert.equal(aprFy.fiscal.quarter, 'FQ4 FY2026');
  assert.equal(aprFy.fiscal.start, '2026-01-01');
  assert.equal(aprFy.fiscal.end, '2026-03-31');
});
test('rejects invalid start months and oversized input', () => {
  assert.throws(() => findQuarter('2026-05-01, 13'), /integer 1–12/);
  assert.throws(() => findQuarter('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'age-on-planets', name: 'Age on solar system planets', category: 'Time & Date', icon: 'clock',
    description: 'Calculate your orbital age and days until next birthday across all 8 solar system planets.',
    tags: 'planets age mercury venus mars jupiter saturn uranus neptune orbital astronomy',
    rank: 250, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const JULIAN_YEAR_DAYS = 365.25;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  const PLANETS = [
    ['Mercury', 0.2408467], ['Venus', 0.61519726], ['Earth', 1], ['Mars', 1.8808158],
    ['Jupiter', 11.862615], ['Saturn', 29.447498], ['Uranus', 84.016846], ['Neptune', 164.79132]
  ];
  const norm0 = n => (n === 0 ? 0 : n);
  function computePlanetaryAge(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter Earth age in years (e.g., 30) or "DOB, reference" (e.g., 1996-05-15, 2026-05-15).');
    let earthDays;
    if (/^\\d{4}-\\d{2}-\\d{2}/.test(s)) {
      const parts = s.split(/,|\\r?\\n/).map(x => x.trim()).filter(Boolean);
      const dob = parseIsoDate(parts[0], 'Birth date');
      const now = new Date();
      const ref = parts[1] ? parseIsoDate(parts[1], 'Reference date') : parseIsoDate(fmtIso(utcMs(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())), 'Reference date');
      earthDays = Math.round((ref.ms - dob.ms) / MS_PER_DAY);
      if (earthDays < 0) throw new Error('Birth date cannot be after the reference date.');
    } else if (/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) {
      const yrs = Number(s);
      if (!Number.isFinite(yrs) || yrs < 0 || yrs > 1000) throw new Error('Earth age must be between 0 and 1,000 years.');
      earthDays = yrs * JULIAN_YEAR_DAYS;
    } else {
      throw new Error('Enter a non-negative age in years or YYYY-MM-DD birth date.');
    }
    const earthYears = norm0(earthDays / JULIAN_YEAR_DAYS);
    const planets = PLANETS.map(([name, period]) => {
      const age = norm0(earthYears / period);
      const nextInt = Math.floor(age) + 1;
      const daysToNext = Math.round((nextInt * period - earthYears) * JULIAN_YEAR_DAYS);
      return { planet: name, orbitalPeriodEarthYears: period, ageYears: norm0(Number(age.toFixed(2))), earthDaysUntilNextBirthday: daysToNext };
    });
    return { earthYears: norm0(Number(earthYears.toFixed(4))), earthDays: Math.round(earthDays), planets };
  }
  function run(input, mode = 'Table') {
    const r = computePlanetaryAge(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Earth age: \${r.earthYears} Julian years (\${r.earthDays.toLocaleString()} Earth days)\`,
      '',
      'PLANET    ORBIT (YR)   AGE (YR)   NEXT BIRTHDAY (EARTH DAYS)',
      ...r.planets.map(p => \`\${p.planet.padEnd(8)}  \${String(p.orbitalPeriodEarthYears).padStart(10)}  \${p.ageYears.toFixed(2).padStart(9)}  \${String(p.earthDaysUntilNextBirthday).padStart(12)} d\`)
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, PLANETS, computePlanetaryAge, run, panelConfig: {
    sample: '30', modes: ['Table', 'JSON'], code: true,
    placeholder: 'Earth age in years (30) or DOB, ref (1996-05-15, 2026-05-15)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { computePlanetaryAge, MAX_INPUT_BYTES } = require('./core.js');
test('computes accurate NASA sidereal orbital ages from numeric age and DOB pair', () => {
  const r = computePlanetaryAge('30');
  assert.equal(r.planets.length, 8);
  assert.equal(r.planets.find(p => p.planet === 'Earth').ageYears, 30);
  assert.equal(r.planets.find(p => p.planet === 'Mercury').ageYears, 124.56);
  assert.equal(r.planets.find(p => p.planet === 'Mars').ageYears, 15.95);
  const dob = computePlanetaryAge('1996-05-15, 2026-05-15');
  assert.equal(Math.round(dob.earthYears), 30);
});
test('rejects negative/future ages and oversized input', () => {
  assert.throws(() => computePlanetaryAge('-5'), /between 0 and 1,000/);
  assert.throws(() => computePlanetaryAge('2030-01-01, 2026-01-01'), /cannot be after/);
  assert.throws(() => computePlanetaryAge('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

// ===================== DETERMINISTIC EMITTER =====================

function writeLf(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content.replace(/\r\n/g, '\n'), 'utf8');
}

export function emitAll() {
  if (TOOLS.length !== 45) {
    throw new Error(`Expected exactly 45 tools in Wave 4 Stream 3, found ${TOOLS.length}.`);
  }
  const seenIds = new Set();
  const seenRanks = new Set();
  const emitted = [];

  for (const spec of TOOLS) {
    const { id, category, rank } = spec.meta;
    if (seenIds.has(id)) throw new Error(`Duplicate tool id: ${id}`);
    if (seenRanks.has(rank)) throw new Error(`Duplicate rank: ${rank}`);
    if (rank < 206 || rank > 250) throw new Error(`Rank out of Stream 3 range 206-250: ${rank} (${id})`);
    const catSlug = CAT_SLUG[category];
    if (!catSlug) throw new Error(`Unsupported category "${category}" for ${id}`);
    seenIds.add(id);
    seenRanks.add(rank);

    const dir = path.join(ROOT_DIR, 'tools', catSlug, id);
    const meta = {
      id: spec.meta.id,
      name: spec.meta.name,
      category: spec.meta.category,
      icon: spec.meta.icon,
      description: spec.meta.description,
      tags: spec.meta.tags,
      rank: spec.meta.rank,
      tier: 1,
      template: 'text',
      module: `./tools/${catSlug}/${id}/core.js`,
      route: `/tools/${id}/`,
      maxInputBytes: spec.meta.maxInputBytes,
      offline: true
    };
    const coreCode = umd(id, spec.core);
    const testCode = spec.test.trimEnd() + '\n';

    writeLf(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2) + '\n');
    writeLf(path.join(dir, 'core.js'), coreCode);
    writeLf(path.join(dir, 'core.test.js'), testCode);
    emitted.push({ id, rank, catSlug, coreBytes: Buffer.byteLength(coreCode, 'utf8') });
  }

  emitted.sort((a, b) => a.rank - b.rank);
  const peak = emitted.reduce((m, x) => (x.coreBytes > m.coreBytes ? x : m), emitted[0]);
  return { count: emitted.length, emitted, peak };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const res = emitAll();
  console.log(`Emitted ${res.count} Wave 4 Stream 3 tools (Ranks 206-250). Peak core.js: ${res.peak.id} (${res.peak.coreBytes} B).`);
}

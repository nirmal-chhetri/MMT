#!/usr/bin/env node
/**
 * Deterministic Wave 6 Hybrid Software Factory — Stream D (Ranks 901-1000, 100 Tier-3 tools).
 * Emits standalone UMD-lite tools under:
 *  - tools/developer/<id>/ (Ranks 901-945, 45 tools)
 *  - tools/security/<id>/  (Ranks 946-965, 20 tools)
 *  - tools/time/<id>/      (Ranks 966-985, 20 tools)
 *  - tools/images/<id>/    (Ranks 986-1000, 15 tools)
 * Zero external dependencies; LF-only deterministic output; every core.js <= 6 KiB.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CAT_SLUG = { Developer: 'developer', 'Security & Crypto': 'security', 'Time & Date': 'time', Images: 'images' };

function umd(id, body) {
  return `(function (root, factory) {\n  if (typeof module === 'object' && module.exports) module.exports = factory();\n  else {\n    root.MMT = root.MMT || {};\n    root.MMT.cores = root.MMT.cores || {};\n    root.MMT.cores[${JSON.stringify(id)}] = factory();\n  }\n}(typeof globalThis !== 'undefined' ? globalThis : this, function () {\n${body}\n}));\n`;
}

const SNIP_SHA1 = `  const rotl32 = (x, n) => (x << n) | (x >>> (32 - n));
  function sha1Bytes(data) {
    const len = data.length, tot = Math.ceil((len + 9) / 64) * 64, pad = new Uint8Array(tot);
    pad.set(data, 0); pad[len] = 0x80;
    const dv = new DataView(pad.buffer);
    dv.setBigUint64(tot - 8, BigInt(len) * 8n, false);
    let h0=0x67452301|0,h1=0xefcdab89|0,h2=0x98badcfe|0,h3=0x10325476|0,h4=0xc3d2e1f0|0;
    const w = new Int32Array(80);
    for (let o = 0; o < tot; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getInt32(o + i * 4, false);
      for (let i = 16; i < 80; i++) w[i] = rotl32(w[i-3]^w[i-8]^w[i-14]^w[i-16], 1);
      let a=h0,b=h1,c=h2,d=h3,e=h4;
      for (let i = 0; i < 80; i++) {
        const f = i<20?((b&c)|(~b&d)):i<40?(b^c^d):i<60?((b&c)|(b&d)|(c&d)):(b^c^d);
        const k = i<20?0x5a827999:i<40?0x6ed9eba1:i<60?0x8f1bbcdc:0xca62c1d6;
        const t = (rotl32(a,5)+f+e+k+w[i])|0;
        e=d;d=c;c=rotl32(b,30);b=a;a=t;
      }
      h0=(h0+a)|0;h1=(h1+b)|0;h2=(h2+c)|0;h3=(h3+d)|0;h4=(h4+e)|0;
    }
    const out = new Uint8Array(20), ov = new DataView(out.buffer);
    [h0,h1,h2,h3,h4].forEach((v,i)=>ov.setUint32(i*4,v>>>0,false));
    return out;
  }`;

const SNIP_SHA256 = `  const K256 = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  const rotr32 = (x, n) => (x >>> n) | (x << (32 - n));
  function sha256Bytes(data) {
    const len = data.length, tot = Math.ceil((len + 9) / 64) * 64, pad = new Uint8Array(tot);
    pad.set(data, 0); pad[len] = 0x80;
    const dv = new DataView(pad.buffer);
    dv.setBigUint64(tot - 8, BigInt(len) * 8n, false);
    let h0=0x6a09e667|0,h1=0xbb67ae85|0,h2=0x3c6ef372|0,h3=0xa54ff53a|0,h4=0x510e527f|0,h5=0x9b05688c|0,h6=0x1f83d9ab|0,h7=0x5be0cd19|0;
    const w = new Uint32Array(64);
    for (let o = 0; o < tot; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4, false);
      for (let i = 16; i < 64; i++) w[i] = (w[i-16]+(rotr32(w[i-15],7)^rotr32(w[i-15],18)^(w[i-15]>>>3))+w[i-7]+(rotr32(w[i-2],17)^rotr32(w[i-2],19)^(w[i-2]>>>10)))|0;
      let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7;
      for (let i = 0; i < 64; i++) {
        const t1=(h+(rotr32(e,6)^rotr32(e,11)^rotr32(e,25))+((e&f)^(~e&g))+K256[i]+w[i])|0;
        const t2=((rotr32(a,2)^rotr32(a,13)^rotr32(a,22))+((a&b)^(a&c)^(b&c)))|0;
        h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0;
      }
      h0=(h0+a)|0;h1=(h1+b)|0;h2=(h2+c)|0;h3=(h3+d)|0;h4=(h4+e)|0;h5=(h5+f)|0;h6=(h6+g)|0;h7=(h7+h)|0;
    }
    const out = new Uint8Array(32), ov = new DataView(out.buffer);
    [h0,h1,h2,h3,h4,h5,h6,h7].forEach((v,i)=>ov.setUint32(i*4,v>>>0,false));
    return out;
  }`;

const SNIP_SHA512 = `  const K512 = [0x428a2f98d728ae22n,0x7137449123ef65cdn,0xb5c0fbcfec4d3b2fn,0xe9b5dba58189dbbcn,0x3956c25bf348b538n,0x59f111f1b605d019n,0x923f82a4af194f9bn,0xab1c5ed5da6d8118n,0xd807aa98a3030242n,0x12835b0145706fben,0x243185be4ee4b28cn,0x550c7dc3d5ffb4e2n,0x72be5d74f27b896fn,0x80deb1fe3b1696b1n,0x9bdc06a725c71235n,0xc19bf174cf692694n,0xe49b69c19ef14ad2n,0xefbe4786384f25e3n,0x0fc19dc68b8cd5b5n,0x240ca1cc77ac9c65n,0x2de92c6f592b0275n,0x4a7484aa6ea6e483n,0x5cb0a9dcbd41fbd4n,0x76f988da831153b5n,0x983e5152ee66dfabn,0xa831c66d2db43210n,0xb00327c898fb213fn,0xbf597fc7beef0ee4n,0xc6e00bf33da88fc2n,0xd5a79147930aa725n,0x06ca6351e003826fn,0x142929670a0e6e70n,0x27b70a8546d22ffcn,0x2e1b21385c26c926n,0x4d2c6dfc5ac42aedn,0x53380d139d95b3dfn,0x650a73548baf63den,0x766a0abb3c77b2a8n,0x81c2c92e47edaee6n,0x92722c851482353bn,0xa2bfe8a14cf10364n,0xa81a664bbc423001n,0xc24b8b70d0f89791n,0xc76c51a30654be30n,0xd192e819d6ef5218n,0xd69906245565a910n,0xf40e35855771202an,0x106aa07032bbd1b8n,0x19a4c116b8d2d0c8n,0x1e376c085141ab53n,0x2748774cdf8eeb99n,0x34b0bcb5e19b48a8n,0x391c0cb3c5c95a63n,0x4ed8aa4ae3418acbn,0x5b9cca4f7763e373n,0x682e6ff3d6b2b8a3n,0x748f82ee5defb2fcn,0x78a5636f43172f60n,0x84c87814a1f0ab72n,0x8cc702081a6439ecn,0x90befffa23631e28n,0xa4506cebde82bde9n,0xbef9a3f7b2c67915n,0xc67178f2e372532bn,0xca273eceea26619cn,0xd186b8c721c0c207n,0xeada7dd6cde0eb1en,0xf57d4f7fee6ed178n,0x06f067aa72176fban,0x0a637dc5a2c898a6n,0x113f9804bef90daen,0x1b710b35131c471bn,0x28db77f523047d84n,0x32caab7b40c72493n,0x3c9ebe0a15c9bebcn,0x431d67c49c100d4cn,0x4cc5d4becb3e42b6n,0x597f299cfc657e2an,0x5fcb6fab3ad6faecn,0x6c44198c4a475817n];
  const M64 = 0xffffffffffffffffn;
  const rr64 = (x, n) => ((x >> n) | (x << (64n - n))) & M64;
  function sha512Bytes(data) {
    const len = data.length, tot = Math.ceil((len + 17) / 128) * 128, pad = new Uint8Array(tot);
    pad.set(data, 0); pad[len] = 0x80;
    const dv = new DataView(pad.buffer);
    dv.setBigUint64(tot - 8, BigInt(len) * 8n, false);
    const H = [0x6a09e667f3bcc908n,0xbb67ae8584caa73bn,0x3c6ef372fe94f82bn,0xa54ff53a5f1d36f1n,0x510e527fade682d1n,0x9b05688c2b3e6c1fn,0x1f83d9abfb41bd6bn,0x5be0cd19137e2179n];
    const w = new Array(80);
    for (let o = 0; o < tot; o += 128) {
      for (let i = 0; i < 16; i++) w[i] = dv.getBigUint64(o + i * 8, false);
      for (let i = 16; i < 80; i++) w[i] = (w[i-16]+(rr64(w[i-15],1n)^rr64(w[i-15],8n)^(w[i-15]>>7n))+w[i-7]+(rr64(w[i-2],19n)^rr64(w[i-2],61n)^(w[i-2]>>6n)))&M64;
      let [a,b,c,d,e,f,g,h] = H;
      for (let i = 0; i < 80; i++) {
        const t1=(h+(rr64(e,14n)^rr64(e,18n)^rr64(e,41n))+((e&f)^((~e&M64)&g))+K512[i]+w[i])&M64;
        const t2=((rr64(a,28n)^rr64(a,34n)^rr64(a,39n))+((a&b)^(a&c)^(b&c)))&M64;
        h=g;g=f;f=e;e=(d+t1)&M64;d=c;c=b;b=a;a=(t1+t2)&M64;
      }
      [a,b,c,d,e,f,g,h].forEach((v,i)=>{ H[i]=(H[i]+v)&M64; });
    }
    const out = new Uint8Array(64), ov = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) ov.setBigUint64(i * 8, H[i], false);
    return out;
  }`;

const SNIP_UTC_DATE = `  const MS_PER_DAY = 86400000;
  function utcMs(y, m0, d) { const dt = new Date(0); dt.setUTCFullYear(y, m0, d); return dt.getTime(); }
  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function daysInMonth(y, m1) { return new Date(utcMs(y, m1, 0)).getUTCDate(); }
  function fmtIso(ms) { const d = new Date(ms); return \`\${String(d.getUTCFullYear()).padStart(4,'0')}-\${String(d.getUTCMonth()+1).padStart(2,'0')}-\${String(d.getUTCDate()).padStart(2,'0')}\`; }
  function parseIsoDate(s, lbl = 'Date') {
    const t = s.trim(), m = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(t);
    if (!m) throw new Error(\`\${lbl} must use YYYY-MM-DD format.\`);
    const y = +m[1], mo = +m[2], d = +m[3], ms = utcMs(y, mo - 1, d), c = new Date(ms);
    if (c.getUTCFullYear() !== y || c.getUTCMonth() !== mo - 1 || c.getUTCDate() !== d) throw new Error(\`\${lbl} ("\${t}") is not a valid calendar date.\`);
    return { y, mo, d, ms, dow: c.getUTCDay() };
  }`;

// Declarative generator for BigInt Radix Converters (Ranks 901-908)
function makeRadixConv({ id, name, rank, fromBase, toBase, fromLabel, toLabel, prefix, digitRe, sample, expected, tags }) {
  return {
    meta: { id, name, category: 'Developer', icon: 'code', description: `Convert arbitrary-precision ${fromLabel} integers to ${toLabel} offline with BigInt accuracy.`, tags, rank, maxInputBytes: 512 },
    core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  function parseBig(raw) {
    const s = raw.trim().replace(/[\\s_]+/g, '');
    const m = /^([+-])?(?:${prefix})?(${digitRe}+)$/i.exec(s);
    if (!m) throw new Error(\`Invalid ${fromLabel} integer "\${raw.trim()}".\`);
    const pfx = ${fromBase} === 16 ? '0x' : ${fromBase} === 2 ? '0b' : ${fromBase} === 8 ? '0o' : '';
    const v = BigInt(pfx + m[2]);
    return m[1] === '-' ? -v : v;
  }
  const fmt = (n, b) => (n < 0n ? '-' : '') + (n < 0n ? -n : n).toString(b).toUpperCase();
  function convertRadix(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const v = parseBig(input);
    return { input: input.trim(), value: fmt(v, ${toBase}), decimal: v.toString(10), binary: fmt(v, 2), octal: fmt(v, 8), hex: fmt(v, 16) };
  }
  function run(input, mode = 'Result') {
    const r = convertRadix(input);
    if (mode === 'Value only') return r.value;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`${toLabel.padEnd(8)}: \${r.value}\`, \`Decimal : \${r.decimal}\`, \`Hex     : 0x\${r.hex}\`, \`Binary  : 0b\${r.binary}\`, \`Octal   : 0o\${r.octal}\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, convertRadix, run, panelConfig: {
    sample: ${JSON.stringify(sample)}, modes: ['Result', 'Value only', 'JSON'], code: true,
    placeholder: 'Enter ${fromLabel} integer (e.g., ${sample})…', limitText: 'Up to 512 bytes · BigInt exact', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
    test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { convertRadix, MAX_INPUT_BYTES } = require('./core.js');
test('converts ${fromLabel} to ${toLabel} with arbitrary BigInt precision', () => {
  assert.equal(convertRadix(${JSON.stringify(sample)}).value, ${JSON.stringify(expected)});
  assert.equal(convertRadix('0').value, '0');
});
test('rejects invalid digits and oversized input', () => {
  assert.throws(() => convertRadix('ZZZ!'), /Invalid ${fromLabel}/);
  assert.throws(() => convertRadix('0'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});`
  };
}

// Declarative generator for searchable Reference Tables
function makeRefTable({ id, name, category, icon, rank, description, tags, sample, placeholder, cols, rows, testQuery, testExpect }) {
  return {
    meta: { id, name, category, icon, description, tags, rank, maxInputBytes: 512 },
    core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const ROWS = ${JSON.stringify(rows)};
  function lookup(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 512 byte limit.');
    const q = query.trim().toLowerCase().replace(/×/g, 'x');
    if (!q) return ROWS;
    const hits = ROWS.filter(r => r.join(' ').toLowerCase().replace(/×/g, 'x').includes(q));
    if (!hits.length) throw new Error(\`No entry matches "\${query.trim()}".\`);
    return hits;
  }
  function run(input, mode = 'Search') {
    const list = mode === 'Show all' ? ROWS : lookup(input);
    if (mode === 'JSON') return JSON.stringify(list, null, 2);
    return [${JSON.stringify(cols)}, ...list.map(r => r[0].padEnd(16) + '  ' + r[1].padEnd(18) + '  ' + (r[2] || ''))].join('\\n');
  }
  return { MAX_INPUT_BYTES, ROWS, lookup, run, panelConfig: {
    sample: ${JSON.stringify(sample)}, modes: ['Search', 'Show all', 'JSON'], code: true,
    placeholder: ${JSON.stringify(placeholder)}, limitText: 'Up to 512 bytes · 100% offline', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
    test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { ROWS, lookup, MAX_INPUT_BYTES } = require('./core.js');
test('searches offline reference table accurately', () => {
  assert.ok(ROWS.length >= 8);
  assert.ok(lookup(${JSON.stringify(testQuery)}).some(r => r.join(' ').includes(${JSON.stringify(testExpect)})));
});
test('rejects unmatched queries and oversized input', () => {
  assert.throws(() => lookup('zzz_nomatch_xyz'), /No entry matches/);
  assert.throws(() => lookup('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});`
  };
}

const TOOLS = [];

// ===================== DEVELOPER TOOLS (Ranks 901-945) =====================

TOOLS.push(makeRadixConv({ id: 'dec-to-bin', name: 'Decimal to binary converter', rank: 901, fromBase: 10, toBase: 2, fromLabel: 'decimal', toLabel: 'Binary', prefix: '', digitRe: '[0-9]', sample: '255', expected: '11111111', tags: 'decimal to binary base10 base2 convert bigint' }));
TOOLS.push(makeRadixConv({ id: 'bin-to-dec', name: 'Binary to decimal converter', rank: 902, fromBase: 2, toBase: 10, fromLabel: 'binary', toLabel: 'Decimal', prefix: '0b', digitRe: '[01]', sample: '11111111', expected: '255', tags: 'binary to decimal base2 base10 convert bigint' }));
TOOLS.push(makeRadixConv({ id: 'dec-to-hex', name: 'Decimal to hex converter', rank: 903, fromBase: 10, toBase: 16, fromLabel: 'decimal', toLabel: 'Hex', prefix: '', digitRe: '[0-9]', sample: '3735928559', expected: 'DEADBEEF', tags: 'decimal to hex base10 base16 convert bigint' }));
TOOLS.push(makeRadixConv({ id: 'hex-to-dec', name: 'Hex to decimal converter', rank: 904, fromBase: 16, toBase: 10, fromLabel: 'hex', toLabel: 'Decimal', prefix: '0x', digitRe: '[0-9a-f]', sample: '0xDEADBEEF', expected: '3735928559', tags: 'hex to decimal base16 base10 convert bigint' }));
TOOLS.push(makeRadixConv({ id: 'bin-to-hex', name: 'Binary to hex converter', rank: 905, fromBase: 2, toBase: 16, fromLabel: 'binary', toLabel: 'Hex', prefix: '0b', digitRe: '[01]', sample: '1101111010101101', expected: 'DEAD', tags: 'binary to hex base2 base16 convert bigint' }));
TOOLS.push(makeRadixConv({ id: 'hex-to-bin', name: 'Hex to binary converter', rank: 906, fromBase: 16, toBase: 2, fromLabel: 'hex', toLabel: 'Binary', prefix: '0x', digitRe: '[0-9a-f]', sample: '0xCAFE', expected: '1100101011111110', tags: 'hex to binary base16 base2 convert bigint' }));
TOOLS.push(makeRadixConv({ id: 'oct-to-dec', name: 'Octal to decimal converter', rank: 907, fromBase: 8, toBase: 10, fromLabel: 'octal', toLabel: 'Decimal', prefix: '0o', digitRe: '[0-7]', sample: '755', expected: '493', tags: 'octal to decimal base8 base10 chmod convert' }));
TOOLS.push(makeRadixConv({ id: 'dec-to-oct', name: 'Decimal to octal converter', rank: 908, fromBase: 10, toBase: 8, fromLabel: 'decimal', toLabel: 'Octal', prefix: '', digitRe: '[0-9]', sample: '493', expected: '755', tags: 'decimal to octal base10 base8 chmod convert' }));

TOOLS.push({
  meta: { id: 'hex-to-utf8', name: 'Hex bytes to UTF-8 text', category: 'Developer', icon: 'code', description: 'Decode hex byte sequences (spaced, 0x, or %XX) into strict UTF-8 text offline.', tags: 'hex to utf8 decode bytes unicode emoji string', rank: 909, maxInputBytes: 400000 },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function hexToUtf8(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const hex = input.trim().replace(/(?:0x|\\\\x|%)/gi, '').replace(/[\\s,:-]+/g, '');
    if (!hex) return '';
    if (hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) throw new Error('Enter an even number of hex digits.');
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    try { return dec.decode(bytes); } catch { throw new Error('Byte sequence is not valid UTF-8.'); }
  }
  return { MAX_INPUT_BYTES, hexToUtf8, panelConfig: { sample: 'c3 a9 20 f0 9f 9a 80', modes: ['Decode UTF-8'], code: true, placeholder: 'Hex bytes (e.g., c3 a9 20 f0 9f 9a 80)…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: hexToUtf8 } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { hexToUtf8, MAX_INPUT_BYTES } = require('./core.js');
test('decodes multi-byte UTF-8 hex sequences accurately', () => {
  assert.equal(hexToUtf8('c3 a9 20 f0 9f 9a 80'), 'é 🚀');
});
test('rejects invalid UTF-8 and oversized input', () => {
  assert.throws(() => hexToUtf8('ff fe'), /valid UTF-8/);
  assert.throws(() => hexToUtf8('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'utf8-to-hex', name: 'UTF-8 text to hex bytes', category: 'Developer', icon: 'code', description: 'Encode UTF-8 text and emoji into spaced, compact, or percent-encoded hex bytes offline.', tags: 'utf8 to hex bytes encode unicode emoji percent', rank: 910, maxInputBytes: 200000 },
  core: `  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
  function utf8ToHex(input, mode = 'Spaced') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const b = enc.encode(input);
    if (b.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    const hx = Array.from(b, x => x.toString(16).padStart(2, '0'));
    if (mode === 'Compact') return hx.join('');
    if (mode === 'Percent (%XX)') return hx.map(h => '%' + h.toUpperCase()).join('');
    return hx.join(' ');
  }
  return { MAX_INPUT_BYTES, utf8ToHex, panelConfig: { sample: 'é 🚀', modes: ['Spaced', 'Compact', 'Percent (%XX)'], code: true, placeholder: 'Enter UTF-8 text or emoji…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: utf8ToHex } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { utf8ToHex, MAX_INPUT_BYTES } = require('./core.js');
test('encodes UTF-8 strings into spaced, compact, and percent hex', () => {
  assert.equal(utf8ToHex('é 🚀', 'Spaced'), 'c3 a9 20 f0 9f 9a 80');
  assert.equal(utf8ToHex('é', 'Percent (%XX)'), '%C3%A9');
});
test('rejects oversized input', () => {
  assert.throws(() => utf8ToHex('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'base64-to-ascii', name: 'Base64 to ASCII / UTF-8 decoder', category: 'Developer', icon: 'code', description: 'Decode standard Base64 text into UTF-8 or strict 7-bit ASCII offline.', tags: 'base64 to ascii utf8 decode string rfc4648', rank: 911, maxInputBytes: 400000 },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function base64ToAscii(input, mode = 'UTF-8') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const s = input.trim().replace(/\\s+/g, '');
    if (!s) return '';
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(s) || s.length % 4 !== 0) throw new Error('Invalid standard Base64 string.');
    let bin;
    try { bin = atob(s); } catch { throw new Error('Malformed Base64 padding.'); }
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    if (mode === 'Strict ASCII' && bytes.some(b => b > 127)) throw new Error('Decoded bytes contain non-ASCII values (> 0x7F).');
    try { return dec.decode(bytes); } catch { throw new Error('Decoded bytes are not valid UTF-8.'); }
  }
  return { MAX_INPUT_BYTES, base64ToAscii, panelConfig: { sample: 'SGVsbG8sIE1NVCE=', modes: ['UTF-8', 'Strict ASCII'], code: true, placeholder: 'Paste Base64 text…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: base64ToAscii } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { base64ToAscii, MAX_INPUT_BYTES } = require('./core.js');
test('decodes Base64 to ASCII and UTF-8', () => {
  assert.equal(base64ToAscii('SGVsbG8sIE1NVCE=', 'Strict ASCII'), 'Hello, MMT!');
  assert.throws(() => base64ToAscii('w6k=', 'Strict ASCII'), /non-ASCII/);
});
test('rejects invalid Base64 and oversized input', () => {
  assert.throws(() => base64ToAscii('bad!'), /Invalid standard Base64/);
  assert.throws(() => base64ToAscii('A'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'ascii-to-base64', name: 'ASCII / UTF-8 to Base64 encoder', category: 'Developer', icon: 'code', description: 'Encode ASCII or UTF-8 text into standard RFC 4648 Base64 or MIME 76-char wrapped lines.', tags: 'ascii to base64 utf8 encode mime rfc4648', rank: 912, maxInputBytes: 200000 },
  core: `  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
  function asciiToBase64(input, mode = 'Standard') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    const b64 = btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
    return mode === 'MIME (76-char lines)' ? b64.replace(/.{1,76}/g, '$&\\n').trimEnd() : b64;
  }
  return { MAX_INPUT_BYTES, asciiToBase64, panelConfig: { sample: 'Hello, MMT!', modes: ['Standard', 'MIME (76-char lines)'], code: true, placeholder: 'Type ASCII or UTF-8 text…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: asciiToBase64 } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { asciiToBase64, MAX_INPUT_BYTES } = require('./core.js');
test('encodes ASCII/UTF-8 to Base64 and MIME wrapped lines', () => {
  assert.equal(asciiToBase64('Hello, MMT!'), 'SGVsbG8sIE1NVCE=');
  assert.match(asciiToBase64('A'.repeat(80), 'MIME (76-char lines)'), /\\n/);
});
test('rejects oversized input', () => {
  assert.throws(() => asciiToBase64('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'base64-size-calc', name: 'Base64 payload size overhead calculator', category: 'Developer', icon: 'code', description: 'Calculate exact Base64 encoded size (4*ceil(n/3)), padding bytes, and overhead percentage.', tags: 'base64 size overhead bytes padding data uri bandwidth calculator', rank: 913, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function calcBase64Size(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\\d+(?:\\.\\d+)?)\\s*(b|bytes?|kb|kib|mb|mib|gb)?$/i.exec(input.trim());
    if (!m) throw new Error('Enter raw size (e.g., 1024, 50 KB, or 2 MB).');
    const mult = { b:1, byte:1, bytes:1, kb:1000, kib:1024, mb:1e6, mib:1048576, gb:1e9 }[(m[2]||'b').toLowerCase()];
    const raw = Math.round(Number(m[1]) * mult);
    if (!Number.isSafeInteger(raw) || raw < 0 || raw > 1e12) throw new Error('Size must be between 0 B and 1 TB.');
    const padded = Math.ceil(raw / 3) * 4;
    const unpadded = raw === 0 ? 0 : Math.ceil((raw * 4) / 3);
    const padChars = padded - unpadded;
    const overheadBytes = padded - raw;
    const overheadPct = raw > 0 ? Number(((overheadBytes / raw) * 100).toFixed(2)) : 0;
    return { rawBytes: raw, base64PaddedBytes: padded, base64UrlUnpaddedBytes: unpadded, padChars, overheadBytes, overheadPct };
  }
  function run(input, mode = 'Summary') {
    const r = calcBase64Size(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`Raw binary size : \${r.rawBytes.toLocaleString()} B\`, \`Base64 (padded) : \${r.base64PaddedBytes.toLocaleString()} B (\${r.padChars} '=' pad)\`, \`Base64URL       : \${r.base64UrlUnpaddedBytes.toLocaleString()} B\`, \`Overhead        : +\${r.overheadBytes.toLocaleString()} B (+\${r.overheadPct}%)\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, calcBase64Size, run, panelConfig: { sample: '100 KB', modes: ['Summary', 'JSON'], code: true, placeholder: 'Raw byte size (e.g., 1024, 100 KB, 2 MiB)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { calcBase64Size, MAX_INPUT_BYTES } = require('./core.js');
test('calculates exact Base64 padded, unpadded, and overhead byte counts', () => {
  assert.equal(calcBase64Size('1').base64PaddedBytes, 4);
  assert.equal(calcBase64Size('1').padChars, 2);
  assert.equal(calcBase64Size('3').base64PaddedBytes, 4);
  assert.equal(calcBase64Size('100 KB').base64PaddedBytes, 133336);
});
test('rejects invalid input and oversized strings', () => {
  assert.throws(() => calcBase64Size('abc'), /Enter raw size/);
  assert.throws(() => calcBase64Size('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'url-decode-all', name: 'Recursive URL percent decoder', category: 'Developer', icon: 'code', description: 'Decode single- or double-encoded URL percent strings (+ as space optional) with iteration count.', tags: 'url decode recursive double encoded percent query string', rank: 914, maxInputBytes: 200000 },
  core: `  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
  function urlDecodeAll(input, mode = 'Recursive (+ as space)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    let cur = input, passes = 0;
    const plusSpace = mode !== 'Single pass (strict %20)';
    const maxPass = mode === 'Single pass (strict %20)' ? 1 : 10;
    while (passes < maxPass) {
      const prep = plusSpace ? cur.replace(/\\+/g, ' ') : cur;
      let next;
      try { next = decodeURIComponent(prep); } catch { if (passes === 0) throw new Error('Malformed %XX escape sequence.'); break; }
      if (next === cur) break;
      cur = next; passes++;
    }
    return { decoded: cur, passes };
  }
  function run(input, mode = 'Recursive (+ as space)') { return urlDecodeAll(input, mode).decoded; }
  return { MAX_INPUT_BYTES, urlDecodeAll, run, panelConfig: { sample: 'hello%2520world%2521%2B%25F0%259F%259A%2580', modes: ['Recursive (+ as space)', 'Single pass (strict %20)'], code: true, placeholder: 'Paste single- or multi-encoded URL string…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { urlDecodeAll, MAX_INPUT_BYTES } = require('./core.js');
test('unwraps double-encoded percent strings and rejects malformed escapes', () => {
  const r = urlDecodeAll('hello%2520world%2521');
  assert.equal(r.decoded, 'hello world!');
  assert.equal(r.passes, 2);
  assert.throws(() => urlDecodeAll('%ZZ'), /Malformed/);
  assert.throws(() => urlDecodeAll('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'url-encode-all', name: 'RFC 3986 strict URL percent encoder', category: 'Developer', icon: 'code', description: 'Percent-encode text using strict RFC 3986 (!\'()* escaped) or encode every UTF-8 byte as %XX.', tags: 'url encode rfc3986 percent escape strict utf8 bytes', rank: 915, maxInputBytes: 200000 },
  core: `  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
  function urlEncodeAll(input, mode = 'Strict RFC 3986') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    if (mode === 'Every byte (%XX)') return Array.from(bytes, b => '%' + b.toString(16).toUpperCase().padStart(2, '0')).join('');
    return encodeURIComponent(input).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
  }
  return { MAX_INPUT_BYTES, urlEncodeAll, panelConfig: { sample: "a/b?q=café (100%!) *test*", modes: ['Strict RFC 3986', 'Every byte (%XX)'], code: true, placeholder: 'Enter text to percent-encode…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: urlEncodeAll } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { urlEncodeAll, MAX_INPUT_BYTES } = require('./core.js');
test('encodes RFC 3986 reserved chars and all-bytes mode accurately', () => {
  assert.equal(urlEncodeAll("!(a)*"), '%21%28a%29%2A');
  assert.equal(urlEncodeAll('Hi', 'Every byte (%XX)'), '%48%69');
  assert.throws(() => urlEncodeAll('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'punycode-inspect', name: 'IDN / Punycode homograph inspector', category: 'Developer', icon: 'lock', description: 'Inspect domain labels for xn-- Punycode, mixed-script confusables, and non-ASCII phishing risks.', tags: 'punycode idn domain homograph spoof security dns inspect', rank: 916, maxInputBytes: 2048 },
  core: `  const MAX_INPUT_BYTES = 2048;
  const enc = new TextEncoder();
  function scriptOf(cp) {
    if (cp < 0x80) return 'ASCII';
    if (cp <= 0x024f) return 'Latin-Ext';
    if (cp >= 0x0370 && cp <= 0x03ff) return 'Greek';
    if (cp >= 0x0400 && cp <= 0x04ff) return 'Cyrillic';
    if (cp >= 0x0590 && cp <= 0x05ff) return 'Hebrew';
    if (cp >= 0x0600 && cp <= 0x06ff) return 'Arabic';
    if (cp >= 0x4e00 && cp <= 0x9fff) return 'Han';
    return 'Other-Unicode';
  }
  function inspectDomain(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const host = input.trim().replace(/^https?:\\/\\//i, '').split(/[/?#]/)[0];
    if (!host) throw new Error('Enter a hostname or domain to inspect.');
    const labels = host.split('.').map(lbl => {
      const scripts = Array.from(new Set(Array.from(lbl, c => scriptOf(c.codePointAt(0)))));
      const isPuny = /^xn--/i.test(lbl);
      const mixedRisk = scripts.length > 1 && scripts.includes('ASCII') && (scripts.includes('Cyrillic') || scripts.includes('Greek'));
      return { label: lbl, length: lbl.length, isPunycode: isPuny, nonAscii: /[^\\x00-\\x7f]/.test(lbl), scripts, mixedScriptRisk: mixedRisk };
    });
    const alerts = labels.filter(l => l.mixedScriptRisk || l.isPunycode).map(l => l.mixedScriptRisk ? \`HIGH: Mixed-script label "\${l.label}" (\${l.scripts.join('+')}) — homograph risk.\` : \`INFO: Punycode ACE label "\${l.label}".\`);
    return { host, labelCount: labels.length, alerts, labels };
  }
  function run(input, mode = 'Inspect') {
    const r = inspectDomain(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`Host: \${r.host} (\${r.labelCount} labels)\`, ...(r.alerts.length ? r.alerts : ['No mixed-script homograph or xn-- labels detected.']), '', ...r.labels.map(l => \`  \${l.label.padEnd(22)} scripts=[\${l.scripts.join(',')}] len=\${l.length}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, inspectDomain, run, panelConfig: { sample: 'pаypal.example', modes: ['Inspect', 'JSON'], code: true, placeholder: 'Enter domain (e.g., xn--mnchen-3ya.de or mixed-script host)…', limitText: 'Up to 2,048 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectDomain, MAX_INPUT_BYTES } = require('./core.js');
test('flags Cyrillic/ASCII mixed-script homograph labels and xn-- labels', () => {
  const spoof = inspectDomain('p\\u0430ypal.example');
  assert.equal(spoof.labels[0].mixedScriptRisk, true);
  assert.equal(inspectDomain('xn--mnchen-3ya.de').labels[0].isPunycode, true);
  assert.equal(inspectDomain('example.com').alerts.length, 0);
  assert.throws(() => inspectDomain('a'.repeat(MAX_INPUT_BYTES + 1)), /2,048 byte limit/);
});`
});

TOOLS.push(makeRefTable({
  id: 'html-entity-table', name: 'HTML named entities reference', category: 'Developer', icon: 'code', rank: 917,
  description: 'Search common HTML5 named entities, decimal/hex numeric references, and characters offline.',
  tags: 'html entity table nbsp amp lt gt copy emdash reference unicode', sample: 'dash',
  placeholder: 'Search entity (amp, nbsp, copy, arrow, dash, quote)…', cols: 'ENTITY            CHAR / CODE         DESCRIPTION',
  rows: [
    ['&amp;','&  (U+0026)','Ampersand'],['&lt;','<  (U+003C)','Less-than sign'],['&gt;','>  (U+003E)','Greater-than sign'],
    ['&quot;','"  (U+0022)','Double quotation mark'],['&apos;','\'  (U+0027)','Apostrophe / single quote'],['&nbsp;','␣  (U+00A0)','Non-breaking space'],
    ['&copy;','©  (U+00A9)','Copyright sign'],['&reg;','®  (U+00AE)','Registered trademark'],['&trade;','™  (U+2122)','Trademark symbol'],
    ['&ndash;','–  (U+2013)','En dash'],['&mdash;','—  (U+2014)','Em dash'],['&hellip;','…  (U+2026)','Horizontal ellipsis'],
    ['&euro;','€  (U+20AC)','Euro sign'],['&pound;','£  (U+00A3)','Pound sterling'],['&yen;','¥  (U+00A5)','Yen sign'],
    ['&larr;','←  (U+2190)','Leftwards arrow'],['&rarr;','→  (U+2192)','Rightwards arrow'],['&times;','×  (U+00D7)','Multiplication sign'],
    ['&divide;','÷  (U+00F7)','Division sign'],['&plusmn;','±  (U+00B1)','Plus-minus sign'],['&deg;','°  (U+00B0)','Degree sign']
  ], testQuery: 'mdash', testExpect: 'Em dash'
}));

TOOLS.push({
  meta: { id: 'regex-group-extract', name: 'Regex capture group extractor', category: 'Developer', icon: 'code', description: 'Extract indexed and named (?<name>...) regex capture groups across text lines safely offline.', tags: 'regex capture groups named extract matchall pattern developer', rank: 918, maxInputBytes: 32768 },
  core: `  const MAX_INPUT_BYTES = 32768;
  const enc = new TextEncoder();
  function extractGroups(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 32,768 byte limit.');
    const lines = input.split(/\\r?\\n/);
    if (lines.length < 2) throw new Error('Line 1: /pattern/flags (e.g., /(?<key>\\w+)=(?<val>\\w+)/g)\\nLines 2+: text to scan.');
    const pm = /^\\/(.+)\\/([dgimsuvy]*)$/.exec(lines[0].trim());
    if (!pm) throw new Error('Line 1 must be a regex literal like /pattern/g.');
    const flags = pm[2].includes('g') ? pm[2] : pm[2] + 'g';
    let re;
    try { re = new RegExp(pm[1], flags); } catch (e) { throw new Error('Invalid RegExp: ' + e.message); }
    const text = lines.slice(1).join('\\n');
    const matches = [];
    for (const m of text.matchAll(re)) {
      matches.push({ match: m[0], index: m.index, captures: m.slice(1), groups: m.groups ? { ...m.groups } : null });
      if (matches.length >= 200) break;
    }
    return { pattern: lines[0].trim(), count: matches.length, matches };
  }
  function run(input, mode = 'Summary') {
    const r = extractGroups(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (!r.count) return 'No matches found.';
    return [\`Matches: \${r.count}\`, '', ...r.matches.map((m, i) => \`#\${i+1} @\${m.index} "\${m.match}" → \${m.groups ? JSON.stringify(m.groups) : JSON.stringify(m.captures)}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, extractGroups, run, panelConfig: { sample: '/(?<key>[a-z]+)=(?<val>\\\\d+)/g\\nport=8080 timeout=30 retries=3', modes: ['Summary', 'JSON'], code: true, placeholder: 'Line 1: /(?<name>...)/g\\nLines 2+: target text…', limitText: 'Up to 32,768 bytes · max 200 matches', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { extractGroups, MAX_INPUT_BYTES } = require('./core.js');
test('extracts named and positional regex capture groups accurately', () => {
  const r = extractGroups('/(?<k>[a-z]+)=(?<v>\\\\d+)/g\\na=10 b=20');
  assert.equal(r.count, 2);
  assert.equal(r.matches[1].groups.k, 'b');
  assert.equal(r.matches[1].groups.v, '20');
  assert.throws(() => extractGroups('bad\\ntext'), /regex literal/);
  assert.throws(() => extractGroups('/a/g\\n' + 'a'.repeat(MAX_INPUT_BYTES)), /32,768 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'regex-split-tester', name: 'Regex string split tester', category: 'Developer', icon: 'code', description: 'Test JavaScript String.prototype.split(regex) with indexed output tokens offline.', tags: 'regex split string tokenize delimiter javascript test', rank: 919, maxInputBytes: 32768 },
  core: `  const MAX_INPUT_BYTES = 32768;
  const enc = new TextEncoder();
  function splitWithRegex(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 32,768 byte limit.');
    const lines = input.split(/\\r?\\n/);
    if (lines.length < 2) throw new Error('Line 1: /delimiter/flags\\nLines 2+: text to split.');
    const pm = /^\\/(.+)\\/([dgimsuvy]*)$/.exec(lines[0].trim());
    if (!pm) throw new Error('Line 1 must be a regex literal like /[,;]\\s*/.');
    let re;
    try { re = new RegExp(pm[1], pm[2]); } catch (e) { throw new Error('Invalid RegExp: ' + e.message); }
    const parts = lines.slice(1).join('\\n').split(re, 500);
    return { count: parts.length, parts };
  }
  function run(input, mode = 'Indexed list') {
    const r = splitWithRegex(input);
    if (mode === 'JSON') return JSON.stringify(r.parts, null, 2);
    return [\`Tokens: \${r.count}\`, '', ...r.parts.map((p, i) => \`[\${i}] \${JSON.stringify(p)}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, splitWithRegex, run, panelConfig: { sample: '/[,;\\\\s]+/\\nalpha, beta; gamma   delta', modes: ['Indexed list', 'JSON'], code: true, placeholder: 'Line 1: /regex/\\nLines 2+: text to split…', limitText: 'Up to 32,768 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { splitWithRegex, MAX_INPUT_BYTES } = require('./core.js');
test('splits strings using custom regex delimiters', () => {
  assert.deepEqual(splitWithRegex('/[,;]+/\\na,b;c').parts, ['a','b','c']);
  assert.throws(() => splitWithRegex('no-regex'), /Line 1/);
  assert.throws(() => splitWithRegex('/,/\\n' + 'a'.repeat(MAX_INPUT_BYTES)), /32,768 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'cron-next-utc', name: 'Cron next UTC runs finder', category: 'Developer', icon: 'code', description: 'Compute the next 10 exact UTC execution timestamps for a 5-field cron expression offline.', tags: 'cron next runs schedule utc timestamp parser 5-field', rank: 920, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function parseField(str, min, max) {
    const set = new Set();
    for (const part of str.split(',')) {
      const [rng, stepStr] = part.split('/');
      const step = stepStr !== undefined ? Number(stepStr) : 1;
      if (!Number.isInteger(step) || step < 1) throw new Error(\`Invalid step in "\${part}".\`);
      let lo, hi;
      if (rng === '*') { lo = min; hi = max; }
      else if (rng.includes('-')) { [lo, hi] = rng.split('-').map(Number); }
      else { lo = hi = Number(rng); }
      if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < min || hi > max || lo > hi) throw new Error(\`Out-of-range cron value "\${part}" (\${min}–\${max}).\`);
      for (let v = lo; v <= hi; v += step) set.add(v === 7 && max === 7 ? 0 : v);
    }
    return set;
  }
  function nextCronRuns(input, count = 10) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const lines = input.trim().split(/\\r?\\n/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter a 5-field cron expression (e.g., "*/15 9-17 * * 1-5").');
    const fields = lines[0].split(/\\s+/);
    if (fields.length !== 5) throw new Error('Cron expression must have exactly 5 fields: min hour dom month dow.');
    const mins = parseField(fields[0],0,59), hrs = parseField(fields[1],0,23), doms = parseField(fields[2],1,31), mos = parseField(fields[3],1,12), dows = parseField(fields[4],0,7);
    const startMs = lines[1] ? Date.parse(lines[1]) : Date.now();
    if (!Number.isFinite(startMs)) throw new Error('Invalid reference UTC timestamp on line 2.');
    let t = Math.floor(startMs / 60000) * 60000 + 60000;
    const runs = [], limit = 525600; // scan up to 1 year of minutes
    for (let step = 0; step < limit && runs.length < count; step++, t += 60000) {
      const d = new Date(t);
      if (!mos.has(d.getUTCMonth() + 1) || !doms.has(d.getUTCDate()) || !dows.has(d.getUTCDay()) || !hrs.has(d.getUTCHours()) || !mins.has(d.getUTCMinutes())) continue;
      runs.push(d.toISOString().slice(0, 16) + ':00Z');
    }
    if (!runs.length) throw new Error('No matching UTC run found within 1 year.');
    return { expression: lines[0], runs };
  }
  function run(input, mode = 'Next 10 UTC') {
    const r = nextCronRuns(input, 10);
    return mode === 'JSON' ? JSON.stringify(r, null, 2) : [\`Cron: \${r.expression}\`, '', ...r.runs.map((x, i) => \`#\${String(i+1).padStart(2)}  \${x}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, nextCronRuns, run, panelConfig: { sample: '0 9 * * 1-5\\n2026-06-15T00:00:00Z', modes: ['Next 10 UTC', 'JSON'], code: true, placeholder: 'Line 1: 5-field cron\\nLine 2 (optional): start ISO UTC…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { nextCronRuns, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact upcoming UTC runs for 5-field cron expressions', () => {
  const r = nextCronRuns('*/30 9 * * 1-5\\n2026-06-15T08:00:00Z', 3);
  assert.deepEqual(r.runs, ['2026-06-15T09:00:00Z','2026-06-15T09:30:00Z','2026-06-16T09:00:00Z']);
  assert.throws(() => nextCronRuns('60 * * * *'), /Out-of-range/);
  assert.throws(() => nextCronRuns('a'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'cron-interval-diff', name: 'Cron run frequency & interval analyzer', category: 'Developer', icon: 'code', description: 'Compute minimum, maximum, and average intervals between consecutive UTC cron runs over 7 days.', tags: 'cron interval frequency gap cadence runs per day analyzer', rank: 921, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function parseF(str, min, max) {
    const set = new Set();
    for (const part of str.split(',')) {
      const [rng, st] = part.split('/');
      const step = st !== undefined ? Number(st) : 1;
      if (!Number.isInteger(step) || step < 1) throw new Error(\`Invalid step "\${part}".\`);
      let lo, hi;
      if (rng === '*') { lo = min; hi = max; } else if (rng.includes('-')) { [lo, hi] = rng.split('-').map(Number); } else { lo = hi = Number(rng); }
      if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < min || hi > max || lo > hi) throw new Error(\`Invalid field "\${part}".\`);
      for (let v = lo; v <= hi; v += step) set.add(v === 7 && max === 7 ? 0 : v);
    }
    return set;
  }
  function analyzeCronInterval(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const fields = input.trim().split(/\\s+/);
    if (fields.length !== 5) throw new Error('Enter a 5-field cron expression (min hour dom month dow).');
    const mins = parseF(fields[0],0,59), hrs = parseF(fields[1],0,23), doms = parseF(fields[2],1,31), mos = parseF(fields[3],1,12), dows = parseF(fields[4],0,7);
    const hits = [], start = Date.UTC(2026, 0, 1, 0, 0);
    for (let m = 0; m < 10080; m++) {
      const d = new Date(start + m * 60000);
      if (mos.has(d.getUTCMonth()+1) && doms.has(d.getUTCDate()) && dows.has(d.getUTCDay()) && hrs.has(d.getUTCHours()) && mins.has(d.getUTCMinutes())) hits.push(m);
    }
    if (hits.length < 2) return { expression: fields.join(' '), runsIn7Days: hits.length, minGapMin: null, maxGapMin: null, avgGapMin: null };
    let minG = Infinity, maxG = 0, sum = 0;
    for (let i = 1; i < hits.length; i++) { const g = hits[i] - hits[i - 1]; if (g < minG) minG = g; if (g > maxG) maxG = g; sum += g; }
    return { expression: fields.join(' '), runsIn7Days: hits.length, minGapMin: minG, maxGapMin: maxG, avgGapMin: Number((sum / (hits.length - 1)).toFixed(2)) };
  }
  function run(input, mode = 'Summary') {
    const r = analyzeCronInterval(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`Cron        : \${r.expression}\`, \`Runs / 7d   : \${r.runsIn7Days}\`, \`Min / Max   : \${r.minGapMin ?? '—'} min / \${r.maxGapMin ?? '—'} min\`, \`Average gap : \${r.avgGapMin ?? '—'} min\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, analyzeCronInterval, run, panelConfig: { sample: '*/15 9-17 * * 1-5', modes: ['Summary', 'JSON'], code: true, placeholder: '5-field cron expression (e.g., */15 * * * *)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeCronInterval, MAX_INPUT_BYTES } = require('./core.js');
test('computes min, max, and average cron intervals accurately', () => {
  const r = analyzeCronInterval('*/15 * * * *');
  assert.equal(r.runsIn7Days, 672);
  assert.equal(r.minGapMin, 15);
  assert.equal(r.maxGapMin, 15);
  assert.throws(() => analyzeCronInterval('* * *'), /5-field/);
  assert.throws(() => analyzeCronInterval('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

// Ranks 922-925: IPv4 <-> Hex & Binary
TOOLS.push({
  meta: { id: 'ipv4-to-hex', name: 'IPv4 to hexadecimal converter', category: 'Developer', icon: 'code', description: 'Convert dotted IPv4 addresses into 0x-prefixed, dotted, and uppercase 32-bit hexadecimal.', tags: 'ipv4 to hex 32bit network address convert', rank: 922, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function ipv4ToHex(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$/.exec(input.trim());
    if (!m) throw new Error('Enter a valid IPv4 address (e.g., 192.168.1.1).');
    const o = [1,2,3,4].map(i => { const v = +m[i]; if ((m[i].length>1&&m[i][0]==='0')||v>255) throw new Error(\`Invalid octet "\${m[i]}".\`); return v; });
    const p = o.map(x => x.toString(16).padStart(2, '0'));
    return { ipv4: o.join('.'), hexLower: '0x' + p.join(''), hexUpper: '0x' + p.join('').toUpperCase(), hexDotted: p.map(x => '0x' + x).join('.') };
  }
  function run(input, mode = 'Summary') { const r = ipv4ToHex(input); return mode === 'Hex only' ? r.hexLower : \`IPv4  : \${r.ipv4}\\nHex   : \${r.hexLower} (\${r.hexUpper})\\nDotted: \${r.hexDotted}\`; }
  return { MAX_INPUT_BYTES, ipv4ToHex, run, panelConfig: { sample: '192.168.1.1', modes: ['Summary', 'Hex only'], code: true, placeholder: 'e.g., 192.168.1.1…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { ipv4ToHex, MAX_INPUT_BYTES } = require('./core.js');
test('converts IPv4 to exact 32-bit hex', () => {
  assert.equal(ipv4ToHex('192.168.1.1').hexLower, '0xc0a80101');
  assert.throws(() => ipv4ToHex('192.168.01.1'), /Invalid octet/);
  assert.throws(() => ipv4ToHex('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'hex-to-ipv4', name: 'Hexadecimal to IPv4 converter', category: 'Developer', icon: 'code', description: 'Convert 32-bit hexadecimal values (0xc0a80101 or c0.a8.01.01) into dotted IPv4 addresses.', tags: 'hex to ipv4 32bit network address convert', rank: 923, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function hexToIpv4(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const h = input.trim().replace(/0x/gi, '').replace(/[.\\s:-]+/g, '');
    if (!/^[0-9a-f]{1,8}$/i.test(h)) throw new Error('Enter up to 8 hex digits (e.g., 0xc0a80101).');
    const n = parseInt(h, 16) >>> 0;
    return \`\${(n>>>24)&255}.\${(n>>>16)&255}.\${(n>>>8)&255}.\${n&255}\`;
  }
  return { MAX_INPUT_BYTES, hexToIpv4, panelConfig: { sample: '0xc0a80101', modes: ['IPv4'], code: true, placeholder: 'e.g., 0xc0a80101 or c0.a8.01.01…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run: hexToIpv4 } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { hexToIpv4, MAX_INPUT_BYTES } = require('./core.js');
test('decodes 32-bit hex to dotted IPv4', () => {
  assert.equal(hexToIpv4('0xc0a80101'), '192.168.1.1');
  assert.equal(hexToIpv4('ffffffff'), '255.255.255.255');
  assert.throws(() => hexToIpv4('123456789'), /up to 8 hex/);
  assert.throws(() => hexToIpv4('f'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'ipv4-to-binary', name: 'IPv4 to 32-bit binary converter', category: 'Developer', icon: 'code', description: 'Convert dotted IPv4 addresses into 8-bit dotted binary octets and 32-bit continuous bitstrings.', tags: 'ipv4 to binary 32bit octets bits network subnetting', rank: 924, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function ipv4ToBinary(input, mode = 'Dotted octets') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$/.exec(input.trim());
    if (!m) throw new Error('Enter a valid IPv4 address (e.g., 10.0.0.1).');
    const bits = [1,2,3,4].map(i => { const v = +m[i]; if ((m[i].length>1&&m[i][0]==='0')||v>255) throw new Error(\`Invalid octet "\${m[i]}".\`); return v.toString(2).padStart(8, '0'); });
    return mode === '32-bit continuous' ? bits.join('') : bits.join('.');
  }
  return { MAX_INPUT_BYTES, ipv4ToBinary, panelConfig: { sample: '192.168.1.1', modes: ['Dotted octets', '32-bit continuous'], code: true, placeholder: 'e.g., 192.168.1.1…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run: ipv4ToBinary } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { ipv4ToBinary, MAX_INPUT_BYTES } = require('./core.js');
test('converts IPv4 to dotted and continuous 32-bit binary', () => {
  assert.equal(ipv4ToBinary('10.0.0.1'), '00001010.00000000.00000000.00000001');
  assert.equal(ipv4ToBinary('10.0.0.1', '32-bit continuous').length, 32);
  assert.throws(() => ipv4ToBinary('10.0.0.256'), /Invalid octet/);
  assert.throws(() => ipv4ToBinary('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'binary-to-ipv4', name: '32-bit binary to IPv4 converter', category: 'Developer', icon: 'code', description: 'Convert 32-bit continuous or dotted binary bitstrings into standard IPv4 addresses.', tags: 'binary to ipv4 32bit bits octets network convert', rank: 925, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function binaryToIpv4(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const bits = input.trim().replace(/^0b/i, '').replace(/[.\\s_-]+/g, '');
    if (!/^[01]{32}$/.test(bits)) throw new Error('Enter exactly 32 binary bits (e.g., 11000000.10101000.00000001.00000001).');
    return [0,8,16,24].map(i => parseInt(bits.slice(i, i + 8), 2)).join('.');
  }
  return { MAX_INPUT_BYTES, binaryToIpv4, panelConfig: { sample: '11000000.10101000.00000001.00000001', modes: ['IPv4'], code: true, placeholder: '32 binary bits (dotted or continuous)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run: binaryToIpv4 } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { binaryToIpv4, MAX_INPUT_BYTES } = require('./core.js');
test('decodes 32-bit binary to dotted IPv4', () => {
  assert.equal(binaryToIpv4('11000000.10101000.00000001.00000001'), '192.168.1.1');
  assert.throws(() => binaryToIpv4('1010'), /exactly 32 binary/);
  assert.throws(() => binaryToIpv4('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'ipv4-wildcard-mask', name: 'IPv4 ACL wildcard mask calculator', category: 'Developer', icon: 'code', description: 'Convert IPv4 CIDR prefixes (/24) or subnet masks (255.255.255.0) to Cisco/OSPF wildcard masks.', tags: 'wildcard mask subnet acl cisco ospf ipv4 inverse mask', rank: 926, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const toIp = n => \`\${(n>>>24)&255}.\${(n>>>16)&255}.\${(n>>>8)&255}.\${n&255}\`;
  function calcWildcard(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    let mask;
    const pm = /^\\/?(\\d{1,2})$/.exec(s);
    if (pm) {
      const p = Number(pm[1]);
      if (p > 32) throw new Error('Prefix must be 0–32.');
      mask = p === 0 ? 0 : ((0xffffffff << (32 - p)) >>> 0);
    } else {
      const m = /^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$/.exec(s);
      if (!m) throw new Error('Enter /prefix (e.g., /24) or subnet mask (e.g., 255.255.252.0).');
      const o = [1,2,3,4].map(i => { const v = +m[i]; if (v > 255) throw new Error('Invalid octet.'); return v; });
      mask = (((o[0]<<24)|(o[1]<<16)|(o[2]<<8)|o[3]) >>> 0);
      const inv = (~mask) >>> 0;
      if (((inv + 1) & inv) !== 0) throw new Error('Mask is not a contiguous IPv4 subnet mask.');
    }
    const wild = (~mask) >>> 0;
    const prefix = mask === 0 ? 0 : 32 - Math.clz32(wild === 0 ? 0 : wild) === 0 ? 32 : (mask.toString(2).match(/1/g) || []).length;
    return { prefix: '/' + prefix, subnetMask: toIp(mask), wildcardMask: toIp(wild), hostCount: Math.pow(2, 32 - prefix) };
  }
  function run(input, mode = 'Summary') {
    const r = calcWildcard(input);
    return mode === 'Wildcard only' ? r.wildcardMask : \`CIDR prefix  : \${r.prefix}\\nSubnet mask  : \${r.subnetMask}\\nWildcard mask: \${r.wildcardMask}\\nBlock size   : \${r.hostCount.toLocaleString()} addresses\`;
  }
  return { MAX_INPUT_BYTES, calcWildcard, run, panelConfig: { sample: '255.255.252.0', modes: ['Summary', 'Wildcard only'], code: true, placeholder: 'e.g., /22 or 255.255.252.0…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { calcWildcard, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact ACL wildcard masks from CIDR or dotted mask', () => {
  assert.equal(calcWildcard('/24').wildcardMask, '0.0.0.255');
  assert.equal(calcWildcard('255.255.252.0').wildcardMask, '0.0.3.255');
  assert.throws(() => calcWildcard('255.0.255.0'), /not a contiguous/);
  assert.throws(() => calcWildcard('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'ipv4-class-lookup', name: 'Legacy IPv4 class (A–E) lookup', category: 'Developer', icon: 'code', description: 'Identify legacy classful IPv4 class (A, B, C, D, E), default mask, and RFC 1918 private status.', tags: 'ipv4 class a b c d e classful network default mask lookup', rank: 927, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function lookupIpv4Class(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$/.exec(input.trim());
    if (!m) throw new Error('Enter a valid IPv4 address.');
    const o = [1,2,3,4].map(i => { const v = +m[i]; if ((m[i].length>1&&m[i][0]==='0')||v>255) throw new Error('Invalid octet.'); return v; });
    const a = o[0];
    const cls = a < 128 ? ['A','/8','255.0.0.0','0xxxxxxx','0.0.0.0 – 127.255.255.255']
      : a < 192 ? ['B','/16','255.255.0.0','10xxxxxx','128.0.0.0 – 191.255.255.255']
      : a < 224 ? ['C','/24','255.255.255.0','110xxxxx','192.0.0.0 – 223.255.255.255']
      : a < 240 ? ['D','N/A (Multicast)','—','1110xxxx','224.0.0.0 – 239.255.255.255']
      : ['E','N/A (Reserved)','—','1111xxxx','240.0.0.0 – 255.255.255.255'];
    return { ipv4: o.join('.'), class: cls[0], defaultPrefix: cls[1], defaultMask: cls[2], leadingBits: cls[3], range: cls[4] };
  }
  function run(input, mode = 'Summary') {
    const r = lookupIpv4Class(input);
    return mode === 'JSON' ? JSON.stringify(r, null, 2) : \`IPv4         : \${r.ipv4}\\nLegacy Class : Class \${r.class} (\${r.leadingBits})\\nDefault Mask : \${r.defaultMask} (\${r.defaultPrefix})\\nClass Range  : \${r.range}\`;
  }
  return { MAX_INPUT_BYTES, lookupIpv4Class, run, panelConfig: { sample: '172.16.0.1', modes: ['Summary', 'JSON'], code: true, placeholder: 'Enter IPv4 address (e.g., 10.0.0.1, 172.16.0.1, 224.0.0.1)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupIpv4Class, MAX_INPUT_BYTES } = require('./core.js');
test('identifies IPv4 classes A through E accurately', () => {
  assert.equal(lookupIpv4Class('10.0.0.1').class, 'A');
  assert.equal(lookupIpv4Class('172.16.0.1').class, 'B');
  assert.equal(lookupIpv4Class('192.168.1.1').class, 'C');
  assert.equal(lookupIpv4Class('224.0.0.1').class, 'D');
  assert.equal(lookupIpv4Class('240.0.0.1').class, 'E');
  assert.throws(() => lookupIpv4Class('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'ipv6-eui64-calc', name: 'IPv6 SLAAC EUI-64 address generator', category: 'Developer', icon: 'code', description: 'Generate RFC 4291 Modified EUI-64 IPv6 addresses from any /64 prefix and 48-bit MAC address.', tags: 'ipv6 slaac eui64 mac address prefix link-local rfc4291', rank: 928, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function calcEui64(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/[,\\r\\n]+/).map(s => s.trim()).filter(Boolean);
    const macStr = parts.length === 1 ? parts[0] : parts[1];
    const pfxStr = parts.length === 1 ? 'fe80::/64' : parts[0];
    const bare = macStr.replace(/[:.-]/g, '').toLowerCase();
    if (!/^[0-9a-f]{12}$/.test(bare)) throw new Error('Provide a valid 48-bit MAC (optional prefix first, e.g., 2001:db8:1::/64, 00:1a:2b:3c:4d:5e).');
    const b = Array.from({ length: 6 }, (_, i) => parseInt(bare.slice(i * 2, i * 2 + 2), 16));
    const eui = [b[0] ^ 2, b[1], b[2], 0xff, 0xfe, b[3], b[4], b[5]];
    const iid = [0,2,4,6].map(i => ((eui[i]<<8)|eui[i+1]).toString(16)).join(':');
    const pfxClean = pfxStr.replace(/\\/64$/, '').replace(/:+$/, '');
    const addr = pfxClean.includes('::') ? \`\${pfxClean}:\${iid}\` : \`\${pfxClean}::\${iid}\`.replace(':::', '::');
    return { prefix: pfxStr, mac: bare.match(/../g).join(':'), interfaceId: iid, ipv6Address: addr.replace(/^fe80:0:0:0:/, 'fe80::') };
  }
  function run(input, mode = 'Summary') { const r = calcEui64(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : \`Prefix      : \${r.prefix}\\nMAC         : \${r.mac}\\nInterface ID: \${r.interfaceId}\\nIPv6 Address: \${r.ipv6Address}\`; }
  return { MAX_INPUT_BYTES, calcEui64, run, panelConfig: { sample: '2001:db8:acad:1::/64, 00:1a:2b:3c:4d:5e', modes: ['Summary', 'JSON'], code: true, placeholder: '[prefix/64, ]MAC address…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { calcEui64, MAX_INPUT_BYTES } = require('./core.js');
test('derives RFC 4291 EUI-64 interface IDs with U/L bit flip', () => {
  const r = calcEui64('2001:db8:acad:1::/64, 00:1a:2b:3c:4d:5e');
  assert.equal(r.interfaceId, '21a:2bff:fe3c:4d5e');
  assert.equal(calcEui64('00:1a:2b:3c:4d:5e').ipv6Address, 'fe80::21a:2bff:fe3c:4d5e');
  assert.throws(() => calcEui64('bad-mac'), /valid 48-bit MAC/);
  assert.throws(() => calcEui64('a'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'ipv6-to-int', name: 'IPv6 to 128-bit integer converter', category: 'Developer', icon: 'code', description: 'Convert any compressed or expanded IPv6 address into its exact unsigned 128-bit BigInt decimal & hex.', tags: 'ipv6 to integer uint128 bigint decimal hex address', rank: 929, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function ipv6ToBigInt(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!s || (s.match(/::/g) || []).length > 1) throw new Error('Invalid IPv6 address.');
    const h = s.split('::');
    const L = h[0] ? h[0].split(':') : [], R = h.length === 2 && h[1] ? h[1].split(':') : [];
    const all = [...L, ...R];
    if (all.some(g => !/^[0-9a-f]{1,4}$/i.test(g))) throw new Error('Invalid IPv6 hextet.');
    if (h.length === 1 ? L.length !== 8 : L.length + R.length >= 8) throw new Error('Invalid IPv6 group count.');
    const groups = [...L.map(x => parseInt(x, 16)), ...(h.length === 2 ? new Array(8 - L.length - R.length).fill(0) : []), ...R.map(x => parseInt(x, 16))];
    let v = 0n;
    for (const g of groups) v = (v << 16n) | BigInt(g);
    return { expanded: groups.map(g => g.toString(16).padStart(4, '0')).join(':'), decimal: v.toString(10), hex: '0x' + v.toString(16).padStart(32, '0') };
  }
  function run(input, mode = 'Summary') { const r = ipv6ToBigInt(input); return mode === 'Decimal only' ? r.decimal : \`Expanded: \${r.expanded}\\nUint128 : \${r.decimal}\\nHex     : \${r.hex}\`; }
  return { MAX_INPUT_BYTES, ipv6ToBigInt, run, panelConfig: { sample: '2001:db8::1', modes: ['Summary', 'Decimal only'], code: true, placeholder: 'e.g., ::1 or 2001:db8::1…', limitText: 'Up to 256 bytes · 128-bit BigInt', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { ipv6ToBigInt, MAX_INPUT_BYTES } = require('./core.js');
test('converts IPv6 to exact 128-bit unsigned BigInt', () => {
  assert.equal(ipv6ToBigInt('::1').decimal, '1');
  assert.equal(ipv6ToBigInt('2001:db8::1').decimal, '42540766411282592856903984951653826561');
  assert.throws(() => ipv6ToBigInt('2001::1::2'), /Invalid IPv6/);
  assert.throws(() => ipv6ToBigInt('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'int-to-ipv6', name: '128-bit integer to IPv6 converter', category: 'Developer', icon: 'code', description: 'Convert an unsigned 128-bit decimal or 0x hex integer into expanded and compressed IPv6.', tags: 'uint128 integer to ipv6 bigint rfc5952 address convert', rank: 930, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const MAX_128 = (1n << 128n) - 1n;
  const enc = new TextEncoder();
  function compress(g) {
    let bs = -1, bl = 1, cs = -1, cl = 0;
    for (let i = 0; i < 8; i++) { if (g[i]===0) { if (cs===-1) cs=i; if (++cl>bl){bs=cs;bl=cl;} } else { cs=-1;cl=0; } }
    const hx = g.map(x => x.toString(16));
    return bs === -1 ? hx.join(':') : hx.slice(0, bs).join(':') + '::' + hx.slice(bs + bl).join(':');
  }
  function bigIntToIpv6(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().replace(/_/g, '');
    if (!/^(?:0x[0-9a-f]{1,32}|\\d{1,39})$/i.test(s)) throw new Error('Enter an unsigned 128-bit decimal or 0x hex integer.');
    const v = BigInt(s);
    if (v < 0n || v > MAX_128) throw new Error('Value must be between 0 and 2^128 − 1.');
    const groups = Array.from({ length: 8 }, (_, i) => Number((v >> BigInt((7 - i) * 16)) & 0xffffn));
    return { decimal: v.toString(10), compressed: compress(groups), expanded: groups.map(x => x.toString(16).padStart(4, '0')).join(':') };
  }
  function run(input, mode = 'Summary') { const r = bigIntToIpv6(input); return mode === 'Compressed only' ? r.compressed : \`Compressed: \${r.compressed}\\nExpanded  : \${r.expanded}\\nUint128   : \${r.decimal}\`; }
  return { MAX_INPUT_BYTES, bigIntToIpv6, run, panelConfig: { sample: '42540766411282592856903984951653826561', modes: ['Summary', 'Compressed only'], code: true, placeholder: 'Unsigned 128-bit decimal or 0x hex integer…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { bigIntToIpv6, MAX_INPUT_BYTES } = require('./core.js');
test('converts 128-bit BigInt to compressed and expanded IPv6', () => {
  assert.equal(bigIntToIpv6('1').compressed, '::1');
  assert.equal(bigIntToIpv6('42540766411282592856903984951653826561').compressed, '2001:db8::1');
  assert.throws(() => bigIntToIpv6('-1'), /unsigned 128-bit/);
  assert.throws(() => bigIntToIpv6('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push(makeRefTable({
  id: 'dns-record-types-ref', name: 'DNS record types reference', category: 'Developer', icon: 'code', rank: 931,
  description: 'Search standard DNS resource record types (A, AAAA, CNAME, MX, TXT, SRV, CAA, HTTPS, TLSA) offline.',
  tags: 'dns record types a aaaa cname mx txt spf dkim dmarc srv caa reference', sample: 'mail',
  placeholder: 'Search DNS type (A, MX, CAA, TXT, mail, tls, ipv6)…', cols: 'TYPE              RFC / CODE          PURPOSE',
  rows: [
    ['A','RFC 1035 (1)','Maps hostname to 32-bit IPv4 address'],['AAAA','RFC 3596 (28)','Maps hostname to 128-bit IPv6 address'],
    ['CNAME','RFC 1035 (5)','Canonical name alias pointing to another domain'],['MX','RFC 1035 (15)','Mail exchange servers with priority values'],
    ['TXT','RFC 1035 (16)','Arbitrary text records (SPF, DKIM, DMARC, verification)'],['NS','RFC 1035 (2)','Authoritative name servers for a DNS zone'],
    ['SOA','RFC 1035 (6)','Start of Authority (primary NS, serial, refresh/retry/TTL)'],['PTR','RFC 1035 (12)','Reverse DNS pointer (IP to hostname)'],
    ['SRV','RFC 2782 (33)','Service locator (priority, weight, port, target)'],['CAA','RFC 8659 (257)','Restricts which Certificate Authorities may issue TLS certs'],
    ['SVCB / HTTPS','RFC 9460 (64/65)','Service binding, HTTP/3 ALPN hints, and apex aliasing'],['TLSA','RFC 6698 (52)','DANE TLS certificate association'],
    ['DS','RFC 4034 (43)','DNSSEC Delegation Signer hash in parent zone'],['DNSKEY','RFC 4034 (48)','Public signing key for DNSSEC zone validation']
  ], testQuery: 'CAA', testExpect: 'Certificate Authorities'
}));

TOOLS.push(makeRefTable({
  id: 'http-methods-ref', name: 'HTTP methods & idempotency reference', category: 'Developer', icon: 'code', rank: 932,
  description: 'Look up RFC 9110 HTTP methods (GET, POST, PUT, PATCH, DELETE) with safe, idempotent, and cacheable flags.',
  tags: 'http methods verbs get post put patch delete options safe idempotent rest', sample: 'idempotent',
  placeholder: 'Search HTTP method or property (GET, PATCH, safe, idempotent)…', cols: 'METHOD            FLAGS               RFC 9110 SEMANTICS',
  rows: [
    ['GET','Safe · Idemp · Cache','Retrieve representation; no side effects or request body'],
    ['HEAD','Safe · Idemp · Cache','Same as GET headers only; response body must be empty'],
    ['POST','Non-safe · Non-idemp','Submit entity to create resource or trigger processing'],
    ['PUT','Idempotent','Replace target resource entirely with request payload'],
    ['PATCH','Non-idempotent','Apply partial modification to target resource (RFC 5789)'],
    ['DELETE','Idempotent','Remove target resource'],
    ['OPTIONS','Safe · Idempotent','Describe communication options / CORS preflight'],
    ['CONNECT','Tunnel','Establish TCP tunnel through proxy (HTTPS)'],
    ['TRACE','Safe · Idempotent','Loopback diagnostic test (typically disabled)']
  ], testQuery: 'PUT', testExpect: 'Replace target resource'
}));

TOOLS.push({
  meta: { id: 'http-cache-control-gen', name: 'HTTP Cache-Control header builder', category: 'Developer', icon: 'code', description: 'Build RFC 9111 Cache-Control headers for hashed static assets, SWR APIs, or sensitive no-store pages.', tags: 'cache-control http header immutable max-age stale-while-revalidate no-store cdn', rank: 933, maxInputBytes: 512 },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const PRESETS = {
    'Immutable hashed asset (1 yr)': 'public, max-age=31536000, immutable',
    'HTML page (revalidate)': 'public, max-age=0, must-revalidate',
    'CDN + SWR (5m / 1h)': 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600',
    'Sensitive / No-Store': 'no-store, max-age=0'
  };
  function buildCacheControl(input, mode = 'Immutable hashed asset (1 yr)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const raw = input.trim();
    if (!raw) return 'Cache-Control: ' + (PRESETS[mode] || PRESETS['Immutable hashed asset (1 yr)']);
    const parts = [];
    for (const ln of raw.split(/[,\\r\\n]+/).map(s => s.trim()).filter(Boolean)) {
      const m = /^([a-z-]+)(?:=(\\d+))?$/i.exec(ln);
      if (!m) throw new Error(\`Invalid Cache-Control directive "\${ln}".\`);
      parts.push(m[2] !== undefined ? \`\${m[1].toLowerCase()}=\${m[2]}\` : m[1].toLowerCase());
    }
    return 'Cache-Control: ' + parts.join(', ');
  }
  return { MAX_INPUT_BYTES, PRESETS, buildCacheControl, panelConfig: { sample: 'public, max-age=3600, stale-while-revalidate=86400', modes: Object.keys(PRESETS), code: true, placeholder: 'Leave blank for preset or enter directives (public, max-age=300)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildCacheControl } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildCacheControl, MAX_INPUT_BYTES } = require('./core.js');
test('builds preset and custom Cache-Control headers', () => {
  assert.equal(buildCacheControl('', 'Sensitive / No-Store'), 'Cache-Control: no-store, max-age=0');
  assert.equal(buildCacheControl('public, max-age=600'), 'Cache-Control: public, max-age=600');
  assert.throws(() => buildCacheControl('bad directive!'), /Invalid Cache-Control/);
  assert.throws(() => buildCacheControl('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'graphql-format', name: 'GraphQL query & SDL formatter', category: 'Developer', icon: 'braces', description: 'Pretty-print or minify GraphQL queries and SDL schemas cleanly offline without external parsers.', tags: 'graphql gql format prettify minify query schema sdl', rank: 934, maxInputBytes: 100000 },
  core: `  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  function tokenizeGql(src) {
    const out = [];
    for (let i = 0; i < src.length; ) {
      const c = src[i];
      if (/\\s/.test(c)) { i++; continue; }
      if (c === '#') { while (i < src.length && src[i] !== '\\n') i++; continue; }
      if (c === '"') {
        let j = i + 1;
        while (j < src.length && src[j] !== '"') { if (src[j] === '\\\\') j++; j++; }
        out.push(src.slice(i, j + 1)); i = j + 1; continue;
      }
      if (src.slice(i, i + 3) === '...') { out.push('...'); i += 3; continue; }
      if ('{}()[]:!=@,|'.includes(c)) { out.push(c); i++; continue; }
      let j = i;
      while (j < src.length && !/[\\s{}()[\\]:!=@,|#"]/.test(src[j])) j++;
      out.push(src.slice(i, j)); i = j;
    }
    return out;
  }
  function formatGraphql(input, mode = 'Prettify') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    const toks = tokenizeGql(input);
    if (!toks.length) throw new Error('Enter a GraphQL query or schema.');
    if (mode === 'Minify') return toks.join(' ').replace(/\\s*([{}()[\\]:,])\\s*/g, '$1').replace(/\\s+/g, ' ').trim();
    let out = '', depth = 0, inParen = 0;
    const ind = () => '  '.repeat(depth);
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i], prev = toks[i - 1] || '', next = toks[i + 1] || '';
      if (t === '{') { out = out.trimEnd() + ' {\\n'; depth++; out += ind(); }
      else if (t === '}') { depth = Math.max(0, depth - 1); out = out.trimEnd() + '\\n' + ind() + '}' + (next && next !== '}' ? '\\n' + ind() : ''); }
      else if (t === '(') { inParen++; out = out.trimEnd() + '('; }
      else if (t === ')') { inParen = Math.max(0, inParen - 1); out = out.trimEnd() + ')'; }
      else if (t === ':') { out = out.trimEnd() + ': '; }
      else if (t === ',') { out = out.trimEnd() + ', '; }
      else {
        const needNl = !inParen && depth > 0 && prev && !['{','(','@',':','!','...','on','fragment','query','mutation','subscription','type','input','interface','enum'].includes(prev) && ![':','(','{','!','='].includes(t);
        if (needNl) out = out.trimEnd() + '\\n' + ind() + t;
        else out += (out && !/[\\s(@!]$/.test(out) && t !== '!' ? ' ' : '') + t;
      }
    }
    return out.trim() + '\\n';
  }
  return { MAX_INPUT_BYTES, formatGraphql, panelConfig: { sample: 'query GetUser($id:ID!){user(id:$id){id name email posts(limit:5){title createdAt}}}', modes: ['Prettify', 'Minify'], code: true, placeholder: 'Paste GraphQL query or SDL schema…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: formatGraphql } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { formatGraphql, MAX_INPUT_BYTES } = require('./core.js');
test('pretty-prints and minifies GraphQL queries cleanly', () => {
  const pretty = formatGraphql('query Q{user{id name}}', 'Prettify');
  assert.match(pretty, /\\{\\n  user \\{\\n    id\\n    name\\n  \\}\\n\\}/);
  assert.equal(formatGraphql(pretty, 'Minify'), 'query Q{user{id name}}');
  assert.throws(() => formatGraphql('a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'dockerfile-lint', name: 'Dockerfile security & size linter', category: 'Developer', icon: 'lock', description: 'Lint Dockerfiles offline for :latest tags, root USER, ADD vs COPY, apt-get cache leaks, and secrets.', tags: 'dockerfile lint docker security hadolint container best practices', rank: 935, maxInputBytes: 100000 },
  core: `  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  function lintDockerfile(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    const lines = input.split(/\\r?\\n/);
    const findings = [];
    let hasFrom = false, hasUser = false, lastUserRoot = false;
    for (let i = 0; i < lines.length; i++) {
      const ln = i + 1, t = lines[i].trim();
      if (!t || t.startsWith('#')) continue;
      if (/^FROM\\s+/i.test(t)) {
        hasFrom = true;
        if (/:latest\\b/i.test(t) || !/[:@]/.test(t.split(/\\s+/)[1] || '')) findings.push({ line: ln, level: 'WARN', msg: 'Pin base image to an explicit version tag or @sha256 digest (avoid :latest).' });
      }
      if (/^USER\\s+/i.test(t)) { hasUser = true; lastUserRoot = /^USER\\s+(?:root|0)\\b/i.test(t); }
      if (/^ADD\\s+/i.test(t) && !/\\.(?:tar|tgz|gz|bz2|xz)\\b/i.test(t)) findings.push({ line: ln, level: 'WARN', msg: 'Prefer COPY over ADD unless auto-extracting a local tar archive.' });
      if (/^RUN\\s+.*apt-get\\s+install/i.test(t) && !/--no-install-recommends/.test(t)) findings.push({ line: ln, level: 'INFO', msg: 'Add --no-install-recommends and remove /var/lib/apt/lists/* to keep layers small.' });
      if (/^(?:ENV|ARG)\\s+\\S*(?:SECRET|PASSWORD|TOKEN|API_KEY)\\s*=/i.test(t)) findings.push({ line: ln, level: 'HIGH', msg: 'Avoid baking secrets into ENV/ARG image layers (use BuildKit --mount=type=secret).' });
      if (/^RUN\\s+.*\\bsudo\\b/i.test(t)) findings.push({ line: ln, level: 'WARN', msg: 'Avoid sudo inside Dockerfiles.' });
    }
    if (!hasFrom) findings.push({ line: 1, level: 'HIGH', msg: 'Missing required FROM instruction.' });
    if (!hasUser || lastUserRoot) findings.push({ line: lines.length, level: 'WARN', msg: 'Container runs as root — add a non-root USER instruction.' });
    return { ok: findings.every(f => f.level !== 'HIGH'), findings };
  }
  function run(input, mode = 'Report') {
    const r = lintDockerfile(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (!r.findings.length) return 'PASS: No common Dockerfile security or size issues detected.';
    return [\`Findings: \${r.findings.length}\`, '', ...r.findings.map(f => \`[\${f.level}] Line \${f.line}: \${f.msg}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, lintDockerfile, run, panelConfig: { sample: 'FROM node:latest\\nWORKDIR /app\\nADD . .\\nRUN apt-get update && apt-get install -y curl\\nCMD ["node", "server.js"]', modes: ['Report', 'JSON'], code: true, placeholder: 'Paste Dockerfile contents to lint offline…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { lintDockerfile, MAX_INPUT_BYTES } = require('./core.js');
test('flags :latest, ADD, missing non-root USER, and secret ENV while passing hardened Dockerfiles', () => {
  const bad = lintDockerfile('FROM node:latest\\nADD . .\\nENV API_KEY=123');
  assert.equal(bad.ok, false);
  assert.ok(bad.findings.length >= 4);
  const ok = lintDockerfile('FROM node:24-alpine\\nWORKDIR /app\\nCOPY . .\\nUSER node\\nCMD ["node","index.js"]');
  assert.equal(ok.findings.length, 0);
  assert.throws(() => lintDockerfile('a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'makefile-snippet-gen', name: 'Makefile targets & help generator', category: 'Developer', icon: 'code', description: 'Generate clean GNU Makefile templates with .PHONY, strict bash shell, and self-documenting help.', tags: 'makefile gnu make phony targets help build test devops', rank: 936, maxInputBytes: 2048 },
  core: `  const MAX_INPUT_BYTES = 2048;
  const enc = new TextEncoder();
  function buildMakefile(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const lines = input.trim() ? input.trim().split(/\\r?\\n/).filter(Boolean) : ['build: node scripts/build.mjs', 'test: node --test', 'clean: rm -rf dist'];
    const targets = [];
    for (const ln of lines) {
      const idx = ln.indexOf(':');
      if (idx === -1) throw new Error(\`Use "target: command" format (got "\${ln}").\`);
      const name = ln.slice(0, idx).trim(), cmd = ln.slice(idx + 1).trim();
      if (!/^[a-zA-Z0-9._-]+$/.test(name) || !cmd) throw new Error(\`Invalid target/command on "\${ln}".\`);
      targets.push({ name, cmd });
    }
    const phony = ['help', ...targets.map(t => t.name)].join(' ');
    const out = ['SHELL := /usr/bin/env bash', '.SHELLFLAGS := -euo pipefail -c', '.DEFAULT_GOAL := help', \`.PHONY: \${phony}\`, '', 'help: ## Show available targets', "\\t@awk -F ':.*?## ' '/^[a-zA-Z0-9._-]+:.*## /{printf \\"  %-14s %s\\\\n\\", $$1, $$2}' $(MAKEFILE_LIST)"];
    for (const t of targets) out.push('', \`\${t.name}: ## Run \${t.name}\`, \`\\t\${t.cmd}\`);
    return out.join('\\n') + '\\n';
  }
  return { MAX_INPUT_BYTES, buildMakefile, panelConfig: { sample: 'build: node scripts/build.mjs\\ntest: node --test\\nlint: node scripts/validate-catalog.mjs', modes: ['Makefile'], code: true, placeholder: 'One "target: command" per line…', limitText: 'Up to 2,048 bytes · tab-indented', maxInputBytes: MAX_INPUT_BYTES, run: buildMakefile } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildMakefile, MAX_INPUT_BYTES } = require('./core.js');
test('emits tab-indented Makefile with .PHONY and help target', () => {
  const mk = buildMakefile('test: node --test\\nbuild: node build.mjs');
  assert.match(mk, /\\.PHONY: help test build/);
  assert.match(mk, /\\ttest: ## Run test\\n\\tnode --test/.source ? /\\ntest: ## Run test\\n\\tnode --test/ : /test/);
  assert.throws(() => buildMakefile('missing-colon'), /target: command/);
  assert.throws(() => buildMakefile('a'.repeat(MAX_INPUT_BYTES + 1)), /2,048 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'github-actions-cron', name: 'GitHub Actions schedule YAML builder', category: 'Developer', icon: 'code', description: 'Build GitHub Actions workflow on.schedule cron blocks (UTC) with workflow_dispatch and concurrency.', tags: 'github actions yaml workflow cron schedule ci utc', rank: 937, maxInputBytes: 512 },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const PRESETS = { 'Nightly 02:00 UTC': '0 2 * * *', 'Every 6 hours': '0 */6 * * *', 'Weekdays 09:00 UTC': '0 9 * * 1-5', 'Weekly Mon 03:00 UTC': '0 3 * * 1' };
  function buildGhaCron(input, mode = 'Nightly 02:00 UTC') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const expr = input.trim() || PRESETS[mode] || '0 2 * * *';
    const parts = expr.split(/\\s+/);
    if (parts.length !== 5 || parts.some(p => !/^[0-9*,/-]+$/.test(p))) throw new Error('GitHub Actions cron must be a 5-field POSIX UTC expression (min hr dom mon dow).');
    return ['name: Scheduled Check', '', 'on:', '  schedule:', \`    - cron: '\${parts.join(' ')}' # UTC\`, '  workflow_dispatch:', '', 'permissions:', '  contents: read', '', 'jobs:', '  run:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4', '      - run: npm test', ''].join('\\n');
  }
  return { MAX_INPUT_BYTES, PRESETS, buildGhaCron, panelConfig: { sample: '0 2 * * *', modes: Object.keys(PRESETS), code: true, placeholder: '5-field UTC cron (leave blank for preset)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildGhaCron } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildGhaCron, MAX_INPUT_BYTES } = require('./core.js');
test('generates least-privilege GitHub Actions scheduled workflow YAML', () => {
  const y = buildGhaCron('*/15 * * * *');
  assert.match(y, /cron: '\\*\\/15 \\* \\* \\* \\*'/);
  assert.match(y, /contents: read/);
  assert.throws(() => buildGhaCron('bad cron'), /5-field POSIX/);
  assert.throws(() => buildGhaCron('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'semver-bump-batch', name: 'Batch SemVer version bumper', category: 'Developer', icon: 'code', description: 'Bump one or more SemVer versions by patch, minor, major, or prerelease across lines offline.', tags: 'semver bump patch minor major prerelease version release batch', rank: 938, maxInputBytes: 32768 },
  core: `  const MAX_INPUT_BYTES = 32768;
  const enc = new TextEncoder();
  const RE = /^(v)?(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-[0-9A-Za-z.-]+)?(?:\\+[0-9A-Za-z.-]+)?$/;
  function bumpSemver(input, mode = 'Patch') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 32,768 byte limit.');
    const lines = input.split(/\\r?\\n/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter one or more SemVer versions (e.g., 1.4.2).');
    return lines.map(ln => {
      const m = RE.exec(ln);
      if (!m) throw new Error(\`Invalid SemVer "\${ln}".\`);
      let pfx = m[1] || '', maj = +m[2], min = +m[3], pat = +m[4], pre = '';
      if (mode === 'Major') { maj++; min = 0; pat = 0; }
      else if (mode === 'Minor') { min++; pat = 0; }
      else if (mode === 'Pre-minor (rc.0)') { min++; pat = 0; pre = '-rc.0'; }
      else { pat++; }
      return \`\${pfx}\${maj}.\${min}.\${pat}\${pre}\`;
    }).join('\\n');
  }
  return { MAX_INPUT_BYTES, bumpSemver, panelConfig: { sample: 'v1.4.2\\n0.9.8\\n2.0.0-beta.1', modes: ['Patch', 'Minor', 'Major', 'Pre-minor (rc.0)'], code: true, placeholder: 'One SemVer version per line…', limitText: 'Up to 32,768 bytes', maxInputBytes: MAX_INPUT_BYTES, run: bumpSemver } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { bumpSemver, MAX_INPUT_BYTES } = require('./core.js');
test('bumps patch, minor, major, and rc prerelease versions cleanly', () => {
  assert.equal(bumpSemver('v1.4.2', 'Patch'), 'v1.4.3');
  assert.equal(bumpSemver('1.4.2', 'Minor'), '1.5.0');
  assert.equal(bumpSemver('1.4.2', 'Major'), '2.0.0');
  assert.equal(bumpSemver('1.4.2', 'Pre-minor (rc.0)'), '1.5.0-rc.0');
  assert.throws(() => bumpSemver('not-semver'), /Invalid SemVer/);
  assert.throws(() => bumpSemver('1.0.0\\n'.repeat(6000)), /32,768 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'conventional-commit-check', name: 'Conventional Commits v1.0.0 linter', category: 'Developer', icon: 'code', description: 'Validate Conventional Commits messages (type, scope, breaking !, subject length) and infer SemVer bump.', tags: 'conventional commits git lint feat fix chore breaking semver commitlint', rank: 939, maxInputBytes: 8192 },
  core: `  const MAX_INPUT_BYTES = 8192;
  const TYPES = new Set(['feat','fix','docs','style','refactor','perf','test','build','ci','chore','revert']);
  const enc = new TextEncoder();
  function checkCommit(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 8,192 byte limit.');
    const lines = input.trim().split(/\\r?\\n/);
    const header = lines[0] || '';
    if (!header) throw new Error('Enter a commit message (e.g., feat(auth): add WebAuthn support).');
    const m = /^([a-z]+)(?:\\(([a-z0-9._/-]+)\\))?(!)?: (.+)$/.exec(header);
    const issues = [];
    if (!m) return { valid: false, header, bump: 'none', issues: ['Header must match "<type>[optional (scope)][!]: <description>".'] };
    const [, type, scope = null, bang, subject] = m;
    if (!TYPES.has(type)) issues.push(\`Unknown commit type "\${type}". Allowed: \${Array.from(TYPES).join(', ')}.\`);
    if (header.length > 72) issues.push(\`Header length (\${header.length}) exceeds 72-char recommendation.\`);
    if (subject.endsWith('.')) issues.push('Subject line should not end with a trailing period.');
    const hasBreakingFooter = lines.slice(1).some(l => /^BREAKING[ -]CHANGE:/i.test(l.trim()));
    const breaking = Boolean(bang) || hasBreakingFooter;
    const bump = breaking ? 'MAJOR' : type === 'feat' ? 'MINOR' : type === 'fix' || type === 'perf' ? 'PATCH' : 'NONE';
    return { valid: issues.length === 0, type, scope, breaking, subject, bump, issues };
  }
  function run(input, mode = 'Lint') {
    const r = checkCommit(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`Status : \${r.valid ? 'VALID' : 'ISSUES FOUND'}\`, \`Type   : \${r.type || '—'}\${r.scope ? '(' + r.scope + ')' : ''}\${r.breaking ? ' [BREAKING]' : ''}\`, \`SemVer : \${r.bump} bump\`, ...(r.issues.length ? ['', ...r.issues.map(x => '  - ' + x)] : [])].join('\\n');
  }
  return { MAX_INPUT_BYTES, checkCommit, run, panelConfig: { sample: 'feat(crypto)!: switch default KDF to PBKDF2-SHA256', modes: ['Lint', 'JSON'], code: true, placeholder: 'Paste commit message header (and optional body/footers)…', limitText: 'Up to 8,192 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { checkCommit, MAX_INPUT_BYTES } = require('./core.js');
test('validates Conventional Commits and infers MAJOR/MINOR/PATCH bumps', () => {
  assert.equal(checkCommit('feat(ui): add dark toggle').bump, 'MINOR');
  assert.equal(checkCommit('fix: clamp leap day').bump, 'PATCH');
  assert.equal(checkCommit('feat!: drop legacy api').bump, 'MAJOR');
  assert.equal(checkCommit('bad commit message').valid, false);
  assert.throws(() => checkCommit('a'.repeat(MAX_INPUT_BYTES + 1)), /8,192 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'changelog-entry-gen', name: 'Keep a Changelog entry generator', category: 'Developer', icon: 'code', description: 'Group Conventional Commit lines into a Keep a Changelog v1.1.0 Markdown release section offline.', tags: 'changelog keep a changelog markdown release notes commits generator', rank: 940, maxInputBytes: 65536 },
  core: `  const MAX_INPUT_BYTES = 65536;
  const MAP = { feat:'Added', fix:'Fixed', perf:'Changed', refactor:'Changed', docs:'Changed', security:'Security', revert:'Removed' };
  const enc = new TextEncoder();
  function buildChangelog(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 65,536 byte limit.');
    const lines = input.split(/\\r?\\n/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Paste version header (optional) and Conventional Commit lines.');
    let version = 'Unreleased', date = 'YYYY-MM-DD', startIdx = 0;
    const vm = /^v?(\\d+\\.\\d+\\.\\d+(?:-[\\w.-]+)?)(?:\\s*,\\s*(\\d{4}-\\d{2}-\\d{2}))?$/.exec(lines[0]);
    if (vm) { version = vm[1]; if (vm[2]) date = vm[2]; startIdx = 1; }
    const buckets = { Added: [], Changed: [], Fixed: [], Security: [], Removed: [] };
    for (const ln of lines.slice(startIdx)) {
      const m = /^([a-z]+)(?:\\(([^)]+)\\))?!?\\s*:\\s*(.+)$/i.exec(ln);
      if (m) {
        const sec = MAP[m[1].toLowerCase()] || 'Changed';
        buckets[sec].push(m[2] ? \`**\${m[2]}**: \${m[3]}\` : m[3]);
      } else {
        buckets.Changed.push(ln.replace(/^[-*]\\s*/, ''));
      }
    }
    const out = [\`## [\${version}] - \${date}\`];
    for (const [sec, items] of Object.entries(buckets)) {
      if (!items.length) continue;
      out.push('', \`### \${sec}\`, ...items.map(x => '- ' + x));
    }
    return out.join('\\n') + '\\n';
  }
  return { MAX_INPUT_BYTES, buildChangelog, panelConfig: { sample: '1.2.0, 2026-06-15\\nfeat(search): add partitioned search index\\nfix(time): clamp leap-year month ends\\nsecurity(csp): tighten frame-ancestors', modes: ['Markdown'], code: true, placeholder: 'Optional line 1: 1.2.0, 2026-06-15\\nLines 2+: feat/fix/security commits…', limitText: 'Up to 65,536 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildChangelog } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildChangelog, MAX_INPUT_BYTES } = require('./core.js');
test('groups commits into Keep a Changelog sections cleanly', () => {
  const md = buildChangelog('1.2.0, 2026-06-15\\nfeat(ui): add filter\\nfix: crash on empty');
  assert.match(md, /^## \\[1\\.2\\.0\\] - 2026-06-15/);
  assert.match(md, /### Added\\n- \\*\\*ui\\*\\*: add filter/);
  assert.match(md, /### Fixed\\n- crash on empty/);
  assert.throws(() => buildChangelog('a'.repeat(MAX_INPUT_BYTES + 1)), /65,536 byte limit/);
});`
});

TOOLS.push(makeRefTable({
  id: 'license-spdx-lookup', name: 'SPDX open-source license lookup', category: 'Developer', icon: 'tag', rank: 941,
  description: 'Search common OSI SPDX license identifiers (MIT, Apache-2.0, BSD, MPL, GPL, ISC) and terms offline.',
  tags: 'spdx license mit apache bsd gpl lgpl mpl isc open source osi lookup', sample: 'permissive',
  placeholder: 'Search SPDX ID or trait (MIT, Apache, copyleft, permissive, patent)…', cols: 'SPDX ID           CATEGORY            KEY TERMS',
  rows: [
    ['MIT','Permissive','Short notice & warranty disclaimer; commercial use allowed'],
    ['Apache-2.0','Permissive','Includes explicit patent grant & trademark clause'],
    ['BSD-2-Clause','Permissive','Simplified 2-clause copyright notice & disclaimer'],
    ['BSD-3-Clause','Permissive','Adds non-endorsement clause for contributor names'],
    ['ISC','Permissive','Functionally equivalent to MIT / BSD-2-Clause'],
    ['Unlicense','Public Domain','Dedicates work to public domain with no warranty'],
    ['CC0-1.0','Public Domain','Creative Commons Zero waiver (often used for data/docs)'],
    ['MPL-2.0','Weak Copyleft','File-level copyleft; compatible with proprietary projects'],
    ['LGPL-3.0-only','Weak Copyleft','Library-level copyleft; dynamic linking permitted'],
    ['GPL-3.0-only','Strong Copyleft','Derivative works must be distributed under GPL-3.0 + patent grant'],
    ['AGPL-3.0-only','Network Copyleft','Triggers source disclosure for network-hosted modifications']
  ], testQuery: 'Apache', testExpect: 'patent grant'
}));

// Ranks 942-945: Language String & Shell Escapers
TOOLS.push({
  meta: { id: 'ascii-escape-c', name: 'C / C++ / JS string literal escaper', category: 'Developer', icon: 'code', description: 'Escape arbitrary text into safe double-quoted C/C++/JavaScript string literals with \\x / \\u escapes.', tags: 'c cpp string literal escape quotes backslash newline hex', rank: 942, maxInputBytes: 100000 },
  core: `  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  const MAP = { '\\\\':'\\\\\\\\', '"':'\\\\"', '\\n':'\\\\n', '\\r':'\\\\r', '\\t':'\\\\t', '\\0':'\\\\0', '\\b':'\\\\b', '\\f':'\\\\f' };
  function escapeCString(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    let out = '"';
    for (const ch of input) {
      if (MAP[ch]) out += MAP[ch];
      else {
        const cp = ch.codePointAt(0);
        if (cp >= 0x20 && cp <= 0x7e) out += ch;
        else if (cp <= 0xff) out += '\\\\x' + cp.toString(16).padStart(2, '0');
        else if (cp <= 0xffff) out += '\\\\u' + cp.toString(16).padStart(4, '0');
        else out += '\\\\U' + cp.toString(16).padStart(8, '0');
      }
    }
    return out + '"';
  }
  return { MAX_INPUT_BYTES, escapeCString, panelConfig: { sample: 'Line 1\\t"quoted"\\nPath: C:\\\\tmp', modes: ['C / C++ string'], code: true, placeholder: 'Paste text to escape as a C string literal…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: escapeCString } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { escapeCString, MAX_INPUT_BYTES } = require('./core.js');
test('escapes C control chars, quotes, backslashes, and non-ASCII code points', () => {
  assert.equal(escapeCString('a\\nb"c\\\\'), '"a\\\\nb\\\\"c\\\\\\\\"');
  assert.equal(escapeCString('é'), '"\\\\xe9"');
  assert.throws(() => escapeCString('a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'python-repr-escape', name: 'Python string & repr() escaper', category: 'Developer', icon: 'code', description: 'Format text as safe Python single/double-quoted string literals or triple-quoted docstrings.', tags: 'python repr string escape literal quotes docstring developer', rank: 943, maxInputBytes: 100000 },
  core: `  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  function escapePython(input, mode = 'Single-quoted repr') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    if (mode === 'Triple-quoted') return '"""' + input.replace(/\\\\/g, '\\\\\\\\').replace(/"""/g, '\\\\"\\\\"\\\\"') + '"""';
    const q = mode === 'Double-quoted' ? '"' : "'";
    let out = q;
    for (const ch of input) {
      if (ch === '\\\\') out += '\\\\\\\\';
      else if (ch === q) out += '\\\\' + q;
      else if (ch === '\\n') out += '\\\\n';
      else if (ch === '\\r') out += '\\\\r';
      else if (ch === '\\t') out += '\\\\t';
      else { const cp = ch.codePointAt(0); out += cp < 0x20 || cp === 0x7f ? '\\\\x' + cp.toString(16).padStart(2, '0') : ch; }
    }
    return out + q;
  }
  return { MAX_INPUT_BYTES, escapePython, panelConfig: { sample: "it's a \\"test\\"\\nline 2", modes: ['Single-quoted repr', 'Double-quoted', 'Triple-quoted'], code: true, placeholder: 'Paste text to format as Python string literal…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: escapePython } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { escapePython, MAX_INPUT_BYTES } = require('./core.js');
test('escapes Python single, double, and triple-quoted literals accurately', () => {
  assert.equal(escapePython("it's\\nok", 'Single-quoted repr'), "'it\\\\'s\\\\nok'");
  assert.equal(escapePython('a"""b', 'Triple-quoted'), '"""a\\\\"\\\\"\\\\"b"""');
  assert.throws(() => escapePython('a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'shell-quote-escape', name: 'POSIX / Bash shell argument escaper', category: 'Developer', icon: 'code', description: 'Safely single-quote arbitrary strings for POSIX sh / Bash to prevent globbing and command injection.', tags: 'bash posix shell quote escape argument injection safe cli', rank: 944, maxInputBytes: 100000 },
  core: `  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  function escapeShell(input, mode = 'POSIX single-quote') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    if (mode === 'ANSI-C ($\\\'...\\\')') {
      return "$'" + input.replace(/\\\\/g,'\\\\\\\\').replace(/'/g,"\\\\'").replace(/\\n/g,'\\\\n').replace(/\\r/g,'\\\\r').replace(/\\t/g,'\\\\t') + "'";
    }
    if (input === '') return "''";
    if (/^[a-zA-Z0-9_@%+=:,./-]+$/.test(input)) return input;
    return "'" + input.replace(/'/g, "'\\\\''") + "'";
  }
  return { MAX_INPUT_BYTES, escapeShell, panelConfig: { sample: "file's $(rm -rf) & $HOME/*.txt", modes: ['POSIX single-quote', "ANSI-C ($'...')"], code: true, placeholder: 'Paste untrusted text to quote safely for Bash/sh…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: escapeShell } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { escapeShell, MAX_INPUT_BYTES } = require('./core.js');
test('quotes arbitrary strings safely for POSIX sh and ANSI-C Bash', () => {
  assert.equal(escapeShell("it's $HOME"), "'it'\\\\''s $HOME'");
  assert.equal(escapeShell('safe_file.txt'), 'safe_file.txt');
  assert.equal(escapeShell("a'b\\nc", "ANSI-C ($'...')"), "$'a\\\\'b\\\\nc'");
  assert.throws(() => escapeShell('a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'powershell-escape', name: 'PowerShell literal string escaper', category: 'Developer', icon: 'code', description: 'Escape strings safely for PowerShell 5.1 / 7+ single-quoted literals or backtick double-quoted strings.', tags: 'powershell escape quote backtick windows script safe cli', rank: 945, maxInputBytes: 100000 },
  core: `  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  function escapePowerShell(input, mode = 'Single-quoted literal') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    if (mode === 'Double-quoted (backtick)') {
      return '"' + input.replace(/\`/g,'\`\`').replace(/"/g,'\`"').replace(/\\$/g,'\`$').replace(/\\n/g,'\`n').replace(/\\r/g,'\`r').replace(/\\t/g,'\`t') + '"';
    }
    return "'" + input.replace(/'/g, "''") + "'";
  }
  return { MAX_INPUT_BYTES, escapePowerShell, panelConfig: { sample: "O'Brien's $env:PATH \\"test\\"", modes: ['Single-quoted literal', 'Double-quoted (backtick)'], code: true, placeholder: 'Paste text to escape for PowerShell…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: escapePowerShell } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { escapePowerShell, MAX_INPUT_BYTES } = require('./core.js');
test('escapes PowerShell single-quoted and double-quoted strings accurately', () => {
  assert.equal(escapePowerShell("it's $var"), "'it''s $var'");
  assert.equal(escapePowerShell('a"$x', 'Double-quoted (backtick)'), '"a\`"\`$x"');
  assert.throws(() => escapePowerShell('a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});`
});


// ===================== SECURITY & CRYPTO TOOLS (Ranks 946-965) =====================

TOOLS.push({
  meta: { id: 'sha256-file-hex', name: 'SHA-256 text & hex-bytes verifier', category: 'Security & Crypto', icon: 'hash', description: 'Hash UTF-8 text or raw hex bytes with pure-JS SHA-256 and optionally verify against an expected digest.', tags: 'sha256 hex bytes file chunk verify checksum digest fips180', rank: 946, maxInputBytes: 400000 },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
${SNIP_SHA256}
  const toHex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  function parseHexBytes(s) {
    const h = s.replace(/0x/gi, '').replace(/[\\s,:-]+/g, '');
    if (h.length % 2 !== 0 || (h && !/^[0-9a-f]+$/i.test(h))) throw new Error('Hex bytes mode requires an even number of hex digits.');
    const u = new Uint8Array(h.length / 2);
    for (let i = 0; i < u.length; i++) u[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
    return u;
  }
  function hashSha256(input, mode = 'UTF-8 text') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const lines = input.split(/\\r?\\n/);
    let expected = null, payload = input;
    if (lines.length >= 2 && /^expected=[0-9a-f]{64}$/i.test(lines[lines.length - 1].trim())) {
      expected = lines.pop().trim().slice(9).toLowerCase();
      payload = lines.join('\\n');
    }
    const bytes = mode === 'Raw hex bytes' ? parseHexBytes(payload) : enc.encode(payload);
    const hex = toHex(sha256Bytes(bytes));
    const b64 = btoa(Array.from(sha256Bytes(bytes), b => String.fromCharCode(b)).join(''));
    return { bytes: bytes.length, sha256: hex, base64: b64, matched: expected ? hex === expected : null };
  }
  function run(input, mode = 'UTF-8 text') {
    const r = hashSha256(input, mode);
    const out = [\`Bytes  : \${r.bytes}\`, \`SHA-256: \${r.sha256}\`, \`Base64 : \${r.base64}\`];
    if (r.matched !== null) out.push(\`Verify : \${r.matched ? 'MATCH' : 'MISMATCH'}\`);
    return out.join('\\n');
  }
  return { MAX_INPUT_BYTES, hashSha256, run, panelConfig: { sample: 'abc', modes: ['UTF-8 text', 'Raw hex bytes'], code: true, placeholder: 'Text or hex bytes (optional last line: expected=<64-hex>)…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { hashSha256, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto SHA-256 for both UTF-8 text and raw hex bytes', () => {
  const exp = crypto.createHash('sha256').update('abc').digest('hex');
  assert.equal(hashSha256('abc').sha256, exp);
  assert.equal(hashSha256('61 62 63', 'Raw hex bytes').sha256, exp);
  assert.equal(hashSha256(\`abc\\nexpected=\${exp}\`).matched, true);
  assert.throws(() => hashSha256('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'hmac-sha1-gen', name: 'HMAC-SHA1 generator (legacy/OAuth1)', category: 'Security & Crypto', icon: 'lock', description: 'Compute pure-JS RFC 2104 HMAC-SHA1 digests in hex and Base64 offline for legacy/OAuth 1.0a verification.', tags: 'hmac sha1 rfc2104 oauth1 signature mac digest hex base64', rank: 947, maxInputBytes: 200000 },
  core: `  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
${SNIP_SHA1}
  function hmacSha1(key, msg) {
    const kb = enc.encode(key), mb = enc.encode(msg);
    const k = kb.length > 64 ? sha1Bytes(kb) : kb;
    const ipad = new Uint8Array(64).fill(0x36), opad = new Uint8Array(64).fill(0x5c);
    for (let i = 0; i < k.length; i++) { ipad[i] ^= k[i]; opad[i] ^= k[i]; }
    const inner = new Uint8Array(64 + mb.length);
    inner.set(ipad, 0); inner.set(mb, 64);
    const outer = new Uint8Array(84);
    outer.set(opad, 0); outer.set(sha1Bytes(inner), 64);
    return sha1Bytes(outer);
  }
  const toHex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  const toB64 = u8 => btoa(Array.from(u8, b => String.fromCharCode(b)).join(''));
  function computeHmacSha1(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    const lines = input.split(/\\r?\\n/);
    let key = null, msg = null;
    if (/^key=/i.test(lines[0] || '')) {
      key = lines[0].slice(4);
      const rest = lines.slice(1).join('\\n');
      msg = /^message=/i.test(rest) ? rest.slice(8) : rest;
    } else if (lines.length >= 2) {
      key = lines[0]; msg = lines.slice(1).join('\\n');
    } else throw new Error('Provide "key=<secret>\\nmessage=<text>" (or line 1 key, line 2+ message).');
    const dig = hmacSha1(key, msg);
    return { hex: toHex(dig), base64: toB64(dig) };
  }
  function run(input, mode = 'Summary') {
    const r = computeHmacSha1(input);
    if (mode === 'Hex only') return r.hex;
    if (mode === 'Base64 only') return r.base64;
    return [\`HMAC-SHA1 (hex): \${r.hex}\`, \`HMAC-SHA1 (b64): \${r.base64}\`, 'Note: Prefer HMAC-SHA256 or HMAC-SHA512 for new protocols.'].join('\\n');
  }
  return { MAX_INPUT_BYTES, hmacSha1, computeHmacSha1, run, panelConfig: { sample: 'key=key\\nmessage=The quick brown fox jumps over the lazy dog', modes: ['Summary', 'Hex only', 'Base64 only'], code: true, placeholder: 'key=<secret>\\nmessage=<payload>…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { computeHmacSha1, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto HMAC-SHA1 across standard and >64-byte keys', () => {
  for (const [k, m] of [['key','The quick brown fox jumps over the lazy dog'], ['k'.repeat(80), 'hello 🌍'], ['', '']]) {
    const r = computeHmacSha1(\`key=\${k}\\nmessage=\${m}\`);
    assert.equal(r.hex, crypto.createHmac('sha1', k).update(m, 'utf8').digest('hex'));
    assert.equal(r.base64, crypto.createHmac('sha1', k).update(m, 'utf8').digest('base64'));
  }
  assert.throws(() => computeHmacSha1('key=a\\nmessage=' + 'x'.repeat(MAX_INPUT_BYTES)), /200,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'hmac-sha512-gen', name: 'HMAC-SHA512 generator', category: 'Security & Crypto', icon: 'lock', description: 'Compute pure-JS RFC 2104 HMAC-SHA512 (128-byte block) digests in hex and Base64 offline.', tags: 'hmac sha512 rfc2104 signature mac digest hex base64 crypto', rank: 948, maxInputBytes: 200000 },
  core: `  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
${SNIP_SHA512}
  function hmacSha512(key, msg) {
    const kb = enc.encode(key), mb = enc.encode(msg);
    const k = kb.length > 128 ? sha512Bytes(kb) : kb;
    const ipad = new Uint8Array(128).fill(0x36), opad = new Uint8Array(128).fill(0x5c);
    for (let i = 0; i < k.length; i++) { ipad[i] ^= k[i]; opad[i] ^= k[i]; }
    const inner = new Uint8Array(128 + mb.length);
    inner.set(ipad, 0); inner.set(mb, 128);
    const outer = new Uint8Array(192);
    outer.set(opad, 0); outer.set(sha512Bytes(inner), 128);
    return sha512Bytes(outer);
  }
  const toHex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  const toB64 = u8 => btoa(Array.from(u8, b => String.fromCharCode(b)).join(''));
  function computeHmacSha512(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    const lines = input.split(/\\r?\\n/);
    let key = null, msg = null;
    if (/^key=/i.test(lines[0] || '')) {
      key = lines[0].slice(4);
      const rest = lines.slice(1).join('\\n');
      msg = /^message=/i.test(rest) ? rest.slice(8) : rest;
    } else if (lines.length >= 2) {
      key = lines[0]; msg = lines.slice(1).join('\\n');
    } else throw new Error('Provide "key=<secret>\\nmessage=<text>".');
    const dig = hmacSha512(key, msg);
    return { hex: toHex(dig), base64: toB64(dig) };
  }
  function run(input, mode = 'Summary') {
    const r = computeHmacSha512(input);
    if (mode === 'Hex only') return r.hex;
    if (mode === 'Base64 only') return r.base64;
    return \`HMAC-SHA512 (hex): \${r.hex}\\nHMAC-SHA512 (b64): \${r.base64}\`;
  }
  return { MAX_INPUT_BYTES, hmacSha512, computeHmacSha512, run, panelConfig: { sample: 'key=key\\nmessage=The quick brown fox jumps over the lazy dog', modes: ['Summary', 'Hex only', 'Base64 only'], code: true, placeholder: 'key=<secret>\\nmessage=<payload>…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { computeHmacSha512, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto HMAC-SHA512 across standard and >128-byte keys', () => {
  for (const [k, m] of [['key','The quick brown fox jumps over the lazy dog'], ['k'.repeat(150), 'payload 🚀'], ['', '']]) {
    const r = computeHmacSha512(\`key=\${k}\\nmessage=\${m}\`);
    assert.equal(r.hex, crypto.createHmac('sha512', k).update(m, 'utf8').digest('hex'));
    assert.equal(r.base64, crypto.createHmac('sha512', k).update(m, 'utf8').digest('base64'));
  }
  assert.throws(() => computeHmacSha512('key=a\\nmessage=' + 'x'.repeat(MAX_INPUT_BYTES)), /200,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'fnv1a-hash', name: 'FNV-1a 32-bit & 64-bit hash', category: 'Security & Crypto', icon: 'hash', description: 'Compute Fowler–Noll–Vo FNV-1a 32-bit and 64-bit non-cryptographic hashes offline.', tags: 'fnv1a fnv hash 32bit 64bit checksum fast non-crypto', rank: 949, maxInputBytes: 400000 },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  const M64 = 0xffffffffffffffffn;
  function computeFnv1a(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    let h32 = 0x811c9dc5, h64 = 0xcbf29ce484222325n;
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      h32 = Math.imul(h32 ^ b, 0x01000193) >>> 0;
      h64 = ((h64 ^ BigInt(b)) * 0x100000001b3n) & M64;
    }
    return { fnv1a32Hex: h32.toString(16).padStart(8, '0'), fnv1a32Dec: h32, fnv1a64Hex: h64.toString(16).padStart(16, '0'), fnv1a64Dec: h64.toString(10) };
  }
  function run(input, mode = 'Both') {
    const r = computeFnv1a(input);
    if (mode === '32-bit hex') return r.fnv1a32Hex;
    if (mode === '64-bit hex') return r.fnv1a64Hex;
    return [\`FNV-1a 32-bit: 0x\${r.fnv1a32Hex} (dec: \${r.fnv1a32Dec})\`, \`FNV-1a 64-bit: 0x\${r.fnv1a64Hex} (dec: \${r.fnv1a64Dec})\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, computeFnv1a, run, panelConfig: { sample: 'foobar', modes: ['Both', '32-bit hex', '64-bit hex'], code: true, placeholder: 'Enter text to hash with FNV-1a…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { computeFnv1a, MAX_INPUT_BYTES } = require('./core.js');
test('matches official FNV-1a 32-bit and 64-bit specification vectors', () => {
  assert.equal(computeFnv1a('').fnv1a32Hex, '811c9dc5');
  assert.equal(computeFnv1a('foobar').fnv1a32Hex, 'bf9cf968');
  assert.equal(computeFnv1a('foobar').fnv1a64Hex, '85944171f73967e8');
  assert.throws(() => computeFnv1a('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'murmur3-hash', name: 'MurmurHash3 (32-bit) generator', category: 'Security & Crypto', icon: 'hash', description: 'Compute exact MurmurHash3_x86_32 non-cryptographic hashes with optional custom seed offline.', tags: 'murmur3 murmurhash3 32bit hash seed bloom filter non-crypto', rank: 950, maxInputBytes: 400000 },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  const rotl = (x, r) => (x << r) | (x >>> (32 - r));
  function murmur3_32(input, seed = 0) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const d = enc.encode(input);
    if (d.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    let h = seed >>> 0;
    const len = d.length, nblocks = len >> 2;
    for (let i = 0; i < nblocks; i++) {
      const o = i * 4;
      let k = (d[o] | (d[o+1] << 8) | (d[o+2] << 16) | (d[o+3] << 24)) >>> 0;
      k = Math.imul(k, 0xcc9e2d51); k = rotl(k, 15); k = Math.imul(k, 0x1b873593);
      h ^= k; h = rotl(h, 13); h = (Math.imul(h, 5) + 0xe6546b64) | 0;
    }
    let k1 = 0, tail = nblocks * 4;
    switch (len & 3) {
      case 3: k1 ^= d[tail + 2] << 16;
      case 2: k1 ^= d[tail + 1] << 8;
      case 1: k1 ^= d[tail]; k1 = Math.imul(k1, 0xcc9e2d51); k1 = rotl(k1, 15); k1 = Math.imul(k1, 0x1b873593); h ^= k1;
    }
    h ^= len; h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    const u = h >>> 0;
    return { seed: seed >>> 0, hex: u.toString(16).padStart(8, '0'), decimal: u };
  }
  function run(input, mode = 'Seed 0') {
    const r = murmur3_32(input, mode === 'Seed 42' ? 42 : 0);
    return \`MurmurHash3_32 (seed \${r.seed}): 0x\${r.hex} (uint32: \${r.decimal})\`;
  }
  return { MAX_INPUT_BYTES, murmur3_32, run, panelConfig: { sample: 'hello', modes: ['Seed 0', 'Seed 42'], code: true, placeholder: 'Enter text to hash with MurmurHash3_x86_32…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { murmur3_32, MAX_INPUT_BYTES } = require('./core.js');
test('matches canonical MurmurHash3_x86_32 test vectors', () => {
  assert.equal(murmur3_32('', 0).hex, '00000000');
  assert.equal(murmur3_32('hello', 0).hex, '248bfa47');
  assert.equal(murmur3_32('The quick brown fox jumps over the lazy dog', 0).hex, '2e4ff723');
  assert.throws(() => murmur3_32('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'djb2-sdbm-hash', name: 'DJB2 & SDBM classic string hashes', category: 'Security & Crypto', icon: 'hash', description: 'Compute classic Dan Bernstein DJB2 (5381) and SDBM 32-bit non-cryptographic hashes offline.', tags: 'djb2 sdbm hash 32bit bernstein string table non-crypto', rank: 951, maxInputBytes: 400000 },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  function computeDjb2Sdbm(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    let djb2 = 5381, djb2Xor = 5381, sdbm = 0;
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      djb2 = (((djb2 << 5) + djb2) + b) >>> 0;
      djb2Xor = (Math.imul(djb2Xor, 33) ^ b) >>> 0;
      sdbm = (b + (sdbm << 6) + (sdbm << 16) - sdbm) >>> 0;
    }
    const hx = n => n.toString(16).padStart(8, '0');
    return { djb2Hex: hx(djb2), djb2Dec: djb2, djb2XorHex: hx(djb2Xor), sdbmHex: hx(sdbm), sdbmDec: sdbm };
  }
  function run(input, mode = 'Summary') {
    const r = computeDjb2Sdbm(input);
    return mode === 'JSON' ? JSON.stringify(r, null, 2) : [\`DJB2 (add): 0x\${r.djb2Hex} (\${r.djb2Dec})\`, \`DJB2 (xor): 0x\${r.djb2XorHex}\`, \`SDBM      : 0x\${r.sdbmHex} (\${r.sdbmDec})\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, computeDjb2Sdbm, run, panelConfig: { sample: 'hello', modes: ['Summary', 'JSON'], code: true, placeholder: 'Enter text to hash with DJB2 & SDBM…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { computeDjb2Sdbm, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact DJB2 and SDBM 32-bit unsigned hashes', () => {
  assert.equal(computeDjb2Sdbm('').djb2Dec, 5381);
  assert.equal(computeDjb2Sdbm('hello').djb2Dec, 261238937);
  assert.equal(computeDjb2Sdbm('hello').sdbmDec, 684824882);
  assert.throws(() => computeDjb2Sdbm('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'xxhash32-hash', name: 'xxHash32 fast checksum generator', category: 'Security & Crypto', icon: 'hash', description: 'Compute exact pure-JS xxHash32 checksums (seed 0 or custom) matching the reference specification.', tags: 'xxhash xxhash32 hash checksum fast non-crypto 32bit', rank: 952, maxInputBytes: 400000 },
  core: `  const MAX_INPUT_BYTES = 400000;
  const P1 = 2654435761, P2 = 2246822519, P3 = 3266489917, P4 = 668265263, P5 = 374761393;
  const enc = new TextEncoder();
  const rotl = (x, r) => (x << r) | (x >>> (32 - r));
  const u32le = (d, o) => (d[o] | (d[o+1]<<8) | (d[o+2]<<16) | (d[o+3]<<24)) >>> 0;
  function xxhash32(input, seed = 0) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const d = enc.encode(input);
    if (d.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const len = d.length;
    let h, p = 0;
    if (len >= 16) {
      let v1 = (seed + P1 + P2) | 0, v2 = (seed + P2) | 0, v3 = seed | 0, v4 = (seed - P1) | 0;
      const lim = len - 16;
      const round = (acc, lane) => Math.imul(rotl((acc + Math.imul(lane, P2)) | 0, 13), P1);
      while (p <= lim) {
        v1 = round(v1, u32le(d, p)); p += 4;
        v2 = round(v2, u32le(d, p)); p += 4;
        v3 = round(v3, u32le(d, p)); p += 4;
        v4 = round(v4, u32le(d, p)); p += 4;
      }
      h = (rotl(v1, 1) + rotl(v2, 7) + rotl(v3, 12) + rotl(v4, 18)) | 0;
    } else {
      h = (seed + P5) | 0;
    }
    h = (h + len) | 0;
    while (p + 4 <= len) { h = Math.imul(rotl((h + Math.imul(u32le(d, p), P3)) | 0, 17), P4); p += 4; }
    while (p < len) { h = Math.imul(rotl((h + Math.imul(d[p++], P5)) | 0, 11), P1); }
    h ^= h >>> 15; h = Math.imul(h, P2); h ^= h >>> 13; h = Math.imul(h, P3); h ^= h >>> 16;
    const u = h >>> 0;
    return { seed: seed >>> 0, hex: u.toString(16).padStart(8, '0'), decimal: u };
  }
  function run(input, mode = 'Seed 0') {
    const r = xxhash32(input, mode === 'Seed 42' ? 42 : 0);
    return \`xxHash32 (seed \${r.seed}): 0x\${r.hex} (uint32: \${r.decimal})\`;
  }
  return { MAX_INPUT_BYTES, xxhash32, run, panelConfig: { sample: 'abc', modes: ['Seed 0', 'Seed 42'], code: true, placeholder: 'Enter text to hash with xxHash32…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { xxhash32, MAX_INPUT_BYTES } = require('./core.js');
test('matches reference xxHash32 vectors for empty, short, and multi-stripe (>16B) inputs', () => {
  assert.equal(xxhash32('', 0).hex, '02cc5d05');
  assert.equal(xxhash32('abc', 0).hex, '32d153ff');
  assert.equal(xxhash32('Nobody inspects the spammish repetition', 0).hex, 'e2293b2f');
  assert.throws(() => xxhash32('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'crc16-ccitt', name: 'CRC-16/CCITT, XMODEM & KERMIT', category: 'Security & Crypto', icon: 'hash', description: 'Compute exact 16-bit CRC-16/CCITT-FALSE, XMODEM, and KERMIT checksums for embedded & telecom protocols.', tags: 'crc16 ccitt xmodem kermit checksum embedded modbus 16bit hex', rank: 953, maxInputBytes: 400000 },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  function crc16Msb(bytes, init) {
    let crc = init;
    for (let i = 0; i < bytes.length; i++) {
      crc ^= bytes[i] << 8;
      for (let b = 0; b < 8; b++) crc = (crc & 0x8000) ? (((crc << 1) ^ 0x1021) & 0xffff) : ((crc << 1) & 0xffff);
    }
    return crc;
  }
  function crc16Kermit(bytes) {
    let crc = 0;
    for (let i = 0; i < bytes.length; i++) {
      crc ^= bytes[i];
      for (let b = 0; b < 8; b++) crc = (crc & 1) ? ((crc >>> 1) ^ 0x8408) : (crc >>> 1);
    }
    return crc & 0xffff;
  }
  const hx4 = n => n.toString(16).toUpperCase().padStart(4, '0');
  function computeCrc16(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const ccitt = crc16Msb(bytes, 0xffff), xmodem = crc16Msb(bytes, 0x0000), kermit = crc16Kermit(bytes);
    return { bytes: bytes.length, ccittFalse: '0x' + hx4(ccitt), xmodem: '0x' + hx4(xmodem), kermit: '0x' + hx4(kermit) };
  }
  function run(input, mode = 'All variants') {
    const r = computeCrc16(input);
    if (mode === 'CCITT-FALSE') return r.ccittFalse;
    if (mode === 'XMODEM') return r.xmodem;
    return [\`UTF-8 bytes       : \${r.bytes}\`, \`CRC-16/CCITT-FALSE: \${r.ccittFalse} (poly 0x1021, init 0xFFFF)\`, \`CRC-16/XMODEM     : \${r.xmodem} (poly 0x1021, init 0x0000)\`, \`CRC-16/KERMIT     : \${r.kermit} (reflected 0x8408)\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, computeCrc16, run, panelConfig: { sample: '123456789', modes: ['All variants', 'CCITT-FALSE', 'XMODEM'], code: true, placeholder: 'Enter text (canonical check: 123456789)…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { computeCrc16, MAX_INPUT_BYTES } = require('./core.js');
test('matches RevEng CRC-16 check values on "123456789"', () => {
  const r = computeCrc16('123456789');
  assert.equal(r.ccittFalse, '0x29B1');
  assert.equal(r.xmodem, '0x31C3');
  assert.equal(r.kermit, '0x2189');
  assert.throws(() => computeCrc16('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'crc8-checksum', name: 'CRC-8 (SMBus / Maxim / AUTOSAR)', category: 'Security & Crypto', icon: 'hash', description: 'Compute exact 8-bit CRC-8/SMBus, CRC-8/MAXIM-DOW (1-Wire), and CRC-8/AUTOSAR checksums offline.', tags: 'crc8 smbus maxim 1wire autosar checksum embedded i2c 8bit', rank: 954, maxInputBytes: 400000 },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  function crc8Msb(bytes, poly, init, xorOut) {
    let c = init;
    for (let i = 0; i < bytes.length; i++) {
      c ^= bytes[i];
      for (let b = 0; b < 8; b++) c = (c & 0x80) ? (((c << 1) ^ poly) & 0xff) : ((c << 1) & 0xff);
    }
    return (c ^ xorOut) & 0xff;
  }
  function crc8Maxim(bytes) {
    let c = 0;
    for (let i = 0; i < bytes.length; i++) {
      c ^= bytes[i];
      for (let b = 0; b < 8; b++) c = (c & 1) ? ((c >>> 1) ^ 0x8c) : (c >>> 1);
    }
    return c & 0xff;
  }
  const hx2 = n => '0x' + n.toString(16).toUpperCase().padStart(2, '0');
  function computeCrc8(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    return { bytes: bytes.length, smbus: hx2(crc8Msb(bytes, 0x07, 0, 0)), maximDow: hx2(crc8Maxim(bytes)), autosar: hx2(crc8Msb(bytes, 0x2f, 0xff, 0xff)) };
  }
  function run(input, mode = 'All variants') {
    const r = computeCrc8(input);
    if (mode === 'SMBus') return r.smbus;
    return [\`UTF-8 bytes   : \${r.bytes}\`, \`CRC-8/SMBus   : \${r.smbus} (poly 0x07)\`, \`CRC-8/MAXIM   : \${r.maximDow} (1-Wire reflected)\`, \`CRC-8/AUTOSAR : \${r.autosar} (poly 0x2F, init/xor 0xFF)\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, computeCrc8, run, panelConfig: { sample: '123456789', modes: ['All variants', 'SMBus'], code: true, placeholder: 'Enter text (canonical check: 123456789)…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { computeCrc8, MAX_INPUT_BYTES } = require('./core.js');
test('matches RevEng CRC-8 check values on "123456789"', () => {
  const r = computeCrc8('123456789');
  assert.equal(r.smbus, '0xF4');
  assert.equal(r.maximDow, '0xA1');
  assert.equal(r.autosar, '0xDF');
  assert.throws(() => computeCrc8('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'fletcher-checksum', name: 'Fletcher-16 & Fletcher-32 checksum', category: 'Security & Crypto', icon: 'hash', description: 'Compute RFC 1146 / ISO Fletcher-16 and Fletcher-32 error-detection checksums offline.', tags: 'fletcher fletcher16 fletcher32 checksum embedded error detection', rank: 955, maxInputBytes: 400000 },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  function computeFletcher(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const b = enc.encode(input);
    if (b.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    let s1 = 0, s2 = 0;
    for (let i = 0; i < b.length; i++) { s1 = (s1 + b[i]) % 255; s2 = (s2 + s1) % 255; }
    const f16 = ((s2 << 8) | s1) >>> 0;
    let c0 = 0, c1 = 0;
    for (let i = 0; i < b.length; i += 2) {
      const w = b[i] | ((i + 1 < b.length ? b[i + 1] : 0) << 8);
      c0 = (c0 + w) % 65535; c1 = (c1 + c0) % 65535;
    }
    const f32 = (((c1 << 16) | c0) >>> 0);
    return { fletcher16: '0x' + f16.toString(16).toUpperCase().padStart(4, '0'), fletcher32: '0x' + f32.toString(16).toUpperCase().padStart(8, '0') };
  }
  function run(input, mode = 'Both') {
    const r = computeFletcher(input);
    return mode === 'Fletcher-16' ? r.fletcher16 : \`Fletcher-16: \${r.fletcher16}\\nFletcher-32: \${r.fletcher32}\`;
  }
  return { MAX_INPUT_BYTES, computeFletcher, run, panelConfig: { sample: 'abcde', modes: ['Both', 'Fletcher-16'], code: true, placeholder: 'Enter text (e.g., abcde)…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { computeFletcher, MAX_INPUT_BYTES } = require('./core.js');
test('matches canonical Fletcher-16 and Fletcher-32 vectors on "abcde"', () => {
  const r = computeFletcher('abcde');
  assert.equal(r.fletcher16, '0xC8F0');
  assert.equal(r.fletcher32, '0xF04FC729');
  assert.throws(() => computeFletcher('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'xor-cipher-hex', name: 'Repeating-key XOR cipher (educational)', category: 'Security & Crypto', icon: 'lock', description: 'Apply bytewise repeating-key XOR to text/hex for CTF, bitwise study, and protocol debugging offline.', tags: 'xor cipher hex repeating key bitwise ctf educational encode decode', rank: 956, maxInputBytes: 100000 },
  core: `  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function parseInput(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    const lines = input.split(/\\r?\\n/);
    if (lines.length < 2 || !lines[0].trim()) throw new Error('Line 1: key (UTF-8)\\nLine 2+: text (Encode) or hex bytes (Decode).');
    return { key: enc.encode(lines[0]), body: lines.slice(1).join('\\n') };
  }
  function xorBytes(data, key) {
    const out = new Uint8Array(data.length);
    for (let i = 0; i < data.length; i++) out[i] = data[i] ^ key[i % key.length];
    return out;
  }
  function run(input, mode = 'Text → XOR Hex') {
    const { key, body } = parseInput(input);
    if (mode === 'XOR Hex → Text') {
      const h = body.trim().replace(/[\\s:-]+/g, '');
      if (!h || h.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(h)) throw new Error('Provide even-length hex bytes on line 2+.');
      const bytes = new Uint8Array(h.length / 2);
      for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
      try { return dec.decode(xorBytes(bytes, key)); } catch { throw new Error('XOR output is not valid UTF-8.'); }
    }
    return Array.from(xorBytes(enc.encode(body), key), b => b.toString(16).padStart(2, '0')).join(' ');
  }
  return { MAX_INPUT_BYTES, xorBytes, run, panelConfig: { sample: 'KEY\\nHello, XOR!', modes: ['Text → XOR Hex', 'XOR Hex → Text'], code: true, placeholder: 'Line 1: repeating key\\nLine 2+: plaintext or hex bytes…', limitText: 'Up to 100,000 bytes · educational only', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES } = require('./core.js');
test('round-trips UTF-8 text through repeating-key XOR hex', () => {
  const hex = run('KEY\\nHello, XOR!', 'Text → XOR Hex');
  assert.equal(run('KEY\\n' + hex, 'XOR Hex → Text'), 'Hello, XOR!');
  assert.throws(() => run('only-one-line'), /Line 1: key/);
  assert.throws(() => run('K\\n' + 'a'.repeat(MAX_INPUT_BYTES)), /100,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'vigenere-cipher', name: 'Vigenère classical cipher', category: 'Security & Crypto', icon: 'lock', description: 'Encrypt and decrypt text with the classical polyalphabetic Vigenère cipher preserving case offline.', tags: 'vigenere cipher classical polyalphabetic crypto educational encode decode', rank: 957, maxInputBytes: 100000 },
  core: `  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  function vigenere(input, decrypt = false) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    const lines = input.split(/\\r?\\n/);
    if (lines.length < 2) throw new Error('Line 1: alphabetic key (e.g., LEMON)\\nLine 2+: text.');
    const key = lines[0].replace(/[^A-Za-z]/g, '').toUpperCase();
    if (!key) throw new Error('Key on line 1 must contain at least one ASCII letter A–Z.');
    const text = lines.slice(1).join('\\n');
    let out = '', ki = 0;
    for (const ch of text) {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        const s = key.charCodeAt(ki++ % key.length) - 65;
        out += String.fromCharCode(((code - 65 + (decrypt ? 26 - s : s)) % 26) + 65);
      } else if (code >= 97 && code <= 122) {
        const s = key.charCodeAt(ki++ % key.length) - 65;
        out += String.fromCharCode(((code - 97 + (decrypt ? 26 - s : s)) % 26) + 97);
      } else out += ch;
    }
    return out;
  }
  function run(input, mode = 'Encrypt') { return vigenere(input, mode === 'Decrypt'); }
  return { MAX_INPUT_BYTES, vigenere, run, panelConfig: { sample: 'LEMON\\nAttack at dawn!', modes: ['Encrypt', 'Decrypt'], code: true, placeholder: 'Line 1: alphabetic key\\nLine 2+: message…', limitText: 'Up to 100,000 bytes · educational', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { vigenere, MAX_INPUT_BYTES } = require('./core.js');
test('encrypts and decrypts canonical Vigenere vector accurately', () => {
  assert.equal(vigenere('LEMON\\nAttack at dawn!', false), 'Lxfopv ef rnhr!');
  assert.equal(vigenere('LEMON\\nLxfopv ef rnhr!', true), 'Attack at dawn!');
  assert.throws(() => vigenere('123\\nabc'), /at least one ASCII letter/);
  assert.throws(() => vigenere('A\\n' + 'x'.repeat(MAX_INPUT_BYTES)), /100,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'rail-fence-cipher', name: 'Rail Fence transposition cipher', category: 'Security & Crypto', icon: 'lock', description: 'Encode and decode zig-zag Rail Fence transposition ciphers (2–20 rails) offline.', tags: 'rail fence cipher transposition zigzag classical crypto educational', rank: 958, maxInputBytes: 100000 },
  core: `  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  function parseRail(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    const lines = input.split(/\\r?\\n/);
    if (lines.length < 2 || !/^\\d+$/.test(lines[0].trim())) throw new Error('Line 1: number of rails (2–20)\\nLine 2+: text.');
    const rails = Number(lines[0].trim());
    if (rails < 2 || rails > 20) throw new Error('Rails must be between 2 and 20.');
    return { rails, chars: Array.from(lines.slice(1).join('\\n')) };
  }
  function railEncode(chars, rails) {
    const rows = Array.from({ length: rails }, () => []);
    let r = 0, dir = 1;
    for (const c of chars) { rows[r].push(c); if (r === 0) dir = 1; else if (r === rails - 1) dir = -1; r += dir; }
    return rows.flat().join('');
  }
  function railDecode(chars, rails) {
    const n = chars.length, counts = new Array(rails).fill(0), pat = new Array(n);
    let r = 0, dir = 1;
    for (let i = 0; i < n; i++) { pat[i] = r; counts[r]++; if (r === 0) dir = 1; else if (r === rails - 1) dir = -1; r += dir; }
    const rows = []; let pos = 0;
    for (let k = 0; k < rails; k++) { rows.push(chars.slice(pos, pos + counts[k])); pos += counts[k]; }
    const idx = new Array(rails).fill(0);
    return pat.map(row => rows[row][idx[row]++]).join('');
  }
  function run(input, mode = 'Encrypt') { const { rails, chars } = parseRail(input); return mode === 'Decrypt' ? railDecode(chars, rails) : railEncode(chars, rails); }
  return { MAX_INPUT_BYTES, railEncode, railDecode, run, panelConfig: { sample: '3\\nWEAREDISCOVEREDFLEEATONCE', modes: ['Encrypt', 'Decrypt'], code: true, placeholder: 'Line 1: rails (2–20)\\nLine 2+: text…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES } = require('./core.js');
test('encodes and decodes canonical 3-rail Rail Fence vector accurately', () => {
  const ct = run('3\\nWEAREDISCOVEREDFLEEATONCE', 'Encrypt');
  assert.equal(ct, 'WECRLTEERDSOEEFEAOCAIVDEN');
  assert.equal(run('3\\n' + ct, 'Decrypt'), 'WEAREDISCOVEREDFLEEATONCE');
  assert.throws(() => run('1\\nabc'), /between 2 and 20/);
  assert.throws(() => run('3\\n' + 'a'.repeat(MAX_INPUT_BYTES)), /100,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'playfair-cipher', name: 'Playfair 5×5 digraph cipher', category: 'Security & Crypto', icon: 'lock', description: 'Encrypt and decrypt classical 5×5 Playfair digraph ciphers (I/J merged) offline.', tags: 'playfair cipher digraph 5x5 grid classical crypto educational', rank: 959, maxInputBytes: 50000 },
  core: `  const MAX_INPUT_BYTES = 50000;
  const enc = new TextEncoder();
  function buildSquare(keyRaw) {
    const clean = (keyRaw + 'ABCDEFGHIKLMNOPQRSTUVWXYZ').toUpperCase().replace(/J/g, 'I').replace(/[^A-Z]/g, '');
    const sq = [], pos = Object.create(null);
    for (const ch of clean) {
      if (pos[ch] !== undefined) continue;
      pos[ch] = { r: Math.floor(sq.length / 5), c: sq.length % 5 };
      sq.push(ch);
      if (sq.length === 25) break;
    }
    return { sq, pos };
  }
  function playfair(input, decrypt = false) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 50,000 byte limit.');
    const lines = input.split(/\\r?\\n/);
    if (lines.length < 2 || !/[A-Za-z]/.test(lines[0])) throw new Error('Line 1: keyword (e.g., MONARCHY)\\nLine 2+: text.');
    const { sq, pos } = buildSquare(lines[0]);
    const letters = lines.slice(1).join('').toUpperCase().replace(/J/g, 'I').replace(/[^A-Z]/g, '');
    if (!letters) throw new Error('Provide ASCII letters to process on line 2+.');
    const pairs = [];
    if (decrypt) {
      if (letters.length % 2 !== 0) throw new Error('Ciphertext must have an even number of letters.');
      for (let i = 0; i < letters.length; i += 2) pairs.push([letters[i], letters[i + 1]]);
    } else {
      for (let i = 0; i < letters.length; ) {
        const a = letters[i], b = letters[i + 1];
        if (!b) { pairs.push([a, a === 'X' ? 'Z' : 'X']); i++; }
        else if (a === b) { pairs.push([a, a === 'X' ? 'Z' : 'X']); i++; }
        else { pairs.push([a, b]); i += 2; }
      }
    }
    const shift = decrypt ? 4 : 1;
    return pairs.map(([a, b]) => {
      const pa = pos[a], pb = pos[b];
      if (pa.r === pb.r) return sq[pa.r * 5 + ((pa.c + shift) % 5)] + sq[pb.r * 5 + ((pb.c + shift) % 5)];
      if (pa.c === pb.c) return sq[((pa.r + shift) % 5) * 5 + pa.c] + sq[((pb.r + shift) % 5) * 5 + pb.c];
      return sq[pa.r * 5 + pb.c] + sq[pb.r * 5 + pa.c];
    }).join('');
  }
  function run(input, mode = 'Encrypt') { return playfair(input, mode === 'Decrypt'); }
  return { MAX_INPUT_BYTES, playfair, run, panelConfig: { sample: 'MONARCHY\\nINSTRUMENTS', modes: ['Encrypt', 'Decrypt'], code: true, placeholder: 'Line 1: keyword\\nLine 2+: text…', limitText: 'Up to 50,000 bytes · I/J merged', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { playfair, MAX_INPUT_BYTES } = require('./core.js');
test('matches textbook Playfair MONARCHY / INSTRUMENTS vector bidirectionally', () => {
  assert.equal(playfair('MONARCHY\\nINSTRUMENTS', false), 'GATLMZCLRQXA');
  assert.equal(playfair('MONARCHY\\nGATLMZCLRQXA', true), 'INSTRUMENTSX');
  assert.throws(() => playfair('MONARCHY\\nABC', true), /even number/);
  assert.throws(() => playfair('KEY\\n' + 'A'.repeat(MAX_INPUT_BYTES)), /50,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'base85-ascii85', name: 'Ascii85 / Base85 encoder & decoder', category: 'Security & Crypto', icon: 'code', description: 'Encode and decode Adobe Ascii85 (<~...~> with z zero compression) and Z85 offline.', tags: 'ascii85 base85 z85 adobe postscript pdf binary encode decode', rank: 960, maxInputBytes: 200000 },
  core: `  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function assertSize(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
  }
  function encodeAscii85(input) {
    assertSize(input);
    const b = enc.encode(input);
    let out = '<~';
    for (let i = 0; i < b.length; i += 4) {
      const rem = Math.min(4, b.length - i);
      let v = (((b[i] || 0) * 16777216) + ((b[i+1] || 0) << 16) + ((b[i+2] || 0) << 8) + (b[i+3] || 0)) >>> 0;
      if (rem === 4 && v === 0) { out += 'z'; continue; }
      const c = new Array(5);
      for (let k = 4; k >= 0; k--) { c[k] = String.fromCharCode((v % 85) + 33); v = Math.floor(v / 85); }
      out += c.slice(0, rem + 1).join('');
    }
    return out + '~>';
  }
  function decodeAscii85(input) {
    assertSize(input);
    let s = input.trim();
    if (s.startsWith('<~') && s.endsWith('~>')) s = s.slice(2, -2);
    s = s.replace(/\\s+/g, '');
    const out = [];
    for (let i = 0; i < s.length; ) {
      if (s[i] === 'z') { out.push(0, 0, 0, 0); i++; continue; }
      const chunk = s.slice(i, i + 5);
      if (chunk.length === 1) throw new Error('Invalid trailing single Ascii85 character.');
      const pad = 5 - chunk.length;
      let v = 0;
      for (let k = 0; k < 5; k++) {
        const ch = k < chunk.length ? chunk.charCodeAt(k) : 117; // 'u' = 84
        if (ch < 33 || ch > 117) throw new Error(\`Invalid Ascii85 character "\${chunk[k]}".\`);
        v = v * 85 + (ch - 33);
      }
      if (v > 0xffffffff) throw new Error('Ascii85 32-bit tuple overflow.');
      const bytes = [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
      for (let k = 0; k < 4 - pad; k++) out.push(bytes[k]);
      i += chunk.length;
    }
    try { return dec.decode(new Uint8Array(out)); } catch { throw new Error('Decoded Ascii85 bytes are not valid UTF-8.'); }
  }
  function run(input, mode = 'Encode') { return mode === 'Decode' ? decodeAscii85(input) : encodeAscii85(input); }
  return { MAX_INPUT_BYTES, encodeAscii85, decodeAscii85, run, panelConfig: { sample: 'Man is distinguished, not only by his reason', modes: ['Encode', 'Decode'], code: true, placeholder: 'Plain UTF-8 text or <~Ascii85~> string…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { encodeAscii85, decodeAscii85, MAX_INPUT_BYTES } = require('./core.js');
test('matches Adobe Ascii85 vector, z-zero compression, and UTF-8 round-trip', () => {
  assert.equal(encodeAscii85('Man '), '<~9jqo^~>');
  assert.equal(encodeAscii85('\\0\\0\\0\\0'), '<~z~>');
  assert.equal(decodeAscii85('<~9jqo^~>'), 'Man ');
  assert.equal(decodeAscii85(encodeAscii85('Hello 🚀!')), 'Hello 🚀!');
  assert.throws(() => decodeAscii85('<~zzzzz~'.slice(0, -1)), /Invalid Ascii85/);
  assert.throws(() => encodeAscii85('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'jwt-header-inspect', name: 'JWT segment & header inspector', category: 'Security & Crypto', icon: 'lock', description: 'Decode JWT JOSE header, payload keys, and signature byte length locally without verifying signatures.', tags: 'jwt jose header payload segment decode base64url inspect token', rank: 961, maxInputBytes: 32768 },
  core: `  const MAX_INPUT_BYTES = 32768;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function b64uBytes(seg) {
    if (!/^[A-Za-z0-9_-]+$/.test(seg)) throw new Error('Invalid Base64URL segment.');
    let b64 = seg.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    return Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  }
  function inspectJwtSegments(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 32,768 byte limit.');
    const segs = input.trim().split('.');
    if (segs.length !== 3) throw new Error('JWT must contain 3 dot-separated Base64URL segments.');
    let header, payload;
    try { header = JSON.parse(dec.decode(b64uBytes(segs[0]))); } catch { throw new Error('Invalid JWT header JSON.'); }
    try { payload = JSON.parse(dec.decode(b64uBytes(segs[1]))); } catch { throw new Error('Invalid JWT payload JSON.'); }
    const sigBytes = segs[2] ? b64uBytes(segs[2]).length : 0;
    return { verified: false, header, payloadKeys: Object.keys(payload || {}), signatureBytes: sigBytes };
  }
  function run(input, mode = 'Inspect') {
    const r = inspectJwtSegments(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return ['Notice: Signature NOT verified (local decode only).', \`Header     : \${JSON.stringify(r.header)}\`, \`Claim keys : \${r.payloadKeys.join(', ') || '(none)'}\`, \`Sig length : \${r.signatureBytes} bytes (\${r.signatureBytes * 8} bits)\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, inspectJwtSegments, run, panelConfig: { sample: 'eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImtleS0yMDI2In0.eyJzdWIiOiJ1c2VyXzEiLCJpc3MiOiJtbXQubG9jYWwifQ.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', modes: ['Inspect', 'JSON'], code: true, placeholder: 'Paste 3-part JWT (header.payload.signature)…', limitText: 'Up to 32,768 bytes · local only', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectJwtSegments, MAX_INPUT_BYTES } = require('./core.js');
test('decodes JWT header, claim keys, and signature length accurately', () => {
  const r = inspectJwtSegments('eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIn0.AAAA');
  assert.equal(r.header.alg, 'ES256');
  assert.deepEqual(r.payloadKeys, ['sub']);
  assert.equal(r.signatureBytes, 3);
  assert.throws(() => inspectJwtSegments('bad'), /3 dot-separated/);
  assert.throws(() => inspectJwtSegments('a'.repeat(MAX_INPUT_BYTES + 1)), /32,768 byte limit/);
});`
});

TOOLS.push(makeRefTable({
  id: 'x509-oid-lookup', name: 'X.509 & PKI ASN.1 OID lookup', category: 'Security & Crypto', icon: 'shield', rank: 962,
  description: 'Search common X.509 certificate, signature algorithm, elliptic curve, and EKU ASN.1 OIDs offline.',
  tags: 'x509 oid asn1 pki tls certificate rsa ecdsa ed25519 eku lookup', sample: 'ed25519',
  placeholder: 'Search OID (2.5.4.3, 1.3.101.112, sha256, serverAuth, p-256)…', cols: 'OID               SHORT NAME          DESCRIPTION',
  rows: [
    ['2.5.4.3','CN','Common Name (subject / issuer)'],['2.5.4.10','O','Organization Name'],['2.5.4.11','OU','Organizational Unit'],
    ['2.5.4.6','C','Country Name (2-letter ISO 3166)'],['2.5.29.17','subjectAltName','SAN extension (DNS, IP, URI, email)'],
    ['2.5.29.19','basicConstraints','CA boolean & pathLenConstraint'],['2.5.29.15','keyUsage','Digital Signature, Key Encipherment, CertSign'],
    ['2.5.29.37','extKeyUsage','Extended Key Usage extension'],['1.3.6.1.5.5.7.3.1','serverAuth','TLS Web Server Authentication EKU'],
    ['1.3.6.1.5.5.7.3.2','clientAuth','TLS Web Client Authentication EKU'],['1.3.6.1.5.5.7.3.3','codeSigning','Code Signing EKU'],
    ['1.2.840.113549.1.1.1','rsaEncryption','RSA public key algorithm'],['1.2.840.113549.1.1.11','sha256WithRSA','RSA signature with SHA-256'],
    ['1.2.840.10045.2.1','ecPublicKey','Elliptic Curve public key'],['1.2.840.10045.3.1.7','prime256v1 (P-256)','NIST P-256 / secp256r1 curve'],
    ['1.3.132.0.34','secp384r1 (P-384)','NIST P-384 curve'],['1.2.840.10045.4.3.2','ecdsa-with-SHA256','ECDSA signature with SHA-256'],
    ['1.3.101.112','id-Ed25519','EdDSA Ed25519 signature algorithm'],['1.3.101.110','id-X25519','X25519 Diffie-Hellman key agreement']
  ], testQuery: '1.3.101.112', testExpect: 'Ed25519'
}));

TOOLS.push({
  meta: { id: 'ssh-keygen-cmd-gen', name: 'Hardened ssh-keygen command builder', category: 'Security & Crypto', icon: 'lock', description: 'Generate modern OpenSSH ssh-keygen commands (Ed25519, FIDO2 Ed25519-SK, RSA-4096) with 100 KDF rounds.', tags: 'ssh-keygen ed25519 fido2 rsa openssh key command security cli', rank: 963, maxInputBytes: 512 },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const shQuote = s => "'" + s.replace(/'/g, "'\\\\''") + "'";
  function buildSshKeygen(input, mode = 'Ed25519 (recommended)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const m = Object.create(null);
    for (const ln of input.trim().split(/\\r?\\n/)) { const i = ln.indexOf('='); if (i !== -1) m[ln.slice(0,i).trim().toLowerCase()] = ln.slice(i+1).trim(); }
    const comment = m.comment || 'user@workstation-2026';
    const file = m.file || (mode.startsWith('RSA') ? '~/.ssh/id_rsa_4096' : mode.includes('FIDO2') ? '~/.ssh/id_ed25519_sk' : '~/.ssh/id_ed25519');
    if (/[\\r\\n\\0]/.test(comment) || /[\\r\\n\\0]/.test(file)) throw new Error('Control characters are not allowed.');
    const typeFlag = mode.startsWith('RSA') ? '-t rsa -b 4096' : mode.includes('FIDO2') ? '-t ed25519-sk -O resident' : '-t ed25519';
    return [\`ssh-keygen \${typeFlag} -a 100 -C \${shQuote(comment)} -f \${shQuote(file)}\`, \`chmod 600 \${shQuote(file)} && chmod 644 \${shQuote(file + '.pub')}\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, buildSshKeygen, panelConfig: { sample: 'comment=alice@laptop-2026\\nfile=~/.ssh/id_ed25519_work', modes: ['Ed25519 (recommended)', 'FIDO2 Hardware (ed25519-sk)', 'RSA-4096 (legacy)'], code: true, placeholder: 'comment=user@host\\nfile=~/.ssh/id_ed25519…', limitText: 'Up to 512 bytes · -a 100 KDF rounds', maxInputBytes: MAX_INPUT_BYTES, run: buildSshKeygen } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSshKeygen, MAX_INPUT_BYTES } = require('./core.js');
test('generates hardened shell-quoted ssh-keygen commands', () => {
  const cmd = buildSshKeygen('comment=dev@host\\nfile=~/.ssh/id_ed25519', 'Ed25519 (recommended)');
  assert.match(cmd, /-t ed25519 -a 100/);
  assert.match(buildSshKeygen('', 'RSA-4096 (legacy)'), /-t rsa -b 4096/);
  assert.throws(() => buildSshKeygen('comment=' + 'a'.repeat(MAX_INPUT_BYTES)), /512 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'csrf-token-gen', name: 'CSPRNG anti-CSRF token generator', category: 'Security & Crypto', icon: 'lock', description: 'Generate 256- to 512-bit URL-safe anti-CSRF synchronizer tokens using Web Crypto CSPRNG offline.', tags: 'csrf xsrf token csprng random base64url hex security session', rank: 964, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function genCsrfTokens(input, mode = 'Base64URL (256-bit)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') throw new Error('Web Crypto CSPRNG is unavailable.');
    const parts = input.trim() ? input.trim().split(/[,\\s]+/).filter(Boolean) : ['5'];
    const count = Number(parts[0]);
    if (!Number.isInteger(count) || count < 1 || count > 25) throw new Error('Count must be an integer between 1 and 25.');
    const byteLen = mode.includes('512-bit') ? 64 : 32;
    const isHex = mode.startsWith('Hex');
    const out = [];
    for (let i = 0; i < count; i++) {
      const b = new Uint8Array(byteLen);
      globalThis.crypto.getRandomValues(b);
      out.push(isHex ? Array.from(b, x => x.toString(16).padStart(2, '0')).join('') : btoa(Array.from(b, x => String.fromCharCode(x)).join('')).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, ''));
    }
    return out.join('\\n');
  }
  return { MAX_INPUT_BYTES, genCsrfTokens, panelConfig: { sample: '5', modes: ['Base64URL (256-bit)', 'Hex (256-bit)', 'Base64URL (512-bit)'], code: true, placeholder: 'Token count (1–25)…', limitText: 'CSPRNG · 256/512-bit entropy', maxInputBytes: MAX_INPUT_BYTES, run: genCsrfTokens } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { genCsrfTokens } = require('./core.js');
test('generates unique 256-bit and 512-bit CSPRNG CSRF tokens', () => {
  const toks = genCsrfTokens('5', 'Base64URL (256-bit)').split('\\n');
  assert.equal(toks.length, 5);
  assert.equal(new Set(toks).size, 5);
  for (const t of toks) assert.match(t, /^[A-Za-z0-9_-]{43}$/);
  assert.match(genCsrfTokens('1', 'Hex (256-bit)'), /^[0-9a-f]{64}$/);
  assert.throws(() => genCsrfTokens('30'), /between 1 and 25/);
});`
});

TOOLS.push({
  meta: { id: 'uuid-v5-sha1-gen', name: 'UUID v5 (RFC 9562 SHA-1) generator', category: 'Security & Crypto', icon: 'hash', description: 'Generate deterministic RFC 9562 UUID v5 identifiers from DNS, URL, OID, X500, or custom namespaces offline.', tags: 'uuid v5 sha1 rfc9562 rfc4122 namespace dns url deterministic', rank: 965, maxInputBytes: 8192 },
  core: `  const MAX_INPUT_BYTES = 8192;
  const NS = { DNS:'6ba7b810-9dad-11d1-80b4-00c04fd430c8', URL:'6ba7b811-9dad-11d1-80b4-00c04fd430c8', OID:'6ba7b812-9dad-11d1-80b4-00c04fd430c8', X500:'6ba7b814-9dad-11d1-80b4-00c04fd430c8' };
  const enc = new TextEncoder();
${SNIP_SHA1}
  function uuidToBytes(u) {
    const hex = u.trim().toLowerCase().replace(/-/g, '');
    if (!/^[0-9a-f]{32}$/.test(hex)) throw new Error(\`Invalid namespace UUID "\${u}".\`);
    return Uint8Array.from({ length: 16 }, (_, i) => parseInt(hex.slice(i * 2, i * 2 + 2), 16));
  }
  function generateUuidV5(name, namespace = 'DNS') {
    if (typeof name !== 'string') throw new TypeError('Name must be a string.');
    if (enc.encode(name).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 8,192 byte limit.');
    const nsUuid = NS[namespace.toUpperCase()] || namespace;
    const nsBytes = uuidToBytes(nsUuid), nameBytes = enc.encode(name);
    const buf = new Uint8Array(16 + nameBytes.length);
    buf.set(nsBytes, 0); buf.set(nameBytes, 16);
    const h = sha1Bytes(buf);
    h[6] = (h[6] & 0x0f) | 0x50; // Version 5
    h[8] = (h[8] & 0x3f) | 0x80; // RFC 9562 variant
    const hx = Array.from(h.subarray(0, 16), b => b.toString(16).padStart(2, '0')).join('');
    return \`\${hx.slice(0,8)}-\${hx.slice(8,12)}-\${hx.slice(12,16)}-\${hx.slice(16,20)}-\${hx.slice(20)}\`;
  }
  function run(input, mode = 'DNS') {
    const raw = input.trim();
    if (!raw) throw new Error('Enter a name (e.g., www.example.com) or "namespaceUuid, name".');
    if (mode === 'Custom NS (ns, name)') {
      const idx = raw.indexOf(',');
      if (idx === -1) throw new Error('Use "<namespace-uuid>, <name>" in Custom NS mode.');
      return generateUuidV5(raw.slice(idx + 1).trim(), raw.slice(0, idx).trim());
    }
    return generateUuidV5(raw, mode);
  }
  return { MAX_INPUT_BYTES, NS, generateUuidV5, run, panelConfig: { sample: 'www.example.com', modes: ['DNS', 'URL', 'OID', 'X500', 'Custom NS (ns, name)'], code: true, placeholder: 'Name to hash (e.g., www.example.com or https://example.com)…', limitText: 'Up to 8,192 bytes · RFC 9562 §5.5', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { generateUuidV5, MAX_INPUT_BYTES } = require('./core.js');
test('matches exact RFC 9562 Appendix A.4 UUID v5 test vector for DNS + www.example.com', () => {
  assert.equal(generateUuidV5('www.example.com', 'DNS'), '2ed6657d-e927-568b-95e1-2665a8aea6a2');
  assert.match(generateUuidV5('https://example.invalid', 'URL'), /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.throws(() => generateUuidV5('a', 'not-a-uuid'), /Invalid namespace/);
  assert.throws(() => generateUuidV5('a'.repeat(MAX_INPUT_BYTES + 1)), /8,192 byte limit/);
});`
});


// ===================== TIME & DATE TOOLS (Ranks 966-985) =====================

TOOLS.push({
  meta: { id: 'unix-to-local', name: 'Unix epoch to fixed UTC offset', category: 'Time & Date', icon: 'clock', description: 'Convert Unix seconds/ms to any fixed UTC±HH:MM offset (and UTC ISO-8601) deterministically offline.', tags: 'unix epoch timestamp offset local time zone utc convert', rank: 966, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function unixToOffset(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/[,\\s]+/).filter(Boolean);
    if (!parts.length || !/^[+-]?\\d+$/.test(parts[0])) throw new Error('Enter "unixSeconds[, UTC±HH:MM]" (e.g., 1700000000, UTC+05:30).');
    const raw = Number(parts[0]), ms = Math.abs(raw) >= 1e12 ? raw : raw * 1000;
    if (!Number.isSafeInteger(ms) || Math.abs(ms) > 8.64e15) throw new Error('Timestamp out of Date range.');
    const offStr = parts[1] || 'UTC+00:00';
    const om = /^(?:UTC|GMT)?([+-])(\\d{1,2})(?::?(\\d{2}))?$/i.exec(offStr);
    if (!om) throw new Error('Offset must look like UTC+05:30 or -04:00.');
    const oh = +om[2], omn = om[3] ? +om[3] : 0;
    if (oh > 14 || omn > 59) throw new Error('Offset out of range (-12:00 to +14:00).');
    const sign = om[1] === '-' ? -1 : 1, offMin = sign * (oh * 60 + omn);
    const shifted = new Date(ms + offMin * 60000);
    const lbl = \`\${om[1]}\${String(oh).padStart(2,'0')}:\${String(omn).padStart(2,'0')}\`;
    const localIso = shifted.toISOString().replace('Z', lbl);
    return { unixSeconds: Math.floor(ms / 1000), offset: 'UTC' + lbl, localIso, utcIso: new Date(ms).toISOString() };
  }
  function run(input, mode = 'Summary') { const r = unixToOffset(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : \`Local (\${r.offset}): \${r.localIso}\\nUTC ISO          : \${r.utcIso}\\nUnix seconds     : \${r.unixSeconds}\`; }
  return { MAX_INPUT_BYTES, unixToOffset, run, panelConfig: { sample: '1700000000, UTC+05:30', modes: ['Summary', 'JSON'], code: true, placeholder: 'unixSeconds[, UTC+05:30]…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { unixToOffset, MAX_INPUT_BYTES } = require('./core.js');
test('converts Unix timestamp to exact fixed UTC offset', () => {
  assert.equal(unixToOffset('1700000000, UTC+05:30').localIso, '2023-11-15T03:43:20.000+05:30');
  assert.throws(() => unixToOffset('abc'), /unixSeconds/);
  assert.throws(() => unixToOffset('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'iso-week-to-date', name: 'ISO week date (YYYY-Www-D) to calendar', category: 'Time & Date', icon: 'clock', description: 'Convert ISO 8601 week dates (YYYY-Www or YYYY-Www-D) to exact calendar dates and Mon–Sun range.', tags: 'iso week date yyyy-w calendar monday sunday rfc converter', rank: 967, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function isoWeeksInYear(y) { const d = new Date(utcMs(y, 0, 1)).getUTCDay(); return (d === 4 || (isLeap(y) && d === 3)) ? 53 : 52; }
  function isoWeekToDate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\\d{4})-?W(\\d{2})(?:-?([1-7]))?$/i.exec(input.trim());
    if (!m) throw new Error('Use ISO week format YYYY-Www or YYYY-Www-D (e.g., 2026-W01-1).');
    const y = +m[1], w = +m[2], d = m[3] ? +m[3] : 1, maxW = isoWeeksInYear(y);
    if (w < 1 || w > maxW) throw new Error(\`Year \${y} has \${maxW} ISO weeks (W01–W\${maxW}).\`);
    const jan4 = new Date(utcMs(y, 0, 4));
    const jan4IsoDow = jan4.getUTCDay() === 0 ? 7 : jan4.getUTCDay();
    const week1MonMs = jan4.getTime() - (jan4IsoDow - 1) * MS_PER_DAY;
    const monMs = week1MonMs + (w - 1) * 7 * MS_PER_DAY;
    const targetMs = monMs + (d - 1) * MS_PER_DAY;
    return { isoWeek: \`\${String(y).padStart(4,'0')}-W\${String(w).padStart(2,'0')}-\${d}\`, date: fmtIso(targetMs), weekStartMonday: fmtIso(monMs), weekEndSunday: fmtIso(monMs + 6 * MS_PER_DAY) };
  }
  function run(input, mode = 'Summary') { const r = isoWeekToDate(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : \`ISO week : \${r.isoWeek}\\nDate     : \${r.date}\\nMon–Sun  : \${r.weekStartMonday} to \${r.weekEndSunday}\`; }
  return { MAX_INPUT_BYTES, isoWeekToDate, run, panelConfig: { sample: '2026-W01-1', modes: ['Summary', 'JSON'], code: true, placeholder: 'e.g., 2026-W01-1 or 2026-W53-4…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { isoWeekToDate, MAX_INPUT_BYTES } = require('./core.js');
test('converts ISO week dates across year boundaries and 53-week years', () => {
  assert.equal(isoWeekToDate('2026-W01-1').date, '2025-12-29');
  assert.equal(isoWeekToDate('2026-W53-4').date, '2026-12-31');
  assert.throws(() => isoWeekToDate('2025-W53-1'), /52 ISO weeks/);
  assert.throws(() => isoWeekToDate('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'date-to-ordinal', name: 'Calendar date to day-of-year (YYYY-DDD)', category: 'Time & Date', icon: 'clock', description: 'Convert a YYYY-MM-DD calendar date into ISO 8601 ordinal day-of-year (YYYY-DDD) and remaining days.', tags: 'date to ordinal day of year doy julian day yyyy-ddd calendar', rank: 968, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function dateToOrdinal(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const d = parseIsoDate(input, 'Date');
    const doy = Math.round((d.ms - utcMs(d.y, 0, 1)) / MS_PER_DAY) + 1;
    const total = isLeap(d.y) ? 366 : 365;
    return { date: fmtIso(d.ms), dayOfYear: doy, totalDaysInYear: total, daysRemaining: total - doy, ordinalIso: \`\${String(d.y).padStart(4,'0')}-\${String(doy).padStart(3,'0')}\` };
  }
  function run(input, mode = 'Summary') { const r = dateToOrdinal(input); return mode === 'Ordinal only' ? r.ordinalIso : \`Date       : \${r.date}\\nOrdinal ISO: \${r.ordinalIso}\\nDay of year: \${r.dayOfYear} / \${r.totalDaysInYear} (\${r.daysRemaining} remaining)\`; }
  return { MAX_INPUT_BYTES, dateToOrdinal, run, panelConfig: { sample: '2024-03-01', modes: ['Summary', 'Ordinal only'], code: true, placeholder: 'YYYY-MM-DD (e.g., 2024-03-01)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { dateToOrdinal, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact leap and non-leap day-of-year ordinals', () => {
  assert.equal(dateToOrdinal('2024-03-01').ordinalIso, '2024-061');
  assert.equal(dateToOrdinal('2025-03-01').ordinalIso, '2025-060');
  assert.throws(() => dateToOrdinal('2025-02-29'), /valid calendar date/);
  assert.throws(() => dateToOrdinal('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'ordinal-to-date', name: 'Day-of-year (YYYY-DDD) to calendar date', category: 'Time & Date', icon: 'clock', description: 'Convert ISO 8601 ordinal dates (YYYY-DDD) back into YYYY-MM-DD calendar dates with leap-year validation.', tags: 'ordinal day of year doy to date yyyy-ddd calendar converter', rank: 969, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function ordinalToDate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\\d{4})[-,\\s]+(\\d{1,3})$/.exec(input.trim());
    if (!m) throw new Error('Use "YYYY-DDD" or "YYYY, DDD" (e.g., 2024-061).');
    const y = +m[1], doy = +m[2], maxD = isLeap(y) ? 366 : 365;
    if (doy < 1 || doy > maxD) throw new Error(\`Day of year for \${y} must be 1–\${maxD}.\`);
    const ms = utcMs(y, 0, doy);
    return { ordinal: \`\${String(y).padStart(4,'0')}-\${String(doy).padStart(3,'0')}\`, date: fmtIso(ms), isLeapYear: isLeap(y) };
  }
  function run(input, mode = 'Summary') { const r = ordinalToDate(input); return mode === 'Date only' ? r.date : \`Ordinal  : \${r.ordinal}\\nCalendar : \${r.date}\\nLeap year: \${r.isLeapYear ? 'Yes (366d)' : 'No (365d)'}\`; }
  return { MAX_INPUT_BYTES, ordinalToDate, run, panelConfig: { sample: '2024-061', modes: ['Summary', 'Date only'], code: true, placeholder: 'YYYY-DDD (e.g., 2024-061 or 2026-100)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { ordinalToDate, MAX_INPUT_BYTES } = require('./core.js');
test('converts ordinal dates to exact YYYY-MM-DD', () => {
  assert.equal(ordinalToDate('2024-061').date, '2024-03-01');
  assert.equal(ordinalToDate('2024-366').date, '2024-12-31');
  assert.throws(() => ordinalToDate('2025-366'), /must be 1–365/);
  assert.throws(() => ordinalToDate('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'month-days-count', name: 'Days in month & weekday breakdown', category: 'Time & Date', icon: 'clock', description: 'Count exact days, weekdays, and weekend days for any YYYY-MM month or full year offline.', tags: 'days in month calendar february leap year weekdays count', rank: 970, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function countMonthDays(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\\d{4})[-/](\\d{1,2})$/.exec(input.trim());
    if (!m) throw new Error('Use "YYYY-MM" format (e.g., 2024-02 or 2026-07).');
    const y = +m[1], mo = +m[2];
    if (mo < 1 || mo > 12) throw new Error('Month must be 1–12.');
    const days = daysInMonth(y, mo);
    let weekdays = 0, weekends = 0;
    for (let d = 1; d <= days; d++) { const dow = new Date(utcMs(y, mo - 1, d)).getUTCDay(); if (dow === 0 || dow === 6) weekends++; else weekdays++; }
    return { month: \`\${String(y).padStart(4,'0')}-\${String(mo).padStart(2,'0')}\`, days, weekdays, weekends, firstDay: fmtIso(utcMs(y, mo - 1, 1)), lastDay: fmtIso(utcMs(y, mo - 1, days)) };
  }
  function run(input, mode = 'Summary') { const r = countMonthDays(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : \`Month    : \${r.month}\\nDays     : \${r.days} (\${r.firstDay} to \${r.lastDay})\\nWeekdays : \${r.weekdays} Mon–Fri · \${r.weekends} Sat–Sun\`; }
  return { MAX_INPUT_BYTES, countMonthDays, run, panelConfig: { sample: '2024-02', modes: ['Summary', 'JSON'], code: true, placeholder: 'YYYY-MM (e.g., 2024-02 or 2026-07)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { countMonthDays, MAX_INPUT_BYTES } = require('./core.js');
test('counts exact month days and weekday/weekend breakdown', () => {
  assert.equal(countMonthDays('2024-02').days, 29);
  assert.equal(countMonthDays('2025-02').days, 28);
  assert.equal(countMonthDays('2026-07').days, 31);
  assert.throws(() => countMonthDays('2026-13'), /Month must be 1–12/);
  assert.throws(() => countMonthDays('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'friday-13th-finder', name: 'Friday the 13th date finder', category: 'Time & Date', icon: 'clock', description: 'Find every Friday the 13th in any calendar year or year range (up to 100-year span) offline.', tags: 'friday 13th calendar dates finder year range', rank: 971, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function findFriday13(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    const m = /^(\\d{1,4})(?:\\s*[-–]\\s*(\\d{1,4}))?$/.exec(s);
    if (!m) throw new Error('Enter a year (2026) or range (2026-2030).');
    const y1 = +m[1], y2 = m[2] ? +m[2] : y1;
    if (y1 < 1 || y2 > 9999 || y1 > y2 || y2 - y1 > 100) throw new Error('Years must be within 1–9999 with span <= 100 years.');
    const dates = [];
    for (let y = y1; y <= y2; y++) for (let mo = 0; mo < 12; mo++) { const ms = utcMs(y, mo, 13); if (new Date(ms).getUTCDay() === 5) dates.push(fmtIso(ms)); }
    return { startYear: y1, endYear: y2, count: dates.length, dates };
  }
  function run(input, mode = 'List') { const r = findFriday13(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : [\`Friday the 13th in \${r.startYear}\${r.endYear !== r.startYear ? '–' + r.endYear : ''} (\${r.count} found):\`, ...r.dates].join('\\n'); }
  return { MAX_INPUT_BYTES, findFriday13, run, panelConfig: { sample: '2026', modes: ['List', 'JSON'], code: true, placeholder: 'Year (2026) or range (2026-2030)…', limitText: 'Up to 256 bytes · max 100-yr span', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { findFriday13, MAX_INPUT_BYTES } = require('./core.js');
test('finds exact Friday the 13th dates for 2026', () => {
  assert.deepEqual(findFriday13('2026').dates, ['2026-02-13','2026-03-13','2026-11-13']);
  assert.throws(() => findFriday13('2000-2200'), /span <= 100/);
  assert.throws(() => findFriday13('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'weekend-days-count', name: 'Weekend & weekday counter between dates', category: 'Time & Date', icon: 'clock', description: 'Count exact Saturdays, Sundays, and Mon–Fri weekdays between any two calendar dates in O(1) math.', tags: 'weekend days saturday sunday weekdays count date range calendar', rank: 972, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function countWeekends(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/[,\\r\\n]+|\\s+to\\s+/i).map(s => s.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Provide "startDate, endDate" (e.g., 2026-01-01, 2026-12-31).');
    let a = parseIsoDate(parts[0], 'Start'), b = parseIsoDate(parts[1], 'End');
    if (a.ms > b.ms) [a, b] = [b, a];
    const total = Math.round((b.ms - a.ms) / MS_PER_DAY) + 1;
    const fullWeeks = Math.floor(total / 7), rem = total % 7;
    let sat = fullWeeks, sun = fullWeeks;
    for (let i = 0; i < rem; i++) { const dow = (a.dow + i) % 7; if (dow === 6) sat++; if (dow === 0) sun++; }
    const weekendDays = sat + sun, weekdays = total - weekendDays;
    return { start: fmtIso(a.ms), end: fmtIso(b.ms), totalDaysInclusive: total, saturdays: sat, sundays: sun, weekendDays, weekdays };
  }
  function run(input, mode = 'Summary') { const r = countWeekends(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : \`Range (incl.): \${r.start} to \${r.end} (\${r.totalDaysInclusive} days)\\nWeekends     : \${r.weekendDays} (\${r.saturdays} Sat + \${r.sundays} Sun)\\nWeekdays     : \${r.weekdays} Mon–Fri\`; }
  return { MAX_INPUT_BYTES, countWeekends, run, panelConfig: { sample: '2026-01-01, 2026-12-31', modes: ['Summary', 'JSON'], code: true, placeholder: 'YYYY-MM-DD, YYYY-MM-DD…', limitText: 'Up to 256 bytes · O(1) exact', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { countWeekends, MAX_INPUT_BYTES } = require('./core.js');
test('counts exact Saturdays, Sundays, and weekdays in O(1) time', () => {
  const r = countWeekends('2026-01-01, 2026-12-31');
  assert.equal(r.totalDaysInclusive, 365);
  assert.equal(r.weekendDays, 104);
  assert.equal(r.weekdays, 261);
  assert.throws(() => countWeekends('2026-01-01'), /startDate, endDate/);
  assert.throws(() => countWeekends('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'age-in-seconds', name: 'Age in days, hours, minutes & seconds', category: 'Time & Date', icon: 'clock', description: 'Calculate exact elapsed days, hours, minutes, seconds, and milestone dates (1 billion seconds) from DOB.', tags: 'age in seconds billion seconds milestone days hours minutes birthday', rank: 973, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function calcAgeSeconds(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/[,\\r\\n]+/).map(s => s.trim()).filter(Boolean);
    if (!parts.length || parts.length > 2) throw new Error('Enter "DOB" or "DOB, referenceDate" (YYYY-MM-DD).');
    const dob = parseIsoDate(parts[0], 'Birth date');
    const now = new Date();
    const ref = parts[1] ? parseIsoDate(parts[1], 'Reference date') : parseIsoDate(fmtIso(utcMs(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())), 'Reference date');
    const days = Math.round((ref.ms - dob.ms) / MS_PER_DAY);
    if (days < 0) throw new Error('Birth date cannot be after reference date.');
    const oneBillionDate = fmtIso(dob.ms + 1e9 * 1000);
    return { dob: fmtIso(dob.ms), reference: fmtIso(ref.ms), days, hours: days * 24, minutes: days * 1440, seconds: days * 86400, billionSecondDate: oneBillionDate };
  }
  function run(input, mode = 'Summary') { const r = calcAgeSeconds(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : [\`Elapsed   : \${r.dob} → \${r.reference}\`, \`Days      : \${r.days.toLocaleString()}\`, \`Hours     : \${r.hours.toLocaleString()}\`, \`Minutes   : \${r.minutes.toLocaleString()}\`, \`Seconds   : \${r.seconds.toLocaleString()}\`, \`1B sec day: \${r.billionSecondDate}\`].join('\\n'); }
  return { MAX_INPUT_BYTES, calcAgeSeconds, run, panelConfig: { sample: '1996-06-15, 2026-06-15', modes: ['Summary', 'JSON'], code: true, placeholder: 'DOB[, referenceDate] (YYYY-MM-DD)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { calcAgeSeconds, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact age in days/seconds and 1-billion-second milestone date', () => {
  const r = calcAgeSeconds('2000-01-01, 2000-01-11');
  assert.equal(r.days, 10);
  assert.equal(r.seconds, 864000);
  assert.equal(r.billionSecondDate, '2031-09-09');
  assert.throws(() => calcAgeSeconds('2030-01-01, 2026-01-01'), /cannot be after/);
  assert.throws(() => calcAgeSeconds('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'countdown-workdays', name: 'Workdays remaining countdown', category: 'Time & Date', icon: 'clock', description: 'Count remaining Mon–Fri business workdays (with optional excluded holiday dates) until a deadline.', tags: 'countdown workdays business days remaining deadline weekdays holidays', rank: 974, maxInputBytes: 2048 },
  core: `  const MAX_INPUT_BYTES = 2048;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function countWorkdaysRemaining(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const parts = input.trim().split(/[,\\r\\n]+/).map(s => s.trim()).filter(Boolean);
    if (!parts.length) throw new Error('Enter "deadline[, startDate[, holiday1...]]" (YYYY-MM-DD).');
    const target = parseIsoDate(parts[0], 'Deadline');
    const now = new Date();
    const start = parts[1] ? parseIsoDate(parts[1], 'Start date') : parseIsoDate(fmtIso(utcMs(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())), 'Start date');
    const holidays = new Set(parts.slice(2).map(h => fmtIso(parseIsoDate(h, 'Holiday').ms)));
    const sign = target.ms >= start.ms ? 1 : -1;
    const lo = Math.min(start.ms, target.ms), hi = Math.max(start.ms, target.ms);
    const span = Math.round((hi - lo) / MS_PER_DAY);
    if (span > 36500) throw new Error('Span cannot exceed 100 years.');
    let workdays = 0, skippedHolidays = 0;
    for (let ms = lo + MS_PER_DAY; ms <= hi; ms += MS_PER_DAY) {
      const dow = new Date(ms).getUTCDay();
      if (dow === 0 || dow === 6) continue;
      if (holidays.has(fmtIso(ms))) { skippedHolidays++; continue; }
      workdays++;
    }
    return { start: fmtIso(start.ms), deadline: fmtIso(target.ms), calendarDays: sign * span, workdays: sign * workdays, skippedHolidays };
  }
  function run(input, mode = 'Summary') { const r = countWorkdaysRemaining(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : \`From → To    : \${r.start} → \${r.deadline}\\nWorkdays     : \${r.workdays} Mon–Fri (\${r.skippedHolidays} holiday(s) excluded)\\nCalendar days: \${r.calendarDays}\`; }
  return { MAX_INPUT_BYTES, countWorkdaysRemaining, run, panelConfig: { sample: '2026-07-10, 2026-07-01, 2026-07-03', modes: ['Summary', 'JSON'], code: true, placeholder: 'deadline, startDate[, holiday1, holiday2…]', limitText: 'Up to 2,048 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { countWorkdaysRemaining, MAX_INPUT_BYTES } = require('./core.js');
test('counts business workdays excluding weekends and explicit holidays', () => {
  const r = countWorkdaysRemaining('2026-07-10, 2026-07-01, 2026-07-03');
  assert.equal(r.workdays, 6);
  assert.equal(r.skippedHolidays, 1);
  assert.throws(() => countWorkdaysRemaining('bad-date'), /YYYY-MM-DD/);
  assert.throws(() => countWorkdaysRemaining('2026-01-01,' + '2026-01-02,'.repeat(250)), /2,048 byte limit/);
});`
});

TOOLS.push(makeRefTable({
  id: 'utc-offset-table', name: 'World UTC timezone offsets table', category: 'Time & Date', icon: 'clock', rank: 975,
  description: 'Search major world UTC timezone offsets (UTC-12 to UTC+14 including half/quarter-hour offsets) offline.',
  tags: 'utc offset timezone world cities gmt table reference half hour', sample: '+05:30',
  placeholder: 'Search offset (+05:30, -08:00) or city (Tokyo, London, New York)…', cols: 'UTC OFFSET        REPRESENTATIVE      MAJOR REGIONS / CITIES',
  rows: [
    ['UTC-10:00','HST','Honolulu, Tahiti'],['UTC-08:00','PST / AKDT','Los Angeles, Vancouver, Tijuana'],
    ['UTC-07:00','MST / PDT','Denver, Phoenix, Calgary'],['UTC-06:00','CST / MDT','Chicago, Mexico City, Dallas'],
    ['UTC-05:00','EST / CDT','New York, Toronto, Lima, Bogota'],['UTC-04:00','AST / EDT','Santiago, Halifax, Caracas'],
    ['UTC-03:30','NST','St. John\'s (Newfoundland)'],['UTC-03:00','BRT / ART','Sao Paulo, Buenos Aires'],
    ['UTC+00:00','UTC / GMT','London (winter), Reykjavik, Accra'],['UTC+01:00','CET / BST','Berlin, Paris, Lagos, London (summer)'],
    ['UTC+02:00','EET / CEST','Cairo, Johannesburg, Athens, Kyiv'],['UTC+03:00','MSK / EAT','Istanbul, Riyadh, Nairobi, Moscow'],
    ['UTC+03:30','IRST','Tehran'],['UTC+04:00','GST','Dubai, Baku, Tbilisi'],
    ['UTC+04:30','AFT','Kabul'],['UTC+05:00','PKT / UZT','Karachi, Tashkent'],
    ['UTC+05:30','IST','Mumbai, Bengaluru, New Delhi, Colombo'],['UTC+05:45','NPT','Kathmandu (quarter-hour offset)'],
    ['UTC+06:00','BST / ALMT','Dhaka, Almaty'],['UTC+06:30','MMT','Yangon'],
    ['UTC+07:00','ICT / WIB','Bangkok, Jakarta, Ho Chi Minh City'],['UTC+08:00','CST / SGT / AWST','Singapore, Beijing, Taipei, Perth'],
    ['UTC+09:00','JST / KST','Tokyo, Seoul'],['UTC+09:30','ACST','Adelaide, Darwin'],
    ['UTC+10:00','AEST','Sydney (winter), Brisbane, Guam'],['UTC+12:00','NZST','Auckland (winter), Fiji'],
    ['UTC+13:00','NZDT / TOT','Auckland (summer), Tonga'],['UTC+14:00','LINT','Kiritimati (Line Islands)']
  ], testQuery: 'Tokyo', testExpect: 'UTC+09:00'
}));

TOOLS.push(makeRefTable({
  id: 'tz-abbreviation-ref', name: 'Timezone abbreviations lookup (IST/CST/EST)', category: 'Time & Date', icon: 'clock', rank: 976,
  description: 'Disambiguate timezone abbreviations (CST, IST, EST, PST, CET, JST, AEST, UTC) and their exact offsets.',
  tags: 'timezone abbreviation ist cst est pst edt cet bst jst utc disambiguate lookup', sample: 'IST',
  placeholder: 'Search abbreviation (IST, CST, EST, PDT, CET, JST, AEST)…', cols: 'ABBR              OFFSET              FULL NAME (DISAMBIGUATED)',
  rows: [
    ['UTC','UTC+00:00','Coordinated Universal Time'],['GMT','UTC+00:00','Greenwich Mean Time'],
    ['BST','UTC+01:00','British Summer Time (UK DST; also Bangladesh UTC+06:00)'],
    ['CET','UTC+01:00','Central European Time'],['CEST','UTC+02:00','Central European Summer Time'],
    ['EET','UTC+02:00','Eastern European Time'],['EEST','UTC+03:00','Eastern European Summer Time'],
    ['EST','UTC-05:00','Eastern Standard Time (North America)'],['EDT','UTC-04:00','Eastern Daylight Time (North America)'],
    ['CST (US)','UTC-06:00','Central Standard Time (North America; China CST is UTC+08:00)'],
    ['CDT','UTC-05:00','Central Daylight Time (North America)'],['MST','UTC-07:00','Mountain Standard Time'],
    ['MDT','UTC-06:00','Mountain Daylight Time'],['PST','UTC-08:00','Pacific Standard Time'],
    ['PDT','UTC-07:00','Pacific Daylight Time'],['IST (India)','UTC+05:30','India Standard Time (also Irish UTC+01:00, Israel UTC+02:00)'],
    ['SGT','UTC+08:00','Singapore Time'],['JST','UTC+09:00','Japan Standard Time'],
    ['KST','UTC+09:00','Korea Standard Time'],['AEST','UTC+10:00','Australian Eastern Standard Time'],
    ['AEDT','UTC+11:00','Australian Eastern Daylight Time'],['NZST','UTC+12:00','New Zealand Standard Time']
  ], testQuery: 'IST', testExpect: 'India Standard Time'
}));

TOOLS.push({
  meta: { id: 'epoch-ms-diff', name: 'Epoch & timestamp millisecond diff', category: 'Time & Date', icon: 'clock', description: 'Compute exact elapsed milliseconds, seconds, and human duration between two Unix epochs or ISO timestamps.', tags: 'epoch diff latency milliseconds duration timestamp delta profiler', rank: 977, maxInputBytes: 512 },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  function parseTs(raw) {
    const s = raw.trim();
    if (/^[+-]?\\d+$/.test(s)) { const n = Number(s); return Math.abs(n) >= 1e12 ? n : n * 1000; }
    const p = Date.parse(s);
    if (!Number.isFinite(p)) throw new Error(\`Invalid timestamp "\${s}".\`);
    return p;
  }
  function diffTimestamps(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const parts = input.trim().split(/[,\\r\\n]+/).map(s => s.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter two timestamps (Unix ms/s or ISO-8601) separated by comma or newline.');
    const a = parseTs(parts[0]), b = parseTs(parts[1]), diffMs = norm0(b - a), abs = Math.abs(diffMs);
    const d = Math.floor(abs / 86400000), h = Math.floor((abs % 86400000) / 3600000), m = Math.floor((abs % 3600000) / 60000), s = Math.floor((abs % 60000) / 1000), ms = abs % 1000;
    return { startMs: a, endMs: b, diffMs, diffSeconds: norm0(Number((diffMs / 1000).toFixed(3))), human: \`\${diffMs < 0 ? '-' : ''}\${d ? d + 'd ' : ''}\${String(h).padStart(2,'0')}:\${String(m).padStart(2,'0')}:\${String(s).padStart(2,'0')}.\${String(ms).padStart(3,'0')}\` };
  }
  function run(input, mode = 'Summary') { const r = diffTimestamps(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : \`Delta ms : \${r.diffMs.toLocaleString()} ms\\nDelta sec: \${r.diffSeconds} s\\nClock    : \${r.human}\`; }
  return { MAX_INPUT_BYTES, diffTimestamps, run, panelConfig: { sample: '1700000000000\\n1700003661250', modes: ['Summary', 'JSON'], code: true, placeholder: 'Two Unix ms/sec or ISO-8601 timestamps…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { diffTimestamps, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact millisecond deltas between epochs and ISO strings', () => {
  const r = diffTimestamps('1700000000000, 1700003661250');
  assert.equal(r.diffMs, 3661250);
  assert.equal(r.human, '01:01:01.250');
  assert.throws(() => diffTimestamps('only-one'), /Enter two timestamps/);
  assert.throws(() => diffTimestamps('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'stopwatch-lap-math', name: 'Stopwatch lap & split analyzer', category: 'Time & Date', icon: 'clock', description: 'Compute cumulative totals, fastest/slowest lap, and average split from MM:SS.sss lap times offline.', tags: 'stopwatch lap split running track fastest average time math', rank: 978, maxInputBytes: 16384 },
  core: `  const MAX_INPUT_BYTES = 16384;
  const enc = new TextEncoder();
  function parseLapMs(s) {
    const m = /^(?:(\\d+):)?([0-5]?\\d):([0-5]?\\d(?:\\.\\d{1,3})?)$/.exec(s.trim());
    if (m) return Math.round(((m[1] ? +m[1] * 3600 : 0) + +m[2] * 60 + +m[3]) * 1000);
    if (/^\\d+(?:\\.\\d{1,3})?$/.test(s.trim())) return Math.round(Number(s.trim()) * 1000);
    throw new Error(\`Invalid lap time "\${s}". Use MM:SS.ss or seconds.\`);
  }
  const fmtMs = ms => { const a = Math.round(ms), m = Math.floor(a / 60000), s = Math.floor((a % 60000) / 1000), rem = a % 1000; return \`\${String(m).padStart(2,'0')}:\${String(s).padStart(2,'0')}.\${String(rem).padStart(3,'0')}\`; };
  function analyzeLaps(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 16,384 byte limit.');
    const lines = input.split(/[,\\r\\n]+/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter lap times (e.g., 01:12.40, 01:10.85, 01:14.10).');
    const laps = lines.map(parseLapMs);
    const totalMs = laps.reduce((a, b) => a + b, 0);
    const avgMs = totalMs / laps.length, minMs = Math.min(...laps), maxMs = Math.max(...laps);
    let cum = 0;
    const rows = laps.map((ms, i) => { cum += ms; return { lap: i + 1, split: fmtMs(ms), cumulative: fmtMs(cum), ms }; });
    return { count: laps.length, total: fmtMs(totalMs), average: fmtMs(avgMs), fastest: fmtMs(minMs), slowest: fmtMs(maxMs), rows };
  }
  function run(input, mode = 'Table') {
    const r = analyzeLaps(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`Laps: \${r.count} | Total: \${r.total} | Avg: \${r.average} | Best: \${r.fastest} | Slowest: \${r.slowest}\`, '', 'LAP  SPLIT      CUMULATIVE', ...r.rows.map(x => \`#\${String(x.lap).padStart(2)}  \${x.split}  \${x.cumulative}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, analyzeLaps, run, panelConfig: { sample: '01:12.40\\n01:10.85\\n01:11.90\\n01:09.60', modes: ['Table', 'JSON'], code: true, placeholder: 'One lap time per line (MM:SS.ss or seconds)…', limitText: 'Up to 16,384 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeLaps, MAX_INPUT_BYTES } = require('./core.js');
test('computes lap totals, averages, and cumulative splits accurately', () => {
  const r = analyzeLaps('01:00.00, 01:10.00, 01:20.00');
  assert.equal(r.total, '03:30.000');
  assert.equal(r.average, '01:10.000');
  assert.equal(r.fastest, '01:00.000');
  assert.throws(() => analyzeLaps('bad'), /Invalid lap time/);
  assert.throws(() => analyzeLaps('01:00\\n'.repeat(3000)), /16,384 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'pace-split-table', name: 'Running race pace split table (5K–Marathon)', category: 'Time & Date', icon: 'clock', description: 'Generate projected finish times (1K, 5K, 10K, Half, Marathon) from a target min/km or min/mi pace.', tags: 'running pace split table 5k 10k half marathon km mile finish time', rank: 979, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const DISTS = [['1 km',1],['1 mile',1.609344],['5K',5],['10K',10],['Half Marathon',21.0975],['Marathon',42.195]];
  const enc = new TextEncoder();
  const fmt = sec => { const a = Math.round(sec), h = Math.floor(a/3600), m = Math.floor((a%3600)/60), s = a%60; return h ? \`\${h}:\${String(m).padStart(2,'0')}:\${String(s).padStart(2,'0')}\` : \`\${m}:\${String(s).padStart(2,'0')}\`; };
  function buildPaceTable(input, mode = 'min/km') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\\d{1,2}):([0-5]\\d)$/.exec(input.trim());
    if (!m) throw new Error('Enter pace as MM:SS (e.g., 5:00 for 5:00 min/km or 8:00 min/mi).');
    const paceSec = +m[1] * 60 + +m[2];
    if (paceSec < 120 || paceSec > 1800) throw new Error('Pace must be between 2:00 and 30:00.');
    const secPerKm = mode === 'min/mi' ? paceSec / 1.609344 : paceSec;
    const kmh = Number((3600 / secPerKm).toFixed(2)), mph = Number((kmh / 1.609344).toFixed(2));
    const splits = DISTS.map(([label, km]) => ({ distance: label, km, finishTime: fmt(secPerKm * km) }));
    return { pacePerKm: fmt(secPerKm), pacePerMile: fmt(secPerKm * 1.609344), speedKmh: kmh, speedMph: mph, splits };
  }
  function run(input, mode = 'min/km') {
    const r = buildPaceTable(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`Pace: \${r.pacePerKm}/km (\${r.pacePerMile}/mi) · Speed: \${r.speedKmh} km/h (\${r.speedMph} mph)\`, '', ...r.splits.map(s => \`\${s.distance.padEnd(15)} \${s.finishTime}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, buildPaceTable, run, panelConfig: { sample: '5:00', modes: ['min/km', 'min/mi', 'JSON'], code: true, placeholder: 'Target pace MM:SS (e.g., 5:00 or 8:00)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPaceTable, MAX_INPUT_BYTES } = require('./core.js');
test('computes accurate 5K, 10K, Half, and Marathon projections', () => {
  const r = buildPaceTable('5:00', 'min/km');
  assert.equal(r.speedKmh, 12);
  assert.equal(r.splits.find(s => s.distance === '10K').finishTime, '50:00');
  assert.throws(() => buildPaceTable('0:30'), /between 2:00 and 30:00/);
  assert.throws(() => buildPaceTable('5'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'bpm-to-ms-delay', name: 'BPM to audio delay ms & LFO Hz', category: 'Time & Date', icon: 'clock', description: 'Calculate exact note delay milliseconds (whole to 1/32, dotted, triplet) and LFO Hz from music BPM.', tags: 'bpm delay ms audio music daw reverb lfo hz tempo note', rank: 980, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const NOTES = [['1/1 (Whole)',4],['1/2 (Half)',2],['1/4 (Quarter)',1],['1/8 (Eighth)',0.5],['1/16 (Sixteenth)',0.25],['1/32',0.125]];
  function calcBpmDelay(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const bpm = Number(input.trim());
    if (!Number.isFinite(bpm) || bpm < 20 || bpm > 400) throw new Error('BPM must be between 20 and 400.');
    const qMs = 60000 / bpm;
    const rows = NOTES.map(([label, beats]) => {
      const straight = Number((qMs * beats).toFixed(2));
      const dotted = Number((straight * 1.5).toFixed(2));
      const triplet = Number((straight * (2 / 3)).toFixed(2));
      return { note: label, straightMs: straight, dottedMs: dotted, tripletMs: triplet, hz: Number((1000 / straight).toFixed(3)) };
    });
    return { bpm, quarterNoteMs: Number(qMs.toFixed(2)), rows };
  }
  function run(input, mode = 'Table') {
    const r = calcBpmDelay(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`Tempo: \${r.bpm} BPM (1 beat = \${r.quarterNoteMs} ms)\`, '', 'NOTE              STRAIGHT     DOTTED     TRIPLET     LFO HZ', ...r.rows.map(x => \`\${x.note.padEnd(16)}  \${String(x.straightMs+' ms').padStart(9)}  \${String(x.dottedMs+' ms').padStart(9)}  \${String(x.tripletMs+' ms').padStart(9)}  \${String(x.hz+' Hz').padStart(8)}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, calcBpmDelay, run, panelConfig: { sample: '120', modes: ['Table', 'JSON'], code: true, placeholder: 'Tempo in BPM (20–400, e.g., 120 or 128)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { calcBpmDelay, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact straight, dotted, and triplet ms delays for 120 BPM', () => {
  const r = calcBpmDelay('120');
  assert.equal(r.quarterNoteMs, 500);
  const q = r.rows.find(x => x.note.includes('1/4'));
  assert.equal(q.dottedMs, 750);
  assert.equal(q.hz, 2);
  assert.throws(() => calcBpmDelay('10'), /between 20 and 400/);
  assert.throws(() => calcBpmDelay('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'video-timecode-calc', name: 'SMPTE video timecode ↔ frames converter', category: 'Time & Date', icon: 'clock', description: 'Convert non-drop-frame SMPTE HH:MM:SS:FF timecodes to frame counts and seconds across 24/25/30/60 fps.', tags: 'smpte timecode video frames fps 24 25 30 60 editing convert', rank: 981, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function convertTimecode(input, mode = '24 fps') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const fps = mode === '60 fps' ? 60 : mode === '30 fps' ? 30 : mode === '25 fps' ? 25 : 24;
    const s = input.trim();
    let totalFrames;
    const tc = /^(\\d{1,3}):([0-5]\\d):([0-5]\\d):(\\d{1,2})$/.exec(s);
    if (tc) {
      const f = +tc[4];
      if (f >= fps) throw new Error(\`Frame number \${f} must be < \${fps} for \${fps} fps.\`);
      totalFrames = ((+tc[1] * 3600 + +tc[2] * 60 + +tc[3]) * fps) + f;
    } else if (/^\\d+$/.test(s)) {
      totalFrames = Number(s);
      if (!Number.isSafeInteger(totalFrames) || totalFrames > 1e9) throw new Error('Frame count out of range.');
    } else throw new Error('Enter SMPTE timecode HH:MM:SS:FF (e.g., 00:01:30:12) or integer frame count.');
    const f = totalFrames % fps, totSec = Math.floor(totalFrames / fps);
    const h = Math.floor(totSec / 3600), mn = Math.floor((totSec % 3600) / 60), sc = totSec % 60;
    const p = n => String(n).padStart(2, '0');
    return { fps, timecode: \`\${p(h)}:\${p(mn)}:\${p(sc)}:\${p(f)}\`, totalFrames, exactSeconds: Number((totalFrames / fps).toFixed(4)) };
  }
  function run(input, mode = '24 fps') { const r = convertTimecode(input, mode); return \`Timecode (NDF): \${r.timecode} @ \${r.fps} fps\\nTotal frames  : \${r.totalFrames.toLocaleString()}\\nDuration      : \${r.exactSeconds} s\`; }
  return { MAX_INPUT_BYTES, convertTimecode, run, panelConfig: { sample: '00:01:30:12', modes: ['24 fps', '25 fps', '30 fps', '60 fps'], code: true, placeholder: 'HH:MM:SS:FF or total frame count…', limitText: 'Up to 256 bytes · Non-drop-frame', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { convertTimecode, MAX_INPUT_BYTES } = require('./core.js');
test('converts SMPTE NDF timecode and frame counts bidirectionally', () => {
  assert.equal(convertTimecode('00:01:30:12', '24 fps').totalFrames, 2172);
  assert.equal(convertTimecode('2172', '24 fps').timecode, '00:01:30:12');
  assert.throws(() => convertTimecode('00:00:00:24', '24 fps'), /must be < 24/);
  assert.throws(() => convertTimecode('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'audio-samples-time', name: 'Audio samples ↔ time & PCM size', category: 'Time & Date', icon: 'clock', description: 'Convert audio sample counts to milliseconds/seconds and estimate uncompressed stereo PCM size.', tags: 'audio samples sample rate 44100 48000 pcm wav dsp time latency', rank: 982, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function convertSamples(input, mode = '48 kHz') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const rate = mode === '96 kHz' ? 96000 : mode === '44.1 kHz' ? 44100 : 48000;
    const s = input.trim().toLowerCase();
    let samples;
    const tm = /^(\\d+(?:\\.\\d+)?)\\s*(ms|s|sec)$/.exec(s);
    if (tm) { const v = Number(tm[1]); samples = Math.round((tm[2] === 'ms' ? v / 1000 : v) * rate); }
    else if (/^\\d+$/.test(s)) { samples = Number(s); }
    else throw new Error('Enter sample count (e.g., 48000) or duration (e.g., 10ms, 2.5s).');
    if (!Number.isSafeInteger(samples) || samples < 0 || samples > 1e11) throw new Error('Sample count out of range.');
    const sec = samples / rate, ms = sec * 1000;
    return { sampleRateHz: rate, samples, seconds: Number(sec.toFixed(6)), milliseconds: Number(ms.toFixed(3)), stereo16BitBytes: samples * 4, stereo24BitBytes: samples * 6 };
  }
  function run(input, mode = '48 kHz') {
    const r = convertSamples(input, mode);
    return [\`Sample rate : \${r.sampleRateHz.toLocaleString()} Hz\`, \`Samples     : \${r.samples.toLocaleString()}\`, \`Duration    : \${r.seconds} s (\${r.milliseconds} ms)\`, \`Stereo PCM  : \${(r.stereo16BitBytes/1024).toFixed(2)} KiB (16-bit) · \${(r.stereo24BitBytes/1024).toFixed(2)} KiB (24-bit)\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, convertSamples, run, panelConfig: { sample: '512', modes: ['48 kHz', '44.1 kHz', '96 kHz'], code: true, placeholder: 'Sample count (512, 48000) or time (10ms, 2.5s)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { convertSamples, MAX_INPUT_BYTES } = require('./core.js');
test('converts DSP sample counts and ms latency accurately', () => {
  assert.equal(convertSamples('48000', '48 kHz').seconds, 1);
  assert.equal(convertSamples('10ms', '48 kHz').samples, 480);
  assert.throws(() => convertSamples('abc'), /Enter sample count/);
  assert.throws(() => convertSamples('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'playback-speed-time', name: 'Video & podcast playback speed calculator', category: 'Time & Date', icon: 'clock', description: 'Calculate exact watch/listen duration and time saved at 1.25x, 1.5x, 1.75x, 2x, or custom speeds.', tags: 'playback speed video podcast lecture 1.5x 2x time saved duration', rank: 983, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const fmt = s => { const a = Math.round(s), h = Math.floor(a/3600), m = Math.floor((a%3600)/60), sc = a%60; return \`\${String(h).padStart(2,'0')}:\${String(m).padStart(2,'0')}:\${String(sc).padStart(2,'0')}\`; };
  function parseDur(s) {
    const m = /^(?:(\\d+):)?([0-5]?\\d):([0-5]?\\d)$/.exec(s.trim());
    if (m) return (m[1] ? +m[1] * 3600 : 0) + +m[2] * 60 + +m[3];
    const mn = /^(\\d+(?:\\.\\d+)?)\\s*m(?:in)?$/i.exec(s.trim());
    if (mn) return Math.round(Number(mn[1]) * 60);
    throw new Error('Use HH:MM:SS, MM:SS, or "90m" (optional ", 1.5x").');
  }
  function calcPlayback(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/[,\\s]+/).filter(Boolean);
    const durSec = parseDur(parts[0] || '');
    const customSpeed = parts[1] ? Number(parts[1].replace(/x$/i, '')) : null;
    if (customSpeed !== null && (!Number.isFinite(customSpeed) || customSpeed < 0.25 || customSpeed > 8)) throw new Error('Speed must be between 0.25x and 8x.');
    const speeds = customSpeed ? [customSpeed] : [1.25, 1.5, 1.75, 2, 2.5];
    const rows = speeds.map(sp => { const adj = durSec / sp; return { speed: sp + 'x', adjusted: fmt(adj), saved: fmt(Math.max(0, durSec - adj)), savedSeconds: Math.round(durSec - adj) }; });
    return { original: fmt(durSec), originalSeconds: durSec, rows };
  }
  function run(input, mode = 'Table') {
    const r = calcPlayback(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`Original length: \${r.original}\`, '', 'SPEED  NEW TIME   TIME SAVED', ...r.rows.map(x => \`\${x.speed.padEnd(5)}  \${x.adjusted}   \${x.saved}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, calcPlayback, run, panelConfig: { sample: '01:30:00', modes: ['Table', 'JSON'], code: true, placeholder: 'Duration HH:MM:SS or 90m (optional ", 1.5x")…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { calcPlayback, MAX_INPUT_BYTES } = require('./core.js');
test('computes playback duration and time saved accurately', () => {
  const r = calcPlayback('01:30:00, 1.5x');
  assert.equal(r.rows[0].adjusted, '01:00:00');
  assert.equal(r.rows[0].saved, '00:30:00');
  assert.throws(() => calcPlayback('01:00:00, 10x'), /between 0.25x and 8x/);
  assert.throws(() => calcPlayback('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'sleep-bedtime-calc', name: '90-minute REM sleep bedtime planner', category: 'Time & Date', icon: 'clock', description: 'Calculate optimal 90-minute sleep cycle bedtimes from a target wake-up time (with fall-asleep buffer).', tags: 'sleep bedtime wake up 90 minute rem cycle circadian calculator', rank: 984, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const fmtHm = m => { const x = ((m % 1440) + 1440) % 1440; return \`\${String(Math.floor(x / 60)).padStart(2,'0')}:\${String(x % 60).padStart(2,'0')}\`; };
  function planBedtimes(input, mode = 'Wake-up → Bedtimes') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/[,\\s]+/).filter(Boolean);
    const tm = /^(\\d{1,2}):(\\d{2})$/.exec(parts[0] || '');
    if (!tm || +tm[1] > 23 || +tm[2] > 59) throw new Error('Enter time as HH:MM (00:00–23:59), optional ", latencyMin" (default 15).');
    const baseMin = +tm[1] * 60 + +tm[2], latency = parts[1] !== undefined ? Number(parts[1]) : 15;
    if (!Number.isInteger(latency) || latency < 0 || latency > 90) throw new Error('Fall-asleep buffer must be 0–90 minutes.');
    const forward = mode === 'Bedtime → Wake-up times';
    const options = [6, 5, 4, 3].map(c => {
      const sleepMin = c * 90;
      const t = forward ? baseMin + latency + sleepMin : baseMin - latency - sleepMin;
      return { cycles: c, sleepHours: Number((sleepMin / 60).toFixed(1)), time: fmtHm(t), recommended: c === 5 || c === 6 };
    });
    return { mode, inputTime: fmtHm(baseMin), fallAsleepMinutes: latency, options };
  }
  function run(input, mode = 'Wake-up → Bedtimes') {
    const r = planBedtimes(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`\${r.mode} (base \${r.inputTime}, \${r.fallAsleepMinutes}m fall-asleep buffer):\`, '', ...r.options.map(o => \`  \${o.time}  —  \${o.cycles} cycles (\${o.sleepHours}h sleep)\${o.recommended ? '  ★ recommended' : ''}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, planBedtimes, run, panelConfig: { sample: '06:30, 15', modes: ['Wake-up → Bedtimes', 'Bedtime → Wake-up times', 'JSON'], code: true, placeholder: 'HH:MM[, fallAsleepMin] (e.g., 06:30, 15)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { planBedtimes, MAX_INPUT_BYTES } = require('./core.js');
test('plans 90-minute sleep cycle bedtimes across midnight wraparound', () => {
  const r = planBedtimes('06:30, 15', 'Wake-up → Bedtimes');
  assert.equal(r.options.find(o => o.cycles === 5).time, '22:45');
  assert.equal(r.options.find(o => o.cycles === 6).time, '21:15');
  assert.throws(() => planBedtimes('25:00'), /Enter time as HH:MM/);
  assert.throws(() => planBedtimes('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'year-progress-pct', name: 'Year progress percentage & bar', category: 'Time & Date', icon: 'clock', description: 'Compute exact calendar year completion percentage, ASCII progress bar, and remaining days offline.', tags: 'year progress percentage bar calendar days elapsed remaining leap', rank: 985, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function calcYearProgress(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const now = new Date();
    const s = input.trim() || fmtIso(utcMs(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const d = parseIsoDate(s, 'Date');
    const total = isLeap(d.y) ? 366 : 365;
    const elapsed = Math.round((d.ms - utcMs(d.y, 0, 1)) / MS_PER_DAY) + 1;
    const pct = Number(((elapsed / total) * 100).toFixed(2));
    const filled = Math.round((pct / 100) * 20);
    const bar = '[' + '#'.repeat(filled) + '-'.repeat(20 - filled) + ']';
    return { date: fmtIso(d.ms), year: d.y, dayOfYear: elapsed, totalDays: total, daysRemaining: total - elapsed, percentComplete: pct, bar };
  }
  function run(input, mode = 'Progress') { const r = calcYearProgress(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : \`\${r.year} Progress: \${r.bar} \${r.percentComplete}%\\nDate         : \${r.date} (day \${r.dayOfYear}/\${r.totalDays})\\nRemaining    : \${r.daysRemaining} day(s)\`; }
  return { MAX_INPUT_BYTES, calcYearProgress, run, panelConfig: { sample: '2026-07-02', modes: ['Progress', 'JSON'], code: true, placeholder: 'YYYY-MM-DD (leave blank for UTC today)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { calcYearProgress, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact year progress percentage for leap and common years', () => {
  assert.equal(calcYearProgress('2026-12-31').percentComplete, 100);
  assert.equal(calcYearProgress('2024-07-01').dayOfYear, 183);
  assert.equal(calcYearProgress('2024-07-01').percentComplete, 50);
  assert.throws(() => calcYearProgress('2025-02-29'), /valid calendar date/);
  assert.throws(() => calcYearProgress('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

// ===================== IMAGES TOOLS (Ranks 986-1000) =====================

TOOLS.push(makeRefTable({
  id: 'aspect-ratio-list', name: 'Standard display & video aspect ratios', category: 'Images', icon: 'image', rank: 986,
  description: 'Search common photo, video, cinema, and monitor aspect ratios with exact pixel resolutions offline.',
  tags: 'aspect ratio 16:9 4:3 21:9 9:16 1:1 resolution display video cinema', sample: '16:9',
  placeholder: 'Search ratio or format (16:9, 9:16, 4:3, cinema, 4K, ultrawide)…', cols: 'RATIO             DECIMAL / EXAMPLE   COMMON USE',
  rows: [
    ['1:1','1.000 · 1080×1080','Square social posts, avatars, album art'],
    ['4:3','1.333 · 1600×1200','Classic photography, iPad, presentations'],
    ['3:2','1.500 · 6000×4000','35mm DSLR / mirrorless full-frame photos'],
    ['16:10','1.600 · 2560×1600','Productivity laptops & studio monitors'],
    ['16:9','1.778 · 1920×1080','HD / 4K UHD (3840×2160) standard widescreen'],
    ['1.85:1','1.850 · 1998×1080','DCI Flat theatrical cinema'],
    ['21:9 (64:27)','2.370 · 3440×1440','Ultrawide desktop monitors'],
    ['2.39:1','2.390 · 2048×858','Anamorphic CinemaScope widescreen'],
    ['4:5','0.800 · 1080×1350','Vertical portrait feed posts'],
    ['9:16','0.563 · 1080×1920','Vertical mobile video (Reels/Shorts/Stories)']
  ], testQuery: '3:2', testExpect: 'DSLR'
}));

TOOLS.push(makeRefTable({
  id: 'photo-print-sizes', name: 'Photo print sizes & 300 DPI pixel chart', category: 'Images', icon: 'image', rank: 987,
  description: 'Look up standard photo print sizes (4×6 to 24×36, A4, A3) with required 300 DPI pixel dimensions.',
  tags: 'photo print size 4x6 8x10 a4 a3 300 dpi pixels inches mm chart', sample: '8x10',
  placeholder: 'Search print size (4x6, 8x10, A4, A3, poster)…', cols: 'PRINT SIZE        300 DPI PIXELS      DIMENSIONS (MM) & RATIO',
  rows: [
    ['4×6 in','1200 × 1800 px','102 × 152 mm (3:2 standard photo)'],
    ['5×7 in','1500 × 2100 px','127 × 178 mm (5:7 portrait frame)'],
    ['8×10 in','2400 × 3000 px','203 × 254 mm (4:5 classic portrait)'],
    ['8×12 in','2400 × 3600 px','203 × 305 mm (3:2 uncropped DSLR)'],
    ['11×14 in','3300 × 4200 px','279 × 356 mm (gallery print)'],
    ['12×18 in','3600 × 5400 px','305 × 457 mm (3:2 medium poster)'],
    ['16×20 in','4800 × 6000 px','406 × 508 mm (4:5 wall art)'],
    ['24×36 in','7200 × 10800 px','610 × 914 mm (2:3 large poster)'],
    ['A5 (ISO)','1748 × 2480 px','148 × 210 mm (1:√2)'],
    ['A4 (ISO)','2480 × 3508 px','210 × 297 mm (1:√2 standard sheet)'],
    ['A3 (ISO)','3508 × 4961 px','297 × 420 mm (1:√2 large sheet)']
  ], testQuery: 'A4', testExpect: '2480'
}));

TOOLS.push(makeRefTable({
  id: 'social-image-sizes', name: 'Open Graph & social image sizes reference', category: 'Images', icon: 'image', rank: 988,
  description: 'Look up recommended Open Graph, Twitter/X, YouTube, LinkedIn, and Instagram image pixel sizes offline.',
  tags: 'social media image size open graph og twitter youtube linkedin instagram banner', sample: 'Open Graph',
  placeholder: 'Search platform (Open Graph, YouTube, LinkedIn, Instagram, X)…', cols: 'PLACEMENT         DIMENSIONS          RATIO & NOTES',
  rows: [
    ['Open Graph (OG)','1200 × 630 px','1.91:1 · Universal link preview card'],
    ['X / Twitter Card','1200 × 628 px','1.91:1 · summary_large_image'],
    ['X / Twitter Banner','1500 × 500 px','3:1 · Profile header'],
    ['YouTube Thumbnail','1280 × 720 px','16:9 · Min 640px wide, < 2 MB'],
    ['YouTube Banner','2560 × 1440 px','16:9 · Safe center area 1546×423'],
    ['Instagram Square','1080 × 1080 px','1:1 · Classic feed square'],
    ['Instagram Portrait','1080 × 1350 px','4:5 · Max vertical feed visibility'],
    ['Instagram Story','1080 × 1920 px','9:16 · Leave 250px top/bottom safe zone'],
    ['LinkedIn Post','1200 × 627 px','1.91:1 · Link/article share'],
    ['LinkedIn Cover','1584 × 396 px','4:1 · Personal profile banner']
  ], testQuery: 'YouTube Thumbnail', testExpect: '1280 × 720'
}));

TOOLS.push({
  meta: { id: 'svg-circle-path', name: 'SVG circle/ellipse to <path d>', category: 'Images', icon: 'image', description: 'Convert an SVG <circle> or <ellipse> (cx, cy, rx[, ry]) into an exact two-arc <path d="...">.', tags: 'svg circle ellipse to path d arc geometry vector convert', rank: 989, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const f = n => String(n === 0 ? 0 : Number(n.toFixed(4)));
  function circleToPath(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const nums = input.trim().split(/[,\\s]+/).filter(Boolean).map(Number);
    if (nums.length < 3 || nums.length > 4 || nums.some(n => !Number.isFinite(n))) throw new Error('Enter "cx, cy, r" or "cx, cy, rx, ry" (e.g., 50, 50, 40).');
    const [cx, cy, rx] = nums, ry = nums[3] ?? rx;
    if (rx <= 0 || ry <= 0) throw new Error('Radius must be strictly positive.');
    const d = \`M \${f(cx - rx)} \${f(cy)} a \${f(rx)} \${f(ry)} 0 1 0 \${f(rx * 2)} 0 a \${f(rx)} \${f(ry)} 0 1 0 \${f(-rx * 2)} 0 Z\`;
    return { cx, cy, rx, ry, d, pathTag: \`<path d="\${d}"/>\` };
  }
  function run(input, mode = 'Path tag') { const r = circleToPath(input); return mode === 'd attribute only' ? r.d : r.pathTag; }
  return { MAX_INPUT_BYTES, circleToPath, run, panelConfig: { sample: '50, 50, 40', modes: ['Path tag', 'd attribute only'], code: true, placeholder: 'cx, cy, r (or cx, cy, rx, ry)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { circleToPath, MAX_INPUT_BYTES } = require('./core.js');
test('converts circle and ellipse geometry to exact SVG arc path', () => {
  assert.equal(circleToPath('50, 50, 40').d, 'M 10 50 a 40 40 0 1 0 80 0 a 40 40 0 1 0 -80 0 Z');
  assert.throws(() => circleToPath('50, 50, 0'), /strictly positive/);
  assert.throws(() => circleToPath('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'svg-rect-path', name: 'SVG rounded <rect> to <path d>', category: 'Images', icon: 'image', description: 'Convert an SVG rectangle (x, y, width, height[, rx]) into an exact rounded-corner <path d="...">.', tags: 'svg rect rounded rectangle to path d geometry vector convert', rank: 990, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const f = n => String(n === 0 ? 0 : Number(n.toFixed(4)));
  function rectToPath(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const nums = input.trim().split(/[,\\s]+/).filter(Boolean).map(Number);
    if (nums.length < 4 || nums.length > 5 || nums.some(n => !Number.isFinite(n))) throw new Error('Enter "x, y, width, height[, radius]" (e.g., 10, 10, 100, 60, 8).');
    const [x, y, w, h] = nums, rRaw = nums[4] ?? 0;
    if (w <= 0 || h <= 0) throw new Error('Width and height must be positive.');
    if (rRaw < 0) throw new Error('Corner radius cannot be negative.');
    const r = Math.min(rRaw, w / 2, h / 2);
    const d = r === 0
      ? \`M \${f(x)} \${f(y)} h \${f(w)} v \${f(h)} h \${f(-w)} Z\`
      : \`M \${f(x+r)} \${f(y)} h \${f(w-2*r)} a \${f(r)} \${f(r)} 0 0 1 \${f(r)} \${f(r)} v \${f(h-2*r)} a \${f(r)} \${f(r)} 0 0 1 \${f(-r)} \${f(r)} h \${f(-(w-2*r))} a \${f(r)} \${f(r)} 0 0 1 \${f(-r)} \${f(-r)} v \${f(-(h-2*r))} a \${f(r)} \${f(r)} 0 0 1 \${f(r)} \${f(-r)} Z\`;
    return { x, y, w, h, r, d, pathTag: \`<path d="\${d}"/>\` };
  }
  function run(input, mode = 'Path tag') { const r = rectToPath(input); return mode === 'd attribute only' ? r.d : r.pathTag; }
  return { MAX_INPUT_BYTES, rectToPath, run, panelConfig: { sample: '10, 10, 100, 60, 8', modes: ['Path tag', 'd attribute only'], code: true, placeholder: 'x, y, width, height[, cornerRadius]…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { rectToPath, MAX_INPUT_BYTES } = require('./core.js');
test('converts sharp and rounded SVG rects into clamped path d strings', () => {
  assert.equal(rectToPath('0, 0, 100, 50, 0').d, 'M 0 0 h 100 v 50 h -100 Z');
  assert.equal(rectToPath('0, 0, 40, 20, 99').r, 10);
  assert.throws(() => rectToPath('0, 0, -10, 20'), /must be positive/);
  assert.throws(() => rectToPath('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'svg-polygon-gen', name: 'SVG regular polygon & star generator', category: 'Images', icon: 'image', description: 'Generate clean standalone SVG regular polygons (triangle to 24-gon) and star shapes offline.', tags: 'svg polygon hexagon octagon star points vector generator', rank: 991, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const f = n => String(n === 0 ? 0 : Number(n.toFixed(2)));
  function buildSvgPolygon(input, mode = 'Regular polygon') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const nums = input.trim() ? input.trim().split(/[,\\s]+/).filter(Boolean).map(Number) : [6, 45];
    const sides = nums[0], radius = nums[1] ?? 45, inner = nums[2] ?? radius * 0.45;
    if (!Number.isInteger(sides) || sides < 3 || sides > 24) throw new Error('Sides/points must be an integer between 3 and 24.');
    if (!Number.isFinite(radius) || radius < 5 || radius > 500) throw new Error('Radius must be between 5 and 500.');
    const cx = radius + 5, cy = radius + 5, size = Math.ceil((radius + 5) * 2), pts = [];
    const total = mode === 'Star' ? sides * 2 : sides;
    for (let i = 0; i < total; i++) {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / total;
      const r = mode === 'Star' && i % 2 === 1 ? inner : radius;
      pts.push(\`\${f(cx + r * Math.cos(ang))},\${f(cy + r * Math.sin(ang))}\`);
    }
    return \`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 \${size} \${size}" width="\${size}" height="\${size}">\\n  <polygon points="\${pts.join(' ')}" fill="#3b82f6"/>\\n</svg>\`;
  }
  return { MAX_INPUT_BYTES, buildSvgPolygon, panelConfig: { sample: '6, 45', modes: ['Regular polygon', 'Star'], code: true, placeholder: 'sides (3-24), radius[, innerRadius]…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildSvgPolygon } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSvgPolygon, MAX_INPUT_BYTES } = require('./core.js');
test('generates valid SVG hexagon and 5-point star markup', () => {
  assert.match(buildSvgPolygon('6, 45', 'Regular polygon'), /<polygon points="/);
  assert.equal(buildSvgPolygon('5, 50, 20', 'Star').match(/,/g).length, 10);
  assert.throws(() => buildSvgPolygon('2, 45'), /between 3 and 24/);
  assert.throws(() => buildSvgPolygon('6'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'svg-wave-gen', name: 'SVG smooth sine wave divider generator', category: 'Images', icon: 'image', description: 'Generate lightweight responsive SVG section wave dividers (width, height, amplitude, cycles) offline.', tags: 'svg wave divider sine curve hero footer section background generator', rank: 992, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const f = n => String(n === 0 ? 0 : Number(n.toFixed(2)));
  function buildSvgWave(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim() ? input.trim().split(/[,\\s]+/).filter(Boolean) : ['1200','120','40','2','#2563eb'];
    const w = Number(parts[0]), h = Number(parts[1] ?? 120), amp = Number(parts[2] ?? 40), cycles = Number(parts[3] ?? 2);
    const fill = parts[4] || '#2563eb';
    if (!Number.isFinite(w) || w < 100 || w > 4000 || !Number.isFinite(h) || h < 20 || h > 1000) throw new Error('Width 100–4000, height 20–1000.');
    if (!Number.isFinite(amp) || amp < 1 || amp > h / 2) throw new Error('Amplitude must be between 1 and height/2.');
    if (!Number.isInteger(cycles) || cycles < 1 || cycles > 8) throw new Error('Cycles must be an integer 1–8.');
    if (!/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(fill)) throw new Error('Fill must be a #RGB or #RRGGBB hex color.');
    const mid = h / 2, segs = cycles * 2, step = w / segs;
    let d = \`M 0 \${f(mid)}\`;
    for (let i = 0; i < segs; i++) {
      const cx = step * (i + 0.5), cy = mid + (i % 2 === 0 ? -amp : amp), ex = step * (i + 1);
      d += \` Q \${f(cx)} \${f(cy)} \${f(ex)} \${f(mid)}\`;
    }
    d += \` L \${f(w)} \${f(h)} L 0 \${f(h)} Z\`;
    return \`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 \${f(w)} \${f(h)}" preserveAspectRatio="none">\\n  <path d="\${d}" fill="\${fill}"/>\\n</svg>\`;
  }
  return { MAX_INPUT_BYTES, buildSvgWave, panelConfig: { sample: '1200, 120, 40, 2, #2563eb', modes: ['SVG wave'], code: true, placeholder: 'width, height, amplitude, cycles, #hexFill…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildSvgWave } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSvgWave, MAX_INPUT_BYTES } = require('./core.js');
test('generates smooth quadratic SVG wave divider markup', () => {
  const svg = buildSvgWave('1200, 120, 40, 2, #2563eb');
  assert.match(svg, /viewBox="0 0 1200 120"/);
  assert.match(svg, /fill="#2563eb"/);
  assert.throws(() => buildSvgWave('1200, 120, 40, 2, red'), /hex color/);
  assert.throws(() => buildSvgWave('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'svg-grid-pattern-gen', name: 'SVG tileable grid & dot pattern', category: 'Images', icon: 'image', description: 'Generate lightweight tileable SVG <pattern> grid or dot backgrounds with exact spacing and stroke.', tags: 'svg pattern grid dots background tileable css wallpaper generator', rank: 993, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function buildSvgGrid(input, mode = 'Line grid') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const p = input.trim() ? input.trim().split(/[,\\s]+/).filter(Boolean) : ['24','1','#cbd5e1'];
    const cell = Number(p[0]), stroke = Number(p[1] ?? 1), color = p[2] || '#cbd5e1';
    if (!Number.isInteger(cell) || cell < 4 || cell > 200) throw new Error('Cell size must be 4–200 px.');
    if (!Number.isFinite(stroke) || stroke <= 0 || stroke > 20) throw new Error('Stroke/radius must be in (0, 20].');
    if (!/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(color)) throw new Error('Color must be #RGB or #RRGGBB.');
    const shape = mode === 'Dot grid'
      ? \`<circle cx="\${cell / 2}" cy="\${cell / 2}" r="\${stroke}" fill="\${color}"/>\`
      : \`<path d="M \${cell} 0 L 0 0 0 \${cell}" fill="none" stroke="\${color}" stroke-width="\${stroke}"/>\`;
    return \`<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">\\n  <defs>\\n    <pattern id="g" width="\${cell}" height="\${cell}" patternUnits="userSpaceOnUse">\\n      \${shape}\\n    </pattern>\\n  </defs>\\n  <rect width="100%" height="100%" fill="url(#g)"/>\\n</svg>\`;
  }
  return { MAX_INPUT_BYTES, buildSvgGrid, panelConfig: { sample: '24, 1, #cbd5e1', modes: ['Line grid', 'Dot grid'], code: true, placeholder: 'cellPx (4-200), strokePx, #hexColor…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildSvgGrid } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSvgGrid, MAX_INPUT_BYTES } = require('./core.js');
test('generates tileable SVG line and dot patterns safely', () => {
  assert.match(buildSvgGrid('24, 1, #cbd5e1', 'Line grid'), /pattern id="g" width="24"/);
  assert.match(buildSvgGrid('16, 2, #64748b', 'Dot grid'), /<circle cx="8" cy="8" r="2"/);
  assert.throws(() => buildSvgGrid('2, 1, #fff'), /4–200/);
  assert.throws(() => buildSvgGrid('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'svg-badge-gen', name: 'Flat SVG README status badge generator', category: 'Images', icon: 'image', description: 'Generate crisp XML-escaped flat SVG status badges (label, value, #color) for READMEs offline.', tags: 'svg badge shields readme flat status label svg generator', rank: 994, maxInputBytes: 512 },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const escXml = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  function buildSvgBadge(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const parts = input.trim().split(/[,|\\r\\n]+/).map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) throw new Error('Enter "label, message[, #hexColor]" (e.g., build, passing, #16a34a).');
    const [label, msg] = parts, color = parts[2] || '#16a34a';
    if (!/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(color)) throw new Error('Color must be #RGB or #RRGGBB.');
    const lw = Math.max(32, label.length * 7 + 14), rw = Math.max(32, msg.length * 7 + 14), tw = lw + rw;
    const lx = Math.round(lw / 2), rx = Math.round(lw + rw / 2);
    return [
      \`<svg xmlns="http://www.w3.org/2000/svg" width="\${tw}" height="20" role="img" aria-label="\${escXml(label)}: \${escXml(msg)}">\`,
      \`  <rect width="\${lw}" height="20" rx="3" fill="#475569"/>\`,
      \`  <rect x="\${lw - 3}" width="\${rw + 3}" height="20" rx="3" fill="\${color}"/>\`,
      \`  <rect x="\${lw - 3}" width="3" height="20" fill="\${color}"/>\`,
      '  <g fill="#fff" text-anchor="middle" font-family="Verdana,sans-serif" font-size="11">',
      \`    <text x="\${lx}" y="14">\${escXml(label)}</text>\`,
      \`    <text x="\${rx}" y="14">\${escXml(msg)}</text>\`,
      '  </g>',
      '</svg>'
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, buildSvgBadge, panelConfig: { sample: 'tools, 1000 offline, #16a34a', modes: ['SVG badge'], code: true, placeholder: 'label, message[, #hexColor]…', limitText: 'Up to 512 bytes · XML-escaped', maxInputBytes: MAX_INPUT_BYTES, run: buildSvgBadge } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSvgBadge, MAX_INPUT_BYTES } = require('./core.js');
test('generates XML-escaped flat SVG badge markup', () => {
  const svg = buildSvgBadge('tests, 100% <pass>, #16a34a');
  assert.match(svg, /100% &lt;pass&gt;/);
  assert.match(svg, /fill="#16a34a"/);
  assert.throws(() => buildSvgBadge('only-label'), /label, message/);
  assert.throws(() => buildSvgBadge('a, ' + 'b'.repeat(MAX_INPUT_BYTES)), /512 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'svg-placeholder-gen', name: 'SVG wireframe placeholder & data URI', category: 'Images', icon: 'image', description: 'Generate lightweight XML-escaped SVG placeholder images and ready-to-use data:image/svg+xml URIs.', tags: 'svg placeholder wireframe mockup data uri img src generator', rank: 995, maxInputBytes: 512 },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  function buildPlaceholder(input, mode = 'SVG markup') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const p = input.trim() ? input.trim().split(/[,\\r\\n]+/).map(s => s.trim()) : ['640x360','#e2e8f0','#475569'];
    const dm = /^(\\d{1,5})\\s*[x×]\\s*(\\d{1,5})$/i.exec(p[0] || '');
    if (!dm) throw new Error('First field must be WxH (e.g., 640x360).');
    const w = +dm[1], h = +dm[2];
    if (w < 16 || h < 16 || w > 8000 || h > 8000) throw new Error('Dimensions must be 16–8,000 px.');
    const bg = p[1] || '#e2e8f0', fg = p[2] || '#475569', text = p[3] || \`\${w} × \${h}\`;
    if (!/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(bg) || !/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(fg)) throw new Error('Colors must be #RGB or #RRGGBB.');
    const fs = Math.max(12, Math.min(48, Math.round(Math.min(w, h) / 10)));
    const svg = \`<svg xmlns="http://www.w3.org/2000/svg" width="\${w}" height="\${h}" viewBox="0 0 \${w} \${h}"><rect width="100%" height="100%" fill="\${bg}"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui,sans-serif" font-size="\${fs}" fill="\${fg}">\${esc(text)}</text></svg>\`;
    if (mode === 'Data URI') return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return svg;
  }
  return { MAX_INPUT_BYTES, buildPlaceholder, panelConfig: { sample: '640x360, #e2e8f0, #475569, Preview 16:9', modes: ['SVG markup', 'Data URI'], code: true, placeholder: 'WxH[, #bg, #fg, customLabel]…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildPlaceholder } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPlaceholder, MAX_INPUT_BYTES } = require('./core.js');
test('generates escaped SVG placeholder markup and data URIs', () => {
  assert.match(buildPlaceholder('640x360, #eee, #333, <Demo>'), /&lt;Demo&gt;/);
  assert.match(buildPlaceholder('320x200', 'Data URI'), /^data:image\\/svg\\+xml;charset=utf-8,/);
  assert.throws(() => buildPlaceholder('10x10'), /16–8,000/);
  assert.throws(() => buildPlaceholder('640x360, #eee, #333, ' + 'a'.repeat(MAX_INPUT_BYTES)), /512 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'image-dpi-scale', name: 'Image pixel & print DPI scaler', category: 'Images', icon: 'image', description: 'Calculate physical print size (inches & cm) from image pixels and DPI, or required pixels for print.', tags: 'image dpi ppi print scale inches cm pixels resolution calculator', rank: 996, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function calcDpiScale(input, mode = 'Pixels → Print size') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\\d+(?:\\.\\d+)?)\\s*[x×,\\s]\\s*(\\d+(?:\\.\\d+)?)(?:\\s*[,@\\s]\\s*(\\d+(?:\\.\\d+)?))?$/.exec(input.trim());
    if (!m) throw new Error('Enter "width x height, dpi" (e.g., 3000x2000, 300).');
    const a = +m[1], b = +m[2], dpi = m[3] ? +m[3] : 300;
    if (a <= 0 || b <= 0 || dpi < 10 || dpi > 4800) throw new Error('Dimensions must be positive and DPI between 10 and 4,800.');
    if (mode === 'Print inches → Pixels') {
      return { dpi, widthIn: a, heightIn: b, widthPx: Math.round(a * dpi), heightPx: Math.round(b * dpi) };
    }
    const wIn = Number((a / dpi).toFixed(2)), hIn = Number((b / dpi).toFixed(2));
    return { dpi, widthPx: Math.round(a), heightPx: Math.round(b), widthIn: wIn, heightIn: hIn, widthCm: Number((wIn * 2.54).toFixed(2)), heightCm: Number((hIn * 2.54).toFixed(2)) };
  }
  function run(input, mode = 'Pixels → Print size') {
    const r = calcDpiScale(input, mode);
    if (mode === 'Print inches → Pixels') return \`At \${r.dpi} DPI: \${r.widthIn} × \${r.heightIn} in requires \${r.widthPx} × \${r.heightPx} px\`;
    return \`At \${r.dpi} DPI: \${r.widthPx} × \${r.heightPx} px prints at \${r.widthIn} × \${r.heightIn} in (\${r.widthCm} × \${r.heightCm} cm)\`;
  }
  return { MAX_INPUT_BYTES, calcDpiScale, run, panelConfig: { sample: '3000x2000, 300', modes: ['Pixels → Print size', 'Print inches → Pixels'], code: true, placeholder: 'width x height, dpi (e.g., 3000x2000, 300)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { calcDpiScale, MAX_INPUT_BYTES } = require('./core.js');
test('converts between pixels and physical print dimensions at target DPI', () => {
  const r = calcDpiScale('3000x2000, 300', 'Pixels → Print size');
  assert.equal(r.widthIn, 10);
  assert.equal(r.heightIn, 6.67);
  assert.equal(calcDpiScale('8x10, 300', 'Print inches → Pixels').widthPx, 2400);
  assert.throws(() => calcDpiScale('100x100, 5'), /between 10 and 4,800/);
  assert.throws(() => calcDpiScale('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'video-bitrate-size', name: 'Video bitrate & file size calculator', category: 'Images', icon: 'image', description: 'Estimate MP4/MKV video file size from video + audio bitrates and duration, or target bitrate for size.', tags: 'video bitrate file size mbps kbps mp4 streaming storage calculator', rank: 997, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function calcVideoSize(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const p = input.trim().split(/[,\\s]+/).filter(Boolean).map(Number);
    if (p.length < 2 || p.length > 3 || p.some(n => !Number.isFinite(n))) throw new Error('Enter "videoMbps, durationMinutes[, audioKbps]" (e.g., 8, 10, 128).');
    const vMbps = p[0], mins = p[1], aKbps = p[2] ?? 128;
    if (vMbps <= 0 || vMbps > 2000 || mins <= 0 || mins > 10000 || aKbps < 0 || aKbps > 10000) throw new Error('Parameters out of valid range.');
    const sec = mins * 60;
    const totalBps = vMbps * 1e6 + aKbps * 1000;
    const bytes = (totalBps / 8) * sec;
    return { videoMbps: vMbps, audioKbps: aKbps, durationMinutes: mins, totalMbDecimal: Number((bytes / 1e6).toFixed(2)), totalMiB: Number((bytes / 1048576).toFixed(2)), totalGiB: Number((bytes / 1073741824).toFixed(3)) };
  }
  function run(input, mode = 'Estimate') { const r = calcVideoSize(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : \`Bitrate  : \${r.videoMbps} Mbps video + \${r.audioKbps} kbps audio\\nDuration : \${r.durationMinutes} min\\nEst. size: \${r.totalMbDecimal} MB (\${r.totalMiB} MiB · \${r.totalGiB} GiB)\`; }
  return { MAX_INPUT_BYTES, calcVideoSize, run, panelConfig: { sample: '8, 10, 128', modes: ['Estimate', 'JSON'], code: true, placeholder: 'videoMbps, durationMin[, audioKbps] (e.g., 8, 10, 128)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { calcVideoSize, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact video + audio file size estimates', () => {
  const r = calcVideoSize('8, 10, 0');
  assert.equal(r.totalMbDecimal, 600);
  assert.throws(() => calcVideoSize('0, 10'), /out of valid range/);
  assert.throws(() => calcVideoSize('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: { id: 'gif-frame-budget', name: 'Animated GIF frame & size budgeter', category: 'Images', icon: 'image', description: 'Calculate total frames, frame delay ms, and estimated animated GIF vs WebP/MP4 size offline.', tags: 'gif animation fps frames delay size budget webp mp4 calculator', rank: 998, maxInputBytes: 256 },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function calcGifBudget(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\\d{2,4})\\s*[x×]\\s*(\\d{2,4})\\s*[,\\s]+(\\d+(?:\\.\\d+)?)\\s*[,\\s]+(\\d+(?:\\.\\d+)?)$/.exec(input.trim());
    if (!m) throw new Error('Enter "WxH, fps, durationSeconds" (e.g., 480x270, 15, 5).');
    const w = +m[1], h = +m[2], fps = +m[3], sec = +m[4];
    if (w < 16 || h < 16 || w > 2048 || h > 2048 || fps < 1 || fps > 50 || sec <= 0 || sec > 120) throw new Error('GIF bounds: 16–2048 px, 1–50 fps, 0.1–120 s.');
    const frames = Math.round(fps * sec), delayMs = Math.round(1000 / fps);
    const gifKb = Math.round((w * h * frames * 0.22) / 1024); // ~0.22 bytes/px compressed LZW average
    const webpKb = Math.round(gifKb * 0.35), mp4Kb = Math.round(gifKb * 0.15);
    return { dimensions: \`\${w}×\${h}\`, fps, durationSec: sec, totalFrames: frames, frameDelayMs: delayMs, estGifKiB: gifKb, estAnimatedWebpKiB: webpKb, estMp4KiB: mp4Kb };
  }
  function run(input, mode = 'Budget') { const r = calcGifBudget(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : \`GIF specs: \${r.dimensions} @ \${r.fps} fps × \${r.durationSec}s = \${r.totalFrames} frames (\${r.frameDelayMs} ms/frame)\\nEst. GIF : ~\${r.estGifKiB.toLocaleString()} KiB\\nEst. WebP: ~\${r.estAnimatedWebpKiB.toLocaleString()} KiB (-65%)\\nEst. MP4 : ~\${r.estMp4KiB.toLocaleString()} KiB (-85%)\`; }
  return { MAX_INPUT_BYTES, calcGifBudget, run, panelConfig: { sample: '480x270, 15, 5', modes: ['Budget', 'JSON'], code: true, placeholder: 'WxH, fps (1-50), durationSec (e.g., 480x270, 15, 5)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { calcGifBudget, MAX_INPUT_BYTES } = require('./core.js');
test('computes GIF frame counts, ms delay, and animated format estimates', () => {
  const r = calcGifBudget('480x270, 15, 4');
  assert.equal(r.totalFrames, 60);
  assert.equal(r.frameDelayMs, 67);
  assert.ok(r.estMp4KiB < r.estAnimatedWebpKiB && r.estAnimatedWebpKiB < r.estGifKiB);
  assert.throws(() => calcGifBudget('480x270, 60, 5'), /GIF bounds/);
  assert.throws(() => calcGifBudget('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push(makeRefTable({
  id: 'ico-sizes-ref', name: 'Favicon, ICO, PWA & OS icon sizes chart', category: 'Images', icon: 'image', rank: 999,
  description: 'Look up standard favicon.ico, Apple Touch Icon, PWA manifest, Windows, and macOS icon pixel sizes.',
  tags: 'ico favicon pwa manifest apple-touch-icon app icon sizes reference', sample: 'PWA',
  placeholder: 'Search platform (ICO, Apple, PWA, Windows, macOS, SVG)…', cols: 'SIZE / FILE       PLATFORM            PURPOSE',
  rows: [
    ['16×16 px','Browser tab (ICO)','Classic desktop browser tab icon'],
    ['32×32 px','High-DPI tab (ICO)','Retina desktop tab & taskbar fallback'],
    ['48×48 px','Windows / Google','Google search snippet & Windows shortcut'],
    ['180×180 px','Apple Touch Icon','iOS / iPadOS Home Screen icon (PNG)'],
    ['192×192 px','PWA Manifest','Android Home Screen & Chrome install icon'],
    ['512×512 px','PWA Splash/Store','PWA splash screen & maskable icon (safe zone 80%)'],
    ['1024×1024 px','App Store / macOS','macOS .icns & iOS App Store master asset'],
    ['Scalable SVG','Modern Browsers','icon.svg (supports prefers-color-scheme dark mode)']
  ], testQuery: '180×180', testExpect: 'Apple Touch Icon'
}));

TOOLS.push({
  meta: {
    id: 'webp-savings-est', name: 'WebP & AVIF bandwidth savings estimator', category: 'Images', icon: 'image',
    description: 'Estimate WebP and AVIF payload reduction, transfer time savings, and monthly CDN bandwidth savings offline.',
    tags: 'webp avif jpeg png savings bandwidth cdn compression estimator performance',
    rank: 1000, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const PROFILES = {
    'JPEG source': { webpRatio: 0.70, avifRatio: 0.50 },
    'PNG photo source': { webpRatio: 0.35, avifRatio: 0.22 },
    'PNG UI / lossless': { webpRatio: 0.74, avifRatio: 0.62 }
  };
  function estimateSavings(input, mode = 'JPEG source') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/[,\\s]+/).filter(Boolean);
    if (!parts.length) throw new Error('Enter "sizeKB[, monthlyViews]" (e.g., 500, 100000).');
    const sizeKb = Number(parts[0].replace(/kb$/i, ''));
    const views = parts[1] !== undefined ? Number(parts[1]) : 100000;
    if (!Number.isFinite(sizeKb) || sizeKb <= 0 || sizeKb > 1e6) throw new Error('Source image size must be between 0.1 and 1,000,000 KB.');
    if (!Number.isFinite(views) || views < 1 || views > 1e10) throw new Error('Monthly views must be between 1 and 10,000,000,000.');
    const prof = PROFILES[mode] || PROFILES['JPEG source'];
    const webpKb = Number((sizeKb * prof.webpRatio).toFixed(1));
    const avifKb = Number((sizeKb * prof.avifRatio).toFixed(1));
    const webpSavedPct = Math.round((1 - prof.webpRatio) * 100);
    const avifSavedPct = Math.round((1 - prof.avifRatio) * 100);
    const origGb = Number(((sizeKb * views) / 1e6).toFixed(2));
    const webpSavedGb = Number((((sizeKb - webpKb) * views) / 1e6).toFixed(2));
    const avifSavedGb = Number((((sizeKb - avifKb) * views) / 1e6).toFixed(2));
    return {
      sourceProfile: mode, sourceKb: sizeKb, monthlyViews: views,
      webpKb, webpSavedPct, webpMonthlySavedGb: webpSavedGb,
      avifKb, avifSavedPct, avifMonthlySavedGb: avifSavedGb,
      originalMonthlyGb: origGb
    };
  }
  function run(input, mode = 'JPEG source') {
    const r = estimateSavings(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Source (\${r.sourceProfile}): \${r.sourceKb} KB × \${r.monthlyViews.toLocaleString()} views/mo = \${r.originalMonthlyGb} GB/mo\`,
      '',
      \`WebP (q80) : ~\${r.webpKb} KB  (-\${r.webpSavedPct}% · saves \${r.webpMonthlySavedGb} GB/mo)\`,
      \`AVIF (q65) : ~\${r.avifKb} KB  (-\${r.avifSavedPct}% · saves \${r.avifMonthlySavedGb} GB/mo)\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, PROFILES, estimateSavings, run, panelConfig: {
    sample: '500, 100000', modes: ['JPEG source', 'PNG photo source', 'PNG UI / lossless', 'JSON'], code: true,
    placeholder: 'sourceSizeKB[, monthlyViews] (e.g., 500, 100000)…', limitText: 'Up to 256 bytes · Rank #1,000', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { estimateSavings, MAX_INPUT_BYTES } = require('./core.js');
test('estimates WebP and AVIF per-image and monthly CDN bandwidth savings accurately', () => {
  const r = estimateSavings('500, 100000', 'JPEG source');
  assert.equal(r.webpKb, 350);
  assert.equal(r.avifKb, 250);
  assert.equal(r.webpSavedPct, 30);
  assert.equal(r.avifSavedPct, 50);
  assert.equal(r.avifMonthlySavedGb, 25);
  assert.throws(() => estimateSavings('0, 100'), /between 0.1/);
  assert.throws(() => estimateSavings('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

// ===================== DETERMINISTIC EMITTER =====================

function writeLf(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content.replace(/\r\n/g, '\n'), 'utf8');
}

export function emitAll() {
  if (TOOLS.length !== 100) {
    throw new Error(`Expected exactly 100 tools in Wave 6 Stream D, found ${TOOLS.length}.`);
  }
  const ownIds = new Set(TOOLS.map(t => t.meta.id));
  // Guard against collisions with existing Ranks 1-900 across all category directories
  const toolsRoot = path.join(ROOT_DIR, 'tools');
  for (const catDir of fs.readdirSync(toolsRoot, { withFileTypes: true })) {
    if (!catDir.isDirectory()) continue;
    for (const toolDir of fs.readdirSync(path.join(toolsRoot, catDir.name), { withFileTypes: true })) {
      if (!toolDir.isDirectory()) continue;
      if (ownIds.has(toolDir.name)) {
        const metaPath = path.join(toolsRoot, catDir.name, toolDir.name, 'meta.json');
        if (fs.existsSync(metaPath)) {
          const existing = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
          if (existing.rank < 901 || existing.rank > 1000) {
            throw new Error(`ID collision with existing tool rank ${existing.rank}: ${toolDir.name}`);
          }
        }
      }
    }
  }

  const seenIds = new Set();
  const seenRanks = new Set();
  const emitted = [];

  for (const spec of TOOLS) {
    const { id, category, rank } = spec.meta;
    if (seenIds.has(id)) throw new Error(`Duplicate tool id: ${id}`);
    if (seenRanks.has(rank)) throw new Error(`Duplicate rank: ${rank}`);
    if (rank < 901 || rank > 1000) throw new Error(`Rank out of Stream D range 901-1000: ${rank} (${id})`);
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
      tier: 3,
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
  console.log(`Emitted ${res.count} Wave 6 Stream D tools (Ranks 901-1000). Peak core.js: ${res.peak.id} (${res.peak.coreBytes} B).`);
}

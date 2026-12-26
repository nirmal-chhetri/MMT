#!/usr/bin/env node
/**
 * Deterministic Wave 5 Hybrid Software Factory — Stream D (Ranks 516-600, 85 Tier-2 tools).
 * Emits standalone UMD-lite tools under:
 *  - tools/developer/<id>/ (Ranks 516-555, 40 tools)
 *  - tools/security/<id>/  (Ranks 556-575, 20 tools)
 *  - tools/time/<id>/      (Ranks 576-595, 20 tools)
 *  - tools/images/<id>/    (Ranks 596-600,  5 tools)
 * Zero external dependencies; LF-only deterministic output; compact core.js <= 8 KiB.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const CAT_SLUG = {
  Developer: 'developer',
  'Security & Crypto': 'security',
  'Time & Date': 'time',
  Images: 'images'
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

// Reusable UTC date helpers (years 0000-9999 safe)
const SNIP_UTC_DATE = `  const MS_PER_DAY = 86400000;
  function utcMs(y, m0, d) { const dt = new Date(0); dt.setUTCFullYear(y, m0, d); return dt.getTime(); }
  function fmtIsoDate(ms) {
    const d = new Date(ms);
    return \`\${String(d.getUTCFullYear()).padStart(4,'0')}-\${String(d.getUTCMonth()+1).padStart(2,'0')}-\${String(d.getUTCDate()).padStart(2,'0')}\`;
  }
  function parseIsoDateTime(s) {
    const t = s.trim();
    const m = /^(\\d{4})-(\\d{2})-(\\d{2})(?:[T\\s](\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,3}))?)?(Z|[+-]\\d{2}:?\\d{2})?)?$/i.exec(t);
    if (!m) throw new Error('Enter an ISO-8601 UTC date/time (e.g., 2026-06-15T12:00:00Z).');
    const y = +m[1], mo = +m[2], d = +m[3], hh = m[4] ? +m[4] : 0, mm = m[5] ? +m[5] : 0, ss = m[6] ? +m[6] : 0;
    const msPart = m[7] ? Number(m[7].padEnd(3, '0')) : 0;
    if (hh > 23 || mm > 59 || ss > 59) throw new Error('Time component out of bounds.');
    const base = utcMs(y, mo - 1, d), ck = new Date(base);
    if (ck.getUTCFullYear() !== y || ck.getUTCMonth() !== mo - 1 || ck.getUTCDate() !== d) throw new Error('Invalid calendar date.');
    let offsetMs = 0;
    if (m[8] && m[8].toUpperCase() !== 'Z') {
      const om = /^([+-])(\\d{2}):?(\\d{2})$/.exec(m[8]);
      const oh = +om[2], omin = +om[3];
      if (oh > 23 || omin > 59) throw new Error('Invalid timezone offset.');
      offsetMs = (om[1] === '+' ? 1 : -1) * (oh * 60 + omin) * 60000;
    }
    return base + ((hh * 3600 + mm * 60 + ss) * 1000 + msPart) - offsetMs;
  }`;

// Helper factory for radix BigInt calculators (Ranks 516-518)
function makeRadixCalc(cfg) {
  const { id, name, rank, base, prefix, digitRe, label, sample, placeholder, tags, goodExpr, goodOut } = cfg;
  return {
    meta: {
      id, name, category: 'Developer', icon: 'hash',
      description: `Perform exact arbitrary-precision ${label} arithmetic (+, -, *, /, %, &, |, ^, <<, >>) offline.`,
      tags, rank, maxInputBytes: 512
    },
    core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const BASE = ${base}, PREFIX = ${JSON.stringify(prefix)};
  function parseRadix(tok) {
    const clean = tok.replace(/_/g, '');
    const m = /^([+-])?(?:${prefix})?(${digitRe}+)$/i.exec(clean);
    if (!m) throw new Error(\`Invalid ${label} operand "\${tok}".\`);
    const v = BigInt((PREFIX || '0x') === '0x' && BASE === 16 ? '0x' + m[2] : BASE === 2 ? '0b' + m[2] : '0o' + m[2]);
    return m[1] === '-' ? -v : v;
  }
  const fmtBase = (n, b) => (n < 0n ? '-' : '') + (n < 0n ? -n : n).toString(b).toUpperCase();
  function evalRadix(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter an expression like ${sample}.');
    const m = /^([^\\s]+)\\s*(\\+|-|\\*|\\/|%|&|\\||\\^|<<|>>)\\s*([^\\s]+)$/.exec(s);
    let res, rem = null;
    if (m) {
      const a = parseRadix(m[1]), op = m[2], b = parseRadix(m[3]);
      if ((op === '/' || op === '%') && b === 0n) throw new Error('Division by zero is undefined.');
      if ((op === '<<' || op === '>>') && (b < 0n || b > 1024n)) throw new Error('Shift count must be between 0 and 1024.');
      if (op === '+') res = a + b;
      else if (op === '-') res = a - b;
      else if (op === '*') res = a * b;
      else if (op === '/') { res = a / b; rem = a % b; }
      else if (op === '%') res = a % b;
      else if (op === '&') res = a & b;
      else if (op === '|') res = a | b;
      else if (op === '^') res = a ^ b;
      else if (op === '<<') res = a << b;
      else res = a >> b;
    } else {
      res = parseRadix(s);
    }
    return {
      result: fmtBase(res, BASE),
      remainder: rem !== null ? fmtBase(rem, BASE) : null,
      decimal: res.toString(10),
      binary: fmtBase(res, 2),
      octal: fmtBase(res, 8),
      hex: fmtBase(res, 16)
    };
  }
  function run(input, mode = 'Summary') {
    const r = evalRadix(input);
    if (mode === 'Value only') return r.result;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const out = [
      \`${label[0].toUpperCase() + label.slice(1).padEnd(9)}: \${r.result}\${r.remainder !== null ? ' (rem ' + r.remainder + ')' : ''}\`,
      \`Decimal  : \${r.decimal}\`,
      \`Hex      : \${r.hex}\`,
      \`Binary   : \${r.binary}\`,
      \`Octal    : \${r.octal}\`
    ];
    return out.join('\\n');
  }
  return { MAX_INPUT_BYTES, evalRadix, run, panelConfig: {
    sample: ${JSON.stringify(sample)}, modes: ['Summary', 'Value only', 'JSON'], code: true,
    placeholder: ${JSON.stringify(placeholder)}, limitText: 'Up to 512 bytes · BigInt exact', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
    test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { evalRadix, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact ${label} arithmetic and bitwise operations', () => {
  assert.equal(evalRadix(${JSON.stringify(goodExpr)}).result, ${JSON.stringify(goodOut)});
  assert.equal(evalRadix('10 / 1').remainder, '0');
});
test('rejects division by zero, invalid digits, and oversized input', () => {
  assert.throws(() => evalRadix('10 / 0'), /Division by zero/);
  assert.throws(() => evalRadix('ZZZ + 1'), /Invalid ${label}/);
  assert.throws(() => evalRadix('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});`
  };
}

const TOOLS = [];

// ===================== DEVELOPER TOOLS BATCH 1 (Ranks 516-535) =====================

TOOLS.push(makeRadixCalc({
  id: 'binary-calc', name: 'Binary arithmetic calculator', rank: 516, base: 2, prefix: '0b', digitRe: '[01]',
  label: 'binary', sample: '101101 + 011011', placeholder: 'e.g., 101101 + 011011 or 11110000 & 10101010…',
  tags: 'binary calculator base2 arithmetic bitwise add subtract multiply divide',
  goodExpr: '101101 + 011011', goodOut: '1001000'
}));

TOOLS.push(makeRadixCalc({
  id: 'hex-calc', name: 'Hexadecimal arithmetic calculator', rank: 517, base: 16, prefix: '0x', digitRe: '[0-9a-f]',
  label: 'hex', sample: '0xFF0A + 0x01F6', placeholder: 'e.g., 0xFF0A + 0x01F6 or DEAD ^ BEEF…',
  tags: 'hex hexadecimal calculator base16 arithmetic bitwise add subtract',
  goodExpr: '0xFF0A + 0x01F6', goodOut: '10100'
}));

TOOLS.push(makeRadixCalc({
  id: 'octal-calc', name: 'Octal arithmetic calculator', rank: 518, base: 8, prefix: '0o', digitRe: '[0-7]',
  label: 'octal', sample: '755 + 022', placeholder: 'e.g., 755 + 022 or 777 & 644…',
  tags: 'octal calculator base8 arithmetic bitwise chmod unix',
  goodExpr: '755 + 022', goodOut: '777'
}));

TOOLS.push({
  meta: {
    id: 'twos-complement', name: "Two's complement converter", category: 'Developer', icon: 'code',
    description: "Convert signed integers to 8-, 16-, 32-, or 64-bit two's complement binary/hex and back.",
    tags: 'twos complement signed binary int8 int16 int32 int64 hex negative',
    rank: 519, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function convertTwos(input, widthMode = '8-bit') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().replace(/_/g, '');
    if (!s) throw new Error('Enter a signed integer (-42), 0b binary (0b11010110), or 0x hex (0xD6).');
    const bits = widthMode === '64-bit' ? 64 : widthMode === '32-bit' ? 32 : widthMode === '16-bit' ? 16 : 8;
    const mod = 1n << BigInt(bits), minS = -(1n << BigInt(bits - 1)), maxS = (1n << BigInt(bits - 1)) - 1n;
    let u;
    if (/^0b[01]+$/i.test(s)) {
      if (s.length - 2 > bits) throw new Error(\`Binary literal exceeds \${bits} bits.\`);
      u = BigInt(s) & (mod - 1n);
    } else if (/^0x[0-9a-f]+$/i.test(s)) {
      if ((s.length - 2) * 4 > bits) throw new Error(\`Hex literal exceeds \${bits} bits.\`);
      u = BigInt(s) & (mod - 1n);
    } else if (/^[+-]?\\d+$/.test(s)) {
      const n = BigInt(s);
      if (n < minS || n > maxS) throw new Error(\`Signed \${bits}-bit integer must be between \${minS} and \${maxS}.\`);
      u = n < 0n ? mod + n : n;
    } else {
      throw new Error('Enter a signed decimal integer, 0b binary, or 0x hex value.');
    }
    const signed = u >= (mod >> 1n) ? u - mod : u;
    const bin = u.toString(2).padStart(bits, '0');
    return {
      bits, signed: signed.toString(10), unsigned: u.toString(10),
      binary: bin.replace(/(.{4})(?=.)/g, '$1 '),
      hex: '0x' + u.toString(16).toUpperCase().padStart(bits / 4, '0'),
      onesComplement: ((~u) & (mod - 1n)).toString(2).padStart(bits, '0').replace(/(.{4})(?=.)/g, '$1 ')
    };
  }
  function run(input, mode = '8-bit') {
    const r = convertTwos(input, mode);
    return [
      \`Width           : \${r.bits}-bit\`,
      \`Signed decimal  : \${r.signed}\`,
      \`Unsigned decimal: \${r.unsigned}\`,
      \`Two's comp bin  : \${r.binary}\`,
      \`Hexadecimal     : \${r.hex}\`,
      \`Bitwise NOT (~) : \${r.onesComplement}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, convertTwos, run, panelConfig: {
    sample: '-42', modes: ['8-bit', '16-bit', '32-bit', '64-bit'], code: true,
    placeholder: 'e.g., -42, 0b11010110, or 0xD6…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { convertTwos, MAX_INPUT_BYTES } = require('./core.js');
test("converts signed decimals and raw bits accurately across 8-64 bits", () => {
  const r = convertTwos('-42', '8-bit');
  assert.equal(r.hex, '0xD6');
  assert.equal(r.unsigned, '214');
  assert.equal(convertTwos('0xD6', '8-bit').signed, '-42');
  assert.equal(convertTwos('-1', '64-bit').hex, '0xFFFFFFFFFFFFFFFF');
});
test('rejects range overflow and oversized input', () => {
  assert.throws(() => convertTwos('128', '8-bit'), /between -128 and 127/);
  assert.throws(() => convertTwos('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'gray-code', name: 'Gray code converter', category: 'Developer', icon: 'code',
    description: 'Convert between standard binary/decimal integers and reflected binary Gray code offline.',
    tags: 'gray code reflected binary encoder decoder digital logic hardware',
    rank: 520, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function toGray(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().replace(/_/g, '');
    let n, width = 0;
    if (/^0b[01]+$/i.test(s)) { n = BigInt(s); width = s.length - 2; }
    else if (/^\\d+$/.test(s)) { n = BigInt(s); }
    else throw new Error('Enter a non-negative integer (e.g., 13) or 0b binary (0b1101).');
    if (n >= (1n << 64n)) throw new Error('Value must be under 2^64.');
    const g = n ^ (n >> 1n);
    const pad = Math.max(width, n.toString(2).length);
    return { decimal: n.toString(10), binary: n.toString(2).padStart(pad, '0'), grayBinary: g.toString(2).padStart(pad, '0'), grayDecimal: g.toString(10) };
  }
  function fromGray(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().replace(/^0b/i, '').replace(/\\s+/g, '');
    if (!/^[01]{1,64}$/.test(s)) throw new Error('Enter 1–64 Gray code binary bits (0 and 1).');
    let g = BigInt('0b' + s), n = g;
    while ((g >>= 1n) > 0n) n ^= g;
    return { grayBinary: s, binary: n.toString(2).padStart(s.length, '0'), decimal: n.toString(10) };
  }
  function run(input, mode = 'Encode') {
    if (mode === 'Decode') {
      const r = fromGray(input);
      return \`Gray code: \${r.grayBinary}\\nBinary   : \${r.binary}\\nDecimal  : \${r.decimal}\`;
    }
    const r = toGray(input);
    return \`Decimal  : \${r.decimal}\\nBinary   : \${r.binary}\\nGray code: \${r.grayBinary}\`;
  }
  return { MAX_INPUT_BYTES, toGray, fromGray, run, panelConfig: {
    sample: '13', modes: ['Encode', 'Decode'], code: true,
    placeholder: 'Decimal (13) or 0b binary to encode, or Gray bits to decode…', limitText: 'Up to 64-bit unsigned', maxInputBytes: MAX_INPUT_BYTES, run: (i, m) => m === 'Decode' ? fromGray(i.includes('Gray code:') ? i.split('Gray code:')[1].trim() : i).decimal : toGray(i).grayBinary
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { toGray, fromGray, MAX_INPUT_BYTES } = require('./core.js');
test('encodes and decodes reflected binary Gray code with 1-bit adjacency', () => {
  assert.equal(toGray('13').grayBinary, '1011');
  assert.equal(fromGray('1011').decimal, '13');
  assert.equal(toGray('0b0101').grayBinary, '0111');
  assert.equal(fromGray('0111').binary, '0101');
});
test('rejects invalid input and oversized strings', () => {
  assert.throws(() => toGray('-1'), /non-negative/);
  assert.throws(() => fromGray('1021'), /Gray code binary/);
  assert.throws(() => toGray('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'bcd-converter', name: 'BCD (8421) binary converter', category: 'Developer', icon: 'code',
    description: 'Encode decimal integers to 8421 Binary-Coded Decimal (BCD) nibbles or decode BCD back to decimal.',
    tags: 'bcd 8421 binary coded decimal nibbles embedded digital electronics',
    rank: 521, maxInputBytes: 512
  },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  function assertSize(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
  }
  function encodeBcd(input) {
    assertSize(input);
    const s = input.trim();
    if (!/^\\d+$/.test(s)) throw new Error('Enter unsigned decimal digits (0–9).');
    return Array.from(s, ch => Number(ch).toString(2).padStart(4, '0')).join(' ');
  }
  function decodeBcd(input) {
    assertSize(input);
    const bits = input.trim().replace(/[\\s_-]+/g, '');
    if (!bits || bits.length % 4 !== 0 || !/^[01]+$/.test(bits)) {
      throw new Error('BCD input must be a multiple of 4 binary bits (0 and 1).');
    }
    let out = '';
    for (let i = 0; i < bits.length; i += 4) {
      const nib = bits.slice(i, i + 4), v = parseInt(nib, 2);
      if (v > 9) throw new Error(\`Invalid 8421 BCD nibble "\${nib}" (value \${v} > 9).\`);
      out += String(v);
    }
    return out;
  }
  function run(input, mode = 'Encode') { return mode === 'Decode' ? decodeBcd(input) : encodeBcd(input); }
  return { MAX_INPUT_BYTES, encodeBcd, decodeBcd, run, panelConfig: {
    sample: '2026', modes: ['Encode', 'Decode'], code: true,
    placeholder: 'Decimal digits (2026) or 4-bit BCD nibbles…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { encodeBcd, decodeBcd, MAX_INPUT_BYTES } = require('./core.js');
test('encodes and decodes 8421 BCD nibbles accurately', () => {
  assert.equal(encodeBcd('2026'), '0010 0000 0010 0110');
  assert.equal(decodeBcd('0010 0000 0010 0110'), '2026');
  assert.equal(encodeBcd('09'), '0000 1001');
});
test('rejects invalid BCD nibbles (10-15) and oversized input', () => {
  assert.throws(() => decodeBcd('1010'), /Invalid 8421 BCD nibble/);
  assert.throws(() => decodeBcd('101'), /multiple of 4/);
  assert.throws(() => encodeBcd('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'ascii-to-hex', name: 'ASCII & UTF-8 to Hex converter', category: 'Developer', icon: 'code',
    description: 'Convert ASCII or UTF-8 text into spaced, compact, 0x-prefixed, or \\x-escaped hex bytes.',
    tags: 'ascii text to hex bytes utf8 escape 0x convert developer',
    rank: 522, maxInputBytes: 200000
  },
  core: `  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
  function asciiToHex(input, mode = 'Spaced') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    if (!bytes.length) return '';
    const hx = Array.from(bytes, b => b.toString(16).padStart(2, '0'));
    if (mode === 'Compact') return hx.join('');
    if (mode === '0x prefixed') return hx.map(h => '0x' + h).join(' ');
    if (mode === '\\\\x escaped') return hx.map(h => '\\\\x' + h).join('');
    return hx.join(' ');
  }
  return { MAX_INPUT_BYTES, asciiToHex, panelConfig: {
    sample: 'Hello, MMT!', modes: ['Spaced', 'Compact', '0x prefixed', '\\\\x escaped'], code: true,
    placeholder: 'Type ASCII or UTF-8 text…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: asciiToHex
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { asciiToHex, MAX_INPUT_BYTES } = require('./core.js');
test('formats ASCII and UTF-8 bytes in all hex styles', () => {
  assert.equal(asciiToHex('MMT', 'Spaced'), '4d 4d 54');
  assert.equal(asciiToHex('MMT', 'Compact'), '4d4d54');
  assert.equal(asciiToHex('Hi', '0x prefixed'), '0x48 0x69');
  assert.equal(asciiToHex('Hi', '\\\\x escaped'), '\\\\x48\\\\x69');
  assert.equal(asciiToHex('é', 'Spaced'), 'c3 a9');
});
test('rejects oversized input', () => {
  assert.throws(() => asciiToHex('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'hex-to-ascii', name: 'Hex to ASCII & UTF-8 decoder', category: 'Developer', icon: 'code',
    description: 'Decode spaced, compact, 0x, or \\x hex byte sequences back into UTF-8 or strict 7-bit ASCII text.',
    tags: 'hex to ascii utf8 decode bytes string developer',
    rank: 523, maxInputBytes: 400000
  },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function hexToAscii(input, mode = 'UTF-8') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const hex = input.trim().replace(/(?:0x|\\\\x)/gi, '').replace(/[\\s,:-]+/g, '');
    if (!hex) return '';
    if (hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
      throw new Error('Enter an even number of valid hex digits (e.g., 48 65 6c 6c 6f).');
    }
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++) {
      const b = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
      if (mode === 'Strict 7-bit ASCII' && b > 0x7f) throw new Error(\`Byte 0x\${b.toString(16)} is outside 7-bit ASCII (0x00–0x7F).\`);
      bytes[i] = b;
    }
    try { return dec.decode(bytes); } catch { throw new Error('Hex bytes are not valid UTF-8.'); }
  }
  return { MAX_INPUT_BYTES, hexToAscii, panelConfig: {
    sample: '48 65 6c 6c 6f 2c 20 4d 4d 54 21', modes: ['UTF-8', 'Strict 7-bit ASCII'], code: true,
    placeholder: 'e.g., 48 65 6c 6c 6f, 0x48 0x69, or \\\\x4d\\\\x4d\\\\x54…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: hexToAscii
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { hexToAscii, MAX_INPUT_BYTES } = require('./core.js');
test('decodes spaced, 0x, and \\\\x hex bytes to UTF-8 and strict ASCII', () => {
  assert.equal(hexToAscii('48 65 6c 6c 6f'), 'Hello');
  assert.equal(hexToAscii('0x4d, 0x4d, 0x54', 'Strict 7-bit ASCII'), 'MMT');
  assert.equal(hexToAscii('\\\\xc3\\\\xa9', 'UTF-8'), 'é');
});
test('rejects odd hex, non-ASCII in strict mode, invalid UTF-8, and oversized input', () => {
  assert.throws(() => hexToAscii('486'), /even number/);
  assert.throws(() => hexToAscii('c3 a9', 'Strict 7-bit ASCII'), /outside 7-bit ASCII/);
  assert.throws(() => hexToAscii('ff fe'), /valid UTF-8/);
  assert.throws(() => hexToAscii('41'.repeat(MAX_INPUT_BYTES)), /400,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'utf8-byte-inspector', name: 'UTF-8 byte & bit sequence inspector', category: 'Developer', icon: 'code',
    description: 'Inspect UTF-8 multi-byte binary layouts, continuation bytes, and byte-vs-code-unit lengths.',
    tags: 'utf8 bytes binary bits multibyte encoding unicode surrogate inspect',
    rank: 524, maxInputBytes: 4096
  },
  core: `  const MAX_INPUT_BYTES = 4096;
  const enc = new TextEncoder();
  function inspectUtf8Bytes(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const totalBytes = enc.encode(input).length;
    if (totalBytes > MAX_INPUT_BYTES) throw new Error('Input exceeds the 4,096 byte limit.');
    if (!input) throw new Error('Enter text to inspect its UTF-8 byte sequence.');
    const chars = [];
    for (const ch of input) {
      const cp = ch.codePointAt(0);
      const b = enc.encode(ch);
      chars.push({
        char: cp < 0x20 || cp === 0x7f ? \`<0x\${cp.toString(16).padStart(2, '0')}>\` : ch,
        codePoint: 'U+' + cp.toString(16).toUpperCase().padStart(4, '0'),
        byteCount: b.length,
        hex: Array.from(b, x => x.toString(16).toUpperCase().padStart(2, '0')).join(' '),
        binary: Array.from(b, x => x.toString(2).padStart(8, '0')).join(' ')
      });
    }
    return { codePoints: chars.length, utf16Units: input.length, utf8Bytes: totalBytes, chars };
  }
  function run(input, mode = 'Table') {
    const r = inspectUtf8Bytes(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Code points: \${r.codePoints} | UTF-16 code units: \${r.utf16Units} | UTF-8 bytes: \${r.utf8Bytes}\`,
      '',
      'CHAR   CODE      LEN  HEX          BINARY (UTF-8 BIT LAYOUT)',
      ...r.chars.map(c => \`\${c.char.padEnd(5)}  \${c.codePoint.padEnd(8)}  \${c.byteCount}B   \${c.hex.padEnd(11)}  \${c.binary}\`)
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, inspectUtf8Bytes, run, panelConfig: {
    sample: 'Aé€🚀', modes: ['Table', 'JSON'], code: true,
    placeholder: 'Paste ASCII, accents, CJK, or emoji…', limitText: 'Up to 4,096 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectUtf8Bytes, MAX_INPUT_BYTES } = require('./core.js');
test('inspects 1-, 2-, 3-, and 4-byte UTF-8 sequences accurately', () => {
  const r = inspectUtf8Bytes('Aé€🚀');
  assert.equal(r.codePoints, 4);
  assert.equal(r.utf16Units, 5);
  assert.equal(r.utf8Bytes, 10);
  assert.deepEqual(r.chars.map(c => c.byteCount), [1, 2, 3, 4]);
  assert.equal(r.chars[3].hex, 'F0 9F 9A 80');
});
test('rejects empty and oversized input', () => {
  assert.throws(() => inspectUtf8Bytes(''), /Enter text/);
  assert.throws(() => inspectUtf8Bytes('a'.repeat(MAX_INPUT_BYTES + 1)), /4,096 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'base64-to-hex', name: 'Base64 to Hex byte converter', category: 'Developer', icon: 'code',
    description: 'Decode raw Base64 or Base64URL binary payloads directly to lowercase or uppercase hex bytes.',
    tags: 'base64 to hex bytes binary decode convert crypto hash',
    rank: 525, maxInputBytes: 400000
  },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  function base64ToHex(input, mode = 'Compact lower') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const s = input.trim().replace(/\\s+/g, '');
    if (!s) return '';
    if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(s)) throw new Error('Invalid Base64 / Base64URL characters.');
    let b64 = s.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    let bin;
    try { bin = atob(b64); } catch { throw new Error('Malformed Base64 padding or length.'); }
    const hx = Array.from(bin, c => c.charCodeAt(0).toString(16).padStart(2, '0'));
    if (mode === 'UPPERCASE') return hx.join('').toUpperCase();
    if (mode === 'Spaced') return hx.join(' ');
    return hx.join('');
  }
  return { MAX_INPUT_BYTES, base64ToHex, panelConfig: {
    sample: '3q2+7w==', modes: ['Compact lower', 'UPPERCASE', 'Spaced'], code: true,
    placeholder: 'Paste Base64 or Base64URL bytes…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: base64ToHex
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { base64ToHex, MAX_INPUT_BYTES } = require('./core.js');
test('converts raw binary Base64 and Base64URL payloads to hex', () => {
  assert.equal(base64ToHex('3q2+7w=='), 'deadbeef');
  assert.equal(base64ToHex('3q2-7w', 'UPPERCASE'), 'DEADBEEF');
  assert.equal(base64ToHex('3q2+7w==', 'Spaced'), 'de ad be ef');
});
test('rejects malformed Base64 and oversized input', () => {
  assert.throws(() => base64ToHex('!!!'), /Invalid Base64/);
  assert.throws(() => base64ToHex('a'), /Malformed Base64/);
  assert.throws(() => base64ToHex('A'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'hex-to-base64', name: 'Hex to Base64 byte converter', category: 'Developer', icon: 'code',
    description: 'Encode raw hex byte sequences into standard Base64 or unpadded Base64URL offline.',
    tags: 'hex to base64 base64url bytes binary encode convert crypto',
    rank: 526, maxInputBytes: 400000
  },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  function hexToBase64(input, mode = 'Base64') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const hex = input.trim().replace(/0x/gi, '').replace(/[\\s,:-]+/g, '');
    if (!hex) return '';
    if (hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) throw new Error('Enter an even number of hex digits (e.g., deadbeef).');
    const chars = new Array(hex.length / 2);
    for (let i = 0; i < chars.length; i++) chars[i] = String.fromCharCode(parseInt(hex.slice(i * 2, i * 2 + 2), 16));
    const b64 = btoa(chars.join(''));
    return mode === 'Base64URL' ? b64.replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '') : b64;
  }
  return { MAX_INPUT_BYTES, hexToBase64, panelConfig: {
    sample: 'de ad be ef', modes: ['Base64', 'Base64URL'], code: true,
    placeholder: 'Paste hex bytes (e.g., deadbeef or de ad be ef)…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: hexToBase64
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { hexToBase64, MAX_INPUT_BYTES } = require('./core.js');
test('encodes raw hex bytes into standard Base64 and Base64URL', () => {
  assert.equal(hexToBase64('de ad be ef', 'Base64'), '3q2+7w==');
  assert.equal(hexToBase64('0xdeadbeef', 'Base64URL'), '3q2-7w');
});
test('rejects odd hex and oversized input', () => {
  assert.throws(() => hexToBase64('abc'), /even number/);
  assert.throws(() => hexToBase64('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'url-to-base64', name: 'URL percent ↔ Base64 converter', category: 'Developer', icon: 'code',
    description: 'Convert between URL percent-encoded strings (%20, UTF-8) and Base64 / Base64URL offline.',
    tags: 'url percent encode base64 base64url query string convert',
    rank: 527, maxInputBytes: 200000
  },
  core: `  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function assertSize(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
  }
  function urlToBase64(input, urlSafe = false) {
    assertSize(input);
    let plain;
    try { plain = decodeURIComponent(input.trim()); } catch { throw new Error('Malformed percent-encoding (%XX) in input.'); }
    const bytes = enc.encode(plain);
    const b64 = btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
    return urlSafe ? b64.replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '') : b64;
  }
  function base64ToUrl(input) {
    assertSize(input);
    const s = input.trim();
    if (!s) return '';
    if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(s)) throw new Error('Invalid Base64 / Base64URL characters.');
    let b64 = s.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    try {
      const bin = atob(b64);
      return encodeURIComponent(dec.decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
    } catch { throw new Error('Input is not valid UTF-8 Base64.'); }
  }
  function run(input, mode = 'URL % → Base64') {
    if (mode === 'URL % → Base64URL') return urlToBase64(input, true);
    if (mode === 'Base64 → URL %') return base64ToUrl(input);
    return urlToBase64(input, false);
  }
  return { MAX_INPUT_BYTES, urlToBase64, base64ToUrl, run, panelConfig: {
    sample: 'hello%20world%21%20%F0%9F%9A%80', modes: ['URL % → Base64', 'URL % → Base64URL', 'Base64 → URL %'], code: true,
    placeholder: 'Paste percent-encoded text or Base64…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { urlToBase64, base64ToUrl, MAX_INPUT_BYTES } = require('./core.js');
test('round-trips UTF-8 percent-encoded strings and Base64', () => {
  const b = urlToBase64('caf%C3%A9%20%2B%20tea');
  assert.equal(base64ToUrl(b), 'caf%C3%A9%20%2B%20tea');
  assert.doesNotMatch(urlToBase64('a%2Fb%2Bc', true), /[+/=]/);
});
test('rejects malformed percent escapes and oversized input', () => {
  assert.throws(() => urlToBase64('%ZZ'), /Malformed percent-encoding/);
  assert.throws(() => urlToBase64('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'quoted-printable', name: 'Quoted-Printable encoder & decoder', category: 'Developer', icon: 'code',
    description: 'Encode and decode RFC 2045 Quoted-Printable email bodies with 76-char soft line wrapping.',
    tags: 'quoted printable qp rfc2045 mime email encode decode utf8',
    rank: 528, maxInputBytes: 200000
  },
  core: `  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function assertSize(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
  }
  function encodeQp(input) {
    assertSize(input);
    const lines = input.split(/\\r?\\n/);
    return lines.map(line => {
      const bytes = enc.encode(line);
      let out = '', col = 0;
      for (let i = 0; i < bytes.length; i++) {
        const b = bytes[i], isLast = i === bytes.length - 1;
        const safe = (b >= 33 && b <= 60) || (b >= 62 && b <= 126) || (!isLast && (b === 9 || b === 32));
        const tok = safe ? String.fromCharCode(b) : '=' + b.toString(16).toUpperCase().padStart(2, '0');
        if (col + tok.length > 75) { out += '=\\n'; col = 0; }
        out += tok; col += tok.length;
      }
      return out;
    }).join('\\n');
  }
  function decodeQp(input) {
    assertSize(input);
    const unfolded = input.replace(/=\\r?\\n/g, '');
    const bytes = [];
    for (let i = 0; i < unfolded.length; i++) {
      if (unfolded[i] === '=') {
        const hex = unfolded.slice(i + 1, i + 3);
        if (!/^[0-9a-f]{2}$/i.test(hex)) throw new Error(\`Invalid Quoted-Printable escape "=\${hex}".\`);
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
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { encodeQp, decodeQp, MAX_INPUT_BYTES } = require('./core.js');
test('encodes and decodes RFC 2045 Quoted-Printable including UTF-8, =, and 76-col soft wraps', () => {
  const src = 'Café = €12.50 ' + 'x'.repeat(80);
  const qp = encodeQp(src);
  assert.match(qp, /=C3=A9/);
  assert.match(qp, /=3D/);
  assert.match(qp, /=\\n/);
  assert.equal(decodeQp(qp), src);
});
test('rejects invalid =XX escapes and oversized input', () => {
  assert.throws(() => decodeQp('bad=ZZ'), /Invalid Quoted-Printable/);
  assert.throws(() => encodeQp('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'uuencode', name: 'UUencode & UUdecode converter', category: 'Developer', icon: 'code',
    description: 'Encode and decode classic POSIX UUencoded blocks (begin 644 ... end) offline.',
    tags: 'uuencode uudecode posix unix email binary text encode decode',
    rank: 529, maxInputBytes: 200000
  },
  core: `  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  const uuChr = v => String.fromCharCode((v & 63) === 0 ? 96 : (v & 63) + 32);
  const uuVal = c => {
    const code = c.charCodeAt(0);
    if (code === 96) return 0;
    if (code < 32 || code > 95) throw new Error(\`Invalid UUencode character "\${c}".\`);
    return (code - 32) & 63;
  };
  function assertSize(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
  }
  function uuEncode(input) {
    assertSize(input);
    const bytes = enc.encode(input);
    const lines = ['begin 644 data.txt'];
    for (let o = 0; o < bytes.length; o += 45) {
      const n = Math.min(45, bytes.length - o);
      let line = uuChr(n);
      for (let i = 0; i < n; i += 3) {
        const b0 = bytes[o + i], b1 = i + 1 < n ? bytes[o + i + 1] : 0, b2 = i + 2 < n ? bytes[o + i + 2] : 0;
        line += uuChr(b0 >> 2) + uuChr(((b0 & 3) << 4) | (b1 >> 4)) + uuChr(((b1 & 15) << 2) | (b2 >> 6)) + uuChr(b2 & 63);
      }
      lines.push(line);
    }
    lines.push('\`', 'end');
    return lines.join('\\n');
  }
  function uuDecode(input) {
    assertSize(input);
    const lines = input.replace(/\\r\\n/g, '\\n').split('\\n');
    let start = lines.findIndex(l => /^begin\\s+[0-7]{3,4}\\s+.+$/.test(l));
    let end = lines.findIndex((l, i) => i > start && l.trim() === 'end');
    if (start === -1 || end === -1) throw new Error('UUencoded input must include "begin <mode> <filename>" and "end" lines.');
    const out = [];
    for (let i = start + 1; i < end; i++) {
      const l = lines[i];
      if (!l) continue;
      const n = uuVal(l[0]);
      if (n === 0) break;
      let p = 1, written = 0;
      while (written < n) {
        if (p + 3 >= l.length) throw new Error(\`Truncated UUencode data on line \${i + 1}.\`);
        const c0 = uuVal(l[p++]), c1 = uuVal(l[p++]), c2 = uuVal(l[p++]), c3 = uuVal(l[p++]);
        if (written < n) { out.push((c0 << 2) | (c1 >> 4)); written++; }
        if (written < n) { out.push(((c1 & 15) << 4) | (c2 >> 2)); written++; }
        if (written < n) { out.push(((c2 & 3) << 6) | c3); written++; }
      }
    }
    try { return dec.decode(new Uint8Array(out)); } catch { throw new Error('Decoded bytes are not valid UTF-8.'); }
  }
  function run(input, mode = 'Encode') { return mode === 'Decode' ? uuDecode(input) : uuEncode(input); }
  return { MAX_INPUT_BYTES, uuEncode, uuDecode, run, panelConfig: {
    sample: 'Cat\\nHello, UUencode!', modes: ['Encode', 'Decode'], code: true,
    placeholder: 'Paste text to UUencode or a begin…end block to decode…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { uuEncode, uuDecode, MAX_INPUT_BYTES } = require('./core.js');
test('matches POSIX UUencode format ("Cat" -> #0V%T) and round-trips UTF-8', () => {
  const cat = uuEncode('Cat');
  assert.match(cat, /^begin 644 data\\.txt\\n#0V%T\\n\`\\nend$/);
  assert.equal(uuDecode(cat), 'Cat');
  const utf = 'Multi-line 🚀 ' + 'A'.repeat(100);
  assert.equal(uuDecode(uuEncode(utf)), utf);
});
test('rejects malformed blocks and oversized input', () => {
  assert.throws(() => uuDecode('no header'), /begin .*end/);
  assert.throws(() => uuEncode('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'html-color-names', name: 'CSS & HTML named colors lookup', category: 'Developer', icon: 'tag',
    description: 'Search all 148 standard CSS/HTML named colors by name, hex code, or find the nearest named color.',
    tags: 'css html color names hex rgb palette lookup nearest standard 148',
    rank: 530, maxInputBytes: 512
  },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const RAW = 'aliceblue:f0f8ff|antiquewhite:faebd7|aqua:00ffff|aquamarine:7fffd4|azure:f0ffff|beige:f5f5dc|bisque:ffe4c4|black:000000|blanchedalmond:ffebcd|blue:0000ff|blueviolet:8a2be2|brown:a52a2a|burlywood:deb887|cadetblue:5f9ea0|chartreuse:7fff00|chocolate:d2691e|coral:ff7f50|cornflowerblue:6495ed|cornsilk:fff8dc|crimson:dc143c|cyan:00ffff|darkblue:00008b|darkcyan:008b8b|darkgoldenrod:b8860b|darkgray:a9a9a9|darkgreen:006400|darkgrey:a9a9a9|darkkhaki:bdb76b|darkmagenta:8b008b|darkolivegreen:556b2f|darkorange:ff8c00|darkorchid:9932cc|darkred:8b0000|darksalmon:e9967a|darkseagreen:8fbc8f|darkslateblue:483d8b|darkslategray:2f4f4f|darkslategrey:2f4f4f|darkturquoise:00ced1|darkviolet:9400d3|deeppink:ff1493|deepskyblue:00bfff|dimgray:696969|dimgrey:696969|dodgerblue:1e90ff|firebrick:b22222|floralwhite:fffaf0|forestgreen:228b22|fuchsia:ff00ff|gainsboro:dcdcdc|ghostwhite:f8f8ff|gold:ffd700|goldenrod:daa520|gray:808080|green:008000|greenyellow:adff2f|grey:808080|honeydew:f0fff0|hotpink:ff69b4|indianred:cd5c5c|indigo:4b0082|ivory:fffff0|khaki:f0e68c|lavender:e6e6fa|lavenderblush:fff0f5|lawngreen:7cfc00|lemonchiffon:fffacd|lightblue:add8e6|lightcoral:f08080|lightcyan:e0ffff|lightgoldenrodyellow:fafad2|lightgray:d3d3d3|lightgreen:90ee90|lightgrey:d3d3d3|lightpink:ffb6c1|lightsalmon:ffa07a|lightseagreen:20b2aa|lightskyblue:87cefa|lightslategray:778899|lightslategrey:778899|lightsteelblue:b0c4de|lightyellow:ffffe0|lime:00ff00|limegreen:32cd32|linen:faf0e6|magenta:ff00ff|maroon:800000|mediumaquamarine:66cdaa|mediumblue:0000cd|mediumorchid:ba55d3|mediumpurple:9370db|mediumseagreen:3cb371|mediumslateblue:7b68ee|mediumspringgreen:00fa9a|mediumturquoise:48d1cc|mediumvioletred:c71585|midnightblue:191970|mintcream:f5fffa|mistyrose:ffe4e1|moccasin:ffe4b5|navajowhite:ffdead|navy:000080|oldlace:fdf5e6|olive:808000|olivedrab:6b8e23|orange:ffa500|orangered:ff4500|orchid:da70d6|palegoldenrod:eee8aa|palegreen:98fb98|paleturquoise:afeeee|palevioletred:db7093|papayawhip:ffefd5|peachpuff:ffdab9|peru:cd853f|pink:ffc0cb|plum:dda0dd|powderblue:b0e0e6|purple:800080|rebeccapurple:663399|red:ff0000|rosybrown:bc8f8f|royalblue:4169e1|saddlebrown:8b4513|salmon:fa8072|sandybrown:f4a460|seagreen:2e8b57|seashell:fff5ee|sienna:a0522d|silver:c0c0c0|skyblue:87ceeb|slateblue:6a5acd|slategray:708090|slategrey:708090|snow:fffafa|springgreen:00ff7f|steelblue:4682b4|tan:d2b48c|teal:008080|thistle:d8bfd8|tomato:ff6347|turquoise:40e0d0|violet:ee82ee|wheat:f5deb3|white:ffffff|whitesmoke:f5f5f5|yellow:ffff00|yellowgreen:9acd32';
  const COLORS = RAW.split('|').map(e => {
    const [name, hx] = e.split(':');
    const r = parseInt(hx.slice(0,2),16), g = parseInt(hx.slice(2,4),16), b = parseInt(hx.slice(4,6),16);
    return { name, hex: '#' + hx, rgb: \`rgb(\${r}, \${g}, \${b})\`, r, g, b };
  });
  function lookupColor(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 512 byte limit.');
    const q = query.trim().toLowerCase();
    if (!q) return COLORS;
    const hm = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/.exec(q);
    if (hm) {
      const h6 = hm[1].length === 3 ? hm[1].replace(/(.)/g, '$1$1') : hm[1];
      const r = parseInt(h6.slice(0,2),16), g = parseInt(h6.slice(2,4),16), b = parseInt(h6.slice(4,6),16);
      return [...COLORS].map(c => ({ ...c, dist: Math.hypot(c.r - r, c.g - g, c.b - b) })).sort((a, b2) => a.dist - b2.dist).slice(0, 5);
    }
    const hits = COLORS.filter(c => c.name.includes(q));
    if (!hits.length) throw new Error(\`No CSS named color matches "\${query.trim()}".\`);
    return hits;
  }
  function run(input, mode = 'Search / Nearest') {
    const rows = mode === 'All 148 colors' ? COLORS : lookupColor(input);
    if (mode === 'JSON') return JSON.stringify(rows, null, 2);
    return rows.map(c => \`\${c.name.padEnd(22)} \${c.hex}  \${c.rgb}\${c.dist !== undefined ? '  Δ=' + c.dist.toFixed(1) : ''}\`).join('\\n');
  }
  return { MAX_INPUT_BYTES, COLORS, lookupColor, run, panelConfig: {
    sample: 'rebeccapurple', modes: ['Search / Nearest', 'All 148 colors', 'JSON'], code: true,
    placeholder: 'Color name (coral, rebeccapurple) or #hex (#663399)…', limitText: 'All 148 CSS Color 4 names', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { COLORS, lookupColor, MAX_INPUT_BYTES } = require('./core.js');
test('includes all 148 CSS named colors and finds exact & nearest hex matches', () => {
  assert.equal(COLORS.length, 148);
  assert.equal(lookupColor('rebeccapurple')[0].hex, '#663399');
  assert.equal(lookupColor('#663399')[0].name, 'rebeccapurple');
  assert.equal(lookupColor('#ff6348')[0].name, 'tomato');
});
test('rejects unmatched queries and oversized input', () => {
  assert.throws(() => lookupColor('notacolorxyz'), /No CSS named color/);
  assert.throws(() => lookupColor('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'ansi-escape-strip', name: 'ANSI escape code stripper', category: 'Developer', icon: 'code',
    description: 'Strip ANSI terminal color/CSI/OSC escape codes from CI logs or inspect removed sequences offline.',
    tags: 'ansi escape strip terminal color log vt100 csi sgr clean',
    rank: 531, maxInputBytes: 400000
  },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  const ANSI_RE = /(?:\\x1b\\[[0-9;?]*[ -/]*[@-~]|\\x1b\\][^\\x07\\x1b]*(?:\\x07|\\x1b\\\\)|\\x1b[@-Z\\\\-_])/g;
  function stripAnsi(input, unescapeLiterals = false) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const src = unescapeLiterals ? input.replace(/\\\\(?:x1b|033|u001b|e)/gi, '\\x1b') : input;
    const removed = [];
    const cleaned = src.replace(ANSI_RE, m => { removed.push(m.replace(/\\x1b/g, 'ESC')); return ''; });
    return { cleaned, removedCount: removed.length, sequences: removed };
  }
  function run(input, mode = 'Strip ANSI') {
    const unesc = mode === 'Strip literal \\\\x1b / \\\\033';
    const r = stripAnsi(input, unesc || mode === 'Inspect sequences');
    if (mode === 'Inspect sequences') {
      return [\`Removed sequences: \${r.removedCount}\`, r.sequences.join(', ') || '(none)', '', 'Clean text:', r.cleaned].join('\\n');
    }
    return r.cleaned;
  }
  return { MAX_INPUT_BYTES, stripAnsi, run, panelConfig: {
    sample: '\\x1b[1;32mPASS\\x1b[0m build finished in \\x1b[36m420ms\\x1b[0m',
    modes: ['Strip ANSI', 'Strip literal \\\\x1b / \\\\033', 'Inspect sequences'], code: true,
    placeholder: 'Paste terminal/CI output with ANSI escape codes…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { stripAnsi, MAX_INPUT_BYTES } = require('./core.js');
test('strips ANSI CSI and OSC terminal escape sequences cleanly', () => {
  const r = stripAnsi('\\x1b[31mERR\\x1b[0m \\x1b]0;Title\\x07ok');
  assert.equal(r.cleaned, 'ERR ok');
  assert.equal(r.removedCount, 3);
  assert.equal(stripAnsi('\\\\033[32mOK\\\\033[0m', true).cleaned, 'OK');
});
test('rejects oversized input', () => {
  assert.throws(() => stripAnsi('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'crontab-presets', name: 'Crontab schedule presets lookup', category: 'Developer', icon: 'code',
    description: 'Search common 5-field Unix crontab schedules, @macros, and field syntax offline.',
    tags: 'cron crontab schedule presets linux unix job timer macro reference',
    rank: 532, maxInputBytes: 512
  },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const PRESETS = [
    ['* * * * *','Every minute','Runs every 60 seconds'],
    ['*/5 * * * *','Every 5 minutes','Health checks & polling'],
    ['*/15 * * * *','Every 15 minutes','Quarter-hourly sync'],
    ['0 * * * *','Every hour (@hourly)','Top of every hour'],
    ['0 */6 * * *','Every 6 hours','Four times daily (00, 06, 12, 18)'],
    ['0 0 * * *','Daily at midnight (@daily)','00:00 every day'],
    ['0 2 * * *','Daily at 02:00','Off-peak backups'],
    ['0 9 * * 1-5','Weekdays at 09:00','Mon–Fri business hours'],
    ['30 17 * * 1-5','Weekdays at 17:30','End-of-day digest'],
    ['0 0 * * 0','Weekly Sunday 00:00 (@weekly)','Once per week'],
    ['0 3 * * 1','Mondays at 03:00','Weekly maintenance'],
    ['0 0 1 * *','1st of month 00:00 (@monthly)','Monthly billing/reports'],
    ['0 0 1 1 *','Jan 1st 00:00 (@yearly)','Annual rollover'],
    ['0 0 1 */3 *','Quarterly (Jan/Apr/Jul/Oct 1)','Quarterly audit'],
    ['@reboot','Once at system startup','Startup task (Vixie/cronie)']
  ].map(([expr, label, note]) => ({ expr, label, note }));
  function lookupCrontab(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 512 byte limit.');
    const q = query.trim().toLowerCase();
    if (!q) return PRESETS;
    const hits = PRESETS.filter(p => \`\${p.expr} \${p.label} \${p.note}\`.toLowerCase().includes(q));
    if (!hits.length) throw new Error(\`No crontab preset matches "\${query.trim()}".\`);
    return hits;
  }
  function run(input, mode = 'Search') {
    const rows = mode === 'All presets' ? PRESETS : lookupCrontab(input);
    if (mode === 'JSON') return JSON.stringify(rows, null, 2);
    return ['EXPRESSION         SCHEDULE                        NOTE', ...rows.map(r => \`\${r.expr.padEnd(17)}  \${r.label.padEnd(30)}  \${r.note}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, PRESETS, lookupCrontab, run, panelConfig: {
    sample: 'weekday', modes: ['Search', 'All presets', 'JSON'], code: true,
    placeholder: 'Search schedule (daily, weekday, 5 minutes, monthly, reboot)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupCrontab, PRESETS, MAX_INPUT_BYTES } = require('./core.js');
test('searches crontab presets accurately', () => {
  assert.ok(PRESETS.length >= 15);
  assert.equal(lookupCrontab('weekday')[0].expr, '0 9 * * 1-5');
  assert.equal(lookupCrontab('@reboot')[0].expr, '@reboot');
});
test('rejects unmatched queries and oversized input', () => {
  assert.throws(() => lookupCrontab('zzznotacron'), /No crontab preset/);
  assert.throws(() => lookupCrontab('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'systemd-timer-ref', name: 'Systemd OnCalendar timer reference', category: 'Developer', icon: 'code',
    description: 'Search systemd.time OnCalendar expressions and generate .timer unit snippets offline.',
    tags: 'systemd timer oncalendar linux unit cron schedule devops reference',
    rank: 533, maxInputBytes: 512
  },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const TIMERS = [
    ['minutely','*-*-* *:*:00','Every minute'],
    ['hourly','*-*-* *:00:00','Start of every hour'],
    ['daily','*-*-* 00:00:00','Every day at 00:00'],
    ['weekly','Mon *-*-* 00:00:00','Mondays at 00:00'],
    ['monthly','*-*-01 00:00:00','1st of each month'],
    ['quarterly','*-01,04,07,10-01 00:00:00','Start of each quarter'],
    ['yearly','*-01-01 00:00:00','Jan 1st 00:00'],
    ['*:0/5','Every 5 minutes','Minutes 00, 05, 10, ...'],
    ['*:0/15','Every 15 minutes','Quarter-hourly'],
    ['Mon..Fri *-*-* 09:00:00','Weekdays at 09:00','Business-day schedule'],
    ['Sat,Sun *-*-* 03:30:00','Weekends at 03:30','Weekend maintenance'],
    ['*-*-* 02:00:00 UTC','Daily at 02:00 UTC','Explicit timezone suffix'],
    ['*-*~01 23:00:00','Last day of month 23:00','Tilde counts from month end']
  ].map(([expr, expanded, note]) => ({ expr, expanded, note }));
  function lookupTimer(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 512 byte limit.');
    const q = query.trim().toLowerCase();
    if (!q) return TIMERS;
    const hits = TIMERS.filter(t => \`\${t.expr} \${t.expanded} \${t.note}\`.toLowerCase().includes(q));
    if (!hits.length) throw new Error(\`No systemd timer preset matches "\${query.trim()}".\`);
    return hits;
  }
  function run(input, mode = 'Search') {
    const rows = mode === 'All presets' ? TIMERS : lookupTimer(input);
    if (mode === 'Unit snippet') {
      const cal = rows[0].expr;
      return \`[Unit]\\nDescription=Scheduled task\\n\\n[Timer]\\nOnCalendar=\${cal}\\nPersistent=true\\nRandomizedDelaySec=60\\n\\n[Install]\\nWantedBy=timers.target\`;
    }
    return ['ONCALENDAR                  EQUIVALENT / MEANING         NOTE', ...rows.map(r => \`\${r.expr.padEnd(26)}  \${r.expanded.padEnd(27)}  \${r.note}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, TIMERS, lookupTimer, run, panelConfig: {
    sample: 'weekday', modes: ['Search', 'Unit snippet', 'All presets'], code: true,
    placeholder: 'Search OnCalendar (daily, weekday, 5 minutes, last day)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupTimer, run, MAX_INPUT_BYTES } = require('./core.js');
test('searches systemd OnCalendar presets and builds unit snippets', () => {
  assert.equal(lookupTimer('daily')[0].expanded, '*-*-* 00:00:00');
  assert.match(run('weekday', 'Unit snippet'), /OnCalendar=Mon\\.\\.Fri/);
});
test('rejects unmatched queries and oversized input', () => {
  assert.throws(() => lookupTimer('no_such_timer'), /No systemd timer/);
  assert.throws(() => lookupTimer('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'regex-flags-ref', name: 'JavaScript RegExp flags inspector', category: 'Developer', icon: 'code',
    description: 'Validate and explain JavaScript RegExp flags (d, g, i, m, s, u, v, y) including ES2024 u/v rules.',
    tags: 'regex flags regexp javascript d g i m s u v y unicode reference',
    rank: 534, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const FLAGS = [
    ['d','hasIndices','Generate start/end match indices (.indices) for substrings and capture groups (ES2022).'],
    ['g','global','Find all matches rather than stopping after the first match.'],
    ['i','ignoreCase','Case-insensitive matching.'],
    ['m','multiline','^ and $ match the start/end of every line, not just the whole string.'],
    ['s','dotAll','Dot (.) also matches newline characters (\\n, \\r, U+2028, U+2029).'],
    ['u','unicode','Full Unicode code-point mode (surrogate pairs, \\\\u{...}, \\\\p{...} property escapes).'],
    ['v','unicodeSets','Unicode Sets mode (ES2024): set operations (--/&&) and string properties. Incompatible with u.'],
    ['y','sticky','Matches strictly at lastIndex without scanning forward.']
  ].map(([flag, prop, desc]) => ({ flag, prop, desc }));
  const MAP = Object.fromEntries(FLAGS.map(f => [f.flag, f]));
  function inspectFlags(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const raw = input.trim().replace(/^\\/|\\/$/g, '');
    if (!raw) return { valid: true, canonical: '', flags: FLAGS, warnings: [] };
    const seen = new Set(), items = [], errors = [];
    for (const ch of raw) {
      if (!MAP[ch]) errors.push(\`Unknown flag "\${ch}". Valid JS flags: dgimsuvy.\`);
      else if (seen.has(ch)) errors.push(\`Duplicate flag "\${ch}".\`);
      else { seen.add(ch); items.push(MAP[ch]); }
    }
    if (seen.has('u') && seen.has('v')) errors.push('Flags "u" and "v" cannot be combined in the same RegExp (SyntaxError).');
    if (errors.length) throw new Error(errors.join(' '));
    return { valid: true, canonical: Array.from(seen).sort().join(''), flags: items };
  }
  function run(input, mode = 'Inspect flags') {
    const r = mode === 'All flags' ? { canonical: 'dgimsuvy', flags: FLAGS } : inspectFlags(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`Canonical flags: /\${r.canonical}\`, '', ...r.flags.map(f => \`  \${f.flag} (\${f.prop.padEnd(11)}) — \${f.desc}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, FLAGS, inspectFlags, run, panelConfig: {
    sample: 'gimsu', modes: ['Inspect flags', 'All flags', 'JSON'], code: true,
    placeholder: 'Enter JS RegExp flags (e.g., gim, dgu, gv)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectFlags, MAX_INPUT_BYTES } = require('./core.js');
test('validates JS RegExp flags and sorts them canonically', () => {
  const r = inspectFlags('mig');
  assert.equal(r.canonical, 'gim');
  assert.equal(r.flags.length, 3);
});
test('rejects unknown, duplicate, incompatible u+v flags, and oversized input', () => {
  assert.throws(() => inspectFlags('gx'), /Unknown flag/);
  assert.throws(() => inspectFlags('gg'), /Duplicate flag/);
  assert.throws(() => inspectFlags('uv'), /cannot be combined/);
  assert.throws(() => inspectFlags('g'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'regex-cheat-lookup', name: 'Regex syntax cheatsheet lookup', category: 'Developer', icon: 'code',
    description: 'Search regular expression tokens, anchors, quantifiers, lookarounds, and character classes offline.',
    tags: 'regex regexp cheatsheet syntax lookahead lookbehind character class reference',
    rank: 535, maxInputBytes: 512
  },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const ITEMS = [
    ['^ / $','Anchor','Start / end of string (or line with /m)'],
    ['\\\\b / \\\\B','Anchor','Word boundary / non-word boundary'],
    ['\\\\d / \\\\D','Class','Digit [0-9] / non-digit'],
    ['\\\\w / \\\\W','Class','Word char [A-Za-z0-9_] / non-word'],
    ['\\\\s / \\\\S','Class','Whitespace / non-whitespace'],
    ['.','Class','Any char except line terminators (all chars with /s)'],
    ['[abc] / [^abc]','Class','Character set / negated character set'],
    ['* / + / ?','Quantifier','0+, 1+, or 0..1 repetitions (greedy)'],
    ['*? / +? / ??','Quantifier','Lazy (non-greedy) minimal repetitions'],
    ['{n,m}','Quantifier','Between n and m repetitions'],
    ['(abc)','Group','Capturing group ($1, \\\\1)'],
    ['(?:abc)','Group','Non-capturing group (no backreference)'],
    ['(?<name>abc)','Group','Named capturing group (\\\\k<name>)'],
    ['(?=abc)','Lookaround','Positive lookahead (must follow)'],
    ['(?!abc)','Lookaround','Negative lookahead (must not follow)'],
    ['(?<=abc)','Lookaround','Positive lookbehind (must precede)'],
    ['(?<!abc)','Lookaround','Negative lookbehind (must not precede)'],
    ['\\\\p{Letter}','Unicode','Unicode property escape (requires /u or /v)'],
    ['a|b','Alternation','Match a or b (left-to-right)']
  ].map(([token, category, meaning]) => ({ token, category, meaning }));
  function lookupRegexSyntax(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 512 byte limit.');
    const q = query.trim().toLowerCase();
    if (!q) return ITEMS;
    const hits = ITEMS.filter(x => \`\${x.token} \${x.category} \${x.meaning}\`.toLowerCase().includes(q));
    if (!hits.length) throw new Error(\`No regex syntax entry matches "\${query.trim()}".\`);
    return hits;
  }
  function run(input, mode = 'Search') {
    const rows = mode === 'All tokens' ? ITEMS : lookupRegexSyntax(input);
    return ['TOKEN           CATEGORY     MEANING', ...rows.map(r => \`\${r.token.padEnd(14)}  \${r.category.padEnd(11)}  \${r.meaning}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, ITEMS, lookupRegexSyntax, run, panelConfig: {
    sample: 'lookaround', modes: ['Search', 'All tokens'], code: true,
    placeholder: 'Search regex syntax (lookaround, quantifier, unicode, group)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupRegexSyntax, ITEMS, MAX_INPUT_BYTES } = require('./core.js');
test('searches regex syntax reference by token, category, or description', () => {
  assert.ok(ITEMS.length >= 18);
  assert.equal(lookupRegexSyntax('lookaround').length, 4);
  assert.ok(lookupRegexSyntax('non-capturing')[0].token.includes('(?:'));
});
test('rejects unmatched queries and oversized input', () => {
  assert.throws(() => lookupRegexSyntax('zzzmissing'), /No regex syntax/);
  assert.throws(() => lookupRegexSyntax('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});`
});


// ===================== DEVELOPER TOOLS BATCH 2 (Ranks 536-555) =====================

TOOLS.push({
  meta: {
    id: 'git-command-builder', name: 'Git command reference & builder', category: 'Developer', icon: 'code',
    description: 'Search safe, modern Git commands for undoing commits, rebasing, stashing, bisecting, and worktrees.',
    tags: 'git command undo amend rebase stash worktree bisect cherry-pick reflog',
    rank: 536, maxInputBytes: 512
  },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const CMDS = [
    ['Undo last commit (keep staged)','git reset --soft HEAD~1','Moves HEAD back 1 commit, keeping changes staged'],
    ['Unstage file','git restore --staged <file>','Removes file from index without losing working edits'],
    ['Discard unstaged edits','git restore <file>','Reverts working tree file to HEAD'],
    ['Amend commit message','git commit --amend -m "<msg>"','Rewrites last local commit message'],
    ['Interactive squash last N','git rebase -i HEAD~3','Squash, fixup, or reorder recent local commits'],
    ['Stash including untracked','git stash push -u -m "<note>"','Saves tracked and untracked changes safely'],
    ['Apply and drop latest stash','git stash pop','Restores latest stash and removes it from stack'],
    ['Create and switch branch','git switch -c <branch>','Modern replacement for checkout -b'],
    ['Cherry-pick single commit','git cherry-pick <sha>','Applies one commit onto current branch'],
    ['Safe force push','git push --force-with-lease','Refuses overwrite if remote moved unexpectedly'],
    ['Recover lost commit','git reflog','Lists recent HEAD positions for recovery'],
    ['Add linked worktree','git worktree add ../<dir> <branch>','Check out second branch in parallel directory'],
    ['Binary search regression','git bisect start && git bisect bad && git bisect good <tag>','Finds first bad commit in O(log n)'],
    ['Annotated release tag','git tag -a v1.0.0 -m "Release v1.0.0"','Creates signed/annotated Git tag'],
    ['Compact graph log','git log --oneline --graph --decorate -n 20','Visual branch history overview']
  ].map(([task, command, note]) => ({ task, command, note }));
  function lookupGit(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 512 byte limit.');
    const q = query.trim().toLowerCase();
    if (!q) return CMDS;
    const hits = CMDS.filter(c => \`\${c.task} \${c.command} \${c.note}\`.toLowerCase().includes(q));
    if (!hits.length) throw new Error(\`No Git command matches "\${query.trim()}".\`);
    return hits;
  }
  function run(input, mode = 'Search') {
    const rows = mode === 'All commands' ? CMDS : lookupGit(input);
    if (mode === 'JSON') return JSON.stringify(rows, null, 2);
    return rows.map(r => \`\${r.task}\\n  $ \${r.command}\\n  # \${r.note}\`).join('\\n\\n');
  }
  return { MAX_INPUT_BYTES, CMDS, lookupGit, run, panelConfig: {
    sample: 'undo', modes: ['Search', 'All commands', 'JSON'], code: true,
    placeholder: 'Search Git task (undo, stash, rebase, worktree, bisect, force)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupGit, CMDS, MAX_INPUT_BYTES } = require('./core.js');
test('searches modern Git commands accurately', () => {
  assert.ok(CMDS.length >= 15);
  assert.match(lookupGit('undo')[0].command, /git reset --soft HEAD~1/);
  assert.match(lookupGit('force')[0].command, /--force-with-lease/);
});
test('rejects unmatched queries and oversized input', () => {
  assert.throws(() => lookupGit('zzznotgit'), /No Git command/);
  assert.throws(() => lookupGit('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'chmod-symbolic-table', name: 'Chmod symbolic & octal reference', category: 'Developer', icon: 'lock',
    description: 'Look up Unix chmod octal/symbolic permissions (600–777, SUID/SGID/sticky) and decode modes.',
    tags: 'chmod symbolic octal table rwx suid sgid sticky unix permissions',
    rank: 537, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const PRESETS = [
    ['0600','-rw-------','Private files, SSH private keys (~/.ssh/id_ed25519)'],
    ['0640','-rw-r-----','Group-readable config/log files'],
    ['0644','-rw-r--r--','Standard static web files & source code'],
    ['0700','drwx------','Private user directory (~/.ssh)'],
    ['0750','drwxr-x---','Group-shared service directory'],
    ['0755','drwxr-xr-x','Standard executable scripts & public directories'],
    ['0775','drwxrwxr-x','Team-writable shared project directories'],
    ['1777','drwxrwxrwt','Sticky-bit world-writable temp dir (/tmp)'],
    ['2755','drwxr-sr-x','SGID directory (new files inherit group)'],
    ['4755','-rwsr-xr-x','SUID executable (runs with owner EUID — audit carefully)']
  ].map(([octal, symbolic, useCase]) => ({ octal, symbolic, useCase }));
  const tri = (d, sp, ch) => ((d&4)?'r':'-') + ((d&2)?'w':'-') + (sp ? ((d&1)?ch:ch.toUpperCase()) : ((d&1)?'x':'-'));
  function decodeChmod(query) {
    if (typeof query !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const q = query.trim();
    if (!q) return { kind: 'table', rows: PRESETS };
    if (/^[0-7]{3,4}$/.test(q)) {
      const p = q.padStart(4, '0');
      const [s, u, g, o] = Array.from(p, Number);
      const sym = tri(u, s & 4, 's') + tri(g, s & 2, 's') + tri(o, s & 1, 't');
      return { kind: 'mode', octal: p, symbolic: sym, special: [(s&4)&&'SUID',(s&2)&&'SGID',(s&1)&&'Sticky'].filter(Boolean) };
    }
    const low = q.toLowerCase();
    const hits = PRESETS.filter(r => \`\${r.octal} \${r.symbolic} \${r.useCase}\`.toLowerCase().includes(low));
    if (!hits.length) throw new Error(\`No chmod preset or valid octal mode matches "\${q}".\`);
    return { kind: 'table', rows: hits };
  }
  function run(input, mode = 'Lookup / Decode') {
    const r = mode === 'Common table' ? { kind: 'table', rows: PRESETS } : decodeChmod(input);
    if (r.kind === 'mode') {
      return \`Octal   : \${r.octal}\\nSymbolic: \${r.symbolic}\\nSpecial : \${r.special.length ? r.special.join(', ') : 'None'}\\nCommand : chmod \${r.octal} <path>\`;
    }
    return ['OCTAL  SYMBOLIC    COMMON USE CASE', ...r.rows.map(x => \`\${x.octal}   \${x.symbolic}  \${x.useCase}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, PRESETS, decodeChmod, run, panelConfig: {
    sample: '4755', modes: ['Lookup / Decode', 'Common table'], code: true,
    placeholder: 'Octal mode (644, 755, 1777, 4755) or keyword (ssh, sticky)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { decodeChmod, MAX_INPUT_BYTES } = require('./core.js');
test('decodes 3- and 4-digit octal modes including SUID/SGID/sticky bits', () => {
  assert.equal(decodeChmod('755').symbolic, 'rwxr-xr-x');
  assert.equal(decodeChmod('4755').symbolic, 'rwsr-xr-x');
  assert.equal(decodeChmod('1777').symbolic, 'rwxrwxrwt');
  assert.equal(decodeChmod('ssh').rows[0].octal, '0600');
});
test('rejects invalid octal digits and oversized input', () => {
  assert.throws(() => decodeChmod('888'), /No chmod preset/);
  assert.throws(() => decodeChmod('7'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'subnet-mask-table', name: 'IPv4 CIDR & subnet mask table', category: 'Developer', icon: 'code',
    description: 'Look up IPv4 /0–/32 CIDR prefixes, subnet masks, wildcard masks, and usable host counts.',
    tags: 'subnet mask cidr table ipv4 wildcard hosts prefix network cheatsheet',
    rank: 538, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const toIp = n => \`\${(n>>>24)&255}.\${(n>>>16)&255}.\${(n>>>8)&255}.\${n&255}\`;
  const TABLE = Array.from({ length: 33 }, (_, p) => {
    const mask = p === 0 ? 0 : ((0xffffffff << (32 - p)) >>> 0);
    const wild = (~mask) >>> 0;
    const total = Math.pow(2, 32 - p);
    const usable = p === 32 ? 1 : p === 31 ? 2 : Math.max(0, total - 2);
    return { prefix: '/' + p, bits: p, mask: toIp(mask), wildcard: toIp(wild), total, usable };
  });
  function lookupSubnet(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 256 byte limit.');
    const q = query.trim();
    if (!q) return TABLE;
    const pm = /^\\/?(\\d{1,2})$/.exec(q);
    if (pm) {
      const n = Number(pm[1]);
      if (n <= 32) return [TABLE[n]];
      throw new Error('CIDR prefix must be between /0 and /32.');
    }
    const hm = /^(?:>=|min\\s+)?(\\d+)\\s*hosts?$/i.exec(q);
    if (hm) {
      const need = Number(hm[1]);
      const match = [...TABLE].reverse().find(r => r.usable >= need);
      if (!match) throw new Error('No IPv4 CIDR block fits that many hosts.');
      return [match];
    }
    const exact = TABLE.filter(r => r.mask === q || r.wildcard === q);
    if (exact.length) return exact;
    throw new Error(\`Enter /prefix (/24), subnet mask (255.255.255.0), or host count (e.g., "500 hosts").\`);
  }
  function run(input, mode = 'Lookup') {
    const rows = mode === 'Full /0–/32 table' ? TABLE : lookupSubnet(input);
    if (mode === 'JSON') return JSON.stringify(rows, null, 2);
    return ['CIDR  SUBNET MASK      WILDCARD         USABLE HOSTS', ...rows.map(r => \`\${r.prefix.padEnd(4)}  \${r.mask.padEnd(15)}  \${r.wildcard.padEnd(15)}  \${r.usable.toLocaleString()}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, TABLE, lookupSubnet, run, panelConfig: {
    sample: '/24', modes: ['Lookup', 'Full /0–/32 table', 'JSON'], code: true,
    placeholder: 'e.g., /24, 255.255.252.0, or 500 hosts…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { TABLE, lookupSubnet, MAX_INPUT_BYTES } = require('./core.js');
test('maps all 33 IPv4 CIDR prefixes, masks, wildcards, and minimum-host fits', () => {
  assert.equal(TABLE.length, 33);
  assert.equal(lookupSubnet('/24')[0].mask, '255.255.255.0');
  assert.equal(lookupSubnet('/24')[0].usable, 254);
  assert.equal(lookupSubnet('255.255.252.0')[0].prefix, '/22');
  assert.equal(lookupSubnet('500 hosts')[0].prefix, '/23');
  assert.equal(lookupSubnet('/31')[0].usable, 2);
});
test('rejects invalid prefixes and oversized input', () => {
  assert.throws(() => lookupSubnet('/33'), /between \\/0 and \\/32/);
  assert.throws(() => lookupSubnet('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'cidr-contains-ip', name: 'CIDR IP membership checker', category: 'Developer', icon: 'code',
    description: 'Check whether one or more IPv4 addresses fall inside a given IPv4 CIDR block offline.',
    tags: 'cidr contains ip ipv4 match subnet firewall allowlist network check',
    rank: 539, maxInputBytes: 16384
  },
  core: `  const MAX_INPUT_BYTES = 16384;
  const enc = new TextEncoder();
  function parseIpv4(s) {
    const m = /^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$/.exec(s.trim());
    if (!m) throw new Error(\`Invalid IPv4 address "\${s}".\`);
    const o = [1,2,3,4].map(i => { const v = Number(m[i]); if ((m[i].length > 1 && m[i][0] === '0') || v > 255) throw new Error(\`Invalid octet "\${m[i]}".\`); return v; });
    return (((o[0]<<24)|(o[1]<<16)|(o[2]<<8)|o[3]) >>> 0);
  }
  const toIp = n => \`\${(n>>>24)&255}.\${(n>>>16)&255}.\${(n>>>8)&255}.\${n&255}\`;
  function checkCidrContains(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 16,384 byte limit.');
    const tokens = input.trim().split(/[,\\r\\n]+/).map(s => s.trim()).filter(Boolean);
    if (tokens.length < 2) throw new Error('Provide "CIDR, ip1[, ip2...]" (e.g., 10.20.0.0/16, 10.20.5.9).');
    const [ipStr, prefStr] = tokens[0].split('/');
    if (!prefStr || !/^\\d{1,2}$/.test(prefStr) || Number(prefStr) > 32) throw new Error('First entry must be a valid IPv4 CIDR (e.g., 10.20.0.0/16).');
    const prefix = Number(prefStr);
    const mask = prefix === 0 ? 0 : ((0xffffffff << (32 - prefix)) >>> 0);
    const network = (parseIpv4(ipStr) & mask) >>> 0;
    const broadcast = (network | (~mask >>> 0)) >>> 0;
    const results = tokens.slice(1).map(ip => {
      const val = parseIpv4(ip);
      const inside = ((val & mask) >>> 0) === network;
      return { ip, inside };
    });
    return { cidr: \`\${toIp(network)}/\${prefix}\`, range: \`\${toIp(network)} – \${toIp(broadcast)}\`, results };
  }
  function run(input, mode = 'Report') {
    const r = checkCidrContains(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`CIDR : \${r.cidr} (\${r.range})\`, '', ...r.results.map(x => \`\${x.inside ? 'MATCH  ' : 'OUTSIDE'}  \${x.ip}\`)].join('\\n');
  }
  return { MAX_INPUT_BYTES, checkCidrContains, run, panelConfig: {
    sample: '10.20.0.0/16\\n10.20.5.42\\n10.21.0.1\\n10.20.255.254', modes: ['Report', 'JSON'], code: true,
    placeholder: 'Line 1: CIDR (10.20.0.0/16), lines 2+: IPv4 addresses…', limitText: 'Up to 16,384 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { checkCidrContains, MAX_INPUT_BYTES } = require('./core.js');
test('tests IPv4 membership against CIDR blocks accurately including /0 and /32', () => {
  const r = checkCidrContains('10.20.0.0/16, 10.20.5.42, 10.21.0.1');
  assert.equal(r.results[0].inside, true);
  assert.equal(r.results[1].inside, false);
  assert.equal(checkCidrContains('0.0.0.0/0, 255.255.255.255').results[0].inside, true);
  assert.equal(checkCidrContains('192.168.1.9/32, 192.168.1.9').results[0].inside, true);
});
test('rejects invalid IPs, bad prefixes, and oversized input', () => {
  assert.throws(() => checkCidrContains('10.0.0.0/33, 10.0.0.1'), /valid IPv4 CIDR/);
  assert.throws(() => checkCidrContains('10.0.0.0/8, 10.01.0.1'), /Invalid octet/);
  assert.throws(() => checkCidrContains('10.0.0.0/8,' + '1.1.1.1,'.repeat(3000)), /16,384 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'ip-range-to-cidr', name: 'IPv4 range to minimal CIDRs', category: 'Developer', icon: 'code',
    description: 'Convert any start–end IPv4 address range into the minimal exact list of CIDR blocks offline.',
    tags: 'ip range to cidr ipv4 aggregate minimal blocks firewall routing',
    rank: 540, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function parseIpBig(s) {
    const m = /^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$/.exec(s.trim());
    if (!m) throw new Error(\`Invalid IPv4 address "\${s}".\`);
    let acc = 0n;
    for (let i = 1; i <= 4; i++) {
      const v = Number(m[i]);
      if ((m[i].length > 1 && m[i][0] === '0') || v > 255) throw new Error(\`Invalid octet "\${m[i]}".\`);
      acc = (acc << 8n) | BigInt(v);
    }
    return acc;
  }
  const bigToIp = n => \`\${(n>>24n)&255n}.\${(n>>16n)&255n}.\${(n>>8n)&255n}.\${n&255n}\`;
  function ipRangeToCidrs(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/\\s*(?:-|to|–|,)\\s*/i).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter "startIP - endIP" (e.g., 192.168.1.1 - 192.168.1.5).');
    let cur = parseIpBig(parts[0]);
    const end = parseIpBig(parts[1]);
    if (cur > end) throw new Error('Start IP must be less than or equal to End IP.');
    const cidrs = [];
    while (cur <= end) {
      let tz = 0;
      if (cur === 0n) tz = 32;
      else { let tmp = cur; while ((tmp & 1n) === 0n && tz < 32) { tmp >>= 1n; tz++; } }
      const rem = end - cur + 1n;
      let spanBits = 0;
      while ((1n << BigInt(spanBits + 1)) <= rem && spanBits < 32) spanBits++;
      const bits = Math.min(tz, spanBits);
      cidrs.push(\`\${bigToIp(cur)}/\${32 - bits}\`);
      cur += 1n << BigInt(bits);
    }
    return { start: bigToIp(parseIpBig(parts[0])), end: bigToIp(end), totalAddresses: (end - parseIpBig(parts[0]) + 1n).toString(), cidrs };
  }
  function run(input, mode = 'CIDR list') {
    const r = ipRangeToCidrs(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`Range: \${r.start} – \${r.end} (\${r.totalAddresses} addresses → \${r.cidrs.length} CIDR block(s)):\`, '', ...r.cidrs].join('\\n');
  }
  return { MAX_INPUT_BYTES, ipRangeToCidrs, run, panelConfig: {
    sample: '192.168.1.1 - 192.168.1.5', modes: ['CIDR list', 'JSON'], code: true,
    placeholder: 'e.g., 192.168.1.1 - 192.168.1.5 or 10.0.0.0 - 10.0.3.255…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { ipRangeToCidrs, MAX_INPUT_BYTES } = require('./core.js');
test('decomposes IPv4 ranges into minimal exact CIDR blocks including full 0.0.0.0-255.255.255.255', () => {
  assert.deepEqual(ipRangeToCidrs('192.168.1.1 - 192.168.1.5').cidrs, ['192.168.1.1/32','192.168.1.2/31','192.168.1.4/31']);
  assert.deepEqual(ipRangeToCidrs('10.0.0.0 - 10.0.3.255').cidrs, ['10.0.0.0/22']);
  assert.deepEqual(ipRangeToCidrs('0.0.0.0 - 255.255.255.255').cidrs, ['0.0.0.0/0']);
});
test('rejects reversed ranges and oversized input', () => {
  assert.throws(() => ipRangeToCidrs('10.0.0.5 - 10.0.0.1'), /less than or equal/);
  assert.throws(() => ipRangeToCidrs('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'ipv4-validator', name: 'IPv4 validator & scope classifier', category: 'Developer', icon: 'code',
    description: 'Strictly validate IPv4 addresses (rejecting leading zeros) and classify private/reserved RFC ranges.',
    tags: 'ipv4 validate rfc1918 private public cgnat loopback multicast network',
    rank: 541, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function classifyIpv4(o) {
    const [a, b, c] = o;
    if (a === 0) return 'Current network (RFC 1122 0.0.0.0/8)';
    if (a === 10) return 'Private RFC 1918 (10.0.0.0/8)';
    if (a === 100 && b >= 64 && b <= 127) return 'Shared CGNAT (RFC 6598 100.64.0.0/10)';
    if (a === 127) return 'Loopback (127.0.0.0/8)';
    if (a === 169 && b === 254) return 'Link-Local APIPA (169.254.0.0/16)';
    if (a === 172 && b >= 16 && b <= 31) return 'Private RFC 1918 (172.16.0.0/12)';
    if (a === 192 && b === 0 && c === 2) return 'Documentation TEST-NET-1 (RFC 5737)';
    if (a === 192 && b === 168) return 'Private RFC 1918 (192.168.0.0/16)';
    if (a === 198 && b === 51 && c === 100) return 'Documentation TEST-NET-2 (RFC 5737)';
    if (a === 203 && b === 0 && c === 113) return 'Documentation TEST-NET-3 (RFC 5737)';
    if (a >= 224 && a <= 239) return 'Multicast (224.0.0.0/4)';
    if (a === 255 && b === 255 && c === 255 && o[3] === 255) return 'Limited Broadcast';
    if (a >= 240) return 'Reserved for future use (240.0.0.0/4)';
    return 'Public / Globally routable';
  }
  function validateIpv4(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    const parts = s.split('.');
    if (parts.length !== 4) return { valid: false, input: s, reason: 'IPv4 must contain exactly 4 dot-separated octets.' };
    const octets = [];
    for (const p of parts) {
      if (!/^\\d{1,3}$/.test(p)) return { valid: false, input: s, reason: \`Octet "\${p}" is not a decimal number.\` };
      if (p.length > 1 && p[0] === '0') return { valid: false, input: s, reason: \`Leading zero in octet "\${p}" is ambiguous (octal risk).\` };
      const v = Number(p);
      if (v > 255) return { valid: false, input: s, reason: \`Octet "\${p}" exceeds 255.\` };
      octets.push(v);
    }
    const uint32 = (((octets[0]<<24)|(octets[1]<<16)|(octets[2]<<8)|octets[3]) >>> 0);
    return { valid: true, ip: octets.join('.'), scope: classifyIpv4(octets), uint32, hex: '0x' + uint32.toString(16).padStart(8, '0') };
  }
  function run(input, mode = 'Validate') {
    const r = validateIpv4(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (!r.valid) return \`Valid : NO\\nInput : \${r.input}\\nReason: \${r.reason}\`;
    return \`Valid : YES\\nIPv4  : \${r.ip}\\nScope : \${r.scope}\\nUint32: \${r.uint32} (\${r.hex})\`;
  }
  return { MAX_INPUT_BYTES, validateIpv4, run, panelConfig: {
    sample: '100.64.12.5', modes: ['Validate', 'JSON'], code: true,
    placeholder: 'Enter an IPv4 address (e.g., 192.168.1.1, 100.64.12.5)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { validateIpv4, MAX_INPUT_BYTES } = require('./core.js');
test('validates IPv4 addresses and classifies private, CGNAT, documentation, and public scopes', () => {
  assert.match(validateIpv4('100.64.0.1').scope, /CGNAT/);
  assert.match(validateIpv4('192.168.1.1').scope, /RFC 1918/);
  assert.match(validateIpv4('8.8.8.8').scope, /Public/);
  assert.equal(validateIpv4('192.168.01.1').valid, false);
  assert.equal(validateIpv4('256.0.0.1').valid, false);
});
test('rejects oversized input', () => {
  assert.throws(() => validateIpv4('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'ipv6-validator', name: 'IPv6 validator & RFC 5952 canonicalizer', category: 'Developer', icon: 'code',
    description: 'Validate IPv6 addresses (incl. :: and IPv4-mapped), expand/compress per RFC 5952, and classify scope.',
    tags: 'ipv6 validate compress expand rfc5952 rfc4291 canonical scope address',
    rank: 542, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function parseIpv6Groups(raw) {
    let s = raw.trim().replace(/%.*$/, '');
    if (!s) return { error: 'Empty IPv6 address.' };
    if ((s.match(/::/g) || []).length > 1) return { error: 'IPv6 cannot contain more than one "::" compression.' };
    if (/:::/.test(s)) return { error: 'Invalid ":::" sequence.' };
    const v4m = /:(\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3})$/.exec(s);
    if (v4m) {
      const oct = v4m[1].split('.');
      if (oct.some(x => (x.length > 1 && x[0] === '0') || Number(x) > 255)) return { error: 'Invalid embedded IPv4 suffix.' };
      const o = oct.map(Number);
      const hi = ((o[0] << 8) | o[1]).toString(16), lo = ((o[2] << 8) | o[3]).toString(16);
      s = s.slice(0, v4m.index + 1) + hi + ':' + lo;
    }
    const halves = s.split('::');
    const left = halves[0] ? halves[0].split(':') : [];
    const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
    const all = [...left, ...right];
    for (const g of all) if (!/^[0-9a-f]{1,4}$/i.test(g)) return { error: \`Invalid 16-bit hextet "\${g}".\` };
    if (halves.length === 1 && left.length !== 8) return { error: \`Expected 8 groups without "::", found \${left.length}.\` };
    if (halves.length === 2 && left.length + right.length >= 8) return { error: '"::" must compress at least one zero group.' };
    const fill = halves.length === 2 ? new Array(8 - left.length - right.length).fill(0) : [];
    return { groups: [...left.map(x => parseInt(x, 16)), ...fill, ...right.map(x => parseInt(x, 16))] };
  }
  function compressRfc5952(g) {
    let bestStart = -1, bestLen = 1, curStart = -1, curLen = 0;
    for (let i = 0; i < 8; i++) {
      if (g[i] === 0) { if (curStart === -1) curStart = i; curLen++; if (curLen > bestLen) { bestStart = curStart; bestLen = curLen; } }
      else { curStart = -1; curLen = 0; }
    }
    const hex = g.map(x => x.toString(16));
    if (bestStart === -1) return hex.join(':');
    return hex.slice(0, bestStart).join(':') + '::' + hex.slice(bestStart + bestLen).join(':');
  }
  function classifyIpv6(g) {
    if (g.every(x => x === 0)) return 'Unspecified (::/128)';
    if (g.slice(0, 7).every(x => x === 0) && g[7] === 1) return 'Loopback (::1/128)';
    if (g.slice(0, 5).every(x => x === 0) && g[5] === 0xffff) return 'IPv4-mapped (::ffff:0:0/96)';
    if ((g[0] & 0xff00) === 0xff00) return 'Multicast (ff00::/8)';
    if ((g[0] & 0xffc0) === 0xfe80) return 'Link-Local Unicast (fe80::/10)';
    if ((g[0] & 0xfe00) === 0xfc00) return 'Unique Local Address ULA (fc00::/7)';
    if (g[0] === 0x2001 && g[1] === 0x0db8) return 'Documentation (2001:db8::/32)';
    if ((g[0] & 0xe000) === 0x2000) return 'Global Unicast (2000::/3)';
    return 'Reserved / Special';
  }
  function validateIpv6(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const res = parseIpv6Groups(input);
    if (res.error) return { valid: false, input: input.trim(), reason: res.error };
    return {
      valid: true,
      expanded: res.groups.map(x => x.toString(16).padStart(4, '0')).join(':'),
      compressed: compressRfc5952(res.groups),
      scope: classifyIpv6(res.groups)
    };
  }
  function run(input, mode = 'Validate') {
    const r = validateIpv6(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (!r.valid) return \`Valid : NO\\nInput : \${r.input}\\nReason: \${r.reason}\`;
    return \`Valid     : YES\\nCompressed: \${r.compressed}\\nExpanded  : \${r.expanded}\\nScope     : \${r.scope}\`;
  }
  return { MAX_INPUT_BYTES, validateIpv6, run, panelConfig: {
    sample: '2001:0db8:0000:0000:0000:ff00:0042:8329', modes: ['Validate', 'JSON'], code: true,
    placeholder: 'Enter an IPv6 address (e.g., 2001:db8::1, ::ffff:192.0.2.1)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { validateIpv6, MAX_INPUT_BYTES } = require('./core.js');
test('validates, expands, compresses per RFC 5952, and classifies IPv6 scopes', () => {
  const r = validateIpv6('2001:0db8:0000:0000:0000:ff00:0042:8329');
  assert.equal(r.valid, true);
  assert.equal(r.compressed, '2001:db8::ff00:42:8329');
  assert.match(r.scope, /Documentation/);
  const v4m = validateIpv6('::ffff:192.0.2.1');
  assert.equal(v4m.valid, true);
  assert.match(v4m.scope, /IPv4-mapped/);
  assert.equal(validateIpv6('2001::1::2').valid, false);
});
test('rejects oversized input', () => {
  assert.throws(() => validateIpv6('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'mac-oui-format', name: 'MAC OUI prefix & vendor checker', category: 'Developer', icon: 'code',
    description: 'Extract and format 24-bit IEEE OUI prefixes and identify common virtualization & reserved OUIs.',
    tags: 'mac oui prefix vendor ieee vmware docker qemu virtualbox multicast',
    rank: 543, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const KNOWN = Object.assign(Object.create(null), {
    '00005E': 'IANA / VRRP / HSRP reserved',
    '01005E': 'IPv4 Multicast (RFC 1112)',
    '005056': 'VMware ESXi / Workstation',
    '000C29': 'VMware auto-generated',
    '080027': 'Oracle VirtualBox',
    '525400': 'QEMU / KVM / libvirt',
    '00155D': 'Microsoft Hyper-V',
    '001C42': 'Parallels Desktop',
    '0242AC': 'Docker bridge container (LAA)',
    'B827EB': 'Raspberry Pi Foundation',
    'DCA632': 'Raspberry Pi Trading',
    'E45F01': 'Raspberry Pi Trading',
    'ACDE48': 'IEEE Private / Documentation'
  });
  function inspectOui(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const hex = input.trim().replace(/[:.\\-\\s]/g, '').toUpperCase();
    if (!/^[0-9A-F]{6}$|^[0-9A-F]{12}$/.test(hex)) throw new Error('Enter a 6-hex OUI prefix (00:50:56) or full 12-hex MAC address.');
    const oui = hex.slice(0, 6);
    const b0 = parseInt(oui.slice(0, 2), 16);
    let note = KNOWN[oui] || (oui.startsWith('3333') ? 'IPv6 Multicast (RFC 2464 33:33:xx)' : null);
    if (!note) note = (b0 & 2) ? 'Locally Administered (LAA — no IEEE OUI assignment)' : 'Unlisted IEEE OUI (offline subset)';
    return {
      ouiColon: \`\${oui.slice(0,2)}:\${oui.slice(2,4)}:\${oui.slice(4,6)}\`,
      ouiHyphen: \`\${oui.slice(0,2)}-\${oui.slice(2,4)}-\${oui.slice(4,6)}\`,
      ouiBare: oui,
      multicast: Boolean(b0 & 1),
      locallyAdministered: Boolean(b0 & 2),
      assignment: note
    };
  }
  function run(input, mode = 'Inspect') {
    const r = inspectOui(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`OUI (colon)  : \${r.ouiColon}\`,
      \`OUI (hyphen) : \${r.ouiHyphen}\`,
      \`OUI (bare)   : \${r.ouiBare}\`,
      \`Flags        : \${r.multicast ? 'Multicast' : 'Unicast'} · \${r.locallyAdministered ? 'LAA (local)' : 'UAA (universal)'}\`,
      \`Assignment   : \${r.assignment}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, inspectOui, run, panelConfig: {
    sample: '52:54:00:12:34:56', modes: ['Inspect', 'JSON'], code: true,
    placeholder: 'Full MAC (52:54:00:12:34:56) or 24-bit OUI (00-50-56)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectOui, MAX_INPUT_BYTES } = require('./core.js');
test('extracts OUI prefixes and identifies common virtualization/reserved OUIs', () => {
  const r = inspectOui('52:54:00:12:34:56');
  assert.equal(r.ouiColon, '52:54:00');
  assert.match(r.assignment, /QEMU/);
  assert.match(inspectOui('33:33:00:00:00:01').assignment, /IPv6 Multicast/);
  assert.equal(inspectOui('02-42-ac').locallyAdministered, true);
});
test('rejects invalid lengths and oversized input', () => {
  assert.throws(() => inspectOui('00:11'), /6-hex OUI .*12-hex MAC/);
  assert.throws(() => inspectOui('a'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'uuid-v1-v3-v5-inspect', name: 'UUID version, variant & timestamp inspector', category: 'Developer', icon: 'hash',
    description: 'Inspect any UUID (v1–v8, Nil/Max), extract variant bits, and decode v1 Gregorian / v7 Unix timestamps.',
    tags: 'uuid inspect version v1 v3 v4 v5 v7 timestamp variant rfc9562 guid',
    rank: 544, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const GREG_EPOCH_OFFSET_100NS = 122192928000000000n;
  const enc = new TextEncoder();
  const VER_NOTES = {
    1: 'v1 (Gregorian 100ns timestamp + MAC node)', 2: 'v2 (DCE Security)', 3: 'v3 (MD5 namespace hash)',
    4: 'v4 (Random CSPRNG)', 5: 'v5 (SHA-1 namespace hash)', 6: 'v6 (Reordered Gregorian timestamp)',
    7: 'v7 (Unix ms timestamp + random)', 8: 'v8 (Custom vendor layout)'
  };
  function inspectUuid(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().toLowerCase().replace(/^urn:uuid:/, '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s)) {
      throw new Error('Enter a canonical 36-char hyphenated UUID (xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx).');
    }
    const hex = s.replace(/-/g, '');
    if (/^0{32}$/.test(hex)) return { uuid: s, kind: 'Nil UUID (all zeros)', version: 0, variant: 'Nil' };
    if (/^f{32}$/.test(hex)) return { uuid: s, kind: 'Max UUID (all ones)', version: 15, variant: 'Max' };
    const version = parseInt(hex[12], 16);
    const vByte = parseInt(hex.slice(16, 18), 16);
    const variant = (vByte & 0x80) === 0 ? 'NCS backward compatible' : (vByte & 0xc0) === 0x80 ? 'RFC 4122 / RFC 9562' : (vByte & 0xe0) === 0xc0 ? 'Microsoft COM/DCOM' : 'Future reserved';
    const info = { uuid: s, version, kind: VER_NOTES[version] || \`Unknown version \${version}\`, variant };
    if (version === 1) {
      const timeLow = BigInt('0x' + hex.slice(0, 8));
      const timeMid = BigInt('0x' + hex.slice(8, 12));
      const timeHi = BigInt('0x' + hex.slice(13, 16));
      const ticks = (timeHi << 48n) | (timeMid << 32n) | timeLow;
      const unixMs = Number((ticks - GREG_EPOCH_OFFSET_100NS) / 10000n);
      info.timestampIso = new Date(unixMs).toISOString();
      info.clockSeq = ((parseInt(hex.slice(16, 20), 16)) & 0x3fff);
      info.node = hex.slice(20).match(/../g).join(':');
    } else if (version === 7) {
      const unixMs = Number(BigInt('0x' + hex.slice(0, 12)));
      info.timestampIso = new Date(unixMs).toISOString();
      info.unixMs = unixMs;
    }
    return info;
  }
  function run(input, mode = 'Inspect') {
    const r = inspectUuid(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const out = [\`UUID    : \${r.uuid}\`, \`Version : \${r.kind}\`, \`Variant : \${r.variant}\`];
    if (r.timestampIso) out.push(\`Time UTC: \${r.timestampIso}\`);
    if (r.clockSeq !== undefined) out.push(\`ClockSeq: \${r.clockSeq} · Node: \${r.node}\`);
    return out.join('\\n');
  }
  return { MAX_INPUT_BYTES, inspectUuid, run, panelConfig: {
    sample: '0195a2b0-0000-7000-8000-000000000001', modes: ['Inspect', 'JSON'], code: true,
    placeholder: 'Paste any UUID (v1, v3, v4, v5, v7, Nil, Max)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectUuid, MAX_INPUT_BYTES } = require('./core.js');
test('inspects UUID v1 Gregorian timestamp, v5 hash, v7 Unix timestamp, and Nil UUID', () => {
  const v1 = inspectUuid('c232ab00-9414-11ec-b3c8-9f6bdeced846');
  assert.equal(v1.version, 1);
  assert.equal(v1.timestampIso, '2022-02-22T19:22:22.000Z');
  assert.equal(v1.node, '9f:6b:de:ce:d8:46');
  const v7 = inspectUuid('017f22e2-79b0-7cc3-98c4-dc0c0c07398f');
  assert.equal(v7.version, 7);
  assert.equal(v7.timestampIso, '2022-02-22T19:22:22.000Z');
  assert.equal(inspectUuid('00000000-0000-0000-0000-000000000000').variant, 'Nil');
});
test('rejects invalid UUID format and oversized input', () => {
  assert.throws(() => inspectUuid('not-a-uuid'), /36-char hyphenated UUID/);
  assert.throws(() => inspectUuid('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'ulid-decode', name: 'ULID timestamp & entropy decoder', category: 'Developer', icon: 'hash',
    description: 'Decode 26-character Crockford Base32 ULIDs into exact UTC timestamps and 80-bit random hex.',
    tags: 'ulid decode crockford base32 timestamp entropy sortable id',
    rank: 545, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const CROCK = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const enc = new TextEncoder();
  function decodeUlid(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().toUpperCase();
    if (s.length !== 26) throw new Error('ULID must be exactly 26 Crockford Base32 characters.');
    if (CROCK.indexOf(s[0]) > 7) throw new Error('ULID timestamp overflow (first character must be 0–7).');
    let ts = 0n, rnd = 0n;
    for (let i = 0; i < 26; i++) {
      const idx = CROCK.indexOf(s[i]);
      if (idx === -1) throw new Error(\`Invalid Crockford Base32 character "\${s[i]}" at position \${i}.\`);
      if (i < 10) ts = (ts << 5n) | BigInt(idx);
      else rnd = (rnd << 5n) | BigInt(idx);
    }
    const unixMs = Number(ts);
    return {
      ulid: s,
      unixMs,
      isoUtc: new Date(unixMs).toISOString(),
      randomHex: rnd.toString(16).padStart(20, '0')
    };
  }
  function run(input, mode = 'Inspect') {
    const r = decodeUlid(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`ULID       : \${r.ulid}\`,
      \`UTC ISO    : \${r.isoUtc}\`,
      \`Unix ms    : \${r.unixMs}\`,
      \`80-bit rand: 0x\${r.randomHex}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, decodeUlid, run, panelConfig: {
    sample: '01ARZ3NDEKTSV4RRFFQ69G5FAV', modes: ['Inspect', 'JSON'], code: true,
    placeholder: 'Paste a 26-char ULID (e.g., 01ARZ3NDEKTSV4RRFFQ69G5FAV)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { decodeUlid, MAX_INPUT_BYTES } = require('./core.js');
test('decodes ULID specification vector accurately into UTC timestamp and 80-bit hex', () => {
  const r = decodeUlid('01ARZ3NDEKTSV4RRFFQ69G5FAV');
  assert.equal(r.unixMs, 1469922850259);
  assert.equal(r.isoUtc, '2016-07-30T23:54:10.259Z');
  assert.equal(decodeUlid('01ARYZ6S41TSV4RRFFQ69G5FAV').unixMs, 1469918176385);
  assert.equal(r.randomHex.length, 20);
});
test('rejects invalid characters, overflow first char, and oversized input', () => {
  assert.throws(() => decodeUlid('80000000000000000000000000'), /overflow/);
  assert.throws(() => decodeUlid('01ARZ3NDEKTSV4RRFFQ69G5FAI'), /Invalid Crockford/);
  assert.throws(() => decodeUlid('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'snowflake-id-decode', name: 'Snowflake 64-bit ID decoder', category: 'Developer', icon: 'hash',
    description: 'Decode 64-bit Discord, Twitter/X, or custom-epoch Snowflake IDs into UTC timestamp, worker, and sequence.',
    tags: 'snowflake id decode twitter discord 64bit timestamp worker sequence bigint',
    rank: 546, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const EPOCHS = { 'Discord (2015)': 1420070400000n, 'Twitter / X (2010)': 1288834974657n, 'Unix (1970)': 0n };
  const enc = new TextEncoder();
  function decodeSnowflake(input, mode = 'Discord (2015)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/[,\\s]+/).filter(Boolean);
    if (!parts.length || parts.length > 2) throw new Error('Enter a 64-bit integer Snowflake ID (optional ", customEpochMs").');
    if (!/^\\d{1,20}$/.test(parts[0])) throw new Error('Snowflake ID must be an unsigned 64-bit decimal integer.');
    const id = BigInt(parts[0]);
    if (id >= (1n << 64n)) throw new Error('Snowflake ID exceeds 64-bit unsigned range.');
    const epoch = parts[1] !== undefined ? BigInt(parts[1]) : (EPOCHS[mode] ?? EPOCHS['Discord (2015)']);
    const tsOffset = id >> 22n;
    const unixMs = Number(tsOffset + epoch);
    if (!Number.isFinite(unixMs) || Math.abs(unixMs) > 8.64e15) throw new Error('Decoded timestamp is outside JS Date range.');
    const datacenterId = Number((id >> 17n) & 31n);
    const workerId = Number((id >> 12n) & 31n);
    const sequence = Number(id & 4095n);
    return {
      id: id.toString(),
      epochMs: epoch.toString(),
      unixMs,
      isoUtc: new Date(unixMs).toISOString(),
      datacenterId,
      workerId,
      machineId10Bit: Number((id >> 12n) & 1023n),
      sequence
    };
  }
  function run(input, mode = 'Discord (2015)') {
    const r = decodeSnowflake(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Snowflake ID : \${r.id}\`,
      \`UTC ISO      : \${r.isoUtc}\`,
      \`Unix ms      : \${r.unixMs} (epoch \${r.epochMs})\`,
      \`Datacenter/Wk: \${r.datacenterId} / \${r.workerId} (10-bit node: \${r.machineId10Bit})\`,
      \`Sequence     : \${r.sequence}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, decodeSnowflake, run, panelConfig: {
    sample: '175928847299117063', modes: ['Discord (2015)', 'Twitter / X (2010)', 'Unix (1970)', 'JSON'], code: true,
    placeholder: '64-bit Snowflake ID (optional ", customEpochMs")…', limitText: 'Up to 256 bytes · BigInt exact', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { decodeSnowflake, MAX_INPUT_BYTES } = require('./core.js');
test('decodes Discord and Twitter Snowflake 64-bit IDs with BigInt precision', () => {
  const d = decodeSnowflake('175928847299117063', 'Discord (2015)');
  assert.equal(d.isoUtc, '2016-04-30T11:18:25.796Z');
  assert.equal(d.datacenterId, 1);
  assert.equal(d.workerId, 0);
  assert.equal(d.sequence, 7);
  const t = decodeSnowflake('1541815603606036480', 'Twitter / X (2010)');
  assert.equal(t.isoUtc, '2022-06-28T16:07:40.105Z');
});
test('rejects invalid Snowflake strings and oversized input', () => {
  assert.throws(() => decodeSnowflake('abc'), /unsigned 64-bit/);
  assert.throws(() => decodeSnowflake('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'objectid-decode', name: 'MongoDB ObjectId decoder', category: 'Developer', icon: 'hash',
    description: 'Decode 24-hex MongoDB ObjectIds into UTC creation timestamps, 5-byte random value, and 3-byte counter.',
    tags: 'mongodb objectid bson decode timestamp hex id database',
    rank: 547, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function decodeObjectId(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const hex = input.trim().replace(/^ObjectId\\(["']?|["']?\\)$/gi, '').toLowerCase();
    if (!/^[0-9a-f]{24}$/.test(hex)) throw new Error('MongoDB ObjectId must be exactly 24 hexadecimal characters.');
    const unixSec = parseInt(hex.slice(0, 8), 16) >>> 0;
    const randomHex = hex.slice(8, 18);
    const counter = parseInt(hex.slice(18, 24), 16);
    return { objectId: hex, unixSeconds: unixSec, isoUtc: new Date(unixSec * 1000).toISOString(), randomValueHex: randomHex, counter };
  }
  function run(input, mode = 'Inspect') {
    const r = decodeObjectId(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`ObjectId     : \${r.objectId}\`,
      \`Created UTC  : \${r.isoUtc}\`,
      \`Unix seconds : \${r.unixSeconds}\`,
      \`5-byte random: 0x\${r.randomValueHex}\`,
      \`3-byte count : \${r.counter} (0x\${r.counter.toString(16).padStart(6, '0')})\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, decodeObjectId, run, panelConfig: {
    sample: '507f1f77bcf86cd799439011', modes: ['Inspect', 'JSON'], code: true,
    placeholder: '24-hex ObjectId (e.g., 507f1f77bcf86cd799439011)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { decodeObjectId, MAX_INPUT_BYTES } = require('./core.js');
test('decodes MongoDB ObjectId timestamp, random segment, and counter accurately', () => {
  const r = decodeObjectId('507f1f77bcf86cd799439011');
  assert.equal(r.unixSeconds, 0x507f1f77);
  assert.equal(r.isoUtc, '2012-10-17T21:13:27.000Z');
  assert.equal(r.randomValueHex, 'bcf86cd799');
  assert.equal(r.counter, 0x439011);
});
test('rejects invalid ObjectIds and oversized input', () => {
  assert.throws(() => decodeObjectId('12345'), /24 hexadecimal/);
  assert.throws(() => decodeObjectId('a'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'nanoid-gen', name: 'NanoID CSPRNG generator', category: 'Developer', icon: 'hash',
    description: 'Generate unbiased URL-safe NanoIDs using Web Crypto CSPRNG (custom length 4–128, batch 1–50).',
    tags: 'nanoid id generator csprng url safe random token shortid',
    rank: 548, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const ALPHABETS = {
    'URL-safe (64)': 'useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict',
    'Alphanumeric (62)': '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
    'No lookalikes (49)': '346789ABCDEFGHJKLMNPQRTUVWXYabcdefghijkmnpqrtwxyz',
    'Hex lower (16)': '0123456789abcdef'
  };
  const enc = new TextEncoder();
  function randomNanoId(size, alphabet) {
    if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') {
      throw new Error('Web Crypto CSPRNG (crypto.getRandomValues) is unavailable.');
    }
    const mask = (2 << (31 - Math.clz32((alphabet.length - 1) | 1))) - 1;
    const step = Math.ceil((1.6 * mask * size) / alphabet.length);
    let id = '';
    const buf = new Uint8Array(step);
    while (id.length < size) {
      globalThis.crypto.getRandomValues(buf);
      for (let i = 0; i < step && id.length < size; i++) {
        const idx = buf[i] & mask;
        if (idx < alphabet.length) id += alphabet[idx];
      }
    }
    return id;
  }
  function generateNanoIds(input, mode = 'URL-safe (64)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim() ? input.trim().split(/[\\s,;x×]+/).filter(Boolean) : ['21', '5'];
    if (parts.length > 2) throw new Error('Enter length (4–128) and optional count (1–50), e.g., "21, 5".');
    const len = Number(parts[0]), count = parts.length === 2 ? Number(parts[1]) : 5;
    if (!Number.isInteger(len) || len < 4 || len > 128) throw new Error('Length must be an integer between 4 and 128.');
    if (!Number.isInteger(count) || count < 1 || count > 50) throw new Error('Count must be an integer between 1 and 50.');
    const alpha = ALPHABETS[mode] || ALPHABETS['URL-safe (64)'];
    return Array.from({ length: count }, () => randomNanoId(len, alpha)).join('\\n');
  }
  return { MAX_INPUT_BYTES, ALPHABETS, randomNanoId, generateNanoIds, panelConfig: {
    sample: '21, 5', modes: Object.keys(ALPHABETS), code: true,
    placeholder: 'Length (4–128) and count (1–50), e.g., 21, 5…', limitText: 'Unbiased Web Crypto CSPRNG', maxInputBytes: MAX_INPUT_BYTES, run: generateNanoIds
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { generateNanoIds } = require('./core.js');
test('generates unique unbiased CSPRNG NanoIDs across alphabets', () => {
  const ids = generateNanoIds('21, 5', 'URL-safe (64)').split('\\n');
  assert.equal(ids.length, 5);
  assert.equal(new Set(ids).size, 5);
  for (const id of ids) assert.match(id, /^[A-Za-z0-9_-]{21}$/);
  assert.match(generateNanoIds('16, 1', 'Hex lower (16)'), /^[0-9a-f]{16}$/);
});
test('rejects invalid lengths and counts', () => {
  assert.throws(() => generateNanoIds('3, 1'), /between 4 and 128/);
  assert.throws(() => generateNanoIds('21, 51'), /between 1 and 50/);
});`
});

TOOLS.push({
  meta: {
    id: 'cuid2-like-gen', name: 'CUID2-style secure ID generator', category: 'Developer', icon: 'hash',
    description: 'Generate lowercase letter-prefixed base36 CSPRNG IDs (HTML/CSS/URL safe, 8–64 chars) offline.',
    tags: 'cuid2 cuid id generator base36 lowercase csprng random unique',
    rank: 549, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
  const BASE36 = '0123456789abcdefghijklmnopqrstuvwxyz';
  const enc = new TextEncoder();
  function randomChar(alpha) {
    if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') {
      throw new Error('Web Crypto CSPRNG (crypto.getRandomValues) is unavailable.');
    }
    const limit = Math.floor(256 / alpha.length) * alpha.length;
    const b = new Uint8Array(1);
    while (true) {
      globalThis.crypto.getRandomValues(b);
      if (b[0] < limit) return alpha[b[0] % alpha.length];
    }
  }
  function makeCuid2Like(length = 24) {
    let out = randomChar(LETTERS);
    for (let i = 1; i < length; i++) out += randomChar(BASE36);
    return out;
  }
  function generateCuid2(input, mode = 'Lines') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim() ? input.trim().split(/[\\s,;x×]+/).filter(Boolean) : ['24', '5'];
    if (parts.length > 2) throw new Error('Enter length (8–64) and optional count (1–50), e.g., "24, 5".');
    const len = Number(parts[0]), count = parts.length === 2 ? Number(parts[1]) : 5;
    if (!Number.isInteger(len) || len < 8 || len > 64) throw new Error('Length must be an integer between 8 and 64.');
    if (!Number.isInteger(count) || count < 1 || count > 50) throw new Error('Count must be an integer between 1 and 50.');
    const ids = Array.from({ length: count }, () => makeCuid2Like(len));
    return mode === 'JSON' ? JSON.stringify(ids, null, 2) : ids.join('\\n');
  }
  return { MAX_INPUT_BYTES, makeCuid2Like, generateCuid2, panelConfig: {
    sample: '24, 5', modes: ['Lines', 'JSON'], code: true,
    placeholder: 'Length (8–64) and count (1–50), e.g., 24, 5…', limitText: 'Unbiased CSPRNG · letter-prefixed base36', maxInputBytes: MAX_INPUT_BYTES, run: generateCuid2
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { generateCuid2 } = require('./core.js');
test('generates lowercase letter-prefixed base36 CSPRNG IDs', () => {
  const ids = generateCuid2('24, 5', 'Lines').split('\\n');
  assert.equal(ids.length, 5);
  assert.equal(new Set(ids).size, 5);
  for (const id of ids) assert.match(id, /^[a-z][0-9a-z]{23}$/);
});
test('rejects invalid length and count bounds', () => {
  assert.throws(() => generateCuid2('4, 1'), /between 8 and 64/);
  assert.throws(() => generateCuid2('24, 51'), /between 1 and 50/);
});`
});

TOOLS.push({
  meta: {
    id: 'slug-url-check', name: 'URL slug validator & normalizer', category: 'Developer', icon: 'tag',
    description: 'Audit URL slugs for SEO hygiene (lowercase, single hyphens, length, reserved words) and suggest fixes.',
    tags: 'slug url seo validator normalize kebab path check permalink',
    rank: 550, maxInputBytes: 1024
  },
  core: `  const MAX_INPUT_BYTES = 1024;
  const RESERVED = new Set(['admin','api','auth','login','logout','static','assets','dist','index','null','undefined']);
  const enc = new TextEncoder();
  function normalizeSlug(s) {
    return s.normalize('NFKD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  }
  function checkSlug(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    const raw = input.trim();
    if (!raw) throw new Error('Enter a URL slug or title to check.');
    const issues = [];
    if (/[A-Z]/.test(raw)) issues.push('Contains uppercase letters (use lowercase for canonical URLs).');
    if (/\\s/.test(raw)) issues.push('Contains whitespace.');
    if (/_/.test(raw)) issues.push('Uses underscores instead of SEO-standard hyphens.');
    if (/--/.test(raw)) issues.push('Contains consecutive hyphens ("--").');
    if (/^-|-$/.test(raw)) issues.push('Starts or ends with a hyphen.');
    if (/[^a-zA-Z0-9_-]/.test(raw)) issues.push('Contains non-ASCII or special characters.');
    if (raw.length > 75) issues.push(\`Length (\${raw.length}) exceeds recommended 75-character SEO ceiling.\`);
    if (RESERVED.has(raw.toLowerCase())) issues.push(\`"\${raw}" collides with a commonly reserved route name.\`);
    const suggested = normalizeSlug(raw);
    return { valid: issues.length === 0, input: raw, length: raw.length, issues, suggested };
  }
  function run(input, mode = 'Audit') {
    const r = checkSlug(input);
    if (mode === 'Suggested slug only') return r.suggested;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const out = [\`Status   : \${r.valid ? 'VALID SLUG' : 'NEEDS CLEANUP'}\`, \`Suggested: \${r.suggested}\`, \`Length   : \${r.length} chars\`];
    if (r.issues.length) out.push('', 'Issues:', ...r.issues.map(x => '  - ' + x));
    return out.join('\\n');
  }
  return { MAX_INPUT_BYTES, checkSlug, normalizeSlug, run, panelConfig: {
    sample: 'My_Awesome--Café Post 2026!', modes: ['Audit', 'Suggested slug only', 'JSON'], code: true,
    placeholder: 'Enter a URL slug or article title…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { checkSlug, MAX_INPUT_BYTES } = require('./core.js');
test('validates clean slugs and normalizes messy titles with diacritics', () => {
  assert.equal(checkSlug('offline-privacy-tools-2026').valid, true);
  const messy = checkSlug('My_Awesome--Café Post!');
  assert.equal(messy.valid, false);
  assert.equal(messy.suggested, 'my-awesome-cafe-post');
  assert.equal(checkSlug('admin').valid, false);
});
test('rejects empty and oversized input', () => {
  assert.throws(() => checkSlug(''), /Enter a URL slug/);
  assert.throws(() => checkSlug('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'semver-sort', name: 'SemVer 2.0.0 version sorter', category: 'Developer', icon: 'code',
    description: 'Sort Semantic Versioning 2.0.0 lists accurately including prerelease precedence and deduplication.',
    tags: 'semver sort version compare prerelease alpha beta release npm',
    rank: 551, maxInputBytes: 65536
  },
  core: `  const MAX_INPUT_BYTES = 65536;
  const enc = new TextEncoder();
  const RE = /^v?(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-([0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*))?(?:\\+([0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*))?$/;
  function parseSemver(raw) {
    const m = RE.exec(raw);
    if (!m) throw new Error(\`Invalid SemVer 2.0.0 version "\${raw}".\`);
    return { raw, major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]), pre: m[4] ? m[4].split('.') : [] };
  }
  function cmpSemver(a, b) {
    if (a.major !== b.major) return a.major - b.major;
    if (a.minor !== b.minor) return a.minor - b.minor;
    if (a.patch !== b.patch) return a.patch - b.patch;
    if (!a.pre.length && !b.pre.length) return 0;
    if (!a.pre.length) return 1;
    if (!b.pre.length) return -1;
    const n = Math.max(a.pre.length, b.pre.length);
    for (let i = 0; i < n; i++) {
      if (i >= a.pre.length) return -1;
      if (i >= b.pre.length) return 1;
      const ai = a.pre[i], bi = b.pre[i];
      if (ai === bi) continue;
      const an = /^\\d+$/.test(ai), bn = /^\\d+$/.test(bi);
      if (an && bn) return Number(ai) - Number(bi);
      if (an) return -1;
      if (bn) return 1;
      return ai < bi ? -1 : 1;
    }
    return 0;
  }
  function sortSemvers(input, mode = 'Ascending') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 65,536 byte limit.');
    const lines = input.split(/[\\r\\n,]+/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter one or more SemVer versions (one per line).');
    let parsed = lines.map(parseSemver);
    if (mode === 'Stable only (desc)') parsed = parsed.filter(v => v.pre.length === 0);
    parsed.sort((a, b) => (mode === 'Ascending' ? 1 : -1) * cmpSemver(a, b));
    return parsed.map(v => v.raw).join('\\n');
  }
  return { MAX_INPUT_BYTES, parseSemver, cmpSemver, sortSemvers, panelConfig: {
    sample: '1.0.0\\n1.0.0-alpha\\n1.0.0-alpha.1\\n1.0.0-beta.2\\n1.0.0-beta.11\\n1.0.0-rc.1\\n2.1.0\\n1.10.0',
    modes: ['Ascending', 'Descending', 'Stable only (desc)'], code: true,
    placeholder: 'Paste SemVer versions (one per line or comma-separated)…', limitText: 'Up to 65,536 bytes', maxInputBytes: MAX_INPUT_BYTES, run: sortSemvers
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { sortSemvers, MAX_INPUT_BYTES } = require('./core.js');
test('follows exact SemVer 2.0.0 §11 precedence rules for prereleases and numeric segments', () => {
  const out = sortSemvers('1.0.0\\n1.0.0-beta.11\\n1.0.0-alpha.1\\n1.0.0-beta.2\\n1.0.0-alpha\\n1.0.0-alpha.beta\\n1.0.0-rc.1', 'Ascending').split('\\n');
  assert.deepEqual(out, ['1.0.0-alpha','1.0.0-alpha.1','1.0.0-alpha.beta','1.0.0-beta.2','1.0.0-beta.11','1.0.0-rc.1','1.0.0']);
  assert.equal(sortSemvers('1.0.0-rc.1\\n2.0.0\\n1.5.0', 'Stable only (desc)'), '2.0.0\\n1.5.0');
});
test('rejects invalid versions and oversized input', () => {
  assert.throws(() => sortSemvers('1.2'), /Invalid SemVer/);
  assert.throws(() => sortSemvers('1.0.0\\n'.repeat(12000)), /65,536 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'package-json-sort', name: 'package.json canonical key sorter', category: 'Developer', icon: 'braces',
    description: 'Sort package.json top-level fields in canonical npm order and alphabetize scripts & dependencies.',
    tags: 'package.json sort npm canonical dependencies scripts format json',
    rank: 552, maxInputBytes: 200000
  },
  core: `  const MAX_INPUT_BYTES = 200000;
  const ORDER = ['name','version','private','description','keywords','homepage','bugs','license','author','contributors','funding','type','main','module','types','exports','bin','files','engines','packageManager','workspaces','scripts','dependencies','devDependencies','peerDependencies','optionalDependencies','overrides'];
  const SORT_SUB = new Set(['scripts','dependencies','devDependencies','peerDependencies','optionalDependencies','overrides']);
  const enc = new TextEncoder();
  function sortObjectAlpha(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;
    const out = {};
    for (const k of Object.keys(obj).sort()) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      out[k] = obj[k];
    }
    return out;
  }
  function sortPackageJson(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    let parsed;
    try { parsed = JSON.parse(input); } catch { throw new Error('Input is not valid JSON.'); }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('package.json must be a JSON object.');
    const keys = Object.keys(parsed).filter(k => k !== '__proto__' && k !== 'constructor' && k !== 'prototype');
    const known = ORDER.filter(k => Object.prototype.hasOwnProperty.call(parsed, k));
    const extra = keys.filter(k => !ORDER.includes(k)).sort();
    const out = {};
    for (const k of [...known, ...extra]) {
      out[k] = SORT_SUB.has(k) ? sortObjectAlpha(parsed[k]) : parsed[k];
    }
    return JSON.stringify(out, null, 2) + '\\n';
  }
  return { MAX_INPUT_BYTES, sortPackageJson, panelConfig: {
    sample: '{"dependencies":{"zod":"^3.23.0","acorn":"^8.12.0"},"scripts":{"test":"node --test","build":"node build.mjs"},"version":"1.0.0","name":"demo-pkg","type":"module"}',
    modes: ['Canonical sort'], code: true,
    placeholder: 'Paste package.json content…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: sortPackageJson
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { sortPackageJson, MAX_INPUT_BYTES } = require('./core.js');
test('orders top-level fields canonically and alphabetizes scripts & dependencies', () => {
  const out = JSON.parse(sortPackageJson('{"dependencies":{"z":"1","a":"2"},"scripts":{"test":"t","build":"b"},"version":"1.0.0","name":"app"}'));
  assert.deepEqual(Object.keys(out), ['name','version','scripts','dependencies']);
  assert.deepEqual(Object.keys(out.dependencies), ['a','z']);
  assert.deepEqual(Object.keys(out.scripts), ['build','test']);
});
test('rejects invalid JSON and oversized input', () => {
  assert.throws(() => sortPackageJson('{bad}'), /valid JSON/);
  assert.throws(() => sortPackageJson('[' + ']'), /JSON object/);
  assert.throws(() => sortPackageJson('{"a":"' + 'x'.repeat(MAX_INPUT_BYTES) + '"}'), /200,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'tsconfig-gen', name: 'tsconfig.json preset generator', category: 'Developer', icon: 'braces',
    description: 'Generate strict modern tsconfig.json presets for Node ESM, libraries, or browsers offline.',
    tags: 'tsconfig typescript json config preset strict node esm browser',
    rank: 553, maxInputBytes: 1024
  },
  core: `  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  const PRESETS = {
    'Node 24 ESM': { compilerOptions: { target: 'ES2024', module: 'NodeNext', moduleResolution: 'NodeNext', strict: true, noUncheckedIndexedAccess: true, verbatimModuleSyntax: true, skipLibCheck: true, outDir: 'dist', rootDir: 'src' }, include: ['src'] },
    'TS Library': { compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', declaration: true, declarationMap: true, sourceMap: true, strict: true, isolatedModules: true, skipLibCheck: true, outDir: 'dist', rootDir: 'src' }, include: ['src'] },
    'Browser App': { compilerOptions: { target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'], module: 'ESNext', moduleResolution: 'Bundler', noEmit: true, strict: true, noUnusedLocals: true, skipLibCheck: true }, include: ['src'] }
  };
  function generateTsconfig(input, mode = 'Node 24 ESM') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    const base = JSON.parse(JSON.stringify(PRESETS[mode] || PRESETS['Node 24 ESM']));
    for (const ln of input.trim().split(/\\r?\\n/)) {
      const idx = ln.indexOf('=');
      if (idx === -1) continue;
      const k = ln.slice(0, idx).trim(), v = ln.slice(idx + 1).trim();
      if (k === 'target' || k === 'outDir' || k === 'rootDir') base.compilerOptions[k] = v;
      else if (k === 'sourceMap' || k === 'declaration' || k === 'noEmit') base.compilerOptions[k] = v === 'true';
    }
    return JSON.stringify(base, null, 2) + '\\n';
  }
  return { MAX_INPUT_BYTES, PRESETS, generateTsconfig, panelConfig: {
    sample: 'rootDir=src\\noutDir=dist\\nsourceMap=true', modes: Object.keys(PRESETS), code: true,
    placeholder: 'Optional key=value overrides (rootDir=src, outDir=dist, target=ES2024)…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run: generateTsconfig
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { generateTsconfig, MAX_INPUT_BYTES } = require('./core.js');
test('emits valid strict tsconfig.json with optional overrides', () => {
  const cfg = JSON.parse(generateTsconfig('outDir=build\\nsourceMap=true', 'Node 24 ESM'));
  assert.equal(cfg.compilerOptions.strict, true);
  assert.equal(cfg.compilerOptions.outDir, 'build');
  assert.equal(cfg.compilerOptions.sourceMap, true);
});
test('rejects oversized input', () => {
  assert.throws(() => generateTsconfig('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'editorconfig-gen', name: '.editorconfig file generator', category: 'Developer', icon: 'code',
    description: 'Generate clean LF-enforced .editorconfig templates for JS/TS, Python, Go, or polyglot repos.',
    tags: 'editorconfig indent lf utf8 formatting style vscode repo config',
    rank: 554, maxInputBytes: 512
  },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  function generateEditorConfig(input, mode = 'JS / TS (2 spaces)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    let indentStyle = mode === 'Go (tabs)' ? 'tab' : 'space';
    let indentSize = mode === 'Python / Java (4 spaces)' ? 4 : 2;
    let maxLine = 100;
    for (const ln of input.trim().split(/\\r?\\n/)) {
      const m = /^(indent_size|max_line_length)\\s*=\\s*(\\d+)$/i.exec(ln.trim());
      if (!m) continue;
      if (m[1].toLowerCase() === 'indent_size') { const n = Number(m[2]); if (n >= 1 && n <= 8) indentSize = n; }
      if (m[1].toLowerCase() === 'max_line_length') { const n = Number(m[2]); if (n >= 40 && n <= 200) maxLine = n; }
    }
    return [
      'root = true', '', '[*]', 'charset = utf-8', 'end_of_line = lf',
      \`indent_style = \${indentStyle}\`, \`indent_size = \${indentSize}\`,
      \`max_line_length = \${maxLine}\`, 'insert_final_newline = true', 'trim_trailing_whitespace = true', '',
      '[*.md]', 'trim_trailing_whitespace = false', '',
      '[Makefile]', 'indent_style = tab', ''
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, generateEditorConfig, panelConfig: {
    sample: 'indent_size=2\\nmax_line_length=100', modes: ['JS / TS (2 spaces)', 'Python / Java (4 spaces)', 'Go (tabs)'], code: true,
    placeholder: 'Optional overrides: indent_size=2, max_line_length=100…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: generateEditorConfig
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { generateEditorConfig, MAX_INPUT_BYTES } = require('./core.js');
test('generates LF-enforced .editorconfig presets with overrides', () => {
  const out = generateEditorConfig('indent_size=4\\nmax_line_length=120', 'JS / TS (2 spaces)');
  assert.match(out, /end_of_line = lf/);
  assert.match(out, /indent_size = 4/);
  assert.match(out, /max_line_length = 120/);
  assert.match(generateEditorConfig('', 'Go (tabs)'), /indent_style = tab/);
});
test('rejects oversized input', () => {
  assert.throws(() => generateEditorConfig('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'nginx-csp-snippet', name: 'Nginx security headers & CSP snippet', category: 'Developer', icon: 'lock',
    description: 'Generate hardened Nginx add_header blocks for CSP, HSTS, nosniff, Referrer-Policy, and Permissions.',
    tags: 'nginx csp security headers hsts nosniff add_header server config',
    rank: 555, maxInputBytes: 2048
  },
  core: `  const MAX_INPUT_BYTES = 2048;
  const enc = new TextEncoder();
  function sanitizeOrigin(o) {
    if (o === "'none'" || o === "'self'" || o === 'data:' || o === 'blob:') return o;
    if (!/^https:\\/\\/[a-z0-9.-]+(?::\\d{1,5})?$/i.test(o)) throw new Error(\`Invalid CSP source "\${o}". Use 'self', 'none', data:, blob:, or https://host.\`);
    return o;
  }
  function buildNginxHeaders(input, mode = 'Strict Zero-Network') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const extra = input.trim() ? input.trim().split(/[\\s,;]+/).filter(Boolean).map(sanitizeOrigin) : [];
    const connectSrc = mode === 'Strict Zero-Network' ? "'none'" : ["'self'", ...extra].join(' ');
    const imgSrc = ["'self'", 'data:', 'blob:', ...(mode === 'Strict Zero-Network' ? [] : extra)].join(' ');
    const csp = [
      "default-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "script-src 'self'",
      "style-src 'self'",
      \`img-src \${imgSrc}\`,
      \`connect-src \${connectSrc}\`
    ].join('; ');
    const hdrName = mode === 'Report-Only Audit' ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy';
    return [
      '# Place inside your nginx server {} block (use "always" so error pages keep headers):',
      \`add_header \${hdrName} "\${csp}" always;\`,
      'add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;',
      'add_header X-Content-Type-Options "nosniff" always;',
      'add_header Referrer-Policy "no-referrer" always;',
      'add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;'
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, buildNginxHeaders, panelConfig: {
    sample: 'https://api.example.invalid', modes: ['Strict Zero-Network', 'Self + Allowed Origins', 'Report-Only Audit'], code: true,
    placeholder: 'Optional extra HTTPS origins (for Self + Allowed Origins mode)…', limitText: 'Up to 2,048 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildNginxHeaders
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildNginxHeaders, MAX_INPUT_BYTES } = require('./core.js');
test('builds strict Nginx security headers and rejects header injection characters', () => {
  const strict = buildNginxHeaders('', 'Strict Zero-Network');
  assert.match(strict, /connect-src 'none'/);
  assert.match(strict, /X-Content-Type-Options "nosniff" always;/);
  const custom = buildNginxHeaders('https://api.example.invalid', 'Self + Allowed Origins');
  assert.match(custom, /connect-src 'self' https:\\/\\/api\\.example\\.invalid/);
});
test('rejects unsafe CSP sources (CRLF/quotes/http) and oversized input', () => {
  assert.throws(() => buildNginxHeaders('http://insecure.invalid'), /Invalid CSP source/);
  assert.throws(() => buildNginxHeaders('https://a.test";bad'), /Invalid CSP source/);
  assert.throws(() => buildNginxHeaders('a'.repeat(MAX_INPUT_BYTES + 1)), /2,048 byte limit/);
});`
});


// ===================== SECURITY & CRYPTO TOOLS (Ranks 556-575) =====================

TOOLS.push({
  meta: {
    id: 'sha256-hmac-verify', name: 'HMAC-SHA256 webhook verifier', category: 'Security & Crypto', icon: 'shield',
    description: 'Compute and constant-time verify pure-JS HMAC-SHA256 signatures (hex, sha256=, Base64) offline.',
    tags: 'hmac sha256 verify webhook signature constant time crypto auth',
    rank: 556, maxInputBytes: 200000
  },
  core: `  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
${SNIP_SHA256}
  function hmacSha256(keyStr, msgStr) {
    const kb = enc.encode(keyStr), mb = enc.encode(msgStr);
    const k = kb.length > 64 ? sha256Bytes(kb) : kb;
    const ipad = new Uint8Array(64).fill(0x36), opad = new Uint8Array(64).fill(0x5c);
    for (let i = 0; i < k.length; i++) { ipad[i] ^= k[i]; opad[i] ^= k[i]; }
    const inner = new Uint8Array(64 + mb.length);
    inner.set(ipad, 0); inner.set(mb, 64);
    const outer = new Uint8Array(96);
    outer.set(opad, 0); outer.set(sha256Bytes(inner), 64);
    return sha256Bytes(outer);
  }
  function constTimeEqHex(a, b) {
    const la = a.toLowerCase(), lb = b.toLowerCase();
    const len = Math.max(la.length, lb.length);
    let diff = la.length ^ lb.length;
    for (let i = 0; i < len; i++) diff |= (la.charCodeAt(i) || 0) ^ (lb.charCodeAt(i) || 0);
    return diff === 0;
  }
  const toHex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  const toB64 = u8 => btoa(Array.from(u8, b => String.fromCharCode(b)).join(''));
  function verifyHmac(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    const m = Object.create(null);
    for (const ln of input.split(/\\r?\\n/)) {
      const idx = ln.indexOf('=');
      if (idx === -1) continue;
      const k = ln.slice(0, idx).trim().toLowerCase();
      if (['key','message','signature'].includes(k)) m[k] = ln.slice(idx + 1);
    }
    if (m.key === undefined || m.message === undefined) throw new Error('Provide key=... and message=... (and optional signature=...) lines.');
    const dig = hmacSha256(m.key, m.message);
    const hex = toHex(dig), b64 = toB64(dig);
    let verified = null;
    if (m.signature !== undefined && m.signature.trim()) {
      const rawSig = m.signature.trim().replace(/^sha256=/i, '');
      verified = /^[0-9a-f]{64}$/i.test(rawSig) ? constTimeEqHex(hex, rawSig) : constTimeEqHex(b64, rawSig);
    }
    return { hmacHex: hex, hmacBase64: b64, githubHeader: 'sha256=' + hex, verified };
  }
  function run(input, mode = 'Verify') {
    const r = verifyHmac(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const status = r.verified === null ? 'COMPUTED (no signature provided)' : r.verified ? 'MATCH (constant-time verified)' : 'MISMATCH (invalid signature)';
    return [\`Status : \${status}\`, \`Hex    : \${r.hmacHex}\`, \`Header : \${r.githubHeader}\`, \`Base64 : \${r.hmacBase64}\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, hmacSha256, constTimeEqHex, verifyHmac, run, panelConfig: {
    sample: 'key=demo-webhook-secret\\nmessage={"event":"ping"}\\nsignature=sha256=0195018a3134359e22d5e0a2a642f00eef5dcff2775811ac140a82273539025c',
    modes: ['Verify', 'JSON'], code: true,
    placeholder: 'key=<secret>\\nmessage=<payload>\\nsignature=<hex or sha256=hex>…', limitText: 'Up to 200,000 bytes · constant-time', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { verifyHmac, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto HMAC-SHA256 and performs constant-time verification', () => {
  const expected = crypto.createHmac('sha256', 'secret-k').update('payload-123').digest('hex');
  const ok = verifyHmac(\`key=secret-k\\nmessage=payload-123\\nsignature=sha256=\${expected}\`);
  assert.equal(ok.hmacHex, expected);
  assert.equal(ok.verified, true);
  const bad = verifyHmac(\`key=secret-k\\nmessage=payload-123\\nsignature=\${'0'.repeat(64)}\`);
  assert.equal(bad.verified, false);
});
test('rejects missing lines and oversized input', () => {
  assert.throws(() => verifyHmac('key=only'), /Provide key=/);
  assert.throws(() => verifyHmac('key=a\\nmessage=' + 'x'.repeat(MAX_INPUT_BYTES)), /200,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'sha3-keccak-256', name: 'SHA3-256 & Keccak-256 hash', category: 'Security & Crypto', icon: 'hash',
    description: 'Compute pure-JS FIPS 202 SHA3-256 and Ethereum Keccak-256 digests offline with zero network calls.',
    tags: 'sha3 keccak 256 fips202 ethereum hash digest sponge crypto offline',
    rank: 557, maxInputBytes: 250000
  },
  core: `  const MAX_INPUT_BYTES = 250000;
  const enc = new TextEncoder();
  const M64 = 0xffffffffffffffffn;
  const RC = [
    0x0000000000000001n,0x0000000000008082n,0x800000000000808an,0x8000000080008000n,
    0x000000000000808bn,0x0000000080000001n,0x8000000080008081n,0x8000000000008009n,
    0x000000000000008an,0x0000000000000088n,0x0000000080008009n,0x000000008000000an,
    0x000000008000808bn,0x800000000000008bn,0x8000000000008089n,0x8000000000008003n,
    0x8000000000008002n,0x8000000000000080n,0x000000000000800an,0x800000008000000an,
    0x8000000080008081n,0x8000000000008080n,0x0000000080000001n,0x8000000080008008n
  ];
  const PI = [10,7,11,17,18,3,5,16,8,21,24,4,15,23,19,13,12,2,20,14,22,9,6,1];
  const ROTC = [1n,3n,6n,10n,15n,21n,28n,36n,45n,55n,2n,14n,27n,41n,56n,8n,25n,43n,62n,18n,39n,61n,20n,44n];
  const rotl64 = (x, n) => ((x << n) | (x >> (64n - n))) & M64;
  function keccakF1600(st) {
    const bc = new Array(5);
    for (let r = 0; r < 24; r++) {
      for (let x = 0; x < 5; x++) bc[x] = st[x] ^ st[x+5] ^ st[x+10] ^ st[x+15] ^ st[x+20];
      for (let x = 0; x < 5; x++) {
        const t = bc[(x + 4) % 5] ^ rotl64(bc[(x + 1) % 5], 1n);
        for (let y = 0; y < 25; y += 5) st[x + y] ^= t;
      }
      let cur = st[1];
      for (let i = 0; i < 24; i++) { const j = PI[i], tmp = st[j]; st[j] = rotl64(cur, ROTC[i]); cur = tmp; }
      for (let y = 0; y < 25; y += 5) {
        const t0=st[y],t1=st[y+1],t2=st[y+2],t3=st[y+3],t4=st[y+4];
        st[y]   = t0 ^ ((~t1 & M64) & t2);
        st[y+1] = t1 ^ ((~t2 & M64) & t3);
        st[y+2] = t2 ^ ((~t3 & M64) & t4);
        st[y+3] = t3 ^ ((~t4 & M64) & t0);
        st[y+4] = t4 ^ ((~t0 & M64) & t1);
      }
      st[0] ^= RC[r];
    }
  }
  function sponge256(bytes, delim) {
    const rate = 136, blocks = Math.floor(bytes.length / rate) + 1;
    const pad = new Uint8Array(blocks * rate);
    pad.set(bytes, 0);
    pad[bytes.length] ^= delim;
    pad[pad.length - 1] ^= 0x80;
    const st = new Array(25).fill(0n);
    const dv = new DataView(pad.buffer);
    for (let o = 0; o < pad.length; o += rate) {
      for (let i = 0; i < 17; i++) st[i] ^= dv.getBigUint64(o + i * 8, true);
      keccakF1600(st);
    }
    const out = new Uint8Array(32), ov = new DataView(out.buffer);
    for (let i = 0; i < 4; i++) ov.setBigUint64(i * 8, st[i], true);
    return Array.from(out, b => b.toString(16).padStart(2, '0')).join('');
  }
  function computeSha3Keccak(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 250,000 byte limit.');
    return { bytes: bytes.length, sha3_256: sponge256(bytes, 0x06), keccak_256: sponge256(bytes, 0x01) };
  }
  function run(input, mode = 'Both') {
    const r = computeSha3Keccak(input);
    if (mode === 'SHA3-256 (FIPS 202)') return r.sha3_256;
    if (mode === 'Keccak-256 (Ethereum)') return '0x' + r.keccak_256;
    return [\`UTF-8 bytes: \${r.bytes}\`, \`SHA3-256   : \${r.sha3_256}\`, \`Keccak-256 : 0x\${r.keccak_256}\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, computeSha3Keccak, run, panelConfig: {
    sample: 'abc', modes: ['Both', 'SHA3-256 (FIPS 202)', 'Keccak-256 (Ethereum)'], code: true,
    placeholder: 'Type UTF-8 text to hash with SHA3-256 / Keccak-256…', limitText: 'Up to 250,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { computeSha3Keccak, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto SHA3-256 and Ethereum Keccak-256 vectors across block boundaries', () => {
  for (const s of ['', 'abc', 'x'.repeat(135), 'x'.repeat(136), 'x'.repeat(137), 'MMT 🔐 日本語']) {
    const r = computeSha3Keccak(s);
    assert.equal(r.sha3_256, crypto.createHash('sha3-256').update(s, 'utf8').digest('hex'));
  }
  assert.equal(computeSha3Keccak('').keccak_256, 'c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470');
  assert.equal(computeSha3Keccak('abc').keccak_256, '4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45');
});
test('rejects oversized input', () => {
  assert.throws(() => computeSha3Keccak('a'.repeat(MAX_INPUT_BYTES + 1)), /250,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'blake2s-hash', name: 'BLAKE2s-256 hash generator', category: 'Security & Crypto', icon: 'hash',
    description: 'Compute pure-JS RFC 7693 BLAKE2s-256 (and BLAKE2s-128) cryptographic digests offline.',
    tags: 'blake2s blake2 rfc7693 hash digest crypto hex base64 offline',
    rank: 558, maxInputBytes: 500000
  },
  core: `  const MAX_INPUT_BYTES = 500000;
  const enc = new TextEncoder();
  const IV = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
  const SIG = [
    [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],[14,10,4,8,9,15,13,6,1,12,0,2,11,7,5,3],
    [11,8,12,0,5,2,15,13,10,14,3,6,7,1,9,4],[7,9,3,1,13,12,11,14,2,6,5,10,4,0,15,8],
    [9,0,5,7,2,4,10,15,14,1,11,12,6,8,3,13],[2,12,6,10,0,11,8,3,4,13,7,5,15,14,1,9],
    [12,5,1,15,14,13,4,10,0,7,6,3,9,2,8,11],[13,11,7,14,12,1,3,9,5,0,15,4,8,6,2,10],
    [6,15,14,9,11,3,0,8,12,2,13,7,1,4,10,5],[10,2,8,4,7,6,1,5,15,11,9,14,3,12,13,0]
  ];
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  function compress(h, block, t, last) {
    const v = new Uint32Array(16), m = new Uint32Array(16);
    const dv = new DataView(block.buffer, block.byteOffset, 64);
    for (let i = 0; i < 16; i++) m[i] = dv.getUint32(i * 4, true);
    for (let i = 0; i < 8; i++) { v[i] = h[i]; v[i + 8] = IV[i]; }
    v[12] ^= t >>> 0;
    v[13] ^= Math.floor(t / 0x100000000) >>> 0;
    if (last) v[14] = ~v[14];
    const G = (a, b, c, d, x, y) => {
      v[a] = (v[a] + v[b] + x) >>> 0; v[d] = rotr(v[d] ^ v[a], 16) >>> 0;
      v[c] = (v[c] + v[d]) >>> 0;     v[b] = rotr(v[b] ^ v[c], 12) >>> 0;
      v[a] = (v[a] + v[b] + y) >>> 0; v[d] = rotr(v[d] ^ v[a], 8) >>> 0;
      v[c] = (v[c] + v[d]) >>> 0;     v[b] = rotr(v[b] ^ v[c], 7) >>> 0;
    };
    for (let r = 0; r < 10; r++) {
      const s = SIG[r];
      G(0,4,8,12,m[s[0]],m[s[1]]); G(1,5,9,13,m[s[2]],m[s[3]]);
      G(2,6,10,14,m[s[4]],m[s[5]]); G(3,7,11,15,m[s[6]],m[s[7]]);
      G(0,5,10,15,m[s[8]],m[s[9]]); G(1,6,11,12,m[s[10]],m[s[11]]);
      G(2,7,8,13,m[s[12]],m[s[13]]); G(3,4,9,14,m[s[14]],m[s[15]]);
    }
    for (let i = 0; i < 8; i++) h[i] ^= v[i] ^ v[i + 8];
  }
  function blake2sBytes(data, outLen = 32) {
    const h = IV.slice();
    h[0] ^= 0x01010000 ^ outLen;
    const block = new Uint8Array(64);
    let pos = 0;
    while (data.length - pos > 64) {
      compress(h, data.subarray(pos, pos + 64), pos + 64, false);
      pos += 64;
    }
    block.fill(0);
    block.set(data.subarray(pos), 0);
    compress(h, block, data.length, true);
    const out = new Uint8Array(32), ov = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) ov.setUint32(i * 4, h[i], true);
    return out.subarray(0, outLen);
  }
  const toHex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  const toB64 = u8 => btoa(Array.from(u8, b => String.fromCharCode(b)).join(''));
  function computeBlake2s(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 500,000 byte limit.');
    const d256 = blake2sBytes(bytes, 32), d128 = blake2sBytes(bytes, 16);
    return { bytes: bytes.length, blake2s256: toHex(d256), blake2s256Base64: toB64(d256), blake2s128: toHex(d128) };
  }
  function run(input, mode = 'Summary') {
    const r = computeBlake2s(input);
    if (mode === 'BLAKE2s-256 hex') return r.blake2s256;
    if (mode === 'BLAKE2s-128 hex') return r.blake2s128;
    return [\`UTF-8 bytes: \${r.bytes}\`, \`BLAKE2s-256: \${r.blake2s256}\`, \`Base64     : \${r.blake2s256Base64}\`, \`BLAKE2s-128: \${r.blake2s128}\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, blake2sBytes, computeBlake2s, run, panelConfig: {
    sample: 'abc', modes: ['Summary', 'BLAKE2s-256 hex', 'BLAKE2s-128 hex'], code: true,
    placeholder: 'Type UTF-8 text to hash with RFC 7693 BLAKE2s…', limitText: 'Up to 500,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { computeBlake2s, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto BLAKE2s-256 and RFC 7693 vectors across block boundaries', () => {
  for (const s of ['', 'abc', 'a'.repeat(63), 'a'.repeat(64), 'a'.repeat(65), 'a'.repeat(200), 'BLAKE2s 🚀']) {
    const r = computeBlake2s(s);
    assert.equal(r.blake2s256, crypto.createHash('blake2s256').update(s, 'utf8').digest('hex'));
  }
});
test('rejects oversized input', () => {
  assert.throws(() => computeBlake2s('a'.repeat(MAX_INPUT_BYTES + 1)), /500,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'crc64-ecma', name: 'CRC-64/ECMA-182 & CRC-64/XZ', category: 'Security & Crypto', icon: 'hash',
    description: 'Compute exact 64-bit CRC-64/ECMA-182 and reflected CRC-64/XZ checksums offline in BigInt.',
    tags: 'crc64 ecma 182 xz checksum integrity polynomial 64bit hash',
    rank: 559, maxInputBytes: 500000
  },
  core: `  const MAX_INPUT_BYTES = 500000;
  const enc = new TextEncoder();
  const M64 = 0xffffffffffffffffn;
  const T_ECMA = Array.from({ length: 256 }, (_, i) => {
    let c = BigInt(i) << 56n;
    for (let b = 0; b < 8; b++) c = (c & 0x8000000000000000n) ? (((c << 1n) & M64) ^ 0x42f0e1eba9ea3693n) : ((c << 1n) & M64);
    return c;
  });
  const T_XZ = Array.from({ length: 256 }, (_, i) => {
    let c = BigInt(i);
    for (let b = 0; b < 8; b++) c = (c & 1n) ? ((c >> 1n) ^ 0xc96c5795d7870f42n) : (c >> 1n);
    return c;
  });
  function computeCrc64(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 500,000 byte limit.');
    let ecma = 0n, xz = M64;
    for (let i = 0; i < bytes.length; i++) {
      const b = BigInt(bytes[i]);
      ecma = (((ecma << 8n) & M64) ^ T_ECMA[Number(((ecma >> 56n) ^ b) & 0xffn)]);
      xz = ((xz >> 8n) ^ T_XZ[Number((xz ^ b) & 0xffn)]);
    }
    xz ^= M64;
    return {
      bytes: bytes.length,
      ecma182Hex: ecma.toString(16).padStart(16, '0'),
      ecma182Dec: ecma.toString(10),
      xzHex: xz.toString(16).padStart(16, '0'),
      xzDec: xz.toString(10)
    };
  }
  function run(input, mode = 'Both') {
    const r = computeCrc64(input);
    if (mode === 'CRC-64/ECMA-182') return r.ecma182Hex;
    if (mode === 'CRC-64/XZ') return r.xzHex;
    return [
      \`UTF-8 bytes    : \${r.bytes}\`,
      \`CRC-64/ECMA-182: 0x\${r.ecma182Hex} (dec: \${r.ecma182Dec})\`,
      \`CRC-64/XZ      : 0x\${r.xzHex} (dec: \${r.xzDec})\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, computeCrc64, run, panelConfig: {
    sample: '123456789', modes: ['Both', 'CRC-64/ECMA-182', 'CRC-64/XZ'], code: true,
    placeholder: 'Type UTF-8 text to compute 64-bit CRC checksums…', limitText: 'Up to 500,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { computeCrc64, MAX_INPUT_BYTES } = require('./core.js');
test('matches canonical RevEng check values for CRC-64/ECMA-182 and CRC-64/XZ on "123456789"', () => {
  const r = computeCrc64('123456789');
  assert.equal(r.ecma182Hex, '6c40df5f0b497347');
  assert.equal(r.xzHex, '995dc9bbdf1939fa');
  assert.equal(computeCrc64('').ecma182Hex, '0000000000000000');
  assert.equal(computeCrc64('').xzHex, '0000000000000000');
});
test('rejects oversized input', () => {
  assert.throws(() => computeCrc64('a'.repeat(MAX_INPUT_BYTES + 1)), /500,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'luhn-validator', name: 'Luhn mod-10 check digit validator', category: 'Security & Crypto', icon: 'shield',
    description: 'Validate Luhn (ISO/IEC 7812) check digits for test card/IMEI numbers or calculate the check digit.',
    tags: 'luhn mod10 check digit imei card validator iso7812 algorithm',
    rank: 560, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function luhnCheckDigit(payload) {
    let sum = 0;
    for (let i = payload.length - 1, dbl = true; i >= 0; i--, dbl = !dbl) {
      let n = payload.charCodeAt(i) - 48;
      if (dbl) { n *= 2; if (n > 9) n -= 9; }
      sum += n;
    }
    return (10 - (sum % 10)) % 10;
  }
  function validateLuhn(input, mode = 'Validate') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const digits = input.trim().replace(/[\\s-]+/g, '');
    if (!/^\\d{2,32}$/.test(digits)) throw new Error('Enter 2–32 decimal digits (spaces/hyphens allowed).');
    if (mode === 'Calculate check digit') {
      const cd = luhnCheckDigit(digits);
      return { mode, payload: digits, checkDigit: cd, completeNumber: digits + cd, valid: true };
    }
    const payload = digits.slice(0, -1), actual = Number(digits.slice(-1)), expected = luhnCheckDigit(payload);
    return { mode, digits, length: digits.length, valid: actual === expected, actualCheckDigit: actual, expectedCheckDigit: expected };
  }
  function run(input, mode = 'Validate') {
    const r = validateLuhn(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (mode === 'Calculate check digit') return \`Payload    : \${r.payload}\\nCheck digit: \${r.checkDigit}\\nComplete   : \${r.completeNumber}\`;
    return \`Valid      : \${r.valid ? 'YES (Luhn mod-10 valid)' : 'NO (checksum mismatch)'}\\nLength     : \${r.length} digits\\nCheck digit: actual \${r.actualCheckDigit} · expected \${r.expectedCheckDigit}\`;
  }
  return { MAX_INPUT_BYTES, luhnCheckDigit, validateLuhn, run, panelConfig: {
    sample: '79927398713', modes: ['Validate', 'Calculate check digit', 'JSON'], code: true,
    placeholder: 'Digits to validate (e.g., 79927398713) or payload without check digit…', limitText: 'Up to 256 bytes · 100% local', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { validateLuhn, luhnCheckDigit, MAX_INPUT_BYTES } = require('./core.js');
test('validates Luhn numbers and computes exact mod-10 check digits', () => {
  assert.equal(validateLuhn('79927398713').valid, true);
  assert.equal(validateLuhn('79927398714').valid, false);
  assert.equal(luhnCheckDigit('7992739871'), 3);
  assert.equal(validateLuhn('490154203237518').valid, true);
});
test('rejects non-numeric and oversized input', () => {
  assert.throws(() => validateLuhn('abc123'), /2–32 decimal digits/);
  assert.throws(() => validateLuhn('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'iban-validator', name: 'IBAN ISO 13616 Mod-97 validator', category: 'Security & Crypto', icon: 'shield',
    description: 'Validate IBAN structure, country length (60+ countries), and ISO 7064 Mod-97-10 checksum offline.',
    tags: 'iban iso13616 mod97 sepa bank account validator checksum format',
    rank: 561, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const LENS = Object.assign(Object.create(null), {
    AL:28,AD:24,AT:20,AZ:28,BH:22,BY:28,BE:16,BA:20,BR:29,BG:22,CR:22,HR:21,CY:28,CZ:24,DK:18,DO:28,
    EE:20,FO:18,FI:18,FR:27,GE:22,DE:22,GI:23,GR:27,GL:18,GT:28,HU:28,IS:26,IQ:23,IE:22,IL:23,IT:27,
    JO:30,KZ:20,XK:20,KW:30,LV:21,LB:28,LI:21,LT:20,LU:20,MT:31,MR:27,MU:30,MD:24,MC:27,ME:22,NL:18,
    MK:19,NO:15,PK:24,PS:29,PL:28,PT:25,QA:29,RO:24,SM:27,SA:24,RS:22,SK:24,SI:19,ES:24,SE:24,CH:21,
    TN:24,TR:26,UA:29,AE:23,GB:22,VG:24
  });
  function mod97(iban) {
    const moved = iban.slice(4) + iban.slice(0, 4);
    let numStr = '';
    for (const ch of moved) numStr += ch >= 'A' && ch <= 'Z' ? String(ch.charCodeAt(0) - 55) : ch;
    return Number(BigInt(numStr) % 97n);
  }
  function validateIban(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const clean = input.trim().replace(/[\\s-]+/g, '').toUpperCase();
    if (!/^[A-Z]{2}\\d{2}[A-Z0-9]{11,30}$/.test(clean)) {
      return { valid: false, iban: clean, reason: 'IBAN must start with 2-letter country code, 2 check digits, and 11–30 alphanumeric BBAN chars.' };
    }
    const cc = clean.slice(0, 2), expectedLen = LENS[cc];
    if (expectedLen && clean.length !== expectedLen) {
      return { valid: false, iban: clean, country: cc, reason: \`Country "\${cc}" requires \${expectedLen} characters (got \${clean.length}).\` };
    }
    const rem = mod97(clean);
    const valid = rem === 1;
    const print = clean.replace(/(.{4})(?=.)/g, '$1 ');
    return { valid, country: cc, checkDigits: clean.slice(2, 4), bban: clean.slice(4), electronic: clean, formatted: print, mod97Remainder: rem, knownCountry: Boolean(expectedLen) };
  }
  function run(input, mode = 'Validate') {
    const r = validateIban(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (!r.valid && r.reason) return \`Valid : NO\\nInput : \${r.iban}\\nReason: \${r.reason}\`;
    return [
      \`Valid     : \${r.valid ? 'YES (ISO 13616 Mod-97 valid)' : 'NO (Mod-97 remainder ' + r.mod97Remainder + ' ≠ 1)'}\`,
      \`Country   : \${r.country}\${r.knownCountry ? '' : ' (unlisted country length)'}\`,
      \`Print fmt : \${r.formatted}\`,
      \`Electronic: \${r.electronic}\`,
      \`BBAN      : \${r.bban}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, validateIban, run, panelConfig: {
    sample: 'DE89 3704 0044 0532 0130 00', modes: ['Validate', 'JSON'], code: true,
    placeholder: 'Paste synthetic IBAN (e.g., DE89 3704 0044 0532 0130 00)…', limitText: 'Up to 256 bytes · 100% local', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { validateIban, MAX_INPUT_BYTES } = require('./core.js');
test('validates ISO 13616 IBAN test vectors and detects wrong country lengths or bad checksums', () => {
  assert.equal(validateIban('DE89 3704 0044 0532 0130 00').valid, true);
  assert.equal(validateIban('GB82 WEST 1234 5698 7654 32').valid, true);
  assert.equal(validateIban('DE89 3704 0044 0532 0130 01').valid, false);
  assert.equal(validateIban('DE89 3704 0044 0532 0130').valid, false);
});
test('rejects oversized input', () => {
  assert.throws(() => validateIban('A'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'isbn-validator', name: 'ISBN-10 & ISBN-13 validator / converter', category: 'Security & Crypto', icon: 'shield',
    description: 'Validate ISBN-10 and ISBN-13 check digits and convert between ISBN-10 and ISBN-13 offline.',
    tags: 'isbn isbn10 isbn13 book barcode check digit validate convert',
    rank: 562, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function check10(core9) {
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += (10 - i) * Number(core9[i]);
    const r = (11 - (sum % 11)) % 11;
    return r === 10 ? 'X' : String(r);
  }
  function check13(core12) {
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += (i % 2 === 0 ? 1 : 3) * Number(core12[i]);
    return String((10 - (sum % 10)) % 10);
  }
  function validateIsbn(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const clean = input.trim().replace(/^ISBN(?:-?1[03])?:?\\s*/i, '').replace(/[\\s-]+/g, '').toUpperCase();
    if (/^\\d{9}[0-9X]$/.test(clean)) {
      const exp = check10(clean.slice(0, 9)), valid = clean[9] === exp;
      const core12 = '978' + clean.slice(0, 9);
      return { format: 'ISBN-10', input: clean, valid, expectedCheck: exp, isbn10: clean.slice(0, 9) + exp, isbn13: core12 + check13(core12) };
    }
    if (/^(?:978|979)\\d{10}$/.test(clean)) {
      const exp = check13(clean.slice(0, 12)), valid = clean[12] === exp;
      const isbn10 = clean.startsWith('978') ? clean.slice(3, 12) + check10(clean.slice(3, 12)) : null;
      return { format: 'ISBN-13', input: clean, valid, expectedCheck: exp, isbn13: clean.slice(0, 12) + exp, isbn10 };
    }
    throw new Error('Enter a 10-digit ISBN-10 (ending in 0–9 or X) or 13-digit ISBN-13 (starting with 978 or 979).');
  }
  function run(input, mode = 'Validate & convert') {
    const r = validateIsbn(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Format  : \${r.format}\`,
      \`Valid   : \${r.valid ? 'YES' : 'NO (expected check digit ' + r.expectedCheck + ')'}\`,
      \`ISBN-13 : \${r.isbn13}\`,
      \`ISBN-10 : \${r.isbn10 || 'N/A (979 prefix has no ISBN-10)'}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, validateIsbn, run, panelConfig: {
    sample: '978-0-306-40615-7', modes: ['Validate & convert', 'JSON'], code: true,
    placeholder: 'ISBN-10 (0-306-40615-2) or ISBN-13 (978-0-306-40615-7)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { validateIsbn, MAX_INPUT_BYTES } = require('./core.js');
test('validates ISBN-10 (incl. X) and ISBN-13 and converts accurately', () => {
  const a = validateIsbn('978-0-306-40615-7');
  assert.equal(a.valid, true);
  assert.equal(a.isbn10, '0306406152');
  const b = validateIsbn('0-8044-2957-X');
  assert.equal(b.valid, true);
  assert.equal(b.isbn13, '9780804429573');
  assert.equal(validateIsbn('978-0-306-40615-8').valid, false);
});
test('rejects bad lengths and oversized input', () => {
  assert.throws(() => validateIsbn('12345'), /ISBN-10 .*ISBN-13/);
  assert.throws(() => validateIsbn('9'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'ean-upc-checkdigit', name: 'EAN / UPC / GTIN check digit calculator', category: 'Security & Crypto', icon: 'shield',
    description: 'Validate or calculate GS1 Mod-10 check digits for EAN-8, UPC-A (12), EAN-13, and GTIN-14.',
    tags: 'ean13 ean8 upc gtin14 gs1 barcode check digit validate calculator',
    rank: 563, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function gs1CheckDigit(payload) {
    let sum = 0;
    for (let i = payload.length - 1, w = 3; i >= 0; i--, w = w === 3 ? 1 : 3) sum += Number(payload[i]) * w;
    return String((10 - (sum % 10)) % 10);
  }
  const FORMATS = { 8: 'EAN-8 / GTIN-8', 12: 'UPC-A / GTIN-12', 13: 'EAN-13 / GTIN-13', 14: 'GTIN-14' };
  function processGtin(input, mode = 'Validate') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const d = input.trim().replace(/[\\s-]+/g, '');
    if (mode === 'Calculate check digit') {
      if (!/^(?:\\d{7}|\\d{11}|\\d{12}|\\d{13})$/.test(d)) throw new Error('Enter 7, 11, 12, or 13 payload digits to compute GS1 check digit.');
      const cd = gs1CheckDigit(d);
      return { format: FORMATS[d.length + 1], payload: d, checkDigit: cd, completeCode: d + cd };
    }
    if (!/^(?:\\d{8}|\\d{12}|\\d{13}|\\d{14})$/.test(d)) throw new Error('Enter a complete 8-, 12-, 13-, or 14-digit EAN/UPC/GTIN code.');
    const exp = gs1CheckDigit(d.slice(0, -1)), actual = d.slice(-1);
    return { format: FORMATS[d.length], code: d, valid: actual === exp, actualCheckDigit: actual, expectedCheckDigit: exp };
  }
  function run(input, mode = 'Validate') {
    const r = processGtin(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (mode === 'Calculate check digit') return \`Format     : \${r.format}\\nCheck digit: \${r.checkDigit}\\nComplete   : \${r.completeCode}\`;
    return \`Format     : \${r.format}\\nValid      : \${r.valid ? 'YES' : 'NO'}\\nCheck digit: actual \${r.actualCheckDigit} · expected \${r.expectedCheckDigit}\`;
  }
  return { MAX_INPUT_BYTES, gs1CheckDigit, processGtin, run, panelConfig: {
    sample: '4006381333931', modes: ['Validate', 'Calculate check digit', 'JSON'], code: true,
    placeholder: 'EAN-8, UPC-A (12), EAN-13, or GTIN-14 digits…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { processGtin, gs1CheckDigit, MAX_INPUT_BYTES } = require('./core.js');
test('validates and calculates GS1 check digits for EAN-13, UPC-A, EAN-8, and GTIN-14', () => {
  assert.equal(processGtin('4006381333931').valid, true);
  assert.equal(processGtin('036000291452').valid, true);
  assert.equal(processGtin('96385074').valid, true);
  assert.equal(gs1CheckDigit('400638133393'), '1');
  assert.equal(processGtin('4006381333939').valid, false);
});
test('rejects invalid digit lengths and oversized input', () => {
  assert.throws(() => processGtin('12345'), /8-, 12-, 13-, or 14-digit/);
  assert.throws(() => processGtin('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'vin-checkdigit', name: 'VIN ISO 3779 check digit validator', category: 'Security & Crypto', icon: 'shield',
    description: 'Validate 17-character vehicle identification numbers (VIN), check digit (pos 9), and WMI/VDS/VIS.',
    tags: 'vin vehicle iso3779 check digit wmi automotive validator',
    rank: 564, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const TRANS = { A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,J:1,K:2,L:3,M:4,N:5,P:7,R:9,S:2,T:3,U:4,V:5,W:6,X:7,Y:8,Z:9 };
  const WEIGHTS = [8,7,6,5,4,3,2,10,0,9,8,7,6,5,4,3,2];
  function validateVin(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const vin = input.trim().replace(/[\\s-]+/g, '').toUpperCase();
    if (vin.length !== 17) throw new Error(\`VIN must be exactly 17 characters (got \${vin.length}).\`);
    if (/[IOQ]/.test(vin)) throw new Error('VIN cannot contain the letters I, O, or Q.');
    if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) throw new Error('VIN must contain only A–Z (excluding I, O, Q) and 0–9.');
    let sum = 0;
    for (let i = 0; i < 17; i++) {
      const ch = vin[i];
      const val = ch >= '0' && ch <= '9' ? Number(ch) : TRANS[ch];
      sum += val * WEIGHTS[i];
    }
    const rem = sum % 11;
    const expected = rem === 10 ? 'X' : String(rem);
    const actual = vin[8];
    return {
      vin, validCheckDigit: actual === expected, actualCheckDigit: actual, expectedCheckDigit: expected,
      wmi: vin.slice(0, 3), vds: vin.slice(3, 9), vis: vin.slice(9, 17), modelYearCode: vin[9], plantCode: vin[10]
    };
  }
  function run(input, mode = 'Validate') {
    const r = validateVin(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`VIN        : \${r.vin}\`,
      \`Check digit: \${r.validCheckDigit ? 'VALID' : 'INVALID'} (pos 9 = \${r.actualCheckDigit}, expected \${r.expectedCheckDigit})\`,
      \`Segments   : WMI \${r.wmi} · VDS \${r.vds} · VIS \${r.vis}\`,
      \`Year/Plant : code \${r.modelYearCode} / plant \${r.plantCode}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, validateVin, run, panelConfig: {
    sample: '11111111111111111', modes: ['Validate', 'JSON'], code: true,
    placeholder: 'Enter 17-character VIN (e.g., 1M8GDM9AXKP042788)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { validateVin, MAX_INPUT_BYTES } = require('./core.js');
test('validates ISO 3779 VIN check digits including X and extracts WMI/VDS/VIS', () => {
  const r = validateVin('1M8GDM9AXKP042788');
  assert.equal(r.validCheckDigit, true);
  assert.equal(r.expectedCheckDigit, 'X');
  assert.equal(r.wmi, '1M8');
  assert.equal(validateVin('11111111111111111').validCheckDigit, true);
  assert.equal(validateVin('1M8GDM9A0KP042788').validCheckDigit, false);
});
test('rejects forbidden I/O/Q letters, wrong length, and oversized input', () => {
  assert.throws(() => validateVin('1M8GDM9AIKP042788'), /I, O, or Q/);
  assert.throws(() => validateVin('SHORT'), /17 characters/);
  assert.throws(() => validateVin('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'issn-validator', name: 'ISSN ISO 3297 validator', category: 'Security & Crypto', icon: 'shield',
    description: 'Validate 8-character ISSN serial publication codes (NNNN-NNNC) with Mod-11 check digit offline.',
    tags: 'issn iso3297 journal serial publication check digit mod11 validator',
    rank: 565, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function validateIssn(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const clean = input.trim().replace(/^ISSN\\s*/i, '').replace(/[\\s-]+/g, '').toUpperCase();
    if (!/^\\d{7}[0-9X]$/.test(clean)) throw new Error('ISSN must be 7 digits followed by a check digit (0–9 or X), e.g., 0317-8471.');
    let sum = 0;
    for (let i = 0; i < 7; i++) sum += (8 - i) * Number(clean[i]);
    const rem = (11 - (sum % 11)) % 11;
    const expected = rem === 10 ? 'X' : String(rem);
    const actual = clean[7];
    const formatted = clean.slice(0, 4) + '-' + clean.slice(4);
    return { issn: formatted, valid: actual === expected, actualCheckDigit: actual, expectedCheckDigit: expected, corrected: clean.slice(0, 4) + '-' + clean.slice(4, 7) + expected };
  }
  function run(input, mode = 'Validate') {
    const r = validateIssn(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`ISSN       : \${r.issn}\`,
      \`Valid      : \${r.valid ? 'YES (ISO 3297 Mod-11 valid)' : 'NO (expected ' + r.expectedCheckDigit + ', corrected: ' + r.corrected + ')'}\`,
      \`Check digit: actual \${r.actualCheckDigit} · expected \${r.expectedCheckDigit}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, validateIssn, run, panelConfig: {
    sample: '0317-8471', modes: ['Validate', 'JSON'], code: true,
    placeholder: 'e.g., 0317-8471 or 2434-561X…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { validateIssn, MAX_INPUT_BYTES } = require('./core.js');
test('validates ISO 3297 ISSN check digits including X', () => {
  assert.equal(validateIssn('0317-8471').valid, true);
  assert.equal(validateIssn('2434-561X').valid, true);
  assert.equal(validateIssn('0317-8472').valid, false);
});
test('rejects invalid formats and oversized input', () => {
  assert.throws(() => validateIssn('1234'), /7 digits/);
  assert.throws(() => validateIssn('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'jwt-alg-audit', name: 'JWT header & algorithm security auditor', category: 'Security & Crypto', icon: 'shield',
    description: 'Audit JWT headers locally for alg:none, jku/x5u SSRF risks, embedded jwk, kid traversal, and weak alg.',
    tags: 'jwt header audit alg none jku x5u kid security vulnerability lint',
    rank: 566, maxInputBytes: 32768
  },
  core: `  const MAX_INPUT_BYTES = 32768;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  const STRONG_ASYM = new Set(['EdDSA','ES256','ES384','ES512','PS256','PS384','PS512','RS256','RS384','RS512']);
  const SYM = new Set(['HS256','HS384','HS512']);
  function decodeHeader(raw) {
    const t = raw.trim();
    if (t.startsWith('{')) return JSON.parse(t);
    const segs = t.split('.');
    if (segs.length !== 3) throw new Error('Provide a 3-part JWT or a JSON JWT header object.');
    if (!/^[A-Za-z0-9_-]+$/.test(segs[0])) throw new Error('Invalid Base64URL characters in JWT header.');
    let b64 = segs[0].replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    return JSON.parse(dec.decode(Uint8Array.from(atob(b64), c => c.charCodeAt(0))));
  }
  function auditJwtHeader(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 32,768 byte limit.');
    let hdr;
    try { hdr = decodeHeader(input); } catch (e) { throw new Error('Could not parse JWT header: ' + e.message); }
    if (!hdr || typeof hdr !== 'object' || Array.isArray(hdr)) throw new Error('JWT header must be a JSON object.');
    const findings = [];
    const alg = String(hdr.alg ?? '');
    if (!alg) findings.push({ severity: 'CRITICAL', issue: 'Missing "alg" header claim.' });
    else if (alg.toLowerCase() === 'none') findings.push({ severity: 'CRITICAL', issue: 'alg="none" disables signature verification — reject unconditionally.' });
    else if (SYM.has(alg)) findings.push({ severity: 'INFO', issue: \`Symmetric HMAC (\${alg}): ensure verifier pins allowed algorithms so RSA public keys cannot be confused as HMAC secrets.\` });
    else if (!STRONG_ASYM.has(alg)) findings.push({ severity: 'WARN', issue: \`Unrecognized or legacy algorithm "\${alg}".\` });
    if ('jku' in hdr) findings.push({ severity: 'HIGH', issue: 'Header contains "jku" (JWK Set URL) — risk of SSRF or attacker-hosted key injection unless strictly allowlisted.' });
    if ('x5u' in hdr) findings.push({ severity: 'HIGH', issue: 'Header contains "x5u" (X.509 URL) — risk of SSRF / untrusted cert fetch.' });
    if ('jwk' in hdr) findings.push({ severity: 'HIGH', issue: 'Header embeds an inline "jwk" public key — never trust self-signed inline keys.' });
    if (typeof hdr.kid === 'string' && /(?:\\.\\.|\\/|\\\\|'|;|\\||\\$)/.test(hdr.kid)) {
      findings.push({ severity: 'HIGH', issue: 'Suspicious characters in "kid" header (potential path traversal or injection risk).' });
    }
    const maxSev = findings.some(f => f.severity === 'CRITICAL') ? 'CRITICAL' : findings.some(f => f.severity === 'HIGH') ? 'HIGH' : findings.some(f => f.severity === 'WARN') ? 'WARN' : 'PASS';
    return { verified: false, alg: alg || '(missing)', riskLevel: maxSev, header: hdr, findings };
  }
  function run(input, mode = 'Audit report') {
    const r = auditJwtHeader(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const out = [
      'Notice: Signature NOT verified (header metadata audit only).',
      \`Algorithm : \${r.alg}\`,
      \`Risk level: \${r.riskLevel}\`,
      ''
    ];
    if (!r.findings.length) out.push('No high-risk header patterns detected.');
    else r.findings.forEach(f => out.push(\`[\${f.severity}] \${f.issue}\`));
    return out.join('\\n');
  }
  return { MAX_INPUT_BYTES, auditJwtHeader, run, panelConfig: {
    sample: '{"alg":"none","typ":"JWT","kid":"../../etc/passwd","jku":"https://untrusted.invalid/jwks.json"}',
    modes: ['Audit report', 'JSON'], code: true,
    placeholder: 'Paste a JWT token or JSON JWT header…', limitText: 'Up to 32,768 bytes · 100% local', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { auditJwtHeader, MAX_INPUT_BYTES } = require('./core.js');
test('flags alg:none, jku, inline jwk, and kid traversal while passing clean EdDSA headers', () => {
  const bad = auditJwtHeader('{"alg":"none","jku":"https://x.invalid/k","kid":"../key"}');
  assert.equal(bad.riskLevel, 'CRITICAL');
  assert.equal(bad.findings.length, 3);
  const ok = auditJwtHeader('eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.e30.sig');
  assert.equal(ok.riskLevel, 'PASS');
});
test('rejects invalid input and oversized strings', () => {
  assert.throws(() => auditJwtHeader('not-a-jwt'), /Could not parse/);
  assert.throws(() => auditJwtHeader('a'.repeat(MAX_INPUT_BYTES + 1)), /32,768 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'csp-grade-audit', name: 'Content-Security-Policy (CSP) auditor', category: 'Security & Crypto', icon: 'shield',
    description: 'Parse and grade Content-Security-Policy headers offline, flagging unsafe-inline, unsafe-eval, and wildcards.',
    tags: 'csp content security policy audit grade xss unsafe-inline header lint',
    rank: 567, maxInputBytes: 16384
  },
  core: `  const MAX_INPUT_BYTES = 16384;
  const enc = new TextEncoder();
  function auditCsp(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 16,384 byte limit.');
    const raw = input.trim().replace(/^Content-Security-Policy(?:-Report-Only)?:\\s*/i, '');
    if (!raw) throw new Error('Paste a Content-Security-Policy header value to audit.');
    const dirs = Object.create(null);
    const findings = [];
    for (const part of raw.split(';')) {
      const tok = part.trim().split(/\\s+/).filter(Boolean);
      if (!tok.length) continue;
      const name = tok[0].toLowerCase();
      if (name === '__proto__' || name === 'constructor' || name === 'prototype') continue;
      if (Object.prototype.hasOwnProperty.call(dirs, name)) findings.push({ pts: 5, level: 'WARN', msg: \`Duplicate directive "\${name}" (browsers ignore duplicates).\` });
      else dirs[name] = tok.slice(1);
    }
    const scriptSrc = dirs['script-src'] || dirs['default-src'] || [];
    let score = 100;
    const add = (pts, level, msg) => { score = Math.max(0, score - pts); findings.push({ pts, level, msg }); };
    if (!dirs['default-src']) add(20, 'HIGH', 'Missing default-src fallback directive.');
    if (!dirs['object-src'] && !(dirs['default-src'] && dirs['default-src'].includes("'none'"))) add(15, 'HIGH', "Missing object-src 'none' (allows legacy plugin execution).");
    if (!dirs['base-uri']) add(10, 'MED', "Missing base-uri 'none' or 'self' (risk of base-tag hijacking).");
    if (!dirs['frame-ancestors']) add(10, 'MED', "Missing frame-ancestors (clickjacking protection).");
    if (scriptSrc.includes("'unsafe-inline'") && !scriptSrc.some(s => /^'(?:nonce|sha(?:256|384|512))-/.test(s))) add(30, 'CRITICAL', "script-src allows 'unsafe-inline' without nonces/hashes (XSS bypass).");
    if (scriptSrc.includes("'unsafe-eval'")) add(25, 'HIGH', "script-src allows 'unsafe-eval' (eval/Function code execution).");
    if (scriptSrc.some(s => s === '*' || s === 'http:' || s === 'data:')) add(25, 'CRITICAL', 'script-src permits wildcard (*), http:, or data: scripts.');
    const grade = score >= 95 ? 'A+' : score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : score >= 35 ? 'D' : 'F';
    return { grade, score, directiveCount: Object.keys(dirs).length, directives: { ...dirs }, findings };
  }
  function run(input, mode = 'Audit report') {
    const r = auditCsp(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const out = [\`Grade: \${r.grade} (\${r.score}/100) · \${r.directiveCount} directive(s)\`, ''];
    if (!r.findings.length) out.push('Strong CSP: no common bypasses or missing hardening directives detected.');
    else r.findings.forEach(f => out.push(\`[\${f.level}] (-\${f.pts}) \${f.msg}\`));
    return out.join('\\n');
  }
  return { MAX_INPUT_BYTES, auditCsp, run, panelConfig: {
    sample: "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self'; img-src 'self' data:",
    modes: ['Audit report', 'JSON'], code: true,
    placeholder: 'Paste a Content-Security-Policy header value…', limitText: 'Up to 16,384 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { auditCsp, MAX_INPUT_BYTES } = require('./core.js');
test('grades strict zero-network CSP as A+ and flags unsafe-inline/unsafe-eval', () => {
  const strict = auditCsp("default-src 'none'; script-src 'self'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'");
  assert.equal(strict.grade, 'A+');
  assert.equal(strict.score, 100);
  const weak = auditCsp("script-src * 'unsafe-inline' 'unsafe-eval'");
  assert.equal(weak.grade, 'F');
  assert.ok(weak.findings.length >= 4);
});
test('rejects empty and oversized input', () => {
  assert.throws(() => auditCsp(''), /Paste a Content-Security-Policy/);
  assert.throws(() => auditCsp('a'.repeat(MAX_INPUT_BYTES + 1)), /16,384 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'sri-tag-builder', name: 'SRI <script> & <link> tag builder', category: 'Security & Crypto', icon: 'shield',
    description: 'Build escaped HTML <script> and <link> tags with validated SRI integrity, crossorigin, and referrerpolicy.',
    tags: 'sri integrity script link tag crossorigin html builder security',
    rank: 568, maxInputBytes: 2048
  },
  core: `  const MAX_INPUT_BYTES = 2048;
  const enc = new TextEncoder();
  const escAttr = s => s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  function buildSriTag(input, mode = 'Script tag') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const parts = input.trim().split(/[,\\r\\n]+/).map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) throw new Error('Provide "assetURL, sha384-..." (e.g., https://cdn.example.invalid/app.js, sha384-...).');
    const [url, integrity] = parts;
    if (!/^(?:https:\\/\\/|\\/|\\.\\.?\\/)/.test(url) || /[\\s"'<>]/.test(url)) {
      throw new Error('Asset URL must be an https:// URL or relative path without quotes/spaces.');
    }
    if (!/^sha(?:256|384|512)-[A-Za-z0-9+/]+=*(?:\\s+sha(?:256|384|512)-[A-Za-z0-9+/]+=*)*$/.test(integrity)) {
      throw new Error('Integrity must use W3C SRI format: sha256-..., sha384-..., or sha512-....');
    }
    const u = escAttr(url), i = escAttr(integrity);
    if (mode === 'Stylesheet link') {
      return \`<link rel="stylesheet" href="\${u}" integrity="\${i}" crossorigin="anonymous" referrerpolicy="no-referrer">\`;
    }
    return \`<script src="\${u}" integrity="\${i}" crossorigin="anonymous" referrerpolicy="no-referrer" defer></script>\`;
  }
  return { MAX_INPUT_BYTES, buildSriTag, panelConfig: {
    sample: 'https://cdn.example.invalid/lib.js\\nsha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC',
    modes: ['Script tag', 'Stylesheet link'], code: true,
    placeholder: 'Line 1: https://... or /path.js\\nLine 2: sha384-…', limitText: 'Up to 2,048 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildSriTag
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSriTag, MAX_INPUT_BYTES } = require('./core.js');
test('builds safe SRI script and stylesheet tags with crossorigin and referrerpolicy', () => {
  const tag = buildSriTag('https://cdn.example.invalid/a.js, sha384-AbCd1234==', 'Script tag');
  assert.match(tag, /^<script src="https:\\/\\/cdn\\.example\\.invalid\\/a\\.js" integrity="sha384-AbCd1234==" crossorigin="anonymous"/);
  const css = buildSriTag('/app.css, sha256-AbCd1234==', 'Stylesheet link');
  assert.match(css, /^<link rel="stylesheet" href="\\/app\\.css"/);
});
test('rejects javascript: URLs, invalid hashes, and oversized input', () => {
  assert.throws(() => buildSriTag('javascript:alert(1), sha384-abc=='), /https:\\/\\/ URL or relative/);
  assert.throws(() => buildSriTag('/a.js, md5-abc'), /W3C SRI format/);
  assert.throws(() => buildSriTag('/a.js, sha384-' + 'A'.repeat(MAX_INPUT_BYTES)), /2,048 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'cors-header-gen', name: 'CORS response headers generator', category: 'Security & Crypto', icon: 'shield',
    description: 'Generate spec-compliant CORS response headers while blocking wildcard + credentials misconfigurations.',
    tags: 'cors access-control-allow-origin preflight headers security http api',
    rank: 569, maxInputBytes: 1024
  },
  core: `  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  function buildCorsHeaders(input, mode = 'Strict Origin') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    const m = Object.create(null);
    for (const ln of input.trim().split(/\\r?\\n/)) {
      const idx = ln.indexOf('=');
      if (idx === -1) continue;
      m[ln.slice(0, idx).trim().toLowerCase()] = ln.slice(idx + 1).trim();
    }
    const origin = mode === 'Public Read-Only (*)' ? '*' : (m.origin || 'https://app.example.invalid');
    if (origin !== '*' && !/^https?:\\/\\/[a-z0-9.-]+(?::\\d{1,5})?$/i.test(origin)) {
      throw new Error('Origin must be "*" or an exact scheme://host[:port] without path/trailing slash.');
    }
    const methods = (m.methods || 'GET, POST, OPTIONS').toUpperCase();
    const headers = m.headers || 'Content-Type, Authorization';
    const creds = (m.credentials || 'false').toLowerCase() === 'true';
    const maxAge = Number(m.maxage || '600');
    if (!Number.isInteger(maxAge) || maxAge < 0 || maxAge > 86400) throw new Error('maxAge must be 0–86400 seconds.');
    if (origin === '*' && creds) throw new Error('Forbidden by Fetch spec: Access-Control-Allow-Origin: * cannot be combined with Access-Control-Allow-Credentials: true.');
    const out = [
      \`Access-Control-Allow-Origin: \${origin}\`,
      \`Access-Control-Allow-Methods: \${methods}\`,
      \`Access-Control-Allow-Headers: \${headers}\`,
      \`Access-Control-Max-Age: \${maxAge}\`
    ];
    if (creds) out.push('Access-Control-Allow-Credentials: true');
    if (origin !== '*') out.push('Vary: Origin');
    return out.join('\\n');
  }
  return { MAX_INPUT_BYTES, buildCorsHeaders, panelConfig: {
    sample: 'origin=https://app.example.invalid\\nmethods=GET, POST, OPTIONS\\nheaders=Content-Type, Authorization\\ncredentials=true\\nmaxAge=600',
    modes: ['Strict Origin', 'Public Read-Only (*)'], code: true,
    placeholder: 'origin=https://...\\nmethods=GET, POST\\ncredentials=false…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildCorsHeaders
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildCorsHeaders, MAX_INPUT_BYTES } = require('./core.js');
test('emits valid CORS headers with Vary: Origin and blocks wildcard+credentials bug', () => {
  const ok = buildCorsHeaders('origin=https://app.example.invalid\\ncredentials=true');
  assert.match(ok, /Vary: Origin/);
  assert.match(ok, /Access-Control-Allow-Credentials: true/);
  assert.throws(() => buildCorsHeaders('origin=*\\ncredentials=true'), /cannot be combined/);
});
test('rejects invalid origins and oversized input', () => {
  assert.throws(() => buildCorsHeaders('origin=https://a.invalid/path'), /without path/);
  assert.throws(() => buildCorsHeaders('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'hsts-header-gen', name: 'HSTS header builder & preload checker', category: 'Security & Crypto', icon: 'shield',
    description: 'Build Strict-Transport-Security headers and verify hstspreload.org 1-year preload eligibility.',
    tags: 'hsts strict-transport-security https preload max-age header security',
    rank: 570, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const PRELOAD_MIN = 31536000;
  const enc = new TextEncoder();
  function buildHsts(input, mode = 'Preload Ready (2 yr)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const raw = input.trim();
    let maxAge = mode === 'Rollout Test (5 min)' ? 300 : mode === 'Standard (1 yr)' ? 31536000 : 63072000;
    let sub = mode !== 'Rollout Test (5 min)';
    let preload = mode === 'Preload Ready (2 yr)';
    if (raw) {
      const mAge = /(?:^|[,\\s;]|max-age=)(\\d+)/i.exec(raw);
      if (mAge) maxAge = Number(mAge[1]);
      if (/includeSubDomains/i.test(raw)) sub = true;
      if (/noSubDomains/i.test(raw)) sub = false;
      if (/preload/i.test(raw)) preload = true;
      if (/noPreload/i.test(raw)) preload = false;
    }
    if (!Number.isInteger(maxAge) || maxAge < 0 || maxAge > 315360000) throw new Error('max-age must be an integer between 0 and 315,360,000 seconds.');
    const parts = [\`max-age=\${maxAge}\`];
    if (sub) parts.push('includeSubDomains');
    if (preload) parts.push('preload');
    const eligible = maxAge >= PRELOAD_MIN && sub && preload;
    const header = \`Strict-Transport-Security: \${parts.join('; ')}\`;
    const days = Number((maxAge / 86400).toFixed(1));
    return { header, maxAge, days, includeSubDomains: sub, preload, preloadEligible: eligible };
  }
  function run(input, mode = 'Preload Ready (2 yr)') {
    const r = buildHsts(input, mode);
    return [
      r.header,
      '',
      \`Duration        : \${r.days} days (\${r.maxAge}s)\`,
      \`Preload eligible: \${r.preloadEligible ? 'YES (meets >= 31,536,000s + includeSubDomains + preload)' : 'NO (requires >= 1 year, includeSubDomains, and preload)'}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, buildHsts, run, panelConfig: {
    sample: '63072000, includeSubDomains, preload', modes: ['Preload Ready (2 yr)', 'Standard (1 yr)', 'Rollout Test (5 min)'], code: true,
    placeholder: 'Optional custom max-age seconds (e.g., 63072000, includeSubDomains)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildHsts, MAX_INPUT_BYTES } = require('./core.js');
test('builds HSTS headers and checks hstspreload.org eligibility accurately', () => {
  const pre = buildHsts('', 'Preload Ready (2 yr)');
  assert.equal(pre.preloadEligible, true);
  assert.equal(pre.header, 'Strict-Transport-Security: max-age=63072000; includeSubDomains; preload');
  assert.equal(buildHsts('300', 'Rollout Test (5 min)').preloadEligible, false);
});
test('rejects out-of-range max-age and oversized input', () => {
  assert.throws(() => buildHsts('9999999999'), /between 0 and/);
  assert.throws(() => buildHsts('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'permissions-policy-gen', name: 'Permissions-Policy header builder', category: 'Security & Crypto', icon: 'shield',
    description: 'Build HTTP Permissions-Policy headers to lock down camera, microphone, geolocation, USB, and sensors.',
    tags: 'permissions-policy feature-policy http header security camera geolocation usb',
    rank: 571, maxInputBytes: 1024
  },
  core: `  const MAX_INPUT_BYTES = 1024;
  const FEATURES = ['accelerometer','autoplay','camera','display-capture','encrypted-media','fullscreen','geolocation','gyroscope','magnetometer','microphone','midi','payment','picture-in-picture','publickey-credentials-get','screen-wake-lock','usb','xr-spatial-tracking'];
  const enc = new TextEncoder();
  function buildPermissionsPolicy(input, mode = 'Strict Lockdown') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    const allowSelf = new Set(mode === 'Allow Self Fullscreen' ? ['fullscreen'] : []);
    for (const tok of input.trim().split(/[\\s,;]+/).filter(Boolean)) {
      const low = tok.toLowerCase();
      if (!FEATURES.includes(low)) throw new Error(\`Unknown feature "\${tok}". Allowed: \${FEATURES.join(', ')}.\`);
      allowSelf.add(low);
    }
    const directives = FEATURES.map(f => allowSelf.has(f) ? \`\${f}=(self)\` : \`\${f}=()\`);
    return 'Permissions-Policy: ' + directives.join(', ');
  }
  return { MAX_INPUT_BYTES, FEATURES, buildPermissionsPolicy, panelConfig: {
    sample: 'fullscreen', modes: ['Strict Lockdown', 'Allow Self Fullscreen'], code: true,
    placeholder: 'Optional feature names to allow for (self), e.g., fullscreen, camera…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildPermissionsPolicy
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPermissionsPolicy, MAX_INPUT_BYTES } = require('./core.js');
test('generates strict Permissions-Policy headers and allows explicit (self) overrides', () => {
  const locked = buildPermissionsPolicy('', 'Strict Lockdown');
  assert.match(locked, /camera=\\(\\)/);
  assert.match(locked, /geolocation=\\(\\)/);
  assert.match(buildPermissionsPolicy('fullscreen, camera', 'Strict Lockdown'), /camera=\\(self\\)/);
});
test('rejects unknown features and oversized input', () => {
  assert.throws(() => buildPermissionsPolicy('telepathy'), /Unknown feature/);
  assert.throws(() => buildPermissionsPolicy('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'security-txt-gen', name: 'RFC 9116 security.txt generator', category: 'Security & Crypto', icon: 'shield',
    description: 'Generate validated RFC 9116 /.well-known/security.txt files with Contact, Expires, Policy, and Canonical.',
    tags: 'security.txt rfc9116 well-known disclosure bug bounty contact expires',
    rank: 572, maxInputBytes: 2048
  },
  core: `  const MAX_INPUT_BYTES = 2048;
  const enc = new TextEncoder();
  function buildSecurityTxt(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const m = Object.create(null);
    for (const ln of input.trim().split(/\\r?\\n/)) {
      const idx = ln.indexOf('=');
      if (idx === -1) continue;
      m[ln.slice(0, idx).trim().toLowerCase()] = ln.slice(idx + 1).trim();
    }
    const contact = m.contact || 'mailto:security@example.invalid';
    if (!/^(?:mailto:[^\\s@]+@[^\\s@]+\\.[^\\s@]+|https:\\/\\/[^\\s]+)$/i.test(contact)) {
      throw new Error('RFC 9116 Contact must be a mailto: address or https:// URL.');
    }
    const expires = m.expires || '2027-01-01T00:00:00.000Z';
    if (!/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d{1,3})?Z$/.test(expires) || Number.isNaN(Date.parse(expires))) {
      throw new Error('RFC 9116 Expires must be a valid UTC ISO-8601 timestamp (e.g., 2027-01-01T00:00:00Z).');
    }
    const lines = [\`Contact: \${contact}\`, \`Expires: \${expires}\`];
    const optUrl = (k, label) => {
      if (!m[k]) return;
      if (!/^https:\\/\\/[^\\s]+$/i.test(m[k])) throw new Error(\`\${label} must be an https:// URL.\`);
      lines.push(\`\${label}: \${m[k]}\`);
    };
    optUrl('encryption', 'Encryption');
    optUrl('acknowledgments', 'Acknowledgments');
    if (m.languages) lines.push(\`Preferred-Languages: \${m.languages}\`);
    optUrl('canonical', 'Canonical');
    optUrl('policy', 'Policy');
    return lines.join('\\n') + '\\n';
  }
  return { MAX_INPUT_BYTES, buildSecurityTxt, panelConfig: {
    sample: 'contact=mailto:security@example.invalid\\nexpires=2027-06-01T00:00:00Z\\nlanguages=en\\ncanonical=https://example.invalid/.well-known/security.txt\\npolicy=https://example.invalid/security-policy',
    modes: ['Generate security.txt'], code: true,
    placeholder: 'contact=mailto:...\\nexpires=2027-06-01T00:00:00Z\\npolicy=https://…', limitText: 'Up to 2,048 bytes · RFC 9116', maxInputBytes: MAX_INPUT_BYTES, run: buildSecurityTxt
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSecurityTxt, MAX_INPUT_BYTES } = require('./core.js');
test('generates RFC 9116 compliant security.txt output', () => {
  const out = buildSecurityTxt('contact=mailto:sec@example.invalid\\nexpires=2027-01-01T00:00:00Z\\npolicy=https://example.invalid/sec');
  assert.match(out, /^Contact: mailto:sec@example\\.invalid/);
  assert.match(out, /Expires: 2027-01-01T00:00:00Z/);
  assert.match(out, /Policy: https:\\/\\/example\\.invalid\\/sec/);
});
test('rejects http:// contacts, bad expires timestamps, and oversized input', () => {
  assert.throws(() => buildSecurityTxt('contact=http://insecure.invalid'), /mailto: .*https:\\/\\//);
  assert.throws(() => buildSecurityTxt('contact=mailto:a@b.invalid\\nexpires=tomorrow'), /ISO-8601/);
  assert.throws(() => buildSecurityTxt('a'.repeat(MAX_INPUT_BYTES + 1)), /2,048 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'password-policy-check', name: 'NIST SP 800-63B password policy checker', category: 'Security & Crypto', icon: 'shield',
    description: 'Check candidate passwords against NIST SP 800-63B or strict 16-char policies without echoing input.',
    tags: 'password policy nist 800-63b compliance length complexity check offline',
    rank: 573, maxInputBytes: 1024
  },
  core: `  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  const BLOCKLIST = new Set(['password','12345678','123456789','1234567890','qwerty123','admin123','welcome1','letmein1','iloveyou','password1','passw0rd','changeme','football','monkey12']);
  function checkPolicy(input, mode = 'NIST SP 800-63B (Rev 4)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    if (!input.length) throw new Error('Enter a candidate password to check locally (never stored or echoed).');
    const len = Array.from(input).length;
    const checks = [];
    const add = (ok, label) => checks.push({ pass: ok, rule: label });
    const low = input.toLowerCase().trim();
    if (mode === 'Legacy Enterprise (12+ mixed)') {
      add(len >= 12 && len <= 128, 'Length 12–128 characters');
      add(/[a-z]/.test(input), 'Contains lowercase letter');
      add(/[A-Z]/.test(input), 'Contains uppercase letter');
      add(/[0-9]/.test(input), 'Contains digit');
      add(/[^a-zA-Z0-9\\s]/.test(input), 'Contains special symbol');
      add(!BLOCKLIST.has(low), 'Not in common breach blocklist');
    } else {
      add(len >= 15, 'NIST SP 800-63B-4 recommended length >= 15 chars (min 8 if MFA)');
      add(len <= 128, 'Within reasonable max length (<= 128 chars)');
      add(!BLOCKLIST.has(low), 'Not in common breached-password blocklist');
      add(!/^(.)\\1+$/.test(input), 'Not a single repeated character');
      add(new Set(Array.from(input)).size >= Math.min(6, len), 'Adequate character diversity');
    }
    const passed = checks.every(c => c.pass);
    return { policy: mode, passed, length: len, checks };
  }
  function run(input, mode = 'NIST SP 800-63B (Rev 4)') {
    const r = checkPolicy(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      'Privacy: Candidate password is never echoed, stored, or sent over the network.',
      \`Policy : \${r.policy}\`,
      \`Result : \${r.passed ? 'COMPLIANT' : 'NON-COMPLIANT'} (length \${r.length})\`,
      '',
      ...r.checks.map(c => \`  [\${c.pass ? 'PASS' : 'FAIL'}] \${c.rule}\`)
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, checkPolicy, run, panelConfig: {
    sample: 'correct horse battery staple', modes: ['NIST SP 800-63B (Rev 4)', 'Legacy Enterprise (12+ mixed)', 'JSON'], code: true,
    placeholder: 'Enter a test password or passphrase…', limitText: 'Up to 1,024 bytes · never echoed', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { checkPolicy, run, MAX_INPUT_BYTES } = require('./core.js');
test('evaluates NIST SP 800-63B vs legacy policies and never echoes the password', () => {
  assert.equal(checkPolicy('correct horse battery staple', 'NIST SP 800-63B (Rev 4)').passed, true);
  assert.equal(checkPolicy('password', 'NIST SP 800-63B (Rev 4)').passed, false);
  assert.equal(checkPolicy('Abcdef1234!@', 'Legacy Enterprise (12+ mixed)').passed, true);
  assert.ok(!run('SuperSecretPhrase99!').includes('SuperSecretPhrase99!'));
});
test('rejects empty and oversized input', () => {
  assert.throws(() => checkPolicy(''), /Enter a candidate/);
  assert.throws(() => checkPolicy('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'entropy-estimator', name: 'Shannon entropy calculator', category: 'Security & Crypto', icon: 'hash',
    description: 'Compute exact Shannon entropy (bits/byte and bits/char), total information bits, and redundancy offline.',
    tags: 'shannon entropy randomness bits byte information theory secret detection',
    rank: 574, maxInputBytes: 400000
  },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  function shannon(items) {
    const n = items.length;
    if (!n) return { unique: 0, bitsPerSymbol: 0, totalBits: 0, maxBitsPerSymbol: 0, efficiencyPct: 0 };
    const freq = new Map();
    for (const x of items) freq.set(x, (freq.get(x) || 0) + 1);
    let h = 0;
    for (const c of freq.values()) { const p = c / n; h -= p * Math.log2(p); }
    const maxH = freq.size > 1 ? Math.log2(freq.size) : 0;
    return {
      unique: freq.size,
      bitsPerSymbol: norm0(Number(h.toFixed(4))),
      totalBits: norm0(Number((h * n).toFixed(2))),
      maxBitsPerSymbol: norm0(Number(maxH.toFixed(4))),
      efficiencyPct: maxH > 0 ? norm0(Number(((h / maxH) * 100).toFixed(2))) : 0
    };
  }
  function estimateEntropy(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    if (!input.length) throw new Error('Enter text, hex, or a token to measure Shannon entropy.');
    const chars = Array.from(input);
    return { charCount: chars.length, byteCount: bytes.length, perChar: shannon(chars), perByte: shannon(bytes) };
  }
  function run(input, mode = 'Summary') {
    const r = estimateEntropy(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Characters : \${r.charCount} (\${r.perChar.unique} unique) → \${r.perChar.bitsPerSymbol} bits/char (\${r.perChar.totalBits} total bits)\`,
      \`UTF-8 bytes: \${r.byteCount} (\${r.perByte.unique} unique) → \${r.perByte.bitsPerSymbol} bits/byte (\${r.perByte.totalBits} total bits)\`,
      \`Normalized : \${r.perChar.efficiencyPct}% of max uniform entropy (\${r.perChar.maxBitsPerSymbol} bits/char)\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, estimateEntropy, run, panelConfig: {
    sample: '4f9c2a8e1b7d6035a2c4e6f813579bdf', modes: ['Summary', 'JSON'], code: true,
    placeholder: 'Paste text, hex string, or token to measure Shannon entropy…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { estimateEntropy, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact Shannon entropy for uniform, constant, and hex strings', () => {
  assert.equal(estimateEntropy('AAAA').perChar.bitsPerSymbol, 0);
  assert.equal(estimateEntropy('ABAB').perChar.bitsPerSymbol, 1);
  assert.equal(estimateEntropy('0123456789abcdef').perChar.bitsPerSymbol, 4);
  assert.equal(estimateEntropy('0123456789abcdef').perChar.totalBits, 64);
});
test('rejects empty and oversized input', () => {
  assert.throws(() => estimateEntropy(''), /Enter text/);
  assert.throws(() => estimateEntropy('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'secret-pattern-scan', name: 'Offline secret & API key scanner', category: 'Security & Crypto', icon: 'shield',
    description: 'Scan text/configs 100% locally for AWS, GitHub, Slack, Stripe, PEM keys, and credentials with masked output.',
    tags: 'secret scan leak api key aws github pem token credential detector privacy',
    rank: 575, maxInputBytes: 400000
  },
  core: `  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  const RULES = [
    ['AWS Access Key ID', /\\b(?:AKIA|ASIA)[0-9A-Z]{16}\\b/g],
    ['GitHub Token', /\\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{22,})\\b/g],
    ['Stripe Secret Key', /\\b(?:sk|rk)_(?:live|test)_[0-9A-Za-z]{16,}\\b/g],
    ['Slack Token', /\\bxox[baprs]-[0-9A-Za-z-]{16,}\\b/g],
    ['Google API Key', /\\bAIza[0-9A-Za-z_-]{35}\\b/g],
    ['PEM Private Key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----/g],
    ['URL Embedded Credentials', /\\bhttps?:\\/\\/[^\\s:/@]{1,64}:[^\\s@]{1,128}@[^\\s/]+/g],
    ['Generic API Key (sk-)', /\\bsk-[A-Za-z0-9_-]{20,}\\b/g]
  ];
  const maskMatch = s => s.length <= 10 ? '••••' : s.slice(0, 6) + '••••' + s.slice(-4);
  function scanSecrets(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const lines = input.split(/\\r?\\n/);
    const hits = [];
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      for (const [rule, re] of RULES) {
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(ln)) !== null) {
          hits.push({ line: i + 1, column: m.index + 1, rule, maskedPreview: maskMatch(m[0]) });
        }
      }
    }
    return { clean: hits.length === 0, count: hits.length, findings: hits };
  }
  function run(input, mode = 'Scan report') {
    const r = scanSecrets(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (r.clean) return 'CLEAN: No high-confidence secret patterns detected (100% local scan).';
    return [
      \`ALERT: Found \${r.count} potential secret(s) (values masked; scanned 100% locally):\`,
      '',
      ...r.findings.map(f => \`  Line \${String(f.line).padStart(3)}:\${String(f.column).padEnd(3)}  \${f.rule.padEnd(24)}  \${f.maskedPreview}\`)
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, RULES, scanSecrets, run, panelConfig: {
    sample: 'AWS_ID=AKIAIOSFODNN7EXAMPLE\\nGH=ghp_1234567890abcdef1234567890abcdef\\nURL=https://demo:pass123@db.example.invalid/app',
    modes: ['Scan report', 'JSON'], code: true,
    placeholder: 'Paste config, env, or code snippets to scan locally…', limitText: 'Up to 400,000 bytes · 100% local', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { scanSecrets, run, MAX_INPUT_BYTES } = require('./core.js');
test('detects AWS, GitHub, PEM, and URL credentials while masking full secret values', () => {
  const txt = 'id=AKIAIOSFODNN7EXAMPLE\\ntok=ghp_1234567890abcdef1234567890abcdef\\n-----BEGIN PRIVATE KEY-----';
  const r = scanSecrets(txt);
  assert.equal(r.clean, false);
  assert.equal(r.count, 3);
  assert.ok(!run(txt).includes('ghp_1234567890abcdef1234567890abcdef'));
  assert.equal(scanSecrets('NODE_ENV=production\\nPORT=3000').clean, true);
});
test('rejects oversized input', () => {
  assert.throws(() => scanSecrets('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});`
});


// ===================== TIME & DATE TOOLS (Ranks 576-595) =====================

function makeTimeUnitConv(cfg) {
  const { id, name, rank, fromUnit, toUnit, factor, note, sample, tags, testIn, testOut } = cfg;
  return {
    meta: {
      id, name, category: 'Time & Date', icon: 'clock',
      description: `Convert ${fromUnit} to ${toUnit} and back cleanly offline (${note}).`,
      tags, rank, maxInputBytes: 256
    },
    core: `  const MAX_INPUT_BYTES = 256;
  const FACTOR = ${factor};
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  const fmt = n => norm0(Number(n.toFixed(6)));
  function convertTime(input, mode = '${fromUnit} → ${toUnit}') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().replace(/,/g, '');
    if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) throw new Error('Enter a valid finite number.');
    const v = norm0(Number(s));
    if (!Number.isFinite(v) || Math.abs(v) > 1e12) throw new Error('Value must be between -1e12 and 1e12.');
    const rev = mode === '${toUnit} → ${fromUnit}';
    const out = rev ? v * FACTOR : v / FACTOR;
    return { input: v, from: rev ? '${toUnit}' : '${fromUnit}', to: rev ? '${fromUnit}' : '${toUnit}', result: fmt(out), exactFactor: FACTOR };
  }
  function run(input, mode = '${fromUnit} → ${toUnit}') {
    const r = convertTime(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return \`\${r.input} \${r.from} = \${r.result} \${r.to}\\nReference: ${note}\`;
  }
  return { MAX_INPUT_BYTES, FACTOR, convertTime, run, panelConfig: {
    sample: ${JSON.stringify(sample)}, modes: ['${fromUnit} → ${toUnit}', '${toUnit} → ${fromUnit}', 'JSON'], code: true,
    placeholder: 'Enter a number (e.g., ${sample})…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
    test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { convertTime, MAX_INPUT_BYTES } = require('./core.js');
test('converts ${fromUnit} and ${toUnit} bidirectionally with +0 normalization', () => {
  const fwd = convertTime(${JSON.stringify(testIn)}, '${fromUnit} → ${toUnit}');
  assert.equal(fwd.result, ${testOut});
  const rev = convertTime(String(${testOut}), '${toUnit} → ${fromUnit}');
  assert.ok(Math.abs(rev.result - Number(${JSON.stringify(testIn)})) < 1e-4);
  assert.equal(Object.is(convertTime('-0').result, 0), true);
});
test('rejects invalid input and oversized strings', () => {
  assert.throws(() => convertTime('abc'), /finite number/);
  assert.throws(() => convertTime('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
  };
}

TOOLS.push({
  meta: {
    id: 'unix-to-utc', name: 'Unix timestamp to UTC date', category: 'Time & Date', icon: 'clock',
    description: 'Convert Unix epoch seconds (or milliseconds) into ISO-8601 UTC, RFC 2822, and HTTP dates.',
    tags: 'unix epoch timestamp to utc iso8601 date converter seconds',
    rank: 576, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function unixToUtc(input, mode = 'Seconds') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) throw new Error('Enter a numeric Unix timestamp (e.g., 1700000000).');
    const n = Number(s);
    const ms = mode === 'Milliseconds' ? Math.round(n) : Math.round(n * 1000);
    if (!Number.isFinite(ms) || Math.abs(ms) > 8.64e15) throw new Error('Timestamp falls outside JS Date range (±8.64e15 ms).');
    const d = new Date(ms);
    return { unixSeconds: Math.floor(ms / 1000), unixMs: ms, isoUtc: d.toISOString(), rfc2822: d.toUTCString(), dateOnly: d.toISOString().slice(0, 10) };
  }
  function run(input, mode = 'Seconds') {
    const r = unixToUtc(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`ISO-8601 UTC : \${r.isoUtc}\`, \`RFC 2822/HTTP: \${r.rfc2822}\`, \`Unix seconds : \${r.unixSeconds}\`, \`Unix ms      : \${r.unixMs}\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, unixToUtc, run, panelConfig: {
    sample: '1700000000', modes: ['Seconds', 'Milliseconds', 'JSON'], code: true,
    placeholder: 'Unix timestamp (e.g., 1700000000 or 0)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { unixToUtc, MAX_INPUT_BYTES } = require('./core.js');
test('converts Unix seconds and milliseconds to exact ISO-8601 UTC', () => {
  assert.equal(unixToUtc('0').isoUtc, '1970-01-01T00:00:00.000Z');
  assert.equal(unixToUtc('1700000000').isoUtc, '2023-11-14T22:13:20.000Z');
  assert.equal(unixToUtc('1700000000500', 'Milliseconds').isoUtc, '2023-11-14T22:13:20.500Z');
});
test('rejects invalid timestamps and oversized input', () => {
  assert.throws(() => unixToUtc('not-a-num'), /numeric Unix timestamp/);
  assert.throws(() => unixToUtc('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'utc-to-unix', name: 'UTC date to Unix timestamp', category: 'Time & Date', icon: 'clock',
    description: 'Convert UTC calendar dates and ISO-8601 timestamps into Unix seconds, ms, µs, and ns.',
    tags: 'utc date to unix epoch timestamp seconds milliseconds nanoseconds',
    rank: 577, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function utcToUnix(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const ms = parseIsoDateTime(input);
    const sec = Math.floor(ms / 1000);
    return {
      isoUtc: new Date(ms).toISOString(),
      unixSeconds: sec,
      unixMs: ms,
      unixMicros: (BigInt(ms) * 1000n).toString(),
      unixNanos: (BigInt(ms) * 1000000n).toString()
    };
  }
  function run(input, mode = 'Summary') {
    const r = utcToUnix(input);
    if (mode === 'Seconds only') return String(r.unixSeconds);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`ISO-8601 UTC: \${r.isoUtc}\`, \`Seconds     : \${r.unixSeconds}\`, \`Milliseconds: \${r.unixMs}\`, \`Microseconds: \${r.unixMicros}\`, \`Nanoseconds : \${r.unixNanos}\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, utcToUnix, run, panelConfig: {
    sample: '2026-07-04T12:00:00Z', modes: ['Summary', 'Seconds only', 'JSON'], code: true,
    placeholder: 'e.g., 2026-07-04 or 2026-07-04T12:00:00Z…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { utcToUnix, MAX_INPUT_BYTES } = require('./core.js');
test('converts UTC dates and datetimes into exact Unix seconds, ms, and ns', () => {
  assert.equal(utcToUnix('1970-01-01T00:00:00Z').unixSeconds, 0);
  assert.equal(utcToUnix('2023-11-14T22:13:20Z').unixSeconds, 1700000000);
  assert.equal(utcToUnix('2023-11-14T22:13:20.250Z').unixMs, 1700000000250);
});
test('rejects invalid calendar dates and oversized input', () => {
  assert.throws(() => utcToUnix('2025-02-29T00:00:00Z'), /Invalid calendar date/);
  assert.throws(() => utcToUnix('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'unix-ms-to-iso', name: 'Unix milliseconds to ISO-8601', category: 'Time & Date', icon: 'clock',
    description: 'Convert JavaScript / Java Unix millisecond epochs into exact millisecond-precision ISO-8601 UTC.',
    tags: 'unix milliseconds ms to iso8601 javascript date.now epoch utc',
    rank: 578, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function unixMsToIso(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!/^[+-]?\\d+$/.test(s)) throw new Error('Enter an integer Unix epoch in milliseconds (e.g., 1700000000123).');
    const ms = Number(s);
    if (!Number.isSafeInteger(ms) || Math.abs(ms) > 8.64e15) throw new Error('Milliseconds value is outside valid JS Date range.');
    const d = new Date(ms);
    return { unixMs: ms, unixSeconds: Math.trunc(ms / 1000), subsecondMs: Math.abs(ms % 1000), isoUtc: d.toISOString(), rfc2822: d.toUTCString() };
  }
  function run(input, mode = 'ISO-8601') {
    const r = unixMsToIso(input);
    if (mode === 'ISO string only') return r.isoUtc;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`ISO-8601 UTC: \${r.isoUtc}\`, \`RFC 2822 UTC: \${r.rfc2822}\`, \`Unix seconds: \${r.unixSeconds} (.\${String(r.subsecondMs).padStart(3,'0')}s)\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, unixMsToIso, run, panelConfig: {
    sample: '1700000000123', modes: ['ISO-8601', 'ISO string only', 'JSON'], code: true,
    placeholder: 'Unix epoch in milliseconds (e.g., 1700000000123)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { unixMsToIso, MAX_INPUT_BYTES } = require('./core.js');
test('preserves exact subsecond milliseconds when formatting ISO-8601 UTC', () => {
  const r = unixMsToIso('1700000000123');
  assert.equal(r.isoUtc, '2023-11-14T22:13:20.123Z');
  assert.equal(r.subsecondMs, 123);
  assert.equal(unixMsToIso('0').isoUtc, '1970-01-01T00:00:00.000Z');
});
test('rejects non-integers and oversized input', () => {
  assert.throws(() => unixMsToIso('12.34'), /integer Unix epoch/);
  assert.throws(() => unixMsToIso('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'iso-to-unix', name: 'ISO-8601 with offset to Unix epoch', category: 'Time & Date', icon: 'clock',
    description: 'Parse ISO-8601 / RFC 3339 datetimes with Z or ±HH:MM timezone offsets to Unix seconds and UTC.',
    tags: 'iso8601 rfc3339 offset timezone to unix epoch seconds milliseconds',
    rank: 579, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function isoToUnix(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const ms = parseIsoDateTime(input);
    return { input: input.trim(), normalizedUtc: new Date(ms).toISOString(), unixSeconds: Math.floor(ms / 1000), unixMs: ms };
  }
  function run(input, mode = 'Summary') {
    const r = isoToUnix(input);
    if (mode === 'Seconds only') return String(r.unixSeconds);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`Normalized UTC: \${r.normalizedUtc}\`, \`Unix seconds  : \${r.unixSeconds}\`, \`Unix ms       : \${r.unixMs}\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, isoToUnix, run, panelConfig: {
    sample: '2026-07-04T17:30:00+05:30', modes: ['Summary', 'Seconds only', 'JSON'], code: true,
    placeholder: 'e.g., 2026-07-04T17:30:00+05:30 or 2026-07-04T12:00:00Z…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { isoToUnix, MAX_INPUT_BYTES } = require('./core.js');
test('applies positive and negative ISO-8601 timezone offsets accurately', () => {
  const ist = isoToUnix('2026-07-04T17:30:00+05:30');
  assert.equal(ist.normalizedUtc, '2026-07-04T12:00:00.000Z');
  const ny = isoToUnix('2026-07-04T08:00:00-04:00');
  assert.equal(ny.unixSeconds, ist.unixSeconds);
});
test('rejects invalid offsets and oversized input', () => {
  assert.throws(() => isoToUnix('2026-07-04T12:00:00+25:00'), /Invalid timezone offset/);
  assert.throws(() => isoToUnix('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'rfc2822-date', name: 'RFC 2822 / RFC 5322 email date', category: 'Time & Date', icon: 'clock',
    description: 'Format ISO-8601 / Unix timestamps as RFC 2822 email Date headers or parse RFC 2822 back to UTC.',
    tags: 'rfc2822 rfc5322 email header date format parse smtp rss utc',
    rank: 580, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function formatRfc2822(ms) {
    const d = new Date(ms), p = n => String(n).padStart(2, '0');
    return \`\${DAYS[d.getUTCDay()]}, \${p(d.getUTCDate())} \${MONTHS[d.getUTCMonth()]} \${d.getUTCFullYear()} \${p(d.getUTCHours())}:\${p(d.getUTCMinutes())}:\${p(d.getUTCSeconds())} +0000\`;
  }
  function convertRfc2822(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter an ISO-8601 date, Unix timestamp, or RFC 2822 Date string.');
    let ms;
    if (/^[+-]?\\d+$/.test(s)) ms = Number(s) * 1000;
    else if (/^\\d{4}-\\d{2}-\\d{2}/.test(s)) ms = parseIsoDateTime(s);
    else {
      const m = /^(?:[A-Za-z]{3},\\s*)?(\\d{1,2})\\s+([A-Za-z]{3})\\s+(\\d{4})\\s+(\\d{2}):(\\d{2})(?::(\\d{2}))?\\s+(GMT|UTC|[+-]\\d{4})$/i.exec(s);
      if (!m) throw new Error('Unrecognized RFC 2822 or ISO-8601 date format.');
      const mo = MONTHS.findIndex(x => x.toLowerCase() === m[2].toLowerCase());
      if (mo === -1) throw new Error(\`Invalid month "\${m[2]}".\`);
      const iso = \`\${m[3]}-\${String(mo + 1).padStart(2,'0')}-\${String(+m[1]).padStart(2,'0')}T\${m[4]}:\${m[5]}:\${m[6]||'00'}\${/^(?:GMT|UTC)$/i.test(m[7]) ? 'Z' : m[7].slice(0,3)+':'+m[7].slice(3)}\`;
      ms = parseIsoDateTime(iso);
    }
    return { rfc2822: formatRfc2822(ms), isoUtc: new Date(ms).toISOString(), unixSeconds: Math.floor(ms / 1000) };
  }
  function run(input, mode = 'Convert') {
    const r = convertRfc2822(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`RFC 2822: \${r.rfc2822}\`, \`ISO UTC : \${r.isoUtc}\`, \`Unix sec: \${r.unixSeconds}\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, formatRfc2822, convertRfc2822, run, panelConfig: {
    sample: '2026-06-15T14:30:00Z', modes: ['Convert', 'JSON'], code: true,
    placeholder: 'ISO-8601, Unix seconds, or "Mon, 15 Jun 2026 14:30:00 +0000"…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { convertRfc2822, MAX_INPUT_BYTES } = require('./core.js');
test('formats and parses RFC 2822 email dates with timezone offsets accurately', () => {
  const a = convertRfc2822('2026-06-15T14:30:00Z');
  assert.equal(a.rfc2822, 'Mon, 15 Jun 2026 14:30:00 +0000');
  const b = convertRfc2822('Mon, 15 Jun 2026 16:30:00 +0200');
  assert.equal(b.isoUtc, '2026-06-15T14:30:00.000Z');
});
test('rejects malformed dates and oversized input', () => {
  assert.throws(() => convertRfc2822('not a date'), /Unrecognized RFC 2822/);
  assert.throws(() => convertRfc2822('a'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'http-date-format', name: 'HTTP-date (IMF-fixdate) formatter', category: 'Time & Date', icon: 'clock',
    description: 'Format and parse RFC 9110 IMF-fixdate HTTP headers (Date, Last-Modified, Expires) in GMT.',
    tags: 'http date imf-fixdate rfc9110 rfc7231 last-modified expires header gmt',
    rank: 581, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function convertHttpDate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().replace(/^(?:Date|Last-Modified|Expires|If-Modified-Since):\\s*/i, '');
    if (!s) throw new Error('Enter an ISO-8601 timestamp, Unix seconds, or IMF-fixdate HTTP header.');
    let ms;
    if (/^[+-]?\\d+$/.test(s)) ms = Number(s) * 1000;
    else if (/^\\d{4}-\\d{2}-\\d{2}/.test(s)) ms = parseIsoDateTime(s);
    else {
      const m = /^(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat),\\s+(\\d{2})\\s+([A-Za-z]{3})\\s+(\\d{4})\\s+(\\d{2}):(\\d{2}):(\\d{2})\\s+GMT$/.exec(s);
      if (!m) throw new Error('IMF-fixdate must match "Day, DD Mon YYYY HH:MM:SS GMT".');
      const mo = MONTHS.indexOf(m[2]);
      if (mo === -1) throw new Error(\`Invalid month "\${m[2]}".\`);
      ms = parseIsoDateTime(\`\${m[3]}-\${String(mo + 1).padStart(2,'0')}-\${m[1]}T\${m[4]}:\${m[5]}:\${m[6]}Z\`);
    }
    const d = new Date(ms), imf = d.toUTCString();
    return { imfFixdate: imf, isoUtc: d.toISOString(), unixSeconds: Math.floor(ms / 1000), headers: \`Date: \${imf}\\nLast-Modified: \${imf}\` };
  }
  function run(input, mode = 'Format') {
    const r = convertHttpDate(input);
    if (mode === 'Header only') return r.imfFixdate;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`IMF-fixdate: \${r.imfFixdate}\`, \`ISO-8601   : \${r.isoUtc}\`, \`Unix sec   : \${r.unixSeconds}\`, '', r.headers].join('\\n');
  }
  return { MAX_INPUT_BYTES, convertHttpDate, run, panelConfig: {
    sample: '2026-06-15T14:30:00Z', modes: ['Format', 'Header only', 'JSON'], code: true,
    placeholder: 'ISO-8601, Unix seconds, or "Mon, 15 Jun 2026 14:30:00 GMT"…', limitText: 'Up to 256 bytes · RFC 9110 GMT', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { convertHttpDate, MAX_INPUT_BYTES } = require('./core.js');
test('formats and parses RFC 9110 IMF-fixdate HTTP dates accurately', () => {
  const a = convertHttpDate('2026-06-15T14:30:00Z');
  assert.equal(a.imfFixdate, 'Mon, 15 Jun 2026 14:30:00 GMT');
  const b = convertHttpDate('Last-Modified: Mon, 15 Jun 2026 14:30:00 GMT');
  assert.equal(b.isoUtc, '2026-06-15T14:30:00.000Z');
});
test('rejects non-GMT IMF dates and oversized input', () => {
  assert.throws(() => convertHttpDate('Mon, 15 Jun 2026 14:30:00 PST'), /IMF-fixdate/);
  assert.throws(() => convertHttpDate('a'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'excel-serial-date', name: 'Excel serial date converter', category: 'Time & Date', icon: 'clock',
    description: 'Convert Excel serial numbers (1900 Windows + 1904 Mac systems) to ISO-8601 dates and back.',
    tags: 'excel serial date spreadsheet 1900 1904 lotus bug csv convert',
    rank: 582, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  const EPOCH_1900_ADJ = Date.UTC(1899, 11, 30); // Accounts for Lotus 1-2-3 1900-02-29 bug
  const EPOCH_1900_PRE = Date.UTC(1899, 11, 31);
  const EPOCH_1904 = Date.UTC(1904, 0, 1);
  function convertExcelSerial(input, mode = '1900 system (Windows)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    const is1904 = mode === '1904 system (Mac)';
    if (/^\\d{4}-\\d{2}-\\d{2}/.test(s)) {
      const ms = parseIsoDateTime(s);
      let serial;
      if (is1904) {
        serial = (ms - EPOCH_1904) / MS_PER_DAY;
        if (serial < 0) throw new Error('Date is before the 1904-01-01 Excel Mac epoch.');
      } else {
        if (ms < Date.UTC(1900, 0, 1)) throw new Error('Date is before the 1900-01-01 Excel epoch.');
        serial = ms < Date.UTC(1900, 2, 1) ? (ms - EPOCH_1900_PRE) / MS_PER_DAY : (ms - EPOCH_1900_ADJ) / MS_PER_DAY;
      }
      return { system: is1904 ? '1904' : '1900', serial: Number(serial.toFixed(6)), isoUtc: new Date(ms).toISOString(), dateOnly: fmtIsoDate(ms) };
    }
    if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) throw new Error('Enter an Excel serial number (e.g., 46023) or YYYY-MM-DD date.');
    const serial = Number(s);
    if (!Number.isFinite(serial) || serial < (is1904 ? 0 : 1) || serial > 2958465.99999) throw new Error('Excel serial out of supported range.');
    if (!is1904 && Math.floor(serial) === 60) {
      return { system: '1900', serial, isoUtc: '1900-02-29 (Excel/Lotus 1-2-3 non-existent leap day bug)', dateOnly: '1900-02-29*' };
    }
    const base = is1904 ? EPOCH_1904 : (serial < 60 ? EPOCH_1900_PRE : EPOCH_1900_ADJ);
    const ms = Math.round(base + serial * MS_PER_DAY);
    return { system: is1904 ? '1904' : '1900', serial, isoUtc: new Date(ms).toISOString(), dateOnly: fmtIsoDate(ms) };
  }
  function run(input, mode = '1900 system (Windows)') {
    const r = convertExcelSerial(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`System      : Excel \${r.system} date system\`, \`Serial value: \${r.serial}\`, \`ISO-8601 UTC: \${r.isoUtc}\`, \`Calendar    : \${r.dateOnly}\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, convertExcelSerial, run, panelConfig: {
    sample: '46023.5', modes: ['1900 system (Windows)', '1904 system (Mac)', 'JSON'], code: true,
    placeholder: 'Excel serial (46023.5) or YYYY-MM-DD (2026-01-01)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { convertExcelSerial, MAX_INPUT_BYTES } = require('./core.js');
test('handles Excel 1900 Lotus leap-day offset, fractional time, and 1904 Mac epoch accurately', () => {
  assert.equal(convertExcelSerial('46023.5').isoUtc, '2026-01-01T12:00:00.000Z');
  assert.equal(convertExcelSerial('2026-01-01').serial, 46023);
  assert.equal(convertExcelSerial('1').dateOnly, '1900-01-01');
  assert.equal(convertExcelSerial('61').dateOnly, '1900-03-01');
  assert.match(convertExcelSerial('60').isoUtc, /Lotus 1-2-3/);
  assert.equal(convertExcelSerial('0', '1904 system (Mac)').dateOnly, '1904-01-01');
});
test('rejects pre-epoch dates and oversized input', () => {
  assert.throws(() => convertExcelSerial('1899-12-31'), /before the 1900-01-01/);
  assert.throws(() => convertExcelSerial('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'ldap-filetime', name: 'Windows FILETIME / LDAP timestamp', category: 'Time & Date', icon: 'clock',
    description: 'Convert 64-bit Windows NT / Active Directory LDAP FILETIME (100ns since 1601) to UTC and back.',
    tags: 'ldap filetime windows nt active directory 1601 timestamp bigint utc',
    rank: 583, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const OFFSET_100NS = 116444736000000000n;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function convertFiletime(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (/^\\d{4}-\\d{2}-\\d{2}/.test(s)) {
      const ms = parseIsoDateTime(s);
      const ft = BigInt(ms) * 10000n + OFFSET_100NS;
      if (ft < 0n) throw new Error('Date must be on or after 1601-01-01T00:00:00Z.');
      return { filetime: ft.toString(), isoUtc: new Date(ms).toISOString(), unixSeconds: Math.floor(ms / 1000) };
    }
    if (!/^\\d{1,20}$/.test(s)) throw new Error('Enter a 64-bit LDAP FILETIME integer or ISO-8601 UTC date.');
    const ft = BigInt(s);
    if (ft > 2650467743999999999n) throw new Error('FILETIME exceeds year 9999.');
    const unixMs = Number((ft - OFFSET_100NS) / 10000n);
    return { filetime: ft.toString(), isoUtc: new Date(unixMs).toISOString(), unixSeconds: Math.floor(unixMs / 1000) };
  }
  function run(input, mode = 'Convert') {
    const r = convertFiletime(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`LDAP FILETIME: \${r.filetime}\`, \`ISO-8601 UTC : \${r.isoUtc}\`, \`Unix seconds : \${r.unixSeconds}\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, OFFSET_100NS, convertFiletime, run, panelConfig: {
    sample: '132223104000000000', modes: ['Convert', 'JSON'], code: true,
    placeholder: '18-digit FILETIME (132223104000000000) or ISO-8601 UTC…', limitText: 'Up to 256 bytes · BigInt exact', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { convertFiletime, MAX_INPUT_BYTES } = require('./core.js');
test('converts 1601-epoch 100ns LDAP FILETIME bidirectionally with BigInt accuracy', () => {
  assert.equal(convertFiletime('132223104000000000').isoUtc, '2020-01-01T00:00:00.000Z');
  assert.equal(convertFiletime('2020-01-01T00:00:00Z').filetime, '132223104000000000');
  assert.equal(convertFiletime('116444736000000000').isoUtc, '1970-01-01T00:00:00.000Z');
});
test('rejects pre-1601 dates and oversized input', () => {
  assert.throws(() => convertFiletime('1500-01-01'), /on or after 1601/);
  assert.throws(() => convertFiletime('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'apple-cocoa-time', name: 'Apple Cocoa / Core Data timestamp', category: 'Time & Date', icon: 'clock',
    description: 'Convert Apple Cocoa / NSDate / Core Data seconds (since 2001-01-01) to UTC & Unix and back.',
    tags: 'apple cocoa nsdate coredata ios macos plist 2001 timestamp utc',
    rank: 584, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const COCOA_OFFSET_SEC = 978307200; // 2001-01-01T00:00:00Z
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  const norm0 = n => (n === 0 ? 0 : n);
  function convertCocoaTime(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    let unixMs;
    if (/^\\d{4}-\\d{2}-\\d{2}/.test(s)) {
      unixMs = parseIsoDateTime(s);
    } else if (/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) {
      const val = Number(s);
      // Detect Apple iMessage nanoseconds (>= 1e15) automatically
      const cocoaSec = Math.abs(val) >= 1e15 ? val / 1e9 : val;
      unixMs = Math.round((cocoaSec + COCOA_OFFSET_SEC) * 1000);
    } else {
      throw new Error('Enter Cocoa seconds since 2001-01-01 (e.g., 788918400) or ISO-8601 UTC.');
    }
    if (!Number.isFinite(unixMs) || Math.abs(unixMs) > 8.64e15) throw new Error('Timestamp out of Date range.');
    const cocoaSec = norm0(Number((unixMs / 1000 - COCOA_OFFSET_SEC).toFixed(3)));
    return { cocoaSeconds: cocoaSec, cocoaNanos: (BigInt(unixMs - COCOA_OFFSET_SEC * 1000) * 1000000n).toString(), isoUtc: new Date(unixMs).toISOString(), unixSeconds: Math.floor(unixMs / 1000) };
  }
  function run(input, mode = 'Convert') {
    const r = convertCocoaTime(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`Cocoa seconds: \${r.cocoaSeconds}\`, \`Cocoa nanos  : \${r.cocoaNanos}\`, \`ISO-8601 UTC : \${r.isoUtc}\`, \`Unix seconds : \${r.unixSeconds}\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, COCOA_OFFSET_SEC, convertCocoaTime, run, panelConfig: {
    sample: '788918400', modes: ['Convert', 'JSON'], code: true,
    placeholder: 'Cocoa seconds (788918400) or ISO-8601 UTC (2026-01-01T00:00:00Z)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { convertCocoaTime, MAX_INPUT_BYTES } = require('./core.js');
test('converts Apple 2001-epoch Cocoa seconds and nanoseconds bidirectionally', () => {
  assert.equal(convertCocoaTime('0').isoUtc, '2001-01-01T00:00:00.000Z');
  assert.equal(convertCocoaTime('788918400').isoUtc, '2026-01-01T00:00:00.000Z');
  assert.equal(convertCocoaTime('2026-01-01T00:00:00Z').cocoaSeconds, 788918400);
});
test('rejects invalid input and oversized strings', () => {
  assert.throws(() => convertCocoaTime('abc'), /Cocoa seconds/);
  assert.throws(() => convertCocoaTime('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'ntp-timestamp', name: 'NTP 64-bit timestamp converter', category: 'Time & Date', icon: 'clock',
    description: 'Convert RFC 5905 NTP timestamps (1900 epoch seconds + 32-bit fraction hex) to UTC and back.',
    tags: 'ntp rfc5905 network time 1900 epoch 64bit hex timestamp utc',
    rank: 585, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const NTP_OFFSET_SEC = 2208988800; // 1900-01-01 -> 1970-01-01
  const TWO32 = 4294967296;
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function convertNtp(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    let ntpSec, ntpFrac;
    if (/^\\d{4}-\\d{2}-\\d{2}/.test(s)) {
      const ms = parseIsoDateTime(s);
      const totalNtpSec = ms / 1000 + NTP_OFFSET_SEC;
      if (totalNtpSec < 0 || totalNtpSec >= TWO32) throw new Error('Date outside NTP Era 0 (1900-01-01 to 2036-02-07).');
      ntpSec = Math.floor(totalNtpSec);
      ntpFrac = Math.round((totalNtpSec - ntpSec) * TWO32) >>> 0;
    } else if (/^(?:0x)?([0-9a-f]{8})[.:]?([0-9a-f]{8})$/i.test(s)) {
      const m = /^(?:0x)?([0-9a-f]{8})[.:]?([0-9a-f]{8})$/i.exec(s);
      ntpSec = parseInt(m[1], 16) >>> 0;
      ntpFrac = parseInt(m[2], 16) >>> 0;
    } else if (/^\\d+(?:\\.\\d+)?$/.test(s)) {
      const v = Number(s);
      if (v < 0 || v >= TWO32) throw new Error('NTP seconds must be in [0, 4294967295].');
      ntpSec = Math.floor(v);
      ntpFrac = Math.round((v - ntpSec) * TWO32) >>> 0;
    } else {
      throw new Error('Enter NTP decimal seconds, 16-hex 64-bit NTP timestamp, or ISO-8601 UTC.');
    }
    const unixMs = Math.round(((ntpSec - NTP_OFFSET_SEC) + ntpFrac / TWO32) * 1000);
    const hex64 = ntpSec.toString(16).padStart(8, '0') + '.' + ntpFrac.toString(16).padStart(8, '0');
    return { ntpSeconds: ntpSec, ntpFraction: ntpFrac, ntpHex: '0x' + hex64, isoUtc: new Date(unixMs).toISOString(), unixSeconds: Math.floor(unixMs / 1000) };
  }
  function run(input, mode = 'Convert') {
    const r = convertNtp(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`NTP 64-bit hex: \${r.ntpHex}\`, \`NTP seconds   : \${r.ntpSeconds} (frac \${r.ntpFraction}/2^32)\`, \`ISO-8601 UTC  : \${r.isoUtc}\`, \`Unix seconds  : \${r.unixSeconds}\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, NTP_OFFSET_SEC, convertNtp, run, panelConfig: {
    sample: '2026-01-01T00:00:00Z', modes: ['Convert', 'JSON'], code: true,
    placeholder: 'ISO-8601 UTC, NTP seconds (3976214400), or 0xECFD6580.00000000…', limitText: 'Up to 256 bytes · RFC 5905 Era 0', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { convertNtp, MAX_INPUT_BYTES } = require('./core.js');
test('converts RFC 5905 NTP Era 0 seconds and 64-bit hex accurately', () => {
  const u = convertNtp('1970-01-01T00:00:00Z');
  assert.equal(u.ntpSeconds, 2208988800);
  assert.equal(u.ntpHex, '0x83aa7e80.00000000');
  assert.equal(convertNtp('0x83aa7e80.80000000').isoUtc, '1970-01-01T00:00:00.500Z');
});
test('rejects invalid formats and oversized input', () => {
  assert.throws(() => convertNtp('xyz'), /NTP decimal seconds/);
  assert.throws(() => convertNtp('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'gps-week-seconds', name: 'GPS week & Time-of-Week (TOW) converter', category: 'Time & Date', icon: 'clock',
    description: 'Convert UTC dates to GPS Week Number, 10-bit rollover week, and Time-of-Week (TOW) seconds and back.',
    tags: 'gps week tow time of week gnss leap seconds 1980 rollover utc',
    rank: 586, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const GPS_EPOCH_UNIX = 315964800; // 1980-01-06T00:00:00Z
  const SEC_PER_WEEK = 604800;
  const DEFAULT_LEAP_SEC = 18; // GPS - UTC since 2017-01-01
  const enc = new TextEncoder();
${SNIP_UTC_DATE}
  function convertGpsTime(input, leapSec = DEFAULT_LEAP_SEC) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (/^\\d{4}-\\d{2}-\\d{2}/.test(s)) {
      const ms = parseIsoDateTime(s);
      const gpsSec = ms / 1000 - GPS_EPOCH_UNIX + leapSec;
      if (gpsSec < 0) throw new Error('Date is before GPS epoch (1980-01-06T00:00:00Z).');
      const week = Math.floor(gpsSec / SEC_PER_WEEK);
      const tow = Number((gpsSec - week * SEC_PER_WEEK).toFixed(3));
      return { gpsWeek: week, rollover10Bit: week % 1024, rolloverEpoch: Math.floor(week / 1024), towSeconds: tow, gpsTotalSeconds: Number(gpsSec.toFixed(3)), leapSecondsApplied: leapSec, isoUtc: new Date(ms).toISOString() };
    }
    const parts = s.split(/[,\\s]+/).filter(Boolean);
    if (parts.length < 2 || parts.length > 3) throw new Error('Enter ISO-8601 UTC or "gpsWeek, towSeconds[, leapSec]" (e.g., 2400, 123456).');
    const week = Number(parts[0]), tow = Number(parts[1]), ls = parts[2] !== undefined ? Number(parts[2]) : leapSec;
    if (!Number.isInteger(week) || week < 0 || week > 10000) throw new Error('GPS week must be an integer 0–10,000.');
    if (!Number.isFinite(tow) || tow < 0 || tow >= SEC_PER_WEEK) throw new Error('TOW must be in [0, 604800) seconds.');
    if (!Number.isInteger(ls) || ls < 0 || ls > 60) throw new Error('Leap seconds must be an integer 0–60.');
    const gpsSec = week * SEC_PER_WEEK + tow;
    const unixMs = Math.round((GPS_EPOCH_UNIX + gpsSec - ls) * 1000);
    return { gpsWeek: week, rollover10Bit: week % 1024, rolloverEpoch: Math.floor(week / 1024), towSeconds: tow, gpsTotalSeconds: gpsSec, leapSecondsApplied: ls, isoUtc: new Date(unixMs).toISOString() };
  }
  function run(input, mode = 'UTC ↔ GPS (+18s leap)') {
    const r = convertGpsTime(input, mode === 'Raw GPS (0s leap)' ? 0 : DEFAULT_LEAP_SEC);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`GPS Week    : \${r.gpsWeek} (10-bit: \${r.rollover10Bit}, rollover epoch #\${r.rolloverEpoch})\`,
      \`TOW seconds : \${r.towSeconds} s\`,
      \`ISO-8601 UTC: \${r.isoUtc} (GPS−UTC = +\${r.leapSecondsApplied}s)\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, GPS_EPOCH_UNIX, convertGpsTime, run, panelConfig: {
    sample: '2026-01-01T00:00:00Z', modes: ['UTC ↔ GPS (+18s leap)', 'Raw GPS (0s leap)', 'JSON'], code: true,
    placeholder: 'ISO-8601 UTC or "week, towSeconds" (e.g., 2399, 345618)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { convertGpsTime, MAX_INPUT_BYTES } = require('./core.js');
test('converts GPS week & TOW accurately at epoch and modern dates', () => {
  const ep = convertGpsTime('1980-01-06T00:00:00Z', 0);
  assert.equal(ep.gpsWeek, 0);
  assert.equal(ep.towSeconds, 0);
  const back = convertGpsTime('2399, 345618, 18');
  assert.equal(back.isoUtc, '2026-01-01T00:00:00.000Z');
  assert.equal(convertGpsTime('2026-01-01T00:00:00Z', 18).gpsWeek, 2399);
});
test('rejects pre-1980 dates, invalid TOW, and oversized input', () => {
  assert.throws(() => convertGpsTime('1975-01-01'), /before GPS epoch/);
  assert.throws(() => convertGpsTime('2400, 604800'), /TOW must be/);
  assert.throws(() => convertGpsTime('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'seconds-to-hms', name: 'Seconds to HH:MM:SS converter', category: 'Time & Date', icon: 'clock',
    description: 'Convert raw seconds into HH:MM:SS, days + clock time, minutes, and decimal hours offline.',
    tags: 'seconds to hh:mm:ss duration clock days hours minutes convert',
    rank: 587, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  function secondsToHms(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().replace(/,/g, '');
    if (!/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)$/.test(s)) throw new Error('Enter a numeric duration in seconds (e.g., 93784).');
    const sec = norm0(Number(s));
    if (!Number.isFinite(sec) || Math.abs(sec) > 1e12) throw new Error('Seconds value out of range.');
    const neg = sec < 0, a = Math.abs(sec);
    const whole = Math.floor(a), frac = Number((a - whole).toFixed(3));
    const totalH = Math.floor(whole / 3600), m = Math.floor((whole % 3600) / 60), sc = whole % 60;
    const days = Math.floor(totalH / 24), remH = totalH % 24;
    const p = n => String(n).padStart(2, '0');
    const fracStr = frac > 0 ? frac.toFixed(3).slice(1).replace(/0+$/, '') : '';
    const sign = neg ? '-' : '';
    return {
      seconds: sec,
      hhmmss: \`\${sign}\${p(totalH)}:\${p(m)}:\${p(sc)}\${fracStr}\`,
      daysClock: \`\${sign}\${days}d \${p(remH)}:\${p(m)}:\${p(sc)}\${fracStr}\`,
      totalMinutes: norm0(Number((sec / 60).toFixed(4))),
      decimalHours: norm0(Number((sec / 3600).toFixed(6)))
    };
  }
  function run(input, mode = 'Summary') {
    const r = secondsToHms(input);
    if (mode === 'HH:MM:SS only') return r.hhmmss;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`HH:MM:SS     : \${r.hhmmss}\`, \`Days + clock : \${r.daysClock}\`, \`Total minutes: \${r.totalMinutes} min\`, \`Decimal hours: \${r.decimalHours} h\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, secondsToHms, run, panelConfig: {
    sample: '93784', modes: ['Summary', 'HH:MM:SS only', 'JSON'], code: true,
    placeholder: 'Total seconds (e.g., 3661, 93784, or 125.5)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { secondsToHms, MAX_INPUT_BYTES } = require('./core.js');
test('converts seconds accurately into HH:MM:SS and days+clock with +0 norm', () => {
  const r = secondsToHms('93784');
  assert.equal(r.hhmmss, '26:03:04');
  assert.equal(r.daysClock, '1d 02:03:04');
  assert.equal(secondsToHms('-0').hhmmss, '00:00:00');
  assert.equal(secondsToHms('65.5').hhmmss, '00:01:05.5');
});
test('rejects invalid input and oversized strings', () => {
  assert.throws(() => secondsToHms('abc'), /numeric duration/);
  assert.throws(() => secondsToHms('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'hms-to-seconds', name: 'HH:MM:SS to total seconds', category: 'Time & Date', icon: 'clock',
    description: 'Convert HH:MM:SS or Dd HH:MM:SS clock durations into exact total seconds, ms, minutes, and hours.',
    tags: 'hh:mm:ss to seconds duration time convert minutes milliseconds',
    rank: 588, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  function hmsToSeconds(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    const m = /^([+-])?(?:(\\d+)\\s*d\\s+)?(\\d+):([0-5]?\\d)(?::([0-5]?\\d(?:\\.\\d+)?))?$/i.exec(s);
    if (!m) throw new Error('Use HH:MM:SS, HH:MM, or "Dd HH:MM:SS" (e.g., 02:30:45 or 1d 02:03:04).');
    const sign = m[1] === '-' ? -1 : 1;
    const d = m[2] ? Number(m[2]) : 0, h = Number(m[3]), mn = Number(m[4]), sc = m[5] ? Number(m[5]) : 0;
    const total = norm0(sign * (d * 86400 + h * 3600 + mn * 60 + sc));
    return {
      totalSeconds: norm0(Number(total.toFixed(6))),
      totalMs: norm0(Math.round(total * 1000)),
      totalMinutes: norm0(Number((total / 60).toFixed(4))),
      decimalHours: norm0(Number((total / 3600).toFixed(6)))
    };
  }
  function run(input, mode = 'Summary') {
    const r = hmsToSeconds(input);
    if (mode === 'Seconds only') return String(r.totalSeconds);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`Total seconds: \${r.totalSeconds} s\`, \`Total ms     : \${r.totalMs} ms\`, \`Total minutes: \${r.totalMinutes} min\`, \`Decimal hours: \${r.decimalHours} h\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, hmsToSeconds, run, panelConfig: {
    sample: '1d 02:03:04', modes: ['Summary', 'Seconds only', 'JSON'], code: true,
    placeholder: 'e.g., 02:30:45, 26:03:04, or 1d 02:03:04…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { hmsToSeconds, MAX_INPUT_BYTES } = require('./core.js');
test('converts HH:MM:SS and Dd HH:MM:SS durations to exact total seconds', () => {
  assert.equal(hmsToSeconds('1d 02:03:04').totalSeconds, 93784);
  assert.equal(hmsToSeconds('00:01:05.5').totalSeconds, 65.5);
  assert.equal(Object.is(hmsToSeconds('-00:00:00').totalSeconds, 0), true);
});
test('rejects invalid minutes/seconds and oversized input', () => {
  assert.throws(() => hmsToSeconds('01:60:00'), /Use HH:MM:SS/);
  assert.throws(() => hmsToSeconds('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push(makeTimeUnitConv({
  id: 'minutes-to-hours', name: 'Minutes to hours converter', rank: 589,
  fromUnit: 'minutes', toUnit: 'hours', factor: 60, note: '1 hour = 60 minutes (exact)',
  sample: '150', tags: 'minutes to hours time duration convert 60 min hr', testIn: '150', testOut: 2.5
}));

TOOLS.push(makeTimeUnitConv({
  id: 'hours-to-days', name: 'Hours to days converter', rank: 590,
  fromUnit: 'hours', toUnit: 'days', factor: 24, note: '1 day = 24 hours (exact)',
  sample: '72', tags: 'hours to days time duration convert 24 hr day', testIn: '72', testOut: 3
}));

TOOLS.push(makeTimeUnitConv({
  id: 'days-to-weeks', name: 'Days to weeks converter', rank: 591,
  fromUnit: 'days', toUnit: 'weeks', factor: 7, note: '1 week = 7 days (exact)',
  sample: '42', tags: 'days to weeks time duration convert 7 day week', testIn: '42', testOut: 6
}));

TOOLS.push(makeTimeUnitConv({
  id: 'weeks-to-months', name: 'Weeks to months converter', rank: 592,
  fromUnit: 'weeks', toUnit: 'months', factor: 4.348125, note: '1 avg Gregorian month = 365.2425 / 12 days = 4.348125 weeks',
  sample: '12', tags: 'weeks to months time duration gregorian average convert', testIn: '8.69625', testOut: 2
}));

TOOLS.push(makeTimeUnitConv({
  id: 'months-to-years', name: 'Months to years converter', rank: 593,
  fromUnit: 'months', toUnit: 'years', factor: 12, note: '1 year = 12 months (exact)',
  sample: '30', tags: 'months to years time duration convert 12 month year', testIn: '30', testOut: 2.5
}));

TOOLS.push({
  meta: {
    id: 'pomodoro-schedule', name: 'Pomodoro work schedule planner', category: 'Time & Date', icon: 'clock',
    description: 'Plan timestamped Pomodoro focus blocks, short breaks, and long breaks with exact finish time.',
    tags: 'pomodoro timer schedule focus break productivity timebox planner',
    rank: 594, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const fmtHm = m => \`\${String(Math.floor(m / 60) % 24).padStart(2,'0')}:\${String(m % 60).padStart(2,'0')}\`;
  function buildPomodoro(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim() ? input.trim().split(/[,\\s]+/).filter(Boolean) : ['09:00','4','25','5','15'];
    const tm = /^(\\d{1,2}):(\\d{2})$/.exec(parts[0] || '');
    if (!tm || +tm[1] > 23 || +tm[2] > 59) throw new Error('First value must be start time HH:MM (00:00–23:59).');
    const startMin = +tm[1] * 60 + +tm[2];
    const sessions = parts[1] !== undefined ? Number(parts[1]) : 4;
    const focus = parts[2] !== undefined ? Number(parts[2]) : 25;
    const shortB = parts[3] !== undefined ? Number(parts[3]) : 5;
    const longB = parts[4] !== undefined ? Number(parts[4]) : 15;
    if (!Number.isInteger(sessions) || sessions < 1 || sessions > 16) throw new Error('Sessions must be 1–16.');
    if (!Number.isInteger(focus) || focus < 5 || focus > 120) throw new Error('Focus length must be 5–120 minutes.');
    if (!Number.isInteger(shortB) || shortB < 1 || shortB > 60 || !Number.isInteger(longB) || longB < 1 || longB > 90) throw new Error('Break durations out of range.');
    let cur = startMin, totalFocus = 0, totalBreak = 0;
    const blocks = [];
    for (let i = 1; i <= sessions; i++) {
      blocks.push({ label: \`Focus #\${i}\`, start: fmtHm(cur), end: fmtHm(cur + focus), minutes: focus });
      cur += focus; totalFocus += focus;
      if (i < sessions) {
        const isLong = i % 4 === 0;
        const brk = isLong ? longB : shortB;
        blocks.push({ label: isLong ? 'Long break' : 'Short break', start: fmtHm(cur), end: fmtHm(cur + brk), minutes: brk });
        cur += brk; totalBreak += brk;
      }
    }
    return { start: fmtHm(startMin), end: fmtHm(cur), sessions, totalFocusMinutes: totalFocus, totalBreakMinutes: totalBreak, totalMinutes: totalFocus + totalBreak, blocks };
  }
  function run(input, mode = 'Schedule') {
    const r = buildPomodoro(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      ...r.blocks.map(b => \`\${b.start}–\${b.end}  \${b.label.padEnd(12)} (\${b.minutes}m)\`),
      '',
      \`Summary: \${r.start} → \${r.end} · \${r.totalFocusMinutes}m focus + \${r.totalBreakMinutes}m breaks (\${r.totalMinutes}m total)\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, buildPomodoro, run, panelConfig: {
    sample: '09:00, 4, 25, 5, 15', modes: ['Schedule', 'JSON'], code: true,
    placeholder: 'startHH:MM, sessions (1-16), focusMin, shortBreak, longBreak…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPomodoro, MAX_INPUT_BYTES } = require('./core.js');
test('builds exact timestamped Pomodoro schedule with short and long breaks', () => {
  const r = buildPomodoro('09:00, 4, 25, 5, 15');
  assert.equal(r.totalFocusMinutes, 100);
  assert.equal(r.totalBreakMinutes, 15);
  assert.equal(r.end, '10:55');
  const r5 = buildPomodoro('09:00, 5, 25, 5, 15');
  assert.equal(r5.blocks.some(b => b.label === 'Long break'), true);
});
test('rejects invalid times, session counts, and oversized input', () => {
  assert.throws(() => buildPomodoro('25:00, 4'), /start time HH:MM/);
  assert.throws(() => buildPomodoro('09:00, 20'), /1–16/);
  assert.throws(() => buildPomodoro('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'meeting-overlap-utc', name: 'UTC timezone meeting overlap finder', category: 'Time & Date', icon: 'clock',
    description: 'Find overlapping working hours across 2–6 UTC timezone offsets (e.g., UTC-5, UTC+0, UTC+5:30).',
    tags: 'meeting overlap timezone utc offset remote team working hours scheduler',
    rank: 595, maxInputBytes: 512
  },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const fmtHm = m => { const x = ((m % 1440) + 1440) % 1440; return \`\${String(Math.floor(x / 60)).padStart(2,'0')}:\${String(x % 60).padStart(2,'0')}\`; };
  function parseOffsetMin(tok) {
    const m = /^(?:UTC|GMT)?([+-])(\\d{1,2})(?::?(\\d{2}))?$/i.exec(tok.trim());
    if (!m) throw new Error(\`Invalid UTC offset "\${tok}". Use e.g. UTC-5, UTC+0, UTC+5:30.\`);
    const h = Number(m[2]), mn = m[3] ? Number(m[3]) : 0;
    if (h > 14 || mn > 59 || (h === 14 && mn > 0)) throw new Error(\`UTC offset "\${tok}" out of range (-12:00 to +14:00).\`);
    const total = (m[1] === '-' ? -1 : 1) * (h * 60 + mn);
    if (total < -720) throw new Error(\`UTC offset "\${tok}" below UTC-12:00.\`);
    return { label: \`UTC\${m[1]}\${String(h).padStart(2,'0')}:\${String(mn).padStart(2,'0')}\`, offsetMin: total };
  }
  function findOverlap(input, workStart = 540, workEnd = 1020) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const tokens = input.trim().split(/[,;\\r\\n]+/).map(s => s.trim()).filter(Boolean);
    if (tokens.length < 2 || tokens.length > 6) throw new Error('Provide 2 to 6 UTC offsets (e.g., UTC-5, UTC+0, UTC+5:30).');
    const zones = tokens.map(parseOffsetMin);
    // Check each 15-minute slot in a 24h UTC day (0..95)
    const slots = [];
    for (let u = 0; u < 1440; u += 15) {
      const ok = zones.every(z => {
        const local = ((u + z.offsetMin) % 1440 + 1440) % 1440;
        return local >= workStart && local < workEnd;
      });
      slots.push(ok);
    }
    const windows = [];
    let i = 0;
    while (i < slots.length) {
      if (!slots[i]) { i++; continue; }
      const start = i * 15;
      while (i < slots.length && slots[i]) i++;
      const end = i * 15;
      windows.push({
        utcWindow: \`\${fmtHm(start)}–\${fmtHm(end)} UTC\`,
        durationMinutes: end - start,
        localWindows: zones.map(z => ({ zone: z.label, window: \`\${fmtHm(start + z.offsetMin)}–\${fmtHm(end + z.offsetMin)}\` }))
      });
    }
    const totalOverlapMinutes = windows.reduce((a, w) => a + w.durationMinutes, 0);
    return { workHoursLocal: \`\${fmtHm(workStart)}–\${fmtHm(workEnd)}\`, zones: zones.map(z => z.label), totalOverlapMinutes, windows };
  }
  function run(input, mode = '09:00–17:00 local') {
    const r = mode === '08:00–18:00 extended' ? findOverlap(input, 480, 1080) : findOverlap(input, 540, 1020);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (!r.windows.length) return \`No overlapping \${r.workHoursLocal} working hours across: \${r.zones.join(', ')}.\`;
    const out = [\`Working window: \${r.workHoursLocal} local · Total overlap: \${(r.totalOverlapMinutes / 60).toFixed(2)}h\`, ''];
    for (const w of r.windows) {
      out.push(\`UTC overlap: \${w.utcWindow} (\${w.durationMinutes} min)\`);
      w.localWindows.forEach(l => out.push(\`  \${l.zone}: \${l.window}\`));
    }
    return out.join('\\n');
  }
  return { MAX_INPUT_BYTES, findOverlap, run, panelConfig: {
    sample: 'UTC-5, UTC+0, UTC+1', modes: ['09:00–17:00 local', '08:00–18:00 extended', 'JSON'], code: true,
    placeholder: '2–6 UTC offsets (e.g., UTC-8, UTC-5, UTC+0, UTC+5:30)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { findOverlap, MAX_INPUT_BYTES } = require('./core.js');
test('finds exact overlapping working hours across multiple UTC offsets including half-hour zones', () => {
  const r = findOverlap('UTC-5, UTC+0, UTC+1');
  assert.equal(r.totalOverlapMinutes, 120);
  assert.equal(r.windows[0].utcWindow, '14:00–16:00 UTC');
  const ist = findOverlap('UTC+0, UTC+5:30');
  assert.equal(ist.totalOverlapMinutes, 150);
  assert.equal(ist.windows[0].utcWindow, '09:00–11:30 UTC');
  assert.equal(findOverlap('UTC-6, UTC+6').totalOverlapMinutes, 0);
});
test('rejects invalid offsets and oversized input', () => {
  assert.throws(() => findOverlap('UTC+0'), /2 to 6 UTC offsets/);
  assert.throws(() => findOverlap('UTC+15, UTC+0'), /out of range/);
  assert.throws(() => findOverlap('UTC+0,'.repeat(100)), /512 byte limit/);
});`
});


// ===================== IMAGES TOOLS (Ranks 596-600) =====================

TOOLS.push({
  meta: {
    id: 'svg-viewbox-calc', name: 'SVG viewBox & padding calculator', category: 'Images', icon: 'image',
    description: 'Compute padded, scaled, or centered SVG viewBox attributes and reduced aspect ratios offline.',
    tags: 'svg viewbox padding scale aspect ratio coordinates vector calculator',
    rank: 596, maxInputBytes: 512
  },
  core: `  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  const fmt = n => String(norm0(Number(n.toFixed(4))));
  function gcd(a, b) { a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b)); while (b) { const t = a % b; a = b; b = t; } return a || 1; }
  function calcViewBox(input, mode = 'Pad viewBox') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const cleaned = input.trim().replace(/^viewBox\\s*=\\s*["']?|["']$/gi, '');
    const nums = cleaned.split(/[\\s,]+/).filter(Boolean).map(Number);
    if (nums.length < 4 || nums.length > 5 || nums.some(n => !Number.isFinite(n))) {
      throw new Error('Enter "minX minY width height[, paddingOrScale]" (e.g., 0 0 24 24, 4).');
    }
    const [x, y, w, h] = nums;
    const extra = nums.length === 5 ? nums[4] : (mode === 'Scale zoom' ? 1 : 0);
    if (w <= 0 || h <= 0) throw new Error('viewBox width and height must be strictly positive.');
    let nx = x, ny = y, nw = w, nh = h;
    if (mode === 'Scale zoom') {
      if (extra <= 0 || extra > 1000) throw new Error('Scale factor must be in (0, 1000].');
      nw = w / extra; nh = h / extra;
      nx = x + (w - nw) / 2; ny = y + (h - nh) / 2;
    } else if (mode === 'Square crop (contain)') {
      const side = Math.max(w, h) + extra * 2;
      if (side <= 0) throw new Error('Resulting square size must be positive.');
      nx = x + (w - side) / 2; ny = y + (h - side) / 2; nw = side; nh = side;
    } else {
      nw = w + extra * 2; nh = h + extra * 2;
      if (nw <= 0 || nh <= 0) throw new Error('Negative padding cannot make width/height <= 0.');
      nx = x - extra; ny = y - extra;
    }
    const g = gcd(nw * 100, nh * 100);
    const viewBox = \`\${fmt(nx)} \${fmt(ny)} \${fmt(nw)} \${fmt(nh)}\`;
    return {
      viewBox,
      attribute: \`viewBox="\${viewBox}"\`,
      center: { x: norm0(Number((nx + nw / 2).toFixed(4))), y: norm0(Number((ny + nh / 2).toFixed(4))) },
      aspectRatio: \`\${Math.round((nw * 100) / g)}:\${Math.round((nh * 100) / g)}\`,
      aspectDecimal: Number((nw / nh).toFixed(6))
    };
  }
  function run(input, mode = 'Pad viewBox') {
    const r = calcViewBox(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [\`Attribute   : \${r.attribute}\`, \`Center (x,y): (\${r.center.x}, \${r.center.y})\`, \`Aspect ratio: \${r.aspectRatio} (\${r.aspectDecimal})\`].join('\\n');
  }
  return { MAX_INPUT_BYTES, calcViewBox, run, panelConfig: {
    sample: '0 0 24 24, 2', modes: ['Pad viewBox', 'Scale zoom', 'Square crop (contain)', 'JSON'], code: true,
    placeholder: 'minX minY width height[, padding or zoom] (e.g., 0 0 24 24, 2)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { calcViewBox, MAX_INPUT_BYTES } = require('./core.js');
test('computes padded, zoomed, and square-contained SVG viewBox attributes accurately', () => {
  assert.equal(calcViewBox('0 0 24 24, 2', 'Pad viewBox').viewBox, '-2 -2 28 28');
  assert.equal(calcViewBox('0 0 100 100, 2', 'Scale zoom').viewBox, '25 25 50 50');
  assert.equal(calcViewBox('0 0 160 90, 0', 'Square crop (contain)').viewBox, '0 -35 160 160');
});
test('rejects non-positive dimensions and oversized input', () => {
  assert.throws(() => calcViewBox('0 0 0 24'), /strictly positive/);
  assert.throws(() => calcViewBox('0 '.repeat(MAX_INPUT_BYTES)), /512 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'svg-path-bbox', name: 'SVG path bounding box calculator', category: 'Images', icon: 'image',
    description: 'Calculate exact SVG path d="..." bounding boxes (M/L/H/V/C/Q/S/T/A/Z) with Bezier extrema offline.',
    tags: 'svg path d bbox bounding box bezier viewbox vector geometry',
    rank: 597, maxInputBytes: 65536
  },
  core: `  const MAX_INPUT_BYTES = 65536;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  const r4 = n => norm0(Number(n.toFixed(4)));
  function cubicExtrema(p0, p1, p2, p3, add) {
    add(p0); add(p3);
    const a = -p0 + 3*p1 - 3*p2 + p3, b = 3*p0 - 6*p1 + 3*p2, c = -3*p0 + 3*p1, d = p0;
    const evalT = t => { if (t > 0 && t < 1) add(((a*t + b)*t + c)*t + d); };
    if (Math.abs(3*a) < 1e-12) { if (Math.abs(2*b) > 1e-12) evalT(-c / (2*b)); return; }
    const disc = 4*b*b - 12*a*c;
    if (disc >= 0) { const sq = Math.sqrt(disc); evalT((-2*b + sq) / (6*a)); evalT((-2*b - sq) / (6*a)); }
  }
  function quadExtrema(p0, p1, p2, add) {
    add(p0); add(p2);
    const denom = p0 - 2*p1 + p2;
    if (Math.abs(denom) > 1e-12) { const t = (p0 - p1) / denom; if (t > 0 && t < 1) add((1-t)*(1-t)*p0 + 2*(1-t)*t*p1 + t*t*p2); }
  }
  function calcPathBbox(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 65,536 byte limit.');
    const src = input.trim().replace(/^d\\s*=\\s*["']?|["']$/gi, '');
    if (!src) throw new Error('Paste an SVG path data string (e.g., M10 20 L50 80 Q90 20 120 60 Z).');
    const tokens = src.match(/[a-zA-Z]|[-+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[-+]?\\d+)?/gi);
    if (!tokens || !/^[Mm]$/.test(tokens[0])) throw new Error('SVG path must start with a MoveTo command (M or m).');
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const addX = v => { if (v < minX) minX = v; if (v > maxX) maxX = v; };
    const addY = v => { if (v < minY) minY = v; if (v > maxY) maxY = v; };
    const addPt = (x, y) => { addX(x); addY(y); };
    let cx = 0, cy = 0, sx = 0, sy = 0, lcx = 0, lcy = 0, prevCmd = '', cmd = '', i = 0;
    const num = () => { if (i >= tokens.length || /^[a-zA-Z]$/.test(tokens[i])) throw new Error(\`Missing numeric coordinate for "\${cmd}".\`); return Number(tokens[i++]); };
    while (i < tokens.length) {
      if (/^[a-zA-Z]$/.test(tokens[i])) cmd = tokens[i++];
      else if (!cmd) throw new Error('Unexpected number without path command.');
      const rel = cmd === cmd.toLowerCase(), u = cmd.toUpperCase();
      if (u === 'M') {
        const x = num() + (rel ? cx : 0), y = num() + (rel ? cy : 0);
        cx = sx = x; cy = sy = y; addPt(cx, cy);
        cmd = rel ? 'l' : 'L';
      } else if (u === 'L') {
        cx = num() + (rel ? cx : 0); cy = num() + (rel ? cy : 0); addPt(cx, cy);
      } else if (u === 'H') {
        cx = num() + (rel ? cx : 0); addPt(cx, cy);
      } else if (u === 'V') {
        cy = num() + (rel ? cy : 0); addPt(cx, cy);
      } else if (u === 'C') {
        const x1 = num()+(rel?cx:0), y1 = num()+(rel?cy:0), x2 = num()+(rel?cx:0), y2 = num()+(rel?cy:0), x = num()+(rel?cx:0), y = num()+(rel?cy:0);
        cubicExtrema(cx, x1, x2, x, addX); cubicExtrema(cy, y1, y2, y, addY);
        lcx = x2; lcy = y2; cx = x; cy = y;
      } else if (u === 'S') {
        const x1 = /[CcSs]/.test(prevCmd) ? 2*cx - lcx : cx, y1 = /[CcSs]/.test(prevCmd) ? 2*cy - lcy : cy;
        const x2 = num()+(rel?cx:0), y2 = num()+(rel?cy:0), x = num()+(rel?cx:0), y = num()+(rel?cy:0);
        cubicExtrema(cx, x1, x2, x, addX); cubicExtrema(cy, y1, y2, y, addY);
        lcx = x2; lcy = y2; cx = x; cy = y;
      } else if (u === 'Q') {
        const x1 = num()+(rel?cx:0), y1 = num()+(rel?cy:0), x = num()+(rel?cx:0), y = num()+(rel?cy:0);
        quadExtrema(cx, x1, x, addX); quadExtrema(cy, y1, y, addY);
        lcx = x1; lcy = y1; cx = x; cy = y;
      } else if (u === 'T') {
        const x1 = /[QqTt]/.test(prevCmd) ? 2*cx - lcx : cx, y1 = /[QqTt]/.test(prevCmd) ? 2*cy - lcy : cy;
        const x = num()+(rel?cx:0), y = num()+(rel?cy:0);
        quadExtrema(cx, x1, x, addX); quadExtrema(cy, y1, y, addY);
        lcx = x1; lcy = y1; cx = x; cy = y;
      } else if (u === 'A') {
        const rx = Math.abs(num()), ry = Math.abs(num()); num(); num(); num();
        const x = num() + (rel ? cx : 0), y = num() + (rel ? cy : 0);
        addPt(cx, cy); addPt(x, y);
        if (rx > 0 && ry > 0) { addPt((cx+x)/2 - rx, (cy+y)/2 - ry); addPt((cx+x)/2 + rx, (cy+y)/2 + ry); }
        cx = x; cy = y;
      } else if (u === 'Z') {
        cx = sx; cy = sy; addPt(cx, cy); cmd = '';
      } else {
        throw new Error(\`Unsupported SVG path command "\${cmd}".\`);
      }
      prevCmd = u;
    }
    const width = maxX - minX, height = maxY - minY;
    const vb = \`\${r4(minX)} \${r4(minY)} \${r4(width)} \${r4(height)}\`;
    return { minX: r4(minX), minY: r4(minY), maxX: r4(maxX), maxY: r4(maxY), width: r4(width), height: r4(height), viewBox: vb };
  }
  function run(input, mode = 'Summary') {
    const r = calcPathBbox(input);
    if (mode === 'viewBox only') return \`viewBox="\${r.viewBox}"\`;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`X range : \${r.minX} to \${r.maxX} (width: \${r.width})\`,
      \`Y range : \${r.minY} to \${r.maxY} (height: \${r.height})\`,
      \`viewBox : viewBox="\${r.viewBox}"\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, calcPathBbox, run, panelConfig: {
    sample: 'M 10 50 Q 60 0 110 50 L 110 90 H 10 Z', modes: ['Summary', 'viewBox only', 'JSON'], code: true,
    placeholder: 'Paste SVG path d attribute (M, L, H, V, C, Q, S, T, A, Z)…', limitText: 'Up to 65,536 bytes · exact Bezier extrema', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { calcPathBbox, MAX_INPUT_BYTES } = require('./core.js');
test('computes tight bounding boxes with exact quadratic and cubic Bezier extrema', () => {
  const q = calcPathBbox('M 10 50 Q 60 0 110 50');
  assert.equal(q.minX, 10);
  assert.equal(q.maxX, 110);
  assert.equal(q.minY, 25); // Exact quadratic apex at t=0.5: 0.25*50 + 0.5*0 + 0.25*50 = 25
  assert.equal(q.maxY, 50);
  const rel = calcPathBbox('m 5 5 l 20 0 v 10 h -20 z');
  assert.equal(rel.viewBox, '5 5 20 10');
});
test('rejects invalid commands and oversized input', () => {
  assert.throws(() => calcPathBbox('L 10 20'), /MoveTo command/);
  assert.throws(() => calcPathBbox('M 0 0 ' + 'l 1 1 '.repeat(12000)), /65,536 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'favicon-tags-gen', name: 'Modern HTML favicon tags generator', category: 'Images', icon: 'image',
    description: 'Generate minimal modern HTML <head> favicon, Apple Touch Icon, and manifest tags offline.',
    tags: 'favicon html head svg ico apple-touch-icon manifest icons tags',
    rank: 598, maxInputBytes: 1024
  },
  core: `  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  const esc = s => s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  function buildFaviconTags(input, mode = 'Modern Minimal (2026)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    const m = Object.create(null);
    for (const ln of input.trim().split(/\\r?\\n/)) {
      const idx = ln.indexOf('=');
      if (idx === -1) continue;
      m[ln.slice(0, idx).trim().toLowerCase()] = ln.slice(idx + 1).trim();
    }
    const base = (m.basepath || '/').replace(/\\/+$/, '') + '/';
    if (!/^\\/[A-Za-z0-9._/-]*$/.test(base)) throw new Error('basePath must be a clean root-relative path (e.g., / or /assets/icons/).');
    const color = m.themecolor || '#111827';
    if (!/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(color)) throw new Error('themeColor must be a #RGB or #RRGGBB hex color.');
    const p = esc(base), c = esc(color);
    const lines = [
      \`<link rel="icon" href="\${p}favicon.ico" sizes="32x32">\`,
      \`<link rel="icon" href="\${p}icon.svg" type="image/svg+xml">\`,
      \`<link rel="apple-touch-icon" href="\${p}apple-touch-icon.png">\`,
      \`<link rel="manifest" href="\${p}manifest.webmanifest">\`,
      \`<meta name="theme-color" content="\${c}">\`
    ];
    if (mode === 'With PNG Fallbacks') {
      lines.splice(2, 0,
        \`<link rel="icon" type="image/png" sizes="192x192" href="\${p}icon-192.png">\`,
        \`<link rel="icon" type="image/png" sizes="512x512" href="\${p}icon-512.png">\`
      );
    }
    return lines.join('\\n');
  }
  return { MAX_INPUT_BYTES, buildFaviconTags, panelConfig: {
    sample: 'basePath=/assets/icons/\\nthemeColor=#0f172a', modes: ['Modern Minimal (2026)', 'With PNG Fallbacks'], code: true,
    placeholder: 'basePath=/assets/\\nthemeColor=#0f172a…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildFaviconTags
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildFaviconTags, MAX_INPUT_BYTES } = require('./core.js');
test('builds clean modern favicon link tags and validates paths & hex colors', () => {
  const html = buildFaviconTags('basePath=/icons\\nthemeColor=#1e293b');
  assert.match(html, /href="\\/icons\\/icon\\.svg" type="image\\/svg\\+xml"/);
  assert.match(html, /content="#1e293b"/);
  assert.match(buildFaviconTags('', 'With PNG Fallbacks'), /sizes="512x512"/);
});
test('rejects unsafe paths, bad hex colors, and oversized input', () => {
  assert.throws(() => buildFaviconTags('basePath=javascript:alert(1)'), /root-relative path/);
  assert.throws(() => buildFaviconTags('themeColor=red'), /hex color/);
  assert.throws(() => buildFaviconTags('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'responsive-srcset-gen', name: 'Responsive <img srcset> & <picture> builder', category: 'Images', icon: 'image',
    description: 'Generate CLS-free responsive <img> srcset/sizes and AVIF/WebP <picture> markup offline.',
    tags: 'srcset responsive image picture avif webp sizes cls html markup',
    rank: 599, maxInputBytes: 2048
  },
  core: `  const MAX_INPUT_BYTES = 2048;
  const enc = new TextEncoder();
  const esc = s => s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  function buildSrcset(input, mode = '<img> srcset') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const m = Object.create(null);
    for (const ln of input.trim().split(/\\r?\\n/)) {
      const idx = ln.indexOf('=');
      if (idx === -1) continue;
      m[ln.slice(0, idx).trim().toLowerCase()] = ln.slice(idx + 1).trim();
    }
    const base = m.base || '/img/hero';
    if (!/^(?:https:\\/\\/|\\/)[A-Za-z0-9._/-]+$/.test(base)) throw new Error('base must be a clean https:// or root-relative path without extension.');
    const ext = (m.ext || 'jpg').replace(/^\\./, '').toLowerCase();
    if (!/^[a-z0-9]{2,5}$/.test(ext)) throw new Error('ext must be a valid image extension (jpg, png, webp, avif).');
    const widths = (m.widths || '400, 800, 1200, 1600').split(/[,\\s]+/).filter(Boolean).map(Number);
    if (!widths.length || widths.length > 12 || widths.some(w => !Number.isInteger(w) || w < 16 || w > 16384)) {
      throw new Error('widths must be 1–12 integers between 16 and 16,384 px.');
    }
    widths.sort((a, b) => a - b);
    const ratio = m.ratio || '16:9';
    const rm = /^(\\d+(?:\\.\\d+)?):(\\d+(?:\\.\\d+)?)$/.exec(ratio);
    if (!rm || +rm[1] <= 0 || +rm[2] <= 0) throw new Error('ratio must look like 16:9 or 4:3.');
    const maxW = widths[widths.length - 1];
    const maxH = Math.round(maxW * (+rm[2] / +rm[1]));
    const alt = esc(m.alt || 'Descriptive alt text');
    const sizes = esc(m.sizes || '(max-width: 768px) 100vw, 768px');
    const mkSet = e => widths.map(w => \`\${esc(base)}-\${w}w.\${e} \${w}w\`).join(', ');
    const imgTag = \`<img src="\${esc(base)}-\${maxW}w.\${ext}" srcset="\${mkSet(ext)}" sizes="\${sizes}" width="\${maxW}" height="\${maxH}" alt="\${alt}" loading="lazy" decoding="async">\`;
    if (mode === '<picture> AVIF + WebP') {
      return [
        '<picture>',
        \`  <source type="image/avif" srcset="\${mkSet('avif')}" sizes="\${sizes}">\`,
        \`  <source type="image/webp" srcset="\${mkSet('webp')}" sizes="\${sizes}">\`,
        \`  \${imgTag}\`,
        '</picture>'
      ].join('\\n');
    }
    return imgTag;
  }
  return { MAX_INPUT_BYTES, buildSrcset, panelConfig: {
    sample: 'base=/img/hero\\next=jpg\\nwidths=480, 960, 1440\\nratio=16:9\\nalt=Offline microtools workspace',
    modes: ['<img> srcset', '<picture> AVIF + WebP'], code: true,
    placeholder: 'base=/img/photo\\nwidths=400, 800, 1200\\nratio=16:9\\nalt=…', limitText: 'Up to 2,048 bytes · CLS-safe width/height', maxInputBytes: MAX_INPUT_BYTES, run: buildSrcset
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSrcset, MAX_INPUT_BYTES } = require('./core.js');
test('generates CLS-safe width/height srcset and AVIF/WebP picture tags with escaped alt', () => {
  const img = buildSrcset('base=/img/card\\nwidths=400, 800\\nratio=16:9\\nalt=A "quoted" <pic>');
  assert.match(img, /width="800" height="450"/);
  assert.match(img, /alt="A &quot;quoted&quot; &lt;pic&gt;"/);
  const pic = buildSrcset('base=/img/card\\nwidths=400, 800', '<picture> AVIF + WebP');
  assert.match(pic, /type="image\\/avif"/);
  assert.match(pic, /type="image\\/webp"/);
});
test('rejects invalid paths, out-of-range widths, and oversized input', () => {
  assert.throws(() => buildSrcset('base=javascript:x'), /clean https:\\/\\/ or root-relative/);
  assert.throws(() => buildSrcset('widths=99999'), /16 and 16,384/);
  assert.throws(() => buildSrcset('alt=' + 'a'.repeat(MAX_INPUT_BYTES)), /2,048 byte limit/);
});`
});

TOOLS.push({
  meta: {
    id: 'image-filesize-est', name: 'Image resolution & file size estimator', category: 'Images', icon: 'image',
    description: 'Estimate uncompressed RGBA RAM, megapixels, and typical PNG, JPEG, WebP, and AVIF file sizes offline.',
    tags: 'image file size estimator resolution megapixel png jpeg webp avif ram bytes',
    rank: 600, maxInputBytes: 256
  },
  core: `  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function fmtBytes(b) {
    if (b < 1024) return \`\${b} B\`;
    if (b < 1048576) return \`\${(b / 1024).toFixed(1)} KiB\`;
    if (b < 1073741824) return \`\${(b / 1048576).toFixed(2)} MiB\`;
    return \`\${(b / 1073741824).toFixed(2)} GiB\`;
  }
  function gcd(a, b) { while (b) { const t = a % b; a = b; b = t; } return a || 1; }
  function estimateImageSize(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\\d{1,6})\\s*[x×,\\s]\\s*(\\d{1,6})(?:\\s*[,\\s]\\s*(8|16)\\s*(?:bit|bpc)?)?$/i.exec(input.trim());
    if (!m) throw new Error('Enter "width x height[, 8|16]" (e.g., 1920x1080 or 3840x2160, 16).');
    const width = Number(m[1]), height = Number(m[2]), bpc = m[3] ? Number(m[3]) : 8;
    if (width < 1 || height < 1 || width > 100000 || height > 100000) throw new Error('Dimensions must be between 1 and 100,000 px.');
    const pixels = width * height;
    const rawRgb = pixels * 3 * (bpc / 8);
    const rawRgba = pixels * 4 * (bpc / 8);
    const g = gcd(width, height);
    // Empirical photographic bpp ranges: PNG ~6.0 bpp, JPEG q85 ~1.2 bpp, WebP q80 ~0.85 bpp, AVIF q65 ~0.45 bpp
    const est = {
      pngPhoto: Math.round((pixels * 6.0) / 8),
      pngUiFlat: Math.round((pixels * 1.2) / 8),
      jpegQ85: Math.round((pixels * 1.2) / 8),
      webpQ80: Math.round((pixels * 0.85) / 8),
      avifQ65: Math.round((pixels * 0.45) / 8)
    };
    return {
      width, height, bitsPerChannel: bpc, pixels,
      megapixels: Number((pixels / 1e6).toFixed(3)),
      aspectRatio: \`\${width / g}:\${height / g}\`,
      rawRgbBytes: rawRgb,
      rawRgbaBytes: rawRgba,
      estimates: est
    };
  }
  function run(input, mode = 'Estimate') {
    const r = estimateImageSize(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      \`Dimensions   : \${r.width} × \${r.height} px (\${r.megapixels} MP · aspect \${r.aspectRatio} · \${r.bitsPerChannel}-bit/ch)\`,
      \`Raw RGB RAM  : \${fmtBytes(r.rawRgbBytes)} (\${r.rawRgbBytes.toLocaleString()} B)\`,
      \`Raw RGBA RAM : \${fmtBytes(r.rawRgbaBytes)} (\${r.rawRgbaBytes.toLocaleString()} B)\`,
      '',
      'Typical encoded file size estimates (photographic content):',
      \`  PNG (photo) : ~\${fmtBytes(r.estimates.pngPhoto)}  (flat UI: ~\${fmtBytes(r.estimates.pngUiFlat)})\`,
      \`  JPEG (q85)  : ~\${fmtBytes(r.estimates.jpegQ85)}\`,
      \`  WebP (q80)  : ~\${fmtBytes(r.estimates.webpQ80)}\`,
      \`  AVIF (q65)  : ~\${fmtBytes(r.estimates.avifQ65)}\`
    ].join('\\n');
  }
  return { MAX_INPUT_BYTES, estimateImageSize, run, panelConfig: {
    sample: '1920x1080', modes: ['Estimate', 'JSON'], code: true,
    placeholder: 'e.g., 1920x1080, 3840x2160, or 4000x3000, 16…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };`,
  test: `const test = require('node:test');
const assert = require('node:assert/strict');
const { estimateImageSize, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact uncompressed RGB/RGBA bitmap sizes, megapixels, and compressed estimates', () => {
  const hd = estimateImageSize('1920x1080');
  assert.equal(hd.pixels, 2073600);
  assert.equal(hd.aspectRatio, '16:9');
  assert.equal(hd.rawRgbaBytes, 8294400);
  assert.ok(hd.estimates.avifQ65 < hd.estimates.webpQ80 && hd.estimates.webpQ80 < hd.estimates.jpegQ85);
  assert.equal(estimateImageSize('1000x1000, 16').rawRgbaBytes, 8000000);
});
test('rejects invalid dimensions and oversized input', () => {
  assert.throws(() => estimateImageSize('0x100'), /between 1 and/);
  assert.throws(() => estimateImageSize('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});`
});

// ===================== DETERMINISTIC EMITTER =====================

function writeLf(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content.replace(/\r\n/g, '\n'), 'utf8');
}

export function emitAll() {
  if (TOOLS.length !== 85) {
    throw new Error(`Expected exactly 85 tools in Wave 5 Stream D, found ${TOOLS.length}.`);
  }
  const seenIds = new Set();
  const seenRanks = new Set();
  const emitted = [];

  for (const spec of TOOLS) {
    const { id, category, rank } = spec.meta;
    if (seenIds.has(id)) throw new Error(`Duplicate tool id: ${id}`);
    if (seenRanks.has(rank)) throw new Error(`Duplicate rank: ${rank}`);
    if (rank < 516 || rank > 600) throw new Error(`Rank out of Stream D range 516-600: ${rank} (${id})`);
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
      tier: 2,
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
  console.log(`Emitted ${res.count} Wave 5 Stream D tools (Ranks 516-600). Peak core.js: ${res.peak.id} (${res.peak.coreBytes} B).`);
}

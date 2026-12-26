import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CAT_DIR = { Text: 'text', 'Data & Web': 'data' };

function writeLf(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, String(content).replace(/\r\n?/g, '\n'), 'utf8');
}

function buildCore(spec) {
  const maxB = spec.maxInputBytes;
  const maxBStr = maxB.toLocaleString('en-US');
  return `(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores[${JSON.stringify(spec.id)}] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = ${maxB};
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the ${maxBStr} byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

${spec.body.trim()}

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: ${JSON.stringify(spec.sample)},
      modes: ${JSON.stringify(spec.modes)},
      code: ${Boolean(spec.code)},
      placeholder: ${JSON.stringify(spec.placeholder)},
      limitText: 'Up to ${maxBStr} bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
`;
}

function buildTest(spec) {
  return `const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

${spec.tests.trim()}

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
`;
}

const TEXT_SPECS = [
  {
    rank: 161, id: 'character-count', name: 'Character counter', category: 'Text', icon: 'type',
    description: 'Count characters, UTF-8 bytes, code points, words, and lines locally.',
    tags: 'character count length utf8 bytes codepoints letters',
    maxInputBytes: 400000, code: true,
    sample: 'Hello, MMT! 🚀\nLine two.',
    modes: ['Detailed breakdown', 'Compact summary'],
    placeholder: 'Type or paste text to inspect character counts…',
    body: `
  function run(input, mode = 'Detailed breakdown') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n');
    const cp = Array.from(norm);
    const noSpace = cp.filter(c => !/\\s/.test(c)).length;
    const bytes = enc.encode(input).length;
    const words = norm.match(/\\S+/gu)?.length || 0;
    const lines = norm ? norm.split('\\n').length : 0;
    const ascii = cp.filter(c => c.codePointAt(0) < 128).length;
    const nonAscii = cp.length - ascii;
    if (mode === 'Compact summary') {
      return cp.length + ' chars · ' + noSpace + ' no-space · ' + bytes + ' UTF-8 bytes · ' + words + ' words · ' + lines + ' lines';
    }
    return [
      'Characters (code points): ' + cp.length.toLocaleString(),
      'UTF-16 code units:        ' + norm.length.toLocaleString(),
      'Without whitespace:       ' + noSpace.toLocaleString(),
      'UTF-8 bytes:              ' + bytes.toLocaleString(),
      'ASCII / Non-ASCII:        ' + ascii.toLocaleString() + ' / ' + nonAscii.toLocaleString(),
      'Words:                    ' + words.toLocaleString(),
      'Lines:                    ' + lines.toLocaleString()
    ].join('\\n');
  }`,
    tests: `
test('counts code points, UTF-16 units, UTF-8 bytes, and emoji accurately', () => {
  const out = run('Hi 🚀');
  assert.match(out, /Characters \\(code points\\): 4/);
  assert.match(out, /UTF-16 code units:\\s+5/);
  assert.match(out, /UTF-8 bytes:\\s+7/);
  assert.match(run('a b', 'Compact summary'), /3 chars · 2 no-space/);
});`
  },
  {
    rank: 162, id: 'sentence-counter', name: 'Sentence counter', category: 'Text', icon: 'type',
    description: 'Count sentences, paragraphs, average length, and longest sentence.',
    tags: 'sentence paragraph count writing prose statistics',
    maxInputBytes: 400000, code: true,
    sample: 'Short sentences work well. They make technical writing easy to scan!\n\nDo you check paragraph length too? Yes.',
    modes: ['Summary', 'List sentences'],
    placeholder: 'Paste prose or paragraphs here…',
    body: `
  function run(input, mode = 'Summary') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n').trim();
    if (!norm) return 'Sentences: 0\\nParagraphs: 0\\nWords: 0';
    const paras = norm.split(/\\n\\s*\\n+/).filter(p => p.trim());
    const sents = [];
    for (const p of paras) {
      for (const s of p.replace(/\\n+/g, ' ').split(/(?<=[.!?])\\s+/)) {
        const t = s.trim();
        if (t && /[\\p{L}\\p{N}]/u.test(t)) sents.push(t);
      }
    }
    if (mode === 'List sentences') {
      return sents.map((s, i) => (i + 1) + '. ' + s).join('\\n') || 'No sentences found.';
    }
    const counts = sents.map(s => (s.match(/\\S+/gu) || []).length);
    const totalW = counts.reduce((a, b) => a + b, 0);
    const avg = counts.length ? (totalW / counts.length).toFixed(1) : '0';
    return [
      'Sentences:            ' + sents.length,
      'Paragraphs:           ' + paras.length,
      'Words:                ' + totalW,
      'Avg words/sentence:   ' + avg,
      'Shortest / Longest:   ' + (counts.length ? Math.min(...counts) + ' / ' + Math.max(...counts) + ' words' : '0 / 0')
    ].join('\\n');
  }`,
    tests: `
test('counts sentences, paragraphs, and lists sentences cleanly', () => {
  const out = run('One two. Three!\\n\\nFour five six?');
  assert.match(out, /Sentences:\\s+3/);
  assert.match(out, /Paragraphs:\\s+2/);
  assert.equal(run('Hi. Bye!', 'List sentences'), '1. Hi.\\n2. Bye!');
});`
  },
  {
    rank: 163, id: 'reading-time', name: 'Reading & speaking time', category: 'Text', icon: 'type',
    description: 'Estimate reading and speaking duration across slow, average, and fast speeds.',
    tags: 'reading time speaking duration wpm speech script',
    maxInputBytes: 400000, code: true,
    sample: 'Good documentation respects the reader. Clear structure, synthetic examples, and short paragraphs help anyone verify a workflow quickly without guesswork.',
    modes: ['All speeds', 'Speaking script'],
    placeholder: 'Paste an article, blog draft, or speech script…',
    body: `
  function fmtSec(sec) {
    const s = Math.max(0, Math.round(sec));
    const m = Math.floor(s / 60), r = s % 60;
    return m ? (m + ' min ' + r + ' sec') : (r + ' sec');
  }
  function run(input, mode = 'All speeds') {
    assertInput(input);
    const words = input.match(/\\S+/gu)?.length || 0;
    if (!words) return 'Words: 0\\nReading time: 0 sec';
    if (mode === 'Speaking script') {
      return [
        'Words:               ' + words.toLocaleString(),
        'Slow speech (110w):  ' + fmtSec(words / 110 * 60),
        'Normal speech (130w):' + ' ' + fmtSec(words / 130 * 60),
        'Fast speech (160w):  ' + fmtSec(words / 160 * 60)
      ].join('\\n');
    }
    return [
      'Words:                ' + words.toLocaleString(),
      'Slow reading (150w):  ' + fmtSec(words / 150 * 60),
      'Avg reading (200w):   ' + fmtSec(words / 200 * 60),
      'Fast reading (260w):  ' + fmtSec(words / 260 * 60),
      'Speaking (130w):      ' + fmtSec(words / 130 * 60)
    ].join('\\n');
  }`,
    tests: `
test('estimates reading and speaking times accurately', () => {
  const text = Array(200).fill('word').join(' ');
  assert.match(run(text, 'All speeds'), /Avg reading \\(200w\\):\\s+1 min 0 sec/);
  assert.match(run(text, 'Speaking script'), /Words:\\s+200/);
});`
  },
  {
    rank: 164, id: 'title-case-ap', name: 'AP & Chicago title case', category: 'Text', icon: 'case',
    description: 'Capitalize headlines using AP Stylebook, Chicago, or sentence case rules.',
    tags: 'title case ap chicago headline capitalize sentence',
    maxInputBytes: 400000, code: false,
    sample: 'how to build a fast and offline tool in the browser',
    modes: ['AP Style', 'Chicago Style', 'Sentence case'],
    placeholder: 'Type or paste headlines (one per line)…',
    body: `
  const AP_MINOR = new Set('a an and as at but by for if in nor of off on or per so the to up via yet'.split(' '));
  const CHI_MINOR = new Set('a an and as at but by for from in into nor of off on onto or over per the to up upon with yet'.split(' '));
  function capWord(w) {
    if (!w) return w;
    if (/^[A-Z0-9]{2,}$/.test(w)) return w;
    return w.replace(/[\\p{L}]/u, c => c.toUpperCase());
  }
  function titleLine(line, minorSet, allowLongMinor) {
    const tokens = line.split(/(\\s+)/);
    const wordIdx = [];
    tokens.forEach((t, i) => { if (/[\\p{L}]/u.test(t)) wordIdx.push(i); });
    const first = wordIdx[0], last = wordIdx[wordIdx.length - 1];
    return tokens.map((tok, idx) => {
      if (!/[\\p{L}]/u.test(tok)) return tok;
      const parts = tok.split('-');
      return parts.map((p, pi) => {
        if (/^[A-Z0-9]{2,}$/.test(p)) return p;
        const low = p.toLowerCase();
        const plain = low.replace(/^[^\\p{L}]+|[^\\p{L}]+$/gu, '');
        const force = idx === first || idx === last || pi === parts.length - 1 && parts.length > 1 || (idx > 0 && /[:?!.—–]$/.test(tokens[idx - 2] || ''));
        if (!force && (allowLongMinor || plain.length < 4) && minorSet.has(plain)) return low;
        return capWord(low);
      }).join('-');
    }).join('');
  }
  function sentenceLine(line) {
    return line.toLowerCase().replace(/(^|[.!?]\\s+)([\\p{L}])/gu, (_, p, c) => p + c.toUpperCase());
  }
  function run(input, mode = 'AP Style') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n');
    if (mode === 'Sentence case') return lines.map(sentenceLine).join(eol);
    const minor = mode === 'Chicago Style' ? CHI_MINOR : AP_MINOR;
    return lines.map(l => titleLine(l, minor, mode === 'Chicago Style')).join(eol);
  }`,
    tests: `
test('applies AP, Chicago, and sentence case rules including minor words and endpoints', () => {
  assert.equal(run('a guide to the API in a browser', 'AP Style'), 'A Guide to the API in a Browser');
  assert.equal(run('waiting in the rain for', 'AP Style'), 'Waiting in the Rain For');
  assert.equal(run('walk into the light', 'Chicago Style'), 'Walk into the Light');
  assert.equal(run('HELLO WORLD. HOW ARE YOU?', 'Sentence case'), 'Hello world. How are you?');
});`
  },
  {
    rank: 165, id: 'camel-snake-case', name: 'camelCase & snake_case', category: 'Text', icon: 'case',
    description: 'Convert identifiers between camelCase, PascalCase, snake_case, and kebab-case.',
    tags: 'camel pascal snake kebab screaming identifier variable case',
    maxInputBytes: 200000, code: true,
    sample: 'userAccountID\nhttp_response_code\nMax-Retry-Count',
    modes: ['camelCase', 'PascalCase', 'snake_case', 'SCREAMING_SNAKE_CASE', 'kebab-case', 'dot.case', 'All formats'],
    placeholder: 'Paste identifiers (one per line)…',
    body: `
  function splitWords(str) {
    return str
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^\\p{L}\\p{N}]+/u)
      .filter(Boolean)
      .map(w => w.toLowerCase());
  }
  function fmt(words, mode) {
    if (!words.length) return '';
    const cap = w => w[0].toUpperCase() + w.slice(1);
    if (mode === 'PascalCase') return words.map(cap).join('');
    if (mode === 'snake_case') return words.join('_');
    if (mode === 'SCREAMING_SNAKE_CASE') return words.join('_').toUpperCase();
    if (mode === 'kebab-case') return words.join('-');
    if (mode === 'dot.case') return words.join('.');
    return words[0] + words.slice(1).map(cap).join('');
  }
  function run(input, mode = 'camelCase') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n');
    if (mode === 'All formats') {
      const words = splitWords(lines[0] || '');
      return ['camelCase', 'PascalCase', 'snake_case', 'SCREAMING_SNAKE_CASE', 'kebab-case', 'dot.case']
        .map(m => m.padEnd(22) + fmt(words, m)).join('\\n');
    }
    return lines.map(l => fmt(splitWords(l), mode)).join(eol);
  }`,
    tests: `
test('converts across camel, Pascal, snake, screaming snake, kebab, and dot cases', () => {
  assert.equal(run('HTTPResponseCode', 'snake_case'), 'http_response_code');
  assert.equal(run('user_account_id', 'camelCase'), 'userAccountId');
  assert.equal(run('max-retry-count', 'PascalCase'), 'MaxRetryCount');
  assert.equal(run('apiKey', 'SCREAMING_SNAKE_CASE'), 'API_KEY');
  assert.equal(run('foo_bar', 'kebab-case'), 'foo-bar');
  assert.equal(run('foo bar', 'dot.case'), 'foo.bar');
});`
  },
  {
    rank: 166, id: 'remove-accents', name: 'Remove accents & diacritics', category: 'Text', icon: 'type',
    description: 'Strip Unicode diacritics and transliterate common Latin ligatures to ASCII.',
    tags: 'accents diacritics strip ascii normalize latin unicode',
    maxInputBytes: 400000, code: false,
    sample: 'Café résumé naïve — Straße, Łódź, København, œuvre',
    modes: ['Strip accents & ligatures', 'Strip combining marks only'],
    placeholder: 'Paste accented text here…',
    body: `
  const MAP = { ß: 'ss', ẞ: 'SS', æ: 'ae', Æ: 'AE', œ: 'oe', Œ: 'OE', ø: 'o', Ø: 'O', ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ð: 'd', Ð: 'D', þ: 'th', Þ: 'TH', ı: 'i' };
  function run(input, mode = 'Strip accents & ligatures') {
    assertInput(input);
    let s = input;
    if (mode !== 'Strip combining marks only') {
      s = s.replace(/[ßẞæÆœŒøØłŁđĐðÐþÞı]/g, c => MAP[c] || c);
    }
    return s.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
  }`,
    tests: `
test('strips combining diacritics and transliterates European ligatures', () => {
  assert.equal(run('Café Straße Łódź København'), 'Cafe Strasse Lodz Kobenhavn');
  assert.equal(run('Café ß', 'Strip combining marks only'), 'Cafe ß');
});`
  },
  {
    rank: 167, id: 'remove-punctuation', name: 'Remove punctuation', category: 'Text', icon: 'type',
    description: 'Strip or replace punctuation marks while optionally keeping hyphens or apostrophes.',
    tags: 'remove strip punctuation symbols clean text',
    maxInputBytes: 400000, code: false,
    sample: 'Hello, world! It’s a well-tested, 100% offline tool (v4).',
    modes: ['Remove all punctuation', 'Replace with spaces', 'Keep hyphens & apostrophes'],
    placeholder: 'Paste text to strip punctuation from…',
    body: `
  function run(input, mode = 'Remove all punctuation') {
    assertInput(input);
    if (mode === 'Replace with spaces') {
      return input.replace(/[\\p{P}]+/gu, ' ').replace(/[ \\t]{2,}/g, ' ').trim();
    }
    if (mode === 'Keep hyphens & apostrophes') {
      return input.replace(/(?![-'’])[\\p{P}]/gu, '');
    }
    return input.replace(/[\\p{P}]/gu, '');
  }`,
    tests: `
test('removes or replaces punctuation across all three modes', () => {
  assert.equal(run("Hello, world! It's well-built."), 'Hello world Its wellbuilt');
  assert.equal(run('a,b;c', 'Replace with spaces'), 'a b c');
  assert.equal(run("Hello, it's well-built!", 'Keep hyphens & apostrophes'), "Hello it's well-built");
});`
  },
  {
    rank: 168, id: 'remove-duplicate-words', name: 'Remove duplicate words', category: 'Text', icon: 'lines',
    description: 'Remove repeated consecutive words or deduplicate all words across text.',
    tags: 'duplicate words repeated dedupe unique clean text',
    maxInputBytes: 400000, code: false,
    sample: 'The the quick brown fox jumps over the lazy fox fox.',
    modes: ['Remove consecutive repeats', 'Unique words (case-insensitive)', 'Unique words (case-sensitive)'],
    placeholder: 'Paste text with repeated words…',
    body: `
  function run(input, mode = 'Remove consecutive repeats') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const norm = input.replace(/\\r\\n?/g, '\\n');
    if (mode === 'Remove consecutive repeats') {
      return norm.replace(/\\b([\\p{L}\\p{N}]+)(?:[ \\t]+\\1)+\\b/giu, '$1').split('\\n').join(eol);
    }
    const ci = mode === 'Unique words (case-insensitive)';
    const seen = new Set();
    return norm.split('\\n').map(line => {
      const kept = [];
      for (const w of line.split(/\\s+/).filter(Boolean)) {
        const k = ci ? w.toLowerCase() : w;
        if (!seen.has(k)) { seen.add(k); kept.push(w); }
      }
      return kept.join(' ');
    }).join(eol);
  }`,
    tests: `
test('deduplicates consecutive and global repeated words', () => {
  assert.equal(run('The the cat sat sat'), 'The cat sat');
  assert.equal(run('Apple banana apple', 'Unique words (case-insensitive)'), 'Apple banana');
  assert.equal(run('Apple banana apple', 'Unique words (case-sensitive)'), 'Apple banana apple');
});`
  },
  {
    rank: 169, id: 'sort-words', name: 'Sort words', category: 'Text', icon: 'lines',
    description: 'Sort words alphabetically or by character length across lines or whole text.',
    tags: 'sort words alphabetical length order list',
    maxInputBytes: 400000, code: false,
    sample: 'zebra apple mango fig banana kiwi',
    modes: ['A to Z', 'Z to A', 'Shortest first', 'Longest first', 'Sort words per line (A to Z)'],
    placeholder: 'Paste words separated by spaces or lines…',
    body: `
  const cmp = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare;
  function sortArr(arr, mode) {
    if (mode === 'Z to A') return arr.sort((a, b) => cmp(b, a));
    if (mode === 'Shortest first') return arr.sort((a, b) => Array.from(a).length - Array.from(b).length || cmp(a, b));
    if (mode === 'Longest first') return arr.sort((a, b) => Array.from(b).length - Array.from(a).length || cmp(a, b));
    return arr.sort(cmp);
  }
  function run(input, mode = 'A to Z') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const norm = input.replace(/\\r\\n?/g, '\\n');
    if (mode === 'Sort words per line (A to Z)') {
      return norm.split('\\n').map(l => sortArr(l.trim().split(/\\s+/).filter(Boolean), 'A to Z').join(' ')).join(eol);
    }
    const words = norm.trim().split(/\\s+/).filter(Boolean);
    return sortArr(words, mode).join(' ');
  }`,
    tests: `
test('sorts words alphabetically, by length, and per line', () => {
  assert.equal(run('pear apple fig', 'A to Z'), 'apple fig pear');
  assert.equal(run('pear apple fig', 'Z to A'), 'pear fig apple');
  assert.equal(run('pear apple fig', 'Shortest first'), 'fig pear apple');
  assert.equal(run('c a\\nd b', 'Sort words per line (A to Z)'), 'a c\\nb d');
});`
  },
  {
    rank: 170, id: 'wrap-text', name: 'Word wrap text', category: 'Text', icon: 'lines',
    description: 'Wrap long paragraphs to 40, 60, 72, or 80 columns, or unwrap hard-wrapped text.',
    tags: 'wrap text word wrap columns 80 72 unwrap paragraphs',
    maxInputBytes: 400000, code: true,
    sample: 'Client-side microtools keep your private documents on your own device and stay responsive even when completely offline on a phone or laptop.',
    modes: ['Wrap at 80 chars', 'Wrap at 72 chars', 'Wrap at 60 chars', 'Wrap at 40 chars', 'Unwrap paragraphs'],
    placeholder: 'Paste text to wrap or unwrap…',
    body: `
  function wrapPara(para, width) {
    const words = para.trim().split(/\\s+/).filter(Boolean);
    if (!words.length) return '';
    const lines = [];
    let cur = '';
    for (const w of words) {
      if (!cur) { cur = w; continue; }
      if (Array.from(cur).length + 1 + Array.from(w).length <= width) {
        cur += ' ' + w;
      } else {
        lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines.join('\\n');
  }
  function run(input, mode = 'Wrap at 80 chars') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n');
    const paras = norm.split(/\\n\\s*\\n/);
    if (mode === 'Unwrap paragraphs') {
      return paras.map(p => p.replace(/\\s+/g, ' ').trim()).filter(Boolean).join('\\n\\n');
    }
    const width = Number(mode.match(/\\d+/)?.[0]) || 80;
    return assertOutput(paras.map(p => wrapPara(p, width)).join('\\n\\n'));
  }`,
    tests: `
test('wraps text at column width and unwraps hard-wrapped paragraphs', () => {
  const wrapped = run('one two three four five six seven', 'Wrap at 15 chars'.replace('15', '40'));
  assert.ok(wrapped.split('\\n').every(l => l.length <= 40));
  const w40 = run('alpha beta gamma delta epsilon zeta eta theta iota kappa', 'Wrap at 40 chars');
  assert.ok(w40.includes('\\n'));
  assert.ok(w40.split('\\n').every(l => l.length <= 40));
  assert.equal(run('line one\\nline two\\n\\npara two', 'Unwrap paragraphs'), 'line one line two\\n\\npara two');
});`
  },
  {
    rank: 171, id: 'indent-dedent', name: 'Indent & dedent text', category: 'Text', icon: 'lines',
    description: 'Add spaces or tabs to every line, or strip common leading indentation.',
    tags: 'indent dedent outdent spaces tabs code block shift',
    maxInputBytes: 400000, code: true,
    sample: '    function demo() {\n      return true;\n    }',
    modes: ['Dedent (strip common indent)', 'Indent 2 spaces', 'Indent 4 spaces', 'Indent tab', 'Outdent 2 spaces'],
    placeholder: 'Paste indented code or text here…',
    body: `
  function run(input, mode = 'Dedent (strip common indent)') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n');
    let out;
    if (mode === 'Indent 2 spaces') out = lines.map(l => l ? '  ' + l : l);
    else if (mode === 'Indent 4 spaces') out = lines.map(l => l ? '    ' + l : l);
    else if (mode === 'Indent tab') out = lines.map(l => l ? '\\t' + l : l);
    else if (mode === 'Outdent 2 spaces') out = lines.map(l => l.replace(/^(?: {1,2}|\\t)/, ''));
    else {
      const indents = lines.filter(l => l.trim()).map(l => l.match(/^[ \\t]*/)[0].length);
      const min = indents.length ? Math.min(...indents) : 0;
      out = lines.map(l => l.slice(Math.min(min, l.match(/^[ \\t]*/)[0].length)));
    }
    return assertOutput(out.join(eol));
  }`,
    tests: `
test('dedents common whitespace and indents/outdents lines', () => {
  assert.equal(run('    a\\n      b\\n    c', 'Dedent (strip common indent)'), 'a\\n  b\\nc');
  assert.equal(run('a\\n\\nb', 'Indent 2 spaces'), '  a\\n\\n  b');
  assert.equal(run('  a\\n    b', 'Outdent 2 spaces'), 'a\\n  b');
});`
  },
  {
    rank: 172, id: 'prefix-suffix-lines', name: 'Prefix & suffix lines', category: 'Text', icon: 'lines',
    description: 'Prepend or append strings to every line, or format bullets and quotes.',
    tags: 'prefix suffix lines prepend append bullets quote wrap',
    maxInputBytes: 400000, code: true,
    sample: '- [ ]  |  (todo)\n---\nAudit CSP\nVerify offline mode\nCheck mobile layout',
    modes: ['Custom (prefix | suffix\\n---\\ntext)', 'Bullet list (- )', 'Markdown quote (> )', 'Checklist (- [ ] )'],
    placeholder: 'For custom mode: prefix | suffix, then ---, then lines…',
    body: `
  function run(input, mode = 'Custom (prefix | suffix\\n---\\ntext)') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const norm = input.replace(/\\r\\n?/g, '\\n');
    let pre = '', suf = '', body = norm;
    if (mode === 'Bullet list (- )') pre = '- ';
    else if (mode === 'Markdown quote (> )') pre = '> ';
    else if (mode === 'Checklist (- [ ] )') pre = '- [ ] ';
    else {
      const sep = norm.indexOf('\\n---\\n');
      if (sep === -1) throw new Error('Enter "prefix | suffix" on line 1, then "---", then your lines below.');
      const header = norm.slice(0, sep);
      const bar = header.indexOf('|');
      pre = bar === -1 ? header : header.slice(0, bar);
      suf = bar === -1 ? '' : header.slice(bar + 1);
      body = norm.slice(sep + 5);
    }
    return assertOutput(body.split('\\n').map(l => pre + l + suf).join(eol));
  }`,
    tests: `
test('applies custom prefix/suffix and quick Markdown prefixes', () => {
  assert.equal(run('[|]\\n---\\na\\nb'), '[a]\\n[b]');
  assert.equal(run('one\\ntwo', 'Bullet list (- )'), '- one\\n- two');
  assert.equal(run('one\\ntwo', 'Markdown quote (> )'), '> one\\n> two');
  assert.throws(() => run('missing separator'), /prefix \\| suffix/);
});`
  },
  {
    rank: 173, id: 'filter-lines', name: 'Filter lines (grep)', category: 'Text', icon: 'search',
    description: 'Keep or remove lines matching a search phrase locally, like offline grep.',
    tags: 'filter lines grep match exclude contains search',
    maxInputBytes: 400000, code: true,
    sample: 'ERROR\n---\nINFO server started\nERROR failed to read config\nWARN retrying\nERROR connection refused',
    modes: ['Keep matching (case-insensitive)', 'Remove matching (case-insensitive)', 'Keep matching (case-sensitive)', 'Remove matching (case-sensitive)'],
    placeholder: 'Line 1: search text, Line 2: ---, Lines below: text to filter…',
    body: `
  function run(input, mode = 'Keep matching (case-insensitive)') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const norm = input.replace(/\\r\\n?/g, '\\n');
    const sep = norm.indexOf('\\n---\\n');
    if (sep === -1) throw new Error('Put the search phrase on line 1, then "---" on its own line, then the text below.');
    const needle = norm.slice(0, sep);
    if (!needle) throw new Error('Enter a non-empty search phrase on line 1.');
    const lines = norm.slice(sep + 5).split('\\n');
    const cs = mode.includes('case-sensitive');
    const keep = mode.startsWith('Keep');
    const q = cs ? needle : needle.toLowerCase();
    const out = lines.filter(l => {
      const hit = (cs ? l : l.toLowerCase()).includes(q);
      return keep ? hit : !hit;
    });
    return out.length ? out.join(eol) : 'No matching lines.';
  }`,
    tests: `
test('keeps or removes lines matching search term with case sensitivity options', () => {
  const s = 'err\\n---\\nINFO ok\\nERROR one\\nerror two';
  assert.equal(run(s, 'Keep matching (case-insensitive)'), 'ERROR one\\nerror two');
  assert.equal(run(s, 'Remove matching (case-insensitive)'), 'INFO ok');
  assert.equal(run(s, 'Keep matching (case-sensitive)'), 'error two');
  assert.throws(() => run('no sep'), /search phrase on line 1/);
});`
  },
  {
    rank: 174, id: 'split-join-text', name: 'Split & join text', category: 'Text', icon: 'lines',
    description: 'Split delimited strings into lines or join lines with commas, pipes, or spaces.',
    tags: 'split join delimiter comma pipe semicolon lines',
    maxInputBytes: 400000, code: true,
    sample: 'alpha, beta, gamma, delta',
    modes: ['Comma to lines', 'Semicolon to lines', 'Whitespace to lines', 'Lines to comma', 'Lines to pipe (|)', 'Lines to space'],
    placeholder: 'Paste delimited text or one item per line…',
    body: `
  function run(input, mode = 'Comma to lines') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n').trim();
    if (!norm) return '';
    if (mode === 'Comma to lines') return norm.split(',').map(s => s.trim()).filter(Boolean).join('\\n');
    if (mode === 'Semicolon to lines') return norm.split(';').map(s => s.trim()).filter(Boolean).join('\\n');
    if (mode === 'Whitespace to lines') return norm.split(/\\s+/).filter(Boolean).join('\\n');
    const items = norm.split('\\n').map(s => s.trim()).filter(Boolean);
    if (mode === 'Lines to pipe (|)') return items.join(' | ');
    if (mode === 'Lines to space') return items.join(' ');
    return items.join(', ');
  }`,
    tests: `
test('splits delimited strings and joins lines cleanly', () => {
  assert.equal(run('a, b, c', 'Comma to lines'), 'a\\nb\\nc');
  assert.equal(run('a; b; c', 'Semicolon to lines'), 'a\\nb\\nc');
  assert.equal(run('a\\nb\\nc', 'Lines to comma'), 'a, b, c');
  assert.equal(run('a\\nb\\nc', 'Lines to pipe (|)'), 'a | b | c');
});`
  },
  {
    rank: 175, id: 'shuffle-lines', name: 'Shuffle lines & words', category: 'Text', icon: 'lines',
    description: 'Randomize line or word order locally using cryptographic randomness.',
    tags: 'shuffle randomize lines words list picker fisher yates',
    maxInputBytes: 400000, code: false,
    sample: 'Alpha\nBravo\nCharlie\nDelta\nEcho',
    modes: ['Shuffle lines', 'Shuffle words', 'Deterministic shuffle (sorted hash)'],
    placeholder: 'Paste one item per line to shuffle…',
    body: `
  function randInt(max) {
    if (max <= 1) return 0;
    if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
      const limit = Math.floor(0x100000000 / max) * max;
      const buf = new Uint32Array(1);
      while (true) {
        globalThis.crypto.getRandomValues(buf);
        if (buf[0] < limit) return buf[0] % max;
      }
    }
    return Math.floor(Math.random() * max);
  }
  function fnv(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h;
  }
  function fy(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = randInt(i + 1);
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function run(input, mode = 'Shuffle lines') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const norm = input.replace(/\\r\\n?/g, '\\n');
    if (mode === 'Shuffle words') {
      return norm.split('\\n').map(l => fy(l.trim().split(/\\s+/).filter(Boolean)).join(' ')).join(eol);
    }
    const lines = norm.split('\\n');
    if (mode === 'Deterministic shuffle (sorted hash)') {
      return lines.map((l, i) => [fnv(i + ':' + l), l]).sort((a, b) => a[0] - b[0]).map(x => x[1]).join(eol);
    }
    return fy(lines).join(eol);
  }`,
    tests: `
test('shuffles lines and words preserving all elements without loss', () => {
  const src = 'a\\nb\\nc\\nd\\ne';
  const out = run(src, 'Shuffle lines').split('\\n');
  assert.deepEqual(out.slice().sort(), ['a', 'b', 'c', 'd', 'e']);
  const det1 = run(src, 'Deterministic shuffle (sorted hash)');
  const det2 = run(src, 'Deterministic shuffle (sorted hash)');
  assert.equal(det1, det2);
  assert.deepEqual(det1.split('\\n').sort(), ['a', 'b', 'c', 'd', 'e']);
});`
  },
  {
    rank: 176, id: 'extract-numbers', name: 'Number extractor', category: 'Text', icon: 'search',
    description: 'Extract integers and decimals from text and compute their sum and average.',
    tags: 'extract numbers integers decimals sum stats scrape',
    maxInputBytes: 400000, code: true,
    sample: 'Invoice #402: 3 items at $19.50 each, discount -5.25, tax 4.10.',
    modes: ['All numbers', 'Integers only', 'Sum & stats', 'Unique numbers'],
    placeholder: 'Paste text containing numbers…',
    body: `
  function run(input, mode = 'All numbers') {
    assertInput(input);
    const re = mode === 'Integers only'
      ? /(?<![\\d.])-?\\d+(?!\\.\\d)/g
      : /-?(?:\\d+\\.\\d+|\\d+)/g;
    const raw = input.match(re) || [];
    if (!raw.length) return 'No numbers found.';
    if (mode === 'Unique numbers') return [...new Set(raw)].join('\\n');
    if (mode === 'Sum & stats') {
      const nums = raw.map(Number).filter(Number.isFinite);
      const sum = nums.reduce((a, b) => a + b, 0);
      const clean = n => { const v = Number(n.toPrecision(12)); return Object.is(v, -0) ? 0 : v; };
      return [
        'Count:   ' + nums.length,
        'Sum:     ' + clean(sum),
        'Average: ' + clean(sum / nums.length),
        'Min:     ' + clean(Math.min(...nums)),
        'Max:     ' + clean(Math.max(...nums))
      ].join('\\n');
    }
    return raw.join('\\n');
  }`,
    tests: `
test('extracts decimals, integers, unique values, and sum stats', () => {
  assert.equal(run('a 10 b -2.5 c 10', 'All numbers'), '10\\n-2.5\\n10');
  assert.equal(run('a 10 b -2.5 c 10', 'Unique numbers'), '10\\n-2.5');
  const stats = run('10, 20, 30', 'Sum & stats');
  assert.match(stats, /Sum:\\s+60/);
  assert.match(stats, /Average:\\s+20/);
});`
  },
  {
    rank: 177, id: 'extract-hashtags', name: 'Hashtag & mention extractor', category: 'Text', icon: 'search',
    description: 'Extract deduplicated #hashtags and @mentions from social posts or notes.',
    tags: 'extract hashtags mentions twitter social tags parse',
    maxInputBytes: 400000, code: true,
    sample: 'Shipping #MMT #offline_tools with @ada and @lin! Repeat #mmt #WebDev.',
    modes: ['Hashtags & mentions', 'Hashtags only', 'Mentions only'],
    placeholder: 'Paste posts or notes containing #hashtags or @mentions…',
    body: `
  function dedupe(list) {
    const out = [], seen = new Set();
    for (const item of list) {
      const k = item.toLowerCase();
      if (!seen.has(k)) { seen.add(k); out.push(item); }
    }
    return out;
  }
  function run(input, mode = 'Hashtags & mentions') {
    assertInput(input);
    const tags = dedupe([...input.matchAll(/(?<![\\p{L}\\p{N}_])#([\\p{L}\\p{N}_]{1,64})/gu)].map(m => '#' + m[1]));
    const mentions = dedupe([...input.matchAll(/(?<![\\p{L}\\p{N}._+-])@([A-Za-z0-9_.-]{1,64})/gu)].map(m => '@' + m[1].replace(/[.-]+$/, '')));
    if (mode === 'Hashtags only') return tags.length ? tags.join('\\n') : 'No hashtags found.';
    if (mode === 'Mentions only') return mentions.length ? mentions.join('\\n') : 'No mentions found.';
    const secs = [];
    if (tags.length) secs.push('Hashtags (' + tags.length + '):\\n' + tags.join('\\n'));
    if (mentions.length) secs.push('Mentions (' + mentions.length + '):\\n' + mentions.join('\\n'));
    return secs.length ? secs.join('\\n\\n') : 'No hashtags or mentions found.';
  }`,
    tests: `
test('extracts and deduplicates hashtags and mentions without capturing emails', () => {
  const s = 'Hi @ada and user@example.invalid #MMT #mmt #café';
  assert.equal(run(s, 'Hashtags only'), '#MMT\\n#café');
  assert.equal(run(s, 'Mentions only'), '@ada');
});`
  },
  {
    rank: 178, id: 'palindrome-check', name: 'Palindrome checker', category: 'Text', icon: 'type',
    description: 'Check whether a phrase or each line reads the same forward and backward.',
    tags: 'palindrome reverse check word phrase mirror',
    maxInputBytes: 200000, code: true,
    sample: 'A man, a plan, a canal: Panama!\nracecar\nhello world',
    modes: ['Ignore spaces & punctuation', 'Strict exact match', 'Check each line'],
    placeholder: 'Enter a phrase or one candidate per line…',
    body: `
  function isPal(str, strict) {
    const clean = strict ? str : str.toLowerCase().replace(/[^\\p{L}\\p{N}]+/gu, '');
    const arr = Array.from(clean);
    if (!arr.length) return { ok: false, clean: '' };
    const rev = arr.slice().reverse().join('');
    return { ok: clean === rev, clean, rev };
  }
  function run(input, mode = 'Ignore spaces & punctuation') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n').trim();
    if (!norm) return 'Enter text to check.';
    if (mode === 'Check each line') {
      return norm.split('\\n').filter(l => l.trim()).map(l => {
        const r = isPal(l, false);
        return (r.ok ? '[PALINDROME] ' : '[NOT PALINDROME] ') + l.trim();
      }).join('\\n');
    }
    const r = isPal(norm, mode === 'Strict exact match');
    return [
      'Result:     ' + (r.ok ? 'Yes — palindrome' : 'No — not a palindrome'),
      'Normalized: ' + r.clean,
      'Reversed:   ' + r.rev
    ].join('\\n');
  }`,
    tests: `
test('detects palindromes across phrases, strict mode, emoji, and multi-line lists', () => {
  assert.match(run('A man, a plan, a canal: Panama!'), /Yes — palindrome/);
  assert.match(run('🚀a🚀', 'Strict exact match'), /Yes — palindrome/);
  assert.match(run('Racecar', 'Strict exact match'), /No — not a palindrome/);
  assert.equal(run('level\\nhello', 'Check each line'), '[PALINDROME] level\\n[NOT PALINDROME] hello');
});`
  },
  {
    rank: 179, id: 'upside-down-text', name: 'Upside-down text', category: 'Text', icon: 'type',
    description: 'Flip letters upside down with Unicode characters or restore flipped text.',
    tags: 'upside down flip text inverted unicode fun',
    maxInputBytes: 200000, code: false,
    sample: 'Hello MMT 2026!',
    modes: ['Flip & reverse', 'Flip in place', 'Restore flipped'],
    placeholder: 'Type text to flip upside down…',
    body: `
  const FWD = {
    a:'ɐ',b:'q',c:'ɔ',d:'p',e:'ǝ',f:'ɟ',g:'ƃ',h:'ɥ',i:'ᴉ',j:'ɾ',k:'ʞ',l:'l',m:'ɯ',n:'u',o:'o',p:'d',q:'b',r:'ɹ',s:'s',t:'ʇ',u:'n',v:'ʌ',w:'ʍ',x:'x',y:'ʎ',z:'z',
    A:'∀',B:'𐐒',C:'Ɔ',D:'ᗡ',E:'Ǝ',F:'Ⅎ',G:'⅁',H:'H',I:'I',J:'ſ',K:'⋊',L:'˥',M:'W',N:'N',O:'O',P:'Ԁ',Q:'Ό',R:'ᴚ',S:'S',T:'⊥',U:'∩',V:'Λ',W:'M',X:'X',Y:'⅄',Z:'Z',
    '1':'Ɩ','2':'ᄅ','3':'Ɛ','4':'ㄣ','5':'ϛ','6':'9','7':'ㄥ','8':'8','9':'6','0':'0',
    '.':'˙',',':"'","'":',','"':'„','!':'¡','?':'¿','(':')',')':'(','[':']',']':'[','{':'}','}':'{','<':'>','>':'<','_':'‾'
  };
  const REV = Object.create(null);
  for (const [k, v] of Object.entries(FWD)) if (!REV[v]) REV[v] = k;
  function mapChars(str, table, rev) {
    const mapped = Array.from(str).map(c => table[c] || c);
    return (rev ? mapped.reverse() : mapped).join('');
  }
  function run(input, mode = 'Flip & reverse') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n');
    if (mode === 'Flip in place') return lines.map(l => mapChars(l, FWD, false)).join(eol);
    if (mode === 'Restore flipped') return lines.map(l => mapChars(l, REV, true)).join(eol);
    return lines.map(l => mapChars(l, FWD, true)).join(eol);
  }`,
    tests: `
test('flips ASCII text upside down preserving emoji and restores cleanly', () => {
  const flipped = run('hello! 🚀', 'Flip & reverse');
  assert.ok(flipped.startsWith('🚀 ¡'));
  assert.equal(run('abc', 'Flip in place'), 'ɐqɔ');
  assert.equal(run(run('hello!', 'Flip & reverse'), 'Restore flipped'), 'hello!');
});`
  },
  {
    rank: 180, id: 'invisible-chars', name: 'Invisible character detector', category: 'Text', icon: 'search',
    description: 'Detect, highlight, and strip zero-width spaces, BOM, NBSP, and bidi controls.',
    tags: 'invisible zero width zwsp bom nbsp bidi trojan source unicode',
    maxInputBytes: 400000, code: true,
    sample: 'Hello\u200Bworld\u00A0test\uFEFF\u202Ertl',
    modes: ['Inspect & visualize', 'Strip all invisible', 'Strip zero-width & bidi only'],
    placeholder: 'Paste text to inspect for hidden or bidi Unicode characters…',
    body: `
  const NAMES = {
    0x00A0: 'NBSP', 0x00AD: 'SHY', 0x034F: 'CGJ', 0x061C: 'ALM',
    0x200B: 'ZWSP', 0x200C: 'ZWNJ', 0x200D: 'ZWJ', 0x200E: 'LRM', 0x200F: 'RLM',
    0x202A: 'LRE', 0x202B: 'RLE', 0x202C: 'PDF', 0x202D: 'LRO', 0x202E: 'RLO',
    0x2060: 'WJ', 0x2066: 'LRI', 0x2067: 'RLI', 0x2068: 'FSI', 0x2069: 'PDI',
    0xFEFF: 'BOM'
  };
  const ZWBIDI = new Set([0x061C,0x200B,0x200C,0x200D,0x200E,0x200F,0x202A,0x202B,0x202C,0x202D,0x202E,0x2060,0x2066,0x2067,0x2068,0x2069,0xFEFF]);
  function isInv(cp) {
    return Boolean(NAMES[cp]) || (cp >= 0x00 && cp <= 0x1F && cp !== 0x09 && cp !== 0x0A && cp !== 0x0D) || cp === 0x7F;
  }
  function label(cp) {
    return '[' + (NAMES[cp] || 'CTRL') + ' U+' + cp.toString(16).toUpperCase().padStart(4, '0') + ']';
  }
  function run(input, mode = 'Inspect & visualize') {
    assertInput(input);
    const chars = Array.from(input);
    if (mode === 'Strip all invisible') {
      return chars.map(ch => {
        const cp = ch.codePointAt(0);
        if (cp === 0x00A0) return ' ';
        return isInv(cp) ? '' : ch;
      }).join('');
    }
    if (mode === 'Strip zero-width & bidi only') {
      return chars.filter(ch => !ZWBIDI.has(ch.codePointAt(0))).join('');
    }
    const counts = new Map();
    let vis = '';
    for (const ch of chars) {
      const cp = ch.codePointAt(0);
      if (isInv(cp)) {
        const tag = label(cp);
        counts.set(tag, (counts.get(tag) || 0) + 1);
        vis += tag;
      } else {
        vis += ch;
      }
    }
    if (!counts.size) return 'No invisible or bidi control characters detected.\\n\\n' + input;
    const total = [...counts.values()].reduce((a, b) => a + b, 0);
    const summary = [...counts.entries()].map(([k, v]) => '  ' + k + ' × ' + v).join('\\n');
    return assertOutput('Found ' + total + ' hidden character(s):\\n' + summary + '\\n\\nVisualized:\\n' + vis);
  }`,
    tests: `
test('detects and strips zero-width spaces, BOM, NBSP, and Trojan Source bidi controls', () => {
  const s = 'a\\u200Bb\\u202Ec\\u00A0d\\uFEFF';
  const rep = run(s, 'Inspect & visualize');
  assert.match(rep, /ZWSP U\\+200B/);
  assert.match(rep, /RLO U\\+202E/);
  assert.match(rep, /NBSP U\\+00A0/);
  assert.match(rep, /BOM U\\+FEFF/);
  assert.equal(run(s, 'Strip all invisible'), 'abc d');
  assert.equal(run(s, 'Strip zero-width & bidi only'), 'abc\\u00A0d');
});`
  },
  {
    rank: 181, id: 'smart-quotes', name: 'Smart quotes converter', category: 'Text', icon: 'type',
    description: 'Convert straight quotes and dashes to curly typography or straighten back.',
    tags: 'smart curly straight quotes typography em dash ellipsis',
    maxInputBytes: 400000, code: false,
    sample: '"Wait..." she said -- "it\'s 100% local!"',
    modes: ['Straighten to ASCII', 'Convert to smart quotes'],
    placeholder: 'Paste text with straight or curly quotes…',
    body: `
  function toSmart(s) {
    return s
      .replace(/\\.\\.\\./g, '…')
      .replace(/---/g, '—')
      .replace(/--/g, '–')
      .replace(/(^|[\\s(\\[{\\u2014\\u2013])"/g, '$1“')
      .replace(/"/g, '”')
      .replace(/(^|[\\s(\\[{\\u2014\\u2013])'/g, '$1‘')
      .replace(/'/g, '’');
  }
  function toStraight(s) {
    return s
      .replace(/[\\u201C\\u201D\\u201E\\u00AB\\u00BB]/g, '"')
      .replace(/[\\u2018\\u2019\\u201A]/g, "'")
      .replace(/\\u2026/g, '...')
      .replace(/\\u2014/g, '---')
      .replace(/\\u2013/g, '--');
  }
  function run(input, mode = 'Straighten to ASCII') {
    assertInput(input);
    return mode === 'Convert to smart quotes' ? toSmart(input) : toStraight(input);
  }`,
    tests: `
test('converts between curly smart quotes and plain ASCII quotes', () => {
  const smart = run('"Hi..." it\\'s -- local', 'Convert to smart quotes');
  assert.equal(smart, '“Hi…” it’s – local');
  assert.equal(run(smart, 'Straighten to ASCII'), '"Hi..." it\\'s -- local');
});`
  },
  {
    rank: 182, id: 'ascii-art-box', name: 'ASCII & Unicode text box', category: 'Text', icon: 'type',
    description: 'Frame multi-line text inside Unicode single, double, rounded, or ASCII boxes.',
    tags: 'ascii box frame border banner comment unicode art',
    maxInputBytes: 100000, code: true,
    sample: 'MMT Offline Tools\nZero network after load',
    modes: ['Single Unicode (┌─┐)', 'Double Unicode (╔═╗)', 'Rounded (╭─╮)', 'Classic ASCII (+-+)', 'Code banner (/* */)'],
    placeholder: 'Type lines to frame inside a box…',
    body: `
  const STYLES = {
    'Single Unicode (┌─┐)': ['┌','─','┐','│','└','┘'],
    'Double Unicode (╔═╗)': ['╔','═','╗','║','╚','╝'],
    'Rounded (╭─╮)': ['╭','─','╮','│','╰','╯'],
    'Classic ASCII (+-+)': ['+','-','+','|','+','+']
  };
  function run(input, mode = 'Single Unicode (┌─┐)') {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n');
    const w = Math.max(1, ...lines.map(l => Array.from(l).length));
    if (mode === 'Code banner (/* */)') {
      const bar = '*'.repeat(w + 4);
      return assertOutput(['/*' + bar, ...lines.map(l => ' * ' + l + ' '.repeat(w - Array.from(l).length) + ' *'), ' ' + bar + '*/'].join('\\n'));
    }
    const [tl, h, tr, v, bl, br] = STYLES[mode] || STYLES['Single Unicode (┌─┐)'];
    const top = tl + h.repeat(w + 2) + tr;
    const bot = bl + h.repeat(w + 2) + br;
    const mid = lines.map(l => v + ' ' + l + ' '.repeat(w - Array.from(l).length) + ' ' + v);
    return assertOutput([top, ...mid, bot].join('\\n'));
  }`,
    tests: `
test('frames lines cleanly in Unicode, ASCII, and banner comment styles', () => {
  const box = run('Hi\\nMMT', 'Classic ASCII (+-+)');
  assert.equal(box, '+-----+\\n| Hi  |\\n| MMT |\\n+-----+');
  assert.ok(run('OK', 'Single Unicode (┌─┐)').startsWith('┌────┐'));
  assert.ok(run('OK', 'Code banner (/* */)').startsWith('/*******'));
});`
  },
  {
    rank: 183, id: 'lorem-json', name: 'Synthetic JSON generator', category: 'Text', icon: 'type',
    description: 'Generate deterministic synthetic mock JSON datasets for local testing.',
    tags: 'mock json fake data synthetic generator users products fixtures',
    maxInputBytes: 1024, code: true,
    sample: '3',
    modes: ['Users array', 'Products array', 'Events array', 'Config object'],
    placeholder: 'Enter record count (1–100)…',
    body: `
  const NAMES = ['Ada Lovelace','Grace Hopper','Alan Turing','Katherine Johnson','Linus Vance','Maya Patel','Kenji Sato','Nora Lind'];
  const ROLES = ['engineer','designer','analyst','maintainer'];
  const ITEMS = ['Keyboard','Monitor','Dock','Cable','Webcam','Headset','Stand','Lamp'];
  const EVENTS = ['page_load','tool_open','export_ok','reset_done'];
  function run(input, mode = 'Users array') {
    assertInput(input);
    const n = Number(input.trim());
    if (!Number.isInteger(n) || n < 1 || n > 100) {
      throw new Error('Enter a whole number between 1 and 100.');
    }
    if (mode === 'Config object') {
      const obj = Object.create(null);
      for (let i = 1; i <= n; i++) obj['feature_' + i] = i % 2 === 1;
      return JSON.stringify({ env: 'local', seed: n, flags: obj }, null, 2);
    }
    const rows = [];
    for (let i = 0; i < n; i++) {
      if (mode === 'Products array') {
        rows.push({ sku: 'SKU-' + String(1001 + i), name: ITEMS[i % ITEMS.length] + ' #' + (i + 1), price: Number((19.5 + (i % 7) * 12.25).toFixed(2)), inStock: i % 3 !== 0 });
      } else if (mode === 'Events array') {
        rows.push({ id: i + 1, type: EVENTS[i % EVENTS.length], ok: i % 5 !== 4, durationMs: 12 + ((i * 17) % 90) });
      } else {
        const full = NAMES[i % NAMES.length];
        const handle = full.toLowerCase().replace(/\\s+/g, '.') + (i + 1);
        rows.push({ id: i + 1, name: full, email: handle + '@example.invalid', role: ROLES[i % ROLES.length], active: i % 4 !== 3 });
      }
    }
    return JSON.stringify(rows, null, 2);
  }`,
    tests: `
test('generates bounded deterministic synthetic JSON datasets', () => {
  const users = JSON.parse(run('3', 'Users array'));
  assert.equal(users.length, 3);
  assert.match(users[0].email, /@example\\.invalid$/);
  assert.equal(JSON.parse(run('2', 'Products array')).length, 2);
  assert.throws(() => run('0'), /between 1 and 100/);
  assert.throws(() => run('101'), /between 1 and 100/);
});`
  },
  {
    rank: 184, id: 'diff-words', name: 'Word-level diff checker', category: 'Text', icon: 'search',
    description: 'Compare two passages word by word and highlight inline insertions and removals.',
    tags: 'diff words compare inline text changes additions removals',
    maxInputBytes: 200000, code: true,
    sample: 'The quick brown fox jumps over the lazy dog.\n---\nThe fast brown fox leaps over the sleepy dog!',
    modes: ['Inline diff ([-del-] {+add+})', 'Changes summary'],
    placeholder: 'Paste original text, then a line with "---", then modified text…',
    body: `
  const MAX_WORDS = 2500;
  function run(input, mode = 'Inline diff ([-del-] {+add+})') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n');
    const sep = /\\n---+\\n/.exec(norm);
    if (!sep) throw new Error('Separate original and modified text with a line containing "---".');
    const a = norm.slice(0, sep.index).trim().split(/\\s+/).filter(Boolean);
    const b = norm.slice(sep.index + sep[0].length).trim().split(/\\s+/).filter(Boolean);
    if (a.length > MAX_WORDS || b.length > MAX_WORDS) {
      throw new Error('Use at most 2,500 words per side for word-level diff.');
    }
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const parts = [], added = [], removed = [];
    let i = 0, j = 0, same = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) { parts.push(a[i]); same++; i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { parts.push('[-' + a[i] + '-]'); removed.push(a[i]); i++; }
      else { parts.push('{+' + b[j] + '+}'); added.push(b[j]); j++; }
    }
    while (i < m) { parts.push('[-' + a[i] + '-]'); removed.push(a[i]); i++; }
    while (j < n) { parts.push('{+' + b[j] + '+}'); added.push(b[j]); j++; }
    if (mode === 'Changes summary') {
      return [
        'Added:     ' + added.length + (added.length ? ' (' + added.join(', ') + ')' : ''),
        'Removed:   ' + removed.length + (removed.length ? ' (' + removed.join(', ') + ')' : ''),
        'Unchanged: ' + same
      ].join('\\n');
    }
    return assertOutput('+' + added.length + ' added · -' + removed.length + ' removed · ' + same + ' unchanged\\n\\n' + parts.join(' '));
  }`,
    tests: `
test('computes word-level LCS diff and enforces separator and word caps', () => {
  const out = run('hello old world\\n---\\nhello new world');
  assert.ok(out.includes('[-old-]'));
  assert.ok(out.includes('{+new+}'));
  assert.match(run('a b\\n---\\na c', 'Changes summary'), /Added:\\s+1/);
  assert.throws(() => run('no separator'), /line containing "---"/);
});`
  },
  {
    rank: 185, id: 'text-to-slug-batch', name: 'Batch slug generator', category: 'Text', icon: 'lines',
    description: 'Turn a list of titles into clean kebab-case, snake_case, or unique URL slugs.',
    tags: 'slug batch bulk urls filenames kebab snake deduplicate',
    maxInputBytes: 400000, code: true,
    sample: "Getting Started with MMT!\nCafé & Résumé Guide\nGetting Started with MMT!",
    modes: ['Kebab-case (unique)', 'Kebab-case (keep duplicates)', 'Snake_case (unique)', 'Title -> slug table'],
    placeholder: 'Paste one title or filename per line…',
    body: `
  const MAP = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i' };
  function toSlug(line, sep) {
    return line.toLowerCase()
      .replace(/[ßæœøłđðþı]/g, c => MAP[c] || c)
      .normalize('NFD').replace(/[\\u0300-\\u036f]/g, '')
      .replace(/['’]/g, '')
      .replace(sep === '_' ? /[^a-z0-9_]+/g : /[^a-z0-9-]+/g, sep)
      .replace(sep === '_' ? /_+/g : /-+/g, sep)
      .replace(sep === '_' ? /^_+|_+$/g : /^-+|-+$/g, '');
  }
  function run(input, mode = 'Kebab-case (unique)') {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trim()).filter(Boolean);
    const sep = mode.startsWith('Snake') ? '_' : '-';
    const dedupe = mode.includes('(unique)');
    const seen = new Map();
    return lines.map(l => {
      let s = toSlug(l, sep) || 'item';
      if (dedupe) {
        const n = seen.get(s) || 0;
        seen.set(s, n + 1);
        if (n > 0) s += sep + (n + 1);
      }
      return mode === 'Title -> slug table' ? l + ' -> ' + s : s;
    }).join('\\n');
  }`,
    tests: `
test('generates deduplicated kebab/snake batch slugs and mapping tables', () => {
  assert.equal(run('Hello World!\\nHello World!', 'Kebab-case (unique)'), 'hello-world\\nhello-world-2');
  assert.equal(run('Café Guide', 'Snake_case (unique)'), 'cafe_guide');
  assert.equal(run('My Post', 'Title -> slug table'), 'My Post -> my-post');
});`
  }
];
const DATA_SPECS = [
  {
    rank: 186, id: 'csv-to-tsv', name: 'CSV to TSV converter', category: 'Data & Web', icon: 'table',
    description: 'Convert RFC 4180 CSV to TSV, semicolon, or pipe-delimited tables and back.',
    tags: 'csv tsv delimiter tab semicolon pipe table convert',
    maxInputBytes: 400000, code: true,
    sample: 'name,role,city\nAda,Engineer,"New York, NY"\nLin,Architect,London',
    modes: ['CSV to TSV', 'TSV to CSV', 'CSV to Semicolon (;)', 'CSV to Pipe (|)'],
    placeholder: 'Paste CSV or TSV rows here…',
    body: `
  function parseDelim(text, sep) {
    const rows = []; let row = [], cell = '', q = false, start = true;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"' && start) { q = true; start = false; }
      else if (c === sep) { row.push(cell); cell = ''; start = true; }
      else if (c === '\\r' || c === '\\n') {
        if (c === '\\r' && text[i + 1] === '\\n') i++;
        row.push(cell); rows.push(row); row = []; cell = ''; start = true;
      } else { cell += c; start = false; }
    }
    if (q) throw new Error('Unterminated quoted field.');
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ''));
  }
  function escCell(val, sep) {
    const s = String(val ?? '');
    if (sep === '\\t') return s.replace(/[\\t\\r\\n]+/g, ' ');
    return s.includes(sep) || /[\\"\\r\\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function run(input, mode = 'CSV to TSV') {
    assertInput(input);
    const clean = input.replace(/^\\uFEFF/, '');
    if (!clean.trim()) return '';
    const inSep = mode === 'TSV to CSV' ? '\\t' : ',';
    const outSep = mode === 'TSV to CSV' ? ',' : mode === 'CSV to Semicolon (;)' ? ';' : mode === 'CSV to Pipe (|)' ? '|' : '\\t';
    const rows = parseDelim(clean, inSep);
    return assertOutput(rows.map(r => r.map(c => escCell(c, outSep)).join(outSep)).join('\\n'));
  }`,
    tests: `
test('converts RFC 4180 CSV to TSV, semicolon, pipe, and TSV back to CSV', () => {
  assert.equal(run('a,b\\n"1,2",3', 'CSV to TSV'), 'a\\tb\\n1,2\\t3');
  assert.equal(run('a\\tb\\n1,2\\t3', 'TSV to CSV'), 'a,b\\n"1,2",3');
  assert.equal(run('a,b\\n1,2', 'CSV to Semicolon (;)'), 'a;b\\n1;2');
  assert.throws(() => run('a,"unclosed'), /Unterminated quoted field/);
});`
  },
  {
    rank: 187, id: 'csv-column-extract', name: 'CSV column extractor', category: 'Data & Web', icon: 'table',
    description: 'Extract specific CSV columns by header name or 1-based column number.',
    tags: 'csv column extract slice select headers filter table',
    maxInputBytes: 400000, code: true,
    sample: 'name, city\n---\nname,role,city\nAda,Engineer,London\nLin,Architect,"New York"',
    modes: ['Extract as CSV', 'Extract as JSON', 'List headers'],
    placeholder: 'Line 1: column names or 1-based indices, Line 2: ---, Lines below: CSV…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function parseCsv(text) {
    const rows = []; let row = [], cell = '', q = false, start = true;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"' && start) { q = true; start = false; }
      else if (c === ',') { row.push(cell); cell = ''; start = true; }
      else if (c === '\\r' || c === '\\n') { if (c === '\\r' && text[i + 1] === '\\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; start = true; }
      else { cell += c; start = false; }
    }
    if (q) throw new Error('Unterminated quoted field in CSV.');
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ''));
  }
  function escCsv(v) { return /[",\\r\\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function run(input, mode = 'Extract as CSV') {
    assertInput(input);
    const norm = input.replace(/^\\uFEFF/, '').replace(/\\r\\n?/g, '\\n').trim();
    if (!norm) return '';
    if (mode === 'List headers') {
      const csv = norm.includes('\\n---\\n') ? norm.slice(norm.indexOf('\\n---\\n') + 5) : norm;
      const rows = parseCsv(csv);
      if (!rows.length) return 'No headers found.';
      return rows[0].map((h, i) => (i + 1) + '. ' + h.trim()).join('\\n') + '\\n\\nRows: ' + Math.max(0, rows.length - 1);
    }
    const sep = norm.indexOf('\\n---\\n');
    if (sep === -1) throw new Error('Put column names/numbers on line 1, then "---", then CSV below.');
    const spec = norm.slice(0, sep).split(',').map(s => s.trim()).filter(Boolean);
    if (!spec.length) throw new Error('Specify at least one column name or 1-based number.');
    const rows = parseCsv(norm.slice(sep + 5));
    if (!rows.length) return '';
    const headers = rows[0].map(h => h.trim());
    const indices = spec.map(s => {
      if (/^\\d+$/.test(s)) {
        const idx = Number(s) - 1;
        if (idx < 0 || idx >= headers.length) throw new Error('Column index ' + s + ' is out of range (1–' + headers.length + ').');
        return idx;
      }
      const idx = headers.findIndex(h => h.toLowerCase() === s.toLowerCase());
      if (idx === -1) throw new Error('Column "' + s + '" not found. Available: ' + headers.join(', '));
      return idx;
    });
    if (mode === 'Extract as JSON') {
      const out = [];
      for (let r = 1; r < rows.length; r++) {
        const obj = Object.create(null);
        for (const idx of indices) {
          const k = headers[idx] || ('col_' + (idx + 1));
          if (BLOCKED.has(k)) throw new Error('Unsafe column header "' + k + '" is not permitted.');
          Object.defineProperty(obj, k, { value: rows[r][idx] ?? '', enumerable: true, writable: true, configurable: true });
        }
        out.push(obj);
      }
      return assertOutput(JSON.stringify(out, null, 2));
    }
    return assertOutput(rows.map(r => indices.map(idx => escCsv(r[idx] ?? '')).join(',')).join('\\n'));
  }`,
    tests: `
test('extracts CSV columns by header name or 1-based index and blocks prototype headers', () => {
  const src = 'name, 3\\n---\\nname,role,city\\nAda,Eng,London\\nLin,Arch,"New York"';
  assert.equal(run(src, 'Extract as CSV'), 'name,city\\nAda,London\\nLin,New York');
  assert.deepEqual(JSON.parse(run(src, 'Extract as JSON')), [{ name: 'Ada', city: 'London' }, { name: 'Lin', city: 'New York' }]);
  assert.throws(() => run('__proto__\\n---\\n__proto__,a\\n1,2', 'Extract as JSON'), /Unsafe column header/);
  assert.throws(() => run('missing\\n---\\na,b\\n1,2'), /not found/);
});`
  },
  {
    rank: 188, id: 'json-to-csv', name: 'JSON to CSV exporter', category: 'Data & Web', icon: 'table',
    description: 'Export JSON arrays of objects to RFC 4180 CSV or TSV with optional flattening.',
    tags: 'json csv tsv export flatten table spreadsheet array',
    maxInputBytes: 400000, code: true,
    sample: '[{"id":1,"name":"Ada","meta":{"city":"London"}},{"id":2,"name":"Lin","meta":{"city":"New York"}}]',
    modes: ['CSV (flatten nested)', 'CSV (stringify nested)', 'TSV (flatten nested)'],
    placeholder: 'Paste a JSON array of objects…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const MAX_CELLS = 250000;
  function flatObj(obj, prefix, depth, out) {
    if (depth > 32) throw new Error('JSON nesting exceeds the 32-level depth limit.');
    for (const k of Object.keys(obj)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const p = prefix ? prefix + '.' + k : k;
      const v = obj[k];
      if (v !== null && typeof v === 'object' && !Array.isArray(v)) flatObj(v, p, depth + 1, out);
      else out.set(p, Array.isArray(v) ? JSON.stringify(v) : (v ?? ''));
    }
  }
  function esc(v, sep) {
    const s = String(v ?? '');
    if (sep === '\\t') return s.replace(/[\\t\\r\\n]+/g, ' ');
    return /[",\\r\\n]/.test(s) || s.includes(sep) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function run(input, mode = 'CSV (flatten nested)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON. Paste a JSON array of objects.'); }
    if (!Array.isArray(data)) throw new Error('JSON root must be an array of objects.');
    if (!data.length) return '';
    const flatten = mode.includes('flatten');
    const sep = mode.startsWith('TSV') ? '\\t' : ',';
    const headerSet = new Set();
    const mapped = [];
    for (const item of data) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new Error('Every element in the JSON array must be an object.');
      }
      const m = new Map();
      if (flatten) {
        flatObj(item, '', 0, m);
      } else {
        for (const k of Object.keys(item)) {
          if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
          const v = item[k];
          m.set(k, v !== null && typeof v === 'object' ? JSON.stringify(v) : (v ?? ''));
        }
      }
      for (const k of m.keys()) headerSet.add(k);
      if (mapped.length * headerSet.size > MAX_CELLS) throw new Error('Output exceeds the 250,000-cell limit.');
      mapped.push(m);
    }
    const headers = [...headerSet];
    const lines = [headers.map(h => esc(h, sep)).join(sep)];
    for (const m of mapped) lines.push(headers.map(h => esc(m.has(h) ? m.get(h) : '', sep)).join(sep));
    return assertOutput(lines.join('\\n'));
  }`,
    tests: `
test('exports nested JSON arrays to flattened CSV and TSV and blocks prototype keys', () => {
  const src = '[{"name":"Ada","meta":{"city":"London"}},{"name":"Lin","meta":{"city":"New, York"}}]';
  assert.equal(run(src, 'CSV (flatten nested)'), 'name,meta.city\\nAda,London\\nLin,"New, York"');
  assert.equal(run(src, 'TSV (flatten nested)'), 'name\\tmeta.city\\nAda\\tLondon\\nLin\\tNew, York');
  assert.throws(() => run('[{"__proto__":{"x":1}}]'), /Unsafe key/);
  assert.throws(() => run('{}'), /JSON root must be an array/);
});`
  },
  {
    rank: 189, id: 'json-flatten', name: 'JSON flatten & unflatten', category: 'Data & Web', icon: 'braces',
    description: 'Flatten nested JSON objects to dot-notation keys and unflatten back safely.',
    tags: 'json flatten unflatten dot notation nested keys object',
    maxInputBytes: 400000, code: true,
    sample: '{"app":{"name":"MMT","limits":{"js":40960}},"tags":["offline","local"]}',
    modes: ['Flatten (dot notation)', 'Unflatten to nested JSON'],
    placeholder: 'Paste nested JSON to flatten or flat dot-key JSON to unflatten…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const MAX_DEPTH = 32;
  function assertSafe(k) {
    if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
  }
  function setProp(obj, k, v) {
    assertSafe(k);
    Object.defineProperty(obj, k, { value: v, enumerable: true, writable: true, configurable: true });
  }
  function flattenVal(val, prefix, depth, out) {
    if (depth > MAX_DEPTH) throw new Error('JSON nesting exceeds the 32-level depth limit.');
    if (val === null || typeof val !== 'object') {
      setProp(out, prefix || '$', val);
      return;
    }
    if (Array.isArray(val)) {
      if (!val.length) { setProp(out, prefix || '$', []); return; }
      for (let i = 0; i < val.length; i++) {
        flattenVal(val[i], prefix ? prefix + '.' + i : String(i), depth + 1, out);
      }
      return;
    }
    const keys = Object.keys(val);
    if (!keys.length) { setProp(out, prefix || '$', {}); return; }
    for (const k of keys) {
      assertSafe(k);
      flattenVal(val[k], prefix ? prefix + '.' + k : k, depth + 1, out);
    }
  }
  function unflattenObj(flat) {
    if (!flat || typeof flat !== 'object' || Array.isArray(flat)) {
      throw new Error('Provide a flat JSON object to unflatten.');
    }
    const root = Object.create(null);
    for (const fullKey of Object.keys(flat)) {
      const segs = fullKey.split('.');
      if (segs.length > MAX_DEPTH) throw new Error('Key depth exceeds the 32-level limit.');
      let cur = root;
      for (let i = 0; i < segs.length; i++) {
        const seg = segs[i];
        assertSafe(seg);
        const isLast = i === segs.length - 1;
        if (isLast) {
          if (Array.isArray(cur)) cur[Number(seg)] = flat[fullKey];
          else setProp(cur, seg, flat[fullKey]);
        } else {
          const nextIsIdx = /^(?:0|[1-9]\\d*)$/.test(segs[i + 1]);
          const has = Array.isArray(cur) ? cur[Number(seg)] !== undefined : Object.prototype.hasOwnProperty.call(cur, seg);
          if (!has) {
            const box = nextIsIdx ? [] : Object.create(null);
            if (Array.isArray(cur)) cur[Number(seg)] = box;
            else setProp(cur, seg, box);
          }
          cur = Array.isArray(cur) ? cur[Number(seg)] : cur[seg];
          if (cur === null || typeof cur !== 'object') {
            throw new Error('Conflicting key path at "' + segs.slice(0, i + 1).join('.') + '".');
          }
        }
      }
    }
    return root;
  }
  function run(input, mode = 'Flatten (dot notation)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    if (mode === 'Unflatten to nested JSON') {
      return assertOutput(JSON.stringify(unflattenObj(data), null, 2));
    }
    const out = Object.create(null);
    flattenVal(data, '', 0, out);
    return assertOutput(JSON.stringify(out, null, 2));
  }`,
    tests: `
test('flattens and unflattens nested JSON while strictly blocking prototype pollution', () => {
  const src = { a: { b: 1, c: [10, 20] } };
  const flat = run(JSON.stringify(src), 'Flatten (dot notation)');
  assert.deepEqual(JSON.parse(flat), { 'a.b': 1, 'a.c.0': 10, 'a.c.1': 20 });
  assert.deepEqual(JSON.parse(run(flat, 'Unflatten to nested JSON')), src);
  assert.throws(() => run('{"__proto__.polluted":true}', 'Unflatten to nested JSON'), /Unsafe key/);
  assert.throws(() => run('{"a.constructor.prototype.x":1}', 'Unflatten to nested JSON'), /Unsafe key/);
  assert.throws(() => run('{"__proto__":{"x":1}}', 'Flatten (dot notation)'), /Unsafe key/);
  assert.throws(() => run('['.repeat(40) + '1' + ']'.repeat(40)), /32-level depth limit/);
});`
  },
  {
    rank: 190, id: 'json-sort-keys', name: 'JSON key sorter', category: 'Data & Web', icon: 'braces',
    description: 'Sort JSON object keys recursively A–Z or Z–A for clean diffs and commits.',
    tags: 'json sort keys canonical deterministic alphabetical diff',
    maxInputBytes: 400000, code: true,
    sample: '{"z":1,"a":{"d":4,"b":2,"c":3},"m":[3,1,2]}',
    modes: ['Sort A–Z (recursive)', 'Sort Z–A (recursive)', 'Top-level A–Z only', 'Sort A–Z (minified)'],
    placeholder: 'Paste JSON here to sort object keys…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const cmp = new Intl.Collator('en', { numeric: true }).compare;
  function sortNode(val, desc, recursive, depth) {
    if (depth > 32) throw new Error('JSON nesting exceeds the 32-level depth limit.');
    if (val === null || typeof val !== 'object') return val;
    if (Array.isArray(val)) return recursive ? val.map(x => sortNode(x, desc, true, depth + 1)) : val;
    const keys = Object.keys(val);
    for (const k of keys) if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
    keys.sort((a, b) => desc ? cmp(b, a) : cmp(a, b));
    const out = Object.create(null);
    for (const k of keys) {
      Object.defineProperty(out, k, {
        value: recursive ? sortNode(val[k], desc, true, depth + 1) : val[k],
        enumerable: true, writable: true, configurable: true
      });
    }
    return out;
  }
  function run(input, mode = 'Sort A–Z (recursive)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const desc = mode.includes('Z–A');
    const rec = !mode.includes('Top-level');
    const sorted = sortNode(data, desc, rec, 0);
    return assertOutput(JSON.stringify(sorted, null, mode.includes('minified') ? 0 : 2));
  }`,
    tests: `
test('sorts JSON keys recursively and blocks prototype pollution and deep nesting', () => {
  assert.equal(run('{"b":1,"a":{"y":2,"x":1}}', 'Sort A–Z (minified)'), '{"a":{"x":1,"y":2},"b":1}');
  assert.deepEqual(Object.keys(JSON.parse(run('{"a":1,"b":2}', 'Sort Z–A (recursive)'))), ['b', 'a']);
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
  assert.throws(() => run('['.repeat(40) + '1' + ']'.repeat(40)), /32-level depth limit/);
});`
  },
  {
    rank: 191, id: 'json-escape', name: 'JSON string escape', category: 'Data & Web', icon: 'braces',
    description: 'Escape raw text into a valid JSON string literal or unescape back to plain text.',
    tags: 'json string escape unescape quotes newlines serialize',
    maxInputBytes: 400000, code: true,
    sample: 'Line 1\n"Quoted" & path\\to\\file\t🚀',
    modes: ['Escape (with quotes)', 'Escape (inner only)', 'Unescape JSON string'],
    placeholder: 'Paste plain text or an escaped JSON string…',
    body: `
  function run(input, mode = 'Escape (with quotes)') {
    assertInput(input);
    if (mode === 'Unescape JSON string') {
      const trimmed = input.trim();
      if (!trimmed) return '';
      const candidate = trimmed.startsWith('"') && trimmed.endsWith('"') ? trimmed : '"' + trimmed + '"';
      try {
        const val = JSON.parse(candidate);
        if (typeof val !== 'string') throw new Error();
        return val;
      } catch {
        throw new Error('Invalid escaped JSON string. Check backslashes and quotes.');
      }
    }
    const escaped = JSON.stringify(input);
    return assertOutput(mode === 'Escape (inner only)' ? escaped.slice(1, -1) : escaped);
  }`,
    tests: `
test('escapes and unescapes JSON strings preserving quotes, backslashes, and emoji', () => {
  const raw = 'a\\n"b"\\\\c 🚀';
  const esc = run(raw, 'Escape (with quotes)');
  assert.equal(esc, JSON.stringify(raw));
  assert.equal(run(esc, 'Unescape JSON string'), raw);
  assert.equal(run(run(raw, 'Escape (inner only)'), 'Unescape JSON string'), raw);
  assert.throws(() => run('"bad\\\\q"', 'Unescape JSON string'), /Invalid escaped JSON string/);
});`
  },
  {
    rank: 192, id: 'json-to-ts', name: 'JSON to TypeScript types', category: 'Data & Web', icon: 'code',
    description: 'Infer TypeScript interfaces or type aliases locally from sample JSON payloads.',
    tags: 'json typescript interface type codegen schema ts',
    maxInputBytes: 200000, code: true,
    sample: '{"id":1,"name":"MMT","offline":true,"tags":["local","fast"],"meta":{"tier":1}}',
    modes: ['TypeScript interfaces', 'Type aliases', 'Readonly interfaces'],
    placeholder: 'Paste a JSON object or array to generate TypeScript types…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function pascal(s) {
    const clean = s.replace(/[^A-Za-z0-9]+/g, ' ').trim();
    if (!clean) return 'Item';
    const out = clean.split(/\\s+/).map(w => w[0].toUpperCase() + w.slice(1)).join('');
    return /^[0-9]/.test(out) ? 'T' + out : out;
  }
  function run(input, mode = 'TypeScript interfaces') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const defs = [];
    const usedNames = new Set();
    const ro = mode === 'Readonly interfaces' ? 'readonly ' : '';
    const useType = mode === 'Type aliases';

    function uniqName(base) {
      let name = pascal(base), i = 2;
      while (usedNames.has(name)) name = pascal(base) + i++;
      usedNames.add(name);
      return name;
    }
    function infer(val, hint, depth) {
      if (depth > 32) throw new Error('JSON nesting exceeds the 32-level depth limit.');
      if (val === null) return 'null';
      if (typeof val !== 'object') return typeof val;
      if (Array.isArray(val)) {
        if (!val.length) return 'unknown[]';
        const types = [...new Set(val.map(v => infer(v, hint.replace(/s$/i, '') || 'Item', depth + 1)))];
        const inner = types.length === 1 ? types[0] : '(' + types.join(' | ') + ')';
        return inner + '[]';
      }
      const name = uniqName(hint);
      const props = [];
      for (const k of Object.keys(val)) {
        if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
        const propName = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
        props.push('  ' + ro + propName + ': ' + infer(val[k], k, depth + 1) + ';');
      }
      const body = props.length ? '{\\n' + props.join('\\n') + '\\n}' : '{}';
      defs.push(useType ? 'export type ' + name + ' = ' + body + ';' : 'export interface ' + name + ' ' + body);
      return name;
    }

    const rootType = infer(data, 'Root', 0);
    if (!defs.length) return 'export type Root = ' + rootType + ';';
    if (Array.isArray(data)) defs.push('export type Root = ' + rootType + ';');
    return assertOutput(defs.reverse().join('\\n\\n'));
  }`,
    tests: `
test('infers TypeScript interfaces, readonly interfaces, and type aliases safely', () => {
  const ts = run('{"id":1,"tags":["a"],"meta":{"ok":true}}', 'TypeScript interfaces');
  assert.ok(ts.includes('export interface Root'));
  assert.ok(ts.includes('id: number;'));
  assert.ok(ts.includes('tags: string[];'));
  assert.ok(ts.includes('export interface Meta'));
  assert.ok(run('{"a":1}', 'Readonly interfaces').includes('readonly a: number;'));
  assert.throws(() => run('{"__proto__":{"x":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 193, id: 'ndjson-json', name: 'NDJSON & JSON Lines converter', category: 'Data & Web', icon: 'braces',
    description: 'Convert NDJSON / JSON Lines streams to JSON arrays and back locally.',
    tags: 'ndjson jsonl json lines stream logs array convert',
    maxInputBytes: 400000, code: true,
    sample: '{"id":1,"event":"open"}\n{"id":2,"event":"run"}\n{"id":3,"event":"copy"}',
    modes: ['NDJSON to JSON array', 'JSON array to NDJSON', 'Validate NDJSON'],
    placeholder: 'Paste NDJSON lines or a JSON array…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function checkKeys(v, d) {
    if (d > 32) throw new Error('JSON nesting exceeds the 32-level depth limit.');
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) { for (const x of v) checkKeys(x, d + 1); return; }
    for (const k of Object.keys(v)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      checkKeys(v[k], d + 1);
    }
  }
  function run(input, mode = 'NDJSON to JSON array') {
    assertInput(input);
    const clean = input.replace(/^\\uFEFF/, '').replace(/\\r\\n?/g, '\\n').trim();
    if (!clean) return '';
    if (mode === 'JSON array to NDJSON') {
      let arr;
      try { arr = JSON.parse(clean); } catch { throw new Error('Invalid JSON array.'); }
      if (!Array.isArray(arr)) throw new Error('JSON root must be an array.');
      checkKeys(arr, 0);
      return assertOutput(arr.map(x => JSON.stringify(x)).join('\\n'));
    }
    const lines = clean.split('\\n').filter(l => l.trim());
    const items = [];
    for (let i = 0; i < lines.length; i++) {
      let parsed;
      try { parsed = JSON.parse(lines[i]); } catch { throw new Error('Invalid JSON on line ' + (i + 1) + '.'); }
      checkKeys(parsed, 0);
      items.push(parsed);
    }
    if (mode === 'Validate NDJSON') {
      return 'Valid NDJSON\\nRecords: ' + items.length.toLocaleString() + '\\nSize: ' + enc.encode(input).length.toLocaleString() + ' bytes';
    }
    return assertOutput(JSON.stringify(items, null, 2));
  }`,
    tests: `
test('converts NDJSON to JSON array, back to NDJSON, and validates line errors', () => {
  const nd = '{"a":1}\\n{"a":2}';
  const arr = run(nd, 'NDJSON to JSON array');
  assert.deepEqual(JSON.parse(arr), [{ a: 1 }, { a: 2 }]);
  assert.equal(run(arr, 'JSON array to NDJSON'), nd);
  assert.match(run(nd, 'Validate NDJSON'), /Records: 2/);
  assert.throws(() => run('{"a":1}\\n{bad}'), /line 2/);
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 194, id: 'url-parser', name: 'URL parser & inspector', category: 'Data & Web', icon: 'link',
    description: 'Break down any URL into protocol, host, port, path, query parameters, and hash.',
    tags: 'url parse inspect host origin pathname protocol query hash',
    maxInputBytes: 16384, code: true,
    sample: 'https://mmt.pages.dev:443/tools/url-parser/?ref=local&tag=web#section',
    modes: ['Readable breakdown', 'JSON output'],
    placeholder: 'Paste a full URL (https://…)…',
    body: `
  function run(input, mode = 'Readable breakdown') {
    assertInput(input);
    const raw = input.trim();
    if (!raw) throw new Error('Enter a URL to inspect.');
    let u;
    try { u = new URL(raw); } catch { throw new Error('Enter a valid absolute URL including scheme (e.g. https://example.invalid/path).'); }
    const params = [];
    for (const [k, v] of u.searchParams.entries()) params.push([k, v]);
    if (mode === 'JSON output') {
      return JSON.stringify({
        href: u.href, protocol: u.protocol, origin: u.origin,
        username: u.username, hostname: u.hostname, port: u.port,
        pathname: u.pathname, search: u.search, hash: u.hash,
        params
      }, null, 2);
    }
    const lines = [
      'Protocol: ' + u.protocol,
      'Origin:   ' + u.origin,
      'Hostname: ' + u.hostname,
      'Port:     ' + (u.port || '(default)'),
      'Pathname: ' + u.pathname,
      'Query:    ' + (u.search || '(none)'),
      'Hash:     ' + (u.hash || '(none)')
    ];
    if (params.length) {
      lines.push('', 'Query parameters (' + params.length + '):');
      for (const [k, v] of params) lines.push('  ' + k + ' = ' + v);
    }
    return lines.join('\\n');
  }`,
    tests: `
test('parses URL components and query parameters accurately', () => {
  const out = run('https://example.invalid:8443/a/b?x=1&y=two#top');
  assert.match(out, /Hostname: example\\.invalid/);
  assert.match(out, /Port:\\s+8443/);
  assert.match(out, /Pathname: \\/a\\/b/);
  assert.equal(JSON.parse(run('https://example.invalid/p', 'JSON output')).pathname, '/p');
  assert.throws(() => run('not a url'), /valid absolute URL/);
});`
  },
  {
    rank: 195, id: 'utm-builder', name: 'UTM link builder', category: 'Data & Web', icon: 'link',
    description: 'Build clean UTM campaign links or inspect existing UTM parameters locally.',
    tags: 'utm campaign url builder marketing source medium analytics',
    maxInputBytes: 16384, code: true,
    sample: 'url=https://mmt.pages.dev/\nsource=newsletter\nmedium=email\ncampaign=wave4_launch\ncontent=hero_link',
    modes: ['Build UTM URL', 'Inspect UTM parameters'],
    placeholder: 'key=value lines (url, source, medium, campaign, term, content) or full URL…',
    body: `
  const UTM_KEYS = ['source', 'medium', 'campaign', 'term', 'content', 'id'];
  function run(input, mode = 'Build UTM URL') {
    assertInput(input);
    const raw = input.trim();
    if (!raw) throw new Error('Enter URL and UTM fields.');
    if (mode === 'Inspect UTM parameters') {
      let u;
      try { u = new URL(raw); } catch { throw new Error('Enter a valid URL to inspect UTM parameters.'); }
      const lines = ['Base URL: ' + u.origin + u.pathname];
      let found = 0;
      for (const k of UTM_KEYS) {
        const v = u.searchParams.get('utm_' + k);
        if (v !== null) { lines.push(('utm_' + k + ':').padEnd(14) + v); found++; }
      }
      if (!found) lines.push('No UTM parameters found.');
      return lines.join('\\n');
    }
    const map = new Map();
    for (const line of raw.replace(/\\r\\n?/g, '\\n').split('\\n')) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const eq = t.indexOf('=');
      if (eq === -1) throw new Error('Use "key=value" lines (e.g. url=https://example.invalid/).');
      map.set(t.slice(0, eq).trim().toLowerCase().replace(/^utm_/, ''), t.slice(eq + 1).trim());
    }
    const base = map.get('url');
    if (!base) throw new Error('Include a "url=https://..." line.');
    let u;
    try { u = new URL(base); } catch { throw new Error('Invalid base URL.'); }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('Base URL must use http:// or https://.');
    for (const k of UTM_KEYS) {
      const v = map.get(k);
      if (v) u.searchParams.set('utm_' + k, v);
    }
    return u.toString();
  }`,
    tests: `
test('builds encoded UTM links and inspects UTM parameters cleanly', () => {
  const link = run('url=https://example.invalid/post\\nsource=docs\\nmedium=web\\ncampaign=spring sale');
  assert.equal(link, 'https://example.invalid/post?utm_source=docs&utm_medium=web&utm_campaign=spring+sale');
  assert.match(run(link, 'Inspect UTM parameters'), /utm_campaign:\\s*spring sale/);
  assert.throws(() => run('url=javascript:alert(1)'), /http:\\/\\/ or https:\\/\\//);
});`
  },
  {
    rank: 196, id: 'robots-txt-gen', name: 'robots.txt generator', category: 'Data & Web', icon: 'code',
    description: 'Generate clean robots.txt files for static sites, sitemaps, and crawler rules.',
    tags: 'robots txt seo crawler sitemap allow disallow bot',
    maxInputBytes: 16384, code: true,
    sample: 'sitemap=https://example.invalid/sitemap.xml\ndisallow=/admin/\ndisallow=/drafts/\ndelay=5',
    modes: ['Standard robots.txt', 'Block AI training bots', 'Disallow all crawlers'],
    placeholder: 'Optional key=value lines: sitemap=..., disallow=/path, allow=/path, agent=*, delay=N…',
    body: `
  const AI_BOTS = ['GPTBot', 'CCBot', 'Google-Extended', 'ClaudeBot', 'Bytespider'];
  function cleanToken(s) { return s.replace(/[\\r\\n]+/g, '').trim(); }
  function run(input, mode = 'Standard robots.txt') {
    assertInput(input);
    const allows = [], disallows = [], sitemaps = [];
    let agent = '*', delay = '';
    for (const line of input.replace(/\\r\\n?/g, '\\n').split('\\n')) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const eq = t.indexOf('=');
      if (eq === -1) continue;
      const k = t.slice(0, eq).trim().toLowerCase();
      const v = cleanToken(t.slice(eq + 1));
      if (!v) continue;
      if (k === 'agent' || k === 'user-agent') agent = v;
      else if (k === 'allow') allows.push(v);
      else if (k === 'disallow') disallows.push(v);
      else if (k === 'sitemap') {
        if (!/^https?:\\/\\//i.test(v)) throw new Error('Sitemap must start with http:// or https://.');
        sitemaps.push(v);
      } else if (k === 'delay' || k === 'crawl-delay') {
        if (!/^\\d+$/.test(v)) throw new Error('Crawl-delay must be a non-negative integer.');
        delay = v;
      }
    }
    const out = ['User-agent: ' + agent];
    if (mode === 'Disallow all crawlers') {
      out.push('Disallow: /');
    } else {
      for (const a of allows) out.push('Allow: ' + a);
      if (!allows.length && !disallows.length) out.push('Allow: /');
      for (const d of disallows) out.push('Disallow: ' + d);
      if (delay) out.push('Crawl-delay: ' + delay);
      if (mode === 'Block AI training bots') {
        for (const bot of AI_BOTS) out.push('', 'User-agent: ' + bot, 'Disallow: /');
      }
    }
    if (sitemaps.length) {
      out.push('');
      for (const sm of sitemaps) out.push('Sitemap: ' + sm);
    }
    return out.join('\\n');
  }`,
    tests: `
test('generates valid robots.txt rules with sitemap and AI crawler presets', () => {
  const r = run('sitemap=https://example.invalid/sitemap.xml\\ndisallow=/private/');
  assert.ok(r.includes('User-agent: *\\nDisallow: /private/'));
  assert.ok(r.includes('Sitemap: https://example.invalid/sitemap.xml'));
  assert.ok(run('', 'Block AI training bots').includes('User-agent: GPTBot'));
  assert.throws(() => run('sitemap=ftp://bad'), /http:\\/\\/ or https:\\/\\//);
});`
  },
  {
    rank: 197, id: 'meta-tags-gen', name: 'HTML meta tags generator', category: 'Data & Web', icon: 'code',
    description: 'Generate properly escaped SEO, Open Graph, and Twitter Card HTML meta tags.',
    tags: 'meta tags seo open graph og twitter card html head',
    maxInputBytes: 16384, code: true,
    sample: 'title=MMT — Offline Microtools\ndescription=Fast, private browser tools with zero network tracking.\nurl=https://mmt.pages.dev/\nimage=https://mmt.pages.dev/og.png',
    modes: ['SEO + Open Graph + Twitter', 'Minimal SEO only', 'Open Graph only'],
    placeholder: 'key=value lines: title, description, url, image, site, theme_color…',
    body: `
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function run(input, mode = 'SEO + Open Graph + Twitter') {
    assertInput(input);
    const m = new Map();
    for (const line of input.replace(/\\r\\n?/g, '\\n').split('\\n')) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const eq = t.indexOf('=');
      if (eq === -1) throw new Error('Use "key=value" lines (e.g. title=My Page).');
      m.set(t.slice(0, eq).trim().toLowerCase(), t.slice(eq + 1).trim());
    }
    const title = m.get('title') || '';
    const desc = m.get('description') || '';
    const url = m.get('url') || '';
    const image = m.get('image') || '';
    if (!title && !desc) throw new Error('Include at least a "title=..." or "description=..." line.');
    for (const u of [url, image].filter(Boolean)) {
      if (!/^https?:\\/\\//i.test(u)) throw new Error('URLs must start with http:// or https://.');
    }
    const tags = [];
    if (mode !== 'Open Graph only') {
      if (title) tags.push('<title>' + esc(title) + '</title>');
      if (desc) tags.push('<meta name="description" content="' + esc(desc) + '">');
      if (url) tags.push('<link rel="canonical" href="' + esc(url) + '">');
      if (m.get('theme_color')) tags.push('<meta name="theme-color" content="' + esc(m.get('theme_color')) + '">');
    }
    if (mode !== 'Minimal SEO only') {
      tags.push('<meta property="og:type" content="website">');
      if (title) tags.push('<meta property="og:title" content="' + esc(title) + '">');
      if (desc) tags.push('<meta property="og:description" content="' + esc(desc) + '">');
      if (url) tags.push('<meta property="og:url" content="' + esc(url) + '">');
      if (image) tags.push('<meta property="og:image" content="' + esc(image) + '">');
    }
    if (mode === 'SEO + Open Graph + Twitter') {
      tags.push('<meta name="twitter:card" content="' + (image ? 'summary_large_image' : 'summary') + '">');
      if (title) tags.push('<meta name="twitter:title" content="' + esc(title) + '">');
      if (desc) tags.push('<meta name="twitter:description" content="' + esc(desc) + '">');
      if (image) tags.push('<meta name="twitter:image" content="' + esc(image) + '">');
    }
    return tags.join('\\n');
  }`,
    tests: `
test('generates escaped SEO, OG, and Twitter meta tags without attribute injection', () => {
  const out = run('title=A & "B" <tag>\\ndescription=Fast\\nurl=https://example.invalid/');
  assert.ok(out.includes('<title>A &amp; &quot;B&quot; &lt;tag&gt;</title>'));
  assert.ok(out.includes('og:title'));
  assert.ok(out.includes('twitter:card'));
  assert.throws(() => run('title=X\\nurl=javascript:alert(1)'), /http:\\/\\/ or https:\\/\\//);
});`
  },
  {
    rank: 198, id: 'sitemap-xml-gen', name: 'sitemap.xml generator', category: 'Data & Web', icon: 'code',
    description: 'Generate valid XML sitemaps from a list of URLs with strict escaping.',
    tags: 'sitemap xml seo urls generator google crawler',
    maxInputBytes: 200000, code: true,
    sample: 'https://example.invalid/\nhttps://example.invalid/tools/json/\nhttps://example.invalid/tools/yaml-json/',
    modes: ['Minimal sitemap.xml', 'With changefreq & priority'],
    placeholder: 'Paste one https:// URL per line (optional ", YYYY-MM-DD" date)…',
    body: `
  function escXml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }
  function run(input, mode = 'Minimal sitemap.xml') {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter at least one http:// or https:// URL.');
    const seen = new Set();
    const entries = [];
    for (let i = 0; i < lines.length; i++) {
      const [rawUrl, rawDate] = lines[i].split(',').map(s => s.trim());
      let u;
      try { u = new URL(rawUrl); } catch { throw new Error('Invalid URL on line ' + (i + 1) + ': ' + rawUrl); }
      if (u.protocol !== 'http:' && u.protocol !== 'https:') {
        throw new Error('Line ' + (i + 1) + ': only http:// and https:// URLs are allowed.');
      }
      const href = u.toString();
      if (seen.has(href)) continue;
      seen.add(href);
      const parts = ['  <url>', '    <loc>' + escXml(href) + '</loc>'];
      if (rawDate) {
        if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(rawDate)) throw new Error('Invalid date "' + rawDate + '" on line ' + (i + 1) + '. Use YYYY-MM-DD.');
        parts.push('    <lastmod>' + rawDate + '</lastmod>');
      }
      if (mode === 'With changefreq & priority') {
        parts.push('    <changefreq>weekly</changefreq>', '    <priority>' + (entries.length === 0 ? '1.0' : '0.8') + '</priority>');
      }
      parts.push('  </url>');
      entries.push(parts.join('\\n'));
    }
    return assertOutput('<?xml version="1.0" encoding="UTF-8"?>\\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\\n' + entries.join('\\n') + '\\n</urlset>');
  }`,
    tests: `
test('generates deduplicated XML-escaped sitemap.xml and rejects unsafe schemes', () => {
  const xml = run('https://example.invalid/?a=1&b=2, 2026-01-15\\nhttps://example.invalid/?a=1&b=2');
  assert.ok(xml.includes('<loc>https://example.invalid/?a=1&amp;b=2</loc>'));
  assert.ok(xml.includes('<lastmod>2026-01-15</lastmod>'));
  assert.equal((xml.match(/<url>/g) || []).length, 1);
  assert.throws(() => run('javascript:alert(1)'), /http:\\/\\/ and https:\\/\\//);
});`
  },
  {
    rank: 199, id: 'csp-builder', name: 'CSP header builder & auditor', category: 'Data & Web', icon: 'code',
    description: 'Build strict Content-Security-Policy headers or audit a policy for unsafe tokens.',
    tags: 'csp content security policy header audit xss strict',
    maxInputBytes: 32768, code: true,
    sample: "default-src: 'none'\nscript-src: 'self'\nstyle-src: 'self'\nimg-src: 'self' blob:\nconnect-src: 'none'\nframe-ancestors: 'none'",
    modes: ['Build single-line CSP', 'Audit existing CSP', 'Strict offline preset'],
    placeholder: 'Build: directive: values (one per line) · Audit: paste full CSP header…',
    body: `
  const DIR_RE = /^[a-z][a-z0-9-]*$/;
  const RISKY = [
    ["'unsafe-inline'", 'Allows inline scripts/styles (XSS risk).'],
    ["'unsafe-eval'", 'Allows dynamic code evaluation.'],
    ['*', 'Wildcard allows loading resources from any origin.'],
    ['http:', 'Allows insecure unencrypted HTTP origins.'],
    ['data:', 'Allows data: URIs (dangerous in script-src/object-src).']
  ];
  function run(input, mode = 'Build single-line CSP') {
    assertInput(input);
    if (mode === 'Strict offline preset') {
      return "Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' blob:; worker-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
    }
    const raw = input.trim();
    if (!raw) throw new Error('Enter CSP directives to build or audit.');
    if (mode === 'Audit existing CSP') {
      const cleaned = raw.replace(/^content-security-policy\\s*:/i, '').trim();
      const parts = cleaned.split(';').map(s => s.trim()).filter(Boolean);
      const dirs = new Map();
      const warnings = [];
      for (const p of parts) {
        const toks = p.split(/\\s+/);
        const name = toks[0].toLowerCase();
        const vals = toks.slice(1);
        if (dirs.has(name)) warnings.push('Duplicate directive "' + name + '" (browsers ignore duplicates).');
        dirs.set(name, vals);
        for (const [tok, why] of RISKY) {
          if (vals.includes(tok)) warnings.push(name + ' contains ' + tok + ' — ' + why);
        }
      }
      if (!dirs.has('default-src')) warnings.push('Missing default-src fallback directive.');
      if (!dirs.has('frame-ancestors')) warnings.push('Missing frame-ancestors (clickjacking protection).');
      if (!dirs.has('base-uri')) warnings.push('Missing base-uri (base-tag injection protection).');
      const lines = ['Directives parsed: ' + dirs.size, 'Status: ' + (warnings.length ? warnings.length + ' finding(s)' : 'Strong strict baseline')];
      if (warnings.length) lines.push('', ...warnings.map((w, i) => (i + 1) + '. ' + w));
      return lines.join('\\n');
    }
    const out = [];
    for (const line of raw.replace(/\\r\\n?/g, '\\n').split('\\n')) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const sep = t.indexOf(':') !== -1 ? t.indexOf(':') : t.search(/\\s/);
      if (sep === -1) throw new Error('Provide directive and value on line: ' + t);
      const dir = t.slice(0, sep).trim().toLowerCase();
      const val = t.slice(sep + 1).trim().replace(/;+$/, '');
      if (!DIR_RE.test(dir) || !val) throw new Error('Invalid CSP directive "' + dir + '".');
      out.push(dir + ' ' + val.replace(/\\s+/g, ' '));
    }
    if (!out.length) throw new Error('Add at least one CSP directive.');
    return out.join('; ');
  }`,
    tests: `
test('builds strict CSP header and audits unsafe tokens cleanly', () => {
  const built = run("default-src: 'none'\\nscript-src: 'self'");
  assert.equal(built, "default-src 'none'; script-src 'self'");
  const audit = run("default-src *; script-src 'unsafe-inline' 'unsafe-eval'", 'Audit existing CSP');
  assert.match(audit, /unsafe-inline/);
  assert.match(audit, /unsafe-eval/);
  assert.match(audit, /Wildcard/);
  assert.match(run('', 'Strict offline preset'), /connect-src 'none'/);
});`
  },
  {
    rank: 200, id: 'css-gradient', name: 'CSS gradient generator', category: 'Data & Web', icon: 'eye',
    description: 'Generate linear, radial, and conic CSS gradient rules from angles and stops.',
    tags: 'css gradient linear radial conic color stops background',
    maxInputBytes: 8192, code: true,
    sample: '135deg, #2557DB 0%, #6B4CE6 50%, #176B50 100%',
    modes: ['Linear gradient', 'Radial gradient', 'Conic gradient', 'Repeating linear'],
    placeholder: 'angle (optional), color stops separated by commas (e.g. 90deg, #2557DB, #176B50)…',
    body: `
  const COLOR_RE = /^(?:#[0-9a-f]{3,8}|rgba?\\([^)]+\\)|hsla?\\([^)]+\\)|[a-z]+)(?:\\s+\\d+(?:\\.\\d+)?(?:%|px|deg))?$/i;
  function run(input, mode = 'Linear gradient') {
    assertInput(input);
    const parts = input.split(',').map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) throw new Error('Enter at least two color stops separated by commas (e.g. 135deg, #2557DB, #176B50).');
    let angle = '135deg';
    let stops = parts;
    if (/^(?:-?\\d+(?:\\.\\d+)?(?:deg|turn|rad)|to\\s+(?:top|bottom|left|right)(?:\\s+(?:top|bottom|left|right))?)$/i.test(parts[0])) {
      angle = parts[0];
      stops = parts.slice(1);
    }
    if (stops.length < 2) throw new Error('Provide at least two color stops after the angle.');
    for (const s of stops) {
      if (!COLOR_RE.test(s)) throw new Error('Invalid color stop "' + s + '". Use hex, rgb(), hsl(), or named colors.');
    }
    const stopStr = stops.join(', ');
    let fn;
    if (mode === 'Radial gradient') fn = 'radial-gradient(circle, ' + stopStr + ')';
    else if (mode === 'Conic gradient') fn = 'conic-gradient(from ' + (/deg|turn|rad/i.test(angle) ? angle : '0deg') + ', ' + stopStr + ')';
    else if (mode === 'Repeating linear') fn = 'repeating-linear-gradient(' + angle + ', ' + stopStr + ')';
    else fn = 'linear-gradient(' + angle + ', ' + stopStr + ')';
    return 'background-color: ' + stops[0].split(/\\s+/)[0] + ';\\nbackground-image: ' + fn + ';';
  }`,
    tests: `
test('generates linear, radial, and conic CSS gradients with fallback background', () => {
  const lin = run('90deg, #2557DB 0%, #176B50 100%', 'Linear gradient');
  assert.ok(lin.includes('linear-gradient(90deg, #2557DB 0%, #176B50 100%)'));
  assert.ok(run('#000, #fff', 'Radial gradient').includes('radial-gradient(circle, #000, #fff)'));
  assert.throws(() => run('#fff'), /at least two color stops/);
});`
  },
  {
    rank: 201, id: 'css-box-shadow', name: 'CSS box-shadow generator', category: 'Data & Web', icon: 'eye',
    description: 'Build multi-layer CSS box-shadow declarations from offset, blur, spread, and color.',
    tags: 'css box shadow elevation drop shadow inset generator',
    maxInputBytes: 8192, code: true,
    sample: '0 2 6 -1 rgba(17,24,39,0.08)\n0 10 24 -4 rgba(17,24,39,0.14)',
    modes: ['Custom layers (x y blur spread color)', 'Subtle card preset', 'Floating dialog preset'],
    placeholder: 'One shadow per line: x y blur spread color [inset] (px assumed for numbers)…',
    body: `
  function px(v, name) {
    if (/^-?\\d+(?:\\.\\d+)?(?:px|rem|em)?$/i.test(v)) return /[a-z]/i.test(v) ? v : (Number(v) === 0 ? '0' : v + 'px');
    throw new Error('Invalid ' + name + ' value "' + v + '".');
  }
  function run(input, mode = 'Custom layers (x y blur spread color)') {
    assertInput(input);
    if (mode === 'Subtle card preset') {
      return 'box-shadow: 0 1px 3px rgba(17, 24, 39, 0.08), 0 1px 2px rgba(17, 24, 39, 0.04);';
    }
    if (mode === 'Floating dialog preset') {
      return 'box-shadow: 0 12px 32px -4px rgba(17, 24, 39, 0.18), 0 4px 10px -2px rgba(17, 24, 39, 0.08);';
    }
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter at least one shadow layer: x y blur spread color');
    const layers = lines.map((line, i) => {
      const toks = line.split(/\\s+/);
      if (toks.length < 5) throw new Error('Line ' + (i + 1) + ': provide "x y blur spread color [inset]".');
      const inset = toks[toks.length - 1].toLowerCase() === 'inset';
      const color = (inset ? toks.slice(4, -1) : toks.slice(4)).join(' ');
      if (!color) throw new Error('Line ' + (i + 1) + ': missing shadow color.');
      return (inset ? 'inset ' : '') + [px(toks[0], 'x'), px(toks[1], 'y'), px(toks[2], 'blur'), px(toks[3], 'spread'), color].join(' ');
    });
    return 'box-shadow:\\n  ' + layers.join(',\\n  ') + ';';
  }`,
    tests: `
test('generates single, layered, inset, and preset CSS box-shadow declarations', () => {
  const out = run('0 4 12 0 #00000022 inset');
  assert.ok(out.includes('inset 0 4px 12px 0 #00000022'));
  assert.ok(run('', 'Subtle card preset').startsWith('box-shadow:'));
  assert.throws(() => run('0 4'), /provide "x y blur spread color/);
});`
  },
  {
    rank: 202, id: 'css-clamp', name: 'CSS fluid clamp() calculator', category: 'Data & Web', icon: 'code',
    description: 'Calculate responsive CSS clamp(min, preferred, max) rules between two viewports.',
    tags: 'css clamp fluid typography responsive vw rem calculator',
    maxInputBytes: 2048, code: true,
    sample: '16, 32, 360, 1280',
    modes: ['REM output (16px root)', 'PX output', 'CSS variable snippet'],
    placeholder: 'minPx, maxPx, minViewportPx, maxViewportPx (e.g. 16, 32, 360, 1280)…',
    body: `
  function n4(x) { const v = Number(x.toFixed(4)); return Object.is(v, -0) ? 0 : v; }
  function run(input, mode = 'REM output (16px root)') {
    assertInput(input);
    const nums = input.split(/[\\s,;]+/).filter(Boolean).map(Number);
    if (nums.length < 4 || nums.slice(0, 4).some(n => !Number.isFinite(n))) {
      throw new Error('Enter 4 numbers: minPx, maxPx, minViewportPx, maxViewportPx (e.g. 16, 32, 360, 1280).');
    }
    const [minPx, maxPx, minVw, maxVw] = nums;
    if (minVw <= 0 || maxVw <= minVw) throw new Error('maxViewportPx must be greater than minViewportPx (> 0).');
    if (minPx < 0 || maxPx < 0 || minPx === maxPx) throw new Error('minPx and maxPx must be non-negative and distinct.');
    const rootPx = nums[4] && Number.isFinite(nums[4]) && nums[4] > 0 ? nums[4] : 16;
    const slope = (maxPx - minPx) / (maxVw - minVw);
    const yIntPx = minPx - slope * minVw;
    const vwPart = n4(slope * 100) + 'vw';
    const lo = Math.min(minPx, maxPx), hi = Math.max(minPx, maxPx);
    let expr;
    if (mode === 'PX output') {
      const sign = yIntPx >= 0 ? ' + ' : ' - ';
      expr = 'clamp(' + n4(lo) + 'px, ' + n4(Math.abs(yIntPx)) + 'px' + (slope >= 0 ? ' + ' : ' - ') + n4(Math.abs(slope * 100)) + 'vw, ' + n4(hi) + 'px)';
      if (yIntPx < 0) expr = 'clamp(' + n4(lo) + 'px, ' + vwPart + sign + n4(Math.abs(yIntPx)) + 'px, ' + n4(hi) + 'px)';
    } else {
      const yRem = yIntPx / rootPx;
      const mid = yRem >= 0 ? n4(yRem) + 'rem + ' + vwPart : vwPart + ' - ' + n4(Math.abs(yRem)) + 'rem';
      expr = 'clamp(' + n4(lo / rootPx) + 'rem, ' + mid + ', ' + n4(hi / rootPx) + 'rem)';
    }
    if (mode === 'CSS variable snippet') {
      return ':root {\\n  --fluid-size: ' + expr + ';\\n}';
    }
    return 'font-size: ' + expr + ';\\n/* Viewport: ' + minVw + 'px (' + minPx + 'px) -> ' + maxVw + 'px (' + maxPx + 'px) */';
  }`,
    tests: `
test('computes accurate fluid CSS clamp() in REM and PX', () => {
  const rem = run('16, 32, 320, 1280', 'REM output (16px root)');
  assert.ok(rem.includes('clamp(1rem,'));
  assert.ok(rem.includes('2rem)'));
  assert.ok(run('16, 32, 320, 1280', 'CSS variable snippet').includes('--fluid-size: clamp('));
  assert.throws(() => run('16, 32, 1280, 320'), /greater than minViewportPx/);
});`
  },
  {
    rank: 203, id: 'color-palette', name: 'Color palette generator', category: 'Data & Web', icon: 'eye',
    description: 'Generate 10-step tint/shade scales and harmonious color schemes from any HEX.',
    tags: 'color palette shades tints complementary analogous triadic css',
    maxInputBytes: 1024, code: true,
    sample: '#2557DB',
    modes: ['Tints & shades (100–900)', 'Color harmonies', 'CSS custom properties'],
    placeholder: 'Enter a 3- or 6-digit hex color (e.g. #2557DB)…',
    body: `
  function hexToRgb(str) {
    let h = str.trim().replace(/^#/, '');
    if (h.length === 3) h = h.replace(/./g, c => c + c);
    if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error('Enter a valid 3- or 6-digit hex color such as #2557DB.');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgbToHex(r, g, b) {
    const c = x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0');
    return ('#' + c(r) + c(g) + c(b)).toUpperCase();
  }
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    let h = 0, s = 0;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? ((b - r) / d + 2) : ((r - g) / d + 4);
      h *= 60;
    }
    return [h, s, l];
  }
  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) [r, g, b] = [c, x, 0];
    else if (h < 120) [r, g, b] = [x, c, 0];
    else if (h < 180) [r, g, b] = [0, c, x];
    else if (h < 240) [r, g, b] = [0, x, c];
    else if (h < 300) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }
  function run(input, mode = 'Tints & shades (100–900)') {
    assertInput(input);
    const [r, g, b] = hexToRgb(input);
    const [h, s, l] = rgbToHsl(r, g, b);
    const steps = [[100,0.92],[200,0.82],[300,0.70],[400,0.58],[500,l],[600,l*0.82],[700,l*0.64],[800,l*0.46],[900,l*0.30]];
    if (mode === 'Color harmonies') {
      return [
        'Base:             ' + rgbToHex(r, g, b),
        'Complementary:    ' + hslToHex(h + 180, s, l),
        'Analogous (-30°): ' + hslToHex(h - 30, s, l),
        'Analogous (+30°): ' + hslToHex(h + 30, s, l),
        'Triadic (+120°):  ' + hslToHex(h + 120, s, l),
        'Triadic (+240°):  ' + hslToHex(h + 240, s, l)
      ].join('\\n');
    }
    if (mode === 'CSS custom properties') {
      return ':root {\\n' + steps.map(([k, lv]) => '  --brand-' + k + ': ' + hslToHex(h, s, Math.min(0.96, Math.max(0.08, lv))) + ';').join('\\n') + '\\n}';
    }
    return steps.map(([k, lv]) => k + ': ' + hslToHex(h, s, Math.min(0.96, Math.max(0.08, lv)))).join('\\n');
  }`,
    tests: `
test('generates 9-step tint/shade palettes, harmonies, and CSS variables', () => {
  const scale = run('#2557DB', 'Tints & shades (100–900)');
  assert.equal(scale.split('\\n').length, 9);
  assert.match(run('#FF0000', 'Color harmonies'), /Complementary:\\s+#00FFFF/);
  assert.match(run('#2557DB', 'CSS custom properties'), /--brand-500:/);
  assert.throws(() => run('not-hex'), /valid 3- or 6-digit hex/);
});`
  },
  {
    rank: 204, id: 'hex-rgba-hsl', name: 'HEX, RGBA & HSLA converter', category: 'Data & Web', icon: 'eye',
    description: 'Convert CSS colors with alpha transparency across HEX, RGBA, and HSLA.',
    tags: 'color hex rgb rgba hsl hsla alpha transparency css convert',
    maxInputBytes: 1024, code: true,
    sample: 'rgba(37, 87, 219, 0.75)',
    modes: ['All formats', 'Blended on white & dark'],
    placeholder: 'Enter #RRGGBB, #RRGGBBAA, rgb(...), rgba(...), hsl(...), or hsla(…)…',
    body: `
  function parseColor(raw) {
    const s = raw.trim();
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(s);
    if (hex) {
      let h = hex[1];
      if (h.length <= 4) h = h.replace(/./g, c => c + c);
      return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16), h.length === 8 ? parseInt(h.slice(6,8),16) / 255 : 1];
    }
    const rgb = /^rgba?\\(\\s*(\\d+(?:\\.\\d+)?)\\s*[, ]\\s*(\\d+(?:\\.\\d+)?)\\s*[, ]\\s*(\\d+(?:\\.\\d+)?)(?:\\s*[,/]\\s*(\\d*(?:\\.\\d+)?%?))?\\s*\\)$/i.exec(s);
    if (rgb) {
      const r = Number(rgb[1]), g = Number(rgb[2]), b = Number(rgb[3]);
      const a = rgb[4] ? (rgb[4].endsWith('%') ? Number(rgb[4].slice(0,-1))/100 : Number(rgb[4])) : 1;
      if (r > 255 || g > 255 || b > 255 || a < 0 || a > 1) throw new Error('RGB channels must be 0–255 and alpha 0–1.');
      return [Math.round(r), Math.round(g), Math.round(b), a];
    }
    const hsl = /^hsla?\\(\\s*(-?\\d+(?:\\.\\d+)?)(?:deg)?\\s*[, ]\\s*(\\d+(?:\\.\\d+)?)%\\s*[, ]\\s*(\\d+(?:\\.\\d+)?)%(?:\\s*[,/]\\s*(\\d*(?:\\.\\d+)?%?))?\\s*\\)$/i.exec(s);
    if (hsl) {
      const h = ((Number(hsl[1]) % 360) + 360) % 360, sat = Number(hsl[2]) / 100, l = Number(hsl[3]) / 100;
      const a = hsl[4] ? (hsl[4].endsWith('%') ? Number(hsl[4].slice(0,-1))/100 : Number(hsl[4])) : 1;
      if (sat > 1 || l > 1 || a < 0 || a > 1) throw new Error('HSL saturation/lightness must be 0–100% and alpha 0–1.');
      const c = (1 - Math.abs(2 * l - 1)) * sat, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
      const [r, g, b] = h < 60 ? [c,x,0] : h < 120 ? [x,c,0] : h < 180 ? [0,c,x] : h < 240 ? [0,x,c] : h < 300 ? [x,0,c] : [c,0,x];
      return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255), a];
    }
    throw new Error('Enter a valid HEX, RGB(A), or HSL(A) color.');
  }
  function hex2(n) { return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0').toUpperCase(); }
  function run(input, mode = 'All formats') {
    assertInput(input);
    const [r, g, b, a] = parseColor(input);
    const aRound = Number(a.toFixed(3));
    if (mode === 'Blended on white & dark') {
      const blend = bg => '#' + [r, g, b].map((ch, i) => hex2(ch * a + bg[i] * (1 - a))).join('');
      return [
        'Original RGBA: rgba(' + r + ', ' + g + ', ' + b + ', ' + aRound + ')',
        'Over #FFFFFF:  ' + blend([255, 255, 255]),
        'Over #14161A:  ' + blend([20, 22, 26])
      ].join('\\n');
    }
    const rn = r/255, gn = g/255, bn = b/255, hi = Math.max(rn,gn,bn), lo = Math.min(rn,gn,bn), d = hi - lo, l = (hi + lo)/2;
    let h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = Math.round(((hi === rn ? (gn - bn)/d + (gn < bn ? 6 : 0) : hi === gn ? (bn - rn)/d + 2 : (rn - gn)/d + 4) * 60)) % 360; }
    const hex6 = '#' + hex2(r) + hex2(g) + hex2(b);
    const hex8 = hex6 + hex2(a * 255);
    return [
      'HEX:       ' + hex6,
      'HEX8:      ' + hex8,
      'RGBA:      rgba(' + r + ', ' + g + ', ' + b + ', ' + aRound + ')',
      'CSS RGB:   rgb(' + r + ' ' + g + ' ' + b + ' / ' + Math.round(a * 100) + '%)',
      'HSLA:      hsla(' + h + ', ' + Math.round(s * 100) + '%, ' + Math.round(l * 100) + '%, ' + aRound + ')'
    ].join('\\n');
  }`,
    tests: `
test('converts HEX8, RGBA, and HSLA colors accurately including alpha blending', () => {
  const out = run('#2557DB80');
  assert.match(out, /RGBA:\\s+rgba\\(37, 87, 219, 0\\.502\\)/);
  assert.match(run('hsl(120, 100%, 50%)'), /HEX:\\s+#00FF00/);
  assert.match(run('rgba(0, 0, 0, 0.5)', 'Blended on white & dark'), /Over #FFFFFF:\\s+#808080/);
  assert.throws(() => run('rgb(300, 0, 0)'), /0–255/);
});`
  },
  {
    rank: 205, id: 'svg-to-data-uri', name: 'SVG to Data URI encoder', category: 'Data & Web', icon: 'code',
    description: 'Encode safe SVG markup into compact CSS url() or Base64 Data URIs and decode back.',
    tags: 'svg data uri css background url base64 encode decode inline',
    maxInputBytes: 200000, code: true,
    sample: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#2557DB"/></svg>',
    modes: ['CSS url() (URL-encoded)', 'Raw Data URI', 'Base64 Data URI', 'Decode Data URI'],
    placeholder: 'Paste safe <svg> markup or a data:image/svg+xml URI…',
    body: `
  function encodeMiniSvg(svg) {
    return svg
      .replace(/\\s+/g, ' ')
      .replace(/> </g, '><')
      .trim()
      .replace(/"/g, "'")
      .replace(/%/g, '%25')
      .replace(/#/g, '%23')
      .replace(/</g, '%3C')
      .replace(/>/g, '%3E')
      .replace(/\\{/g, '%7B')
      .replace(/\\}/g, '%7D');
  }
  function run(input, mode = 'CSS url() (URL-encoded)') {
    assertInput(input);
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Paste <svg> markup or an SVG Data URI.');
    if (mode === 'Decode Data URI') {
      const m = /^(?:url\\(\\s*["']?)?data:image\\/svg\\+xml(?:;charset=[^;,]+)?(;base64)?,([^"')]+)(?:["']?\\s*\\))?$/i.exec(trimmed);
      if (!m) throw new Error('Enter a valid data:image/svg+xml Data URI.');
      if (m[1]) {
        try {
          const bytes = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0));
          return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        } catch { throw new Error('Invalid Base64 in SVG Data URI.'); }
      }
      try { return decodeURIComponent(m[2]); } catch { throw new Error('Malformed percent-encoding in SVG Data URI.'); }
    }
    if (!/<svg\\b/i.test(trimmed)) throw new Error('Input must contain an <svg> root element.');
    if (/<script\\b|\\bon[a-z]+\\s*=|javascript:/i.test(trimmed)) {
      throw new Error('Remove <script>, inline event handlers, and javascript: links before encoding (try MMT SVG Sanitizer first).');
    }
    if (mode === 'Base64 Data URI') {
      const bytes = enc.encode(trimmed);
      const b64 = btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
      return assertOutput('data:image/svg+xml;base64,' + b64);
    }
    const uri = 'data:image/svg+xml,' + encodeMiniSvg(trimmed);
    return assertOutput(mode === 'Raw Data URI' ? uri : 'background-image: url("' + uri + '");');
  }`,
    tests: `
test('encodes safe SVG to CSS url(), raw, and Base64 Data URIs, decodes back, and blocks scripts', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#2557DB"/></svg>';
  const raw = run(svg, 'Raw Data URI');
  assert.ok(raw.startsWith('data:image/svg+xml,%3Csvg'));
  assert.ok(run(svg, 'CSS url() (URL-encoded)').includes('background-image: url("data:image/svg+xml,'));
  const b64 = run(svg, 'Base64 Data URI');
  assert.equal(run(b64, 'Decode Data URI'), svg);
  assert.throws(() => run('<svg onload="alert(1)"></svg>'), /SVG Sanitizer/);
  assert.throws(() => run('<svg><script>x</script></svg>'), /SVG Sanitizer/);
});`
  }
];

const ALL_SPECS = [...TEXT_SPECS, ...DATA_SPECS];

export function generateAll(rootDir = ROOT_DIR) {
  const created = [];
  for (const spec of ALL_SPECS) {
    const catDir = CAT_DIR[spec.category];
    if (!catDir) throw new Error('Unknown category: ' + spec.category);
    const toolDir = path.join(rootDir, 'tools', catDir, spec.id);
    const meta = {
      id: spec.id,
      name: spec.name,
      category: spec.category,
      icon: spec.icon,
      description: spec.description,
      tags: spec.tags,
      rank: spec.rank,
      tier: 1,
      template: 'text',
      module: `./tools/${catDir}/${spec.id}/core.js`,
      route: `/tools/${spec.id}/`,
      maxInputBytes: spec.maxInputBytes,
      offline: true
    };
    writeLf(path.join(toolDir, 'meta.json'), JSON.stringify(meta, null, 2) + '\n');
    writeLf(path.join(toolDir, 'core.js'), buildCore(spec));
    writeLf(path.join(toolDir, 'core.test.js'), buildTest(spec));
    created.push(`tools/${catDir}/${spec.id}`);
  }
  return created;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const dirs = generateAll(ROOT_DIR);
  console.log(`Generated ${dirs.length} Wave 4 Text & Data tools (Ranks ${ALL_SPECS[0].rank}..${ALL_SPECS[ALL_SPECS.length - 1].rank}).`);
}


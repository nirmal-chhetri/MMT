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
    rank: 431, id: 'word-frequency', name: 'Word frequency counter', category: 'Text', icon: 'search',
    description: 'Count word occurrences and shares sorted by frequency or alphabetically.',
    tags: 'word frequency count occurrences histogram stats text',
    maxInputBytes: 400000, code: true,
    sample: 'Fast local tools stay fast when tools run local and offline.',
    modes: ['Most frequent first', 'Alphabetical', 'CSV (word,count,pct)'],
    placeholder: 'Paste text to analyze word frequencies…',
    body: `
  function run(input, mode = 'Most frequent first') {
    assertInput(input);
    const words = input.toLowerCase().match(/[\\p{L}\\p{N}]+(?:['’][\\p{L}\\p{N}]+)*/gu) || [];
    if (!words.length) return 'No words found.';
    const counts = new Map();
    for (const w of words) counts.set(w, (counts.get(w) || 0) + 1);
    const rows = [...counts.entries()];
    if (mode === 'Alphabetical') rows.sort((a, b) => a[0].localeCompare(b[0]));
    else rows.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    if (mode === 'CSV (word,count,pct)') {
      return assertOutput(['word,count,percent', ...rows.map(([w, c]) => w + ',' + c + ',' + ((c / words.length) * 100).toFixed(2))].join('\\n'));
    }
    const maxW = Math.min(24, Math.max(4, ...rows.map(([w]) => w.length)));
    const lines = ['Total words: ' + words.length + ' · Unique: ' + rows.length, ''];
    for (const [w, c] of rows) {
      lines.push(w.padEnd(maxW + 2) + String(c).padStart(5) + '  (' + ((c / words.length) * 100).toFixed(1) + '%)');
    }
    return assertOutput(lines.join('\\n'));
  }`,
    tests: `
test('counts word frequencies sorted by frequency, alphabetically, and as CSV', () => {
  const out = run('Apple banana apple cherry apple');
  assert.match(out, /Total words: 5 · Unique: 3/);
  assert.match(out, /apple\\s+3\\s+\\(60\\.0%\\)/);
  assert.equal(run('b a b', 'CSV (word,count,pct)'), 'word,count,percent\\nb,2,66.67\\na,1,33.33');
});`
  },
  {
    rank: 432, id: 'letter-frequency', name: 'Letter frequency analyzer', category: 'Text', icon: 'search',
    description: 'Analyze letter and character frequencies with percentages and bar charts.',
    tags: 'letter frequency character distribution cipher histogram',
    maxInputBytes: 400000, code: true,
    sample: 'Sphinx of black quartz, judge my vow!',
    modes: ['Letters only (case-insensitive)', 'All non-space characters', 'CSV (char,count,pct)'],
    placeholder: 'Paste text to analyze letter frequencies…',
    body: `
  function run(input, mode = 'Letters only (case-insensitive)') {
    assertInput(input);
    const chars = [];
    for (const ch of Array.from(input)) {
      if (mode === 'All non-space characters') {
        if (!/\\s/.test(ch)) chars.push(ch);
      } else if (/\\p{L}/u.test(ch)) {
        chars.push(ch.toLowerCase());
      }
    }
    if (!chars.length) return 'No characters found.';
    const counts = new Map();
    for (const c of chars) counts.set(c, (counts.get(c) || 0) + 1);
    const rows = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    if (mode === 'CSV (char,count,pct)') {
      const esc = s => /[",\\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      return assertOutput(['char,count,percent', ...rows.map(([c, n]) => esc(c) + ',' + n + ',' + ((n / chars.length) * 100).toFixed(2))].join('\\n'));
    }
    const maxN = rows[0][1];
    const lines = ['Total analyzed: ' + chars.length + ' · Unique: ' + rows.length, ''];
    for (const [c, n] of rows) {
      const pct = ((n / chars.length) * 100).toFixed(1).padStart(5) + '%';
      const bar = '#'.repeat(Math.max(1, Math.round((n / maxN) * 20)));
      lines.push(c.padEnd(4) + String(n).padStart(5) + '  ' + pct + '  ' + bar);
    }
    return assertOutput(lines.join('\\n'));
  }`,
    tests: `
test('analyzes letter and character frequency distributions accurately', () => {
  const out = run('Aaa Bb!');
  assert.match(out, /Total analyzed: 5 · Unique: 2/);
  assert.match(out, /a\\s+3\\s+60\\.0%/);
  assert.equal(run('a!a', 'CSV (char,count,pct)'), 'char,count,percent\\na,2,100.00');
  assert.match(run('a!a', 'All non-space characters'), /!\\s+1/);
});`
  },
  {
    rank: 433, id: 'ngram-extractor', name: 'N-gram extractor', category: 'Text', icon: 'search',
    description: 'Extract word bigrams, trigrams, 4-grams, or character n-grams with counts.',
    tags: 'ngram bigram trigram phrases nlp tokenize frequency',
    maxInputBytes: 250000, code: true,
    sample: 'offline tools stay fast and offline tools keep data private',
    modes: ['Word bigrams (2-grams)', 'Word trigrams (3-grams)', 'Word 4-grams', 'Character 3-grams'],
    placeholder: 'Paste text to extract recurring n-grams…',
    body: `
  function run(input, mode = 'Word bigrams (2-grams)') {
    assertInput(input);
    const counts = new Map();
    if (mode === 'Character 3-grams') {
      const clean = Array.from(input.toLowerCase().replace(/\\s+/g, ' ').trim());
      if (clean.length < 3) return 'Need at least 3 characters.';
      for (let i = 0; i <= clean.length - 3; i++) {
        const g = clean.slice(i, i + 3).join('');
        counts.set(g, (counts.get(g) || 0) + 1);
      }
    } else {
      const n = mode.includes('4') ? 4 : mode.includes('3') ? 3 : 2;
      const words = input.toLowerCase().match(/[\\p{L}\\p{N}]+(?:['’][\\p{L}\\p{N}]+)*/gu) || [];
      if (words.length < n) return 'Need at least ' + n + ' words.';
      for (let i = 0; i <= words.length - n; i++) {
        const g = words.slice(i, i + n).join(' ');
        counts.set(g, (counts.get(g) || 0) + 1);
      }
    }
    const rows = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return assertOutput(rows.map(([g, c]) => String(c).padStart(4) + '  ' + g).join('\\n'));
  }`,
    tests: `
test('extracts word bigrams, trigrams, and character 3-grams sorted by frequency', () => {
  const bi = run('red blue red blue green', 'Word bigrams (2-grams)');
  assert.ok(bi.startsWith('   2  red blue'));
  assert.match(run('one two three four', 'Word trigrams (3-grams)'), /1  one two three/);
  assert.match(run('banana', 'Character 3-grams'), /2  ana/);
});`
  },
  {
    rank: 434, id: 'sentence-splitter', name: 'Sentence splitter', category: 'Text', icon: 'lines',
    description: 'Split prose into one sentence per line, numbered list, or JSON array.',
    tags: 'sentence splitter segment prose lines tokenize',
    maxInputBytes: 400000, code: false,
    sample: 'Dr. Ada tested the tool. It ran offline! Did it leak bytes? Never.',
    modes: ['One per line', 'Numbered sentences', 'JSON array'],
    placeholder: 'Paste prose or paragraphs to split into sentences…',
    body: `
  const ABBR = new Set(['mr','mrs','ms','dr','prof','sr','jr','st','vs','etc','fig','no','e.g','i.e']);
  function splitSentences(text) {
    const clean = text.replace(/\\r\\n?/g, '\\n').replace(/\\s+/g, ' ').trim();
    if (!clean) return [];
    const out = [];
    let cur = '';
    const tokens = clean.split(' ');
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      cur = cur ? cur + ' ' + tok : tok;
      if (/[.!?]["'”’)\\]]*$/.test(tok)) {
        const stem = tok.replace(/["'”’)\\]]+$/g, '').replace(/\\.$/, '').toLowerCase();
        const next = tokens[i + 1] || '';
        const isAbbr = tok.endsWith('.') && (ABBR.has(stem) || /^[a-z]$/.test(stem));
        if (!isAbbr || /^[A-Z0-9"“‘([]/.test(next) && !ABBR.has(stem)) {
          out.push(cur.trim());
          cur = '';
        }
      }
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  function run(input, mode = 'One per line') {
    assertInput(input);
    const sents = splitSentences(input);
    if (!sents.length) return '';
    if (mode === 'Numbered sentences') return sents.map((s, i) => (i + 1) + '. ' + s).join('\\n');
    if (mode === 'JSON array') return JSON.stringify(sents, null, 2);
    return sents.join('\\n');
  }`,
    tests: `
test('splits prose into sentences while keeping common abbreviations intact', () => {
  assert.equal(run('Dr. Smith arrived. Hello! How are you?'), 'Dr. Smith arrived.\\nHello!\\nHow are you?');
  assert.equal(run('One. Two!', 'Numbered sentences'), '1. One.\\n2. Two!');
  assert.deepEqual(JSON.parse(run('A. B.', 'JSON array')), ['A.', 'B.']);
});`
  },
  {
    rank: 435, id: 'paragraph-counter', name: 'Paragraph counter', category: 'Text', icon: 'type',
    description: 'Count paragraphs, average words per paragraph, and inspect per-paragraph lengths.',
    tags: 'paragraph counter prose writing stats structure',
    maxInputBytes: 400000, code: true,
    sample: 'First paragraph introduces the core idea clearly.\n\nSecond paragraph explains why local tools respect privacy and work offline.\n\nThird closes concisely.',
    modes: ['Summary stats', 'Per-paragraph breakdown', 'Numbered paragraphs'],
    placeholder: 'Paste multi-paragraph text here…',
    body: `
  function run(input, mode = 'Summary stats') {
    assertInput(input);
    const paras = input.replace(/\\r\\n?/g, '\\n').trim().split(/\\n\\s*\\n+/).map(p => p.trim()).filter(Boolean);
    if (!paras.length) return 'Paragraphs: 0\\nWords: 0';
    const wCounts = paras.map(p => (p.match(/\\S+/gu) || []).length);
    const totalW = wCounts.reduce((a, b) => a + b, 0);
    if (mode === 'Numbered paragraphs') {
      return paras.map((p, i) => '[' + (i + 1) + '] ' + p).join('\\n\\n');
    }
    if (mode === 'Per-paragraph breakdown') {
      return paras.map((p, i) => {
        const preview = p.replace(/\\s+/g, ' ').slice(0, 48);
        return 'P' + (i + 1) + ': ' + wCounts[i] + ' words · ' + Array.from(p).length + ' chars — ' + preview + (p.length > 48 ? '…' : '');
      }).join('\\n');
    }
    return [
      'Paragraphs:           ' + paras.length,
      'Total words:          ' + totalW,
      'Avg words/paragraph:  ' + (totalW / paras.length).toFixed(1),
      'Shortest paragraph:   ' + Math.min(...wCounts) + ' words',
      'Longest paragraph:    ' + Math.max(...wCounts) + ' words'
    ].join('\\n');
  }`,
    tests: `
test('counts paragraphs and computes word statistics accurately', () => {
  const out = run('One two.\\n\\nThree four five six.');
  assert.match(out, /Paragraphs:\\s+2/);
  assert.match(out, /Total words:\\s+6/);
  assert.match(out, /Avg words\\/paragraph:\\s+3\\.0/);
  assert.match(run('A\\n\\nB', 'Numbered paragraphs'), /\\[1\\] A\\n\\n\\[2\\] B/);
});`
  },
  {
    rank: 436, id: 'syllable-counter', name: 'Syllable & haiku counter', category: 'Text', icon: 'type',
    description: 'Estimate English syllables per word and line plus Flesch reading ease.',
    tags: 'syllable counter haiku readability flesch poetry words',
    maxInputBytes: 250000, code: true,
    sample: 'An old silent pond\nA frog jumps into the pond\nSplash silence again',
    modes: ['Per-line & total (Haiku check)', 'Per-word breakdown', 'Readability summary'],
    placeholder: 'Type lines of poetry or prose…',
    body: `
  function countWord(raw) {
    const w = raw.toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return 0;
    if (w.length <= 3) return 1;
    let s = w.replace(/(?:[^laeiouy]es|ed|e)$/, '').replace(/^y/, '');
    const m = s.match(/[aeiouy]{1,2}/g);
    let n = m ? m.length : 1;
    if (/(?:ia|eo|io|ua)/.test(w)) n++;
    if (w.endsWith('le') && w.length > 2 && !/[aeiouy]/.test(w[w.length - 3])) n++;
    return Math.max(1, n);
  }
  function run(input, mode = 'Per-line & total (Haiku check)') {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n');
    const allWords = input.match(/[A-Za-z]+(?:['’][A-Za-z]+)*/g) || [];
    if (!allWords.length) return 'Syllables: 0\\nWords: 0';
    if (mode === 'Per-word breakdown') {
      return allWords.map(w => w + ' (' + countWord(w) + ')').join(' · ');
    }
    const totalSyl = allWords.reduce((a, w) => a + countWord(w), 0);
    if (mode === 'Readability summary') {
      const sents = Math.max(1, (input.match(/[.!?]+/g) || []).length);
      const ease = 206.835 - 1.015 * (allWords.length / sents) - 84.6 * (totalSyl / allWords.length);
      const fk = 0.39 * (allWords.length / sents) + 11.8 * (totalSyl / allWords.length) - 15.59;
      return [
        'Words:               ' + allWords.length,
        'Estimated syllables: ' + totalSyl,
        'Syllables/word:      ' + (totalSyl / allWords.length).toFixed(2),
        'Flesch Reading Ease: ' + ease.toFixed(1),
        'Flesch-Kincaid Grade:' + ' ' + Math.max(0, fk).toFixed(1)
      ].join('\\n');
    }
    const lineCounts = lines.map(l => {
      const ws = l.match(/[A-Za-z]+/g) || [];
      return { text: l, n: ws.reduce((a, w) => a + countWord(w), 0) };
    });
    const nonEmpty = lineCounts.filter(x => x.text.trim());
    const isHaiku = nonEmpty.length === 3 && nonEmpty[0].n === 5 && nonEmpty[1].n === 7 && nonEmpty[2].n === 5;
    return [
      ...lineCounts.map((x, i) => 'L' + (i + 1) + ' [' + String(x.n).padStart(2) + ']: ' + x.text),
      '',
      'Total: ' + totalSyl + ' syllables across ' + allWords.length + ' words' + (nonEmpty.length === 3 ? (isHaiku ? ' · 5-7-5 Haiku match!' : ' · Pattern: ' + nonEmpty.map(x => x.n).join('-')) : '')
    ].join('\\n');
  }`,
    tests: `
test('counts English syllables, checks 5-7-5 haiku pattern, and computes readability', () => {
  const haiku = run('An old silent pond\\nA frog jumps into the pond\\nSplash silence again');
  assert.match(haiku, /5-7-5 Haiku match!/);
  assert.match(run('table', 'Per-word breakdown'), /table \\(2\\)/);
  assert.match(run('Simple words read well.', 'Readability summary'), /Flesch Reading Ease:/);
});`
  },
  {
    rank: 437, id: 'uppercase-first', name: 'Capitalize first letter', category: 'Text', icon: 'case',
    description: 'Capitalize the first letter of each word, line, or sentence cleanly.',
    tags: 'capitalize uppercase first letter word line case',
    maxInputBytes: 400000, code: false,
    sample: 'hello world from mMT\nsecond line here',
    modes: ['First letter of each word', 'First letter of each line', 'First letter of text only'],
    placeholder: 'Type or paste text to capitalize…',
    body: `
  function run(input, mode = 'First letter of each word') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const norm = input.replace(/\\r\\n?/g, '\\n');
    if (mode === 'First letter of text only') {
      return norm.replace(/[\\p{L}]/u, c => c.toUpperCase()).split('\\n').join(eol);
    }
    if (mode === 'First letter of each line') {
      return norm.split('\\n').map(l => l.replace(/[\\p{L}]/u, c => c.toUpperCase())).join(eol);
    }
    return norm.replace(/(^|[\\s(\\[{"'“‘-])([\\p{L}])/gu, (_, p, c) => p + c.toUpperCase()).split('\\n').join(eol);
  }`,
    tests: `
test('capitalizes first letter per word, line, or whole text', () => {
  assert.equal(run('hello mMT world', 'First letter of each word'), 'Hello MMT World');
  assert.equal(run('first line\\nsecond line', 'First letter of each line'), 'First line\\nSecond line');
  assert.equal(run('  hello world', 'First letter of text only'), '  Hello world');
});`
  },
  {
    rank: 438, id: 'alternating-case', name: 'Alternating case converter', category: 'Text', icon: 'case',
    description: 'Convert text into alternating lowercase/uppercase letters (aLtErNaTiNg).',
    tags: 'alternating case mocking spongebob sponge case letters',
    maxInputBytes: 400000, code: false,
    sample: 'Offline microtools work everywhere!',
    modes: ['Start lowercase (aLtErNaTiNg)', 'Start uppercase (AlTeRnAtInG)'],
    placeholder: 'Type text to alternate letter casing…',
    body: `
  function run(input, mode = 'Start lowercase (aLtErNaTiNg)') {
    assertInput(input);
    let upper = mode.startsWith('Start uppercase');
    let out = '';
    for (const ch of Array.from(input)) {
      if (/\\p{L}/u.test(ch)) {
        out += upper ? ch.toUpperCase() : ch.toLowerCase();
        upper = !upper;
      } else {
        out += ch;
      }
    }
    return out;
  }`,
    tests: `
test('alternates letter casing while ignoring spaces and punctuation', () => {
  assert.equal(run('hello world!', 'Start lowercase (aLtErNaTiNg)'), 'hElLo WoRlD!');
  assert.equal(run('hello world!', 'Start uppercase (AlTeRnAtInG)'), 'HeLlO wOrLd!');
});`
  },
  {
    rank: 439, id: 'toggle-case', name: 'Toggle & invert case', category: 'Text', icon: 'case',
    description: 'Swap every uppercase letter to lowercase and every lowercase letter to uppercase.',
    tags: 'toggle invert swap case caps lock fix reverse case',
    maxInputBytes: 400000, code: false,
    sample: 'hELLO wORLD — fIX cAPS lOCK!',
    modes: ['Invert all letters', 'Invert first letter of each word'],
    placeholder: 'Paste text with inverted or Caps-Lock casing…',
    body: `
  function swapChar(ch) {
    const lo = ch.toLowerCase(), up = ch.toUpperCase();
    return ch === lo ? up : lo;
  }
  function run(input, mode = 'Invert all letters') {
    assertInput(input);
    if (mode === 'Invert first letter of each word') {
      return input.replace(/(^|[\\s(\\[{"'-])([\\p{L}])/gu, (_, p, c) => p + swapChar(c));
    }
    return Array.from(input).map(swapChar).join('');
  }`,
    tests: `
test('inverts uppercase and lowercase letters accurately', () => {
  assert.equal(run('hELLO wORLD 123'), 'Hello World 123');
  assert.equal(run('Hello world', 'Invert first letter of each word'), 'hello World');
});`
  },
  {
    rank: 440, id: 'dot-case', name: 'dot.case converter', category: 'Text', icon: 'case',
    description: 'Convert phrases, camelCase, or file keys into clean lowercase dot.case.',
    tags: 'dot case notation keys config properties identifier',
    maxInputBytes: 250000, code: true,
    sample: 'apiBaseURL\nuser_profile_name\nMax Retry Count',
    modes: ['dot.case (per line)', 'dot.case (single line)'],
    placeholder: 'Paste phrases or identifiers to convert to dot.case…',
    body: `
  function toDot(s) {
    return s
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^\\p{L}\\p{N}]+/u)
      .filter(Boolean)
      .map(w => w.toLowerCase())
      .join('.');
  }
  function run(input, mode = 'dot.case (per line)') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const norm = input.replace(/\\r\\n?/g, '\\n');
    if (mode === 'dot.case (single line)') return toDot(norm);
    return norm.split('\\n').map(toDot).join(eol);
  }`,
    tests: `
test('converts identifiers and phrases into dot.case', () => {
  assert.equal(run('HTTPResponseCode\\nuser_id'), 'http.response.code\\nuser.id');
  assert.equal(run('App\\nConfig Key', 'dot.case (single line)'), 'app.config.key');
});`
  },
  {
    rank: 441, id: 'path-case', name: 'path/case converter', category: 'Text', icon: 'case',
    description: 'Convert identifiers or titles into forward-slash path/case segments.',
    tags: 'path case slash route directory url identifier',
    maxInputBytes: 250000, code: true,
    sample: 'userAccountSettings\nHTTP_ERROR_HANDLER\nDocs Getting Started',
    modes: ['path/case (lowercase)', 'Path/Case (preserve segments)', 'Windows backslash (\\)'],
    placeholder: 'Paste identifiers or titles to convert to path/case…',
    body: `
  function splitWords(s) {
    return s
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^\\p{L}\\p{N}]+/u)
      .filter(Boolean);
  }
  function run(input, mode = 'path/case (lowercase)') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const sep = mode.includes('Windows') ? '\\\\' : '/';
    const keep = mode.includes('preserve');
    return input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => {
      const ws = splitWords(l);
      return (keep ? ws : ws.map(w => w.toLowerCase())).join(sep);
    }).join(eol);
  }`,
    tests: `
test('converts strings to slash and backslash path/case', () => {
  assert.equal(run('userAccountSettings'), 'user/account/settings');
  assert.equal(run('Docs Guide', 'Path/Case (preserve segments)'), 'Docs/Guide');
  assert.equal(run('a_b_c', 'Windows backslash (\\\\)'), 'a\\\\b\\\\c');
});`
  },
  {
    rank: 442, id: 'constant-case', name: 'CONSTANT_CASE converter', category: 'Text', icon: 'case',
    description: 'Convert variables and phrases into UPPER_SNAKE CONSTANT_CASE identifiers.',
    tags: 'constant case screaming snake env var macro uppercase',
    maxInputBytes: 250000, code: true,
    sample: 'maxRetryCount\napi-base-url\ndefault timeout ms',
    modes: ['CONSTANT_CASE (per line)', 'Env assignment (KEY=value)'],
    placeholder: 'Paste variable names or phrases…',
    body: `
  function toConst(s) {
    return s
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^\\p{L}\\p{N}]+/u)
      .filter(Boolean)
      .map(w => w.toUpperCase())
      .join('_');
  }
  function run(input, mode = 'CONSTANT_CASE (per line)') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    return input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => {
      if (mode === 'Env assignment (KEY=value)' && l.includes('=')) {
        const idx = l.indexOf('=');
        return toConst(l.slice(0, idx)) + '=' + l.slice(idx + 1).trim();
      }
      return toConst(l);
    }).join(eol);
  }`,
    tests: `
test('converts identifiers and env keys to CONSTANT_CASE', () => {
  assert.equal(run('maxRetryCount\\napi-base-url'), 'MAX_RETRY_COUNT\\nAPI_BASE_URL');
  assert.equal(run('dbHost = localhost', 'Env assignment (KEY=value)'), 'DB_HOST=localhost');
});`
  },
  {
    rank: 443, id: 'pascal-case', name: 'PascalCase converter', category: 'Text', icon: 'case',
    description: 'Convert identifiers, file names, or titles into clean PascalCase class names.',
    tags: 'pascal case upper camel class component type identifier',
    maxInputBytes: 250000, code: true,
    sample: 'user_profile_card\nhttp-status-code\nparse json safely',
    modes: ['PascalCase (per line)', 'PascalCase (single identifier)'],
    placeholder: 'Paste names or phrases to convert to PascalCase…',
    body: `
  function toPascal(s) {
    return s
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^\\p{L}\\p{N}]+/u)
      .filter(Boolean)
      .map(w => w[0].toUpperCase() + w.slice(1).toLowerCase())
      .join('');
  }
  function run(input, mode = 'PascalCase (per line)') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const norm = input.replace(/\\r\\n?/g, '\\n');
    if (mode === 'PascalCase (single identifier)') return toPascal(norm);
    return norm.split('\\n').map(toPascal).join(eol);
  }`,
    tests: `
test('converts snake, kebab, and spaced phrases to PascalCase', () => {
  assert.equal(run('user_profile_card\\nhttp-status'), 'UserProfileCard\\nHttpStatus');
  assert.equal(run('hello\\nworld', 'PascalCase (single identifier)'), 'HelloWorld');
});`
  },
  {
    rank: 444, id: 'kebab-case', name: 'kebab-case converter', category: 'Text', icon: 'case',
    description: 'Convert identifiers, CSS classes, and titles into lowercase kebab-case.',
    tags: 'kebab case hyphen dash css class slug param-case',
    maxInputBytes: 250000, code: true,
    sample: 'PrimaryActionButton\nmax_upload_size\nHello World 2026',
    modes: ['kebab-case (per line)', 'COBOL-CASE (UPPER-KEBAB)'],
    placeholder: 'Paste identifiers or titles to convert to kebab-case…',
    body: `
  function toKebab(s, upper) {
    const out = s
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^\\p{L}\\p{N}]+/u)
      .filter(Boolean)
      .map(w => upper ? w.toUpperCase() : w.toLowerCase())
      .join('-');
    return out;
  }
  function run(input, mode = 'kebab-case (per line)') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const up = mode.startsWith('COBOL');
    return input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => toKebab(l, up)).join(eol);
  }`,
    tests: `
test('converts camel, snake, and phrases to kebab-case and COBOL-CASE', () => {
  assert.equal(run('PrimaryActionButton\\nmax_upload'), 'primary-action-button\\nmax-upload');
  assert.equal(run('helloWorld', 'COBOL-CASE (UPPER-KEBAB)'), 'HELLO-WORLD');
});`
  },
  {
    rank: 445, id: 'snake-case', name: 'snake_case converter', category: 'Text', icon: 'case',
    description: 'Convert camelCase, kebab-case, and phrases into Python/SQL snake_case.',
    tags: 'snake case underscore python sql column identifier',
    maxInputBytes: 250000, code: true,
    sample: 'createdAtTimestamp\nuser-account-id\nOrder Total USD',
    modes: ['snake_case (per line)', 'snake_case (strip accents)'],
    placeholder: 'Paste identifiers or column names…',
    body: `
  function toSnake(s, strip) {
    let t = strip ? s.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '') : s;
    return t
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^\\p{L}\\p{N}]+/u)
      .filter(Boolean)
      .map(w => w.toLowerCase())
      .join('_');
  }
  function run(input, mode = 'snake_case (per line)') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const strip = mode.includes('strip accents');
    return input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => toSnake(l, strip)).join(eol);
  }`,
    tests: `
test('converts camel, kebab, and accented phrases to snake_case', () => {
  assert.equal(run('createdAtTimestamp\\nuser-id'), 'created_at_timestamp\\nuser_id');
  assert.equal(run('Café Résumé', 'snake_case (strip accents)'), 'cafe_resume');
});`
  },
  {
    rank: 446, id: 'camel-case', name: 'camelCase converter', category: 'Text', icon: 'case',
    description: 'Convert snake_case, kebab-case, and spaced words into JavaScript camelCase.',
    tags: 'camel case javascript variable identifier lowerCamelCase',
    maxInputBytes: 250000, code: true,
    sample: 'user_account_id\nmax-retry-count\nHTTP Response Body',
    modes: ['camelCase (per line)', 'camelCase (single identifier)'],
    placeholder: 'Paste identifiers or phrases to convert to camelCase…',
    body: `
  function toCamel(s) {
    const ws = s
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^\\p{L}\\p{N}]+/u)
      .filter(Boolean)
      .map(w => w.toLowerCase());
    if (!ws.length) return '';
    return ws[0] + ws.slice(1).map(w => w[0].toUpperCase() + w.slice(1)).join('');
  }
  function run(input, mode = 'camelCase (per line)') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const norm = input.replace(/\\r\\n?/g, '\\n');
    if (mode === 'camelCase (single identifier)') return toCamel(norm);
    return norm.split('\\n').map(toCamel).join(eol);
  }`,
    tests: `
test('converts snake, kebab, and acronyms cleanly to camelCase', () => {
  assert.equal(run('user_account_id\\nHTTP-Response-Code'), 'userAccountId\\nhttpResponseCode');
  assert.equal(run('Hello\\nWorld', 'camelCase (single identifier)'), 'helloWorld');
});`
  },
  {
    rank: 447, id: 'title-case-mla', name: 'MLA title case converter', category: 'Text', icon: 'case',
    description: 'Format academic titles using MLA 9th Edition capitalization rules.',
    tags: 'title case mla academic citation headline bibliography',
    maxInputBytes: 250000, code: false,
    sample: 'a study of local tools in the modern browser: an empirical review',
    modes: ['MLA 9th Edition', 'APA 7th Edition (4+ letters cap)'],
    placeholder: 'Paste paper or book titles (one per line)…',
    body: `
  const MLA_MINOR = new Set('a an the and but for nor or so yet as at by down from in into like near of off on onto out over past per to up upon with'.split(' '));
  function cap(w) {
    if (/^[A-Z0-9]{2,}$/.test(w)) return w;
    return w.replace(/[\\p{L}]/u, c => c.toUpperCase());
  }
  function fmtLine(line, apa) {
    const toks = line.split(/(\\s+)/);
    const idxs = [];
    toks.forEach((t, i) => { if (/[\\p{L}]/u.test(t)) idxs.push(i); });
    const first = idxs[0], last = idxs[idxs.length - 1];
    return toks.map((tok, idx) => {
      if (!/[\\p{L}]/u.test(tok)) return tok;
      const afterColon = idx >= 2 && /[:?!.—–]$/.test(toks[idx - 2] || '');
      const parts = tok.split('-');
      return parts.map((p, pi) => {
        if (/^[A-Z0-9]{2,}$/.test(p)) return p;
        const low = p.toLowerCase();
        const plain = low.replace(/^[^\\p{L}]+|[^\\p{L}]+$/gu, '');
        const force = idx === first || idx === last || afterColon || (parts.length > 1 && pi === 0 && !MLA_MINOR.has(plain));
        if (!force && MLA_MINOR.has(plain) && (!apa || plain.length < 4)) return low;
        return cap(low);
      }).join('-');
    }).join('');
  }
  function run(input, mode = 'MLA 9th Edition') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const apa = mode.startsWith('APA');
    return input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => fmtLine(l, apa)).join(eol);
  }`,
    tests: `
test('applies MLA 9th and APA 7th title capitalization rules', () => {
  assert.equal(run('a guide into the void: an overview', 'MLA 9th Edition'), 'A Guide into the Void: An Overview');
  assert.equal(run('a guide into the void', 'APA 7th Edition (4+ letters cap)'), 'A Guide Into the Void');
});`
  },
  {
    rank: 448, id: 'pad-lines', name: 'Pad lines (left/right/zero)', category: 'Text', icon: 'lines',
    description: 'Pad every line with spaces or zeros to match a target width or longest line.',
    tags: 'pad lines left right zero align fixed width column',
    maxInputBytes: 250000, code: true,
    sample: '7\n42\n108\n2026',
    modes: ['Zero-pad left (longest line)', 'Space-pad left (longest line)', 'Space-pad right (longest line)', 'Zero-pad left to 8 chars'],
    placeholder: 'Paste one value per line to pad…',
    body: `
  function run(input, mode = 'Zero-pad left (longest line)') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n');
    const maxLen = Math.max(1, ...lines.map(l => Array.from(l).length));
    const width = mode.includes('8 chars') ? Math.max(8, maxLen) : maxLen;
    const fill = mode.startsWith('Zero') ? '0' : ' ';
    const right = mode.includes('right');
    return assertOutput(lines.map(l => {
      const len = Array.from(l).length;
      const pad = fill.repeat(Math.max(0, width - len));
      return right ? l + pad : pad + l;
    }).join(eol));
  }`,
    tests: `
test('pads lines with zeros or spaces on left or right', () => {
  assert.equal(run('7\\n42\\n100', 'Zero-pad left (longest line)'), '007\\n042\\n100');
  assert.equal(run('a\\nbbb', 'Space-pad right (longest line)'), 'a  \\nbbb');
  assert.equal(run('5', 'Zero-pad left to 8 chars'), '00000005');
});`
  },
  {
    rank: 449, id: 'center-text', name: 'Center-align text', category: 'Text', icon: 'lines',
    description: 'Center every line inside 80, 60, or 40 columns or to the longest line.',
    tags: 'center align text banner columns ascii formatting',
    maxInputBytes: 250000, code: true,
    sample: 'MMT\nOffline Microtools\nZero Network After Load',
    modes: ['Center to longest line', 'Center in 60 columns', 'Center in 80 columns', 'Center in 40 columns'],
    placeholder: 'Paste lines to center-align…',
    body: `
  function run(input, mode = 'Center to longest line') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trim());
    const longest = Math.max(1, ...lines.map(l => Array.from(l).length));
    const fixed = Number(mode.match(/\\d+/)?.[0]) || 0;
    const width = Math.max(longest, fixed);
    return assertOutput(lines.map(l => {
      const len = Array.from(l).length;
      if (!len) return '';
      const left = Math.floor((width - len) / 2);
      return ' '.repeat(left) + l;
    }).join(eol));
  }`,
    tests: `
test('centers lines relative to longest line or fixed column width', () => {
  assert.equal(run('hi\\nhello!', 'Center to longest line'), '  hi\\nhello!');
  assert.equal(run('ok', 'Center in 40 columns'), ' '.repeat(19) + 'ok');
});`
  },
  {
    rank: 450, id: 'right-align-text', name: 'Right-align text', category: 'Text', icon: 'lines',
    description: 'Right-align text lines to the longest line or a fixed 40/60/80 column width.',
    tags: 'right align text columns numbers format monospace',
    maxInputBytes: 250000, code: true,
    sample: '$12.50\n$1,240.00\n$8.99',
    modes: ['Align to longest line', 'Align to 40 columns', 'Align to 60 columns', 'Align to 80 columns'],
    placeholder: 'Paste lines or numbers to right-align…',
    body: `
  function run(input, mode = 'Align to longest line') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trimEnd());
    const longest = Math.max(1, ...lines.map(l => Array.from(l.trimStart()).length));
    const fixed = Number(mode.match(/\\d+/)?.[0]) || 0;
    const width = Math.max(longest, fixed);
    return assertOutput(lines.map(l => {
      const t = l.trim();
      if (!t) return '';
      return ' '.repeat(Math.max(0, width - Array.from(t).length)) + t;
    }).join(eol));
  }`,
    tests: `
test('right-aligns lines to longest line or fixed column width', () => {
  assert.equal(run('1\\n100', 'Align to longest line'), '  1\\n100');
  assert.equal(run('ab', 'Align to 40 columns'), ' '.repeat(38) + 'ab');
});`
  },
  {
    rank: 451, id: 'truncate-lines', name: 'Truncate lines', category: 'Text', icon: 'lines',
    description: 'Trim every line to 40, 80, or 120 characters with optional ellipsis or custom cap.',
    tags: 'truncate trim shorten lines ellipsis limit length',
    maxInputBytes: 400000, code: true,
    sample: 'This is a long log message that needs to be truncated cleanly to fit inside a narrow terminal column.',
    modes: ['Max 80 chars (with …)', 'Max 40 chars (with …)', 'Max 120 chars (with …)', 'Max 80 chars (hard cut)'],
    placeholder: 'Paste lines to truncate…',
    body: `
  function run(input, mode = 'Max 80 chars (with …)') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const limit = Number(mode.match(/\\d+/)?.[0]) || 80;
    const ell = mode.includes('…');
    return input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => {
      const cps = Array.from(l);
      if (cps.length <= limit) return l;
      return ell ? cps.slice(0, Math.max(0, limit - 1)).join('') + '…' : cps.slice(0, limit).join('');
    }).join(eol);
  }`,
    tests: `
test('truncates long lines cleanly by Unicode code points', () => {
  const s = 'a'.repeat(50);
  assert.equal(run(s, 'Max 40 chars (with …)').length, 40);
  assert.ok(run(s, 'Max 40 chars (with …)').endsWith('…'));
  assert.equal(run('a'.repeat(90), 'Max 80 chars (hard cut)'), 'a'.repeat(80));
});`
  },
  {
    rank: 452, id: 'dedupe-chars', name: 'Deduplicate characters', category: 'Text', icon: 'type',
    description: 'Collapse repeated consecutive characters or keep each unique character once.',
    tags: 'deduplicate characters collapse repeated letters unique',
    maxInputBytes: 400000, code: false,
    sample: 'Heeeellooo   wooorld!!!',
    modes: ['Collapse consecutive repeats', 'Keep unique characters (per text)', 'Keep unique characters (per line)'],
    placeholder: 'Paste text with repeated characters…',
    body: `
  function uniqueChars(s) {
    const seen = new Set(), out = [];
    for (const c of Array.from(s)) {
      if (!seen.has(c)) { seen.add(c); out.push(c); }
    }
    return out.join('');
  }
  function run(input, mode = 'Collapse consecutive repeats') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    if (mode === 'Keep unique characters (per text)') return uniqueChars(input);
    if (mode === 'Keep unique characters (per line)') {
      return input.replace(/\\r\\n?/g, '\\n').split('\\n').map(uniqueChars).join(eol);
    }
    const cps = Array.from(input);
    const out = [];
    for (let i = 0; i < cps.length; i++) {
      if (i === 0 || cps[i] !== cps[i - 1]) out.push(cps[i]);
    }
    return out.join('');
  }`,
    tests: `
test('collapses consecutive duplicate characters and deduplicates globally or per line', () => {
  assert.equal(run('Heeeellooo!!!', 'Collapse consecutive repeats'), 'Helo!');
  assert.equal(run('banana', 'Keep unique characters (per text)'), 'ban');
  assert.equal(run('aabb\\nbbaa', 'Keep unique characters (per line)'), 'ab\\nba');
});`
  },
  {
    rank: 453, id: 'keep-only-letters', name: 'Keep only letters', category: 'Text', icon: 'type',
    description: 'Remove numbers, symbols, and punctuation to keep only Unicode letters.',
    tags: 'keep letters strip numbers symbols alpha clean text',
    maxInputBytes: 400000, code: false,
    sample: 'Order #4821: Café Latte (2x) — $9.50!',
    modes: ['Letters & spaces', 'Letters only (no spaces)', 'ASCII A-Z & spaces'],
    placeholder: 'Paste mixed text to keep only letters…',
    body: `
  function run(input, mode = 'Letters & spaces') {
    assertInput(input);
    if (mode === 'Letters only (no spaces)') return (input.match(/\\p{L}+/gu) || []).join('');
    if (mode === 'ASCII A-Z & spaces') return input.replace(/[^A-Za-z\\s]+/g, '').replace(/[ \\t]{2,}/g, ' ').trim();
    return input.replace(/[^\\p{L}\\s]+/gu, '').replace(/[ \\t]{2,}/g, ' ').trim();
  }`,
    tests: `
test('keeps only Unicode or ASCII letters with optional spacing', () => {
  assert.equal(run('Café 123! Test?', 'Letters & spaces'), 'Café Test');
  assert.equal(run('Café 123! Test?', 'Letters only (no spaces)'), 'CaféTest');
  assert.equal(run('Café 123! Test?', 'ASCII A-Z & spaces'), 'Caf Test');
});`
  },
  {
    rank: 454, id: 'keep-only-digits', name: 'Keep only digits', category: 'Text', icon: 'type',
    description: 'Strip letters and punctuation to keep only digits or one digit group per line.',
    tags: 'keep digits numbers strip phone card sku clean',
    maxInputBytes: 400000, code: true,
    sample: 'Phone: +1 (555) 014-8920\nOrder: SKU-2026-0491',
    modes: ['Digits per line', 'All digits merged', 'Digits & decimals'],
    placeholder: 'Paste text containing numbers, IDs, or phone strings…',
    body: `
  function run(input, mode = 'Digits per line') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    if (mode === 'All digits merged') return input.replace(/\\D+/g, '');
    if (mode === 'Digits & decimals') {
      return input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.replace(/[^0-9.]+/g, '')).join(eol);
    }
    return input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.replace(/\\D+/g, '')).join(eol);
  }`,
    tests: `
test('extracts only digits per line, merged, or preserving decimal points', () => {
  assert.equal(run('+1 (555) 014-8920\\nSKU-42', 'Digits per line'), '15550148920\\n42');
  assert.equal(run('a1b2\\nc3', 'All digits merged'), '123');
  assert.equal(run('Price: $19.95', 'Digits & decimals'), '19.95');
});`
  },
  {
    rank: 455, id: 'strip-markdown', name: 'Strip Markdown formatting', category: 'Text', icon: 'type',
    description: 'Convert Markdown documents into clean plain text by removing syntax markers.',
    tags: 'strip markdown plain text clean md remove formatting',
    maxInputBytes: 400000, code: false,
    sample: '# Welcome to **MMT**\n\n> Built for *offline* speed with [zero network](https://example.invalid).\n\n- Item `one`\n- Item ~~two~~',
    modes: ['Clean plain text', 'Keep link URLs in parens'],
    placeholder: 'Paste Markdown text to convert to plain text…',
    body: `
  function run(input, mode = 'Clean plain text') {
    assertInput(input);
    const keepUrl = mode === 'Keep link URLs in parens';
    let s = input.replace(/\\r\\n?/g, '\\n');
    s = s.replace(/^\`\`\`[^\\n]*\\n([\\s\\S]*?)^\`\`\`[ \\t]*$/gm, '$1');
    s = s.replace(/!\\[([^\\]]*)\\]\\([^)]*\\)/g, '$1');
    s = s.replace(/\\[([^\\]]+)\\]\\(([^)]+)\\)/g, keepUrl ? '$1 ($2)' : '$1');
    s = s.replace(/^#{1,6}\\s+/gm, '');
    s = s.replace(/^>\\s?/gm, '');
    s = s.replace(/^\\s*(?:[-*+]|\\d+\\.)\\s+/gm, '');
    s = s.replace(/^\\s*(?:[-*_]){3,}\\s*$/gm, '');
    s = s.replace(/\`([^\`]+)\`/g, '$1');
    s = s.replace(/(\\*\\*|__)(.*?)\\1/g, '$2');
    s = s.replace(/(\\*|_)(.*?)\\1/g, '$2');
    s = s.replace(/~~(.*?)~~/g, '$1');
    return s.replace(/\\n{3,}/g, '\\n\\n').trim();
  }`,
    tests: `
test('strips Markdown headings, emphasis, code, lists, and links cleanly', () => {
  assert.equal(run('# **Title**\\n\\nSee [docs](https://example.invalid) and \`code\`.'), 'Title\\n\\nSee docs and code.');
  assert.equal(run('See [docs](https://example.invalid)', 'Keep link URLs in parens'), 'See docs (https://example.invalid)');
});`
  },
  {
    rank: 456, id: 'strip-urls', name: 'Strip URLs from text', category: 'Text', icon: 'type',
    description: 'Remove http/https/www links from text or replace them with a placeholder.',
    tags: 'strip remove urls links clean text redact',
    maxInputBytes: 400000, code: false,
    sample: 'Read the guide at https://example.invalid/docs?v=2 or visit www.example.invalid today.',
    modes: ['Remove URLs', 'Replace with [link]'],
    placeholder: 'Paste text containing URLs…',
    body: `
  const URL_RE = /(?:https?:\\/\\/|www\\.)[^\\s<>"'()\\[\\]]*[^\\s<>"'()\\[\\].,;:!?]/gi;
  function run(input, mode = 'Remove URLs') {
    assertInput(input);
    if (mode === 'Replace with [link]') return input.replace(URL_RE, '[link]');
    return input.replace(URL_RE, '').replace(/[ \\t]{2,}/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();
  }`,
    tests: `
test('removes or replaces http, https, and www URLs in prose', () => {
  assert.equal(run('Check https://example.invalid/a and www.example.invalid now.'), 'Check and now.');
  assert.equal(run('See https://example.invalid/x.', 'Replace with [link]'), 'See [link].');
});`
  },
  {
    rank: 457, id: 'strip-emails', name: 'Strip emails from text', category: 'Text', icon: 'type',
    description: 'Remove email addresses from text or redact them with [email] placeholders.',
    tags: 'strip remove emails redact privacy pii clean text',
    maxInputBytes: 400000, code: false,
    sample: 'Contact ada@example.invalid or support+desk@sub.example.invalid for synthetic demos.',
    modes: ['Replace with [email]', 'Remove emails completely', 'Mask local part (***@domain)'],
    placeholder: 'Paste text containing email addresses…',
    body: `
  const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}/g;
  function run(input, mode = 'Replace with [email]') {
    assertInput(input);
    if (mode === 'Remove emails completely') {
      return input.replace(EMAIL_RE, '').replace(/[ \\t]{2,}/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();
    }
    if (mode === 'Mask local part (***@domain)') {
      return input.replace(EMAIL_RE, m => '***@' + m.split('@')[1]);
    }
    return input.replace(EMAIL_RE, '[email]');
  }`,
    tests: `
test('redacts, masks, or strips email addresses cleanly', () => {
  assert.equal(run('Mail ada@example.invalid now.'), 'Mail [email] now.');
  assert.equal(run('Mail ada@example.invalid now.', 'Mask local part (***@domain)'), 'Mail ***@example.invalid now.');
  assert.equal(run('Mail ada@example.invalid now.', 'Remove emails completely'), 'Mail now.');
});`
  },
  {
    rank: 458, id: 'strip-emoji', name: 'Remove emoji from text', category: 'Text', icon: 'type',
    description: 'Strip Unicode emoji, skin-tone modifiers, flags, and variation selectors cleanly.',
    tags: 'strip remove emoji pictographs unicode clean text',
    maxInputBytes: 400000, code: false,
    sample: 'Ship fast 🚀✨ with zero tracking 🔒👍🏽 today! 🇺🇸',
    modes: ['Remove emoji', 'Extract emoji only'],
    placeholder: 'Paste text containing emoji…',
    body: `
  const EMOJI_RE = /(?:\\p{Regional_Indicator}{2}|(?:\\p{Extended_Pictographic}|[#*0-9]\\uFE0F?\\u20E3)(?:\\uFE0F|\\p{Emoji_Modifier})?(?:\\u200D(?:\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?))*)/gu;
  function run(input, mode = 'Remove emoji') {
    assertInput(input);
    if (mode === 'Extract emoji only') {
      const m = input.match(EMOJI_RE) || [];
      return m.length ? m.join(' ') + '\\n\\nCount: ' + m.length : 'No emoji found.';
    }
    return input.replace(EMOJI_RE, '').replace(/[\\uFE0F\\u200D]/g, '').replace(/[ \\t]{2,}/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();
  }`,
    tests: `
test('removes simple, modifier, ZWJ, and flag emoji or extracts them', () => {
  assert.equal(run('Fast 🚀👍🏽 tools! 🇺🇸', 'Remove emoji'), 'Fast tools!');
  assert.match(run('Hi 🚀✨', 'Extract emoji only'), /Count: 2/);
});`
  },
  {
    rank: 459, id: 'extract-dates', name: 'Date extractor', category: 'Text', icon: 'search',
    description: 'Extract ISO (YYYY-MM-DD), slash/dot numeric, and written English dates from text.',
    tags: 'extract dates iso calendar parser text log scrape',
    maxInputBytes: 400000, code: true,
    sample: 'Release on 2026-05-14, audit on 06/01/2026, review on Dec 24, 2026, and kickoff 15 Jan 2027.',
    modes: ['All dates (unique)', 'All dates (keep duplicates)', 'ISO YYYY-MM-DD only'],
    placeholder: 'Paste logs, notes, or documents containing dates…',
    body: `
  const MON = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
  const ALL_RE = new RegExp(
    '\\\\b(?:\\\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\\\d|3[01])|(?:0?[1-9]|1[0-2])[\\\\/.](?:0?[1-9]|[12]\\\\d|3[01])[\\\\/.](?:19|20)\\\\d{2}|(?:0?[1-9]|[12]\\\\d|3[01])\\\\s+' + MON + '\\\\s+(?:19|20)\\\\d{2}|' + MON + '\\\\s+(?:0?[1-9]|[12]\\\\d|3[01])(?:st|nd|rd|th)?,?\\\\s+(?:19|20)\\\\d{2})\\\\b',
    'gi'
  );
  const ISO_RE = /\\b\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])\\b/g;
  function run(input, mode = 'All dates (unique)') {
    assertInput(input);
    const raw = input.match(mode.startsWith('ISO') ? ISO_RE : ALL_RE) || [];
    if (!raw.length) return 'No dates found.';
    const list = mode.includes('unique') ? [...new Set(raw)] : raw;
    return list.join('\\n');
  }`,
    tests: `
test('extracts ISO, numeric, and written dates from prose', () => {
  const s = 'Dates: 2026-05-14, 06/01/2026, Dec 24, 2026, 2026-05-14.';
  assert.equal(run(s, 'All dates (unique)'), '2026-05-14\\n06/01/2026\\nDec 24, 2026');
  assert.equal(run(s, 'ISO YYYY-MM-DD only'), '2026-05-14\\n2026-05-14');
});`
  },
  {
    rank: 460, id: 'extract-phones', name: 'Phone number extractor', category: 'Text', icon: 'search',
    description: 'Extract international and local phone numbers from text and normalize digits.',
    tags: 'extract phone numbers telephone contact scrape e164',
    maxInputBytes: 400000, code: true,
    sample: 'Support: +1 (555) 014-8920, UK +44 20 7946 0958, Local 555-0199.',
    modes: ['Unique as found', 'Normalized digits / E.164', 'Keep duplicates'],
    placeholder: 'Paste notes or directories containing phone numbers…',
    body: `
  const PHONE_RE = /(?:\\+\\d{1,3}[\\s.-]?)?(?:\\(\\d{2,4}\\)[\\s.-]?)?\\d{3,4}[\\s.-]\\d{3,4}(?:[\\s.-]\\d{2,4})?/g;
  function run(input, mode = 'Unique as found') {
    assertInput(input);
    const raw = (input.match(PHONE_RE) || []).map(s => s.trim()).filter(s => {
      const d = s.replace(/\\D/g, '');
      return d.length >= 7 && d.length <= 15 && !/^\\d{4}-\\d{2}-\\d{2}$/.test(s);
    });
    if (!raw.length) return 'No phone numbers found.';
    if (mode === 'Keep duplicates') return raw.join('\\n');
    if (mode === 'Normalized digits / E.164') {
      return [...new Set(raw.map(s => (s.startsWith('+') ? '+' : '') + s.replace(/\\D/g, '')))].join('\\n');
    }
    return [...new Set(raw)].join('\\n');
  }`,
    tests: `
test('extracts phone numbers while skipping ISO dates', () => {
  const s = 'Date 2026-05-14 call +1 (555) 014-8920 or 555-0199.';
  assert.equal(run(s, 'Unique as found'), '+1 (555) 014-8920\\n555-0199');
  assert.equal(run(s, 'Normalized digits / E.164'), '+15550148920\\n5550199');
});`
  },
  {
    rank: 461, id: 'extract-domains', name: 'Domain & hostname extractor', category: 'Text', icon: 'search',
    description: 'Extract unique hostnames and root domains from URLs, emails, and logs.',
    tags: 'extract domains hostnames urls emails network scrape',
    maxInputBytes: 400000, code: true,
    sample: 'Visit https://docs.example.invalid/guide, mail ada@mail.example.invalid, or ping sub.demo.test.',
    modes: ['Unique hostnames', 'Root domains (eTLD+1 approx)', 'Sorted with counts'],
    placeholder: 'Paste URLs, emails, or logs containing domain names…',
    body: `
  const DOM_RE = /\\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+(?:[a-z]{2,24})\\b/gi;
  const MULTI_TLD = new Set(['co.uk','org.uk','ac.uk','com.au','co.jp','co.in','com.br']);
  function rootDomain(host) {
    const p = host.split('.');
    if (p.length <= 2) return host;
    const last2 = p.slice(-2).join('.');
    return MULTI_TLD.has(last2) && p.length >= 3 ? p.slice(-3).join('.') : last2;
  }
  function run(input, mode = 'Unique hostnames') {
    assertInput(input);
    const raw = (input.match(DOM_RE) || []).map(d => d.toLowerCase());
    if (!raw.length) return 'No domains found.';
    if (mode === 'Root domains (eTLD+1 approx)') return [...new Set(raw.map(rootDomain))].sort().join('\\n');
    if (mode === 'Sorted with counts') {
      const m = new Map();
      for (const d of raw) m.set(d, (m.get(d) || 0) + 1);
      return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([d, c]) => c + '\\t' + d).join('\\n');
    }
    return [...new Set(raw)].sort().join('\\n');
  }`,
    tests: `
test('extracts hostnames, root domains, and counts cleanly', () => {
  const s = 'https://a.example.invalid/x b@b.example.invalid a.example.invalid';
  assert.equal(run(s, 'Unique hostnames'), 'a.example.invalid\\nb.example.invalid');
  assert.equal(run(s, 'Root domains (eTLD+1 approx)'), 'example.invalid');
  assert.match(run(s, 'Sorted with counts'), /2\\ta\\.example\\.invalid/);
});`
  },
  {
    rank: 462, id: 'extract-ip-v6', name: 'IPv6 address extractor', category: 'Text', icon: 'search',
    description: 'Extract valid full and compressed IPv6 addresses from logs and configs.',
    tags: 'extract ipv6 ip address network logs parser cidr',
    maxInputBytes: 400000, code: true,
    sample: 'Connect [2001:db8::1]:443, peer fe80::1ff:fe23:4567:890a, loopback ::1, bad 99999::1.',
    modes: ['Unique IPv6 addresses', 'Expanded full 32-hex form', 'Keep duplicates'],
    placeholder: 'Paste logs or text containing IPv6 addresses…',
    body: `
  function expandV6(raw) {
    let s = raw.toLowerCase();
    if (s.includes(':::')) return null;
    const parts = s.split('::');
    if (parts.length > 2) return null;
    const left = parts[0] ? parts[0].split(':') : [];
    const right = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
    if (parts.length === 1 && left.length !== 8) return null;
    if (parts.length === 2 && left.length + right.length >= 8) return null;
    const groups = parts.length === 2 ? [...left, ...Array(8 - left.length - right.length).fill('0'), ...right] : left;
    if (groups.length !== 8 || !groups.every(g => /^[0-9a-f]{1,4}$/.test(g))) return null;
    return groups.map(g => g.padStart(4, '0')).join(':');
  }
  function run(input, mode = 'Unique IPv6 addresses') {
    assertInput(input);
    const cands = input.match(/(?<![0-9a-fA-F:])[0-9a-fA-F:]{2,39}(?![0-9a-fA-F:])/g) || [];
    const valid = [];
    for (const c of cands) {
      if (!c.includes(':')) continue;
      if (c.split(':').length < 3 && !c.includes('::')) continue;
      const exp = expandV6(c);
      if (exp) valid.push({ raw: c.toLowerCase(), exp });
    }
    if (!valid.length) return 'No valid IPv6 addresses found.';
    if (mode === 'Keep duplicates') return valid.map(v => v.raw).join('\\n');
    if (mode === 'Expanded full 32-hex form') return [...new Set(valid.map(v => v.exp))].join('\\n');
    return [...new Set(valid.map(v => v.raw))].join('\\n');
  }`,
    tests: `
test('extracts valid IPv6 addresses and expands compressed forms accurately', () => {
  const s = 'peer 2001:db8::1 and ::1 and time 12:34 and invalid 12345::1';
  assert.equal(run(s, 'Unique IPv6 addresses'), '2001:db8::1\\n::1');
  assert.equal(run(s, 'Expanded full 32-hex form'), '2001:0db8:0000:0000:0000:0000:0000:0001\\n0000:0000:0000:0000:0000:0000:0000:0001');
});`
  },
  {
    rank: 463, id: 'extract-quoted', name: 'Quoted string extractor', category: 'Text', icon: 'search',
    description: 'Extract double-quoted, single-quoted, backtick, or curly-quoted strings.',
    tags: 'extract quoted strings quotes literals parse code',
    maxInputBytes: 400000, code: true,
    sample: 'const msg = "hello \\"world\\""; const alt = \'local first\'; const smart = “offline”;',
    modes: ['All quoted strings', 'Double quotes ("...") only', 'Single quotes (\'...\') only', 'JSON array'],
    placeholder: 'Paste code or prose with quoted strings…',
    body: `
  function run(input, mode = 'All quoted strings') {
    assertInput(input);
    const re = mode.startsWith('Double')
      ? /"((?:\\\\.|[^"\\\\\\n])*)"/g
      : mode.startsWith('Single')
        ? /'((?:\\\\.|[^'\\\\\\n])*)'/g
        : /"((?:\\\\.|[^"\\\\\\n])*)"|'((?:\\\\.|[^'\\\\\\n])*)'|“([^”\\n]*)”|\`([^\`\\n]*)\`/g;
    const out = [];
    for (const m of input.matchAll(re)) {
      const val = m[1] ?? m[2] ?? m[3] ?? m[4] ?? '';
      out.push(val);
    }
    if (!out.length) return 'No quoted strings found.';
    if (mode === 'JSON array') return JSON.stringify(out, null, 2);
    return out.join('\\n');
  }`,
    tests: `
test('extracts double, single, curly, and backtick quoted strings', () => {
  const s = 'a="one" b=\\'two\\' c=“three”';
  assert.equal(run(s, 'All quoted strings'), 'one\\ntwo\\nthree');
  assert.equal(run(s, 'Double quotes ("...") only'), 'one');
  assert.deepEqual(JSON.parse(run(s, 'JSON array')), ['one', 'two', 'three']);
});`
  },
  {
    rank: 464, id: 'extract-parens', name: 'Bracket & parentheses extractor', category: 'Text', icon: 'search',
    description: 'Extract contents inside (...), [...], or {...} pairs with nesting support.',
    tags: 'extract parentheses brackets braces delimiters parse',
    maxInputBytes: 400000, code: true,
    sample: 'Alpha (first note) and Beta [tag-1] with {meta: (nested)} values.',
    modes: ['Parentheses (...)', 'Square brackets [...]', 'Curly braces {...}', 'Strip (...) from text'],
    placeholder: 'Paste text containing parentheses or brackets…',
    body: `
  function extractPair(str, open, close) {
    const out = [];
    let depth = 0, start = -1;
    for (let i = 0; i < str.length; i++) {
      if (str[i] === open) {
        if (depth === 0) start = i + 1;
        depth++;
      } else if (str[i] === close && depth > 0) {
        depth--;
        if (depth === 0) out.push(str.slice(start, i));
      }
    }
    return out;
  }
  function run(input, mode = 'Parentheses (...)') {
    assertInput(input);
    if (mode === 'Strip (...) from text') {
      let out = '', depth = 0;
      for (const c of input) {
        if (c === '(') depth++;
        else if (c === ')' && depth > 0) depth--;
        else if (depth === 0) out += c;
      }
      return out.replace(/[ \\t]{2,}/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();
    }
    const [o, c] = mode.includes('[') ? ['[', ']'] : mode.includes('{') ? ['{', '}'] : ['(', ')'];
    const found = extractPair(input, o, c);
    return found.length ? found.join('\\n') : 'No matching ' + o + '...' + c + ' groups found.';
  }`,
    tests: `
test('extracts nested parentheses, brackets, and braces or strips parentheticals', () => {
  assert.equal(run('a (one (two)) and (three)', 'Parentheses (...)'), 'one (two)\\nthree');
  assert.equal(run('x [k1] y [k2]', 'Square brackets [...]'), 'k1\\nk2');
  assert.equal(run('Hello (aside) world.', 'Strip (...) from text'), 'Hello world.');
});`
  },
  {
    rank: 465, id: 'join-lines', name: 'Join lines with delimiter', category: 'Text', icon: 'lines',
    description: 'Merge multiple lines into one string using spaces, commas, SQL quotes, or tabs.',
    tags: 'join merge lines delimiter comma space sql single line',
    maxInputBytes: 400000, code: true,
    sample: 'alpha\nbeta\ngamma\ndelta',
    modes: ['Comma + space (, )', 'Comma (,)', 'Single space', 'Single-quoted CSV', 'Tab (\\t)', 'No separator'],
    placeholder: 'Paste one item per line to join…',
    body: `
  function run(input, mode = 'Comma + space (, )') {
    assertInput(input);
    const items = input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trim()).filter(Boolean);
    if (!items.length) return '';
    if (mode === 'Single-quoted CSV') return items.map(s => "'" + s.replace(/'/g, "''") + "'").join(', ');
    const sep = mode === 'Comma (,)' ? ',' : mode === 'Single space' ? ' ' : mode === 'Tab (\\t)' ? '\\t' : mode === 'No separator' ? '' : ', ';
    return items.join(sep);
  }`,
    tests: `
test('joins lines with commas, spaces, tabs, or SQL single quotes', () => {
  assert.equal(run('a\\nb\\nc', 'Comma + space (, )'), 'a, b, c');
  assert.equal(run("a\\nb'c", 'Single-quoted CSV'), "'a', 'b''c'");
  assert.equal(run('a\\nb', 'No separator'), 'ab');
});`
  },
  {
    rank: 466, id: 'split-lines-n', name: 'Split text into chunks', category: 'Text', icon: 'lines',
    description: 'Split a string into fixed-length chunks or group lines into N-line batches.',
    tags: 'split chunk batch lines fixed length group partition',
    maxInputBytes: 400000, code: true,
    sample: '10\n---\nABCDEFGHIJKLMNOPQRSTUVWXYZ',
    modes: ['Split by N characters', 'Group into batches of N lines', 'Split every N words'],
    placeholder: 'Line 1: chunk size N, Line 2: ---, Lines below: text…',
    body: `
  function run(input, mode = 'Split by N characters') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n');
    const sep = norm.indexOf('\\n---\\n');
    let n = 10, body = norm;
    if (sep !== -1) {
      n = Number(norm.slice(0, sep).trim());
      body = norm.slice(sep + 5);
    }
    if (!Number.isInteger(n) || n < 1 || n > 10000) throw new Error('Chunk size N must be a whole number between 1 and 10,000.');
    if (mode === 'Group into batches of N lines') {
      const lines = body.split('\\n');
      const groups = [];
      for (let i = 0; i < lines.length; i += n) groups.push(lines.slice(i, i + n).join('\\n'));
      return assertOutput(groups.join('\\n\\n---\\n\\n'));
    }
    if (mode === 'Split every N words') {
      const words = body.trim().split(/\\s+/).filter(Boolean);
      const out = [];
      for (let i = 0; i < words.length; i += n) out.push(words.slice(i, i + n).join(' '));
      return assertOutput(out.join('\\n'));
    }
    const cps = Array.from(body.replace(/\\n/g, ''));
    const chunks = [];
    for (let i = 0; i < cps.length; i += n) chunks.push(cps.slice(i, i + n).join(''));
    return assertOutput(chunks.join('\\n'));
  }`,
    tests: `
test('splits text into N-character chunks, N-line batches, and N-word lines', () => {
  assert.equal(run('3\\n---\\nABCDEFG', 'Split by N characters'), 'ABC\\nDEF\\nG');
  assert.equal(run('2\\n---\\na\\nb\\nc', 'Group into batches of N lines'), 'a\\nb\\n\\n---\\n\\nc');
  assert.equal(run('2\\n---\\none two three four five', 'Split every N words'), 'one two\\nthree four\\nfive');
  assert.throws(() => run('0\\n---\\nabc'), /between 1 and 10,000/);
});`
  },
  {
    rank: 467, id: 'interleave-lines', name: 'Interleave & zip lines', category: 'Text', icon: 'lines',
    description: 'Alternate or pair two lists line by line separated by a --- divider.',
    tags: 'interleave zip merge pair lines alternate lists',
    maxInputBytes: 400000, code: true,
    sample: 'Name\nRole\nCity\n---\nAda\nEngineer\nLondon',
    modes: ['Alternate lines (A1, B1, A2, B2)', 'Pair with ": " (A1: B1)', 'Pair with tab (TSV)', 'Pair with comma (CSV)'],
    placeholder: 'Paste list A, then a line with "---", then list B…',
    body: `
  function run(input, mode = 'Alternate lines (A1, B1, A2, B2)') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n');
    const sep = /\\n---+\\n/.exec(norm);
    if (!sep) throw new Error('Separate List A and List B with a line containing "---".');
    const a = norm.slice(0, sep.index).split('\\n');
    const b = norm.slice(sep.index + sep[0].length).split('\\n');
    const len = Math.max(a.length, b.length);
    const out = [];
    for (let i = 0; i < len; i++) {
      const x = a[i] ?? '', y = b[i] ?? '';
      if (mode.startsWith('Alternate')) {
        if (i < a.length) out.push(x);
        if (i < b.length) out.push(y);
      } else {
        const delim = mode.includes('tab') ? '\\t' : mode.includes('comma') ? ',' : ': ';
        out.push(x + delim + y);
      }
    }
    return assertOutput(out.join('\\n'));
  }`,
    tests: `
test('alternates and pairs lines across two lists cleanly', () => {
  assert.equal(run('a\\nb\\n---\\n1\\n2', 'Alternate lines (A1, B1, A2, B2)'), 'a\\n1\\nb\\n2');
  assert.equal(run('k1\\nk2\\n---\\nv1\\nv2', 'Pair with ": " (A1: B1)'), 'k1: v1\\nk2: v2');
  assert.throws(() => run('no sep'), /line containing "---"/);
});`
  },
  {
    rank: 468, id: 'compare-lists', name: 'Compare two lists', category: 'Text', icon: 'search',
    description: 'Compare two newline lists and report items in both, only A, and only B.',
    tags: 'compare lists diff set operations overlap missing',
    maxInputBytes: 400000, code: true,
    sample: 'apple\nbanana\ncherry\n---\nbanana\ncherry\ndate',
    modes: ['Full report (case-insensitive)', 'Full report (case-sensitive)', 'JSON summary'],
    placeholder: 'Paste List A, then "---", then List B…',
    body: `
  function run(input, mode = 'Full report (case-insensitive)') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n');
    const sep = /\\n---+\\n/.exec(norm);
    if (!sep) throw new Error('Separate List A and List B with a line containing "---".');
    const cs = mode.includes('case-sensitive');
    const key = s => cs ? s : s.toLowerCase();
    const toMap = txt => {
      const m = new Map();
      for (const l of txt.split('\\n').map(s => s.trim()).filter(Boolean)) {
        const k = key(l);
        if (!m.has(k)) m.set(k, l);
      }
      return m;
    };
    const a = toMap(norm.slice(0, sep.index));
    const b = toMap(norm.slice(sep.index + sep[0].length));
    const both = [], onlyA = [], onlyB = [];
    for (const [k, v] of a) (b.has(k) ? both : onlyA).push(v);
    for (const [k, v] of b) if (!a.has(k)) onlyB.push(v);
    if (mode === 'JSON summary') return JSON.stringify({ both, onlyA, onlyB }, null, 2);
    return assertOutput([
      'In both (' + both.length + '):', ...(both.length ? both.map(x => '  ' + x) : ['  (none)']),
      '', 'Only in List A (' + onlyA.length + '):', ...(onlyA.length ? onlyA.map(x => '  ' + x) : ['  (none)']),
      '', 'Only in List B (' + onlyB.length + '):', ...(onlyB.length ? onlyB.map(x => '  ' + x) : ['  (none)'])
    ].join('\\n'));
  }`,
    tests: `
test('compares two lists into shared, A-only, and B-only buckets', () => {
  const j = JSON.parse(run('Apple\\nBanana\\n---\\nbanana\\nDate', 'JSON summary'));
  assert.deepEqual(j, { both: ['Banana'], onlyA: ['Apple'], onlyB: ['Date'] });
  assert.throws(() => run('only one list'), /line containing "---"/);
});`
  },
  {
    rank: 469, id: 'list-intersection', name: 'List intersection (A ∩ B)', category: 'Text', icon: 'search',
    description: 'Return only items appearing in both List A and List B.',
    tags: 'list intersection common shared items overlap set',
    maxInputBytes: 400000, code: true,
    sample: 'alpha\nbeta\ngamma\ndelta\n---\nbeta\ndelta\nepsilon',
    modes: ['Case-insensitive', 'Case-sensitive', 'Sorted A–Z'],
    placeholder: 'Paste List A, then "---", then List B…',
    body: `
  function run(input, mode = 'Case-insensitive') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n');
    const sep = /\\n---+\\n/.exec(norm);
    if (!sep) throw new Error('Separate List A and List B with a line containing "---".');
    const cs = mode === 'Case-sensitive';
    const key = s => cs ? s : s.toLowerCase();
    const bSet = new Set(norm.slice(sep.index + sep[0].length).split('\\n').map(s => s.trim()).filter(Boolean).map(key));
    const seen = new Set(), out = [];
    for (const item of norm.slice(0, sep.index).split('\\n').map(s => s.trim()).filter(Boolean)) {
      const k = key(item);
      if (bSet.has(k) && !seen.has(k)) { seen.add(k); out.push(item); }
    }
    if (mode === 'Sorted A–Z') out.sort((a, b) => a.localeCompare(b));
    return out.length ? out.join('\\n') : 'No common items.';
  }`,
    tests: `
test('computes list intersection across case-insensitive and exact modes', () => {
  assert.equal(run('b\\nA\\nc\\n---\\na\\nb', 'Case-insensitive'), 'b\\nA');
  assert.equal(run('b\\nA\\nc\\n---\\na\\nb', 'Case-sensitive'), 'b');
  assert.equal(run('b\\nA\\nc\\n---\\na\\nb', 'Sorted A–Z'), 'A\\nb');
});`
  },
  {
    rank: 470, id: 'list-difference', name: 'List difference (A − B)', category: 'Text', icon: 'search',
    description: 'Find items in List A missing from List B, B minus A, or symmetric difference.',
    tags: 'list difference subtract exclude delta symmetric set',
    maxInputBytes: 400000, code: true,
    sample: 'alpha\nbeta\ngamma\n---\nbeta\ndelta',
    modes: ['A minus B (in A, not B)', 'B minus A (in B, not A)', 'Symmetric difference (A ⊕ B)'],
    placeholder: 'Paste List A, then "---", then List B…',
    body: `
  function run(input, mode = 'A minus B (in A, not B)') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n');
    const sep = /\\n---+\\n/.exec(norm);
    if (!sep) throw new Error('Separate List A and List B with a line containing "---".');
    const listA = norm.slice(0, sep.index).split('\\n').map(s => s.trim()).filter(Boolean);
    const listB = norm.slice(sep.index + sep[0].length).split('\\n').map(s => s.trim()).filter(Boolean);
    const setA = new Set(listA.map(s => s.toLowerCase()));
    const setB = new Set(listB.map(s => s.toLowerCase()));
    const dedupe = arr => {
      const seen = new Set(), out = [];
      for (const x of arr) { const k = x.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(x); } }
      return out;
    };
    let res;
    if (mode.startsWith('B minus')) res = dedupe(listB.filter(x => !setA.has(x.toLowerCase())));
    else if (mode.startsWith('Symmetric')) res = dedupe([...listA.filter(x => !setB.has(x.toLowerCase())), ...listB.filter(x => !setA.has(x.toLowerCase()))]);
    else res = dedupe(listA.filter(x => !setB.has(x.toLowerCase())));
    return res.length ? res.join('\\n') : 'No differences.';
  }`,
    tests: `
test('computes A-B, B-A, and symmetric list differences accurately', () => {
  const s = 'a\\nb\\nc\\n---\\nb\\nd';
  assert.equal(run(s, 'A minus B (in A, not B)'), 'a\\nc');
  assert.equal(run(s, 'B minus A (in B, not A)'), 'd');
  assert.equal(run(s, 'Symmetric difference (A ⊕ B)'), 'a\\nc\\nd');
});`
  },
  {
    rank: 471, id: 'list-union', name: 'List union (A ∪ B)', category: 'Text', icon: 'lines',
    description: 'Combine two newline lists into one deduplicated union with optional sorting.',
    tags: 'list union combine merge unique deduplicate set',
    maxInputBytes: 400000, code: true,
    sample: 'alpha\nbeta\n---\nbeta\ngamma\ndelta',
    modes: ['Unique (preserve order)', 'Unique sorted A–Z', 'Case-sensitive unique'],
    placeholder: 'Paste List A, then "---", then List B (or one combined list)…',
    body: `
  function run(input, mode = 'Unique (preserve order)') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n');
    const lines = norm.split('\\n').map(s => s.trim()).filter(l => l && !/^---+$/.test(l));
    const cs = mode.startsWith('Case-sensitive');
    const seen = new Set(), out = [];
    for (const l of lines) {
      const k = cs ? l : l.toLowerCase();
      if (!seen.has(k)) { seen.add(k); out.push(l); }
    }
    if (mode === 'Unique sorted A–Z') out.sort((a, b) => a.localeCompare(b));
    return out.join('\\n');
  }`,
    tests: `
test('unions two lists removing duplicates with optional sorting', () => {
  assert.equal(run('b\\nA\\n---\\na\\nc', 'Unique (preserve order)'), 'b\\nA\\nc');
  assert.equal(run('b\\nA\\n---\\na\\nc', 'Unique sorted A–Z'), 'A\\nb\\nc');
  assert.equal(run('A\\n---\\na', 'Case-sensitive unique'), 'A\\na');
});`
  },
  {
    rank: 472, id: 'morse-prosigns', name: 'Morse prosigns & Q-codes', category: 'Text', icon: 'type',
    description: 'Look up, encode, and decode international Morse procedural signals and Q-codes.',
    tags: 'morse prosigns q-codes radio cw ham sos signals',
    maxInputBytes: 100000, code: true,
    sample: 'SOS AR BT SK QTH',
    modes: ['Lookup / Decode prosigns & Q-codes', 'Encode to Morse patterns', 'Reference table'],
    placeholder: 'Enter prosigns (SOS, AR, BT, SK), Q-codes (QTH, QSL), or Morse…',
    body: `
  const PROSIGNS = {
    SOS: ['...---...', 'Distress signal (Save Our Souls)'],
    AR: ['.-.-.', 'End of message / Out'],
    AS: ['.-...', 'Wait / Stand by'],
    BT: ['-...-', 'Break / New paragraph (=)'],
    BK: ['-...-.-', 'Break-in / Invite reply'],
    CT: ['-.-.-', 'Start copying / Attention'],
    KN: ['-.--.', 'Go ahead, named station only'],
    SK: ['...-.-', 'End of contact / Silent Key'],
    SN: ['...-.', 'Understood / Verified'],
    HH: ['........', 'Correction / Error (8 dits)'],
    CQ: ['-.-. --.-', 'Calling any station'],
    QTH: ['--.- - ....', 'My location is… / What is your location?'],
    QSL: ['--.- ... .-..', 'I acknowledge receipt'],
    QRM: ['--.- .-. --', 'Man-made interference'],
    QRN: ['--.- .-. -.', 'Static / atmospheric noise'],
    QRT: ['--.- .-. -', 'Stop sending / closing station'],
    QRZ: ['--.- .-. --..', 'Who is calling me?'],
    QSO: ['--.- ... ---', 'Direct two-way radio contact']
  };
  const BY_CODE = Object.fromEntries(Object.entries(PROSIGNS).map(([k, [c, d]]) => [c, [k, d]]));
  function run(input, mode = 'Lookup / Decode prosigns & Q-codes') {
    assertInput(input);
    if (mode === 'Reference table') {
      return Object.entries(PROSIGNS).map(([k, [c, d]]) => k.padEnd(5) + c.padEnd(14) + d).join('\\n');
    }
    const tokens = input.trim().split(/[\\s,/]+/).filter(Boolean);
    if (!tokens.length) return Object.entries(PROSIGNS).map(([k, [c, d]]) => k.padEnd(5) + c.padEnd(14) + d).join('\\n');
    if (mode === 'Encode to Morse patterns') {
      return tokens.map(t => {
        const hit = PROSIGNS[t.toUpperCase()];
        return hit ? t.toUpperCase() + ': ' + hit[0] : t + ': (unknown prosign)';
      }).join('\\n');
    }
    return tokens.map(t => {
      const up = t.toUpperCase();
      if (PROSIGNS[up]) return up.padEnd(5) + PROSIGNS[up][0].padEnd(14) + PROSIGNS[up][1];
      if (BY_CODE[t]) return BY_CODE[t][0].padEnd(5) + t.padEnd(14) + BY_CODE[t][1];
      return t + ': not in prosign/Q-code table';
    }).join('\\n');
  }`,
    tests: `
test('looks up, encodes, and decodes Morse prosigns and Q-codes', () => {
  assert.match(run('SOS QTH'), /Distress signal/);
  assert.match(run('...---...'), /SOS/);
  assert.equal(run('AR BT', 'Encode to Morse patterns'), 'AR: .-.-.\\nBT: -...-');
  assert.match(run('', 'Reference table'), /QSL/);
});`
  },
  {
    rank: 473, id: 'pig-latin', name: 'Pig Latin translator', category: 'Text', icon: 'type',
    description: 'Translate English text to Pig Latin preserving punctuation and capitalization.',
    tags: 'pig latin translator wordplay language game text',
    maxInputBytes: 250000, code: false,
    sample: 'Hello, world! Offline tools are quick and clever.',
    modes: ['Classic (-yay for vowels)', 'Alternate (-way for vowels)'],
    placeholder: 'Type English words or sentences…',
    body: `
  function convertWord(word, vsuf) {
    const isAllUp = word.length > 1 && word === word.toUpperCase();
    const isCap = /^[A-Z]/.test(word);
    const low = word.toLowerCase();
    let res;
    if (/^[aeiou]/.test(low)) {
      res = low + vsuf;
    } else {
      const m = /^([^aeiou]*qu|[^aeiouy]+|y[^aeiou]*)(.*)$/.exec(low);
      res = m && m[2] ? m[2] + m[1] + 'ay' : low + 'ay';
    }
    if (isAllUp) return res.toUpperCase();
    if (isCap) return res[0].toUpperCase() + res.slice(1);
    return res;
  }
  function run(input, mode = 'Classic (-yay for vowels)') {
    assertInput(input);
    const vsuf = mode.includes('-way') ? 'way' : 'yay';
    return input.replace(/[A-Za-z]+/g, w => convertWord(w, vsuf));
  }`,
    tests: `
test('translates English words to Pig Latin preserving punctuation and case', () => {
  assert.equal(run('Hello, apple quick!'), 'Ellohay, appleyay ickquay!');
  assert.equal(run('APPLE', 'Alternate (-way for vowels)'), 'APPLEWAY');
});`
  },
  {
    rank: 474, id: 'leetspeak', name: 'Leetspeak (1337) converter', category: 'Text', icon: 'type',
    description: 'Convert plain text to classic or advanced 1337speak and decode back to text.',
    tags: 'leetspeak 1337 hacker text converter decode encode',
    maxInputBytes: 250000, code: true,
    sample: 'Offline microtools work great!',
    modes: ['Classic 1337 (readable)', 'Advanced 1337', 'Decode 1337 to text'],
    placeholder: 'Type text to encode or 1337speak to decode…',
    body: `
  const BASIC = { a:'4', e:'3', i:'1', o:'0', s:'5', t:'7' };
  const ADV = { a:'4', b:'8', e:'3', g:'6', i:'1', l:'1', o:'0', s:'5', t:'7', z:'2' };
  const DEC = { '4':'a', '3':'e', '1':'i', '0':'o', '5':'s', '7':'t', '8':'b', '6':'g', '2':'z' };
  function run(input, mode = 'Classic 1337 (readable)') {
    assertInput(input);
    if (mode === 'Decode 1337 to text') {
      return input.replace(/[431057862]/g, c => DEC[c] || c);
    }
    const map = mode === 'Advanced 1337' ? ADV : BASIC;
    return Array.from(input).map(c => map[c.toLowerCase()] || c).join('');
  }`,
    tests: `
test('encodes and decodes classic and advanced leetspeak', () => {
  assert.equal(run('Elite tools', 'Classic 1337 (readable)'), '3l173 700l5');
  assert.equal(run('Bazinga', 'Advanced 1337'), '8421n64');
  assert.equal(run('7357', 'Decode 1337 to text'), 'test');
});`
  },
  {
    rank: 475, id: 'zalgo-strip', name: 'Zalgo & combining-mark stripper', category: 'Text', icon: 'type',
    description: 'Clean glitchy Zalgo text by stripping excessive Unicode combining diacritics.',
    tags: 'zalgo strip glitch text combining marks clean unicode',
    maxInputBytes: 400000, code: false,
    sample: 'H̸̨̛ȩ̵l̷̢l̶̛o̵̧ ̸̢M̵̛M̷̧T̸̨!',
    modes: ['Strip all combining marks', 'Cap to 1 combining mark (keep normal accents)', 'Count combining marks'],
    placeholder: 'Paste Zalgo or glitchy Unicode text here…',
    body: `
  const COMBINING_RE = /\\p{M}/u;
  function run(input, mode = 'Strip all combining marks') {
    assertInput(input);
    if (mode === 'Count combining marks') {
      const n = (input.match(/\\p{M}/gu) || []).length;
      const base = Array.from(input).filter(c => !COMBINING_RE.test(c)).length;
      return 'Base characters: ' + base + '\\nCombining marks: ' + n + '\\nRatio: ' + (base ? (n / base).toFixed(2) : '0.00') + ' marks/char';
    }
    if (mode.startsWith('Cap to 1')) {
      let out = '', runLen = 0;
      for (const ch of Array.from(input.normalize('NFD'))) {
        if (COMBINING_RE.test(ch)) {
          if (runLen < 1) { out += ch; runLen++; }
        } else {
          out += ch; runLen = 0;
        }
      }
      return out.normalize('NFC');
    }
    return input.normalize('NFD').replace(/\\p{M}+/gu, '');
  }`,
    tests: `
test('strips Zalgo combining marks while supporting accent-preserving cap mode', () => {
  assert.equal(run('H\\u0338\\u0328\\u031Be\\u0335l\\u0337lo!'), 'Hello!');
  assert.equal(run('Café\\u0300\\u0301\\u0302', 'Cap to 1 combining mark (keep normal accents)'), 'Café');
  assert.match(run('a\\u0301\\u0302', 'Count combining marks'), /Combining marks: 2/);
});`
  }
];

const DATA_SPECS = [
  {
    rank: 476, id: 'csv-stats', name: 'CSV profiler & column stats', category: 'Data & Web', icon: 'table',
    description: 'Inspect CSV row/column counts, missing values, unique counts, and numeric min/max/avg.',
    tags: 'csv stats profile summary columns missing numeric average',
    maxInputBytes: 400000, code: true,
    sample: 'item,category,price,qty\nKeyboard,Hardware,79.50,12\nMouse,Hardware,34.00,25\nCable,Accessory,9.50,\nDock,Hardware,149.00,8',
    modes: ['Column summary report', 'JSON report'],
    placeholder: 'Paste RFC 4180 CSV with a header row…',
    body: `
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
    if (q) throw new Error('Unterminated quoted CSV field.');
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ''));
  }
  const cleanNum = n => { const v = Number(n.toPrecision(10)); return Object.is(v, -0) ? 0 : v; };
  function run(input, mode = 'Column summary report') {
    assertInput(input);
    const clean = input.replace(/^\\uFEFF/, '').trim();
    if (!clean) return 'Empty CSV.';
    const rows = parseCsv(clean);
    const headers = rows[0].map((h, i) => h.trim() || ('col_' + (i + 1)));
    const data = rows.slice(1);
    const cols = headers.map((name, ci) => {
      let empty = 0;
      const uniq = new Set(), nums = [];
      for (const r of data) {
        const v = (r[ci] ?? '').trim();
        if (!v) { empty++; continue; }
        uniq.add(v);
        const n = Number(v);
        if (Number.isFinite(n)) nums.push(n);
      }
      const nonEmpty = data.length - empty;
      const isNum = nonEmpty > 0 && nums.length === nonEmpty;
      const stat = { name, nonEmpty, empty, unique: uniq.size, type: isNum ? 'number' : 'text' };
      if (isNum) {
        const sum = nums.reduce((a, b) => a + b, 0);
        stat.min = cleanNum(Math.min(...nums));
        stat.max = cleanNum(Math.max(...nums));
        stat.avg = cleanNum(sum / nums.length);
      }
      return stat;
    });
    if (mode === 'JSON report') return JSON.stringify({ rows: data.length, columns: headers.length, stats: cols }, null, 2);
    const lines = ['Rows: ' + data.length + ' · Columns: ' + headers.length, ''];
    for (const c of cols) {
      let line = c.name + ' [' + c.type + '] — filled: ' + c.nonEmpty + ', empty: ' + c.empty + ', unique: ' + c.unique;
      if (c.type === 'number') line += ' · min ' + c.min + ', max ' + c.max + ', avg ' + c.avg;
      lines.push(line);
    }
    return assertOutput(lines.join('\\n'));
  }`,
    tests: `
test('profiles CSV columns with missing counts and numeric min/max/avg', () => {
  const rep = JSON.parse(run('name,score\\nAda,10\\nLin,20\\nSam,', 'JSON report'));
  assert.equal(rep.rows, 3);
  assert.equal(rep.stats[1].empty, 1);
  assert.equal(rep.stats[1].avg, 15);
  assert.throws(() => run('a,"unclosed'), /Unterminated quoted/);
});`
  },
  {
    rank: 477, id: 'csv-transpose', name: 'CSV transpose (rows ↔ columns)', category: 'Data & Web', icon: 'table',
    description: 'Flip CSV rows into columns and columns into rows preserving RFC 4180 quoting.',
    tags: 'csv transpose pivot flip rows columns table matrix',
    maxInputBytes: 400000, code: true,
    sample: 'metric,Q1,Q2,Q3\nUsers,120,240,410\nLatency_ms,42,38,31',
    modes: ['Transpose to CSV', 'Transpose to TSV'],
    placeholder: 'Paste CSV rows to transpose…',
    body: `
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
    if (q) throw new Error('Unterminated quoted CSV field.');
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ''));
  }
  function esc(v, sep) {
    const s = String(v ?? '');
    if (sep === '\\t') return s.replace(/[\\t\\r\\n]+/g, ' ');
    return /[",\\r\\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function run(input, mode = 'Transpose to CSV') {
    assertInput(input);
    const clean = input.replace(/^\\uFEFF/, '').trim();
    if (!clean) return '';
    const rows = parseCsv(clean);
    const cols = Math.max(...rows.map(r => r.length));
    if (cols * rows.length > 250000) throw new Error('Table exceeds the 250,000-cell limit.');
    const sep = mode === 'Transpose to TSV' ? '\\t' : ',';
    const out = [];
    for (let c = 0; c < cols; c++) {
      const line = [];
      for (let r = 0; r < rows.length; r++) line.push(esc(rows[r][c] ?? '', sep));
      out.push(line.join(sep));
    }
    return assertOutput(out.join('\\n'));
  }`,
    tests: `
test('transposes CSV rows into columns preserving quoted commas', () => {
  assert.equal(run('a,b\\n"1,2",3'), 'a,"1,2"\\nb,3');
  assert.equal(run('a,b\\n1,2', 'Transpose to TSV'), 'a\\t1\\nb\\t2');
});`
  },
  {
    rank: 478, id: 'csv-sort-column', name: 'CSV sort by column', category: 'Data & Web', icon: 'table',
    description: 'Sort CSV data rows ascending or descending by header name or column index.',
    tags: 'csv sort column order numeric ascending descending table',
    maxInputBytes: 400000, code: true,
    sample: 'score\n---\nname,score,city\nLin,92,London\nAda,100,Bristol\nSam,85,Dublin',
    modes: ['Ascending (numeric-aware)', 'Descending (numeric-aware)', 'Ascending (text A–Z)'],
    placeholder: 'Line 1: column name or 1-based number, Line 2: ---, Lines below: CSV…',
    body: `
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
    if (q) throw new Error('Unterminated quoted CSV field.');
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ''));
  }
  const esc = v => /[",\\r\\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  const cmp = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare;
  function run(input, mode = 'Ascending (numeric-aware)') {
    assertInput(input);
    const norm = input.replace(/^\\uFEFF/, '').replace(/\\r\\n?/g, '\\n').trim();
    if (!norm) return '';
    const sep = norm.indexOf('\\n---\\n');
    let spec = '1', csv = norm;
    if (sep !== -1) { spec = norm.slice(0, sep).trim(); csv = norm.slice(sep + 5); }
    const rows = parseCsv(csv);
    if (rows.length <= 1) return csv;
    const headers = rows[0].map(h => h.trim());
    let idx = 0;
    if (/^\\d+$/.test(spec)) {
      idx = Number(spec) - 1;
      if (idx < 0 || idx >= headers.length) throw new Error('Column index ' + spec + ' out of range (1–' + headers.length + ').');
    } else {
      idx = headers.findIndex(h => h.toLowerCase() === spec.toLowerCase());
      if (idx === -1) throw new Error('Column "' + spec + '" not found.');
    }
    const desc = mode.startsWith('Descending');
    const numeric = mode.includes('numeric');
    const body = rows.slice(1).sort((a, b) => {
      const av = (a[idx] ?? '').trim(), bv = (b[idx] ?? '').trim();
      let d;
      if (numeric && av !== '' && bv !== '' && Number.isFinite(Number(av)) && Number.isFinite(Number(bv))) {
        d = Number(av) - Number(bv);
      } else {
        d = cmp(av, bv);
      }
      return desc ? -d : d;
    });
    return assertOutput([rows[0], ...body].map(r => r.map(c => esc(c ?? '')).join(',')).join('\\n'));
  }`,
    tests: `
test('sorts CSV rows ascending and descending numerically and alphabetically', () => {
  const src = 'score\\n---\\nname,score\\nA,100\\nB,20\\nC,3';
  assert.equal(run(src, 'Ascending (numeric-aware)'), 'name,score\\nC,3\\nB,20\\nA,100');
  assert.equal(run(src, 'Descending (numeric-aware)'), 'name,score\\nA,100\\nB,20\\nC,3');
  assert.throws(() => run('missing\\n---\\na,b\\n1,2'), /not found/);
});`
  },
  {
    rank: 479, id: 'csv-dedupe-rows', name: 'CSV deduplicate rows', category: 'Data & Web', icon: 'table',
    description: 'Remove duplicate CSV rows across full rows or by a specific key column.',
    tags: 'csv dedupe duplicate rows unique key clean table',
    maxInputBytes: 400000, code: true,
    sample: 'email\n---\nname,email,role\nAda,ada@example.invalid,Eng\nAda 2,ada@example.invalid,Lead\nLin,lin@example.invalid,Arch',
    modes: ['Dedupe by key column (or full row)', 'Dedupe exact full rows', 'Report duplicates only'],
    placeholder: 'Optional: key column name + "---" + CSV, or paste CSV directly…',
    body: `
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
    if (q) throw new Error('Unterminated quoted CSV field.');
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ''));
  }
  const esc = v => /[",\\r\\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  function run(input, mode = 'Dedupe by key column (or full row)') {
    assertInput(input);
    const norm = input.replace(/^\\uFEFF/, '').replace(/\\r\\n?/g, '\\n').trim();
    if (!norm) return '';
    const sep = norm.indexOf('\\n---\\n');
    const spec = sep !== -1 ? norm.slice(0, sep).trim() : '';
    const rows = parseCsv(sep !== -1 ? norm.slice(sep + 5) : norm);
    if (rows.length <= 1) return rows.map(r => r.map(esc).join(',')).join('\\n');
    let keyIdx = -1;
    if (spec && mode !== 'Dedupe exact full rows') {
      const headers = rows[0].map(h => h.trim());
      keyIdx = /^\\d+$/.test(spec) ? Number(spec) - 1 : headers.findIndex(h => h.toLowerCase() === spec.toLowerCase());
      if (keyIdx < 0 || keyIdx >= headers.length) throw new Error('Key column "' + spec + '" not found.');
    }
    const seen = new Set(), kept = [rows[0]], dups = [];
    for (let i = 1; i < rows.length; i++) {
      const k = keyIdx === -1 ? JSON.stringify(rows[i]) : (rows[i][keyIdx] ?? '').trim().toLowerCase();
      if (seen.has(k)) dups.push(rows[i]);
      else { seen.add(k); kept.push(rows[i]); }
    }
    if (mode === 'Report duplicates only') {
      return dups.length ? [rows[0], ...dups].map(r => r.map(esc).join(',')).join('\\n') : 'No duplicate rows found.';
    }
    return assertOutput(kept.map(r => r.map(esc).join(',')).join('\\n'));
  }`,
    tests: `
test('deduplicates CSV rows by key column or full row and reports duplicates', () => {
  const src = 'id\\n---\\nid,val\\n1,a\\n1,b\\n2,c';
  assert.equal(run(src), 'id,val\\n1,a\\n2,c');
  assert.equal(run(src, 'Report duplicates only'), 'id,val\\n1,b');
  assert.equal(run('a,b\\n1,2\\n1,2\\n3,4', 'Dedupe exact full rows'), 'a,b\\n1,2\\n3,4');
});`
  },
  {
    rank: 480, id: 'csv-filter-rows', name: 'CSV row filter', category: 'Data & Web', icon: 'table',
    description: 'Filter CSV rows by column rule (col=val, col!=val, or col~contains).',
    tags: 'csv filter rows query where column search table',
    maxInputBytes: 400000, code: true,
    sample: 'city=London\n---\nname,role,city\nAda,Engineer,London\nLin,Architect,Berlin\nSam,Designer,London',
    modes: ['Filter matching rows', 'Exclude matching rows', 'Count matches only'],
    placeholder: 'Line 1: column=value (or !=, ~), Line 2: ---, Lines below: CSV…',
    body: `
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
    if (q) throw new Error('Unterminated quoted CSV field.');
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ''));
  }
  const esc = v => /[",\\r\\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  function run(input, mode = 'Filter matching rows') {
    assertInput(input);
    const norm = input.replace(/^\\uFEFF/, '').replace(/\\r\\n?/g, '\\n').trim();
    const sep = norm.indexOf('\\n---\\n');
    if (sep === -1) throw new Error('Put rule "column=value" (or !=, ~) on line 1, then "---", then CSV below.');
    const m = /^([^=!~]+?)(!=|=|~)(.*)$/.exec(norm.slice(0, sep).trim());
    if (!m) throw new Error('Rule must be "column=value", "column!=value", or "column~substring".');
    const [, colSpec, op, needleRaw] = m;
    const rows = parseCsv(norm.slice(sep + 5));
    if (!rows.length) return '';
    const headers = rows[0].map(h => h.trim());
    const idx = /^\\d+$/.test(colSpec.trim()) ? Number(colSpec.trim()) - 1 : headers.findIndex(h => h.toLowerCase() === colSpec.trim().toLowerCase());
    if (idx < 0 || idx >= headers.length) throw new Error('Column "' + colSpec.trim() + '" not found.');
    const needle = needleRaw.trim().toLowerCase();
    const exclude = mode === 'Exclude matching rows';
    const matched = rows.slice(1).filter(r => {
      const val = (r[idx] ?? '').trim().toLowerCase();
      const hit = op === '=' ? val === needle : op === '!=' ? val !== needle : val.includes(needle);
      return exclude ? !hit : hit;
    });
    if (mode === 'Count matches only') return 'Matched rows: ' + matched.length + ' of ' + (rows.length - 1);
    return assertOutput([rows[0], ...matched].map(r => r.map(c => esc(c ?? '')).join(',')).join('\\n'));
  }`,
    tests: `
test('filters CSV rows with =, !=, and ~ operators cleanly', () => {
  const base = 'name,city\\nAda,London\\nLin,Berlin\\nSam,New London';
  assert.equal(run('city=London\\n---\\n' + base), 'name,city\\nAda,London');
  assert.equal(run('city~london\\n---\\n' + base), 'name,city\\nAda,London\\nSam,New London');
  assert.equal(run('city=London\\n---\\n' + base, 'Count matches only'), 'Matched rows: 1 of 3');
});`
  },
  {
    rank: 481, id: 'csv-to-sql', name: 'CSV to SQL INSERT generator', category: 'Data & Web', icon: 'table',
    description: 'Convert CSV rows into SQL INSERT INTO and CREATE TABLE statements safely.',
    tags: 'csv sql insert create table database seed export',
    maxInputBytes: 400000, code: true,
    sample: 'id,name,active,score\n1,Ada O\'Brien,true,98.5\n2,Lin Chen,false,',
    modes: ['SQL INSERT (standard)', 'CREATE TABLE + INSERT', 'Multi-row INSERT'],
    placeholder: 'Paste CSV with a header row (optional line 1: table_name + ---)…',
    body: `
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
    if (q) throw new Error('Unterminated quoted CSV field.');
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ''));
  }
  const qId = s => '"' + (s.trim().replace(/[^A-Za-z0-9_]/g, '_') || 'col') + '"';
  function sqlVal(v) {
    const t = String(v ?? '').trim();
    if (t === '' || t.toLowerCase() === 'null') return 'NULL';
    if (/^(?:true|false)$/i.test(t)) return t.toUpperCase();
    if (/^-?(?:0|[1-9]\\d*)(?:\\.\\d+)?$/.test(t)) return t;
    return "'" + String(v).replace(/'/g, "''") + "'";
  }
  function run(input, mode = 'SQL INSERT (standard)') {
    assertInput(input);
    const norm = input.replace(/^\\uFEFF/, '').replace(/\\r\\n?/g, '\\n').trim();
    if (!norm) return '';
    const sep = norm.indexOf('\\n---\\n');
    const tbl = qId(sep !== -1 ? norm.slice(0, sep).trim() : 'records');
    const rows = parseCsv(sep !== -1 ? norm.slice(sep + 5) : norm);
    if (rows.length < 2) throw new Error('Provide a header row and at least one data row.');
    const cols = rows[0].map((h, i) => qId(h || ('col_' + (i + 1))));
    const data = rows.slice(1);
    const colList = '(' + cols.join(', ') + ')';
    const out = [];
    if (mode === 'CREATE TABLE + INSERT') {
      const defs = cols.map((c, ci) => {
        const vals = data.map(r => (r[ci] ?? '').trim()).filter(Boolean);
        const isInt = vals.length && vals.every(v => /^-?\\d+$/.test(v));
        const isNum = !isInt && vals.length && vals.every(v => /^-?\\d+(?:\\.\\d+)?$/.test(v));
        const isBool = vals.length && vals.every(v => /^(?:true|false)$/i.test(v));
        return '  ' + c + ' ' + (isInt ? 'INTEGER' : isNum ? 'REAL' : isBool ? 'BOOLEAN' : 'TEXT');
      });
      out.push('CREATE TABLE ' + tbl + ' (\\n' + defs.join(',\\n') + '\\n);\\n');
    }
    if (mode === 'Multi-row INSERT') {
      const tuples = data.map(r => '  (' + cols.map((_, i) => sqlVal(r[i] ?? '')).join(', ') + ')');
      out.push('INSERT INTO ' + tbl + ' ' + colList + ' VALUES\\n' + tuples.join(',\\n') + ';');
    } else {
      for (const r of data) {
        out.push('INSERT INTO ' + tbl + ' ' + colList + ' VALUES (' + cols.map((_, i) => sqlVal(r[i] ?? '')).join(', ') + ');');
      }
    }
    return assertOutput(out.join('\\n'));
  }`,
    tests: `
test('generates escaped SQL INSERT and CREATE TABLE statements from CSV', () => {
  const sql = run("id,name\\n1,O'Reilly\\n2,");
  assert.ok(sql.includes("INSERT INTO \\"records\\" (\\"id\\", \\"name\\") VALUES (1, 'O''Reilly');"));
  assert.ok(sql.includes('VALUES (2, NULL);'));
  assert.ok(run('id,name\\n1,Ada', 'CREATE TABLE + INSERT').includes('CREATE TABLE "records"'));
});`
  },
  {
    rank: 482, id: 'csv-to-html-table', name: 'CSV to HTML table', category: 'Data & Web', icon: 'code',
    description: 'Convert CSV into clean, HTML-escaped semantic <table> markup.',
    tags: 'csv html table thead tbody markup escape export',
    maxInputBytes: 400000, code: true,
    sample: 'Tool,Category,Offline\nJSON Formatter,Data & Web,Yes\nHash & SHA,Security,Yes',
    modes: ['Pretty HTML (<thead> + <tbody>)', 'Compact single-line HTML', 'No header row (<tbody> only)'],
    placeholder: 'Paste CSV rows to convert to an HTML table…',
    body: `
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
    if (q) throw new Error('Unterminated quoted CSV field.');
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ''));
  }
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  function run(input, mode = 'Pretty HTML (<thead> + <tbody>)') {
    assertInput(input);
    const clean = input.replace(/^\\uFEFF/, '').trim();
    if (!clean) return '';
    const rows = parseCsv(clean);
    const noHead = mode.startsWith('No header');
    const compact = mode.startsWith('Compact');
    const cols = Math.max(...rows.map(r => r.length));
    const pad = r => Array.from({ length: cols }, (_, i) => r[i] ?? '');
    const tr = (r, tag) => '    <tr>' + pad(r).map(c => '<' + tag + '>' + esc(c) + '</' + tag + '>').join('') + '</tr>';
    const parts = ['<table>'];
    if (!noHead) {
      parts.push('  <thead>', tr(rows[0], 'th'), '  </thead>');
    }
    const body = noHead ? rows : rows.slice(1);
    parts.push('  <tbody>', ...body.map(r => tr(r, 'td')), '  </tbody>', '</table>');
    const out = compact ? parts.map(l => l.trim()).join('') : parts.join('\\n');
    return assertOutput(out);
  }`,
    tests: `
test('generates HTML-escaped semantic table markup from CSV', () => {
  const html = run('Name,Note\\nAda,"<script>x</script>"');
  assert.ok(html.includes('<th>Name</th>'));
  assert.ok(html.includes('<td>&lt;script&gt;x&lt;/script&gt;</td>'));
  assert.ok(!html.includes('<script>'));
});`
  },
  {
    rank: 483, id: 'csv-to-xml', name: 'CSV to XML converter', category: 'Data & Web', icon: 'code',
    description: 'Convert CSV rows into well-formed, entity-escaped XML elements.',
    tags: 'csv xml export convert elements attributes feed',
    maxInputBytes: 400000, code: true,
    sample: 'id,name,city\n1,Ada & Lin,London\n2,Sam <Dev>,Berlin',
    modes: ['Element nodes (<row><col>)', 'Attribute nodes (<row col="..."/>)'],
    placeholder: 'Paste CSV with header row…',
    body: `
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
    if (q) throw new Error('Unterminated quoted CSV field.');
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ''));
  }
  const escXml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  function safeTag(s, i) {
    let t = s.trim().replace(/[^A-Za-z0-9_.-]+/g, '_').replace(/^_+/, '');
    if (!t || !/^[A-Za-z_]/.test(t) || /^xml/i.test(t)) t = 'col_' + (i + 1);
    return t;
  }
  function run(input, mode = 'Element nodes (<row><col>)') {
    assertInput(input);
    const clean = input.replace(/^\\uFEFF/, '').trim();
    if (!clean) return '';
    const rows = parseCsv(clean);
    if (!rows.length) return '';
    const tags = rows[0].map((h, i) => safeTag(h, i));
    const lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<rows>'];
    for (const r of rows.slice(1)) {
      if (mode.startsWith('Attribute')) {
        const attrs = tags.map((t, i) => t + '="' + escXml(r[i] ?? '') + '"').join(' ');
        lines.push('  <row ' + attrs + ' />');
      } else {
        lines.push('  <row>');
        tags.forEach((t, i) => lines.push('    <' + t + '>' + escXml(r[i] ?? '') + '</' + t + '>'));
        lines.push('  </row>');
      }
    }
    lines.push('</rows>');
    return assertOutput(lines.join('\\n'));
  }`,
    tests: `
test('converts CSV into well-formed XML escaping special characters and unsafe tag names', () => {
  const xml = run('1st,note\\nA,"x & <y>"');
  assert.ok(xml.includes('<col_1>A</col_1>'));
  assert.ok(xml.includes('<note>x &amp; &lt;y&gt;</note>'));
  assert.ok(run('a,b\\n1,2', 'Attribute nodes (<row col="..."/>)').includes('<row a="1" b="2" />'));
});`
  },
  {
    rank: 484, id: 'tsv-to-json', name: 'TSV to JSON converter', category: 'Data & Web', icon: 'braces',
    description: 'Convert tab-separated (TSV) spreadsheet pastes into typed JSON objects or arrays.',
    tags: 'tsv tab separated json excel paste spreadsheet convert',
    maxInputBytes: 400000, code: true,
    sample: 'id\tname\tscore\tactive\n1\tAda\t99.5\ttrue\n2\tLin\t88\tfalse',
    modes: ['JSON array of objects (auto types)', 'JSON objects (all strings)', '2D JSON array'],
    placeholder: 'Paste tab-separated (TSV) spreadsheet rows…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function cast(v) {
    const t = v.trim();
    if (t === '') return '';
    if (t === 'true') return true;
    if (t === 'false') return false;
    if (t === 'null') return null;
    if (/^-?(?:0|[1-9]\\d*)(?:\\.\\d+)?$/.test(t)) return Number(t);
    return v;
  }
  function run(input, mode = 'JSON array of objects (auto types)') {
    assertInput(input);
    const lines = input.replace(/^\\uFEFF/, '').replace(/\\r\\n?/g, '\\n').split('\\n').filter(l => l.length > 0);
    if (!lines.length) return '[]';
    const rows = lines.map(l => l.split('\\t'));
    if (mode === '2D JSON array') return assertOutput(JSON.stringify(rows, null, 2));
    const headers = rows[0].map((h, i) => h.trim() || ('col_' + (i + 1)));
    for (const h of headers) if (BLOCKED.has(h)) throw new Error('Unsafe column header "' + h + '" is not permitted.');
    const auto = mode.includes('auto types');
    const out = rows.slice(1).map(r => {
      const obj = Object.create(null);
      headers.forEach((h, i) => {
        const raw = r[i] ?? '';
        Object.defineProperty(obj, h, { value: auto ? cast(raw) : raw, enumerable: true, writable: true, configurable: true });
      });
      return obj;
    });
    return assertOutput(JSON.stringify(out, null, 2));
  }`,
    tests: `
test('converts TSV to typed JSON objects and blocks prototype headers', () => {
  assert.deepEqual(JSON.parse(run('id\\tname\\tok\\n1\\tAda\\ttrue')), [{ id: 1, name: 'Ada', ok: true }]);
  assert.deepEqual(JSON.parse(run('a\\tb\\n1\\t2', '2D JSON array')), [['a', 'b'], ['1', '2']]);
  assert.throws(() => run('__proto__\\ta\\n1\\t2'), /Unsafe column header/);
});`
  },
  {
    rank: 485, id: 'json-to-tsv', name: 'JSON to TSV exporter', category: 'Data & Web', icon: 'table',
    description: 'Export JSON arrays of objects to spreadsheet-ready tab-separated (TSV) rows.',
    tags: 'json tsv tab spreadsheet excel export flatten table',
    maxInputBytes: 400000, code: true,
    sample: '[{"id":1,"name":"Ada","meta":{"city":"London"}},{"id":2,"name":"Lin","meta":{"city":"Berlin"}}]',
    modes: ['TSV (flatten nested)', 'TSV (stringify nested)'],
    placeholder: 'Paste a JSON array of objects to export as TSV…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function flat(obj, pre, d, map) {
    if (d > 32) throw new Error('JSON nesting exceeds 32 levels.');
    for (const k of Object.keys(obj)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const p = pre ? pre + '.' + k : k;
      const v = obj[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, p, d + 1, map);
      else map.set(p, Array.isArray(v) ? JSON.stringify(v) : (v ?? ''));
    }
  }
  const cleanCell = v => String(v ?? '').replace(/[\\t\\r\\n]+/g, ' ');
  function run(input, mode = 'TSV (flatten nested)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    if (!Array.isArray(data)) throw new Error('JSON root must be an array of objects.');
    if (!data.length) return '';
    const flatten = mode.includes('flatten');
    const hdrs = new Set(), rows = [];
    for (const item of data) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Every array item must be an object.');
      const m = new Map();
      if (flatten) flat(item, '', 0, m);
      else {
        for (const k of Object.keys(item)) {
          if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
          const v = item[k];
          m.set(k, v && typeof v === 'object' ? JSON.stringify(v) : (v ?? ''));
        }
      }
      for (const k of m.keys()) hdrs.add(k);
      rows.push(m);
    }
    const cols = [...hdrs];
    const out = [cols.map(cleanCell).join('\\t')];
    for (const m of rows) out.push(cols.map(c => cleanCell(m.has(c) ? m.get(c) : '')).join('\\t'));
    return assertOutput(out.join('\\n'));
  }`,
    tests: `
test('exports nested JSON arrays to clean TSV and blocks prototype keys', () => {
  assert.equal(run('[{"a":1,"b":{"c":"x\\\\ty"}}]'), 'a\\tb.c\\n1\\tx y');
  assert.throws(() => run('[{"__proto__":{"x":1}}]'), /Unsafe key/);
  assert.throws(() => run('{}'), /JSON root must be an array/);
});`
  },
  {
    rank: 486, id: 'json-to-xml', name: 'JSON to XML converter', category: 'Data & Web', icon: 'code',
    description: 'Convert JSON objects and arrays into valid, escaped XML documents safely.',
    tags: 'json xml convert serialize document elements tags',
    maxInputBytes: 400000, code: true,
    sample: '{"project":{"name":"MMT","offline":true,"tags":["local","fast"]}}',
    modes: ['Pretty XML (2 spaces)', 'Compact XML'],
    placeholder: 'Paste JSON object or array to convert to XML…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  function safeName(k) {
    let n = String(k).replace(/[^A-Za-z0-9_.-]+/g, '_');
    if (!n || !/^[A-Za-z_]/.test(n) || /^xml/i.test(n)) n = 'item_' + n;
    return n;
  }
  function toXml(val, tag, indent, pretty, depth) {
    if (depth > 32) throw new Error('JSON nesting exceeds 32 levels.');
    const t = safeName(tag);
    const pad = pretty ? '  '.repeat(indent) : '';
    const nl = pretty ? '\\n' : '';
    if (val === null || val === undefined) return pad + '<' + t + ' />';
    if (typeof val !== 'object') return pad + '<' + t + '>' + esc(val) + '</' + t + '>';
    if (Array.isArray(val)) {
      if (!val.length) return pad + '<' + t + ' />';
      return val.map(v => toXml(v, t, indent, pretty, depth + 1)).join(nl);
    }
    const keys = Object.keys(val);
    for (const k of keys) if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
    if (!keys.length) return pad + '<' + t + ' />';
    const inner = keys.map(k => toXml(val[k], k, indent + 1, pretty, depth + 1)).join(nl);
    return pad + '<' + t + '>' + nl + inner + nl + pad + '</' + t + '>';
  }
  function run(input, mode = 'Pretty XML (2 spaces)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const pretty = !mode.startsWith('Compact');
    const nl = pretty ? '\\n' : '';
    let body;
    if (data && typeof data === 'object' && !Array.isArray(data) && Object.keys(data).length === 1) {
      const k = Object.keys(data)[0];
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      body = toXml(data[k], k, 0, pretty, 0);
    } else {
      body = toXml(data, 'root', 0, pretty, 0);
    }
    return assertOutput('<?xml version="1.0" encoding="UTF-8"?>' + nl + body);
  }`,
    tests: `
test('converts JSON objects and arrays to escaped XML with safety guards', () => {
  const xml = run('{"doc":{"msg":"a & <b>","list":[1,2]}}');
  assert.ok(xml.includes('<msg>a &amp; &lt;b&gt;</msg>'));
  assert.ok(xml.includes('<list>1</list>'));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 487, id: 'json-to-yaml', name: 'JSON to YAML converter', category: 'Data & Web', icon: 'code',
    description: 'Convert JSON payloads into clean, readable YAML with proper scalar quoting.',
    tags: 'json yaml yml config convert kubernetes docker',
    maxInputBytes: 400000, code: true,
    sample: '{"name":"mmt","version":"5.0","offline":true,"limits":{"js":40960},"tags":["fast","local"]}',
    modes: ['YAML (2-space indent)', 'YAML (4-space indent)'],
    placeholder: 'Paste JSON to convert to YAML…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const RESERVED = /^(?:true|false|yes|no|on|off|null|~|[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?)$/i;
  function fmtScalar(v) {
    if (v === null) return 'null';
    if (typeof v === 'boolean' || typeof v === 'number') return String(v);
    const s = String(v);
    if (!s || RESERVED.test(s) || /^[-?:,\\[\\]{}#&*!|>'"%@\`\\s]|[\\n\\r\\t:]|\\s$/.test(s)) return JSON.stringify(s);
    return s;
  }
  function emit(val, lvl, sp, depth) {
    if (depth > 32) throw new Error('JSON nesting exceeds 32 levels.');
    const pad = sp.repeat(lvl);
    if (val === null || typeof val !== 'object') return fmtScalar(val);
    if (Array.isArray(val)) {
      if (!val.length) return '[]';
      return val.map(item => {
        if (item !== null && typeof item === 'object') {
          if (Array.isArray(item) && !item.length) return pad + '- []';
          if (!Array.isArray(item) && !Object.keys(item).length) return pad + '- {}';
          const child = emit(item, lvl + 1, sp, depth + 1);
          return pad + '-\\n' + child;
        }
        return pad + '- ' + fmtScalar(item);
      }).join('\\n');
    }
    const keys = Object.keys(val);
    if (!keys.length) return '{}';
    const lines = [];
    for (const k of keys) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const ks = /^[A-Za-z0-9_.-]+$/.test(k) && !RESERVED.test(k) ? k : JSON.stringify(k);
      const v = val[k];
      if (v !== null && typeof v === 'object') {
        const empty = Array.isArray(v) ? !v.length : !Object.keys(v).length;
        lines.push(empty ? pad + ks + ': ' + (Array.isArray(v) ? '[]' : '{}') : pad + ks + ':\\n' + emit(v, lvl + 1, sp, depth + 1));
      } else {
        lines.push(pad + ks + ': ' + fmtScalar(v));
      }
    }
    return lines.join('\\n');
  }
  function run(input, mode = 'YAML (2-space indent)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const sp = mode.includes('4-space') ? '    ' : '  ';
    return assertOutput(emit(data, 0, sp, 0));
  }`,
    tests: `
test('converts nested JSON to YAML quoting ambiguous strings and blocking prototype keys', () => {
  const y = run('{"ok":true,"str":"true","arr":[1,"a:b"]}');
  assert.ok(y.includes('ok: true'));
  assert.ok(y.includes('str: "true"'));
  assert.ok(y.includes('  - "a:b"'));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 488, id: 'json-to-ini', name: 'JSON to INI config converter', category: 'Data & Web', icon: 'code',
    description: 'Convert JSON objects into INI [section] key=value configuration files.',
    tags: 'json ini config properties sections settings convert',
    maxInputBytes: 250000, code: true,
    sample: '{"app":"mmt","server":{"host":"127.0.0.1","port":8080},"limits":{"offline":true,"js_kb":40}}',
    modes: ['INI (standard)', 'INI (spaced = )'],
    placeholder: 'Paste a JSON object to convert to INI…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function fmtVal(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'boolean' || typeof v === 'number') return String(v);
    const s = Array.isArray(v) ? v.join(', ') : String(v);
    return /[\\r\\n;#"]|^\\s|\\s$/.test(s) ? JSON.stringify(s) : s;
  }
  function flattenSec(obj, pre, d, out) {
    if (d > 16) throw new Error('Nesting exceeds 16 levels.');
    for (const k of Object.keys(obj)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const p = pre ? pre + '.' + k : k;
      const v = obj[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) flattenSec(v, p, d + 1, out);
      else out.push([p, fmtVal(v)]);
    }
  }
  function run(input, mode = 'INI (standard)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Root JSON value must be an object.');
    const eq = mode.includes('spaced') ? ' = ' : '=';
    const rootLines = [], sections = [];
    for (const k of Object.keys(data)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const v = data[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        const pairs = [];
        flattenSec(v, '', 0, pairs);
        sections.push('[' + k + ']\\n' + pairs.map(([pk, pv]) => pk + eq + pv).join('\\n'));
      } else {
        rootLines.push(k + eq + fmtVal(v));
      }
    }
    return assertOutput([...rootLines, ...(rootLines.length && sections.length ? [''] : []), ...sections.join('\\n\\n').split('\\n')].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\\n'));
  }`,
    tests: `
test('converts JSON objects to INI sections and keys safely', () => {
  const ini = run('{"name":"mmt","db":{"host":"localhost","port":5432}}');
  assert.ok(ini.includes('name=mmt'));
  assert.ok(ini.includes('[db]\\nhost=localhost\\nport=5432'));
  assert.throws(() => run('[]'), /must be an object/);
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 489, id: 'json-to-toml', name: 'JSON to TOML converter', category: 'Data & Web', icon: 'code',
    description: 'Serialize JSON objects and nested tables into valid TOML configuration.',
    tags: 'json toml config cargo pyproject rust convert',
    maxInputBytes: 250000, code: true,
    sample: '{"package":{"name":"mmt","version":"5.0.0","keywords":["offline","local"]},"limits":{"max_js":40960,"strict":true}}',
    modes: ['Standard TOML'],
    placeholder: 'Paste a JSON object to convert to TOML…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const keyFmt = k => /^[A-Za-z0-9_-]+$/.test(k) ? k : JSON.stringify(k);
  function valFmt(v, d) {
    if (d > 32) throw new Error('Nesting exceeds 32 levels.');
    if (v === null) return '""';
    if (typeof v === 'boolean' || typeof v === 'number') return String(v);
    if (typeof v === 'string') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(x => valFmt(x, d + 1)).join(', ') + ']';
    const pairs = Object.keys(v).map(k => {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      return keyFmt(k) + ' = ' + valFmt(v[k], d + 1);
    });
    return '{ ' + pairs.join(', ') + ' }';
  }
  function emitTable(obj, path, d, out) {
    if (d > 32) throw new Error('Nesting exceeds 32 levels.');
    const scalars = [], tables = [];
    for (const k of Object.keys(obj)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const v = obj[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) tables.push([k, v]);
      else scalars.push([k, v]);
    }
    if (path.length && (scalars.length || !tables.length)) out.push('[' + path.map(keyFmt).join('.') + ']');
    for (const [k, v] of scalars) out.push(keyFmt(k) + ' = ' + valFmt(v, d + 1));
    for (const [k, v] of tables) {
      if (out.length && out[out.length - 1] !== '') out.push('');
      emitTable(v, [...path, k], d + 1, out);
    }
  }
  function run(input) {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('TOML root must be a JSON object.');
    const out = [];
    emitTable(data, [], 0, out);
    return assertOutput(out.join('\\n'));
  }`,
    tests: `
test('converts nested JSON objects into valid TOML tables and arrays', () => {
  const toml = run('{"title":"MMT","pkg":{"name":"core","tags":["a","b"]}}');
  assert.ok(toml.includes('title = "MMT"'));
  assert.ok(toml.includes('[pkg]\\nname = "core"\\ntags = ["a", "b"]'));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 490, id: 'json-to-query', name: 'JSON ↔ URL query string', category: 'Data & Web', icon: 'link',
    description: 'Convert JSON objects into encoded URL query strings and parse query strings back.',
    tags: 'json query string url params form encode decode',
    maxInputBytes: 200000, code: true,
    sample: '{"q":"offline tools","page":2,"tags":["text","data"],"filter":{"tier":2}}',
    modes: ['JSON to query string (dot keys)', 'JSON to query string (bracket keys)', 'Query string to JSON'],
    placeholder: 'Paste a JSON object or ?a=1&b=2 query string…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function flatten(obj, pre, bracket, d, out) {
    if (d > 16) throw new Error('Nesting exceeds 16 levels.');
    for (const k of Object.keys(obj)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const key = pre ? (bracket ? pre + '[' + k + ']' : pre + '.' + k) : k;
      const v = obj[k];
      if (v === null || v === undefined) continue;
      if (Array.isArray(v)) {
        for (const item of v) out.push([key, typeof item === 'object' ? JSON.stringify(item) : String(item)]);
      } else if (typeof v === 'object') {
        flatten(v, key, bracket, d + 1, out);
      } else {
        out.push([key, String(v)]);
      }
    }
  }
  function run(input, mode = 'JSON to query string (dot keys)') {
    assertInput(input);
    const trimmed = input.trim();
    if (!trimmed) return '';
    if (mode === 'Query string to JSON') {
      const q = trimmed.includes('?') ? trimmed.slice(trimmed.indexOf('?') + 1) : trimmed;
      const params = new URLSearchParams(q);
      const out = Object.create(null);
      for (const [k, v] of params.entries()) {
        if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
        if (Object.prototype.hasOwnProperty.call(out, k)) {
          out[k] = Array.isArray(out[k]) ? [...out[k], v] : [out[k], v];
        } else {
          Object.defineProperty(out, k, { value: v, enumerable: true, writable: true, configurable: true });
        }
      }
      return assertOutput(JSON.stringify(out, null, 2));
    }
    let data;
    try { data = JSON.parse(trimmed); } catch { throw new Error('Invalid JSON object.'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Provide a JSON object.');
    const pairs = [];
    flatten(data, '', mode.includes('bracket'), 0, pairs);
    const sp = new URLSearchParams();
    for (const [k, v] of pairs) sp.append(k, v);
    return assertOutput(sp.toString());
  }`,
    tests: `
test('serializes JSON to query strings and parses query strings back safely', () => {
  assert.equal(run('{"q":"a b","n":2,"m":{"x":1}}'), 'q=a+b&n=2&m.x=1');
  assert.equal(run('{"m":{"x":1}}', 'JSON to query string (bracket keys)'), 'm%5Bx%5D=1');
  assert.deepEqual(JSON.parse(run('?a=1&a=2&b=hi', 'Query string to JSON')), { a: ['1', '2'], b: 'hi' });
  assert.throws(() => run('__proto__=bad', 'Query string to JSON'), /Unsafe key/);
});`
  },
  {
    rank: 491, id: 'json-to-markdown', name: 'JSON to Markdown table', category: 'Data & Web', icon: 'table',
    description: 'Turn a JSON array of objects into an escaped GitHub-Flavored Markdown table.',
    tags: 'json markdown table gfm github docs export',
    maxInputBytes: 400000, code: true,
    sample: '[{"tool":"JSON Formatter","tier":0,"offline":true},{"tool":"CSV Stats","tier":2,"offline":true}]',
    modes: ['Left-aligned table', 'Right-align numbers', 'Compact table'],
    placeholder: 'Paste a JSON array of objects…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const esc = v => String(v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : v).replace(/\\|/g, '\\\\|').replace(/\\r?\\n/g, '<br>');
  function run(input, mode = 'Left-aligned table') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    if (!Array.isArray(data) || !data.length) throw new Error('Provide a non-empty JSON array of objects.');
    const hdrSet = new Set();
    for (const item of data) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Every element must be a JSON object.');
      for (const k of Object.keys(item)) {
        if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
        hdrSet.add(k);
      }
    }
    const cols = [...hdrSet];
    const grid = [cols.map(esc), ...data.map(r => cols.map(c => esc(r[c])))];
    const rightNum = mode === 'Right-align numbers';
    const isNumCol = cols.map((c, ci) => rightNum && data.every(r => typeof r[c] === 'number'));
    if (mode === 'Compact table') {
      const sep = cols.map((_, ci) => isNumCol[ci] ? '---:' : '---');
      return assertOutput([grid[0], sep, ...grid.slice(1)].map(r => '| ' + r.join(' | ') + ' |').join('\\n'));
    }
    const widths = cols.map((_, ci) => Math.max(3, ...grid.map(r => r[ci].length)));
    const fmtRow = r => '| ' + r.map((v, ci) => isNumCol[ci] ? v.padStart(widths[ci]) : v.padEnd(widths[ci])).join(' | ') + ' |';
    const sep = '| ' + widths.map((w, ci) => isNumCol[ci] ? '-'.repeat(w - 1) + ':' : '-'.repeat(w)).join(' | ') + ' |';
    return assertOutput([fmtRow(grid[0]), sep, ...grid.slice(1).map(fmtRow)].join('\\n'));
  }`,
    tests: `
test('converts JSON arrays to escaped GitHub Markdown tables', () => {
  const md = run('[{"a":"x|y","n":5}]', 'Right-align numbers');
  assert.ok(md.includes('x\\\\|y'));
  assert.match(md, /--+:/);
  assert.throws(() => run('[{"__proto__":{"a":1}}]'), /Unsafe key/);
});`
  },
  {
    rank: 492, id: 'json-minify-stats', name: 'JSON minify & size stats', category: 'Data & Web', icon: 'braces',
    description: 'Minify JSON and measure exact UTF-8 byte savings, key counts, and depth.',
    tags: 'json minify compress bytes size savings stats payload',
    maxInputBytes: 400000, code: true,
    sample: '{\n  "app": "MMT",\n  "offline": true,\n  "tools": [1, 2, 3],\n  "meta": { "tier": 2 }\n}',
    modes: ['Stats + minified JSON', 'Minified JSON only', 'Stats only'],
    placeholder: 'Paste formatted JSON to minify and measure…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function walk(root) {
    let objs = 0, arrs = 0, keys = 0, prims = 0, maxD = 0;
    const stack = [[root, 0]];
    while (stack.length) {
      const [v, d] = stack.pop();
      if (d > 64) throw new Error('JSON nesting exceeds 64 levels.');
      if (d > maxD) maxD = d;
      if (v === null || typeof v !== 'object') { prims++; continue; }
      if (Array.isArray(v)) {
        arrs++;
        for (let i = 0; i < v.length; i++) stack.push([v[i], d + 1]);
      } else {
        objs++;
        const ks = Object.keys(v);
        keys += ks.length;
        for (const k of ks) {
          if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
          stack.push([v[k], d + 1]);
        }
      }
    }
    return { objs, arrs, keys, prims, maxD };
  }
  function run(input, mode = 'Stats + minified JSON') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const st = walk(data);
    const min = JSON.stringify(data);
    if (mode === 'Minified JSON only') return assertOutput(min);
    const before = enc.encode(input).length;
    const after = enc.encode(min).length;
    const saved = before - after;
    const pct = before ? ((saved / before) * 100).toFixed(1) : '0.0';
    const report = [
      'Original bytes: ' + before.toLocaleString(),
      'Minified bytes: ' + after.toLocaleString(),
      'Bytes saved:    ' + saved.toLocaleString() + ' (' + pct + '%)',
      'Structure:      ' + st.objs + ' objects · ' + st.arrs + ' arrays · ' + st.keys + ' keys · ' + st.prims + ' primitives · max depth ' + st.maxD
    ].join('\\n');
    if (mode === 'Stats only') return report;
    return assertOutput(report + '\\n\\n' + min);
  }`,
    tests: `
test('minifies JSON and reports exact UTF-8 byte savings and structure counts', () => {
  const out = run('{\\n  "a": 1,\\n  "b": [2, 3]\\n}');
  assert.match(out, /Minified bytes: 17/);
  assert.match(out, /1 objects · 1 arrays · 2 keys/);
  assert.equal(run('{ "x": 1 }', 'Minified JSON only'), '{"x":1}');
  assert.throws(() => run('{"__proto__":{"x":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 493, id: 'json-depth-check', name: 'JSON depth & node analyzer', category: 'Data & Web', icon: 'braces',
    description: 'Measure maximum JSON nesting depth, deepest path, and counts by value type.',
    tags: 'json depth nesting analyzer path audit complexity',
    maxInputBytes: 400000, code: true,
    sample: '{"a":{"b":[{"c":{"d":"deep"}}]},"list":[1,2,true,null]}',
    modes: ['Detailed report', 'JSON report'],
    placeholder: 'Paste JSON to inspect nesting depth and node counts…',
    body: `
  function run(input, mode = 'Detailed report') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const counts = { object: 0, array: 0, string: 0, number: 0, boolean: 0, null: 0 };
    let maxDepth = 0, deepestPath = '$', total = 0;
    const stack = [[data, 0, '$']];
    while (stack.length) {
      const [v, d, p] = stack.pop();
      total++;
      if (d > maxDepth) { maxDepth = d; deepestPath = p; }
      if (v === null) { counts.null++; continue; }
      if (Array.isArray(v)) {
        counts.array++;
        for (let i = v.length - 1; i >= 0; i--) stack.push([v[i], d + 1, p + '[' + i + ']']);
      } else if (typeof v === 'object') {
        counts.object++;
        const ks = Object.keys(v);
        for (let i = ks.length - 1; i >= 0; i--) {
          const k = ks[i];
          const seg = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? '.' + k : '[' + JSON.stringify(k) + ']';
          stack.push([v[k], d + 1, p + seg]);
        }
      } else {
        counts[typeof v]++;
      }
    }
    if (mode === 'JSON report') return JSON.stringify({ maxDepth, deepestPath, totalNodes: total, counts }, null, 2);
    return [
      'Max nesting depth: ' + maxDepth,
      'Deepest path:      ' + deepestPath,
      'Total JSON nodes:  ' + total.toLocaleString(),
      'Objects / Arrays:  ' + counts.object + ' / ' + counts.array,
      'Strings / Numbers: ' + counts.string + ' / ' + counts.number,
      'Booleans / Nulls:  ' + counts.boolean + ' / ' + counts.null
    ].join('\\n');
  }`,
    tests: `
test('computes max JSON depth, deepest path, and type counts iteratively', () => {
  const r = JSON.parse(run('{"a":{"b":[{"c":1}]}}', 'JSON report'));
  assert.equal(r.maxDepth, 4);
  assert.equal(r.deepestPath, '$.a.b[0].c');
  assert.equal(r.counts.number, 1);
});`
  },
  {
    rank: 494, id: 'json-key-rename', name: 'JSON recursive key renamer', category: 'Data & Web', icon: 'braces',
    description: 'Rename JSON keys recursively via custom old:new rules or camelCase/snake_case.',
    tags: 'json rename keys transform camelcase snakecase refactor',
    maxInputBytes: 400000, code: true,
    sample: 'user_id:id\nfull_name:name\n---\n{"user_id":7,"full_name":"Ada","meta":{"user_id":99}}',
    modes: ['Custom old:new map (lines + ---)', 'Convert all keys to camelCase', 'Convert all keys to snake_case'],
    placeholder: 'For custom map: old:new lines, then "---", then JSON…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const toCamel = s => {
    const ws = s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w.toLowerCase());
    return ws.length ? ws[0] + ws.slice(1).map(w => w[0].toUpperCase() + w.slice(1)).join('') : s;
  };
  const toSnake = s => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase() || s;
  function rename(val, fn, d) {
    if (d > 32) throw new Error('JSON nesting exceeds 32 levels.');
    if (!val || typeof val !== 'object') return val;
    if (Array.isArray(val)) return val.map(x => rename(x, fn, d + 1));
    const out = Object.create(null);
    for (const k of Object.keys(val)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const nk = fn(k);
      if (BLOCKED.has(nk)) throw new Error('Unsafe target key "' + nk + '" is not permitted.');
      Object.defineProperty(out, nk, { value: rename(val[k], fn, d + 1), enumerable: true, writable: true, configurable: true });
    }
    return out;
  }
  function run(input, mode = 'Custom old:new map (lines + ---)') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n').trim();
    let jsonText = norm, fn;
    if (mode.includes('camelCase')) {
      jsonText = norm.includes('\\n---\\n') ? norm.slice(norm.indexOf('\\n---\\n') + 5) : norm;
      fn = toCamel;
    } else if (mode.includes('snake_case')) {
      jsonText = norm.includes('\\n---\\n') ? norm.slice(norm.indexOf('\\n---\\n') + 5) : norm;
      fn = toSnake;
    } else {
      const sep = norm.indexOf('\\n---\\n');
      if (sep === -1) throw new Error('Provide "oldKey:newKey" lines, then "---", then JSON below.');
      const map = new Map();
      for (const line of norm.slice(0, sep).split('\\n').map(l => l.trim()).filter(Boolean)) {
        const idx = line.indexOf(':');
        if (idx === -1) throw new Error('Invalid rename rule "' + line + '". Use oldKey:newKey.');
        const a = line.slice(0, idx).trim(), b = line.slice(idx + 1).trim();
        if (BLOCKED.has(a) || BLOCKED.has(b)) throw new Error('Unsafe key in rename rule.');
        map.set(a, b);
      }
      jsonText = norm.slice(sep + 5);
      fn = k => map.has(k) ? map.get(k) : k;
    }
    let data;
    try { data = JSON.parse(jsonText); } catch { throw new Error('Invalid JSON.'); }
    return assertOutput(JSON.stringify(rename(data, fn, 0), null, 2));
  }`,
    tests: `
test('renames JSON keys recursively via map, camelCase, and snake_case with proto guards', () => {
  assert.deepEqual(JSON.parse(run('a:x\\n---\\n{"a":1,"nested":{"a":2}}')), { x: 1, nested: { x: 2 } });
  assert.deepEqual(JSON.parse(run('{"user_id":1}', 'Convert all keys to camelCase')), { userId: 1 });
  assert.deepEqual(JSON.parse(run('{"userId":1}', 'Convert all keys to snake_case')), { user_id: 1 });
  assert.throws(() => run('a:__proto__\\n---\\n{"a":1}'), /Unsafe key/);
});`
  },
  {
    rank: 495, id: 'json-pick-omit', name: 'JSON pick & omit keys', category: 'Data & Web', icon: 'braces',
    description: 'Keep (pick) or strip (omit) specified keys from a JSON object or array of objects.',
    tags: 'json pick omit filter keys prune strip redact',
    maxInputBytes: 400000, code: true,
    sample: 'id, name\n---\n[{"id":1,"name":"Ada","secret":"x"},{"id":2,"name":"Lin","secret":"y"}]',
    modes: ['Pick keys (keep only listed)', 'Omit keys (remove listed)'],
    placeholder: 'Line 1: comma-separated keys, Line 2: ---, Lines below: JSON…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function filterObj(obj, keys, omit) {
    const out = Object.create(null);
    for (const k of Object.keys(obj)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const listed = keys.has(k);
      if (omit ? !listed : listed) {
        Object.defineProperty(out, k, { value: obj[k], enumerable: true, writable: true, configurable: true });
      }
    }
    return out;
  }
  function run(input, mode = 'Pick keys (keep only listed)') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n').trim();
    const sep = norm.indexOf('\\n---\\n');
    if (sep === -1) throw new Error('List comma-separated keys on line 1, then "---", then JSON below.');
    const keyList = norm.slice(0, sep).split(/[,\\n]+/).map(s => s.trim()).filter(Boolean);
    for (const k of keyList) if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
    const keySet = new Set(keyList);
    let data;
    try { data = JSON.parse(norm.slice(sep + 5)); } catch { throw new Error('Invalid JSON.'); }
    const omit = mode.startsWith('Omit');
    let res;
    if (Array.isArray(data)) {
      res = data.map(item => (item && typeof item === 'object' && !Array.isArray(item)) ? filterObj(item, keySet, omit) : item);
    } else if (data && typeof data === 'object') {
      res = filterObj(data, keySet, omit);
    } else {
      throw new Error('JSON must be an object or an array of objects.');
    }
    return assertOutput(JSON.stringify(res, null, 2));
  }`,
    tests: `
test('picks or omits keys across objects and arrays while blocking prototype keys', () => {
  assert.deepEqual(JSON.parse(run('id,name\\n---\\n{"id":1,"name":"Ada","token":"xyz"}')), { id: 1, name: 'Ada' });
  assert.deepEqual(JSON.parse(run('token\\n---\\n[{"id":1,"token":"xyz"}]', 'Omit keys (remove listed)')), [{ id: 1 }]);
  assert.throws(() => run('__proto__\\n---\\n{"a":1}'), /Unsafe key/);
});`
  },
  {
    rank: 496, id: 'json-merge-patch', name: 'JSON Merge Patch (RFC 7396)', category: 'Data & Web', icon: 'braces',
    description: 'Apply an RFC 7396 JSON Merge Patch to a target object or generate a patch diff.',
    tags: 'json merge patch rfc7396 diff deep merge update',
    maxInputBytes: 400000, code: true,
    sample: '{"title":"MMT","author":{"name":"Ada","role":"Eng"},"tags":["old"]}\n---\n{"author":{"role":null,"city":"London"},"tags":["offline","fast"]}',
    modes: ['Apply merge patch (target + patch)', 'Generate merge patch (old -> new)'],
    placeholder: 'Paste Target JSON, then "---", then Patch (or New) JSON…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  function cloneSafe(v, d) {
    if (d > 32) throw new Error('JSON nesting exceeds 32 levels.');
    if (!v || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(x => cloneSafe(x, d + 1));
    const o = Object.create(null);
    for (const k of Object.keys(v)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      Object.defineProperty(o, k, { value: cloneSafe(v[k], d + 1), enumerable: true, writable: true, configurable: true });
    }
    return o;
  }
  function applyPatch(target, patch, d) {
    if (d > 32) throw new Error('JSON nesting exceeds 32 levels.');
    if (!isObj(patch)) return cloneSafe(patch, d);
    const out = isObj(target) ? cloneSafe(target, d) : Object.create(null);
    for (const k of Object.keys(patch)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      const v = patch[k];
      if (v === null) { delete out[k]; }
      else Object.defineProperty(out, k, { value: applyPatch(out[k], v, d + 1), enumerable: true, writable: true, configurable: true });
    }
    return out;
  }
  function diffPatch(oldV, newV, d) {
    if (d > 32) throw new Error('JSON nesting exceeds 32 levels.');
    if (!isObj(oldV) || !isObj(newV)) return cloneSafe(newV, d);
    const out = Object.create(null);
    for (const k of Object.keys(oldV)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      if (!Object.prototype.hasOwnProperty.call(newV, k)) {
        Object.defineProperty(out, k, { value: null, enumerable: true, writable: true, configurable: true });
      }
    }
    for (const k of Object.keys(newV)) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      if (!Object.prototype.hasOwnProperty.call(oldV, k)) {
        Object.defineProperty(out, k, { value: cloneSafe(newV[k], d + 1), enumerable: true, writable: true, configurable: true });
      } else if (JSON.stringify(oldV[k]) !== JSON.stringify(newV[k])) {
        Object.defineProperty(out, k, { value: diffPatch(oldV[k], newV[k], d + 1), enumerable: true, writable: true, configurable: true });
      }
    }
    return out;
  }
  function run(input, mode = 'Apply merge patch (target + patch)') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n').trim();
    const sep = /\\n---+\\n/.exec(norm);
    if (!sep) throw new Error('Separate the two JSON documents with a line containing "---".');
    let a, b;
    try { a = JSON.parse(norm.slice(0, sep.index)); } catch { throw new Error('First JSON document is invalid.'); }
    try { b = JSON.parse(norm.slice(sep.index + sep[0].length)); } catch { throw new Error('Second JSON document is invalid.'); }
    const res = mode.startsWith('Generate') ? diffPatch(a, b, 0) : applyPatch(a, b, 0);
    return assertOutput(JSON.stringify(res, null, 2));
  }`,
    tests: `
test('applies and generates RFC 7396 JSON Merge Patches while blocking prototype pollution', () => {
  const merged = JSON.parse(run('{"a":1,"b":{"x":1,"y":2}}\\n---\\n{"b":{"y":null,"z":3}}'));
  assert.deepEqual(merged, { a: 1, b: { x: 1, z: 3 } });
  const patch = JSON.parse(run('{"a":1,"b":2}\\n---\\n{"a":1,"c":3}', 'Generate merge patch (old -> new)'));
  assert.deepEqual(patch, { b: null, c: 3 });
  assert.throws(() => run('{}\\n---\\n{"__proto__":{"polluted":true}}'), /Unsafe key/);
});`
  },
  {
    rank: 497, id: 'json-schema-infer', name: 'JSON Schema generator', category: 'Data & Web', icon: 'braces',
    description: 'Infer a Draft 2020-12 JSON Schema with types, formats, and required fields.',
    tags: 'json schema infer generator draft 2020-12 validation',
    maxInputBytes: 250000, code: true,
    sample: '{"id":101,"email":"ada@example.invalid","website":"https://example.invalid","created":"2026-05-14","tags":["offline"]}',
    modes: ['Draft 2020-12 (strict required)', 'Draft 2020-12 (optional fields)'],
    placeholder: 'Paste a sample JSON payload to infer a JSON Schema…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function strFormat(s) {
    if (/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}/.test(s)) return 'date-time';
    if (/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return 'date';
    if (/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(s)) return 'email';
    if (/^https?:\\/\\/[^\\s]+$/i.test(s)) return 'uri';
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) return 'uuid';
    return null;
  }
  function infer(val, reqAll, d) {
    if (d > 32) throw new Error('JSON nesting exceeds 32 levels.');
    if (val === null) return { type: 'null' };
    if (typeof val === 'boolean') return { type: 'boolean' };
    if (typeof val === 'number') return { type: Number.isInteger(val) ? 'integer' : 'number' };
    if (typeof val === 'string') {
      const f = strFormat(val);
      return f ? { type: 'string', format: f } : { type: 'string' };
    }
    if (Array.isArray(val)) {
      if (!val.length) return { type: 'array' };
      const subs = val.map(x => infer(x, reqAll, d + 1));
      const uniq = [];
      const seen = new Set();
      for (const s of subs) {
        const k = JSON.stringify(s);
        if (!seen.has(k)) { seen.add(k); uniq.push(s); }
      }
      return { type: 'array', items: uniq.length === 1 ? uniq[0] : { anyOf: uniq } };
    }
    const props = Object.create(null);
    const keys = Object.keys(val);
    for (const k of keys) {
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      Object.defineProperty(props, k, { value: infer(val[k], reqAll, d + 1), enumerable: true, writable: true, configurable: true });
    }
    const schema = { type: 'object', properties: props };
    if (reqAll && keys.length) schema.required = keys;
    return schema;
  }
  function run(input, mode = 'Draft 2020-12 (strict required)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const reqAll = mode.includes('strict required');
    const schema = { $schema: 'https://json-schema.org/draft/2020-12/schema', ...infer(data, reqAll, 0) };
    return assertOutput(JSON.stringify(schema, null, 2));
  }`,
    tests: `
test('infers JSON Schema types, string formats, arrays, and required fields', () => {
  const s = JSON.parse(run('{"id":1,"email":"a@example.invalid","tags":["x"]}'));
  assert.equal(s.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(s.properties.id.type, 'integer');
  assert.equal(s.properties.email.format, 'email');
  assert.deepEqual(s.required, ['id', 'email', 'tags']);
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 498, id: 'jsonl-filter', name: 'JSONL / NDJSON filter', category: 'Data & Web', icon: 'braces',
    description: 'Filter NDJSON / JSON Lines logs by dot-path rules (key=val, key!=val, key~sub).',
    tags: 'jsonl ndjson filter logs query json lines grep',
    maxInputBytes: 400000, code: true,
    sample: 'level=error\n---\n{"id":1,"level":"info","msg":"boot"}\n{"id":2,"level":"error","msg":"disk full"}\n{"id":3,"level":"error","msg":"timeout"}',
    modes: ['Output matching NDJSON', 'Output matching JSON array', 'Count matches'],
    placeholder: 'Line 1: path=value (or !=, ~), Line 2: ---, Lines below: NDJSON…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function getPath(obj, pathStr) {
    const segs = pathStr.split('.');
    let cur = obj;
    for (const s of segs) {
      if (BLOCKED.has(s)) throw new Error('Unsafe path segment "' + s + '".');
      if (!cur || typeof cur !== 'object' || !Object.prototype.hasOwnProperty.call(cur, s)) return undefined;
      cur = cur[s];
    }
    return cur;
  }
  function run(input, mode = 'Output matching NDJSON') {
    assertInput(input);
    const norm = input.replace(/^\\uFEFF/, '').replace(/\\r\\n?/g, '\\n').trim();
    const sep = norm.indexOf('\\n---\\n');
    if (sep === -1) throw new Error('Put filter rule "key=value" (or !=, ~) on line 1, then "---", then NDJSON below.');
    const m = /^([^=!~]+?)(!=|=|~)(.*)$/.exec(norm.slice(0, sep).trim());
    if (!m) throw new Error('Filter rule must be "key=value", "key!=value", or "key~substring".');
    const [, pathSpec, op, needle] = m;
    const target = needle.trim().toLowerCase();
    const lines = norm.slice(sep + 5).split('\\n').filter(l => l.trim());
    const matched = [];
    for (let i = 0; i < lines.length; i++) {
      let rec;
      try { rec = JSON.parse(lines[i]); } catch { throw new Error('Invalid JSON on line ' + (i + 1) + '.'); }
      const val = getPath(rec, pathSpec.trim());
      const str = val === undefined ? '' : String(val).toLowerCase();
      const hit = op === '=' ? (val !== undefined && str === target) : op === '!=' ? str !== target : (val !== undefined && str.includes(target));
      if (hit) matched.push(rec);
    }
    if (mode === 'Count matches') return 'Matched ' + matched.length + ' of ' + lines.length + ' records.';
    if (mode === 'Output matching JSON array') return assertOutput(JSON.stringify(matched, null, 2));
    return matched.length ? assertOutput(matched.map(r => JSON.stringify(r)).join('\\n')) : 'No matching records.';
  }`,
    tests: `
test('filters NDJSON lines by nested dot-path rules and blocks prototype paths', () => {
  const nd = '{"a":{"k":"yes"}}\\n{"a":{"k":"no"}}';
  assert.equal(run('a.k=yes\\n---\\n' + nd), '{"a":{"k":"yes"}}');
  assert.equal(run('a.k=yes\\n---\\n' + nd, 'Count matches'), 'Matched 1 of 2 records.');
  assert.throws(() => run('__proto__.x=1\\n---\\n{"a":1}'), /Unsafe path segment/);
});`
  },
  {
    rank: 499, id: 'xml-to-json', name: 'XML to JSON converter', category: 'Data & Web', icon: 'braces',
    description: 'Pure-JS XML-to-JSON parser supporting attributes, CDATA, and arrays safely.',
    tags: 'xml json parser convert attributes cdata pure js',
    maxInputBytes: 250000, code: true,
    sample: '<?xml version="1.0"?>\n<catalog version="2">\n  <tool id="1">JSON &amp; XML</tool>\n  <tool id="2"><![CDATA[Fast <local>]]></tool>\n</catalog>',
    modes: ['Pretty JSON (with @attributes)', 'Compact JSON (values only)'],
    placeholder: 'Paste XML document to parse into JSON…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  function unesc(s) {
    return s.replace(/&(#x[0-9a-fA-F]+|#\\d+|[a-zA-Z]+);/g, (m, g) => {
      if (g[0] === '#') {
        const cp = g[1] === 'x' || g[1] === 'X' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10);
        return Number.isFinite(cp) && cp >= 0 && cp <= 0x10FFFF ? String.fromCodePoint(cp) : m;
      }
      return ENT[g] ?? m;
    });
  }
  function setSafe(obj, k, v) {
    if (BLOCKED.has(k)) throw new Error('Unsafe XML element or attribute name "' + k + '".');
    Object.defineProperty(obj, k, { value: v, enumerable: true, writable: true, configurable: true });
  }
  function parseXml(xml, keepAttrs) {
    if (/<!(?:DOCTYPE|ENTITY)\\b/i.test(xml)) throw new Error('DOCTYPE and ENTITY declarations are disabled for security.');
    let i = 0, nodes = 0;
    const len = xml.length;
    const root = { tag: '#root', attrs: null, children: [], text: '' };
    const stack = [root];
    while (i < len) {
      const lt = xml.indexOf('<', i);
      if (lt === -1) {
        stack[stack.length - 1].text += unesc(xml.slice(i));
        break;
      }
      if (lt > i) stack[stack.length - 1].text += unesc(xml.slice(i, lt));
      if (xml.startsWith('<!--', lt)) {
        const end = xml.indexOf('-->', lt + 4);
        if (end === -1) throw new Error('Unterminated XML comment.');
        i = end + 3; continue;
      }
      if (xml.startsWith('<![CDATA[', lt)) {
        const end = xml.indexOf(']]>', lt + 9);
        if (end === -1) throw new Error('Unterminated CDATA section.');
        stack[stack.length - 1].text += xml.slice(lt + 9, end);
        i = end + 3; continue;
      }
      if (xml.startsWith('<?', lt)) {
        const end = xml.indexOf('?>', lt + 2);
        if (end === -1) throw new Error('Unterminated XML processing instruction.');
        i = end + 2; continue;
      }
      const gt = xml.indexOf('>', lt + 1);
      if (gt === -1) throw new Error('Unterminated XML tag.');
      const raw = xml.slice(lt + 1, gt).trim();
      i = gt + 1;
      if (raw.startsWith('/')) {
        const closeName = raw.slice(1).trim();
        const top = stack.pop();
        if (!top || top.tag !== closeName) throw new Error('Mismatched closing tag </' + closeName + '>.');
        continue;
      }
      const selfClose = raw.endsWith('/');
      const body = selfClose ? raw.slice(0, -1).trim() : raw;
      const mName = /^([A-Za-z_][\\w:.-]*)/.exec(body);
      if (!mName) throw new Error('Invalid XML tag near "' + body.slice(0, 20) + '".');
      const tag = mName[1];
      if (BLOCKED.has(tag)) throw new Error('Unsafe XML element name "' + tag + '".');
      if (++nodes > 50000) throw new Error('XML exceeds the 50,000-node limit.');
      if (stack.length > 32) throw new Error('XML nesting exceeds 32 levels.');
      const attrs = Object.create(null);
      let hasAttr = false;
      const rest = body.slice(tag.length);
      for (const m of rest.matchAll(/([A-Za-z_][\\w:.-]*)\\s*=\\s*(?:"([^"]*)"|'([^']*)')/g)) {
        setSafe(attrs, m[1], unesc(m[2] ?? m[3] ?? ''));
        hasAttr = true;
      }
      const el = { tag, attrs: keepAttrs && hasAttr ? attrs : null, children: [], text: '' };
      stack[stack.length - 1].children.push(el);
      if (!selfClose) stack.push(el);
    }
    if (stack.length !== 1) throw new Error('Unclosed XML tag <' + stack[stack.length - 1].tag + '>.');
    function toVal(el) {
      const txt = el.text.trim();
      if (!el.children.length && !el.attrs) return txt;
      const obj = Object.create(null);
      if (el.attrs) setSafe(obj, '@attributes', el.attrs);
      for (const ch of el.children) {
        const cv = toVal(ch);
        if (Object.prototype.hasOwnProperty.call(obj, ch.tag)) {
          obj[ch.tag] = Array.isArray(obj[ch.tag]) ? [...obj[ch.tag], cv] : [obj[ch.tag], cv];
        } else {
          setSafe(obj, ch.tag, cv);
        }
      }
      if (txt) setSafe(obj, '#text', txt);
      return obj;
    }
    const out = Object.create(null);
    for (const ch of root.children) setSafe(out, ch.tag, toVal(ch));
    return out;
  }
  function run(input, mode = 'Pretty JSON (with @attributes)') {
    assertInput(input);
    const trimmed = input.trim();
    if (!trimmed) return '{}';
    const keepAttrs = !mode.startsWith('Compact');
    const obj = parseXml(trimmed, keepAttrs);
    return assertOutput(JSON.stringify(obj, null, keepAttrs ? 2 : 0));
  }`,
    tests: `
test('parses XML elements, attributes, CDATA, and entities cleanly without DOMParser', () => {
  const j = JSON.parse(run('<root v="1"><item>A &amp; B</item><item><![CDATA[<C>]]></item></root>'));
  assert.deepEqual(j, { root: { '@attributes': { v: '1' }, item: ['A & B', '<C>'] } });
  assert.throws(() => run('<!DOCTYPE x><root/>'), /disabled for security/);
  assert.throws(() => run('<__proto__>bad</__proto__>'), /Unsafe XML/);
  assert.throws(() => run('<a><b></a>'), /Mismatched closing tag/);
});`
  },
  {
    rank: 500, id: 'html-table-to-csv', name: 'HTML table to CSV extractor', category: 'Data & Web', icon: 'table',
    description: 'Extract HTML <table> markup into RFC 4180 CSV, TSV, or JSON without DOMParser.',
    tags: 'html table csv tsv json extract scrape markup',
    maxInputBytes: 400000, code: true,
    sample: '<table><thead><tr><th>Name</th><th>City</th></tr></thead><tbody><tr><td>Ada &amp; Co</td><td>London, UK</td></tr><tr><td>Lin</td><td>Berlin</td></tr></tbody></table>',
    modes: ['RFC 4180 CSV', 'Tab-separated (TSV)', 'JSON array of objects'],
    placeholder: 'Paste an HTML <table>…</table> snippet…',
    body: `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  function decodeHtml(s) {
    return s.replace(/&(#x[0-9a-fA-F]+|#\\d+|[a-zA-Z]+);/g, (m, g) => {
      if (g[0] === '#') {
        const cp = g[1] === 'x' || g[1] === 'X' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10);
        return Number.isFinite(cp) && cp >= 0 && cp <= 0x10FFFF ? String.fromCodePoint(cp) : m;
      }
      return ENT[g.toLowerCase()] ?? m;
    });
  }
  const escCsv = v => /[",\\r\\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  function run(input, mode = 'RFC 4180 CSV') {
    assertInput(input);
    const cleaned = input.replace(/<(script|style)\\b[^>]*>[\\s\\S]*?<\\/\\1>/gi, '');
    const trMatches = [...cleaned.matchAll(/<tr\\b[^>]*>([\\s\\S]*?)<\\/tr>/gi)];
    if (!trMatches.length) throw new Error('No <tr> table rows found in HTML input.');
    const rows = [];
    for (const tr of trMatches) {
      const cells = [];
      for (const td of tr[1].matchAll(/<t[hd]\\b[^>]*>([\\s\\S]*?)<\\/t[hd]>/gi)) {
        const text = decodeHtml(td[1].replace(/<br\\s*\\/?>/gi, ' ').replace(/<[^>]+>/g, '')).replace(/\\s+/g, ' ').trim();
        cells.push(text);
      }
      if (cells.length) rows.push(cells);
    }
    if (!rows.length) throw new Error('No <th> or <td> cells found in HTML table.');
    if (mode === 'JSON array of objects') {
      const headers = rows[0].map((h, i) => h || ('col_' + (i + 1)));
      for (const h of headers) if (BLOCKED.has(h)) throw new Error('Unsafe header "' + h + '" is not permitted.');
      const out = rows.slice(1).map(r => {
        const obj = Object.create(null);
        headers.forEach((h, i) => Object.defineProperty(obj, h, { value: r[i] ?? '', enumerable: true, writable: true, configurable: true }));
        return obj;
      });
      return assertOutput(JSON.stringify(out, null, 2));
    }
    if (mode === 'Tab-separated (TSV)') {
      return assertOutput(rows.map(r => r.map(c => c.replace(/[\\t\\r\\n]+/g, ' ')).join('\\t')).join('\\n'));
    }
    return assertOutput(rows.map(r => r.map(escCsv).join(',')).join('\\n'));
  }`,
    tests: `
test('extracts HTML table rows into escaped CSV, TSV, and JSON without DOMParser', () => {
  const html = '<table><tr><th>Name</th><th>City</th></tr><tr><td><b>Ada</b> &amp; Co</td><td>London, UK</td></tr></table>';
  assert.equal(run(html, 'RFC 4180 CSV'), 'Name,City\\nAda & Co,"London, UK"');
  assert.deepEqual(JSON.parse(run(html, 'JSON array of objects')), [{ Name: 'Ada & Co', City: 'London, UK' }]);
  assert.throws(() => run('<table><tr><th>__proto__</th></tr><tr><td>1</td></tr></table>', 'JSON array of objects'), /Unsafe header/);
});`
  },
  {
    rank: 501, id: 'markdown-to-html-text', name: 'Markdown to HTML converter', category: 'Data & Web', icon: 'code',
    description: 'Convert Markdown to escaped semantic HTML blocking unsafe raw tags and scripts.',
    tags: 'markdown html converter safe escape semantic markup',
    maxInputBytes: 250000, code: true,
    sample: '# Offline Guide\n\nWrite **bold**, *italic*, and `code` with [safe links](https://example.invalid).\n\n- Fast\n- Zero network',
    modes: ['HTML fragment (escaped)', 'Standalone HTML5 document'],
    placeholder: 'Paste Markdown text to convert to HTML…',
    body: `
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function safeHref(url) {
    const u = url.trim();
    if (/^(?:https?:|mailto:|#|\\/)/i.test(u)) return esc(u);
    return '#';
  }
  function inline(text) {
    let s = esc(text);
    const codes = [];
    s = s.replace(/\`([^\`]+)\`/g, (_, c) => { codes.push('<code>' + c + '</code>'); return '\\u0000C' + (codes.length - 1) + '\\u0000'; });
    s = s.replace(/\\[([^\\]]+)\\]\\(([^)]+)\\)/g, (_, label, url) => '<a href="' + safeHref(url) + '">' + label + '</a>');
    s = s.replace(/\\*\\*([^*]+)\\*\\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    s = s.replace(/\\*([^*]+)\\*/g, '<em>$1</em>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    return s.replace(/\\u0000C(\\d+)\\u0000/g, (_, idx) => codes[Number(idx)]);
  }
  function mdToHtml(md) {
    const lines = md.replace(/\\r\\n?/g, '\\n').split('\\n');
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const l = lines[i];
      if (!l.trim()) { i++; continue; }
      if (/^\`\`\`/.test(l)) {
        const lang = l.slice(3).trim().replace(/[^a-z0-9_-]/gi, '');
        const buf = []; i++;
        while (i < lines.length && !/^\`\`\`/.test(lines[i])) { buf.push(lines[i]); i++; }
        if (i < lines.length) i++;
        out.push('<pre><code' + (lang ? ' class="language-' + lang + '"' : '') + '>' + esc(buf.join('\\n')) + '</code></pre>');
        continue;
      }
      const hm = /^(#{1,6})\\s+(.*)$/.exec(l);
      if (hm) { const n = hm[1].length; out.push('<h' + n + '>' + inline(hm[2].trim()) + '</h' + n + '>'); i++; continue; }
      if (/^(?:---+|[*]{3,}|___+)$/.test(l.trim())) { out.push('<hr>'); i++; continue; }
      if (/^>\\s?/.test(l)) {
        const buf = [];
        while (i < lines.length && /^>\\s?/.test(lines[i])) { buf.push(lines[i].replace(/^>\\s?/, '')); i++; }
        out.push('<blockquote><p>' + inline(buf.join(' ')) + '</p></blockquote>');
        continue;
      }
      if (/^[-*+]\\s+/.test(l)) {
        const items = [];
        while (i < lines.length && /^[-*+]\\s+/.test(lines[i])) { items.push('  <li>' + inline(lines[i].replace(/^[-*+]\\s+/, '')) + '</li>'); i++; }
        out.push('<ul>\\n' + items.join('\\n') + '\\n</ul>');
        continue;
      }
      if (/^\\d+\\.\\s+/.test(l)) {
        const items = [];
        while (i < lines.length && /^\\d+\\.\\s+/.test(lines[i])) { items.push('  <li>' + inline(lines[i].replace(/^\\d+\\.\\s+/, '')) + '</li>'); i++; }
        out.push('<ol>\\n' + items.join('\\n') + '\\n</ol>');
        continue;
      }
      const p = [];
      while (i < lines.length && lines[i].trim() && !/^(?:#{1,6}\\s|\`\`\`|>|[-*+]\\s|\\d+\\.\\s)/.test(lines[i])) { p.push(lines[i].trim()); i++; }
      out.push('<p>' + inline(p.join(' ')) + '</p>');
    }
    return out.join('\\n');
  }
  function run(input, mode = 'HTML fragment (escaped)') {
    assertInput(input);
    const frag = mdToHtml(input);
    if (mode.startsWith('Standalone')) {
      return assertOutput('<!doctype html>\\n<html lang="en">\\n<head><meta charset="utf-8"><title>Document</title></head>\\n<body>\\n' + frag + '\\n</body>\\n</html>');
    }
    return assertOutput(frag);
  }`,
    tests: `
test('converts Markdown to safe escaped HTML blocking raw script tags and javascript URLs', () => {
  const html = run('# Title\\n\\n<script>alert(1)</script> [bad](javascript:alert(1)) [ok](https://example.invalid)');
  assert.ok(html.includes('<h1>Title</h1>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('<a href="#">bad</a>'));
  assert.ok(html.includes('<a href="https://example.invalid">ok</a>'));
});`
  },
  {
    rank: 502, id: 'markdown-toc-gen', name: 'Markdown TOC generator', category: 'Data & Web', icon: 'link',
    description: 'Generate a GitHub-style Markdown Table of Contents from document headings.',
    tags: 'markdown toc table of contents headings anchor links',
    maxInputBytes: 400000, code: true,
    sample: '# Project Guide\n## Quick Start\n### Offline Setup\n## Quick Start\n## API Reference',
    modes: ['Bullet TOC (GitHub anchors)', 'Numbered TOC', 'Headings H2–H4 only'],
    placeholder: 'Paste a Markdown document with # headings…',
    body: `
  function slug(text) {
    return text.toLowerCase().trim()
      .replace(/[\`*_~]/g, '')
      .replace(/[^\\p{L}\\p{N}\\s-]/gu, '')
      .replace(/\\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'section';
  }
  function run(input, mode = 'Bullet TOC (GitHub anchors)') {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n');
    let inFence = false;
    const headings = [];
    for (const l of lines) {
      if (/^\`\`\`|^~~~/.test(l.trim())) { inFence = !inFence; continue; }
      if (inFence) continue;
      const m = /^(#{1,6})\\s+(.+?)(?:\\s+#+)?\\s*$/.exec(l);
      if (!m) continue;
      const level = m[1].length;
      if (mode.includes('H2–H4') && (level < 2 || level > 4)) continue;
      headings.push({ level, text: m[2].trim() });
    }
    if (!headings.length) return 'No Markdown headings found.';
    const minLvl = Math.min(...headings.map(h => h.level));
    const seen = new Map();
    const numbered = mode === 'Numbered TOC';
    return headings.map(h => {
      const base = slug(h.text);
      const count = seen.get(base) || 0;
      seen.set(base, count + 1);
      const anchor = count === 0 ? base : base + '-' + count;
      const indent = '  '.repeat(h.level - minLvl);
      return indent + (numbered ? '1. ' : '- ') + '[' + h.text + '](#' + anchor + ')';
    }).join('\\n');
  }`,
    tests: `
test('generates GitHub-compatible TOC skipping code fences and deduplicating anchors', () => {
  const md = '# Intro\\n\`\`\`\\n# Not Heading\\n\`\`\`\\n## Setup\\n## Setup';
  assert.equal(run(md), '- [Intro](#intro)\\n  - [Setup](#setup)\\n  - [Setup](#setup-1)');
  assert.equal(run(md, 'Headings H2–H4 only'), '- [Setup](#setup)\\n- [Setup](#setup-1)');
});`
  },
  {
    rank: 503, id: 'markdown-link-extract', name: 'Markdown link extractor', category: 'Data & Web', icon: 'link',
    description: 'Extract inline links, image URLs, reference definitions, and autolinks from Markdown.',
    tags: 'markdown links urls images extract audit references',
    maxInputBytes: 400000, code: true,
    sample: 'See [Docs](https://example.invalid/docs), ![Logo](https://example.invalid/logo.png), and <https://example.invalid/api>.\n\n[ref]: https://example.invalid/ref',
    modes: ['All links (URLs only)', 'Label -> URL list', 'Images only', 'JSON list'],
    placeholder: 'Paste Markdown text to extract links…',
    body: `
  function run(input, mode = 'All links (URLs only)') {
    assertInput(input);
    const clean = input.replace(/\\r\\n?/g, '\\n').replace(/^\`\`\`[^\\n]*\\n[\\s\\S]*?^\`\`\`[ \\t]*$/gm, '');
    const items = [];
    for (const m of clean.matchAll(/(!?)\\[([^\\]]*)\\]\\(([^\\s)]+)(?:\\s+"[^"]*")?\\)/g)) {
      items.push({ kind: m[1] ? 'image' : 'link', label: m[2].trim(), url: m[3].trim() });
    }
    for (const m of clean.matchAll(/^\\[([^\\]]+)\\]:\\s*(\\S+)/gm)) {
      items.push({ kind: 'ref', label: m[1].trim(), url: m[2].trim() });
    }
    for (const m of clean.matchAll(/<(https?:\\/\\/[^>\\s]+)>/g)) {
      items.push({ kind: 'autolink', label: m[1], url: m[1] });
    }
    const filtered = mode === 'Images only' ? items.filter(x => x.kind === 'image') : items;
    if (!filtered.length) return 'No Markdown links found.';
    if (mode === 'JSON list') return JSON.stringify(filtered, null, 2);
    if (mode === 'Label -> URL list') return filtered.map(x => '[' + x.kind + '] ' + (x.label || '(no label)') + ' -> ' + x.url).join('\\n');
    return [...new Set(filtered.map(x => x.url))].join('\\n');
  }`,
    tests: `
test('extracts inline, image, reference, and autolink URLs skipping code blocks', () => {
  const md = '[A](https://example.invalid/a) ![Img](https://example.invalid/i.png)\\n\`\`\`\\n[Skip](https://example.invalid/skip)\\n\`\`\`';
  assert.equal(run(md, 'All links (URLs only)'), 'https://example.invalid/a\\nhttps://example.invalid/i.png');
  assert.equal(run(md, 'Images only'), 'https://example.invalid/i.png');
});`
  },
  {
    rank: 504, id: 'rss-feed-gen', name: 'RSS 2.0 feed generator', category: 'Data & Web', icon: 'code',
    description: 'Generate valid, XML-escaped RSS 2.0 feeds from channel metadata and item lines.',
    tags: 'rss feed xml syndication blog podcast generator',
    maxInputBytes: 200000, code: true,
    sample: 'title: MMT Changelog\nlink: https://example.invalid\ndescription: Offline microtools updates\n---\nWave 5 Released | https://example.invalid/wave-5 | Added 350 Tier-2 tools | 2026-12-24\nZero Network Audit | https://example.invalid/audit | Verified offline execution | 2026-12-23',
    modes: ['RSS 2.0 XML'],
    placeholder: 'Header: title/link/description, then "---", then "Item Title | URL | Summary | Date"…',
    body: `
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  function safeUrl(u) {
    const t = String(u || '').trim();
    if (!/^https?:\\/\\//i.test(t)) throw new Error('URL must start with http:// or https:// ("' + t + '").');
    return t;
  }
  function fmtDate(d) {
    const dt = d ? new Date(d) : new Date('2026-01-01T00:00:00Z');
    return Number.isNaN(dt.getTime()) ? new Date('2026-01-01T00:00:00Z').toUTCString() : dt.toUTCString();
  }
  function run(input) {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n').trim();
    const sep = norm.indexOf('\\n---\\n');
    const hdrText = sep === -1 ? norm : norm.slice(0, sep);
    const itemText = sep === -1 ? '' : norm.slice(sep + 5);
    const meta = { title: 'Site Feed', link: 'https://example.invalid', description: 'Updates', language: 'en-us' };
    for (const l of hdrText.split('\\n')) {
      const idx = l.indexOf(':');
      if (idx === -1) continue;
      const k = l.slice(0, idx).trim().toLowerCase(), v = l.slice(idx + 1).trim();
      if (k in meta && v) meta[k] = v;
    }
    safeUrl(meta.link);
    const items = itemText.split('\\n').map(l => l.trim()).filter(Boolean).map(l => {
      const [title = 'Untitled', link = meta.link, desc = '', date = ''] = l.split('|').map(s => s.trim());
      safeUrl(link);
      return [
        '    <item>',
        '      <title>' + esc(title) + '</title>',
        '      <link>' + esc(link) + '</link>',
        '      <guid isPermaLink="true">' + esc(link) + '</guid>',
        '      <description>' + esc(desc) + '</description>',
        '      <pubDate>' + esc(fmtDate(date)) + '</pubDate>',
        '    </item>'
      ].join('\\n');
    });
    return assertOutput([
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<rss version="2.0">',
      '  <channel>',
      '    <title>' + esc(meta.title) + '</title>',
      '    <link>' + esc(meta.link) + '</link>',
      '    <description>' + esc(meta.description) + '</description>',
      '    <language>' + esc(meta.language) + '</language>',
      ...items,
      '  </channel>',
      '</rss>'
    ].join('\\n'));
  }`,
    tests: `
test('generates valid XML-escaped RSS 2.0 feeds and rejects non-HTTP URLs', () => {
  const xml = run('title: A & B\\nlink: https://example.invalid\\n---\\nPost <1> | https://example.invalid/1 | Desc | 2026-05-01');
  assert.ok(xml.includes('<title>A &amp; B</title>'));
  assert.ok(xml.includes('<title>Post &lt;1&gt;</title>'));
  assert.throws(() => run('link: javascript:alert(1)'), /must start with http/);
});`
  },
  {
    rank: 505, id: 'vcard-gen', name: 'vCard (.vcf) contact generator', category: 'Data & Web', icon: 'code',
    description: 'Build RFC 6350 vCard 4.0 or 3.0 contact cards locally from key-value fields.',
    tags: 'vcard vcf contact card address book qr export',
    maxInputBytes: 65536, code: true,
    sample: 'name: Ada Lovelace\norg: Analytical Engine Labs\ntitle: Principal Engineer\nemail: ada@example.invalid\nphone: +1-555-014-8920\nurl: https://example.invalid',
    modes: ['vCard 4.0 (RFC 6350)', 'vCard 3.0 (widest compatibility)'],
    placeholder: 'Enter key: value lines (name, org, title, email, phone, url, note)…',
    body: `
  const esc = s => String(s || '').replace(/\\\\/g, '\\\\\\\\').replace(/;/g, '\\\\;').replace(/,/g, '\\\\,').replace(/\\r?\\n/g, '\\\\n');
  function run(input, mode = 'vCard 4.0 (RFC 6350)') {
    assertInput(input);
    const kv = Object.create(null);
    for (const l of input.replace(/\\r\\n?/g, '\\n').split('\\n')) {
      const idx = l.indexOf(':');
      if (idx === -1) continue;
      const k = l.slice(0, idx).trim().toLowerCase(), v = l.slice(idx + 1).trim();
      if (k && v && !['__proto__','constructor','prototype'].includes(k)) kv[k] = v;
    }
    if (!kv.name && !kv.fn) throw new Error('Include at least a "name: Full Name" line.');
    const full = kv.name || kv.fn;
    const parts = full.trim().split(/\\s+/);
    const first = parts[0] || '', last = parts.length > 1 ? parts.slice(1).join(' ') : '';
    const v3 = mode.includes('3.0');
    const lines = ['BEGIN:VCARD', v3 ? 'VERSION:3.0' : 'VERSION:4.0', 'FN:' + esc(full), 'N:' + esc(last) + ';' + esc(first) + ';;;'];
    if (kv.org) lines.push('ORG:' + esc(kv.org));
    if (kv.title) lines.push('TITLE:' + esc(kv.title));
    if (kv.phone || kv.tel) lines.push((v3 ? 'TEL;TYPE=WORK,VOICE:' : 'TEL;TYPE=work,voice;VALUE=uri:tel:') + (v3 ? esc(kv.phone || kv.tel) : (kv.phone || kv.tel).replace(/[^+0-9-]/g, '')));
    if (kv.email) lines.push((v3 ? 'EMAIL;TYPE=INTERNET:' : 'EMAIL;TYPE=work:') + esc(kv.email));
    if (kv.url) lines.push('URL:' + kv.url.trim());
    if (kv.note) lines.push('NOTE:' + esc(kv.note));
    lines.push('END:VCARD');
    return lines.join('\\n');
  }`,
    tests: `
test('generates escaped vCard 4.0 and 3.0 contact blocks', () => {
  const vcf = run('name: Ada Lovelace\\norg: Labs, Inc.\\nemail: ada@example.invalid');
  assert.ok(vcf.includes('VERSION:4.0'));
  assert.ok(vcf.includes('N:Lovelace;Ada;;;'));
  assert.ok(vcf.includes('ORG:Labs\\\\, Inc.'));
  assert.ok(run('name: Ada\\nphone: +1-555-0100', 'vCard 3.0 (widest compatibility)').includes('VERSION:3.0'));
  assert.throws(() => run('org: Only Org'), /name: Full Name/);
});`
  },
  {
    rank: 506, id: 'ical-event-gen', name: 'iCalendar (.ics) event generator', category: 'Data & Web', icon: 'code',
    description: 'Generate RFC 5545 iCalendar (.ics) VEVENT invitations with UTC timestamps.',
    tags: 'ical ics calendar event vevent invite schedule rfc5545',
    maxInputBytes: 65536, code: true,
    sample: 'summary: MMT Wave 5 Review\nstart: 2026-12-24T15:00:00Z\nend: 2026-12-24T16:00:00Z\nlocation: Local Room A\ndescription: Verify 600 offline microtools.',
    modes: ['iCalendar (.ics) VEVENT'],
    placeholder: 'Enter summary, start, end (ISO UTC), location, description…',
    body: `
  const esc = s => String(s || '').replace(/\\\\/g, '\\\\\\\\').replace(/;/g, '\\\\;').replace(/,/g, '\\\\,').replace(/\\r?\\n/g, '\\\\n');
  function toIcsUtc(val, label) {
    const dt = new Date(val);
    if (Number.isNaN(dt.getTime())) throw new Error('Invalid ' + label + ' date/time: "' + val + '". Use ISO format like 2026-12-24T15:00:00Z.');
    const p = n => String(n).padStart(2, '0');
    return dt.getUTCFullYear() + p(dt.getUTCMonth() + 1) + p(dt.getUTCDate()) + 'T' + p(dt.getUTCHours()) + p(dt.getUTCMinutes()) + p(dt.getUTCSeconds()) + 'Z';
  }
  function fnvHex(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(16).padStart(8, '0');
  }
  function run(input) {
    assertInput(input);
    const kv = Object.create(null);
    for (const l of input.replace(/\\r\\n?/g, '\\n').split('\\n')) {
      const idx = l.indexOf(':');
      if (idx === -1) continue;
      const k = l.slice(0, idx).trim().toLowerCase(), v = l.slice(idx + 1).trim();
      if (k && v && !['__proto__','constructor','prototype'].includes(k)) kv[k] = v;
    }
    if (!kv.summary || !kv.start) throw new Error('Provide at least "summary:" and "start:" lines.');
    const startDt = new Date(kv.start);
    const startStr = toIcsUtc(kv.start, 'start');
    const endStr = kv.end ? toIcsUtc(kv.end, 'end') : toIcsUtc(new Date(startDt.getTime() + 3600000).toISOString(), 'end');
    const uid = 'mmt-' + fnvHex(kv.summary + '|' + startStr) + '@example.invalid';
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//MMT//Offline Calendar Generator//EN',
      'BEGIN:VEVENT',
      'UID:' + uid,
      'DTSTAMP:' + startStr,
      'DTSTART:' + startStr,
      'DTEND:' + endStr,
      'SUMMARY:' + esc(kv.summary)
    ];
    if (kv.location) lines.push('LOCATION:' + esc(kv.location));
    if (kv.description) lines.push('DESCRIPTION:' + esc(kv.description));
    lines.push('END:VEVENT', 'END:VCALENDAR');
    return lines.join('\\n');
  }`,
    tests: `
test('generates deterministic RFC 5545 .ics VEVENT blocks with UTC timestamps', () => {
  const ics = run('summary: Demo, Sync\\nstart: 2026-12-24T15:00:00Z\\nend: 2026-12-24T16:30:00Z');
  assert.ok(ics.includes('DTSTART:20261224T150000Z'));
  assert.ok(ics.includes('DTEND:20261224T163000Z'));
  assert.ok(ics.includes('SUMMARY:Demo\\\\, Sync'));
  assert.throws(() => run('summary: No Date'), /summary.*start/);
});`
  },
  {
    rank: 507, id: 'mailto-link-gen', name: 'Mailto link generator', category: 'Data & Web', icon: 'link',
    description: 'Build percent-encoded mailto: URIs and HTML anchor tags with subject and body.',
    tags: 'mailto email link uri html anchor subject encode',
    maxInputBytes: 65536, code: true,
    sample: 'to: support@example.invalid\ncc: team@example.invalid\nsubject: Bug report: offline mode\nbody: Steps to reproduce:\n1. Open tool',
    modes: ['Mailto URI + HTML snippet', 'Mailto URI only'],
    placeholder: 'Enter to:, cc:, bcc:, subject:, body: lines…',
    body: `
  const escHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function run(input, mode = 'Mailto URI + HTML snippet') {
    assertInput(input);
    const kv = { to: '', cc: '', bcc: '', subject: '', body: '' };
    let curKey = null;
    for (const l of input.replace(/\\r\\n?/g, '\\n').split('\\n')) {
      const m = /^(to|cc|bcc|subject|body)\\s*:\\s*(.*)$/i.exec(l);
      if (m) { curKey = m[1].toLowerCase(); kv[curKey] = m[2].trim(); }
      else if (curKey === 'body') { kv.body += (kv.body ? '\\n' : '') + l; }
    }
    if (!kv.to) throw new Error('Include a "to: address@example.invalid" line.');
    const cleanTo = kv.to.split(',').map(s => s.trim()).filter(Boolean).join(',');
    const params = [];
    for (const k of ['cc', 'bcc', 'subject', 'body']) {
      if (kv[k]) params.push(k + '=' + encodeURIComponent(kv[k]));
    }
    const uri = 'mailto:' + cleanTo + (params.length ? '?' + params.join('&') : '');
    if (mode === 'Mailto URI only') return uri;
    const html = '<a href="' + escHtml(uri) + '">Email ' + escHtml(cleanTo) + '</a>';
    return 'URI:\\n' + uri + '\\n\\nHTML:\\n' + html;
  }`,
    tests: `
test('builds RFC 6068 percent-encoded mailto URIs and escaped HTML anchor tags', () => {
  const uri = run('to: ada@example.invalid\\nsubject: Hello World\\nbody: Line 1\\nLine 2', 'Mailto URI only');
  assert.equal(uri, 'mailto:ada@example.invalid?subject=Hello%20World&body=Line%201%0ALine%202');
  assert.ok(run('to: a@example.invalid\\ncc: b@example.invalid\\nsubject: "hi"').includes('&amp;subject=%22hi%22'));
  assert.throws(() => run('subject: Missing To'), /to:/);
});`
  },
  {
    rank: 508, id: 'tel-sms-link-gen', name: 'Tel & SMS link generator', category: 'Data & Web', icon: 'link',
    description: 'Create RFC 3966 tel: and sms: links with normalized E.164 phone numbers and HTML.',
    tags: 'tel sms phone link e164 mobile html anchor click-to-call',
    maxInputBytes: 32768, code: true,
    sample: 'phone: +1 (555) 014-8920\nmessage: Hi! Confirming our 3pm demo.',
    modes: ['Tel + SMS links & HTML', 'tel: URI only', 'sms: URI only'],
    placeholder: 'Enter phone: +1 555 014 8920 and optional message: text…',
    body: `
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function run(input, mode = 'Tel + SMS links & HTML') {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n');
    let phone = '', msg = '';
    for (const l of lines) {
      const m = /^(phone|tel|number|message|body|sms)\\s*:\\s*(.*)$/i.exec(l);
      if (m) {
        if (/^(?:phone|tel|number)$/i.test(m[1])) phone = m[2].trim();
        else msg = m[2].trim();
      } else if (!phone && l.trim()) {
        phone = l.trim();
      }
    }
    const leadPlus = phone.trim().startsWith('+');
    const digits = phone.replace(/\\D/g, '');
    if (digits.length < 3 || digits.length > 15) throw new Error('Enter a valid phone number (3–15 digits).');
    const e164 = (leadPlus ? '+' : '') + digits;
    const telUri = 'tel:' + e164;
    const smsUri = 'sms:' + e164 + (msg ? '?body=' + encodeURIComponent(msg) : '');
    if (mode === 'tel: URI only') return telUri;
    if (mode === 'sms: URI only') return smsUri;
    return [
      'tel: URI:  ' + telUri,
      'sms: URI:  ' + smsUri,
      '',
      'HTML Call: <a href="' + esc(telUri) + '">Call ' + esc(phone) + '</a>',
      'HTML SMS:  <a href="' + esc(smsUri) + '">Text ' + esc(phone) + '</a>'
    ].join('\\n');
  }`,
    tests: `
test('normalizes phone numbers to RFC 3966 tel: and sms: links with safe HTML', () => {
  assert.equal(run('phone: +1 (555) 014-8920', 'tel: URI only'), 'tel:+15550148920');
  assert.equal(run('phone: +1 (555) 014-8920\\nmessage: Hello world', 'sms: URI only'), 'sms:+15550148920?body=Hello%20world');
  assert.throws(() => run('phone: 12'), /3–15 digits/);
});`
  },
  {
    rank: 509, id: 'open-graph-preview-meta', name: 'Open Graph & Twitter card meta', category: 'Data & Web', icon: 'eye',
    description: 'Generate escaped Open Graph and Twitter Card meta tags with length checks.',
    tags: 'open graph og twitter card social meta seo preview',
    maxInputBytes: 65536, code: true,
    sample: 'title: MMT — Offline Microtools\ndescription: Fast client-side utilities that work offline with zero network requests.\nurl: https://example.invalid\nimage: https://example.invalid/og-card.png\nsite: MMT',
    modes: ['Meta tags + card audit', 'Meta tags only'],
    placeholder: 'Enter title, description, url, image, site, type…',
    body: `
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function run(input, mode = 'Meta tags + card audit') {
    assertInput(input);
    const kv = { title: '', description: '', url: '', image: '', site: '', type: 'website', twitter: '' };
    for (const l of input.replace(/\\r\\n?/g, '\\n').split('\\n')) {
      const idx = l.indexOf(':');
      if (idx === -1) continue;
      const k = l.slice(0, idx).trim().toLowerCase(), v = l.slice(idx + 1).trim();
      if (k in kv && v) kv[k] = v;
    }
    if (!kv.title) throw new Error('Include at least a "title:" line.');
    for (const u of ['url', 'image']) {
      if (kv[u] && !/^https?:\\/\\//i.test(kv[u])) throw new Error(u + ' must start with http:// or https://.');
    }
    const tags = [
      '<meta property="og:type" content="' + esc(kv.type) + '">',
      '<meta property="og:title" content="' + esc(kv.title) + '">'
    ];
    if (kv.description) tags.push('<meta property="og:description" content="' + esc(kv.description) + '">');
    if (kv.url) tags.push('<meta property="og:url" content="' + esc(kv.url) + '">');
    if (kv.image) tags.push('<meta property="og:image" content="' + esc(kv.image) + '">');
    if (kv.site) tags.push('<meta property="og:site_name" content="' + esc(kv.site) + '">');
    tags.push('<meta name="twitter:card" content="' + (kv.image ? 'summary_large_image' : 'summary') + '">');
    tags.push('<meta name="twitter:title" content="' + esc(kv.title) + '">');
    if (kv.description) tags.push('<meta name="twitter:description" content="' + esc(kv.description) + '">');
    if (kv.image) tags.push('<meta name="twitter:image" content="' + esc(kv.image) + '">');
    if (kv.twitter) tags.push('<meta name="twitter:site" content="' + esc(kv.twitter) + '">');
    if (mode === 'Meta tags only') return tags.join('\\n');
    const tLen = kv.title.length, dLen = kv.description.length;
    const audit = [
      'Social Card Audit:',
      '  Title length:       ' + tLen + ' chars (' + (tLen <= 60 ? 'OK <= 60' : 'Long — may truncate') + ')',
      '  Description length: ' + dLen + ' chars (' + (dLen <= 160 ? 'OK <= 160' : 'Long — may truncate') + ')',
      '  Image card mode:    ' + (kv.image ? 'summary_large_image' : 'summary (no image)'),
      '',
      'HTML Meta Tags:'
    ];
    return [...audit, ...tags].join('\\n');
  }`,
    tests: `
test('generates escaped OG & Twitter Card tags and validates image/page URLs', () => {
  const out = run('title: "Safe" <Title>\\nurl: https://example.invalid\\nimage: https://example.invalid/a.png');
  assert.ok(out.includes('content="&quot;Safe&quot; &lt;Title&gt;"'));
  assert.ok(out.includes('summary_large_image'));
  assert.throws(() => run('title: Hi\\nimage: javascript:alert(1)'), /must start with http/);
});`
  },
  {
    rank: 510, id: 'jsonld-article-gen', name: 'JSON-LD Article schema', category: 'Data & Web', icon: 'braces',
    description: 'Generate schema.org Article or BlogPosting JSON-LD scripts escaped for HTML.',
    tags: 'jsonld schema article blogposting seo structured data',
    maxInputBytes: 65536, code: true,
    sample: 'headline: Building Offline-First Microtools\nauthor: Ada Lovelace\npublisher: MMT Docs\npublished: 2026-12-24\nurl: https://example.invalid/article\nimage: https://example.invalid/cover.png\ndescription: How to ship fast client-side utilities under 40 KiB JS.',
    modes: ['Article (<script> tag)', 'BlogPosting (<script> tag)', 'Raw JSON-LD only'],
    placeholder: 'Enter headline, author, publisher, published, url, image, description…',
    body: `
  const safeScriptJson = obj => JSON.stringify(obj, null, 2).replace(/</g, '\\\\u003c').replace(/-->/g, '--\\\\u003e');
  function run(input, mode = 'Article (<script> tag)') {
    assertInput(input);
    const kv = Object.create(null);
    for (const l of input.replace(/\\r\\n?/g, '\\n').split('\\n')) {
      const idx = l.indexOf(':');
      if (idx === -1) continue;
      const k = l.slice(0, idx).trim().toLowerCase(), v = l.slice(idx + 1).trim();
      if (k && v && !['__proto__','constructor','prototype'].includes(k)) kv[k] = v;
    }
    if (!kv.headline) throw new Error('Include a "headline:" line.');
    for (const u of ['url', 'image']) {
      if (kv[u] && !/^https?:\\/\\//i.test(kv[u])) throw new Error(u + ' must start with http:// or https://.');
    }
    const doc = {
      '@context': 'https://schema.org',
      '@type': mode.startsWith('BlogPosting') ? 'BlogPosting' : 'Article',
      headline: kv.headline
    };
    if (kv.description) doc.description = kv.description;
    if (kv.author) doc.author = { '@type': 'Person', name: kv.author };
    if (kv.publisher) doc.publisher = { '@type': 'Organization', name: kv.publisher };
    if (kv.published) doc.datePublished = kv.published;
    if (kv.modified) doc.dateModified = kv.modified;
    if (kv.url) doc.mainEntityOfPage = { '@type': 'WebPage', '@id': kv.url };
    if (kv.image) doc.image = [kv.image];
    const json = safeScriptJson(doc);
    if (mode === 'Raw JSON-LD only') return json;
    return '<script type="application/ld+json">\\n' + json + '\\n</script>';
  }`,
    tests: `
test('generates schema.org Article JSON-LD and escapes closing script tags safely', () => {
  const out = run('headline: Test </script><script>x\\nauthor: Ada\\nurl: https://example.invalid/a');
  assert.ok(out.includes('"@type": "Article"'));
  assert.ok(!out.includes('</script><script>'));
  assert.ok(out.includes('\\\\u003c/script>'));
  assert.throws(() => run('author: Only'), /headline:/);
});`
  },
  {
    rank: 511, id: 'jsonld-faq-gen', name: 'JSON-LD FAQPage schema', category: 'Data & Web', icon: 'braces',
    description: 'Convert Q:/A: pairs into escaped schema.org FAQPage JSON-LD structured data.',
    tags: 'jsonld faq schema seo structured data rich snippets',
    maxInputBytes: 100000, code: true,
    sample: 'Q: Does MMT upload my files?\nA: Never. Every tool runs locally in your browser with zero network requests.\n\nQ: Can I open MMT offline?\nA: Yes, both the static site and direct file:// mode work completely offline.',
    modes: ['FAQPage (<script> tag)', 'Raw JSON-LD only'],
    placeholder: 'Enter Q: question and A: answer pairs…',
    body: `
  const safeScriptJson = obj => JSON.stringify(obj, null, 2).replace(/</g, '\\\\u003c').replace(/-->/g, '--\\\\u003e');
  function run(input, mode = 'FAQPage (<script> tag)') {
    assertInput(input);
    const items = [];
    let curQ = '', curA = '';
    const flush = () => {
      if (curQ && curA) {
        items.push({ '@type': 'Question', name: curQ.trim(), acceptedAnswer: { '@type': 'Answer', text: curA.trim() } });
      }
      curQ = ''; curA = '';
    };
    for (const l of input.replace(/\\r\\n?/g, '\\n').split('\\n')) {
      const qm = /^Q\\s*:\\s*(.+)$/i.exec(l.trim());
      const am = /^A\\s*:\\s*(.+)$/i.exec(l.trim());
      if (qm) { flush(); curQ = qm[1]; }
      else if (am) { curA = curA ? curA + ' ' + am[1] : am[1]; }
      else if (l.trim() && curA) { curA += ' ' + l.trim(); }
    }
    flush();
    if (!items.length) throw new Error('Provide at least one "Q: ..." and "A: ..." pair.');
    const doc = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items };
    const json = safeScriptJson(doc);
    if (mode === 'Raw JSON-LD only') return json;
    return '<script type="application/ld+json">\\n' + json + '\\n</script>';
  }`,
    tests: `
test('generates FAQPage JSON-LD from Q/A pairs and escapes script tags safely', () => {
  const raw = run('Q: Safe?\\nA: Yes </script>!', 'Raw JSON-LD only');
  assert.ok(!raw.includes('</script>'));
  const obj = JSON.parse(raw);
  assert.equal(obj['@type'], 'FAQPage');
  assert.equal(obj.mainEntity.length, 1);
  assert.throws(() => run('no pairs'), /Q:.*A:/);
});`
  },
  {
    rank: 512, id: 'jsonld-product-gen', name: 'JSON-LD Product schema', category: 'Data & Web', icon: 'braces',
    description: 'Generate schema.org Product & Offer JSON-LD markup safely escaped for HTML.',
    tags: 'jsonld product offer price ecommerce schema seo',
    maxInputBytes: 65536, code: true,
    sample: 'name: Mechanical Keypad\nbrand: MMT Hardware\nsku: MMT-KP-01\nprice: 79.00\ncurrency: USD\navailability: InStock\nurl: https://example.invalid/keypad\nrating: 4.9\nreviews: 42',
    modes: ['Product (<script> tag)', 'Raw JSON-LD only'],
    placeholder: 'Enter name, brand, sku, price, currency, availability, url, rating, reviews…',
    body: `
  const safeScriptJson = obj => JSON.stringify(obj, null, 2).replace(/</g, '\\\\u003c').replace(/-->/g, '--\\\\u003e');
  function run(input, mode = 'Product (<script> tag)') {
    assertInput(input);
    const kv = Object.create(null);
    for (const l of input.replace(/\\r\\n?/g, '\\n').split('\\n')) {
      const idx = l.indexOf(':');
      if (idx === -1) continue;
      const k = l.slice(0, idx).trim().toLowerCase(), v = l.slice(idx + 1).trim();
      if (k && v && !['__proto__','constructor','prototype'].includes(k)) kv[k] = v;
    }
    if (!kv.name) throw new Error('Include a "name:" line.');
    for (const u of ['url', 'image']) {
      if (kv[u] && !/^https?:\\/\\//i.test(kv[u])) throw new Error(u + ' must start with http:// or https://.');
    }
    const doc = { '@context': 'https://schema.org', '@type': 'Product', name: kv.name };
    if (kv.description) doc.description = kv.description;
    if (kv.sku) doc.sku = kv.sku;
    if (kv.image) doc.image = [kv.image];
    if (kv.brand) doc.brand = { '@type': 'Brand', name: kv.brand };
    if (kv.price) {
      doc.offers = {
        '@type': 'Offer',
        price: kv.price,
        priceCurrency: (kv.currency || 'USD').toUpperCase(),
        availability: 'https://schema.org/' + (kv.availability || 'InStock').replace(/[^A-Za-z]/g, '')
      };
      if (kv.url) doc.offers.url = kv.url;
    }
    if (kv.rating && kv.reviews) {
      doc.aggregateRating = { '@type': 'AggregateRating', ratingValue: kv.rating, reviewCount: kv.reviews };
    }
    const json = safeScriptJson(doc);
    if (mode === 'Raw JSON-LD only') return json;
    return '<script type="application/ld+json">\\n' + json + '\\n</script>';
  }`,
    tests: `
test('generates schema.org Product + Offer + AggregateRating JSON-LD safely', () => {
  const raw = run('name: Widget\\nprice: 19.99\\ncurrency: eur\\nrating: 4.8\\nreviews: 12', 'Raw JSON-LD only');
  const obj = JSON.parse(raw);
  assert.equal(obj.offers.priceCurrency, 'EUR');
  assert.equal(obj.aggregateRating.reviewCount, '12');
  assert.throws(() => run('name: X\\nurl: ftp://bad'), /must start with http/);
});`
  },
  {
    rank: 513, id: 'hreflang-tag-gen', name: 'Hreflang tag generator', category: 'Data & Web', icon: 'link',
    description: 'Generate international SEO HTML <link rel="alternate" hreflang> or XML tags.',
    tags: 'hreflang seo i18n locale alternate link sitemap html',
    maxInputBytes: 65536, code: true,
    sample: 'en | https://example.invalid/en/\nen-GB | https://example.invalid/en-gb/\nfr | https://example.invalid/fr/\nx-default | https://example.invalid/',
    modes: ['HTML <link> tags', 'XML Sitemap xhtml:link tags'],
    placeholder: 'One per line: locale | https://example.invalid/path…',
    body: `
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const LOCALE_RE = /^(?:x-default|[a-z]{2,3}(?:-[A-Za-z]{4})?(?:-(?:[A-Z]{2}|\\d{3}))?)$/i;
  function run(input, mode = 'HTML <link> tags') {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter at least one "locale | https://..." line.');
    const xml = mode.startsWith('XML');
    const out = [];
    for (const l of lines) {
      const parts = l.split(/\\s*[|,]\\s*|\\s+/);
      if (parts.length < 2) throw new Error('Invalid line "' + l + '". Use "locale | https://example.invalid/".');
      const [loc, url] = parts;
      if (!LOCALE_RE.test(loc)) throw new Error('Invalid BCP-47 locale "' + loc + '".');
      if (!/^https?:\\/\\//i.test(url)) throw new Error('URL must start with http:// or https:// ("' + url + '").');
      out.push(xml
        ? '<xhtml:link rel="alternate" hreflang="' + esc(loc) + '" href="' + esc(url) + '" />'
        : '<link rel="alternate" hreflang="' + esc(loc) + '" href="' + esc(url) + '">');
    }
    return out.join('\\n');
  }`,
    tests: `
test('generates validated HTML and XML hreflang alternate tags', () => {
  assert.equal(run('en-US | https://example.invalid/us/'), '<link rel="alternate" hreflang="en-US" href="https://example.invalid/us/">');
  assert.ok(run('x-default | https://example.invalid/', 'XML Sitemap xhtml:link tags').includes('<xhtml:link'));
  assert.throws(() => run('bad_locale | https://example.invalid/'), /Invalid BCP-47/);
  assert.throws(() => run('en | javascript:alert(1)'), /must start with http/);
});`
  },
  {
    rank: 514, id: 'css-border-radius', name: 'CSS border-radius builder', category: 'Data & Web', icon: 'eye',
    description: 'Generate clean 4-corner CSS border-radius shorthand and elliptical slash syntax.',
    tags: 'css border-radius rounded corners pill blob shorthand',
    maxInputBytes: 16384, code: true,
    sample: '12 12 4 4 px',
    modes: ['Standard 4-corner shorthand', 'Elliptical (horizontal / vertical)', 'Design-system scale tokens'],
    placeholder: 'Enter 1–4 radii + optional unit (e.g. "12 12 4 4 px" or "30 70 70 30 / 30 30 70 70 %")…',
    body: `
  function simplify(vals, unit) {
    const f = n => (n === 0 ? '0' : n + unit);
    const [a, b, c, d] = vals;
    if (a === b && b === c && c === d) return f(a);
    if (a === c && b === d) return f(a) + ' ' + f(b);
    if (b === d) return f(a) + ' ' + f(b) + ' ' + f(c);
    return f(a) + ' ' + f(b) + ' ' + f(c) + ' ' + f(d);
  }
  function parseQuad(str) {
    const nums = (str.match(/-?\\d+(?:\\.\\d+)?/g) || []).map(Number);
    if (!nums.length || nums.some(n => !Number.isFinite(n) || n < 0)) throw new Error('Enter non-negative radius numbers.');
    if (nums.length === 1) return [nums[0], nums[0], nums[0], nums[0]];
    if (nums.length === 2) return [nums[0], nums[1], nums[0], nums[1]];
    if (nums.length === 3) return [nums[0], nums[1], nums[2], nums[1]];
    return nums.slice(0, 4);
  }
  function run(input, mode = 'Standard 4-corner shorthand') {
    assertInput(input);
    const trimmed = input.trim();
    if (mode === 'Design-system scale tokens') {
      const base = Math.max(2, Number((trimmed.match(/\\d+(?:\\.\\d+)?/) || ['8'])[0]));
      return [
        ':root {',
        '  --radius-sm: ' + Math.round(base * 0.5) + 'px;',
        '  --radius-md: ' + base + 'px;',
        '  --radius-lg: ' + Math.round(base * 1.5) + 'px;',
        '  --radius-xl: ' + Math.round(base * 2.5) + 'px;',
        '  --radius-pill: 9999px;',
        '}'
      ].join('\\n');
    }
    const unit = /rem\\b/i.test(trimmed) ? 'rem' : /%/.test(trimmed) ? '%' : 'px';
    if (mode.startsWith('Elliptical') || trimmed.includes('/')) {
      const [left, right = left] = trimmed.split('/');
      const h = simplify(parseQuad(left), unit);
      const v = simplify(parseQuad(right), unit);
      return '.shape {\\n  border-radius: ' + h + ' / ' + v + ';\\n}';
    }
    const q = parseQuad(trimmed);
    const short = simplify(q, unit);
    const f = n => n === 0 ? '0' : n + unit;
    return [
      '.box {',
      '  border-radius: ' + short + ';',
      '}',
      '',
      '/* Individual corners */',
      'border-top-left-radius: ' + f(q[0]) + ';',
      'border-top-right-radius: ' + f(q[1]) + ';',
      'border-bottom-right-radius: ' + f(q[2]) + ';',
      'border-bottom-left-radius: ' + f(q[3]) + ';'
    ].join('\\n');
  }`,
    tests: `
test('simplifies CSS border-radius shorthand, elliptical syntax, and design tokens', () => {
  assert.ok(run('12 12 12 12 px').includes('border-radius: 12px;'));
  assert.ok(run('12 0 12 0 px').includes('border-radius: 12px 0;'));
  assert.ok(run('30 70 70 30 / 30 30 70 70 %', 'Elliptical (horizontal / vertical)').includes('30% 70% 70% 30% / 30% 30% 70% 70%'));
  assert.ok(run('8', 'Design-system scale tokens').includes('--radius-pill: 9999px;'));
});`
  },
  {
    rank: 515, id: 'css-grid-template', name: 'CSS Grid template builder', category: 'Data & Web', icon: 'eye',
    description: 'Generate responsive CSS Grid layouts (auto-fit minmax, fixed columns, or areas).',
    tags: 'css grid layout template columns minmax responsive gap',
    maxInputBytes: 16384, code: true,
    sample: 'cols: 3\nmin: 240px\ngap: 16px',
    modes: ['Responsive auto-fit grid', 'Fixed column grid', 'Holy-grail named areas'],
    placeholder: 'Enter cols, min (e.g. 240px), gap (e.g. 16px), rows…',
    body: `
  const cleanLen = (v, fallback) => /^\\d+(?:\\.\\d+)?(?:px|rem|em|%|fr|ch)$/.test(String(v || '').trim()) ? v.trim() : fallback;
  function run(input, mode = 'Responsive auto-fit grid') {
    assertInput(input);
    const kv = Object.create(null);
    for (const l of input.replace(/\\r\\n?/g, '\\n').split('\\n')) {
      const idx = l.indexOf(':');
      if (idx !== -1) kv[l.slice(0, idx).trim().toLowerCase()] = l.slice(idx + 1).trim();
    }
    const cols = Math.min(24, Math.max(1, parseInt(kv.cols || kv.columns || '3', 10) || 3));
    const gap = cleanLen(kv.gap, '1rem');
    const minW = cleanLen(kv.min || kv.minmax, '240px');
    if (mode === 'Holy-grail named areas') {
      return [
        '.layout {',
        '  display: grid;',
        '  min-height: 100dvh;',
        '  gap: ' + gap + ';',
        '  grid-template-columns: minmax(12rem, 16rem) minmax(0, 1fr);',
        '  grid-template-rows: auto 1fr auto;',
        '  grid-template-areas:',
        '    "header header"',
        '    "nav    main"',
        '    "footer footer";',
        '}',
        '.layout > header { grid-area: header; }',
        '.layout > nav    { grid-area: nav; }',
        '.layout > main   { grid-area: main; }',
        '.layout > footer { grid-area: footer; }'
      ].join('\\n');
    }
    if (mode === 'Fixed column grid') {
      return [
        '.grid {',
        '  display: grid;',
        '  grid-template-columns: repeat(' + cols + ', minmax(0, 1fr));',
        '  gap: ' + gap + ';',
        '}',
        '@media (max-width: 640px) {',
        '  .grid { grid-template-columns: minmax(0, 1fr); }',
        '}'
      ].join('\\n');
    }
    return [
      '.grid {',
      '  display: grid;',
      '  grid-template-columns: repeat(auto-fit, minmax(min(100%, ' + minW + '), 1fr));',
      '  gap: ' + gap + ';',
      '}'
    ].join('\\n');
  }`,
    tests: `
test('generates responsive auto-fit, fixed-column, and named-area CSS Grid rules', () => {
  assert.ok(run('min: 220px\\ngap: 12px', 'Responsive auto-fit grid').includes('minmax(min(100%, 220px), 1fr)'));
  assert.ok(run('cols: 4\\ngap: 1rem', 'Fixed column grid').includes('repeat(4, minmax(0, 1fr))'));
  assert.ok(run('', 'Holy-grail named areas').includes('grid-template-areas:'));
});`
  }
];

const ALL_SPECS = [...TEXT_SPECS, ...DATA_SPECS];
if (TEXT_SPECS.length !== 45 || DATA_SPECS.length !== 40 || ALL_SPECS.length !== 85) {
  throw new Error(`Expected 45 Text + 40 Data = 85 specs, got ${TEXT_SPECS.length}+${DATA_SPECS.length}`);
}

for (let i = 0; i < ALL_SPECS.length; i++) {
  const spec = ALL_SPECS[i];
  const expectedRank = 431 + i;
  if (spec.rank !== expectedRank) {
    throw new Error(`Rank mismatch at index ${i}: expected ${expectedRank}, got ${spec.rank} (${spec.id})`);
  }
  const catDir = CAT_DIR[spec.category];
  if (!catDir) throw new Error(`Unknown category ${spec.category}`);
  const toolDir = path.join(ROOT_DIR, 'tools', catDir, spec.id);
  const meta = {
    id: spec.id,
    name: spec.name,
    category: spec.category,
    icon: spec.icon,
    description: spec.description,
    tags: spec.tags,
    rank: spec.rank,
    tier: 2,
    template: 'text',
    module: `./tools/${catDir}/${spec.id}/core.js`,
    route: `/tools/${spec.id}/`,
    maxInputBytes: spec.maxInputBytes,
    offline: true
  };
  writeLf(path.join(toolDir, 'meta.json'), JSON.stringify(meta, null, 2) + '\n');
  writeLf(path.join(toolDir, 'core.js'), buildCore(spec));
  writeLf(path.join(toolDir, 'core.test.js'), buildTest(spec));
}

console.log(`Generated ${ALL_SPECS.length} Wave 5 Text & Data tools (Ranks 431..515).`);

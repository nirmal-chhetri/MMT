const test = require('node:test');
const assert = require('node:assert/strict');
const { generateLorem, LIMITS } = require('./core.js');

test('generates bounded paragraphs, sentences, and words with optional classic opening', () => {
  const p = generateLorem({ mode: 'paragraphs', count: 3, startClassic: true });
  assert.equal(p.paragraphs, 3);
  assert.ok(p.text.startsWith('Lorem ipsum dolor sit amet'));
  assert.equal(p.text.split('\n\n').length, 3);

  const s = generateLorem({ mode: 'sentences', count: 4, startClassic: false });
  assert.equal(s.sentences, 4);
  assert.ok(!s.text.startsWith('Lorem ipsum'));

  const w = generateLorem({ mode: 'words', count: 12, startClassic: true });
  assert.equal(w.words, 12);
  assert.ok(w.text.startsWith('Lorem ipsum dolor sit amet'));

  const wMax = generateLorem({ mode: 'words', count: LIMITS.words.max, startClassic: false });
  assert.equal(wMax.words, 500);
});

test('rejects invalid modes, prototype keys, and out-of-bounds counts', () => {
  assert.throws(() => generateLorem({ mode: 'toString', count: 1 }), /paragraphs, sentences, or words/);
  assert.throws(() => generateLorem({ mode: 'paragraphs', count: 0 }), /between 1 and 50/);
  assert.throws(() => generateLorem({ mode: 'paragraphs', count: 51 }), /between 1 and 50/);
  assert.throws(() => generateLorem({ mode: 'sentences', count: 101 }), /between 1 and 100/);
  assert.throws(() => generateLorem({ mode: 'words', count: 501 }), /between 1 and 500/);
  assert.throws(() => generateLorem({ mode: 'words', count: 2.5 }), /integer/);
});

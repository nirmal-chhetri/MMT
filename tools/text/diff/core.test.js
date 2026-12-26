const test = require('node:test');
const assert = require('node:assert/strict');
const {
  diffLines,
  formatUnifiedText,
  MAX_INPUT_BYTES,
  MAX_LINES_PER_SIDE
} = require('./core.js');

test('computes minimal LCS line diff with additions, removals, and summary', () => {
  const a = 'alpha\nbeta\ngamma\ndelta';
  const b = 'alpha\nbeta updated\ngamma\nepsilon';
  const res = diffLines(a, b);
  assert.deepEqual(res.summary, { added: 2, removed: 2, unchanged: 2, linesA: 4, linesB: 4 });
  assert.equal(
    formatUnifiedText(res.hunks),
    '  alpha\n- beta\n+ beta updated\n  gamma\n- delta\n+ epsilon'
  );
});

test('supports ignoreWhitespace and ignoreCase options and treats HTML as literal text', () => {
  const res = diffLines('  <b>Hello</b>  ', '<b>hello</b>', { ignoreWhitespace: true, ignoreCase: true });
  assert.deepEqual(res.summary, { added: 0, removed: 0, unchanged: 1, linesA: 1, linesB: 1 });
  assert.equal(res.hunks[0].text, '  <b>Hello</b>  ');
});

test('enforces byte limit, 4000-line limit, and N*M work bound', () => {
  assert.throws(() => diffLines('a'.repeat(MAX_INPUT_BYTES + 1), 'b'), /400,000 byte limit/);

  const tooManyLines = 'x\n'.repeat(MAX_LINES_PER_SIDE + 1);
  assert.throws(() => diffLines(tooManyLines, 'x'), /4,000-line limit/);

  // 2500 unique lines vs 2500 unique lines => N*M = 6,250,000 > 4,000,000
  const a = Array.from({ length: 2500 }, (_, i) => `a${i}`).join('\n');
  const b = Array.from({ length: 2500 }, (_, i) => `b${i}`).join('\n');
  assert.throws(() => diffLines(a, b), /work limit exceeded/);
});

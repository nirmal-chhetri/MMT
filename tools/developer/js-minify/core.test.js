const test = require('node:test');
const assert = require('node:assert/strict');
const { formatJs, MAX_INPUT_BYTES } = require('./core.js');

test('minifies JS while preserving strings, template literals, regexes, and word gaps', () => {
  const src = '// drop\nfunction add(a, b) {\n  const url = "https://a.invalid // keep";\n  const re = /foo\\/bar/gi;\n  return `${a + b} /* keep */`; /* drop */\n}';
  const min = formatJs(src, 'Minify');
  assert.ok(!min.includes('// drop'));
  assert.ok(!min.includes('/* drop */'));
  assert.ok(min.includes('"https://a.invalid // keep"'));
  assert.ok(min.includes('/foo\\/bar/gi'));
  assert.ok(min.includes('`${a + b} /* keep */`'));
  assert.ok(min.includes('function add(a,b)'));
});

test('formats JS with indentation and rejects unterminated literals or oversized inputs', () => {
  const fmt = formatJs('function f(x){if(x){return x+1;}}', 'Format (2 spaces)');
  assert.ok(fmt.includes('  if(x) {\n    return x+1;\n  }'));
  assert.throws(() => formatJs('const s = "unclosed'), /Unterminated string/);
  assert.throws(() => formatJs('const t = `unclosed'), /Unterminated template/);
  assert.throws(() => formatJs('const r = /unclosed'), /Unterminated regular expression/);
  assert.throws(() => formatJs('/* unclosed'), /Unterminated block comment/);
  assert.throws(() => formatJs('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
  assert.throws(() => formatJs(null), TypeError);
});

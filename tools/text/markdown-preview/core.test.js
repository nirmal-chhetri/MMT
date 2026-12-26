const test = require('node:test');
const assert = require('node:assert/strict');
const { parseMarkdown, sanitizeUrl, MAX_INPUT_BYTES } = require('./core.js');

test('parses headings, lists, blockquotes, code blocks, and inline formatting into AST', () => {
  const md = '# Title\n\nHello **world** and `code` with [anchor](#sec).\n\n- One\n- Two\n\n> Quoted\n\n```js\nconst x = 1;\n```';
  const ast = parseMarkdown(md);
  assert.equal(ast[0].type, 'heading');
  assert.equal(ast[0].level, 1);
  assert.equal(ast[1].type, 'paragraph');
  assert.equal(ast[1].children[1].type, 'strong');
  assert.equal(ast[1].children[5].type, 'link');
  assert.equal(ast[1].children[5].href, '#sec');
  assert.equal(ast[2].type, 'list');
  assert.equal(ast[2].ordered, false);
  assert.equal(ast[3].type, 'blockquote');
  assert.equal(ast[4].type, 'code_block');
});

test('blocks javascript:, vbscript:, data:, and obfuscated control-char URIs', () => {
  assert.equal(sanitizeUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeUrl('  ja\tva\nscript:alert(1)'), null);
  assert.equal(sanitizeUrl('vbscript:msgbox(1)'), null);
  assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(sanitizeUrl('java%09script:alert(1)'), null);
  assert.equal(sanitizeUrl('//evil.example/path'), null);

  assert.equal(sanitizeUrl('#section-1'), '#section-1');
  assert.equal(sanitizeUrl('docs/guide.md'), 'docs/guide.md');
  assert.equal(sanitizeUrl('mailto:team@example.invalid'), 'mailto:team@example.invalid');
  assert.equal(sanitizeUrl('https://example.invalid/docs'), 'https://example.invalid/docs');
});

test('treats raw HTML tags as literal text and enforces maxInputBytes', () => {
  const ast = parseMarkdown('<b>sample</b> <script>alert(1)</script>');
  assert.equal(ast[0].children[0].type, 'text');
  assert.equal(ast[0].children[0].value, '<b>sample</b> <script>alert(1)</script>');
  assert.throws(() => parseMarkdown('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});

test('regression: blocks HTML-entity obfuscated javascript: URIs in sanitizeUrl and links', () => {
  assert.equal(sanitizeUrl('&#x6a;avascript:alert(1)'), null);
  assert.equal(sanitizeUrl('javascript&#58;alert(1)'), null);
  const ast = parseMarkdown('[x](&#x6a;avascript:alert(1))');
  assert.equal(ast[0].children[0].type, 'link');
  assert.equal(ast[0].children[0].href, null);
});

test('regression: horizontal rules, extended code fences, deep blockquotes, and backslash URLs', () => {
  for (const hr of ['---', '***', '___', '- - -']) {
    const ast = parseMarkdown(hr);
    assert.deepEqual(ast, [{ type: 'hr' }]);
  }

  const spacedFence = parseMarkdown('```js title=demo\nconst a = 1;\n```');
  assert.equal(spacedFence[0].type, 'code_block');
  assert.equal(spacedFence[0].lang, 'js');
  assert.equal(spacedFence[0].text, 'const a = 1;');

  const fourFence = parseMarkdown('````\n```\ninner\n```\n````');
  assert.equal(fourFence[0].type, 'code_block');
  assert.equal(fourFence[0].text, '```\ninner\n```');

  const inlineTriple = parseMarkdown('```inline```');
  assert.equal(inlineTriple[0].type, 'paragraph');

  const deepQuote = parseMarkdown('>'.repeat(15000));
  assert.equal(deepQuote[0].type, 'blockquote');

  assert.equal(sanitizeUrl('\\\\evil.invalid'), null);
  assert.equal(sanitizeUrl('/\\evil.invalid'), null);
  assert.equal(sanitizeUrl('\\/evil.invalid'), null);
  assert.equal(sanitizeUrl('%5c%5cevil.invalid'), null);
});

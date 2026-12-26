const test = require('node:test');
const assert = require('node:assert/strict');
const { encodeHtmlEntities, decodeHtmlEntities, transformHtmlEntities, MAX_INPUT_BYTES } = require('./core.js');

test('encodes reserved HTML characters and non-ASCII code points', () => {
  assert.equal(encodeHtmlEntities('<b class="x">A & \'B\'</b>'), '&lt;b class=&quot;x&quot;&gt;A &amp; &#39;B&#39;&lt;/b&gt;');
  assert.equal(encodeHtmlEntities('Hi € 🎨', true), 'Hi &#8364; &#127912;');
});

test('decodes named, decimal, and hex entities safely', () => {
  assert.equal(
    decodeHtmlEntities('&lt;p&gt;&copy; 2026 &mdash; &#8364;5 &#x1F3A8;&lt;/p&gt;'),
    '<p>© 2026 — €5 🎨</p>'
  );
  // Unknown named entities stay intact; invalid/surrogate numeric code points become replacement char
  assert.equal(decodeHtmlEntities('&unknown; &#x110000; &#xD800;'), '&unknown; \uFFFD \uFFFD');
});

test('round-trips via transformHtmlEntities and enforces maxInputBytes', () => {
  const sample = '5 < 10 & "quoted" \'single\'';
  assert.equal(transformHtmlEntities(transformHtmlEntities(sample, 'Encode'), 'Decode'), sample);
  assert.throws(() => transformHtmlEntities('a'.repeat(MAX_INPUT_BYTES + 1), 'Encode'), /400,000 byte limit/);
});

test('regression: decodes standard HTML5 uppercase named entities without breaking case-sensitive pairs', () => {
  assert.equal(decodeHtmlEntities('&AMP;&LT;&GT;&QUOT;&COPY;&REG;'), '&<>"©®');
  assert.equal(decodeHtmlEntities('&dagger;&Dagger;'), '†‡');
});

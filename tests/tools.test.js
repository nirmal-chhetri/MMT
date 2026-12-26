const test = require('node:test');
const assert = require('node:assert/strict');
const {
  wordStats, changeCase, processLines, formatJson, transformBase64,
  transformUrl, convertUnit, calculateDiscount, convertColor
} = require('../tools.js');

test('counts nonempty runs, Unicode code points and blank lines', () => {
  assert.deepEqual(wordStats('  a\t🍐\n\n'), {
    Words: 2, Characters: 7, Lines: 3, 'Reading time': '1 min'
  });
  assert.equal(wordStats('').Lines, 0);
});

test('title case handles accents and internal apostrophes', () => {
  assert.equal(changeCase("L'ÉTÉ d'ana", 'Title case'), "L'été D'ana");
  assert.equal(changeCase('Straße', 'Uppercase'), 'STRASSE');
});

test('line operations respect a final newline and exact duplicates', () => {
  assert.equal(processLines('x10\nx2\n', 'A to Z'), 'x2\nx10\n');
  assert.equal(processLines('a\n a\na\n', 'Remove duplicates'), 'a\n a\n');
});

test('formatting preserves string escapes, duplicate keys and number precision', () => {
  const json = '{"n":9007199254740993,"n":1.23e-8,"s":"{ \\"a:b\\", [] }","a":[true,null,{}]}';
  const pretty = formatJson(json, 'Indent with 4 spaces');
  assert.match(pretty, /\n    "n": 9007199254740993/);
  assert.equal(formatJson(pretty, 'Minify'), json);
  assert.throws(() => formatJson('[1,]', 'Minify'), /Invalid JSON/);
  assert.throws(() => formatJson('['.repeat(101) + ']'.repeat(101)), /nesting/);
});

test('URL and Base64 transformations preserve UTF-8 content', () => {
  const sample = '\uFEFF + / ? é 東京 🎨';
  for (const transform of [transformBase64, transformUrl]) {
    assert.equal(transform(transform(sample, 'Encode'), 'Decode'), sample);
    assert.throws(() => transform('%xx', 'Decode'));
  }
});

test('conversion distinguishes linear measurements and temperature offsets', () => {
  assert.equal(convertUnit(1.25, 'Weight', 'Kilograms', 'Grams'), 1250);
  assert.equal(convertUnit(1, 'Length', 'Miles', 'Meters'), 1609.344);
  assert.equal(convertUnit(32, 'Temperature', 'Fahrenheit', 'Celsius'), 0);
  assert.equal(convertUnit(0, 'Temperature', 'Celsius', 'Kelvin'), 273.15);
  assert.throws(() => convertUnit(-1, 'Temperature', 'Kelvin', 'Celsius'));
});

test('discounts round savings once and retain the original total', () => {
  assert.deepEqual(calculateDiscount(19.99, 50), { 'Final price': 9.99, 'You save': 10 });
  assert.throws(() => calculateDiscount(20, 105));
  assert.throws(() => calculateDiscount(1.234, 10));
});

test('short hex, grayscale and invalid colors', () => {
  assert.deepEqual(convertColor('#0f0'), {
    HEX: '#00FF00', RGB: 'rgb(0, 255, 0)', HSL: 'hsl(120, 100%, 50%)'
  });
  assert.equal(convertColor('000000').HSL, 'hsl(0, 0%, 0%)');
  assert.throws(() => convertColor('xyz'));
});

test('regression: tools.js enforces byte limits, CRLF normalization, prototype safety, and -0 handling', () => {
  assert.throws(() => wordStats('a'.repeat(400001)), /400,000 bytes/);
  assert.throws(() => convertColor('#' + '0'.repeat(1025)), /1,024 bytes/);
  assert.equal(processLines('Pears\r\nApples\r\nPears', 'Remove duplicates'), 'Pears\r\nApples');
  assert.deepEqual(wordStats('a\r\nb'), { Words: 2, Characters: 3, Lines: 2, 'Reading time': '1 min' });
  assert.throws(() => convertUnit(1, 'toString', 'call', 'apply'), /valid measurement/);
  assert.throws(() => convertUnit(1e308, 'Temperature', 'Celsius', 'Fahrenheit'), /smaller number/);
  assert.equal(Object.is(calculateDiscount(-0, 20)['You save'], 0), true);
});

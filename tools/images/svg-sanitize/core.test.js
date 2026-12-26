const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeSvg, sanitizeSvgDetailed, MAX_INPUT_BYTES } = require('./core.js');

test('preserves safe SVG geometry, gradients, and local fragment hrefs', () => {
  const input = '<svg viewBox="0 0 100 100"><defs><linearGradient id="grad"><stop offset="0%" stop-color="#2557db"/></linearGradient></defs><use href="#grad"/><circle cx="50" cy="50" r="40" fill="url(#grad)"/></svg>';
  const out = sanitizeSvg(input);
  assert.match(out, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 100 100">/);
  assert.match(out, /<use href="#grad"\/>/);
  assert.match(out, /fill="url\(#grad\)"/);
});

test('strips script, foreignObject, style, on* handlers, and non-local hrefs', () => {
  const dirty = '<svg onload="alert(1)" viewBox="0 0 10 10"><script>evil()</script><style>body{}</style><foreignObject><div>hi</div></foreignObject><a href="javascript:alert(1)" xlink:href="https://evil.example/x"><rect width="10" height="10" style="fill:red" onclick="x()"/></a><animate attributeName="href" to="javascript:alert(1)"/><set attributeName="onbegin" to="alert(1)"/></svg>';
  const res = sanitizeSvgDetailed(dirty);
  assert.doesNotMatch(res.svg, /script|foreignObject|style|onload|onclick|javascript:|evil\.example|animate|set/i);
  assert.match(res.svg, /<rect width="10" height="10"\/>/);
  assert.ok(res.removedCount >= 7);
});

test('strips entity-obfuscated external hrefs and external url() references', () => {
  const dirty = '<svg viewBox="0 0 10 10"><use href="&#106;avascript:alert(1)"/><rect fill="url(https://evil.example/a#b)" width="5" height="5"/></svg>';
  const out = sanitizeSvg(dirty);
  assert.doesNotMatch(out, /javascript|evil\.example|href=/i);
});

test('rejects missing svg root, unclosed tags, and oversized input', () => {
  assert.throws(() => sanitizeSvg('<div>not svg</div>'), /No valid <svg>/);
  assert.throws(() => sanitizeSvg('<svg><rect'), /unclosed/);
  assert.throws(() => sanitizeSvg('a'.repeat(MAX_INPUT_BYTES + 1)), /500,000 byte limit/);
});

test('regression: strips unsafe xmlns:xlink values and external url() in animate/set targets', () => {
  const xlink = sanitizeSvg('<svg xmlns:xlink="javascript:alert(1)"><rect width="10" height="10"/></svg>');
  assert.doesNotMatch(xlink, /javascript:/i);

  const setFill = sanitizeSvg('<svg><set attributeName="fill" to="url(https://evil.test/x)"/><rect width="10" height="10"/></svg>');
  assert.doesNotMatch(setFill, /evil\.test/i);

  const animValues = sanitizeSvg('<svg><animate attributeName="fill" values="url(https://evil.test/a);#000"/><rect width="10" height="10"/></svg>');
  assert.doesNotMatch(animValues, /evil\.test/i);
});

test('regression: blocks CSS image-set(), unclosed url(), CSS backslash escapes, and SMIL escaped URLs', () => {
  const imgSet = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10" mask=\'image-set("https://evil.invalid/leak.png" 1x)\'/></svg>');
  assert.doesNotMatch(imgSet, /mask=|image-set|evil\.invalid/i);

  const unclosedUrl = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10" fill=\'url("https://evil.invalid/leak.svg#p"\'/></svg>');
  assert.doesNotMatch(unclosedUrl, /fill=|evil\.invalid/i);

  const cssEsc = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10" filter="\\75rl(https://evil.invalid/f.svg#x)"/></svg>');
  assert.doesNotMatch(cssEsc, /filter=|evil\.invalid/i);

  const animEsc = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"><set attributeName="fill" to="\\75rl(\\68ttps:\\2f\\2fevil.invalid/p#x)"/></rect></svg>');
  assert.doesNotMatch(animEsc, /to=|evil\.invalid/i);
});

test('regression: enforces XML well-formedness, rawtext script stripping, and safe entity decoding', () => {
  const dup = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><rect fill="red" FILL="blue"/></svg>');
  assert.equal(dup, '<svg xmlns="http://www.w3.org/2000/svg"><rect fill="red"/></svg>');

  const trailing = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"></svg><rect width="10"/>');
  assert.equal(trailing, '<svg xmlns="http://www.w3.org/2000/svg"></svg>');

  const scriptSlash = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><script/x>alert(1)</script><rect id="ok"/></svg>');
  assert.doesNotMatch(scriptSlash, /alert/);
  assert.match(scriptSlash, /<rect id="ok"\/>/);

  const scriptLt = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><script>if (a < b) {}</script><rect id="ok"/></svg>');
  assert.match(scriptLt, /<rect id="ok"\/>/);

  const dblEnt = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><text>&#x26;lt;</text></svg>');
  assert.equal(dblEnt, '<svg xmlns="http://www.w3.org/2000/svg"><text>&amp;lt;</text></svg>');

  const surr = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><text>&#xd800;ok</text></svg>');
  assert.equal(surr, '<svg xmlns="http://www.w3.org/2000/svg"><text>ok</text></svg>');
});

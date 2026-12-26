const test = require('node:test');
const assert = require('node:assert/strict');
const {
  inspectRegexPattern,
  runRegex,
  MAX_INPUT_BYTES,
  FILE_MODE_CHAR_LIMIT,
  MAX_MATCHES
} = require('./core.js');

test('finds matches, capture groups, and handles zero-length matches without hanging', () => {
  const res = runRegex('(\\d{4})-(\\d{2})-(\\d{2})', 'g', 'Dates: 2026-01-15 and 2026-12-22.');
  assert.equal(res.count, 2);
  assert.equal(res.matches[0].match, '2026-01-15');
  assert.deepEqual(res.matches[0].groups, ['2026', '01', '15']);

  // Zero-length match must advance lastIndex
  const empty = runRegex('^|$|(?<=)', 'g', 'ab');
  assert.ok(empty.count >= 2);
});

test('caps matches at 250 and marks truncated', () => {
  const text = 'a'.repeat(300);
  const res = runRegex('a', 'g', text);
  assert.equal(res.count, MAX_MATCHES);
  assert.equal(res.truncated, true);
});

test('static ReDoS guard blocks nested quantifiers, quantified alternations, backreferences, and lookarounds', () => {
  assert.throws(() => inspectRegexPattern('(a+)+'), /Nested quantifiers/);
  assert.throws(() => inspectRegexPattern('([a-z]*)*'), /Nested quantifiers/);
  assert.throws(() => inspectRegexPattern('(a|aa)+'), /Nested quantifiers or quantified alternations/);
  assert.throws(() => inspectRegexPattern('(a)\\1'), /Backreferences/);
  assert.throws(() => inspectRegexPattern('(?=abc)a'), /Lookarounds/);

  // Benign patterns pass static guard
  assert.equal(inspectRegexPattern('^[a-z0-9-]+$'), true);
  assert.equal(inspectRegexPattern('(\\d{4})-(\\d{2})-(\\d{2})'), true);

  assert.throws(() => runRegex('(a+)+', 'g', 'aaaa', { strictGuard: true }), /Nested quantifiers/);
});

test('enforces fileMode 10,000 char bound, 100,000 byte bound, and invalid regex errors', () => {
  assert.throws(() => runRegex('[a-z', 'g', 'abc'), /Invalid regular expression/);
  assert.throws(() => runRegex('a', 'z', 'abc'), /Unsupported regex flag/);
  assert.throws(() => runRegex('a', 'g', 'a'.repeat(FILE_MODE_CHAR_LIMIT + 1), { fileMode: true }), /10,000 characters/);
  assert.throws(() => runRegex('a', 'g', 'a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});

test('regression: blocks nested alternation, optional-inside-repeating, polynomial ReDoS, and handles /u emoji zero-width matches', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const vm = require('node:vm');

  assert.throws(() => inspectRegexPattern('((a|a))+b'), /Nested quantifiers or quantified alternations/);
  assert.throws(() => inspectRegexPattern('(a?a?)+b'), /Nested quantifiers or quantified alternations/);
  assert.throws(() => inspectRegexPattern('a+a+a+a+b'), /Adjacent repeating quantifiers/);
  assert.throws(() => inspectRegexPattern('.*.*.*x'), /Adjacent repeating quantifiers|Multiple unbounded wildcard/);
  assert.throws(() => inspectRegexPattern('.*a.*b'), /Multiple unbounded wildcard/);

  // Separated benign patterns remain allowed
  assert.equal(inspectRegexPattern('^\\w+@\\w+\\.\\w+$'), true);
  assert.equal(inspectRegexPattern('(\\w+)\\s*=\\s*(\\w+)'), true);

  // Surrogate pair zero-width match under /u must advance by 2 code units without looping
  const emojiRes = runRegex('a*', 'gu', '\u{1F600}');
  assert.equal(emojiRes.count, 2);
  assert.equal(emojiRes.truncated, false);
  assert.deepEqual(emojiRes.matches.map(m => m.index), [0, 2]);

  // Verify regex.worker.js enforces MAX_PATTERN_BYTES and /u surrogate advancement
  const workerSrc = fs.readFileSync(path.join(__dirname, 'regex.worker.js'), 'utf8');
  const posted = [];
  const sandbox = { TextEncoder, postMessage: msg => posted.push(msg) };
  sandbox.self = sandbox;
  vm.runInNewContext(workerSrc, sandbox);

  sandbox.onmessage({ data: { id: 1, pattern: 'a'.repeat(2049), flags: 'g', text: 'a' } });
  assert.equal(posted[0].ok, false);
  assert.match(posted[0].error, /2,048 byte limit/);

  sandbox.onmessage({ data: { id: 2, pattern: 'a*', flags: 'gu', text: '\u{1F600}' } });
  assert.equal(posted[1].ok, true);
  assert.equal(posted[1].result.count, 2);
  assert.deepEqual(Array.from(posted[1].result.matches, m => m.index), [0, 2]);
});

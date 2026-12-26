import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CAT_DIR = { Text: 'text', 'Data & Web': 'data' };

function writeLf(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, String(content).replace(/\r\n?/g, '\n'), 'utf8');
}

const CSV_LIB = `
  function parseDelim(text, sep = ',') {
    const rows = []; let row = [], cell = '', q = false, start = true;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"' && start) { q = true; start = false; }
      else if (c === sep) { row.push(cell); cell = ''; start = true; }
      else if (c === '\\r' || c === '\\n') { if (c === '\\r' && text[i + 1] === '\\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; start = true; }
      else { cell += c; start = false; }
    }
    if (q) throw new Error('Unterminated quoted field.');
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ''));
  }
  const escCsv = (v, sep = ',') => {
    const s = String(v ?? '');
    return s.includes(sep) || /[\\"\\r\\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
`;

const PROTO_LIB = `
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function assertSafeKey(k) {
    if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
  }
  function checkSafe(v, d = 0) {
    if (d > 32) throw new Error('Nesting exceeds 32 levels.');
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) { for (const x of v) checkSafe(x, d + 1); return; }
    for (const k of Object.keys(v)) { assertSafeKey(k); checkSafe(v[k], d + 1); }
  }
`;

const ESC_HTML_LIB = `
  const escHtml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
`;

const COLOR_LIB = `
  function parseHexRgb(raw) {
    const s = raw.trim();
    const hm = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
    if (hm) {
      let h = hm[1];
      if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
      return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
    }
    const rm = /^rgba?\\(\\s*(\\d{1,3})\\s*[, ]\\s*(\\d{1,3})\\s*[, ]\\s*(\\d{1,3})/i.exec(s);
    if (rm) {
      const rgb = [Number(rm[1]), Number(rm[2]), Number(rm[3])];
      if (rgb.every(n => n >= 0 && n <= 255)) return rgb;
    }
    throw new Error('Enter a valid HEX (#rrggbb) or rgb(r,g,b) color.');
  }
  const toHex = ([r, g, b]) => '#' + [r, g, b].map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('');
`;

function buildCore(spec) {
  const maxB = spec.maxInputBytes;
  const maxBStr = maxB.toLocaleString('en-US');
  const libs = (spec.libs || []).map(k => ({ csv: CSV_LIB, proto: PROTO_LIB, html: ESC_HTML_LIB, color: COLOR_LIB }[k])).join('');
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
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };
${libs}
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
    rank: 801, id: 'word-wrap-indent', name: 'Word wrap with hanging indent', category: 'Text', icon: 'lines',
    description: 'Wrap paragraphs to 72 or 80 columns while preserving leading indentation.',
    tags: 'wrap indent hanging paragraph columns comment format',
    maxInputBytes: 400000, code: true,
    sample: '  - Offline microtools stay responsive and private across desktop and mobile browsers without any network calls.',
    modes: ['Wrap 72 cols (hanging indent)', 'Wrap 80 cols (preserve indent)', 'Wrap 60 cols (hanging indent)'],
    placeholder: 'Paste indented paragraphs or bullet points…',
    body: `
  function wrapLine(line, width, hanging) {
    const m = /^([ \\t]*(?:[-*+]\\s+|\\d+\\.\\s+)?)(.*)$/.exec(line);
    const firstPre = m[1], rest = m[2].trim();
    if (!rest) return line;
    const contPre = hanging ? ' '.repeat(firstPre.length) : /^([ \\t]*)/.exec(line)[1];
    const words = rest.split(/\\s+/);
    const out = [];
    let cur = firstPre + words[0];
    for (let i = 1; i < words.length; i++) {
      if (cur.length + 1 + words[i].length <= width) cur += ' ' + words[i];
      else { out.push(cur); cur = contPre + words[i]; }
    }
    out.push(cur);
    return out.join('\\n');
  }
  function run(input, mode = 'Wrap 72 cols (hanging indent)') {
    assertInput(input);
    const width = Number(mode.match(/\\d+/)?.[0]) || 72;
    const hanging = mode.includes('hanging');
    return assertOutput(input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => wrapLine(l, width, hanging)).join('\\n'));
  }`,
    tests: `
test('wraps lines preserving leading and hanging bullet indentation', () => {
  const out = run('  - alpha beta gamma delta epsilon zeta eta theta iota kappa lambda', 'Wrap 60 cols (hanging indent)');
  const lines = out.split('\\n');
  assert.ok(lines.length >= 2);
  assert.ok(lines[1].startsWith('    '));
});`
  },
  {
    rank: 802, id: 'line-length-stats', name: 'Line length statistics', category: 'Text', icon: 'search',
    description: 'Measure min, max, average, median line lengths and flag lines over 80 chars.',
    tags: 'line length stats width 80 chars histogram code lint',
    maxInputBytes: 400000, code: true,
    sample: 'short\nmedium length line here\nthis line is intentionally quite a bit longer than the previous two lines in the file',
    modes: ['Summary stats', 'Lines exceeding 80 chars', 'Annotated lengths'],
    placeholder: 'Paste text or source code to inspect line lengths…',
    body: `
  function run(input, mode = 'Summary stats') {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n');
    const lens = lines.map(l => Array.from(l).length);
    if (mode === 'Annotated lengths') {
      return assertOutput(lines.map((l, i) => 'L' + String(i + 1).padStart(3) + ' [' + String(lens[i]).padStart(3) + ']: ' + l).join('\\n'));
    }
    if (mode === 'Lines exceeding 80 chars') {
      const over = lines.map((l, i) => [i + 1, lens[i], l]).filter(([, n]) => n > 80);
      return over.length ? over.map(([ln, n, l]) => 'L' + ln + ' (' + n + ' chars): ' + l).join('\\n') : 'All lines are <= 80 characters.';
    }
    const sorted = lens.slice().sort((a, b) => a - b);
    const sum = lens.reduce((a, b) => a + b, 0);
    const med = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
    const over80 = lens.filter(n => n > 80).length;
    return [
      'Total lines:   ' + lines.length,
      'Min / Max:     ' + sorted[0] + ' / ' + sorted[sorted.length - 1] + ' chars',
      'Average:       ' + normZero((sum / lines.length).toFixed(1)) + ' chars',
      'Median:        ' + normZero(med) + ' chars',
      'Over 80 chars: ' + over80
    ].join('\\n');
  }`,
    tests: `
test('computes line length stats and flags lines over 80 chars', () => {
  const out = run('ab\\nabcd\\n' + 'x'.repeat(85));
  assert.match(out, /Min \\/ Max:\\s+2 \\/ 85/);
  assert.match(out, /Over 80 chars: 1/);
  assert.match(run('a\\n' + 'x'.repeat(81), 'Lines exceeding 80 chars'), /L2 \\(81 chars\\)/);
});`
  },
  {
    rank: 803, id: 'longest-shortest-line', name: 'Longest & shortest line finder', category: 'Text', icon: 'search',
    description: 'Find the longest and shortest non-empty lines with exact line numbers and lengths.',
    tags: 'longest shortest line finder extrema length code',
    maxInputBytes: 400000, code: true,
    sample: 'Alpha\nA much longer line of text right here\nHi\nMiddle line',
    modes: ['Longest & shortest report', 'Longest line only', 'Shortest line only'],
    placeholder: 'Paste multi-line text…',
    body: `
  function run(input, mode = 'Longest & shortest report') {
    assertInput(input);
    const entries = input.replace(/\\r\\n?/g, '\\n').split('\\n').map((l, i) => ({ ln: i + 1, text: l, len: Array.from(l).length })).filter(x => x.len > 0);
    if (!entries.length) return 'No non-empty lines found.';
    let longest = entries[0], shortest = entries[0];
    for (const e of entries) {
      if (e.len > longest.len) longest = e;
      if (e.len < shortest.len) shortest = e;
    }
    if (mode === 'Longest line only') return longest.text;
    if (mode === 'Shortest line only') return shortest.text;
    return [
      'Longest  (L' + longest.ln + ', ' + longest.len + ' chars): ' + longest.text,
      'Shortest (L' + shortest.ln + ', ' + shortest.len + ' chars): ' + shortest.text
    ].join('\\n');
  }`,
    tests: `
test('finds longest and shortest non-empty lines accurately', () => {
  assert.equal(run('hi\\nlongest line\\nmid', 'Longest line only'), 'longest line');
  assert.equal(run('hi\\nlongest line\\n\\nmid', 'Shortest line only'), 'hi');
});`
  },
  {
    rank: 804, id: 'remove-empty-lines', name: 'Remove empty lines', category: 'Text', icon: 'lines',
    description: 'Delete blank or whitespace-only lines cleanly from text or code.',
    tags: 'remove empty blank lines strip whitespace clean',
    maxInputBytes: 400000, code: true,
    sample: 'Line 1\n\n   \nLine 2\n\nLine 3',
    modes: ['Remove blank & whitespace-only lines', 'Remove strictly empty lines only'],
    placeholder: 'Paste text with blank lines…',
    body: `
  function run(input, mode = 'Remove blank & whitespace-only lines') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const strict = mode.includes('strictly empty');
    return input.replace(/\\r\\n?/g, '\\n').split('\\n').filter(l => strict ? l.length > 0 : l.trim().length > 0).join(eol);
  }`,
    tests: `
test('removes whitespace-only or strictly empty lines', () => {
  assert.equal(run('a\\n  \\n\\nb'), 'a\\nb');
  assert.equal(run('a\\n  \\n\\nb', 'Remove strictly empty lines only'), 'a\\n  \\nb');
});`
  },
  {
    rank: 805, id: 'trim-trailing-spaces', name: 'Trim trailing & leading spaces', category: 'Text', icon: 'lines',
    description: 'Strip trailing whitespace, leading indentation, or both on every line.',
    tags: 'trim trailing leading whitespace spaces strip clean',
    maxInputBytes: 400000, code: true,
    sample: '  keep indent   \nclean me\t  \n  both sides  ',
    modes: ['Trim trailing whitespace', 'Trim both ends', 'Trim leading whitespace'],
    placeholder: 'Paste text or code with extra spaces…',
    body: `
  function run(input, mode = 'Trim trailing whitespace') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const fn = mode === 'Trim both ends' ? l => l.trim() : mode === 'Trim leading whitespace' ? l => l.replace(/^[ \\t]+/, '') : l => l.replace(/[ \\t]+$/, '');
    return input.replace(/\\r\\n?/g, '\\n').split('\\n').map(fn).join(eol);
  }`,
    tests: `
test('trims trailing, leading, or both sides of lines cleanly', () => {
  assert.equal(run('  a   \\nb\\t '), '  a\\nb');
  assert.equal(run('  a  ', 'Trim both ends'), 'a');
  assert.equal(run('  a  ', 'Trim leading whitespace'), 'a  ');
});`
  },
  {
    rank: 806, id: 'tabs-to-spaces', name: 'Tabs to spaces converter', category: 'Text', icon: 'lines',
    description: 'Expand tab characters into 2, 4, or 8 spaces using tab stops or fixed width.',
    tags: 'tabs spaces expand indent code formatting whitespace',
    maxInputBytes: 400000, code: true,
    sample: 'function ok() {\n\tif (true) {\n\t\treturn 1;\n\t}\n}',
    modes: ['2 spaces per tab', '4 spaces per tab', '8 spaces (column tab stops)'],
    placeholder: 'Paste tab-indented text or code…',
    body: `
  function expandStops(line, w) {
    let out = '', col = 0;
    for (const ch of line) {
      if (ch === '\\t') { const n = w - (col % w); out += ' '.repeat(n); col += n; }
      else { out += ch; col++; }
    }
    return out;
  }
  function run(input, mode = '2 spaces per tab') {
    assertInput(input);
    const w = mode.startsWith('8') ? 8 : mode.startsWith('4') ? 4 : 2;
    if (mode.includes('tab stops')) {
      return assertOutput(input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => expandStops(l, w)).join('\\n'));
    }
    return assertOutput(input.replace(/\\t/g, ' '.repeat(w)));
  }`,
    tests: `
test('expands tabs to fixed spaces or aligned column tab stops', () => {
  assert.equal(run('\\ta\\n\\t\\tb', '2 spaces per tab'), '  a\\n    b');
  assert.equal(run('ab\\tc', '8 spaces (column tab stops)'), 'ab      c');
});`
  },
  {
    rank: 807, id: 'spaces-to-tabs', name: 'Spaces to tabs converter', category: 'Text', icon: 'lines',
    description: 'Convert leading indentation spaces (2 or 4 spaces) into tab characters.',
    tags: 'spaces tabs indent unexpand code formatting',
    maxInputBytes: 400000, code: true,
    sample: 'function ok() {\n  if (true) {\n    return 1;\n  }\n}',
    modes: ['2 spaces -> 1 tab (leading)', '4 spaces -> 1 tab (leading)', 'All 4-space runs -> tabs'],
    placeholder: 'Paste space-indented text or code…',
    body: `
  function run(input, mode = '2 spaces -> 1 tab (leading)') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    if (mode.startsWith('All 4-space')) return input.replace(/    /g, '\\t');
    const w = mode.startsWith('4') ? 4 : 2;
    return input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => {
      const m = /^( +)/.exec(l);
      if (!m) return l;
      const tabs = Math.floor(m[1].length / w), rem = m[1].length % w;
      return '\\t'.repeat(tabs) + ' '.repeat(rem) + l.slice(m[1].length);
    }).join(eol);
  }`,
    tests: `
test('converts leading spaces into tabs preserving remainder spaces', () => {
  assert.equal(run('    a\\n   b', '2 spaces -> 1 tab (leading)'), '\\t\\ta\\n\\t b');
  assert.equal(run('    a', '4 spaces -> 1 tab (leading)'), '\\ta');
});`
  },
  {
    rank: 808, id: 'crlf-to-lf', name: 'CRLF to LF line endings', category: 'Text', icon: 'lines',
    description: 'Normalize Windows CRLF (\\r\\n) and legacy CR (\\r) line endings to Unix LF (\\n).',
    tags: 'crlf lf line endings unix windows normalize git',
    maxInputBytes: 400000, code: true,
    sample: 'line one\r\nline two\r\nline three',
    modes: ['Convert to LF (\\n)', 'Inspect line ending counts'],
    placeholder: 'Paste text to normalize line endings to LF…',
    body: `
  function run(input, mode = 'Convert to LF (\\n)') {
    assertInput(input);
    if (mode.startsWith('Inspect')) {
      const crlf = (input.match(/\\r\\n/g) || []).length;
      const lf = (input.replace(/\\r\\n/g, '').match(/\\n/g) || []).length;
      const cr = (input.replace(/\\r\\n/g, '').match(/\\r/g) || []).length;
      return 'CRLF (\\\\r\\\\n): ' + crlf + '\\nLF (\\\\n):     ' + lf + '\\nCR (\\\\r):     ' + cr;
    }
    return input.replace(/\\r\\n?/g, '\\n');
  }`,
    tests: `
test('normalizes CRLF and CR to LF and counts ending types', () => {
  assert.equal(run('a\\r\\nb\\rc'), 'a\\nb\\nc');
  assert.match(run('a\\r\\nb\\nc', 'Inspect line ending counts'), /CRLF.*1[\\s\\S]*LF.*1/);
});`
  },
  {
    rank: 809, id: 'lf-to-crlf', name: 'LF to CRLF line endings', category: 'Text', icon: 'lines',
    description: 'Convert Unix LF (\\n) line endings to Windows CRLF (\\r\\n) cleanly without doubling.',
    tags: 'lf crlf windows line endings convert rfc normalize',
    maxInputBytes: 400000, code: true,
    sample: 'line one\nline two\nline three',
    modes: ['Convert to CRLF (\\r\\n)', 'Show escaped (\\r\\n visible)'],
    placeholder: 'Paste LF text to convert to CRLF…',
    body: `
  function run(input, mode = 'Convert to CRLF (\\r\\n)') {
    assertInput(input);
    const out = input.replace(/\\r\\n?/g, '\\n').replace(/\\n/g, '\\r\\n');
    return mode.includes('escaped') ? out.replace(/\\r\\n/g, '\\\\r\\\\n\\n') : out;
  }`,
    tests: `
test('converts LF to CRLF without doubling existing CRLFs', () => {
  assert.equal(run('a\\nb\\r\\nc'), 'a\\r\\nb\\r\\nc');
  assert.ok(run('a\\nb', 'Show escaped (\\r\\n visible)').includes('\\\\r\\\\n'));
});`
  },
  {
    rank: 810, id: 'escape-csv-field', name: 'Escape CSV field', category: 'Text', icon: 'type',
    description: 'Safely quote and escape strings for RFC 4180 CSV cells (quotes, commas, newlines).',
    tags: 'escape csv field quote rfc4180 cell sanitize',
    maxInputBytes: 400000, code: true,
    sample: 'He said, "Hello, world!"\nSecond line',
    modes: ['Escape entire input as 1 CSV cell', 'Escape each line as a CSV cell', 'Always wrap in quotes'],
    placeholder: 'Paste raw text to escape as a CSV field…',
    body: `
  const esc = (s, force) => (force || /[",\\r\\n]/.test(s)) ? '"' + s.replace(/"/g, '""') + '"' : s;
  function run(input, mode = 'Escape entire input as 1 CSV cell') {
    assertInput(input);
    if (mode === 'Escape each line as a CSV cell') {
      return input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => esc(l, false)).join('\\n');
    }
    return esc(input, mode === 'Always wrap in quotes');
  }`,
    tests: `
test('escapes quotes, commas, and newlines per RFC 4180', () => {
  assert.equal(run('a "b", c'), '"a ""b"", c"');
  assert.equal(run('plain', 'Always wrap in quotes'), '"plain"');
  assert.equal(run('a,b\\nc', 'Escape each line as a CSV cell'), '"a,b"\\nc');
});`
  },
  {
    rank: 811, id: 'unescape-csv-field', name: 'Unescape CSV field', category: 'Text', icon: 'type',
    description: 'Decode RFC 4180 quoted CSV fields back into raw unescaped text.',
    tags: 'unescape csv field decode quotes rfc4180 cell',
    maxInputBytes: 400000, code: true,
    sample: '"He said, ""Hello, world!""\nSecond line"',
    modes: ['Unescape single CSV cell', 'Unescape each line'],
    placeholder: 'Paste an escaped CSV cell ("...")…',
    body: `
  function unesc(s) {
    const t = s.trim();
    if (t.startsWith('"') && t.endsWith('"') && t.length >= 2) {
      return t.slice(1, -1).replace(/""/g, '"');
    }
    return s;
  }
  function run(input, mode = 'Unescape single CSV cell') {
    assertInput(input);
    if (mode === 'Unescape each line') {
      return input.replace(/\\r\\n?/g, '\\n').split('\\n').map(unesc).join('\\n');
    }
    return unesc(input);
  }`,
    tests: `
test('unescapes RFC 4180 doubled quotes cleanly', () => {
  assert.equal(run('"a ""b"", c"'), 'a "b", c');
  assert.equal(run('"x"\\n"y""z"', 'Unescape each line'), 'x\\ny"z');
});`
  },
  {
    rank: 812, id: 'quote-lines-single', name: 'Single-quote lines', category: 'Text', icon: 'lines',
    description: 'Wrap every line in single quotes with optional comma suffix for SQL or code.',
    tags: 'quote lines single quotes sql array list wrap',
    maxInputBytes: 400000, code: true,
    sample: "alpha\nbeta\no'reilly",
    modes: ["'line' (escape inner ')", "'line', (comma-separated)", "'line' (SQL '' escape)"],
    placeholder: 'Paste one item per line…',
    body: `
  function run(input, mode = "'line' (escape inner ')") {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n').filter(l => l.trim().length > 0);
    const sql = mode.includes('SQL');
    const comma = mode.includes('comma');
    const wrapped = lines.map(l => "'" + (sql ? l.replace(/'/g, "''") : l.replace(/\\\\/g, '\\\\\\\\').replace(/'/g, "\\\\'")) + "'");
    return assertOutput(comma ? wrapped.join(',\\n') : wrapped.join('\\n'));
  }`,
    tests: `
test('wraps lines in single quotes with JS or SQL escaping', () => {
  assert.equal(run("a\\nb'c", "'line' (SQL '' escape)"), "'a'\\n'b''c'");
  assert.equal(run('x\\ny', "'line', (comma-separated)"), "'x',\\n'y'");
});`
  },
  {
    rank: 813, id: 'quote-lines-double', name: 'Double-quote lines', category: 'Text', icon: 'lines',
    description: 'Wrap every line in JSON-escaped double quotes, comma lists, or JSON arrays.',
    tags: 'quote lines double quotes json array string list',
    maxInputBytes: 400000, code: true,
    sample: 'alpha\nbeta "2"\ngamma',
    modes: ['"line" (JSON escaped)', '"line", (comma list)', 'JSON string array'],
    placeholder: 'Paste one item per line…',
    body: `
  function run(input, mode = '"line" (JSON escaped)') {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n').filter(l => l.length > 0);
    if (mode === 'JSON string array') return assertOutput(JSON.stringify(lines, null, 2));
    const q = lines.map(l => JSON.stringify(l));
    return assertOutput(mode.includes('comma') ? q.join(',\\n') : q.join('\\n'));
  }`,
    tests: `
test('wraps lines in JSON-escaped double quotes and JSON arrays', () => {
  assert.equal(run('a\\n"b"'), '"a"\\n"\\\\"b\\\\""');
  assert.deepEqual(JSON.parse(run('a\\nb', 'JSON string array')), ['a', 'b']);
});`
  },
  {
    rank: 814, id: 'bracket-wrap-lines', name: 'Wrap lines in brackets', category: 'Text', icon: 'lines',
    description: 'Surround each line with (...), [...], {...}, or <...> brackets cleanly.',
    tags: 'bracket wrap lines parentheses braces angle surround',
    maxInputBytes: 400000, code: true,
    sample: 'alpha\nbeta\ngamma',
    modes: ['Square [line]', 'Parentheses (line)', 'Curly {line}', 'Angle <line>', 'Backticks `line`'],
    placeholder: 'Paste one item per line…',
    body: `
  const PAIRS = { 'Square [line]': ['[',']'], 'Parentheses (line)': ['(',')'], 'Curly {line}': ['{','}'], 'Angle <line>': ['<','>'], 'Backticks \`line\`': ['\`','\`'] };
  function run(input, mode = 'Square [line]') {
    assertInput(input);
    const [o, c] = PAIRS[mode] || ['[', ']'];
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    return assertOutput(input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trim() ? o + l.trim() + c : '').join(eol));
  }`,
    tests: `
test('wraps lines cleanly with square, paren, curly, angle, and backtick pairs', () => {
  assert.equal(run('a\\nb', 'Square [line]'), '[a]\\n[b]');
  assert.equal(run('a', 'Parentheses (line)'), '(a)');
  assert.equal(run('a', 'Curly {line}'), '{a}');
});`
  },
  {
    rank: 815, id: 'markdown-bullet-list', name: 'Markdown bullet list', category: 'Text', icon: 'lines',
    description: 'Turn plain lines into clean Markdown unordered lists (-, *, or +).',
    tags: 'markdown bullet list unordered format dash asterisk',
    maxInputBytes: 400000, code: true,
    sample: 'Audit CSP\nVerify offline mode\nTest mobile viewport',
    modes: ['Dash (- )', 'Asterisk (* )', 'Plus (+ )'],
    placeholder: 'Paste one item per line…',
    body: `
  function run(input, mode = 'Dash (- )') {
    assertInput(input);
    const m = mode.startsWith('Asterisk') ? '* ' : mode.startsWith('Plus') ? '+ ' : '- ';
    return input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trim().replace(/^(?:[-*+]|\\d+\\.)\\s+/, '')).filter(Boolean).map(l => m + l).join('\\n');
  }`,
    tests: `
test('formats lines into Markdown unordered lists replacing existing markers', () => {
  assert.equal(run('1. one\\ntwo'), '- one\\n- two');
  assert.equal(run('a\\nb', 'Asterisk (* )'), '* a\\n* b');
});`
  },
  {
    rank: 816, id: 'markdown-numbered-list', name: 'Markdown numbered list', category: 'Text', icon: 'lines',
    description: 'Convert lines into sequential 1. 2. 3. Markdown ordered lists cleanly.',
    tags: 'markdown numbered ordered list sequence steps format',
    maxInputBytes: 400000, code: true,
    sample: 'Clone repository\nRun build script\nVerify tests pass',
    modes: ['Sequential (1. 2. 3.)', 'Lazy Markdown (1. 1. 1.)', 'Zero-padded (01. 02.)'],
    placeholder: 'Paste one step per line…',
    body: `
  function run(input, mode = 'Sequential (1. 2. 3.)') {
    assertInput(input);
    const items = input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trim().replace(/^(?:[-*+]|\\d+[.)])\\s+/, '')).filter(Boolean);
    const pad = String(items.length).length;
    return items.map((l, i) => {
      const n = mode.startsWith('Lazy') ? '1' : mode.startsWith('Zero') ? String(i + 1).padStart(Math.max(2, pad), '0') : String(i + 1);
      return n + '. ' + l;
    }).join('\\n');
  }`,
    tests: `
test('creates sequential, lazy, and zero-padded Markdown ordered lists', () => {
  assert.equal(run('- first\\n- second'), '1. first\\n2. second');
  assert.equal(run('a\\nb', 'Zero-padded (01. 02.)'), '01. a\\n02. b');
});`
  },
  {
    rank: 817, id: 'markdown-checkbox-list', name: 'Markdown task checklist', category: 'Text', icon: 'lines',
    description: 'Format lines into GitHub-Flavored Markdown task lists (- [ ] or - [x]).',
    tags: 'markdown checkbox checklist todo task list github',
    maxInputBytes: 400000, code: true,
    sample: 'Write unit tests\nCheck byte budget\nShip release',
    modes: ['Unchecked (- [ ] )', 'Checked (- [x] )', 'Toggle existing checkboxes'],
    placeholder: 'Paste one task per line…',
    body: `
  function run(input, mode = 'Unchecked (- [ ] )') {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n').filter(l => l.trim());
    if (mode.startsWith('Toggle')) {
      return lines.map(l => {
        if (/^\\s*[-*+]\\s+\\[[xX]\\]\\s+/.test(l)) return l.replace(/\\[[xX]\\]/, '[ ]');
        if (/^\\s*[-*+]\\s+\\[ \\]\\s+/.test(l)) return l.replace(/\\[ \\]/, '[x]');
        return '- [ ] ' + l.trim();
      }).join('\\n');
    }
    const pre = mode.startsWith('Checked') ? '- [x] ' : '- [ ] ';
    return lines.map(l => pre + l.trim().replace(/^(?:[-*+]\\s+(?:\\[[ xX]\\]\\s+)?|\\d+\\.\\s+)/, '')).join('\\n');
  }`,
    tests: `
test('builds and toggles GitHub Markdown task checklists', () => {
  assert.equal(run('a\\nb'), '- [ ] a\\n- [ ] b');
  assert.equal(run('- [ ] a\\n- [x] b', 'Toggle existing checkboxes'), '- [x] a\\n- [ ] b');
});`
  },
  {
    rank: 818, id: 'html-ul-list-gen', name: 'HTML <ul> list generator', category: 'Text', icon: 'lines',
    libs: ['html'],
    description: 'Convert plain text lines into safely HTML-escaped <ul><li> markup.',
    tags: 'html ul li unordered list markup generator escape',
    maxInputBytes: 400000, code: true,
    sample: 'Fast & offline\nZero <script> injection\nMobile ready',
    modes: ['Pretty <ul> list', 'Compact single-line <ul>'],
    placeholder: 'Paste one list item per line…',
    body: `
  function run(input, mode = 'Pretty <ul> list') {
    assertInput(input);
    const items = input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trim()).filter(Boolean);
    if (!items.length) return '<ul></ul>';
    if (mode.startsWith('Compact')) return '<ul>' + items.map(i => '<li>' + escHtml(i) + '</li>').join('') + '</ul>';
    return '<ul>\\n' + items.map(i => '  <li>' + escHtml(i) + '</li>').join('\\n') + '\\n</ul>';
  }`,
    tests: `
test('generates HTML-escaped unordered lists blocking raw tags', () => {
  const out = run('A & B\\n<b>tag</b>');
  assert.equal(out, '<ul>\\n  <li>A &amp; B</li>\\n  <li>&lt;b&gt;tag&lt;/b&gt;</li>\\n</ul>');
});`
  },
  {
    rank: 819, id: 'html-ol-list-gen', name: 'HTML <ol> list generator', category: 'Text', icon: 'lines',
    libs: ['html'],
    description: 'Convert plain text lines into safely HTML-escaped <ol><li> ordered lists.',
    tags: 'html ol li ordered list markup generator escape',
    maxInputBytes: 400000, code: true,
    sample: 'Install Node\nRun build\nVerify browser',
    modes: ['Pretty <ol> list', 'Compact single-line <ol>', 'Reversed <ol reversed>'],
    placeholder: 'Paste one step per line…',
    body: `
  function run(input, mode = 'Pretty <ol> list') {
    assertInput(input);
    const items = input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trim().replace(/^\\d+[.)]\\s+/, '')).filter(Boolean);
    const open = mode.startsWith('Reversed') ? '<ol reversed>' : '<ol>';
    if (!items.length) return open + '</ol>';
    if (mode.startsWith('Compact')) return open + items.map(i => '<li>' + escHtml(i) + '</li>').join('') + '</ol>';
    return open + '\\n' + items.map(i => '  <li>' + escHtml(i) + '</li>').join('\\n') + '\\n</ol>';
  }`,
    tests: `
test('generates escaped HTML ordered lists and reversed lists', () => {
  assert.equal(run('1. A\\n2. <B>'), '<ol>\\n  <li>A</li>\\n  <li>&lt;B&gt;</li>\\n</ol>');
  assert.ok(run('a', 'Reversed <ol reversed>').startsWith('<ol reversed>'));
});`
  },
  {
    rank: 820, id: 'sql-values-list', name: 'SQL VALUES tuple list', category: 'Text', icon: 'lines',
    description: 'Format delimited lines into SQL VALUES (...), (...) tuples with safe escaping.',
    tags: 'sql values tuple insert rows database escape list',
    maxInputBytes: 400000, code: true,
    sample: "1, Ada, active\n2, O'Brien, pending\n3, Lin, null",
    modes: ['VALUES tuples (auto types)', 'VALUES tuples (all strings)', 'Single-column tuples'],
    placeholder: 'Paste comma-separated rows (or 1 value per line)…',
    body: `
  function lit(v, allStr) {
    const t = v.trim();
    if (!allStr) {
      if (t === '' || /^null$/i.test(t)) return 'NULL';
      if (/^(?:true|false)$/i.test(t)) return t.toUpperCase();
      if (/^-?(?:0|[1-9]\\d*)(?:\\.\\d+)?$/.test(t)) return t;
    }
    return "'" + t.replace(/'/g, "''") + "'";
  }
  function run(input, mode = 'VALUES tuples (auto types)') {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return '';
    const allStr = mode.includes('all strings');
    const single = mode.startsWith('Single-column');
    const rows = lines.map(l => {
      const cells = single ? [l] : l.split(',');
      return '  (' + cells.map(c => lit(c, allStr)).join(', ') + ')';
    });
    return assertOutput('VALUES\\n' + rows.join(',\\n') + ';');
  }`,
    tests: `
test('builds SQL VALUES tuples escaping single quotes and casting literals', () => {
  const sql = run("1, O'Brien, null\\n2, Ada, true");
  assert.equal(sql, "VALUES\\n  (1, 'O''Brien', NULL),\\n  (2, 'Ada', TRUE);");
});`
  },
  {
    rank: 821, id: 'reverse-words-only', name: 'Reverse word order', category: 'Text', icon: 'type',
    description: 'Reverse the order of words in each line or across the full text.',
    tags: 'reverse words order sentence flip backwards text',
    maxInputBytes: 400000, code: false,
    sample: 'Offline microtools run fast\nOne two three four',
    modes: ['Reverse words per line', 'Reverse all words across text'],
    placeholder: 'Type or paste lines to reverse word order…',
    body: `
  function run(input, mode = 'Reverse words per line') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const norm = input.replace(/\\r\\n?/g, '\\n');
    if (mode.includes('all words')) return norm.trim().split(/\\s+/).filter(Boolean).reverse().join(' ');
    return norm.split('\\n').map(l => l.trim().split(/\\s+/).filter(Boolean).reverse().join(' ')).join(eol);
  }`,
    tests: `
test('reverses word order per line and globally', () => {
  assert.equal(run('one two three\\nfour five'), 'three two one\\nfive four');
  assert.equal(run('a b\\nc d', 'Reverse all words across text'), 'd c b a');
});`
  },
  {
    rank: 822, id: 'reverse-each-word', name: 'Reverse letters in each word', category: 'Text', icon: 'type',
    description: 'Reverse characters inside every word while preserving word order and spacing.',
    tags: 'reverse each word characters mirror letters unicode',
    maxInputBytes: 400000, code: false,
    sample: 'Hello world! Café 🚀test',
    modes: ['Reverse each word (keep punctuation)', 'Reverse space-delimited tokens'],
    placeholder: 'Type text to reverse each word in place…',
    body: `
  const rev = s => Array.from(s).reverse().join('');
  function run(input, mode = 'Reverse each word (keep punctuation)') {
    assertInput(input);
    if (mode.includes('space-delimited')) return input.replace(/\\S+/g, rev);
    return input.replace(/[\\p{L}\\p{N}]+/gu, rev);
  }`,
    tests: `
test('reverses characters inside each word preserving punctuation and Unicode', () => {
  assert.equal(run('Hello, world!'), 'olleH, dlrow!');
  assert.equal(run('ab! cd', 'Reverse space-delimited tokens'), '!ba dc');
});`
  },
  {
    rank: 823, id: 'sort-lines-length', name: 'Sort lines by length', category: 'Text', icon: 'lines',
    description: 'Order lines from shortest to longest or longest to shortest by code-point length.',
    tags: 'sort lines length shortest longest order list',
    maxInputBytes: 400000, code: true,
    sample: 'banana\nfig\nwatermelon\napple\nkiwi',
    modes: ['Shortest first', 'Longest first'],
    placeholder: 'Paste lines to sort by character length…',
    body: `
  function run(input, mode = 'Shortest first') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const desc = mode.startsWith('Longest');
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n');
    return lines.sort((a, b) => {
      const d = Array.from(a).length - Array.from(b).length;
      return (desc ? -d : d) || a.localeCompare(b);
    }).join(eol);
  }`,
    tests: `
test('sorts lines by code-point length ascending and descending', () => {
  assert.equal(run('pear\\na\\nfig', 'Shortest first'), 'a\\nfig\\npear');
  assert.equal(run('pear\\na\\nfig', 'Longest first'), 'pear\\nfig\\na');
});`
  },
  {
    rank: 824, id: 'sort-lines-numeric', name: 'Sort lines numerically', category: 'Text', icon: 'lines',
    description: 'Sort lines by leading or embedded numbers ascending or descending.',
    tags: 'sort lines numeric numbers ascending descending version',
    maxInputBytes: 400000, code: true,
    sample: 'item 100\nitem 2\nitem 15\nitem -4\nitem 3.5',
    modes: ['Ascending (smallest first)', 'Descending (largest first)'],
    placeholder: 'Paste lines containing numbers…',
    body: `
  const numOf = s => { const m = /-?(?:\\d+\\.\\d+|\\d+)/.exec(s); return m ? Number(m[0]) : Infinity; };
  function run(input, mode = 'Ascending (smallest first)') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const desc = mode.startsWith('Descending');
    return input.replace(/\\r\\n?/g, '\\n').split('\\n').sort((a, b) => {
      const na = numOf(a), nb = numOf(b);
      if (na !== nb) return desc ? nb - na : na - nb;
      return a.localeCompare(b);
    }).join(eol);
  }`,
    tests: `
test('sorts lines by signed decimal numbers ascending and descending', () => {
  assert.equal(run('10\\n-2\\n3.5\\n2', 'Ascending (smallest first)'), '-2\\n2\\n3.5\\n10');
  assert.equal(run('10\\n2\\n30', 'Descending (largest first)'), '30\\n10\\n2');
});`
  },
  {
    rank: 825, id: 'sort-lines-unique', name: 'Sort & deduplicate lines', category: 'Text', icon: 'lines',
    description: 'Sort lines A–Z or Z–A while removing duplicate and blank entries in one step.',
    tags: 'sort unique deduplicate lines clean alphabetical',
    maxInputBytes: 400000, code: true,
    sample: 'delta\nAlpha\nbeta\nalpha\n\ngamma\nbeta',
    modes: ['Sort A–Z + dedupe (case-insensitive)', 'Sort A–Z + dedupe (case-sensitive)', 'Sort Z–A + dedupe (case-insensitive)'],
    placeholder: 'Paste lines to sort and deduplicate…',
    body: `
  const cmp = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare;
  function run(input, mode = 'Sort A–Z + dedupe (case-insensitive)') {
    assertInput(input);
    const cs = mode.includes('case-sensitive');
    const desc = mode.startsWith('Sort Z');
    const seen = new Set(), out = [];
    for (const l of input.replace(/\\r\\n?/g, '\\n').split('\\n').map(s => s.trim()).filter(Boolean)) {
      const k = cs ? l : l.toLowerCase();
      if (!seen.has(k)) { seen.add(k); out.push(l); }
    }
    out.sort((a, b) => desc ? cmp(b, a) : cmp(a, b));
    return out.join('\\n');
  }`,
    tests: `
test('sorts and deduplicates lines cleanly', () => {
  assert.equal(run('b\\nA\\na\\nc'), 'A\\nb\\nc');
  assert.equal(run('b\\nA\\na', 'Sort A–Z + dedupe (case-sensitive)'), 'A\\na\\nb');
});`
  },
  {
    rank: 826, id: 'keep-duplicate-lines', name: 'Keep only duplicate lines', category: 'Text', icon: 'search',
    description: 'Extract lines that appear more than once (opposite of deduplicate).',
    tags: 'duplicate lines find repeated keep only filter',
    maxInputBytes: 400000, code: true,
    sample: 'apple\nbanana\napple\ncherry\nbanana\ndate',
    modes: ['Unique repeated lines', 'All duplicate occurrences', 'Only unique (non-repeated) lines'],
    placeholder: 'Paste a list to find repeated entries…',
    body: `
  function run(input, mode = 'Unique repeated lines') {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trim()).filter(Boolean);
    const counts = new Map();
    for (const l of lines) counts.set(l, (counts.get(l) || 0) + 1);
    if (mode.startsWith('Only unique')) {
      const u = lines.filter(l => counts.get(l) === 1);
      return u.length ? u.join('\\n') : 'No unique lines.';
    }
    if (mode.startsWith('All duplicate')) {
      const d = lines.filter(l => counts.get(l) > 1);
      return d.length ? d.join('\\n') : 'No duplicate lines found.';
    }
    const res = [...counts.entries()].filter(([, c]) => c > 1).map(([l]) => l);
    return res.length ? res.join('\\n') : 'No duplicate lines found.';
  }`,
    tests: `
test('isolates repeated lines or strictly unique lines', () => {
  assert.equal(run('a\\nb\\na\\nc\\nb'), 'a\\nb');
  assert.equal(run('a\\nb\\na\\nc', 'Only unique (non-repeated) lines'), 'b\\nc');
});`
  },
  {
    rank: 827, id: 'count-duplicates', name: 'Count duplicate lines (uniq -c)', category: 'Text', icon: 'search',
    description: 'Count occurrences of every line like Unix sort | uniq -c sorted by count.',
    tags: 'count duplicates uniq frequency lines log histogram',
    maxInputBytes: 400000, code: true,
    sample: '200 OK\n404 Not Found\n200 OK\n500 Error\n200 OK\n404 Not Found',
    modes: ['Most frequent first (uniq -c)', 'Duplicates only (count > 1)', 'CSV (count,line)'],
    placeholder: 'Paste log lines or list items to count occurrences…',
    body: `
  function run(input, mode = 'Most frequent first (uniq -c)') {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trim()).filter(Boolean);
    const map = new Map();
    for (const l of lines) map.set(l, (map.get(l) || 0) + 1);
    let rows = [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    if (mode.startsWith('Duplicates only')) rows = rows.filter(([, c]) => c > 1);
    if (!rows.length) return 'No matching lines.';
    if (mode.startsWith('CSV')) {
      const esc = s => /[",\\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      return ['count,line', ...rows.map(([l, c]) => c + ',' + esc(l))].join('\\n');
    }
    return rows.map(([l, c]) => String(c).padStart(5) + '  ' + l).join('\\n');
  }`,
    tests: `
test('counts line frequencies like uniq -c cleanly', () => {
  assert.equal(run('a\\nb\\na', 'CSV (count,line)'), 'count,line\\n2,a\\n1,b');
  assert.match(run('a\\nb\\na', 'Duplicates only (count > 1)'), /2  a/);
});`
  },
  {
    rank: 828, id: 'sample-random-lines', name: 'Random line sampler', category: 'Text', icon: 'lines',
    description: 'Pick N unbiased random lines locally using Web Crypto CSPRNG (zero Math.random).',
    tags: 'sample random lines pick subset csprng lottery',
    maxInputBytes: 400000, code: true,
    sample: '3\n---\nAlpha\nBravo\nCharlie\nDelta\nEcho\nFoxtrot',
    modes: ['Sample N unique lines (CSPRNG)', 'Pick 1 random line', 'Sample 5 unique lines'],
    placeholder: 'Optional line 1: count N + "---", then one item per line…',
    body: `
  function randInt(max) {
    if (max <= 1) return 0;
    const g = typeof globalThis !== 'undefined' && globalThis.crypto;
    if (!g || typeof g.getRandomValues !== 'function') throw new Error('Web Crypto CSPRNG is required.');
    const limit = Math.floor(0x100000000 / max) * max;
    const buf = new Uint32Array(1);
    while (true) {
      g.getRandomValues(buf);
      if (buf[0] < limit) return buf[0] % max;
    }
  }
  function run(input, mode = 'Sample N unique lines (CSPRNG)') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n').trim();
    const sep = norm.indexOf('\\n---\\n');
    let k = mode.includes('1 random') ? 1 : mode.includes('5 unique') ? 5 : 3;
    let body = norm;
    if (sep !== -1 && mode.includes('N unique')) {
      k = Number(norm.slice(0, sep).trim());
      body = norm.slice(sep + 5);
    }
    if (!Number.isInteger(k) || k < 1) throw new Error('Sample size N must be a positive whole number.');
    const lines = body.split('\\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return '';
    const arr = lines.slice();
    const n = Math.min(k, arr.length);
    for (let i = 0; i < n; i++) {
      const j = i + randInt(arr.length - i);
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr.slice(0, n).join('\\n');
  }`,
    tests: `
test('samples N distinct lines using unbiased Web Crypto CSPRNG', () => {
  const out = run('2\\n---\\na\\nb\\nc\\nd').split('\\n');
  assert.equal(out.length, 2);
  assert.equal(new Set(out).size, 2);
  assert.ok(out.every(x => ['a','b','c','d'].includes(x)));
});`
  },
  {
    rank: 829, id: 'head-tail-lines', name: 'Head & tail line slicer', category: 'Text', icon: 'lines',
    description: 'Extract the first N lines (head), last N lines (tail), or middle slice.',
    tags: 'head tail slice lines first last unix preview',
    maxInputBytes: 400000, code: true,
    sample: '2\n---\nLine 1\nLine 2\nLine 3\nLine 4\nLine 5',
    modes: ['First N lines (head)', 'Last N lines (tail)', 'First 10 lines', 'Last 10 lines'],
    placeholder: 'Line 1: N, Line 2: ---, Lines below: text…',
    body: `
  function run(input, mode = 'First N lines (head)') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n');
    const sep = norm.indexOf('\\n---\\n');
    let n = 10, body = norm;
    if (sep !== -1 && mode.includes('N lines')) {
      n = Number(norm.slice(0, sep).trim());
      body = norm.slice(sep + 5);
    }
    if (!Number.isInteger(n) || n < 1) throw new Error('N must be a positive whole number.');
    const lines = body.split('\\n');
    return (mode.startsWith('Last') ? lines.slice(-n) : lines.slice(0, n)).join('\\n');
  }`,
    tests: `
test('slices first N (head) and last N (tail) lines accurately', () => {
  assert.equal(run('2\\n---\\na\\nb\\nc\\nd', 'First N lines (head)'), 'a\\nb');
  assert.equal(run('2\\n---\\na\\nb\\nc\\nd', 'Last N lines (tail)'), 'c\\nd');
});`
  },
  {
    rank: 830, id: 'grep-regex-lines', name: 'Regex line filter (egrep)', category: 'Text', icon: 'search',
    description: 'Filter or exclude lines matching a safe regular expression with line numbers.',
    tags: 'grep egrep regex filter lines match exclude log',
    maxInputBytes: 250000, code: true,
    sample: '^(?:WARN|ERROR)\\b\n---\nINFO boot\nWARN cache miss\nERROR timeout\nINFO ready',
    modes: ['Keep matching lines', 'Exclude matching lines (-v)', 'Matching lines with line numbers (-n)'],
    placeholder: 'Line 1: regex pattern, Line 2: ---, Lines below: text…',
    body: `
  function run(input, mode = 'Keep matching lines') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n');
    const sep = norm.indexOf('\\n---\\n');
    if (sep === -1) throw new Error('Put regex pattern on line 1, then "---", then text below.');
    const pat = norm.slice(0, sep).trim();
    if (!pat) throw new Error('Enter a non-empty regex pattern on line 1.');
    if (pat.length > 200) throw new Error('Pattern exceeds 200 characters.');
    if (/\\([^)]*[+*][^)]*\\)[+*]/.test(pat)) throw new Error('Nested quantifiers are blocked to prevent slow backtracking.');
    let re;
    try { re = new RegExp(pat, 'i'); } catch (e) { throw new Error('Invalid regex: ' + e.message); }
    const lines = norm.slice(sep + 5).split('\\n');
    const inv = mode.includes('-v');
    const num = mode.includes('-n');
    const out = [];
    lines.forEach((l, i) => {
      const hit = re.test(l);
      if (inv ? !hit : hit) out.push(num ? (i + 1) + ':' + l : l);
    });
    return out.length ? out.join('\\n') : 'No matching lines.';
  }`,
    tests: `
test('filters lines with regex and blocks nested-quantifier ReDoS patterns', () => {
  assert.equal(run('^err\\n---\\nINFO ok\\nERROR 1', 'Keep matching lines'), 'ERROR 1');
  assert.equal(run('^err\\n---\\nINFO ok\\nERROR 1', 'Exclude matching lines (-v)'), 'INFO ok');
  assert.equal(run('^err\\n---\\nINFO ok\\nERROR 1', 'Matching lines with line numbers (-n)'), '2:ERROR 1');
  assert.throws(() => run('(a+)+\\n---\\naaa'), /Nested quantifiers/);
});`
  },
  {
    rank: 831, id: 'replace-newlines', name: 'Replace newlines', category: 'Text', icon: 'lines',
    description: 'Replace line breaks with spaces, literal \\n escapes, HTML <br>, or commas.',
    tags: 'replace newlines single line escape br comma flatten',
    maxInputBytes: 400000, code: true,
    sample: 'Line one\nLine two\nLine three',
    modes: ['Single space', 'Literal \\n escape', 'HTML <br>', 'Comma + space (, )', 'Remove completely'],
    placeholder: 'Paste multi-line text to flatten…',
    body: `
  function run(input, mode = 'Single space') {
    assertInput(input);
    const rep = mode === 'Literal \\\\n escape' ? '\\\\n' : mode === 'HTML <br>' ? '<br>' : mode.startsWith('Comma') ? ', ' : mode.startsWith('Remove') ? '' : ' ';
    return assertOutput(input.replace(/\\r\\n?/g, '\\n').split('\\n').join(rep));
  }`,
    tests: `
test('replaces newlines with spaces, literal escapes, br tags, or commas', () => {
  assert.equal(run('a\\nb\\nc', 'Single space'), 'a b c');
  assert.equal(run('a\\nb', 'Literal \\\\n escape'), 'a\\\\nb');
  assert.equal(run('a\\nb', 'HTML <br>'), 'a<br>b');
});`
  },
  {
    rank: 832, id: 'collapse-blank-lines', name: 'Collapse multiple blank lines', category: 'Text', icon: 'lines',
    description: 'Reduce runs of 2+ consecutive blank lines into a single blank line.',
    tags: 'collapse blank lines normalize spacing paragraphs clean',
    maxInputBytes: 400000, code: true,
    sample: 'Paragraph 1\n\n\n\nParagraph 2\n\n   \n\nParagraph 3',
    modes: ['Max 1 blank line', 'Max 2 blank lines'],
    placeholder: 'Paste text with excessive vertical blank spacing…',
    body: `
  function run(input, mode = 'Max 1 blank line') {
    assertInput(input);
    const eol = input.includes('\\r\\n') ? '\\r\\n' : '\\n';
    const maxB = mode.includes('2') ? 2 : 1;
    const cleaned = input.replace(/\\r\\n?/g, '\\n').replace(/^[ \\t]+$/gm, '');
    const re = new RegExp('\\\\n{' + (maxB + 2) + ',}', 'g');
    return cleaned.replace(re, '\\n'.repeat(maxB + 1)).split('\\n').join(eol);
  }`,
    tests: `
test('collapses excessive blank lines down to 1 or 2 blank lines', () => {
  assert.equal(run('a\\n\\n\\n\\nb', 'Max 1 blank line'), 'a\\n\\nb');
  assert.equal(run('a\\n\\n\\n\\nb', 'Max 2 blank lines'), 'a\\n\\n\\nb');
});`
  },
  {
    rank: 833, id: 'normalize-unicode-nfc', name: 'Unicode NFC normalizer', category: 'Text', icon: 'type',
    description: 'Normalize decomposed Unicode characters into canonical composed NFC or NFKC.',
    tags: 'unicode normalize nfc nfkc composed canonical utf8',
    maxInputBytes: 400000, code: true,
    sample: 'Cafe\u0301 — re\u0301sume\u0301 (ﬁle)',
    modes: ['Normalize to NFC', 'Normalize to NFKC (compatibility)', 'Compare NFC vs input'],
    placeholder: 'Paste Unicode text to normalize to NFC/NFKC…',
    body: `
  function run(input, mode = 'Normalize to NFC') {
    assertInput(input);
    if (mode.startsWith('Compare')) {
      const nfc = input.normalize('NFC');
      return 'Input UTF-16 units: ' + input.length + '\\nNFC UTF-16 units:   ' + nfc.length + '\\nAlready NFC:        ' + (input === nfc ? 'Yes' : 'No') + '\\n\\n' + nfc;
    }
    return input.normalize(mode.includes('NFKC') ? 'NFKC' : 'NFC');
  }`,
    tests: `
test('normalizes decomposed combining sequences to NFC and NFKC', () => {
  assert.equal(run('e\\u0301', 'Normalize to NFC'), '\\u00e9');
  assert.equal(run('\\uFB01le', 'Normalize to NFKC (compatibility)'), 'file');
});`
  },
  {
    rank: 834, id: 'normalize-unicode-nfd', name: 'Unicode NFD normalizer', category: 'Text', icon: 'type',
    description: 'Decompose precomposed Unicode characters into canonical NFD or NFKD sequences.',
    tags: 'unicode normalize nfd nfkd decompose combining marks',
    maxInputBytes: 400000, code: true,
    sample: 'Café résumé naïve',
    modes: ['Normalize to NFD', 'Normalize to NFKD', 'Inspect NFD code points'],
    placeholder: 'Paste composed Unicode text to decompose to NFD…',
    body: `
  function run(input, mode = 'Normalize to NFD') {
    assertInput(input);
    const form = mode.includes('NFKD') ? 'NFKD' : 'NFD';
    const out = input.normalize(form);
    if (mode.startsWith('Inspect')) {
      return Array.from(out).map(c => c + ' U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' ');
    }
    return out;
  }`,
    tests: `
test('decomposes characters to NFD and inspects code points', () => {
  assert.equal(run('\\u00e9', 'Normalize to NFD'), 'e\\u0301');
  assert.match(run('\\u00e9', 'Inspect NFD code points'), /U\\+0301/);
});`
  },
  {
    rank: 835, id: 'ascii-only-filter', name: 'ASCII-only text filter', category: 'Text', icon: 'type',
    description: 'Keep only printable ASCII characters (0x20–0x7E) or transliterate smart punctuation.',
    tags: 'ascii filter strip non-ascii printable clean encoding',
    maxInputBytes: 400000, code: true,
    sample: '“Hello” — Café 🚀 100% local!',
    modes: ['Transliterate then keep ASCII', 'Strip all non-ASCII strictly'],
    placeholder: 'Paste text to filter down to printable ASCII…',
    body: `
  function run(input, mode = 'Transliterate then keep ASCII') {
    assertInput(input);
    let s = input;
    if (mode.startsWith('Transliterate')) {
      s = s.replace(/[\\u201C\\u201D]/g, '"').replace(/[\\u2018\\u2019]/g, "'").replace(/\\u2014/g, '--').replace(/\\u2013/g, '-').replace(/\\u2026/g, '...')
        .normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
    }
    return s.replace(/[^\\x09\\x0A\\x0D\\x20-\\x7E]/g, '').replace(/[ ]{2,}/g, ' ').trim();
  }`,
    tests: `
test('filters or transliterates text down to clean printable ASCII', () => {
  assert.equal(run('“Café” 🚀', 'Transliterate then keep ASCII'), '"Cafe"');
  assert.equal(run('Café 🚀', 'Strip all non-ASCII strictly'), 'Caf');
});`
  },
  {
    rank: 836, id: 'non-ascii-finder', name: 'Non-ASCII character finder', category: 'Text', icon: 'search',
    description: 'Locate every non-ASCII character with line, column, and U+XXXX code point.',
    tags: 'non-ascii finder unicode audit codepoint encoding bug',
    maxInputBytes: 400000, code: true,
    sample: 'const price = "€19.99";\nconst note = "café — ok";',
    modes: ['List locations (line:col + U+XXXX)', 'Unique non-ASCII summary'],
    placeholder: 'Paste code or text to hunt hidden non-ASCII characters…',
    body: `
  function run(input, mode = 'List locations (line:col + U+XXXX)') {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n');
    const hits = [], counts = new Map();
    lines.forEach((l, li) => {
      const cps = Array.from(l);
      cps.forEach((ch, ci) => {
        const cp = ch.codePointAt(0);
        if (cp > 127) {
          const hex = 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');
          hits.push('L' + (li + 1) + ':' + (ci + 1) + '  ' + hex + '  ' + JSON.stringify(ch));
          counts.set(hex + ' ' + JSON.stringify(ch), (counts.get(hex + ' ' + JSON.stringify(ch)) || 0) + 1);
        }
      });
    });
    if (!hits.length) return 'Pure ASCII — 0 non-ASCII characters found.';
    if (mode.startsWith('Unique')) {
      return [...counts.entries()].map(([k, v]) => v + ' × ' + k).join('\\n');
    }
    return assertOutput('Found ' + hits.length + ' non-ASCII character(s):\\n' + hits.join('\\n'));
  }`,
    tests: `
test('locates non-ASCII characters with exact line, column, and code points', () => {
  const out = run('ok\\n€5');
  assert.match(out, /L2:1\\s+U\\+20AC/);
  assert.equal(run('pure ascii 123'), 'Pure ASCII — 0 non-ASCII characters found.');
});`
  },
  {
    rank: 837, id: 'homoglyph-detector', name: 'Homoglyph & confusable detector', category: 'Text', icon: 'search',
    description: 'Detect Cyrillic, Greek, and fullwidth lookalike characters used in IDN spoofing.',
    tags: 'homoglyph confusable spoofing idn cyrillic greek security',
    maxInputBytes: 250000, code: true,
    sample: 'https://pаypal.example.invalid  (Cyrillic а U+0430) and οk (Greek ο)',
    modes: ['Audit & highlight confusables', 'Skeleton (ASCII confusables replaced)'],
    placeholder: 'Paste domains, usernames, or code to scan for lookalike spoofing…',
    body: `
  const MAP = {
    0x0430:['a','Cyrillic small a'],0x0435:['e','Cyrillic small ie'],0x043E:['o','Cyrillic small o'],
    0x0440:['p','Cyrillic small er'],0x0441:['c','Cyrillic small es'],0x0443:['y','Cyrillic small u'],
    0x0445:['x','Cyrillic small ha'],0x0456:['i','Cyrillic small byelorussian-ukrainian i'],0x0458:['j','Cyrillic small je'],
    0x0455:['s','Cyrillic small dze'],0x0410:['A','Cyrillic capital A'],0x0412:['B','Cyrillic capital Ve'],
    0x0415:['E','Cyrillic capital Ie'],0x041A:['K','Cyrillic capital Ka'],0x041C:['M','Cyrillic capital Em'],
    0x041D:['H','Cyrillic capital En'],0x041E:['O','Cyrillic capital O'],0x0420:['P','Cyrillic capital Er'],
    0x0421:['C','Cyrillic capital Es'],0x0422:['T','Cyrillic capital Te'],0x0425:['X','Cyrillic capital Ha'],
    0x03B1:['a','Greek small alpha'],0x03BF:['o','Greek small omicron'],0x03C1:['p','Greek small rho'],
    0x03BD:['v','Greek small nu'],0x0391:['A','Greek capital Alpha'],0x0392:['B','Greek capital Beta'],
    0x0395:['E','Greek capital Epsilon'],0x0397:['H','Greek capital Eta'],0x0399:['I','Greek capital Iota'],
    0x039A:['K','Greek capital Kappa'],0x039C:['M','Greek capital Mu'],0x039D:['N','Greek capital Nu'],
    0x039F:['O','Greek capital Omicron'],0x03A1:['P','Greek capital Rho'],0x03A4:['T','Greek capital Tau'],
    0x03A7:['X','Greek capital Chi'],0x2010:['-','Unicode hyphen'],0x2011:['-','Non-breaking hyphen'],
    0x2212:['-','Minus sign']
  };
  function lookalike(cp) {
    if (MAP[cp]) return MAP[cp];
    if (cp >= 0xFF01 && cp <= 0xFF5E) return [String.fromCharCode(cp - 0xFEE0), 'Fullwidth ASCII'];
    return null;
  }
  function run(input, mode = 'Audit & highlight confusables') {
    assertInput(input);
    const chars = Array.from(input);
    if (mode.startsWith('Skeleton')) {
      return chars.map(ch => {
        const hit = lookalike(ch.codePointAt(0));
        return hit ? hit[0] : ch;
      }).join('');
    }
    const findings = [];
    let vis = '';
    chars.forEach((ch, idx) => {
      const cp = ch.codePointAt(0);
      const hit = lookalike(cp);
      if (hit) {
        const hex = 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');
        findings.push('Pos ' + (idx + 1) + ': ' + hex + ' (' + hit[1] + ') looks like ASCII "' + hit[0] + '"');
        vis += '[' + ch + '=' + hex + '->' + hit[0] + ']';
      } else {
        vis += ch;
      }
    });
    if (!findings.length) return 'No known homoglyphs or confusables detected.';
    return assertOutput('ALERT: ' + findings.length + ' confusable character(s) detected:\\n' + findings.join('\\n') + '\\n\\nHighlighted:\\n' + vis);
  }`,
    tests: `
test('detects Cyrillic, Greek, and Fullwidth homoglyphs and builds ASCII skeleton', () => {
  const spoof = 'p\\u0430yp\\u03B1l.\\uFF43om';
  const rep = run(spoof, 'Audit & highlight confusables');
  assert.match(rep, /ALERT: 3 confusable/);
  assert.match(rep, /U\\+0430/);
  assert.match(rep, /U\\+03B1/);
  assert.equal(run(spoof, 'Skeleton (ASCII confusables replaced)'), 'paypal.com');
  assert.match(run('clean.example.invalid'), /No known homoglyphs/);
});`
  },
  {
    rank: 838, id: 'morse-timing-wpm', name: 'Morse code timing & WPM', category: 'Text', icon: 'type',
    description: 'Calculate PARIS standard Morse dit/dah/space durations and message air time.',
    tags: 'morse code timing wpm farnsworth dit dah radio cw',
    maxInputBytes: 32768, code: true,
    sample: '20\n---\nCQ CQ DE MMT K',
    modes: ['PARIS timing + message duration', 'WPM reference table (5–40 WPM)'],
    placeholder: 'Line 1: WPM speed (e.g. 20), Line 2: ---, Line 3: message…',
    body: `
  const LEN = {A:5,B:9,C:11,D:7,E:1,F:9,G:9,H:7,I:3,J:13,K:9,L:9,M:7,N:5,O:11,P:11,Q:13,R:7,S:5,T:3,U:7,V:9,W:9,X:11,Y:13,Z:11,'0':19,'1':17,'2':15,'3':13,'4':11,'5':9,'6':11,'7':13,'8':15,'9':17};
  function run(input, mode = 'PARIS timing + message duration') {
    assertInput(input);
    if (mode.startsWith('WPM reference')) {
      return [5,10,15,20,25,30,35,40].map(w => {
        const dit = 1200 / w;
        return String(w).padStart(2) + ' WPM  |  dit ' + dit.toFixed(1).padStart(5) + ' ms  |  dah ' + (dit*3).toFixed(1).padStart(5) + ' ms  |  word gap ' + (dit*7).toFixed(0).padStart(4) + ' ms';
      }).join('\\n');
    }
    const norm = input.replace(/\\r\\n?/g, '\\n').trim();
    const sep = norm.indexOf('\\n---\\n');
    const wpm = Number(sep !== -1 ? norm.slice(0, sep).trim() : (norm.match(/^\\d+(?:\\.\\d+)?/)?.[0] || '20'));
    const msg = sep !== -1 ? norm.slice(sep + 5).trim() : 'PARIS';
    if (!Number.isFinite(wpm) || wpm < 1 || wpm > 200) throw new Error('WPM must be between 1 and 200.');
    const ditMs = 1200 / wpm;
    let units = 0;
    const words = msg.toUpperCase().split(/\\s+/).filter(Boolean);
    words.forEach((w, wi) => {
      if (wi > 0) units += 7;
      let first = true;
      for (const ch of w) {
        if (LEN[ch]) { if (!first) units += 3; units += LEN[ch]; first = false; }
      }
    });
    const sec = (units * ditMs) / 1000;
    return [
      'Speed:             ' + wpm + ' WPM (PARIS standard)',
      'Dit (1 unit):      ' + ditMs.toFixed(1) + ' ms',
      'Dah (3 units):     ' + (ditMs * 3).toFixed(1) + ' ms',
      'Char gap (3u):     ' + (ditMs * 3).toFixed(1) + ' ms',
      'Word gap (7u):     ' + (ditMs * 7).toFixed(1) + ' ms',
      'Message units:     ' + units + ' dits',
      'Transmission time: ' + sec.toFixed(2) + ' sec'
    ].join('\\n');
  }`,
    tests: `
test('computes PARIS Morse dit/dah durations accurately', () => {
  const out = run('20\\n---\\nPARIS');
  assert.match(out, /Dit \\(1 unit\\):\\s+60\\.0 ms/);
  assert.match(out, /Dah \\(3 units\\):\\s+180\\.0 ms/);
  assert.throws(() => run('0\\n---\\nSOS'), /between 1 and 200/);
});`
  },
  {
    rank: 839, id: 'phonetic-spelling-uk', name: 'UK / Police & NATO phonetic', category: 'Text', icon: 'type',
    description: 'Spell text using British/RAF/Police or NATO phonetic alphabets cleanly.',
    tags: 'phonetic alphabet uk raf british police nato spelling',
    maxInputBytes: 100000, code: false,
    sample: 'MMT-2026',
    modes: ['British / Police (Adam-Boy-Charles)', 'NATO / ICAO (Alfa-Bravo-Charlie)', 'RAF 1943 (Able-Baker-Charlie)'],
    placeholder: 'Type a code, postcode, or name to spell phonetically…',
    body: `
  const UK = {A:'Adam',B:'Boy',C:'Charles',D:'David',E:'Edward',F:'Frank',G:'George',H:'Henry',I:'Ida',J:'John',K:'King',L:'Lincoln',M:'Mary',N:'Nora',O:'Ocean',P:'Paul',Q:'Queen',R:'Robert',S:'Sam',T:'Tom',U:'Union',V:'Victor',W:'William',X:'X-ray',Y:'Young',Z:'Zebra'};
  const NATO = {A:'Alfa',B:'Bravo',C:'Charlie',D:'Delta',E:'Echo',F:'Foxtrot',G:'Golf',H:'Hotel',I:'India',J:'Juliett',K:'Kilo',L:'Lima',M:'Mike',N:'November',O:'Oscar',P:'Papa',Q:'Quebec',R:'Romeo',S:'Sierra',T:'Tango',U:'Uniform',V:'Victor',W:'Whiskey',X:'X-ray',Y:'Yankee',Z:'Zulu'};
  const RAF = {A:'Able',B:'Baker',C:'Charlie',D:'Dog',E:'Easy',F:'Fox',G:'George',H:'How',I:'Item',J:'Jig',K:'King',L:'Love',M:'Mike',N:'Nan',O:'Oboe',P:'Peter',Q:'Queen',R:'Roger',S:'Sugar',T:'Tare',U:'Uncle',V:'Victor',W:'William',X:'X-ray',Y:'Yoke',Z:'Zebra'};
  const DIG = {'0':'Zero','1':'One','2':'Two','3':'Three','4':'Four','5':'Five','6':'Six','7':'Seven','8':'Eight','9':'Nine','-':'Dash','.':'Point'};
  function run(input, mode = 'British / Police (Adam-Boy-Charles)') {
    assertInput(input);
    const tbl = mode.startsWith('NATO') ? NATO : mode.startsWith('RAF') ? RAF : UK;
    return input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l =>
      Array.from(l.toUpperCase()).map(c => tbl[c] || DIG[c] || (c === ' ' ? '/' : c)).join(' ')
    ).join('\\n');
  }`,
    tests: `
test('spells strings using UK Police, NATO, and RAF phonetic tables', () => {
  assert.equal(run('AB-1', 'British / Police (Adam-Boy-Charles)'), 'Adam Boy Dash One');
  assert.equal(run('AB', 'NATO / ICAO (Alfa-Bravo-Charlie)'), 'Alfa Bravo');
  assert.equal(run('AB', 'RAF 1943 (Able-Baker-Charlie)'), 'Able Baker');
});`
  },
  {
    rank: 840, id: 'braille-unicode-map', name: 'Unicode Braille translator', category: 'Text', icon: 'type',
    description: 'Convert ASCII letters and digits to Grade-1 Unicode Braille (U+2800–U+283F) and back.',
    tags: 'braille unicode grade 1 dots accessibility translator',
    maxInputBytes: 100000, code: false,
    sample: 'hello world 2026',
    modes: ['Text to Grade-1 Braille', 'Braille to ASCII text'],
    placeholder: 'Type text or paste Unicode Braille patterns…',
    body: `
  const ENC = {a:'⠁',b:'⠃',c:'⠉',d:'⠙',e:'⠑',f:'⠋',g:'⠛',h:'⠓',i:'⠊',j:'⠚',k:'⠅',l:'⠇',m:'⠍',n:'⠝',o:'⠕',p:'⠏',q:'⠟',r:'⠗',s:'⠎',t:'⠞',u:'⠥',v:'⠧',w:'⠺',x:'⠭',y:'⠽',z:'⠵',' ':'⠀',',':'⠂',';':'⠆',':':'⠒','.':'⠲','!':'⠖','?':'⠦','-':'⠤'};
  const DIG = {'1':'⠁','2':'⠃','3':'⠉','4':'⠙','5':'⠑','6':'⠋','7':'⠛','8':'⠓','9':'⠊','0':'⠚'};
  const DEC = Object.fromEntries(Object.entries(ENC).map(([k, v]) => [v, k]));
  const DDEC = Object.fromEntries(Object.entries(DIG).map(([k, v]) => [v, k]));
  function run(input, mode = 'Text to Grade-1 Braille') {
    assertInput(input);
    if (mode.startsWith('Braille')) {
      let out = '', num = false;
      for (const ch of Array.from(input)) {
        if (ch === '⠼') { num = true; continue; }
        if (ch === '⠀' || ch === ' ' || ch === '\\n') { num = false; out += ch === '⠀' ? ' ' : ch; continue; }
        out += num && DDEC[ch] ? DDEC[ch] : (DEC[ch] ?? ch);
      }
      return out;
    }
    let out = '', inNum = false;
    for (const ch of Array.from(input.toLowerCase())) {
      if (DIG[ch]) { if (!inNum) { out += '⠼'; inNum = true; } out += DIG[ch]; }
      else { inNum = false; out += ENC[ch] ?? ch; }
    }
    return out;
  }`,
    tests: `
test('encodes and decodes Grade-1 Unicode Braille round-trip cleanly', () => {
  const b = run('hello 42', 'Text to Grade-1 Braille');
  assert.equal(b, '⠓⠑⠇⠇⠕⠀⠼⠙⠃');
  assert.equal(run(b, 'Braille to ASCII text'), 'hello 42');
});`
  },
  {
    rank: 841, id: 'fullwidth-halfwidth', name: 'Fullwidth ↔ Halfwidth text', category: 'Text', icon: 'type',
    description: 'Convert ASCII between fullwidth CJK aesthetic characters (ＡＢＣ) and halfwidth.',
    tags: 'fullwidth halfwidth vaporwave cjk width unicode ascii',
    maxInputBytes: 250000, code: false,
    sample: 'Hello MMT 2026!',
    modes: ['To Fullwidth (ＡＢＣ)', 'To Halfwidth (ABC)'],
    placeholder: 'Type ASCII or fullwidth Unicode text…',
    body: `
  function run(input, mode = 'To Fullwidth (ＡＢＣ)') {
    assertInput(input);
    const toHalf = mode.startsWith('To Halfwidth');
    return Array.from(input).map(ch => {
      const cp = ch.codePointAt(0);
      if (toHalf) {
        if (cp === 0x3000) return ' ';
        if (cp >= 0xFF01 && cp <= 0xFF5E) return String.fromCharCode(cp - 0xFEE0);
        return ch;
      }
      if (cp === 0x20) return '\\u3000';
      if (cp >= 0x21 && cp <= 0x7E) return String.fromCharCode(cp + 0xFEE0);
      return ch;
    }).join('');
  }`,
    tests: `
test('converts ASCII to fullwidth and back to halfwidth cleanly', () => {
  const fw = run('Hi 1!', 'To Fullwidth (ＡＢＣ)');
  assert.equal(fw, 'Ｈｉ\\u3000１！');
  assert.equal(run(fw, 'To Halfwidth (ABC)'), 'Hi 1!');
});`
  },
  {
    rank: 842, id: 'small-caps-text', name: 'Unicode Small Caps', category: 'Text', icon: 'case',
    description: 'Convert lowercase Latin letters into Unicode Small Capitals (ꜱᴍᴀʟʟ ᴄᴀᴘꜱ).',
    tags: 'small caps unicode typography fancy letters text',
    maxInputBytes: 250000, code: false,
    sample: 'Offline Microtools Hub',
    modes: ['Small Caps (preserve capitals)', 'All Small Caps'],
    placeholder: 'Type text to style in Unicode Small Caps…',
    body: `
  const SC = {a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ꜰ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
  function run(input, mode = 'Small Caps (preserve capitals)') {
    assertInput(input);
    const all = mode === 'All Small Caps';
    return Array.from(input).map(c => SC[all ? c.toLowerCase() : c] || c).join('');
  }`,
    tests: `
test('maps lowercase letters to Unicode Small Caps', () => {
  assert.equal(run('Hi', 'Small Caps (preserve capitals)'), 'Hɪ');
  assert.equal(run('Hi', 'All Small Caps'), 'ʜɪ');
});`
  },
  {
    rank: 843, id: 'bold-italic-unicode', name: 'Unicode Bold & Italic text', category: 'Text', icon: 'case',
    description: 'Style ASCII text using Mathematical Alphanumeric bold, italic, and monospace.',
    tags: 'bold italic monospace unicode math alphanumeric font',
    maxInputBytes: 250000, code: false,
    sample: 'Offline Microtools 2026',
    modes: ['Sans-Serif Bold', 'Sans-Serif Bold Italic', 'Serif Italic', 'Monospace'],
    placeholder: 'Type ASCII letters and digits to style…',
    body: `
  const OFF = {
    'Sans-Serif Bold': [0x1D5D4, 0x1D5EE, 0x1D7EC],
    'Sans-Serif Bold Italic': [0x1D63C, 0x1D656, 0x1D7EC],
    'Serif Italic': [0x1D434, 0x1D44E, 0],
    'Monospace': [0x1D670, 0x1D68A, 0x1D7F6]
  };
  function run(input, mode = 'Sans-Serif Bold') {
    assertInput(input);
    const [up, lo, dg] = OFF[mode] || OFF['Sans-Serif Bold'];
    return Array.from(input).map(ch => {
      const c = ch.charCodeAt(0);
      if (c >= 65 && c <= 90) return String.fromCodePoint(up + (c - 65));
      if (c >= 97 && c <= 122) {
        if (mode === 'Serif Italic' && c === 104) return '\\u210E';
        return String.fromCodePoint(lo + (c - 97));
      }
      if (dg && c >= 48 && c <= 57) return String.fromCodePoint(dg + (c - 48));
      return ch;
    }).join('');
  }`,
    tests: `
test('converts ASCII to Unicode mathematical bold, italic, and monospace', () => {
  assert.equal(run('Ab1', 'Sans-Serif Bold'), String.fromCodePoint(0x1D5D4, 0x1D5EF, 0x1D7ED));
  assert.equal(run('h', 'Serif Italic'), '\\u210E');
});`
  },
  {
    rank: 844, id: 'strikethrough-unicode', name: 'Unicode Strikethrough text', category: 'Text', icon: 'type',
    description: 'Apply combining long-stroke overlay (U+0336) strikethrough or strip it back.',
    tags: 'strikethrough crossed out unicode combining text',
    maxInputBytes: 250000, code: false,
    sample: 'Deprecated option',
    modes: ['Add strikethrough (U+0336)', 'Slash-through (U+0338)', 'Remove strikethrough'],
    placeholder: 'Type text to strike through…',
    body: `
  function run(input, mode = 'Add strikethrough (U+0336)') {
    assertInput(input);
    if (mode.startsWith('Remove')) return input.replace(/[\\u0336\\u0338]/g, '');
    const mark = mode.includes('U+0338') ? '\\u0338' : '\\u0336';
    return Array.from(input).map(c => /\\s/.test(c) ? c : c + mark).join('');
  }`,
    tests: `
test('adds and strips Unicode strikethrough combining marks', () => {
  const s = run('ab c', 'Add strikethrough (U+0336)');
  assert.equal(s, 'a\\u0336b\\u0336 c\\u0336');
  assert.equal(run(s, 'Remove strikethrough'), 'ab c');
});`
  },
  {
    rank: 845, id: 'underline-unicode', name: 'Unicode Underline text', category: 'Text', icon: 'type',
    description: 'Apply combining low-line (U+0332) or double underline (U+0333) and remove cleanly.',
    tags: 'underline unicode combining low line text formatting',
    maxInputBytes: 250000, code: false,
    sample: 'Important heading',
    modes: ['Single underline (U+0332)', 'Double underline (U+0333)', 'Remove underline'],
    placeholder: 'Type text to underline with Unicode combining marks…',
    body: `
  function run(input, mode = 'Single underline (U+0332)') {
    assertInput(input);
    if (mode.startsWith('Remove')) return input.replace(/[\\u0332\\u0333]/g, '');
    const mark = mode.includes('U+0333') ? '\\u0333' : '\\u0332';
    return Array.from(input).map(c => /\\r|\\n/.test(c) ? c : c + mark).join('');
  }`,
    tests: `
test('applies and removes Unicode combining underline marks', () => {
  const u = run('hi', 'Single underline (U+0332)');
  assert.equal(u, 'h\\u0332i\\u0332');
  assert.equal(run(u, 'Remove underline'), 'hi');
});`
  },
  {
    rank: 846, id: 'lorem-markdown', name: 'Lorem Markdown generator', category: 'Text', icon: 'type',
    description: 'Generate structured synthetic Markdown sections with headings, lists, and tables.',
    tags: 'lorem markdown placeholder sample document generator',
    maxInputBytes: 1024, code: true,
    sample: '2',
    modes: ['Full Markdown article (N sections)', 'Compact README skeleton'],
    placeholder: 'Enter section count (1–20)…',
    body: `
  const TOPICS = ['Overview','Architecture','Offline Workflow','Verification','Performance','Accessibility'];
  function run(input, mode = 'Full Markdown article (N sections)') {
    assertInput(input);
    const n = Number(input.trim() || '2');
    if (!Number.isInteger(n) || n < 1 || n > 20) throw new Error('Enter a whole number between 1 and 20.');
    if (mode.startsWith('Compact')) {
      return ['# Synthetic Project', '', '> Deterministic placeholder documentation for local layout testing.', '', ...Array.from({ length: n }, (_, i) => '## ' + TOPICS[i % TOPICS.length] + ' ' + (i + 1) + '\\n\\n- Point one\\n- Point two')].join('\\n\\n');
    }
    const out = ['# Synthetic Markdown Document', '', 'Generated locally with **zero network requests** and *clean structure*.'];
    for (let i = 0; i < n; i++) {
      out.push('', '## ' + (i + 1) + '. ' + TOPICS[i % TOPICS.length], '', 'Client-side workflows keep private drafts on the device and produce predictable output.', '', '- Fast cold start (\`< 40 KiB\` JS)', '- Deterministic build artifacts', '', '| Metric | Value |', '| --- | ---: |', '| Section | ' + (i + 1) + ' |', '| Status | Pass |');
    }
    return out.join('\\n');
  }`,
    tests: `
test('generates bounded deterministic synthetic Markdown documents', () => {
  const md = run('2');
  assert.ok(md.includes('## 1. Overview'));
  assert.ok(md.includes('## 2. Architecture'));
  assert.throws(() => run('25'), /between 1 and 20/);
});`
  },
  {
    rank: 847, id: 'lorem-html-blocks', name: 'Lorem HTML blocks generator', category: 'Text', icon: 'type',
    description: 'Generate clean semantic HTML5 placeholder sections, articles, lists, and cards.',
    tags: 'lorem html placeholder semantic mockup blocks generator',
    maxInputBytes: 1024, code: true,
    sample: '2',
    modes: ['Semantic <article> sections', 'Feature card grid HTML'],
    placeholder: 'Enter block count (1–20)…',
    body: `
  function run(input, mode = 'Semantic <article> sections') {
    assertInput(input);
    const n = Number(input.trim() || '2');
    if (!Number.isInteger(n) || n < 1 || n > 20) throw new Error('Enter a whole number between 1 and 20.');
    if (mode.startsWith('Feature')) {
      const cards = Array.from({ length: n }, (_, i) => '  <article class="card">\\n    <h3>Feature ' + (i + 1) + '</h3>\\n    <p>Synthetic placeholder copy for responsive layout verification.</p>\\n  </article>');
      return '<section class="cards">\\n' + cards.join('\\n') + '\\n</section>';
    }
    return Array.from({ length: n }, (_, i) => [
      '<article>',
      '  <h2>Section ' + (i + 1) + '</h2>',
      '  <p>Deterministic placeholder paragraph for local CSS and typography checks.</p>',
      '  <ul><li>Item A</li><li>Item B</li></ul>',
      '</article>'
    ].join('\\n')).join('\\n\\n');
  }`,
    tests: `
test('generates bounded semantic HTML5 placeholder blocks', () => {
  const html = run('2');
  assert.ok(html.includes('<h2>Section 1</h2>'));
  assert.ok(html.includes('<h2>Section 2</h2>'));
  assert.throws(() => run('0'), /between 1 and 20/);
});`
  },
  {
    rank: 848, id: 'acronym-generator', name: 'Acronym & initials generator', category: 'Text', icon: 'case',
    description: 'Build clean uppercase acronyms or dotted initials from phrases (one per line).',
    tags: 'acronym initials abbreviation generator title phrase',
    maxInputBytes: 250000, code: true,
    sample: 'Micro Multi Tools\nHyper Text Transfer Protocol\nDo Not Repeat Yourself',
    modes: ['Acronym (skip stop words)', 'All-word initials', 'Dotted initials (A.B.C.)'],
    placeholder: 'Paste one phrase per line…',
    body: `
  const STOP = new Set(['a','an','the','of','and','or','in','on','at','to','for','by','with']);
  function run(input, mode = 'Acronym (skip stop words)') {
    assertInput(input);
    const skip = mode.includes('skip stop');
    const dotted = mode.startsWith('Dotted');
    return input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => {
      const ws = l.match(/[\\p{L}\\p{N}]+/gu) || [];
      const kept = skip && ws.length > 2 ? ws.filter((w, i) => i === 0 || !STOP.has(w.toLowerCase())) : ws;
      const letters = kept.map(w => Array.from(w)[0].toUpperCase());
      return dotted ? (letters.length ? letters.join('.') + '.' : '') : letters.join('');
    }).join('\\n');
  }`,
    tests: `
test('generates acronyms skipping stop words and dotted initials', () => {
  assert.equal(run('United States of America'), 'USA');
  assert.equal(run('United States of America', 'All-word initials'), 'USOA');
  assert.equal(run('Ada Lovelace', 'Dotted initials (A.B.C.)'), 'A.L.');
});`
  },
  {
    rank: 849, id: 'reading-level-ari', name: 'Automated Readability Index (ARI)', category: 'Text', icon: 'search',
    description: 'Compute Automated Readability Index (ARI), Coleman-Liau grade, and age range.',
    tags: 'readability ari coleman liau grade level writing stats',
    maxInputBytes: 400000, code: true,
    sample: 'Clear writing uses short sentences and familiar words. Technical guides should help readers verify each step quickly.',
    modes: ['ARI & Coleman-Liau report', 'JSON metrics'],
    placeholder: 'Paste prose or documentation to score readability…',
    body: `
  function run(input, mode = 'ARI & Coleman-Liau report') {
    assertInput(input);
    const words = input.match(/[\\p{L}\\p{N}]+(?:['’][\\p{L}\\p{N}]+)*/gu) || [];
    if (!words.length) return 'Enter prose to score readability.';
    const chars = words.reduce((a, w) => a + Array.from(w.replace(/[^\\p{L}\\p{N}]/gu, '')).length, 0);
    const sents = Math.max(1, (input.match(/[.!?]+/g) || []).length);
    const ari = normZero(4.71 * (chars / words.length) + 0.5 * (words.length / sents) - 21.43);
    const L = (chars / words.length) * 100;
    const S = (sents / words.length) * 100;
    const cli = normZero(0.0588 * L - 0.296 * S - 15.8);
    const grade = Math.max(1, Math.min(14, Math.ceil(ari)));
    const age = grade >= 14 ? '18–22+ (College)' : (grade + 4) + '–' + (grade + 5) + ' years (Grade ' + grade + ')';
    if (mode === 'JSON metrics') return JSON.stringify({ words: words.length, sentences: sents, characters: chars, ari: Number(ari.toFixed(2)), colemanLiau: Number(cli.toFixed(2)), grade, age }, null, 2);
    return [
      'ARI Score:            ' + ari.toFixed(2),
      'Estimated Level:      ' + age,
      'Coleman-Liau Index:   ' + cli.toFixed(2),
      'Words / Sentences:    ' + words.length + ' / ' + sents,
      'Avg chars/word:       ' + (chars / words.length).toFixed(2),
      'Avg words/sentence:   ' + (words.length / sents).toFixed(1)
    ].join('\\n');
  }`,
    tests: `
test('computes Automated Readability Index and Coleman-Liau scores accurately', () => {
  const m = JSON.parse(run('The cat sat on the mat. The dog ran fast.', 'JSON metrics'));
  assert.equal(m.words, 10);
  assert.equal(m.sentences, 2);
  assert.ok(Number.isFinite(m.ari));
});`
  },
  {
    rank: 850, id: 'keyword-density', name: 'SEO keyword density checker', category: 'Text', icon: 'search',
    description: 'Compute 1-word and 2-word keyword density percentages excluding stop words.',
    tags: 'keyword density seo frequency words copywriting audit',
    maxInputBytes: 400000, code: true,
    sample: 'Offline microtools keep private data on your device. Fast offline tools run locally with zero network calls.',
    modes: ['Top keywords (exclude stop words)', 'Top 2-word phrases', 'Include all words'],
    placeholder: 'Paste article or landing-page copy to audit keyword density…',
    body: `
  const STOP = new Set('a an and are as at be but by for from has have he in is it its of on or that the their this to was were will with your you our we'.split(' '));
  function run(input, mode = 'Top keywords (exclude stop words)') {
    assertInput(input);
    const words = input.toLowerCase().match(/[\\p{L}\\p{N}]+/gu) || [];
    if (!words.length) return 'No words found.';
    const counts = new Map();
    if (mode.includes('2-word')) {
      for (let i = 0; i < words.length - 1; i++) {
        if (STOP.has(words[i]) && STOP.has(words[i + 1])) continue;
        const p = words[i] + ' ' + words[i + 1];
        counts.set(p, (counts.get(p) || 0) + 1);
      }
    } else {
      const keepAll = mode.includes('Include all');
      for (const w of words) {
        if (!keepAll && (w.length < 2 || STOP.has(w))) continue;
        counts.set(w, (counts.get(w) || 0) + 1);
      }
    }
    const rows = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 30);
    if (!rows.length) return 'No keywords found.';
    const lines = ['Total words: ' + words.length, ''];
    for (const [k, c] of rows) {
      lines.push(k.padEnd(22) + String(c).padStart(4) + '  (' + ((c / words.length) * 100).toFixed(2) + '%)');
    }
    return lines.join('\\n');
  }`,
    tests: `
test('computes keyword density excluding stop words and 2-word phrases', () => {
  const out = run('offline tools are fast offline tools');
  assert.match(out, /offline\\s+2\\s+\\(33\\.33%\\)/);
  assert.match(run('offline tools stay offline tools', 'Top 2-word phrases'), /offline tools\\s+2/);
});`
  }
];

const DATA_SPECS = [
  {
    rank: 851, id: 'csv-to-markdown-pipe', name: 'CSV to Markdown table', category: 'Data & Web', icon: 'table',
    libs: ['csv'],
    description: 'Convert RFC 4180 CSV into an aligned GitHub-Flavored Markdown pipe table.',
    tags: 'csv markdown pipe table gfm github docs convert',
    maxInputBytes: 400000, code: true,
    sample: 'Tool,Category,Tier\nJSON Format,Data & Web,0\nCSV Stats,Data & Web,2',
    modes: ['Aligned Markdown table', 'Compact Markdown table'],
    placeholder: 'Paste CSV with header row…',
    body: `
  const cell = s => String(s ?? '').replace(/\\|/g, '\\\\|').replace(/\\r?\\n/g, '<br>');
  function run(input, mode = 'Aligned Markdown table') {
    assertInput(input);
    const clean = input.replace(/^\\uFEFF/, '').trim();
    if (!clean) return '';
    const rows = parseDelim(clean, ',');
    const cols = Math.max(...rows.map(r => r.length));
    const grid = rows.map(r => Array.from({ length: cols }, (_, i) => cell(r[i] ?? '')));
    if (mode.startsWith('Compact')) {
      return assertOutput([grid[0], Array(cols).fill('---'), ...grid.slice(1)].map(r => '| ' + r.join(' | ') + ' |').join('\\n'));
    }
    const w = Array.from({ length: cols }, (_, ci) => Math.max(3, ...grid.map(r => r[ci].length)));
    const fmt = r => '| ' + r.map((v, ci) => v.padEnd(w[ci])).join(' | ') + ' |';
    return assertOutput([fmt(grid[0]), '| ' + w.map(n => '-'.repeat(n)).join(' | ') + ' |', ...grid.slice(1).map(fmt)].join('\\n'));
  }`,
    tests: `
test('converts CSV into escaped GFM Markdown pipe tables', () => {
  const md = run('a,b\\n"x|y",2', 'Compact Markdown table');
  assert.equal(md, '| a | b |\\n| --- | --- |\\n| x\\\\|y | 2 |');
});`
  },
  {
    rank: 852, id: 'csv-header-rename', name: 'CSV header renamer', category: 'Data & Web', icon: 'table',
    libs: ['csv'],
    description: 'Rename CSV column headers via old:new mappings or snake_case / camelCase rules.',
    tags: 'csv header rename columns snake camel transform table',
    maxInputBytes: 400000, code: true,
    sample: 'First Name:first_name\nCity:location\n---\nFirst Name,City\nAda,London\nLin,Berlin',
    modes: ['Custom old:new map (lines + ---)', 'Convert headers to snake_case', 'Convert headers to camelCase'],
    placeholder: 'For custom map: old:new lines, then "---", then CSV…',
    body: `
  const toSnake = s => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase() || s;
  const toCamel = s => { const ws = s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w.toLowerCase()); return ws.length ? ws[0] + ws.slice(1).map(w => w[0].toUpperCase() + w.slice(1)).join('') : s; };
  function run(input, mode = 'Custom old:new map (lines + ---)') {
    assertInput(input);
    const norm = input.replace(/^\\uFEFF/, '').replace(/\\r\\n?/g, '\\n').trim();
    const sep = norm.indexOf('\\n---\\n');
    let csv = norm, fn;
    if (mode.includes('snake_case')) { csv = sep !== -1 ? norm.slice(sep + 5) : norm; fn = toSnake; }
    else if (mode.includes('camelCase')) { csv = sep !== -1 ? norm.slice(sep + 5) : norm; fn = toCamel; }
    else {
      if (sep === -1) throw new Error('Put "old:new" mappings on top, then "---", then CSV below.');
      const map = new Map();
      for (const l of norm.slice(0, sep).split('\\n').map(s => s.trim()).filter(Boolean)) {
        const i = l.indexOf(':');
        if (i === -1) throw new Error('Use "oldName:newName" per line.');
        map.set(l.slice(0, i).trim().toLowerCase(), l.slice(i + 1).trim());
      }
      csv = norm.slice(sep + 5);
      fn = h => map.get(h.trim().toLowerCase()) ?? h;
    }
    const rows = parseDelim(csv, ',');
    if (!rows.length) return '';
    rows[0] = rows[0].map(fn);
    return assertOutput(rows.map(r => r.map(c => escCsv(c)).join(',')).join('\\n'));
  }`,
    tests: `
test('renames CSV headers via custom map, snake_case, and camelCase', () => {
  assert.equal(run('a:alpha\\n---\\na,b\\n1,2'), 'alpha,b\\n1,2');
  assert.equal(run('First Name,User ID\\nAda,1', 'Convert headers to snake_case'), 'first_name,user_id\\nAda,1');
  assert.equal(run('first_name,user_id\\nAda,1', 'Convert headers to camelCase'), 'firstName,userId\\nAda,1');
});`
  },
  {
    rank: 853, id: 'csv-merge-columns', name: 'CSV merge columns', category: 'Data & Web', icon: 'table',
    libs: ['csv'],
    description: 'Combine two or more CSV columns into a new column with a custom delimiter.',
    tags: 'csv merge combine concat columns join table',
    maxInputBytes: 400000, code: true,
    sample: 'first, last -> full_name | " "\n---\nfirst,last,city\nAda,Lovelace,London\nLin,Chen,Berlin',
    modes: ['Merge & keep originals', 'Merge & drop source columns'],
    placeholder: 'Line 1: col1, col2 -> newCol | " ", Line 2: ---, Lines below: CSV…',
    body: `
  function run(input, mode = 'Merge & keep originals') {
    assertInput(input);
    const norm = input.replace(/^\\uFEFF/, '').replace(/\\r\\n?/g, '\\n').trim();
    const sep = norm.indexOf('\\n---\\n');
    if (sep === -1) throw new Error('Line 1: "col1, col2 -> merged | sep", then "---", then CSV.');
    const spec = norm.slice(0, sep).trim();
    const m = /^(.+?)->([^|]+)(?:\\|(.*))?$/.exec(spec);
    if (!m) throw new Error('Format line 1 as "col1, col2 -> new_col | sep".');
    const srcs = m[1].split(',').map(s => s.trim()).filter(Boolean);
    const newName = m[2].trim();
    let delim = (m[3] ?? ' ').trim();
    if ((delim.startsWith('"') && delim.endsWith('"')) || (delim.startsWith("'") && delim.endsWith("'"))) delim = delim.slice(1, -1);
    const rows = parseDelim(norm.slice(sep + 5), ',');
    if (!rows.length) return '';
    const hdrs = rows[0].map(h => h.trim());
    const idxs = srcs.map(s => {
      const idx = /^\\d+$/.test(s) ? Number(s) - 1 : hdrs.findIndex(h => h.toLowerCase() === s.toLowerCase());
      if (idx < 0 || idx >= hdrs.length) throw new Error('Column "' + s + '" not found.');
      return idx;
    });
    const drop = mode.includes('drop');
    const dropSet = new Set(drop ? idxs : []);
    const outHdr = [...rows[0].filter((_, i) => !dropSet.has(i)), newName];
    const out = [outHdr, ...rows.slice(1).map(r => {
      const merged = idxs.map(i => (r[i] ?? '').trim()).filter(Boolean).join(delim);
      return [...r.filter((_, i) => !dropSet.has(i)), merged];
    })];
    return assertOutput(out.map(r => r.map(c => escCsv(c)).join(',')).join('\\n'));
  }`,
    tests: `
test('merges CSV columns keeping or dropping source columns', () => {
  const s = 'a, b -> ab | "-"\\n---\\na,b,c\\n1,2,3';
  assert.equal(run(s, 'Merge & keep originals'), 'a,b,c,ab\\n1,2,3,1-2');
  assert.equal(run(s, 'Merge & drop source columns'), 'c,ab\\n3,1-2');
});`
  },
  {
    rank: 854, id: 'csv-split-column', name: 'CSV split column', category: 'Data & Web', icon: 'table',
    libs: ['csv'],
    description: 'Split one CSV column on a delimiter into two new columns cleanly.',
    tags: 'csv split column divide delimiter full name email table',
    maxInputBytes: 400000, code: true,
    sample: 'full_name | " " -> first, last\n---\nfull_name,city\nAda Lovelace,London\nLin Chen,Berlin',
    modes: ['Split & replace column', 'Split & keep original'],
    placeholder: 'Line 1: col | " " -> part1, part2, Line 2: ---, Lines below: CSV…',
    body: `
  function run(input, mode = 'Split & replace column') {
    assertInput(input);
    const norm = input.replace(/^\\uFEFF/, '').replace(/\\r\\n?/g, '\\n').trim();
    const sep = norm.indexOf('\\n---\\n');
    if (sep === -1) throw new Error('Line 1: "col | sep -> left, right", then "---", then CSV.');
    const m = /^([^|]+)\\|(.+?)->(.+)$/.exec(norm.slice(0, sep).trim());
    if (!m) throw new Error('Format line 1 as "col | sep -> colA, colB".');
    const colSpec = m[1].trim();
    let delim = m[2].trim();
    if ((delim.startsWith('"') && delim.endsWith('"')) || (delim.startsWith("'") && delim.endsWith("'"))) delim = delim.slice(1, -1);
    const [leftName = 'part_1', rightName = 'part_2'] = m[3].split(',').map(s => s.trim()).filter(Boolean);
    const rows = parseDelim(norm.slice(sep + 5), ',');
    if (!rows.length) return '';
    const hdrs = rows[0].map(h => h.trim());
    const idx = /^\\d+$/.test(colSpec) ? Number(colSpec) - 1 : hdrs.findIndex(h => h.toLowerCase() === colSpec.toLowerCase());
    if (idx < 0 || idx >= hdrs.length) throw new Error('Column "' + colSpec + '" not found.');
    const keep = mode.includes('keep');
    const outHdr = keep ? [...rows[0], leftName, rightName] : [...rows[0].slice(0, idx), leftName, rightName, ...rows[0].slice(idx + 1)];
    const out = [outHdr, ...rows.slice(1).map(r => {
      const val = String(r[idx] ?? '');
      const pos = delim ? val.indexOf(delim) : -1;
      const a = pos === -1 ? val : val.slice(0, pos);
      const b = pos === -1 ? '' : val.slice(pos + delim.length);
      return keep ? [...r, a, b] : [...r.slice(0, idx), a, b, ...r.slice(idx + 1)];
    })];
    return assertOutput(out.map(r => r.map(c => escCsv(c)).join(',')).join('\\n'));
  }`,
    tests: `
test('splits a CSV column into two named columns cleanly', () => {
  const s = 'email | "@" -> user, domain\\n---\\nemail,id\\nada@example.invalid,1';
  assert.equal(run(s), 'user,domain,id\\nada,example.invalid,1');
});`
  },
  {
    rank: 855, id: 'csv-quote-all', name: 'CSV quote / unquote fields', category: 'Data & Web', icon: 'table',
    libs: ['csv'],
    description: 'Wrap every CSV cell in RFC 4180 double quotes or strip unnecessary quotes.',
    tags: 'csv quote all unquote minimal rfc4180 format table',
    maxInputBytes: 400000, code: true,
    sample: 'id,name,city\n1,Ada,"London, UK"\n2,"Lin",Berlin',
    modes: ['Quote every field', 'Minimal quoting (only when needed)', 'Quote non-numeric fields only'],
    placeholder: 'Paste CSV rows…',
    body: `
  function run(input, mode = 'Quote every field') {
    assertInput(input);
    const clean = input.replace(/^\\uFEFF/, '').trim();
    if (!clean) return '';
    const rows = parseDelim(clean, ',');
    const fmt = v => {
      const s = String(v ?? '');
      if (mode.startsWith('Minimal')) return escCsv(s);
      if (mode.startsWith('Quote non-numeric') && /^-?(?:0|[1-9]\\d*)(?:\\.\\d+)?$/.test(s.trim())) return s.trim();
      return '"' + s.replace(/"/g, '""') + '"';
    };
    return assertOutput(rows.map(r => r.map(fmt).join(',')).join('\\n'));
  }`,
    tests: `
test('quotes all CSV cells, non-numeric cells, or minimizes quotes cleanly', () => {
  assert.equal(run('a,1\\n"b",2', 'Quote every field'), '"a","1"\\n"b","2"');
  assert.equal(run('"a","1"', 'Minimal quoting (only when needed)'), 'a,1');
  assert.equal(run('a,1', 'Quote non-numeric fields only'), '"a",1');
});`
  },
  {
    rank: 856, id: 'tsv-to-csv', name: 'TSV to CSV converter', category: 'Data & Web', icon: 'table',
    libs: ['csv'],
    description: 'Convert tab-separated (TSV) spreadsheet pastes into RFC 4180 CSV cleanly.',
    tags: 'tsv csv tab separated excel paste spreadsheet convert',
    maxInputBytes: 400000, code: true,
    sample: 'name\trole\tcity\nAda\tEngineer\tLondon, UK\nLin\tArchitect\tNew York, NY',
    modes: ['TSV to CSV', 'TSV to Semicolon CSV (EU Excel)'],
    placeholder: 'Paste tab-separated (TSV) rows…',
    body: `
  function run(input, mode = 'TSV to CSV') {
    assertInput(input);
    const clean = input.replace(/^\\uFEFF/, '').trim();
    if (!clean) return '';
    const sep = mode.includes('Semicolon') ? ';' : ',';
    const rows = parseDelim(clean, '\\t');
    return assertOutput(rows.map(r => r.map(c => escCsv(c, sep)).join(sep)).join('\\n'));
  }`,
    tests: `
test('converts TSV to RFC 4180 comma or semicolon CSV', () => {
  assert.equal(run('a\\tb\\n1,2\\t3'), 'a,b\\n"1,2",3');
  assert.equal(run('a\\tb\\n1\\t2', 'TSV to Semicolon CSV (EU Excel)'), 'a;b\\n1;2');
});`
  },
  {
    rank: 857, id: 'psv-to-csv', name: 'Pipe-delimited (PSV) to CSV', category: 'Data & Web', icon: 'table',
    libs: ['csv'],
    description: 'Convert pipe-separated (PSV) files and SQL CLI tables into RFC 4180 CSV or TSV.',
    tags: 'psv pipe delimited csv tsv sql table convert',
    maxInputBytes: 400000, code: true,
    sample: 'id | name | city\n1 | Ada | London, UK\n2 | Lin | Berlin',
    modes: ['PSV to CSV (trim cells)', 'PSV to TSV', 'CSV to PSV'],
    placeholder: 'Paste pipe-separated (|) rows…',
    body: `
  function run(input, mode = 'PSV to CSV (trim cells)') {
    assertInput(input);
    const clean = input.replace(/^\\uFEFF/, '').trim();
    if (!clean) return '';
    if (mode === 'CSV to PSV') {
      return assertOutput(parseDelim(clean, ',').map(r => r.map(c => String(c).replace(/\\|/g, '/')).join(' | ')).join('\\n'));
    }
    const rows = parseDelim(clean, '|').map(r => r.map(c => c.trim()));
    if (mode === 'PSV to TSV') return assertOutput(rows.map(r => r.map(c => c.replace(/[\\t\\r\\n]+/g, ' ')).join('\\t')).join('\\n'));
    return assertOutput(rows.map(r => r.map(c => escCsv(c)).join(',')).join('\\n'));
  }`,
    tests: `
test('converts pipe-delimited tables to CSV/TSV and back', () => {
  assert.equal(run('a | b\\n1,2 | 3'), 'a,b\\n"1,2",3');
  assert.equal(run('a,b\\n1,2', 'CSV to PSV'), 'a | b\\n1 | 2');
});`
  },
  {
    rank: 858, id: 'json-to-html-table', name: 'JSON to HTML table', category: 'Data & Web', icon: 'code',
    libs: ['proto', 'html'],
    description: 'Render a JSON array of objects as safely HTML-escaped semantic <table> markup.',
    tags: 'json html table thead tbody escape convert markup',
    maxInputBytes: 400000, code: true,
    sample: '[{"tool":"JSON Format","tier":0},{"tool":"XML Minify","tier":3}]',
    modes: ['Pretty HTML <table>', 'Compact HTML <table>'],
    placeholder: 'Paste a JSON array of objects…',
    body: `
  function run(input, mode = 'Pretty HTML <table>') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    if (!Array.isArray(data) || !data.length) throw new Error('Provide a non-empty JSON array of objects.');
    checkSafe(data);
    const cols = [...new Set(data.flatMap(r => (r && typeof r === 'object' && !Array.isArray(r)) ? Object.keys(r) : []))];
    if (!cols.length) throw new Error('Array elements must be objects with keys.');
    const fmtVal = v => v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    const head = '  <thead><tr>' + cols.map(c => '<th>' + escHtml(c) + '</th>').join('') + '</tr></thead>';
    const body = data.map(r => '    <tr>' + cols.map(c => '<td>' + escHtml(fmtVal(r?.[c])) + '</td>').join('') + '</tr>');
    const lines = ['<table>', head, '  <tbody>', ...body, '  </tbody>', '</table>'];
    return assertOutput(mode.startsWith('Compact') ? lines.map(l => l.trim()).join('') : lines.join('\\n'));
  }`,
    tests: `
test('converts JSON array to HTML-escaped table and blocks prototype keys', () => {
  const html = run('[{"name":"<b>Ada</b>","id":1}]');
  assert.ok(html.includes('<td>&lt;b&gt;Ada&lt;/b&gt;</td>'));
  assert.throws(() => run('[{"__proto__":{"x":1}}]'), /Unsafe key/);
});`
  },
  {
    rank: 859, id: 'json-to-sql-insert', name: 'JSON to SQL INSERT generator', category: 'Data & Web', icon: 'code',
    libs: ['proto'],
    description: 'Generate escaped SQL INSERT INTO statements from a JSON object or array.',
    tags: 'json sql insert table database seed query export',
    maxInputBytes: 400000, code: true,
    sample: '[{"id":1,"name":"Ada O\'Brien","active":true},{"id":2,"name":"Lin","active":false}]',
    modes: ['Individual INSERT statements', 'Single multi-row INSERT'],
    placeholder: 'Paste a JSON array of objects (optional line 1: table_name + ---)…',
    body: `
  const qId = s => '"' + (String(s).replace(/[^A-Za-z0-9_]/g, '_') || 'col') + '"';
  const qVal = v => {
    if (v === null || v === undefined) return 'NULL';
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    if (typeof v === 'number' && Number.isFinite(v)) return String(v);
    const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
    return "'" + s.replace(/'/g, "''") + "'";
  };
  function run(input, mode = 'Individual INSERT statements') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n').trim();
    const sep = norm.indexOf('\\n---\\n');
    const tbl = qId(sep !== -1 ? norm.slice(0, sep).trim() : 'records');
    let data;
    try { data = JSON.parse(sep !== -1 ? norm.slice(sep + 5) : norm); } catch { throw new Error('Invalid JSON.'); }
    const arr = Array.isArray(data) ? data : [data];
    if (!arr.length || !arr.every(x => x && typeof x === 'object' && !Array.isArray(x))) throw new Error('Provide a JSON object or array of objects.');
    checkSafe(arr);
    const cols = [...new Set(arr.flatMap(o => Object.keys(o)))];
    const colSql = '(' + cols.map(qId).join(', ') + ')';
    if (mode.includes('multi-row')) {
      return assertOutput('INSERT INTO ' + tbl + ' ' + colSql + ' VALUES\\n' + arr.map(r => '  (' + cols.map(c => qVal(r[c])).join(', ') + ')').join(',\\n') + ';');
    }
    return assertOutput(arr.map(r => 'INSERT INTO ' + tbl + ' ' + colSql + ' VALUES (' + cols.map(c => qVal(r[c])).join(', ') + ');').join('\\n'));
  }`,
    tests: `
test('generates escaped SQL INSERTs from JSON and blocks prototype pollution', () => {
  const sql = run(JSON.stringify([{ id: 1, name: "O'Reilly", ok: true }]));
  assert.ok(sql.includes('INSERT INTO "records" ("id", "name", "ok") VALUES (1,'));
  assert.ok(sql.includes("'O''Reilly', TRUE);"));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 860, id: 'json-to-env', name: 'JSON to .env converter', category: 'Data & Web', icon: 'code',
    libs: ['proto'],
    description: 'Flatten nested JSON configs into UPPER_SNAKE .env KEY=VALUE lines.',
    tags: 'json env dotenv config variables export flatten',
    maxInputBytes: 250000, code: true,
    sample: '{"app":{"name":"MMT Hub","port":8080,"offline":true},"tags":["fast","local"]}',
    modes: ['.env (UPPER_SNAKE_CASE)', 'Shell export KEY=VALUE'],
    placeholder: 'Paste a JSON config object…',
    body: `
  const envKey = s => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase() || 'KEY';
  const envVal = v => {
    const s = Array.isArray(v) ? v.join(',') : String(v ?? '');
    return /[\\s#"'\\\\$]/.test(s) ? JSON.stringify(s) : s;
  };
  function walk(obj, pre, d, out) {
    if (d > 16) throw new Error('Nesting exceeds 16 levels.');
    for (const k of Object.keys(obj)) {
      assertSafeKey(k);
      const nk = pre ? pre + '_' + envKey(k) : envKey(k);
      const v = obj[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, nk, d + 1, out);
      else out.push([nk, envVal(v)]);
    }
  }
  function run(input, mode = '.env (UPPER_SNAKE_CASE)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Provide a JSON object.');
    const pairs = [];
    walk(data, '', 0, pairs);
    const pre = mode.startsWith('Shell') ? 'export ' : '';
    return assertOutput(pairs.map(([k, v]) => pre + k + '=' + v).join('\\n'));
  }`,
    tests: `
test('flattens JSON objects into UPPER_SNAKE .env lines', () => {
  assert.equal(run('{"db":{"port":5432,"name":"my db"}}'), 'DB_PORT=5432\\nDB_NAME="my db"');
  assert.throws(() => run('{"__proto__":{"x":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 861, id: 'json-to-php-array', name: 'JSON to PHP array', category: 'Data & Web', icon: 'code',
    libs: ['proto'],
    description: 'Convert JSON payloads into short-syntax [...] or legacy array(...) PHP code.',
    tags: 'json php array codegen associative syntax convert',
    maxInputBytes: 250000, code: true,
    sample: '{"name":"MMT","offline":true,"tiers":[0,1,2,3],"meta":{"nullVal":null}}',
    modes: ['Short syntax ([...])', 'Legacy syntax (array(...))'],
    placeholder: 'Paste JSON to convert to a PHP array…',
    body: `
  const phpStr = s => "'" + String(s).replace(/\\\\/g, '\\\\\\\\').replace(/'/g, "\\\\'") + "'";
  function emit(v, lvl, legacy, d) {
    if (d > 32) throw new Error('Nesting exceeds 32 levels.');
    if (v === null) return 'null';
    if (typeof v === 'boolean' || typeof v === 'number') return String(v);
    if (typeof v === 'string') return phpStr(v);
    const o = legacy ? 'array(' : '[', c = legacy ? ')' : ']';
    const pad = '  '.repeat(lvl), inPad = '  '.repeat(lvl + 1);
    if (Array.isArray(v)) {
      if (!v.length) return o + c;
      return o + '\\n' + v.map(x => inPad + emit(x, lvl + 1, legacy, d + 1)).join(',\\n') + '\\n' + pad + c;
    }
    const ks = Object.keys(v);
    if (!ks.length) return o + c;
    return o + '\\n' + ks.map(k => { assertSafeKey(k); return inPad + phpStr(k) + ' => ' + emit(v[k], lvl + 1, legacy, d + 1); }).join(',\\n') + '\\n' + pad + c;
  }
  function run(input, mode = 'Short syntax ([...])') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    return assertOutput(emit(data, 0, mode.startsWith('Legacy'), 0) + ';');
  }`,
    tests: `
test('generates short and legacy PHP arrays from JSON safely', () => {
  const php = run('{"a":"o\\'k","b":[1,null]}');
  assert.ok(php.includes("'a' => 'o\\\\'k'"));
  assert.ok(run('{"a":1}', 'Legacy syntax (array(...))').startsWith('array('));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 862, id: 'json-to-python-dict', name: 'JSON to Python dict literal', category: 'Data & Web', icon: 'code',
    libs: ['proto'],
    description: 'Convert JSON into valid Python dict/list literals (True, False, None).',
    tags: 'json python dict literal true false none codegen',
    maxInputBytes: 250000, code: true,
    sample: '{"name":"MMT","offline":true,"errors":null,"counts":[50,200,350,400]}',
    modes: ['Pretty Python literal', 'Compact Python literal'],
    placeholder: 'Paste JSON to convert to a Python dict/list…',
    body: `
  function emit(v, lvl, pretty, d) {
    if (d > 32) throw new Error('Nesting exceeds 32 levels.');
    if (v === null) return 'None';
    if (typeof v === 'boolean') return v ? 'True' : 'False';
    if (typeof v === 'number' || typeof v === 'string') return JSON.stringify(v);
    const nl = pretty ? '\\n' : '', pad = pretty ? '    '.repeat(lvl) : '', inPad = pretty ? '    '.repeat(lvl + 1) : '';
    const sep = pretty ? ',\\n' : ', ';
    if (Array.isArray(v)) {
      if (!v.length) return '[]';
      return '[' + nl + v.map(x => inPad + emit(x, lvl + 1, pretty, d + 1)).join(sep) + nl + pad + ']';
    }
    const ks = Object.keys(v);
    if (!ks.length) return '{}';
    return '{' + nl + ks.map(k => { assertSafeKey(k); return inPad + JSON.stringify(k) + ': ' + emit(v[k], lvl + 1, pretty, d + 1); }).join(sep) + nl + pad + '}';
  }
  function run(input, mode = 'Pretty Python literal') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    return assertOutput(emit(data, 0, !mode.startsWith('Compact'), 0));
  }`,
    tests: `
test('converts JSON booleans and nulls to Python True/False/None literals', () => {
  assert.equal(run('{"a":true,"b":false,"c":null}', 'Compact Python literal'), '{"a": True, "b": False, "c": None}');
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 863, id: 'json-to-go-struct', name: 'JSON to Go struct', category: 'Data & Web', icon: 'code',
    libs: ['proto'],
    description: 'Infer Go struct definitions with `json:"..."` tags from sample JSON locally.',
    tags: 'json go golang struct tags codegen schema types',
    maxInputBytes: 250000, code: true,
    sample: '{"user_id":42,"name":"Ada","score":98.5,"active":true,"tags":["go","offline"]}',
    modes: ['Go struct with json tags', 'Go struct with omitempty'],
    placeholder: 'Paste a JSON object or array…',
    body: `
  const pascal = s => { const out = s.replace(/[^A-Za-z0-9]+/g, ' ').trim().split(/\\s+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('') || 'Item'; return /^[0-9]/.test(out) ? 'F' + out : out; };
  function run(input, mode = 'Go struct with json tags') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const omit = mode.includes('omitempty') ? ',omitempty' : '';
    const defs = [], used = new Set();
    const uniq = b => { let n = pascal(b), i = 2; while (used.has(n)) n = pascal(b) + i++; used.add(n); return n; };
    function infer(v, hint, d) {
      if (d > 32) throw new Error('Nesting exceeds 32 levels.');
      if (v === null) return 'any';
      if (typeof v === 'boolean') return 'bool';
      if (typeof v === 'string') return 'string';
      if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float64';
      if (Array.isArray(v)) return '[]' + (v.length ? infer(v[0], hint.replace(/s$/i, '') || 'Item', d + 1) : 'any');
      const name = uniq(hint);
      const fields = Object.keys(v).map(k => {
        assertSafeKey(k);
        return '\\t' + pascal(k) + ' ' + infer(v[k], k, d + 1) + ' \`json:"' + k + omit + '"\`';
      });
      defs.push('type ' + name + ' struct {\\n' + fields.join('\\n') + '\\n}');
      return name;
    }
    const rootT = infer(data, 'Root', 0);
    if (!defs.length) return 'type Root ' + rootT;
    return assertOutput(defs.reverse().join('\\n\\n'));
  }`,
    tests: `
test('infers Go struct definitions with json tags safely', () => {
  const go = run('{"user_id":1,"rate":1.5,"ok":true}');
  assert.ok(go.includes('type Root struct'));
  assert.ok(go.includes('UserId int \`json:"user_id"\`'));
  assert.ok(go.includes('Rate float64'));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 864, id: 'json-to-rust-struct', name: 'JSON to Rust serde struct', category: 'Data & Web', icon: 'code',
    libs: ['proto'],
    description: 'Generate Rust structs with #[derive(Serialize, Deserialize)] from sample JSON.',
    tags: 'json rust struct serde derive codegen types',
    maxInputBytes: 250000, code: true,
    sample: '{"userId":42,"name":"Ada","score":98.5,"active":true,"tags":["rust"]}',
    modes: ['Rust serde struct', 'Rust serde + camelCase rename'],
    placeholder: 'Paste a JSON object or array…',
    body: `
  const pascal = s => { const out = s.replace(/[^A-Za-z0-9]+/g, ' ').trim().split(/\\s+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('') || 'Item'; return /^[0-9]/.test(out) ? 'T' + out : out; };
  const snake = s => { const out = s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase() || 'field'; return /^(?:type|match|ref|mod|fn|in|self|super|loop)$/.test(out) ? 'r#' + out : (/^[0-9]/.test(out) ? 'f_' + out : out); };
  function run(input, mode = 'Rust serde struct') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const defs = [], used = new Set();
    const uniq = b => { let n = pascal(b), i = 2; while (used.has(n)) n = pascal(b) + i++; used.add(n); return n; };
    function infer(v, hint, d) {
      if (d > 32) throw new Error('Nesting exceeds 32 levels.');
      if (v === null) return 'Option<serde_json::Value>';
      if (typeof v === 'boolean') return 'bool';
      if (typeof v === 'string') return 'String';
      if (typeof v === 'number') return Number.isInteger(v) ? 'i64' : 'f64';
      if (Array.isArray(v)) return 'Vec<' + (v.length ? infer(v[0], hint.replace(/s$/i, '') || 'Item', d + 1) : 'serde_json::Value') + '>';
      const name = uniq(hint);
      const fields = Object.keys(v).map(k => {
        assertSafeKey(k);
        const fn = snake(k);
        const ren = fn !== k && !mode.includes('camelCase') ? '    #[serde(rename = "' + k + '")]\\n' : '';
        return ren + '    pub ' + fn + ': ' + infer(v[k], k, d + 1) + ',';
      });
      const attr = '#[derive(Debug, Clone, Serialize, Deserialize)]' + (mode.includes('camelCase') ? '\\n#[serde(rename_all = "camelCase")]' : '');
      defs.push(attr + '\\npub struct ' + name + ' {\\n' + fields.join('\\n') + '\\n}');
      return name;
    }
    const rootT = infer(data, 'Root', 0);
    if (!defs.length) return 'pub type Root = ' + rootT + ';';
    return assertOutput('use serde::{Deserialize, Serialize};\\n\\n' + defs.reverse().join('\\n\\n'));
  }`,
    tests: `
test('generates Rust serde structs with rename attributes safely', () => {
  const rs = run('{"userId":7,"type":"a","vals":[1]}');
  assert.ok(rs.includes('pub struct Root'));
  assert.ok(rs.includes('pub user_id: i64,'));
  assert.ok(rs.includes('pub r#type: String,'));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 865, id: 'json-to-java-record', name: 'JSON to Java record', category: 'Data & Web', icon: 'code',
    libs: ['proto'],
    description: 'Infer immutable Java 17+ record declarations from sample JSON payloads.',
    tags: 'json java record dto pojo codegen jackson types',
    maxInputBytes: 250000, code: true,
    sample: '{"id":10,"name":"Ada","score":99.5,"active":true,"tags":["java"]}',
    modes: ['Java 17+ records', 'Java records with @JsonProperty'],
    placeholder: 'Paste a JSON object or array…',
    body: `
  const pascal = s => { const out = s.replace(/[^A-Za-z0-9]+/g, ' ').trim().split(/\\s+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('') || 'Item'; return /^[0-9]/.test(out) ? 'R' + out : out; };
  const camel = s => { const p = pascal(s); return p[0].toLowerCase() + p.slice(1); };
  function run(input, mode = 'Java 17+ records') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const jp = mode.includes('@JsonProperty');
    const defs = [], used = new Set();
    const uniq = b => { let n = pascal(b), i = 2; while (used.has(n)) n = pascal(b) + i++; used.add(n); return n; };
    function infer(v, hint, d) {
      if (d > 32) throw new Error('Nesting exceeds 32 levels.');
      if (v === null) return 'Object';
      if (typeof v === 'boolean') return 'boolean';
      if (typeof v === 'string') return 'String';
      if (typeof v === 'number') return Number.isInteger(v) ? 'long' : 'double';
      if (Array.isArray(v)) {
        const el = v.length ? infer(v[0], hint.replace(/s$/i, '') || 'Item', d + 1) : 'Object';
        const boxed = { long: 'Long', double: 'Double', boolean: 'Boolean' }[el] || el;
        return 'List<' + boxed + '>';
      }
      const name = uniq(hint);
      const args = Object.keys(v).map(k => {
        assertSafeKey(k);
        const fn = camel(k);
        const ann = jp ? '@JsonProperty("' + k + '") ' : '';
        return '    ' + ann + infer(v[k], k, d + 1) + ' ' + fn;
      });
      defs.push('public record ' + name + '(\\n' + args.join(',\\n') + '\\n) {}');
      return name;
    }
    const rootT = infer(data, 'Root', 0);
    if (!defs.length) return '// Root type: ' + rootT;
    return assertOutput(defs.reverse().join('\\n\\n'));
  }`,
    tests: `
test('infers Java 17 records with boxed List generics and @JsonProperty', () => {
  const j = run('{"id":1,"nums":[1,2]}', 'Java records with @JsonProperty');
  assert.ok(j.includes('public record Root('));
  assert.ok(j.includes('@JsonProperty("nums") List<Long> nums'));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 866, id: 'json-to-zod-schema', name: 'JSON to Zod schema', category: 'Data & Web', icon: 'code',
    libs: ['proto'],
    description: 'Generate TypeScript Zod validation schemas (z.object, z.string, etc.) from JSON.',
    tags: 'json zod schema typescript validation codegen runtime',
    maxInputBytes: 250000, code: true,
    sample: '{"id":1,"email":"ada@example.invalid","url":"https://example.invalid","active":true,"tags":["ts"]}',
    modes: ['Zod schema + inferred type', 'Zod schema (strict)'],
    placeholder: 'Paste a sample JSON payload…',
    body: `
  function zType(v, lvl, strict, d) {
    if (d > 32) throw new Error('Nesting exceeds 32 levels.');
    if (v === null) return 'z.null()';
    if (typeof v === 'boolean') return 'z.boolean()';
    if (typeof v === 'number') return Number.isInteger(v) ? 'z.number().int()' : 'z.number()';
    if (typeof v === 'string') {
      if (/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(v)) return 'z.string().email()';
      if (/^https?:\\/\\/[^\\s]+$/i.test(v)) return 'z.string().url()';
      return 'z.string()';
    }
    if (Array.isArray(v)) return 'z.array(' + (v.length ? zType(v[0], lvl, strict, d + 1) : 'z.unknown()') + ')';
    const pad = '  '.repeat(lvl), inPad = '  '.repeat(lvl + 1);
    const props = Object.keys(v).map(k => {
      assertSafeKey(k);
      const ks = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
      return inPad + ks + ': ' + zType(v[k], lvl + 1, strict, d + 1) + ',';
    });
    return 'z.object({\\n' + props.join('\\n') + '\\n' + pad + '})' + (strict ? '.strict()' : '');
  }
  function run(input, mode = 'Zod schema + inferred type') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const strict = mode.includes('strict');
    const body = zType(data, 0, strict, 0);
    return assertOutput('import { z } from "zod";\\n\\nexport const rootSchema = ' + body + ';\\n\\nexport type Root = z.infer<typeof rootSchema>;');
  }`,
    tests: `
test('generates Zod validation schemas with email/url refinements safely', () => {
  const z = run('{"id":1,"email":"a@example.invalid","ok":true}', 'Zod schema (strict)');
  assert.ok(z.includes('z.number().int()'));
  assert.ok(z.includes('z.string().email()'));
  assert.ok(z.includes('.strict()'));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 867, id: 'json-to-graphql-sdl', name: 'JSON to GraphQL SDL types', category: 'Data & Web', icon: 'code',
    libs: ['proto'],
    description: 'Infer GraphQL Schema Definition Language (type / input) definitions from JSON.',
    tags: 'json graphql sdl schema type input codegen api',
    maxInputBytes: 250000, code: true,
    sample: '{"id":1,"title":"MMT","rating":4.9,"offline":true,"tags":["api"]}',
    modes: ['GraphQL type definitions', 'GraphQL input definitions'],
    placeholder: 'Paste a sample JSON object…',
    body: `
  const pascal = s => { const out = s.replace(/[^A-Za-z0-9]+/g, ' ').trim().split(/\\s+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('') || 'Item'; return /^[0-9]/.test(out) ? 'G' + out : out; };
  function run(input, mode = 'GraphQL type definitions') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const kw = mode.includes('input') ? 'input' : 'type';
    const defs = [], used = new Set();
    const uniq = b => { let n = pascal(b), i = 2; while (used.has(n)) n = pascal(b) + i++; used.add(n); return n; };
    function infer(v, hint, d) {
      if (d > 32) throw new Error('Nesting exceeds 32 levels.');
      if (v === null) return 'String';
      if (typeof v === 'boolean') return 'Boolean!';
      if (typeof v === 'string') return 'String!';
      if (typeof v === 'number') return Number.isInteger(v) ? 'Int!' : 'Float!';
      if (Array.isArray(v)) return '[' + (v.length ? infer(v[0], hint.replace(/s$/i, '') || 'Item', d + 1) : 'String') + ']!';
      const name = uniq(hint);
      const fields = Object.keys(v).map(k => { assertSafeKey(k); return '  ' + k.replace(/[^A-Za-z0-9_]/g, '_') + ': ' + infer(v[k], k, d + 1); });
      defs.push(kw + ' ' + name + ' {\\n' + fields.join('\\n') + '\\n}');
      return name + '!';
    }
    infer(data, 'Root', 0);
    return assertOutput(defs.reverse().join('\\n\\n') || 'scalar JSON');
  }`,
    tests: `
test('infers GraphQL SDL type and input definitions cleanly', () => {
  const g = run('{"id":1,"score":4.5,"ok":true}');
  assert.ok(g.includes('type Root {'));
  assert.ok(g.includes('id: Int!'));
  assert.ok(g.includes('score: Float!'));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 868, id: 'json-array-dedupe', name: 'JSON array deduplicator', category: 'Data & Web', icon: 'braces',
    libs: ['proto'],
    description: 'Deduplicate primitives or objects in a JSON array by deep value or key field.',
    tags: 'json array dedupe unique objects primitives clean',
    maxInputBytes: 400000, code: true,
    sample: '[{"id":1,"name":"Ada"},{"id":2,"name":"Lin"},{"id":1,"name":"Ada"}]',
    modes: ['Deep-equal deduplication', 'Dedupe by "id" field'],
    placeholder: 'Paste a JSON array (optional line 1: keyName + ---)…',
    body: `
  function canon(v, d = 0) {
    if (d > 32) throw new Error('Nesting exceeds 32 levels.');
    if (!v || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(x => canon(x, d + 1)).join(',') + ']';
    const ks = Object.keys(v).sort();
    return '{' + ks.map(k => { assertSafeKey(k); return JSON.stringify(k) + ':' + canon(v[k], d + 1); }).join(',') + '}';
  }
  function run(input, mode = 'Deep-equal deduplication') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n').trim();
    const sep = norm.indexOf('\\n---\\n');
    const customKey = sep !== -1 ? norm.slice(0, sep).trim() : (mode.includes('"id"') ? 'id' : '');
    if (customKey) assertSafeKey(customKey);
    let arr;
    try { arr = JSON.parse(sep !== -1 ? norm.slice(sep + 5) : norm); } catch { throw new Error('Invalid JSON.'); }
    if (!Array.isArray(arr)) throw new Error('Root JSON must be an array.');
    const seen = new Set(), out = [];
    for (const item of arr) {
      const k = customKey && item && typeof item === 'object' && !Array.isArray(item)
        ? JSON.stringify(item[customKey])
        : canon(item);
      if (!seen.has(k)) { seen.add(k); out.push(item); }
    }
    return assertOutput(JSON.stringify(out, null, 2));
  }`,
    tests: `
test('deduplicates JSON arrays by deep canonical equality or key field', () => {
  assert.deepEqual(JSON.parse(run('[{"b":2,"a":1},{"a":1,"b":2}]')), [{ b: 2, a: 1 }]);
  assert.deepEqual(JSON.parse(run('[{"id":1,"v":"a"},{"id":1,"v":"b"}]', 'Dedupe by "id" field')), [{ id: 1, v: 'a' }]);
  assert.throws(() => run('__proto__\\n---\\n[]'), /Unsafe key/);
});`
  },
  {
    rank: 869, id: 'json-array-sort', name: 'JSON array sorter', category: 'Data & Web', icon: 'braces',
    libs: ['proto'],
    description: 'Sort a JSON array of primitives or objects by property name ascending or descending.',
    tags: 'json array sort order key property numeric ascending',
    maxInputBytes: 400000, code: true,
    sample: 'score\n---\n[{"name":"Lin","score":92},{"name":"Ada","score":100},{"name":"Sam","score":85}]',
    modes: ['Ascending', 'Descending'],
    placeholder: 'Optional line 1: key name + "---", then JSON array…',
    body: `
  const cmp = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare;
  function run(input, mode = 'Ascending') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n').trim();
    const sep = norm.indexOf('\\n---\\n');
    const key = sep !== -1 ? norm.slice(0, sep).trim() : '';
    if (key) assertSafeKey(key);
    let arr;
    try { arr = JSON.parse(sep !== -1 ? norm.slice(sep + 5) : norm); } catch { throw new Error('Invalid JSON.'); }
    if (!Array.isArray(arr)) throw new Error('Root JSON must be an array.');
    checkSafe(arr);
    const desc = mode === 'Descending';
    const sorted = arr.slice().sort((a, b) => {
      const av = key && a && typeof a === 'object' ? a[key] : a;
      const bv = key && b && typeof b === 'object' ? b[key] : b;
      const d = (typeof av === 'number' && typeof bv === 'number') ? av - bv : cmp(String(av ?? ''), String(bv ?? ''));
      return desc ? -d : d;
    });
    return assertOutput(JSON.stringify(sorted, null, 2));
  }`,
    tests: `
test('sorts JSON arrays of primitives and objects ascending and descending', () => {
  assert.deepEqual(JSON.parse(run('n\\n---\\n[{"n":3},{"n":1},{"n":2}]')), [{ n: 1 }, { n: 2 }, { n: 3 }]);
  assert.deepEqual(JSON.parse(run('[3,1,2]', 'Descending')), [3, 2, 1]);
  assert.throws(() => run('__proto__\\n---\\n[]'), /Unsafe key/);
});`
  },
  {
    rank: 870, id: 'json-array-chunk', name: 'JSON array chunker', category: 'Data & Web', icon: 'braces',
    libs: ['proto'],
    description: 'Split a JSON array into fixed-size batch sub-arrays for API pagination or sharding.',
    tags: 'json array chunk batch partition split paginate',
    maxInputBytes: 400000, code: true,
    sample: '2\n---\n[1, 2, 3, 4, 5]',
    modes: ['Chunk by N items (line 1 + ---)', 'Chunks of 5', 'Chunks of 10'],
    placeholder: 'Line 1: chunk size N, Line 2: ---, Lines below: JSON array…',
    body: `
  function run(input, mode = 'Chunk by N items (line 1 + ---)') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n').trim();
    const sep = norm.indexOf('\\n---\\n');
    let n = mode.includes('10') ? 10 : mode.includes('5') ? 5 : 2;
    let jsonText = norm;
    if (sep !== -1) {
      if (mode.includes('N items')) n = Number(norm.slice(0, sep).trim());
      jsonText = norm.slice(sep + 5);
    }
    if (!Number.isInteger(n) || n < 1 || n > 100000) throw new Error('Chunk size N must be a whole number >= 1.');
    let arr;
    try { arr = JSON.parse(jsonText); } catch { throw new Error('Invalid JSON array.'); }
    if (!Array.isArray(arr)) throw new Error('Root JSON must be an array.');
    checkSafe(arr);
    const chunks = [];
    for (let i = 0; i < arr.length; i += n) chunks.push(arr.slice(i, i + n));
    return assertOutput(JSON.stringify(chunks, null, 2));
  }`,
    tests: `
test('splits JSON arrays into fixed-size chunks safely', () => {
  assert.deepEqual(JSON.parse(run('2\\n---\\n[1,2,3,4,5]')), [[1, 2], [3, 4], [5]]);
  assert.throws(() => run('0\\n---\\n[1]'), /whole number >= 1/);
});`
  },
  {
    rank: 871, id: 'json-null-strip', name: 'JSON null & empty stripper', category: 'Data & Web', icon: 'braces',
    libs: ['proto'],
    description: 'Recursively prune null values, empty strings, and empty objects/arrays from JSON.',
    tags: 'json strip null empty prune compact clean payload',
    maxInputBytes: 400000, code: true,
    sample: '{"name":"MMT","note":null,"empty":"","nested":{"a":1,"b":null,"emptyObj":{}},"list":[1,null,2]}',
    modes: ['Strip null values only', 'Strip nulls, empty strings & empty containers'],
    placeholder: 'Paste JSON to prune nulls or empty fields…',
    body: `
  function prune(v, deep, d) {
    if (d > 32) throw new Error('Nesting exceeds 32 levels.');
    if (Array.isArray(v)) {
      const a = [];
      for (const x of v) {
        if (x === null || (deep && x === '')) continue;
        const p = prune(x, deep, d + 1);
        if (deep && p && typeof p === 'object' && (Array.isArray(p) ? !p.length : !Object.keys(p).length)) continue;
        a.push(p);
      }
      return a;
    }
    if (v && typeof v === 'object') {
      const o = Object.create(null);
      for (const k of Object.keys(v)) {
        assertSafeKey(k);
        const raw = v[k];
        if (raw === null || (deep && raw === '')) continue;
        const p = prune(raw, deep, d + 1);
        if (deep && p && typeof p === 'object' && (Array.isArray(p) ? !p.length : !Object.keys(p).length)) continue;
        Object.defineProperty(o, k, { value: p, enumerable: true, writable: true, configurable: true });
      }
      return o;
    }
    return v;
  }
  function run(input, mode = 'Strip null values only') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    return assertOutput(JSON.stringify(prune(data, mode.includes('empty'), 0), null, 2));
  }`,
    tests: `
test('recursively strips null and empty values from JSON safely', () => {
  assert.deepEqual(JSON.parse(run('{"a":1,"b":null,"c":[1,null]}')), { a: 1, c: [1] });
  assert.deepEqual(JSON.parse(run('{"a":1,"e":"","o":{"x":null}}', 'Strip nulls, empty strings & empty containers')), { a: 1 });
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 872, id: 'json-string-to-obj', name: 'Double-encoded JSON unwrapper', category: 'Data & Web', icon: 'braces',
    libs: ['proto'],
    description: 'Unwrap double- or triple-stringified JSON strings back into pretty formatted JSON.',
    tags: 'json stringified unwrap parse double encoded escape log',
    maxInputBytes: 400000, code: true,
    sample: '"{\\"event\\":\\"login\\",\\"ok\\":true,\\"nested\\":\\"{\\\\\\"k\\\\\\":1}\\"}"',
    modes: ['Unwrap stringified JSON (recursively)', 'Wrap JSON as escaped string'],
    placeholder: 'Paste a double-encoded JSON string ("{\\"a\\":1}")…',
    body: `
  function unwrapDeep(v, d = 0) {
    if (d > 16) throw new Error('Unwrap depth exceeds 16 levels.');
    if (typeof v === 'string') {
      const t = v.trim();
      if ((t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']')) || (t.startsWith('"') && t.endsWith('"'))) {
        try { return unwrapDeep(JSON.parse(t), d + 1); } catch { return v; }
      }
      return v;
    }
    if (Array.isArray(v)) return v.map(x => unwrapDeep(x, d + 1));
    if (v && typeof v === 'object') {
      const o = Object.create(null);
      for (const k of Object.keys(v)) {
        assertSafeKey(k);
        Object.defineProperty(o, k, { value: unwrapDeep(v[k], d + 1), enumerable: true, writable: true, configurable: true });
      }
      return o;
    }
    return v;
  }
  function run(input, mode = 'Unwrap stringified JSON (recursively)') {
    assertInput(input);
    const trimmed = input.trim();
    if (!trimmed) return '';
    if (mode.startsWith('Wrap')) {
      let parsed;
      try { parsed = JSON.parse(trimmed); } catch { throw new Error('Invalid JSON.'); }
      return assertOutput(JSON.stringify(JSON.stringify(parsed)));
    }
    let cur;
    try { cur = JSON.parse(trimmed); } catch { throw new Error('Invalid JSON string.'); }
    return assertOutput(JSON.stringify(unwrapDeep(cur, 0), null, 2));
  }`,
    tests: `
test('unwraps double-encoded JSON strings recursively and wraps back cleanly', () => {
  const dbl = JSON.stringify(JSON.stringify({ a: 1, inner: JSON.stringify({ b: 2 }) }));
  assert.deepEqual(JSON.parse(run(dbl)), { a: 1, inner: { b: 2 } });
  assert.equal(run('{"a":1}', 'Wrap JSON as escaped string'), JSON.stringify('{"a":1}'));
});`
  },
  {
    rank: 873, id: 'json-validate-strict', name: 'Strict RFC 8259 JSON validator', category: 'Data & Web', icon: 'braces',
    libs: ['proto'],
    description: 'Validate strict RFC 8259 JSON, detect duplicate object keys, and flag proto keys.',
    tags: 'json validate strict rfc8259 duplicate keys lint audit',
    maxInputBytes: 400000, code: true,
    sample: '{"name":"MMT","version":6,"offline":true}',
    modes: ['Strict RFC 8259 audit', 'Audit + formatted JSON'],
    placeholder: 'Paste JSON to validate strictly (checks duplicate keys & safety)…',
    body: `
  function findDupKeys(src) {
    const dups = [];
    let i = 0; const n = src.length;
    const skipWs = () => { while (i < n && /\\s/.test(src[i])) i++; };
    function readStr() {
      i++; let s = '';
      while (i < n && src[i] !== '"') {
        if (src[i] === '\\\\') { s += src[i] + (src[i + 1] || ''); i += 2; }
        else { s += src[i++]; }
      }
      i++;
      try { return JSON.parse('"' + s + '"'); } catch { return s; }
    }
    function parseVal(path) {
      skipWs();
      if (i >= n) return;
      if (src[i] === '"') { readStr(); return; }
      if (src[i] === '{') {
        i++; const seen = new Set();
        skipWs();
        if (src[i] === '}') { i++; return; }
        while (i < n) {
          skipWs();
          if (src[i] !== '"') break;
          const k = readStr();
          if (seen.has(k)) dups.push(path + '.' + k);
          seen.add(k);
          skipWs(); if (src[i] === ':') i++;
          parseVal(path + '.' + k);
          skipWs();
          if (src[i] === ',') { i++; continue; }
          if (src[i] === '}') { i++; break; }
          break;
        }
        return;
      }
      if (src[i] === '[') {
        i++; let idx = 0; skipWs();
        if (src[i] === ']') { i++; return; }
        while (i < n) {
          parseVal(path + '[' + idx++ + ']');
          skipWs();
          if (src[i] === ',') { i++; continue; }
          if (src[i] === ']') { i++; break; }
          break;
        }
        return;
      }
      while (i < n && !/[\\s,\\]}]/.test(src[i])) i++;
    }
    parseVal('$');
    return dups;
  }
  function run(input, mode = 'Strict RFC 8259 audit') {
    assertInput(input);
    const hasBom = input.startsWith('\\uFEFF');
    let data;
    try { data = JSON.parse(hasBom ? input.slice(1) : input); }
    catch (e) { throw new Error('Invalid RFC 8259 JSON: ' + e.message); }
    checkSafe(data);
    const dups = findDupKeys(hasBom ? input.slice(1) : input);
    const report = [
      'RFC 8259 syntax:   VALID',
      'UTF-8 BOM:         ' + (hasBom ? 'WARNING (strip BOM for strict interoperability)' : 'None (OK)'),
      'Duplicate keys:    ' + (dups.length ? 'WARNING (' + dups.join(', ') + ')' : 'None (OK)'),
      'Prototype keys:    None (OK)',
      'Size:              ' + enc.encode(input).length.toLocaleString() + ' bytes'
    ].join('\\n');
    return mode.includes('formatted') ? assertOutput(report + '\\n\\n' + JSON.stringify(data, null, 2)) : report;
  }`,
    tests: `
test('validates RFC 8259 JSON and detects duplicate object keys and unsafe prototype keys', () => {
  assert.match(run('{"a":1,"a":2}'), /Duplicate keys:\\s+WARNING \\(\\$\\.a\\)/);
  assert.match(run('{"a":1,"b":2}'), /Duplicate keys:\\s+None/);
  assert.throws(() => run('{"__proto__":{"x":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 874, id: 'ndjson-to-csv', name: 'NDJSON to CSV converter', category: 'Data & Web', icon: 'table',
    libs: ['csv', 'proto'],
    description: 'Convert NDJSON / JSON Lines streams into flat RFC 4180 CSV tables locally.',
    tags: 'ndjson jsonl csv logs convert export table',
    maxInputBytes: 400000, code: true,
    sample: '{"id":1,"name":"Ada","meta":{"city":"London"}}\n{"id":2,"name":"Lin","meta":{"city":"New York"}}',
    modes: ['CSV (flatten nested)', 'CSV (stringify nested)'],
    placeholder: 'Paste one JSON object per line (NDJSON)…',
    body: `
  function flat(o, pre, d, m) {
    if (d > 16) throw new Error('Nesting exceeds 16 levels.');
    for (const k of Object.keys(o)) {
      assertSafeKey(k);
      const p = pre ? pre + '.' + k : k, v = o[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, p, d + 1, m);
      else m.set(p, Array.isArray(v) ? JSON.stringify(v) : (v ?? ''));
    }
  }
  function run(input, mode = 'CSV (flatten nested)') {
    assertInput(input);
    const lines = input.replace(/^\\uFEFF/, '').replace(/\\r\\n?/g, '\\n').split('\\n').filter(l => l.trim());
    if (!lines.length) return '';
    const flatten = mode.includes('flatten');
    const hdrs = new Set(), rows = [];
    lines.forEach((l, i) => {
      let o;
      try { o = JSON.parse(l); } catch { throw new Error('Invalid JSON on line ' + (i + 1) + '.'); }
      if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('Line ' + (i + 1) + ' must be a JSON object.');
      const m = new Map();
      if (flatten) flat(o, '', 0, m);
      else for (const k of Object.keys(o)) { assertSafeKey(k); m.set(k, o[k] && typeof o[k] === 'object' ? JSON.stringify(o[k]) : (o[k] ?? '')); }
      for (const k of m.keys()) hdrs.add(k);
      rows.push(m);
    });
    const cols = [...hdrs];
    return assertOutput([cols.map(c => escCsv(c)).join(','), ...rows.map(m => cols.map(c => escCsv(m.get(c) ?? '')).join(','))].join('\\n'));
  }`,
    tests: `
test('converts NDJSON streams into flattened CSV blocking prototype keys', () => {
  assert.equal(run('{"a":1,"b":{"c":"x,y"}}\\n{"a":2,"b":{"c":"z"}}'), 'a,b.c\\n1,"x,y"\\n2,z');
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});`
  },
  {
    rank: 875, id: 'csv-to-ndjson', name: 'CSV to NDJSON converter', category: 'Data & Web', icon: 'braces',
    libs: ['csv', 'proto'],
    description: 'Convert RFC 4180 CSV files into streaming NDJSON / JSON Lines records.',
    tags: 'csv ndjson jsonl stream logs convert export',
    maxInputBytes: 400000, code: true,
    sample: 'id,name,active\n1,Ada,true\n2,Lin,false',
    modes: ['NDJSON (auto-cast numbers/booleans)', 'NDJSON (all string values)'],
    placeholder: 'Paste CSV with a header row…',
    body: `
  const cast = v => {
    const t = v.trim();
    if (t === 'true') return true;
    if (t === 'false') return false;
    if (t === 'null') return null;
    if (/^-?(?:0|[1-9]\\d*)(?:\\.\\d+)?$/.test(t)) return Number(t);
    return v;
  };
  function run(input, mode = 'NDJSON (auto-cast numbers/booleans)') {
    assertInput(input);
    const clean = input.replace(/^\\uFEFF/, '').trim();
    if (!clean) return '';
    const rows = parseDelim(clean, ',');
    if (rows.length < 2) return '';
    const hdrs = rows[0].map((h, i) => h.trim() || ('col_' + (i + 1)));
    for (const h of hdrs) assertSafeKey(h);
    const auto = mode.includes('auto-cast');
    return assertOutput(rows.slice(1).map(r => {
      const o = Object.create(null);
      hdrs.forEach((h, i) => Object.defineProperty(o, h, { value: auto ? cast(r[i] ?? '') : (r[i] ?? ''), enumerable: true, writable: true, configurable: true }));
      return JSON.stringify(o);
    }).join('\\n'));
  }`,
    tests: `
test('converts CSV rows into NDJSON lines and blocks unsafe prototype headers', () => {
  assert.equal(run('id,ok\\n1,true\\n2,false'), '{"id":1,"ok":true}\\n{"id":2,"ok":false}');
  assert.throws(() => run('__proto__,a\\n1,2'), /Unsafe key/);
});`
  },
  {
    rank: 876, id: 'yaml-validator', name: 'YAML syntax linter', category: 'Data & Web', icon: 'code',
    description: 'Check YAML files for tab indentation, unbalanced quotes, bad colons, and duplicate keys.',
    tags: 'yaml yml validate lint syntax tabs config check',
    maxInputBytes: 250000, code: true,
    sample: 'name: mmt\nversion: 6\nlimits:\n  max_js: 40960\n  offline: true',
    modes: ['Lint & report issues'],
    placeholder: 'Paste YAML config to check indentation and syntax…',
    body: `
  function run(input) {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n');
    const errs = [], seen = new Map();
    let totalKeys = 0;
    lines.forEach((raw, idx) => {
      const ln = idx + 1;
      if (!raw.trim() || /^\\s*#/.test(raw) || /^---$|^\\.\\.\\.$/.test(raw.trim())) return;
      const indM = /^([ \\t]*)/.exec(raw)[1];
      if (indM.includes('\\t')) errs.push('L' + ln + ': Tab character in indentation (YAML requires spaces).');
      const trimmed = raw.trim();
      const dq = (trimmed.replace(/\\\\"/g, '').match(/"/g) || []).length;
      if (dq % 2 === 1 && !trimmed.includes('#')) errs.push('L' + ln + ': Unbalanced double quotes.');
      if (!trimmed.startsWith('-')) {
        const km = /^([^:#]+):(?:\\s+(.*))?$/.exec(trimmed);
        if (!km && !/^[\\[{}\\]]/.test(trimmed)) errs.push('L' + ln + ': Expected "key: value" or list item.');
        if (km) {
          totalKeys++;
          const scopeKey = indM.length + ':' + km[1].trim();
          if (indM.length === 0 && seen.has(scopeKey)) errs.push('L' + ln + ': Duplicate top-level key "' + km[1].trim() + '".');
          seen.set(scopeKey, ln);
        }
      }
    });
    if (!errs.length) return 'VALID YAML (heuristic lint)\\nLines: ' + lines.length + ' · Keys detected: ' + totalKeys + ' · 0 issues found.';
    return 'YAML ISSUES FOUND (' + errs.length + '):\\n' + errs.join('\\n');
  }`,
    tests: `
test('lints YAML for tab indentation, unbalanced quotes, and duplicate top-level keys', () => {
  assert.match(run('a: 1\\nb: 2'), /VALID YAML/);
  assert.match(run('a: 1\\n\\tb: 2'), /Tab character/);
  assert.match(run('a: 1\\na: 2'), /Duplicate top-level key/);
});`
  },
  {
    rank: 877, id: 'toml-validator', name: 'TOML syntax validator', category: 'Data & Web', icon: 'code',
    description: 'Validate TOML v1.0 tables, keys, strings, booleans, numbers, and duplicate keys.',
    tags: 'toml validate lint syntax cargo pyproject config check',
    maxInputBytes: 250000, code: true,
    sample: 'title = "MMT"\n[limits]\nmax_js = 40960\noffline = true',
    modes: ['Validate TOML'],
    placeholder: 'Paste TOML config to validate…',
    body: `
  function run(input) {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n');
    const errs = [], seen = new Set();
    let section = '', keys = 0, tables = 0;
    lines.forEach((raw, idx) => {
      const ln = idx + 1;
      const t = raw.trim();
      if (!t || t.startsWith('#')) return;
      if (t.startsWith('[')) {
        const tm = /^\\[\\[?\\s*([A-Za-z0-9_."'-]+)\\s*\\]\\]?\\s*(?:#.*)?$/.exec(t);
        if (!tm) { errs.push('L' + ln + ': Malformed table header.'); return; }
        section = tm[1]; tables++; return;
      }
      const eq = t.indexOf('=');
      if (eq === -1) { errs.push('L' + ln + ': Expected key = value assignment.'); return; }
      const k = t.slice(0, eq).trim(), v = t.slice(eq + 1).trim();
      if (!/^(?:[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*|"[^"]+"|'[^']+')$/.test(k)) errs.push('L' + ln + ': Invalid key "' + k + '".');
      const full = section + '::' + k;
      if (seen.has(full)) errs.push('L' + ln + ': Duplicate key "' + k + '" in [' + (section || 'root') + '].');
      seen.add(full);
      if (!v) errs.push('L' + ln + ': Missing value for "' + k + '".');
      else if (v.startsWith('"') && !/^"(?:\\\\.|[^"\\\\])*"\\s*(?:#.*)?$/.test(v)) errs.push('L' + ln + ': Unterminated string value.');
      keys++;
    });
    if (!errs.length) return 'VALID TOML\\nTables: ' + tables + ' · Keys: ' + keys + ' · 0 issues found.';
    return 'TOML ISSUES FOUND (' + errs.length + '):\\n' + errs.join('\\n');
  }`,
    tests: `
test('validates TOML tables, assignments, and duplicate keys cleanly', () => {
  assert.match(run('a = "ok"\\n[sec]\\nb = 1'), /VALID TOML/);
  assert.match(run('a = 1\\na = 2'), /Duplicate key/);
  assert.match(run('[bad header'), /Malformed table/);
});`
  },
  {
    rank: 878, id: 'ini-validator', name: 'INI config validator', category: 'Data & Web', icon: 'code',
    description: 'Validate INI configuration files for malformed sections, bad assignments, and duplicates.',
    tags: 'ini config validate lint sections keys check',
    maxInputBytes: 250000, code: true,
    sample: '[server]\nhost = 127.0.0.1\nport = 8080\n; comment line',
    modes: ['Validate INI', 'Normalized INI output'],
    placeholder: 'Paste INI file content to validate…',
    body: `
  function run(input, mode = 'Validate INI') {
    assertInput(input);
    const lines = input.replace(/\\r\\n?/g, '\\n').split('\\n');
    const errs = [], norm = [], seen = new Set();
    let sec = '', keys = 0, secs = 0;
    lines.forEach((raw, idx) => {
      const ln = idx + 1, t = raw.trim();
      if (!t || t.startsWith(';') || t.startsWith('#')) return;
      if (t.startsWith('[')) {
        if (!/^\\[[^\\]]+\\]$/.test(t)) { errs.push('L' + ln + ': Unclosed or invalid [section].'); return; }
        sec = t.slice(1, -1).trim(); secs++;
        norm.push((norm.length ? '\\n' : '') + '[' + sec + ']');
        return;
      }
      const eq = t.indexOf('=');
      if (eq === -1) { errs.push('L' + ln + ': Missing "=" in key=value pair.'); return; }
      const k = t.slice(0, eq).trim(), v = t.slice(eq + 1).trim();
      if (!k) { errs.push('L' + ln + ': Empty key name.'); return; }
      const fk = sec + '::' + k.toLowerCase();
      if (seen.has(fk)) errs.push('L' + ln + ': Duplicate key "' + k + '" in [' + (sec || 'root') + '].');
      seen.add(fk); keys++;
      norm.push(k + '=' + v);
    });
    if (errs.length) return 'INI ISSUES FOUND (' + errs.length + '):\\n' + errs.join('\\n');
    if (mode.startsWith('Normalized')) return norm.join('\\n');
    return 'VALID INI\\nSections: ' + secs + ' · Keys: ' + keys + ' · 0 issues found.';
  }`,
    tests: `
test('validates INI sections, assignments, and duplicate keys', () => {
  assert.match(run('[app]\\na = 1\\nb = 2'), /VALID INI/);
  assert.match(run('[app\\na = 1'), /Unclosed/);
  assert.equal(run('[app]\\n a = 1 ', 'Normalized INI output'), '[app]\\na=1');
});`
  },
  {
    rank: 879, id: 'xml-minify', name: 'XML minifier & size stats', category: 'Data & Web', icon: 'code',
    description: 'Minify XML by stripping inter-tag whitespace and optional comments safely.',
    tags: 'xml minify compress strip whitespace comments size',
    maxInputBytes: 400000, code: true,
    sample: '<?xml version="1.0"?>\n<!-- demo comment -->\n<catalog>\n  <tool id="1">Fast</tool>\n</catalog>',
    modes: ['Minify (strip comments)', 'Minify (keep comments)', 'Minify + byte savings'],
    placeholder: 'Paste XML to minify…',
    body: `
  function run(input, mode = 'Minify (strip comments)') {
    assertInput(input);
    const cdatas = [];
    let s = input.replace(/<!\\[CDATA\\[[\\s\\S]*?\\]\\]>/g, m => { cdatas.push(m); return '\\u0000CD' + (cdatas.length - 1) + '\\u0000'; });
    if (!mode.includes('keep comments')) s = s.replace(/<!--[\\s\\S]*?-->/g, '');
    s = s.replace(/>\\s+</g, '><').trim();
    s = s.replace(/\\u0000CD(\\d+)\\u0000/g, (_, i) => cdatas[Number(i)]);
    if (mode.includes('byte savings')) {
      const b0 = enc.encode(input).length, b1 = enc.encode(s).length;
      return 'Before: ' + b0 + ' B · After: ' + b1 + ' B · Saved: ' + (b0 - b1) + ' B (' + (b0 ? (((b0 - b1) / b0) * 100).toFixed(1) : '0.0') + '%)\\n\\n' + s;
    }
    return assertOutput(s);
  }`,
    tests: `
test('minifies XML while preserving CDATA blocks cleanly', () => {
  const min = run('<a>\\n  <!-- c -->\\n  <b><![CDATA[  keep  ]]></b>\\n</a>');
  assert.equal(min, '<a><b><![CDATA[  keep  ]]></b></a>');
});`
  },
  {
    rank: 880, id: 'xml-attribute-extract', name: 'XML attribute extractor', category: 'Data & Web', icon: 'code',
    description: 'Extract all or named attributes from XML elements without DOMParser.',
    tags: 'xml attribute extract parser scrape tags pure js',
    maxInputBytes: 400000, code: true,
    sample: 'id\n---\n<catalog><tool id="1" tier="3"/><tool id="2" tier="3"/></catalog>',
    modes: ['Extract named attribute (line 1 + ---)', 'Extract all attributes (JSON)'],
    placeholder: 'Line 1: attribute name, Line 2: ---, Lines below: XML…',
    body: `
  function run(input, mode = 'Extract named attribute (line 1 + ---)') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n').trim();
    const sep = norm.indexOf('\\n---\\n');
    const target = sep !== -1 ? norm.slice(0, sep).trim() : '';
    const xml = sep !== -1 ? norm.slice(sep + 5) : norm;
    const all = [];
    for (const tm of xml.matchAll(/<([A-Za-z_][\\w:.-]*)\\s+([^>]+?)\\/?>/g)) {
      const tag = tm[1];
      for (const am of tm[2].matchAll(/([A-Za-z_][\\w:.-]*)\\s*=\\s*(?:"([^"]*)"|'([^']*)')/g)) {
        const name = am[1], val = am[2] ?? am[3] ?? '';
        if (mode.includes('all attributes') || !target || name === target) all.push({ tag, name, value: val });
      }
    }
    if (!all.length) return 'No matching attributes found.';
    if (mode.includes('JSON')) return JSON.stringify(all, null, 2);
    return all.map(x => x.value).join('\\n');
  }`,
    tests: `
test('extracts named and all XML attributes cleanly without DOMParser', () => {
  assert.equal(run('id\\n---\\n<a id="10" k="x"/><b id="20"/>'), '10\\n20');
  assert.equal(JSON.parse(run('<a k="v"/>', 'Extract all attributes (JSON)'))[0].value, 'v');
});`
  },
  {
    rank: 881, id: 'xpath-like-extract', name: 'XML tag path extractor', category: 'Data & Web', icon: 'code',
    description: 'Query nested XML elements by slash path (/root/item/name or //item) without DOMParser.',
    tags: 'xml xpath path query extract tags pure js selector',
    maxInputBytes: 250000, code: true,
    sample: '/catalog/tool/name\n---\n<catalog><tool><name>JSON</name></tool><tool><name>CSV</name></tool></catalog>',
    modes: ['Text values (one per line)', 'JSON array'],
    placeholder: 'Line 1: path (/a/b or //tag), Line 2: ---, Lines below: XML…',
    body: `
  function run(input, mode = 'Text values (one per line)') {
    assertInput(input);
    const norm = input.replace(/\\r\\n?/g, '\\n').trim();
    const sep = norm.indexOf('\\n---\\n');
    if (sep === -1) throw new Error('Line 1: path like "/root/item" or "//item", then "---", then XML.');
    const query = norm.slice(0, sep).trim();
    if (!query) throw new Error('Enter a path on line 1.');
    const xml = norm.slice(sep + 5).replace(/<!--[\\s\\S]*?-->/g, '').replace(/<\\?[\\s\\S]*?\\?>/g, '');
    const isDesc = query.startsWith('//');
    const wanted = query.replace(/^\\/+/, '').split('/').filter(Boolean);
    const stack = [], hits = [];
    let i = 0;
    while (i < xml.length) {
      const lt = xml.indexOf('<', i);
      if (lt === -1) break;
      const gt = xml.indexOf('>', lt + 1);
      if (gt === -1) break;
      const textBefore = xml.slice(i, lt).trim();
      if (textBefore && stack.length) stack[stack.length - 1].txt += textBefore;
      const raw = xml.slice(lt + 1, gt).trim();
      i = gt + 1;
      if (raw.startsWith('/')) {
        const popped = stack.pop();
        if (popped) {
          const curPath = [...stack.map(x => x.tag), popped.tag];
          const match = isDesc
            ? curPath.length >= wanted.length && wanted.every((w, wi) => curPath[curPath.length - wanted.length + wi] === w)
            : curPath.length === wanted.length && wanted.every((w, wi) => curPath[wi] === w);
          if (match) hits.push(popped.txt.trim());
        }
      } else if (!raw.endsWith('/')) {
        const tag = /^([A-Za-z_][\\w:.-]*)/.exec(raw)?.[1];
        if (tag) stack.push({ tag, txt: '' });
      }
    }
    if (!hits.length) return 'No matching nodes found.';
    return mode === 'JSON array' ? JSON.stringify(hits, null, 2) : hits.join('\\n');
  }`,
    tests: `
test('queries XML elements by exact path and // descendant path cleanly', () => {
  const xml = '<a><b><c>1</c></b><b><c>2</c></b></a>';
  assert.equal(run('/a/b/c\\n---\\n' + xml), '1\\n2');
  assert.deepEqual(JSON.parse(run('//c\\n---\\n' + xml, 'JSON array')), ['1', '2']);
});`
  },
  {
    rank: 882, id: 'html-link-extract', name: 'HTML link (<a>) extractor', category: 'Data & Web', icon: 'link',
    description: 'Extract all <a href="..."> URLs and anchor text from raw HTML without DOMParser.',
    tags: 'html links href anchor extract scrape urls seo',
    maxInputBytes: 400000, code: true,
    sample: '<nav><a href="https://example.invalid/docs">Docs</a> <a href="/about">About</a></nav>',
    modes: ['Unique href URLs', 'Text -> URL list', 'JSON array'],
    placeholder: 'Paste raw HTML markup…',
    body: `
  function run(input, mode = 'Unique href URLs') {
    assertInput(input);
    const links = [];
    for (const m of input.matchAll(/<a\\b[^>]*?\\bhref\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))[^>]*>([\\s\\S]*?)<\\/a>/gi)) {
      const href = (m[1] ?? m[2] ?? m[3] ?? '').trim();
      const text = m[4].replace(/<[^>]+>/g, '').replace(/\\s+/g, ' ').trim();
      if (href) links.push({ text, href });
    }
    if (!links.length) return 'No <a href> links found.';
    if (mode === 'JSON array') return JSON.stringify(links, null, 2);
    if (mode === 'Text -> URL list') return links.map(l => (l.text || '(empty)') + ' -> ' + l.href).join('\\n');
    return [...new Set(links.map(l => l.href))].join('\\n');
  }`,
    tests: `
test('extracts href URLs and anchor text from HTML without DOMParser', () => {
  const html = '<a href="https://example.invalid/a">One</a><a href="/b">Two</a>';
  assert.equal(run(html), 'https://example.invalid/a\\n/b');
  assert.equal(run(html, 'Text -> URL list'), 'One -> https://example.invalid/a\\nTwo -> /b');
});`
  },
  {
    rank: 883, id: 'html-img-extract', name: 'HTML <img> & alt extractor', category: 'Data & Web', icon: 'link',
    description: 'Extract <img> src URLs and audit missing alt text attributes without DOMParser.',
    tags: 'html img image src alt audit accessibility extract',
    maxInputBytes: 400000, code: true,
    sample: '<img src="/logo.png" alt="MMT Logo"><img src="/banner.webp">',
    modes: ['Image src + alt audit', 'Image src URLs only', 'JSON array'],
    placeholder: 'Paste HTML markup containing <img> tags…',
    body: `
  function run(input, mode = 'Image src + alt audit') {
    assertInput(input);
    const imgs = [];
    for (const m of input.matchAll(/<img\\b([^>]*)>/gi)) {
      const attrs = m[1];
      const src = /\\bsrc\\s*=\\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrs);
      const alt = /\\balt\\s*=\\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrs);
      imgs.push({ src: (src?.[1] ?? src?.[2] ?? '').trim(), hasAlt: Boolean(alt), alt: alt ? (alt[1] ?? alt[2] ?? '') : null });
    }
    if (!imgs.length) return 'No <img> tags found.';
    if (mode === 'JSON array') return JSON.stringify(imgs, null, 2);
    if (mode.includes('URLs only')) return [...new Set(imgs.map(i => i.src).filter(Boolean))].join('\\n');
    return imgs.map((i, idx) => (idx + 1) + '. ' + (i.src || '(no src)') + '  |  alt: ' + (i.hasAlt ? JSON.stringify(i.alt) : 'MISSING')).join('\\n');
  }`,
    tests: `
test('extracts img src URLs and flags missing alt attributes cleanly', () => {
  const out = run('<img src="/a.png" alt="Hi"><img src="/b.png">');
  assert.match(out, /alt: "Hi"/);
  assert.match(out, /alt: MISSING/);
});`
  },
  {
    rank: 884, id: 'html-meta-extract', name: 'HTML <meta> tag extractor', category: 'Data & Web', icon: 'code',
    description: 'Extract <title>, <meta> name/property tags, and canonical link from HTML head.',
    tags: 'html meta title seo canonical og extract inspect',
    maxInputBytes: 400000, code: true,
    sample: '<head><title>MMT</title><meta name="description" content="Offline tools"><meta property="og:type" content="website"><link rel="canonical" href="https://example.invalid/"></head>',
    modes: ['Readable summary', 'JSON output'],
    placeholder: 'Paste HTML <head> or full HTML document…',
    body: `
  function run(input, mode = 'Readable summary') {
    assertInput(input);
    const title = /<title\\b[^>]*>([\\s\\S]*?)<\\/title>/i.exec(input)?.[1]?.replace(/\\s+/g, ' ').trim() || '';
    const metas = [];
    for (const m of input.matchAll(/<meta\\b([^>]*)>/gi)) {
      const a = m[1];
      const key = /\\b(?:name|property|http-equiv)\\s*=\\s*(?:"([^"]*)"|'([^']*)')/i.exec(a);
      const val = /\\bcontent\\s*=\\s*(?:"([^"]*)"|'([^']*)')/i.exec(a);
      if (key) metas.push({ key: key[1] ?? key[2], content: val ? (val[1] ?? val[2]) : '' });
    }
    const canon = /<link\\b[^>]*\\brel\\s*=\\s*["']canonical["'][^>]*\\bhref\\s*=\\s*["']([^"']*)["']/i.exec(input)?.[1] || '';
    if (mode === 'JSON output') return JSON.stringify({ title, canonical: canon, meta: metas }, null, 2);
    const lines = [];
    if (title) lines.push('title: ' + title);
    if (canon) lines.push('canonical: ' + canon);
    for (const x of metas) lines.push(x.key + ': ' + x.content);
    return lines.length ? lines.join('\\n') : 'No title or meta tags found.';
  }`,
    tests: `
test('extracts title, meta tags, and canonical link from HTML', () => {
  const j = JSON.parse(run('<title>Hi</title><meta name="description" content="Desc">', 'JSON output'));
  assert.equal(j.title, 'Hi');
  assert.equal(j.meta[0].content, 'Desc');
});`
  },
  {
    rank: 885, id: 'html-heading-outline', name: 'HTML heading outline (H1–H6)', category: 'Data & Web', icon: 'code',
    description: 'Inspect HTML <h1>–<h6> document outline and flag skipped heading levels (WCAG).',
    tags: 'html headings h1 h2 outline accessibility wcag seo audit',
    maxInputBytes: 400000, code: true,
    sample: '<h1>Main Title</h1><h2>Section A</h2><h4>Skipped H3</h4><h2>Section B</h2>',
    modes: ['Indented outline + WCAG level audit', 'Markdown TOC list'],
    placeholder: 'Paste HTML document or fragment…',
    body: `
  function run(input, mode = 'Indented outline + WCAG level audit') {
    assertInput(input);
    const hs = [];
    for (const m of input.matchAll(/<h([1-6])\\b[^>]*>([\\s\\S]*?)<\\/h\\1>/gi)) {
      hs.push({ level: Number(m[1]), text: m[2].replace(/<[^>]+>/g, '').replace(/\\s+/g, ' ').trim() });
    }
    if (!hs.length) return 'No <h1>–<h6> headings found.';
    if (mode.startsWith('Markdown')) {
      return hs.map(h => '  '.repeat(h.level - 1) + '- ' + h.text).join('\\n');
    }
    const warns = [];
    const h1s = hs.filter(h => h.level === 1).length;
    if (h1s === 0) warns.push('Missing <h1> heading.');
    if (h1s > 1) warns.push('Multiple <h1> headings (' + h1s + ').');
    for (let i = 1; i < hs.length; i++) {
      if (hs[i].level > hs[i - 1].level + 1) warns.push('Skipped level: H' + hs[i - 1].level + ' -> H' + hs[i].level + ' ("' + hs[i].text + '").');
    }
    const tree = hs.map(h => '  '.repeat(h.level - 1) + 'H' + h.level + ': ' + h.text);
    return [...tree, '', warns.length ? 'Warnings:\\n- ' + warns.join('\\n- ') : 'Heading hierarchy: OK (0 skipped levels).'].join('\\n');
  }`,
    tests: `
test('builds HTML heading outline and flags skipped heading levels', () => {
  const out = run('<h1>Top</h1><h3>Jump</h3>');
  assert.match(out, /Skipped level: H1 -> H3/);
  assert.match(run('<h1>Top</h1><h2>Sub</h2>'), /0 skipped levels/);
});`
  },
  {
    rank: 886, id: 'css-color-extract', name: 'CSS color extractor', category: 'Data & Web', icon: 'eye',
    description: 'Extract unique HEX, rgb(), hsl(), and oklch() color values from CSS stylesheets.',
    tags: 'css color extract palette hex rgb hsl audit stylesheet',
    maxInputBytes: 400000, code: true,
    sample: ':root { --bg: #0f172a; --accent: #38bdf8; }\n.btn { color: rgb(255, 255, 255); border: 1px solid hsl(210 40% 50%); }',
    modes: ['Unique colors (sorted)', 'Colors with frequency counts'],
    placeholder: 'Paste CSS stylesheet to extract all color tokens…',
    body: `
  const COL_RE = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})\\b|(?:rgba?|hsla?|oklch|oklab)\\([^)]+\\)/gi;
  function run(input, mode = 'Unique colors (sorted)') {
    assertInput(input);
    const raw = (input.match(COL_RE) || []).map(c => c.toLowerCase());
    if (!raw.length) return 'No CSS colors found.';
    const counts = new Map();
    for (const c of raw) counts.set(c, (counts.get(c) || 0) + 1);
    if (mode.includes('frequency')) {
      return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c, n]) => String(n).padStart(4) + '  ' + c).join('\\n');
    }
    return [...counts.keys()].sort().join('\\n');
  }`,
    tests: `
test('extracts unique HEX, rgb, and hsl colors from CSS stylesheets', () => {
  const out = run('.a{color:#fff;background:rgb(0,0,0);border-color:#FFF}');
  assert.equal(out, '#fff\\nrgb(0,0,0)');
  assert.match(run('.a{color:#fff;border:#fff}', 'Colors with frequency counts'), /2  #fff/);
});`
  },
  {
    rank: 887, id: 'css-variable-extract', name: 'CSS custom property extractor', category: 'Data & Web', icon: 'code',
    description: 'Extract all --custom-property declarations and var(--...) references from CSS.',
    tags: 'css variables custom properties tokens design system extract',
    maxInputBytes: 400000, code: true,
    sample: ':root { --bg: #fff; --ink: #111; }\nbody { background: var(--bg); color: var(--missing, #000); }',
    modes: ['Declared variables + undefined var() audit', 'JSON map of declarations'],
    placeholder: 'Paste CSS with --custom-properties and var() calls…',
    body: `
  function run(input, mode = 'Declared variables + undefined var() audit') {
    assertInput(input);
    const decls = new Map(), refs = new Set();
    for (const m of input.matchAll(/(--[A-Za-z0-9_-]+)\\s*:\\s*([^;{}]+)(?:;|(?=}))/g)) decls.set(m[1], m[2].trim());
    for (const m of input.matchAll(/var\\(\\s*(--[A-Za-z0-9_-]+)/g)) refs.add(m[1]);
    if (mode.startsWith('JSON')) return JSON.stringify(Object.fromEntries(decls), null, 2);
    const undef = [...refs].filter(r => !decls.has(r));
    const unused = [...decls.keys()].filter(k => !refs.has(k));
    const lines = ['Declared (' + decls.size + '):'];
    for (const [k, v] of decls) lines.push('  ' + k + ': ' + v);
    if (undef.length) lines.push('', 'Referenced var() not declared (' + undef.length + '):', ...undef.map(u => '  ' + u));
    if (unused.length) lines.push('', 'Declared but unreferenced (' + unused.length + '):', ...unused.map(u => '  ' + u));
    return lines.join('\\n');
  }`,
    tests: `
test('extracts CSS custom properties and flags undefined or unused var() tokens', () => {
  const out = run(':root{--a:1;--b:2} .x{width:var(--a);height:var(--c)}');
  assert.match(out, /not declared \\(1\\):\\n  --c/);
  assert.match(out, /unreferenced \\(1\\):\\n  --b/);
});`
  },
  {
    rank: 888, id: 'css-unit-px-to-rem', name: 'CSS px ↔ rem batch converter', category: 'Data & Web', icon: 'eye',
    description: 'Convert px values in CSS rules or lists to rem (16px root) and back cleanly.',
    tags: 'css px rem em units convert responsive typography',
    maxInputBytes: 250000, code: true,
    sample: '.card {\n  padding: 24px 16px;\n  font-size: 18px;\n  border-radius: 12px;\n}',
    modes: ['px -> rem (16px base)', 'rem -> px (16px base)', 'px -> rem (10px base)'],
    placeholder: 'Paste CSS rules or pixel values (e.g. 24px)…',
    body: `
  const fmt = n => { const v = normZero(Number(n.toFixed(4))); return String(v); };
  function run(input, mode = 'px -> rem (16px base)') {
    assertInput(input);
    const base = mode.includes('10px') ? 10 : 16;
    if (mode.startsWith('rem -> px')) {
      return input.replace(/(-?(?:\\d+\\.\\d+|\\d+|\\.\\d+))rem\\b/gi, (_, n) => fmt(Number(n) * base) + 'px');
    }
    return input.replace(/(-?(?:\\d+\\.\\d+|\\d+|\\.\\d+))px\\b/gi, (_, n) => {
      const val = Number(n);
      return val === 0 ? '0' : fmt(val / base) + 'rem';
    });
  }`,
    tests: `
test('converts CSS px to rem and rem to px accurately', () => {
  assert.equal(run('padding: 24px 8px;'), 'padding: 1.5rem 0.5rem;');
  assert.equal(run('padding: 1.5rem;', 'rem -> px (16px base)'), 'padding: 24px;');
});`
  },
  {
    rank: 889, id: 'css-flexbox-gen', name: 'CSS Flexbox layout builder', category: 'Data & Web', icon: 'eye',
    description: 'Generate ready-to-paste CSS Flexbox container rules for common UI layout patterns.',
    tags: 'css flexbox flex center navbar row column layout',
    maxInputBytes: 16384, code: true,
    sample: 'direction: row\njustify: space-between\nalign: center\ngap: 1rem\nwrap: wrap',
    modes: ['Custom flex container', 'Center both axes', 'Navbar (space-between)', 'Vertical stack'],
    placeholder: 'Enter direction, justify, align, gap, wrap…',
    body: `
  const SAFE = /^[a-z0-9.% -]+$/i;
  const pick = (v, fb) => v && SAFE.test(v) ? v.trim() : fb;
  function run(input, mode = 'Custom flex container') {
    assertInput(input);
    const kv = Object.create(null);
    for (const l of input.replace(/\\r\\n?/g, '\\n').split('\\n')) {
      const i = l.indexOf(':');
      if (i !== -1) kv[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim();
    }
    const gap = pick(kv.gap, '1rem');
    if (mode === 'Center both axes') return '.center {\\n  display: flex;\\n  align-items: center;\\n  justify-content: center;\\n  gap: ' + gap + ';\\n}';
    if (mode.startsWith('Navbar')) return '.navbar {\\n  display: flex;\\n  flex-wrap: wrap;\\n  align-items: center;\\n  justify-content: space-between;\\n  gap: ' + gap + ';\\n}';
    if (mode === 'Vertical stack') return '.stack {\\n  display: flex;\\n  flex-direction: column;\\n  gap: ' + gap + ';\\n}';
    return [
      '.flex {',
      '  display: flex;',
      '  flex-direction: ' + pick(kv.direction, 'row') + ';',
      '  flex-wrap: ' + pick(kv.wrap, 'wrap') + ';',
      '  justify-content: ' + pick(kv.justify, 'flex-start') + ';',
      '  align-items: ' + pick(kv.align, 'center') + ';',
      '  gap: ' + gap + ';',
      '}'
    ].join('\\n');
  }`,
    tests: `
test('generates CSS Flexbox container rules for custom and preset layouts', () => {
  assert.ok(run('justify: space-between\\ngap: 12px').includes('justify-content: space-between;'));
  assert.ok(run('', 'Center both axes').includes('align-items: center;'));
});`
  },
  {
    rank: 890, id: 'css-triangle-gen', name: 'CSS triangle & arrow generator', category: 'Data & Web', icon: 'eye',
    description: 'Generate pure-CSS border triangles or clip-path arrows for tooltips and popovers.',
    tags: 'css triangle arrow tooltip border clip-path shape',
    maxInputBytes: 16384, code: true,
    sample: 'size: 12\ncolor: #1e293b',
    modes: ['Up arrow (border trick)', 'Down arrow (border trick)', 'Right arrow (border trick)', 'Left arrow (border trick)', 'Modern clip-path triangle'],
    placeholder: 'Enter size (px) and color (#hex)…',
    body: `
  function run(input, mode = 'Up arrow (border trick)') {
    assertInput(input);
    const sz = Math.max(2, Math.min(500, Number(/size\\s*:\\s*(\\d+)/i.exec(input)?.[1] || input.match(/\\d+/)?.[0] || 12)));
    const col = /#[0-9a-f]{3,8}\\b/i.exec(input)?.[0] || '#1e293b';
    if (mode.startsWith('Modern')) {
      return '.triangle {\\n  width: ' + (sz * 2) + 'px;\\n  height: ' + sz + 'px;\\n  background: ' + col + ';\\n  clip-path: polygon(50% 0%, 0% 100%, 100% 100%);\\n}';
    }
    const t = sz + 'px solid transparent', s = sz + 'px solid ' + col;
    const dirs = {
      'Up arrow (border trick)': ['border-left: ' + t, 'border-right: ' + t, 'border-bottom: ' + s],
      'Down arrow (border trick)': ['border-left: ' + t, 'border-right: ' + t, 'border-top: ' + s],
      'Right arrow (border trick)': ['border-top: ' + t, 'border-bottom: ' + t, 'border-left: ' + s],
      'Left arrow (border trick)': ['border-top: ' + t, 'border-bottom: ' + t, 'border-right: ' + s]
    };
    return ['.triangle {', '  width: 0;', '  height: 0;', ...(dirs[mode] || dirs['Up arrow (border trick)']).map(l => '  ' + l + ';'), '}'].join('\\n');
  }`,
    tests: `
test('generates CSS border-trick and clip-path triangles cleanly', () => {
  assert.ok(run('size: 10\\ncolor: #ff0000', 'Down arrow (border trick)').includes('border-top: 10px solid #ff0000;'));
  assert.ok(run('size: 10', 'Modern clip-path triangle').includes('clip-path: polygon'));
});`
  },
  {
    rank: 891, id: 'css-glassmorphism-gen', name: 'CSS Glassmorphism generator', category: 'Data & Web', icon: 'eye',
    libs: ['color'],
    description: 'Generate frosted-glass backdrop-filter CSS with safe translucent border and shadow.',
    tags: 'css glassmorphism frosted glass backdrop-filter blur ui',
    maxInputBytes: 16384, code: true,
    sample: 'color: #ffffff\nopacity: 0.18\nblur: 14',
    modes: ['Light frosted glass', 'Dark frosted glass'],
    placeholder: 'Enter color (#hex), opacity (0–1), blur (px)…',
    body: `
  function run(input, mode = 'Light frosted glass') {
    assertInput(input);
    const dark = mode.startsWith('Dark');
    const hex = /#[0-9a-f]{3,6}\\b/i.exec(input)?.[0] || (dark ? '#0f172a' : '#ffffff');
    const [r, g, b] = parseHexRgb(hex);
    const op = Math.max(0.02, Math.min(0.95, Number(/opacity\\s*:\\s*([0-9.]+)/i.exec(input)?.[1] ?? (dark ? 0.45 : 0.18))));
    const blur = Math.max(0, Math.min(60, Number(/blur\\s*:\\s*([0-9.]+)/i.exec(input)?.[1] ?? 14)));
    return [
      '.glass {',
      '  background: rgba(' + r + ', ' + g + ', ' + b + ', ' + op + ');',
      '  backdrop-filter: blur(' + blur + 'px) saturate(160%);',
      '  -webkit-backdrop-filter: blur(' + blur + 'px) saturate(160%);',
      '  border: 1px solid rgba(' + r + ', ' + g + ', ' + b + ', ' + Math.min(0.5, Number((op + 0.14).toFixed(2))) + ');',
      '  border-radius: 16px;',
      '  box-shadow: 0 8px 32px rgba(0, 0, 0, ' + (dark ? '0.35' : '0.12') + ');',
      '}'
    ].join('\\n');
  }`,
    tests: `
test('generates frosted glassmorphism CSS with backdrop-filter and RGBA values', () => {
  const css = run('color: #ffffff\\nopacity: 0.2\\nblur: 12');
  assert.ok(css.includes('background: rgba(255, 255, 255, 0.2);'));
  assert.ok(css.includes('backdrop-filter: blur(12px)'));
});`
  },
  {
    rank: 892, id: 'css-clip-path-gen', name: 'CSS clip-path shape generator', category: 'Data & Web', icon: 'eye',
    description: 'Generate CSS clip-path polygon, circle, ellipse, and inset declarations.',
    tags: 'css clip-path polygon hexagon octagon star shape mask',
    maxInputBytes: 16384, code: true,
    sample: 'hexagon',
    modes: ['Preset shape (hexagon/diamond/star/arrow/bevel)', 'Regular N-gon polygon (enter sides 3–24)'],
    placeholder: 'Enter shape name (hexagon, octagon, diamond, star, chevron) or side count (3–24)…',
    body: `
  const PRESETS = {
    triangle: 'polygon(50% 0%, 0% 100%, 100% 100%)',
    diamond: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
    pentagon: 'polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)',
    hexagon: 'polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%)',
    octagon: 'polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)',
    bevel: 'polygon(12% 0%, 88% 0%, 100% 12%, 100% 88%, 88% 100%, 12% 100%, 0% 88%, 0% 12%)',
    chevron: 'polygon(0% 0%, 75% 0%, 100% 50%, 75% 100%, 0% 100%, 25% 50%)',
    star: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)'
  };
  function ngon(n) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n - Math.PI / 2;
      pts.push((50 + 50 * Math.cos(a)).toFixed(1) + '% ' + (50 + 50 * Math.sin(a)).toFixed(1) + '%');
    }
    return 'polygon(' + pts.join(', ') + ')';
  }
  function run(input, mode = 'Preset shape (hexagon/diamond/star/arrow/bevel)') {
    assertInput(input);
    const q = input.trim().toLowerCase();
    if (mode.startsWith('Regular') || /^\\d+$/.test(q)) {
      const n = Number(q.match(/\\d+/)?.[0] || 6);
      if (!Number.isInteger(n) || n < 3 || n > 24) throw new Error('Enter between 3 and 24 polygon sides.');
      return '.shape {\\n  clip-path: ' + ngon(n) + ';\\n}';
    }
    const p = PRESETS[q] || PRESETS.hexagon;
    return '.shape {\\n  clip-path: ' + p + ';\\n}\\n\\n/* Available presets: ' + Object.keys(PRESETS).join(', ') + ' */';
  }`,
    tests: `
test('generates preset and regular N-gon CSS clip-path polygons', () => {
  assert.ok(run('diamond').includes('50% 0%, 100% 50%, 50% 100%, 0% 50%'));
  assert.ok(run('5', 'Regular N-gon polygon (enter sides 3–24)').includes('clip-path: polygon('));
  assert.throws(() => run('2', 'Regular N-gon polygon (enter sides 3–24)'), /3 and 24/);
});`
  },
  {
    rank: 893, id: 'color-blindness-sim', name: 'Color blindness simulator (CVD)', category: 'Data & Web', icon: 'eye',
    libs: ['color'],
    description: 'Simulate Protanopia, Deuteranopia, Tritanopia, and Achromatopsia hex values.',
    tags: 'color blindness cvd protanopia deuteranopia tritanopia a11y',
    maxInputBytes: 16384, code: true,
    sample: '#e11d48',
    modes: ['All CVD simulations', 'Single color WCAG contrast vs white/black'],
    placeholder: 'Enter a HEX (#rrggbb) or rgb(r,g,b) color…',
    body: `
  const MATS = {
    Protanopia:   [0.567,0.433,0.000, 0.558,0.442,0.000, 0.000,0.242,0.758],
    Deuteranopia: [0.625,0.375,0.000, 0.700,0.300,0.000, 0.000,0.300,0.700],
    Tritanopia:   [0.950,0.050,0.000, 0.000,0.433,0.567, 0.000,0.475,0.525],
    Achromatopsia:[0.299,0.587,0.114, 0.299,0.587,0.114, 0.299,0.587,0.114]
  };
  const apply = ([r, g, b], m) => [r*m[0]+g*m[1]+b*m[2], r*m[3]+g*m[4]+b*m[5], r*m[6]+g*m[7]+b*m[8]];
  const lum = ([r, g, b]) => [r, g, b].map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); }).reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0);
  function run(input, mode = 'All CVD simulations') {
    assertInput(input);
    const rgb = parseHexRgb(input);
    const baseHex = toHex(rgb);
    if (mode.includes('contrast')) {
      const L = lum(rgb);
      const cw = ((1.05) / (L + 0.05)).toFixed(2), cb = ((L + 0.05) / 0.05).toFixed(2);
      return 'Color: ' + baseHex + '\\nContrast vs #ffffff: ' + cw + ':1\\nContrast vs #000000: ' + cb + ':1';
    }
    const lines = ['Original:      ' + baseHex + '  rgb(' + rgb.join(', ') + ')', ''];
    for (const [name, m] of Object.entries(MATS)) {
      const out = apply(rgb, m).map(Math.round);
      lines.push((name + ':').padEnd(15) + toHex(out) + '  rgb(' + out.join(', ') + ')');
    }
    return lines.join('\\n');
  }`,
    tests: `
test('simulates Protanopia, Deuteranopia, Tritanopia, and Achromatopsia accurately', () => {
  const out = run('#ff0000');
  assert.match(out, /Protanopia:\\s+#918e00/);
  assert.match(out, /Achromatopsia:\\s+#4c4c4c/);
});`
  },
  {
    rank: 894, id: 'color-mix-blend', name: 'CSS color-mix & RGB blender', category: 'Data & Web', icon: 'eye',
    libs: ['color'],
    description: 'Mix two colors in sRGB at any percentage or generate a 5-step color ramp.',
    tags: 'color mix blend interpolate gradient midpoint hex css',
    maxInputBytes: 16384, code: true,
    sample: '#2563eb, #f59e0b, 50',
    modes: ['Mix at percentage (default 50%)', '5-step blend ramp (0%–100%)'],
    placeholder: 'Enter color1, color2, and optional % (e.g. #2563eb, #f59e0b, 50)…',
    body: `
  function run(input, mode = 'Mix at percentage (default 50%)') {
    assertInput(input);
    const cols = input.match(/#[0-9a-f]{3,6}\\b/gi) || [];
    if (cols.length < 2) throw new Error('Enter two HEX colors separated by a comma (e.g. #2563eb, #f59e0b, 50).');
    const c1 = parseHexRgb(cols[0]), c2 = parseHexRgb(cols[1]);
    const mix = t => [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t].map(Math.round);
    if (mode.startsWith('5-step')) {
      return [0, 25, 50, 75, 100].map(p => String(p).padStart(3) + '%  ' + toHex(mix(p / 100))).join('\\n');
    }
    const pctM = /(?:,|\\s)(\\d+(?:\\.\\d+)?)%?\\s*$/.exec(input.trim());
    const pct = pctM ? Math.max(0, Math.min(100, Number(pctM[1]))) : 50;
    const res = mix(pct / 100);
    return [
      'Mixed (' + pct + '% B): ' + toHex(res) + '  rgb(' + res.join(', ') + ')',
      'CSS color-mix:  color-mix(in srgb, ' + toHex(c1) + ' ' + (100 - pct) + '%, ' + toHex(c2) + ' ' + pct + '%)'
    ].join('\\n');
  }`,
    tests: `
test('blends two HEX colors at midpoint and generates 5-step ramps', () => {
  assert.match(run('#000000, #ffffff, 50'), /#808080/);
  assert.match(run('#000000, #ffffff', '5-step blend ramp (0%–100%)'), /100%  #ffffff/);
});`
  },
  {
    rank: 895, id: 'color-shades-tailwind', name: 'Tailwind 50–950 shade scale', category: 'Data & Web', icon: 'eye',
    libs: ['color'],
    description: 'Generate a full 11-step 50–950 Tailwind CSS color scale and CSS variables from 1 hex.',
    tags: 'color shades tailwind 50 950 palette css variables tokens',
    maxInputBytes: 16384, code: true,
    sample: '#2563eb',
    modes: ['CSS custom properties (:root)', 'Tailwind config object'],
    placeholder: 'Enter a base brand HEX color (#2563eb)…',
    body: `
  const STEPS = [
    [50, 0.92, 255], [100, 0.84, 255], [200, 0.68, 255], [300, 0.48, 255], [400, 0.24, 255],
    [500, 0, 0],
    [600, 0.16, 0], [700, 0.34, 0], [800, 0.52, 0], [900, 0.68, 0], [950, 0.80, 0]
  ];
  function run(input, mode = 'CSS custom properties (:root)') {
    assertInput(input);
    const base = parseHexRgb(input);
    const entries = STEPS.map(([k, amt, target]) => [k, toHex(base.map(c => c + (target - c) * amt))]);
    if (mode.startsWith('Tailwind')) {
      return 'brand: {\\n' + entries.map(([k, h]) => '  ' + k + ": '" + h + "',").join('\\n') + '\\n}';
    }
    return ':root {\\n' + entries.map(([k, h]) => '  --color-brand-' + k + ': ' + h + ';').join('\\n') + '\\n}';
  }`,
    tests: `
test('generates an 11-step Tailwind 50–950 shade scale preserving 500 base hex', () => {
  const css = run('#2563eb');
  assert.ok(css.includes('--color-brand-50:'));
  assert.ok(css.includes('--color-brand-500: #2563eb;'));
  assert.ok(css.includes('--color-brand-950:'));
});`
  },
  {
    rank: 896, id: 'hsl-to-hex', name: 'HSL to HEX & RGB converter', category: 'Data & Web', icon: 'eye',
    libs: ['color'],
    description: 'Convert CSS HSL values (hsl(217 91% 60%) or 217, 91%, 60%) to HEX and RGB.',
    tags: 'hsl hex rgb color convert css palette',
    maxInputBytes: 16384, code: true,
    sample: 'hsl(217, 91%, 60%)',
    modes: ['HEX + RGB breakdown', 'HEX only'],
    placeholder: 'Enter HSL color (e.g. hsl(217, 91%, 60%) or 217 91 60)…',
    body: `
  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) [r, g, b] = [c, x, 0];
    else if (h < 120) [r, g, b] = [x, c, 0];
    else if (h < 180) [r, g, b] = [0, c, x];
    else if (h < 240) [r, g, b] = [0, x, c];
    else if (h < 300) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }
  function run(input, mode = 'HEX + RGB breakdown') {
    assertInput(input);
    const nums = (input.match(/-?\\d+(?:\\.\\d+)?/g) || []).map(Number);
    if (nums.length < 3) throw new Error('Enter H, S%, L% values (e.g. hsl(217, 91%, 60%)).');
    const [h, s, l] = nums;
    if (s < 0 || s > 100 || l < 0 || l > 100) throw new Error('Saturation and Lightness must be 0–100%.');
    const rgb = hslToRgb(h, s, l);
    const hex = toHex(rgb);
    if (mode === 'HEX only') return hex;
    return 'HEX: ' + hex + '\\nRGB: rgb(' + rgb.join(', ') + ')\\nHSL: hsl(' + normZero(h) + ', ' + normZero(s) + '%, ' + normZero(l) + '%)';
  }`,
    tests: `
test('converts HSL to exact HEX and RGB values', () => {
  assert.equal(run('hsl(0, 100%, 50%)', 'HEX only'), '#ff0000');
  assert.equal(run('hsl(120, 100%, 50%)', 'HEX only'), '#00ff00');
  assert.equal(run('hsl(240, 100%, 50%)', 'HEX only'), '#0000ff');
});`
  },
  {
    rank: 897, id: 'rgb-to-hex', name: 'RGB to HEX & HSL converter', category: 'Data & Web', icon: 'eye',
    libs: ['color'],
    description: 'Convert RGB or RGBA triplets (rgb(37, 99, 235) or 37 99 235) to HEX and HSL.',
    tags: 'rgb rgba hex hsl color convert css',
    maxInputBytes: 16384, code: true,
    sample: 'rgb(37, 99, 235)',
    modes: ['HEX + HSL breakdown', 'HEX only'],
    placeholder: 'Enter RGB values (e.g. rgb(37, 99, 235) or 37, 99, 235)…',
    body: `
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0, s = 0; const l = (max + min) / 2;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
  }
  function run(input, mode = 'HEX + HSL breakdown') {
    assertInput(input);
    const nums = (input.match(/-?\\d+(?:\\.\\d+)?/g) || []).map(Number);
    if (nums.length < 3) throw new Error('Enter R, G, B numbers (0–255).');
    const [r, g, b] = nums.slice(0, 3).map(Math.round);
    if ([r, g, b].some(v => v < 0 || v > 255)) throw new Error('RGB channels must be between 0 and 255.');
    const hex = toHex([r, g, b]);
    if (mode === 'HEX only') return hex;
    const [h, s, l] = rgbToHsl(r, g, b);
    return 'HEX: ' + hex + '\\nRGB: rgb(' + r + ', ' + g + ', ' + b + ')\\nHSL: hsl(' + h + ', ' + s + '%, ' + l + '%)';
  }`,
    tests: `
test('converts RGB channels to exact HEX and HSL values', () => {
  assert.equal(run('rgb(37, 99, 235)', 'HEX only'), '#2563eb');
  assert.match(run('255, 0, 0'), /hsl\\(0, 100%, 50%\\)/);
  assert.throws(() => run('300, 0, 0'), /between 0 and 255/);
});`
  },
  {
    rank: 898, id: 'cmyk-to-rgb', name: 'CMYK ↔ RGB / HEX converter', category: 'Data & Web', icon: 'eye',
    libs: ['color'],
    description: 'Convert print CMYK percentages (C, M, Y, K) to sRGB / HEX and back cleanly.',
    tags: 'cmyk rgb hex print color convert design cyan magenta',
    maxInputBytes: 16384, code: true,
    sample: '84, 58, 0, 8',
    modes: ['CMYK (%) to RGB & HEX', 'HEX / RGB to CMYK (%)'],
    placeholder: 'Enter C, M, Y, K percentages (0–100) or #hex color…',
    body: `
  function run(input, mode = 'CMYK (%) to RGB & HEX') {
    assertInput(input);
    if (mode.startsWith('HEX')) {
      const [r, g, b] = parseHexRgb(input);
      const rp = r / 255, gp = g / 255, bp = b / 255;
      const k = 1 - Math.max(rp, gp, bp);
      const c = k === 1 ? 0 : (1 - rp - k) / (1 - k);
      const m = k === 1 ? 0 : (1 - gp - k) / (1 - k);
      const y = k === 1 ? 0 : (1 - bp - k) / (1 - k);
      const p = v => normZero((v * 100).toFixed(1)) + '%';
      return 'CMYK: cmyk(' + [c, m, y, k].map(p).join(', ') + ')\\nHEX:  ' + toHex([r, g, b]);
    }
    const nums = (input.match(/-?\\d+(?:\\.\\d+)?/g) || []).map(Number);
    if (nums.length < 4) throw new Error('Enter four CMYK percentages (0–100), e.g. "84, 58, 0, 8".');
    const [c, m, y, k] = nums.slice(0, 4);
    if ([c, m, y, k].some(v => v < 0 || v > 100)) throw new Error('CMYK values must be between 0 and 100%.');
    const rgb = [
      Math.round(255 * (1 - c / 100) * (1 - k / 100)),
      Math.round(255 * (1 - m / 100) * (1 - k / 100)),
      Math.round(255 * (1 - y / 100) * (1 - k / 100))
    ];
    return 'HEX:  ' + toHex(rgb) + '\\nRGB:  rgb(' + rgb.join(', ') + ')\\nCMYK: ' + [c, m, y, k].map(v => normZero(v) + '%').join(', ');
  }`,
    tests: `
test('converts CMYK to RGB/HEX and HEX back to CMYK accurately', () => {
  assert.match(run('0, 100, 100, 0'), /#ff0000/);
  assert.match(run('0, 0, 0, 100'), /#000000/);
  assert.match(run('#00ffff', 'HEX / RGB to CMYK (%)'), /100%, 0%, 0%, 0%/);
});`
  },
  {
    rank: 899, id: 'canonical-tag-gen', name: 'Canonical link tag generator', category: 'Data & Web', icon: 'link',
    libs: ['html'],
    description: 'Normalize URLs (lowercase host, strip query/hash) and emit SEO canonical tags.',
    tags: 'canonical link seo rel tag normalize url duplicate',
    maxInputBytes: 32768, code: true,
    sample: 'https://Example.INVALID/tools/json/?utm_source=demo#top',
    modes: ['HTML <link rel="canonical"> (strip query & hash)', 'Keep query params', 'HTTP Link header'],
    placeholder: 'Paste one or more http(s):// URLs…',
    body: `
  function normUrl(raw, keepQuery) {
    let u;
    try { u = new URL(raw.trim()); } catch { throw new Error('Invalid URL: "' + raw.trim() + '".'); }
    if (!/^https?:$/i.test(u.protocol)) throw new Error('Canonical URL must use http:// or https://.');
    u.hash = '';
    if (!keepQuery) u.search = '';
    return u.toString();
  }
  function run(input, mode = 'HTML <link rel="canonical"> (strip query & hash)') {
    assertInput(input);
    const urls = input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trim()).filter(Boolean);
    if (!urls.length) throw new Error('Enter at least one http(s):// URL.');
    const keepQ = mode === 'Keep query params';
    const hdr = mode === 'HTTP Link header';
    return urls.map(raw => {
      const c = normUrl(raw, keepQ);
      return hdr ? 'Link: <' + c + '>; rel="canonical"' : '<link rel="canonical" href="' + escHtml(c) + '">';
    }).join('\\n');
  }`,
    tests: `
test('normalizes canonical URLs stripping fragments and query strings safely', () => {
  assert.equal(run('https://Example.INVALID/page?utm=1#h'), '<link rel="canonical" href="https://example.invalid/page">');
  assert.equal(run('https://example.invalid/p', 'HTTP Link header'), 'Link: <https://example.invalid/p>; rel="canonical"');
  assert.throws(() => run('javascript:alert(1)'), /must use http/);
});`
  },
  {
    rank: 900, id: 'utm-stripper', name: 'Tracking & UTM parameter stripper', category: 'Data & Web', icon: 'link',
    description: 'Clean URLs locally by removing utm_*, fbclid, gclid, mc_cid, and referral trackers.',
    tags: 'utm strip tracking clean url privacy fbclid gclid',
    maxInputBytes: 200000, code: true,
    sample: 'https://example.invalid/guide?id=42&utm_source=newsletter&utm_medium=email&fbclid=abc123\nhttps://example.invalid/docs?gclid=xyz&page=2',
    modes: ['Strip known trackers (keep app params)', 'Strip ALL query parameters', 'Report removed trackers'],
    placeholder: 'Paste one or more URLs with tracking parameters…',
    body: `
  const TRACKERS = /^(?:utm_[a-z0-9_]+|fbclid|gclid|dclid|msclkid|yclid|twclid|igshid|mc_cid|mc_eid|ref_src|ref_url|_hsenc|_hsmi|vero_id|oly_anon_id|oly_enc_id|mkt_tok|si)$/i;
  function cleanOne(raw, stripAll) {
    let u;
    try { u = new URL(raw.trim()); } catch { throw new Error('Invalid URL: "' + raw.trim() + '".'); }
    if (!/^https?:$/i.test(u.protocol)) throw new Error('URL must use http:// or https://.');
    const removed = [];
    for (const k of [...u.searchParams.keys()]) {
      if (stripAll || TRACKERS.test(k)) { removed.push(k); u.searchParams.delete(k); }
    }
    return { clean: u.toString(), removed };
  }
  function run(input, mode = 'Strip known trackers (keep app params)') {
    assertInput(input);
    const urls = input.replace(/\\r\\n?/g, '\\n').split('\\n').map(l => l.trim()).filter(Boolean);
    if (!urls.length) return '';
    const all = mode.includes('ALL');
    const results = urls.map(u => cleanOne(u, all));
    if (mode.startsWith('Report')) {
      return results.map(r => r.clean + '  [removed: ' + (r.removed.length ? r.removed.join(', ') : 'none') + ']').join('\\n');
    }
    return results.map(r => r.clean).join('\\n');
  }`,
    tests: `
test('strips UTM, fbclid, and gclid trackers while preserving functional query params', () => {
  assert.equal(run('https://example.invalid/p?id=42&utm_source=x&fbclid=1'), 'https://example.invalid/p?id=42');
  assert.equal(run('https://example.invalid/p?id=42', 'Strip ALL query parameters'), 'https://example.invalid/p');
  assert.throws(() => run('javascript:alert(1)'), /must use http/);
});`
  }
];

const ALL_SPECS = [...TEXT_SPECS, ...DATA_SPECS];
if (TEXT_SPECS.length !== 50 || DATA_SPECS.length !== 50 || ALL_SPECS.length !== 100) {
  throw new Error(`Expected 50 Text + 50 Data = 100 specs, got ${TEXT_SPECS.length}+${DATA_SPECS.length}`);
}

// Programmatically assert 0 ID collisions against existing tools outside Ranks 801..900
const existingIds = new Map();
const toolsRoot = path.join(ROOT_DIR, 'tools');
for (const cat of fs.readdirSync(toolsRoot)) {
  const catPath = path.join(toolsRoot, cat);
  if (!fs.statSync(catPath).isDirectory()) continue;
  for (const id of fs.readdirSync(catPath)) {
    const mp = path.join(catPath, id, 'meta.json');
    if (!fs.existsSync(mp)) continue;
    const m = JSON.parse(fs.readFileSync(mp, 'utf8'));
    if (m.rank < 801 || m.rank > 900) existingIds.set(id, `${cat}/${id} (rank ${m.rank})`);
  }
}

const ownSeen = new Set();
for (let i = 0; i < ALL_SPECS.length; i++) {
  const spec = ALL_SPECS[i];
  const expectedRank = 801 + i;
  if (spec.rank !== expectedRank) throw new Error(`Rank mismatch at ${i}: expected ${expectedRank}, got ${spec.rank} (${spec.id})`);
  if (ownSeen.has(spec.id)) throw new Error(`Duplicate ID in factory: ${spec.id}`);
  if (existingIds.has(spec.id)) throw new Error(`ID collision with existing tool: ${spec.id} -> ${existingIds.get(spec.id)}`);
  ownSeen.add(spec.id);
}

for (const spec of ALL_SPECS) {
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
    tier: 3,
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

console.log(`Generated ${ALL_SPECS.length} Wave 6 Text & Data tools (Ranks 801..900) with 0 ID collisions.`);

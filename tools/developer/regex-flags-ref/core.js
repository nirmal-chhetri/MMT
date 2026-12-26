(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["regex-flags-ref"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const FLAGS = [
    ['d','hasIndices','Generate start/end match indices (.indices) for substrings and capture groups (ES2022).'],
    ['g','global','Find all matches rather than stopping after the first match.'],
    ['i','ignoreCase','Case-insensitive matching.'],
    ['m','multiline','^ and $ match the start/end of every line, not just the whole string.'],
    ['s','dotAll','Dot (.) also matches newline characters (\n, \r, U+2028, U+2029).'],
    ['u','unicode','Full Unicode code-point mode (surrogate pairs, \\u{...}, \\p{...} property escapes).'],
    ['v','unicodeSets','Unicode Sets mode (ES2024): set operations (--/&&) and string properties. Incompatible with u.'],
    ['y','sticky','Matches strictly at lastIndex without scanning forward.']
  ].map(([flag, prop, desc]) => ({ flag, prop, desc }));
  const MAP = Object.fromEntries(FLAGS.map(f => [f.flag, f]));
  function inspectFlags(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const raw = input.trim().replace(/^\/|\/$/g, '');
    if (!raw) return { valid: true, canonical: '', flags: FLAGS, warnings: [] };
    const seen = new Set(), items = [], errors = [];
    for (const ch of raw) {
      if (!MAP[ch]) errors.push(`Unknown flag "${ch}". Valid JS flags: dgimsuvy.`);
      else if (seen.has(ch)) errors.push(`Duplicate flag "${ch}".`);
      else { seen.add(ch); items.push(MAP[ch]); }
    }
    if (seen.has('u') && seen.has('v')) errors.push('Flags "u" and "v" cannot be combined in the same RegExp (SyntaxError).');
    if (errors.length) throw new Error(errors.join(' '));
    return { valid: true, canonical: Array.from(seen).sort().join(''), flags: items };
  }
  function run(input, mode = 'Inspect flags') {
    const r = mode === 'All flags' ? { canonical: 'dgimsuvy', flags: FLAGS } : inspectFlags(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`Canonical flags: /${r.canonical}`, '', ...r.flags.map(f => `  ${f.flag} (${f.prop.padEnd(11)}) — ${f.desc}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, FLAGS, inspectFlags, run, panelConfig: {
    sample: 'gimsu', modes: ['Inspect flags', 'All flags', 'JSON'], code: true,
    placeholder: 'Enter JS RegExp flags (e.g., gim, dgu, gv)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

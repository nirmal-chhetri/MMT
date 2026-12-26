(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["regex-cheat-lookup"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const ITEMS = [
    ['^ / $','Anchor','Start / end of string (or line with /m)'],
    ['\\b / \\B','Anchor','Word boundary / non-word boundary'],
    ['\\d / \\D','Class','Digit [0-9] / non-digit'],
    ['\\w / \\W','Class','Word char [A-Za-z0-9_] / non-word'],
    ['\\s / \\S','Class','Whitespace / non-whitespace'],
    ['.','Class','Any char except line terminators (all chars with /s)'],
    ['[abc] / [^abc]','Class','Character set / negated character set'],
    ['* / + / ?','Quantifier','0+, 1+, or 0..1 repetitions (greedy)'],
    ['*? / +? / ??','Quantifier','Lazy (non-greedy) minimal repetitions'],
    ['{n,m}','Quantifier','Between n and m repetitions'],
    ['(abc)','Group','Capturing group ($1, \\1)'],
    ['(?:abc)','Group','Non-capturing group (no backreference)'],
    ['(?<name>abc)','Group','Named capturing group (\\k<name>)'],
    ['(?=abc)','Lookaround','Positive lookahead (must follow)'],
    ['(?!abc)','Lookaround','Negative lookahead (must not follow)'],
    ['(?<=abc)','Lookaround','Positive lookbehind (must precede)'],
    ['(?<!abc)','Lookaround','Negative lookbehind (must not precede)'],
    ['\\p{Letter}','Unicode','Unicode property escape (requires /u or /v)'],
    ['a|b','Alternation','Match a or b (left-to-right)']
  ].map(([token, category, meaning]) => ({ token, category, meaning }));
  function lookupRegexSyntax(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 512 byte limit.');
    const q = query.trim().toLowerCase();
    if (!q) return ITEMS;
    const hits = ITEMS.filter(x => `${x.token} ${x.category} ${x.meaning}`.toLowerCase().includes(q));
    if (!hits.length) throw new Error(`No regex syntax entry matches "${query.trim()}".`);
    return hits;
  }
  function run(input, mode = 'Search') {
    const rows = mode === 'All tokens' ? ITEMS : lookupRegexSyntax(input);
    return ['TOKEN           CATEGORY     MEANING', ...rows.map(r => `${r.token.padEnd(14)}  ${r.category.padEnd(11)}  ${r.meaning}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, ITEMS, lookupRegexSyntax, run, panelConfig: {
    sample: 'lookaround', modes: ['Search', 'All tokens'], code: true,
    placeholder: 'Search regex syntax (lookaround, quantifier, unicode, group)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["glob-to-regex"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 4096;
  const enc = new TextEncoder();
  function globToRegex(pattern, opts = {}) {
    if (typeof pattern !== 'string') throw new TypeError('Pattern must be a string.');
    if (enc.encode(pattern).length > MAX_INPUT_BYTES) throw new Error('Pattern exceeds the 4,096 byte limit.');
    const p = pattern.trim();
    if (!p) throw new Error('Enter a glob pattern (e.g., src/**/*.{js,ts}).');
    let out = '', braceDepth = 0;
    for (let i = 0; i < p.length; i++) {
      const c = p[i];
      if (c === '\\' && i + 1 < p.length) {
        out += '\\' + p[++i].replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
      } else if (c === '*') {
        if (p[i + 1] === '*') {
          while (p[i + 1] === '*') i++;
          if (p[i + 1] === '/') { out += '(?:.*/)?'; i++; }
          else out += '.*';
        } else {
          out += '[^/]*';
        }
      } else if (c === '?') {
        out += '[^/]';
      } else if (c === '[') {
        let j = i + 1, cls = '[';
        if (p[j] === '!' || p[j] === '^') { cls += '^'; j++; }
        if (p[j] === ']') { cls += '\\]'; j++; }
        while (j < p.length && p[j] !== ']') {
          if (p[j] === '\\' && j + 1 < p.length) { cls += '\\' + p[j + 1]; j += 2; }
          else { cls += p[j] === '/' ? '\\/' : p[j]; j++; }
        }
        if (j >= p.length) throw new Error('Unclosed "[" character class in glob pattern.');
        out += cls + ']';
        i = j;
      } else if (c === '{') {
        if (++braceDepth > 4) throw new Error('Brace nesting exceeds maximum depth of 4.');
        out += '(?:';
      } else if (c === '}') {
        if (braceDepth === 0) throw new Error('Unmatched "}" in glob pattern.');
        braceDepth--;
        out += ')';
      } else if (c === ',' && braceDepth > 0) {
        out += '|';
      } else if (/[.+^$()|/\\]/.test(c)) {
        out += '\\' + c;
      } else {
        out += c;
      }
    }
    if (braceDepth !== 0) throw new Error('Unclosed "{" brace group in glob pattern.');
    const source = opts.anchored === false ? out : '^' + out + '$';
    const re = new RegExp(source);
    return { source: re.source, literal: '/' + re.source + '/' };
  }
  function run(input, mode = 'Anchored regex') {
    const r = globToRegex(input, { anchored: mode !== 'Unanchored' });
    return `Regex literal : ${r.literal}\nRegExp source : ${r.source}`;
  }
  return { MAX_INPUT_BYTES, globToRegex, run, panelConfig: {
    sample: 'src/**/*.{js,mjs}', modes: ['Anchored regex', 'Unanchored'], code: true,
    placeholder: 'e.g., src/**/*.{js,ts} or docs/[!_]*.md…', limitText: 'Up to 4,096 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));

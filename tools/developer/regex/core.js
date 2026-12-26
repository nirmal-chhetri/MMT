(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['regex'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 100000;
  const MAX_PATTERN_BYTES = 2048;
  const FILE_MODE_CHAR_LIMIT = 10000;
  const MAX_MATCHES = 250;
  const VALID_FLAGS = new Set(['g', 'i', 'm', 's', 'u', 'v', 'y']);
  const encoder = new TextEncoder();

  function validateFlags(flags) {
    if (typeof flags !== 'string') throw new TypeError('Flags must be a string.');
    const seen = new Set();
    let out = '';
    for (const ch of flags) {
      if (!VALID_FLAGS.has(ch)) {
        throw new Error(`Unsupported regex flag "${ch}".`);
      }
      if (!seen.has(ch)) {
        seen.add(ch);
        out += ch;
      }
    }
    return out;
  }

  function readQuantifier(pattern, pos) {
    const ch = pattern[pos];
    if (ch === '*' || ch === '+' || ch === '?') {
      const lazy = pattern[pos + 1] === '?' ? 1 : 0;
      return { end: pos + 1 + lazy, rep: ch !== '?', varQ: true, unb: ch !== '?', opt: ch !== '+' };
    }
    if (ch === '{') {
      const m = /^\{(\d+)(?:,(\d*))?\}/.exec(pattern.slice(pos));
      if (m) {
        const min = Number(m[1]);
        const max = m[2] === undefined ? min : (m[2] === '' ? Infinity : Number(m[2]));
        if (min > 1000 || (Number.isFinite(max) && max > 1000)) {
          throw new Error('Quantifiers above 1,000 are blocked in file:// safe mode.');
        }
        const lazy = pattern[pos + m[0].length] === '?' ? 1 : 0;
        return { end: pos + m[0].length + lazy, rep: max > min && (max > 1 || max === Infinity), varQ: max !== min, unb: max === Infinity, opt: min === 0 };
      }
    }
    return null;
  }

  function atomsOverlap(a, b) {
    if (!a || !b) return false;
    if (a === 'any' || b === 'any' || a === b) return true;
    const check = (x, y) => (x === 'word' && (y === 'digit' || (y.startsWith('lit:') && /\w/.test(y[4]))))
      || (x === 'digit' && y.startsWith('lit:') && /\d/.test(y[4]))
      || (x === 'ws' && y.startsWith('lit:') && /\s/.test(y[4]));
    return check(a, b) || check(b, a);
  }

  // Static ReDoS complexity guard used in synchronous file:// fallback mode.
  function inspectRegexPattern(pattern) {
    if (typeof pattern !== 'string') throw new TypeError('Pattern must be a string.');
    if (!pattern) throw new Error('Enter a regular expression pattern.');
    if (encoder.encode(pattern).length > MAX_PATTERN_BYTES) {
      throw new Error('Pattern exceeds the 2,048 byte limit.');
    }

    const mk = () => ({ hasVar: false, hasAlt: false, prevKind: null, wilds: 0 });
    const stack = [mk()];
    let inClass = false, classStart = 0, i = 0;

    function applyQ(q, kind, isWild) {
      const top = stack[stack.length - 1];
      if (!q) { top.prevKind = null; return; }
      if (q.varQ) top.hasVar = true;
      if (q.rep) {
        if (atomsOverlap(top.prevKind, kind)) {
          throw new Error('Adjacent repeating quantifiers are blocked in file:// safe mode to prevent ReDoS.');
        }
        if (isWild && q.unb && ++top.wilds > 1) {
          throw new Error('Multiple unbounded wildcard quantifiers are blocked in file:// safe mode to prevent ReDoS.');
        }
        top.prevKind = kind;
      } else if (!q.opt) {
        top.prevKind = null;
      }
    }

    while (i < pattern.length) {
      const ch = pattern[i];
      if (ch === '\\') {
        const next = pattern[i + 1];
        if (!next) throw new Error('Trailing backslash in pattern.');
        if (!inClass && (/[1-9]/.test(next) || next === 'k')) {
          throw new Error('Backreferences (\\1, \\k<...>) are blocked in file:// safe mode.');
        }
        i += 2;
        if (!inClass) {
          const kind = next === 's' ? 'ws' : next === 'd' ? 'digit' : next === 'w' ? 'word'
            : (next === 'S' || next === 'D' || next === 'W' || next === 'p' || next === 'P') ? 'any'
            : 'lit:' + next.toLowerCase();
          const q = readQuantifier(pattern, i);
          applyQ(q, kind, false);
          if (q) i = q.end;
        }
        continue;
      }
      if (inClass) {
        if (ch === ']') {
          const b = pattern.slice(classStart, i);
          const isWild = /^(?:\\s\\S|\\S\\s|\\d\\D|\\D\\d|\\w\\W|\\W\\w)$/.test(b);
          inClass = false;
          i++;
          const q = readQuantifier(pattern, i);
          applyQ(q, 'any', isWild);
          if (q) i = q.end;
        } else i++;
        continue;
      }
      if (ch === '[') {
        inClass = true; i++; classStart = i;
        if (pattern[i] === '^') i++;
        if (pattern[i] === ']') i++;
        continue;
      }
      if (ch === '(') {
        if (/^\(\?(?:[=!]|<[=!])/.test(pattern.slice(i, i + 4))) {
          throw new Error('Lookarounds (?= / ?! / ?<= / ?<!) are blocked in file:// safe mode.');
        }
        stack.push(mk()); i++; continue;
      }
      if (ch === ')') {
        if (stack.length > 1) {
          const f = stack.pop(), p = stack[stack.length - 1];
          i++;
          const q = readQuantifier(pattern, i);
          if (q && q.rep && (f.hasVar || f.hasAlt)) {
            throw new Error('Nested quantifiers or quantified alternations are blocked in file:// safe mode to prevent ReDoS.');
          }
          if (f.hasVar) p.hasVar = true;
          if (f.hasAlt) p.hasAlt = true;
          if ((p.wilds += f.wilds) > 1) {
            throw new Error('Multiple unbounded wildcard quantifiers are blocked in file:// safe mode to prevent ReDoS.');
          }
          if (q) { applyQ(q, 'any', false); i = q.end; }
          else p.prevKind = f.prevKind;
          continue;
        }
        i++; continue;
      }
      if (ch === '|') {
        const top = stack[stack.length - 1];
        top.hasAlt = true; top.prevKind = null; top.wilds = 0; i++; continue;
      }
      const isDot = ch === '.';
      i++;
      const q = readQuantifier(pattern, i);
      applyQ(q, isDot ? 'any' : 'lit:' + ch.toLowerCase(), isDot);
      if (q) i = q.end;
    }

    return true;
  }

  function runRegex(pattern, flags = 'g', text = '', options = {}) {
    if (typeof text !== 'string') throw new TypeError('Test text must be a string.');
    if (encoder.encode(text).length > MAX_INPUT_BYTES) {
      throw new Error('Test text exceeds the 100,000 byte limit.');
    }
    if (options.fileMode && text.length > FILE_MODE_CHAR_LIMIT) {
      throw new Error(`file:// fallback limits test text to ${FILE_MODE_CHAR_LIMIT.toLocaleString()} characters.`);
    }
    if (!pattern) throw new Error('Enter a regular expression pattern.');
    if (encoder.encode(pattern).length > MAX_PATTERN_BYTES) {
      throw new Error('Pattern exceeds the 2,048 byte limit.');
    }

    const cleanFlags = validateFlags(flags);
    if (options.strictGuard) {
      inspectRegexPattern(pattern);
    }

    let re;
    try {
      re = new RegExp(pattern, cleanFlags);
    } catch (error) {
      throw new Error('Invalid regular expression: ' + error.message);
    }

    const maxMatches = options.maxMatches || MAX_MATCHES;
    const matches = [];
    let truncated = false;

    if (!re.global && !re.sticky) {
      const m = re.exec(text);
      if (m) {
        matches.push({
          index: m.index,
          end: m.index + m[0].length,
          match: m[0],
          groups: m.slice(1)
        });
      }
    } else {
      let m;
      while ((m = re.exec(text)) !== null) {
        if (matches.length >= maxMatches) {
          truncated = true;
          break;
        }
        matches.push({
          index: m.index,
          end: m.index + m[0].length,
          match: m[0],
          groups: m.slice(1)
        });
        if (m[0].length === 0) {
          if (re.lastIndex >= text.length) break;
          const cp = (re.unicode || re.unicodeSets) ? text.codePointAt(re.lastIndex) : 0;
          re.lastIndex += cp > 0xffff ? 2 : 1;
        }
      }
    }

    return {
      pattern,
      flags: cleanFlags,
      matches,
      count: matches.length,
      truncated
    };
  }

  return {
    MAX_INPUT_BYTES,
    MAX_PATTERN_BYTES,
    FILE_MODE_CHAR_LIMIT,
    MAX_MATCHES,
    validateFlags,
    inspectRegexPattern,
    runRegex
  };
}));

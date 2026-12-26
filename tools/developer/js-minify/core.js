(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['js-minify'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();
  const REGEX_PREV_KW = new Set(['return', 'case', 'throw', 'typeof', 'void', 'delete', 'in', 'of', 'instanceof', 'yield', 'await', 'else', 'do']);

  function canStartRegex(prev) {
    if (!prev) return true;
    if (prev.t === 'word') return REGEX_PREV_KW.has(prev.v);
    if (prev.t === 'p') return '([{:;,=!?&|+-*%^~<>'.includes(prev.v[prev.v.length - 1]);
    return false;
  }

  function lexJs(src) {
    const tokens = [];
    let i = 0, n = src.length, lastSig = null;

    function readTemplate() {
      const st = i++;
      let exprDepth = 0;
      while (i < n) {
        const c = src[i];
        if (c === '\\') { i += 2; continue; }
        if (exprDepth === 0 && c === '`') { i++; return src.slice(st, i); }
        if (exprDepth === 0 && c === '$' && src[i + 1] === '{') { exprDepth = 1; i += 2; continue; }
        if (exprDepth > 0) {
          if (c === '{') exprDepth++;
          else if (c === '}') exprDepth--;
          else if (c === '"' || c === "'") {
            const q = c; i++;
            while (i < n && src[i] !== q) { if (src[i] === '\\') i++; i++; }
          } else if (c === '`') { readTemplate(); continue; }
        }
        i++;
      }
      throw new Error('Unterminated template literal in JavaScript.');
    }

    while (i < n) {
      const c = src[i];
      if (c === '\n') { tokens.push({ t: 'nl', v: '\n' }); i++; continue; }
      if (/[ \t\f\v]/.test(c)) {
        while (i < n && /[ \t\f\v]/.test(src[i])) i++;
        tokens.push({ t: 'ws', v: ' ' });
        continue;
      }
      if (c === '/' && src[i + 1] === '/') {
        const st = i; i += 2;
        while (i < n && src[i] !== '\n') i++;
        tokens.push({ t: 'lc', v: src.slice(st, i) });
        continue;
      }
      if (c === '/' && src[i + 1] === '*') {
        const st = i, end = src.indexOf('*/', i + 2);
        if (end === -1) throw new Error('Unterminated block comment (/* ... */).');
        tokens.push({ t: 'bc', v: src.slice(st, end + 2) });
        i = end + 2;
        continue;
      }
      if (c === '"' || c === "'") {
        const q = c, st = i++;
        let closed = false;
        while (i < n) {
          if (src[i] === '\\') { i += 2; continue; }
          if (src[i] === '\n') break;
          if (src[i] === q) { i++; closed = true; break; }
          i++;
        }
        if (!closed) throw new Error('Unterminated string literal in JavaScript.');
        const tok = { t: 'str', v: src.slice(st, i) };
        tokens.push(tok); lastSig = tok;
        continue;
      }
      if (c === '`') {
        const tok = { t: 'str', v: readTemplate() };
        tokens.push(tok); lastSig = tok;
        continue;
      }
      if (c === '/' && canStartRegex(lastSig)) {
        const st = i++;
        let inClass = false, closed = false;
        while (i < n && src[i] !== '\n') {
          if (src[i] === '\\') { i += 2; continue; }
          if (src[i] === '[') inClass = true;
          else if (src[i] === ']') inClass = false;
          else if (src[i] === '/' && !inClass) { i++; closed = true; break; }
          i++;
        }
        if (!closed) throw new Error('Unterminated regular expression literal.');
        while (i < n && /[a-z]/i.test(src[i])) i++;
        const tok = { t: 're', v: src.slice(st, i) };
        tokens.push(tok); lastSig = tok;
        continue;
      }
      if (/[A-Za-z0-9_$]/.test(c)) {
        const st = i++;
        while (i < n && /[A-Za-z0-9_$]/.test(src[i])) i++;
        const tok = { t: 'word', v: src.slice(st, i) };
        tokens.push(tok); lastSig = tok;
        continue;
      }
      const three = src.slice(i, i + 3), two = src.slice(i, i + 2);
      const op = ['===', '!==', '>>>', '...', '??=', '&&=', '||=', '**='].includes(three) ? three
        : ['==', '!=', '<=', '>=', '&&', '||', '??', '=>', '++', '--', '+=', '-=', '*=', '/=', '%=', '?.', '**', '<<', '>>'].includes(two) ? two
          : c;
      const tok = { t: 'p', v: op };
      tokens.push(tok); lastSig = tok;
      i += op.length;
    }
    return tokens;
  }

  function needsGap(a, b) {
    if (!a || !b) return false;
    if (a.t === 'word' && b.t === 'word') return true;
    if ((a.v.endsWith('+') && b.v.startsWith('+')) || (a.v.endsWith('-') && b.v.startsWith('-'))) return true;
    if (a.v === '/' && b.v.startsWith('/')) return true;
    return false;
  }

  function minifyJs(tokens) {
    let out = '', prev = null, sawNl = false;
    for (const tok of tokens) {
      if (tok.t === 'ws') continue;
      if (tok.t === 'lc') { sawNl = true; continue; }
      if (tok.t === 'bc') { if (tok.v.includes('\n')) sawNl = true; continue; }
      if (tok.t === 'nl') { sawNl = true; continue; }
      if (prev) {
        const asi = sawNl && !'{([,;'.includes(prev.v) && !'})],;.'.includes(tok.v) && !'?:+-*/%=&|<>'.includes(prev.v[prev.v.length - 1]);
        if (asi) out += '\n';
        else if (needsGap(prev, tok)) out += ' ';
      }
      out += tok.v;
      prev = tok;
      sawNl = false;
    }
    return out.trim();
  }

  function formatJsTokens(tokens, step) {
    const out = [];
    let depth = 0, lineStart = true, prev = null;
    const nl = () => {
      while (out.length && out[out.length - 1] === ' ') out.pop();
      if (out.length && !out[out.length - 1].endsWith('\n')) out.push('\n' + step.repeat(depth));
      lineStart = true;
    };

    for (const tok of tokens) {
      if (tok.t === 'ws') {
        if (!lineStart && out.length && out[out.length - 1] !== ' ') out.push(' ');
        continue;
      }
      if (tok.t === 'nl') {
        if (!lineStart) nl();
        continue;
      }
      if (tok.t === 'lc' || tok.t === 'bc') {
        if (!lineStart && out.length && out[out.length - 1] !== ' ') out.push(' ');
        out.push(tok.v);
        if (tok.t === 'lc') nl();
        else lineStart = false;
        continue;
      }
      if (tok.v === '{') {
        if (!lineStart && prev && prev.v !== '(' && prev.v !== '[' && out[out.length - 1] !== ' ') out.push(' ');
        out.push('{');
        depth++;
        nl();
        prev = tok;
        continue;
      }
      if (tok.v === '}') {
        depth = Math.max(0, depth - 1);
        while (out.length && /^[ \t]*$/.test(out[out.length - 1])) out.pop();
        if (out.length && out[out.length - 1].startsWith('\n')) out[out.length - 1] = '\n' + step.repeat(depth);
        else if (out.length) out.push('\n' + step.repeat(depth));
        out.push('}');
        lineStart = false;
        prev = tok;
        continue;
      }
      if (tok.v === ';') {
        while (out.length && out[out.length - 1] === ' ') out.pop();
        out.push(';');
        nl();
        prev = tok;
        continue;
      }
      if (lineStart && out.length && out[out.length - 1].startsWith('\n')) {
        out[out.length - 1] = '\n' + step.repeat(depth);
      } else if (!lineStart && needsGap(prev, tok) && out[out.length - 1] !== ' ') {
        out.push(' ');
      }
      out.push(tok.v);
      lineStart = false;
      prev = tok;
    }
    return out.join('').trim();
  }

  function formatJs(input, mode = 'Minify') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const src = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    if (!src) return '';
    const tokens = lexJs(src);
    const out = mode === 'Minify'
      ? minifyJs(tokens)
      : formatJsTokens(tokens, mode === 'Format (4 spaces)' ? '    ' : '  ');
    if (out.length > MAX_OUTPUT_CHARS) throw new Error('Output exceeds the 1,000,000 character limit.');
    return out;
  }

  return {
    MAX_INPUT_BYTES, MAX_OUTPUT_CHARS, lexJs, formatJs,
    panelConfig: {
      sample: '// Greet safely\nfunction greet(name) {\n  const re = /https?:\\/\\//i;\n  return `Hello, ${name}!` /* inline */;\n}',
      modes: ['Minify', 'Format (2 spaces)', 'Format (4 spaces)'],
      code: true,
      placeholder: 'Paste JavaScript code here…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatJs
    }
  };
}));

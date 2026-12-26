(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['css-minify'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function tokenizeCss(src) {
    const out = [];
    let i = 0, n = src.length;
    while (i < n) {
      const c = src[i];
      if (/\s/.test(c)) {
        while (i < n && /\s/.test(src[i])) i++;
        out.push({ t: 'ws', v: ' ' });
        continue;
      }
      if (c === '/' && src[i + 1] === '*') {
        const end = src.indexOf('*/', i + 2);
        if (end === -1) throw new Error('Unterminated CSS comment (/* ... */).');
        out.push({ t: 'comment', v: src.slice(i, end + 2) });
        i = end + 2;
        continue;
      }
      if (c === '"' || c === "'") {
        const q = c, st = i++;
        let closed = false;
        while (i < n) {
          if (src[i] === '\\') { i += 2; continue; }
          if (src[i] === q) { i++; closed = true; break; }
          i++;
        }
        if (!closed) throw new Error('Unterminated CSS string literal.');
        out.push({ t: 'str', v: src.slice(st, i) });
        continue;
      }
      if ('{};:,'.includes(c)) {
        out.push({ t: 'p', v: c });
        i++;
        continue;
      }
      const st = i;
      while (i < n && !/[\s{};:,"']/.test(src[i]) && !(src[i] === '/' && src[i + 1] === '*')) i++;
      out.push({ t: 'tok', v: src.slice(st, i) });
    }
    return out;
  }

  function minifyCss(tokens) {
    const list = tokens.filter(x => x.t !== 'comment');
    let res = '';
    for (let i = 0; i < list.length; i++) {
      const cur = list[i], prev = list[i - 1], next = list[i + 1];
      if (cur.t === 'ws') {
        if (!prev || !next) continue;
        if ('{};:,'.includes(prev.v) || '{};:,'.includes(next.v)) continue;
        res += ' ';
        continue;
      }
      const nextSig = next?.t === 'ws' ? list[i + 2] : next;
      if (cur.v === ';' && nextSig && nextSig.v === '}') continue;
      res += cur.v;
    }
    return res.trim();
  }

  function formatCssTokens(tokens, step) {
    const out = [];
    let depth = 0, inDecl = false, lineStart = true;
    const nl = () => {
      while (out.length && out[out.length - 1] === ' ') out.pop();
      if (out.length) out.push('\n' + step.repeat(depth));
      lineStart = true;
    };

    for (let i = 0; i < tokens.length; i++) {
      const cur = tokens[i];
      if (cur.t === 'ws') {
        if (!lineStart && out.length && !out[out.length - 1].endsWith(' ')) out.push(' ');
        continue;
      }
      if (cur.t === 'comment') {
        if (!lineStart) nl();
        out.push(cur.v);
        nl();
        continue;
      }
      if (cur.v === '{') {
        while (out.length && out[out.length - 1] === ' ') out.pop();
        out.push(' {');
        depth++;
        inDecl = true;
        nl();
        continue;
      }
      if (cur.v === '}') {
        depth = Math.max(0, depth - 1);
        inDecl = false;
        while (out.length && (out[out.length - 1] === ' ' || out[out.length - 1].startsWith('\n'))) out.pop();
        out.push('\n' + step.repeat(depth) + '}');
        if (i + 1 < tokens.length) {
          out.push(depth === 0 ? '\n\n' : '\n' + step.repeat(depth));
          lineStart = true;
        }
        continue;
      }
      if (cur.v === ';') {
        while (out.length && out[out.length - 1] === ' ') out.pop();
        out.push(';');
        nl();
        continue;
      }
      if (cur.v === ':' && inDecl) {
        while (out.length && out[out.length - 1] === ' ') out.pop();
        out.push(': ');
        lineStart = false;
        continue;
      }
      if (cur.v === ',') {
        while (out.length && out[out.length - 1] === ' ') out.pop();
        out.push(',');
        if (depth === 0) nl();
        else { out.push(' '); lineStart = false; }
        continue;
      }
      out.push(cur.v);
      lineStart = false;
    }
    return out.join('').trim();
  }

  function formatCss(input, mode = 'Format (2 spaces)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const clean = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    if (!clean) return '';
    const tokens = tokenizeCss(clean);
    const res = mode === 'Minify'
      ? minifyCss(tokens)
      : formatCssTokens(tokens, mode === 'Format (4 spaces)' ? '    ' : '  ');
    if (res.length > MAX_OUTPUT_CHARS) throw new Error('Output exceeds the 1,000,000 character limit.');
    return res;
  }

  return {
    MAX_INPUT_BYTES, MAX_OUTPUT_CHARS, tokenizeCss, formatCss,
    panelConfig: {
      sample: '/* Card */ .card, .box { display: flex; padding: 12px 16px; content: "a : b ; c"; } @media (max-width: 600px) { .card { padding: 8px; } }',
      modes: ['Format (2 spaces)', 'Format (4 spaces)', 'Minify'],
      code: true,
      placeholder: 'Paste CSS here…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatCss
    }
  };
}));

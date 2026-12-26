(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['html-format'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_DEPTH = 64;
  const MAX_OUTPUT_CHARS = 1000000;
  const VOID_TAGS = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
  const RAW_TAGS = new Set(['script', 'style', 'pre', 'textarea']);
  const enc = new TextEncoder();

  function findTagEnd(src, from) {
    let q = null;
    for (let i = from; i < src.length; i++) {
      const c = src[i];
      if (q) { if (c === q) q = null; }
      else if (c === '"' || c === "'") q = c;
      else if (c === '>') return i;
    }
    return -1;
  }

  function tokenizeHtml(src) {
    const tokens = [];
    let i = 0, n = src.length;
    while (i < n) {
      if (src[i] !== '<') {
        const next = src.indexOf('<', i);
        tokens.push({ t: 'text', v: next === -1 ? src.slice(i) : src.slice(i, next) });
        i = next === -1 ? n : next;
        continue;
      }
      if (src.startsWith('<!--', i)) {
        const end = src.indexOf('-->', i + 4);
        if (end === -1) throw new Error('Unterminated HTML comment (<!-- ... -->).');
        tokens.push({ t: 'comment', v: src.slice(i, end + 3) });
        i = end + 3;
        continue;
      }
      if (/^<!doctype\b/i.test(src.slice(i, i + 10))) {
        const end = src.indexOf('>', i + 2);
        if (end === -1) throw new Error('Unterminated <!doctype> declaration.');
        tokens.push({ t: 'doctype', v: src.slice(i, end + 1) });
        i = end + 1;
        continue;
      }
      const end = findTagEnd(src, i + 1);
      if (end === -1) throw new Error('Unclosed "<" tag in HTML.');
      const raw = src.slice(i, end + 1);
      const inner = src.slice(i + 1, end).trim();
      i = end + 1;

      if (inner.startsWith('/')) {
        const name = inner.slice(1).trim().split(/\s+/)[0].toLowerCase();
        tokens.push({ t: 'close', name, v: `</${name}>` });
        continue;
      }
      const selfClose = inner.endsWith('/');
      const body = selfClose ? inner.slice(0, -1).trim() : inner;
      const name = body.split(/[\s/]/)[0].toLowerCase();
      if (selfClose || VOID_TAGS.has(name)) {
        tokens.push({ t: 'void', name, v: raw });
        continue;
      }
      if (RAW_TAGS.has(name)) {
        const closeRe = new RegExp(`</${name}\\s*>`, 'gi');
        closeRe.lastIndex = i;
        const m = closeRe.exec(src);
        if (!m) {
          tokens.push({ t: 'raw', name, v: raw + src.slice(i) });
          i = n;
        } else {
          tokens.push({ t: 'raw', name, v: raw + src.slice(i, m.index + m[0].length) });
          i = m.index + m[0].length;
        }
        continue;
      }
      tokens.push({ t: 'open', name, v: raw });
    }
    return tokens;
  }

  function formatHtml(input, mode = 'Format (2 spaces)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const src = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    if (!src) return '';

    const tokens = tokenizeHtml(src);
    if (mode === 'Minify') {
      const parts = [];
      for (const tok of tokens) {
        if (tok.t === 'comment') continue;
        if (tok.t === 'text') {
          const collapsed = tok.v.replace(/\s+/g, ' ');
          if (collapsed.trim()) parts.push(collapsed.trim());
        } else {
          parts.push(tok.v);
        }
      }
      const out = parts.join('');
      if (out.length > MAX_OUTPUT_CHARS) throw new Error('Output exceeds the 1,000,000 character limit.');
      return out;
    }

    const step = mode === 'Format (4 spaces)' ? '    ' : '  ';
    const lines = [];
    let depth = 0;

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (tok.t === 'text') {
        const txt = tok.v.trim();
        if (txt) lines.push(step.repeat(depth) + txt.replace(/\s+/g, ' '));
        continue;
      }
      if (tok.t === 'open') {
        if (depth >= MAX_DEPTH) throw new Error(`HTML nesting exceeds the ${MAX_DEPTH}-level depth limit.`);
        const n1 = tokens[i + 1], n2 = tokens[i + 2];
        if (n1 && n1.t === 'close' && n1.name === tok.name) {
          lines.push(step.repeat(depth) + tok.v + n1.v);
          i += 1;
          continue;
        }
        if (n1 && n1.t === 'text' && !n1.v.includes('\n') && n2 && n2.t === 'close' && n2.name === tok.name) {
          lines.push(step.repeat(depth) + tok.v + n1.v.trim() + n2.v);
          i += 2;
          continue;
        }
        lines.push(step.repeat(depth) + tok.v);
        depth++;
        continue;
      }
      if (tok.t === 'close') {
        depth = Math.max(0, depth - 1);
        lines.push(step.repeat(depth) + tok.v);
        continue;
      }
      lines.push(step.repeat(depth) + tok.v);
    }

    const out = lines.join('\n');
    if (out.length > MAX_OUTPUT_CHARS) throw new Error('Output exceeds the 1,000,000 character limit.');
    return out;
  }

  return {
    MAX_INPUT_BYTES, MAX_DEPTH, MAX_OUTPUT_CHARS, tokenizeHtml, formatHtml,
    panelConfig: {
      sample: '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>MMT</title></head><body><!-- Local --><main><h1>Hello</h1><p>Offline tool</p><img src="a.png" alt=""></main></body></html>',
      modes: ['Format (2 spaces)', 'Format (4 spaces)', 'Minify'],
      code: true,
      placeholder: 'Paste HTML markup here…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatHtml
    }
  };
}));

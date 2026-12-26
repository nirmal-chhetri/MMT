(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["graphql-format"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  function tokenizeGql(src) {
    const out = [];
    for (let i = 0; i < src.length; ) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '#') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '"') {
        let j = i + 1;
        while (j < src.length && src[j] !== '"') { if (src[j] === '\\') j++; j++; }
        out.push(src.slice(i, j + 1)); i = j + 1; continue;
      }
      if (src.slice(i, i + 3) === '...') { out.push('...'); i += 3; continue; }
      if ('{}()[]:!=@,|'.includes(c)) { out.push(c); i++; continue; }
      let j = i;
      while (j < src.length && !/[\s{}()[\]:!=@,|#"]/.test(src[j])) j++;
      out.push(src.slice(i, j)); i = j;
    }
    return out;
  }
  function formatGraphql(input, mode = 'Prettify') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    const toks = tokenizeGql(input);
    if (!toks.length) throw new Error('Enter a GraphQL query or schema.');
    if (mode === 'Minify') return toks.join(' ').replace(/\s*([{}()[\]:,])\s*/g, '$1').replace(/\s+/g, ' ').trim();
    let out = '', depth = 0, inParen = 0;
    const ind = () => '  '.repeat(depth);
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i], prev = toks[i - 1] || '', next = toks[i + 1] || '';
      if (t === '{') { out = out.trimEnd() + ' {\n'; depth++; out += ind(); }
      else if (t === '}') { depth = Math.max(0, depth - 1); out = out.trimEnd() + '\n' + ind() + '}' + (next && next !== '}' ? '\n' + ind() : ''); }
      else if (t === '(') { inParen++; out = out.trimEnd() + '('; }
      else if (t === ')') { inParen = Math.max(0, inParen - 1); out = out.trimEnd() + ')'; }
      else if (t === ':') { out = out.trimEnd() + ': '; }
      else if (t === ',') { out = out.trimEnd() + ', '; }
      else {
        const needNl = !inParen && depth > 0 && prev && !['{','(','@',':','!','...','on','fragment','query','mutation','subscription','type','input','interface','enum'].includes(prev) && ![':','(','{','!','='].includes(t);
        if (needNl) out = out.trimEnd() + '\n' + ind() + t;
        else out += (out && !/[\s(@!]$/.test(out) && t !== '!' ? ' ' : '') + t;
      }
    }
    return out.trim() + '\n';
  }
  return { MAX_INPUT_BYTES, formatGraphql, panelConfig: { sample: 'query GetUser($id:ID!){user(id:$id){id name email posts(limit:5){title createdAt}}}', modes: ['Prettify', 'Minify'], code: true, placeholder: 'Paste GraphQL query or SDL schema…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: formatGraphql } };
}));

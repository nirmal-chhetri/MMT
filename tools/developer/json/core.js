(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores.json = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const maxInputBytes = 400000;
  const encoder = new TextEncoder();

  function formatJson(text, mode) {
    if (typeof text !== 'string') {
      throw new Error('Invalid JSON. Check quotes, brackets, and commas.');
    }
    if (encoder.encode(text).length > maxInputBytes) {
      throw new Error('Input exceeds 400,000 bytes. Shorten the JSON and try again.');
    }
    try {
      JSON.parse(text);
    } catch {
      throw new Error('Invalid JSON. Check quotes, brackets, and commas.');
    }

    // Keep the original tokens so large integers and repeated keys survive formatting.
    const compact = mode === 'Minify';
    const width = mode === 'Indent with 4 spaces' ? 4 : 2;
    const tokens = text.match(/"(?:[^"\\]|\\.)*"|[{}[\],:]|[^\s{}[\],:"]+/g);
    let result = '';
    let depth = 0;
    const line = () => (compact ? '' : '\n' + ' '.repeat(width * depth));
    for (const [index, token] of tokens.entries()) {
      if (token === '{' || token === '[') {
        depth++;
        if (depth > 100) throw new Error('Use JSON with at most 100 nesting levels.');
        const empty = ['}', ']'].includes(tokens[index + 1]);
        result += token + (empty ? '' : line());
      } else if (token === '}' || token === ']') {
        depth--;
        const empty = ['{', '['].includes(tokens[index - 1]);
        result += (empty ? '' : line()) + token;
      } else if (token === ',') {
        result += ',' + line();
      } else {
        result += token === ':' && !compact ? ': ' : token;
      }
      if (result.length > 1000000) throw new Error('Output too large. Try less text or choose Minify.');
    }
    return result;
  }

  const panelConfig = {
    sample: '{"tool":"MMT","local":true,"items":[1,2,3]}',
    modes: ['Indent with 2 spaces', 'Indent with 4 spaces', 'Minify'],
    isStats: false,
    code: true,
    placeholder: 'Paste JSON here…',
    limitText: 'Up to 400,000 bytes',
    maxInputBytes,
    run: formatJson
  };

  return { formatJson, maxInputBytes, panelConfig };
}));

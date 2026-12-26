(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['xml-format'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_DEPTH = 64;
  const MAX_OUTPUT_CHARS = 1000000;
  const NAME_RE = /^[A-Za-z_][A-Za-z0-9_.:-]*$/;
  const encoder = new TextEncoder();

  function lineOf(str, index) {
    let line = 1;
    for (let i = 0; i < index; i++) if (str[i] === '\n') line++;
    return line;
  }

  function parseAttrs(raw, lineNo) {
    const attrs = [];
    const seen = new Set();
    let i = 0;
    const n = raw.length;
    while (i < n) {
      while (i < n && /\s/.test(raw[i])) i++;
      if (i >= n) break;
      const ns = i;
      while (i < n && !/[\s=/>]/.test(raw[i])) i++;
      const name = raw.slice(ns, i);
      if (!NAME_RE.test(name)) {
        throw new Error(`Invalid attribute name "${name || raw[i]}" on line ${lineNo}.`);
      }
      if (seen.has(name)) {
        throw new Error(`Duplicate attribute "${name}" on line ${lineNo}.`);
      }
      seen.add(name);
      while (i < n && /\s/.test(raw[i])) i++;
      if (raw[i] !== '=') throw new Error(`Attribute "${name}" is missing "=" on line ${lineNo}.`);
      i++;
      while (i < n && /\s/.test(raw[i])) i++;
      const q = raw[i];
      if (q !== '"' && q !== "'") {
        throw new Error(`Attribute "${name}" value must be quoted on line ${lineNo}.`);
      }
      i++;
      const vs = i;
      while (i < n && raw[i] !== q) {
        if (raw[i] === '<') throw new Error(`Unescaped "<" inside attribute "${name}" on line ${lineNo}.`);
        i++;
      }
      if (i >= n) throw new Error(`Unterminated attribute "${name}" on line ${lineNo}.`);
      attrs.push(`${name}=${q}${raw.slice(vs, i)}${q}`);
      i++;
      if (i < n && !/\s/.test(raw[i])) {
        throw new Error(`Missing whitespace after attribute "${name}" on line ${lineNo}.`);
      }
    }
    return attrs;
  }

  function findTagEnd(src, from) {
    let q = null;
    for (let i = from; i < src.length; i++) {
      const ch = src[i];
      if (q) { if (ch === q) q = null; }
      else if (ch === '"' || ch === "'") q = ch;
      else if (ch === '>') return i;
    }
    return -1;
  }

  function findDoctypeEnd(src, from) {
    let q = null;
    let inSub = false;
    for (let i = from; i < src.length; i++) {
      const ch = src[i];
      if (q) { if (ch === q) q = null; }
      else if (ch === '"' || ch === "'") q = ch;
      else if (ch === '[') inSub = true;
      else if (ch === ']') inSub = false;
      else if (ch === '>' && !inSub) return i;
    }
    return -1;
  }

  function parseXml(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const byteLen = encoder.encode(input).length;
    if (byteLen > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
    const src = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    if (!src.trim()) throw new Error('Paste XML markup to format or validate.');

    const tokens = [];
    const stack = [];
    let rootTag = null;
    let rootClosed = false;
    let elements = 0;
    let maxDepth = 0;

    for (let i = 0; i < src.length;) {
      if (src[i] !== '<') {
        const next = src.indexOf('<', i);
        const text = next === -1 ? src.slice(i) : src.slice(i, next);
        if (text.includes(']]>')) {
          throw new Error(`Unexpected "]]>" in text on line ${lineOf(src, i)}.`);
        }
        if (!stack.length && text.trim()) {
          throw new Error(`Unexpected text outside root element on line ${lineOf(src, i)}.`);
        }
        if (stack.length && text.length) {
          tokens.push({ type: 'text', value: text, depth: stack.length });
        }
        i = next === -1 ? src.length : next;
        continue;
      }

      const ln = lineOf(src, i);
      if (src.startsWith('<!--', i)) {
        const end = src.indexOf('-->', i + 4);
        if (end === -1) throw new Error(`Unterminated comment starting on line ${ln}.`);
        const body = src.slice(i + 4, end);
        if (body.includes('--') || body.endsWith('-')) {
          throw new Error(`Invalid "--" inside XML comment on line ${ln}.`);
        }
        tokens.push({ type: 'comment', value: src.slice(i, end + 3), depth: stack.length });
        i = end + 3;
        continue;
      }

      if (src.startsWith('<![CDATA[', i)) {
        if (!stack.length) throw new Error(`CDATA section outside root element on line ${ln}.`);
        const end = src.indexOf(']]>', i + 9);
        if (end === -1) throw new Error(`Unterminated CDATA section starting on line ${ln}.`);
        tokens.push({ type: 'cdata', value: src.slice(i, end + 3), depth: stack.length });
        i = end + 3;
        continue;
      }

      if (src.startsWith('<?', i)) {
        const end = src.indexOf('?>', i + 2);
        if (end === -1) throw new Error(`Unterminated processing instruction on line ${ln}.`);
        tokens.push({ type: 'pi', value: src.slice(i, end + 2), depth: stack.length });
        i = end + 2;
        continue;
      }

      if (src.startsWith('<!DOCTYPE', i)) {
        if (rootTag) throw new Error(`DOCTYPE must appear before root element (line ${ln}).`);
        const end = findDoctypeEnd(src, i + 9);
        if (end === -1) throw new Error(`Unterminated DOCTYPE declaration on line ${ln}.`);
        tokens.push({ type: 'doctype', value: src.slice(i, end + 1), depth: 0 });
        i = end + 1;
        continue;
      }

      const end = findTagEnd(src, i + 1);
      if (end === -1) throw new Error(`Unclosed "<" tag on line ${ln}.`);
      const inner = src.slice(i + 1, end);
      i = end + 1;

      if (inner.startsWith('/')) {
        const name = inner.slice(1).trim();
        if (!NAME_RE.test(name)) throw new Error(`Invalid closing tag "</${name}>" on line ${ln}.`);
        if (!stack.length) throw new Error(`Unexpected closing tag "</${name}>" on line ${ln}.`);
        const expected = stack.pop();
        if (expected !== name) {
          throw new Error(`Mismatched closing tag: expected </${expected}>, found </${name}> on line ${ln}.`);
        }
        tokens.push({ type: 'close', name, depth: stack.length });
        if (stack.length === 0) rootClosed = true;
        continue;
      }

      const selfClose = inner.trimEnd().endsWith('/');
      const body = selfClose ? inner.trimEnd().slice(0, -1) : inner;
      const sp = body.search(/\s/);
      const name = sp === -1 ? body.trim() : body.slice(0, sp);
      if (!NAME_RE.test(name)) throw new Error(`Invalid element name "<${name}>" on line ${ln}.`);
      if (stack.length === 0) {
        if (rootClosed) throw new Error(`XML must have a single root element (extra <${name}> on line ${ln}).`);
        rootTag = name;
      }
      const attrs = parseAttrs(sp === -1 ? '' : body.slice(sp + 1), ln);
      const depth = stack.length;
      if (depth + 1 > MAX_DEPTH) {
        throw new Error(`XML nesting exceeds the ${MAX_DEPTH}-level depth limit.`);
      }
      elements++;
      if (depth + 1 > maxDepth) maxDepth = depth + 1;
      const attrStr = attrs.length ? ' ' + attrs.join(' ') : '';
      if (selfClose) {
        tokens.push({ type: 'self', name, raw: `<${name}${attrStr}/>`, depth });
        if (depth === 0) rootClosed = true;
      } else {
        tokens.push({ type: 'open', name, raw: `<${name}${attrStr}>`, depth });
        stack.push(name);
      }
    }

    if (stack.length) {
      throw new Error(`Unclosed <${stack[stack.length - 1]}> tag at end of document.`);
    }
    if (!rootTag) {
      throw new Error('No root XML element found.');
    }

    return { tokens, rootTag, elements, maxDepth, byteLen };
  }

  function formatXml(input, mode = 'Format (2 spaces)') {
    const parsed = parseXml(input);
    if (mode === 'Validate') {
      return [
        'Valid XML',
        `Root element: <${parsed.rootTag}>`,
        `Elements: ${parsed.elements}`,
        `Max depth: ${parsed.maxDepth}`,
        `Size: ${parsed.byteLen.toLocaleString()} bytes`
      ].join('\n');
    }

    const { tokens } = parsed;
    if (mode === 'Minify') {
      const parts = [];
      for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        if (t.type === 'text') {
          if (!t.value.trim()) continue;
          parts.push(t.value.trim());
        } else if (t.type === 'close') {
          parts.push(`</${t.name}>`);
        } else {
          parts.push(t.raw || t.value);
        }
      }
      const out = parts.join('');
      if (out.length > MAX_OUTPUT_CHARS) throw new Error('Output exceeds the 1,000,000 character limit.');
      return out;
    }

    const step = mode === 'Format (4 spaces)' ? '    ' : '  ';
    const lines = [];
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t.type === 'text') {
        const trimmed = t.value.trim();
        if (trimmed) lines.push(step.repeat(t.depth) + trimmed);
        continue;
      }
      if (t.type === 'open') {
        const n1 = tokens[i + 1];
        const n2 = tokens[i + 2];
        if (n1 && n1.type === 'close' && n1.name === t.name) {
          lines.push(step.repeat(t.depth) + t.raw + `</${t.name}>`);
          i += 1;
          continue;
        }
        if (n1 && n1.type === 'text' && !n1.value.includes('\n') && n2 && n2.type === 'close' && n2.name === t.name) {
          lines.push(step.repeat(t.depth) + t.raw + n1.value.trim() + `</${t.name}>`);
          i += 2;
          continue;
        }
        lines.push(step.repeat(t.depth) + t.raw);
        continue;
      }
      if (t.type === 'close') {
        lines.push(step.repeat(t.depth) + `</${t.name}>`);
        continue;
      }
      lines.push(step.repeat(t.depth) + (t.raw || t.value));
    }

    const out = lines.join('\n');
    if (out.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return out;
  }

  return {
    MAX_INPUT_BYTES,
    MAX_DEPTH,
    MAX_OUTPUT_CHARS,
    parseXml,
    formatXml,
    panelConfig: {
      sample: '<?xml version="1.0" encoding="UTF-8"?><catalog><!-- Local tools --><tool id="1"><name>MMT</name><note><![CDATA[a < b & c]]></note><offline/></tool></catalog>',
      modes: ['Format (2 spaces)', 'Format (4 spaces)', 'Minify', 'Validate'],
      code: true,
      placeholder: 'Paste XML markup here…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatXml
    }
  };
}));

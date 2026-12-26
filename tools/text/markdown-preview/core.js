(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['markdown-preview'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_DEPTH = 32;
  const ALLOWED_SCHEMES = new Set(['http:', 'https:', 'mailto:']);
  const encoder = new TextEncoder();

  const FENCE_START_RE = /^(`{3,})([^`]*)$/;
  const HEADING_RE = /^(#{1,6})\s+(.*?)\s*#*$/;
  const HR_RE = /^\s*([-*_])(?:\s*\1){2,}\s*$/;
  const QUOTE_RE = /^\s*>/;
  const UL_RE = /^\s*[-*+]\s+(.*)$/;
  const OL_RE = /^\s*\d+[.)]\s+(.*)$/;

  const URL_ENTITIES = {
    colon: ':',
    tab: '\t',
    newline: '\n',
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
    sol: '/'
  };

  function decodeHtmlUrlEntities(str) {
    return str
      .replace(/&#x([0-9a-fA-F]+);?/g, (_, hex) => {
        const cp = parseInt(hex, 16);
        return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
      })
      .replace(/&#([0-9]+);?/g, (_, dec) => {
        const cp = parseInt(dec, 10);
        return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
      })
      .replace(/&(colon|tab|newline|amp|lt|gt|quot|apos|nbsp|sol);/gi, (m, name) => URL_ENTITIES[name.toLowerCase()] || m);
  }

  function sanitizeUrl(rawUrl) {
    if (typeof rawUrl !== 'string') return null;
    const trimmed = rawUrl.trim();
    if (!trimmed) return null;

    // Decode HTML entities and percent-escapes, then strip ASCII control chars and whitespace before scheme inspection.
    const stripCtrl = s => s.replace(/[\u0000-\u0020\u007f]+/g, '');
    let probe = stripCtrl(decodeHtmlUrlEntities(trimmed));
    try {
      probe = stripCtrl(decodeHtmlUrlEntities(decodeURIComponent(probe)));
    } catch {
      // Keep already-decoded probe if malformed percent sequence is present.
    }

    if (!probe) return null;
    if (probe.startsWith('#')) return stripCtrl(trimmed);
    const cleaned = stripCtrl(trimmed);
    if (/^[\\/]{2}/.test(probe) || /^[\\/]{2}/.test(cleaned)) return null;

    const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*:)/.exec(probe);
    if (schemeMatch) {
      const scheme = schemeMatch[1].toLowerCase();
      return ALLOWED_SCHEMES.has(scheme) ? cleaned : null;
    }

    // Relative path without scheme (must not contain a colon before path delimiter).
    const beforeDelim = probe.split(/[/?#\\]/, 1)[0];
    if (beforeDelim.includes(':')) return null;
    return cleaned;
  }

  function parseInlines(text, depth = 0) {
    if (depth >= MAX_DEPTH) return text ? [{ type: 'text', value: text }] : [];
    const nodes = [];
    let i = 0;

    function pushText(str) {
      if (!str) return;
      const last = nodes[nodes.length - 1];
      if (last && last.type === 'text') last.value += str;
      else nodes.push({ type: 'text', value: str });
    }

    while (i < text.length) {
      // Escaped character
      if (text[i] === '\\' && i + 1 < text.length && /[\\`*_{}\[\]()#+\-.!~]/.test(text[i + 1])) {
        pushText(text[i + 1]);
        i += 2;
        continue;
      }

      // Inline code
      if (text[i] === '`') {
        const end = text.indexOf('`', i + 1);
        if (end !== -1) {
          nodes.push({ type: 'code', value: text.slice(i + 1, end) });
          i = end + 1;
          continue;
        }
      }

      // Image: ![alt](url) - represented safely as non-fetching alt node
      if (text[i] === '!' && text[i + 1] === '[') {
        const closeBracket = text.indexOf(']', i + 2);
        if (closeBracket !== -1 && text[closeBracket + 1] === '(') {
          const closeParen = text.indexOf(')', closeBracket + 2);
          if (closeParen !== -1) {
            const alt = text.slice(i + 2, closeBracket);
            const url = sanitizeUrl(text.slice(closeBracket + 2, closeParen));
            nodes.push({ type: 'image', alt: alt || 'image', href: url });
            i = closeParen + 1;
            continue;
          }
        }
      }

      // Link: [label](url)
      if (text[i] === '[') {
        const closeBracket = text.indexOf(']', i + 1);
        if (closeBracket !== -1 && text[closeBracket + 1] === '(') {
          const closeParen = text.indexOf(')', closeBracket + 2);
          if (closeParen !== -1) {
            const label = text.slice(i + 1, closeBracket);
            const rawUrl = text.slice(closeBracket + 2, closeParen);
            const safeHref = sanitizeUrl(rawUrl);
            nodes.push({
              type: 'link',
              href: safeHref,
              children: parseInlines(label, depth + 1)
            });
            i = closeParen + 1;
            continue;
          }
        }
      }

      // Bold (**...** or __...__)
      if (text.startsWith('**', i) || text.startsWith('__', i)) {
        const delim = text.slice(i, i + 2);
        const end = text.indexOf(delim, i + 2);
        if (end !== -1 && end > i + 2) {
          nodes.push({ type: 'strong', children: parseInlines(text.slice(i + 2, end), depth + 1) });
          i = end + 2;
          continue;
        }
      }

      // Italic (*...* or _..._)
      if (text[i] === '*' || text[i] === '_') {
        const delim = text[i];
        const end = text.indexOf(delim, i + 1);
        if (end !== -1 && end > i + 1 && text[i + 1] !== ' ') {
          nodes.push({ type: 'em', children: parseInlines(text.slice(i + 1, end), depth + 1) });
          i = end + 1;
          continue;
        }
      }

      pushText(text[i]);
      i++;
    }

    return nodes;
  }

  function isBlockStart(line) {
    return (
      FENCE_START_RE.test(line) ||
      HEADING_RE.test(line) ||
      HR_RE.test(line) ||
      QUOTE_RE.test(line) ||
      UL_RE.test(line) ||
      OL_RE.test(line)
    );
  }

  function parseBlocks(lines, depth = 0) {
    const blocks = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (!line.trim()) {
        i++;
        continue;
      }

      // Fenced code block (3+ backticks, info string may include spaces)
      const fenceMatch = FENCE_START_RE.exec(line);
      if (fenceMatch) {
        const fenceLen = fenceMatch[1].length;
        const lang = fenceMatch[2].trim().split(/\s+/)[0] || '';
        const codeLines = [];
        i++;
        while (i < lines.length) {
          const t = lines[i].trimEnd();
          if (t.length >= fenceLen && /^`+$/.test(t)) break;
          codeLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) i++;
        blocks.push({ type: 'code_block', lang, text: codeLines.join('\n') });
        continue;
      }

      // Heading
      const headingMatch = HEADING_RE.exec(line);
      if (headingMatch) {
        blocks.push({
          type: 'heading',
          level: headingMatch[1].length,
          children: parseInlines(headingMatch[2], depth)
        });
        i++;
        continue;
      }

      // Horizontal rule
      if (HR_RE.test(line)) {
        blocks.push({ type: 'hr' });
        i++;
        continue;
      }

      // Blockquote (bounded recursion depth)
      if (QUOTE_RE.test(line)) {
        const quoteLines = [];
        while (i < lines.length && QUOTE_RE.test(lines[i])) {
          quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
          i++;
        }
        const children = depth < MAX_DEPTH
          ? parseBlocks(quoteLines, depth + 1)
          : [{ type: 'paragraph', children: parseInlines(quoteLines.map(l => l.trim()).filter(Boolean).join(' '), depth) }];
        blocks.push({ type: 'blockquote', children });
        continue;
      }

      // List (ordered or unordered)
      const ulMatch = UL_RE.exec(line);
      const olMatch = OL_RE.exec(line);
      if (ulMatch || olMatch) {
        const ordered = Boolean(olMatch);
        const itemRe = ordered ? OL_RE : UL_RE;
        const items = [];
        while (i < lines.length) {
          const m = itemRe.exec(lines[i]);
          if (!m) break;
          items.push(parseInlines(m[1], depth));
          i++;
        }
        blocks.push({ type: 'list', ordered, items });
        continue;
      }

      // Paragraph (guaranteed progress even if a future block predicate diverges)
      const paraLines = [];
      while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
        paraLines.push(lines[i].trim());
        i++;
      }
      if (paraLines.length === 0) {
        paraLines.push(lines[i].trim());
        i++;
      }
      blocks.push({ type: 'paragraph', children: parseInlines(paraLines.join(' '), depth) });
    }

    return blocks;
  }

  function parseMarkdown(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    return parseBlocks(lines);
  }

  return {
    MAX_INPUT_BYTES,
    sanitizeUrl,
    parseInlines,
    parseMarkdown
  };
}));
